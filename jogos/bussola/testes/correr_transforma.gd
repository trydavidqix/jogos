extends "res://testes/correr_ilha.gd"
## A primeira transformacao jogada com teclas: medalhao, mergulho, nadar pelo recife, perolas e volta ao barco.


func _initialize() -> void:
	for a: String in OS.get_cmdline_user_args(): if "/" in a: pasta = a
	p = load("res://historia/abertura.tscn").instantiate(); root.add_child(p); await process_frame; p.pulou = true
	while p.em_cena: await process_frame
	await quadros(20); if p.vila.dentro: p.vila.mudar(false)
	var m: Node3D = load("res://historia/mar.gd").new(); m.historia = p; p.add_child(m); await quadros(2); m.comecar(); await quadros(10)
	for pose: PoseAlvo in m._poses: pose.queue_free()
	m._poses.clear(); m.barco.desembarcar(); m.camera.set_physics_process(false); m.camera.set_process_unhandled_input(false); m.rumo.process_mode = Node.PROCESS_MODE_DISABLED
	for c: Node in m.rumo.get_children(): if c is CanvasLayer or c is CanvasItem or c is Node3D: c.hide()
	p.tela.escurece(1.0, 0.0); var man: Node3D = load("res://historia/manha.gd").new(); man.historia = p; man.mar = m; p.add_child(man); await quadros(2); man.comecar(); await quadros(4); await espera(func() -> bool: return man.modo == "maleta" and not man._falando, "manha pronta"); man.modo = "fim"; man.objetivo(); man.convite.hide(); await quadros(4)
	n = load("res://historia/transforma.gd").new(); n.historia = p; n.mar = m; n.manha = man; p.add_child(n); await quadros(2); n.comecar(); await quadros(120); await foto("01-medalhao"); ver(n.pista() == "medalhao", "convite do medalhao")
	await toca(&"agir"); await quadros(200); await foto("02-brilha"); await espera(func() -> bool: return n.roda.aberta, "a roda abre"); await quadros(70); await foto("02a-roda")
	Input.action_press(&"mover_direita"); await quadros(30); Input.action_release(&"mover_direita"); await quadros(30); ver(n.roda.qual == 2 and not n.roda.livre(2), "aponta para uma forma escondida"); await foto("02b-escondida"); await toca(&"agir"); await quadros(90); ver(n.roda.aberta and n.modo == "medalhao", "forma escondida nao transforma")
	n.roda.voltar(); await quadros(10); ver(n.pista() == "medalhao" and not n.roda.aberta, "voltar deixa olhar outra vez"); await toca(&"agir"); await espera(func() -> bool: return n.roda.aberta, "a roda abre outra vez"); await quadros(60); ver(n.roda.qual == 0, "comeca no peixe"); await toca(&"agir"); await quadros(30); await foto("02c-confirma")
	await espera(func() -> bool: return n.modo == "mergulha", "vai mergulhar"); await quadros(38); await foto("03-salto"); await quadros(18); await foto("04-salto"); await quadros(18); await foto("05-agua")
	await espera(func() -> bool: return n.recife != null, "chega ao recife"); await quadros(120); await foto("06-debaixo"); await quadros(100); await foto("07-aneis"); await espera(func() -> bool: return n.peixe != null, "vira peixe"); await quadros(100); await foto("08-peixe")
	await espera(func() -> bool: return n.modo == "nado", "nada livre"); await quadros(60); await foto("09-nado"); var de: Vector3 = n.peixe.global_position
	Input.action_press(&"mover_frente"); await quadros(90); await foto("10-frente"); Input.action_release(&"mover_frente"); ver(n.peixe.global_position.distance_to(de) > 3.0, "nada para a frente")
	var i := 11
	for alvo: String in ["perola0", "arco", "gruta", "naufragio", "cortina", "jardim", "subida"]:
		var chegou := await nada(n._marca(alvo), alvo); ver(chegou, "chega a " + alvo); await foto("%d-%s" % [i, alvo]); i += 1
	n.peixe.global_position = Vector3(900 + 36, -1.2, 900); n.camera._guinada = -PI * .5; Input.action_press(&"mover_frente"); Input.action_press(&"correr"); await quadros(420); Input.action_release(&"mover_frente"); Input.action_release(&"correr"); ver(n.peixe.global_position.x < 943.0, "nao sai da bacia: %.1f" % n.peixe.global_position.x); ver(await nada(n._marca("subida"), "subida"), "volta a subida")
	ver(n.apanhadas >= 1, "apanhou perolas: %d" % n.apanhadas); ver(n.visto.size() >= 3, "comentou o que viu"); await quadros(20); ver(n.pista() == "subir", "convite de voltar"); await toca(&"agir")
	await espera(func() -> bool: return n.modo == "sobe" and n.barco.visible, "volta ao barco"); await quadros(130); await foto("19-volta"); await espera(func() -> bool: return n.modo == "fim", "acaba")
	print("TESTES TRANSFORMA %d, falhas %d" % [contas, falhas]); quit(1 if falhas else 0)


## Caminho livre numa grelha de 1 m, com a mesma fisica do peixe; depois nada por ele com as teclas e a camara
func caminho(de: Vector3, ate: Vector3) -> PackedVector3Array:
	var e: PhysicsDirectSpaceState3D = n.get_world_3d().direct_space_state; var c := PhysicsShapeQueryParameters3D.new(); var s := SphereShape3D.new(); s.radius = .36; c.shape = s; c.exclude = [n.peixe.get_rid()]
	var a := AStar3D.new(); var ids := {}; var fila: Array[Vector3i] = [Vector3i.ZERO]; ids[Vector3i.ZERO] = 0; a.add_point(0, de); var fim := -1; var k := 0
	while k < fila.size() and fila.size() < 160000:
		var q := fila[k]; k += 1; var aqui := de + Vector3(q)
		if aqui.distance_to(ate) < 1.1: fim = ids[q]; break
		for d: Vector3i in [Vector3i.RIGHT, Vector3i.LEFT, Vector3i.UP, Vector3i.DOWN, Vector3i.BACK, Vector3i.FORWARD]:
			var r := q + d; var ali := de + Vector3(r)
			if ids.has(r):
				if ids[r] >= 0: a.connect_points(ids[q], ids[r])
				continue
			if ali.y > -.4 or ali.y < -12.5 or Vector2((ali.x - 900.0) / 41.0, (ali.z - 900.0) / 32.0).length() > .97: ids[r] = -1; continue
			c.transform = Transform3D(Basis.IDENTITY, ali); if not e.intersect_shape(c, 1).is_empty(): ids[r] = -1; continue
			ids[r] = fila.size(); a.add_point(ids[r], ali); a.connect_points(ids[q], ids[r]); fila.append(r)
	return a.get_point_path(0, fim) if fim >= 0 else PackedVector3Array()


func nada(para: Vector3, nome: String) -> bool:
	var q: Nado = n.peixe; var rota := PackedVector3Array()
	for folga: Vector3 in [Vector3.ZERO, Vector3.UP * .6, Vector3(.5, .3, .5), Vector3(-.5, .3, .5), Vector3(-.5, .5, -.5), Vector3(.5, .5, -.5), Vector3.UP * 1.3]:
		if rota.is_empty(): rota = caminho(q.global_position + folga, para)
	if rota.is_empty(): print("nota sem caminho para ", nome); return false
	rota.append(para); var i := 0; var k := 0; var antes := q.global_position
	while i < rota.size() and k < 7200:
		var d := rota[i] - q.global_position; if d.length() < (.8 if i == rota.size() - 1 else .5) or (i < rota.size() - 1 and q.global_position.distance_to(rota[i + 1]) < d.length() + .25): i += 1; continue
		n.camera._guinada = lerp_angle(n.camera._guinada, atan2(-d.x, -d.z), .4 if Vector2(d.x, d.z).length() > .3 else 0.0)
		if Vector2(d.x, d.z).length() > .25: Input.action_press(&"mover_frente")
		else: Input.action_release(&"mover_frente")
		if d.y > .2: Input.action_press(&"saltar")
		else: Input.action_release(&"saltar")
		if d.y < -.2: Input.action_press(&"descer")
		else: Input.action_release(&"descer")
		await physics_frame; k += 1
		if k % 120 == 0:  # encostou: procura outro caminho dali
			if "fala" in OS.get_cmdline_user_args(): print("nota ", nome, " ", k, " ", (q.global_position - n.FUNDO).round(), " alvo ", (rota[mini(i, rota.size() - 1)] - n.FUNDO).round(), " ", i, "/", rota.size())
			if q.global_position.distance_to(antes) < .6: rota = caminho(q.global_position, para); rota.append(para); i = 0
			antes = q.global_position
	for a: StringName in [&"mover_frente", &"saltar", &"descer"]: Input.action_release(a)
	await quadros(24); return i >= rota.size()
