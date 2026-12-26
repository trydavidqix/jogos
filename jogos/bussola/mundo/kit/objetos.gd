extends RefCounted
## Fantasy Props MegaKit. Uma superfície por GLB, pivô na base, escala uniforme.
## Peças sólidas compartilham a malha. Mercadoria miúda fica em lotes por modelo.
static var _malhas: Dictionary[String, Mesh] = {}
var _lotes := {}


static func malha(nome: String) -> Mesh:
	if not _malhas.has(nome):
		var cena := load("res://mundo/kit/objetos/%s.glb" % nome) as PackedScene
		var raiz := cena.instantiate()
		var no := raiz.find_children("*", "MeshInstance3D", true, false)[0] as MeshInstance3D
		_malhas[nome] = no.mesh
		raiz.free()
	return _malhas[nome]


static func escala(nome: String, altura: float) -> float:
	return altura / malha(nome).get_aabb().size.y


static func peca(pai: Node3D, nome: String, base: Vector3, altura: float, giro := 0.0) -> MeshInstance3D:
	var no := MeshInstance3D.new()
	no.name = nome.capitalize()
	no.mesh = malha(nome)
	no.transform = Transform3D(Basis(Vector3.UP, giro).scaled(Vector3.ONE * escala(nome, altura)), base)
	no.visibility_range_end = 65.0
	pai.add_child(no, true)
	return no


## Colisão como irmã da malha, sem herdar a escala do desenho.
static func solido(pai: Node3D, nome: String, base: Vector3, altura: float, giro := 0.0) -> void:
	var no := peca(pai, nome, base, altura, giro)
	var tam := no.get_aabb().size * escala(nome, altura)
	var corpo := StaticBody3D.new()
	corpo.name = no.name + "Col"
	corpo.collision_mask = 0
	corpo.transform = Transform3D(Basis(Vector3.UP, giro), base)
	pai.add_child(corpo)
	if nome in ["bigorna", "barril", "balde"]:
		var cilindro := CylinderShape3D.new()
		cilindro.radius = altura * (.324 if nome == "bigorna" else (.54 if nome == "balde" else .384))
		cilindro.height = altura * .56 if nome == "bigorna" else altura
		var forma := CollisionShape3D.new()
		forma.shape = cilindro
		forma.position.y = cilindro.height * .5
		corpo.add_child(forma)
		if nome == "bigorna":
			caixa(corpo, Vector3(.03, altura * .78, 0), Vector3(tam.x, altura * .44, .21))
	else:
		caixa(corpo, Vector3.UP * altura * .5, tam)


static func caixa(corpo: StaticBody3D, meio: Vector3, tamanho: Vector3) -> void:
	var forma := CollisionShape3D.new()
	var caixa_col := BoxShape3D.new()
	caixa_col.size = tamanho
	forma.shape = caixa_col
	forma.position = meio
	corpo.add_child(forma)


func incluir(nome: String, pose: Transform3D, tom := Color.WHITE) -> void:
	if not _lotes.has(nome): _lotes[nome] = []
	_lotes[nome].append([pose, tom.srgb_to_linear()])


func montar(pai: Node3D) -> void:
	for nome: String in _lotes:
		var itens: Array = _lotes[nome]
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.use_colors = true
		mm.mesh = malha(nome)
		mm.instance_count = itens.size()
		for i in itens.size():
			mm.set_instance_transform(i, itens[i][0])
			mm.set_instance_color(i, itens[i][1])
		var no := MultiMeshInstance3D.new()
		no.name = "Feira_" + nome
		no.multimesh = mm
		no.visibility_range_end = 38.0
		pai.add_child(no)
	_lotes.clear()
