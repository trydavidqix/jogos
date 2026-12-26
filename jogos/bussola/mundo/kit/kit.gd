extends RefCounted
## Frente -Z, pivô no centro da base. A receita usa o encaixe original da aldeia.
const Pintor := preload("res://mundo/vila/pintor.gd")
const Porto := preload("res://mundo/vila/porto.gdshader")
const BASE := "res://mundo/kit/"
static var catalogo: Dictionary
static var malhas := {}
static var tinta: ShaderMaterial

static func dados() -> Dictionary:
	if catalogo.is_empty():
		catalogo = JSON.parse_string(FileAccess.get_file_as_string(BASE+"catalogo.json"))
	return catalogo

static func v(p: Array, i := 0) -> Vector3:
	return Vector3(p[i], p[i+1], p[i+2])

static func ler(nome: String) -> Array:
	if malhas.has(nome): return malhas[nome]
	var caminho := BASE+"pecas/"+nome+".glb"
	var cena: Node
	var cfg:=ConfigFile.new()
	var pronto:=not FileAccess.file_exists(caminho)
	if FileAccess.file_exists(caminho+".import") and cfg.load(caminho+".import")==OK:
		pronto=pronto or FileAccess.file_exists(cfg.get_value("remap","path",""))
	if pronto:
		cena = (load(caminho) as PackedScene).instantiate()
	else:
		var gltf := GLTFDocument.new()
		var estado := GLTFState.new()
		var erro := gltf.append_from_file(caminho, estado)
		assert(erro==OK, caminho)
		cena = gltf.generate_scene(estado)
	return extrair(nome,cena)

static func extrair(nome:String, cena:Node) -> Array:
	var lotes := [null,null,null]
	for mi:MeshInstance3D in cena.find_children("*","MeshInstance3D",true,false):
		lotes[int(mi.name.right(1))]=mi.mesh
	cena.free()
	assert(not lotes.has(null),nome)
	malhas[nome]=lotes
	return lotes

static func colisao(lista: Array) -> StaticBody3D:
	var corpo := StaticBody3D.new()
	corpo.name="Colisao"
	for q:Array in lista:
		var f := CollisionShape3D.new()
		match q[0]:
			"b":
				var b:=BoxShape3D.new()
				b.size=v(q,4)
				f.shape=b
				f.position=v(q,1)
				f.rotation.y=q[7]
			"c":
				var c:=CylinderShape3D.new()
				c.radius=q[4]
				c.height=q[5]
				f.shape=c
				f.position=v(q,1)
			"h":
				var h:=ConvexPolygonShape3D.new()
				var pontos:=PackedVector3Array()
				for i in range(1,q.size()): pontos.append(v(q[i]))
				h.points=pontos
				f.shape=h
		corpo.add_child(f)
	return corpo

static func peca(nome: String, fisica := true, nivel := -1, material: Material = null) -> Node3D:
	var info:Dictionary=dados()[nome]
	if not tinta: tinta=Pintor.pintar(Porto)
	var no:=Node3D.new()
	no.name=nome
	var lotes:=ler(nome)
	var limites:AABB=lotes[0].get_aabb()
	for mi:Mesh in lotes: limites=limites.merge(mi.get_aabb())
	var d:=clampf(v(info.tamanho).length()*2.2,9.,38.)
	for j in 3:
		if nivel!=-1 and nivel!=j: continue
		var m:=MeshInstance3D.new()
		m.name="LOD%d"%j
		m.mesh=lotes[j]
		m.material_override=material if material else tinta
		if nivel==-1:
			# Mesmo centro para que os limiares coincidam entre os três níveis.
			m.custom_aabb=limites
			m.visibility_range_begin=[0.,d,2.25*d][j]
			m.visibility_range_end=[d,2.25*d,0.][j]
		no.add_child(m)
	if fisica: no.add_child(colisao(info.colisao))
	return no

static func instalar(a: Node3D, todas := false) -> void:
	var antigas: Array[Node]=[]
	for no in a.get_children():
		if no is MeshInstance3D and no.get_child_count() and no.name not in ["Chao","Torre","Arredores"]:
			antigas.append(no)
	for i in (6 if todas else 1):
		var c: Array=a.CASAS[i]
		var nome:="casa_%d"%(i+1)
		var nova:=peca(nome)
		a.add_child(nova)
		nova.rotation.y=c[2]+PI
		nova.position=Vector3(c[0],a.altura(c[0],c[1])-.05,c[1])-nova.basis*v(dados()[nome].encaixe)
		antigas[i].free()
	if todas:
		var torre:=peca("torre")
		a.add_child(torre)
		torre.rotation.y=PI+.41
		torre.position=Vector3(a.TORRE.x,a.altura(a.TORRE.x,a.TORRE.y)-.23,a.TORRE.y)-torre.basis*v(dados()["torre"].encaixe)
		a.get_node("Torre").free()