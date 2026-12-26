extends SceneTree
## Abertura: a cena corre ate ao fim, pode ser saltada, e o jogador chega a taverna atras do papai.
var falhas := 0
var contas := 0
var p: Node
var acoes := [&"mover_direita", &"mover_esquerda", &"mover_tras", &"mover_frente"]


func ver(certo: bool, texto: String) -> void:
	contas += 1
	if not certo: falhas += 1; print("FALHA ", texto)


func larga() -> void:
	for a: StringName in acoes: Input.action_release(a)


## Empurra o comando para o ponto, com a camera que estiver a ver
func empurra(alvo: Vector2) -> void:
	var m: Vector3 = p.vila.menino.position; var d := (alvo - Vector2(m.x, m.z)).normalized(); var z := root.get_camera_3d().global_basis.z; var f := Vector2(z.x, z.z).normalized(); var x := d.dot(Vector2(f.y, -f.x)); var y := d.dot(f); var v := [x, -x, y, -y]
	for i in 4:
		if v[i] > .001: Input.action_press(acoes[i], v[i])
		else: Input.action_release(acoes[i])


func _initialize() -> void:
	var fotos := OS.get_cmdline_user_args(); var saltar := not fotos.has("inteira")
	p = load("res://historia/abertura.tscn").instantiate(); root.add_child(p)
	var acabou := [0, 0]; p.cena_acabou.connect(func() -> void: acabou[0] += 1); p.chegou_taverna.connect(func() -> void: acabou[1] += 1)
	for k in (100 if fotos.has("piscar") else 30): await process_frame
	ver(p.em_cena and not p.vila.menino.visible and p.vila.dentro, "comeca em cena, dentro do quarto")
	ver(p.vila.quarto.has_node("Bagunca") or p.vila.quarto.find_child("Bagunca", true, false) != null, "quarto baguncado")
	if saltar: p.pulou = true
	var k := 0
	while p.em_cena and k < 60 * 60: await process_frame; k += 1
	print("cena: ", k / 60.0, " s"); ver(not p.em_cena, "a cena acaba"); ver(k < 120 if saltar else k > 25 * 60, "duracao %d" % k); ver(acabou[0] == 1, "cena_acabou uma vez")
	for q in 90: await physics_frame
	ver(p.tela.abertura > .999 and not p.tela.olhos.visible and p.tela.preto.color.a < .01, "olhos abertos e imagem limpa: %.2f %.2f" % [p.tela.abertura, p.tela.preto.color.a])
	var m: Node3D = p.vila.menino; ver(m.visible and m.position.y > p.vila.origem_quarto.y - .2, "menino de pe no quarto %s" % m.position); ver(p.tela.alvo.text != "", "tem objetivo"); ver(root.get_camera_3d() == p.vila.vista_quarto, "camera do quarto")
	var o: Vector3 = p.vila.origem_quarto; var pontos: Array[Vector2] = [Vector2(o.x, o.z + .6), Vector2(o.x, o.z - 2.6), Vector2(o.x, o.z - 4.3)]
	k = 0
	while p.vila.dentro and k < 1200:
		if pontos.size() > 1 and Vector2(m.position.x, m.position.z).distance_to(pontos[0]) < .3: pontos.pop_front()
		empurra(pontos[0]); await physics_frame; k += 1
	ver(not p.vila.dentro, "saiu do quarto %s" % m.position); larga()
	for q in 20: await physics_frame
	var pai: Node3D = p._guia; ver(pai != null and pai.visible, "o papai espera la fora"); ver(m.position.distance_to(pai.position) < 5, "papai perto da porta")
	# parado, o papai espera: nao foge do menino
	for q in 400: await physics_frame
	ver(m.position.distance_to(pai.position) < 9, "papai espera %.1f" % m.position.distance_to(pai.position))
	k = 0; var n := 0
	while p._guia != null and k < 60 * 60:
		var a := Vector2(pai.position.x, pai.position.z)
		if Vector2(m.position.x, m.position.z).distance_to(a) > 2.4: empurra(a)
		else: larga()
		await physics_frame; k += 1
		if fotos.size() and "/" in fotos[0] and k % 110 == 0 and DisplayServer.get_name() != "headless" and n < 12: root.get_texture().get_image().save_jpg("%s/b%02d.jpg" % [fotos[0], n], .88); n += 1
	larga(); print("passeio: ", k / 60.0, " s, menino ", m.position, " papai ", pai.position)
	ver(acabou[1] == 1, "chegou_taverna uma vez"); ver(m.position.distance_to(Vector3(0, 1.62, 0)) < 6.5, "menino junto da taverna"); ver("vov" in p.tela.alvo.text, "objetivo da pesca")
	for q in 600: await physics_frame
	ver(pai.position.x > 4, "o papai segue para a forja %s" % pai.position)
	ver(p.pesca != null and p.pesca.menino == p.vila.menino, "a pesca esta ligada")
	p.pesca.terminou.emit(0); ver("Pesque" in p.tela.alvo.text, "sem peixe, continua a pedir: " + p.tela.alvo.text)
	p.pesca.terminou.emit(1); for q in 200: await process_frame
	ver("vov" in p.tela.alvo.text and "Leve" in p.tela.alvo.text, "com peixe, leva a vovo: " + p.tela.alvo.text)
	print("%d testes, %d falhas" % [contas, falhas]); quit(1 if falhas else 0)
