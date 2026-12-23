extends RefCounted
## Material unico do jogo: a cor vem dos vertices.

static var _tinta: StandardMaterial3D


static func tinta() -> StandardMaterial3D:
	if _tinta == null:
		_tinta = StandardMaterial3D.new()
		_tinta.vertex_color_use_as_albedo = true
		_tinta.roughness = 0.75
		_tinta.rim_enabled = true
		_tinta.rim = 0.25
		_tinta.rim_tint = 0.6
	return _tinta


static func brilho(cor: Color, forca: float) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = cor
	m.emission_enabled = true
	m.emission = cor
	m.emission_energy_multiplier = forca
	return m


static func modelo(nome: String) -> Node3D:
	var no: Node3D = load("res://arte/%s.glb" % nome).instantiate()
	for m: MeshInstance3D in no.find_children("*", "MeshInstance3D", true, false):
		m.material_override = tinta()
	return no
