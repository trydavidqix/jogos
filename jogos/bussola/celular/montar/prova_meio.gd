extends Node3D
## Metade do arranque: cena 3D mínima, sem a vila. Só na cópia de teste.


func _ready() -> void:
	var cam := Camera3D.new()
	cam.current = true
	cam.position = Vector3(0, 0, 3)
	add_child(cam)
	var malha := MeshInstance3D.new()
	var caixa := BoxMesh.new()
	caixa.size = Vector3(1.2, 1.2, 1.2)
	malha.mesh = caixa
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(0.1, 0.35, 0.95)
	malha.material_override = mat
	add_child(malha)
	var luz := DirectionalLight3D.new()
	luz.rotation_degrees = Vector3(-40, 30, 0)
	add_child(luz)
	print("MEIO PRONTO")
	var marca := FileAccess.open("user://meio_pronto.txt", FileAccess.WRITE)
	if marca:
		marca.store_string("MEIO PRONTO\n")
		marca.close()
