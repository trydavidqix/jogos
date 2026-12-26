extends SceneTree
## Vozes, escada, livro de brasoes e decisao de partir. Sala de ensaio enquanto a verdadeira nao existe.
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


func aperta(acao := &"agir") -> void:
	Input.action_press(acao); await quadros(4); Input.action_release(acao); await quadros(4)


func espera(fim: Callable, texto: String, limite := 3000) -> void:
	var k := 0
	while not fim.call() and k < limite: await physics_frame; k += 1
	ver(k < limite, texto); await quadros(4)


func foto(nome: String) -> void:
	if pasta == "" or DisplayServer.get_name() == "headless": return
	await RenderingServer.frame_post_draw; root.get_texture().get_image().save_jpg("%s/%s.jpg" % [pasta, nome], .92)


func _ensaio() -> PackedScene:
	var s := Node3D.new()
	for m: Array in [["menino", Vector3(0, 2, 2)], ["mico", Vector3(.7, 2, 2)], ["mae", Vector3(0, 0, -2)], ["visita", Vector3(1.4, 0, -2.4)], ["quarto", Vector3(0, 2, 3)], ["livro", Vector3(-2, 1, -1)]]:
		var k := Marker3D.new(); k.name = m[0]; k.position = m[1]; s.add_child(k); k.owner = s
	for c: Array in [["cam_ombro", Vector3(.4, 3.4, 4.4), Vector3(.7, .8, -2)], ["cam_mae", Vector3(1.0, 1.5, .2), Vector3(0, 1.3, -2)], ["cam_visita", Vector3(.2, 1.5, -.2), Vector3(1.4, 1.4, -2.4)], ["cam_rostos", Vector3(.35, 2.9, .2), Vector3(.35, 2.6, 2)], ["cam_livro", Vector3(-1.2, 1.8, .8), Vector3(-2, 1.2, -1)]]:
		var k := Camera3D.new(); k.name = c[0]; k.transform = Transform3D(Basis.looking_at(c[2] - c[1]), c[1]); s.add_child(k); k.owner = s
	var e := PackedScene.new(); e.pack(s); s.free(); return e


func _initialize() -> void:
	for a: String in OS.get_cmdline_user_args(): if "/" in a: pasta = a
	p = load("res://historia/abertura.tscn").instantiate(); root.add_child(p); await process_frame; p.pulou = true
	while p.em_cena: await process_frame
	await quadros(30); p._anoitece(); await quadros(3)
	n = load("res://historia/noite.gd").new(); n.historia = p; var falsa: bool = not ResourceLoader.exists(n.SALA_CASA)
	if falsa: print("sala de ensaio"); ver(p.noite == null, "sem as pecas, a historia acaba onde acabava"); n.escada.cena = _ensaio()
	if not ResourceLoader.exists("res://personagens/capitao.glb"): n.escada.capitao_glb = "avo-pescador"
	p.add_child(n); await quadros(3); n.anoitecer(); await espera(func() -> bool: return not n._falando, "a noite comeca")
	ver(n.modo == "vozes" and "porta" in p.tela.alvo.text, "manda escutar: " + p.tela.alvo.text); ver(n.pista() == "", "longe da porta nao ha convite")
	var m: CharacterBody3D = p.vila.menino; var o: Vector3 = p.vila.origem_quarto
	Input.action_press(&"mover_tras"); await espera(func() -> bool: return n.pista() == "escada", "anda ate a porta", 400); await quadros(60); Input.action_release(&"mover_tras")
	ver(p.vila.dentro, "a porta nao o deixa sair para a rua %s" % (m.position - o)); await foto("1-porta")
	var ouviu := [0, 0]; n.ouviram.connect(func() -> void: ouviu[0] += 1); n.reconheceu.connect(func() -> void: ouviu[1] += 1)
	await aperta(); await quadros(120)
	for q in 5: await foto("2-escada%d" % q); await quadros(420)
	if "salto" in OS.get_cmdline_user_args(): n.escada.pulou = true
	await espera(func() -> bool: return n.modo == "livro" and not n._falando, "a conversa acaba", 4000)
	ver(ouviu[0] == 1 and p.vila.quarto.visible and p.vila.vista_quarto.current, "de volta ao quarto"); ver(n.escada.sala == null or not is_instance_valid(n.escada.sala) , "a sala sai da memoria")
	await aperta(); await espera(func() -> bool: return n.livro.aberto, "o livro abre", 200); await quadros(60); await foto("3-livro")
	n.livro.fechar(); await espera(func() -> bool: return not n._falando, "fechar nao prende", 300); ver(n.modo == "livro" and ouviu[1] == 0, "ainda falta o livro")
	await aperta(); await quadros(60); ver(n.livro.aberto, "abre outra vez")
	for q in 3: await aperta(&"mover_direita"); await quadros(45)
	await aperta(); await espera(func() -> bool: return ouviu[1] == 1, "reconhece o brasao", 400); await espera(func() -> bool: return n.modo == "janela" and not n._falando, "vamos pela janela", 900)
	ver("janela" in p.tela.alvo.text, "objetivo da janela"); ver(not p.vila.mico.get_parent() == null and m.is_physics_processing(), "o menino anda outra vez")
	print("TESTES ESCADA %d, falhas %d" % [contas, falhas]); quit(1 if falhas else 0)
