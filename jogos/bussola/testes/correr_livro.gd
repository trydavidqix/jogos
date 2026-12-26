extends SceneTree

## Testes headless do livro de brasoes.
## Sai com quit(1) se qualquer verificacao falhar e quit(0) se tudo passar.

const LivroScript := preload("res://livro/livro.gd")

var _falhas: int = 0
var _acertos: int = 0
var _fechos: Array[bool] = []
var _efeitos: Array[StringName] = []


func _initialize() -> void:
	_executar.call_deferred()


func _executar() -> void:
	root.size = Vector2i(1920, 1080)
	Entradas.garantir_acoes()

	var livro: LivroScript = LivroScript.new()
	root.add_child(livro)
	await process_frame

	# Desliga _process automatico para tempo deterministico nos testes, chamando atualizar() explicitamente
	livro.set_process(false)
	livro.acertou.connect(_ao_acertar)
	livro.fechou.connect(_ao_fechar)
	livro.efeito.connect(_ao_efeito)

	await _teste_abre_e_fecha_20_vezes(livro)
	await _teste_vira_ate_as_pontas(livro)
	await _teste_carregar_depressa_em_tudo(livro)
	await _teste_acerto_emite_uma_vez(livro)
	await _teste_tres_erros_mostram_ajuda(livro)
	await _teste_teclas_premidas_ao_abrir_nao_contam(livro)
	await _teste_fechar_a_meio_da_virada(livro)
	await _teste_comando_e_rato(livro)

	livro.queue_free()
	await process_frame

	if _falhas > 0:
		printerr("[FALHOU] Total de falhas: ", _falhas)
		quit(1)
	else:
		print("[OK] Todos os testes do livro de brasoes passaram.")
		quit(0)


func _ao_acertar() -> void:
	_acertos += 1


func _ao_fechar(resolvido: bool) -> void:
	_fechos.append(resolvido)


func _ao_efeito(nome: StringName) -> void:
	_efeitos.append(nome)


func _zerar_registos() -> void:
	_acertos = 0
	_fechos.clear()
	_efeitos.clear()


func _exigir(cond: bool, msg: String) -> void:
	if not cond:
		_falhas += 1
		printerr("[FALHOU] ", msg)


func _soltar_todas_entradas() -> void:
	for acao: StringName in [&"agir", &"mover_esquerda", &"mover_direita", &"ui_cancel"]:
		if InputMap.has_action(acao):
			Input.action_release(acao)
	for tecla: Key in [KEY_E, KEY_F, KEY_ENTER, KEY_KP_ENTER, KEY_ESCAPE, KEY_LEFT, KEY_RIGHT, KEY_A, KEY_D]:
		var ev: InputEventKey = InputEventKey.new()
		ev.physical_keycode = tecla
		ev.keycode = tecla
		ev.pressed = false
		Input.parse_input_event(ev)
	Input.flush_buffered_events()


func _tecla(codigo: Key, pressionado: bool, eco: bool = false) -> void:
	var ev: InputEventKey = InputEventKey.new()
	ev.physical_keycode = codigo
	ev.keycode = codigo
	ev.pressed = pressionado
	ev.echo = eco
	Input.parse_input_event(ev)
	Input.flush_buffered_events()


func _pulsar_tecla(codigo: Key) -> void:
	_tecla(codigo, true)
	_tecla(codigo, false)


func _botao_joy(botao: JoyButton, pressionado: bool) -> void:
	var ev: InputEventJoypadButton = InputEventJoypadButton.new()
	ev.device = 0
	ev.button_index = botao
	ev.pressed = pressionado
	Input.parse_input_event(ev)
	Input.flush_buffered_events()


func _eixo_joy(eixo: JoyAxis, valor: float) -> void:
	var ev: InputEventJoypadMotion = InputEventJoypadMotion.new()
	ev.device = 0
	ev.axis = eixo
	ev.axis_value = valor
	Input.parse_input_event(ev)
	Input.flush_buffered_events()


func _clique_rato(pos: Vector2) -> void:
	var baixo: InputEventMouseButton = InputEventMouseButton.new()
	baixo.button_index = MOUSE_BUTTON_LEFT
	baixo.position = pos
	baixo.global_position = pos
	baixo.pressed = true
	Input.parse_input_event(baixo)

	var cima: InputEventMouseButton = InputEventMouseButton.new()
	cima.button_index = MOUSE_BUTTON_LEFT
	cima.position = pos
	cima.global_position = pos
	cima.pressed = false
	Input.parse_input_event(cima)
	Input.flush_buffered_events()


func _teste_abre_e_fecha_20_vezes(livro: LivroScript) -> void:
	_soltar_todas_entradas()
	_zerar_registos()
	var filhos_antes: int = livro.get_child_count()

	for i: int in 20:
		livro.abrir()
		_exigir(livro.aberto and livro.visible, "abrir #%d deve marcar aberto e visivel" % i)
		_exigir(livro.pagina_atual == 0 and livro.erros == 0, "abrir #%d deve resetar pagina e erros" % i)
		livro.atualizar(0.016)
		livro.fechar()
		_exigir(not livro.aberto and not livro.visible, "fechar #%d deve esconder livro" % i)

	_exigir(_fechos.size() == 20, "20 fechos devem emitir fechou 20 vezes (recebeu %d)" % _fechos.size())
	for res: bool in _fechos:
		_exigir(not res, "fechar sem resolver deve emitir fechou(false)")
	_exigir(livro.get_child_count() == filhos_antes, "abrir e fechar 20 vezes nao pode duplicar nos filhos")
	await process_frame


func _teste_vira_ate_as_pontas(livro: LivroScript) -> void:
	_soltar_todas_entradas()
	_zerar_registos()
	livro.abrir()
	livro.atualizar(0.016)

	# Tentar virar para esquerda na pagina 0 nao deve sair de 0 nem emitir folha
	_pulsar_tecla(KEY_LEFT)
	_exigir(livro.pagina_atual == 0, "nao deve baixar de 0 na ponta esquerda")
	_exigir(_efeitos.is_empty(), "virar na ponta esquerda nao deve emitir efeito folha")

	# Virar 10 vezes para direita: deve parar em 5 com exatamente 5 efeitos folha
	for _i: int in 10:
		_pulsar_tecla(KEY_RIGHT)
		livro.atualizar(0.05)
	livro.atualizar(0.50)
	_exigir(livro.pagina_atual == LivroScript.TOTAL_DUPLAS - 1, "deve parar na ultima dupla (5)")
	var folhas_dir: int = _efeitos.count(&"folha")
	_exigir(folhas_dir == 5, "virar ate a ponta direita deve emitir 5 folhas (emitiu %d)" % folhas_dir)

	# Virar 10 vezes para esquerda: deve voltar a 0 com mais 5 folhas
	_efeitos.clear()
	for _i: int in 10:
		_pulsar_tecla(KEY_LEFT)
		livro.atualizar(0.05)
	livro.atualizar(0.50)
	_exigir(livro.pagina_atual == 0, "deve voltar a dupla 0 na ponta esquerda")
	var folhas_esq: int = _efeitos.count(&"folha")
	_exigir(folhas_esq == 5, "virar de volta ate 0 deve emitir 5 folhas (emitiu %d)" % folhas_esq)

	livro.fechar()
	await process_frame


func _teste_carregar_depressa_em_tudo(livro: LivroScript) -> void:
	_soltar_todas_entradas()
	_zerar_registos()
	livro.abrir()
	livro.atualizar(0.016)

	# Rajada rapida de viradas e escolhas misturadas sem esperar animacao acabar
	var teclas: Array[Key] = [KEY_RIGHT, KEY_ENTER, KEY_RIGHT, KEY_E, KEY_LEFT, KEY_ENTER, KEY_RIGHT, KEY_RIGHT, KEY_RIGHT, KEY_LEFT]
	for t: Key in teclas:
		_pulsar_tecla(t)
		livro.atualizar(0.01)
		_exigir(livro.pagina_atual >= 0 and livro.pagina_atual < LivroScript.TOTAL_DUPLAS, "pagina sempre dentro dos limites na rajada")

	# Se por acaso acertou durante a rajada, fecha/conclui de forma limpa
	if livro.esta_resolvendo():
		for _i: int in 5:
			_pulsar_tecla(KEY_ENTER)
			_pulsar_tecla(KEY_RIGHT)
			livro.atualizar(0.05)
		livro.atualizar(1.8)
		_exigir(_acertos == 1, "rajada durante acerto deve emitir acertou no maximo uma vez")
	else:
		livro.atualizar(0.50)
		livro.fechar()

	_exigir(not livro.aberto, "livro deve encerrar limpo apos rajada")
	await process_frame


func _teste_acerto_emite_uma_vez(livro: LivroScript) -> void:
	_soltar_todas_entradas()
	_zerar_registos()
	livro.abrir()
	livro.atualizar(0.016)

	for _i: int in LivroScript.INDICE_CERTO:
		_pulsar_tecla(KEY_RIGHT)
		livro.atualizar(0.50)
	_exigir(livro.pagina_atual == LivroScript.INDICE_CERTO, "deve estar na dupla certa")

	# Escolhe e carrega varias vezes durante os 1,6 s
	_pulsar_tecla(KEY_ENTER)
	_exigir(livro.esta_resolvendo(), "escolher o brasao certo deve iniciar celebracao")
	_exigir(_efeitos.count(&"certo") == 1, "deve emitir efeito certo uma vez")

	for _i: int in 6:
		_pulsar_tecla(KEY_ENTER)
		_pulsar_tecla(KEY_E)
		_clique_rato(livro.retangulo_escolher_tela().get_center())
		livro.atualizar(0.15)

	# Em 0,90 s ainda nao completou 1,6 s
	_exigir(_acertos == 0, "antes de 1,6 s ainda nao deve emitir acertou")

	# Passar de 1,6 s
	livro.atualizar(0.85)
	_exigir(_acertos == 1, "apos 1,6 s deve emitir acertou exatamente uma vez (emitiu %d)" % _acertos)
	_exigir(_fechos.size() == 1 and _fechos[0] == true, "acerto deve emitir fechou(true) uma vez")
	_exigir(not livro.aberto, "livro deve fechar ao concluir acerto")

	# Avancar mais tempo nao deve re-emitir
	livro.atualizar(1.0)
	_exigir(_acertos == 1, "nao pode emitir acertou segunda vez")
	await process_frame


func _teste_tres_erros_mostram_ajuda(livro: LivroScript) -> void:
	_soltar_todas_entradas()
	_zerar_registos()
	livro.abrir()
	livro.atualizar(0.016)

	# Na dupla 0 (< INDICE_CERTO): 2 erros ainda nao mostram ajuda direcional
	_pulsar_tecla(KEY_ENTER)
	livro.atualizar(0.05)
	_exigir(livro.erros == 1, "primeiro erro conta 1")
	_exigir(not livro.texto_dica_atual().is_empty(), "erro deve mostrar dica textual")
	_exigir(livro.direcao_ajuda() == 0, "com 1 erro ainda nao aponta luz direcional")

	_pulsar_tecla(KEY_ENTER)
	livro.atualizar(0.05)
	_exigir(livro.erros == 2 and livro.direcao_ajuda() == 0, "com 2 erros ainda nao aponta luz direcional")

	# 3o erro: luz suave aponta para a direita (+1)
	_pulsar_tecla(KEY_ENTER)
	livro.atualizar(0.05)
	_exigir(livro.erros == 3, "terceiro erro conta 3")
	_exigir(_efeitos.count(&"errado") == 3, "3 erros devem emitir efeito errado 3 vezes")
	_exigir(livro.direcao_ajuda() == 1, "apos 3 erros na dupla 0, luz deve apontar direita (+1)")

	# Ir para dupla 5 (> INDICE_CERTO): luz deve apontar esquerda (-1)
	for _i: int in 5:
		_pulsar_tecla(KEY_RIGHT)
		livro.atualizar(0.50)
	_exigir(livro.direcao_ajuda() == -1, "apos 3 erros na dupla 5, luz deve apontar esquerda (-1)")

	# Ir para dupla certa (3): luz direcional desliga (0)
	for _i: int in 2:
		_pulsar_tecla(KEY_LEFT)
		livro.atualizar(0.50)
	_exigir(livro.direcao_ajuda() == 0, "na dupla certa, direcao_ajuda deve ser 0")

	livro.fechar()
	await process_frame


func _teste_teclas_premidas_ao_abrir_nao_contam(livro: LivroScript) -> void:
	_soltar_todas_entradas()
	_zerar_registos()

	# Segura agir, mover_direita e Escape ANTES de abrir
	Input.action_press(&"agir")
	Input.action_press(&"mover_direita")
	_tecla(KEY_E, true)
	_tecla(KEY_RIGHT, true)
	_tecla(KEY_ESCAPE, true)

	livro.abrir()
	for _i: int in 5:
		_tecla(KEY_E, true, true) # eco de tecla segurada
		_tecla(KEY_RIGHT, true, true)
		livro.atualizar(0.05)

	_exigir(livro.aberto, "Escape ja premido ao abrir nao pode fechar o livro")
	_exigir(livro.pagina_atual == 0, "seta ja premida ao abrir nao pode virar pagina")
	_exigir(livro.erros == 0, "agir ja premido ao abrir nao pode escolher brasao")
	_exigir(_efeitos.is_empty(), "teclas ja premidas ao abrir nao podem gerar efeitos")

	# Solta tudo e verifica que nova pressao funciona normalmente
	_soltar_todas_entradas()
	livro.atualizar(0.05)
	_pulsar_tecla(KEY_RIGHT)
	_exigir(livro.pagina_atual == 1, "apos soltar e apertar novamente, virar direita deve funcionar")

	livro.fechar()
	await process_frame


func _teste_fechar_a_meio_da_virada(livro: LivroScript) -> void:
	_soltar_todas_entradas()
	_zerar_registos()
	livro.abrir()
	livro.atualizar(0.016)

	_pulsar_tecla(KEY_RIGHT)
	livro.atualizar(0.20)
	_exigir(livro.esta_virando(), "em 0,20 s a pagina deve estar a meio da virada")

	# Fechar com Esc a meio da virada
	_pulsar_tecla(KEY_ESCAPE)
	_exigir(not livro.aberto, "Esc a meio da virada deve fechar o livro")
	_exigir(not livro.esta_virando(), "fechar a meio da virada deve cancelar animacao de virada")
	_exigir(_fechos.size() == 1 and _fechos[0] == false, "fechar a meio da virada deve emitir fechou(false)")

	# Reabrir deve comecar limpo na dupla 0 sem virada pendente
	livro.abrir()
	livro.atualizar(0.016)
	_exigir(livro.aberto and livro.pagina_atual == 0 and not livro.esta_virando(), "reabrir apos fechar a meio da virada deve ficar limpo")
	livro.fechar()
	await process_frame


func _teste_comando_e_rato(livro: LivroScript) -> void:
	_soltar_todas_entradas()
	_zerar_registos()
	livro.abrir()
	livro.atualizar(0.016)

	# --- COMANDO (gamepad) ---
	# Ombro direito e esquerdo
	_botao_joy(JOY_BUTTON_RIGHT_SHOULDER, true)
	_botao_joy(JOY_BUTTON_RIGHT_SHOULDER, false)
	_exigir(livro.pagina_atual == 1, "RB/R1 deve virar para a direita")

	_botao_joy(JOY_BUTTON_LEFT_SHOULDER, true)
	_botao_joy(JOY_BUTTON_LEFT_SHOULDER, false)
	_exigir(livro.pagina_atual == 0, "LB/L1 deve virar para a esquerda")

	# Gatilhos analogicos (RT / LT)
	_eixo_joy(JOY_AXIS_TRIGGER_RIGHT, 0.90)
	_eixo_joy(JOY_AXIS_TRIGGER_RIGHT, 0.0)
	_exigir(livro.pagina_atual == 1, "gatilho direito (RT) deve virar para a direita")

	_eixo_joy(JOY_AXIS_TRIGGER_LEFT, 0.90)
	_eixo_joy(JOY_AXIS_TRIGGER_LEFT, 0.0)
	_exigir(livro.pagina_atual == 0, "gatilho esquerdo (LT) deve virar para a esquerda")

	# Botao X (agir) escolhe na dupla 0 -> erro
	_botao_joy(JOY_BUTTON_X, true)
	_botao_joy(JOY_BUTTON_X, false)
	_exigir(livro.erros == 1, "botao X do controle deve escolher")

	# Botao B fecha sem resolver
	_botao_joy(JOY_BUTTON_B, true)
	_botao_joy(JOY_BUTTON_B, false)
	_exigir(not livro.aberto, "botao B do controle deve fechar sem resolver")
	_exigir(_fechos.size() == 1 and _fechos[0] == false, "botao B deve emitir fechou(false)")

	# --- RATO ---
	_zerar_registos()
	livro.abrir()
	livro.atualizar(0.016)

	# Clique na borda direita e esquerda
	_clique_rato(livro.retangulo_borda_direita_tela().get_center())
	livro.atualizar(0.50)
	_exigir(livro.pagina_atual == 1, "clique na borda direita deve virar pagina")

	_clique_rato(livro.retangulo_borda_esquerda_tela().get_center())
	livro.atualizar(0.50)
	_exigir(livro.pagina_atual == 0, "clique na borda esquerda deve voltar pagina")

	# Clique no brasao da pagina 0 -> erro
	_clique_rato(livro.retangulo_brasao_pagina_tela().get_center())
	livro.atualizar(0.50)
	_exigir(livro.erros == 1, "clique no brasao deve escolher")

	# Navegar ate a dupla certa com cliques na borda direita e clicar em Escolher
	for _i: int in LivroScript.INDICE_CERTO:
		_clique_rato(livro.retangulo_borda_direita_tela().get_center())
		livro.atualizar(0.50)
	_clique_rato(livro.retangulo_escolher_tela().get_center())
	_exigir(livro.esta_resolvendo(), "clique no botao Escolher na dupla certa deve iniciar acerto")
	livro.atualizar(1.70)
	_exigir(_acertos == 1, "acerto por rato deve emitir acertou apos 1,6 s")

	# Reabrir e fechar pelo botao Fechar no rodape
	_zerar_registos()
	livro.abrir()
	livro.atualizar(0.016)
	_clique_rato(livro.retangulo_fechar_tela().get_center())
	_exigir(not livro.aberto and _fechos.size() == 1 and _fechos[0] == false, "clique no botao Fechar deve fechar sem resolver")
	await process_frame
