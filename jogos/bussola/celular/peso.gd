extends Node
## Perfil leve só no celular. O PC não passa por aqui.
## Cada nó é tratado uma vez, quando entra. A erva e as plantas pequenas
## rareiam espalhadas; peça de construção fica inteira.

const FRACAO_MALHA := 0.42
const ALCANCE := 0.62
const MAR_SUB := 72
const LIMITE_PINTURA := 1024
const LIMITE_MAPA := 1024

const PLANTAS := [
	"Erva", "Tufo", "Primaveras", "Bromelias", "Canteiros", "Margaridas", "Frestas",
	"Hibiscos", "CampinasDePedra", "Mangue", "Capoeira", "RelvaFalesia", "MoitasFalesia",
	"FolhasSoltas", "flor", "coral", "feto", "arbusto", "trepadeira", "beiral", "junco",
]

var tempo_us := 0
var _base := false
var _mapas := {}


func _ready() -> void:
	process_priority = 90
	get_tree().node_added.connect(_ao_entrar)
	_base_leve()
	_tratar_arvore(get_tree().root)
	_encolher_texturas.call_deferred(get_tree().root)


func _process(_delta: float) -> void:
	var t0 := Time.get_ticks_usec()
	_base_leve()
	tempo_us = Time.get_ticks_usec() - t0


func _ao_entrar(no: Node) -> void:
	_tratar_um(no)
	# O material do personagem nasce no _ready, depois de entrar na arvore.
	_encolher_no.call_deferred(no)


func _base_leve() -> void:
	if _base:
		return
	_base = true
	var vp := get_viewport()
	if vp != null:
		vp.scaling_3d_scale = 0.70
		vp.msaa_3d = Viewport.MSAA_DISABLED
		vp.screen_space_aa = Viewport.SCREEN_SPACE_AA_DISABLED
		vp.use_taa = false
	var sol := _achar_sol(get_tree().root)
	if sol != null:
		sol.directional_shadow_max_distance = minf(sol.directional_shadow_max_distance, 42.0)
		sol.shadow_blur = minf(sol.shadow_blur, 0.6)
	# 1024 no atlas direcional custava ~33 MB no quarto. 512 cabe no celular.
	RenderingServer.directional_shadow_atlas_set_size(512, true)


func _achar_sol(no: Node) -> DirectionalLight3D:
	if no is DirectionalLight3D:
		return no as DirectionalLight3D
	for filho: Node in no.get_children():
		var achado := _achar_sol(filho)
		if achado != null:
			return achado
	return null


func _tratar_arvore(no: Node) -> void:
	_tratar_um(no)
	for filho: Node in no.get_children():
		_tratar_arvore(filho)


func _tratar_um(no: Node) -> void:
	if no.has_meta(&"peso_celular"):
		return
	if no is MultiMeshInstance3D:
		var mi := no as MultiMeshInstance3D
		if mi.multimesh == null:
			return
		no.set_meta(&"peso_celular", true)
		if _e_planta(mi):
			_aliviar_planta(mi)
		return
	if no is MeshInstance3D:
		_aliviar_malha(no as MeshInstance3D)
	elif no is GPUParticles3D:
		var p := no as GPUParticles3D
		no.set_meta(&"peso_celular", true)
		p.amount = maxi(4, int(p.amount * FRACAO_MALHA))
	elif no is GeometryInstance3D:
		var g := no as GeometryInstance3D
		if g.visibility_range_end > 0.0:
			no.set_meta(&"peso_celular", true)
			g.visibility_range_end *= ALCANCE


func _e_planta(mi: MultiMeshInstance3D) -> bool:
	var nome := str(mi.name)
	if nome in PLANTAS:
		return true
	# Godot renomeia irmãos repetidos: Tufo2, Tufo3...
	if nome.begins_with("Tufo") or nome.begins_with("Erva"):
		return true
	var pai := mi.get_parent()
	if pai != null and str(pai.name) in ["Prado", "Erva", "Jardim"]:
		return true
	return false


func _aliviar_planta(mi: MultiMeshInstance3D) -> void:
	var mm := mi.multimesh
	if mm != null and mm.instance_count > 8:
		_espalhar(mm, FRACAO_MALHA)
	if mi.visibility_range_end > 0.0:
		mi.visibility_range_end *= ALCANCE
	else:
		mi.visibility_range_end = 28.0
		mi.visibility_range_end_margin = 4.0


func _espalhar(mm: MultiMesh, fracao: float) -> void:
	var n := mm.instance_count
	var fica := maxi(4, int(round(float(n) * fracao)))
	if fica >= n:
		return
	var xf: Array[Transform3D] = []
	var cores: Array[Color] = []
	var dados: Array[Color] = []
	xf.resize(fica)
	if mm.use_colors:
		cores.resize(fica)
	if mm.use_custom_data:
		dados.resize(fica)
	for j in fica:
		var i := int(j * n / fica)
		xf[j] = mm.get_instance_transform(i)
		if mm.use_colors:
			cores[j] = mm.get_instance_color(i)
		if mm.use_custom_data:
			dados[j] = mm.get_instance_custom_data(i)
	mm.instance_count = fica
	mm.visible_instance_count = -1
	for j in fica:
		mm.set_instance_transform(j, xf[j])
		if mm.use_colors:
			mm.set_instance_color(j, cores[j])
		if mm.use_custom_data:
			mm.set_instance_custom_data(j, dados[j])


func _aliviar_malha(malha: MeshInstance3D) -> void:
	if malha.name == "Mar" and malha.mesh is PlaneMesh:
		malha.set_meta(&"peso_celular", true)
		var plano := (malha.mesh as PlaneMesh).duplicate() as PlaneMesh
		plano.subdivide_width = mini(plano.subdivide_width, MAR_SUB)
		plano.subdivide_depth = mini(plano.subdivide_depth, MAR_SUB)
		malha.mesh = plano
		return
	if malha.visibility_range_end > 0.0:
		malha.set_meta(&"peso_celular", true)
		malha.visibility_range_end *= ALCANCE


func _encolher_texturas(no: Node) -> void:
	_encolher_no(no)
	for filho: Node in no.get_children():
		_encolher_texturas(filho)


func _encolher_no(no: Node) -> void:
	if no is MeshInstance3D:
		var mi := no as MeshInstance3D
		if mi.mesh != null:
			for s in mi.mesh.get_surface_count():
				_encolher_mat(mi.mesh.surface_get_material(s))
				_encolher_mat(mi.get_surface_override_material(s))
		_encolher_mat(mi.material_override)
	elif no is MultiMeshInstance3D:
		var mmi := no as MultiMeshInstance3D
		if mmi.multimesh != null and mmi.multimesh.mesh != null:
			var malha := mmi.multimesh.mesh
			for s in malha.get_surface_count():
				_encolher_mat(malha.surface_get_material(s))
		_encolher_mat(mmi.material_override)
	elif no is GeometryInstance3D:
		_encolher_mat((no as GeometryInstance3D).material_override)


func _encolher_mat(mat: Material) -> void:
	if mat == null:
		return
	if mat is ShaderMaterial:
		var sm := mat as ShaderMaterial
		if sm.shader != null:
			for u: Dictionary in sm.shader.get_shader_uniform_list():
				var v: Variant = sm.get_shader_parameter(str(u.name))
				if v is Texture2D:
					var nova := _mapa_leve(v as Texture2D)
					if nova != v:
						sm.set_shader_parameter(str(u.name), nova)
	elif mat is BaseMaterial3D:
		var bm := mat as BaseMaterial3D
		bm.albedo_texture = _mapa_leve(bm.albedo_texture)
		bm.normal_texture = _mapa_leve(bm.normal_texture)
		bm.orm_texture = _mapa_leve(bm.orm_texture)
		bm.roughness_texture = _mapa_leve(bm.roughness_texture)
		bm.metallic_texture = _mapa_leve(bm.metallic_texture)
		bm.emission_texture = _mapa_leve(bm.emission_texture)
	if mat.next_pass != null:
		_encolher_mat(mat.next_pass)


func _mapa_leve(tex: Texture2D) -> Texture2D:
	if tex == null:
		return tex
	var w := tex.get_width()
	var h := tex.get_height()
	var lado := maxi(w, h)
	var limite := LIMITE_MAPA
	var caminho := tex.resource_path
	if "pintura" in caminho or lado >= 4096:
		limite = LIMITE_PINTURA
	if lado <= limite:
		return tex
	var chave := tex.get_rid().get_id()
	if _mapas.has(chave):
		return _mapas[chave]
	var img := tex.get_image()
	if img == null:
		return tex
	if img.is_compressed():
		img.decompress()
	var escala := float(limite) / float(lado)
	var nw := maxi(1, int(round(float(w) * escala)))
	var nh := maxi(1, int(round(float(h) * escala)))
	img.resize(nw, nh, Image.INTERPOLATE_LANCZOS)
	img.generate_mipmaps()
	var nova := ImageTexture.create_from_image(img)
	_mapas[chave] = nova
	return nova
