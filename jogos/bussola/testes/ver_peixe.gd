extends SceneTree
## Fotos do peixe de quatro lados e a nadar. Pasta no primeiro argumento.
func _initialize() -> void:
	await process_frame; var m := Node3D.new(); root.add_child(m); var l := DirectionalLight3D.new(); l.rotation = Vector3(-.9, .6, 0); m.add_child(l); var w := WorldEnvironment.new(); var e := Environment.new(); e.background_mode = Environment.BG_COLOR; e.background_color = Color("5aa7b8"); e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e.ambient_light_color = Color("bfe4ea"); e.ambient_light_energy = .7; w.environment = e; m.add_child(w)
	var n := Nado.new(); m.add_child(n); n.set_physics_process(false); n.corpo.add_child(load("res://peixe/modelo_peixe.gd").new()); var c := Camera3D.new(); c.fov = 32; m.add_child(c); var i := 0
	for d: Vector3 in [Vector3(-1.6, .1, 0), Vector3(-1.1, .35, -1.15), Vector3(0, .1, -1.6), Vector3(.5, .7, 1.4)]:
		c.look_at_from_position(d, Vector3.ZERO); n.fase = i * 1.7; n.esforco = i * .35; for q in 4: await process_frame
		await RenderingServer.frame_post_draw; root.get_texture().get_image().save_jpg("%s/%d.jpg" % [OS.get_cmdline_user_args()[0], i]); i += 1
	quit()
