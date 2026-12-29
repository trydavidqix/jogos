extends SceneTree
## Medida Mobile por cena. Nao e medida de iPhone: so vale o antes e o depois nesta maquina.

func _initialize() -> void:
	call_deferred("_rodar")


func _info() -> Dictionary:
	return {
		"chamadas": int(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME)),
		"triangulos": int(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)),
		"video": int(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_VIDEO_MEM_USED)),
		"texturas": int(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TEXTURE_MEM_USED)),
	}


func _espera(n: int) -> void:
	for i in n:
		await process_frame


func _media(n: int) -> Dictionary:
	var s := {"chamadas": 0, "triangulos": 0, "video": 0, "texturas": 0}
	for i in n:
		await process_frame
		var d := _info()
		for k in s:
			s[k] += int(d[k])
	for k in s:
		s[k] = int(s[k] / n)
	return s


func _print_cena(nome: String, d: Dictionary) -> void:
	print("PESO %s chamadas=%d triangulos=%d video=%d texturas=%d" % [nome, d.chamadas, d.triangulos, d.video, d.texturas])


func _rodar() -> void:
	print("RENDER ", RenderingServer.get_current_rendering_method(), " args=", OS.get_cmdline_user_args())
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	var p: Node = load("res://historia/abertura.tscn").instantiate()
	root.add_child(p)
	await _espera(20)
	p.pulou = true
	var k := 0
	while p.em_cena and k < 600:
		await process_frame
		k += 1
	await _espera(45)
	_print_cena("quarto", await _media(30))

	p.vila.mudar(false)
	await _espera(45)
	_print_cena("vila", await _media(30))

	p.vila.menino.global_position = Vector3(-10.0, p.vila.altura(-10.0, 12.0) + 0.2, 12.0)
	p.vila.camera.teletransportar()
	await _espera(45)
	_print_cena("mar", await _media(30))

	p.queue_free()
	await _espera(8)

	var festa: Node = load("res://festa/festa.tscn").instantiate()
	root.add_child(festa)
	await _espera(50)
	_print_cena("taverna", await _media(30))
	festa.queue_free()
	await _espera(8)

	var oficina: Node = load("res://oficina_pai/oficina.tscn").instantiate()
	root.add_child(oficina)
	await _espera(20)
	if oficina.has_method("entrar"):
		oficina.com_chave = true
		oficina.abrir_porta(oficina.dupla.menino)
		var t := 0
		while oficina.modo != &"sala" and t < 400:
			await process_frame
			t += 1
	await _espera(40)
	_print_cena("oficina", await _media(30))
	var peso := root.get_node_or_null("Celular/Peso")
	if peso != null:
		var amostras: Array[int] = []
		for i in 30:
			await process_frame
			amostras.append(int(peso.tempo_us))
		amostras.sort()
		print("PESO_US mediana=%d max=%d" % [amostras[15], amostras[29]])
	print("TESTES toque_peso ok")
	quit()
