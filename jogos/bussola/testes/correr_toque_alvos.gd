extends SceneTree
## Alvos de toque com pelo menos 44 pontos e dentro das margens seguras.

var falhas := 0
var contas := 0


func ver(ok: bool, msg: String) -> void:
	contas += 1
	if not ok:
		falhas += 1
		print("FALHA alvos: ", msg)


func _pontos(px: float) -> float:
	var escala := maxf(DisplayServer.screen_get_scale(), 1.0)
	return px / escala


func _initialize() -> void:
	call_deferred("_rodar")


func _rodar() -> void:
	var p: Node = load("res://historia/abertura.tscn").instantiate()
	root.add_child(p)
	await process_frame
	await process_frame
	var celular := root.get_node_or_null("Celular")
	var toque: Node = celular.get_node_or_null("Toque") if celular else null
	ver(toque != null, "toque ligado")
	if toque == null:
		print("TESTES toque_alvos %d, falhas %d" % [contas, falhas])
		quit(1)
		return
	p.pulou = true
	var k := 0
	while p.em_cena and k < 400:
		await process_frame
		k += 1
	p.vila.mudar(false)
	for i in 20:
		await process_frame
	var vista := Vector2(root.get_visible_rect().size)
	var segura := DisplayServer.get_display_safe_area()
	var janela := Vector2(DisplayServer.window_get_size())
	var nomes: Array[String] = ["Pular", "Correr"]
	for nome: String in nomes:
		ver(toque.botao_visivel(nome), nome + " visivel")
		var r: Rect2 = toque.retangulo_botao(nome)
		var lado := minf(_pontos(r.size.x), _pontos(r.size.y))
		ver(lado >= 44.0, "%s tem %.1f pontos (min 44)" % [nome, lado])
		print("INFO ", nome, " rect=", r, " lado_pt=", lado)
		ver(r.position.x >= 0.0 and r.position.y >= 0.0, nome + " comeca dentro da tela")
		ver(r.end.x <= vista.x + 1.0 and r.end.y <= vista.y + 1.0, nome + " cabe na tela")
		# Margem: nao cola na borda da janela.
		ver(r.end.x <= vista.x - 12.0, nome + " respeita a margem direita")
		ver(r.end.y <= vista.y - 12.0, nome + " respeita a margem de baixo")
	var origem: Vector2 = toque.centro_alavanca()
	ver(origem.x >= 44.0, "alavanca longe da borda esquerda")
	ver(origem.y <= vista.y - 44.0, "alavanca longe da borda de baixo")
	print("INFO janela=", janela, " vista=", vista, " segura=", segura, " escala=", DisplayServer.screen_get_scale())
	print("TESTES toque_alvos %d, falhas %d" % [contas, falhas])
	quit(1 if falhas else 0)
