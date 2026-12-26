extends RefCounted
## Adaptador local. A distribuição genérica não depende de casas ou trilhas desta cena.
const Mascara := preload("mascara.gd")
const LADO := 148
const MUROS := [
	[Vector2(4.6,2.5),Vector2(8.5,-3.5),Vector2(15.5,-6.),Vector2(23.,-5.)],
	[Vector2(-15.,1.5),Vector2(-19.,-6.),Vector2(-20.,-12.)]
]
const ROCHAS := [
	Vector3(14.,-3.,1.9),Vector3(16.6,-2.2,1.2),Vector3(-17.,-33.,3.2),
	Vector3(-19.8,-36.,2.6),Vector3(-11.8,-37.,2.4),Vector3(25.,-15.,3.),
	Vector3(-4.5,1.5,.6),Vector3(7.,6.,.75),Vector3(27.5,-18.,2.1)
]
var _aldeia:Node3D
var mascara:Mascara
var _grade:=PackedVector4Array()
var _caminho:PackedColorArray
var _pedras:=PackedFloat32Array()

func _init(aldeia: Node3D) -> void:
	_aldeia=aldeia
	mascara=Mascara.new(aldeia.altura,distancia_trilha,distancia_casa)

static func _linha(p:Vector2,linha:Array) -> float:
	var d:=INF
	for i in linha.size()-1:
		d=minf(d,p.distance_squared_to(Geometry2D.get_closest_point_to_segment(p,linha[i],linha[i+1])))
	return sqrt(d)

func distancia_trilha(x:float,z:float) -> float:
	var p:=Vector2(x,z)
	var d:=_linha(p,_aldeia.TRILHO)
	for s:Array in _aldeia.RAMAIS: d=minf(d,_linha(p,s))
	return d

func distancia_casa(x:float,z:float) -> float:
	var p:=Vector2(x,z)
	var d:=p.distance_to(_aldeia.TORRE)-2.84
	for c:Array in _aldeia.CASAS:
		var q:=(p-Vector2(c[0],c[1])).rotated(c[2])
		var b:=q.abs()-Vector2(c[3],c[4])*.5
		d=minf(d,b.max(Vector2.ZERO).length()+minf(0.,maxf(b.x,b.y)))
		if c[6]!=2:
			var porta:=(q-Vector2(-c[3]*.16,c[4]*.5+.96)).abs()-Vector2(1.63,1.06)
			d=minf(d,porta.max(Vector2.ZERO).length()+minf(0.,maxf(porta.x,porta.y)))
	return d

static func pedras(p:Vector2) -> float:
	var d:=minf(_linha(p,MUROS[0]),_linha(p,MUROS[1]))-.38
	for rocha:Vector3 in ROCHAS:
		d=minf(d,p.distance_to(Vector2(rocha.x,rocha.y))-rocha.z*.91)
	return d

func preparar_grade() -> void:
	var a:Array=_aldeia.get_node("Chao").mesh.surface_get_arrays(0)
	var v:PackedVector3Array=a[Mesh.ARRAY_VERTEX]
	var cores:PackedColorArray=a[Mesh.ARRAY_COLOR]
	var total:=(LADO+1)*(LADO+1)
	_grade.resize(total)
	_pedras.resize(total)
	_caminho.resize(total)
	# SurfaceTool pode reindexar os vértices ao gerar normais.
	for i in v.size():
		var q:=v[i]
		var k:=roundi(q.z+90.)*(LADO+1)+roundi(q.x+74.)
		_grade[k]=Vector4(q.y,0.,distancia_trilha(q.x,q.z),distancia_casa(q.x,q.z))
		_pedras[k]=pedras(Vector2(q.x,q.z))
		_caminho[k]=cores[i]

# Mesma diagonal do terreno. Amostra a cota, o declive e as duas distâncias.
# O Vector2 de saída auxiliar guarda cobertura do caminho e distância à pedra.
var borda:Vector2
func amostra(x:float,z:float) -> Vector4:
	var i:=clampi(floori(x+74.),0,LADO-1)
	var j:=clampi(floori(z+90.),0,LADO-1)
	var k:=j*(LADO+1)+i
	var u:=x+74.-i
	var v:=z+90.-j
	var inc:=1
	if u+v>1.:
		k+=LADO+2
		u=1.-u
		v=1.-v
		inc=-1
	var l:=k+inc
	var m:=k+inc*(LADO+1)
	var solo:=_grade[k]*(1.-u-v)+_grade[l]*u+_grade[m]*v
	solo.y=rad_to_deg(atan(Vector2(_grade[l].x-_grade[k].x,_grade[m].x-_grade[k].x).length()))
	borda=Vector2(_caminho[k].r*(1.-u-v)+_caminho[l].r*u+_caminho[m].r*v,
		_pedras[k]*(1.-u-v)+_pedras[l]*u+_pedras[m]*v)
	return solo
