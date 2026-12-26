extends Control

## Livro aberto com capa de couro gasto, cantos de latao, papel envelhecido,
## margens com arabescos simples, manchas de tinta, sombra na lombada e
## animacao suave de folha dobrando ao virar (0,45 s) com verso e sombra.

signal virada_concluida(novo_indice: int)

const DURACAO_VIRADA: float = 0.45
const SHADER_PAGINA: Shader = preload("pagina.gdshader")

var indice_atual: int = 0
var total_duplas: int = 6

var _virando: bool = false
var _tempo_virada: float = 0.0
var _direcao_virada: int = 1
var _indice_destino: int = 0
var _metade_trocada: bool = false

var _hover_esq: bool = false
var _hover_dir: bool = false
var _ajuda_dir: int = 0
var _pulso_ajuda: float = 0.0
var _pulso_vela: float = 0.0
var _tempo_fita: float = 0.0

var _ultimo_tamanho: Vector2 = Vector2.ZERO
var _area_folhas: Rect2 = Rect2()
var _rect_pag_esq: Rect2 = Rect2()
var _rect_pag_dir: Rect2 = Rect2()
var _rect_borda_esq: Rect2 = Rect2()
var _rect_borda_dir: Rect2 = Rect2()

var _capa: Control
var _folha_esq: ColorRect
var _folha_dir: ColorRect
var _mat_esq: ShaderMaterial
var _mat_dir: ShaderMaterial
var _ornamentos: Control
var _conteudo: Control
var _folha_virando: ColorRect
var _mat_virando: ShaderMaterial
var _guias: Control

# Geometria pre-calculada da capa, latao, arabescos e manchas (zero alocacao por quadro)
var _capa_polys: Array[Dictionary] = []
var _capa_linhas: Array[Dictionary] = []
var _capa_rebites: Array[Dictionary] = []
var _arabescos: Array[Dictionary] = []
var _manchas: Array[Dictionary] = []
var _seta_esq_poly: PackedVector2Array = PackedVector2Array()
var _seta_dir_poly: PackedVector2Array = PackedVector2Array()
var _centro_ajuda_esq: Vector2 = Vector2.ZERO
var _centro_ajuda_dir: Vector2 = Vector2.ZERO
var _fita_pts: PackedVector2Array = PackedVector2Array()


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	_montar_camadas()
	_atualizar_geometria()


func _notification(oque: int) -> void:
	if oque == NOTIFICATION_RESIZED:
		if not size.is_equal_approx(_ultimo_tamanho):
			_atualizar_geometria()


func camada_conteudo() -> Control:
	return _conteudo


func garantir_geometria() -> void:
	if not size.is_equal_approx(_ultimo_tamanho):
		_atualizar_geometria()


func retangulo_pagina_esquerda() -> Rect2:
	garantir_geometria()
	return _rect_pag_esq


func retangulo_pagina_direita() -> Rect2:
	garantir_geometria()
	return _rect_pag_dir


func retangulo_borda_esquerda() -> Rect2:
	garantir_geometria()
	return _rect_borda_esq


func retangulo_borda_direita() -> Rect2:
	garantir_geometria()
	return _rect_borda_dir


func esta_virando() -> bool:
	return _virando


func progresso_virada() -> float:
	if not _virando:
		return 0.0
	return clampf(_tempo_virada / DURACAO_VIRADA, 0.0, 1.0)


func definir_dupla(idx: int) -> void:
	indice_atual = clampi(idx, 0, total_duplas - 1)
	_virando = false
	_tempo_virada = 0.0
	_metade_trocada = false
	if _folha_virando != null:
		_folha_virando.visible = false
	_aplicar_sementes(indice_atual)
	_reconstruir_manchas_e_pilhas()
	if _capa != null:
		_capa.queue_redraw()
	if _ornamentos != null:
		_ornamentos.queue_redraw()
	if _guias != null:
		_guias.queue_redraw()


func iniciar_virada(direcao: int, para_indice: int) -> void:
	var destino: int = clampi(para_indice, 0, total_duplas - 1)
	if _virando:
		concluir_virada_agora()
	_direcao_virada = 1 if direcao >= 0 else -1
	_indice_destino = destino
	_virando = true
	_tempo_virada = 0.0
	_metade_trocada = false
	if _mat_virando != null:
		_mat_virando.set_shader_parameter(&"semente", float(indice_atual * 2 + 1))
		_mat_virando.set_shader_parameter(&"direcao", float(_direcao_virada))
		_mat_virando.set_shader_parameter(&"progresso", 0.0)
	if _folha_virando != null:
		_folha_virando.visible = true
	if _guias != null:
		_guias.queue_redraw()


func concluir_virada_agora() -> void:
	if not _virando:
		return
	var precisa_trocar: bool = not _metade_trocada
	var destino: int = _indice_destino
	_virando = false
	_tempo_virada = 0.0
	_metade_trocada = false
	indice_atual = destino
	if _folha_virando != null:
		_folha_virando.visible = false
	if precisa_trocar:
		_aplicar_sementes(indice_atual)
		_reconstruir_manchas_e_pilhas()
		if _capa != null:
			_capa.queue_redraw()
		if _ornamentos != null:
			_ornamentos.queue_redraw()
		virada_concluida.emit(indice_atual)
	if _guias != null:
		_guias.queue_redraw()


func cancelar_virada() -> void:
	if not _virando:
		return
	_virando = false
	_tempo_virada = 0.0
	_metade_trocada = false
	if _folha_virando != null:
		_folha_virando.visible = false
	if _guias != null:
		_guias.queue_redraw()


func definir_destaque_bordas(hover_esq: bool, hover_dir: bool, ajuda_dir: int, pulso_ajuda: float) -> void:
	var mudou: bool = (_hover_esq != hover_esq) or (_hover_dir != hover_dir) or (_ajuda_dir != ajuda_dir)
	_hover_esq = hover_esq
	_hover_dir = hover_dir
	_ajuda_dir = ajuda_dir
	_pulso_ajuda = pulso_ajuda
	if _guias != null and (mudou or ajuda_dir != 0):
		_guias.queue_redraw()


func atualizar(delta: float, pulso_vela: float) -> void:
	_pulso_vela = pulso_vela
	_tempo_fita += delta

	if _mat_esq != null:
		_mat_esq.set_shader_parameter(&"pulso_vela", pulso_vela)
	if _mat_dir != null:
		_mat_dir.set_shader_parameter(&"pulso_vela", pulso_vela)

	if _virando:
		_tempo_virada += delta
		var bruto: float = clampf(_tempo_virada / DURACAO_VIRADA, 0.0, 1.0)
		var suave: float = _suavizar_cubico(bruto)
		if _mat_virando != null:
			_mat_virando.set_shader_parameter(&"pulso_vela", pulso_vela)
			_mat_virando.set_shader_parameter(&"progresso", suave)

		if bruto >= 0.48 and not _metade_trocada:
			_metade_trocada = true
			indice_atual = _indice_destino
			_aplicar_sementes(indice_atual)
			_reconstruir_manchas_e_pilhas()
			if _capa != null:
				_capa.queue_redraw()
			if _ornamentos != null:
				_ornamentos.queue_redraw()
			virada_concluida.emit(indice_atual)

		if bruto >= 1.0:
			_virando = false
			_tempo_virada = 0.0
			_metade_trocada = false
			if _folha_virando != null:
				_folha_virando.visible = false
			if _guias != null:
				_guias.queue_redraw()


func _montar_camadas() -> void:
	_capa = Control.new()
	_capa.name = "CapaCouro"
	_capa.set_anchors_preset(Control.PRESET_FULL_RECT)
	_capa.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_capa.draw.connect(_desenhar_capa)
	add_child(_capa)

	_mat_esq = ShaderMaterial.new()
	_mat_esq.shader = SHADER_PAGINA
	_mat_esq.set_shader_parameter(&"modo_virada", 0.0)
	_mat_esq.set_shader_parameter(&"lado_lombada", 1.0)

	_folha_esq = ColorRect.new()
	_folha_esq.name = "FolhaEsquerda"
	_folha_esq.color = Color.WHITE
	_folha_esq.material = _mat_esq
	_folha_esq.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_folha_esq)

	_mat_dir = ShaderMaterial.new()
	_mat_dir.shader = SHADER_PAGINA
	_mat_dir.set_shader_parameter(&"modo_virada", 0.0)
	_mat_dir.set_shader_parameter(&"lado_lombada", -1.0)

	_folha_dir = ColorRect.new()
	_folha_dir.name = "FolhaDireita"
	_folha_dir.color = Color.WHITE
	_folha_dir.material = _mat_dir
	_folha_dir.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_folha_dir)

	_ornamentos = Control.new()
	_ornamentos.name = "ArabescosManchas"
	_ornamentos.set_anchors_preset(Control.PRESET_FULL_RECT)
	_ornamentos.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_ornamentos.draw.connect(_desenhar_ornamentos)
	add_child(_ornamentos)

	_conteudo = Control.new()
	_conteudo.name = "ConteudoPaginas"
	_conteudo.set_anchors_preset(Control.PRESET_FULL_RECT)
	_conteudo.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_conteudo)

	_mat_virando = ShaderMaterial.new()
	_mat_virando.shader = SHADER_PAGINA
	_mat_virando.set_shader_parameter(&"modo_virada", 1.0)
	_mat_virando.set_shader_parameter(&"lado_lombada", 0.0)

	_folha_virando = ColorRect.new()
	_folha_virando.name = "FolhaVirando"
	_folha_virando.color = Color.WHITE
	_folha_virando.material = _mat_virando
	_folha_virando.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_folha_virando.visible = false
	add_child(_folha_virando)

	_guias = Control.new()
	_guias.name = "GuiasBordas"
	_guias.set_anchors_preset(Control.PRESET_FULL_RECT)
	_guias.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_guias.draw.connect(_desenhar_guias)
	add_child(_guias)

	_aplicar_sementes(indice_atual)


func _aplicar_sementes(idx: int) -> void:
	if _mat_esq != null:
		_mat_esq.set_shader_parameter(&"semente", float(idx * 3 + 1))
	if _mat_dir != null:
		_mat_dir.set_shader_parameter(&"semente", float(idx * 3 + 2))


func _atualizar_geometria() -> void:
	_ultimo_tamanho = size
	if size.x < 20.0 or size.y < 20.0:
		return

	var mx: float = size.x * 0.042
	var my: float = size.y * 0.046
	_area_folhas = Rect2(Vector2(mx, my), Vector2(size.x - mx * 2.0, size.y - my * 2.0))
	var meia_l: float = _area_folhas.size.x * 0.5
	_rect_pag_esq = Rect2(_area_folhas.position, Vector2(meia_l, _area_folhas.size.y))
	_rect_pag_dir = Rect2(Vector2(_area_folhas.position.x + meia_l, _area_folhas.position.y), Vector2(meia_l, _area_folhas.size.y))

	var larg_borda: float = size.x * 0.11
	_rect_borda_esq = Rect2(Vector2(0.0, _area_folhas.position.y), Vector2(larg_borda, _area_folhas.size.y))
	_rect_borda_dir = Rect2(Vector2(size.x - larg_borda, _area_folhas.position.y), Vector2(larg_borda, _area_folhas.size.y))

	if _folha_esq != null:
		_folha_esq.position = _rect_pag_esq.position
		_folha_esq.size = _rect_pag_esq.size
	if _folha_dir != null:
		_folha_dir.position = _rect_pag_dir.position
		_folha_dir.size = _rect_pag_dir.size
	if _folha_virando != null:
		var folga_y: float = size.y * 0.03
		_folha_virando.position = Vector2(_area_folhas.position.x, _area_folhas.position.y - folga_y)
		_folha_virando.size = Vector2(_area_folhas.size.x, _area_folhas.size.y + folga_y * 2.0)

	_reconstruir_capa_e_arabescos()
	_reconstruir_manchas_e_pilhas()
	if _capa != null:
		_capa.queue_redraw()
	if _ornamentos != null:
		_ornamentos.queue_redraw()
	if _guias != null:
		_guias.queue_redraw()


func _reconstruir_capa_e_arabescos() -> void:
	_capa_polys.clear()
	_capa_linhas.clear()
	_capa_rebites.clear()
	_arabescos.clear()

	var w: float = size.x
	var h: float = size.y
	var s: float = minf(w / 1272.0, h / 852.0)

	# 1. Sombra funda do livro sobre a mesa
	_capa_polys.append({
		"pontos": _ret_arredondado(Rect2(14.0 * s, 20.0 * s, w + 12.0 * s, h + 14.0 * s), 20.0 * s),
		"cor": Color(0.02, 0.01, 0.005, 0.42),
	})
	_capa_polys.append({
		"pontos": _ret_arredondado(Rect2(7.0 * s, 10.0 * s, w + 5.0 * s, h + 6.0 * s), 18.0 * s),
		"cor": Color(0.03, 0.015, 0.008, 0.50),
	})

	# 2. Capa de couro gasto (camada escura + couro principal + luz quente + lombada saliente)
	_capa_polys.append({
		"pontos": _ret_arredondado(Rect2(0.0, 0.0, w, h), 16.0 * s),
		"cor": Color(0.16, 0.075, 0.042),
	})
	_capa_polys.append({
		"pontos": _ret_arredondado(Rect2(5.0 * s, 5.0 * s, w - 10.0 * s, h - 10.0 * s), 13.0 * s),
		"cor": Color(0.25, 0.125, 0.068),
	})
	# Brilho de couro gasto no canto superior esquerdo
	_capa_polys.append({
		"pontos": PackedVector2Array([
			Vector2(10.0 * s, 10.0 * s),
			Vector2(w * 0.52, 10.0 * s),
			Vector2(w * 0.35, h * 0.24),
			Vector2(10.0 * s, h * 0.45),
		]),
		"cor": Color(0.42, 0.24, 0.12, 0.26),
	})

	# Costura dourada/ocre discreta na borda da capa
	var r_cost: Rect2 = Rect2(14.0 * s, 14.0 * s, w - 28.0 * s, h - 28.0 * s)
	var borda_cost: PackedVector2Array = _ret_arredondado(r_cost, 10.0 * s)
	borda_cost.append(borda_cost[0])
	_capa_linhas.append({
		"pontos": borda_cost,
		"cor": Color(0.55, 0.36, 0.18, 0.45),
		"largura": maxf(1.5, 2.0 * s),
	})

	# Lombada externa saliente no topo e na base
	var cx: float = w * 0.5
	var lomb_w: float = 34.0 * s
	_capa_polys.append({
		"pontos": PackedVector2Array([
			Vector2(cx - lomb_w, -4.0 * s),
			Vector2(cx + lomb_w, -4.0 * s),
			Vector2(cx + lomb_w * 0.72, 22.0 * s),
			Vector2(cx - lomb_w * 0.72, 22.0 * s),
		]),
		"cor": Color(0.18, 0.085, 0.045),
	})
	_capa_polys.append({
		"pontos": PackedVector2Array([
			Vector2(cx - lomb_w * 0.72, h - 22.0 * s),
			Vector2(cx + lomb_w * 0.72, h - 22.0 * s),
			Vector2(cx + lomb_w, h + 5.0 * s),
			Vector2(cx - lomb_w, h + 5.0 * s),
		]),
		"cor": Color(0.18, 0.085, 0.045),
	})

	# 3. Quatro cantos de latao gasto com volume e rebites
	var c_tam: float = 82.0 * s
	var c_rec: float = 28.0 * s
	_adicionar_canto_latao(Vector2(0.0, 0.0), Vector2(1.0, 1.0), c_tam, c_rec, s)
	_adicionar_canto_latao(Vector2(w, 0.0), Vector2(-1.0, 1.0), c_tam, c_rec, s)
	_adicionar_canto_latao(Vector2(0.0, h), Vector2(1.0, -1.0), c_tam, c_rec, s)
	_adicionar_canto_latao(Vector2(w, h), Vector2(-1.0, -1.0), c_tam, c_rec, s)

	# 4. Fita marca-pagina vermelha saindo por baixo da lombada
	_fita_pts = PackedVector2Array([
		Vector2(cx - 11.0 * s, h - 18.0 * s),
		Vector2(cx + 11.0 * s, h - 18.0 * s),
		Vector2(cx + 14.0 * s, h + 44.0 * s),
		Vector2(cx + 2.0 * s, h + 30.0 * s),
		Vector2(cx - 12.0 * s, h + 46.0 * s),
	])

	# 5. Margens com arabescos simples desenhados a mao nas duas paginas
	_adicionar_arabescos_pagina(_rect_pag_esq, true, s)
	_adicionar_arabescos_pagina(_rect_pag_dir, false, s)

	# 6. Setas discretas e centros da luz de ajuda nas bordas
	var seta_h: float = 34.0 * s
	var seta_w: float = 22.0 * s
	var mid_y: float = _area_folhas.position.y + _area_folhas.size.y * 0.5
	var esq_x: float = _area_folhas.position.x + 28.0 * s
	var dir_x: float = _area_folhas.end.x - 28.0 * s

	_centro_ajuda_esq = Vector2(esq_x + 4.0 * s, mid_y)
	_centro_ajuda_dir = Vector2(dir_x - 4.0 * s, mid_y)

	_seta_esq_poly = PackedVector2Array([
		Vector2(esq_x - seta_w * 0.5, mid_y),
		Vector2(esq_x + seta_w * 0.5, mid_y - seta_h * 0.5),
		Vector2(esq_x + seta_w * 0.22, mid_y),
		Vector2(esq_x + seta_w * 0.5, mid_y + seta_h * 0.5),
	])
	_seta_dir_poly = PackedVector2Array([
		Vector2(dir_x + seta_w * 0.5, mid_y),
		Vector2(dir_x - seta_w * 0.5, mid_y - seta_h * 0.5),
		Vector2(dir_x - seta_w * 0.22, mid_y),
		Vector2(dir_x - seta_w * 0.5, mid_y + seta_h * 0.5),
	])


func _adicionar_canto_latao(origem: Vector2, sinal: Vector2, tam: float, rec: float, s: float) -> void:
	var p0: Vector2 = origem + Vector2(2.0 * s * sinal.x, 2.0 * s * sinal.y)
	var p1: Vector2 = origem + Vector2(tam * sinal.x, 2.0 * s * sinal.y)
	var p2: Vector2 = origem + Vector2(tam * sinal.x, rec * sinal.y)
	var p3: Vector2 = origem + Vector2(rec * sinal.x, rec * sinal.y)
	var p4: Vector2 = origem + Vector2(rec * sinal.x, tam * sinal.y)
	var p5: Vector2 = origem + Vector2(2.0 * s * sinal.x, tam * sinal.y)

	# Sombra do latao no couro
	var sh: Vector2 = Vector2(3.0 * s, 4.0 * s)
	_capa_polys.append({
		"pontos": PackedVector2Array([p0 + sh, p1 + sh, p2 + sh, p3 + sh, p4 + sh, p5 + sh]),
		"cor": Color(0.05, 0.02, 0.01, 0.48),
	})
	# Base latao envelhecido
	_capa_polys.append({
		"pontos": PackedVector2Array([p0, p1, p2, p3, p4, p5]),
		"cor": Color(0.66, 0.49, 0.19),
	})
	# Brilho metalico
	var p_m1: Vector2 = origem + Vector2(tam * 0.84 * sinal.x, 8.0 * s * sinal.y)
	var p_m2: Vector2 = origem + Vector2(rec * 0.85 * sinal.x, rec * 0.85 * sinal.y)
	var p_m3: Vector2 = origem + Vector2(8.0 * s * sinal.x, tam * 0.84 * sinal.y)
	_capa_polys.append({
		"pontos": PackedVector2Array([p0 + Vector2(5.0 * s * sinal.x, 5.0 * s * sinal.y), p_m1, p_m2, p_m3]),
		"cor": Color(0.90, 0.74, 0.36, 0.68),
	})
	# Contorno do latao
	_capa_linhas.append({
		"pontos": PackedVector2Array([p0, p1, p2, p3, p4, p5, p0]),
		"cor": Color(0.28, 0.18, 0.06, 0.85),
		"largura": maxf(1.2, 1.8 * s),
	})
	# 3 rebites por canto
	var r: float = maxf(2.2, 3.6 * s)
	_capa_rebites.append({"pos": origem + Vector2(15.0 * s * sinal.x, 15.0 * s * sinal.y), "raio": r})
	_capa_rebites.append({"pos": origem + Vector2((tam - 14.0 * s) * sinal.x, 14.0 * s * sinal.y), "raio": r * 0.85})
	_capa_rebites.append({"pos": origem + Vector2(14.0 * s * sinal.x, (tam - 14.0 * s) * sinal.y), "raio": r * 0.85})


func _adicionar_arabescos_pagina(r: Rect2, esquerda: bool, s: float) -> void:
	var pad_ext: float = 28.0 * s
	var pad_lomb: float = 34.0 * s
	var x0: float = r.position.x + (pad_ext if esquerda else pad_lomb)
	var x1: float = r.end.x - (pad_lomb if esquerda else pad_ext)
	var y0: float = r.position.y + 28.0 * s
	var y1: float = r.end.y - 28.0 * s

	var cor_moldura: Color = Color(0.38, 0.25, 0.14, 0.50)
	var cor_fina: Color = Color(0.46, 0.31, 0.17, 0.34)
	var l_ext: float = maxf(1.3, 2.0 * s)
	var l_int: float = maxf(1.0, 1.3 * s)

	# Moldura dupla simples
	_arabescos.append({
		"pontos": PackedVector2Array([
			Vector2(x0, y0), Vector2(x1, y0), Vector2(x1, y1), Vector2(x0, y1), Vector2(x0, y0),
		]),
		"cor": cor_moldura,
		"largura": l_ext,
	})
	var ins: float = 7.0 * s
	_arabescos.append({
		"pontos": PackedVector2Array([
			Vector2(x0 + ins, y0 + ins), Vector2(x1 - ins, y0 + ins),
			Vector2(x1 - ins, y1 - ins), Vector2(x0 + ins, y1 - ins),
			Vector2(x0 + ins, y0 + ins),
		]),
		"cor": cor_fina,
		"largura": l_int,
	})

	# Arabescos simples nos 4 cantos da pagina (espiral/folha estilizada)
	_arabesco_canto(Vector2(x0 + ins, y0 + ins), Vector2(1.0, 1.0), 34.0 * s, cor_moldura, l_ext)
	_arabesco_canto(Vector2(x1 - ins, y0 + ins), Vector2(-1.0, 1.0), 34.0 * s, cor_moldura, l_ext)
	_arabesco_canto(Vector2(x0 + ins, y1 - ins), Vector2(1.0, -1.0), 34.0 * s, cor_moldura, l_ext)
	_arabesco_canto(Vector2(x1 - ins, y1 - ins), Vector2(-1.0, -1.0), 34.0 * s, cor_moldura, l_ext)

	# Pequeno losango ornamental no centro da margem superior
	var mx: float = (x0 + x1) * 0.5
	var d: float = 9.0 * s
	_arabescos.append({
		"pontos": PackedVector2Array([
			Vector2(mx - d * 2.2, y0),
			Vector2(mx - d, y0 - d * 0.55),
			Vector2(mx, y0 - d),
			Vector2(mx + d, y0 - d * 0.55),
			Vector2(mx + d * 2.2, y0),
			Vector2(mx + d, y0 + d * 0.55),
			Vector2(mx, y0 + d),
			Vector2(mx - d, y0 + d * 0.55),
			Vector2(mx - d * 2.2, y0),
		]),
		"cor": cor_moldura,
		"largura": l_int,
	})


func _arabesco_canto(canto: Vector2, dir: Vector2, tam: float, cor: Color, larg: float) -> void:
	# Curva em S simples formando um arabesco classico de canto de livro antigo
	var pts1: PackedVector2Array = PackedVector2Array()
	var pts2: PackedVector2Array = PackedVector2Array()
	for i: int in 9:
		var t: float = float(i) / 8.0
		var ang: float = t * PI * 1.15
		var rx: float = tam * (0.10 + 0.85 * t)
		var ry: float = tam * (0.18 * sin(ang) + 0.08 * t)
		pts1.append(canto + Vector2(rx * dir.x, ry * dir.y))
		pts2.append(canto + Vector2(ry * dir.x, rx * dir.y))
	_arabescos.append({"pontos": pts1, "cor": cor, "largura": larg})
	_arabescos.append({"pontos": pts2, "cor": cor, "largura": larg})
	# Pequena folha diagonal no canto
	_arabescos.append({
		"pontos": PackedVector2Array([
			canto + Vector2(4.0 * dir.x, 4.0 * dir.y),
			canto + Vector2(tam * 0.42 * dir.x, tam * 0.16 * dir.y),
			canto + Vector2(tam * 0.48 * dir.x, tam * 0.48 * dir.y),
			canto + Vector2(tam * 0.16 * dir.x, tam * 0.42 * dir.y),
			canto + Vector2(4.0 * dir.x, 4.0 * dir.y),
		]),
		"cor": cor,
		"largura": larg * 0.85,
	})


func _reconstruir_manchas_e_pilhas() -> void:
	_manchas.clear()
	if _area_folhas.size.x < 10.0:
		return
	var s: float = minf(size.x / 1272.0, size.y / 852.0)
	var sem: int = (indice_atual + 1) * 431

	# 4 pequenas manchas de tinta de pena (pingos sutis nas margens, sem atrapalhar o texto)
	var ancoras: Array[Vector2] = [
		Vector2(_rect_pag_esq.position.x + 56.0 * s, _rect_pag_esq.position.y + 72.0 * s),
		Vector2(_rect_pag_esq.end.x - 68.0 * s, _rect_pag_esq.end.y - 84.0 * s),
		Vector2(_rect_pag_dir.end.x - 62.0 * s, _rect_pag_dir.position.y + 68.0 * s),
		Vector2(_rect_pag_dir.position.x + 58.0 * s, _rect_pag_dir.end.y - 76.0 * s),
	]
	for i: int in ancoras.size():
		var ox: float = _ruido(sem + i * 19) * 26.0 * s
		var oy: float = _ruido(sem + i * 31 + 7) * 22.0 * s
		var centro: Vector2 = ancoras[i] + Vector2(ox, oy)
		var r_base: float = (5.0 + absf(_ruido(sem + i * 47)) * 7.5) * s
		var cor_tinta: Color = Color(0.24, 0.14, 0.08, 0.22 + absf(_ruido(sem + i * 53)) * 0.14)
		_manchas.append({
			"pontos": _mancha_poligono(centro, r_base, sem + i * 71),
			"cor": cor_tinta,
		})
		# Respingo minusculo ao lado
		var p_got: Vector2 = centro + Vector2(r_base * 1.6 * signf(_ruido(sem + i * 11)), r_base * 0.9)
		_manchas.append({
			"pontos": _mancha_poligono(p_got, r_base * 0.34, sem + i * 83),
			"cor": Color(cor_tinta.r, cor_tinta.g, cor_tinta.b, cor_tinta.a * 0.85),
		})


func _desenhar_capa() -> void:
	for i: int in _capa_polys.size():
		var item: Dictionary = _capa_polys[i]
		_capa.draw_colored_polygon(item["pontos"] as PackedVector2Array, item["cor"] as Color)

	for i: int in _capa_linhas.size():
		var item: Dictionary = _capa_linhas[i]
		_capa.draw_polyline(item["pontos"] as PackedVector2Array, item["cor"] as Color, float(item["largura"]), true)

	for i: int in _capa_rebites.size():
		var item: Dictionary = _capa_rebites[i]
		var pos: Vector2 = item["pos"] as Vector2
		var r: float = float(item["raio"])
		_capa.draw_circle(pos + Vector2(1.0, 1.4), r, Color(0.22, 0.13, 0.04, 0.78))
		_capa.draw_circle(pos, r * 0.85, Color(0.92, 0.78, 0.42, 0.95))

	# Fita marca-pagina vermelha sob a lombada
	if _fita_pts.size() >= 3:
		_capa.draw_colored_polygon(_fita_pts, Color(0.58, 0.12, 0.11, 0.95))
		_capa.draw_polyline(_fita_pts, Color(0.32, 0.05, 0.05, 0.85), 1.5, true)

	# Pilhas laterais de folhas (espessura visual muda conforme a pagina atual)
	var s: float = minf(size.x / 1272.0, size.y / 852.0)
	var esp_esq: int = 2 + indice_atual * 2
	var esp_dir: int = 2 + (total_duplas - 1 - indice_atual) * 2
	var passo: float = 2.6 * s
	for k: int in esp_esq:
		var dx: float = float(k + 1) * passo
		var cor_p: Color = Color(0.82 - 0.03 * float(k % 2), 0.73 - 0.03 * float(k % 2), 0.56, 0.95)
		_capa.draw_rect(Rect2(_area_folhas.position.x - dx, _area_folhas.position.y + 3.0 * s, passo * 0.85, _area_folhas.size.y - 6.0 * s), cor_p)
	for k: int in esp_dir:
		var dx: float = float(k) * passo
		var cor_p: Color = Color(0.80 - 0.03 * float(k % 2), 0.71 - 0.03 * float(k % 2), 0.54, 0.95)
		_capa.draw_rect(Rect2(_area_folhas.end.x + dx, _area_folhas.position.y + 3.0 * s, passo * 0.85, _area_folhas.size.y - 6.0 * s), cor_p)


func _desenhar_ornamentos() -> void:
	for i: int in _arabescos.size():
		var item: Dictionary = _arabescos[i]
		_ornamentos.draw_polyline(item["pontos"] as PackedVector2Array, item["cor"] as Color, float(item["largura"]), true)

	for i: int in _manchas.size():
		var item: Dictionary = _manchas[i]
		_ornamentos.draw_colored_polygon(item["pontos"] as PackedVector2Array, item["cor"] as Color)

	# Vinco central da lombada com linha fina e sombra
	var cx: float = _area_folhas.position.x + _area_folhas.size.x * 0.5
	var y0: float = _area_folhas.position.y
	var y1: float = _area_folhas.end.y
	var s: float = minf(size.x / 1272.0, size.y / 852.0)
	_ornamentos.draw_rect(Rect2(cx - 8.0 * s, y0, 16.0 * s, y1 - y0), Color(0.14, 0.08, 0.03, 0.16))
	_ornamentos.draw_line(Vector2(cx, y0), Vector2(cx, y1), Color(0.18, 0.10, 0.05, 0.55), maxf(1.5, 2.2 * s), true)


func _desenhar_guias() -> void:
	var s: float = minf(size.x / 1272.0, size.y / 852.0)
	var pode_esq: bool = indice_atual > 0
	var pode_dir: bool = indice_atual < total_duplas - 1

	# Luz suave dourada apos 3 erros apontando o sentido certo de virar
	if _ajuda_dir == -1 and pode_esq:
		_desenhar_halo_ajuda(_centro_ajuda_esq, s)
	elif _ajuda_dir == 1 and pode_dir:
		_desenhar_halo_ajuda(_centro_ajuda_dir, s)

	# Seta discreta na borda esquerda
	if pode_esq and _seta_esq_poly.size() >= 3:
		var destaque_e: bool = _hover_esq or (_ajuda_dir == -1)
		var cor_e: Color = Color(0.98, 0.80, 0.32, 0.96) if _ajuda_dir == -1 else (Color(0.45, 0.25, 0.10, 0.85) if destaque_e else Color(0.45, 0.28, 0.14, 0.36))
		_guias.draw_colored_polygon(_seta_esq_poly, cor_e)
		_guias.draw_polyline(_seta_esq_poly, Color(0.22, 0.12, 0.05, 0.65), maxf(1.2, 1.6 * s), true)

	# Seta discreta na borda direita
	if pode_dir and _seta_dir_poly.size() >= 3:
		var destaque_d: bool = _hover_dir or (_ajuda_dir == 1)
		var cor_d: Color = Color(0.98, 0.80, 0.32, 0.96) if _ajuda_dir == 1 else (Color(0.45, 0.25, 0.10, 0.85) if destaque_d else Color(0.45, 0.28, 0.14, 0.36))
		_guias.draw_colored_polygon(_seta_dir_poly, cor_d)
		_guias.draw_polyline(_seta_dir_poly, Color(0.22, 0.12, 0.05, 0.65), maxf(1.2, 1.6 * s), true)


func _desenhar_halo_ajuda(centro: Vector2, s: float) -> void:
	var pulso: float = 0.72 + 0.28 * sin(_pulso_ajuda * 3.6)
	_guias.draw_circle(centro, 74.0 * s * (0.92 + 0.12 * pulso), Color(1.0, 0.84, 0.35, 0.18 * pulso))
	_guias.draw_circle(centro, 48.0 * s * (0.94 + 0.08 * pulso), Color(1.0, 0.88, 0.48, 0.30 * pulso))
	_guias.draw_circle(centro, 28.0 * s, Color(1.0, 0.95, 0.72, 0.46 * pulso))


func _ret_arredondado(r: Rect2, raio: float) -> PackedVector2Array:
	var pts: PackedVector2Array = PackedVector2Array()
	var rr: float = minf(raio, minf(r.size.x, r.size.y) * 0.45)
	var cantos: Array[Vector2] = [
		Vector2(r.end.x - rr, r.position.y + rr),
		Vector2(r.end.x - rr, r.end.y - rr),
		Vector2(r.position.x + rr, r.end.y - rr),
		Vector2(r.position.x + rr, r.position.y + rr),
	]
	var angs: Array[float] = [-PI * 0.5, 0.0, PI * 0.5, PI]
	for c: int in 4:
		var base_a: float = angs[c]
		for k: int in 4:
			var a: float = base_a + (PI * 0.5) * float(k) / 3.0
			pts.append(cantos[c] + Vector2(cos(a) * rr, sin(a) * rr))
	return pts


func _mancha_poligono(centro: Vector2, raio: float, semente: int) -> PackedVector2Array:
	var pts: PackedVector2Array = PackedVector2Array()
	for i: int in 10:
		var ang: float = TAU * float(i) / 10.0
		var r: float = raio * (0.82 + 0.34 * absf(_ruido(semente + i * 13)))
		pts.append(centro + Vector2(cos(ang) * r, sin(ang) * r))
	return pts


func _suavizar_cubico(t: float) -> float:
	if t < 0.5:
		return 4.0 * t * t * t
	var u: float = -2.0 * t + 2.0
	return 1.0 - (u * u * u) * 0.5


func _ruido(s: int) -> float:
	var v: float = sin(float(s) * 12.9898 + 78.233) * 43758.5453
	return (v - floorf(v)) * 2.0 - 1.0
