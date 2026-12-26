extends SceneTree

## Abre o livro de brasoes em janela 1920x1080 e grava capturas de:
## abertura, cada uma das 6 duplas, meio da virada, erro, dica (3 erros),
## acerto e resolucao 1280x720 na pasta dada em OS.get_cmdline_user_args()[0].

const LivroScript := preload("livro.gd")


func _initialize() -> void:
	_executar.call_deferred()


func _executar() -> void:
	var args: PackedStringArray = OS.get_cmdline_user_args()
	var pasta: String = args[0] if args.size() > 0 and not args[0].is_empty() else OS.get_user_data_dir().path_join("fotos_livro")
	DirAccess.make_dir_recursive_absolute(pasta)

	await _configurar_janela(Vector2i(1920, 1080))

	var livro: LivroScript = LivroScript.new()
	root.add_child(livro)
	await process_frame
	livro.set_process(false)

	# 1. Abertura (dupla 0)
	livro.abrir()
	livro.atualizar(0.016)
	await _salvar_foto(pasta, "01_abertura.png")

	# 2. Cada uma das 6 duplas (0 a 5)
	for i: int in 6:
		if i > 0:
			_enviar_tecla(KEY_RIGHT, true)
			_enviar_tecla(KEY_RIGHT, false)
			# Concluir animacao de virada (0,45 s)
			livro.atualizar(0.50)
		await _salvar_foto(pasta, "%02d_dupla_%d.png" % [2 + i, i])

	# 3. Meio da virada (virando da dupla 5 para a 4, parado exatamente em 0,225 s)
	_enviar_tecla(KEY_LEFT, true)
	_enviar_tecla(KEY_LEFT, false)
	livro.atualizar(0.225)
	await _salvar_foto(pasta, "08_meio_virada.png")
	# Finalizar a virada
	livro.atualizar(0.30)

	# 4. Erro (reabrir limpo na dupla 0 e escolher errado)
	livro.fechar()
	livro.abrir()
	livro.atualizar(0.016)
	_enviar_tecla(KEY_ENTER, true)
	_enviar_tecla(KEY_ENTER, false)
	# Capturar no pico do abano suave + dica visivel
	livro.atualizar(0.08)
	await _salvar_foto(pasta, "09_erro.png")
	livro.atualizar(0.50)

	# 5. Dica apos 3 erros (mais 2 erros na dupla 0 -> luz suave aponta direita)
	_enviar_tecla(KEY_ENTER, true)
	_enviar_tecla(KEY_ENTER, false)
	livro.atualizar(0.50)
	_enviar_tecla(KEY_ENTER, true)
	_enviar_tecla(KEY_ENTER, false)
	livro.atualizar(0.45)
	await _salvar_foto(pasta, "10_dica.png")

	# 6. Acerto (navegar ate a dupla certa = 3 e confirmar; capturar a ~0,95 s de 1,6 s)
	for _k: int in LivroScript.INDICE_CERTO:
		_enviar_tecla(KEY_RIGHT, true)
		_enviar_tecla(KEY_RIGHT, false)
		livro.atualizar(0.50)
	_enviar_tecla(KEY_ENTER, true)
	_enviar_tecla(KEY_ENTER, false)
	livro.atualizar(0.95)
	await _salvar_foto(pasta, "11_acerto.png")

	# 7. Resolucao 1280x720 (reabrir na dupla certa para conferir legibilidade a 720p)
	livro.fechar()
	await _configurar_janela(Vector2i(1280, 720))
	livro.abrir()
	for _k: int in LivroScript.INDICE_CERTO:
		_enviar_tecla(KEY_RIGHT, true)
		_enviar_tecla(KEY_RIGHT, false)
		livro.atualizar(0.50)
	livro.atualizar(0.016)
	await _salvar_foto(pasta, "12_720p.png")

	livro.fechar()
	livro.queue_free()
	await process_frame
	print("[OK] Fotos gravadas em: ", pasta)
	quit(0)


func _configurar_janela(tam: Vector2i) -> void:
	DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED)
	DisplayServer.window_set_flag(DisplayServer.WINDOW_FLAG_BORDERLESS, true)
	DisplayServer.window_set_position(Vector2i(0, 0))
	DisplayServer.window_set_size(tam)
	root.size = tam
	for _i: int in 4:
		await process_frame


func _salvar_foto(pasta: String, nome: String) -> void:
	await process_frame
	await RenderingServer.frame_post_draw
	var img: Image = root.get_texture().get_image()
	var caminho: String = pasta.path_join(nome)
	var err: Error = img.save_png(caminho)
	if err != OK:
		printerr("[FALHOU] Nao foi possivel salvar ", caminho, " (erro ", err, ")")
		quit(1)
	else:
		print("[FOTO] ", caminho, " (", img.get_width(), "x", img.get_height(), ")")


func _enviar_tecla(codigo: Key, pressionado: bool) -> void:
	var ev: InputEventKey = InputEventKey.new()
	ev.physical_keycode = codigo
	ev.keycode = codigo
	ev.pressed = pressionado
	Input.parse_input_event(ev)
	Input.flush_buffered_events()
