extends SceneTree
## Mede memória de vídeo por cena e por peça, no perfil celular (Mobile + toque).
##   godot --path jogos/bussola --rendering-method mobile --resolution 1280x720 \
##     --script res://testes/medir_video.gd -- toque [pasta_fotos] [ablacao] [inventario]
## Não é medida de iPhone: vale o número desta máquina e o antes/depois.

var _pasta := ""
var _ablacao := false
var _inventario_fino := false


func _initialize() -> void:
	call_deferred("_rodar")


func _args() -> PackedStringArray:
	return OS.get_cmdline_user_args()


func _info() -> Dictionary:
	return {
		"video": int(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_VIDEO_MEM_USED)),
		"texturas": int(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TEXTURE_MEM_USED)),
		"buffers": int(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_BUFFER_MEM_USED)),
		"chamadas": int(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME)),
		"triangulos": int(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)),
	}


func _espera(n: int) -> void:
	for i in n:
		await process_frame


func _media(n: int) -> Dictionary:
	var s := {"video": 0, "texturas": 0, "buffers": 0, "chamadas": 0, "triangulos": 0}
	for i in n:
		await process_frame
		var d := _info()
		for k in s:
			s[k] += int(d[k])
	for k in s:
		s[k] = int(s[k] / n)
	return s


func _mb(n: int) -> float:
	return float(n) / 1048576.0


func _print_cena(nome: String, d: Dictionary) -> void:
	var fora := int(d.video) - int(d.texturas)
	var resto := int(d.video) - int(d.texturas) - int(d.buffers)
	print("PESO %s video=%d texturas=%d buffers=%d fora=%d resto=%d chamadas=%d triangulos=%d" % [
		nome, d.video, d.texturas, d.buffers, fora, resto, d.chamadas, d.triangulos
	])
	print("PESO_MB %s video=%.1f texturas=%.1f buffers=%.1f fora=%.1f resto=%.1f" % [
		nome, _mb(d.video), _mb(d.texturas), _mb(d.buffers), _mb(fora), _mb(resto)
	])


func _foto(nome: String) -> void:
	if _pasta == "":
		return
	await RenderingServer.frame_post_draw
	var img := root.get_texture().get_image()
	if img != null:
		img.save_png("%s/%s.png" % [_pasta, nome])
		print("FOTO %s/%s.png %dx%d" % [_pasta, nome, img.get_width(), img.get_height()])


func _passo_vertice(formato: int) -> int:
	var passo := 0
	if formato & Mesh.ARRAY_FORMAT_VERTEX:
		passo += 12
	if formato & Mesh.ARRAY_FORMAT_NORMAL:
		passo += 12
	if formato & Mesh.ARRAY_FORMAT_TANGENT:
		passo += 4
	if formato & Mesh.ARRAY_FORMAT_COLOR:
		passo += 4
	if formato & Mesh.ARRAY_FORMAT_TEX_UV:
		passo += 8
	if formato & Mesh.ARRAY_FORMAT_TEX_UV2:
		passo += 8
	if formato & Mesh.ARRAY_FORMAT_CUSTOM0:
		passo += 16
	if formato & Mesh.ARRAY_FORMAT_BONES:
		passo += 16
	if formato & Mesh.ARRAY_FORMAT_WEIGHTS:
		passo += 16
	return passo


func _bytes_malha_gpu(malha: Mesh) -> Dictionary:
	var verts := 0
	var indices := 0
	var bytes := 0
	var lods := 0
	if malha == null:
		return {"bytes": 0, "verts": 0, "indices": 0, "lods": 0}
	if malha is ArrayMesh:
		var am := malha as ArrayMesh
		for s in am.get_surface_count():
			var nv := am.surface_get_array_len(s)
			var ni := am.surface_get_array_index_len(s)
			var fmt := am.surface_get_format(s)
			verts += nv
			indices += ni
			bytes += nv * _passo_vertice(fmt)
			bytes += ni * (2 if nv <= 65536 else 4)
			# Cada LOD extra guarda outro índice.
			var lod_n := 0
			# surface_get_lods existe no ArrayMesh do Godot 4.
			if am.has_method("surface_get_lods"):
				var mapa: Variant = am.call("surface_get_lods", s)
				if mapa is Dictionary:
					lod_n = (mapa as Dictionary).size()
			lods += lod_n
			bytes += lod_n * ni * (2 if nv <= 65536 else 4)
	else:
		for s in malha.get_surface_count():
			var arr: Array = malha.surface_get_arrays(s)
			if arr.is_empty():
				continue
			var v: Variant = arr[Mesh.ARRAY_VERTEX]
			var nvert := (v as PackedVector3Array).size() if v is PackedVector3Array else 0
			verts += nvert
			bytes += nvert * 48
			var idx: Variant = arr[Mesh.ARRAY_INDEX]
			if idx is PackedInt32Array:
				indices += (idx as PackedInt32Array).size()
				bytes += (idx as PackedInt32Array).size() * 4
	return {"bytes": bytes, "verts": verts, "indices": indices, "lods": lods}


func _tex_bytes(tex: Texture2D) -> int:
	if tex == null:
		return 0
	var w := tex.get_width()
	var h := tex.get_height()
	if w <= 0 or h <= 0:
		return 0
	var img := tex.get_image()
	var bpp := 4
	if img != null:
		var fmt := img.get_format()
		if img.is_compressed():
			# ASTC/ETC2 ~1 byte/px; S3TC ~0.5-1. Aqui só o tamanho atual em RAM.
			bpp = 1
		elif fmt == Image.FORMAT_RGB8:
			bpp = 3
		elif fmt == Image.FORMAT_RGBAH or fmt == Image.FORMAT_RH:
			bpp = 8
		elif fmt == Image.FORMAT_RGBAF:
			bpp = 16
	var mip := 1.333 if img != null and img.has_mipmaps() else 1.0
	if tex is CompressedTexture2D:
		mip = 1.333
	return int(float(w * h * bpp) * mip)


func _coletar_tex(mat: Material, mapa: Dictionary) -> void:
	if mat == null:
		return
	if mat is ShaderMaterial:
		var sm := mat as ShaderMaterial
		if sm.shader != null:
			for u: Dictionary in sm.shader.get_shader_uniform_list():
				var v: Variant = sm.get_shader_parameter(str(u.name))
				if v is Texture2D:
					_notar_tex(v as Texture2D, mapa)
	elif mat is BaseMaterial3D:
		var bm := mat as BaseMaterial3D
		for t: Texture2D in [
			bm.albedo_texture, bm.normal_texture, bm.orm_texture, bm.roughness_texture,
			bm.metallic_texture, bm.emission_texture, bm.detail_albedo, bm.detail_normal,
		]:
			_notar_tex(t, mapa)
	if mat.next_pass != null:
		_coletar_tex(mat.next_pass, mapa)


func _notar_tex(tex: Texture2D, mapa: Dictionary) -> void:
	if tex == null:
		return
	var chave := str(tex.get_rid().get_id())
	if mapa.has(chave):
		return
	var caminho := tex.resource_path
	if caminho == "":
		caminho = tex.resource_name
	if caminho == "":
		caminho = str(tex.get_class()) + "#" + chave
	mapa[chave] = {
		"caminho": caminho,
		"w": tex.get_width(),
		"h": tex.get_height(),
		"bytes": _tex_bytes(tex),
		"classe": tex.get_class(),
	}


func _inv_fino(raiz: Node) -> void:
	var malhas := {}
	var texs := {}
	var mm_bytes := 0
	var mm_n := 0
	var pele := 0
	_fino_no(raiz, malhas, texs, mm_n)
	var bytes_malha := 0
	var lista_m: Array = []
	for k: String in malhas:
		var d: Dictionary = malhas[k]
		bytes_malha += int(d.bytes)
		lista_m.append(d)
	lista_m.sort_custom(func(a, b): return int(a.bytes) > int(b.bytes))
	print("FINO malhas_unicas=%d bytes_gpu=%d (%.1f MB)" % [malhas.size(), bytes_malha, _mb(bytes_malha)])
	for i in mini(12, lista_m.size()):
		var d: Dictionary = lista_m[i]
		print("MALHA %d bytes=%d verts=%d idx=%d lods=%d %s" % [i + 1, d.bytes, d.verts, d.indices, d.lods, d.nome])
	var bytes_tex := 0
	var lista_t: Array = []
	for k2: String in texs:
		var t: Dictionary = texs[k2]
		bytes_tex += int(t.bytes)
		lista_t.append(t)
	lista_t.sort_custom(func(a, b): return int(a.bytes) > int(b.bytes))
	print("FINO texturas_unicas=%d bytes_est=%d (%.1f MB)" % [texs.size(), bytes_tex, _mb(bytes_tex)])
	for i in mini(15, lista_t.size()):
		var t: Dictionary = lista_t[i]
		print("TEX %d bytes=%d %dx%d %s %s" % [i + 1, t.bytes, t.w, t.h, t.classe, t.caminho])
	print("FINO mm_instancias=%d" % mm_n)


func _fino_no(no: Node, malhas: Dictionary, texs: Dictionary, mm_n: int) -> int:
	if no is MeshInstance3D:
		var mi := no as MeshInstance3D
		if mi.mesh != null:
			var id := str(mi.mesh.get_rid().get_id()) if mi.mesh.get_rid().is_valid() else str(mi.mesh.get_instance_id())
			if not malhas.has(id):
				var g := _bytes_malha_gpu(mi.mesh)
				g["nome"] = mi.mesh.resource_path if mi.mesh.resource_path != "" else str(mi.name)
				malhas[id] = g
			for s in mi.mesh.get_surface_count():
				_coletar_tex(mi.mesh.surface_get_material(s), texs)
				_coletar_tex(mi.get_surface_override_material(s), texs)
		_coletar_tex(mi.material_override, texs)
		if mi.skin != null:
			pass
	elif no is MultiMeshInstance3D:
		var mmi := no as MultiMeshInstance3D
		if mmi.multimesh != null:
			mm_n += mmi.multimesh.instance_count
			if mmi.multimesh.mesh != null:
				var malha := mmi.multimesh.mesh
				var id2 := str(malha.get_instance_id())
				if not malhas.has(id2):
					var g2 := _bytes_malha_gpu(malha)
					g2["nome"] = malha.resource_path if malha.resource_path != "" else str(mmi.name)
					malhas[id2] = g2
				for s in malha.get_surface_count():
					_coletar_tex(malha.surface_get_material(s), texs)
		_coletar_tex(mmi.material_override, texs)
	elif no is GeometryInstance3D:
		_coletar_tex((no as GeometryInstance3D).material_override, texs)
	elif no is WorldEnvironment:
		var we := no as WorldEnvironment
		if we.environment != null and we.environment.sky != null:
			var céu := we.environment.sky
			# sky_material textures
			if céu.sky_material != null:
				_coletar_tex(céu.sky_material, texs)
	for filho: Node in no.get_children():
		mm_n = _fino_no(filho, malhas, texs, mm_n)
	return mm_n


func _bytes_malha(malha: Mesh) -> int:
	return int(_bytes_malha_gpu(malha).bytes)


func _inventario(raiz: Node) -> Dictionary:
	var vistos := {}
	_inv_no(raiz, vistos)
	return {
		"malhas": int(vistos.get("malhas", 0)),
		"bytes_malha": int(vistos.get("bytes_malha", 0)),
		"instancias": int(vistos.get("instancias", 0)),
		"bytes_mm": int(vistos.get("bytes_mm", 0)),
		"luzes_sombra": int(vistos.get("luzes_sombra", 0)),
		"subviews": int(vistos.get("subviews", 0)),
		"reflexos": int(vistos.get("reflexos", 0)),
		"particulas": int(vistos.get("particulas", 0)),
	}


func _inv_no(no: Node, vistos: Dictionary) -> void:
	if no is MeshInstance3D:
		var mi := no as MeshInstance3D
		vistos["malhas"] = int(vistos.get("malhas", 0)) + 1
		vistos["bytes_malha"] = int(vistos.get("bytes_malha", 0)) + _bytes_malha(mi.mesh)
	elif no is MultiMeshInstance3D:
		var mmi := no as MultiMeshInstance3D
		if mmi.multimesh != null:
			vistos["instancias"] = int(vistos.get("instancias", 0)) + mmi.multimesh.instance_count
			vistos["bytes_mm"] = int(vistos.get("bytes_mm", 0)) + mmi.multimesh.instance_count * 64
			vistos["bytes_malha"] = int(vistos.get("bytes_malha", 0)) + _bytes_malha(mmi.multimesh.mesh)
	elif no is Light3D:
		if (no as Light3D).shadow_enabled:
			vistos["luzes_sombra"] = int(vistos.get("luzes_sombra", 0)) + 1
	elif no is SubViewport:
		vistos["subviews"] = int(vistos.get("subviews", 0)) + 1
	elif no is ReflectionProbe:
		vistos["reflexos"] = int(vistos.get("reflexos", 0)) + 1
	elif no is GPUParticles3D:
		vistos["particulas"] = int(vistos.get("particulas", 0)) + 1
	for filho: Node in no.get_children():
		_inv_no(filho, vistos)


func _print_inv(nome: String, inv: Dictionary) -> void:
	print("INV %s malhas=%d bytes_malha=%d instancias=%d bytes_mm=%d luzes_sombra=%d subviews=%d reflexos=%d particulas=%d" % [
		nome, inv.malhas, inv.bytes_malha, inv.instancias, inv.bytes_mm,
		inv.luzes_sombra, inv.subviews, inv.reflexos, inv.particulas
	])
	print("INV_MB %s malhas=%.1f mm=%.1f" % [nome, _mb(inv.bytes_malha), _mb(inv.bytes_mm)])


func _luzes(no: Node, saida: Array) -> void:
	if no is Light3D:
		saida.append(no)
	for filho: Node in no.get_children():
		_luzes(filho, saida)


func _sondas(no: Node, saida: Array) -> void:
	if no is ReflectionProbe:
		saida.append(no)
	for filho: Node in no.get_children():
		_sondas(filho, saida)


func _ambientes(no: Node, saida: Array) -> void:
	if no is WorldEnvironment:
		saida.append(no)
	for filho: Node in no.get_children():
		_ambientes(filho, saida)


func _esconder_geo(no: Node, guardar: Array) -> void:
	if no is GeometryInstance3D:
		guardar.append([no, (no as GeometryInstance3D).visible])
		(no as GeometryInstance3D).visible = false
	for filho: Node in no.get_children():
		_esconder_geo(filho, guardar)


func _medir_ablacao(nome: String) -> void:
	if not _ablacao:
		return
	var base := await _media(12)
	_print_cena(nome + "/base", base)

	var msaa_antes := root.msaa_3d
	root.msaa_3d = Viewport.MSAA_4X
	await _espera(8)
	var com_msaa := await _media(12)
	print("DELTA %s msaa4x video=%d texturas=%d buffers=%d" % [
		nome, com_msaa.video - base.video, com_msaa.texturas - base.texturas, com_msaa.buffers - base.buffers
	])
	root.msaa_3d = msaa_antes
	await _espera(8)

	var escala_antes := root.scaling_3d_scale
	root.scaling_3d_scale = 1.0
	await _espera(8)
	var escala1 := await _media(12)
	print("DELTA %s escala1 video=%d texturas=%d buffers=%d" % [
		nome, escala1.video - base.video, escala1.texturas - base.texturas, escala1.buffers - base.buffers
	])
	root.scaling_3d_scale = 0.5
	await _espera(8)
	var escala05 := await _media(12)
	print("DELTA %s escala05 video=%d texturas=%d buffers=%d" % [
		nome, escala05.video - base.video, escala05.texturas - base.texturas, escala05.buffers - base.buffers
	])
	root.scaling_3d_scale = escala_antes
	await _espera(8)

	var luzes: Array = []
	_luzes(root, luzes)
	var sombra_antes: Array[bool] = []
	for l: Light3D in luzes:
		sombra_antes.append(l.shadow_enabled)
		l.shadow_enabled = false
	await _espera(10)
	var sem_sombra := await _media(12)
	print("DELTA %s sem_sombra video=%d texturas=%d buffers=%d luzes=%d" % [
		nome, sem_sombra.video - base.video, sem_sombra.texturas - base.texturas, sem_sombra.buffers - base.buffers, luzes.size()
	])
	for i in luzes.size():
		(luzes[i] as Light3D).shadow_enabled = sombra_antes[i]
	await _espera(8)

	var mundos: Array = []
	_ambientes(root, mundos)
	var glow_antes: Array[bool] = []
	for w: WorldEnvironment in mundos:
		if w.environment != null:
			glow_antes.append(w.environment.glow_enabled)
			w.environment.glow_enabled = false
		else:
			glow_antes.append(false)
	await _espera(8)
	var sem_glow := await _media(12)
	print("DELTA %s sem_glow video=%d texturas=%d buffers=%d" % [
		nome, sem_glow.video - base.video, sem_glow.texturas - base.texturas, sem_glow.buffers - base.buffers
	])
	for i in mundos.size():
		var w2 := mundos[i] as WorldEnvironment
		if w2.environment != null:
			w2.environment.glow_enabled = glow_antes[i]
	await _espera(8)

	var sondas: Array = []
	_sondas(root, sondas)
	for s: ReflectionProbe in sondas:
		s.visible = false
	await _espera(8)
	var sem_reflexo := await _media(12)
	print("DELTA %s sem_reflexo video=%d texturas=%d buffers=%d sondas=%d" % [
		nome, sem_reflexo.video - base.video, sem_reflexo.texturas - base.texturas, sem_reflexo.buffers - base.buffers, sondas.size()
	])
	await _espera(6)

	RenderingServer.directional_shadow_atlas_set_size(512, true)
	await _espera(10)
	var atlas512 := await _media(12)
	print("DELTA %s atlas512 video=%d texturas=%d buffers=%d" % [
		nome, atlas512.video - base.video, atlas512.texturas - base.texturas, atlas512.buffers - base.buffers
	])
	RenderingServer.directional_shadow_atlas_set_size(256, true)
	await _espera(10)
	var atlas256 := await _media(12)
	print("DELTA %s atlas256 video=%d texturas=%d buffers=%d" % [
		nome, atlas256.video - base.video, atlas256.texturas - base.texturas, atlas256.buffers - base.buffers
	])
	RenderingServer.directional_shadow_atlas_set_size(1024, true)
	await _espera(8)

	var guardar: Array = []
	_esconder_geo(root, guardar)
	await _espera(10)
	var sem_geo := await _media(12)
	print("DELTA %s sem_geo video=%d texturas=%d buffers=%d nos=%d" % [
		nome, sem_geo.video - base.video, sem_geo.texturas - base.texturas, sem_geo.buffers - base.buffers, guardar.size()
	])
	for par: Array in guardar:
		(par[0] as GeometryInstance3D).visible = par[1]
	await _espera(8)
	print("DELTA %s fim" % nome)


func _cena_pronta(nome: String) -> void:
	_print_inv(nome, _inventario(root))
	if _inventario_fino:
		_inv_fino(root)
	await _foto(nome)
	await _medir_ablacao(nome)


func _rodar() -> void:
	var args := _args()
	_ablacao = args.has("ablacao")
	_inventario_fino = args.has("inventario")
	for a: String in args:
		if a != "toque" and a != "ablacao" and a != "inventario" and not a.begins_with("-"):
			_pasta = a
	if _pasta != "":
		DirAccess.make_dir_recursive_absolute(_pasta)
	print("RENDER ", RenderingServer.get_current_rendering_method(), " args=", args)
	print("JANELA ", DisplayServer.window_get_size(), " escala=", root.scaling_3d_scale, " msaa=", root.msaa_3d)
	print("CELULAR ", root.get_node_or_null("Celular") != null, " filhos=", 0 if root.get_node_or_null("Celular") == null else root.get_node("Celular").get_child_count())
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	DisplayServer.window_set_size(Vector2i(1280, 720))

	var vazio := await _media(8)
	_print_cena("vazio", vazio)

	var p: Node = load("res://historia/abertura.tscn").instantiate()
	root.add_child(p)
	await _espera(20)
	p.pulou = true
	var k := 0
	while p.em_cena and k < 600:
		await process_frame
		k += 1
	await _espera(45)
	_print_cena("quarto", await _media(30))
	await _cena_pronta("quarto")

	p.vila.mudar(false)
	await _espera(45)
	_print_cena("vila", await _media(30))
	await _cena_pronta("vila")

	p.vila.menino.global_position = Vector3(-10.0, p.vila.altura(-10.0, 12.0) + 0.2, 12.0)
	p.vila.camera.teletransportar()
	await _espera(45)
	_print_cena("mar", await _media(30))
	await _cena_pronta("mar")

	p.queue_free()
	await _espera(8)

	var festa: Node = load("res://festa/festa.tscn").instantiate()
	root.add_child(festa)
	await _espera(50)
	_print_cena("taverna", await _media(30))
	await _cena_pronta("taverna")
	festa.queue_free()
	await _espera(8)

	var oficina: Node = load("res://oficina_pai/oficina.tscn").instantiate()
	root.add_child(oficina)
	await _espera(20)
	if oficina.has_method("entrar"):
		oficina.com_chave = true
		oficina.abrir_porta(oficina.dupla.menino)
		var t := 0
		while oficina.modo != &"sala" and t < 400:
			await process_frame
			t += 1
	await _espera(40)
	_print_cena("oficina", await _media(30))
	await _cena_pronta("oficina")
	print("TESTES medir_video ok")
	quit()
