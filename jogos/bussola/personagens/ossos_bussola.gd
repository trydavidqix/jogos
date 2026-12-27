class_name OssosBussola
extends RefCounted
## Nomes de roteiro no espaço do ator. No modelo importado +X é a esquerda.
const CENTRO := {"raiz":"root", "quadril":"pelvis", "coluna":"spine_01", "costas":"spine_02",
	"peito":"spine_03", "pescoco":"neck_01", "cabeca":"Head"}
const LADOS := {"ombro":"clavicle", "braco":"upperarm", "antebraco":"lowerarm",
	"mao":"hand", "dedos":"middle_01", "coxa":"thigh", "canela":"calf", "pe":"foot", "bico":"ball"}
const DEDOS := {"indicador":"index","medio":"middle","anelar":"ring","minimo":"pinky","polegar":"thumb"}

static func ual(s: Skeleton3D) -> bool:
	return s != null and s.get_bone_count() == 65 and s.find_bone(&"pelvis") >= 0

static func nome(s: Skeleton3D, pedido: StringName) -> StringName:
	if not ual(s): return pedido
	if CENTRO.has(pedido): return CENTRO[pedido]
	var lado := String(pedido).right(1)
	if lado not in ["E","D"]: return pedido
	var sufixo := "_l" if lado == "E" else "_r"
	var raiz := String(pedido).left(-1)
	if LADOS.has(raiz): return StringName(LADOS[raiz] + sufixo)
	var dedo := raiz.left(-1)
	if DEDOS.has(dedo): return StringName(DEDOS[dedo] + "_0" + raiz.right(1) + sufixo)
	return pedido

static func id(s: Skeleton3D, pedido: StringName) -> int:
	return s.find_bone(nome(s, pedido))

static func indices(s: Skeleton3D) -> Dictionary:
	var mapa := {}
	for i in s.get_bone_count(): mapa[String(s.get_bone_name(i))] = i
	if ual(s):
		for n: String in CENTRO: mapa[n] = id(s,n)
		for l in ["E","D"]:
			for n: String in LADOS: mapa[n+l] = id(s,n+l)
			for n: String in DEDOS:
				for j in [1,2,3]:
					var k := n+str(j)+String(l)
					mapa[k] = id(s,k)
	return mapa

## Centro do apoio no espaço da mão. X corre do pulso aos nós, -Y entra na palma.
static func palma(s: Skeleton3D,lado: String,distancia:=.058,altura:=.032) -> Vector3:
	var mao := s.get_bone_global_rest(id(s,"mao"+lado))
	return mao.basis.inverse()*Vector3(distancia if lado=="E" else -distancia,-altura,0.)

## Rotações relativas às bases das falanges, iguais nos dois lados por espelho.
static func fechar(s: Skeleton3D,lado: String,curva: Vector3,polegar: Array,forca:=1.) -> void:
	var h := 1. if lado=="E" else -1.
	for nome_dedo: String in DEDOS:
		for k in 3:
			var i := id(s,nome_dedo+str(k+1)+lado)
			var p := s.get_bone_parent(i)
			var a: Vector3 = polegar[k] if nome_dedo=="polegar" else Vector3(0,0,curva[k])
			var r := Basis(Vector3.RIGHT,deg_to_rad(a.x))*Basis(Vector3.UP,deg_to_rad(a.y*h))*Basis(Vector3.BACK,deg_to_rad(-a.z*h))
			var q := (s.get_bone_global_rest(p).basis.inverse()*r*s.get_bone_global_rest(i).basis).orthonormalized().get_rotation_quaternion()
			s.set_bone_pose_rotation(i,s.get_bone_pose_rotation(i).slerp(q,forca))

static func orientar(s: Skeleton3D,lado: String,base: Basis,forca:=1.) -> void:
	var i := id(s,"mao"+lado)
	var g := s.get_bone_global_pose(i)
	var alvo := (base*s.get_bone_global_rest(i).basis).orthonormalized()
	g.basis = g.basis.orthonormalized().slerp(alvo,forca)
	s.set_bone_global_pose(i,g)

static func suporte(s: Skeleton3D,lado: String) -> Node3D:
	var b := BoneAttachment3D.new()
	b.bone_name = nome(s, ("mao" if ual(s) else "dedos")+lado)
	s.add_child(b)
	var p := Node3D.new()
	b.add_child(p)
	if ual(s): p.position = palma(s,lado)
	return p
