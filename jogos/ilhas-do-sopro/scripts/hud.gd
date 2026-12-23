extends CanvasLayer
## Interface e controlos de toque com varios dedos.

const COR := Color(1, 1, 1, 0.9)

var heroi: Node3D
var dedos: Dictionary = {}
var _origem := Vector2.ZERO
var _fala_t := 0.0
var _fila: Array = []
var _tela: Control
var _caixa: PanelContainer
var _nome: Label
var _texto: Label
var _sementes := 0
var _fundo := StyleBoxFlat.new()


func _ready() -> void:
	_fundo.bg_color = Color(0.1, 0.15, 0.3, 0.5)
	_fundo.set_corner_radius_all(28)
	_tela = Control.new()
	_tela.set_anchors_preset(Control.PRESET_FULL_RECT)
	_tela.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_tela.draw.connect(_desenhar)
	add_child(_tela)
	_caixa = PanelContainer.new()
	var e := StyleBoxFlat.new()
	e.bg_color = Color(0.13, 0.16, 0.3, 0.9)
	e.set_corner_radius_all(26)
	e.set_content_margin_all(20)
	e.border_color = Color("5fd6c4")
	e.set_border_width_all(4)
	_caixa.add_theme_stylebox_override("panel", e)
	_caixa.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_caixa.set_anchors_preset(Control.PRESET_CENTER_TOP)
	_caixa.grow_horizontal = Control.GROW_DIRECTION_BOTH
	_caixa.offset_top = 36
	var v := VBoxContainer.new()
	_nome = _rotulo(24, Color("ffd76a"))
	_texto = _rotulo(30, Color.WHITE)
	_texto.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_texto.custom_minimum_size.x = 680
	v.add_child(_nome)
	v.add_child(_texto)
	_caixa.add_child(v)
	_caixa.visible = false
	add_child(_caixa)
	Jogo.fala.connect(_ouvir)
	Jogo.mudou.connect(_tela.queue_redraw)
	Jogo.vida_mudou.connect(func(_v: int) -> void: _tela.queue_redraw())


func _ouvir(nome: String, texto: String) -> void:
	if not _fila.has([nome, texto]) and not (_caixa.visible and _texto.text == texto):
		_fila.append([nome, texto])


func calar() -> void:
	_fila.clear()
	_fala_t = 0.0


func _rotulo(tam: int, cor: Color) -> Label:
	var l := Label.new()
	l.add_theme_font_size_override("font_size", tam)
	l.add_theme_color_override("font_color", cor)
	return l


func definir_total(n: int) -> void:
	_sementes = n
	_tela.queue_redraw()


func _botao(qual: String) -> Vector2:
	var s := _tela.size
	return s - (Vector2(150, 150) if qual == "salto" else Vector2(330, 110))


func _input(e: InputEvent) -> void:
	if heroi == null:
		return
	if e is InputEventScreenTouch:
		if e.pressed:
			var papel := ""
			if e.position.distance_to(_botao("salto")) < 105:
				papel = "salto"
			elif e.position.distance_to(_botao("girar")) < 90:
				papel = "girar"
			elif e.position.x < _tela.size.x * 0.5 and not dedos.values().has("andar"):
				papel = "andar"
				_origem = e.position
			if papel != "":
				dedos[e.index] = papel
		else:
			if dedos.get(e.index) == "andar":
				heroi.toque_eixo = Vector2.ZERO
			dedos.erase(e.index)
		heroi.toque_salto = dedos.values().has("salto")
		heroi.toque_girar = dedos.values().has("girar")
		_tela.queue_redraw()
	elif e is InputEventScreenDrag and dedos.get(e.index) == "andar":
		var d: Vector2 = (e.position - _origem) / 95.0
		if d.length() > 1.0:
			_origem = e.position - d.normalized() * 95.0
		heroi.toque_eixo = d.limit_length() if d.length() > 0.15 else Vector2.ZERO
		_tela.queue_redraw()


## Chamada, bloqueio ou troca de app: o sistema pode nao avisar que o dedo saiu.
func _notification(o_que: int) -> void:
	if o_que in [NOTIFICATION_APPLICATION_FOCUS_OUT, NOTIFICATION_APPLICATION_PAUSED]:
		dedos.clear()
		if heroi:
			heroi.toque_eixo = Vector2.ZERO
			heroi.toque_salto = false
			heroi.toque_girar = false


func _process(delta: float) -> void:
	_fala_t -= delta
	if _fala_t <= 0.0:
		if _fila.is_empty():
			_caixa.visible = false
		else:
			var f: Array = _fila.pop_front()
			_nome.text = f[0]
			_texto.text = f[1]
			_caixa.visible = true
			_caixa.reset_size()
			_fala_t = 2.2 + String(f[1]).length() * 0.045
			Som.tocar("fala")


func _desenhar() -> void:
	var f := ThemeDB.fallback_font
	_tela.draw_style_box(_fundo, Rect2(20, 18, 262, 190))
	for i in Jogo.VIDA_MAX:
		var c := Vector2(66 + i * 58, 62)
		var cor := Color("7fe08a") if i < Jogo.vida else Color(0, 0, 0, 0.3)
		var pts := PackedVector2Array()
		for k in 17:
			var a := k / 16.0 * TAU
			pts.append(c + Vector2(sin(a) * 21.0 * (0.55 + 0.45 * cos(a * 0.5 + PI * 0.25) ** 2), -cos(a) * 27.0).rotated(0.5))
		_tela.draw_colored_polygon(pts, cor)
		_tela.draw_line(c + Vector2(13, -22), c + Vector2(-13, 24), Color(1, 1, 1, 0.55), 3)
	_tela.draw_circle(Vector2(62, 126), 15, Color("ffc44d"))
	_tela.draw_circle(Vector2(57, 121), 5, Color("fff6b8"))
	_tela.draw_string_outline(f, Vector2(90, 138), "%d / %d" % [Jogo.sementes.size(), _sementes], HORIZONTAL_ALIGNMENT_LEFT, -1, 32, 8, Color(0.1, 0.15, 0.3, 0.7))
	_tela.draw_string(f, Vector2(90, 138), "%d / %d" % [Jogo.sementes.size(), _sementes], HORIZONTAL_ALIGNMENT_LEFT, -1, 32)
	for i in 3:
		var c := Vector2(64 + i * 44, 182)
		var ligado: bool = Jogo.farois.has(Jogo.FAROIS[i])
		_tela.draw_circle(c, 15, Color("ffe08a") if ligado else Color(0, 0, 0, 0.3))
		_tela.draw_arc(c, 15, 0, TAU, 24, COR, 3, true)
	if not (DisplayServer.is_touchscreen_available() or OS.has_feature("mobile")):
		return
	var andar := dedos.values().has("andar")
	var base := _origem if andar else Vector2(210, _tela.size.y - 180)
	_tela.draw_circle(base, 95, Color(1, 1, 1, 0.13))
	_tela.draw_arc(base, 95, 0, TAU, 48, Color(1, 1, 1, 0.45), 4, true)
	_tela.draw_circle(base + (heroi.toque_eixo * 95.0 if heroi and andar else Vector2.ZERO), 42, Color(1, 1, 1, 0.55))
	for b: Array in [["salto", 84.0, Color("5fd6c4"), "Saltar"], ["girar", 66.0, Color("ff8a5b"), "Girar"]]:
		var c := _botao(b[0])
		var cor: Color = b[2]
		cor.a = 0.95 if dedos.values().has(b[0]) else 0.62
		_tela.draw_circle(c, b[1], cor)
		_tela.draw_arc(c, b[1], 0, TAU, 48, COR, 4, true)
		_tela.draw_string(f, c + Vector2(-80, 9), b[3], HORIZONTAL_ALIGNMENT_CENTER, 160, 27)
