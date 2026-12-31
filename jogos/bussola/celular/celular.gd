extends Node
## Liga toque, avisos e o perfil leve só no celular. O PC não mostra esta camada.


func _ready() -> void:
	if not no_celular():
		return
	var toque: CanvasLayer = preload("res://celular/toque.gd").new()
	toque.name = "Toque"
	add_child(toque)
	var avisos: Node = preload("res://celular/avisos.gd").new()
	avisos.name = "Avisos"
	add_child(avisos)
	var peso: Node = preload("res://celular/peso.gd").new()
	peso.name = "Peso"
	add_child(peso)


static func no_celular() -> bool:
	if OS.get_name() == "iOS" or OS.get_name() == "Android":
		return true
	if DisplayServer.is_touchscreen_available():
		return true
	for arg: String in OS.get_cmdline_user_args():
		if arg == "toque":
			return true
	return false
