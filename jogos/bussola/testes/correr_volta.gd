extends SceneTree
## Da porta da taverna a porta da forja: a mamae busca o menino, ele arruma o quarto e saem os dois.
## Com uma pasta como argumento, e com janela, tira fotos.
var falhas := 0
var contas := 0
var p: Node
var m: CharacterBody3D
var pasta := ""
var acoes := [&"mover_direita", &"mover_esquerda", &"mover_tras", &"mover_frente"]


func ver(certo: bool, texto: String) -> void:
	contas += 1
	if not certo: falhas += 1; print("FALHA ", texto)


func larga() -> void:
	for a: StringName in acoes: Input.action_release(a)


func empurra(alvo: Vector2) -> void:
	var d := (alvo - Vector2(m.position.x, m.position.z)).normalized(); var z := root.get_camera_3d().global_basis.z; var f := Vector2(z.x, z.z).normalized(); var x := d.dot(Vector2(f.y, -f.x)); var y := d.dot(f); var v := [x, -x, y, -y]
	for i in 4:
		if v[i] > .001: Input.action_press(acoes[i], v[i])
		else: Input.action_release(acoes[i])


func quadros(n: int) -> void:
	for q in n: await physics_frame


func aperta() -> void:
	Input.action_press(&"agir"); await quadros(4); Input.action_release(&"agir"); await quadros(4)


func foto(nome: String) -> void:
	if pasta == "" or DisplayServer.get_name() == "headless": return
	await process_frame; await process_frame; root.get_texture().get_image().save_jpg("%s/%s.jpg" % [pasta, nome], .9)


func ate(alvo: Vector2, perto: float, limite: int, fim := func() -> bool: return false) -> bool:
	var k := 0
	while Vector2(m.position.x, m.position.z).distance_to(alvo) > perto and k < limite and not fim.call(): empurra(alvo); await physics_frame; k += 1
	larga(); return k < limite


## Atras da mamae ate a condicao
func segue(fim: Callable, limite: int, marca := "") -> bool:
	var k := 0
	while not fim.call() and k < limite:
		var a := Vector2(p.volta.mae.position.x, p.volta.mae.position.z)
		if Vector2(m.position.x, m.position.z).distance_to(a) > 2.2: empurra(a)
		else: larga()
		await physics_frame; k += 1
		if marca != "" and k == 260: await foto(marca)
	larga(); return k < limite


func _initialize() -> void:
	for a: String in OS.get_cmdline_user_args(): if "/" in a: pasta = a
	p = load("res://historia/abertura.tscn").instantiate(); root.add_child(p); await process_frame
	m = p.vila.menino; p.pulou = true
	while p.em_cena: await process_frame
	await quadros(60)
	# atalho ate ao fim da festa: o caminho inteiro e testado nos outros
	p.vila.mudar(false); m.position = Vector3(-.9, 1.7, 4.6); p._guia.position = Vector3(-.9, 1.7, 3.0); p._chegada(); await quadros(760)
	p.pesca.terminou.emit(1); await quadros(200)
	var f: Node3D = p.festa; f.entrar(p.porto); f.pronto = true; f.comemorar(); f._concluir(); await quadros(10)
	ver(p.volta == null and "mam" in p.tela.alvo.text, "la dentro ainda espera a mamae"); f.sair(); await quadros(5)
	var v: Node3D = p.volta; ver(v != null and v.modo == "encontro" and v.mae.visible, "a mamae chega")
	ver(not p.porto.get_node("Pai").visible, "o papai nao esta na vila")
	if OS.get_cmdline_user_args().has("forja"):  # so a parte da forja, para as fotos
		v._hora(1.0); v._falando = false; v.modo = "caminho"; v._leva(v.FORJA); v._rota.assign([v.FORJA[-1]]); v.mae.position = Vector3(11.0, 1.7, 2.4); m.position = Vector3(9.6, 1.7, 2.6); p.vila.camera.teletransportar(); await quadros(620); await _forja(v)
		print("TESTES FORJA %d, falhas %d" % [contas, falhas]); quit(1 if falhas else 0); return
	var k := 0
	while not v._falando and k < 900: await physics_frame; k += 1
	ver(k < 900, "a mamae chega ao menino sozinha (%.1f s)" % (k / 60.0)); await quadros(500); await foto("1-encontro")
	k = 0
	while v.modo == "encontro" and k < 1500: await physics_frame; k += 1
	ver(v.modo == "casa" and "casa" in p.tela.alvo.text, "vamos para casa: " + p.tela.alvo.text)
	p.pesca.terminou.emit(0); ver("casa" in p.tela.alvo.text, "a pesca nao muda o objetivo")
	ver(await segue(func() -> bool: return v._rota.is_empty(), 60 * 40, "2-caminho"), "chegaram a porta de casa %s" % m.position)
	await ate(Vector2(p.vila.PORTA, -12.6), .4, 600); await ate(Vector2(p.vila.PORTA, -15.6), .3, 600, func() -> bool: return p.vila.dentro)
	ver(p.vila.dentro and v.modo == "quarto", "entrou no quarto"); await quadros(40); ver(v._na_sala.visible and not v.mae.visible, "a mamae esta no quarto"); await foto("3-quarto")
	ver(v.pista() == "", "sem convite enquanto fala"); await quadros(420)
	# sair a meio nao estraga nada
	var o: Vector3 = p.vila.origem_quarto; await ate(Vector2(o.x, o.z - 4.3), .2, 900, func() -> bool: return not p.vila.dentro); await quadros(10)
	ver(not p.vila.dentro and "falta" in p.tela.alvo.text or p.vila.dentro, "fora, lembra o quarto: " + p.tela.alvo.text); p.vila.mudar(true); await quadros(10)
	ver("0 de 5" in p.tela.alvo.text, "de volta: " + p.tela.alvo.text)
	for i in [2, 4, 3, 1, 0]:
		var c := Vector2(o.x + v.montes[i].position.x, o.z + v.montes[i].position.z); var chegou := await ate(c, .9, 700)
		ver(v.pista() == "arrumar", "convite no monte %d (%s, %s)" % [i, chegou, m.position - o]); 
		if v.arrumados == 1: await foto("4-arrumar")
		await aperta(); await quadros(30)
		if v.arrumados == 3: await foto("5-voa")
		await quadros(50)
	ver(v.arrumados == 5 and v.modo == "conversa", "tudo arrumado (%d)" % v.arrumados); await quadros(200); await foto("6-preocupada")
	for x: Node3D in v.montes: ver(not x.visible, "monte guardado")
	k = 0
	while v.modo == "conversa" and k < 1500: await physics_frame; k += 1
	ver("forja" in p.tela.alvo.text, "objetivo da forja: " + p.tela.alvo.text)
	await ate(Vector2(o.x, o.z - 2.4), .3, 700); await ate(Vector2(o.x, o.z - 4.4), .2, 700, func() -> bool: return not p.vila.dentro); await quadros(20)
	ver(not p.vila.dentro and v.mae.visible, "a mamae espera la fora"); var foi := [0]; v.chegou_forja.connect(func() -> void: foi[0] += 1)
	ver(await segue(func() -> bool: return v.modo == "forja", 60 * 50, "7-saida"), "chegaram a forja %s mamae %s" % [m.position, v.mae.position]); await quadros(100); await foto("8-forja"); await quadros(320)
	ver(foi[0] == 1, "chegou_forja uma vez")
	await _forja(v)
	print("TESTES VOLTA %d, falhas %d" % [contas, falhas]); quit(1 if falhas else 0)


## Da chave ao regresso, ja de noite
func _forja(v: Node3D) -> void:
	var f: Node3D = p.oficina; ver("Abra" in p.tela.alvo.text and f.com_chave, "a mamae da a chave: " + p.tela.alvo.text); ver(p.relogio.atual > .95, "ja entardeceu (%.2f)" % p.relogio.atual)
	await ate(Vector2(14.03, 2.0), .4, 900); await quadros(5); ver(f._pode_abrir, "pode abrir a porta %s" % m.position); await aperta(); ver(f.modo == &"porta", "a porta abre"); await quadros(90); await foto("9-chave")
	await quadros(240); ver(f.modo == &"sala" and v.modo == "busca" and v._na_forja.visible and not v.mae.visible, "dentro da oficina, com a mamae"); await foto("a-destruida")
	await aperta(); ver(f.modo == &"sala", "nada acontece durante a fala"); await quadros(660); ver("0 de 2" in p.tela.alvo.text, "procurar: " + p.tela.alvo.text)
	ver(not p.pesca.can_process(), "sem caderno na oficina")
	# sair a meio e voltar
	f.sair(); await quadros(10); ver("faltam" in p.tela.alvo.text and v.mae.visible, "fora, lembra as pistas: " + p.tela.alvo.text); f.entrar(p.porto); await quadros(30); ver("0 de 2" in p.tela.alvo.text, "de volta a busca")
	for id: StringName in [&"achado_mico", &"achado_menino"]:
		var alvo: Vector3 = f.get_node(NodePath(id)).global_position
		await ate(Vector2(alvo.x, alvo.z), 1.6, 500); await quadros(4); ver(f._proxima() == id, "perto da pista %s" % id); await aperta(); await quadros(110); ver(f.modo == &"olhar", "olha a pista"); await foto("b-" + id); await quadros(480)
		ver(f.feitas.has(id) and not f.get_node(NodePath(id)).visible, "pista guardada")
	await quadros(500); ver(v.modo == "noite" and v.pistas == 2, "as duas pistas: " + p.tela.alvo.text); f.sair(); await quadros(30); ver(p.relogio.atual > 1.95, "ja e noite (%.2f)" % p.relogio.atual); await foto("c-noite")
	ver(await segue(func() -> bool: return v._rota.is_empty(), 60 * 45, "d-regresso"), "de volta a casa %s" % m.position)
	await ate(Vector2(p.vila.PORTA, -12.6), .4, 600); await ate(Vector2(p.vila.PORTA, -15.6), .3, 600, func() -> bool: return p.vila.dentro); await quadros(60); await foto("e-boa-noite"); await quadros(420)
	ver(p.vila.dentro and v.modo == "fim", "em casa, hora de dormir")
