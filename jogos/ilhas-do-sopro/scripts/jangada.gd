extends AnimatableBody3D
## Plataforma flutuante. Com curso zero fica parada.

@export var curso := Vector3.ZERO
@export var periodo := 5.0

var _base: Vector3
var _t := 0.0


func _ready() -> void:
	sync_to_physics = true
	_base = position
	set_physics_process(curso != Vector3.ZERO)


func _physics_process(delta: float) -> void:
	_t += delta
	position = _base + curso * (0.5 - 0.5 * cos(_t * TAU / periodo))
