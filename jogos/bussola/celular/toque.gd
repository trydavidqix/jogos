extends CanvasLayer
## Alavanca, câmera e botões. Manda as mesmas ações que jogador/entradas.gd já lê.

const EntradasScript := preload("res://jogador/entradas.gd")
const RAIO := 92.0
const ZONA := 0.16

var _entradas: Node
var _raiz: Control
var _alavanca: Control
var _botoes: Dictionary = {}
var _dedo_mover := -1
var _dedo_camera := -1
var _dedos_botao: Dictionary = {}
var _origem := Vector2.ZERO
var _ponto := Vector2.ZERO
var _pular_abertura := false
var _dica_pular: Label
var _usa_agir := false
var _dupla_ativa := false
var _busca := 0.0


func _ready() -> void:
	layer = 30
	EntradasScript.garantir_acoes()
	_garantir_entradas()
	_raiz = Control.new()
	_raiz.name = "Camada"
	_raiz.set_anchors_preset(Control.PRESET_FULL_RECT)
	_raiz.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_raiz)
	_alavanca = Control.new()
	_alavanca.name = "Alavanca"
	_alavanca.set_anchors_preset(Control.PRESET_FULL_RECT)
	_alavanca.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_alavanca.draw.connect(_desenhar_alavanca)
	_raiz.add_child(_alavanca)
	for nome: String in ["Pular", "Correr", "Agir", "Trocar"]:
		_botoes[nome] = _criar_botao(nome)
	_dica_pular = Label.new()
	_dica_pular.name = "DicaPular"
	_dica_pular.text = "Segure para pular"
	_dica_pular.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	_dica_pular.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_dica_pular.add_theme_font_size_override(&"font_size", 22)
	_dica_pular.add_theme_color_override(&"font_color", Color(1, 0.97, 0.9, 0.9))
	_raiz.add_child(_dica_pular)
	_esconder_toque_antigo()


func _exit_tree() -> void:
	_soltar_tudo()


func _process(delta: float) -> void:
	_esconder_toque_antigo()
	_busca -= delta
	if _busca <= 0.0:
		_busca = 0.35
		_usa_agir = _cena_usa_agir()
		var dupla := _dupla()
		_dupla_ativa = dupla != null and bool(dupla.ativa)
	_atualizar_visibilidade()
	_posicionar()
	if _pular_abertura:
		_segurar_escape(true)


func _input(evento: InputEvent) -> void:
	if _raiz == null or not _raiz.visible:
		return
	if evento is InputEventScreenTouch:
		_toque(evento as InputEventScreenTouch)
	elif evento is InputEventScreenDrag:
		_arrasto(evento as InputEventScreenDrag)


func _garantir_entradas() -> void:
	_entradas = get_tree().get_first_node_in_group(&"entradas")
	if _entradas != null:
		return
	_entradas = EntradasScript.new()
	_entradas.name = "Entradas"
	add_child(_entradas)


func _esconder_toque_antigo() -> void:
	if _entradas == null or not is_instance_valid(_entradas):
		_garantir_entradas()
	var antigo := _entradas.get_node_or_null("ControlesToque") as CanvasItem
	if antigo != null and antigo.visible:
		antigo.visible = false
	if _entradas.has_method("_soltar_toques") and antigo != null:
		# A camada antiga deixa de ler o toque quando fica invisível.
		pass


func _jogador() -> Node:
	return get_tree().get_first_node_in_group(&"jogador")


func _abertura_em_cena() -> bool:
	var cena := get_tree().current_scene
	return cena != null and cena.get("em_cena") == true


func _dupla() -> Node:
	return _achar_com(get_tree().root, "trocar")


func _achar_com(no: Node, metodo: String) -> Node:
	if no.has_method(metodo) and no.get("ativa") != null:
		return no
	for filho: Node in no.get_children():
		var achado := _achar_com(filho, metodo)
		if achado != null:
			return achado
	return null


func _cena_usa_agir() -> bool:
	return _tem_pista(get_tree().root)


func _tem_pista(no: Node) -> bool:
	if no.has_method("pista"):
		return true
	for filho: Node in no.get_children():
		if _tem_pista(filho):
			return true
	return false


func _atualizar_visibilidade() -> void:
	var abertura := _abertura_em_cena()
	var jogador := _jogador()
	var anda: bool = jogador != null and jogador.is_visible_in_tree() and jogador.process_mode != Node.PROCESS_MODE_DISABLED
	var pai: Node = jogador.get_parent() if jogador != null else null
	if pai != null and pai.process_mode == Node.PROCESS_MODE_DISABLED:
		anda = false
	_raiz.visible = abertura or anda
	_alavanca.visible = anda
	_mostrar("Pular", anda)
	_mostrar("Correr", anda)
	_mostrar("Agir", anda and _usa_agir)
	_mostrar("Trocar", anda and _dupla_ativa)
	_dica_pular.visible = abertura and not anda
	if not _raiz.visible:
		_soltar_tudo()
	elif not anda:
		_soltar_movimento()


func _mostrar(nome: String, visivel: bool) -> void:
	var botao: Panel = _botoes[nome]
	if botao.visible and not visivel and _dedos_botao.has(nome):
		_soltar_botao(nome)
	botao.visible = visivel


func _margens() -> Vector4:
	var vista := _raiz.size
	var janela := Vector2(DisplayServer.window_get_size())
	var segura := DisplayServer.get_display_safe_area()
	var escala := Vector2(
		vista.x / maxf(janela.x, 1.0),
		vista.y / maxf(janela.y, 1.0)
	)
	var esquerda := maxf(18.0, float(segura.position.x) * escala.x)
	var cima := maxf(12.0, float(segura.position.y) * escala.y)
	var direita := maxf(18.0, float(janela.x - segura.end.x) * escala.x)
	var baixo := maxf(16.0, float(janela.y - segura.end.y) * escala.y)
	return Vector4(esquerda, cima, direita, baixo)


func _lado_botao() -> float:
	var vista := _raiz.size
	var janela := Vector2(DisplayServer.window_get_size())
	var pontos := 52.0
	var escala_tela := maxf(DisplayServer.screen_get_scale(), 1.0)
	var vista_por_ponto := (vista.y / maxf(janela.y, 1.0)) * escala_tela
	return maxf(88.0, pontos * vista_por_ponto)


func _posicionar() -> void:
	if _raiz.size.x < 2.0:
		return
	var m := _margens()
	var lado := _lado_botao()
	var folga := 16.0
	var base := _raiz.size.y - m.w
	var direita := _raiz.size.x - m.z
	var ordem: Array[String] = []
	for nome: String in ["Trocar", "Agir", "Correr", "Pular"]:
		if (_botoes[nome] as Panel).visible:
			ordem.append(nome)
	var x := direita
	for i: int in ordem.size():
		var nome: String = ordem[i]
		var botao: Panel = _botoes[nome]
		var alto := lado if nome != "Pular" else lado
		x -= alto
		var y := base - alto
		if nome == "Agir" or nome == "Trocar":
			y -= alto * 0.18
		botao.position = Vector2(x, y)
		botao.size = Vector2(alto, alto)
		_arredondar(botao, alto)
		x -= folga
	if _dica_pular.visible:
		_dica_pular.position = Vector2(_raiz.size.x - m.z - 280.0, _raiz.size.y - m.w - 48.0)
		_dica_pular.size = Vector2(260.0, 36.0)
	_alavanca.queue_redraw()


func _criar_botao(rotulo: String) -> Panel:
	var painel := Panel.new()
	painel.name = "Botao" + rotulo
	painel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var texto := Label.new()
	texto.name = "Rotulo"
	texto.text = rotulo
	texto.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	texto.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	texto.set_anchors_preset(Control.PRESET_FULL_RECT)
	texto.mouse_filter = Control.MOUSE_FILTER_IGNORE
	texto.add_theme_font_size_override(&"font_size", 22)
	texto.add_theme_color_override(&"font_color", Color(1, 0.97, 0.9))
	painel.add_child(texto)
	_raiz.add_child(painel)
	_arredondar(painel, 88.0)
	painel.modulate = Color(1, 1, 1, 0.78)
	return painel


func _arredondar(painel: Panel, lado: float) -> void:
	var estilo := StyleBoxFlat.new()
	estilo.bg_color = Color(0.08, 0.16, 0.22, 0.55)
	estilo.border_color = Color(1, 0.94, 0.78, 0.8)
	estilo.set_border_width_all(3)
	estilo.set_corner_radius_all(int(lado * 0.5))
	painel.add_theme_stylebox_override(&"panel", estilo)


func _toque(evento: InputEventScreenTouch) -> void:
	var idx := evento.index
	var pos := evento.position
	if evento.pressed:
		if _abertura_em_cena() and _na_faixa_pular(pos):
			_pular_abertura = true
			_segurar_escape(true)
			get_viewport().set_input_as_handled()
			return
		for nome: String in _botoes:
			var botao: Panel = _botoes[nome]
			if botao.visible and botao.get_global_rect().grow(8.0).has_point(pos) and not _dedos_botao.has(nome):
				_dedos_botao[nome] = idx
				_apertar(nome, true)
				botao.modulate = Color(1, 1, 1, 1)
				get_viewport().set_input_as_handled()
				return
		if _sobre_convite(pos):
			return
		var meio := _raiz.size.x * 0.5
		if pos.x < meio and _dedo_mover == -1 and _alavanca.visible:
			_dedo_mover = idx
			_origem = pos
			_ponto = pos
			_alavanca.queue_redraw()
			get_viewport().set_input_as_handled()
		elif pos.x >= meio and _dedo_camera == -1 and _alavanca.visible:
			_dedo_camera = idx
			get_viewport().set_input_as_handled()
	else:
		if _pular_abertura and _abertura_em_cena():
			_pular_abertura = false
			_segurar_escape(false)
		for nome: String in _dedos_botao.keys():
			if int(_dedos_botao[nome]) == idx:
				_soltar_botao(nome)
				get_viewport().set_input_as_handled()
				return
		if idx == _dedo_mover:
			_dedo_mover = -1
			_soltar_movimento()
			_alavanca.queue_redraw()
		elif idx == _dedo_camera:
			_dedo_camera = -1


func _arrasto(evento: InputEventScreenDrag) -> void:
	if evento.index == _dedo_mover:
		var bruto := evento.position - _origem
		var limitado := bruto.limit_length(RAIO)
		_ponto = _origem + limitado
		_aplicar_direcao(_zona(limitado / RAIO))
		_alavanca.queue_redraw()
		get_viewport().set_input_as_handled()
	elif evento.index == _dedo_camera:
		if _entradas != null:
			_entradas.set("_arrasto_camera", Vector2(_entradas.get("_arrasto_camera")) + evento.relative)
		get_viewport().set_input_as_handled()


func _na_faixa_pular(pos: Vector2) -> bool:
	var m := _margens()
	return pos.x > _raiz.size.x - m.z - 280.0 and pos.y > _raiz.size.y - m.w - 70.0


func _sobre_convite(pos: Vector2) -> bool:
	return _convite_em(get_tree().root, pos)


func _convite_em(no: Node, pos: Vector2) -> bool:
	if no.get("acao") is Rect2:
		var area: Rect2 = no.acao
		if area.size.x > 1.0 and area.has_point(pos):
			return true
	if no.get("pular") is Rect2:
		var salto: Rect2 = no.pular
		if salto.size.x > 1.0 and salto.has_point(pos):
			return true
	for filho: Node in no.get_children():
		if _convite_em(filho, pos):
			return true
	return false


func _zona(vetor: Vector2) -> Vector2:
	var mag := vetor.length()
	if mag <= ZONA:
		return Vector2.ZERO
	var escala := minf((mag - ZONA) / (1.0 - ZONA), 1.0)
	return (vetor / mag) * escala


func _aplicar_direcao(dir: Vector2) -> void:
	_eixo(&"mover_esquerda", &"mover_direita", dir.x)
	_eixo(&"mover_frente", &"mover_tras", dir.y)


func _eixo(neg: StringName, pos: StringName, valor: float) -> void:
	if valor < -0.001:
		Input.action_press(neg, minf(-valor, 1.0))
		Input.action_release(pos)
	elif valor > 0.001:
		Input.action_press(pos, minf(valor, 1.0))
		Input.action_release(neg)
	else:
		Input.action_release(neg)
		Input.action_release(pos)


func _apertar(nome: String, ligado: bool) -> void:
	var acao := {"Pular": &"saltar", "Correr": &"correr", "Agir": &"agir", "Trocar": &"trocar"}[nome] as StringName
	if not InputMap.has_action(acao):
		return
	if ligado:
		Input.action_press(acao)
	else:
		Input.action_release(acao)


func _soltar_botao(nome: String) -> void:
	_dedos_botao.erase(nome)
	_apertar(nome, false)
	(_botoes[nome] as Panel).modulate = Color(1, 1, 1, 0.78)


func _soltar_movimento() -> void:
	for acao: StringName in [&"mover_esquerda", &"mover_direita", &"mover_frente", &"mover_tras"]:
		Input.action_release(acao)


func _soltar_tudo() -> void:
	_dedo_mover = -1
	_dedo_camera = -1
	_soltar_movimento()
	for nome: String in _dedos_botao.keys():
		_soltar_botao(nome)
	if _pular_abertura:
		_pular_abertura = false
		_segurar_escape(false)
	if _alavanca != null:
		_alavanca.queue_redraw()


func _segurar_escape(ligado: bool) -> void:
	var tecla := InputEventKey.new()
	tecla.keycode = KEY_ESCAPE
	tecla.physical_keycode = KEY_ESCAPE
	tecla.pressed = ligado
	Input.parse_input_event(tecla)


func _desenhar_alavanca() -> void:
	if not _alavanca.visible:
		return
	var m := _margens()
	var centro := _origem
	var ponto := _ponto
	var alfa := 0.62
	if _dedo_mover == -1:
		centro = Vector2(m.x + RAIO + 8.0, _raiz.size.y - m.w - RAIO - 8.0)
		ponto = centro
		alfa = 0.34
	_alavanca.draw_circle(centro, RAIO, Color(0.08, 0.16, 0.22, alfa * 0.55))
	_alavanca.draw_arc(centro, RAIO, 0.0, TAU, 40, Color(1, 0.94, 0.78, alfa), 3.0, true)
	_alavanca.draw_circle(ponto, RAIO * 0.38, Color(1, 0.97, 0.9, alfa))
