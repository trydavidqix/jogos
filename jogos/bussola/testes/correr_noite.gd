extends SceneTree
## A noite da fuga: janela, rede, varanda, equipamento e barco. Com uma pasta e janela, tira fotos.
var falhas := 0
var contas := 0
var p: Node
var n: Node3D
var pasta := ""
var acoes := [&"mover_direita", &"mover_esquerda", &"mover_tras", &"mover_frente"]


func ver(certo: bool, texto: String) -> void:
	contas += 1
	if not certo: falhas += 1; print("FALHA ", texto)


func larga() -> void:
	for a: StringName in acoes: Input.action_release(a)


func empurra(quem: Node3D, alvo: Vector2) -> void:
	var d := (alvo - Vector2(quem.global_position.x, quem.global_position.z)).normalized(); var z := root.get_camera_3d().global_basis.z; var f := Vector2(z.x, z.z).normalized(); var x := d.dot(Vector2(f.y, -f.x)); var y := d.dot(f); var v := [x, -x, y, -y]
	for i in 4:
		if v[i] > .001: Input.action_press(acoes[i], v[i])
		else: Input.action_release(acoes[i])


func quadros(k: int) -> void:
	for q in k: await physics_frame


func aperta(acao := &"agir") -> void:
	Input.action_press(acao); await quadros(4); Input.action_release(acao); await quadros(4)


func ate(quem: Node3D, alvo: Vector2, perto: float, limite: int, fim := func() -> bool: return false) -> bool:
	var k := 0
	while Vector2(quem.global_position.x, quem.global_position.z).distance_to(alvo) > perto and k < limite and not fim.call(): empurra(quem, alvo); await physics_frame; k += 1
	larga(); return k < limite


func calado(limite := 1500) -> void:
	var k := 0
	while (n._falando or n.dupla._voando) and k < limite: await physics_frame; k += 1
	ver(k < limite, "a conversa acaba (%s)" % n.modo); await quadros(3)


func foto(nome: String) -> void:
	if pasta == "" or DisplayServer.get_name() == "headless": return
	await quadros(20); await RenderingServer.frame_post_draw; root.get_texture().get_image().save_jpg("%s/%s.jpg" % [pasta, nome], .92)


## Sala de ensaio, so para quando a verdadeira ainda nao existe
func _ensaio() -> PackedScene:
	var s := Node3D.new(); var c := StaticBody3D.new(); s.add_child(c); c.owner = s
	for q: Array in [[Vector3(0, -.2, 0), Vector3(12, .4, 14)], [Vector3(3, 1.2, -5), Vector3(2, 2.4, 1)]]:
		var f := CollisionShape3D.new(); var b := BoxShape3D.new(); b.size = q[1]; f.shape = b; f.position = q[0]; c.add_child(f); f.owner = s
	c.add_to_group(&"escalavel", true)
	for m: Array in [["entra_menino", Vector3(0, 0, 3)], ["entra_mico", Vector3(1, 0, 3)], ["saida", Vector3(0, 0, 5.5)], ["item_mochila", Vector3(-3, 0, 0)], ["item_faixa", Vector3(-3, .4, -3)], ["item_lanterna", Vector3(0, .5, -4)], ["item_corda", Vector3(3, 0, 1)], ["item_luneta", Vector3(2.6, 2.4, -5)], ["item_comida", Vector3(3.4, 2.4, -5)]]:
		var k := Marker3D.new(); k.name = m[0]; k.position = m[1]; s.add_child(k); k.owner = s
	var e := PackedScene.new(); e.pack(s); s.free(); return e


func _initialize() -> void:
	for a: String in OS.get_cmdline_user_args(): if "/" in a: pasta = a
	p = load("res://historia/abertura.tscn").instantiate(); root.add_child(p); await process_frame; p.pulou = true
	while p.em_cena: await process_frame
	await quadros(60)
	n = load("res://historia/noite.gd").new(); n.historia = p
	if not ResourceLoader.exists(n.INTERIOR): n.cena_sala = _ensaio(); print("sala de ensaio")
	p.add_child(n); await quadros(5); n.comecar(); await quadros(80)
	var m: CharacterBody3D = p.vila.menino; var c: CharacterBody3D = p.vila.mico; var o: Vector3 = p.vila.origem_quarto
	ver("janela" in p.tela.alvo.text, "objetivo da janela"); ver(n.pista() == "", "longe da janela nao ha convite")
	ver(await ate(m, Vector2(o.x, o.z + 2.6), .3, 700, func() -> bool: return n.pista() == "janela"), "chega a janela %s" % (m.position - o)); await foto("1-janela")
	await aperta(); await calado(); await quadros(40); ver(n.modo == "rua" and not p.vila.dentro, "esta na rua"); ver(m.is_on_floor(), "no chao fora de casa %s" % m.position); await foto("2-rua")
	for q: Vector2 in [Vector2(-9, -12.4), Vector2(-7, -9.6), Vector2(-7, .8), Vector2(-3.4, 3.2), Vector2(0, 2.4)]: ver(await ate(m, q, .7, 900), "caminho ate %s, parou em %s" % [q, m.position])
	ver(n.pista() == "porta", "porta da taverna"); await foto("3-porta"); await aperta(); await calado(); ver(n.modo == "subir" and n.dupla.ativa, "pode trocar")
	ver("mico" in p.tela.alvo.text, "explica a troca"); await aperta(&"trocar"); await calado(); ver(n.dupla.atual() == &"mico", "e o mico")
	ver(await ate(c, Vector2(n.REDE.x, 2.4), .3, 900), "mico chega a rede %s" % c.position)
	var k := 0
	while not n._na_varanda() and k < 700:
		if n.dupla._controle_mico.escalando: larga(); Input.action_press(&"mover_frente")
		else: empurra(c, Vector2(n.REDE.x, .5))
		await physics_frame; k += 1
		if k == 60: await foto("4-rede")
	larga(); ver(k < 700, "mico na varanda em %.1f s %s" % [k / 60.0, c.position]); await quadros(20); await foto("5-varanda")
	ver(n.pista() == "varanda", "convite na varanda"); await aperta(); await calado(); ver(n.modo == "equipar" and n.dupla.atual() == &"menino", "dentro, com o menino"); await foto("6-dentro")
	for i: StringName in [&"mochila", &"faixa", &"lanterna", &"corda"]:
		var a: Vector3 = n._marca("item_" + i); ver(await ate(m, Vector2(a.x, a.z), .9, 700), "ate %s %s" % [i, m.position]); await aperta(); await calado(); ver(n.levadas.has(i), "pegou %s" % i)
	await foto("7-equipado"); ver("alto" in p.tela.alvo.text, "manda trocar: " + p.tela.alvo.text)
	await aperta(&"trocar"); await calado()
	for i: StringName in n.ALTAS:
		var a: Vector3 = n._marca("item_" + i); k = 0
		while n._perto() != i and k < 1500:
			if n.dupla._controle_mico.escalando: larga(); Input.action_press(&"mover_frente")
			else: empurra(c, Vector2(a.x, a.z))
			await physics_frame; k += 1
		larga(); ver(k < 1500, "mico alcanca %s %s" % [i, c.position]); await foto("8-" + i); await aperta(); await calado(); ver(n.levadas.has(i), "pegou %s" % i)
	ver(n.modo == "saida", "tudo pronto"); var s: Vector3 = n._marca("saida")
	ver(await ate(c, Vector2(s.x, s.z), 1.2, 1200), "volta a porta"); await aperta(); await calado(); await quadros(40); ver(n.modo == "pier" and n.dupla.atual() == &"menino", "la fora com o menino"); await foto("9-pier")
	for q: Vector2 in [Vector2(-3.4, 3.6), Vector2(-9.9, 4.2), Vector2(-9.6, 9.0), Vector2(-8.6, 10.9)]: ver(await ate(m, q, .7, 900), "pier %s, parou em %s" % [q, m.position])
	ver(n.pista() == "barco", "convite do barco %s" % m.position); await foto("10-barco"); var foi := [false]; n.partiu.connect(func() -> void: foi[0] = true)
	await aperta(); await quadros(480); ver(foi[0] and n.modo == "fim", "partiram")
	print("TESTES NOITE %d, falhas %d" % [contas, falhas]); quit(1 if falhas else 0)
