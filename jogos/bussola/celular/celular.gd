extends Node
## Liga os controles de toque só no celular. O PC não mostra esta camada.


func _ready() -> void:
	if not no_celular():
		return
	var toque: CanvasLayer = preload("res://celular/toque.gd").new()
	toque.name = "Toque"
	add_child(toque)


static func no_celular() -> bool:
	if OS.get_name() == "iOS":
		return true
	if DisplayServer.is_touchscreen_available():
		return true
	for arg: String in OS.get_cmdline_user_args():
		if arg == "toque":
			return true
	return false
