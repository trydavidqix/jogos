extends SceneTree
# Captura real do renderizador Mobile, com poses e tempos reproduzíveis.
const LISTA=["neutro","feliz","rir","surpreso","assustado","triste","zangado","sono","piscar","A","O","E"]
var dest:String
var cam:Camera3D
var args:=OS.get_cmdline_user_args()
var fundo:=Node3D.new()

func _initialize():
	iniciar.call_deferred()

func iniciar():
	seed(1984)
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	dest=ProjectSettings.globalize_path("res://../fotos/"+args[0]+"/")
	DirAccess.make_dir_recursive_absolute(dest)
	if "medir" in args:
		fundo.free()
		await vila(true)
		quit()
		return
	root.size=Vector2i(1024,1024)
	root.add_child(fundo)
	var luz:=DirectionalLight3D.new()
	luz.light_color=Color(1.,.94,.8)
	luz.rotation_degrees=Vector3(-37,-31,0)
	luz.light_energy=1.25
	fundo.add_child(luz)
	cam=Camera3D.new()
	cam.environment=Environment.new()
	cam.environment.background_mode=Environment.BG_COLOR
	cam.environment.background_color=Color("acc5d4")
	cam.environment.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	cam.environment.ambient_light_color=Color(.60,.70,.9)
	cam.environment.ambient_light_energy=.68
	cam.projection=Camera3D.PROJECTION_ORTHOGONAL
	cam.near=.01
	fundo.add_child(cam)
	cam.current=true
	for n in ["menino","mico"]:
		if args.size()>1 and n not in args: continue
		var m:=ModeloPersonagem.new()
		m.modelo=load("res://personagens/"+n+".glb")
		fundo.add_child(m)
		m.rotation.y=PI
		m.set_process(false)
		m.material.set_shader_parameter("piscar",0.)
		var ap:AnimationPlayer=m.find_children("*","AnimationPlayer",true,false)[0]
		ap.stop()
		var menino:bool=n=="menino"
		var cara:=Vector3(0,1.10,-.009) if menino else Vector3(0,.509,.007)
		var largura:=.33 if menino else .262
		var corpo:=Vector3(0,.625,0) if menino else Vector3(-.037,.31,0)
		var h:=1.333 if menino else .684
		for i in 4:
			await vista(n+"-corpo"+str(i),corpo,[0,40,90,180][i],h)
			await vista(n+"-cara"+str(i),cara,[0,40,90,180][i],largura)
		await vista(n+"-mao",Vector3(.236,.565,.02) if menino else Vector3(.136,.205,-.032),0,.211 if menino else .128)
		if m.get("cara")!=null:
			for id in LISTA+["I","U","MBP","FV","L"]:
				m.cara.expressao(id,0.)
				await vista(n+"-exp-"+id,cara,0,largura)
				if id in ["rir","feliz","piscar","O","A","E","triste"]:
					await vista(n+"-tres-"+id,cara,44,largura)
			m.cara.expressao(&"neutro",0.)
		if m.get("cara")!=null:
			for c in ["sentado","pegar","pousar","saltar","nadar","acordar","acenar","escalar","levar","correr"]:
				ap.play(c,0.)
				ap.seek(ap.current_animation_length*.46,true)
				ap.pause()
				await vista(n+"-esforco-"+c,corpo,28,h*1.35)
		for i in 8:
			ap.play("correr")
			ap.seek(.668*i/8.,true)
			ap.pause()
			m.rotation.y=PI+deg_to_rad(90.)*smoothstep(2.,7.,i)
			await vista(n+"-passo"+str(i),corpo,65,h*1.1)
		m.queue_free()
		await process_frame
	fundo.queue_free()
	await process_frame
	if args.size()==1: await vila(false)
	quit()

func vista(nome:String,alvo:Vector3,a:float,l:float):
	cam.size=l
	cam.position=alvo+Vector3(sin(deg_to_rad(a)),0,cos(deg_to_rad(a)))*2.
	cam.look_at(alvo)
	cam.reset_physics_interpolation()
	await foto(nome)

func foto(nome:String):
	for i in 4: await process_frame
	await RenderingServer.frame_post_draw
	var codigo:=root.get_texture().get_image().save_png(dest+nome+".png")
	if codigo!=OK: push_error(nome)
	
func vila(tempo:bool):
	root.size=Vector2i(1920,1080)
	var p:Node3D=load("res://mundo/porto.tscn").instantiate()
	root.add_child(p)
	var hora:=preload("res://ceu/hora.gd").new()
	var v:Node3D=p.vila
	cam=Camera3D.new()
	cam.fov=38.
	cam.far=1500
	root.add_child(cam)
	cam.current=true
	for j in 22: await physics_frame
	for b in [v.menino,v.mico]:
		b.set_physics_process(false)
		b.position=Vector3(-1.3,1.624,4.24) if b==v.menino else Vector3(-.52,1.624,4.4)
		b.corpo.rotation.y=PI-.21 if b==v.menino else PI+.33
		b.estado=0
		b.angulo_frente=b.corpo.rotation.y
		b.velocidade_plana=0.
		b.reset_physics_interpolation()
	for h in [0.,2.]:
		hora.hora(p,h)
		cam.position=Vector3(-1.58,2.388,6.802)
		cam.look_at(Vector3(-.923,2.269,4.18))
		cam.reset_physics_interpolation()
		for j in 35: await process_frame
		if not tempo: await foto("vila"+str(int(h)))
		else:
			await medir("perto"+str(int(h)))
			cam.position=Vector3(-9.67,4.47,30.9)
			cam.look_at(Vector3(2.26,4.41,-3.76))
			await medir("geral"+str(int(h)))
	hora.hora(p,0.)
	hora.free()

func medir(nome:String):
	for j in 90: await process_frame
	var t:=Time.get_ticks_usec()
	var i:=0
	var pico:=0
	var chamadas:=0
	while Time.get_ticks_usec()-t<4000000:
		await process_frame
		i+=1
		pico=maxi(pico,RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
		chamadas=maxi(chamadas,RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))
	var linha:="%s %s %.2f fps %d primitivas %d chamadas"%[nome,root.get_texture().get_size(),i*1e6/(Time.get_ticks_usec()-t),pico,chamadas]
	print(linha)
	var arquivo:=FileAccess.open(dest+nome+".txt",FileAccess.WRITE)
	arquivo.store_line(linha)
