extends SceneTree
## --resolution 1920x1080 --script res://festa/fotos.gd -- <pasta> [medir]
var jogo
var sala
var pasta:String

func _initialize() -> void:
	executar.call_deferred()

func executar() -> void:
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	root.size=Vector2i(1920,1080)
	pasta=OS.get_cmdline_user_args()[0]
	DirAccess.make_dir_recursive_absolute(pasta)
	jogo=preload("res://festa/festa.tscn").instantiate()
	root.add_child(jogo)
	sala=jogo.sala
	for f in jogo.palco.povo: print(f.id," tri ",f.triangulos)
	await quadros(28)
	if "medir" in OS.get_cmdline_user_args():
		jogo.pronto=true
		jogo.comemorar()
		await medir()
		quit()
		return
	await foto("entrada")
	Input.action_press("mover_frente")
	await quadros(43)
	Input.action_release("mover_frente")
	await quadros(17)
	var olho:=Vector3(1.95,1.97,6.29)
	var centro:=Vector3(-1.52,1.27,-2.5)
	await geral("dia",olho,centro,52.)
	jogo.cozinhar(&"pescada")
	await foto("cozinha")
	await quadros(130)
	for i in 3:
		Input.action_press("agir")
		await quadros(2)
		Input.action_release("agir")
		await quadros([2,32,49][i])
		await foto(["frigideira","acai","farinha"][i])
		await quadros([114,121,63][i])
	await foto("prato")
	await quadros(100)
	Input.action_press("agir")
	await quadros(3)
	Input.action_release("agir")
	await geral("festa",olho,centro,52.)
	await foto("mesa")
	await quadros(460)
	await foto("velas")
	Input.action_press("agir")
	await quadros(3)
	Input.action_release("agir")
	await quadros(18)
	await foto("sopro")
	await quadros(148)
	await foto("petalas")
	await quadros(479)
	await foto("amigos")
	await geral("clientes",Vector3(1.09,1.646,2.711),Vector3(2.941,1.218,-.359),38.)
	quit()

func geral(id:String,olho:Vector3,foco:Vector3,graus:float) -> void:
	var pose:Transform3D=sala.camera.transform
	var zoom:float=sala.camera.fov
	var mira:Vector3=jogo.lente.mira
	jogo.set_physics_process(false)
	jogo.convite.hide()
	jogo.lente.olhar(olho,foco,graus)
	await foto(id)
	sala.camera.transform=pose
	sala.camera.fov=zoom
	jogo.lente.mira=mira
	jogo.convite.show()
	jogo.set_physics_process(true)
	sala.camera.reset_physics_interpolation()

func quadros(n:int) -> void:
	for i in n: await process_frame

func foto(id:String) -> void:
	await quadros(4)
	await RenderingServer.frame_post_draw
	var im:=root.get_texture().get_image()
	print(id," ",im.get_size()," erro ",im.save_png(pasta.path_join(id+".png"))," ",contadores())

func contadores() -> Vector2i:
	return Vector2i(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME),RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))

func medir() -> void:
	print("resolução ",root.get_texture().get_size())
	await quadros(80)
	var soprou:=false
	var maximo:=Vector2i.ZERO
	var inicio:=Time.get_ticks_usec()
	var j:=inicio
	var n:=0
	var segundo:=0
	var lento:=INF
	while jogo.em_festa():
		await process_frame
		if jogo.tempo>=7.4 and not soprou:
			Input.action_press("agir")
			soprou=true
		elif jogo.sopro>=0.: Input.action_release("agir")
		var q:=contadores()
		maximo=maximo.max(q)
		n+=1
		segundo+=1
		var agora:=Time.get_ticks_usec()
		if agora-j>=1000000:
			lento=minf(lento,segundo*1e6/(agora-j))
			j=agora
			segundo=0
		if agora-inicio>43000000:
			push_error("Ação não recebida")
			break
	var s:float=(Time.get_ticks_usec()-inicio)/1e6
	print("tempo %.2f s, %d quadros, média %.2f fps, pior segundo %.2f fps, máximos "%[s,n,n/s,lento],maximo)
