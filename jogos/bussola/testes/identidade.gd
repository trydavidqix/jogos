extends RefCounted
# Teste externo aos geradores. Lê o NPZ original convertido para mm, não a malha do gerador.
const PASSO:=10.
var vertices:=PackedVector3Array()
var idx:=PackedInt32Array()
var novo:=PackedVector3Array()
var faces:=PackedInt32Array()
var grade:={}
var menino:bool
var altura:float
var corte:float
var id:String
var teste:Callable

func avaliar(nome:String,modelo:Node,ver:Callable):
	id=nome
	menino=nome=="menino"
	altura=1250. if menino else 620.
	corte=965. if menino else 397.
	teste=ver
	var arquivo:=FileAccess.open(OS.get_environment("BUSSOLA_PROVA")+"/"+nome+".bin",FileAccess.READ)
	var nv:=arquivo.get_32()
	var nf:=arquivo.get_32()
	vertices=arquivo.get_buffer(nv*12).to_vector3_array()
	idx=arquivo.get_buffer(nf*12).to_int32_array()
	for mi:MeshInstance3D in modelo.find_children("*","MeshInstance3D",true,false):
		for i in mi.mesh.get_surface_count():
			var d:=mi.mesh.surface_get_arrays(i)
			var base:=novo.size()
			for q:Vector3 in d[Mesh.ARRAY_VERTEX]:novo.append(q*1000.)
			for j:int in d[Mesh.ARRAY_INDEX]:faces.append(j+base)
	ver.call(absf(altura-topo())<1.,id+" altura original")
	for ang in [0.,45.,90.,180.]:
		var a:=mascara(vertices,idx,ang)
		var b:=mascara(novo,faces,ang)
		var un:=0
		var inter:=0
		var uc:=0
		var ic:=0
		var lim:=int(corte/altura*1200)*1024
		for i in a.size():
			if a[i] or b[i]:
				un+=1
				inter+=a[i]&b[i]
				if i>=lim:
					uc+=1
					ic+=a[i]&b[i]
		var todo:=float(inter)/maxi(1,un)
		var cab:=float(ic)/maxi(1,uc)
		print("%s %d° IoU corpo %.3f%% cabeca %.3f%%"%[id,ang,todo*100,cab*100])
		# O corpo do menino foi refeito a pedido em 26/12; o rosto e o cabelo continuam presos ao aprovado.
		ver.call(todo>=(.89 if menino else .97) and cab>=.95,id+" silhueta "+str(ang))
	distancia()

func topo()->float:
	var h:float=-INF
	for p in novo:h=maxf(h,p.y)
	return h

func mascara(v:PackedVector3Array,f:PackedInt32Array,ang:float)->PackedByteArray:
	var pts:=PackedVector2Array()
	var escala:=1200./altura
	var a:=cos(deg_to_rad(ang))
	var b:=sin(deg_to_rad(ang))
	for q in v:pts.append(Vector2(512+(q.x*a-q.z*b)*escala,q.y*escala))
	var m:=PackedByteArray()
	m.resize(1024*1248)
	for i in range(0,f.size(),3):
		var p:=pts[f[i]]
		var q:=pts[f[i+1]]
		var r:=pts[f[i+2]]
		var t:Vector2
		if p.y>q.y:t=p;p=q;q=t
		if p.y>r.y:t=p;p=r;r=t
		if q.y>r.y:t=q;q=r;r=t
		for y in range(maxi(0,ceili(p.y-.5)),mini(1248,ceili(r.y-.5))):
			var yy:=y+.5
			var x0:=lerpf(p.x,r.x,(yy-p.y)/(r.y-p.y))
			var x1:=lerpf(p.x,q.x,(yy-p.y)/(q.y-p.y)) if yy<q.y else lerpf(q.x,r.x,(yy-q.y)/(r.y-q.y))
			for x in range(maxi(0,ceili(minf(x0,x1)-.5)),mini(1024,ceili(maxf(x0,x1)-.5))):
				m[1024*y+x]=1
	return m

func distancia():
	# BVH local por células de 10 mm. A margem cobre integralmente os dois limites.
	for i in range(0,idx.size(),3):
		var a:=vertices[idx[i]]
		var b:=vertices[idx[i+1]]
		var c:=vertices[idx[i+2]]
		var lo:=Vector3i(((a.min(b).min(c)-Vector3.ONE*6.01)/PASSO).floor())
		var hi:=Vector3i(((a.max(b).max(c)+Vector3.ONE*6.01)/PASSO).floor())
		for x in range(lo.x,hi.x+1):
			for y in range(lo.y,hi.y+1):
				for z in range(lo.z,hi.z+1):
					var k:=Vector3i(x,y,z)
					if not grade.has(k): grade[k]=[]
					grade[k].append(i)
	var medidas:=[[],[]]
	var rng:=RandomNumberGenerator.new()
	rng.seed=1777
	var sobra:=0.
	for i in range(0,faces.size(),3):
		var a:=novo[faces[i]]
		var b:=novo[faces[i+1]]-a
		var c:=novo[faces[i+2]]-a
		sobra+=.5*b.cross(c).length()/(50. if menino else 16.)
		while sobra>=1.:
			sobra-=1.
			var u:=rng.randf()
			var v:=rng.randf()
			var p:=a+b*(u if u+v<=1. else 1.-u)+c*(v if u+v<=1. else 1.-v)
			var zona:=regiao(p)
			if zona<0: continue
			var d:=INF
			var k:=Vector3i((p/PASSO).floor())
			for j:int in grade.get(k,[]):
				d=minf(d,tri(p,vertices[idx[j]],vertices[idx[j+1]],vertices[idx[j+2]]))
			medidas[zona].append(sqrt(d))
	for k in 2:
		var valores:Array=medidas[k]
		valores.sort()
		var med:float=valores[valores.size()/2]
		var p95:float=valores[ceili(.95*valores.size())-1]
		var zona:String=["corpo","cara"][k]
		print("%s %s n=%d med=%.3f p95=%.3f mm (inf se fora da busca)"%[id,zona,valores.size(),med,p95])
		if not (menino and k==0): teste.call(valores.size()>300 and med<=2. and p95<=6.,id+" superficie "+zona)

func regiao(p:Vector3)->int:
	if p.y<corte:return 0
	if not menino and p.x< -120.:return 0 # cauda
	var x:=absf(p.x)
	if p.z< -25. and p.y<(1120 if menino else 520): return -1
	if p.z>(20. if menino else 16.):
		if absf(x-(37. if menino else 28.))<(24 if menino else 20) and absf(p.y-(1063 if menino else 511))<(19 if menino else 17):return -1
		if x<(24 if menino else 19) and absf(p.y-(1006 if menino else 460))<4.:return -1
		if p.y<(1110 if menino else 555):return 1
	return 0

# Quadrado da distância à região de Voronoi do triângulo mais próxima.
func tri(p:Vector3,a:Vector3,b:Vector3,c:Vector3)->float:
	var u:=b-a
	var v:=c-a
	var w:=p-a
	var a1:=u.dot(w)
	var a2:=v.dot(w)
	if a1<=0 and a2<=0:return w.length_squared()
	var b1:=u.dot(p-b)
	var b2:=v.dot(p-b)
	if b1>=0 and b2<=b1:return p.distance_squared_to(b)
	var vc:=a1*b2-b1*a2
	if vc<=0 and a1>=0 and b1<=0:return (w-u*(a1/maxf(.0000001,a1-b1))).length_squared()
	var c1:=u.dot(p-c)
	var c2:=v.dot(p-c)
	if c2>=0 and c1<=c2:return p.distance_squared_to(c)
	var vb:=c1*a2-a1*c2
	if vb<=0 and a2>=0 and c2<=0:return (w-v*(a2/maxf(.0000001,a2-c2))).length_squared()
	var va:=b1*c2-c1*b2
	if va<=0 and b2>=b1 and c1>=c2:return p.distance_squared_to(b.lerp(c,(b2-b1)/maxf(.0000001,b2-b1+c1-c2)))
	var inv:=1./maxf(.0000001,va+vb+vc)
	return (w-u*(vb*inv)-v*(vc*inv)).length_squared()
