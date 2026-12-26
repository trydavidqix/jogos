extends Node3D
## Corpo provisorio do barco maior, so para jogar os testes enquanto o verdadeiro nao chega.
var _pano: MeshInstance3D


func _ready() -> void:
	_caixa(Vector3(0, .45, 0), Vector3(3.2, 1.2, 9.4), Color("7a4a2a")); _caixa(Vector3(0, 1.4, 3.25), Vector3(3.0, .9, 2.7), Color("8a5a34")); _caixa(Vector3(0, 5, -.6), Vector3(.25, 8, .25), Color("5a3a22")); _pano = _caixa(Vector3(0, 5.2, -.8), Vector3(4.6, 4.4, .06), Color("e8d8b0"))
	for q: Array in [["leme", Vector3(0, 1.85, 3.5)], ["prancha", Vector3(-1.7, 1.05, .4)], ["mico_vela", Vector3(.5, 1.05, -1.2)], ["carga0", Vector3(-1, 1.05, -2)], ["carga1", Vector3(-.5, 1.05, -2.4)], ["carga2", Vector3(.5, 1.05, -2.4)], ["carga3", Vector3(1, 1.05, -2)], ["carga4", Vector3(0, 1.05, -2.8)]]: var m := Marker3D.new(); m.name = q[0]; m.position = q[1]; add_child(m)


func _caixa(p: Vector3, t: Vector3, c: Color) -> MeshInstance3D:
	var o := MeshInstance3D.new(); var b := BoxMesh.new(); b.size = t; o.mesh = b; var m := StandardMaterial3D.new(); m.albedo_color = c; o.material_override = m; o.position = p; add_child(o); return o


func vela(k: float) -> void: _pano.scale.y = maxf(.06, k); _pano.position.y = 7.4 - 2.2 * k
