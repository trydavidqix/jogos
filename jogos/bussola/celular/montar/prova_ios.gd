extends Node
## Só entra na cópia de teste do simulador. O jogo do repositório não muda.


func _ready() -> void:
	var versao: Dictionary = Engine.get_version_info()
	print("PROVA IOS: motor ", versao.get("string", versao))
	print("PROVA IOS: os=", OS.get_name(), " ", OS.get_version())
	print("PROVA IOS: renderer=", ProjectSettings.get_setting("rendering/renderer/rendering_method"))
	_esperar_cena()


func _esperar_cena() -> void:
	for _i in 900:
		await get_tree().process_frame
		var cena := get_tree().current_scene
		if cena == null or not cena.is_node_ready():
			continue
		var caminho := str(cena.scene_file_path)
		print("PROVA IOS: cena=", caminho)
		if caminho.ends_with("abertura.tscn"):
			print("MENU PRONTO")
		elif caminho.ends_with("porto.tscn"):
			print("VILA PRONTA")
		elif caminho.ends_with("prova_meio.tscn"):
			print("MEIO CENA")
		else:
			print("CENA PRONTA ", caminho)
		return
	printerr("PROVA IOS: a cena principal não ficou pronta")
