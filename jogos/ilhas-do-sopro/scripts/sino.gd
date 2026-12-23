extends Node3D

const Arte := preload("res://scripts/arte.gd")
const CORES: Array[Color] = [Color("e2501f"), Color("e0a800"), Color("12998a"), Color("7a4fd6")]

@export var indice := 0

static var _ultimo_giro := -1

var puzzle: Node
var _sino: MeshInstance3D
var _mat: StandardMaterial3D


func _ready() -> void:
	add_to_group("giravel")
	var m := Arte.modelo("sino")
	add_child(m)
	_sino = m.find_child("Sino")
	_mat = Arte.brilho(CORES[indice], 0.15)
	_mat.metallic = 0.3
	_mat.roughness = 0.35
	_sino.material_override = _mat


func ao_girar(h: Node3D) -> void:
	var d := global_position.distance_to(h.global_position)
	if d < 2.4 and h.giros != _ultimo_giro:
		for s: Node3D in get_parent().get_children():
			if s != self and s.global_position.distance_to(h.global_position) < d:
				return
		_ultimo_giro = h.giros  # um giro, uma nota
		puzzle.call("bater", indice)


## O som vem do puzzle; aqui fica so o movimento e a luz.
func soar(certo: bool) -> void:
	var t := create_tween()
	_mat.emission_energy_multiplier = 2.2 if certo else 0.0
	t.tween_property(_sino, "rotation:x", 0.5, 0.09)
	t.tween_property(_sino, "rotation:x", -0.35, 0.16)
	t.tween_property(_sino, "rotation:x", 0.0, 0.2)
	t.parallel().tween_property(_mat, "emission_energy_multiplier", 0.15, 0.3)

