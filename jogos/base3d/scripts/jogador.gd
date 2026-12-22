extends CharacterBody3D
## Primeira pessoa. Esquerda do ecra: andar. Direita: olhar. Teclado: WASD e rato com botao direito.

const VELOCIDADE := 3.2
const ACELERACAO := 12.0
const SENSIBILIDADE := 0.0035
const RAIO_JOYSTICK := 110.0

var direcao_toque := Vector2.ZERO
var _dedo_andar := -1
var _dedo_olhar := -1
var _origem := Vector2.ZERO
var _passo := 0.0

@onready var camera: Camera3D = $Camera3D


func _unhandled_input(evento: InputEvent) -> void:
	if evento is InputEventScreenTouch:
		_toque(evento)
	elif evento is InputEventScreenDrag:
		if evento.index == _dedo_andar:
			direcao_toque = ((evento.position - _origem) / RAIO_JOYSTICK).limit_length()
		elif evento.index == _dedo_olhar:
			olhar(evento.relative)
	elif evento is InputEventMouseMotion and evento.device != InputEvent.DEVICE_ID_EMULATION:
		if evento.button_mask & MOUSE_BUTTON_MASK_RIGHT:
			olhar(evento.relative)


func _toque(evento: InputEventScreenTouch) -> void:
	if evento.pressed:
		var meio := get_viewport().get_visible_rect().size.x * 0.5
		if evento.position.x < meio and _dedo_andar == -1:
			_dedo_andar = evento.index
			_origem = evento.position
		elif evento.position.x >= meio and _dedo_olhar == -1:
			_dedo_olhar = evento.index
	elif evento.index == _dedo_andar:
		_dedo_andar = -1
		direcao_toque = Vector2.ZERO
	elif evento.index == _dedo_olhar:
		_dedo_olhar = -1


func olhar(relativo: Vector2) -> void:
	rotate_y(-relativo.x * SENSIBILIDADE)
	camera.rotation.x = clampf(camera.rotation.x - relativo.y * SENSIBILIDADE, -1.3, 1.3)


func _physics_process(delta: float) -> void:
	var teclas := Vector2(
		float(Input.is_physical_key_pressed(KEY_D)) - float(Input.is_physical_key_pressed(KEY_A)),
		float(Input.is_physical_key_pressed(KEY_S)) - float(Input.is_physical_key_pressed(KEY_W)))
	var entrada := (direcao_toque + teclas).limit_length()
	var alvo := basis * Vector3(entrada.x, 0.0, entrada.y) * VELOCIDADE
	var plano := Vector3(velocity.x, 0.0, velocity.z).lerp(alvo, 1.0 - exp(-ACELERACAO * delta))
	velocity.x = plano.x
	velocity.z = plano.z
	velocity.y = 0.0 if is_on_floor() else velocity.y - 9.8 * delta
	move_and_slide()
	_passo += plano.length() * delta * 4.0
	camera.position.y = 1.6 + sin(_passo) * 0.018
