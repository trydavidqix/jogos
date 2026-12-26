class_name CameraOrbital
extends Node3D

const _Entradas := preload("res://jogador/entradas.gd")
const _Jogador := preload("res://jogador/jogador.gd")

@export_group("Alvo")
@export var alvo: Node3D
@export var deslocamento_alvo: Vector3 = Vector3(0.0, 1.5, 0.0)
@export var suavizacao_posicao: float = 12.0

@export_group("Orbita e Zoom")
@export var distancia_base: float = 5.0
@export var distancia_min: float = 2.5
@export var distancia_max: float = 9.0
@export var passo_zoom: float = 0.6
@export var distancia_extra_correr: float = 1.6
@export var velocidade_abrir_distancia: float = 6.5
@export var suavizacao_distancia: float = 6.0
@export var inclinacao_padrao_graus: float = -16.0
@export var inclinacao_min_graus: float = -75.0
@export var inclinacao_max_graus: float = 45.0

@export_group("Sensibilidade e Retorno")
@export var sensibilidade_rato: float = 0.0032
@export var sensibilidade_toque: float = 0.0045
@export var velocidade_controle: float = 2.4
@export var atraso_alinhar: float = 2.0
@export var velocidade_alinhar: float = 1.8
## Descanso um pouco de lado, para a vela nao tapar quem vai ao leme
@export var angulo_extra: float = 0.0
## Alvo sem corpo de fisica (um barco): volta para tras dele sempre que ninguem mexe
@export var acompanha: bool = false

@export_group("Colisao")
@export var margem_parede: float = 0.12
@export var raio_sonda: float = 0.22
@export_flags_3d_physics var mascara_colisao: int = 1

var braco: SpringArm3D
var camera: Camera3D

var _guinada: float = 0.0
var _inclinacao: float = 0.0
var _tempo_sem_mexer: float = 0.0
var _alinhando_manual: bool = false
var _tempo_ar := 0.
var _baixa := 0.
var _centro_y := 0.


func _ready() -> void:
	_Entradas.garantir_acoes()
	top_level = true
	rotation_order = EULER_ORDER_YXZ

	if alvo == null:
		alvo = get_parent() as Node3D

	braco = get_node_or_null("Braco") as SpringArm3D
	if braco == null:
		braco = SpringArm3D.new()
		braco.name = "Braco"
		add_child(braco)

	braco.spring_length = clampf(distancia_base, distancia_min, distancia_max)
	braco.margin = margem_parede
	braco.collision_mask = mascara_colisao
	if braco.shape == null:
		var esfera := SphereShape3D.new()
		esfera.radius = raio_sonda
		braco.shape = esfera
	if alvo is PhysicsBody3D:
		braco.add_excluded_object((alvo as PhysicsBody3D).get_rid())

	camera = braco.get_node_or_null("Camera") as Camera3D
	if camera == null:
		camera = Camera3D.new()
		camera.name = "Camera"
		braco.add_child(camera)
	camera.current = true

	_inclinacao = deg_to_rad(inclinacao_padrao_graus)
	if alvo is _Jogador:
		_guinada = (alvo as _Jogador).angulo_frente
	teletransportar()


func teletransportar() -> void:
	if alvo != null:
		global_position = alvo.global_position + deslocamento_alvo
	_centro_y=global_position.y
	_tempo_ar=0.
	_baixa=0.
	rotation = Vector3(_inclinacao, _guinada, 0.0)
	reset_physics_interpolation()


func ajustar_zoom(delta_distancia: float) -> void:
	distancia_base = clampf(distancia_base + delta_distancia, distancia_min, distancia_max)


func distancia_efetiva() -> float:
	if braco == null:
		return 0.0
	return braco.get_hit_length()


func _unhandled_input(evento: InputEvent) -> void:
	if evento is InputEventMouseMotion:
		var mm := evento as InputEventMouseMotion
		if mm.device == InputEvent.DEVICE_ID_EMULATION:
			return
		var capturado: bool = Input.mouse_mode == Input.MOUSE_MODE_CAPTURED
		var botao_direito: bool = (mm.button_mask & MOUSE_BUTTON_MASK_RIGHT) != 0
		if capturado or botao_direito:
			_girar(mm.screen_relative * sensibilidade_rato)
	elif evento is InputEventMouseButton:
		var mb := evento as InputEventMouseButton
		if mb.pressed:
			if mb.button_index == MOUSE_BUTTON_WHEEL_UP:
				ajustar_zoom(-passo_zoom)
			elif mb.button_index == MOUSE_BUTTON_WHEEL_DOWN:
				ajustar_zoom(passo_zoom)


func _physics_process(delta: float) -> void:
	if alvo == null:
		return

	var mexeu: bool = false

	# Controle (analogico direito)
	var giro_controle: Vector2 = Input.get_vector(
		&"camera_esquerda", &"camera_direita", &"camera_cima", &"camera_baixo"
	)
	if giro_controle.length_squared() > 0.0001:
		_girar(giro_controle * velocidade_controle * delta)
		mexeu = true

	# Toque (arrasto na metade direita)
	var entradas := get_tree().get_first_node_in_group(&"entradas") as _Entradas
	if entradas != null:
		var arrasto: Vector2 = entradas.consumir_arrasto_camera()
		if arrasto.length_squared() > 0.0001:
			_girar(arrasto * sensibilidade_toque)
			mexeu = true

	if Input.is_action_just_pressed(&"camera_centralizar"):
		_alinhando_manual = true

	if mexeu:
		_tempo_sem_mexer = 0.0
		_alinhando_manual = false
	else:
		_tempo_sem_mexer += delta

	# Volta devagar para tras das costas quando ninguem mexe e o jogador se move
	var angulo_costas: float = _obter_angulo_costas()
	var movendo: bool = acompanha or _velocidade_alvo() > 0.5
	if _alinhando_manual:
		_guinada = lerp_angle(_guinada, angulo_costas, 1.0 - exp(-velocidade_alinhar * 4.0 * delta))
		if absf(angle_difference(_guinada, angulo_costas)) < 0.03:
			_alinhando_manual = false
	elif _tempo_sem_mexer >= atraso_alinhar and movendo:
		_guinada = lerp_angle(_guinada, angulo_costas, 1.0 - exp(-velocidade_alinhar * delta))

	# Seguimento suave independente de FPS
	var ponto_alvo: Vector3 = alvo.global_position + deslocamento_alvo
	var piloto:=alvo is _Jogador or alvo is Companheiro
	var ritmo:=0.
	if piloto:
		var voando:bool=alvo.estado in [_Jogador.Estado.PULANDO,_Jogador.Estado.CAINDO,_Jogador.Estado.PLANANDO] if alvo is _Jogador else alvo.estado==Companheiro.Estado.PULANDO
		_tempo_ar=_tempo_ar+delta if voando else 0.
		# O braço permanece aberto no salto em corrida. Descer o foco
		# gradualmente revela o piso de chegada sem seguir a oscilação do quadril.
		ritmo=smoothstep(alvo.velocidade_andar*.94,alvo.velocidade_correr,_velocidade_alvo())
		var longo:=smoothstep(.15,.43,_tempo_ar)
		var peso:=1. if alvo is _Jogador else .65
		_baixa=lerpf(_baixa,longo*peso*(.12+.17*ritmo),1.-exp(-delta*9.))
		if global_position.distance_squared_to(ponto_alvo)>144.:
			teletransportar()
			return
		_centro_y=lerpf(_centro_y,ponto_alvo.y-_baixa,1.-exp(-delta*(21. if voando else 14.)))
		ponto_alvo.y=_centro_y
	global_position = global_position.lerp(ponto_alvo, 1.0 - exp(-suavizacao_posicao * delta))
	rotation = Vector3(_inclinacao, _guinada, 0.0)

	# Distancia abre ao correr
	if not piloto:ritmo=1. if _velocidade_alvo()>=velocidade_abrir_distancia else 0.
	var extra:=distancia_extra_correr*ritmo
	var comp_desejado: float = clampf(distancia_base, distancia_min, distancia_max) + extra
	braco.spring_length = lerpf(braco.spring_length, comp_desejado, 1.0 - exp(-suavizacao_distancia * delta))


func _girar(delta_rad: Vector2) -> void:
	_guinada -= delta_rad.x
	_inclinacao = clampf(
		_inclinacao - delta_rad.y,
		deg_to_rad(inclinacao_min_graus),
		deg_to_rad(inclinacao_max_graus)
	)
	_tempo_sem_mexer = 0.0
	_alinhando_manual = false


func _obter_angulo_costas() -> float:
	if alvo is _Jogador or alvo is Companheiro:
		return alvo.angulo_frente
	return alvo.global_rotation.y + angulo_extra


func _velocidade_alvo() -> float:
	if alvo is _Jogador:
		return (alvo as _Jogador).velocidade_plana
	if alvo is CharacterBody3D:
		var v: Vector3 = (alvo as CharacterBody3D).velocity
		return Vector2(v.x, v.z).length()
	return 0.0
