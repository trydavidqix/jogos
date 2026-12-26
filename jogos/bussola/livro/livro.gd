class_name LivroBrasoes
extends CanvasLayer

## Ecra 2D do livro antigo de brasoes por cima do jogo.
## A esquerda: pedaco do mapa com o brasao procurado.
## A direita: livro aberto com 6 duplas de paginas, dobra animada, dicas amigaveis
## e celebracao dourada ao encontrar o brasao certo.

signal acertou
signal fechou(resolvido: bool)
signal efeito(nome: StringName)

const BrasaoScript := preload("brasao.gd")
const PaginaScript := preload("pagina.gd")
const SHADER_MESA: Shader = preload("mesa.gdshader")

const TOTAL_DUPLAS: int = 6
const INDICE_CERTO: int = 3
const DURACAO_ACERTO: float = 1.6
const DURACAO_ABANO: float = 0.46
const ERROS_PARA_AJUDA: int = 3
const ZONA_MORTA_DISPARO: float = 0.55
const ZONA_MORTA_REARME: float = 0.25

var aberto: bool = false
var pagina_atual: int = 0
var erros: int = 0

var _montado: bool = false
var _resolvendo: bool = false
var _tempo_acerto: float = 0.0
var _tempo_abano: float = 0.0
var _tempo_geral: float = 0.0
var _pulso_vela: float = 0.0
var _escala: float = 1.0
var _ultimo_viewport: Vector2 = Vector2.ZERO
var _no_controle: bool = false
var _mostrar_dica: bool = false
var _texto_dica: String = ""

# Estados de entrada para evitar repeticao e ignorar teclas ja premidas ao abrir
var _preso_agir: bool = false
var _preso_esq: bool = false
var _preso_dir: bool = false
var _preso_fechar: bool = false
var _preso_rato: bool = false
var _prev_agir: bool = false
var _prev_esq: bool = false
var _prev_dir: bool = false
var _prev_fechar: bool = false
var _gatilho_esq_armado: bool = true
var _gatilho_dir_armado: bool = true
var _eixo_x_armado: bool = true

# Hover do rato
var _hover_esq: bool = false
var _hover_dir: bool = false
var _hover_escolher: bool = false
var _hover_fechar: bool = false

# Nos da interface (criados uma unica vez em _ready)
var _raiz: Control
var _mesa: ColorRect
var _mat_mesa: ShaderMaterial
var _ambiente: Control
var _titulo_mapa: Label
var _brasao_mapa: BrasaoScript
var _livro: PaginaScript
var _brasao_pagina: BrasaoScript
var _num_pag_esq: Label
var _num_pag_dir: Label
var _ornamento_dir: Control
var _lbl_reino: Label
var _lbl_frase: Label
var _caixa_dica: Control
var _lbl_dica: Label
var _btn_escolher: Control
var _lbl_escolher: Label
var _barra_rodape: Control
var _lbl_rodape_virar: Label
var _lbl_rodape_escolher: Label
var _lbl_rodape_fechar: Label

# Camada de celebracao do acerto (pre-criada, sem criar nos ao acertar)
var _camada_acerto: Control
var _efeito_acerto: Control
var _brasao_voo_mapa: BrasaoScript
var _brasao_voo_livro: BrasaoScript
var _lbl_acerto: Label

# Retangulos e geometria pre-calculada ao redimensionar
var _rect_mapa: Rect2 = Rect2()
var _rect_livro: Rect2 = Rect2()
var _rect_fechar: Rect2 = Rect2()
var _rect_virar_pill: Rect2 = Rect2()
var _rect_escolher_pill: Rect2 = Rect2()
var _pos_base_brasao_pagina: Vector2 = Vector2.ZERO
var _centro_ini_voo_mapa: Vector2 = Vector2.ZERO
var _centro_ini_voo_livro: Vector2 = Vector2.ZERO
var _escala_ini_voo_mapa: float = 1.0

# Poligonos pre-calculados do pedaco de mapa rasgado e poeira na luz da vela
var _mapa_poly_pts: Array[PackedVector2Array] = []
var _mapa_poly_cor: Array[Color] = []
var _mapa_linha_pts: Array[PackedVector2Array] = []
var _mapa_linha_cor: Array[Color] = []
var _mapa_linha_larg: Array[float] = []
var _poeira_base: Array[Vector2] = []
var _poeira_vel: Array[float] = []
var _poeira_fase: Array[float] = []
var _poeira_raio: Array[float] = []
var _faiscas_ang: Array[float] = []
var _faiscas_vel: Array[float] = []
var _faiscas_tam: Array[float] = []


func _ready() -> void:
	layer = 20
	visible = false
	Entradas.garantir_acoes()
	_precalcular_particulas()
	_montar_interface()
	_montado = true
	if not Input.joy_connection_changed.is_connected(_ao_mudar_controle):
		Input.joy_connection_changed.connect(_ao_mudar_controle)
	_atualizar_layout()
	_atualizar_rotulos()


func _exit_tree() -> void:
	if Input.joy_connection_changed.is_connected(_ao_mudar_controle):
		Input.joy_connection_changed.disconnect(_ao_mudar_controle)


func abrir() -> void:
	if aberto:
		return
	Entradas.garantir_acoes()
	if not _montado:
		_precalcular_particulas()
		_montar_interface()
		_montado = true

	aberto = true
	visible = true
	pagina_atual = 0
	erros = 0
	_resolvendo = false
	_tempo_acerto = 0.0
	_tempo_abano = 0.0
	_mostrar_dica = false
	_texto_dica = ""
	_hover_esq = false
	_hover_dir = false
	_hover_escolher = false
	_hover_fechar = false

	_camada_acerto.visible = false
	_brasao_mapa.visible = true
	_brasao_pagina.visible = true
	_brasao_mapa.brilho_acerto = 0.0
	_brasao_pagina.brilho_acerto = 0.0
	_brasao_pagina.rotation = 0.0

	_livro.definir_dupla(0)
	_atualizar_layout()
	_aplicar_conteudo_dupla(0)
	_atualizar_rotulos()
	_registrar_entradas_presas()
	_atualizar_destaques()


func fechar() -> void:
	if not aberto:
		return
	aberto = false
	visible = false
	_resolvendo = false
	_tempo_acerto = 0.0
	_tempo_abano = 0.0
	_mostrar_dica = false
	_texto_dica = ""
	if _livro != null:
		_livro.cancelar_virada()
	if _camada_acerto != null:
		_camada_acerto.visible = false
	if _brasao_mapa != null:
		_brasao_mapa.visible = true
	if _brasao_pagina != null:
		_brasao_pagina.visible = true
		_brasao_pagina.rotation = 0.0
	fechou.emit(false)


func esta_virando() -> bool:
	if _livro == null:
		return false
	return _livro.esta_virando()


func esta_resolvendo() -> bool:
	return _resolvendo


func direcao_ajuda() -> int:
	if erros < ERROS_PARA_AJUDA or _resolvendo:
		return 0
	if pagina_atual < INDICE_CERTO:
		return 1
	if pagina_atual > INDICE_CERTO:
		return -1
	return 0


func texto_dica_atual() -> String:
	return _texto_dica if _mostrar_dica else ""


func retangulo_borda_esquerda_tela() -> Rect2:
	var local: Rect2 = _livro.retangulo_borda_esquerda()
	return Rect2(_livro.position + local.position, local.size)


func retangulo_borda_direita_tela() -> Rect2:
	var local: Rect2 = _livro.retangulo_borda_direita()
	return Rect2(_livro.position + local.position, local.size)


func retangulo_escolher_tela() -> Rect2:
	return Rect2(_livro.position + _btn_escolher.position, _btn_escolher.size)


func retangulo_fechar_tela() -> Rect2:
	return _rect_fechar


func retangulo_brasao_pagina_tela() -> Rect2:
	return Rect2(_livro.position + _pos_base_brasao_pagina, _brasao_pagina.size)


func _process(delta: float) -> void:
	if not aberto:
		return
	atualizar(delta)


func atualizar(delta: float) -> void:
	if not aberto:
		return
	var dt: float = maxf(0.0, delta)
	_tempo_geral += dt

	# Conferir se a janela mudou de resolucao (ex: 1080p <-> 720p)
	var vp: Viewport = get_viewport()
	if vp != null:
		var tam_vp: Vector2 = vp.get_visible_rect().size
		if not tam_vp.is_equal_approx(_ultimo_viewport) and tam_vp.x > 10.0 and tam_vp.y > 10.0:
			_atualizar_layout()

	# Luz de vela suave e organica
	_pulso_vela = sin(_tempo_geral * 3.7) * 0.50 + sin(_tempo_geral * 7.1 + 1.3) * 0.30 + sin(_tempo_geral * 11.3 + 2.4) * 0.20
	if _mat_mesa != null:
		_mat_mesa.set_shader_parameter(&"pulso_vela", _pulso_vela)
	if _ambiente != null:
		_ambiente.queue_redraw()

	if _livro != null:
		_livro.atualizar(dt, _pulso_vela)

	# Polling de acoes via Input.action_press (testes ou entradas sinteticas) sem duplicar com _input
	if not _resolvendo:
		_processar_polling_acoes()

	# Animacao de abano suave ao errar
	if _tempo_abano > 0.0:
		_tempo_abano = maxf(0.0, _tempo_abano - dt)
		var prog: float = 1.0 - (_tempo_abano / DURACAO_ABANO)
		var amort: float = 1.0 - prog
		var onda: float = sin(prog * TAU * 3.0) * amort
		_brasao_pagina.position = _pos_base_brasao_pagina + Vector2(onda * 15.0 * _escala, 0.0)
		_brasao_pagina.rotation = onda * 0.048
		if _tempo_abano <= 0.0:
			_brasao_pagina.position = _pos_base_brasao_pagina
			_brasao_pagina.rotation = 0.0

	# Luz suave de ajuda apos 3 erros
	_atualizar_destaques()

	# Celebracao de acerto (1,6 s)
	if _resolvendo:
		_tempo_acerto += dt
		_atualizar_animacao_acerto()
		if _tempo_acerto >= DURACAO_ACERTO:
			_finalizar_acerto()


func _input(evento: InputEvent) -> void:
	if not aberto:
		return
	_notar_aparelho(evento)
	if evento.is_echo():
		return

	if evento is InputEventMouseMotion:
		var mm: InputEventMouseMotion = evento as InputEventMouseMotion
		_atualizar_hover_rato(mm.position)
		return

	if evento is InputEventMouseButton:
		var mb: InputEventMouseButton = evento as InputEventMouseButton
		if mb.button_index == MOUSE_BUTTON_LEFT:
			if not mb.pressed:
				_preso_rato = false
				return
			if _preso_rato:
				return
			_tratar_clique_rato(mb.position)
			_consumir_evento()
		return

	if _resolvendo:
		# Durante a celebracao de acerto, bloquear acoes extras para nunca duplicar
		if evento is InputEventKey or evento is InputEventJoypadButton or evento is InputEventJoypadMotion:
			_consumir_evento()
		return

	# Fechar: Esc, ui_cancel ou botao B do controle
	if _eh_evento_fechar(evento):
		if evento.is_pressed():
			if not _preso_fechar and not _prev_fechar:
				_prev_fechar = true
				fechar()
		else:
			_preso_fechar = false
			_prev_fechar = false
		_consumir_evento()
		return

	# Gatilhos e eixo analogico do controle
	if evento is InputEventJoypadMotion:
		var jm: InputEventJoypadMotion = evento as InputEventJoypadMotion
		_tratar_eixo_controle(jm)
		return

	# Virar esquerda (mover_esquerda, seta esquerda, ombro esquerdo)
	if _eh_evento_esquerda(evento):
		if evento.is_pressed():
			if not _preso_esq and not _prev_esq:
				_prev_esq = true
				_tentar_virar(-1)
		else:
			_preso_esq = false
			_prev_esq = false
		_consumir_evento()
		return

	# Virar direita (mover_direita, seta direita, ombro direito)
	if _eh_evento_direita(evento):
		if evento.is_pressed():
			if not _preso_dir and not _prev_dir:
				_prev_dir = true
				_tentar_virar(1)
		else:
			_preso_dir = false
			_prev_dir = false
		_consumir_evento()
		return

	# Escolher (agir, Enter, KP_Enter)
	if _eh_evento_escolher(evento):
		if evento.is_pressed():
			if not _preso_agir and not _prev_agir:
				_prev_agir = true
				_tentar_escolher()
		else:
			_preso_agir = false
			_prev_agir = false
		_consumir_evento()
		return


func _processar_polling_acoes() -> void:
	var p_fechar: bool = _acao_ativa(&"ui_cancel") or Input.is_key_pressed(KEY_ESCAPE) or _algum_joy_pressionado(JOY_BUTTON_B)
	if not p_fechar:
		_preso_fechar = false
		_prev_fechar = false
	elif not _preso_fechar and not _prev_fechar:
		_prev_fechar = true
		fechar()
		return

	var p_esq: bool = _acao_ativa(&"mover_esquerda") or Input.is_key_pressed(KEY_LEFT) or _algum_joy_pressionado(JOY_BUTTON_LEFT_SHOULDER) or _algum_joy_pressionado(JOY_BUTTON_DPAD_LEFT)
	if not p_esq:
		_preso_esq = false
		_prev_esq = false
	elif not _preso_esq and not _prev_esq:
		_prev_esq = true
		_tentar_virar(-1)

	var p_dir: bool = _acao_ativa(&"mover_direita") or Input.is_key_pressed(KEY_RIGHT) or _algum_joy_pressionado(JOY_BUTTON_RIGHT_SHOULDER) or _algum_joy_pressionado(JOY_BUTTON_DPAD_RIGHT)
	if not p_dir:
		_preso_dir = false
		_prev_dir = false
	elif not _preso_dir and not _prev_dir:
		_prev_dir = true
		_tentar_virar(1)

	var p_agir: bool = _acao_ativa(&"agir") or Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER) or _algum_joy_pressionado(JOY_BUTTON_X)
	if not p_agir:
		_preso_agir = false
		_prev_agir = false
	elif not _preso_agir and not _prev_agir:
		_prev_agir = true
		_tentar_escolher()


func _algum_joy_pressionado(botao: JoyButton) -> bool:
	for dev: int in Input.get_connected_joypads():
		if Input.is_joy_button_pressed(dev, botao):
			return true
	return false


func _tratar_eixo_controle(jm: InputEventJoypadMotion) -> void:
	if jm.axis == JOY_AXIS_TRIGGER_LEFT:
		if jm.axis_value < ZONA_MORTA_REARME:
			_gatilho_esq_armado = true
		elif jm.axis_value >= ZONA_MORTA_DISPARO and _gatilho_esq_armado:
			_gatilho_esq_armado = false
			_tentar_virar(-1)
		_consumir_evento()
	elif jm.axis == JOY_AXIS_TRIGGER_RIGHT:
		if jm.axis_value < ZONA_MORTA_REARME:
			_gatilho_dir_armado = true
		elif jm.axis_value >= ZONA_MORTA_DISPARO and _gatilho_dir_armado:
			_gatilho_dir_armado = false
			_tentar_virar(1)
		_consumir_evento()
	elif jm.axis == JOY_AXIS_LEFT_X:
		if absf(jm.axis_value) < ZONA_MORTA_REARME:
			_eixo_x_armado = true
			_preso_esq = false
			_preso_dir = false
			_prev_esq = false
			_prev_dir = false
		elif _eixo_x_armado and absf(jm.axis_value) >= ZONA_MORTA_DISPARO:
			if jm.axis_value < 0.0 and not _preso_esq:
				_eixo_x_armado = false
				_prev_esq = true
				_tentar_virar(-1)
			elif jm.axis_value > 0.0 and not _preso_dir:
				_eixo_x_armado = false
				_prev_dir = true
				_tentar_virar(1)
		_consumir_evento()


func _tratar_clique_rato(pos: Vector2) -> void:
	if _resolvendo:
		return
	if _rect_fechar.has_point(pos):
		fechar()
		return
	if retangulo_borda_esquerda_tela().has_point(pos):
		_tentar_virar(-1)
		return
	if retangulo_borda_direita_tela().has_point(pos):
		_tentar_virar(1)
		return
	if retangulo_escolher_tela().has_point(pos) or retangulo_brasao_pagina_tela().has_point(pos):
		_tentar_escolher()
		return


func _atualizar_hover_rato(pos: Vector2) -> void:
	var h_e: bool = retangulo_borda_esquerda_tela().has_point(pos) and pagina_atual > 0
	var h_d: bool = retangulo_borda_direita_tela().has_point(pos) and pagina_atual < TOTAL_DUPLAS - 1
	var h_esc: bool = retangulo_escolher_tela().has_point(pos) or retangulo_brasao_pagina_tela().has_point(pos)
	var h_fec: bool = _rect_fechar.has_point(pos)
	var mudou_btn: bool = (_hover_escolher != h_esc) or (_hover_fechar != h_fec)
	_hover_esq = h_e
	_hover_dir = h_d
	_hover_escolher = h_esc
	_hover_fechar = h_fec
	if mudou_btn:
		if _btn_escolher != null:
			_btn_escolher.queue_redraw()
		if _barra_rodape != null:
			_barra_rodape.queue_redraw()
	_atualizar_destaques()


func _tentar_virar(direcao: int) -> void:
	if not aberto or _resolvendo:
		return
	var novo: int = pagina_atual + (1 if direcao > 0 else -1)
	if novo < 0 or novo >= TOTAL_DUPLAS:
		return
	pagina_atual = novo
	_mostrar_dica = false
	_texto_dica = ""
	_tempo_abano = 0.0
	_brasao_pagina.position = _pos_base_brasao_pagina
	_brasao_pagina.rotation = 0.0
	_caixa_dica.visible = false
	_livro.iniciar_virada(direcao, pagina_atual)
	efeito.emit(&"folha")
	_atualizar_destaques()


func _tentar_escolher() -> void:
	if not aberto or _resolvendo:
		return
	if esta_virando():
		_livro.concluir_virada_agora()

	if pagina_atual == INDICE_CERTO:
		_iniciar_acerto()
	else:
		erros += 1
		var dados: Dictionary = BrasaoScript.dados_reino(pagina_atual)
		_texto_dica = String(dados.get("dica_br", "Olhe bem o brasão do mapa!"))
		_mostrar_dica = true
		_lbl_dica.text = _texto_dica
		_caixa_dica.visible = true
		_caixa_dica.queue_redraw()
		_tempo_abano = DURACAO_ABANO
		efeito.emit(&"errado")
		_atualizar_destaques()


func _iniciar_acerto() -> void:
	_resolvendo = true
	_tempo_acerto = 0.0
	_mostrar_dica = false
	_caixa_dica.visible = false
	_tempo_abano = 0.0
	_brasao_pagina.position = _pos_base_brasao_pagina
	_brasao_pagina.rotation = 0.0

	var tam_base: Vector2 = _brasao_pagina.size
	_centro_ini_voo_mapa = _brasao_mapa.global_position + _brasao_mapa.size * 0.5
	_centro_ini_voo_livro = _brasao_pagina.global_position + tam_base * 0.5
	_escala_ini_voo_mapa = _brasao_mapa.size.x / maxf(1.0, tam_base.x)

	_brasao_mapa.visible = false
	_brasao_pagina.visible = false
	_camada_acerto.visible = true

	_brasao_voo_mapa.indice = INDICE_CERTO
	_brasao_voo_mapa.gasto_mapa = true
	_brasao_voo_mapa.brilho_acerto = 0.0
	_brasao_voo_mapa.size = tam_base
	_brasao_voo_mapa.pivot_offset = tam_base * 0.5
	_brasao_voo_mapa.position = _centro_ini_voo_mapa - tam_base * 0.5
	_brasao_voo_mapa.scale = Vector2.ONE * _escala_ini_voo_mapa
	_brasao_voo_mapa.rotation = _brasao_mapa.rotation
	_brasao_voo_mapa.modulate = Color.WHITE

	_brasao_voo_livro.indice = INDICE_CERTO
	_brasao_voo_livro.gasto_mapa = false
	_brasao_voo_livro.brilho_acerto = 0.0
	_brasao_voo_livro.size = tam_base
	_brasao_voo_livro.pivot_offset = tam_base * 0.5
	_brasao_voo_livro.position = _centro_ini_voo_livro - tam_base * 0.5
	_brasao_voo_livro.scale = Vector2.ONE
	_brasao_voo_livro.rotation = 0.0
	_brasao_voo_livro.modulate = Color.WHITE

	var dados: Dictionary = BrasaoScript.dados_reino(INDICE_CERTO)
	_lbl_acerto.text = "Você achou! " + String(dados.get("nome", "Reino da Torre e do Sol")) + "!"
	_lbl_acerto.modulate = Color(1.0, 1.0, 1.0, 0.0)

	efeito.emit(&"certo")
	_atualizar_destaques()
	_atualizar_animacao_acerto()


func _atualizar_animacao_acerto() -> void:
	var tela: Vector2 = _ultimo_viewport
	var centro_alvo: Vector2 = Vector2(tela.x * 0.48, tela.y * 0.46)
	var meia_base: Vector2 = _brasao_voo_livro.size * 0.5

	# 0.0 .. 0.55 s: aproximam-se suavemente e se juntam no centro (sem mudar .size por quadro)
	var t_voo: float = clampf(_tempo_acerto / 0.55, 0.0, 1.0)
	var ease_voo: float = 1.0 - pow(1.0 - t_voo, 3.0)

	var c_m: Vector2 = _centro_ini_voo_mapa.lerp(centro_alvo, ease_voo)
	var c_l: Vector2 = _centro_ini_voo_livro.lerp(centro_alvo, ease_voo)
	var arco: float = sin(t_voo * PI) * 34.0 * _escala
	c_m.y -= arco
	c_l.y -= arco * 0.7

	var esc_m: float = lerpf(_escala_ini_voo_mapa, 1.12, ease_voo)
	var esc_l: float = lerpf(1.0, 1.12, ease_voo)

	_brasao_voo_mapa.position = c_m - meia_base
	_brasao_voo_mapa.scale = Vector2(esc_m, esc_m)
	_brasao_voo_mapa.rotation = lerpf(-0.035, 0.0, ease_voo)

	_brasao_voo_livro.position = c_l - meia_base
	_brasao_voo_livro.scale = Vector2(esc_l, esc_l)
	_brasao_voo_livro.rotation = 0.0

	# Brilho dourado intenso quando se juntam (t > 0.45 s)
	var t_brilho: float = clampf((_tempo_acerto - 0.40) / 0.35, 0.0, 1.0)
	var pulso: float = 0.85 + 0.15 * sin(_tempo_acerto * 8.0)
	var brilho: float = t_brilho * pulso
	_brasao_voo_mapa.brilho_acerto = brilho
	_brasao_voo_livro.brilho_acerto = brilho
	# Quando ja sobrepostos, funde suavemente o do mapa no do livro
	_brasao_voo_mapa.modulate = Color(1.0, 1.0, 1.0, lerpf(1.0, 0.35, t_brilho))

	var alfa_txt: float = clampf((_tempo_acerto - 0.50) / 0.30, 0.0, 1.0)
	_lbl_acerto.modulate = Color(1.0, 1.0, 1.0, alfa_txt)
	_efeito_acerto.queue_redraw()


func _finalizar_acerto() -> void:
	_resolvendo = false
	aberto = false
	visible = false
	_camada_acerto.visible = false
	_brasao_mapa.visible = true
	_brasao_pagina.visible = true
	_brasao_mapa.brilho_acerto = 0.0
	_brasao_pagina.brilho_acerto = 0.0
	acertou.emit()
	fechou.emit(true)


func _ao_virada_concluida(novo_indice: int) -> void:
	_aplicar_conteudo_dupla(novo_indice)


func _aplicar_conteudo_dupla(idx: int) -> void:
	var dados: Dictionary = BrasaoScript.dados_reino(idx)
	_brasao_pagina.indice = idx
	_lbl_reino.text = String(dados.get("nome", ""))
	_lbl_frase.text = String(dados.get("frase", ""))
	_num_pag_esq.text = str(idx * 2 + 1)
	_num_pag_dir.text = str(idx * 2 + 2)
	if not _mostrar_dica:
		_caixa_dica.visible = false


func _ao_mudar_controle(_dispositivo: int, _conectado: bool) -> void:
	_atualizar_rotulos()


func _atualizar_rotulos() -> void:
	if _lbl_rodape_virar == null:
		return
	var rot_x: String = Entradas.rotulo("X")
	var rot_b: String = Entradas.rotulo("B")
	_lbl_rodape_virar.text = "◀ ▶  Virar"
	_lbl_rodape_escolher.text = (rot_x if _no_controle else "F") + "  Escolher"
	_lbl_rodape_fechar.text = (rot_b if _no_controle else "Esc") + "  Fechar"
	_lbl_escolher.text = "Escolher  [" + (rot_x if _no_controle else "F") + "]"


## Mostra so os botoes do que a crianca tem na mao
func _notar_aparelho(evento: InputEvent) -> void:
	var controle: bool = evento is InputEventJoypadButton or (evento is InputEventJoypadMotion and absf((evento as InputEventJoypadMotion).axis_value) > 0.4)
	if controle != _no_controle and (controle or evento is InputEventKey or evento is InputEventMouseButton):
		_no_controle = controle
		_atualizar_rotulos()


func _atualizar_destaques() -> void:
	if _livro != null:
		_livro.definir_destaque_bordas(_hover_esq, _hover_dir, direcao_ajuda(), _tempo_geral)


func _registrar_entradas_presas() -> void:
	_preso_agir = _acao_ativa(&"agir") or Input.is_key_pressed(KEY_E) or Input.is_key_pressed(KEY_F) or Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER)
	_preso_esq = _acao_ativa(&"mover_esquerda") or Input.is_key_pressed(KEY_LEFT) or Input.is_key_pressed(KEY_A)
	_preso_dir = _acao_ativa(&"mover_direita") or Input.is_key_pressed(KEY_RIGHT) or Input.is_key_pressed(KEY_D)
	_preso_fechar = _acao_ativa(&"ui_cancel") or Input.is_key_pressed(KEY_ESCAPE)
	_preso_rato = Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT)

	_gatilho_esq_armado = true
	_gatilho_dir_armado = true
	_eixo_x_armado = true

	for dev: int in Input.get_connected_joypads():
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_X):
			_preso_agir = true
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_B):
			_preso_fechar = true
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_LEFT_SHOULDER) or Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_LEFT):
			_preso_esq = true
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_RIGHT_SHOULDER) or Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_RIGHT):
			_preso_dir = true
		if Input.get_joy_axis(dev, JOY_AXIS_TRIGGER_LEFT) > ZONA_MORTA_REARME:
			_gatilho_esq_armado = false
		if Input.get_joy_axis(dev, JOY_AXIS_TRIGGER_RIGHT) > ZONA_MORTA_REARME:
			_gatilho_dir_armado = false
		if absf(Input.get_joy_axis(dev, JOY_AXIS_LEFT_X)) > ZONA_MORTA_REARME:
			_eixo_x_armado = false

	_prev_agir = _preso_agir
	_prev_esq = _preso_esq
	_prev_dir = _preso_dir
	_prev_fechar = _preso_fechar


func _acao_ativa(acao: StringName) -> bool:
	return InputMap.has_action(acao) and Input.is_action_pressed(acao)


func _eh_evento_fechar(ev: InputEvent) -> bool:
	if InputMap.has_action(&"ui_cancel") and ev.is_action(&"ui_cancel"):
		return true
	if ev is InputEventKey:
		var k: InputEventKey = ev as InputEventKey
		return k.physical_keycode == KEY_ESCAPE or k.keycode == KEY_ESCAPE
	if ev is InputEventJoypadButton:
		var jb: InputEventJoypadButton = ev as InputEventJoypadButton
		return jb.button_index == JOY_BUTTON_B
	return false


func _eh_evento_esquerda(ev: InputEvent) -> bool:
	if InputMap.has_action(&"mover_esquerda") and ev.is_action(&"mover_esquerda"):
		return true
	if ev is InputEventKey:
		var k: InputEventKey = ev as InputEventKey
		return k.physical_keycode == KEY_LEFT or k.keycode == KEY_LEFT
	if ev is InputEventJoypadButton:
		var jb: InputEventJoypadButton = ev as InputEventJoypadButton
		return jb.button_index == JOY_BUTTON_LEFT_SHOULDER or jb.button_index == JOY_BUTTON_DPAD_LEFT
	return false


func _eh_evento_direita(ev: InputEvent) -> bool:
	if InputMap.has_action(&"mover_direita") and ev.is_action(&"mover_direita"):
		return true
	if ev is InputEventKey:
		var k: InputEventKey = ev as InputEventKey
		return k.physical_keycode == KEY_RIGHT or k.keycode == KEY_RIGHT
	if ev is InputEventJoypadButton:
		var jb: InputEventJoypadButton = ev as InputEventJoypadButton
		return jb.button_index == JOY_BUTTON_RIGHT_SHOULDER or jb.button_index == JOY_BUTTON_DPAD_RIGHT
	return false


func _eh_evento_escolher(ev: InputEvent) -> bool:
	if InputMap.has_action(&"agir") and ev.is_action(&"agir"):
		return true
	if ev is InputEventKey:
		var k: InputEventKey = ev as InputEventKey
		var cod: Key = k.physical_keycode if k.physical_keycode != KEY_NONE else k.keycode
		return cod == KEY_ENTER or cod == KEY_KP_ENTER
	if ev is InputEventJoypadButton:
		var jb: InputEventJoypadButton = ev as InputEventJoypadButton
		return jb.button_index == JOY_BUTTON_X
	return false


func _consumir_evento() -> void:
	var vp: Viewport = get_viewport()
	if vp != null:
		vp.set_input_as_handled()


func _montar_interface() -> void:
	_raiz = Control.new()
	_raiz.name = "RaizLivro"
	_raiz.set_anchors_preset(Control.PRESET_FULL_RECT)
	_raiz.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(_raiz)

	_mat_mesa = ShaderMaterial.new()
	_mat_mesa.shader = SHADER_MESA

	_mesa = ColorRect.new()
	_mesa.name = "MesaEscura"
	_mesa.set_anchors_preset(Control.PRESET_FULL_RECT)
	_mesa.color = Color.WHITE
	_mesa.material = _mat_mesa
	_mesa.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_raiz.add_child(_mesa)

	_ambiente = Control.new()
	_ambiente.name = "MapaEPoeira"
	_ambiente.set_anchors_preset(Control.PRESET_FULL_RECT)
	_ambiente.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_ambiente.draw.connect(_desenhar_ambiente)
	_raiz.add_child(_ambiente)

	_titulo_mapa = _criar_label("Brasão do mapa", Color(0.24, 0.13, 0.06), Color(0.98, 0.90, 0.72, 0.65))
	_titulo_mapa.name = "TituloMapa"
	_raiz.add_child(_titulo_mapa)

	_brasao_mapa = BrasaoScript.new()
	_brasao_mapa.name = "BrasaoMapa"
	_brasao_mapa.indice = INDICE_CERTO
	_brasao_mapa.gasto_mapa = true
	_brasao_mapa.rotation = -0.035
	_raiz.add_child(_brasao_mapa)

	_livro = PaginaScript.new()
	_livro.name = "LivroAberto"
	_livro.virada_concluida.connect(_ao_virada_concluida)
	_raiz.add_child(_livro)

	var conteudo: Control = _livro.camada_conteudo()

	_brasao_pagina = BrasaoScript.new()
	_brasao_pagina.name = "BrasaoPagina"
	_brasao_pagina.indice = 0
	conteudo.add_child(_brasao_pagina)

	_num_pag_esq = _criar_label("1", Color(0.36, 0.23, 0.12, 0.85), Color(0.95, 0.88, 0.72, 0.35))
	_num_pag_esq.name = "NumPagEsq"
	conteudo.add_child(_num_pag_esq)

	_num_pag_dir = _criar_label("2", Color(0.36, 0.23, 0.12, 0.85), Color(0.95, 0.88, 0.72, 0.35))
	_num_pag_dir.name = "NumPagDir"
	conteudo.add_child(_num_pag_dir)

	_ornamento_dir = Control.new()
	_ornamento_dir.name = "OrnamentoDireita"
	_ornamento_dir.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_ornamento_dir.draw.connect(_desenhar_ornamento_direita)
	conteudo.add_child(_ornamento_dir)

	_lbl_reino = _criar_label("", Color(0.24, 0.11, 0.05), Color(0.96, 0.88, 0.70, 0.55))
	_lbl_reino.name = "NomeReino"
	_lbl_reino.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	conteudo.add_child(_lbl_reino)

	_lbl_frase = _criar_label("", Color(0.26, 0.15, 0.08), Color(0.96, 0.89, 0.74, 0.40))
	_lbl_frase.name = "FraseReino"
	_lbl_frase.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	conteudo.add_child(_lbl_frase)

	_caixa_dica = Control.new()
	_caixa_dica.name = "CaixaDica"
	_caixa_dica.visible = false
	_caixa_dica.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_caixa_dica.draw.connect(_desenhar_caixa_dica)
	conteudo.add_child(_caixa_dica)

	_lbl_dica = _criar_label("", Color(0.54, 0.12, 0.08), Color(1.0, 0.94, 0.80, 0.70))
	_lbl_dica.name = "TextoDica"
	_lbl_dica.set_anchors_preset(Control.PRESET_FULL_RECT)
	_lbl_dica.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_caixa_dica.add_child(_lbl_dica)

	_btn_escolher = Control.new()
	_btn_escolher.name = "BotaoEscolher"
	_btn_escolher.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_btn_escolher.draw.connect(_desenhar_botao_escolher)
	conteudo.add_child(_btn_escolher)

	_lbl_escolher = _criar_label("Escolher", Color(0.99, 0.94, 0.80), Color(0.18, 0.06, 0.03, 0.85))
	_lbl_escolher.name = "LabelEscolher"
	_lbl_escolher.set_anchors_preset(Control.PRESET_FULL_RECT)
	_btn_escolher.add_child(_lbl_escolher)

	_barra_rodape = Control.new()
	_barra_rodape.name = "BarraRodape"
	_barra_rodape.set_anchors_preset(Control.PRESET_FULL_RECT)
	_barra_rodape.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_barra_rodape.draw.connect(_desenhar_rodape)
	_raiz.add_child(_barra_rodape)

	_lbl_rodape_virar = _criar_label("", Color(0.95, 0.88, 0.72), Color(0.08, 0.04, 0.02, 0.85))
	_barra_rodape.add_child(_lbl_rodape_virar)

	_lbl_rodape_escolher = _criar_label("", Color(0.98, 0.91, 0.72), Color(0.08, 0.04, 0.02, 0.85))
	_barra_rodape.add_child(_lbl_rodape_escolher)

	_lbl_rodape_fechar = _criar_label("", Color(0.95, 0.86, 0.70), Color(0.08, 0.04, 0.02, 0.85))
	_barra_rodape.add_child(_lbl_rodape_fechar)

	# Camada de celebracao do acerto
	_camada_acerto = Control.new()
	_camada_acerto.name = "CamadaAcerto"
	_camada_acerto.set_anchors_preset(Control.PRESET_FULL_RECT)
	_camada_acerto.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_camada_acerto.visible = false
	_raiz.add_child(_camada_acerto)

	_efeito_acerto = Control.new()
	_efeito_acerto.name = "BrilhoAcerto"
	_efeito_acerto.set_anchors_preset(Control.PRESET_FULL_RECT)
	_efeito_acerto.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_efeito_acerto.draw.connect(_desenhar_efeito_acerto)
	_camada_acerto.add_child(_efeito_acerto)

	_brasao_voo_mapa = BrasaoScript.new()
	_brasao_voo_mapa.name = "BrasaoVooMapa"
	_camada_acerto.add_child(_brasao_voo_mapa)

	_brasao_voo_livro = BrasaoScript.new()
	_brasao_voo_livro.name = "BrasaoVooLivro"
	_camada_acerto.add_child(_brasao_voo_livro)

	_lbl_acerto = _criar_label("", Color(1.0, 0.95, 0.72), Color(0.22, 0.08, 0.02, 0.95))
	_lbl_acerto.name = "MensagemAcerto"
	_lbl_acerto.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_camada_acerto.add_child(_lbl_acerto)


func _criar_label(texto: String, cor: Color, sombra: Color) -> Label:
	var lbl: Label = Label.new()
	lbl.text = texto
	lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	lbl.add_theme_color_override(&"font_color", cor)
	lbl.add_theme_color_override(&"font_shadow_color", sombra)
	lbl.add_theme_constant_override(&"shadow_offset_x", 2)
	lbl.add_theme_constant_override(&"shadow_offset_y", 2)
	return lbl


func _atualizar_layout() -> void:
	var vp: Viewport = get_viewport()
	var tela: Vector2 = Vector2(1920.0, 1080.0)
	if vp != null:
		var r: Vector2 = vp.get_visible_rect().size
		if r.x > 10.0 and r.y > 10.0:
			tela = r
	_ultimo_viewport = tela
	_escala = minf(tela.x / 1920.0, tela.y / 1080.0)
	var s: float = _escala
	var ox: float = (tela.x - 1920.0 * s) * 0.5
	var oy: float = (tela.y - 1080.0 * s) * 0.5

	# 1. Pedaco do mapa a esquerda
	_rect_mapa = Rect2(ox + 64.0 * s, oy + 190.0 * s, 472.0 * s, 646.0 * s)
	_titulo_mapa.position = Vector2(_rect_mapa.position.x + 24.0 * s, _rect_mapa.position.y + 34.0 * s)
	_titulo_mapa.size = Vector2(_rect_mapa.size.x - 48.0 * s, 56.0 * s)
	_titulo_mapa.add_theme_font_size_override(&"font_size", maxi(18, int(roundf(36.0 * s))))

	var tam_bm: Vector2 = Vector2(334.0 * s, 424.0 * s)
	_brasao_mapa.size = tam_bm
	_brasao_mapa.pivot_offset = tam_bm * 0.5
	_brasao_mapa.position = Vector2(
		_rect_mapa.position.x + (_rect_mapa.size.x - tam_bm.x) * 0.5,
		_rect_mapa.position.y + 132.0 * s
	)

	# 2. Livro aberto a direita
	_rect_livro = Rect2(ox + 584.0 * s, oy + 76.0 * s, 1272.0 * s, 856.0 * s)
	_livro.position = _rect_livro.position
	_livro.size = _rect_livro.size

	var pag_esq: Rect2 = _livro.retangulo_pagina_esquerda()
	var pag_dir: Rect2 = _livro.retangulo_pagina_direita()

	# Brasao grande na pagina esquerda
	var tam_bp: Vector2 = Vector2(420.0 * s, 534.0 * s)
	_brasao_pagina.size = tam_bp
	_brasao_pagina.pivot_offset = tam_bp * 0.5
	_pos_base_brasao_pagina = Vector2(
		pag_esq.position.x + (pag_esq.size.x - tam_bp.x) * 0.5 - 4.0 * s,
		pag_esq.position.y + 84.0 * s
	)
	_brasao_pagina.position = _pos_base_brasao_pagina

	# Numeros de pagina (minimo 34 px a 1080p)
	var f34: int = maxi(16, int(roundf(34.0 * s)))
	var f36: int = maxi(18, int(roundf(36.0 * s)))
	var f44: int = maxi(22, int(roundf(44.0 * s)))
	var f48: int = maxi(24, int(roundf(48.0 * s)))

	_num_pag_esq.position = Vector2(pag_esq.position.x + 40.0 * s, pag_esq.end.y - 84.0 * s)
	_num_pag_esq.size = Vector2(pag_esq.size.x - 80.0 * s, 46.0 * s)
	_num_pag_esq.add_theme_font_size_override(&"font_size", f34)

	_num_pag_dir.position = Vector2(pag_dir.position.x + 40.0 * s, pag_dir.end.y - 84.0 * s)
	_num_pag_dir.size = Vector2(pag_dir.size.x - 80.0 * s, 46.0 * s)
	_num_pag_dir.add_theme_font_size_override(&"font_size", f34)

	# Conteudo da pagina direita
	var dx: float = pag_dir.position.x + 56.0 * s
	var dw: float = pag_dir.size.x - 108.0 * s

	_lbl_reino.position = Vector2(dx, pag_dir.position.y + 64.0 * s)
	_lbl_reino.size = Vector2(dw, 118.0 * s)
	_lbl_reino.add_theme_font_size_override(&"font_size", f44)

	_ornamento_dir.position = Vector2(dx, pag_dir.position.y + 190.0 * s)
	_ornamento_dir.size = Vector2(dw, 28.0 * s)
	_ornamento_dir.queue_redraw()

	_lbl_frase.position = Vector2(dx, pag_dir.position.y + 230.0 * s)
	_lbl_frase.size = Vector2(dw, 150.0 * s)
	_lbl_frase.add_theme_font_size_override(&"font_size", f36)

	_caixa_dica.position = Vector2(dx - 6.0 * s, pag_dir.position.y + 398.0 * s)
	_caixa_dica.size = Vector2(dw + 12.0 * s, 126.0 * s)
	_lbl_dica.add_theme_font_size_override(&"font_size", f34)
	_caixa_dica.queue_redraw()

	var btn_w: float = 340.0 * s
	var btn_h: float = 82.0 * s
	_btn_escolher.position = Vector2(
		pag_dir.position.x + (pag_dir.size.x - btn_w) * 0.5,
		pag_dir.position.y + 556.0 * s
	)
	_btn_escolher.size = Vector2(btn_w, btn_h)
	_lbl_escolher.add_theme_font_size_override(&"font_size", f34)
	_btn_escolher.queue_redraw()

	# 3. Barra de controles no rodape (34 px a 1080p)
	var ry: float = oy + 964.0 * s
	var rh: float = 72.0 * s
	var w_virar: float = 280.0 * s
	var w_esc: float = 470.0 * s
	var w_fec: float = 340.0 * s
	var gap: float = 38.0 * s
	var total_w: float = w_virar + w_esc + w_fec + gap * 2.0
	var rx0: float = ox + (1920.0 * s - total_w) * 0.5

	_rect_virar_pill = Rect2(rx0, ry, w_virar, rh)
	_rect_escolher_pill = Rect2(rx0 + w_virar + gap, ry, w_esc, rh)
	_rect_fechar = Rect2(rx0 + w_virar + w_esc + gap * 2.0, ry, w_fec, rh)

	_lbl_rodape_virar.position = _rect_virar_pill.position
	_lbl_rodape_virar.size = _rect_virar_pill.size
	_lbl_rodape_virar.add_theme_font_size_override(&"font_size", f34)

	_lbl_rodape_escolher.position = _rect_escolher_pill.position
	_lbl_rodape_escolher.size = _rect_escolher_pill.size
	_lbl_rodape_escolher.add_theme_font_size_override(&"font_size", f34)

	_lbl_rodape_fechar.position = _rect_fechar.position
	_lbl_rodape_fechar.size = _rect_fechar.size
	_lbl_rodape_fechar.add_theme_font_size_override(&"font_size", f34)

	# 4. Mensagem de acerto
	_lbl_acerto.position = Vector2(ox + 260.0 * s, oy + 780.0 * s)
	_lbl_acerto.size = Vector2(1400.0 * s, 96.0 * s)
	_lbl_acerto.add_theme_font_size_override(&"font_size", f48)

	_reconstruir_mapa_rasgado()
	_ambiente.queue_redraw()
	_barra_rodape.queue_redraw()


func _reconstruir_mapa_rasgado() -> void:
	_mapa_poly_pts.clear()
	_mapa_poly_cor.clear()
	_mapa_linha_pts.clear()
	_mapa_linha_cor.clear()
	_mapa_linha_larg.clear()
	var r: Rect2 = _rect_mapa
	if r.size.x < 10.0:
		return
	var s: float = _escala

	# Poligono rasgado irregular do pedaco de pergaminho
	var borda: PackedVector2Array = _pergaminho_rasgado(r, 17, 10.0 * s)
	var sombra1: PackedVector2Array = PackedVector2Array()
	var sombra2: PackedVector2Array = PackedVector2Array()
	for i: int in borda.size():
		sombra1.append(borda[i] + Vector2(14.0 * s, 18.0 * s))
		sombra2.append(borda[i] + Vector2(7.0 * s, 9.0 * s))

	_add_mapa_poly(sombra1, Color(0.02, 0.01, 0.005, 0.34))
	_add_mapa_poly(sombra2, Color(0.03, 0.015, 0.008, 0.42))
	# Base do pergaminho envelhecido (tom quente inspirado em ref/pistas.gd "ffe8ac")
	_add_mapa_poly(borda, Color(0.84, 0.72, 0.48))
	var miolo: PackedVector2Array = _pergaminho_rasgado(r.grow(-10.0 * s), 29, 7.0 * s)
	_add_mapa_poly(miolo, Color(0.93, 0.84, 0.63))

	# Silhueta de ilhota cartografica no canto do pedaco de mapa (lembrando ref/pistas.gd)
	var ilha_c: Vector2 = Vector2(r.position.x + r.size.x * 0.24, r.position.y + r.size.y * 0.84)
	var ilha_pts: PackedVector2Array = PackedVector2Array()
	for j: int in 14:
		var a: float = TAU * float(j) / 14.0
		var rad: float = (44.0 + 9.0 * sin(a * 3.0) + 5.0 * sin(a * 5.0)) * s
		ilha_pts.append(ilha_c + Vector2(cos(a) * rad * 1.25, sin(a) * rad * 0.78))
	_add_mapa_poly(ilha_pts, Color(0.75, 0.50, 0.28, 0.36))
	var ilha_borda: PackedVector2Array = PackedVector2Array()
	ilha_borda.append_array(ilha_pts)
	ilha_borda.append(ilha_pts[0])
	_add_mapa_linha(ilha_borda, Color(0.36, 0.22, 0.13, 0.48), maxf(1.2, 2.0 * s))

	# Rota pontilhada vermelha saindo da ilha em direcao ao brasao (como em ref/pistas.gd)
	for i: int in 6:
		var t0: float = float(i) / 6.0
		var t1: float = t0 + 0.08
		var p0: Vector2 = Vector2(
			lerpf(r.position.x + 150.0 * s, r.position.x + 390.0 * s, t0),
			r.end.y - 76.0 * s - sin(t0 * PI) * 26.0 * s
		)
		var p1: Vector2 = Vector2(
			lerpf(r.position.x + 150.0 * s, r.position.x + 390.0 * s, t1),
			r.end.y - 76.0 * s - sin(t1 * PI) * 26.0 * s
		)
		_add_mapa_linha(PackedVector2Array([p0, p1]), Color(0.67, 0.21, 0.14, 0.62), maxf(1.8, 3.0 * s))

	# Vinco suave de dobra do mapa
	_add_mapa_linha(PackedVector2Array([
		Vector2(r.position.x + 20.0 * s, r.position.y + r.size.y * 0.52),
		Vector2(r.end.x - 20.0 * s, r.position.y + r.size.y * 0.49),
	]), Color(0.45, 0.31, 0.16, 0.22), maxf(1.5, 2.5 * s))

	# Moldura rasgada e contorno fino a tinta
	var borda_fechada: PackedVector2Array = PackedVector2Array()
	borda_fechada.append_array(borda)
	borda_fechada.append(borda[0])
	_add_mapa_linha(borda_fechada, Color(0.34, 0.21, 0.10, 0.72), maxf(1.5, 2.2 * s))


func _add_mapa_poly(pts: PackedVector2Array, cor: Color) -> void:
	_mapa_poly_pts.append(pts)
	_mapa_poly_cor.append(cor)


func _add_mapa_linha(pts: PackedVector2Array, cor: Color, larg: float) -> void:
	_mapa_linha_pts.append(pts)
	_mapa_linha_cor.append(cor)
	_mapa_linha_larg.append(larg)


func _pergaminho_rasgado(r: Rect2, semente: int, amp: float) -> PackedVector2Array:
	var pts: PackedVector2Array = PackedVector2Array()
	var segs_h: int = 12
	var segs_v: int = 16
	for i: int in segs_h:
		var t: float = float(i) / float(segs_h)
		var off: float = _ruido(semente + i * 11) * amp
		pts.append(Vector2(lerpf(r.position.x, r.end.x, t), r.position.y + off))
	for i: int in segs_v:
		var t: float = float(i) / float(segs_v)
		var off: float = _ruido(semente + 100 + i * 13) * amp
		pts.append(Vector2(r.end.x + off, lerpf(r.position.y, r.end.y, t)))
	for i: int in segs_h:
		var t: float = float(i) / float(segs_h)
		var off: float = _ruido(semente + 200 + i * 17) * amp
		pts.append(Vector2(lerpf(r.end.x, r.position.x, t), r.end.y + off))
	for i: int in segs_v:
		var t: float = float(i) / float(segs_v)
		var off: float = _ruido(semente + 300 + i * 19) * amp
		pts.append(Vector2(r.position.x + off, lerpf(r.end.y, r.position.y, t)))
	return pts


func _precalcular_particulas() -> void:
	_poeira_base.clear()
	_poeira_vel.clear()
	_poeira_fase.clear()
	_poeira_raio.clear()
	for i: int in 18:
		var px: float = 0.08 + 0.84 * (0.5 + 0.5 * _ruido(500 + i * 17))
		var py: float = 0.06 + 0.88 * (0.5 + 0.5 * _ruido(600 + i * 23))
		_poeira_base.append(Vector2(px, py))
		_poeira_vel.append(0.35 + 0.45 * absf(_ruido(700 + i * 29)))
		_poeira_fase.append(TAU * absf(_ruido(800 + i * 31)))
		_poeira_raio.append(1.8 + 2.4 * absf(_ruido(900 + i * 37)))

	_faiscas_ang.clear()
	_faiscas_vel.clear()
	_faiscas_tam.clear()
	for i: int in 24:
		_faiscas_ang.append(TAU * float(i) / 24.0 + _ruido(1000 + i * 7) * 0.14)
		_faiscas_vel.append(140.0 + 180.0 * absf(_ruido(1100 + i * 11)))
		_faiscas_tam.append(4.0 + 6.0 * absf(_ruido(1200 + i * 13)))


func _desenhar_ambiente() -> void:
	# Pedaco do mapa a esquerda
	for i: int in _mapa_poly_pts.size():
		_ambiente.draw_colored_polygon(_mapa_poly_pts[i], _mapa_poly_cor[i])
	for i: int in _mapa_linha_pts.size():
		_ambiente.draw_polyline(_mapa_linha_pts[i], _mapa_linha_cor[i], _mapa_linha_larg[i], true)

	# Poeira dourada flutuando suavemente na luz da vela
	var tela: Vector2 = _ultimo_viewport
	var s: float = _escala
	for i: int in _poeira_base.size():
		var b: Vector2 = _poeira_base[i]
		var ph: float = _poeira_fase[i]
		var vel: float = _poeira_vel[i]
		var x: float = b.x * tela.x + sin(_tempo_geral * vel + ph) * 24.0 * s
		var y: float = b.y * tela.y + cos(_tempo_geral * vel * 0.7 + ph) * 18.0 * s
		var alfa: float = (0.12 + 0.12 * sin(_tempo_geral * 1.4 + ph)) * (0.9 + 0.15 * _pulso_vela)
		_ambiente.draw_circle(Vector2(x, y), _poeira_raio[i] * s, Color(1.0, 0.84, 0.48, clampf(alfa, 0.04, 0.30)))


func _desenhar_ornamento_direita() -> void:
	var w: float = _ornamento_dir.size.x
	var cy: float = _ornamento_dir.size.y * 0.5
	var cx: float = w * 0.5
	var s: float = _escala
	var cor: Color = Color(0.54, 0.35, 0.16, 0.72)
	var cor_ouro: Color = Color(0.84, 0.64, 0.24, 0.85)
	_ornamento_dir.draw_line(Vector2(18.0 * s, cy), Vector2(cx - 22.0 * s, cy), cor, maxf(1.5, 2.2 * s), true)
	_ornamento_dir.draw_line(Vector2(cx + 22.0 * s, cy), Vector2(w - 18.0 * s, cy), cor, maxf(1.5, 2.2 * s), true)
	var r: float = 9.0 * s
	_ornamento_dir.draw_circle(Vector2(cx, cy), r * 0.78, cor_ouro)
	_ornamento_dir.draw_circle(Vector2(cx - 26.0 * s, cy), r * 0.35, cor)
	_ornamento_dir.draw_circle(Vector2(cx + 26.0 * s, cy), r * 0.35, cor)


func _desenhar_caixa_dica() -> void:
	var r: Rect2 = Rect2(Vector2.ZERO, _caixa_dica.size)
	var s: float = _escala
	_caixa_dica.draw_rect(r, Color(0.96, 0.86, 0.66, 0.90), true)
	_caixa_dica.draw_rect(r, Color(0.68, 0.26, 0.14, 0.75), false, maxf(2.0, 3.0 * s))
	_caixa_dica.draw_rect(r.grow(-5.0 * s), Color(0.80, 0.44, 0.20, 0.40), false, maxf(1.0, 1.5 * s))


func _desenhar_botao_escolher() -> void:
	var r: Rect2 = Rect2(Vector2.ZERO, _btn_escolher.size)
	var s: float = _escala
	var base: Color = Color(0.66, 0.20, 0.14) if _hover_escolher else Color(0.54, 0.15, 0.11)
	var borda: Color = Color(0.96, 0.80, 0.38) if _hover_escolher else Color(0.82, 0.64, 0.28)

	# Sombra suave
	_btn_escolher.draw_rect(Rect2(Vector2(3.0 * s, 5.0 * s), r.size), Color(0.10, 0.04, 0.02, 0.36), true)
	# Corpo do selo/botao
	_btn_escolher.draw_rect(r, base, true)
	# Brilho superior quente
	_btn_escolher.draw_rect(Rect2(r.position, Vector2(r.size.x, r.size.y * 0.42)), Color(1.0, 0.86, 0.60, 0.14), true)
	# Borda dourada dupla
	_btn_escolher.draw_rect(r, borda, false, maxf(2.0, 3.5 * s))
	_btn_escolher.draw_rect(r.grow(-5.0 * s), Color(borda.r, borda.g, borda.b, 0.45), false, maxf(1.0, 1.5 * s))


func _desenhar_rodape() -> void:
	var s: float = _escala
	_desenhar_cartela_rodape(_rect_virar_pill, false, s)
	_desenhar_cartela_rodape(_rect_escolher_pill, false, s)
	_desenhar_cartela_rodape(_rect_fechar, _hover_fechar, s)


func _desenhar_cartela_rodape(r: Rect2, destaque: bool, s: float) -> void:
	var fundo: Color = Color(0.32, 0.18, 0.10, 0.88) if destaque else Color(0.18, 0.10, 0.06, 0.78)
	var borda: Color = Color(0.95, 0.78, 0.38, 0.90) if destaque else Color(0.72, 0.54, 0.26, 0.58)
	_barra_rodape.draw_rect(Rect2(r.position + Vector2(2.0 * s, 4.0 * s), r.size), Color(0.02, 0.01, 0.005, 0.40), true)
	_barra_rodape.draw_rect(r, fundo, true)
	_barra_rodape.draw_rect(r, borda, false, maxf(1.5, 2.2 * s))


func _desenhar_efeito_acerto() -> void:
	var tela: Vector2 = _ultimo_viewport
	var s: float = _escala
	var t_brilho: float = clampf((_tempo_acerto - 0.35) / 0.35, 0.0, 1.0)
	if t_brilho <= 0.001:
		return

	# Suave escurecimento de foco atras dos brasoes juntos
	_efeito_acerto.draw_rect(Rect2(Vector2.ZERO, tela), Color(0.05, 0.02, 0.01, 0.42 * t_brilho), true)

	var centro: Vector2 = Vector2(tela.x * 0.48, tela.y * 0.46)
	var pulso: float = 0.90 + 0.10 * sin(_tempo_acerto * 7.5)

	# Claroes concentricos dourados
	for k: int in 26:  # luz que se desfaz para fora, sem borda
		_efeito_acerto.draw_circle(centro, 430.0 * s * t_brilho * pulso * (1.0 - float(k) / 26.0), Color(1.0, 0.84, 0.40, 0.022 * t_brilho))

	# Raios suaves girando atras dos brasoes
	for i: int in 12:
		var ang: float = TAU * float(i) / 12.0 + _tempo_acerto * 0.45
		var comp: float = (300.0 + 45.0 * sin(_tempo_acerto * 5.0 + float(i))) * s * t_brilho
		var p_fim: Vector2 = centro + Vector2(cos(ang) * comp, sin(ang) * comp)
		_efeito_acerto.draw_line(centro, p_fim, Color(1.0, 0.90, 0.50, 0.26 * t_brilho), 10.0 * s, true)

	# Faiscas douradas subindo a partir da juncao
	var t_f: float = maxf(0.0, _tempo_acerto - 0.45)
	for i: int in _faiscas_ang.size():
		var ang: float = _faiscas_ang[i]
		var dist: float = (70.0 + _faiscas_vel[i] * t_f) * s
		var pf: Vector2 = centro + Vector2(cos(ang) * dist, sin(ang) * dist - t_f * 26.0 * s)
		var alfa_f: float = clampf(1.0 - t_f * 0.75, 0.0, 1.0) * t_brilho
		if alfa_f > 0.02:
			_efeito_acerto.draw_circle(pf, _faiscas_tam[i] * s * alfa_f, Color(1.0, 0.94, 0.64, alfa_f * 0.85))


func _ruido(s: int) -> float:
	var v: float = sin(float(s) * 12.9898 + 78.233) * 43758.5453
	return (v - floorf(v)) * 2.0 - 1.0
