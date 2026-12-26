extends SceneTree
## Fotos da praia: godot --path . --script res://testes/foto.gd -- pasta
const VISTAS := [[Vector3(-16, 2.9, 20), Vector3(14, 6.5, -40)], [Vector3(-4, 6, -22), Vector3(30, 3, 45)], [Vector3(24, 2.6, -2), Vector3(58, 6, 26)], [Vector3(2, 26, 62), Vector3(0, 3, -20)]]
func _initialize() -> void:
	var pasta: String = OS.get_cmdline_user_args()[0]
	var t := Time.get_ticks_msec(); var cena: Node3D = load("res://mundo/praia.tscn").instantiate(); root.add_child(cena)
	var cam := Camera3D.new(); cam.fov = 60; cam.far = 1500; root.add_child(cam); cam.current = true
	await process_frame; print("montar ms ", Time.get_ticks_msec() - t)
	for i in VISTAS.size():
		var p: Vector3 = VISTAS[i][0]; p.y = maxf(p.y, cena.altura(p.x, p.z) + 1.9); cam.position = p; cam.look_at(VISTAS[i][1])
		for k in 25: await process_frame
		root.get_texture().get_image().save_jpg("%s/praia-%d.jpg" % [pasta, i + 1], .92)
		var rid := root.get_viewport_rid(); print(i + 1, " triangulos ", RenderingServer.viewport_get_render_info(rid, RenderingServer.VIEWPORT_RENDER_INFO_TYPE_VISIBLE, RenderingServer.VIEWPORT_RENDER_INFO_PRIMITIVES_IN_FRAME), " chamadas ", RenderingServer.viewport_get_render_info(rid, RenderingServer.VIEWPORT_RENDER_INFO_TYPE_VISIBLE, RenderingServer.VIEWPORT_RENDER_INFO_DRAW_CALLS_IN_FRAME))
	quit()
