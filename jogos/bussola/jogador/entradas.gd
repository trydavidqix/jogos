class_name Entradas
extends CanvasLayer

signal camera_arrastada(delta: Vector2)

@export var forcar_toque: bool = false:
	set(valor):
		forcar_toque = valor
		_atualizar_visibilidade_toque()
@export var raio_analogico: float = 96.0
@export var zona_morta_toque: float = 0.15

var direcao_toque: Vector2 = Vector2.ZERO

var _arrasto_camera: Vector2 = Vector2.ZERO
var _dedo_mover: int = -1
var _dedo_camera: int = -1
var _dedo_saltar: int = -1
var _dedo_agir: int = -1
var _origem_analogico: Vector2 = Vector2.ZERO
var _ponteiro_analogico: Vector2 = Vector2.ZERO

var _camada_toque: Control
var _analogico: Control
var _btn_saltar: Panel
var _btn_agir: Panel


## Letra ou simbolo do botao, conforme o controle ligado: "X", "Y", "B" ou os do PlayStation
static func rotulo(letra: String) -> String:
	for c: int in Input.get_connected_joypads():
		var nome := Input.get_joy_name(c).to_lower()
		for marca: String in ["ps3", "ps4", "ps5", "playstation", "dualsense", "dualshock", "sony"]:
			if marca in nome: return {"X": "□", "Y": "△", "B": "○", "A": "✕"}.get(letra, letra)
	return letra


static func garantir_acoes() -> void:
	_criar_acao(&"mover_esquerda", 0.2, [
		_tecla(KEY_A), _tecla(KEY_LEFT),
		_eixo(JOY_AXIS_LEFT_X, -1.0), _botao_controle(JOY_BUTTON_DPAD_LEFT),
	])
	_criar_acao(&"mover_direita", 0.2, [
		_tecla(KEY_D), _tecla(KEY_RIGHT),
		_eixo(JOY_AXIS_LEFT_X, 1.0), _botao_controle(JOY_BUTTON_DPAD_RIGHT),
	])
	_criar_acao(&"mover_frente", 0.2, [
		_tecla(KEY_W), _tecla(KEY_UP),
		_eixo(JOY_AXIS_LEFT_Y, -1.0), _botao_controle(JOY_BUTTON_DPAD_UP),
	])
	_criar_acao(&"mover_tras", 0.2, [
		_tecla(KEY_S), _tecla(KEY_DOWN),
		_eixo(JOY_AXIS_LEFT_Y, 1.0), _botao_controle(JOY_BUTTON_DPAD_DOWN),
	])
	_criar_acao(&"saltar", 0.2, [
		_tecla(KEY_SPACE), _botao_controle(JOY_BUTTON_A),
	])
	_criar_acao(&"correr", 0.2, [
		_tecla(KEY_SHIFT), _botao_controle(JOY_BUTTON_B), _botao_controle(JOY_BUTTON_LEFT_STICK),
	])
	_criar_acao(&"agir", 0.2, [
		_tecla(KEY_E), _tecla(KEY_F), _botao_controle(JOY_BUTTON_X),
	])
	_criar_acao(&"camera_esquerda", 0.2, [_eixo(JOY_AXIS_RIGHT_X, -1.0)])
	_criar_acao(&"camera_direita", 0.2, [_eixo(JOY_AXIS_RIGHT_X, 1.0)])
	_criar_acao(&"camera_cima", 0.2, [_eixo(JOY_AXIS_RIGHT_Y, -1.0)])
	_criar_acao(&"camera_baixo", 0.2, [_eixo(JOY_AXIS_RIGHT_Y, 1.0)])
	_criar_acao(&"camera_aproximar", 0.2, [_botao_rato(MOUSE_BUTTON_WHEEL_UP)])
	_criar_acao(&"camera_afastar", 0.2, [_botao_rato(MOUSE_BUTTON_WHEEL_DOWN)])
	_criar_acao(&"camera_centralizar", 0.2, [
		_tecla(KEY_R), _botao_controle(JOY_BUTTON_RIGHT_STICK),
	])


static func _criar_acao(nome: StringName, zona_morta: float, eventos: Array) -> void:
	if not InputMap.has_action(nome):
		InputMap.add_action(nome, zona_morta)
	for item: Variant in eventos:
		var evento := item as InputEvent
		if evento != null and not InputMap.action_has_event(nome, evento):
			InputMap.action_add_event(nome, evento)


static func _tecla(codigo: Key) -> InputEventKey:
	var e := InputEventKey.new()
	e.physical_keycode = codigo
	return e


static func _botao_controle(botao: JoyButton) -> InputEventJoypadButton:
	var e := InputEventJoypadButton.new()
	e.device = -1
	e.button_index = botao
	return e


static func _eixo(eixo: JoyAxis, valor: float) -> InputEventJoypadMotion:
	var e := InputEventJoypadMotion.new()
	e.device = -1
	e.axis = eixo
	e.axis_value = valor
	return e


static func _botao_rato(botao: MouseButton) -> InputEventMouseButton:
	var e := InputEventMouseButton.new()
	e.button_index = botao
	return e


func _ready() -> void:
	garantir_acoes()
	add_to_group(&"entradas")
	_montar_controles_toque()
	_atualizar_visibilidade_toque()


func _exit_tree() -> void:
	_soltar_toques()


func controles_toque_visiveis() -> bool:
	return _camada_toque != null and _camada_toque.visible


func consumir_arrasto_camera() -> Vector2:
	var delta := _arrasto_camera
	_arrasto_camera = Vector2.ZERO
	return delta


func _atualizar_visibilidade_toque() -> void:
	if _camada_toque == null:
		return
	var visivel := forcar_toque or DisplayServer.is_touchscreen_available()
	_camada_toque.visible = visivel
	if not visivel:
		_soltar_toques()


func _montar_controles_toque() -> void:
	_camada_toque = Control.new()
	_camada_toque.name = "ControlesToque"
	_camada_toque.set_anchors_preset(Control.PRESET_FULL_RECT)
	_camada_toque.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_camada_toque)

	_analogico = Control.new()
	_analogico.name = "Analogico"
	_analogico.set_anchors_preset(Control.PRESET_FULL_RECT)
	_analogico.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_analogico.draw.connect(_desenhar_analogico)
	_camada_toque.add_child(_analogico)

	_btn_saltar = _criar_botao_toque("Saltar", Vector2(-124.0, -124.0), Vector2(88.0, 88.0))
	_btn_agir = _criar_botao_toque("Agir", Vector2(-232.0, -104.0), Vector2(76.0, 76.0))


func _criar_botao_toque(rotulo: String, deslocamento: Vector2, tamanho: Vector2) -> Panel:
	var painel := Panel.new()
	painel.name = "Botao" + rotulo
	painel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	painel.anchor_left = 1.0
	painel.anchor_top = 1.0
	painel.anchor_right = 1.0
	painel.anchor_bottom = 1.0
	painel.offset_left = deslocamento.x
	painel.offset_top = deslocamento.y
	painel.offset_right = deslocamento.x + tamanho.x
	painel.offset_bottom = deslocamento.y + tamanho.y

	var estilo := StyleBoxFlat.new()
	estilo.bg_color = Color(1.0, 1.0, 1.0, 0.22)
	estilo.border_color = Color(1.0, 1.0, 1.0, 0.55)
	estilo.set_border_width_all(2)
	estilo.set_corner_radius_all(int(tamanho.x * 0.5))
	painel.add_theme_stylebox_override(&"panel", estilo)

	var texto := Label.new()
	texto.text = rotulo
	texto.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	texto.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	texto.set_anchors_preset(Control.PRESET_FULL_RECT)
	texto.mouse_filter = Control.MOUSE_FILTER_IGNORE
	painel.add_child(texto)

	_camada_toque.add_child(painel)
	return painel


func _input(evento: InputEvent) -> void:
	if _camada_toque == null or not _camada_toque.visible:
		return
	if evento is InputEventScreenTouch:
		_processar_toque(evento as InputEventScreenTouch)
	elif evento is InputEventScreenDrag:
		_processar_arrasto(evento as InputEventScreenDrag)


func _processar_toque(evento: InputEventScreenTouch) -> void:
	var idx: int = evento.index
	var pos: Vector2 = evento.position
	if evento.pressed:
		if _dedo_saltar == -1 and _btn_saltar.get_global_rect().has_point(pos):
			_dedo_saltar = idx
			Input.action_press(&"saltar")
			_atualizar_visual_botoes()
			return
		if _dedo_agir == -1 and _btn_agir.get_global_rect().has_point(pos):
			_dedo_agir = idx
			Input.action_press(&"agir")
			_atualizar_visual_botoes()
			return
		var meio_x: float = get_viewport().get_visible_rect().size.x * 0.5
		if pos.x < meio_x and _dedo_mover == -1:
			_dedo_mover = idx
			_origem_analogico = pos
			_ponteiro_analogico = pos
			_analogico.queue_redraw()
		elif pos.x >= meio_x and _dedo_camera == -1:
			_dedo_camera = idx
	else:
		if idx == _dedo_saltar:
			_dedo_saltar = -1
			Input.action_release(&"saltar")
			_atualizar_visual_botoes()
		elif idx == _dedo_agir:
			_dedo_agir = -1
			Input.action_release(&"agir")
			_atualizar_visual_botoes()
		elif idx == _dedo_mover:
			_dedo_mover = -1
			direcao_toque = Vector2.ZERO
			_limpar_acoes_movimento()
			_analogico.queue_redraw()
		elif idx == _dedo_camera:
			_dedo_camera = -1


func _processar_arrasto(evento: InputEventScreenDrag) -> void:
	if evento.index == _dedo_mover:
		var bruto: Vector2 = evento.position - _origem_analogico
		var limitado: Vector2 = bruto.limit_length(raio_analogico)
		_ponteiro_analogico = _origem_analogico + limitado
		direcao_toque = _aplicar_zona_morta(limitado / raio_analogico)
		_aplicar_acoes_movimento(direcao_toque)
		_analogico.queue_redraw()
	elif evento.index == _dedo_camera:
		_arrasto_camera += evento.relative
		camera_arrastada.emit(evento.relative)


func _aplicar_zona_morta(vetor: Vector2) -> Vector2:
	var mag: float = vetor.length()
	if mag <= zona_morta_toque:
		return Vector2.ZERO
	var escala: float = minf((mag - zona_morta_toque) / (1.0 - zona_morta_toque), 1.0)
	return (vetor / mag) * escala


func _aplicar_acoes_movimento(dir: Vector2) -> void:
	_atualizar_eixo_acao(&"mover_esquerda", &"mover_direita", dir.x)
	_atualizar_eixo_acao(&"mover_frente", &"mover_tras", dir.y)


func _atualizar_eixo_acao(neg: StringName, pos: StringName, valor: float) -> void:
	if valor < -0.001:
		Input.action_press(neg, minf(-valor, 1.0))
		Input.action_release(pos)
	elif valor > 0.001:
		Input.action_press(pos, minf(valor, 1.0))
		Input.action_release(neg)
	else:
		Input.action_release(neg)
		Input.action_release(pos)


func _limpar_acoes_movimento() -> void:
	Input.action_release(&"mover_esquerda")
	Input.action_release(&"mover_direita")
	Input.action_release(&"mover_frente")
	Input.action_release(&"mover_tras")


func _soltar_toques() -> void:
	if _dedo_mover != -1:
		_dedo_mover = -1
		direcao_toque = Vector2.ZERO
		_limpar_acoes_movimento()
	if _dedo_saltar != -1:
		_dedo_saltar = -1
		Input.action_release(&"saltar")
	if _dedo_agir != -1:
		_dedo_agir = -1
		Input.action_release(&"agir")
	_dedo_camera = -1
	_arrasto_camera = Vector2.ZERO
	if _analogico != null:
		_analogico.queue_redraw()
	_atualizar_visual_botoes()


func _atualizar_visual_botoes() -> void:
	if _btn_saltar != null:
		_btn_saltar.modulate = Color(1.0, 1.0, 1.0, 1.0) if _dedo_saltar != -1 else Color(1.0, 1.0, 1.0, 0.72)
	if _btn_agir != null:
		_btn_agir.modulate = Color(1.0, 1.0, 1.0, 1.0) if _dedo_agir != -1 else Color(1.0, 1.0, 1.0, 0.72)


func _desenhar_analogico() -> void:
	var centro: Vector2 = _origem_analogico
	var ponto: Vector2 = _ponteiro_analogico
	var alfa: float = 0.55
	if _dedo_mover == -1:
		var tela: Vector2 = _analogico.size
		centro = Vector2(130.0, maxf(tela.y - 130.0, 130.0))
		ponto = centro
		alfa = 0.25
	_analogico.draw_arc(centro, raio_analogico, 0.0, TAU, 32, Color(1.0, 1.0, 1.0, alfa), 2.5, true)
	_analogico.draw_circle(ponto, raio_analogico * 0.36, Color(1.0, 1.0, 1.0, alfa))
