extends SceneTree
## Imagens e custos de desenho. godot --path . --script res://testes/captura.gd (precisa de GPU)

const T := preload("res://scripts/terreno.gd")
const VISTAS := {"vila": Vector2(1.5, 109), "caminho": Vector2(12, 66), "centro": Vector2(4, 16), "baia": Vector2(-75.5, 14),
	"baia_farol": Vector2(-124, 15), "terraco": Vector2(83, -8), "penhasco": Vector2(0, -84), "agulhas": Vector2(9, -117)}


func _initialize() -> void:
	_correr()


func _correr() -> void:
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path("res://capturas"))
	var jogo := root.get_node("Jogo")
	jogo.gravar_ativo = false
	root.get_node("Som").process_mode = Node.PROCESS_MODE_DISABLED
	AudioServer.set_bus_mute(0, true)
	var mundo: Node3D = load("res://cenas/mundo.scn").instantiate()
	root.add_child(mundo)
	var h: CharacterBody3D = mundo.get_node("Heroi")
	await process_frame
	await process_frame
	for nome: String in VISTAS:
		var v: Vector2 = VISTAS[nome]
		h.ir_para(Vector3(v.x, 9.6 if nome == "baia" else T.altura(v.x, v.y) + 0.15, v.y))
		h.bloqueado = true
		mundo.get_node("Camera").colar()
		if nome != "vila":
			mundo.get_node("Hud")._fila.clear()
			mundo.get_node("Hud")._fala_t = 0.0
		for k in 50:
			await process_frame
		var t := Time.get_ticks_usec()
		for k in 60:
			await process_frame
		var ms := (Time.get_ticks_usec() - t) / 60000.0
		root.get_texture().get_image().save_jpg("res://capturas/%s.jpg" % nome, 0.88)
		print("VISTA %s: %.2f ms/quadro, %d draw calls, %d mil primitivas, VRAM %d MB" % [nome, ms,
			RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME),
			RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME) / 1000,
			RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_VIDEO_MEM_USED) / 1048576])
	quit()
