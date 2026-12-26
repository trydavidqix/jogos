extends "res://testes/correr_ilha.gd"
## A ferraria jogada com teclas: mostrar a marca, subir com o mico ate a janela, sair, ouvir o aprendiz e olhar o mar.


func _initialize() -> void:
	for a: String in OS.get_cmdline_user_args(): if "/" in a: pasta = a
	p = load("res://historia/abertura.tscn").instantiate(); root.add_child(p); await process_frame; p.pulou = true
	while p.em_cena: await process_frame
	await quadros(20); if p.vila.dentro: p.vila.mudar(false)
	var m: Node3D = load("res://historia/mar.gd").new(); m.historia = p; p.add_child(m); p.mar = m; await quadros(2); m.comecar(); await quadros(10)
	for pose: PoseAlvo in m._poses: pose.queue_free()
	m._poses.clear(); m.barco.desembarcar(); m.rumo.process_mode = Node.PROCESS_MODE_DISABLED
	var fc := {}; var ff := {}
	for q: Array in [["redeiro", "avo-pescador", fc], ["feirante", "avo-cozinheira", fc], ["marujo", "pai", fc], ["moradora", "mae", fc], ["mestre", "avo-pescador", ff], ["aprendiz", "pai", ff], ["soldado", "capitao", ff]]: if not ResourceLoader.exists("res://personagens/%s.glb" % q[0]): q[2][q[0]] = q[1]
	if not ff.is_empty(): print("nota corpos provisorios: ", ff.keys())
	var Ch: GDScript = load("res://historia/chegada.gd"); Ch.molde = fc; var c: Node3D = Ch.new(); c.historia = p; c.mar = m; p.add_child(c); await quadros(2); c.comecar(); await espera(func() -> bool: return not c._falando, "a cidade abre")
	c._atraca(); await espera(func() -> bool: return c.modo == "amarra", "encosta"); c._amarra(); await espera(func() -> bool: return c.modo == "procura" and not c._falando, "desembarca"); c.modo = "fim"
	var Fe: GDScript = load("res://historia/ferraria.gd"); Fe.molde = ff; n = Fe.new(); n.historia = p; n.mar = m; n.chegada = c; p.add_child(n); await quadros(2)
	var visto := {}; for s: StringName in [&"mostrou_marca", &"viu_soldados", &"soube_do_pai", &"olhou_o_mar"]: n.connect(s, func() -> void: visto[s] = visto.get(s, 0) + 1)
	n.comecar(); await espera(func() -> bool: return n.modo == "fala" and not n._falando, "entra na ferraria"); await foto("01-entra"); var v: Node3D = p.vila
	await vai(n._marca(n.forja, "menino"), "ate o mestre", .8); await quadros(6); await foto("02-mestre"); ver(n.pista() == "falar", "convite de falar"); await toca(&"agir"); await quadros(80); await foto("03-conversa")
	await espera(func() -> bool: return visto.has(&"mostrou_marca") or (n._peca != null and n._peca.is_inside_tree()), "mostra a marca"); await quadros(100); await foto("04-marca"); await espera(func() -> bool: return visto.has(&"mostrou_marca"), "marca vista"); await quadros(90); await foto("05-reage"); await quadros(170); await foto("06-nega")
	await espera(func() -> bool: return n.modo == "sobe" and not n._falando, "o mico vai subir"); await toca(&"trocar"); await espera(func() -> bool: return n.dupla.atual() == &"mico" and not n.dupla._voando, "e o mico"); await foto("07-mico")
	await vai(n._marca(n.forja, "caixote0") + Vector3(-1.3, -.82, 0), "ao pe dos caixotes", .4)
	for k: String in ["caixote0", "caixote1", "caixote2", "viga0"]: await vai(n._marca(n.forja, k), k, .42, true, 900)
	await foto("08-viga"); await vai(n._marca(n.forja, "viga1"), "viga1", .35); await vai(n._marca(n.forja, "espreita"), "janela alta", .5); await quadros(10); await foto("09-janela"); ver(n.pista() == "espreitar", "convite de espreitar"); await toca(&"agir")
	await espera(func() -> bool: return is_instance_valid(n._moldura), "espreita"); await quadros(110); await foto("10-soldados"); await espera(func() -> bool: return visto.has(&"viu_soldados"), "ve os soldados"); await quadros(100); await foto("11-sussurra")
	await espera(func() -> bool: return n.modo == "sai" and not n._falando, "o mestre pede que va"); await vai(n._marca(n.forja, "saida"), "ate a porta", .9); await foto("12-porta"); await toca(&"agir"); await espera(func() -> bool: return n.aprendiz.anim.current_animation == "andar", "o aprendiz corre atras"); await quadros(30); await foto("13-espera")
	await quadros(200); await foto("14-segredo"); await quadros(280); await foto("15-vivo"); await espera(func() -> bool: return visto.has(&"soube_do_pai"), "sabe do pai"); await quadros(90); await foto("16-alegria")
	await espera(func() -> bool: return n.modo == "cais" and not n._falando, "volta a andar"); await quadros(40); await foto("17-praca"); var Obra: GDScript = load("res://mundo/cidade/obra_cidade.gd")
	for q: Vector3 in [Vector3(18, 4.4, -58), Vector3(16.5, 4.4, -52)]: await vai(n.cidade.to_global(q), "praca", 1.2)
	for u: float in [.95, .8, .65, .5, .35, .2, .05]: await vai(n.cidade.to_global(Obra.rua_ponto(u, 0.0, 0.0)), "desce %.2f" % u, .9)
	await vai(n.cidade.to_global(Vector3(0, 1.2, -1.5)), "ate o molhe", 1.0); await vai(n._marca(n.cidade, "desembarque"), "ponta do cais", 2.5); await quadros(5); ver(n.pista() == "olhar", "convite de olhar o mar"); await toca(&"agir"); await quadros(200); await foto("18-mar")
	await espera(func() -> bool: return n.modo == "fim", "acaba o capitulo"); await foto("19-fim"); ver(visto == {&"mostrou_marca": 1, &"viu_soldados": 1, &"soube_do_pai": 1, &"olhou_o_mar": 1}, "cada momento uma vez %s" % visto)
	print("TESTES FERRARIA %d, falhas %d" % [contas, falhas]); quit(1 if falhas else 0)
