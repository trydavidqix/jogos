extends CharacterBody3D
## Nuvem de pedra rabugenta. Passeia, persegue de perto e desfaz-se com o giro.

const Arte := preload("res://scripts/arte.gd")

@export var raio := 5.0

var _casa: Vector3
var _alvo: Vector3
var _modelo: Node3D
var _pes: Array[Node3D] = []
var _passo := 0.0
var _fora := 0.0
var _heroi: Node3D


func _ready() -> void:
	_casa = global_position
	_alvo = _casa
	add_to_group("giravel")
	collision_layer = 0
	floor_max_angle = deg_to_rad(55)
	_modelo = Arte.modelo("resmungo")
	add_child(_modelo)
	_pes = [_modelo.find_child("PeE"), _modelo.find_child("PeD")]


func ao_girar(h: Node3D) -> void:
	if _fora > 0.0 or global_position.distance_to(h.global_position) > 2.1:
		return
	_fora = 40.0
	Som.tocar_em("poof", global_position)
	var t := create_tween()
	t.tween_property(_modelo, "scale", Vector3(1.5, 0.3, 1.5), 0.1)
	t.tween_property(_modelo, "scale", Vector3.ONE * 0.01, 0.15)
	t.tween_callback(func() -> void: visible = false)
	get_tree().call_group("mundo", "nuvem", global_position + Vector3.UP * 0.5)


func _physics_process(delta: float) -> void:
	if _heroi == null:
		_heroi = get_tree().get_first_node_in_group("heroi")
		return
	var dist := global_position.distance_to(_heroi.global_position)
	if _fora > 0.0:
		_fora -= delta
		if _fora <= 0.0:
			if dist < 25.0:
				_fora = 3.0
				return
			global_position = _casa
			_modelo.scale = Vector3.ONE
			visible = true
		return
	if dist > 45.0:
		return
	var perto := dist < 7.0 and _heroi.global_position.distance_to(_casa) < raio + 6.0
	if perto:
		_alvo = _heroi.global_position
	elif _plano(_alvo).length() < 0.6 or randf() < delta * 0.15:
		_alvo = _casa + Vector3(randf_range(-raio, raio), 0, randf_range(-raio, raio))
	var d := _plano(_alvo)
	var v := d.normalized() * (3.1 if perto else 1.3) if d.length() > 0.4 else Vector3.ZERO
	velocity = Vector3(v.x, velocity.y - 20.0 * delta, v.z)
	move_and_slide()
	if global_position.y < -1.0:
		global_position = _casa
	if v.length() > 0.1:
		_modelo.rotation.y = lerp_angle(_modelo.rotation.y, atan2(-v.x, -v.z), 1.0 - exp(-8.0 * delta))
	_passo += v.length() * delta * 4.0
	_pes[0].rotation.x = sin(_passo) * 0.7
	_pes[1].rotation.x = -sin(_passo) * 0.7
	_modelo.position.y = absf(sin(_passo)) * 0.07
	if dist < 1.0:
		_heroi.call("atingir", global_position)


func _plano(p: Vector3) -> Vector3:
	var d := p - global_position
	d.y = 0
	return d
