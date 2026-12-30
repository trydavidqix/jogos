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
		_aliviar(get_tree().root)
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
		await _depois_da_cena()
		return
	printerr("PROVA IOS: a cena principal não ficou pronta")


func _depois_da_cena() -> void:
	# Só na cópia do simulador. O primeiro quadro da vila não chegou ao ecrã
	# em 8 minutos; o rasto diz se o ciclo continua depois da cena pronta.
	for i in 3600:
		_aliviar(get_tree().root)
		if i % 30 == 0:
			print("PROVA IOS: quadro ", i)
		await get_tree().process_frame


func _aliviar(no: Node) -> void:
	if no is Light3D:
		(no as Light3D).shadow_enabled = false
	var env: Environment = null
	if no is WorldEnvironment:
		env = (no as WorldEnvironment).environment
	elif no is Camera3D:
		env = (no as Camera3D).environment
	if env != null and env.glow_enabled:
		env.glow_enabled = false
	for filho in no.get_children():
		_aliviar(filho)
