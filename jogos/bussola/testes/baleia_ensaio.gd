extends Node3D
## Corpo provisorio da baleia, so para os testes enquanto a verdadeira nao chega.
var _rabo := Node3D.new()


func _ready() -> void:
	_bola(self, Vector3.ZERO, Vector3(8, 8, 34)); add_child(_rabo); _rabo.position.z = 12; _bola(_rabo, Vector3(0, 0, 7), Vector3(3, 3, 16)); _bola(_rabo, Vector3(0, 0, 14), Vector3(13, 1, 5))
	for q: Array in [["olho_e", Vector3(-3.6, .6, -9)], ["olho_d", Vector3(3.6, .6, -9)], ["espiraculo", Vector3(0, 4, -8)], ["cauda_ponta", Vector3(0, 0, 23)], ["dorso", Vector3(0, 4, 0)]]: var m := Marker3D.new(); m.name = q[0]; m.position = q[1]; add_child(m)


func _bola(pai: Node3D, p: Vector3, t: Vector3) -> void:
	var o := MeshInstance3D.new(); var b := SphereMesh.new(); b.radius = .5; b.height = 1.0; o.mesh = b; o.scale = t; o.position = p; var m := StandardMaterial3D.new(); m.albedo_color = Color("2f5d6b"); o.material_override = m; pai.add_child(o)


func nada(_v: float) -> void: pass
func cauda(k: float) -> void: _rabo.rotation.x = -k * 1.0
func sopra() -> void: pass
func olha(_a: Vector3) -> void: pass
func pisca() -> void: pass
