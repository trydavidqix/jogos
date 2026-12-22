extends SceneTree
## Imagens e custos de desenho. godot --path . --script res://testes/captura.gd (precisa de GPU)

const VISTAS := [
	[Vector3(2.0, 0.02, 5.0), 0.35, -0.05], [Vector3(-0.3, 0.02, -2.6), 0.15, -0.18],
	[Vector3(-0.6, 0.02, 3.2), 0.65, -0.35], [Vector3(-5.0, 0.02, -2.0), -2.2, 0.0]]


func _initialize() -> void:
	_correr()


func _correr() -> void:
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path("res://capturas"))
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	var cena: Node = load("res://cenas/patio.tscn").instantiate()
	root.add_child(cena)
	var j: CharacterBody3D = cena.get_node("Jogador")
	for i in 20:
		await process_frame
	for l in get_nodes_in_group("lanterna"):
		l.acender()
	for i in VISTAS.size():
		j.position = VISTAS[i][0]
		j.rotation.y = VISTAS[i][1]
		j.get_node("Camera3D").rotation.x = VISTAS[i][2]
		j.reset_physics_interpolation()
		for k in 60:
			await process_frame
		var t := Time.get_ticks_usec()
		for k in 120:
			await process_frame
		var ms := (Time.get_ticks_usec() - t) / 120000.0
		root.get_texture().get_image().save_jpg("res://capturas/vista%d.jpg" % i, 0.9)
		print("VISTA %d: %.2f ms/quadro, %d draw calls, %d mil primitivas, VRAM %d MB" % [i, ms,
			RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME),
			RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME) / 1000,
			RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_VIDEO_MEM_USED) / 1048576])
	quit()
