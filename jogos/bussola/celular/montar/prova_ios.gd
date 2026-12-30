extends Node
## Só entra na cópia de teste do simulador. O jogo do repositório não muda.


var _quadros := 0
var _desenhou := false


func _ready() -> void:
	var versao: Dictionary = Engine.get_version_info()
	print("PROVA IOS: motor ", versao.get("string", versao))
	print("PROVA IOS: os=", OS.get_name(), " ", OS.get_version())
	print("PROVA IOS: renderer=", ProjectSettings.get_setting("rendering/renderer/rendering_method"))
	RenderingServer.frame_post_draw.connect(_ao_desenhar)
	_esperar_cena()


func _process(_dt: float) -> void:
	_quadros += 1
	if _quadros == 1 or _quadros % 30 == 0:
		print("PROVA IOS: processo ", _quadros)


func _ao_desenhar() -> void:
	if _desenhou:
		return
	_desenhou = true
	print("PROVA IOS: desenhou")


func _esperar_cena() -> void:
	for _i in 900:
		await get_tree().process_frame
		var cena := get_tree().current_scene
		if cena == null or not cena.is_node_ready():
			continue
		_aliviar(get_tree().root)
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
	if env != null:
		if env.glow_enabled:
			env.glow_enabled = false
		# O céu com radiance e a água com textura de ecrã não chegaram a desenhar
		# no Compatibility do simulador. Só nesta cópia.
		if env.background_mode == Environment.BG_SKY:
			env.background_mode = Environment.BG_COLOR
			env.background_color = Color(0.45, 0.70, 0.88)
			env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
			env.sky = null
			print("PROVA IOS: ceu desligado")
	if no is CanvasItem and _usa_ecra((no as CanvasItem).material):
		(no as CanvasItem).material = null
	if no is MeshInstance3D and _usa_ecra((no as MeshInstance3D).material_override):
		(no as MeshInstance3D).visible = false
	elif no is MeshInstance3D:
		var malha := no as MeshInstance3D
		if malha.mesh != null:
			for i in malha.mesh.get_surface_count():
				if _usa_ecra(malha.get_active_material(i)):
					malha.visible = false
					break
	for filho in no.get_children():
		_aliviar(filho)


func _usa_ecra(mat: Material) -> bool:
	if mat is ShaderMaterial:
		var sh: Shader = (mat as ShaderMaterial).shader
		if sh == null:
			return false
		var codigo := sh.code
		return "hint_screen_texture" in codigo or "hint_depth_texture" in codigo
	return false
