extends Node3D
## Companheira. Voa um pouco a frente, na direcao do proximo objetivo.

const Arte := preload("res://scripts/arte.gd")

var heroi: Node3D
var alvo := Vector3.ZERO
var _asas: Array[Node3D] = []


func _ready() -> void:
	var m := Arte.modelo("lumi")
	add_child(m)
	_asas = [m.find_child("AsaE"), m.find_child("AsaD")]
	(m.find_child("Luz") as MeshInstance3D).material_override = Arte.brilho(Color("ffe98a"), 2.5)
	var luz := OmniLight3D.new()
	luz.light_color = Color("fff0a8")
	luz.light_energy = 0.7
	luz.omni_range = 4.0
	add_child(luz)


func _process(delta: float) -> void:
	if heroi == null:
		return
	var t := Time.get_ticks_msec() * 0.001
	var d := alvo - heroi.global_position
	d.y = 0
	d = d.normalized() if d.length() > 1.0 else Vector3.FORWARD
	var p := heroi.global_position + d * 1.5 + Vector3(sin(t * 1.3) * 0.25, 1.75 + sin(t * 2.6) * 0.15, 0)
	if global_position.distance_to(p) > 25.0:
		global_position = p
	global_position = global_position.lerp(p, 1.0 - exp(-4.0 * delta))
	rotation.y = lerp_angle(rotation.y, atan2(-d.x, -d.z), 1.0 - exp(-5.0 * delta))
	_asas[0].rotation.z = sin(t * 26.0) * 0.7
	_asas[1].rotation.z = -sin(t * 26.0) * 0.7
