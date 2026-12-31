extends Node
## Malhas só no celular: junta repetidas, tira atributo morto, comprime e
## solta da GPU o que está noutra sala ou longe. O PC não cria este nó.

const Atlas := preload("res://mundo/vila/pintura/atlas.gd")
const Kit := preload("res://mundo/kit/kit.gd")
const LONGE := 52.0
const PERTO := 42.0

var _feitas := {}
var _partilha := {}
var _guardadas := {}
var _cpu := {}
var _refs := {}
var _nos: Array[Node] = []
var _mats_tintas: Array[ShaderMaterial] = []
var _tintas_ligadas := true
var _quadro := 0
var _sala_vista := ""


func _ready() -> void:
	process_priority = 91
	get_tree().node_added.connect(_ao_entrar)
	_varrer(get_tree().root)
	_juntar_repetidas(get_tree().root)
	_registar_arvore(get_tree().root)
	_atualizar_salas()
	_atualizar_tintas()


func _process(_delta: float) -> void:
	_quadro += 1
	var sala := _sala_atual()
	if sala != _sala_vista:
		_sala_vista = sala
		_purgar()
		_atualizar_salas()
		_atualizar_tintas()
	elif _quadro % 8 == 0:
		_purgar()
		_atualizar_tintas()
		if sala == "fora":
			_atualizar_longe()


func _ao_entrar(no: Node) -> void:
	_tratar(no)
	if no is MeshInstance3D or no is MultiMeshInstance3D:
		_depois_entrar.call_deferred(no)


func _depois_entrar(no: Node) -> void:
	if not is_instance_valid(no):
		return
	_juntar_um(no)
	_registar(no)


func _registar_arvore(no: Node) -> void:
	_registar(no)
	for filho: Node in no.get_children():
		_registar_arvore(filho)


func _varrer(no: Node) -> void:
	_tratar(no)
	for filho: Node in no.get_children():
		_varrer(filho)


func _tratar(no: Node) -> void:
	if no is MeshInstance3D:
		_otimizar_instancia(no as MeshInstance3D)
	elif no is MultiMeshInstance3D:
		var mmi := no as MultiMeshInstance3D
		if mmi.multimesh != null and mmi.multimesh.mesh != null:
			mmi.multimesh.mesh = _otimizar_malha(mmi.multimesh.mesh, mmi.material_override)
		_notar_mat(mmi.material_override)
	elif no is GeometryInstance3D:
		_notar_mat((no as GeometryInstance3D).material_override)


func _registar(no: Node) -> void:
	if _nos.has(no):
		return
	_nos.append(no)
	for malha: Mesh in _malhas_do_no(no):
		var mid := malha.get_instance_id()
		_refs[mid] = int(_refs.get(mid, 0)) + 1


func _malhas_do_no(no: Node) -> Array[Mesh]:
	var lista: Array[Mesh] = []
	if no is MeshInstance3D:
		var mi := no as MeshInstance3D
		if mi.mesh != null:
			lista.append(mi.mesh)
		if "niveis" in mi:
			for lod: Variant in mi.niveis:
				if lod is Mesh and not lista.has(lod):
					lista.append(lod as Mesh)
	elif no is MultiMeshInstance3D:
		var mmi := no as MultiMeshInstance3D
		if mmi.multimesh != null and mmi.multimesh.mesh != null:
			lista.append(mmi.multimesh.mesh)
	return lista


func _otimizar_instancia(mi: MeshInstance3D) -> void:
	if mi.mesh == null:
		return
	if mi.skin != null:
		_notar_mats_malha(mi)
		return
	if "niveis" in mi:
		var niveis: Array = mi.niveis
		for i in niveis.size():
			if niveis[i] is Mesh:
				niveis[i] = _otimizar_malha(niveis[i] as Mesh, mi.material_override)
		mi.niveis = niveis
		if mi.mesh != null:
			mi.mesh = _otimizar_malha(mi.mesh, mi.material_override)
	else:
		mi.mesh = _otimizar_malha(mi.mesh, mi.material_override)
	_notar_mats_malha(mi)


func _notar_mats_malha(mi: MeshInstance3D) -> void:
	_notar_mat(mi.material_override)
	if mi.mesh == null:
		return
	for s in mi.mesh.get_surface_count():
		_notar_mat(mi.mesh.surface_get_material(s))
		_notar_mat(mi.get_surface_override_material(s))


func _notar_mat(mat: Material) -> void:
	if mat == null:
		return
	if mat is ShaderMaterial:
		var sm := mat as ShaderMaterial
		if sm.shader != null and _shader_pede_tintas(sm.shader):
			if not _mats_tintas.has(sm):
				_mats_tintas.append(sm)
	if mat.next_pass != null:
		_notar_mat(mat.next_pass)


func _shader_pede_tintas(shader: Shader) -> bool:
	if shader == null:
		return false
	for u: Dictionary in shader.get_shader_uniform_list():
		if str(u.name) == "tintas":
			return true
	return false


func _otimizar_malha(malha: Mesh, override: Material) -> Mesh:
	if malha == null:
		return malha
	var id := malha.get_instance_id()
	if _feitas.has(id):
		return _feitas[id]
	if malha is PrimitiveMesh:
		var st := SurfaceTool.new()
		st.create_from(malha, 0)
		malha = st.commit()
	if not (malha is ArrayMesh):
		_feitas[id] = malha
		return malha
	var am := malha as ArrayMesh
	if _tem_pele(am):
		_feitas[id] = am
		return am
	var nova := ArrayMesh.new()
	nova.resource_name = am.resource_name
	for s in am.get_surface_count():
		var arr: Array = am.surface_get_arrays(s)
		if arr.is_empty() or arr[Mesh.ARRAY_VERTEX] == null:
			continue
		var mat: Material = override if override != null else am.surface_get_material(s)
		arr = _tirar_atributos(arr, mat)
		arr = _garantir_tangentes(arr)
		var flags := 0
		var caixa := AABB()
		var verts: PackedVector3Array = arr[Mesh.ARRAY_VERTEX]
		if verts.size() > 0:
			caixa = AABB(verts[0], Vector3.ZERO)
			for p: Vector3 in verts:
				caixa = caixa.expand(p)
		# Malha enorme (serras, mar) fica em 32 bits: 16 bits no AABB grande desloca demais.
		var cabe_16 := caixa.size.length() <= 80.0
		if cabe_16 and arr[Mesh.ARRAY_NORMAL] != null and arr[Mesh.ARRAY_TANGENT] != null:
			flags = Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES
		elif cabe_16 and arr[Mesh.ARRAY_NORMAL] == null:
			flags = Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES
		nova.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr, [], {}, flags)
		nova.surface_set_material(nova.get_surface_count() - 1, am.surface_get_material(s))
	if nova.get_surface_count() == 0:
		_feitas[id] = am
		return am
	_feitas[id] = nova
	_feitas[nova.get_instance_id()] = nova
	return nova


func _tem_pele(am: ArrayMesh) -> bool:
	for s in am.get_surface_count():
		var f := am.surface_get_format(s)
		if f & Mesh.ARRAY_FORMAT_BONES or f & Mesh.ARRAY_FORMAT_WEIGHTS:
			return true
	return false


func _tirar_atributos(arr: Array, mat: Material) -> Array:
	var uso := _uso(mat)
	if not uso.cor:
		arr[Mesh.ARRAY_COLOR] = null
	if not uso.uv:
		arr[Mesh.ARRAY_TEX_UV] = null
	if not uso.uv2:
		arr[Mesh.ARRAY_TEX_UV2] = null
	if not uso.tangente and arr[Mesh.ARRAY_NORMAL] == null:
		arr[Mesh.ARRAY_TANGENT] = null
	return arr


func _uso(mat: Material) -> Dictionary:
	var uso := {"cor": true, "uv": true, "uv2": false, "tangente": false}
	if mat == null:
		return uso
	if mat is ShaderMaterial:
		var shader := (mat as ShaderMaterial).shader
		if shader == null:
			return uso
		var codigo := shader.code
		uso.cor = "COLOR" in codigo
		uso.uv2 = "UV2" in codigo
		uso.uv = "UV" in codigo.replace("UV2", "")
		uso.tangente = "TANGENT" in codigo or "BINORMAL" in codigo
		# Includes: o código do shader pode estar só no include.
		if "pigmento" in codigo or "mansarda" in codigo or "toon" in codigo:
			uso.cor = true
			uso.uv = true
		if "pintura.gdshader" in str(shader.resource_path) or "personagem" in str(shader.resource_path):
			uso.uv = true
			uso.uv2 = true
			uso.cor = true
	elif mat is BaseMaterial3D:
		var bm := mat as BaseMaterial3D
		uso.cor = bm.vertex_color_use_as_albedo
		uso.uv = bm.albedo_texture != null or bm.normal_texture != null
		uso.uv2 = false
		uso.tangente = bm.normal_enabled
	return uso


func _garantir_tangentes(arr: Array) -> Array:
	if arr[Mesh.ARRAY_NORMAL] == null:
		return arr
	if arr[Mesh.ARRAY_TANGENT] != null:
		return arr
	if arr[Mesh.ARRAY_TEX_UV] == null:
		var n: int = (arr[Mesh.ARRAY_VERTEX] as PackedVector3Array).size()
		var uv := PackedVector2Array()
		uv.resize(n)
		arr[Mesh.ARRAY_TEX_UV] = uv
	var st := SurfaceTool.new()
	st.create_from_arrays(arr)
	st.generate_tangents()
	return st.commit_to_arrays()


func _juntar_repetidas(no: Node) -> void:
	_juntar_um(no)
	for filho: Node in no.get_children():
		_juntar_repetidas(filho)


func _juntar_um(no: Node) -> void:
	if not (no is MeshInstance3D):
		return
	var mi := no as MeshInstance3D
	if mi.mesh == null or mi.skin != null:
		return
	if mi.get_child_count() > 0:
		return
	if not (mi.mesh is ArrayMesh):
		return
	var chave := _assinatura(mi.mesh as ArrayMesh)
	if chave == "":
		return
	if _partilha.has(chave):
		var viva: Mesh = _partilha[chave]
		if viva != null and viva != mi.mesh:
			mi.mesh = viva
	else:
		_partilha[chave] = mi.mesh


func _assinatura(am: ArrayMesh) -> String:
	if am.get_surface_count() == 0:
		return ""
	var ctx := HashingContext.new()
	ctx.start(HashingContext.HASH_SHA256)
	ctx.update(str(am.get_surface_count()).to_utf8_buffer())
	for s in am.get_surface_count():
		var arr: Array = am.surface_get_arrays(s)
		var v: Variant = arr[Mesh.ARRAY_VERTEX]
		if v is PackedVector3Array:
			ctx.update((v as PackedVector3Array).to_byte_array())
		var ix: Variant = arr[Mesh.ARRAY_INDEX]
		if ix is PackedInt32Array:
			ctx.update((ix as PackedInt32Array).to_byte_array())
		var mat := am.surface_get_material(s)
		ctx.update(str(mat.get_instance_id() if mat != null else 0).to_utf8_buffer())
	return ctx.finish().hex_encode()


func _purgar() -> void:
	var vivos: Array[Node] = []
	for item: Node in _nos:
		if is_instance_valid(item):
			vivos.append(item)
	_nos = vivos
	var mortos: Array = []
	for id: Variant in _guardadas.keys():
		if not is_instance_id_valid(int(id)):
			mortos.append(id)
	for id2: Variant in mortos:
		_guardadas.erase(id2)
	# So larga o cache quando a cena anterior já saiu. No meio da abertura
	# há nos mortos e malhas guardadas: apagar _cpu impede o restauro.
	if mortos.size() > 0 and _guardadas.is_empty():
		_cpu.clear()
		_refs.clear()
		_feitas.clear()
		_partilha.clear()
		_largar_caches()


func _largar_caches() -> void:
	Kit.malhas.clear()
	Kit.tinta = null
	var objetos: Script = load("res://mundo/kit/objetos.gd")
	if objetos != null:
		objetos._malhas.clear()
	var casario: Script = load("res://mundo/cidade/casario_kit.gd")
	if casario != null:
		casario.tintas.clear()


func _atualizar_salas() -> void:
	var sala := _sala_atual()
	_purgar()
	_aplicar_sala(get_tree().root, sala)
	_atualizar_longe()


func _sala_atual() -> String:
	var oficina := _achar_oficina()
	if oficina != null:
		var modo: Variant = oficina.get("modo")
		if modo == &"sala" or modo == &"olhar" or modo == "sala" or modo == "olhar":
			return "oficina"
	var festa := _achar_festa()
	if festa != null:
		var modo_f: Variant = festa.get("modo")
		if str(modo_f) in ["sala", "cozinha", "prato", "fim"]:
			return "taverna"
	var vila := _achar_vila()
	if vila != null and bool(vila.get("dentro")):
		return "quarto"
	return "fora"


func _achar_vila() -> Node:
	var n := get_tree().root.find_child("Vila", true, false)
	if n != null:
		return n
	for c: Node in get_tree().root.get_children():
		if "vila" in c and c.vila != null:
			return c.vila
		var porto := c.get_node_or_null("Porto")
		if porto != null and "vila" in porto:
			return porto.vila
	return null


func _achar_festa() -> Node:
	for c: Node in get_tree().root.get_children():
		if c.get_script() != null and str(c.get_script().resource_path).ends_with("festa/festa.gd"):
			return c
		if c.name == "Festa":
			return c
	return get_tree().root.find_child("Festa", true, false)


func _achar_oficina() -> Node:
	for c: Node in get_tree().root.get_children():
		if c.name == "Oficina" or (c.get_script() != null and str(c.get_script().resource_path).ends_with("oficina_pai/oficina.gd")):
			return c
	return get_tree().root.find_child("Oficina", true, false)


func _aplicar_sala(_no: Node, sala: String) -> void:
	var vivos: Array[Node] = []
	for item: Node in _nos:
		if not is_instance_valid(item):
			continue
		vivos.append(item)
		if _precisa_agora(item, sala):
			_repor_no(item)
		else:
			_soltar_no(item)
	_nos = vivos


func _precisa_agora(no: Node, sala: String) -> bool:
	if _e_corpo(no):
		return true
	if sala == "quarto":
		return _sob_nome(no, "Quarto") or _sob_personagem(no)
	if sala == "taverna":
		return _sob_nome(no, "Interior") or _sob_personagem(no)
	if sala == "oficina":
		return _sob_nome(no, "Interior") or _sob_personagem(no)
	# Fora: o quarto fechado não precisa de malha.
	if _sob_nome(no, "Quarto"):
		var vila := _achar_vila()
		return vila != null and bool(vila.get("dentro"))
	if _sob_nome(no, "Interior"):
		var pai := no
		while pai != null:
			if pai.name == "Interior" and not pai.visible:
				return false
			pai = pai.get_parent()
	return true


func _e_corpo(no: Node) -> bool:
	return _sob_personagem(no)


func _sob_personagem(no: Node) -> bool:
	var p := no
	while p != null:
		if p.is_in_group(&"jogador") or p.name in ["Menino", "Mico", "Corpo"]:
			return true
		if p is CharacterBody3D:
			return true
		p = p.get_parent()
	return false


func _sob_nome(no: Node, nome: String) -> bool:
	var p := no
	while p != null:
		if str(p.name) == nome:
			return true
		p = p.get_parent()
	return false


func _atualizar_longe() -> void:
	var sala := _sala_atual()
	if sala != "fora":
		return
	var cam := get_viewport().get_camera_3d()
	if cam == null:
		return
	var olho := cam.global_position
	for no: Node in _nos:
		if not is_instance_valid(no) or _e_corpo(no):
			continue
		if _sob_nome(no, "Quarto") or _sob_nome(no, "Interior"):
			continue
		if not (no is Node3D):
			continue
		var n3 := no as Node3D
		var centro := n3.global_position
		if no is MeshInstance3D:
			var mi := no as MeshInstance3D
			if mi.mesh != null and mi.mesh.get_surface_count() > 0:
				centro = n3.global_transform * mi.get_aabb().get_center()
		var d := olho.distance_to(centro)
		var id := no.get_instance_id()
		if _guardadas.has(id):
			if d <= PERTO:
				_repor_no(no)
		elif d >= LONGE and _malha_grande(no):
			_soltar_no(no)


func _malha_grande(no: Node) -> bool:
	var malha: Mesh = null
	if no is MeshInstance3D:
		malha = (no as MeshInstance3D).mesh
	elif no is MultiMeshInstance3D and (no as MultiMeshInstance3D).multimesh != null:
		malha = (no as MultiMeshInstance3D).multimesh.mesh
	if malha == null:
		return false
	var verts := 0
	for s in malha.get_surface_count():
		if malha is ArrayMesh:
			verts += (malha as ArrayMesh).surface_get_array_len(s)
		else:
			verts += 1000
	return verts >= 800


func _soltar_no(no: Node) -> void:
	var id := no.get_instance_id()
	if _guardadas.has(id):
		return
	if no is MeshInstance3D:
		var mi := no as MeshInstance3D
		if mi.mesh == null:
			return
		_guardadas[id] = {"mesh": mi.mesh, "malhas": _malhas_do_no(mi)}
		for malha: Mesh in _guardadas[id].malhas:
			_soltar_ref(malha)
	elif no is MultiMeshInstance3D:
		var mmi := no as MultiMeshInstance3D
		if mmi.multimesh == null or mmi.multimesh.mesh == null:
			return
		_guardadas[id] = {"mesh": mmi.multimesh.mesh, "malhas": _malhas_do_no(mmi)}
		_soltar_ref(mmi.multimesh.mesh)
	_talvez_limpar_kit()


func _soltar_ref(malha: Mesh) -> void:
	if malha == null:
		return
	var mid := malha.get_instance_id()
	_refs[mid] = int(_refs.get(mid, 1)) - 1
	if int(_refs[mid]) <= 0:
		_esvaziar_malha(malha)


func _repor_no(no: Node) -> void:
	var id := no.get_instance_id()
	if not _guardadas.has(id):
		return
	var g: Dictionary = _guardadas[id]
	var lista: Array = g.get("malhas", [])
	if lista.is_empty() and g.mesh is Mesh:
		lista = [g.mesh]
	for malha: Variant in lista:
		if malha is Mesh:
			_encher_malha(malha as Mesh)
			var mid := (malha as Mesh).get_instance_id()
			_refs[mid] = int(_refs.get(mid, 0)) + 1
	if no is MeshInstance3D:
		var mi := no as MeshInstance3D
		if mi.mesh == null:
			mi.mesh = g.mesh
	elif no is MultiMeshInstance3D:
		var mmi := no as MultiMeshInstance3D
		if mmi.multimesh != null and mmi.multimesh.mesh == null:
			mmi.multimesh.mesh = g.mesh
	_guardadas.erase(id)


func _malha_ainda_usada(malha: Mesh, excepto: Node) -> bool:
	if malha == null:
		return false
	return _usada_em(get_tree().root, malha, excepto)


func _usada_em(no: Node, malha: Mesh, excepto: Node) -> bool:
	if no != excepto and not _guardadas.has(no.get_instance_id()):
		if no is MeshInstance3D and (no as MeshInstance3D).mesh == malha:
			return true
		if no is MultiMeshInstance3D:
			var mm := (no as MultiMeshInstance3D).multimesh
			if mm != null and mm.mesh == malha:
				return true
		if "niveis" in no:
			for lod: Variant in no.niveis:
				if lod == malha:
					return true
	for filho: Node in no.get_children():
		if _usada_em(filho, malha, excepto):
			return true
	return false


func _esvaziar_malha(malha: Mesh) -> void:
	if malha == null or not (malha is ArrayMesh):
		return
	var am := malha as ArrayMesh
	var mid := am.get_instance_id()
	if _cpu.has(mid):
		if am.get_surface_count() > 0:
			am.clear_surfaces()
		return
	if am.get_surface_count() == 0:
		return
	var superf: Array = []
	for s in am.get_surface_count():
		superf.append({
			"arrays": am.surface_get_arrays(s),
			"mat": am.surface_get_material(s),
			"formato": am.surface_get_format(s),
		})
	_cpu[mid] = superf
	am.clear_surfaces()


func _encher_malha(malha: Mesh) -> void:
	if malha == null or not (malha is ArrayMesh):
		return
	var am := malha as ArrayMesh
	var mid := am.get_instance_id()
	if not _cpu.has(mid):
		return
	if am.get_surface_count() > 0:
		_cpu.erase(mid)
		return
	var superf: Array = _cpu[mid]
	for item: Dictionary in superf:
		var arr: Array = item.arrays
		var flags := 0
		var fmt: int = int(item.formato)
		if fmt & Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES:
			flags = Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES
		am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr, [], {}, flags)
		am.surface_set_material(am.get_surface_count() - 1, item.mat)


func _talvez_limpar_kit() -> void:
	var sala := _sala_atual()
	if sala in ["quarto", "taverna", "oficina"]:
		Kit.malhas.clear()


func _atualizar_tintas() -> void:
	var precisa := _tintas_precisas()
	if precisa:
		_ligar_tintas()
	else:
		_desligar_tintas()


func _tintas_precisas() -> bool:
	var sala := _sala_atual()
	if sala in ["taverna", "oficina"]:
		return false
	_varrer_mats(get_tree().root)
	for sm: ShaderMaterial in _mats_tintas:
		if not is_instance_valid(sm):
			continue
		if _material_visivel(sm):
			return true
	return false


func _material_visivel(mat: Material) -> bool:
	for no: Node in _nos:
		if not is_instance_valid(no) or not (no is GeometryInstance3D):
			continue
		if not (no as GeometryInstance3D).is_visible_in_tree():
			continue
		if no is MeshInstance3D:
			var mi := no as MeshInstance3D
			if mi.material_override == mat:
				return true
			if mi.mesh != null:
				for s in mi.mesh.get_surface_count():
					if mi.mesh.surface_get_material(s) == mat or mi.get_surface_override_material(s) == mat:
						return true
		elif no is MultiMeshInstance3D:
			var mmi := no as MultiMeshInstance3D
			if mmi.material_override == mat:
				return true
			if mmi.multimesh != null and mmi.multimesh.mesh != null:
				for s in mmi.multimesh.mesh.get_surface_count():
					if mmi.multimesh.mesh.surface_get_material(s) == mat:
						return true
	return false


func _desligar_tintas() -> void:
	if not _tintas_ligadas and not Atlas.carregado():
		return
	_varrer_mats(get_tree().root)
	for sm: ShaderMaterial in _mats_tintas:
		if is_instance_valid(sm):
			sm.set_shader_parameter("tintas", null)
	Kit.tinta = null
	Atlas.largar()
	_tintas_ligadas = false


func _ligar_tintas() -> void:
	if _tintas_ligadas and Atlas.carregado():
		return
	var tex := Atlas.obter()
	_varrer_mats(get_tree().root)
	for sm: ShaderMaterial in _mats_tintas:
		if is_instance_valid(sm):
			sm.set_shader_parameter("tintas", tex)
	_tintas_ligadas = true


func _varrer_mats(no: Node) -> void:
	if no is MeshInstance3D:
		_notar_mats_malha(no as MeshInstance3D)
	elif no is MultiMeshInstance3D:
		var mmi := no as MultiMeshInstance3D
		_notar_mat(mmi.material_override)
		if mmi.multimesh != null and mmi.multimesh.mesh != null:
			for s in mmi.multimesh.mesh.get_surface_count():
				_notar_mat(mmi.multimesh.mesh.surface_get_material(s))
	elif no is GeometryInstance3D:
		_notar_mat((no as GeometryInstance3D).material_override)
	elif no is WorldEnvironment:
		var we := no as WorldEnvironment
		if we.environment != null and we.environment.sky != null:
			_notar_mat(we.environment.sky.sky_material)
	for filho: Node in no.get_children():
		_varrer_mats(filho)
