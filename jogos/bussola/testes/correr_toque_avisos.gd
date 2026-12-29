extends SceneTree
## Confere que, no toque, o percurso do acordar a oficina nao mostra tecla.
## Mede se cada nome cabe no botao. Com janela, grava fotos em 2556x1179 e 2752x2064.

const PROIBIDO := ["Aperte Q", "Aperte LB", "W ou seta", "Esc para pular", "Esc ou Start", "Esc ou Options", "Espaço", "Shift"]
const TAMANHOS := [
	Vector2i(2556, 1179),
	Vector2i(2796, 1290),
	Vector2i(1334, 750),
	Vector2i(2752, 2064),
	Vector2i(2360, 1640),
]
const NOMES_BOTAO := ["Pular", "Correr", "Agir", "Trocar", "Voltar", "Caderno", "PularCena"]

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
	if nome == "quarto" and tela != null:
		var alvo: Label = tela.alvo
		if alvo != null:
			var px := 3.0 if float(tam.x) / maxf(float(tam.y), 1.0) > 1.8 else 2.0
			var pt := float(alvo.get_theme_font_size(&"font_size")) / px
			print("INFO objetivo foto %dx%d %.1f pt" % [tam.x, tam.y, pt])
			ver(absf(pt - 17.0) <= 0.6, "objetivo continua em 17 pt na foto %dx%d (%.1f)" % [tam.x, tam.y, pt])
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
	await medir_nomes()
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


func _px_por_ponto(vista: Vector2) -> float:
	if vista.x >= 2300.0 and vista.y >= 1000.0:
		return 3.0 if vista.x / maxf(vista.y, 1.0) > 1.8 else 2.0
	if vista.x >= 2400.0 or vista.y >= 1800.0:
		return 3.0 if vista.x / maxf(vista.y, 1.0) > 1.8 else 2.0
	if vista.x >= 1300.0 and vista.x < 1600.0 and vista.y >= 700.0 and vista.y < 900.0:
		return 2.0
	var janela := Vector2(DisplayServer.window_get_size())
	if janela.x < 200.0 or janela.y < 200.0:
		janela = vista
	var escala := maxf(DisplayServer.screen_get_scale(), 1.0)
	return escala * (vista.y / maxf(janela.y, 1.0))


func medir_nomes() -> void:
	var toque: Node = root.get_node("Celular").get_node_or_null("Toque")
	ver(toque != null, "toque ligado para medir nomes")
	if toque == null:
		return
	var cena: Node = p
	var tela: Node = p.tela
	for tam: Vector2i in TAMANHOS:
		await _medir_tamanho(toque, cena, tela, tam)
	var objetivo: Label = p.tela.alvo
	if objetivo != null and objetivo.text != "":
		var vista_obj := Vector2(root.get_visible_rect().size)
		var pt_obj := float(objetivo.get_theme_font_size(&"font_size")) / maxf(_px_por_ponto(vista_obj), 0.1)
		print("INFO objetivo fonte_px=", objetivo.get_theme_font_size(&"font_size"), " vista=", vista_obj)


func _medir_tamanho(toque: Node, cena: Node, tela: Node, tam: Vector2i) -> void:
	var vp := SubViewport.new()
	vp.size = tam
	vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	vp.handle_input_locally = false
	root.add_child(vp)
	if toque.get_parent() != null:
		toque.get_parent().remove_child(toque)
	vp.add_child(toque)
	for i in 6:
		await process_frame
	toque.set_process(false)
	var grupos: Array = [
		["PularCena"],
		["Pular", "Correr", "Agir", "Trocar", "Voltar", "Caderno"],
	]
	var vista := Vector2(tam)
	var px := _px_por_ponto(vista)
	print("MEDIDA %dx%d px_por_ponto=%.2f" % [tam.x, tam.y, px])
	var nomes_vistos: Dictionary = {}
	for grupo: Array in grupos:
		for nome_off: String in NOMES_BOTAO:
			toque.call("_mostrar", nome_off, nome_off in grupo)
		toque.call("_posicionar")
		await process_frame
		toque.call("_posicionar")
		var retos: Array[Rect2] = []
		var vistos_n: Array[String] = []
		for nome: String in grupo:
			ver(toque.botao_visivel(nome), "%s visivel em %dx%d" % [nome, tam.x, tam.y])
			var r: Rect2 = toque.retangulo_botao(nome)
			var painel: Panel = toque.get_node("Camada").get_node("Botao" + nome)
			var rotulo: Label = painel.get_node("Rotulo")
			var fonte_px := rotulo.get_theme_font_size(&"font_size")
			var fonte: Font = rotulo.get_theme_font(&"font")
			if fonte == null:
				fonte = ThemeDB.fallback_font
			var largura := fonte.get_string_size(rotulo.text, HORIZONTAL_ALIGNMENT_LEFT, -1, fonte_px).x
			var cabe := r.size.x * 0.8
			var pt_fonte := float(fonte_px) / px
			var pt_lado := minf(r.size.x, r.size.y) / px
			print("INFO %dx%d %s texto='%s' fonte=%.1fpt txt=%.1f botao=%.1fx%.1f cabe80=%.1f lado=%.1fpt" % [
				tam.x, tam.y, nome, rotulo.text, pt_fonte, largura, r.size.x, r.size.y, cabe, pt_lado
			])
			ver(largura <= cabe + 0.75, "%s '%s' cabe com 10%% em %dx%d (txt %.1f > %.1f)" % [nome, rotulo.text, tam.x, tam.y, largura, cabe])
			ver(pt_fonte + 0.05 >= 13.0, "%s letra %.1f pt (min 13) em %dx%d" % [nome, pt_fonte, tam.x, tam.y])
			ver(pt_lado + 0.05 >= 44.0, "%s alvo %.1f pt (min 44) em %dx%d" % [nome, pt_lado, tam.x, tam.y])
			ver(r.position.x >= -0.5 and r.position.y >= -0.5, "%s comeca na tela %dx%d" % [nome, tam.x, tam.y])
			ver(r.end.x <= vista.x + 0.5 and r.end.y <= vista.y + 0.5, "%s cabe na tela %dx%d" % [nome, tam.x, tam.y])
			var texto_esq := r.position.x + (r.size.x - largura) * 0.5
			var texto_dir := texto_esq + largura
			ver(texto_esq >= r.position.x + r.size.x * 0.1 - 0.75, "%s folga esquerda em %dx%d" % [nome, tam.x, tam.y])
			ver(texto_dir <= r.end.x - r.size.x * 0.1 + 0.75, "%s folga direita em %dx%d" % [nome, tam.x, tam.y])
			ver(texto_dir <= vista.x + 0.5, "%s texto dentro da tela %dx%d" % [nome, tam.x, tam.y])
			retos.append(r)
			vistos_n.append(nome)
			nomes_vistos[nome] = true
		for i: int in retos.size():
			for j: int in range(i + 1, retos.size()):
				var a := retos[i]
				var b := retos[j]
				var separados := a.end.x < b.position.x or b.end.x < a.position.x or a.end.y < b.position.y or b.end.y < a.position.y
				ver(separados, "%s e %s nao se tocam em %dx%d" % [vistos_n[i], vistos_n[j], tam.x, tam.y])
	for nome_usado: String in NOMES_BOTAO:
		ver(nomes_vistos.has(nome_usado), "medido o nome " + nome_usado)
	vp.remove_child(toque)
	root.get_node("Celular").add_child(toque)
	toque.set_process(true)
	vp.queue_free()
	await process_frame
	await process_frame
