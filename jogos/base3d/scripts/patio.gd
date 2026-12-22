extends Node3D

var total := 0
var acesas := 0

@onready var texto: Label = $HUD/Margem/Texto


func _ready() -> void:
	for l in get_tree().get_nodes_in_group("lanterna"):
		total += 1
		l.acesa.connect(_ao_acender)
	_atualizar()


func _ao_acender() -> void:
	acesas += 1
	_atualizar()


func completo() -> bool:
	return total > 0 and acesas == total


func _atualizar() -> void:
	texto.text = "Pátio iluminado" if completo() else "Lanternas %d/%d" % [acesas, total]
