extends Area3D
## Acende quando o jogador se aproxima.

signal acesa

const ENERGIA := 2.5

var ligada := false

@onready var luz: OmniLight3D = $Luz


func _ready() -> void:
	luz.light_energy = 0.0
	luz.visible = false
	body_entered.connect(_ao_entrar)


func _ao_entrar(corpo: Node3D) -> void:
	if corpo.is_in_group("jogador"):
		acender()


func acender() -> void:
	if ligada:
		return
	ligada = true
	luz.visible = true
	create_tween().tween_property(luz, "light_energy", ENERGIA, 0.8).set_trans(Tween.TRANS_BOUNCE)
	acesa.emit()
