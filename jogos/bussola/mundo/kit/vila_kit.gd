extends RefCounted
## Modelos da vila. Mantém VERTEX no referencial da pintura original e o pivô da folha.
## Cada chamada inclui só elementos visuais. A física continua sob controle de solo.gd.
const Kit := preload("res://mundo/kit/kit.gd")
const Pintor := preload("res://mundo/vila/pintor.gd")
const Porto := preload("res://mundo/vila/porto.gdshader")
const DADOS := "res://mundo/kit/catalogo_vila.json"
static var dados:Dictionary

class Fachada extends MeshInstance3D:
	var niveis:Array[ArrayMesh]=[]
	var cortes:Vector2
	var nivel:=0

	func _process(_dt:float) -> void:
		if not is_visible_in_tree(): return
		var cam:=get_viewport().get_camera_3d()
		if not cam: return
		var d:=cam.global_position.distance_to(global_transform*custom_aabb.get_center())
		var proximo:=nivel
		if d>cortes.y+1.: proximo=2
		elif d<cortes.x-.75: proximo=0
		elif d>cortes.x+.75 and d<cortes.y-1.: proximo=1
		if proximo!=nivel:
			nivel=proximo
			mesh=niveis[nivel]

static func _colocar(pai:Node3D,id:String,nome:String,t:Transform3D,cortes:Vector2) -> Fachada:
	if dados.is_empty(): dados=JSON.parse_string(FileAccess.get_file_as_string(DADOS))
	var item:=Fachada.new()
	item.name=nome
	item.cortes=cortes
	var eixo:=Basis(Vector3.LEFT,Vector3.UP,Vector3.FORWARD)
	# Os GLBs do kit têm frente -Z e base central. A vila usa +Z e encaixe pelo desenho.
	var m:=t*Transform3D(eixo,-(eixo*Kit.v(dados[id].encaixe)))
	var normal:=Transform3D(m.basis.inverse().transposed(),Vector3.ZERO)
	for lote:Mesh in Kit.ler(id):
		var a:=lote.surface_get_arrays(0)
		a[Mesh.ARRAY_VERTEX]=m*(a[Mesh.ARRAY_VERTEX] as PackedVector3Array)
		var ns:=normal*(a[Mesh.ARRAY_NORMAL] as PackedVector3Array)
		if not t.basis.is_conformal() or not is_equal_approx(t.basis.determinant(),1.):
			for i in ns.size(): ns[i]=ns[i].normalized()
		a[Mesh.ARRAY_NORMAL]=ns
		a[Mesh.ARRAY_TANGENT]=null
		var unida:=ArrayMesh.new()
		unida.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a)
		item.niveis.append(unida)
	item.mesh=item.niveis[0]
	item.custom_aabb=item.mesh.get_aabb().merge(item.niveis[1].get_aabb()).merge(item.niveis[2].get_aabb())
	item.material_override=Pintor.pintar(Porto)
	pai.add_child(item)
	return item

static func casa(pai:Node3D,p:Vector3) -> MeshInstance3D:
	return _colocar(pai,"vila_casa","Casa",Transform3D(Basis.IDENTITY,p),Vector2(23,53))

static func porta(pai:Node3D,p:Vector3) -> MeshInstance3D:
	var folha:=_colocar(pai,"vila_porta","PortaAzul",Transform3D.IDENTITY,Vector2(20,49))
	folha.position=p+Vector3(.84,.36,.063)
	return folha

static func taverna(pai:Node3D,p:Vector3) -> MeshInstance3D:
	return _colocar(pai,"vila_taverna","Taverna",Transform3D(Basis.IDENTITY,p),Vector2(24,56))

static func forja(pai:Node3D,p:Vector3) -> MeshInstance3D:
	return _colocar(pai,"vila_forja","Forja",Transform3D(Basis.IDENTITY,p),Vector2(22,51))

static func farol(pai:Node3D,t:Variant) -> MeshInstance3D:
	# Aceita a transformação completa da encosta ou só a posição topo.
	var encaixe:Transform3D=t if t is Transform3D else Transform3D(Basis.from_scale(Vector3(.941,.96,.941)),t)
	var faro:=_colocar(pai,"vila_farol","Farol",encaixe,Vector2(20,65))
	faro.visibility_range_end=180.
	return faro