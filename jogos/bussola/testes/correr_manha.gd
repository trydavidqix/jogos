extends "res://testes/correr_ilha.gd"
## Amanhecer no barco, jogado com teclas: acordar, maleta, pesca, fogareiro e refeicao.


func segura(acao: StringName, k: int) -> void:
	Input.action_press(acao); await quadros(k); Input.action_release(acao); await quadros(4)


## Pesca como uma pessoa: lanca, espera a mordida, puxa e alivia
func pescar() -> void:
	var k := 0; var l = n.pesca.lance; var fotos := {}; var mao := false
	while n.modo == "pesca" and k < 5400:
		var quer := false
		match String(l.fase):
			"pronto": quer = k % 40 > 20
			"carrega": quer = l.carga < .6
			"morde": quer = k % 10 < 5
			"luta": quer = l.tensao < .62 and not l.puxando
			"mostra": quer = k % 60 > 50
		if quer and not mao: Input.action_press(&"agir")
		elif mao and not quer: Input.action_release(&"agir")
		mao = quer
		if not fotos.has(l.fase) and l.tempo > .6: fotos[l.fase] = true; await foto("2%d-%s" % [fotos.size(), l.fase])
		await physics_frame; k += 1
	Input.action_release(&"agir"); ver(k < 5400, "pesca termina, ficou em %s" % l.fase); ver(n.pesca.quantos >= 1, "pescou")


func _initialize() -> void:
	for a: String in OS.get_cmdline_user_args(): if "/" in a: pasta = a
	p = load("res://historia/abertura.tscn").instantiate(); root.add_child(p); await process_frame; p.pulou = true
	while p.em_cena: await process_frame
	await quadros(20); if p.vila.dentro: p.vila.mudar(false)
	var m: Node3D = load("res://historia/mar.gd").new(); m.historia = p; p.add_child(m); await quadros(2); m.comecar(); await quadros(10)
	for pose: PoseAlvo in m._poses: pose.queue_free()
	m._poses.clear(); m.barco.desembarcar(); m.camera.set_physics_process(false); m.camera.set_process_unhandled_input(false); m.rumo.process_mode = Node.PROCESS_MODE_DISABLED
	for c: Node in m.rumo.get_children(): if c is CanvasLayer or c is CanvasItem or c is Node3D: c.hide()
	p.tela.escurece(1.0, 0.0)
	n = load("res://historia/manha.gd").new(); n.historia = p; n.mar = m; p.add_child(n); await quadros(2)
	var visto := [0, 0, 0]; n.acordaram.connect(func() -> void: visto[0] += 1); n.linha_pronta.connect(func() -> void: visto[1] += 1); n.comeram.connect(func() -> void: visto[2] += 1)
	n.comecar(); await quadros(290); await foto("01-acorda"); await quadros(300); await foto("02-fome"); await espera(func() -> bool: return n.modo == "maleta" and not n._falando, "acordam"); ver(visto[0] == 1, "acordaram uma vez")
	await quadros(50); await foto("03-maleta"); ver(n.pista() == "maleta", "convite da maleta"); await toca(&"agir"); await quadros(50); await foto("04-abre"); await espera(func() -> bool: return n.modo == "escolhe" and not n._falando, "maleta aberta")
	await foto("05-de-cima"); await toca(&"mover_esquerda"); ver(n.indice == n.NOMES["linha"].size() - 1, "volta ao fim da lista"); await toca(&"mover_direita"); ver(n.indice == 0, "volta ao principio")
	for i in 4:
		if i % 2 == 0: await toca(&"mover_direita")
		await quadros(30); await foto("06-escolhe%d" % i); await toca(&"agir"); await quadros(60)
	ver(n.escolhas.size() == 4 and visto[1] == 1, "quatro escolhas, linha pronta"); await foto("07-linha"); await espera(func() -> bool: return n.modo == "pronta" and not n._falando, "linha montada")
	await foto("08-pronta"); await toca(&"agir"); await espera(func() -> bool: return n.modo == "pesca" and n.pesca != null, "comeca a pesca"); await quadros(40); await pescar()
	await espera(func() -> bool: return n.modo == "fogo" and not n._falando, "volta ao barco"); await foto("30-fogareiro"); await toca(&"agir"); await espera(func() -> bool: return n.modo == "assa" and not n._falando, "fogo aceso"); await foto("31-assa")
	await segura(&"agir", 240); ver(n.assado > .4 and n.assado < .85, "assa enquanto se segura: %.2f" % n.assado); await segura(&"agir", 180); ver(n.pista() == "servir", "fica dourado"); await foto("32-dourado"); await toca(&"agir")
	await quadros(100); await foto("33-serve"); await quadros(72); await quadros(26); await foto("34-come"); await quadros(180); await foto("34b-come"); await espera(func() -> bool: return n.modo == "fim", "comem"); await foto("35-fim"); ver(visto[2] == 1, "comeram uma vez")
	print("TESTES MANHA %d, falhas %d" % [contas, falhas]); quit(1 if falhas else 0)
