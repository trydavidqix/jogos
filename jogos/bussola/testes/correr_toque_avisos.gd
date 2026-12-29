extends SceneTree
## Confere que, no toque, o percurso do acordar a oficina nao mostra tecla.
## Com janela, grava fotos em 2556x1179 e 2752x2064.

const PROIBIDO := ["Aperte Q", "Aperte LB", "W ou seta", "Esc para pular", "Esc ou Start", "Esc ou Options", "Espaço", "Shift"]

var falhas := 0
var contas := 0
var p: Node
var pasta := ""
var vistos: Array[String] = []


func ver(ok: bool, msg: String) -> void:
	contas += 1
	if not ok:
		falhas += 1
		print("FALHA avisos: ", msg)


func _textos(no: Node) -> void:
	if no is Label:
		var t := (no as Label).text
		if t != "":
			vistos.append(t)
	elif no is RichTextLabel:
		var t2 := (no as RichTextLabel).text
		if t2 != "":
			vistos.append(t2)
	if no.get("meio") is String:
		vistos.append("meio=" + str(no.meio))
	for f: Node in no.get_children():
		_textos(f)


func conferir(onde: String) -> void:
	vistos.clear()
	_textos(root)
	for t: String in vistos:
		for pivo: String in PROIBIDO:
			if pivo in t:
				ver(false, "%s ainda mostra '%s' em '%s'" % [onde, pivo, t])
		if t.begins_with("meio=") and t.substr(5) in ["F", "Q", "C", "Esc", "X"]:
			ver(false, "%s convite ainda usa %s" % [onde, t])
	ver(true, "varreu " + onde)


func foto(nome: String, tam: Vector2i) -> void:
	if pasta == "" or DisplayServer.get_name() == "headless":
		return
	# A janela desta maquina nao chega a 1179/2064 de altura: a foto sai de um SubViewport.
	var vp := SubViewport.new()
	vp.size = tam
	vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	vp.world_3d = root.world_3d
	vp.handle_input_locally = false
	root.add_child(vp)
	var cam := Camera3D.new()
	vp.add_child(cam)
	var atual := root.get_camera_3d()
	if atual != null:
		cam.global_transform = atual.global_transform
		cam.fov = atual.fov
		cam.near = atual.near
		cam.far = atual.far
		cam.current = true
	var cena := p
	var toque: Node = root.get_node("Celular").get_node_or_null("Toque")
	var tela: Node = p.tela
	if cena.get_parent() == root:
		root.remove_child(cena)
		vp.add_child(cena)
	if tela != null and tela.get_parent() != vp:
		if tela.get_parent() != null:
			tela.get_parent().remove_child(tela)
		vp.add_child(tela)
	if toque != null:
		toque.get_parent().remove_child(toque)
		vp.add_child(toque)
	for i in 8:
		await process_frame
	await RenderingServer.frame_post_draw
	var img := vp.get_texture().get_image()
	img.save_png("%s/%s_%dx%d.png" % [pasta, nome, tam.x, tam.y])
	print("FOTO ", nome, " ", img.get_width(), "x", img.get_height())
	if toque != null:
		vp.remove_child(toque)
		root.get_node("Celular").add_child(toque)
	if tela != null:
		vp.remove_child(tela)
		p.add_child(tela)
	vp.remove_child(cena)
	root.add_child(cena)
	vp.queue_free()
	await process_frame


func _initialize() -> void:
	call_deferred("_rodar")


func _rodar() -> void:
	for a: String in OS.get_cmdline_user_args():
		if "/" in a:
			pasta = a
	p = load("res://historia/abertura.tscn").instantiate()
	root.add_child(p)
	await process_frame
	await process_frame
	var espera := 0
	while p.tela.abertura < 0.55 and espera < 240:
		await process_frame
		espera += 1
	conferir("abertura")
	ver("Segure" in p.tela.pular.text or "Pular" in p.tela.pular.text, "abertura pede o botao da tela: " + p.tela.pular.text)
	await foto("abertura", Vector2i(2556, 1179))
	await foto("abertura", Vector2i(2752, 2064))
	p.pulou = true
	var k := 0
	while p.em_cena and k < 400:
		await process_frame
		k += 1
	await process_frame
	conferir("quarto")
	await foto("quarto", Vector2i(2556, 1179))
	await foto("quarto", Vector2i(2752, 2064))
	p.vila.mudar(false)
	await process_frame
	await process_frame
	conferir("vila")
	await foto("vila", Vector2i(2556, 1179))
	await foto("vila", Vector2i(2752, 2064))
	print("TESTES toque_avisos %d, falhas %d" % [contas, falhas])
	quit(1 if falhas else 0)
