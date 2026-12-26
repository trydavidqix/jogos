extends SceneTree
# --headless para a prova física. Com Vulkan, passe -- fotos ou -- medir.
const CENAS := ["cam_ombro","cam_mae","cam_visita","cam_rostos","cam_livro"]
const ELENCO := {"menino":"menino","mico":"mico","mae":"mae","visita":"pai"}
const ALTURAS := {"menino":1.055,"mico":.504,"mae":1.516,"visita":1.542}
var sala: Node3D
var n := 0
var erros := 0
var destino := ProjectSettings.globalize_path("res://../fotos/")

func _initialize():
	iniciar.call_deferred()

func ver(ok:bool,caso:String):
	n+=1
	if not ok:
		erros+=1
		print("FALHA ",caso)

func iniciar():
	var args := OS.get_cmdline_user_args()
	var render := DisplayServer.get_name()!="headless"
	if render:
		root.mode=Window.MODE_WINDOWED
		root.size=Vector2i(1920,1080)
		DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	sala=load("res://casa/sala_noite.tscn").instantiate()
	root.add_child(sala)
	sala.preparar()
	await physics_frame
	if not render:
		await ensaiar()
	else:
		modelos()
		for j in 28: await process_frame
		if args.has("medir"): await medir()
		else: await fotos(args)
	print("TESTES SALA NOITE ",n,", falhas ",erros)
	quit(1 if erros else 0)

func modelos():
	for k in ELENCO:
		var m:=ModeloPersonagem.new()
		m.name="Ator"
		m.modelo=load("res://personagens/"+ELENCO[k]+".glb")
		sala.get_node(k).add_child(m)
		var ap: AnimationPlayer = m.find_children("*","AnimationPlayer",true,false)[0]
		ap.play("parado",0.)
		ap.seek(.38,true)
		ap.pause()
		m.set_process(false)
		if m.cara: m.cara.set_process(false)

func enquadrar(id:String):
	sala.porta(id=="cam_visita" or id=="cam_ombro",0.)
	sala.get_node(id).current=true

func fotos(args:PackedStringArray):
	if args.size()>1: destino+=args[1]+"/"
	DirAccess.make_dir_recursive_absolute(destino)
	for id:String in CENAS:
		enquadrar(id)
		for j in 12: await process_frame
		await RenderingServer.frame_post_draw
		var imagem:=root.get_texture().get_image()
		ver(imagem.get_size()==Vector2i(1920,1080),"resolução")
		ver(imagem.save_png(destino+id+".png")==OK,id)
		print(id, " ", imagem.get_size())

func medir():
	print("Renderer ", RenderingServer.get_current_rendering_method()," ",root.get_texture().get_size())
	for id:String in CENAS:
		enquadrar(id)
		for i in 45: await process_frame
		var inicio:=Time.get_ticks_usec()
		var t:=0
		var d:=0
		var i:=0
		while Time.get_ticks_usec()-inicio<2300000:
			await process_frame
			i+=1
			t=maxi(t,int(Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME)))
			d=maxi(d,int(Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)))
		print("%s %.2f fps  %d primitivas  %d chamadas"%[id,i*1.e6/(Time.get_ticks_usec()-inicio),t,d])

func raio(a:Vector3,b:Vector3,mask:=1)->Dictionary:
	return sala.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(a,b,mask))

func ensaiar():
	for id:String in ELENCO.keys()+["quarto","livro"]:
		var m:=sala.get_node(id) as Marker3D
		ver(m!=null,id)
		var r:=raio(m.position+Vector3.UP*.075,m.position-Vector3.UP*.12)
		ver(r and absf(r.position.y-m.position.y)<.003,id+" apoiado")
	for ix in 19:
		for iz in 17:
			var p:=Vector3(1.001+ix*.0998,2.7,.901+iz*.0998)
			var r:=raio(p+Vector3.UP*.04,p-Vector3.UP*.06)
			ver(r and absf(r.position.y-2.7)<.001,"piso "+str(p))
	var nos := sala.find_children("*","",true,false).size()
	for i in 10:
		sala.largar()
		await physics_frame
		ver(not sala.visible and not sala.is_processing() and raio(Vector3(2,3,1.4),Vector3(2,2,1.4)).is_empty(),"desliga")
		sala.preparar()
		await physics_frame
		ver(sala.visible and sala.is_processing() and not raio(Vector3(2,3,1.4),Vector3(2,2,1.4)).is_empty(),"religa")
		ver(sala.find_children("*","",true,false).size()==nos,"reuso")
	ver(sala.find_children("*","Light3D",true,false).size()<=4,"luzes")
	sala.set_process(false)
	sala.porta(true,1.)
	sala._process(.5)
	var metade:float=sala.get_node("PortaAzul").rotation.y
	ver(metade<-.45 and metade>-.98,"abre com calma")
	sala._process(.5)
	ver(sala.get_node("PortaAzul").rotation.y < -1.5,"abre")
	sala.porta(false,.7)
	sala._process(.7)
	ver(is_zero_approx(sala.get_node("PortaAzul").rotation.y),"fecha")
	# Camada privada do teste, feita com a geometria visível, inclusive o corrimão.
	for m:MeshInstance3D in sala.find_children("*","MeshInstance3D",true,false):
		if m.name in ["Horizonte","LivroDeBrasoes","Pavio","CarvaoVivo","Tabuas"]: continue
		var corpo:=StaticBody3D.new()
		corpo.collision_layer=64
		corpo.name="Raio"+m.name
		var forma:=CollisionShape3D.new()
		forma.shape=m.mesh.create_trimesh_shape()
		forma.shape.backface_collision=true
		corpo.add_child(forma)
		m.add_child(corpo)
	modelos()
	await physics_frame
	await physics_frame
	var alvos:={"cam_ombro":["mae","visita"],"cam_mae":["mae"],"cam_visita":["visita"],"cam_rostos":["menino","mico"],"cam_livro":["livro"]}
	for id in alvos:
		var cam:=sala.get_node(id) as Camera3D
		ver(cam!=null,id)
		cam.current=true
		for k in alvos[id]:
			var m:Marker3D=sala.get_node(k)
			var alvo:Vector3=m.position+Vector3.UP*float(ALTURAS.get(k,.211))-m.basis.z*.071
			for dx in [-.043,0.,.043]:
				var onde:Vector3=alvo+cam.global_basis.x*dx
				var r:=raio(cam.position,onde,64)
				ver(r.is_empty(),id+" até "+k+" em "+str(r.get("position","")))
				ver(cam.is_position_in_frustum(onde),id+" enquadra "+k)
