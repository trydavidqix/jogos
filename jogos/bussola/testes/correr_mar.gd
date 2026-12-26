extends SceneTree
## Travessia do porto ao farol, com teclas de verdade.
var falhas := 0
var contas := 0
var p: Node
var n: Node3D
var pasta := ""


func ver(certo: bool, texto: String) -> void:
	contas += 1
	if not certo: falhas += 1; print("FALHA ", texto)


func quadros(k: int) -> void:
	for q in k: await physics_frame


func espera(fim: Callable, texto: String, limite := 3000) -> void:
	var k := 0
	while not fim.call() and k < limite: await physics_frame; k += 1
	ver(k < limite, "%s (%.1f s)" % [texto, k / 60.0]); await quadros(4)


func toca(acao: StringName, k := 4) -> void:
	Input.action_press(acao); await quadros(k); Input.action_release(acao); await quadros(4)


func foto(nome: String) -> void:
	if pasta == "" or DisplayServer.get_name() == "headless": return
	await RenderingServer.frame_post_draw; root.get_texture().get_image().save_jpg("%s/%s.jpg" % [pasta, nome], .92)


func _initialize() -> void:
	for a: String in OS.get_cmdline_user_args(): if "/" in a: pasta = a
	p = load("res://historia/abertura.tscn").instantiate(); root.add_child(p); await process_frame; p.pulou = true
	while p.em_cena: await process_frame
	await quadros(20); p.relogio.hora(p.porto, 2.0, 0.0); if p.vila.dentro: p.vila.mudar(false)
	n = load("res://historia/mar.gd").new(); n.historia = p; p.add_child(n); await quadros(2); n.comecar(); await quadros(90)
	var visto := [0, 0]; n.viu_a_luz.connect(func() -> void: visto[0] += 1); n.chegou.connect(func() -> void: visto[1] += 1)
	var b: Barco = n.barco; ver(b.ocupado() and n.modo == "vela", "a bordo"); ver(absf(b.position.y) < .4, "a boiar %.2f" % b.position.y); ver(n.rumo.lanterna.acesa, "lanterna acesa"); await foto("1-saida")
	await toca(&"agir"); ver(b.ocupado(), "agir nao o atira a agua")
	n.camera._guinada = 0.0; n.camera._tempo_sem_mexer = -99.0; await quadros(40); await foto("2-vila"); n.camera._guinada = PI - .9; await quadros(40); await foto("3-lado"); n.camera.braco.spring_length = 3.4; n.camera.distancia_min = 3.0; n.camera.distancia_base = 3.2; n.camera._guinada = PI - .7; await quadros(60); await foto("3-perto"); n.camera._guinada = .6; await quadros(60); await foto("3-rosto"); n.camera.distancia_base = 6.6; n.camera._guinada = PI; n.camera._tempo_sem_mexer = 0.0
	await toca(&"mover_frente"); await toca(&"mover_frente"); ver(b.posicao_vela == 2 and n.modo == "rumo", "vela cheia"); await quadros(200); ver(b.velocidade_plana > 4.0, "navega a %.1f" % b.velocidade_plana)
	await toca(&"mapa"); await quadros(60); ver(n.rumo.carta.aberta, "mapa aberto"); var g := b._guinada; await foto("4-mapa"); await toca(&"mover_direita", 40); ver(absf(angle_difference(g, b._guinada)) < .05, "com o mapa aberto segue o rumo"); ver(b.velocidade_plana > 4.0, "nao para")
	await toca(&"mapa"); await quadros(40); ver(not n.rumo.carta.aberta, "mapa guardado")
	await toca(&"lanterna"); ver(not n.rumo.lanterna.acesa, "apaga"); await foto("5-escuro"); await toca(&"lanterna"); ver(n.rumo.lanterna.acesa, "acende")
	# vira de costas para o rumo e larga o leme: tem de voltar sozinho, sem perder nada
	b._guinada = 0.0; await espera(func() -> bool: return b.position.z > n.SAIDA.z + 25.0 and absf(angle_difference(b._guinada, PI)) < .8, "quem se perde volta", 5400)
	var k := 0
	while visto[1] == 0 and k < 7200:
		var d: Vector3 = n.FAROL - b.position; var e := angle_difference(b._guinada, atan2(-d.x, -d.z))
		if e > .06: Input.action_press(&"mover_esquerda"); Input.action_release(&"mover_direita")
		elif e < -.06: Input.action_press(&"mover_direita"); Input.action_release(&"mover_esquerda")
		else: Input.action_release(&"mover_direita"); Input.action_release(&"mover_esquerda")
		await physics_frame; k += 1
		if k % 600 == 0 and k <= 1800: await foto("6-viagem%d" % (k / 600))
	Input.action_release(&"mover_direita"); Input.action_release(&"mover_esquerda"); await quadros(90); await foto("7-chegada")
	ver(visto == [1, 1], "viu a luz e chegou %s" % [visto]); print("viagem %.0f s" % (k / 60.0)); ver(b.posicao_vela == 0, "a vela recolhe")
	p.queue_free(); await quadros(3); var cruz := false
	for e: InputEvent in InputMap.action_get_events(&"mover_tras"): if e is InputEventJoypadButton: cruz = true
	ver(cruz, "a cruz do comando volta ao normal"); print("TESTES MAR %d, falhas %d" % [contas, falhas]); quit(1 if falhas else 0)
