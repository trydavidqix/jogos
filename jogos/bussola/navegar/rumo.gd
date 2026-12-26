extends Node

## Coordena os tres objetos de navegacao noturna: carta nautica, bussola presa
## ao barco e lanterna de oleo no mastro. Cria as acoes `mapa` e `lanterna`,
## ignora teclas ja premidas e emite dicas curtas em PT-BR uma unica vez cada.

signal dica(texto: String)

const _CartaScript := preload("res://navegar/carta.gd")
const _BussolaScript := preload("res://navegar/bussola_mao.gd")
const _LanternaScript := preload("res://navegar/lanterna.gd")

const APARELHO_TECLADO: int = 0
const APARELHO_XBOX: int = 1
const APARELHO_PS: int = 2
const APARELHO_TOQUE: int = 3

var carta: Carta = null
var bussola: BussolaMao = null
var lanterna: Lanterna = null

var barco: Node3D = null
var camera: Camera3D = null
var destino: Vector3 = Vector3.ZERO
var ativo: bool = true
## As dicas so contam depois de o barco andar
var dicas_ligadas: bool = true
var aparelho_atual: int = APARELHO_TECLADO

var _mapa_antes: bool = false
var _lanterna_antes: bool = false
var _dpad_baixo_antes: bool = false
var _dpad_evento_ativo: bool = false
var _tecla_l_antes: bool = false

var _dicas_vistas: Dictionary = {}
var _tempo_navegando: float = 0.0
var _tempo_no_rumo: float = 0.0
var _ja_abriu_mapa: bool = false


static func garantir_acoes() -> void:
	_criar_acao(&"mapa", 0.2, [
		_tecla(KEY_M),
		_botao_controle(JOY_BUTTON_Y),
	])
	_criar_acao(&"lanterna", 0.2, [
		_tecla(KEY_L),
		_botao_controle(JOY_BUTTON_DPAD_DOWN),
	])
	# Garante `agir` quando rodado fora do jogo completo
	if not InputMap.has_action(&"agir"):
		_criar_acao(&"agir", 0.2, [
			_tecla(KEY_E),
			_tecla(KEY_F),
			_botao_controle(JOY_BUTTON_X),
		])


static func _criar_acao(nome: StringName, zona_morta: float, eventos: Array) -> void:
	if not InputMap.has_action(nome):
		InputMap.add_action(nome, zona_morta)
	for item: Variant in eventos:
		var ev: InputEvent = item as InputEvent
		if ev != null and not InputMap.action_has_event(nome, ev):
			InputMap.action_add_event(nome, ev)


static func _tecla(codigo: Key) -> InputEventKey:
	var e: InputEventKey = InputEventKey.new()
	e.physical_keycode = codigo
	return e


static func _botao_controle(botao: JoyButton) -> InputEventJoypadButton:
	var e: InputEventJoypadButton = InputEventJoypadButton.new()
	e.device = -1
	e.button_index = botao
	return e


func _ready() -> void:
	garantir_acoes()
	_sincronizar_entradas_atuais()


func preparar(p_barco: Node3D, p_camera: Camera3D, p_destino: Vector3) -> void:
	garantir_acoes()
	barco = p_barco
	camera = p_camera
	destino = p_destino

	# 1. Carta nautica nas maos
	if carta == null or not is_instance_valid(carta):
		carta = _CartaScript.new() as Carta
		carta.name = "CartaNautica"
		add_child(carta)
		carta.abriu.connect(_ao_abrir_carta)
	carta.definir_destino(destino)
	carta.definir_aparelho(aparelho_atual)

	# 2. Bussola quebrada presa ao barco / canto da vista
	if bussola == null or not is_instance_valid(bussola):
		bussola = _BussolaScript.new() as BussolaMao
		bussola.name = "BussolaMao"
		add_child(bussola)
	bussola.configurar(barco, camera, destino)

	# 3. Lanterna de oleo pendurada no mastro do barco
	if lanterna == null or not is_instance_valid(lanterna):
		lanterna = _LanternaScript.new() as Lanterna
		lanterna.name = "LanternaMastro"
		lanterna.apagou.connect(_ao_apagar_lanterna)
	else:
		if lanterna.get_parent() != null:
			lanterna.get_parent().remove_child(lanterna)

	var ancora: Node3D = _encontrar_ancora_mastro(barco)
	if ancora != null:
		ancora.add_child(lanterna)
		if ancora.name == "PontoLanterna" or ancora.name == "LanternaPonto" or ancora.name == "MastroLanterna":
			lanterna.position = Vector3.ZERO
			lanterna.configurar_haste(Vector3(0.0, 0.04, 0.24))
		elif barco != null and barco.find_child("Caravela", true, false) != null:
			# Barco de ref/estaleiro.gd: mastro em x=0.45, conves y=0.15, vela pequena em +X/+Z
			# Pendura fora do mastro a ~1,5 m do conves, a frente/lado da vela pequena (visivel de tras e de lado)
			lanterna.position = Vector3(0.76, 1.92, 0.72)
			lanterna.configurar_haste(Vector3(-0.31, 0.04, -0.72))
		elif ancora != barco:
			lanterna.position = Vector3(0.42, 1.92, -0.42)
			lanterna.configurar_haste(Vector3(-0.42, 0.04, 0.42))
		else:
			lanterna.position = Vector3(0.55, 1.92, -0.58)
			lanterna.configurar_haste(Vector3(-0.55, 0.04, 0.30))
	else:
		add_child(lanterna)
		lanterna.position = Vector3(0.55, 1.92, -0.58)
	lanterna.barco = barco

	ativo = true
	_aplicar_estado_ativo()
	_sincronizar_entradas_atuais()


func atualizar_destino(novo_destino: Vector3) -> void:
	destino = novo_destino
	if bussola != null and is_instance_valid(bussola):
		bussola.destino = destino
	if carta != null and is_instance_valid(carta):
		carta.definir_destino(destino)


func ligar() -> void:
	if ativo:
		return
	ativo = true
	_aplicar_estado_ativo()
	_sincronizar_entradas_atuais()


func desligar() -> void:
	if not ativo:
		return
	ativo = false
	_aplicar_estado_ativo()


func definir_ativo(valor: bool) -> void:
	if valor:
		ligar()
	else:
		desligar()


func estado() -> Dictionary:
	var dados_carta: Dictionary = carta.estado() if (carta != null and is_instance_valid(carta)) else {}
	var lant_acesa: bool = lanterna.acesa if (lanterna != null and is_instance_valid(lanterna)) else true
	return {
		"carta": dados_carta,
		"lanterna_acesa": lant_acesa,
		"dicas_vistas": _dicas_vistas.duplicate(),
	}


func repor(d: Dictionary) -> void:
	if d.has("carta") and d["carta"] is Dictionary and carta != null and is_instance_valid(carta):
		carta.repor(d["carta"] as Dictionary)
	if d.has("lanterna_acesa") and lanterna != null and is_instance_valid(lanterna):
		if bool(d["lanterna_acesa"]):
			lanterna.acender()
		else:
			lanterna.apagar(false)
	if d.has("dicas_vistas") and d["dicas_vistas"] is Dictionary:
		_dicas_vistas = (d["dicas_vistas"] as Dictionary).duplicate()


func _input(evento: InputEvent) -> void:
	if evento is InputEventKey:
		var ek: InputEventKey = evento as InputEventKey
		if ek.pressed and not ek.echo:
			_definir_aparelho(APARELHO_TECLADO)
	elif evento is InputEventMouseButton:
		var em: InputEventMouseButton = evento as InputEventMouseButton
		if em.pressed:
			_definir_aparelho(APARELHO_TECLADO)
	elif evento is InputEventJoypadButton:
		var ej: InputEventJoypadButton = evento as InputEventJoypadButton
		if ej.button_index == JOY_BUTTON_DPAD_DOWN:
			_dpad_evento_ativo = ej.pressed
		if ej.pressed:
			_definir_aparelho(_detectar_tipo_controle(ej.device))
	elif evento is InputEventJoypadMotion:
		var emj: InputEventJoypadMotion = evento as InputEventJoypadMotion
		if absf(emj.axis_value) > 0.38:
			_definir_aparelho(_detectar_tipo_controle(emj.device))
	elif evento is InputEventScreenTouch:
		var et: InputEventScreenTouch = evento as InputEventScreenTouch
		if et.pressed:
			_definir_aparelho(APARELHO_TOQUE)


func _process(delta: float) -> void:
	passo(delta)


func passo(delta: float) -> void:
	var dt: float = clampf(delta, 0.0, 0.25)
	if not ativo:
		_sincronizar_entradas_atuais()
		return

	_processar_acoes_navegacao()
	_sincronizar_luz_lanterna()
	_atualizar_dicas(dt)


func _processar_acoes_navegacao() -> void:
	# 1. Acao `mapa` (tecla M ou botao Y)
	var mapa_agora: bool = InputMap.has_action(&"mapa") and Input.is_action_pressed(&"mapa")
	if mapa_agora and not _mapa_antes:
		if carta != null and is_instance_valid(carta):
			carta.alternar()
	_mapa_antes = mapa_agora

	# 2. Acao `lanterna` (tecla L sempre que ativo; direcional para baixo SO quando no barco)
	var no_barco: bool = _esta_no_barco()
	var tecla_l_agora: bool = Input.is_key_pressed(KEY_L)
	var dpad_agora: bool = _dpad_evento_ativo or _algum_controle_dpad_baixo()
	var acao_lant_agora: bool = InputMap.has_action(&"lanterna") and Input.is_action_pressed(&"lanterna")

	var disparar_lanterna: bool = false
	if tecla_l_agora and not _tecla_l_antes:
		disparar_lanterna = true
	elif dpad_agora and not _dpad_baixo_antes:
		if no_barco:
			disparar_lanterna = true
	elif acao_lant_agora and not _lanterna_antes and not dpad_agora:
		# Acao disparada via Input.action_press(&"lanterna") (testes ou teclado)
		disparar_lanterna = true

	if disparar_lanterna and lanterna != null and is_instance_valid(lanterna):
		lanterna.alternar()

	_tecla_l_antes = tecla_l_agora
	_dpad_baixo_antes = dpad_agora
	_lanterna_antes = acao_lant_agora


func _sincronizar_entradas_atuais() -> void:
	_mapa_antes = InputMap.has_action(&"mapa") and Input.is_action_pressed(&"mapa")
	_lanterna_antes = InputMap.has_action(&"lanterna") and Input.is_action_pressed(&"lanterna")
	_tecla_l_antes = Input.is_key_pressed(KEY_L)
	_dpad_baixo_antes = _dpad_evento_ativo or _algum_controle_dpad_baixo()


func _sincronizar_luz_lanterna() -> void:
	var intensidade: float = 0.0
	if lanterna != null and is_instance_valid(lanterna):
		intensidade = lanterna.intensidade_atual()
	if carta != null and is_instance_valid(carta):
		carta.definir_luz_lanterna(intensidade)
	if bussola != null and is_instance_valid(bussola):
		bussola.definir_luz_lanterna(intensidade)


func _atualizar_dicas(dt: float) -> void:
	if not dicas_ligadas or not _esta_no_barco() or (carta != null and carta.aberta):
		return
	_tempo_navegando += dt

	if _tempo_navegando >= 1.4:
		_emitir_dica_unica(&"bussola", "A agulha vermelha aponta para a ilha.")

	if not _ja_abriu_mapa and _tempo_navegando >= 6.0:
		_emitir_dica_unica(&"mapa", _texto_dica_mapa())

	if bussola != null and is_instance_valid(bussola):
		if bussola.rumo_certo() >= 0.94:
			_tempo_no_rumo += dt
			if _tempo_no_rumo >= 1.2:
				_emitir_dica_unica(&"rumo_certo", "Boa! O barco está no rumo certo.")
		else:
			_tempo_no_rumo = 0.0


func _ao_abrir_carta() -> void:
	_ja_abriu_mapa = true
	_emitir_dica_unica(&"marcar", _texto_dica_marcar())


func _ao_apagar_lanterna(por_rajada: bool) -> void:
	if por_rajada:
		_emitir_dica_unica(&"lanterna_apagou", _texto_dica_lanterna())


func _emitir_dica_unica(chave: StringName, texto: String) -> void:
	if _dicas_vistas.has(chave):
		return
	_dicas_vistas[chave] = true
	dica.emit(texto)


func _texto_dica_mapa() -> String:
	match aparelho_atual:
		APARELHO_XBOX:
			return "Aperte Y para abrir o mapa."
		APARELHO_PS:
			return "Aperte △ para abrir o mapa."
		APARELHO_TOQUE:
			return "Toque no mapa para olhar as ilhas."
		_:
			return "Aperte M para abrir o mapa."


func _texto_dica_marcar() -> String:
	match aparelho_atual:
		APARELHO_XBOX:
			return "Aperte X para marcar com carvão."
		APARELHO_PS:
			return "Aperte □ para marcar com carvão."
		APARELHO_TOQUE:
			return "Toque no mapa para marcar com carvão."
		_:
			return "Aperte E para marcar com carvão."


func _texto_dica_lanterna() -> String:
	match aparelho_atual:
		APARELHO_XBOX, APARELHO_PS:
			return "O vento apagou a luz! Aperte ↓."
		APARELHO_TOQUE:
			return "O vento apagou a luz! Acenda de novo."
		_:
			return "O vento apagou a luz! Aperte L."


func _aplicar_estado_ativo() -> void:
	if bussola != null and is_instance_valid(bussola):
		bussola.visible = ativo
	if lanterna != null and is_instance_valid(lanterna):
		lanterna.visible = ativo
		if not ativo and lanterna.acesa:
			lanterna.apagar(false)
	if not ativo and carta != null and is_instance_valid(carta) and carta.aberta:
		carta.fechar()


func _esta_no_barco() -> bool:
	if barco == null or not is_instance_valid(barco):
		return false
	if barco.has_method(&"ocupado"):
		var ocup: bool = bool(barco.call(&"ocupado"))
		var direto: bool = bool(barco.get(&"controle_direto"))
		return ocup or direto
	if barco.has_meta(&"no_barco"):
		return bool(barco.get_meta(&"no_barco"))
	return true


func _encontrar_ancora_mastro(no_barco: Node3D) -> Node3D:
	if no_barco == null:
		return null
	var nomes: Array[String] = ["PontoLanterna", "LanternaPonto", "MastroLanterna", "Mastro"]
	for nome: String in nomes:
		var achado: Node = no_barco.find_child(nome, true, false)
		if achado is Node3D:
			return achado as Node3D
	return no_barco


func _algum_controle_dpad_baixo() -> bool:
	for dev: int in Input.get_connected_joypads():
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_DOWN):
			return true
	return false


func _definir_aparelho(tipo_aparelho: int) -> void:
	if aparelho_atual == tipo_aparelho:
		return
	aparelho_atual = tipo_aparelho
	if carta != null and is_instance_valid(carta):
		carta.definir_aparelho(aparelho_atual)


func _detectar_tipo_controle(dev: int) -> int:
	var nome: String = Input.get_joy_name(dev).to_lower()
	if "ps3" in nome or "ps4" in nome or "ps5" in nome or "playstation" in nome or "dualsense" in nome or "dualshock" in nome or "sony" in nome:
		return APARELHO_PS
	return APARELHO_XBOX
