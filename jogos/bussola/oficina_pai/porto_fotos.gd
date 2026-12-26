extends SceneTree
## --resolution 1920x1080 --script res://oficina_pai/porto_fotos.gd -- <pasta> [medir]
const VISTAS=preload("res://mundo/vila/fotos.gd").VISTAS
var cam:Camera3D
var porto:Node3D
var ceu:=preload("res://ceu/hora.gd").new()
var pasta:String
func _initialize() -> void:
	executar.call_deferred()

func executar() -> void:
	root.size=Vector2i(1920,1080)
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	pasta=OS.get_cmdline_user_args()[0]
	porto=preload("res://mundo/porto.tscn").instantiate()
	root.add_child(porto)
	cam=Camera3D.new()
	cam.far=1500
	root.add_child(cam)
	cam.current=true
	for i in 12: await process_frame
	if "medir" in OS.get_cmdline_user_args():
		for nome in ["porto-geral","taverna","casa-do-menino"]:
			olhar(nome)
			for h in [0.,2.]:
				ceu.hora(porto,h)
				await medir(nome,h)
		quit()
		return
	olhar("forja")
	await foto("fachada")
	for h in [0.,1.,2.]:
		ceu.hora(porto,h)
		for nome in ["porto-geral","taverna","casa-do-menino"]:
			olhar(nome)
			var id:String={"porto-geral":"porto","casa-do-menino":"casa","taverna":"taverna"}[nome]
			await foto(id+"-"+["dia","entardecer","noite"][int(h)])
	porto.vila.mudar(true)
	cam.current=true
	olhar("quarto",porto.vila.origem_quarto)
	await foto("quarto-noite")
	ceu.hora(porto,0.)
	quit()

func olhar(id:String,origem:=Vector3.ZERO) -> void:
	var v:Array=VISTAS[id]
	cam.fov=v[2]
	cam.position=origem+Vector3(v[0][0],v[0][1],v[0][2])
	cam.look_at(origem+Vector3(v[1][0],v[1][1],v[1][2]))
	cam.reset_physics_interpolation()

func foto(id:String) -> void:
	for _i in 8: await process_frame
	await RenderingServer.frame_post_draw
	var im:=root.get_texture().get_image()
	print(id," ",im.get_size()," erro ",im.save_png(pasta.path_join(id+".png")))
func medir(nome:String,h:float) -> void:
	for i in 78: await process_frame
	var p:=0
	var c:=0
	var inicio:=Time.get_ticks_usec()
	var t0:=inicio
	var lento:=INF
	var seg:=0
	var n:=0
	while Time.get_ticks_usec()-inicio<4800000:
		await process_frame
		p=maxi(p,RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
		c=maxi(c,RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))
		seg+=1
		n+=1
		var t:=Time.get_ticks_usec()
		if t-t0>=1000000:
			lento=minf(lento,seg*1e6/(t-t0))
			t0=t
			seg=0
	print(nome," h=",h,"  ",root.get_texture().get_size(),"  fps %.2f pior segundo %.2f máx %d primitivas %d chamadas"%[n*1e6/(Time.get_ticks_usec()-inicio),lento,p,c])
