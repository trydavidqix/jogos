extends Node3D
## Acende com o giro do cachecol. O farol "grande" exige os outros tres.

signal acendeu(id: String)

const Arte := preload("res://scripts/arte.gd")

@export var id := ""

var aceso := false
var trancado := ""
var _cata: Node3D
var _lampada: MeshInstance3D
var _aviso := 0.0


func _ready() -> void:
	add_to_group("giravel")
	var m := Arte.modelo("farol")
	m.rotation.y = PI
	add_child(m)
	_cata = m.find_child("Cata")
	_lampada = m.find_child("Lampada")
	if Jogo.farois.has(id) or (id == "grande" and Jogo.final_feito):
		_ligar()


func _ligar() -> void:
	aceso = true
	_lampada.material_override = Arte.brilho(Color("ffe08a"), 4.0)


func ao_girar(h: Node3D) -> void:
	var d := h.global_position - global_position
	if aceso or Vector2(d.x, d.z).length() > 4.6 * scale.x or absf(d.y) > 3.0:
		return
	if id == "grande" and not Jogo.todos_acesos():
		trancado = "Faltam %d faróis. A Lumi mostra o caminho." % (3 - Jogo.farois.size())
	if trancado != "":
		if _aviso <= 0.0:
			_aviso = 3.0
			Jogo.dizer("Grande Farol" if id == "grande" else "Farol", trancado)
		return
	_ligar()
	Som.tocar("farol")
	if id != "grande":
		Jogo.acender(id)
	acendeu.emit(id)


func _process(delta: float) -> void:
	_aviso -= delta
	if id == "grande" and Jogo.todos_acesos():
		trancado = ""
	if aceso:
		_cata.rotate_object_local(Vector3.FORWARD, delta * 2.2)
