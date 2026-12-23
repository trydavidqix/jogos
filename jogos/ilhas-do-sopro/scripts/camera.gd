extends Camera3D
## Segue o heroi com inclinacao fixa por zona; o norte fica sempre para cima.

## x, z, raio, sem uso | inclinacao em graus, distancia
const ZONAS: Array = [
	[Vector2(-97, 14), 30.0, 20.0, 13.0], [Vector2(0, -122), 34.0, 40.0, 14.5],
	[Vector2(86, -10), 20.0, 50.0, 15.0], [Vector2(0, 10), 15.0, 34.0, 17.0]]

var heroi: CharacterBody3D
var _incl := 42.0
var _dist := 11.0
var _foco := Vector3.ZERO
var _aproxima := 1.0


func colar() -> void:
	_foco = heroi.global_position
	_process(10.0)
	reset_physics_interpolation()


func _process(delta: float) -> void:
	if heroi == null:
		return
	var p := heroi.get_global_transform_interpolated().origin if delta < 5.0 else heroi.global_position
	var incl := 42.0
	var dist := 11.0
	for z: Array in ZONAS:
		if Vector2(p.x, p.z).distance_to(z[0]) < z[1]:
			incl = z[2]
			dist = z[3]
			break
	var k := 1.0 - exp(-1.8 * delta)
	_incl = lerpf(_incl, incl, k)
	_dist = lerpf(_dist, dist, k)
	var frente := Vector3(heroi.velocity.x, 0, heroi.velocity.z) * 0.22
	var alvo := p + frente
	_foco.x = lerpf(_foco.x, alvo.x, 1.0 - exp(-5.0 * delta))
	_foco.z = lerpf(_foco.z, alvo.z, 1.0 - exp(-5.0 * delta))
	_foco.y = lerpf(_foco.y, alvo.y, 1.0 - exp(-(4.0 if heroi.is_on_floor() else 1.8) * delta))
	var a := deg_to_rad(_incl)
	var olho := _foco + Vector3.UP * 0.9
	var recuo := Vector3(0, sin(a), cos(a))
	var q := PhysicsRayQueryParameters3D.create(olho, olho + recuo * (_dist + 1.0), 1)
	var r := get_world_3d().direct_space_state.intersect_ray(q)
	var livre := 1.0
	if r:
		livre = clampf((olho.distance_to(r.position) - 1.0) / _dist, 0.35, 1.0)
	_aproxima = lerpf(_aproxima, livre, 1.0 - exp(-6.0 * delta))
	global_position = olho + recuo * _dist * _aproxima
	rotation = Vector3(-a, 0, 0)
