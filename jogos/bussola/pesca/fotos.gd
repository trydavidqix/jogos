extends SceneTree
## --resolution 1920x1080 --fixed-fps 60 --script res://pesca/fotos.gd -- <pasta> [medir]
var jogo
var l
var pasta: String
var medir: bool
var picos := [0,0]
var maximos := [0,0]
var custo := {}

func _initialize() -> void:
	var args := OS.get_cmdline_user_args()
	if args.is_empty(): quit(1); return
	pasta = args[0]
	medir = "medir" in args
	root.mode = Window.MODE_WINDOWED
	root.size = Vector2i(1920,1080)
	await process_frame
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	jogo = preload("pesca.tscn").instantiate()
	jogo.arquivo = "user://fotopesca%d.cfg" % OS.get_process_id()
	root.add_child(jogo)
	root.size = Vector2i(1920,1080)
	l = jogo.lance
	l.rng.seed = 925
	await n(24)
	print("Tamanho ",root.size)
	if "geral" in args or medir or "tudo" in args: await geral()
	if "peixes" in args: await galeria()
	elif not "geral" in args: await jogar()
	if FileAccess.file_exists(jogo.arquivo): DirAccess.remove_absolute(ProjectSettings.globalize_path(jogo.arquivo))
	if medir: print("Percurso ", maximos, " por etapa ", custo)
	quit()

func conta() -> void:
	picos[0] = maxi(picos[0], RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
	picos[1] = maxi(picos[1], RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))

	for i in 2: maximos[i] = maxi(maximos[i],picos[i])
	var etapa: StringName = l.fase
	custo[etapa] = maxi(custo.get(etapa,0),RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))

func n(q: int) -> void:
	for i in q:
		await process_frame
		if medir: conta()

func janela(nome: String, q: int) -> void:
	picos = [0,0]
	var t := Time.get_ticks_usec()
	await n(q)
	print(nome, " fps ", snappedf(q*1e6/(Time.get_ticks_usec()-t),.1), " picos ", picos)

func foto(nome: String) -> void:
	if medir: return
	await RenderingServer.frame_post_draw
	var img := root.get_texture().get_image()
	print(nome," ",img.get_size()," ",img.save_png(pasta.path_join(nome+".png")))

func ate(fase: String) -> void:
	for i in 3600:
		if l.fase == fase: return
		await n(1)
	print("Nao chegou a ",fase," em ",l.fase)
	quit(1)

func geral() -> void:
	jogo.painel.hide()
	var c := Camera3D.new()
	root.add_child(c)
	c.fov=36.87
	c.position=Vector3(-9.67,4.47,30.9)
	c.look_at(Vector3(2.26,4.41,-3.76))
	c.current=true
	await n(55)
	if medir: await janela("porto",300)
	await foto("porto-geral")
	jogo.menino.get_parent().camera.camera.current=true
	c.queue_free()
	jogo.painel.show()

func galeria() -> void:
	jogo.painel.hide()
	var c := Camera3D.new()
	root.add_child(c)
	c.fov = 27.5
	c.position = Vector3(-9.89,5.59,40.44)
	var alvo := Vector3(-10,5,38.97)
	c.look_at(alvo)
	c.current = true
	var peixe := MeshInstance3D.new()
	root.add_child(peixe)
	peixe.position = alvo
	peixe.rotation.x = -.347
	for i in 5:
		peixe.mesh = jogo.palco.cardume.peixes[i]
		peixe.rotation.y = .076
		peixe.scale = Vector3.ONE*(.84 if i==4 else 1.)
		await n(11)
		await foto(l.TIPOS[i])

func jogar() -> void:
	Input.action_press("mover_frente")
	for i in 180:
		await physics_frame
		if medir: conta()
		if i == 54: Input.action_press("mover_esquerda")
		if jogo.perto(): break
	Input.action_release("mover_esquerda")
	Input.action_release("mover_frente")
	await n(5)
	Input.action_press("agir")
	await ate("chegada")
	Input.action_release("agir")
	await ate("pronto")
	Input.action_press("agir")
	await n(66)
	if medir: await janela("carregar",120)
	await foto("recuo")
	Input.action_release("agir")
	await n(25)
	await foto("lancar")
	await ate("espera")
	await n(83)
	await foto("espera")
	await ate("morde")
	if medir: await janela("mordida",300)
	await n(43)
	await foto("mordida")
	Input.action_press("agir")
	await ate("luta")
	await n(48)
	if medir: await janela("luta",145)
	else:
		await n(127)
		await foto("luta")
	await ate("salto")
	Input.action_release("agir")
	await n(37)
	await foto("salto")
	await ate("mostra")
	await n(69)
	await foto("cartao")
	if medir: await janela("mostra",121)
	await ate("cesto")
	await n(56)
	await foto("cesto")
	await ate("livre")
	jogo.alternar()
	await n(18)
	if medir: await janela("caderno",160)
	await foto("caderno")
	if "tudo" in OS.get_cmdline_user_args():
		jogo.alternar()
		jogo.painel.hide()
		await galeria()
