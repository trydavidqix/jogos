extends Node3D

signal resolvido

@export var ordem: PackedInt32Array = [0, 2, 1, 3]
var sinos: Array[Node3D] = []

const TONS := [1.0, 1.125, 1.25, 1.5]

var _passo := 0
var _erros := 0
var _mostrando := false
var _resolvido := false


func _ready() -> void:
	_resolvido = Jogo.cata_vento
	Jogo.mudou.connect(_atualizar)


func _atualizar() -> void:
	if _resolvido != Jogo.cata_vento:
		_resolvido = Jogo.cata_vento
		_recomecar()


func _recomecar() -> void:
	_passo = 0
	_erros = 0


func registar(novos: Array) -> void:
	sinos.assign(novos)
	_recomecar()


func _soar(indice: int, certo: bool) -> void:
	for sino: Node3D in sinos:
		if is_instance_valid(sino) and sino.indice == indice:
			sino.soar(certo)
			Som.tocar_em("sino", sino.global_position, TONS[indice])
			return


func bater(indice: int) -> void:
	if _resolvido or _mostrando or ordem.is_empty() or indice < 0 or indice >= TONS.size():
		return
	var certo := indice == ordem[_passo]
	_soar(indice, certo)
	if not certo:
		_passo = 1 if indice == ordem[0] else 0
		_erros += 1
		if _erros >= 2:
			_erros = 0
			_soar(ordem[_passo], true)
		return

	_passo += 1
	if _passo == ordem.size():
		_resolvido = true
		Jogo.dar_cata_vento()
		resolvido.emit()


func mostrar_melodia() -> void:
	if _mostrando or _resolvido or ordem.is_empty():
		return
	_mostrando = true
	_recomecar()
	for indice: int in ordem:
		_soar(indice, true)
		await get_tree().create_timer(0.6, false).timeout
		if not is_inside_tree() or _resolvido:
			break
	_mostrando = false
