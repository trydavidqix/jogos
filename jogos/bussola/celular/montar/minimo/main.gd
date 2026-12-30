extends ColorRect


func _init() -> void:
	print("MINIMO INIT")


func _ready() -> void:
	color = Color(1, 0, 1)
	var versao: Dictionary = Engine.get_version_info()
	print("PROVA IOS: motor ", versao.get("string", versao))
	print("MINIMO PRONTO")
	var marca := FileAccess.open("user://minimo_pronto.txt", FileAccess.WRITE)
	if marca:
		marca.store_string("MINIMO PRONTO\n")
		marca.close()
