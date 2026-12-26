class_name Dupla
extends Node
## Coordena a troca de controlo entre o menino (Jogador) e o mico (Companheiro),
## o voo suave da camara, ocupacao em tarefas e assobio para chamar o outro.

const _ControleMico := preload("controle_mico.gd")

signal trocou(quem: StringName)
signal assobiou(quem: StringName)
signal chegou(quem: StringName)

var ativa: bool = false:
	set(valor):
		if ativa == valor:
			return
		ativa = valor
		if not ativa:
			_restaurar_padrao()

var pode_trocar: Callable = Callable()

var _menino: Jogador
var _mico: Companheiro
var _camera: CameraOrbital
var _controle_mico: _ControleMico

var _atual: StringName = &"menino"
var _destino: StringName = &"menino"
var _ocupado_menino: bool = false
var _ocupado_mico: bool = false

# Parametros da camara para menino vs mico
var _cam_desloc_menino: Vector3 = Vector3(0.0, 1.5, 0.0)
var _cam_dist_menino: float = 5.0
var _cam_dist_min_menino: float = 2.5
var _cam_desloc_mico: Vector3 = Vector3(0.0, 0.58, 0.0)
var _cam_dist_mico: float = 2.7
var _cam_dist_min_mico: float = 1.4

# Estado do voo da camara
var _voando: bool = false
var _voo_t: float = 0.0
var _voo_dur: float = 0.5
var _voo_de_pos: Vector3 = Vector3.ZERO
var _voo_para_pos: Vector3 = Vector3.ZERO
var _voo_longe: bool = false
var _voo_arco: float = 0.6
var _voo_guinada_de: float = 0.0
var _voo_guinada_para: float = 0.0
var _voo_inc_de: float = -0.28
var _voo_inc_para: float = -0.28
var _voo_dist_de: float = 5.0
var _voo_dist_para: float = 2.7

# Estado do assobio
var _assobio_ativo: bool = false
var _assobio_quem: StringName = &""

# Controle de borda de entrada (sem repeticao)
var _trocar_antes: bool = false
var _assobiar_antes: bool = false


static func garantir_acoes() -> void:
	_criar_acao(&"trocar", 0.2, [
		_tecla(KEY_Q), _botao_controle(JOY_BUTTON_LEFT_SHOULDER),
	])
	_criar_acao(&"assobiar", 0.2, [
		_tecla(KEY_T), _botao_controle(JOY_BUTTON_RIGHT_SHOULDER),
	])


static func _criar_acao(nome: StringName, zona_morta: float, eventos: Array[InputEvent]) -> void:
	if not InputMap.has_action(nome):
		InputMap.add_action(nome, zona_morta)
	for evento: InputEvent in eventos:
		if evento != null and not InputMap.action_has_event(nome, evento):
			InputMap.action_add_event(nome, evento)


static func _tecla(codigo: Key) -> InputEventKey:
	var e: InputEventKey = InputEventKey.new()
	e.physical_keycode = codigo
	return e


static func _botao_controle(botao: JoyButton) -> InputEventJoypadButton:
	var e: InputEventJoypadButton = InputEventJoypadButton.new()
	e.device = -1
	e.button_index = botao
	return e


func _ready() -> void:
	garantir_acoes()


func preparar(menino: Jogador, mico: Companheiro, camera: CameraOrbital) -> void:
	garantir_acoes()
	_menino = menino
	_mico = mico
	_camera = camera

	if _camera != null:
		_cam_desloc_menino = _camera.deslocamento_alvo
		_cam_dist_menino = _camera.distancia_base
		_cam_dist_min_menino = _camera.distancia_min
		_cam_desloc_mico = Vector3(0.0, minf(0.58, _cam_desloc_menino.y * 0.56), 0.0)
		_cam_dist_mico = clampf(_cam_dist_menino * 0.65, 2.0, maxf(_cam_dist_menino - 0.6, 2.0))
		_cam_dist_min_mico = minf(1.4, _cam_dist_min_menino)
		if _camera.braco != null and _mico != null:
			_camera.braco.add_excluded_object(_mico.get_rid())

	if _controle_mico == null:
		_controle_mico = _ControleMico.new()
		_controle_mico.name = "ControleMico"
		add_child(_controle_mico)
	_controle_mico.configurar(_mico, _camera, _menino)
	_controle_mico.ativar(false)

	_atual = &"menino"
	_destino = &"menino"
	_voando = false
	_assobio_ativo = false
	_ocupado_menino = false
	_ocupado_mico = false
	_trocar_antes = Input.is_action_pressed(&"trocar")
	_assobiar_antes = Input.is_action_pressed(&"assobiar")


func atual() -> StringName:
	return _atual


func trocar() -> bool:
	var alvo: StringName = &"mico" if _atual == &"menino" else &"menino"
	return controlar(alvo)


func controlar(quem: StringName) -> bool:
	if not ativa or _voando:
		return false
	if not _referencias_validas():
		return false
	if quem != &"menino" and quem != &"mico":
		return false
	if quem == _atual:
		return false
	if pode_trocar.is_valid() and not bool(pode_trocar.call()):
		return false
	if _outra_camera_ativa():
		return false

	# Regras de seguranca do menino: recusa no ar, a nadar ou a escalar
	if _menino_bloqueia_troca():
		return false

	# Regras de seguranca do mico: no ar (ou escalando) recusa
	if _atual == &"mico":
		if _controle_mico.esta_no_ar():
			return false
	else:
		if _mico.estado == Companheiro.Estado.NAS_COSTAS:
			# Mico as costas com o menino em terra firme: desce primeiro
			_mico._descer_das_costas()
			_mico.move_and_slide()
		elif not _mico.is_on_floor() and _mico.estado == Companheiro.Estado.PULANDO:
			return false

	_iniciar_voo(quem)
	return true


func ocupar(quem: StringName, sim: bool) -> void:
	if quem == &"menino":
		_ocupado_menino = sim
		if sim and _assobio_ativo and _assobio_quem == &"menino":
			_assobio_ativo = false
		if sim and _atual != &"menino" and is_instance_valid(_menino):
			_menino.set_physics_process(false)
			_menino.velocity.x = 0.0
			_menino.velocity.z = 0.0
			_menino.velocidade_plana = 0.0
	elif quem == &"mico":
		_ocupado_mico = sim
		if sim and _assobio_ativo and _assobio_quem == &"mico":
			_assobio_ativo = false
		if is_instance_valid(_mico) and _atual == &"menino" and not _voando:
			if sim:
				_mico.set_physics_process(false)
				_mico.velocity.x = 0.0
				_mico.velocity.z = 0.0
				_mico.velocidade_plana = 0.0
			else:
				_mico.set_physics_process(true)


func assobiar() -> void:
	if not ativa or _voando or not _referencias_validas():
		return
	var outro: StringName = &"mico" if _atual == &"menino" else &"menino"
	if outro == &"menino" and _ocupado_menino:
		return
	if outro == &"mico" and _ocupado_mico:
		return
	_assobio_ativo = true
	_assobio_quem = outro
	if outro == &"mico":
		_mico._tempo_jogador_parado = 0.0
		_mico.set_physics_process(true)
	assobiou.emit(outro)


func _unhandled_input(evento: InputEvent) -> void:
	if not ativa or _voando:
		return
	if evento.is_echo():
		return
	if evento.is_action_pressed(&"trocar", false):
		_trocar_antes = true
		trocar()
	elif evento.is_action_pressed(&"assobiar", false):
		_assobiar_antes = true
		assobiar()


func _physics_process(delta: float) -> void:
	if not ativa:
		return
	if not _referencias_validas():
		_voando = false
		return

	var dt: float = minf(delta, 0.05)

	# Suporte a acoes simuladas por Input.action_press sem repetir nem disparar durante voo
	var trocar_agora: bool = Input.is_action_pressed(&"trocar")
	var pedir_troca: bool = trocar_agora and not _trocar_antes
	_trocar_antes = trocar_agora

	var assobiar_agora: bool = Input.is_action_pressed(&"assobiar")
	var pedir_assobio: bool = assobiar_agora and not _assobiar_antes
	_assobiar_antes = assobiar_agora

	if _voando:
		if _outra_camera_ativa():
			_restaurar_padrao(false)
			return
		_atualizar_voo(dt)
		return

	if pedir_troca:
		trocar()
		if _voando:
			return
	elif pedir_assobio:
		assobiar()

	if _atual == &"mico":
		_controle_mico.nivel_agua = _menino.nivel_agua
		if _assobio_ativo and _assobio_quem == &"menino" and not _ocupado_menino:
			_conduzir_menino_ate_mico(dt)
		else:
			_assentar_menino(dt)
	else:
		if _ocupado_mico:
			_assentar_mico_ocupado(dt)
		elif _assobio_ativo and _assobio_quem == &"mico":
			var dist_m: float = Vector2(_mico.global_position.x - _menino.global_position.x, _mico.global_position.z - _menino.global_position.z).length()
			if dist_m <= 2.3 and _mico.is_on_floor():
				_assobio_ativo = false
				chegou.emit(&"mico")


func _iniciar_voo(quem: StringName) -> void:
	_assobio_ativo = false
	_destino = quem
	_voando = true
	_voo_t = 0.0

	# Congela o controlo de ambos ate a camara chegar
	_menino.set_physics_process(false)
	_mico.set_physics_process(false)
	_controle_mico.ativar(false)

	_menino.velocity.x = 0.0
	_menino.velocity.z = 0.0
	_menino.velocidade_plana = 0.0
	if not _ocupado_menino:
		_menino._definir_estado(Jogador.Estado.PARADO)

	_mico.velocity.x = 0.0
	_mico.velocity.z = 0.0
	_mico.velocidade_plana = 0.0
	if not _ocupado_mico:
		_mico._definir_estado(Companheiro.Estado.PARADO)

	_camera.set_physics_process(false)
	_camera.set_process_unhandled_input(false)

	var alvo_no: Node3D = _mico if quem == &"mico" else _menino
	var desloc_para: Vector3 = _cam_desloc_mico if quem == &"mico" else _cam_desloc_menino
	_voo_de_pos = _camera.global_position
	_voo_para_pos = alvo_no.global_position + desloc_para

	var dist: float = _voo_de_pos.distance_to(_voo_para_pos)
	_voo_dur = clampf(0.45 + dist * 0.025, 0.45, 0.90)
	_voo_arco = clampf(0.45 + dist * 0.075, 0.45, 2.2)
	_voo_longe = dist > 14.0  # longe: sobe por cima dos telhados, atravessa e desce
	if _voo_longe:
		_voo_dur = clampf(1.2 + dist * 0.018, 1.4, 2.6)
		_voo_arco = clampf(dist * 0.32, 7.0, 18.0)

	_voo_guinada_de = _camera._guinada
	var guinada_alvo: float = _mico.angulo_frente if quem == &"mico" else _menino.angulo_frente
	# Sem rodar aos saltos: gira apenas parcialmente se a diferenca for grande
	var diff_ang: float = angle_difference(_voo_guinada_de, guinada_alvo)
	_voo_guinada_para = _voo_guinada_de + diff_ang * 0.55

	_voo_inc_de = _camera._inclinacao
	_voo_inc_para = deg_to_rad(-18.0) if quem == &"mico" else deg_to_rad(_camera.inclinacao_padrao_graus)
	_voo_dist_de = _camera.braco.spring_length if _camera.braco != null else _camera.distancia_base
	_voo_dist_para = _cam_dist_mico if quem == &"mico" else _cam_dist_menino


func _atualizar_voo(dt: float) -> void:
	# Mantem o menino e mico assentados sem ler teclado durante o voo
	_assentar_menino(dt)
	_assentar_mico_ocupado(dt)

	var alvo_no: Node3D = _mico if _destino == &"mico" else _menino
	var desloc_para: Vector3 = _cam_desloc_mico if _destino == &"mico" else _cam_desloc_menino
	_voo_para_pos = alvo_no.global_position + desloc_para

	_voo_t = minf(_voo_t + dt / maxf(_voo_dur, 0.01), 1.0)
	var u: float = smoothstep(0.0, 1.0, _voo_t)
	var pos: Vector3 = _voo_de_pos.lerp(_voo_para_pos, u)
	if _voo_longe:
		pos = _voo_de_pos.lerp(_voo_para_pos, smoothstep(0.18, 0.82, _voo_t))
		pos.y += smoothstep(0.0, 0.4, _voo_t) * (1.0 - smoothstep(0.6, 1.0, _voo_t)) * _voo_arco
	else:
		pos.y += sin(PI * u) * _voo_arco
	pos = _elevar_acima_chao(pos)

	_camera.global_position = pos
	_camera._guinada = lerp_angle(_voo_guinada_de, _voo_guinada_para, u)
	_camera._inclinacao = lerpf(_voo_inc_de, _voo_inc_para, u) - (0.45 * sin(PI * _voo_t) if _voo_longe else 0.0)
	_camera.rotation = Vector3(_camera._inclinacao, _camera._guinada, 0.0)
	if _camera.braco != null:
		_camera.braco.spring_length = lerpf(_voo_dist_de, _voo_dist_para, u)

	if _voo_t >= 1.0:
		_concluir_voo()


func _concluir_voo() -> void:
	_voando = false
	_atual = _destino

	var para_mico: bool = _atual == &"mico"
	_camera.alvo = _mico if para_mico else _menino
	_camera.deslocamento_alvo = _cam_desloc_mico if para_mico else _cam_desloc_menino
	_camera.distancia_base = _cam_dist_mico if para_mico else _cam_dist_menino
	_camera.distancia_min = _cam_dist_min_mico if para_mico else _cam_dist_min_menino
	_camera._guinada = _voo_guinada_para
	_camera._inclinacao = _voo_inc_para
	_camera._tempo_sem_mexer = 0.0
	_camera._alinhando_manual = false
	if _camera.braco != null:
		_camera.braco.spring_length = _camera.distancia_base
	_camera.teletransportar()
	_camera.set_physics_process(true)
	_camera.set_process_unhandled_input(true)

	if para_mico:
		_menino.set_physics_process(false)
		_mico.set_physics_process(false)
		_controle_mico.nivel_agua = _menino.nivel_agua
		_controle_mico.ativar(true)
	else:
		_controle_mico.ativar(false)
		# Evita salto ou acao acidental se a tecla ja estava premida
		_menino._saltar_antes = Input.is_action_pressed(&"saltar")
		_menino._agir_antes = Input.is_action_pressed(&"agir")
		_menino._timer_pedido_salto = 0.0
		_menino.velocity = Vector3.ZERO
		_menino.velocidade_plana = 0.0
		_menino.set_physics_process(true)
		_mico.set_physics_process(not _ocupado_mico)

	trocou.emit(_atual)


func _restaurar_padrao(mexer_camera_current: bool = true) -> void:
	_voando = false
	_assobio_ativo = false
	_atual = &"menino"
	_destino = &"menino"

	if _controle_mico != null and is_instance_valid(_controle_mico):
		_controle_mico.ativar(false)

	if is_instance_valid(_menino):
		_menino._saltar_antes = Input.is_action_pressed(&"saltar")
		_menino._agir_antes = Input.is_action_pressed(&"agir")
		_menino._timer_pedido_salto = 0.0
		_menino.velocity = Vector3.ZERO
		_menino.velocidade_plana = 0.0
		_menino.set_physics_process(true)

	if is_instance_valid(_mico):
		_mico.velocity = Vector3.ZERO
		_mico.set_physics_process(true)

	if is_instance_valid(_camera):
		_camera.alvo = _menino
		_camera.deslocamento_alvo = _cam_desloc_menino
		_camera.distancia_base = _cam_dist_menino
		_camera.distancia_min = _cam_dist_min_menino
		if _camera.braco != null:
			_camera.braco.spring_length = _cam_dist_menino
		_camera.set_physics_process(true)
		_camera.set_process_unhandled_input(true)
		_camera.teletransportar()
		if mexer_camera_current and _camera.camera != null:
			_camera.camera.current = true


func _assentar_menino(dt: float) -> void:
	if not is_instance_valid(_menino):
		return
	_menino.velocity.x = 0.0
	_menino.velocity.z = 0.0
	if _menino.is_on_floor():
		_menino.velocity.y = 0.0
	else:
		_menino.velocity.y = maxf(_menino.velocity.y - _menino.gravidade * dt, -_menino.velocidade_queda_maxima)
	_menino.move_and_slide()
	if _menino.is_on_floor():
		_menino.velocity = Vector3.ZERO
	_menino.velocidade_plana = 0.0
	if not _ocupado_menino:
		_menino._definir_estado(Jogador.Estado.PARADO)


func _assentar_mico_ocupado(dt: float) -> void:
	if not is_instance_valid(_mico):
		return
	_mico.velocity.x = 0.0
	_mico.velocity.z = 0.0
	if _mico.is_on_floor():
		_mico.velocity.y = 0.0
	else:
		_mico.velocity.y = maxf(_mico.velocity.y - _mico.gravidade * dt, -26.0)
	_mico.move_and_slide()
	if _mico.is_on_floor():
		_mico.velocity = Vector3.ZERO
	_mico.velocidade_plana = 0.0


func _conduzir_menino_ate_mico(dt: float) -> void:
	var diff: Vector3 = _mico.global_position - _menino.global_position
	var plano: Vector2 = Vector2(diff.x, diff.z)
	var dist: float = plano.length()
	if dist <= 2.0:
		_assobio_ativo = false
		_menino.velocity.x = 0.0
		_menino.velocity.z = 0.0
		_menino.velocidade_plana = 0.0
		_menino._definir_estado(Jogador.Estado.PARADO)
		chegou.emit(&"menino")
		return

	var dir: Vector3 = Vector3(plano.x / dist, 0.0, plano.y / dist)
	var vel_alvo: float = _menino.velocidade_correr if dist > 5.0 else _menino.velocidade_andar
	var vel_h: Vector3 = Vector3(_menino.velocity.x, 0.0, _menino.velocity.z)
	vel_h = vel_h.move_toward(dir * vel_alvo, _menino.aceleracao_chao * dt)
	_menino.velocity.x = vel_h.x
	_menino.velocity.z = vel_h.z
	if _menino.is_on_floor():
		_menino.velocity.y = 0.0
	else:
		_menino.velocity.y = maxf(_menino.velocity.y - _menino.gravidade * dt, -_menino.velocidade_queda_maxima)

	var ang_alvo: float = atan2(-dir.x, -dir.z)
	_menino.angulo_frente = lerp_angle(_menino.angulo_frente, ang_alvo, 1.0 - exp(-_menino.velocidade_giro * dt))
	if _menino.corpo != null:
		_menino.corpo.rotation.y = _menino.angulo_frente

	_menino.move_and_slide()
	_menino.velocidade_plana = Vector2(_menino.velocity.x, _menino.velocity.z).length()
	if _menino.velocidade_plana > _menino.velocidade_andar * 0.9 and dist > 5.0:
		_menino._definir_estado(Jogador.Estado.CORRENDO)
	elif _menino.velocidade_plana > 0.15:
		_menino._definir_estado(Jogador.Estado.ANDANDO)
	else:
		_menino._definir_estado(Jogador.Estado.PARADO)


func _elevar_acima_chao(pos: Vector3) -> Vector3:
	if not is_instance_valid(_camera) or _camera.get_world_3d() == null:
		return pos
	var espaco: PhysicsDirectSpaceState3D = _camera.get_world_3d().direct_space_state
	var rq: PhysicsRayQueryParameters3D = PhysicsRayQueryParameters3D.create(
		pos + Vector3.UP * 3.0,
		pos - Vector3.UP * 0.6
	)
	var exc: Array[RID] = []
	if is_instance_valid(_menino):
		exc.append(_menino.get_rid())
	if is_instance_valid(_mico):
		exc.append(_mico.get_rid())
	rq.exclude = exc
	rq.collision_mask = _camera.mascara_colisao
	var hit: Dictionary = espaco.intersect_ray(rq)
	if not hit.is_empty():
		var chao_y: float = (hit["position"] as Vector3).y
		if pos.y < chao_y + 0.55:
			pos.y = chao_y + 0.55
	return pos


func _menino_bloqueia_troca() -> bool:
	if _menino._saida_t >= 0.0:
		return true
	var est: int = _menino.estado
	if est == Jogador.Estado.NADANDO or est == Jogador.Estado.ESCALANDO:
		return true
	if est == Jogador.Estado.PULANDO or est == Jogador.Estado.CAINDO or est == Jogador.Estado.PLANANDO:
		return true
	if not _menino.is_on_floor():
		return true
	return false


func _outra_camera_ativa() -> bool:
	if not is_instance_valid(_camera) or _camera.get_viewport() == null:
		return false
	var cam_ativa: Camera3D = _camera.get_viewport().get_camera_3d()
	return cam_ativa != null and cam_ativa != _camera.camera


func _referencias_validas() -> bool:
	return is_instance_valid(_menino) and is_instance_valid(_mico) and is_instance_valid(_camera) and is_instance_valid(_controle_mico)


func _exit_tree() -> void:
	if _voando or _atual == &"mico":
		_restaurar_padrao(false)
