extends Area3D
## Flor-sopro: agarra o heroi e atira-o ate ao destino.

@export var destino := Vector3.ZERO
@export var tempo := 1.5

var _ocupada := false


func _ready() -> void:
	body_entered.connect(_entrou)


func _entrou(h: Node3D) -> void:
	if _ocupada or not h.is_in_group("heroi"):
		return
	_ocupada = true
	h.bloqueado = true
	h.ir_para(global_position + Vector3.UP * 0.55)
	var v := get_node("Vista") as Node3D
	var t := create_tween()
	t.tween_property(v, "scale", Vector3(1.25, 0.6, 1.25), 0.35)
	t.tween_property(v, "scale", Vector3(0.85, 1.35, 0.85), 0.08)
	t.tween_callback(func() -> void:
		Som.tocar_em("flor", global_position)
		h.bloqueado = false
		h.lancar(destino, tempo))
	t.tween_property(v, "scale", Vector3.ONE, 0.3)
	t.tween_interval(0.5)
	t.tween_callback(func() -> void: _ocupada = false)


func _physics_process(_d: float) -> void:
	if _ocupada:
		for h in get_overlapping_bodies():
			if h.is_in_group("heroi") and h.bloqueado:
				h.velocity = Vector3.ZERO
				h.global_position = global_position + Vector3.UP * 0.55
