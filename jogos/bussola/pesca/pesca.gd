extends Node3D
## Cena autônoma ou filho de Porto. Os tamanhos públicos são em centímetros.
signal pescou(peixe: StringName, tamanho: float)
signal terminou(quantos: int)
signal efeito(nome: StringName)

const Lance := preload("lance.gd")
const Caderno := preload("caderno.gd")
const Palco := preload("palco.gd")
@export var arquivo := "user://pesca.cfg"
var lance := Lance.new()
var caderno := Caderno.new()
var palco := Palco.new()
var menino: Jogador
var lugar: Marker3D
var entradas: Entradas
var aberto := false
var quantos := 0
var meta := 1
var gravou := true
var _segurava := false
var _aguarda_soltar := false
var _rato := false
var _clique := false
var controle := false
var toque := false
var painel: Control

func _ready() -> void:
	Entradas.garantir_acoes()
	entradas = get_tree().get_first_node_in_group(&"entradas")
	if not entradas:
		entradas = Entradas.new()
		add_child(entradas)
	caderno.arquivo = arquivo
	caderno.ler()
	lance.mudou.connect(_evento)
	var porto := get_node_or_null("Porto")
	if not porto: porto = get_parent()
	if porto.has_node("AvoPescador"):
		_ligar(porto.vila.menino, porto.vila.get_node("pier"))
		if has_node("Porto"):
			porto.vila.camera._guinada = 1.945
			porto.vila.camera.teletransportar()

func _ligar(jogador: Jogador, marca: Marker3D) -> void:
	menino = jogador
	lugar = marca
	palco.ligar(self, menino, lugar)
	if not painel:
		painel = preload("painel.gd").new()
		var camada := CanvasLayer.new()
		camada.layer = 12
		add_child(camada)
		camada.add_child(painel)
		painel.montar(self)

func objetivo(quantos: int) -> void:
	meta = maxi(1, quantos)

func perto() -> bool:
	if not lugar or menino.get_parent().dentro: return false
	var p := menino.global_position - lugar.global_position
	return absf(p.x) < 1.42 and p.z > -9.48 and p.z < 3.34 and absf(p.y) < .24 and menino.is_on_floor()

func comecar(jogador, lugar: Marker3D) -> void:
	if lance.fase != &"livre" or aberto: return
	if jogador != menino or self.lugar != lugar: _ligar(jogador, lugar)
	quantos = 0
	lance.total = caderno.total
	lance.fugas = 0
	palco.iniciar()
	lance.mudar(&"chegada")

func sair() -> void:
	if aberto:
		alternar()
		return
	if lance.fase == &"livre": return
	palco.encerrar()
	lance.mudar(&"livre")
	_aguarda_soltar = true
	terminou.emit(quantos)

func _evento(fase: StringName) -> void:
	efeito.emit(fase)
	if fase == &"mostra":
		var id: StringName = Lance.TIPOS[lance.tipo]
		gravou = caderno.guardar(id,lance.tamanho)
		quantos += 1
		lance.total = caderno.total
		pescou.emit(id,lance.tamanho)
	elif fase == &"guardado":
		palco.guardar()
		if quantos >= meta: sair()
		else: lance.preparar()

func alternar() -> void:
	aberto = not aberto
	if menino and lance.fase == &"livre":
		menino.set_physics_process(not aberto)
	_aguarda_soltar = true
	_rato = false
	efeito.emit(&"caderno")

func _input(e: InputEvent) -> void:
	if e is InputEventJoypadButton: controle = true
	if e is InputEventKey or e is InputEventMouseButton: controle = false
	if not e.is_pressed() or e.is_echo():
		if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT: _rato = false
		return
	if (e is InputEventKey and e.keycode in [KEY_C,KEY_TAB]) or (e is InputEventJoypadButton and e.button_index == JOY_BUTTON_Y):
		alternar()
		get_viewport().set_input_as_handled()
	elif (e is InputEventKey and e.keycode == KEY_ESCAPE) or (e is InputEventJoypadButton and e.button_index == JOY_BUTTON_B):
		sair()

func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT and e.device != InputEvent.DEVICE_ID_EMULATION:
		_rato = e.pressed and not aberto
		_clique = _clique or _rato

func _physics_process(dt: float) -> void:
	var segura := Input.is_action_pressed(&"agir") or _rato or toque
	var apertou := (segura or _clique or Input.is_action_just_pressed(&"agir")) and not _segurava
	_clique = false
	_segurava = segura
	if not segura: _aguarda_soltar = false
	if aberto or not menino: return
	if _aguarda_soltar:
		segura = false
		apertou = false
	if lance.fase == &"livre":
		if apertou and perto(): comecar(menino, lugar)
	elif lance.fase == &"chegada":
		if palco.chegar(dt): lance.preparar()
	else:
		lance.passo(dt,segura or apertou,apertou)
		if lance.fase != &"livre": palco.atualizar(dt,lance)
