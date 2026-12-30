extends CanvasLayer
## Alavanca, câmera e botões. Manda as mesmas ações que jogador/entradas.gd já lê.

const EntradasScript := preload("res://jogador/entradas.gd")
const Avisos := preload("res://celular/avisos.gd")
const RAIO := 92.0
const ZONA := 0.16
const FONTE_BOTAO := 17.0
const FONTE_BOTAO_MIN := 13.0
const ALVO_MIN := 44.0
const FOLGA_TEXTO := 0.10
const NOMES_CIRCULO := ["Pular", "Correr", "Agir", "Trocar"]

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
var _pesca_ativa := false
var _no_barco := false
var _pode_voltar := false
var _pode_caderno := false
var _busca := 0.0
var _pular_cena: Label
var _cena_pular: Node
var _ouve_pular := false
var buscas_pular_cena := 0


func _ready() -> void:
	layer = 30
	# Depois de avisos.gd (80), para o nome caber no círculo sem voltar a 17.
	process_priority = 100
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
	for nome: String in ["Pular", "Correr", "Agir", "Trocar", "Voltar", "Caderno", "PularCena"]:
		_botoes[nome] = _criar_botao(nome)
	_dica_pular = Label.new()
	_dica_pular.name = "DicaPular"
	_dica_pular.text = "Segure para pular"
	_dica_pular.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	_dica_pular.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_dica_pular.add_theme_font_size_override(&"font_size", _fonte(22))
	_dica_pular.add_theme_color_override(&"font_color", Color(1, 0.97, 0.9, 0.9))
	_raiz.add_child(_dica_pular)
	_esconder_toque_antigo()


func _exit_tree() -> void:
	_desligar_ouve_pular()
	_soltar_tudo()


func _process(delta: float) -> void:
	_esconder_toque_antigo()
	_usa_agir = _cena_le_agir()
	_dupla_ativa = _cena_le_trocar()
	_pesca_ativa = _pesca_em_curso()
	_no_barco = _barco_conduzido()
	_pode_voltar = _cena_le_voltar()
	_pode_caderno = _cena_le_caderno()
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
	if antigo == null:
		return
	# Mantém a camada "visível" para a pesca reconhecer o toque, sem desenhar os botões velhos.
	antigo.visible = true
	for filho: Node in antigo.get_children():
		if filho is CanvasItem:
			(filho as CanvasItem).visible = false
	_entradas.set_process_input(false)


func _jogador() -> Node:
	return get_tree().get_first_node_in_group(&"jogador")


func _abertura_em_cena() -> bool:
	var cena := get_tree().current_scene
	if cena != null and cena.get("em_cena") == true:
		return true
	var raiz := get_tree().root
	return _abertura_em(raiz)


func _abertura_em(no: Node) -> bool:
	if no.get("em_cena") == true and no.get("pulou") != null:
		return true
	for filho: Node in no.get_children():
		if _abertura_em(filho):
			return true
	return false


func _dupla() -> Node:
	return _achar_dupla(get_tree().root)


func _achar_dupla(no: Node) -> Node:
	if no.has_method("trocar") and no.get("ativa") != null:
		return no
	for filho: Node in no.get_children():
		var achado := _achar_dupla(filho)
		if achado != null:
			return achado
	return null


func _cena_le_trocar() -> bool:
	return _alguma_dupla_ativa(get_tree().root)


func _alguma_dupla_ativa(no: Node) -> bool:
	if no.has_method("trocar") and no.get("ativa") == true:
		return true
	for filho: Node in no.get_children():
		if _alguma_dupla_ativa(filho):
			return true
	return false


func _cena_le_agir() -> bool:
	if _pesca_perto_ou_ativa():
		return true
	if _pista_visivel(get_tree().root):
		return true
	if _gesto_visivel(get_tree().root):
		return true
	var jogador := _jogador()
	if jogador != null:
		var estado: Variant = jogador.get("estado")
		# NADANDO = 6, ESCALANDO = 7: o menino lê Agir para sair ou firmar.
		if estado != null and int(estado) in [Jogador.Estado.NADANDO, Jogador.Estado.ESCALANDO]:
			return true
	if _barco_perto():
		return true
	return false


func _pesca() -> Node:
	return _achar_pesca(get_tree().root)


func _achar_pesca(no: Node) -> Node:
	if no.get("lance") != null and no.has_method("perto") and no.has_method("comecar"):
		return no
	for filho: Node in no.get_children():
		var achado := _achar_pesca(filho)
		if achado != null:
			return achado
	return null


func _pesca_em_curso() -> bool:
	var pesca := _pesca()
	if pesca == null or pesca.process_mode == Node.PROCESS_MODE_DISABLED:
		return false
	var lance: Variant = pesca.get("lance")
	return lance != null and lance.fase != &"livre"


func _pesca_perto_ou_ativa() -> bool:
	var pesca := _pesca()
	if pesca == null or pesca.process_mode == Node.PROCESS_MODE_DISABLED:
		return false
	if bool(pesca.get("aberto")):
		return false
	var lance: Variant = pesca.get("lance")
	if lance != null and lance.fase != &"livre":
		return true
	return pesca.has_method("perto") and bool(pesca.perto())


func _cena_le_caderno() -> bool:
	var pesca := _pesca()
	if pesca == null or pesca.process_mode == Node.PROCESS_MODE_DISABLED:
		return false
	if bool(pesca.get("aberto")):
		return true
	var painel: Variant = pesca.get("painel")
	return painel != null and bool(painel.visible)


func _cena_le_voltar() -> bool:
	if _abertura_em_cena():
		return false
	if _pesca_em_curso():
		return true
	var pesca := _pesca()
	if pesca != null and bool(pesca.get("aberto")):
		return true
	if _festa_pede_voltar(get_tree().root):
		return true
	if _oficina_pede_voltar(get_tree().root):
		return true
	if get_tree().paused:
		return true
	return false


func _festa_pede_voltar(no: Node) -> bool:
	var modo: Variant = no.get("modo")
	if modo is String and no.get("convite") != null and str(modo) in ["cozinha", "prato", "velas", "palmas"]:
		return true
	for filho: Node in no.get_children():
		if _festa_pede_voltar(filho):
			return true
	return false


func _oficina_pede_voltar(no: Node) -> bool:
	var modo: Variant = no.get("modo")
	if modo is StringName and no.get("gesto") != null and modo in [&"porta", &"sala", &"olhar"]:
		return true
	for filho: Node in no.get_children():
		if _oficina_pede_voltar(filho):
			return true
	return false


func _pista_visivel(no: Node) -> bool:
	if no.has_method("pista") and no.is_physics_processing():
		var p: Variant = no.pista()
		if p is String and str(p) != "":
			return true
	for filho: Node in no.get_children():
		if _pista_visivel(filho):
			return true
	return false


func _gesto_visivel(no: Node) -> bool:
	var gesto: Variant = no.get("gesto")
	if gesto is Object and gesto.get("acao") is String and str(gesto.acao) != "":
		return true
	for filho: Node in no.get_children():
		if _gesto_visivel(filho):
			return true
	return false


func _barco() -> Node:
	return _achar_barco(get_tree().root)


func _achar_barco(no: Node) -> Node:
	if no is CharacterBody3D and no.get("piloto") != null and no.has_method("embarcar"):
		return no
	for filho: Node in no.get_children():
		var achado := _achar_barco(filho)
		if achado != null:
			return achado
	return null


func _barco_conduzido() -> bool:
	var barco := _barco()
	return barco != null and barco.get("piloto") != null and barco.is_physics_processing()


func _barco_perto() -> bool:
	var barco := _barco()
	var jogador := _jogador() as Node3D
	if barco == null or jogador == null:
		return false
	if barco.get("piloto") != null:
		return not bool(barco.get("preso_a_bordo"))
	return jogador.global_position.distance_to((barco as Node3D).global_position) <= 3.2


func _jogador_anda() -> bool:
	var jogador := _jogador()
	if jogador == null:
		return false
	if not jogador.is_visible_in_tree():
		return false
	if jogador.process_mode == Node.PROCESS_MODE_DISABLED:
		return false
	if not jogador.is_physics_processing():
		return false
	var pai: Node = jogador.get_parent()
	if pai != null and pai.process_mode == Node.PROCESS_MODE_DISABLED:
		return false
	return true


func _atualizar_visibilidade() -> void:
	var abertura := _abertura_em_cena()
	var anda := _jogador_anda()
	var pesca := _pesca_em_curso()
	var barco := _no_barco
	_raiz.visible = abertura or anda or pesca or barco or _pode_voltar or _pode_caderno or _usa_agir
	_alavanca.visible = (anda or barco) and not pesca
	_mostrar("Pular", anda and not pesca and not barco)
	_mostrar("Correr", anda and not pesca and not barco)
	_mostrar("Agir", _usa_agir and not abertura)
	_mostrar("Trocar", _dupla_ativa and not abertura)
	_mostrar("Voltar", _pode_voltar)
	_mostrar("Caderno", _pode_caderno)
	_mostrar("PularCena", abertura)
	_dica_pular.visible = abertura
	# process_priority 100 corre depois de avisos.gd (80). Na segunda abertura a
	# dica ainda estava escondida quando os avisos procuraram o duplicado.
	if abertura:
		_ligar_ouve_pular()
		_esconder_pular_guardado()
	else:
		_desligar_ouve_pular()
	if not _raiz.visible:
		_soltar_tudo()
	elif not _alavanca.visible:
		_soltar_movimento()


func _ligar_ouve_pular() -> void:
	if _ouve_pular:
		return
	var arvore := get_tree()
	if arvore != null and not arvore.node_added.is_connected(_ao_no_pular):
		arvore.node_added.connect(_ao_no_pular)
	_ouve_pular = true


func _desligar_ouve_pular() -> void:
	if _ouve_pular:
		var arvore := get_tree()
		if arvore != null and arvore.node_added.is_connected(_ao_no_pular):
			arvore.node_added.disconnect(_ao_no_pular)
	_ouve_pular = false
	_pular_cena = null
	_cena_pular = null


func _ao_no_pular(no: Node) -> void:
	if _pular_cena != null and is_instance_valid(_pular_cena):
		if no is Label and no != _dica_pular:
			var rotulo := no as Label
			if rotulo.text == "Segure para pular" or rotulo.text.ends_with("para pular"):
				rotulo.visible = false
				_pular_cena = rotulo
		return
	_pular_cena = null


func _esconder_pular_guardado() -> void:
	var cena := get_tree().current_scene
	var precisa := (
		_pular_cena == null
		or not is_instance_valid(_pular_cena)
		or cena != _cena_pular
	)
	if precisa:
		_procurar_pular_da_cena()
		_cena_pular = cena
	if _pular_cena != null and is_instance_valid(_pular_cena):
		_pular_cena.visible = false


func _procurar_pular_da_cena() -> void:
	buscas_pular_cena += 1
	_pular_cena = null
	_esconder_pular_da_cena(get_tree().root)


func _esconder_pular_da_cena(no: Node) -> void:
	if no is Label and no != _dica_pular:
		var rotulo := no as Label
		if rotulo.text == "Segure para pular" or rotulo.text.ends_with("para pular"):
			rotulo.visible = false
			_pular_cena = rotulo
	for filho: Node in no.get_children():
		_esconder_pular_da_cena(filho)


func _mostrar(nome: String, visivel: bool) -> void:
	var botao: Panel = _botoes[nome]
	if botao.visible and not visivel and _dedos_botao.has(nome):
		_soltar_botao(nome)
	botao.visible = visivel


func _margens() -> Vector4:
	var vista := _raiz.size
	var janela := Vector2(DisplayServer.window_get_size())
	if janela.x < 200.0 or janela.y < 200.0:
		janela = vista
	var segura := DisplayServer.get_display_safe_area()
	if segura.size.x < 2 or segura.size.y < 2:
		segura = Rect2i(Vector2i.ZERO, Vector2i(janela))
	var escala := Vector2(
		vista.x / maxf(janela.x, 1.0),
		vista.y / maxf(janela.y, 1.0)
	)
	var esquerda := maxf(18.0, float(segura.position.x) * escala.x)
	var cima := maxf(12.0, float(segura.position.y) * escala.y)
	var direita := maxf(18.0, float(janela.x - segura.end.x) * escala.x)
	var baixo := maxf(16.0, float(janela.y - segura.end.y) * escala.y)
	# iPhone deitado: a ilha e a barra de casa pedem folga mesmo sem área segura do sistema.
	if vista.x / maxf(vista.y, 1.0) > 1.8:
		esquerda = maxf(esquerda, 48.0)
		direita = maxf(direita, 48.0)
		baixo = maxf(baixo, 21.0)
	return Vector4(esquerda, cima, direita, baixo)


func _fonte(base: int) -> int:
	var alvo: Node = _raiz if _raiz != null else self
	return Avisos.tamanho_fonte(base, alvo)


func _px_por_ponto() -> float:
	var vista := _raiz.size
	# Foto em SubViewport no tamanho do aparelho: 3 px/pt no iPhone largo, 2 no iPad.
	if vista.x >= 2300.0 and vista.y >= 1000.0:
		return 3.0 if vista.x / maxf(vista.y, 1.0) > 1.8 else 2.0
	if vista.x >= 2400.0 or vista.y >= 1800.0:
		return 3.0 if vista.x / maxf(vista.y, 1.0) > 1.8 else 2.0
	# iPhone 1334x750: 2 px por ponto.
	if vista.x >= 1300.0 and vista.x < 1600.0 and vista.y >= 700.0 and vista.y < 900.0:
		return 2.0
	var janela := Vector2(DisplayServer.window_get_size())
	if janela.x < 200.0 or janela.y < 200.0:
		janela = vista
	var escala := maxf(DisplayServer.screen_get_scale(), 1.0)
	return escala * (vista.y / maxf(janela.y, 1.0))


func _fonte_px(pontos: float) -> int:
	return maxi(1, int(round(pontos * _px_por_ponto())))


func _rotulo_de(nome: String) -> Label:
	return (_botoes[nome] as Panel).get_node_or_null("Rotulo") as Label


func _largura_texto(rotulo: Label, fonte_px: int) -> float:
	if rotulo == null:
		return 0.0
	var fonte: Font = rotulo.get_theme_font(&"font")
	if fonte == null:
		fonte = ThemeDB.fallback_font
	if fonte == null:
		return float(fonte_px) * float(rotulo.text.length()) * 0.6
	return fonte.get_string_size(rotulo.text, HORIZONTAL_ALIGNMENT_LEFT, -1, fonte_px).x


func _lado_minimo_nome(nome: String, fonte_px: int) -> float:
	var rotulo := _rotulo_de(nome)
	var texto := _largura_texto(rotulo, fonte_px)
	# 10% de folga de cada lado: o nome ocupa no máximo 80% da largura.
	return texto / (1.0 - 2.0 * FOLGA_TEXTO)


func _lado_botao() -> float:
	return maxf(ALVO_MIN * _px_por_ponto(), 88.0)


func _cabe_na_area(lado: float, folga: float, fonte_px: int) -> bool:
	var m := _margens()
	var vista := _raiz.size
	if lado < ALVO_MIN * _px_por_ponto() - 0.5:
		return false
	if m.y + lado > vista.y - m.w + 0.5:
		return false
	var ordem := 0
	for nome: String in NOMES_CIRCULO:
		if (_botoes[nome] as Panel).visible:
			ordem += 1
	if ordem > 0:
		var largura := float(ordem) * lado + float(maxi(ordem - 1, 0)) * folga
		var livre := vista.x - m.x - m.z - (RAIO * 2.0 + 24.0)
		if largura > livre + 0.5:
			return false
		if m.w + lado * 1.18 > vista.y - m.y + 0.5:
			return false
	if (_botoes["PularCena"] as Panel).visible:
		var w := maxf(lado * 1.7, _lado_minimo_nome("PularCena", fonte_px))
		if w > vista.x - m.x - m.z + 0.5:
			return false
	if (_botoes["Voltar"] as Panel).visible:
		var wv := maxf(lado * 1.45, _lado_minimo_nome("Voltar", fonte_px))
		if m.x + wv > vista.x - m.z + 0.5:
			return false
	if (_botoes["Caderno"] as Panel).visible:
		var wc := maxf(lado * 1.55, _lado_minimo_nome("Caderno", fonte_px))
		if wc > vista.x - m.x - m.z + 0.5:
			return false
	return true


func _escolher_medidas() -> Vector3:
	# x = lado do círculo, y = folga entre botões, z = tamanho da letra em px.
	var px := _px_por_ponto()
	var fonte_pt := FONTE_BOTAO
	while fonte_pt >= FONTE_BOTAO_MIN - 0.01:
		var fonte_px := _fonte_px(fonte_pt)
		var lado := maxf(ALVO_MIN * px, 52.0 * px)
		for nome: String in _botoes:
			if not (_botoes[nome] as Panel).visible:
				continue
			var precisa := _lado_minimo_nome(nome, fonte_px)
			if nome in NOMES_CIRCULO:
				lado = maxf(lado, precisa)
			else:
				# Pílula: a altura acompanha o círculo; a largura cresce à parte.
				lado = maxf(lado, ALVO_MIN * px)
		var folga := maxf(10.0 * px, lado * 0.12)
		if _cabe_na_area(lado, folga, fonte_px):
			return Vector3(lado, folga, float(fonte_px))
		fonte_pt -= 1.0
	var fonte_px_min := _fonte_px(FONTE_BOTAO_MIN)
	var lado_min := maxf(ALVO_MIN * px, 52.0 * px)
	for nome2: String in _botoes:
		if not (_botoes[nome2] as Panel).visible:
			continue
		if nome2 in NOMES_CIRCULO:
			lado_min = maxf(lado_min, _lado_minimo_nome(nome2, fonte_px_min))
	var folga_min := maxf(6.0 * px, 8.0)
	return Vector3(lado_min, folga_min, float(fonte_px_min))


func _posicionar() -> void:
	if _raiz.size.x < 2.0:
		return
	var m := _margens()
	var medidas := _escolher_medidas()
	var lado := medidas.x
	var folga := medidas.y
	var fonte_px := int(medidas.z)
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
		x -= lado
		var y := base - lado
		if nome == "Agir" or nome == "Trocar":
			y -= lado * 0.18
		botao.position = Vector2(x, y)
		botao.size = Vector2(lado, lado)
		_arredondar(botao, lado)
		x -= folga
	if (_botoes["PularCena"] as Panel).visible:
		var pular: Panel = _botoes["PularCena"]
		(_botoes["PularCena"] as Panel).get_node("Rotulo").text = "Pular"
		pular.size = Vector2(maxf(lado * 1.7, _lado_minimo_nome("PularCena", fonte_px)), lado)
		pular.position = Vector2(direita - pular.size.x, base - lado)
		_arredondar(pular, lado)
	if (_botoes["Voltar"] as Panel).visible:
		var voltar: Panel = _botoes["Voltar"]
		voltar.size = Vector2(maxf(lado * 1.45, _lado_minimo_nome("Voltar", fonte_px)), lado)
		voltar.position = Vector2(m.x, m.y)
		_arredondar(voltar, lado)
	if (_botoes["Caderno"] as Panel).visible:
		var caderno: Panel = _botoes["Caderno"]
		caderno.size = Vector2(maxf(lado * 1.55, _lado_minimo_nome("Caderno", fonte_px)), lado)
		caderno.position = Vector2(direita - caderno.size.x, m.y)
		_arredondar(caderno, lado)
	if _dica_pular.visible:
		var fonte := _fonte(22)
		_dica_pular.add_theme_font_size_override(&"font_size", fonte)
		var largura := maxf(260.0, float(fonte) * 12.0)
		_dica_pular.position = Vector2(_raiz.size.x - m.z - largura - 20.0, _raiz.size.y - m.w - lado - float(fonte) - 28.0)
		_dica_pular.size = Vector2(largura, float(fonte) + 14.0)
	for nome_fonte: String in _botoes:
		var rotulo := _rotulo_de(nome_fonte)
		if rotulo != null:
			rotulo.add_theme_font_size_override(&"font_size", fonte_px)
			rotulo.clip_text = false
	_alavanca.queue_redraw()


func _criar_botao(rotulo: String) -> Panel:
	var painel := Panel.new()
	painel.name = "Botao" + rotulo
	painel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	painel.visible = false
	var texto := Label.new()
	texto.name = "Rotulo"
	texto.text = "Pular" if rotulo == "PularCena" else rotulo
	texto.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	texto.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	texto.set_anchors_preset(Control.PRESET_FULL_RECT)
	texto.mouse_filter = Control.MOUSE_FILTER_IGNORE
	texto.add_theme_font_size_override(&"font_size", _fonte(22))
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
		for nome: String in _botoes:
			var botao: Panel = _botoes[nome]
			if botao.visible and botao.get_global_rect().grow(8.0).has_point(pos) and not _dedos_botao.has(nome):
				_dedos_botao[nome] = idx
				_apertar(nome, true)
				botao.modulate = Color(1, 1, 1, 1)
				get_viewport().set_input_as_handled()
				return
		if _sobre_convite(pos) or _sobre_pesca(pos):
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
	if no.get("area") is Rect2:
		var gesto: Rect2 = no.area
		if gesto.size.x > 1.0 and gesto.has_point(pos):
			return true
	for filho: Node in no.get_children():
		if _convite_em(filho, pos):
			return true
	return false


func _sobre_pesca(pos: Vector2) -> bool:
	var pesca := _pesca()
	if pesca == null:
		return false
	var painel: Variant = pesca.get("painel")
	if painel == null:
		return false
	var escala: float = float(painel.get("escala")) if painel.get("escala") != null else 1.0
	var p := pos / maxf(escala, 0.001)
	for chave: String in ["voltar", "botao", "pesca"]:
		var r: Variant = painel.get(chave)
		if r is Rect2 and (r as Rect2).size.x > 1.0 and (r as Rect2).has_point(p):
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
	if nome == "PularCena":
		_pular_abertura = ligado
		_segurar_escape(ligado)
		return
	if nome == "Voltar":
		_segurar_escape(ligado)
		if not ligado:
			_pulsar_caderno_se_aberto()
		return
	if nome == "Caderno":
		if ligado:
			_pulsar_tecla(KEY_C)
		return
	var mapa := {"Pular": &"saltar", "Correr": &"correr", "Agir": &"agir", "Trocar": &"trocar"}
	if not mapa.has(nome):
		return
	var acao: StringName = mapa[nome]
	if not InputMap.has_action(acao):
		return
	if ligado:
		Input.action_press(acao)
	else:
		Input.action_release(acao)


func _pulsar_caderno_se_aberto() -> void:
	var pesca := _pesca()
	if pesca != null and bool(pesca.get("aberto")):
		_pulsar_tecla(KEY_C)


func _pulsar_tecla(codigo: Key) -> void:
	for ligado: bool in [true, false]:
		var tecla := InputEventKey.new()
		tecla.keycode = codigo
		tecla.physical_keycode = codigo
		tecla.pressed = ligado
		Input.parse_input_event(tecla)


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


func botao_visivel(nome: String) -> bool:
	return _botoes.has(nome) and (_botoes[nome] as Panel).visible


func retangulo_botao(nome: String) -> Rect2:
	if not _botoes.has(nome):
		return Rect2()
	return (_botoes[nome] as Panel).get_global_rect()


func centro_alavanca() -> Vector2:
	var m := _margens()
	return Vector2(m.x + RAIO + 8.0, _raiz.size.y - m.w - RAIO - 8.0)
