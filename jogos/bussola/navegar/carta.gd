class_name Carta
extends CanvasLayer

## Carta nautica de pergaminho antigo nas maos do jogador.
## Abre em 0,5 s sobre a parte de baixo da tela deixando o mar visivel por cima.
## Enquadra as ilhas em ~80% da area util (raio >= 46 px a 1080p), nomes >= 34 px
## sem sobreposicao, rodape 28 px, rosa dos ventos grande, brasao indice 3 com
## sol atras da torre negra, faca riscada, ondas a tinta, baleia/monstro marinho
## e trilha tracejada saindo da vila. Nunca mostra a posicao do barco.

signal abriu
signal fechou
signal efeito(nome: StringName)

const _SH_CARTA: Shader = preload("res://navegar/carta.gdshader")

const TEMPO_ABRIR: float = 0.5
const TEMPO_FECHAR: float = 0.42
const MAX_MARCAS: int = 5
static var ZOOM_ESCALAS: PackedFloat32Array = PackedFloat32Array([1.0, 1.75, 2.55])

const APARELHO_TECLADO: int = 0
const APARELHO_XBOX: int = 1
const APARELHO_PS: int = 2
const APARELHO_TOQUE: int = 3

# Escudo do brasao (proporcoes exatas de ref/pistas.gd e ref/brasao.gd)
const ESCUDO_BASE: Array = [
	Vector2(-0.80, -1.00),
	Vector2(0.80, -1.00),
	Vector2(0.80, 0.10),
	Vector2(0.52, 0.70),
	Vector2(0.00, 1.15),
	Vector2(-0.52, 0.70),
	Vector2(-0.80, 0.10),
]

const ESCALA_CAMPO: float = 0.094 / 0.108
const SOL_CENTRO_Y: float = -0.022 / 0.108
const SOL_BASE_R: float = 0.030 / 0.108
const SOL_PONTA_X: float = 0.062 / 0.108
const SOL_PONTA_Y: float = 0.055 / 0.108

@export var ilhas: Array = []:
	set(valor):
		ilhas = valor
		_mapa_sujo = true
		if _tela_mapa != null:
			_tela_mapa.queue_redraw()

var aberta: bool = false
var marcas: Array[Vector2] = []
var nivel_zoom: int = 0
var aparelho_atual: int = APARELHO_TECLADO
var luz_lanterna: float = 1.0

var _destino_mundo: Vector2 = Vector2.ZERO
var _tem_destino: bool = false

var _progresso: float = 0.0
var _zoom_visual: float = 1.0
var _pan_atual: Vector2 = Vector2.ZERO
var _cursor_mundo: Vector2 = Vector2.ZERO
var _cursor_inicializado: bool = false
var _tempo: float = 0.0
var _aviso_cheio: float = 0.0

# Conversao mundo <-> mapa base (preenche ~80% da area util)
var _mundo_min: Vector2 = Vector2(-220.0, -220.0)
var _mundo_max: Vector2 = Vector2(220.0, 220.0)
var _escala_x: float = 1.0
var _escala_y: float = 1.0
var _escala_r: float = 1.0
var _origem_mapa: Vector2 = Vector2.ZERO
var _escala_res: float = 1.0

# Controle de borda de entrada (teclas ja premidas ao abrir nao contam)
var _agir_antes: bool = false
var _zoom_mais_antes: bool = false
var _zoom_menos_antes: bool = false
var _zoom_ciclo_antes: bool = false
var _rb_antes: bool = false
var _lb_antes: bool = false

# Nos da interface (criados uma unica vez em _ready)
var _raiz: Control = null
var _caixa_carta: Control = null
var _fundo_papel: ColorRect = null
var _mat_papel: ShaderMaterial = null
var _recorte_mapa: Control = null
var _tela_mapa: Control = null
var _tela_marcas: Control = null
var _barra_rotulos: Label = null
var _ultimo_tam_tela: Vector2 = Vector2.ZERO

# Geometria pre-calculada do mapa em ordem exata de pintura (zero alocacao em _draw)
var _mapa_sujo: bool = true
var _poly_pts: Array[PackedVector2Array] = []
var _poly_cor: Array[Color] = []
var _traco_pts: Array[PackedVector2Array] = []
var _traco_cor: Array[Color] = []
var _traco_larg: Array[float] = []
var _rot_pos: Array[Vector2] = []
var _rot_txt: Array[String] = []
var _rot_tam: Array[int] = []
var _rot_cor: Array[Color] = []
var _rot_rects: Array[Rect2] = []
var _rot_ilhas_rects: Array[Rect2] = []
var _ilhas_centros: Array[Vector2] = []
var _ilhas_raios: Array[float] = []

# Buffer reutilizavel para desenhar cruzes de carvao sem alocar arrays por quadro
var _seg_tmp: PackedVector2Array = PackedVector2Array([Vector2.ZERO, Vector2.ZERO])


func _ready() -> void:
	layer = 12
	_montar_ui()
	_atualizar_layout(true)
	_atualizar_rotulos()
	if _raiz != null:
		_raiz.visible = aberta or _progresso > 0.001


func abrir() -> void:
	if aberta:
		return
	aberta = true
	if _raiz != null:
		_raiz.visible = true
	_sincronizar_botoes_atuais()
	_atualizar_rotulos()
	if not _cursor_inicializado:
		_cursor_mundo = (_mundo_min + _mundo_max) * 0.5
		_cursor_inicializado = true
	abriu.emit()
	efeito.emit(&"papel_abrir")


func fechar() -> void:
	if not aberta:
		return
	aberta = false
	fechou.emit()
	efeito.emit(&"papel_fechar")


func alternar() -> void:
	if aberta:
		fechar()
	else:
		abrir()


func definir_destino(pos_3d: Vector3) -> void:
	_destino_mundo = Vector2(pos_3d.x, pos_3d.z)
	_tem_destino = true
	_mapa_sujo = true
	if _tela_mapa != null:
		_tela_mapa.queue_redraw()


func definir_luz_lanterna(valor: float) -> void:
	luz_lanterna = clampf(valor, 0.0, 1.0)


func definir_aparelho(tipo_aparelho: int) -> void:
	var lim: int = clampi(tipo_aparelho, APARELHO_TECLADO, APARELHO_TOQUE)
	if aparelho_atual != lim:
		aparelho_atual = lim
		_atualizar_rotulos()


func definir_zoom(nivel: int) -> void:
	var novo: int = clampi(nivel, 0, ZOOM_ESCALAS.size() - 1)
	if novo != nivel_zoom:
		nivel_zoom = novo
		efeito.emit(&"lupa")
		_atualizar_rotulos()
		if _tela_marcas != null:
			_tela_marcas.queue_redraw()


func ciclo_zoom() -> void:
	definir_zoom((nivel_zoom + 1) % ZOOM_ESCALAS.size())


func definir_cursor_mundo(pos_mundo: Vector2) -> void:
	_cursor_mundo = Vector2(
		clampf(pos_mundo.x, _mundo_min.x, _mundo_max.x),
		clampf(pos_mundo.y, _mundo_min.y, _mundo_max.y)
	)
	_cursor_inicializado = true
	if _tela_marcas != null:
		_tela_marcas.queue_redraw()


func marcar(pos_mundo: Vector2) -> bool:
	if marcas.size() >= MAX_MARCAS:
		_aviso_cheio = 0.65
		efeito.emit(&"carvao_cheio")
		if _tela_marcas != null:
			_tela_marcas.queue_redraw()
		return false
	marcas.append(pos_mundo)
	_mapa_sujo = true
	efeito.emit(&"carvao_marcar")
	if _tela_mapa != null:
		_tela_mapa.queue_redraw()
	if _tela_marcas != null:
		_tela_marcas.queue_redraw()
	return true


func apagar_marca(indice: int) -> bool:
	if indice < 0 or indice >= marcas.size():
		return false
	marcas.remove_at(indice)
	_mapa_sujo = true
	efeito.emit(&"carvao_apagar")
	if _tela_mapa != null:
		_tela_mapa.queue_redraw()
	if _tela_marcas != null:
		_tela_marcas.queue_redraw()
	return true


func apagar_marca_proxima(pos_mundo: Vector2, raio_mundo: float = -1.0) -> bool:
	var raio: float = raio_mundo
	if raio <= 0.0:
		raio = 32.0 / maxf(_escala_r * _zoom_visual, 0.01)
	var melhor_i: int = -1
	var melhor_d2: float = raio * raio
	for i: int in marcas.size():
		var d2: float = marcas[i].distance_squared_to(pos_mundo)
		if d2 <= melhor_d2:
			melhor_d2 = d2
			melhor_i = i
	if melhor_i >= 0:
		return apagar_marca(melhor_i)
	return false


func alternar_marca_no_cursor() -> bool:
	if apagar_marca_proxima(_cursor_mundo):
		return true
	return marcar(_cursor_mundo)


func limpar_marcas() -> void:
	marcas.clear()
	_mapa_sujo = true
	if _tela_mapa != null:
		_tela_mapa.queue_redraw()
	if _tela_marcas != null:
		_tela_marcas.queue_redraw()


func estado() -> Dictionary:
	var lista: Array = []
	for m: Vector2 in marcas:
		lista.append([m.x, m.y])
	return {
		"marcas": lista,
		"zoom": nivel_zoom,
	}


func repor(d: Dictionary) -> void:
	marcas.clear()
	if d.has("marcas") and d["marcas"] is Array:
		var origem_lista: Array = d["marcas"] as Array
		for item: Variant in origem_lista:
			if marcas.size() >= MAX_MARCAS:
				break
			if item is Vector2:
				marcas.append(item as Vector2)
			elif item is Array:
				var par: Array = item as Array
				if par.size() >= 2:
					marcas.append(Vector2(float(par[0]), float(par[1])))
			elif item is Dictionary:
				var pd: Dictionary = item as Dictionary
				marcas.append(Vector2(float(pd.get("x", 0.0)), float(pd.get("y", 0.0))))
	if d.has("zoom"):
		nivel_zoom = clampi(int(d["zoom"]), 0, ZOOM_ESCALAS.size() - 1)
		_zoom_visual = ZOOM_ESCALAS[nivel_zoom]
	_mapa_sujo = true
	if _tela_mapa != null:
		_tela_mapa.queue_redraw()
	if _tela_marcas != null:
		_tela_marcas.queue_redraw()
	_atualizar_rotulos()


func progresso_abertura() -> float:
	return _progresso


## Metodos de inspecao usados nos testes automaticos (forca reconstrucao se necessario)
func retangulos_nomes() -> Array[Rect2]:
	_atualizar_layout(false)
	if _mapa_sujo:
		_reconstruir_geometria()
	return _rot_ilhas_rects.duplicate()


func menor_raio_ilha_px() -> float:
	_atualizar_layout(false)
	if _mapa_sujo:
		_reconstruir_geometria()
	var menor: float = 9999.0
	for r: float in _ilhas_raios:
		menor = minf(menor, r)
	return menor if _ilhas_raios.size() > 0 else 0.0


func _input(evento: InputEvent) -> void:
	if evento is InputEventKey:
		var ek: InputEventKey = evento as InputEventKey
		if ek.pressed and not ek.echo:
			definir_aparelho(APARELHO_TECLADO)
	elif evento is InputEventMouseButton:
		var em: InputEventMouseButton = evento as InputEventMouseButton
		if em.pressed:
			definir_aparelho(APARELHO_TECLADO)
	elif evento is InputEventJoypadButton:
		var ej: InputEventJoypadButton = evento as InputEventJoypadButton
		if ej.pressed:
			definir_aparelho(_detectar_tipo_controle(ej.device))
	elif evento is InputEventJoypadMotion:
		var emj: InputEventJoypadMotion = evento as InputEventJoypadMotion
		if absf(emj.axis_value) > 0.38:
			definir_aparelho(_detectar_tipo_controle(emj.device))
	elif evento is InputEventScreenTouch:
		var et: InputEventScreenTouch = evento as InputEventScreenTouch
		if et.pressed:
			definir_aparelho(APARELHO_TOQUE)

	if not aberta or _progresso < 0.65:
		return

	if evento is InputEventMouseMotion and _tela_mapa != null:
		var mm: InputEventMouseMotion = evento as InputEventMouseMotion
		var ret: Rect2 = _tela_mapa.get_global_rect()
		if ret.has_point(mm.position):
			var p_local: Vector2 = mm.position - ret.position
			_cursor_mundo = _tela_para_mundo(p_local)
			_cursor_inicializado = true
			if _tela_marcas != null:
				_tela_marcas.queue_redraw()
	elif evento is InputEventMouseButton and _tela_mapa != null:
		var mb: InputEventMouseButton = evento as InputEventMouseButton
		if mb.pressed:
			var ret: Rect2 = _tela_mapa.get_global_rect()
			if ret.has_point(mb.position):
				var p_local: Vector2 = mb.position - ret.position
				_cursor_mundo = _tela_para_mundo(p_local)
				_cursor_inicializado = true
				if mb.button_index == MOUSE_BUTTON_LEFT:
					alternar_marca_no_cursor()
				elif mb.button_index == MOUSE_BUTTON_RIGHT:
					apagar_marca_proxima(_cursor_mundo)
				elif mb.button_index == MOUSE_BUTTON_WHEEL_UP:
					definir_zoom(nivel_zoom + 1)
				elif mb.button_index == MOUSE_BUTTON_WHEEL_DOWN:
					definir_zoom(nivel_zoom - 1)


func _process(delta: float) -> void:
	passo(delta)


func passo(delta: float) -> void:
	var dt: float = clampf(delta, 0.0, 0.25)
	_tempo += dt

	if _aviso_cheio > 0.0:
		_aviso_cheio = maxf(0.0, _aviso_cheio - dt)

	var alvo: float = 1.0 if aberta else 0.0
	var vel: float = (1.0 / TEMPO_ABRIR) if aberta else (1.0 / TEMPO_FECHAR)
	_progresso = move_toward(_progresso, alvo, vel * dt)

	if _raiz != null:
		var vis: bool = aberta or _progresso > 0.001
		if _raiz.visible != vis:
			_raiz.visible = vis
		if not vis:
			return

	_atualizar_layout(false)
	_processar_entradas(dt)

	var alvo_z: float = ZOOM_ESCALAS[nivel_zoom]
	_zoom_visual = lerpf(_zoom_visual, alvo_z, 1.0 - exp(-11.0 * dt))
	if absf(_zoom_visual - alvo_z) < 0.002:
		_zoom_visual = alvo_z

	_atualizar_pan()
	_atualizar_visual_desdobra()

	if _tela_mapa != null:
		_tela_mapa.queue_redraw()
	if _tela_marcas != null:
		_tela_marcas.queue_redraw()


func _processar_entradas(dt: float) -> void:
	if not aberta:
		return

	var mov_c: Vector2 = Vector2.ZERO
	if InputMap.has_action(&"camera_esquerda") and InputMap.has_action(&"camera_direita"):
		mov_c.x = Input.get_axis(&"camera_esquerda", &"camera_direita")
	if InputMap.has_action(&"camera_cima") and InputMap.has_action(&"camera_baixo"):
		mov_c.y = Input.get_axis(&"camera_cima", &"camera_baixo")
	if mov_c.length_squared() > 0.02:
		var tam_mundo: Vector2 = _mundo_max - _mundo_min
		var vel_m: float = maxf(tam_mundo.x, tam_mundo.y) * 0.42 / maxf(_zoom_visual, 1.0)
		_cursor_mundo += mov_c * vel_m * dt
		_cursor_mundo.x = clampf(_cursor_mundo.x, _mundo_min.x, _mundo_max.x)
		_cursor_mundo.y = clampf(_cursor_mundo.y, _mundo_min.y, _mundo_max.y)
		_cursor_inicializado = true

	var agir_agora: bool = InputMap.has_action(&"agir") and Input.is_action_pressed(&"agir")
	if agir_agora and not _agir_antes and _progresso > 0.55:
		alternar_marca_no_cursor()
	_agir_antes = agir_agora

	var z_mais: bool = Input.is_key_pressed(KEY_EQUAL) or Input.is_key_pressed(KEY_KP_ADD)
	if z_mais and not _zoom_mais_antes:
		definir_zoom(nivel_zoom + 1)
	_zoom_mais_antes = z_mais

	var z_menos: bool = Input.is_key_pressed(KEY_MINUS) or Input.is_key_pressed(KEY_KP_SUBTRACT)
	if z_menos and not _zoom_menos_antes:
		definir_zoom(nivel_zoom - 1)
	_zoom_menos_antes = z_menos

	var z_ciclo: bool = Input.is_key_pressed(KEY_Z) or (InputMap.has_action(&"camera_centralizar") and Input.is_action_pressed(&"camera_centralizar"))
	if z_ciclo and not _zoom_ciclo_antes:
		ciclo_zoom()
	_zoom_ciclo_antes = z_ciclo

	var rb: bool = _algum_controle_botao(JOY_BUTTON_RIGHT_SHOULDER)
	if rb and not _rb_antes:
		definir_zoom(nivel_zoom + 1)
	_rb_antes = rb

	var lb: bool = _algum_controle_botao(JOY_BUTTON_LEFT_SHOULDER)
	if lb and not _lb_antes:
		definir_zoom(nivel_zoom - 1)
	_lb_antes = lb


func _sincronizar_botoes_atuais() -> void:
	_agir_antes = InputMap.has_action(&"agir") and Input.is_action_pressed(&"agir")
	_zoom_mais_antes = Input.is_key_pressed(KEY_EQUAL) or Input.is_key_pressed(KEY_KP_ADD)
	_zoom_menos_antes = Input.is_key_pressed(KEY_MINUS) or Input.is_key_pressed(KEY_KP_SUBTRACT)
	_zoom_ciclo_antes = Input.is_key_pressed(KEY_Z) or (InputMap.has_action(&"camera_centralizar") and Input.is_action_pressed(&"camera_centralizar"))
	_rb_antes = _algum_controle_botao(JOY_BUTTON_RIGHT_SHOULDER)
	_lb_antes = _algum_controle_botao(JOY_BUTTON_LEFT_SHOULDER)


func _algum_controle_botao(btn: JoyButton) -> bool:
	for dev: int in Input.get_connected_joypads():
		if Input.is_joy_button_pressed(dev, btn):
			return true
	return false


func _detectar_tipo_controle(dev: int) -> int:
	var nome: String = Input.get_joy_name(dev).to_lower()
	if "ps3" in nome or "ps4" in nome or "ps5" in nome or "playstation" in nome or "dualsense" in nome or "dualshock" in nome or "sony" in nome:
		return APARELHO_PS
	return APARELHO_XBOX


# ==============================================================================
# Montagem da interface e animacao fisica das dobras
# ==============================================================================

func _montar_ui() -> void:
	_raiz = Control.new()
	_raiz.name = "RaizCarta"
	_raiz.set_anchors_preset(Control.PRESET_FULL_RECT)
	_raiz.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_raiz)

	_caixa_carta = Control.new()
	_caixa_carta.name = "CaixaCarta"
	_caixa_carta.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_raiz.add_child(_caixa_carta)

	_mat_papel = ShaderMaterial.new()
	_mat_papel.shader = _SH_CARTA
	_mat_papel.set_shader_parameter(&"semente", 3.0)
	_mat_papel.set_shader_parameter(&"progresso", 0.0)
	_mat_papel.set_shader_parameter(&"luz_lanterna", 1.0)

	_fundo_papel = ColorRect.new()
	_fundo_papel.name = "Pergaminho"
	_fundo_papel.set_anchors_preset(Control.PRESET_FULL_RECT)
	_fundo_papel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_fundo_papel.material = _mat_papel
	_caixa_carta.add_child(_fundo_papel)

	_recorte_mapa = Control.new()
	_recorte_mapa.name = "RecorteMapa"
	_recorte_mapa.clip_contents = true
	_recorte_mapa.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_caixa_carta.add_child(_recorte_mapa)

	_tela_mapa = Control.new()
	_tela_mapa.name = "DesenhoMapa"
	_tela_mapa.set_anchors_preset(Control.PRESET_FULL_RECT)
	_tela_mapa.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_tela_mapa.draw.connect(_desenhar_mapa)
	_recorte_mapa.add_child(_tela_mapa)

	_tela_marcas = Control.new()
	_tela_marcas.name = "CamadaMarcas"
	_tela_marcas.set_anchors_preset(Control.PRESET_FULL_RECT)
	_tela_marcas.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_tela_marcas.draw.connect(_desenhar_marcas)
	_recorte_mapa.add_child(_tela_marcas)

	_barra_rotulos = Label.new()
	_barra_rotulos.name = "RotulosCarta"
	_barra_rotulos.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_barra_rotulos.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_barra_rotulos.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_barra_rotulos.add_theme_color_override(&"font_color", Color(0.20, 0.12, 0.06, 0.96))
	_barra_rotulos.add_theme_color_override(&"font_outline_color", Color(0.97, 0.90, 0.74, 0.85))
	_barra_rotulos.add_theme_constant_override(&"outline_size", 4)
	_caixa_carta.add_child(_barra_rotulos)


func _atualizar_layout(forcar: bool) -> void:
	if _caixa_carta == null:
		return
	var vp: Viewport = get_viewport()
	var tam: Vector2 = vp.get_visible_rect().size if vp != null else Vector2(1920.0, 1080.0)
	if tam.x < 10.0 or tam.y < 10.0:
		return
	if not forcar and tam.is_equal_approx(_ultimo_tam_tela):
		return
	_ultimo_tam_tela = tam
	_escala_res = tam.y / 1080.0

	# Ocupa a parte inferior da tela deixando ~37% de mar e barco visiveis por cima
	var larg: float = minf(tam.x * 0.79, tam.y * 1.42)
	var alt: float = tam.y * 0.615
	var pos_x: float = (tam.x - larg) * 0.5
	var pos_y_aberta: float = tam.y - alt - tam.y * 0.018

	_caixa_carta.size = Vector2(larg, alt)
	_caixa_carta.position = Vector2(pos_x, pos_y_aberta)

	var marg_x: float = larg * 0.042
	var marg_top: float = alt * 0.058
	var marg_base: float = alt * 0.115
	_recorte_mapa.position = Vector2(marg_x, marg_top)
	_recorte_mapa.size = Vector2(larg - marg_x * 2.0, alt - marg_top - marg_base)
	_tela_mapa.position = Vector2.ZERO
	_tela_mapa.size = _recorte_mapa.size
	_tela_marcas.position = Vector2.ZERO
	_tela_marcas.size = _recorte_mapa.size

	# Rodape com 28 px a 1080p (proporcional em 720p)
	var tam_rodape: int = maxi(16, int(round(28.0 * _escala_res)))
	_barra_rotulos.add_theme_font_size_override(&"font_size", tam_rodape)
	_barra_rotulos.position = Vector2(marg_x, alt - marg_base + alt * 0.006)
	_barra_rotulos.size = Vector2(larg - marg_x * 2.0, marg_base * 0.88)

	_mapa_sujo = true


func _atualizar_visual_desdobra() -> void:
	if _caixa_carta == null or _mat_papel == null:
		return
	var vp: Viewport = get_viewport()
	var tam: Vector2 = vp.get_visible_rect().size if vp != null else Vector2(1920.0, 1080.0)
	var alt: float = _caixa_carta.size.y
	var pos_y_aberta: float = tam.y - alt - tam.y * 0.018

	var inv: float = 1.0 - _progresso
	var t_subida: float = 1.0 - inv * inv * inv
	var desloc_y: float = (1.0 - t_subida) * (alt * 0.92)
	_caixa_carta.position.y = pos_y_aberta + desloc_y

	var pulso: float = sin(_tempo * 13.5) * 0.55 + sin(_tempo * 21.7) * 0.45
	_mat_papel.set_shader_parameter(&"progresso", _progresso)
	_mat_papel.set_shader_parameter(&"luz_lanterna", luz_lanterna)
	_mat_papel.set_shader_parameter(&"pulso_chama", pulso)

	var abrir_abas: float = smoothstep(0.18, 0.98, _progresso)
	var meia_larg: float = lerpf(0.25, 0.50, abrir_abas)
	var larg: float = _caixa_carta.size.x
	var marg_x: float = larg * 0.042
	var marg_top: float = alt * 0.058
	var marg_base: float = alt * 0.115

	var x_esq: float = maxf(marg_x, larg * (0.50 - meia_larg) + larg * 0.022)
	var x_dir: float = minf(larg - marg_x, larg * (0.50 + meia_larg) - larg * 0.022)
	_recorte_mapa.position = Vector2(x_esq, marg_top)
	_recorte_mapa.size = Vector2(maxf(4.0, x_dir - x_esq), maxf(4.0, alt - marg_top - marg_base))

	var offset_interno: float = marg_x - x_esq
	var larg_total_mapa: float = maxf(4.0, larg - marg_x * 2.0)
	var alt_total_mapa: float = maxf(4.0, alt - marg_top - marg_base)
	_tela_mapa.position = Vector2(offset_interno, 0.0)
	_tela_mapa.size = Vector2(larg_total_mapa, alt_total_mapa)
	_tela_marcas.position = Vector2(offset_interno, 0.0)
	_tela_marcas.size = Vector2(larg_total_mapa, alt_total_mapa)

	var alfa_tinta: float = smoothstep(0.10, 0.45, _progresso)
	var tom_tinta: Color = Color(0.84, 0.88, 0.96, alfa_tinta).lerp(Color(1.0, 0.97, 0.92, alfa_tinta), luz_lanterna)
	_tela_mapa.modulate = tom_tinta
	_tela_marcas.modulate = tom_tinta
	_barra_rotulos.modulate = Color(1.0, 1.0, 1.0, smoothstep(0.60, 0.95, _progresso))


func _atualizar_rotulos() -> void:
	if _barra_rotulos == null:
		return
	var txt_lupa: String = "Aproximar" if nivel_zoom < 2 else "Ver tudo"
	match aparelho_atual:
		APARELHO_XBOX:
			_barra_rotulos.text = "[Y] Guardar   •   [X] Marcar / Apagar   •   [RB / LB] %s" % txt_lupa
		APARELHO_PS:
			_barra_rotulos.text = "[△] Guardar   •   [□] Marcar / Apagar   •   [R1 / L1] %s" % txt_lupa
		APARELHO_TOQUE:
			_barra_rotulos.text = "Toque no mapa para marcar ou apagar   •   Belisque para aproximar"
		_:
			_barra_rotulos.text = "[M] Guardar   •   [E / Clique] Marcar ou apagar   •   [R / Roda] %s" % txt_lupa


# ==============================================================================
# Enquadramento: conjunto das ilhas ocupa ~80% da area util do mapa
# ==============================================================================

func _calcular_enquadramento(r_int: Rect2) -> void:
	var min_c: Vector2 = Vector2(INF, INF)
	var max_c: Vector2 = Vector2(-INF, -INF)

	for item: Variant in ilhas:
		if item is Dictionary:
			var d: Dictionary = item as Dictionary
			var p: Vector2 = d.get("pos", Vector2.ZERO) as Vector2
			min_c.x = minf(min_c.x, p.x)
			min_c.y = minf(min_c.y, p.y)
			max_c.x = maxf(max_c.x, p.x)
			max_c.y = maxf(max_c.y, p.y)

	if _tem_destino:
		min_c.x = minf(min_c.x, _destino_mundo.x)
		min_c.y = minf(min_c.y, _destino_mundo.y)
		max_c.x = maxf(max_c.x, _destino_mundo.x)
		max_c.y = maxf(max_c.y, _destino_mundo.y)

	if not is_finite(min_c.x):
		min_c = Vector2(-140.0, -100.0)
		max_c = Vector2(140.0, 100.0)

	var span_x: float = maxf(max_c.x - min_c.x, 40.0)
	var span_y: float = maxf(max_c.y - min_c.y, 40.0)

	# Area util de ~80% da folha para o arquipelago
	var util_x: float = r_int.size.x * 0.78
	var util_y: float = r_int.size.y * 0.72
	_escala_x = util_x / span_x
	_escala_y = util_y / span_y
	_escala_r = sqrt(_escala_x * _escala_y)

	var centro_mundo: Vector2 = (min_c + max_c) * 0.5
	var centro_alvo: Vector2 = r_int.get_center()
	_origem_mapa = centro_alvo - Vector2(centro_mundo.x * _escala_x, centro_mundo.y * _escala_y)

	_mundo_min = min_c - Vector2(span_x * 0.25, span_y * 0.25)
	_mundo_max = max_c + Vector2(span_x * 0.25, span_y * 0.25)


func _mundo_para_base(p_mundo: Vector2) -> Vector2:
	return _origem_mapa + Vector2(p_mundo.x * _escala_x, p_mundo.y * _escala_y)


func _atualizar_pan() -> void:
	if _tela_mapa == null:
		return
	var tam: Vector2 = _tela_mapa.size
	if _zoom_visual <= 1.005:
		_pan_atual = Vector2.ZERO
		return
	var foco_base: Vector2 = _mundo_para_base(_cursor_mundo)
	var centro: Vector2 = tam * 0.5
	var desloc: Vector2 = centro - foco_base * _zoom_visual
	var min_x: float = tam.x * (1.0 - _zoom_visual)
	var min_y: float = tam.y * (1.0 - _zoom_visual)
	_pan_atual = Vector2(clampf(desloc.x, min_x, 0.0), clampf(desloc.y, min_y, 0.0))


func _base_para_tela(p_base: Vector2) -> Vector2:
	return _pan_atual + p_base * _zoom_visual


func _tela_para_mundo(p_tela: Vector2) -> Vector2:
	var p_base: Vector2 = (p_tela - _pan_atual) / maxf(_zoom_visual, 0.01)
	var d: Vector2 = p_base - _origem_mapa
	return Vector2(d.x / maxf(_escala_x, 0.0001), d.y / maxf(_escala_y, 0.0001))


# ==============================================================================
# Desenho a mao (toda geometria pre-calculada em ordem exata de camadas)
# ==============================================================================

func _desenhar_mapa() -> void:
	if _tela_mapa == null:
		return
	if _mapa_sujo:
		_reconstruir_geometria()

	_tela_mapa.draw_set_transform(_pan_atual, 0.0, Vector2(_zoom_visual, _zoom_visual))

	for i: int in _poly_pts.size():
		_tela_mapa.draw_colored_polygon(_poly_pts[i], _poly_cor[i])

	for i: int in _traco_pts.size():
		_tela_mapa.draw_polyline(_traco_pts[i], _traco_cor[i], _traco_larg[i], true)

	var fonte: Font = ThemeDB.fallback_font
	if fonte != null:
		for i: int in _rot_txt.size():
			var tam_f: int = _rot_tam[i]
			var txt: String = _rot_txt[i]
			var pos: Vector2 = _rot_pos[i]
			# Halo claro de pergaminho atras do texto para leitura imediata por criancas
			var halo: Color = Color(0.96, 0.89, 0.72, 0.86)
			_tela_mapa.draw_string(fonte, pos + Vector2(-1.5, 0.0), txt, HORIZONTAL_ALIGNMENT_LEFT, -1, tam_f, halo)
			_tela_mapa.draw_string(fonte, pos + Vector2(1.5, 0.0), txt, HORIZONTAL_ALIGNMENT_LEFT, -1, tam_f, halo)
			_tela_mapa.draw_string(fonte, pos + Vector2(0.0, -1.5), txt, HORIZONTAL_ALIGNMENT_LEFT, -1, tam_f, halo)
			_tela_mapa.draw_string(fonte, pos + Vector2(0.0, 1.5), txt, HORIZONTAL_ALIGNMENT_LEFT, -1, tam_f, halo)
			_tela_mapa.draw_string(fonte, pos, txt, HORIZONTAL_ALIGNMENT_LEFT, -1, tam_f, _rot_cor[i])

	_tela_mapa.draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)


func _desenhar_marcas() -> void:
	if _tela_marcas == null or _tela_mapa == null:
		return
	var tam: Vector2 = _tela_marcas.size
	var cor_carvao: Color = Color(0.13, 0.10, 0.08, 0.94)
	var cor_esfuma: Color = Color(0.24, 0.18, 0.13, 0.24)
	var raio_x: float = clampf(22.0 * _escala_res * sqrt(_zoom_visual), 12.0, 32.0)

	# 1. Cruzes a carvao marcadas pelo jogador (ate 5)
	for i: int in marcas.size():
		var p: Vector2 = _base_para_tela(_mundo_para_base(marcas[i]))
		if p.x < -36.0 or p.x > tam.x + 36.0 or p.y < -36.0 or p.y > tam.y + 36.0:
			continue
		var sem: int = 901 + i * 73
		_tela_marcas.draw_circle(p, raio_x * 0.80, cor_esfuma)
		for k: int in 2:
			var j1: Vector2 = Vector2(_ruido_det(sem + k * 7) * 2.4, _ruido_det(sem + k * 11) * 2.4)
			var j2: Vector2 = Vector2(_ruido_det(sem + k * 13) * 2.4, _ruido_det(sem + k * 17) * 2.4)
			var larg_t: float = (5.0 if k == 0 else 2.6) * maxf(0.75, _escala_res)
			var col_t: Color = cor_carvao if k == 0 else Color(0.20, 0.16, 0.12, 0.68)
			_seg_tmp[0] = p + Vector2(-raio_x, -raio_x * 0.92) + j1
			_seg_tmp[1] = p + Vector2(raio_x, raio_x * 0.92) + j2
			_tela_marcas.draw_polyline(_seg_tmp, col_t, larg_t, true)
			_seg_tmp[0] = p + Vector2(raio_x * 0.96, -raio_x) - j2
			_seg_tmp[1] = p + Vector2(-raio_x * 0.96, raio_x) + j1
			_tela_marcas.draw_polyline(_seg_tmp, col_t, larg_t, true)

	# 2. Ponteiro do carvao
	if aberta and _progresso > 0.65 and _cursor_inicializado:
		var pc: Vector2 = _base_para_tela(_mundo_para_base(_cursor_mundo))
		var sobre_marca: bool = _tem_marca_perto(_cursor_mundo)
		var cor_ponteiro: Color = Color(0.70, 0.16, 0.12, 0.92) if sobre_marca else Color(0.18, 0.14, 0.10, 0.88)
		var r_cur: float = (13.0 + sin(_tempo * 5.0) * 1.4) * maxf(0.75, _escala_res)
		_tela_marcas.draw_arc(pc, r_cur, 0.0, TAU, 20, cor_ponteiro, 2.2, true)
		_tela_marcas.draw_circle(pc, 3.0, cor_ponteiro)

	# 3. Indicador de carvoes (5 bolinhas no canto inferior direito, longe da rosa e ilhas) e lupa
	var passo_b: float = 24.0 * maxf(0.75, _escala_res)
	var px_ini: float = tam.x - 148.0 * maxf(0.75, _escala_res)
	var py_base: float = tam.y - 26.0 * maxf(0.75, _escala_res)
	for i: int in (MAX_MARCAS if nivel_zoom == 0 else 0):
		var cx: float = px_ini + float(i) * passo_b
		var usada: bool = i < marcas.size()
		var cor_c: Color = Color(0.16, 0.13, 0.11, 0.94) if usada else Color(0.45, 0.34, 0.22, 0.35)
		if _aviso_cheio > 0.0 and usada:
			cor_c = Color(0.72, 0.18, 0.14, 0.95)
		var r_b: float = (6.8 if usada else 5.0) * maxf(0.75, _escala_res)
		_tela_marcas.draw_circle(Vector2(cx, py_base), r_b, cor_c)
		_tela_marcas.draw_arc(Vector2(cx, py_base), 7.6 * maxf(0.75, _escala_res), 0.0, TAU, 14, Color(0.26, 0.18, 0.10, 0.72), 1.5, true)


func _tem_marca_perto(pos_mundo: Vector2) -> bool:
	var raio: float = 32.0 / maxf(_escala_r * _zoom_visual, 0.01)
	var r2: float = raio * raio
	for m: Vector2 in marcas:
		if m.distance_squared_to(pos_mundo) <= r2:
			return true
	return false


func _reconstruir_geometria() -> void:
	_mapa_sujo = false
	_poly_pts.clear()
	_poly_cor.clear()
	_traco_pts.clear()
	_traco_cor.clear()
	_traco_larg.clear()
	_rot_pos.clear()
	_rot_txt.clear()
	_rot_tam.clear()
	_rot_cor.clear()
	_rot_rects.clear()
	_rot_ilhas_rects.clear()
	_ilhas_centros.clear()
	_ilhas_raios.clear()

	if _tela_mapa == null:
		return
	var tam: Vector2 = _tela_mapa.size
	if tam.x < 24.0 or tam.y < 24.0:
		return

	var pad: float = 8.0 * maxf(0.75, _escala_res)
	var r_ext: Rect2 = Rect2(pad, pad, tam.x - pad * 2.0, tam.y - pad * 2.0)
	var borda_g: float = 8.0 * maxf(0.75, _escala_res)
	var r_int: Rect2 = Rect2(pad + borda_g, pad + borda_g, tam.x - (pad + borda_g) * 2.0, tam.y - (pad + borda_g) * 2.0)

	_calcular_enquadramento(r_int)
	if not _cursor_inicializado:
		_cursor_mundo = (_mundo_min + _mundo_max) * 0.5
		_cursor_inicializado = true

	var cor_tinta: Color = Color(0.24, 0.14, 0.08, 0.90)
	var cor_onda: Color = Color(0.32, 0.22, 0.13, 0.44)
	var cor_rumo: Color = Color(0.36, 0.25, 0.14, 0.17)

	# 1. Moldura cartografica dupla com ornamentos de canto (estilo ref/livro-aprovado.png)
	_construir_moldura_ornamentada(r_ext, r_int, cor_tinta)

	# 2. Calcula centros e raios das ilhas primeiro (raio minimo >= 46 px em 1080p)
	var idx_destino: int = _encontrar_indice_destino()
	var idx_vila: int = _encontrar_indice_vila()
	var min_raio_px: float = 47.0 * _escala_res
	var max_raio_px: float = 76.0 * _escala_res

	var obstaculos: Array[Rect2] = []
	# Reserva canto inferior direito (carvoes)
	obstaculos.append(Rect2(tam.x - 175.0 * _escala_res, tam.y - 68.0 * _escala_res, 175.0 * _escala_res, 68.0 * _escala_res))

	for i: int in ilhas.size():
		if not (ilhas[i] is Dictionary):
			_ilhas_centros.append(Vector2.ZERO)
			_ilhas_raios.append(min_raio_px)
			continue
		var d: Dictionary = ilhas[i] as Dictionary
		var p_m: Vector2 = d.get("pos", Vector2.ZERO) as Vector2
		var r_m: float = maxf(6.0, float(d.get("raio", 18.0)))
		var centro: Vector2 = _mundo_para_base(p_m)
		var r_px: float = clampf(r_m * _escala_r * 0.95, min_raio_px, max_raio_px)
		if i == idx_destino:
			r_px = maxf(r_px, 58.0 * _escala_res)
		_ilhas_centros.append(centro)
		_ilhas_raios.append(r_px)
		obstaculos.append(Rect2(centro - Vector2.ONE * (r_px * 1.06), Vector2.ONE * (r_px * 2.12)))

	# Rosa dos ventos com o dobro do tamanho (~100 px de raio em 1080p), no canto mais livre de ilhas
	var raio_rosa: float = clampf(minf(tam.x, tam.y) * 0.185, 58.0, 102.0)
	var centro_rosa: Vector2 = _melhor_canto_rosa(r_int, raio_rosa)
	obstaculos.append(Rect2(centro_rosa - Vector2.ONE * (raio_rosa * 1.32), Vector2.ONE * (raio_rosa * 2.64)))

	for i: int in 16:
		var ang: float = TAU * float(i) / 16.0
		var dir: Vector2 = Vector2(cos(ang), sin(ang))
		var p_ini: Vector2 = centro_rosa + dir * (raio_rosa * 1.04)
		var p_fim: Vector2 = _cortar_no_retangulo(centro_rosa, dir, r_int)
		if p_ini.distance_to(p_fim) > 12.0:
			_add_traco(PackedVector2Array([p_ini, p_fim]), cor_rumo, 1.1)

	# Registra cruzes de carvao como obstaculos para que nomes nunca caiam sobre elas
	var r_cruz_obs: float = 28.0 * _escala_res
	for m: Vector2 in marcas:
		var pm: Vector2 = _mundo_para_base(m)
		obstaculos.append(Rect2(pm - Vector2.ONE * r_cruz_obs, Vector2.ONE * (r_cruz_obs * 2.0)))

	# 3. Ondas a tinta maiores e expressivas + baleia/monstro marinho no mar aberto
	_construir_ondas_tinta(r_int, obstaculos, cor_onda)
	var pos_baleia: Vector2 = _encontrar_espaco_livre(r_int, Vector2(130.0, 76.0) * _escala_res, obstaculos)
	if pos_baleia != Vector2.ZERO:
		_construir_baleia(pos_baleia, clampf(54.0 * _escala_res, 32.0, 62.0))
		obstaculos.append(Rect2(pos_baleia - Vector2(68.0, 42.0) * _escala_res, Vector2(136.0, 84.0) * _escala_res))

	# 4. Linha tracejada vermelha-sepia saindo da vila rumo ao mar aberto (charme de mapa antigo)
	if idx_vila >= 0 and idx_vila < _ilhas_centros.size():
		_construir_trilha_vila(_ilhas_centros[idx_vila], _ilhas_raios[idx_vila], idx_destino)

	# 5. Camada de profundidades (aguadas e curvas batimetricas)
	for i: int in ilhas.size():
		if not (ilhas[i] is Dictionary):
			continue
		var d: Dictionary = ilhas[i] as Dictionary
		var p_m: Vector2 = d.get("pos", Vector2.ZERO) as Vector2
		var centro: Vector2 = _ilhas_centros[i]
		var r_px: float = _ilhas_raios[i]
		var sem: int = 1000 + i * 137 + int(absf(p_m.x * 3.0 + p_m.y * 5.0))

		var anel_raso: PackedVector2Array = _contorno_ilha(centro, r_px * 1.32, 26, sem + 1, 0.14)
		_add_poly(anel_raso, Color(0.42, 0.56, 0.50, 0.18))
		_add_contorno_tracejado(_contorno_ilha(centro, r_px * 1.18, 28, sem + 2, 0.14), Color(0.24, 0.32, 0.34, 0.38), 1.4, 2)
		_add_contorno_tracejado(_contorno_ilha(centro, r_px * 1.44, 30, sem + 3, 0.12), Color(0.30, 0.25, 0.18, 0.26), 1.2, 3)

	# 6. Ilhas, rochas e recifes desenhados a mao
	for i: int in ilhas.size():
		if not (ilhas[i] is Dictionary):
			continue
		var d: Dictionary = ilhas[i] as Dictionary
		var p_m: Vector2 = d.get("pos", Vector2.ZERO) as Vector2
		var tipo: StringName = StringName(str(d.get("tipo", "ilha")))
		var centro: Vector2 = _ilhas_centros[i]
		var r_px: float = _ilhas_raios[i]
		var sem: int = 1000 + i * 137 + int(absf(p_m.x * 3.0 + p_m.y * 5.0))
		var eh_rocha: bool = (tipo == &"rocha" or tipo == &"rochedo" or tipo == &"recife")
		var eh_destino: bool = (i == idx_destino)

		if eh_rocha:
			_construir_rocha(centro, r_px, sem, tipo == &"recife")
		else:
			_construir_ilha(centro, r_px, sem, tipo, eh_destino)

	# 7. Faca riscada e brasao indice 3 (sol POR TRAS da torre negra, 7 raios) no destino
	var pos_dest_px: Vector2 = Vector2.ZERO
	var raio_dest_px: float = 60.0 * _escala_res
	if idx_destino >= 0 and idx_destino < _ilhas_centros.size():
		pos_dest_px = _ilhas_centros[idx_destino]
		raio_dest_px = _ilhas_raios[idx_destino]
	elif _tem_destino:
		pos_dest_px = _mundo_para_base(_destino_mundo)

	if idx_destino >= 0 or _tem_destino:
		_construir_faca_riscada(pos_dest_px + Vector2(-raio_dest_px * 0.18, -raio_dest_px * 0.08), clampf(raio_dest_px * 0.88, 32.0, 56.0))
		var esc_b: float = clampf(46.0 * _escala_res, 26.0, 52.0)
		var lado_b: float = 1.0 if (pos_dest_px.x + raio_dest_px + esc_b * 1.9 < r_int.end.x) else -1.0
		var pos_brasao: Vector2 = pos_dest_px + Vector2(lado_b * (raio_dest_px + esc_b * 0.92), -raio_dest_px * 0.12)
		pos_brasao.x = clampf(pos_brasao.x, r_int.position.x + esc_b * 1.05, r_int.end.x - esc_b * 1.05)
		pos_brasao.y = clampf(pos_brasao.y, r_int.position.y + esc_b * 1.25, r_int.end.y - esc_b * 1.25)
		_construir_brasao_indice3(pos_brasao, esc_b)
		obstaculos.append(Rect2(pos_brasao - Vector2(esc_b * 0.95, esc_b * 1.15), Vector2(esc_b * 1.90, esc_b * 2.35)))

	# 8. Rosa dos ventos grande desenhada a mao
	_construir_rosa_dos_ventos(centro_rosa, raio_rosa)

	# 9. Nomes das ilhas (>= 34 px a 1080p) posicionados testando 4 posicoes sem sobreposicao
	_posicionar_todos_nomes(r_int, obstaculos, idx_destino)


func _encontrar_indice_destino() -> int:
	for i: int in ilhas.size():
		if ilhas[i] is Dictionary:
			var d: Dictionary = ilhas[i] as Dictionary
			var tipo: StringName = StringName(str(d.get("tipo", "")))
			if tipo == &"destino" or tipo == &"reino" or bool(d.get("destino", false)):
				return i
	if _tem_destino and ilhas.size() > 0:
		var melhor: int = -1
		var melhor_d2: float = INF
		for i: int in ilhas.size():
			if ilhas[i] is Dictionary:
				var d: Dictionary = ilhas[i] as Dictionary
				var p: Vector2 = d.get("pos", Vector2.ZERO) as Vector2
				var d2: float = p.distance_squared_to(_destino_mundo)
				if d2 < melhor_d2:
					melhor_d2 = d2
					melhor = i
		return melhor
	return -1


func _encontrar_indice_vila() -> int:
	for i: int in ilhas.size():
		if ilhas[i] is Dictionary:
			var d: Dictionary = ilhas[i] as Dictionary
			var tipo: StringName = StringName(str(d.get("tipo", "")))
			if tipo == &"vila" or tipo == &"porto":
				return i
	return -1


func _posicionar_todos_nomes(r_int: Rect2, obstaculos: Array[Rect2], idx_destino: int) -> void:
	var fonte: Font = ThemeDB.fallback_font
	var colocados: Array[Rect2] = []

	for i: int in ilhas.size():
		if not (ilhas[i] is Dictionary):
			continue
		var d: Dictionary = ilhas[i] as Dictionary
		var nome: String = str(d.get("nome", ""))
		if nome.is_empty():
			continue
		var eh_destino: bool = (i == idx_destino)
		var tam_f: int = maxi(18, int(round((36.0 if eh_destino else 34.0) * _escala_res)))
		var cor_n: Color = Color(0.45, 0.10, 0.07, 0.98) if eh_destino else Color(0.20, 0.12, 0.07, 0.96)

		var tam_txt: Vector2 = Vector2(float(nome.length()) * float(tam_f) * 0.54, float(tam_f) * 1.05)
		if fonte != null:
			tam_txt = fonte.get_string_size(nome, HORIZONTAL_ALIGNMENT_LEFT, -1, tam_f)
			tam_txt.y = maxf(tam_txt.y, float(tam_f) * 0.95)

		var centro: Vector2 = _ilhas_centros[i]
		var raio: float = _ilhas_raios[i]
		var folga: float = 10.0 * _escala_res

		# Testa 4 posicoes cardeais principais (Abaixo, Acima, Direita, Esquerda) + 4 diagonais de reserva
		var candidatos: Array[Vector2] = [
			Vector2(centro.x - tam_txt.x * 0.5, centro.y + raio + folga),
			Vector2(centro.x - tam_txt.x * 0.5, centro.y - raio - folga - tam_txt.y),
			Vector2(centro.x + raio + folga, centro.y - tam_txt.y * 0.5),
			Vector2(centro.x - raio - folga - tam_txt.x, centro.y - tam_txt.y * 0.5),
			Vector2(centro.x + raio * 0.65, centro.y + raio * 0.72),
			Vector2(centro.x - raio * 0.65 - tam_txt.x, centro.y + raio * 0.72),
			Vector2(centro.x + raio * 0.65, centro.y - raio * 0.72 - tam_txt.y),
			Vector2(centro.x - raio * 0.65 - tam_txt.x, centro.y - raio * 0.72 - tam_txt.y),
		]

		var melhor_rect: Rect2 = Rect2(candidatos[0], tam_txt)
		var menor_penal: float = INF
		var margem_b: float = 8.0 * _escala_res

		for c_idx: int in candidatos.size():
			var pos_tl: Vector2 = candidatos[c_idx]
			pos_tl.x = clampf(pos_tl.x, r_int.position.x + margem_b, r_int.end.x - margem_b - tam_txt.x)
			pos_tl.y = clampf(pos_tl.y, r_int.position.y + margem_b, r_int.end.y - margem_b - tam_txt.y)
			var cand_r: Rect2 = Rect2(pos_tl, tam_txt)
			var cand_exp: Rect2 = cand_r.grow(4.0 * _escala_res)

			var penal: float = float(c_idx) * 2.0
			# Penalidade altissima por tocar outro nome ja colocado
			for outro: Rect2 in colocados:
				var inter: Rect2 = cand_exp.intersection(outro.grow(4.0 * _escala_res))
				if inter.has_area():
					penal += 50000.0 + inter.get_area() * 20.0
			# Penalidade por tocar qualquer ilha, cruz, brasao ou rosa
			for obs_idx: int in obstaculos.size():
				var inter_o: Rect2 = cand_exp.intersection(obstaculos[obs_idx])
				if inter_o.has_area():
					penal += 8000.0 + inter_o.get_area() * 8.0

			if penal < menor_penal:
				menor_penal = penal
				melhor_rect = cand_r

		colocados.append(melhor_rect)
		_rot_ilhas_rects.append(melhor_rect)
		# Baseline de draw_string fica ~82% abaixo do topo do retangulo do texto
		var baseline: Vector2 = Vector2(melhor_rect.position.x, melhor_rect.position.y + tam_txt.y * 0.82)
		_add_rotulo_exato(baseline, nome, tam_f, cor_n, melhor_rect)


func _construir_moldura_ornamentada(r_ext: Rect2, r_int: Rect2, cor_tinta: Color) -> void:
	_add_retangulo_traco(r_ext, cor_tinta, 2.4)
	_add_retangulo_traco(r_int, cor_tinta, 1.4)

	# Faixas alternadas de graus na borda dupla
	var n_div_x: int = 14
	for i: int in n_div_x:
		var x1: float = lerpf(r_int.position.x, r_int.end.x, float(i) / float(n_div_x))
		var x2: float = lerpf(r_int.position.x, r_int.end.x, float(i + 1) / float(n_div_x))
		if i % 2 == 0:
			_add_poly(PackedVector2Array([
				Vector2(x1, r_ext.position.y + 1.0), Vector2(x2, r_ext.position.y + 1.0),
				Vector2(x2, r_int.position.y), Vector2(x1, r_int.position.y),
			]), Color(0.28, 0.17, 0.09, 0.48))
			_add_poly(PackedVector2Array([
				Vector2(x1, r_int.end.y), Vector2(x2, r_int.end.y),
				Vector2(x2, r_ext.end.y - 1.0), Vector2(x1, r_ext.end.y - 1.0),
			]), Color(0.28, 0.17, 0.09, 0.48))

	# Losangos ornamentais no meio de cada lado (como no livro de brasoes)
	var d_tam: float = 9.0 * _escala_res
	var meios: Array[Vector2] = [
		Vector2(r_int.get_center().x, r_int.position.y),
		Vector2(r_int.get_center().x, r_int.end.y),
		Vector2(r_int.position.x, r_int.get_center().y),
		Vector2(r_int.end.x, r_int.get_center().y),
	]
	for m: Vector2 in meios:
		var los: PackedVector2Array = PackedVector2Array([
			m + Vector2(0.0, -d_tam * 0.6),
			m + Vector2(d_tam, 0.0),
			m + Vector2(0.0, d_tam * 0.6),
			m + Vector2(-d_tam, 0.0),
		])
		_add_poly(los, Color(0.88, 0.72, 0.42, 0.85))
		_add_traco(_fechar(los), cor_tinta, 1.5)

	# Arabescos nos 4 cantos internos
	var c_len: float = 20.0 * _escala_res
	var cantos: Array = [
		[r_int.position, Vector2(1.0, 1.0)],
		[Vector2(r_int.end.x, r_int.position.y), Vector2(-1.0, 1.0)],
		[r_int.end, Vector2(-1.0, -1.0)],
		[Vector2(r_int.position.x, r_int.end.y), Vector2(1.0, -1.0)],
	]
	for c_var: Variant in cantos:
		var par: Array = c_var as Array
		var p: Vector2 = par[0] as Vector2
		var s: Vector2 = par[1] as Vector2
		_add_traco(PackedVector2Array([
			p + Vector2(s.x * c_len, s.y * 4.0),
			p + Vector2(s.x * c_len * 0.45, s.y * c_len * 0.45),
			p + Vector2(s.x * 4.0, s.y * c_len),
		]), Color(0.28, 0.16, 0.08, 0.72), 1.6)


func _construir_ondas_tinta(r_int: Rect2, obstaculos: Array[Rect2], cor_onda: Color) -> void:
	var cor_espuma: Color = Color(0.36, 0.28, 0.20, 0.24)
	for k: int in 24:
		var fx: float = 0.07 + 0.86 * (0.5 + 0.5 * _ruido_det(300 + k * 19))
		var fy: float = 0.09 + 0.82 * (0.5 + 0.5 * _ruido_det(500 + k * 23))
		var pw: Vector2 = Vector2(lerpf(r_int.position.x, r_int.end.x, fx), lerpf(r_int.position.y, r_int.end.y, fy))
		var r_check: Rect2 = Rect2(pw - Vector2(36.0, 16.0) * _escala_res, Vector2(72.0, 32.0) * _escala_res)
		var bateu: bool = false
		for obs: Rect2 in obstaculos:
			if r_check.intersects(obs):
				bateu = true
				break
		if bateu:
			continue

		var larg_o: float = (26.0 + 14.0 * absf(_ruido_det(700 + k * 7))) * _escala_res
		var alt_o: float = 6.2 * _escala_res
		# Crista dupla estilizada a bico de pena
		_add_traco(PackedVector2Array([
			pw + Vector2(-larg_o, alt_o * 0.35),
			pw + Vector2(-larg_o * 0.58, -alt_o * 0.65),
			pw + Vector2(-larg_o * 0.15, alt_o * 0.30),
			pw + Vector2(larg_o * 0.28, -alt_o * 0.75),
			pw + Vector2(larg_o * 0.72, alt_o * 0.25),
			pw + Vector2(larg_o, -alt_o * 0.20),
		]), cor_onda, 2.0 * maxf(0.75, _escala_res))
		_add_traco(PackedVector2Array([
			pw + Vector2(-larg_o * 0.68, alt_o * 1.15),
			pw + Vector2(-larg_o * 0.22, alt_o * 0.55),
			pw + Vector2(larg_o * 0.24, alt_o * 1.18),
			pw + Vector2(larg_o * 0.68, alt_o * 0.62),
		]), cor_espuma, 1.4 * maxf(0.75, _escala_res))


func _melhor_canto_rosa(r_int: Rect2, raio_rosa: float) -> Vector2:
	var folga: float = raio_rosa + 32.0 * _escala_res
	var cantos: Array[Vector2] = [
		Vector2(r_int.position.x + folga, r_int.position.y + folga),
		Vector2(r_int.position.x + folga, r_int.end.y - folga),
		Vector2(r_int.end.x - folga, r_int.end.y - folga),
		Vector2(r_int.end.x - folga, r_int.position.y + folga),
	]
	var melhor: Vector2 = cantos[0]
	var maior_folga: float = -INF
	for c: Vector2 in cantos:
		var menor_d: float = INF
		for i: int in _ilhas_centros.size():
			var d: float = c.distance_to(_ilhas_centros[i]) - _ilhas_raios[i]
			menor_d = minf(menor_d, d)
		if menor_d > maior_folga:
			maior_folga = menor_d
			melhor = c
	return melhor


func _encontrar_espaco_livre(r_int: Rect2, tam_obj: Vector2, obstaculos: Array[Rect2]) -> Vector2:
	var melhor: Vector2 = Vector2.ZERO
	var menor_sobre: float = INF
	for gx: int in 5:
		for gy: int in 3:
			var fx: float = 0.14 + float(gx) * 0.18
			var fy: float = 0.20 + float(gy) * 0.30
			var p: Vector2 = Vector2(r_int.position.x + r_int.size.x * fx, r_int.position.y + r_int.size.y * fy)
			var r_cand: Rect2 = Rect2(p - tam_obj * 0.5, tam_obj)
			if not r_int.encloses(r_cand):
				continue
			var area_sobre: float = 0.0
			for obs: Rect2 in obstaculos:
				var inter: Rect2 = r_cand.intersection(obs)
				if inter.has_area():
					area_sobre += inter.get_area()
			if area_sobre <= 0.1:
				return p
			if area_sobre < menor_sobre:
				menor_sobre = area_sobre
				melhor = p
	return melhor if menor_sobre < tam_obj.x * tam_obj.y * 0.25 else Vector2.ZERO


func _construir_baleia(centro: Vector2, esc: float) -> void:
	# Baleia simpatica de mapa antigo (aquarela azul-cinza + traco a bico de pena + esguicho)
	var cor_corpo: Color = Color(0.28, 0.40, 0.46, 0.72)
	var cor_barriga: Color = Color(0.76, 0.74, 0.62, 0.75)
	var cor_tinta: Color = Color(0.20, 0.14, 0.10, 0.88)
	var cor_agua: Color = Color(0.26, 0.38, 0.44, 0.62)

	var corpo: PackedVector2Array = PackedVector2Array([
		centro + Vector2(-0.92, 0.12) * esc,
		centro + Vector2(-0.84, -0.28) * esc,
		centro + Vector2(-0.42, -0.52) * esc,
		centro + Vector2(0.18, -0.44) * esc,
		centro + Vector2(0.58, -0.10) * esc,
		centro + Vector2(0.84, -0.26) * esc,
		centro + Vector2(0.96, -0.46) * esc,
		centro + Vector2(1.06, -0.22) * esc,
		centro + Vector2(0.88, -0.02) * esc,
		centro + Vector2(1.12, 0.08) * esc,
		centro + Vector2(0.84, 0.18) * esc,
		centro + Vector2(0.54, 0.14) * esc,
		centro + Vector2(0.10, 0.26) * esc,
		centro + Vector2(-0.56, 0.28) * esc,
	])
	_add_poly(corpo, cor_corpo)

	var barriga: PackedVector2Array = PackedVector2Array([
		centro + Vector2(-0.86, 0.10) * esc,
		centro + Vector2(-0.48, 0.02) * esc,
		centro + Vector2(0.05, 0.08) * esc,
		centro + Vector2(0.12, 0.25) * esc,
		centro + Vector2(-0.56, 0.27) * esc,
	])
	_add_poly(barriga, cor_barriga)
	_add_traco(_fechar(corpo), cor_tinta, 2.0)

	# Listras da barriga, sorriso simpatico e olho
	for k: int in 4:
		var xk: float = -0.68 + float(k) * 0.18
		_add_traco(PackedVector2Array([
			centro + Vector2(xk, 0.07) * esc,
			centro + Vector2(xk - 0.04, 0.24) * esc,
		]), Color(0.24, 0.18, 0.14, 0.55), 1.3)
	_add_traco(PackedVector2Array([
		centro + Vector2(-0.88, 0.08) * esc,
		centro + Vector2(-0.62, 0.12) * esc,
		centro + Vector2(-0.46, 0.03) * esc,
	]), cor_tinta, 1.6)
	_add_poly(_circulo_poly(centro + Vector2(-0.58, -0.14) * esc, esc * 0.065, 8), cor_tinta)

	# Esguicho de agua no topo da cabeca
	var topo_b: Vector2 = centro + Vector2(-0.44, -0.50) * esc
	_add_traco(PackedVector2Array([
		topo_b,
		topo_b + Vector2(-0.08, -0.34) * esc,
		topo_b + Vector2(-0.28, -0.44) * esc,
		topo_b + Vector2(-0.36, -0.32) * esc,
	]), cor_agua, 1.8)
	_add_traco(PackedVector2Array([
		topo_b,
		topo_b + Vector2(0.08, -0.36) * esc,
		topo_b + Vector2(0.28, -0.46) * esc,
		topo_b + Vector2(0.36, -0.34) * esc,
	]), cor_agua, 1.8)

	# Ondinhas sob a baleia
	_add_traco(PackedVector2Array([
		centro + Vector2(-1.08, 0.30) * esc,
		centro + Vector2(-0.60, 0.22) * esc,
		centro + Vector2(-0.12, 0.34) * esc,
		centro + Vector2(0.38, 0.22) * esc,
		centro + Vector2(0.88, 0.32) * esc,
	]), Color(0.26, 0.20, 0.14, 0.65), 1.8)


func _construir_trilha_vila(centro_vila: Vector2, raio_vila: float, idx_destino: int) -> void:
	# Linha tracejada vermelha-sepia saindo do porto da vila em curva pelo mar (como ref/livro-aprovado.png)
	var dir_geral: Vector2 = Vector2(0.85, -0.52).normalized()
	if idx_destino >= 0 and idx_destino < _ilhas_centros.size():
		var v: Vector2 = _ilhas_centros[idx_destino] - centro_vila
		if v.length() > 10.0:
			dir_geral = v.normalized()
	var perp: Vector2 = Vector2(-dir_geral.y, dir_geral.x)
	var inicio: Vector2 = centro_vila + dir_geral * (raio_vila * 1.15)
	var comprimento: float = 210.0 * _escala_res

	var cor_trilha: Color = Color(0.68, 0.20, 0.13, 0.78)
	var n_tracos: int = 10
	for k: int in n_tracos:
		var t0: float = float(k) / float(n_tracos)
		var t1: float = minf(1.0, (float(k) + 0.56) / float(n_tracos))
		var p0: Vector2 = inicio + dir_geral * (comprimento * t0) + perp * (sin(t0 * PI * 1.8) * 28.0 * _escala_res)
		var p1: Vector2 = inicio + dir_geral * (comprimento * t1) + perp * (sin(t1 * PI * 1.8) * 28.0 * _escala_res)
		_add_traco(PackedVector2Array([p0, p1]), cor_trilha, 2.8 * maxf(0.75, _escala_res))


func _construir_ilha(centro: Vector2, raio: float, sem: int, tipo: StringName, eh_destino: bool) -> void:
	var sombra: PackedVector2Array = _contorno_ilha(centro + Vector2(3.5, 4.5), raio * 1.03, 28, sem, 0.20)
	_add_poly(sombra, Color(0.24, 0.16, 0.09, 0.22))

	var costa: PackedVector2Array = _contorno_ilha(centro, raio, 28, sem, 0.20)
	_add_poly(costa, Color(0.88, 0.76, 0.52, 0.94))

	var cor_terra: Color = Color(0.78, 0.47, 0.24, 0.88) if eh_destino else Color(0.45, 0.58, 0.40, 0.82)
	var interior: PackedVector2Array = _contorno_ilha(centro, raio * 0.80, 24, sem + 11, 0.18)
	_add_poly(interior, cor_terra)

	_add_traco(_fechar(costa), Color(0.22, 0.13, 0.07, 0.94), 2.6 * maxf(0.75, _escala_res))

	# Morros desenhados a mao dentro da ilha
	for m: int in 3:
		var ox: float = _ruido_det(sem + 31 + m * 13) * raio * 0.30
		var oy: float = _ruido_det(sem + 47 + m * 17) * raio * 0.24
		var pm: Vector2 = centro + Vector2(ox, oy)
		var lm: float = clampf(raio * (0.28 - float(m) * 0.04), 8.0, 22.0)
		var hm: float = lm * 0.65
		_add_traco(PackedVector2Array([
			pm + Vector2(-lm, hm * 0.4),
			pm + Vector2(-lm * 0.35, -hm * 0.5),
			pm + Vector2(0.0, -hm * 0.75),
			pm + Vector2(lm * 0.38, -hm * 0.45),
			pm + Vector2(lm, hm * 0.4),
		]), Color(0.26, 0.16, 0.09, 0.75), 1.8)
		_add_traco(PackedVector2Array([
			pm + Vector2(lm * 0.18, -hm * 0.40),
			pm + Vector2(lm * 0.56, hm * 0.30),
		]), Color(0.26, 0.16, 0.09, 0.46), 1.3)

	if tipo == &"farol":
		var base_f: Vector2 = centro + Vector2(0.0, raio * 0.14)
		var ef: float = maxf(1.0, raio / 32.0)
		_add_poly(PackedVector2Array([
			base_f + Vector2(-4.5, 5.5) * ef, base_f + Vector2(4.5, 5.5) * ef,
			base_f + Vector2(3.0, -14.0) * ef, base_f + Vector2(-3.0, -14.0) * ef,
		]), Color(0.95, 0.91, 0.80, 0.96))
		_add_traco(PackedVector2Array([
			base_f + Vector2(-4.5, 5.5) * ef, base_f + Vector2(-3.0, -14.0) * ef,
			base_f + Vector2(3.0, -14.0) * ef, base_f + Vector2(4.5, 5.5) * ef, base_f + Vector2(-4.5, 5.5) * ef,
		]), Color(0.20, 0.12, 0.07, 0.94), 1.7)
		_add_poly(_circulo_poly(base_f + Vector2(0.0, -16.0) * ef, 4.2 * ef, 10), Color(0.98, 0.78, 0.24, 0.96))
	elif tipo == &"vila" or tipo == &"porto":
		var ev: float = maxf(1.0, raio / 34.0)
		for c: int in 3:
			var pc: Vector2 = centro + Vector2((float(c) - 1.0) * 11.0 * ev, (3.0 + float(c % 2) * 5.0) * ev)
			_add_poly(PackedVector2Array([
				pc + Vector2(-4.5, 4.0) * ev, pc + Vector2(4.5, 4.0) * ev,
				pc + Vector2(4.5, -2.5) * ev, pc + Vector2(0.0, -7.2) * ev, pc + Vector2(-4.5, -2.5) * ev,
			]), Color(0.72, 0.34, 0.18, 0.95))
			_add_traco(PackedVector2Array([
				pc + Vector2(-4.5, 4.0) * ev, pc + Vector2(4.5, 4.0) * ev,
				pc + Vector2(4.5, -2.5) * ev, pc + Vector2(0.0, -7.2) * ev,
				pc + Vector2(-4.5, -2.5) * ev, pc + Vector2(-4.5, 4.0) * ev,
			]), Color(0.22, 0.12, 0.07, 0.85), 1.4)


func _construir_rocha(centro: Vector2, raio: float, sem: int, eh_recife: bool) -> void:
	var n_rochas: int = 3 if eh_recife else 2
	for k: int in n_rochas:
		var off: Vector2 = Vector2.ZERO if k == 0 else Vector2(_ruido_det(sem + k * 29) * raio * 0.52, _ruido_det(sem + k * 37) * raio * 0.45)
		var rk: float = raio * (0.76 if k == 0 else 0.46)
		var poly: PackedVector2Array = _contorno_rocha(centro + off, rk, 7, sem + k * 19)
		_add_poly(poly, Color(0.42, 0.35, 0.30, 0.88))
		_add_traco(_fechar(poly), Color(0.20, 0.14, 0.10, 0.94), 2.2)

	for j: int in 6:
		var ang: float = TAU * float(j) / 6.0 + _ruido_det(sem + j * 13) * 0.3
		var pr: Vector2 = centro + Vector2(cos(ang), sin(ang)) * (raio * 1.12)
		if j % 2 == 0:
			_add_poly(_circulo_poly(pr, 2.8 * _escala_res, 8), Color(0.26, 0.16, 0.10, 0.78))
		else:
			var t: float = 4.2 * _escala_res
			_add_traco(PackedVector2Array([pr + Vector2(-t, -t), pr + Vector2(t, t)]), Color(0.32, 0.16, 0.10, 0.78), 1.6)
			_add_traco(PackedVector2Array([pr + Vector2(t, -t), pr + Vector2(-t, t)]), Color(0.32, 0.16, 0.10, 0.78), 1.6)


func _construir_faca_riscada(ponta: Vector2, esc: float) -> void:
	var rasgo: PackedVector2Array = PackedVector2Array([
		ponta + Vector2(-esc * 0.32, esc * 0.07),
		ponta,
		ponta + Vector2(esc * 0.36, -esc * 0.09),
	])
	_add_traco(rasgo, Color(0.22, 0.09, 0.05, 0.88), 3.6)
	_add_traco(PackedVector2Array([
		ponta + Vector2(-esc * 0.22, -esc * 0.18),
		ponta + Vector2(esc * 0.20, esc * 0.18),
	]), Color(0.58, 0.14, 0.09, 0.72), 2.2)

	var dir: Vector2 = Vector2(0.46, -0.89).normalized()
	var perp: Vector2 = Vector2(-dir.y, dir.x)

	var base_lam: Vector2 = ponta + dir * (esc * 0.76)
	var lamina: PackedVector2Array = PackedVector2Array([
		ponta,
		ponta + dir * (esc * 0.26) + perp * (esc * 0.115),
		base_lam + perp * (esc * 0.10),
		base_lam - perp * (esc * 0.10),
		ponta + dir * (esc * 0.26) - perp * (esc * 0.115),
	])
	_add_poly(lamina, Color(0.80, 0.84, 0.88, 0.96))
	_add_traco(PackedVector2Array([ponta, base_lam]), Color(0.44, 0.49, 0.56, 0.78), 1.5)
	_add_traco(_fechar(lamina), Color(0.18, 0.11, 0.07, 0.96), 2.0)

	var guarda: PackedVector2Array = PackedVector2Array([
		base_lam - perp * (esc * 0.30) - dir * (esc * 0.045),
		base_lam + perp * (esc * 0.30) - dir * (esc * 0.045),
		base_lam + perp * (esc * 0.26) + dir * (esc * 0.075),
		base_lam - perp * (esc * 0.26) + dir * (esc * 0.075),
	])
	_add_poly(guarda, Color(0.92, 0.68, 0.24, 0.98))
	_add_traco(_fechar(guarda), Color(0.24, 0.14, 0.06, 0.96), 1.8)

	var fim_cabo: Vector2 = base_lam + dir * (esc * 0.46)
	var cabo: PackedVector2Array = PackedVector2Array([
		base_lam + dir * (esc * 0.06) - perp * (esc * 0.075),
		base_lam + dir * (esc * 0.06) + perp * (esc * 0.075),
		fim_cabo + perp * (esc * 0.085),
		fim_cabo - perp * (esc * 0.085),
	])
	_add_poly(cabo, Color(0.32, 0.16, 0.12, 0.98))
	for k: int in 3:
		var fk: Vector2 = base_lam.lerp(fim_cabo, 0.28 + float(k) * 0.24)
		_add_traco(PackedVector2Array([fk - perp * (esc * 0.085), fk + perp * (esc * 0.085)]), Color(0.66, 0.22, 0.14, 0.95), 2.4)
	_add_traco(_fechar(cabo), Color(0.18, 0.10, 0.06, 0.96), 1.8)
	_add_poly(_circulo_poly(fim_cabo + dir * (esc * 0.08), esc * 0.11, 10), Color(0.92, 0.68, 0.24, 0.98))


## Desenho fiel ao brasao indice 3 de ref/brasao.gd (Reino da Torre e do Sol):
## sol nascente de 7 raios pintado SEMPRE POR TRAS da torre negra com 3 ameias.
func _construir_brasao_indice3(centro: Vector2, esc: float) -> void:
	# 1. Sombra projetada do escudo
	_add_poly(_escudo_poly(centro + Vector2(0.06, 0.08) * esc, esc * 1.04), Color(0.08, 0.04, 0.02, 0.26))

	# 2. Moldura dourada com sombra, base e brilho no topo esquerdo
	var ext: PackedVector2Array = _escudo_poly(centro, esc)
	_add_poly(ext, Color(0.48, 0.32, 0.11))
	_add_poly(_escudo_poly(centro + Vector2(-0.014, -0.016) * esc, esc * 0.98), Color(0.84, 0.64, 0.24))
	_add_poly(PackedVector2Array([
		centro + Vector2(-0.77, -0.96) * esc,
		centro + Vector2(0.77, -0.96) * esc,
		centro + Vector2(0.08, -0.76) * esc,
		centro + Vector2(-0.62, -0.74) * esc,
		centro + Vector2(-0.66, 0.12) * esc,
		centro + Vector2(-0.77, 0.08) * esc,
	]), Color(0.98, 0.84, 0.44, 0.85))
	_add_poly(_escudo_poly(centro + Vector2(0.008, 0.01) * esc, esc * (ESCALA_CAMPO + 0.025)), Color(0.24, 0.14, 0.06, 0.90))

	# 3. Campo vermelho (#a3201f) com volume pintado a mao
	var campo: PackedVector2Array = _escudo_poly(centro, esc * ESCALA_CAMPO)
	_add_poly(campo, Color(0.42, 0.06, 0.06))
	_add_poly(_escudo_poly(centro + Vector2(-0.012, -0.015) * esc, esc * ESCALA_CAMPO * 0.965), Color(0.64, 0.125, 0.12))
	_add_poly(_circulo_poly(centro + Vector2(-0.18, -0.26) * esc, esc * 0.36, 12), Color(0.80, 0.24, 0.18, 0.38))

	# 4. SOL NASCENTE DE 7 RAIOS (desenhado ANTES da torre para nascer POR TRAS dela!)
	var centro_sol: Vector2 = centro + Vector2(0.0, SOL_CENTRO_Y * esc)
	_add_poly(_circulo_poly(centro_sol + Vector2(0.0, -0.10 * esc), esc * 0.46, 14), Color(1.0, 0.78, 0.24, 0.20))

	for i: int in 7:
		var ang: float = PI * float(i) / 6.0
		var p_esq: Vector2 = centro_sol + Vector2(cos(ang - 0.13) * SOL_BASE_R, -sin(ang - 0.13) * SOL_BASE_R) * esc
		var p_ponta: Vector2 = centro_sol + Vector2(cos(ang) * SOL_PONTA_X, -sin(ang) * SOL_PONTA_Y) * esc
		var p_dir: Vector2 = centro_sol + Vector2(cos(ang + 0.13) * SOL_BASE_R, -sin(ang + 0.13) * SOL_BASE_R) * esc
		var p_meio: Vector2 = (p_esq + p_dir) * 0.5

		var raio_p: PackedVector2Array = PackedVector2Array([p_esq, p_ponta, p_dir])
		_add_poly(raio_p, Color(1.0, 0.76, 0.24))
		_add_poly(PackedVector2Array([p_meio, p_ponta, p_dir]), Color(0.84, 0.46, 0.10, 0.48))
		_add_poly(PackedVector2Array([p_esq, p_ponta.lerp(p_esq, 0.18), p_meio]), Color(1.0, 0.94, 0.62, 0.56))
		_add_traco(_fechar(raio_p), Color(0.45, 0.22, 0.05, 0.65), 1.2)

	# Semicirculo dourado do sol (poligono desenhado ANTES da torre!)
	var disco_sol: PackedVector2Array = PackedVector2Array()
	for s: int in 15:
		var a_s: float = PI * float(s) / 14.0
		disco_sol.append(centro_sol + Vector2(cos(a_s), -sin(a_s)) * (SOL_BASE_R * 1.04 * esc))
	_add_poly(disco_sol, Color(0.86, 0.48, 0.10))
	var disco_sol_luz: PackedVector2Array = PackedVector2Array()
	for s: int in 15:
		var a_s: float = PI * float(s) / 14.0
		disco_sol_luz.append(centro_sol + Vector2(-0.01, -0.01) * esc + Vector2(cos(a_s), -sin(a_s)) * (SOL_BASE_R * 0.92 * esc))
	_add_poly(disco_sol_luz, Color(1.0, 0.80, 0.28))

	# 5. TORRE NEGRA (#1d1a24) NA FRENTE DO SOL (proporcoes exatas de ref/brasao.gd)
	var cor_torre: Color = Color(0.114, 0.102, 0.141)
	var cor_torre_luz: Color = Color(0.24, 0.22, 0.29)
	var cor_torre_somb: Color = Color(0.055, 0.048, 0.075)
	var cor_fresta: Color = Color(0.04, 0.03, 0.05)
	var cor_pedra: Color = Color(0.36, 0.33, 0.40, 0.44)
	var cor_cont: Color = Color(0.04, 0.03, 0.05, 0.96)

	var r_corpo: Rect2 = Rect2(centro + Vector2(-0.1852, -0.1898) * esc, Vector2(0.3704, 0.7870) * esc)
	var r_topo: Rect2 = Rect2(centro + Vector2(-0.2870, -0.3519) * esc, Vector2(0.5741, 0.1852) * esc)
	var am_w: float = 0.1296 * esc
	var am_h: float = 0.1296 * esc
	var am_y: float = centro.y + (-0.3981 - 0.0648) * esc
	var am_xs: PackedFloat32Array = PackedFloat32Array([-0.2222, 0.0, 0.2222])

	# Sombra da torre sobre o sol e o campo vermelho
	var sh: Vector2 = Vector2(0.035, 0.035) * esc
	_add_poly(_rect_poly(Rect2(r_corpo.position + sh, r_corpo.size)), Color(0.08, 0.03, 0.02, 0.36))
	_add_poly(_rect_poly(Rect2(r_topo.position + sh, r_topo.size)), Color(0.08, 0.03, 0.02, 0.36))

	# Corpo da torre com luz a esquerda e sombra a direita
	var poly_corpo: PackedVector2Array = _rect_poly(r_corpo)
	_add_poly(poly_corpo, cor_torre)
	_add_poly(_rect_poly(Rect2(r_corpo.position, Vector2(r_corpo.size.x * 0.36, r_corpo.size.y))), Color(cor_torre_luz.r, cor_torre_luz.g, cor_torre_luz.b, 0.68))
	_add_poly(_rect_poly(Rect2(Vector2(r_corpo.position.x + r_corpo.size.x * 0.64, r_corpo.position.y), Vector2(r_corpo.size.x * 0.36, r_corpo.size.y))), Color(cor_torre_somb.r, cor_torre_somb.g, cor_torre_somb.b, 0.72))

	# Linhas de pedras na torre
	for r_i: int in 4:
		var py: float = r_corpo.position.y + r_corpo.size.y * (0.18 + 0.18 * float(r_i))
		_add_traco(PackedVector2Array([Vector2(r_corpo.position.x + 2.0, py), Vector2(r_corpo.end.x - 2.0, py)]), cor_pedra, 1.0)

	# Porta em arco e janela fresta
	var porta_w: float = 0.115 * esc
	var porta_h: float = 0.205 * esc
	var porta_p: PackedVector2Array = PackedVector2Array([Vector2(centro.x - porta_w * 0.5, r_corpo.end.y)])
	for a_i: int in 7:
		var ang_p: float = PI - PI * float(a_i) / 6.0
		porta_p.append(Vector2(centro.x + cos(ang_p) * porta_w * 0.5, r_corpo.end.y - porta_h * 0.58 - sin(ang_p) * porta_h * 0.42))
	porta_p.append(Vector2(centro.x + porta_w * 0.5, r_corpo.end.y))
	_add_poly(porta_p, cor_fresta)
	_add_traco(_fechar(porta_p), Color(0.55, 0.45, 0.34, 0.42), 1.0)

	var r_jan: Rect2 = Rect2(centro.x - 0.032 * esc, r_corpo.position.y + 0.15 * esc, 0.064 * esc, 0.145 * esc)
	_add_poly(_rect_poly(r_jan), cor_fresta)
	_add_traco(_fechar(_rect_poly(r_jan)), Color(0.55, 0.45, 0.34, 0.42), 1.0)

	# Parapeito superior e 3 ameias
	var poly_topo: PackedVector2Array = _rect_poly(r_topo)
	_add_poly(poly_topo, cor_torre)
	_add_poly(_rect_poly(Rect2(r_topo.position, Vector2(r_topo.size.x * 0.40, r_topo.size.y))), Color(cor_torre_luz.r, cor_torre_luz.g, cor_torre_luz.b, 0.65))
	for k: int in 3:
		var ax: float = centro.x + am_xs[k] * esc - am_w * 0.5
		var poly_a: PackedVector2Array = _rect_poly(Rect2(ax, am_y, am_w, am_h))
		_add_poly(poly_a, cor_torre)
		_add_traco(_fechar(poly_a), cor_cont, 1.3)

	_add_traco(_fechar(poly_corpo), cor_cont, 1.5)
	_add_traco(_fechar(poly_topo), cor_cont, 1.5)

	# 6. Rebites dourados na moldura e contornos a tinta
	var rebites: Array[Vector2] = [
		Vector2(-0.71, -0.90), Vector2(0.0, -0.92), Vector2(0.71, -0.90),
		Vector2(0.71, 0.08), Vector2(-0.71, 0.08), Vector2(0.0, 1.03),
	]
	for rb: Vector2 in rebites:
		_add_poly(_circulo_poly(centro + rb * esc, maxf(1.8, esc * 0.032), 8), Color(0.96, 0.84, 0.48, 0.90))

	_add_traco(_fechar(campo), Color(0.20, 0.10, 0.04, 0.85), 1.5)
	_add_traco(_fechar(ext), Color(0.18, 0.09, 0.03, 0.96), 2.3)


func _construir_rosa_dos_ventos(centro: Vector2, raio: float) -> void:
	var cor_esc: Color = Color(0.10, 0.20, 0.34, 0.94) # anil
	var cor_cla: Color = Color(0.92, 0.72, 0.30, 0.94) # ouro
	var cor_norte: Color = Color(0.76, 0.16, 0.12, 0.96)
	var cor_borda: Color = Color(0.22, 0.13, 0.07, 0.94)

	# Aneis decorativos da rosa grande
	_add_poly(_circulo_poly(centro, raio * 0.46, 28), Color(0.93, 0.85, 0.67, 0.78))
	_add_traco(_fechar(_circulo_poly(centro, raio * 0.48, 28)), cor_borda, 2.0)
	_add_traco(_fechar(_circulo_poly(centro, raio * 0.40, 28)), Color(0.32, 0.20, 0.11, 0.62), 1.2)

	# 8 pontas com duas facetas cada (sombra anil e luz ouro)
	for i: int in 8:
		var ang: float = -PI * 0.5 + float(i) * PI * 0.25
		var comp: float = raio if i % 2 == 0 else raio * 0.68
		var larg: float = raio * (0.21 if i % 2 == 0 else 0.145)
		var dir: Vector2 = Vector2(cos(ang), sin(ang))
		var perp: Vector2 = Vector2(-dir.y, dir.x)
		var ponta: Vector2 = centro + dir * comp
		var ombro_e: Vector2 = centro + dir * (raio * 0.14) - perp * larg
		var ombro_d: Vector2 = centro + dir * (raio * 0.14) + perp * larg

		var c1: Color = cor_norte if i == 0 else cor_esc
		_add_poly(PackedVector2Array([centro, ombro_e, ponta]), c1)
		_add_poly(PackedVector2Array([centro, ponta, ombro_d]), cor_cla)
		_add_traco(PackedVector2Array([ombro_e, ponta, ombro_d]), cor_borda, 1.6)

	_add_poly(_circulo_poly(centro, raio * 0.12, 16), Color(0.90, 0.68, 0.26, 0.98))
	_add_traco(_fechar(_circulo_poly(centro, raio * 0.12, 16)), cor_borda, 1.4)

	var tam_n: int = maxi(18, int(round(32.0 * _escala_res)))
	var tam_c: int = maxi(14, int(round(24.0 * _escala_res)))
	_add_rotulo_centrado(centro + Vector2(0.0, -raio - 6.0 * _escala_res), "N", tam_n, cor_norte)
	_add_rotulo_centrado(centro + Vector2(0.0, raio + float(tam_c) * 0.92), "S", tam_c, cor_borda)
	_add_rotulo_centrado(centro + Vector2(raio + float(tam_c) * 0.62, float(tam_c) * 0.32), "L", tam_c, cor_borda)
	_add_rotulo_centrado(centro + Vector2(-raio - float(tam_c) * 0.68, float(tam_c) * 0.32), "O", tam_c, cor_borda)


# ==============================================================================
# Auxiliares de poligonos organicos feitos a mao
# ==============================================================================

func _escudo_poly(centro: Vector2, esc: float) -> PackedVector2Array:
	var pts: PackedVector2Array = PackedVector2Array()
	for p_var: Variant in ESCUDO_BASE:
		var p: Vector2 = p_var as Vector2
		pts.append(centro + p * esc)
	return pts


func _rect_poly(r: Rect2) -> PackedVector2Array:
	return PackedVector2Array([
		r.position,
		Vector2(r.end.x, r.position.y),
		r.end,
		Vector2(r.position.x, r.end.y),
	])


func _circulo_poly(centro: Vector2, raio: float, lados: int) -> PackedVector2Array:
	var pts: PackedVector2Array = PackedVector2Array()
	for i: int in lados:
		var a: float = TAU * float(i) / float(lados)
		pts.append(centro + Vector2(cos(a) * raio, sin(a) * raio))
	return pts


func _contorno_ilha(centro: Vector2, raio: float, lados: int, sem: int, variacao: float) -> PackedVector2Array:
	var pts: PackedVector2Array = PackedVector2Array()
	for i: int in lados:
		var a: float = TAU * float(i) / float(lados)
		var onda: float = sin(a * 3.0 + float(sem) * 0.37) * 0.55 + cos(a * 5.0 - float(sem) * 0.21) * 0.30 + _ruido_det(sem + i * 17) * 0.25
		var r_i: float = raio * (1.0 + onda * variacao)
		pts.append(centro + Vector2(cos(a) * r_i, sin(a) * r_i * 0.88))
	return pts


func _contorno_rocha(centro: Vector2, raio: float, lados: int, sem: int) -> PackedVector2Array:
	var pts: PackedVector2Array = PackedVector2Array()
	for i: int in lados:
		var a: float = TAU * float(i) / float(lados) + _ruido_det(sem + i * 11) * 0.18
		var r_i: float = raio * (0.72 + 0.42 * absf(_ruido_det(sem + i * 23)))
		pts.append(centro + Vector2(cos(a) * r_i, sin(a) * r_i * 0.86))
	return pts


func _add_contorno_tracejado(poly: PackedVector2Array, cor: Color, larg: float, passo_skip: int) -> void:
	var n: int = poly.size()
	if n < 3:
		return
	var i: int = 0
	while i < n:
		var p1: Vector2 = poly[i]
		var p2: Vector2 = poly[(i + 1) % n]
		_add_traco(PackedVector2Array([p1, p2]), cor, larg)
		i += maxi(2, passo_skip)


func _add_retangulo_traco(r: Rect2, cor: Color, larg: float) -> void:
	_add_traco(PackedVector2Array([
		r.position,
		Vector2(r.end.x, r.position.y),
		r.end,
		Vector2(r.position.x, r.end.y),
		r.position,
	]), cor, larg)


func _cortar_no_retangulo(origem: Vector2, dir: Vector2, r: Rect2) -> Vector2:
	var t_max: float = 10000.0
	if absf(dir.x) > 0.0001:
		var tx: float = ((r.end.x if dir.x > 0.0 else r.position.x) - origem.x) / dir.x
		if tx > 0.0:
			t_max = minf(t_max, tx)
	if absf(dir.y) > 0.0001:
		var ty: float = ((r.end.y if dir.y > 0.0 else r.position.y) - origem.y) / dir.y
		if ty > 0.0:
			t_max = minf(t_max, ty)
	return origem + dir * t_max


func _fechar(poly: PackedVector2Array) -> PackedVector2Array:
	var out: PackedVector2Array = PackedVector2Array()
	out.append_array(poly)
	if poly.size() > 0:
		out.append(poly[0])
	return out


func _ruido_det(s: int) -> float:
	var v: float = sin(float(s) * 12.9898 + 78.233) * 43758.5453
	return (v - floorf(v)) * 2.0 - 1.0


func _add_poly(pts: PackedVector2Array, cor: Color) -> void:
	if pts.size() >= 3:
		_poly_pts.append(pts)
		_poly_cor.append(cor)


func _add_traco(pts: PackedVector2Array, cor: Color, larg: float) -> void:
	if pts.size() >= 2:
		_traco_pts.append(pts)
		_traco_cor.append(cor)
		_traco_larg.append(larg)


func _add_rotulo_centrado(pos_centro_baseline: Vector2, txt: String, tam: int, cor: Color) -> void:
	var fonte: Font = ThemeDB.fallback_font
	var larg_t: float = float(txt.length()) * float(tam) * 0.55
	if fonte != null:
		larg_t = fonte.get_string_size(txt, HORIZONTAL_ALIGNMENT_LEFT, -1, tam).x
	var pos: Vector2 = pos_centro_baseline - Vector2(larg_t * 0.5, 0.0)
	_rot_pos.append(pos)
	_rot_txt.append(txt)
	_rot_tam.append(tam)
	_rot_cor.append(cor)
	_rot_rects.append(Rect2(Vector2(pos.x, pos.y - float(tam)), Vector2(larg_t, float(tam))))


func _add_rotulo_exato(baseline: Vector2, txt: String, tam: int, cor: Color, ret: Rect2) -> void:
	_rot_pos.append(baseline)
	_rot_txt.append(txt)
	_rot_tam.append(tam)
	_rot_cor.append(cor)
	_rot_rects.append(ret)
