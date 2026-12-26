extends "res://testes/correr_ilha.gd"
## Preparativos jogados com teclas: mico no mercado, menino no cais, assobio, troca pelo ar e partida no barco maior.
const OBRA := "res://mundo/cidade/obra_cidade.gd"


func _troca(quem: StringName) -> void:
	await toca(&"trocar"); await espera(func() -> bool: return n.dupla.atual() == quem and not n.dupla._voando, "passa a ser o %s" % quem, 300)


func _initialize() -> void:
	for a: String in OS.get_cmdline_user_args(): if "/" in a: pasta = a
	p = load("res://historia/abertura.tscn").instantiate(); root.add_child(p); await process_frame; p.pulou = true
	while p.em_cena: await process_frame
	await quadros(20); if p.vila.dentro: p.vila.mudar(false)
	var m: Node3D = load("res://historia/mar.gd").new(); m.historia = p; p.add_child(m); p.mar = m; await quadros(2); m.comecar(); await quadros(10)
	for pose: PoseAlvo in m._poses: pose.queue_free()
	m._poses.clear(); m.barco.desembarcar(); m.rumo.process_mode = Node.PROCESS_MODE_DISABLED
	var fc := {}; var fp := {}
	for q: Array in [["redeiro", "avo-pescador", fc], ["feirante", "avo-cozinheira", fc], ["marujo", "pai", fc], ["moradora", "mae", fc], ["soldado", "capitao", fp]]: if not ResourceLoader.exists("res://personagens/%s.glb" % q[0]): q[2][q[0]] = q[1]
	var Ch: GDScript = load("res://historia/chegada.gd"); Ch.molde = fc; var c: Node3D = Ch.new(); c.historia = p; c.mar = m; p.add_child(c); await quadros(2); c.comecar(); await espera(func() -> bool: return not c._falando, "a cidade abre")
	c._atraca(); await espera(func() -> bool: return c.modo == "amarra", "encosta"); c._amarra(); await espera(func() -> bool: return c.modo == "procura" and not c._falando, "desembarca"); c.modo = "fim"; c.set_physics_process(false); c.convite.hide()
	var Pr: GDScript = load("res://historia/preparativos.gd"); Pr.molde = fp; if not ResourceLoader.exists("res://mundo/barco_maior/barco_maior.gd"): Pr.navio_molde = load("res://testes/barco_ensaio.gd"); print("nota barco provisorio")
	n = Pr.new(); n.historia = p; n.mar = m; n.chegada = c; p.add_child(n); await quadros(2); c.dupla.set_physics_process(false); c.dupla.ativa = false; n._poe(p.vila.menino, c.cidade.to_global(Vector3(-.4, 1.12, 15.2))); n._poe(p.vila.mico, c.cidade.to_global(Vector3(.45, 1.12, 15.3))); p.vila.menino.set_physics_process(false); p.vila.mico.set_physics_process(false)
	para_na_fala = true; var visto := {}; for s: StringName in [&"viu_barco", &"assobio", &"ajudou", &"zarpou"]: n.connect(s, func() -> void: visto[s] = visto.get(s, 0) + 1)
	n.comecar(); await quadros(100); await foto("01-vamos"); await quadros(200); await foto("02-calma"); await quadros(430); await foto("03-plano"); await espera(func() -> bool: return n.modo == "reparte" and not n._falando, "divide as tarefas")
	await quadros(100); await foto("04-voo"); await espera(func() -> bool: return n.dupla.atual() == &"mico" and not n.dupla._voando, "comeca com o mico"); await quadros(20); await foto("05-mico")
	var O: GDScript = load(OBRA); var g: Transform3D = n.cidade.global_transform; var r: Array = O.rotas_trepar(); var falta := func(i: int) -> bool: return not n.sacos[i].has_meta(&"foi")
	var rua := func(u: float) -> Vector3: return g * O.rua_ponto(u, 0.0, 0.0)
	if "fim" in OS.get_cmdline_user_args():  # atalho: so do aperto em diante
		n.itens = 4; n.espiou = true; n.serve = true; for i in 4: n.sacos[i].set_meta(&"foi", true)
		n._poe(p.vila.menino, g * Vector3(-18.2, 1.2, 10.9)); await vai(g * r[2][0].pos, "rota 2", .5); await vai(g * r[2][1].pos, "caixote", .45, true, 900); await vai(g * r[2][2].pos, "caixote alto", .45, true, 900); visto[&"viu_barco"] = 1
		for s: Node in n.soldados: s.queue_free()
		n.soldados.clear()
	else:
		await vai(g * r[0][0].pos, "rota 0", .5)
		for k in [1, 2, 3]: if falta.call(0): await vai(g * r[0][k].pos, "rota 0 passo %d" % k, .45, true, 900)
		ver(n.itens == 1, "peixe no toldo"); await foto("06-toldo"); await vai(rua.call(.2), "volta a rua", .8)
		for i in [1, 2]: await vai(rua.call([.24, .37][i - 1]), "rua", .7); if falta.call(i): await vai(n.sacos[i].global_position - Vector3.UP * .1, "saco %d" % i, .6, true, 900)
		ver(n.itens == 3, "tres sacos %d" % n.itens); await foto("07-tres"); await vai(rua.call(.45), "rua .45", .8)
		await _troca(&"menino"); await quadros(10); await foto("08-menino"); await vai(g * n.ESPIA, "atras da carga", .8); ver(n.pista() == "espiar", "convite de espiar"); await toca(&"agir"); await quadros(90); await foto("09-espia"); await quadros(150); await foto("10-soldados"); await quadros(330); await foto("11-vao")
		await espera(func() -> bool: return n.espiou and not n._falando, "os soldados vao almocar"); await vai(g * Vector3(-18, 1.2, -.6), "pe do molhe", .8); await vai(g * Vector3(-18, 1.15, 7.0), "molhe", .8); await vai(g * Vector3(-18.2, 1.15, 10.9), "junto do barco", .8); ver(n.pista() == "ver_barco", "convite de ver o barco"); await toca(&"agir"); await quadros(110); await foto("12-barco"); await espera(func() -> bool: return n.serve and not n._falando, "o barco serve")
		await _troca(&"mico"); await vai(g * r[1][0].pos, "rota 1", .5)
		for k in [1, 2, 3]: if falta.call(3): await vai(g * r[1][k].pos, "rota 1 passo %d" % k, .45, true, 900)
		ver(n.itens == 4, "pao no toldo"); await vai(rua.call(.6), "rua .6", .9); await vai(rua.call(.75), "rua .75", .9); await vai(g * r[2][0].pos, "rota 2", .5)
		for k in [1, 2]: if falta.call(4): await vai(g * r[2][k].pos, "rota 2 passo %d" % k, .45, true, 900)
	ver(n.itens == 5, "cinco mantimentos"); await quadros(150); await foto("13-apuros"); await espera(func() -> bool: return visto.has(&"assobio"), "assobia"); await quadros(60); await foto("14-assobio"); await espera(func() -> bool: return n.modo == "socorro" and not n._falando, "pede ajuda"); await quadros(20); await foto("15-troca")
	var antes: Vector3 = p.vila.mico.global_position; Input.action_press(&"mover_frente"); await quadros(30); Input.action_release(&"mover_frente"); ver(p.vila.mico.global_position.distance_to(antes) < .2, "o mico espera")
	await toca(&"trocar"); await quadros(65); await foto("16-pelo-ar"); await espera(func() -> bool: return n.dupla.atual() == &"menino" and not n.dupla._voando, "volta ao menino")
	for q: Vector3 in [Vector3(-18, 1.15, 4), Vector3(-18, 1.2, -1.2), Vector3(-9, 1.2, -5.4), Vector3(-1, 1.2, -5.0)]: await vai(g * q, "corre pelo cais", 1.2)
	for u: float in [.05, .2, .35]: await vai(rua.call(u), "sobe a rua", 1.0)
	n._quem(); Input.action_press(&"mover_frente"); await espera(func() -> bool: var d: Vector3 = p.vila.mico.global_position - p.vila.menino.global_position; p.vila.camera._guinada = atan2(-d.x, -d.z); return n._falando, "chega ao mico", 900); Input.action_release(&"mover_frente"); await quadros(120); await foto("17-explica"); await quadros(420); await foto("18-riso")
	await espera(func() -> bool: return n.modo == "junta" and not n._falando, "tudo esclarecido"); for u: float in [.4, .25, .1, .02]: await vai(rua.call(u), "desce a rua", 1.0)
	for q: Vector3 in [Vector3(-9, 1.2, -5.4), Vector3(-18, 1.2, -1.2), Vector3(-18, 1.15, 4), Vector3(-18.2, 1.15, 10.9)]: await vai(g * q, "volta ao barco", 1.0)
	ver(_longe_mico() < 9.0, "o mico veio junto %.1f" % _longe_mico()); ver(n.pista() == "embarcar", "convite de embarcar"); await toca(&"agir"); await quadros(130); await foto("19-a-bordo"); await quadros(430); await foto("20-vela"); await quadros(300); await foto("21-parte"); await espera(func() -> bool: return n.modo == "fim", "zarpa"); await foto("22-fim")
	ver(visto == {&"viu_barco": 1, &"assobio": 1, &"ajudou": 1, &"zarpou": 1}, "cada momento uma vez %s" % visto); print("TESTES PREPARATIVOS %d, falhas %d" % [contas, falhas]); quit(1 if falhas else 0)


func _longe_mico() -> float: return p.vila.mico.global_position.distance_to(p.vila.menino.global_position)
