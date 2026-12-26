extends SceneTree
# Recortes do cais da vila, com a lente e as distâncias do jogo.
var pasta := OS.get_cmdline_user_args()[0] + "/"  # pasta das fotos
var vila: Node3D
var cam: Camera3D

func _initialize():
	iniciar.call_deferred()

func iniciar():
	DirAccess.make_dir_recursive_absolute(pasta)
	root.mode = Window.MODE_WINDOWED
	root.size = Vector2i(1920,1080)
	vila = load("res://mundo/vila/vila.tscn").instantiate()
	root.add_child(vila)
	cam = vila.camera.camera
	vila.camera.set_physics_process(false)
	vila.camera.set_process_unhandled_input(false)
	cam.reparent(vila)
	cam.current = true
	for p in [vila.mico,vila.menino]:
		p.set_physics_process(false)
		p.get_node("Animador").set_process(false)
		p.get_node("Animador").reprodutor.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
		p.visible = false
	for i in 12: await process_frame
	print("Câmera ",cam.fov,"° ",root.get_texture().get_size())
	for serie: String in ["lado","costas","borda","menino","parado","lateral"]:
		var pequeno := serie != "menino"
		var p: CharacterBody3D = vila.mico if pequeno else vila.menino
		p.visible = true
		var anim: Animador = p.get_node("Animador")
		var ap := anim.reprodutor
		if pequeno:
			p.set_meta("escalada","borda" if serie=="borda" else "parede")
			p.set_meta("escalada_vel",Vector2(4.2,0.) if serie=="lateral" else (Vector2.ZERO if serie=="parado" else Vector2(0,4.2)))
		else:
			p.set("estado",Jogador.Estado.ESCALANDO)
			p.velocity = Vector3.UP*3.2
		var total := 8 if serie in ["lado","costas"] else 4
		for i in total:
			var f := float(i)/total
			var base := Vector3(-5.52,.40+.54*f if pequeno else .09+.29*f,5.101+(.16 if pequeno else .24))
			if serie == "borda":
				f = [.17,.30,.51,.90][i]
				base.y = 1.01 + .65*smoothstep(0.,.65,f)
				base.z -= .42*smoothstep(.45,1.,f)
			p.position = base
			p.reset_physics_interpolation()
			anim._process(.001)
			anim._escalada.fase = f
			var clipe := ap.current_animation
			ap.seek(ap.current_animation_length * f,true)
			var lateral := serie == "lado"
			var ang := 1.53 if lateral else (.16 if serie=="costas" else (1.19 if serie=="borda" else .58))
			var mira := base+Vector3.UP*(.58 if pequeno else 1.05)
			var dist := 2.7 if pequeno else 3.9
			var inc := deg_to_rad(3. if lateral else (10. if serie=="borda" else 18.))
			var ponto := mira + Vector3(sin(ang)*cos(inc),sin(inc),cos(ang)*cos(inc))*dist
			cam.global_position = ponto
			cam.look_at(mira)
			cam.reset_physics_interpolation()
			for k in 4: await process_frame
			await RenderingServer.frame_post_draw
			var imagem := root.get_texture().get_image()
			var meio := Vector2i(cam.unproject_position(base+Vector3.UP*(.31 if pequeno else .625)))
			var tam := Vector2i(202,220) if pequeno else Vector2i(250,272)
			if i==0: imagem.save_jpg(pasta+serie+"-inteira.jpg",.95)
			imagem.get_region(Rect2i(meio-tam/2,tam)).save_png(pasta+serie+str(i)+".png")
		p.visible = false
	quit()
