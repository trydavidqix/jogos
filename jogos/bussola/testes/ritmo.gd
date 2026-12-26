extends SceneTree
## Quadros por segundo nas quatro vistas, sem limite de sincronismo.
func _initialize() -> void:
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	var cena: Node3D = load("res://mundo/praia.tscn").instantiate(); root.add_child(cena)
	var cam := Camera3D.new(); cam.fov = 60; cam.far = 1500; root.add_child(cam); cam.current = true; await process_frame
	for v: Array in load("res://testes/foto.gd").get_script_constant_map()["VISTAS"]:
		cam.position = v[0]; cam.position.y = maxf(v[0].y, cena.altura(v[0].x, v[0].z) + 1.9); cam.look_at(v[1])
		for k in 60: await process_frame
		var t := Time.get_ticks_usec()
		for k in 300: await process_frame
		print("quadros/s ", int(300e6 / (Time.get_ticks_usec() - t)))
	quit()
