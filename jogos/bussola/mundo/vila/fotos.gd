extends SceneTree
## --resolution 1920x1080 --script res://mundo/vila/fotos.gd -- <pasta> [medir] [nomes...]
const VISTAS := {
	"porto-geral":[[-9.67,4.47,30.9],[2.26,4.41,-3.76],36.87],
	"casa-do-menino":[[-5.81,8.48,-4.88],[-12.12,8.94,-16.72],35],
	"forja":[[3.697,4.44,12.888],[11.59,5.035,-2.34],33.14],
	"taverna":[[6.22,4.36,13.53],[.5,5.09,-2.6],35.9],
	"barco-do-avo":[[-6.89,4.25,18.1],[-5.85,1.96,10.85],36],
	"praca":[[-5.5,1.62,2.38],[.94,.13,0],64],
	"escada":[[-7,3.36,-3.73],[0,.29,0],65],
	"quarto":[[0,3.62,-2.421],[0,.673,4.34],55.1],
}
func vec(a:Array)->Vector3: return Vector3(a[0],a[1],a[2])

func _initialize() -> void:
	var args:=OS.get_cmdline_user_args()
	root.mode=Window.MODE_WINDOWED
	root.size=Vector2i(1920,1080)
	await process_frame
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	var t0:=Time.get_ticks_msec()
	var cena=load("res://mundo/vila/vila.tscn").instantiate()
	root.add_child(cena)
	root.mode=Window.MODE_WINDOWED
	root.size=Vector2i(1920,1080)
	var cam:=Camera3D.new()
	cam.far=1500
	root.add_child(cam)
	await process_frame
	print("Vila ms ",Time.get_ticks_msec()-t0," pixels ",root.size)
	if "contar" in args:
		for o in cena.find_children("*","MeshInstance3D",true,false):
			if o.mesh and o.is_visible_in_tree():
				var n:=0
				for s in o.mesh.get_surface_count():
					n+=o.mesh.surface_get_arrays(s)[Mesh.ARRAY_VERTEX].size() if o.mesh.surface_get_arrays(s)[Mesh.ARRAY_INDEX]==null else o.mesh.surface_get_arrays(s)[Mesh.ARRAY_INDEX].size()
				print(o.name," ",int(n/3.0))
	var tomadas := VISTAS.duplicate()
	if "interior" in args or "medir" in args:
		tomadas["interior"]=null
	for nome:String in tomadas:
		if args.size()>(2 if "medir" in args else 1) and not nome in args: continue
		var v:Array=VISTAS.get(nome,[])
		var jogador:=nome in ["praca","escada"]
		cena.camera.camera.current=jogador
		cam.current=not jogador
		if nome=="interior":
			cena.menino.visible=true
			cena.mico.visible=true
			cena.mudar(true)
		elif jogador:
			cena.menino.position=vec(v[0])+Vector3.UP*.04
			cena.mico.position=cena.menino.position+Vector3(.92,.08,.23)
			cena.camera._guinada=-v[1][0]
			cena.camera._inclinacao=v[1][1]-.12
			cena.camera.camera.fov=v[2]
			cena.camera.teletransportar()
		else:
			var p:=Vector3.ZERO
			if nome=="quarto":
				cena.mudar(true)
				p=cena.origem_quarto
				cam.current=true
			cam.fov=v[2]
			cam.position=p+vec(v[0])
			cam.look_at(p+vec(v[1]))
		for i in (65 if "medir" in args else 16): await process_frame
		var t:=Time.get_ticks_usec()
		var rep:=300 if "medir" in args else 2
		var tris:=0
		var calls:=0
		for i in rep:
			await process_frame
			tris=maxi(tris,RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
			calls=maxi(calls,RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))
		print(nome," tri ",tris," chamadas ",calls," fps %.1f" % (rep*1e6/(Time.get_ticks_usec()-t)))
		var rid:=root.get_viewport_rid()
		for tp in [RenderingServer.VIEWPORT_RENDER_INFO_TYPE_VISIBLE,RenderingServer.VIEWPORT_RENDER_INFO_TYPE_SHADOW]:
			print("  ",tp," / ",RenderingServer.viewport_get_render_info(rid,tp,RenderingServer.VIEWPORT_RENDER_INFO_PRIMITIVES_IN_FRAME)," / ", RenderingServer.viewport_get_render_info(rid,tp,RenderingServer.VIEWPORT_RENDER_INFO_DRAW_CALLS_IN_FRAME))
		if nome=="quarto":
			cena.menino.visible=false
			cena.mico.visible=false
			for k in 3: await process_frame
		if nome=="interior" and not "interior" in args: continue
		var err:=root.get_texture().get_image().save_png(args[0]+"/"+nome+".png")
		if err!=OK:
			printerr("Erro ",err)
			quit(1)
			return
	quit()
