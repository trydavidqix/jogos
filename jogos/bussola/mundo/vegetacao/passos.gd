extends Node
## O pé atual e quatro amostras de contato. Ao saltar, os contatos antigos continuam cedendo.
const INTERVALO := .145
const VAZIO := Vector4(0., -1000., 0., 0.)
const CHAVES := [&"passos_menino", &"passos_mico"]
var _pes: Array[CharacterBody3D] = [null, null]
var _historico := [[], []]
var _relogio := 0.0

func _enter_tree() -> void:
	name = "Passos"
	for chave: StringName in CHAVES:
		if not Engine.has_meta(chave) and not ProjectSettings.has_setting("shader_globals/" + chave):
			RenderingServer.global_shader_parameter_add(chave, RenderingServer.GLOBAL_VAR_TYPE_MAT4, Projection(VAZIO, VAZIO, VAZIO, VAZIO))
			Engine.set_meta(chave, true)

func _process(delta: float) -> void:
	if not is_instance_valid(_pes[0]):
		_pes[0] = get_tree().get_first_node_in_group(&"jogador") as CharacterBody3D
	if not is_instance_valid(_pes[1]) and is_instance_valid(_pes[0]):
		_pes[1] = _pes[0].get_parent().get_node_or_null("Mico") as CharacterBody3D
	_relogio += delta
	for i in 2:
		var corpo := _pes[i]
		var agora := VAZIO
		if is_instance_valid(corpo) and corpo.collision_layer != 0 and corpo.is_on_floor():
			var p := corpo.global_position
			agora = Vector4(p.x,p.y,p.z,1.)
		var h: Array = _historico[i]
		if h.is_empty() or delta > .3:
			h.assign([agora,agora,agora,agora])
		if _relogio >= INTERVALO:
			h.push_front(agora)
			h.pop_back()
		var t := fmod(_relogio, INTERVALO) / INTERVALO
		var trilha := Projection(agora, _passo(h[1],h[0],t,.81), _passo(h[2],h[1],t,.48), _passo(h[3],h[2],t,.18))
		RenderingServer.global_shader_parameter_set(CHAVES[i], trilha)
	_relogio = fmod(_relogio, INTERVALO)

func _passo(a: Vector4, b: Vector4, t: float, peso: float) -> Vector4:
	var p := a.lerp(b, t)
	if a.w*b.w==0. or a.distance_squared_to(b)>5.:
		p = a if a.w>0. else b
		p.w = lerpf(a.w,b.w,t)
	p.w *= peso
	return p
