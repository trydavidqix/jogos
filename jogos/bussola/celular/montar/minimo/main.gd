extends ColorRect


func _ready() -> void:
	color = Color(1, 0, 1)
	var versao: Dictionary = Engine.get_version_info()
	print("PROVA IOS: motor ", versao.get("string", versao))
	print("MINIMO PRONTO")
