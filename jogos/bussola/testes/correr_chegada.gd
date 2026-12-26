extends "res://testes/correr_ilha.gd"
## Da agulha de volta ao rumo ate a porta da ferraria: navegar, amarrar, conversar e subir a rua, com teclas.


func conversa(m: Node3D, texto: String) -> void:
	var onde := m.global_position; var de: Vector3 = p.vila.menino.global_position; var d := (de - onde); d.y = 0
	var frente: Vector3 = m.direcao_frente(); await vai(onde + frente * 1.35, "ate " + texto, .55); await quadros(4)
	ver(n.pista() == "conversar", "convite de conversar com " + texto); await toca(&"agir"); await quadros(60); await foto("%02d-%s" % [conta_foto, texto]); conta_foto += 1
	await espera(func() -> bool: return not n._falando, "conversa com " + texto + " acaba")


var conta_foto := 8


func _initialize() -> void:
	for a: String in OS.get_cmdline_user_args(): if "/" in a: pasta = a
	p = load("res://historia/abertura.tscn").instantiate(); root.add_child(p); await process_frame; p.pulou = true
	while p.em_cena: await process_frame
	await quadros(20); if p.vila.dentro: p.vila.mudar(false)
	var m: Node3D = load("res://historia/mar.gd").new(); m.historia = p; p.add_child(m); p.mar = m; await quadros(2); m.comecar(); await quadros(10)
	for pose: PoseAlvo in m._poses: pose.queue_free()
	m._poses.clear(); m.barco.desembarcar(); m.rumo.process_mode = Node.PROCESS_MODE_DISABLED
	p.tela.escurece(1.0, 0.0); var man: Node3D = load("res://historia/manha.gd").new(); man.historia = p; man.mar = m; p.add_child(man); await quadros(2); man.comecar(); await espera(func() -> bool: return man.modo == "maleta", "acorda no barco"); p.tela.escurece(1.0, 0.0); await quadros(6)
	var Ch: GDScript = load("res://historia/chegada.gd"); var falta := {}
	for q: Array in [["redeiro", "avo-pescador"], ["feirante", "avo-cozinheira"], ["marujo", "pai"], ["moradora", "mae"]]: if not ResourceLoader.exists("res://personagens/%s.glb" % q[0]): falta[q[0]] = q[1]
	if not falta.is_empty(): print("nota corpos provisorios: ", falta.keys())
	Ch.molde = falta; n = Ch.new(); n.historia = p; n.mar = m; n.manha = man; p.add_child(n); await quadros(2)
	var visto := {}; for s: StringName in [&"viu_a_cidade", &"desembarcou", &"soube_do_navio", &"achou_ferraria"]: n.connect(s, func() -> void: visto[s] = visto.get(s, 0) + 1)
	n.comecar(); await quadros(130); await foto("01-rumo"); await espera(func() -> bool: return not n._falando, "decide o rumo")
	var b: Barco = m.barco; ver(b.ocupado() and m.modo == "vela", "a bordo"); await toca(&"mover_frente"); await toca(&"mover_frente"); ver(b.posicao_vela == 2, "vela cheia"); await quadros(90)
	await toca(&"mapa"); await quadros(60); await foto("02-mapa"); await toca(&"mapa"); var k := 0; var viu := false
	while m.modo != "fim" and k < 5400:
		var d: Vector3 = m.alvo - b.position; var e := angle_difference(b._guinada, atan2(-d.x, -d.z)); m.camera._guinada = b._guinada - .25; m.camera._tempo_sem_mexer = 0.0
		if e > .06: Input.action_press(&"mover_esquerda"); Input.action_release(&"mover_direita")
		elif e < -.06: Input.action_press(&"mover_direita"); Input.action_release(&"mover_esquerda")
		else: Input.action_release(&"mover_direita"); Input.action_release(&"mover_esquerda")
		await physics_frame; k += 1
		if m.modo == "luz" and not viu: viu = true; await quadros(50); await foto("03-avista")
	Input.action_release(&"mover_direita"); Input.action_release(&"mover_esquerda"); ver(m.modo == "fim", "chega ao porto (%.0f s)" % (k / 60.0)); await quadros(110); await foto("04-chegada")
	await espera(func() -> bool: return n.modo == "amarra", "encosta no cais"); await quadros(80); await foto("05-encosta"); ver(n.pista() == "amarrar", "convite de amarrar"); await toca(&"agir"); await quadros(50); await foto("06-amarra")
	await espera(func() -> bool: return n.modo == "procura" and not n._falando, "desembarca"); await quadros(30); await foto("07-cais"); var v: Node3D = p.vila; ver(v.mico.global_position.distance_to(v.menino.global_position) < 5.0, "o mico vem junto"); ver(p.name != "" and not is_instance_valid(p.ilha), "a ilha antiga nao volta a abrir")
	# cai na agua e volta
	var antes: Vector3 = v.menino.global_position; v.menino.global_position = n._ilha(Vector3(-6, .3, 9)); await espera(func() -> bool: return v.menino.global_position.y > 1.0 and not n._falando, "quem cai na agua volta"); ver(v.menino.global_position.distance_to(antes) < 3.0, "volta ao mesmo sitio")
	await vai(n._ilha(Vector3(0, 1.2, -1.5)), "sai do molhe"); await conversa(n.gente[1], "gente1"); await conversa(n.gente[3], "gente3"); ver(n.sabe, "ja sabe quem procurar")
	await vai(n._ilha(Vector3(19, 1.2, -1.5)), "ate o molhe do pescador", .8); await conversa(n.pescador, "pescador"); ver(n.modo == "sobe" and visto.get(&"soube_do_navio", 0) == 1, "sabe do navio"); await foto("11-depois")
	await vai(n._ilha(Vector3(19, 1.2, -1.5)), "volta ao cais", .8); await vai(n._ilha(Vector3(1.5, 1.2, -5)), "ate a rua", 1.0)
	var Obra: GDScript = load("res://mundo/cidade/obra_cidade.gd")
	for u: float in [.05, .2, .35, .5, .65, .8, .95]:
		await vai(n._ilha(Obra.rua_ponto(u, 0.0, 0.0)), "rua %.2f" % u, .9); if u in [.05, .5]: await foto("12-rua%d" % int(u * 100))
	await conversa(n.gente[12], "gente12"); await vai(n._ilha(Vector3(23, 4.4, -61)), "ate a ferraria", .8); p.vila.camera._guinada = PI; Input.action_press(&"mover_frente")
	await espera(func() -> bool: return n.modo != "sobe" or n._falando, "chega a ferraria", 200); Input.action_release(&"mover_frente"); await quadros(120); await foto("14-ferraria"); await espera(func() -> bool: return n.modo == "fim", "acha a ferraria")
	ver(visto == {&"viu_a_cidade": 1, &"desembarcou": 1, &"soube_do_navio": 1, &"achou_ferraria": 1}, "cada momento uma vez %s" % visto)
	print("TESTES CHEGADA %d, falhas %d" % [contas, falhas]); quit(1 if falhas else 0)
