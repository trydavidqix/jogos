extends Node
## Perfil leve só no celular. O PC não passa por aqui.

const FRACAO_MALHA := 0.42
const ALCANCE := 0.62
const MAR_SUB := 72

var _base := false
var _relogio := 0.0


func _ready() -> void:
	process_priority = 90
	_base_leve()


func _process(delta: float) -> void:
	_base_leve()
	_relogio -= delta
	if _relogio > 0.0:
		return
	_relogio = 0.45
	_aliviar(get_tree().root)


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


func _achar_sol(no: Node) -> DirectionalLight3D:
	if no is DirectionalLight3D:
		return no as DirectionalLight3D
	for filho: Node in no.get_children():
		var achado := _achar_sol(filho)
		if achado != null:
			return achado
	return null


func _aliviar(no: Node) -> void:
	if no.has_meta(&"peso_celular"):
		for filho: Node in no.get_children():
			_aliviar(filho)
		return
	if no is MultiMeshInstance3D:
		_aliviar_multi(no as MultiMeshInstance3D)
	elif no is MeshInstance3D:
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
	for filho: Node in no.get_children():
		_aliviar(filho)


func _aliviar_multi(mi: MultiMeshInstance3D) -> void:
	mi.set_meta(&"peso_celular", true)
	var mm := mi.multimesh
	if mm != null and mm.instance_count > 8:
		mm.visible_instance_count = maxi(4, int(mm.instance_count * FRACAO_MALHA))
	if mi.visibility_range_end > 0.0:
		mi.visibility_range_end *= ALCANCE
	else:
		mi.visibility_range_end = 28.0
		mi.visibility_range_end_margin = 4.0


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
