extends SceneTree
# Uma corrida com curva e travagem no cais. Os dois usam os controladores do Porto.
func _initialize():
	iniciar.call_deferred()

func iniciar():
	var dest:=OS.get_cmdline_user_args()[0]
	DirAccess.make_dir_recursive_absolute(dest)
	Entradas.garantir_acoes()
	seed(1984)
	root.size=Vector2i(1280,720)
	var p:Node3D=load("res://mundo/porto.tscn").instantiate()
	root.add_child(p)
	var m:CharacterBody3D=p.vila.menino
	var cam:=Camera3D.new()
	cam.fov=38.
	root.add_child(cam)
	cam.current=true
	m.referencia_camera=cam
	cam.physics_interpolation_mode=Node.PHYSICS_INTERPOLATION_MODE_OFF
	Input.action_press("mover_frente")
	for k in 47:
		await physics_frame
		cam.position=m.global_position+Vector3(0,1.1,2.52)
	Input.action_release("mover_frente")
	for i in 114:
		await physics_frame
		if i==18:
			Input.action_press("mover_direita")
			Input.action_press("correr")
		if i==55:Input.action_press("mover_tras")
		if i==65:Input.action_release("mover_direita")
		if i==75:
			Input.action_release("mover_tras")
			Input.action_release("correr")
		var olha:=m.global_position+Vector3(-.25,.62,0.)
		cam.position=olha+Vector3(0,.51,2.52)
		cam.look_at(olha)
		if i in [31,42,52,60,67,76,88,103]:
			await RenderingServer.frame_post_draw
			print("quadro ",i," ",m.global_position," velocidade ",m.velocidade_plana," clipe ",m.get_node("Animador").clipe_atual)
			var r:=root.get_texture().get_image().save_png(dest+"/curva"+str(i)+".png")
			if r!=OK:quit(1);return
	quit(0)
