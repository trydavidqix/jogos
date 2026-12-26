extends RefCounted
## Cada conjunto de peças próximas vira uma única superfície com cor por vértice.
## Frente local +Z, eixo dos perfis +Y. Cores da paleta em sRGB.
const X := Vector3.RIGHT
const Y := Vector3.UP
const Z := Vector3.BACK
const O := Vector3.ZERO
const CAL := "ffe6bf"
const CAL2 := "ebbd92"
const AZ := "25518c"
const ANIL := "173257"
const MEL := "b56a36"
const P := "854122"
const ESC := "552c21"
const OURO := "e7a545"
const FERRO := "353343"
const PANO := "fff0c7"
const BARRO := ["c44d28","db6031","e2793c","ce5526","c74725","ea793a"]
const ROCHA := ["958176","ad9281","846f68","72666b","c1a590","998376","736571"]
var rng:=RandomNumberGenerator.new()
var origem:=Transform3D.IDENTITY
var pilha:Array[Transform3D]=[]
var cores:={}
var v:=PackedVector3Array()
var ns:=PackedVector3Array()
var col:=PackedColorArray()
var ix:=PackedInt32Array()
var mat:Material
## Formas macias: quinas roladas, redondo sem facetas, telhado com curva e tudo um pouco torto.
static var redondo:=false
var torto:=1.0  ## 0 nas pecas que tem de ficar direitas
var _lisos:=[]  ## normais por ponto da proxima face

func _init() -> void:
	rng.seed=789
	mat=load("res://mundo/praia.gd")._mat("toon",{"usa_vertice":1.0,"cor":Color.WHITE,"borda":.16,"macio":.13})

func cor(c:Variant) -> Color:
	if c is Color: return c
	if not cores.has(c): cores[c]=Color(c).srgb_to_linear()
	return cores[c]

func variar(c:Variant,k:float) -> Color:
	var a:=cor(c)
	return Color(a.r*k,a.g*k,a.b*k)

func _canais_extras(_a:Array) -> void:
	pass

func sorte(a:Array) -> String:
	return a[rng.randi_range(0,a.size()-1)]

func local(p:Vector3,g:Variant=0.0) -> void:
	pilha.append(origem)
	var b:Basis=g if g is Basis else Basis(Y,g)
	origem=origem*Transform3D(b,p)

func volta() -> void:
	origem=pilha.pop_back()

func malha() -> ArrayMesh:
	if redondo and torto>0: _entorta()
	var a:=[]
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX]=v
	a[Mesh.ARRAY_NORMAL]=ns
	a[Mesh.ARRAY_COLOR]=col
	_canais_extras(a)
	a[Mesh.ARRAY_INDEX]=ix
	var m:=ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a)
	m.surface_set_material(0,mat)
	v.clear()
	ns.clear()
	col.clear()
	ix.clear()
	return m

func juntar(pai:Node3D,nome:String,dist:=0.0,sombra:=true) -> MeshInstance3D:
	var o:=MeshInstance3D.new()
	o.name=nome
	o.mesh=malha()
	if not sombra: o.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	o.visibility_range_end=dist
	pai.add_child(o)
	return o

func lote(pai:Node3D,nome:String,m:Mesh,poses:Array[Transform3D],dist:float,sombra:=true) -> void:
	if poses.is_empty(): return
	var mm:=MultiMesh.new()
	mm.transform_format=MultiMesh.TRANSFORM_3D
	mm.mesh=m
	mm.instance_count=poses.size()
	for i in poses.size(): mm.set_instance_transform(i,poses[i])
	var o:=MultiMeshInstance3D.new()
	o.name=nome
	o.multimesh=mm
	o.visibility_range_end=dist
	if not sombra: o.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	pai.add_child(o)

## Campo continuo e suave: pecas encostadas continuam encostadas, mas nada fica a regua
func _entorta() -> void:
	var a:=.05*torto
	for i in v.size():
		var q:=v[i]
		v[i]=q+Vector3(
			a*(sin(q.z*.83+q.y*1.27+.4)+.55*sin(q.y*2.3+q.z*1.9+q.x*.6)),
			a*.6*(sin(q.x*.93+q.z*.71)+.4*sin(q.x*2.1-q.z*1.7)),
			a*(sin(q.x*.79+q.y*1.13+1.7)+.55*sin(q.y*2.1+q.x*1.8+q.z*.5)))

static func _acaso(q:Vector3) -> float:
	return fposmod(sin(q.dot(Vector3(12.9898,78.233,37.719)))*43758.5453,1.0)*2.0-1.0

## Polígono convexo. O vetor guia aponta para fora da peça.
func face(pts:Array,c:Variant,guia:=O) -> void:
	var a:Vector3=pts[0]
	var normal:Vector3=(pts[1]-a).cross(pts[2]-a)
	if normal.length_squared()<1e-16: return
	var inv:=normal.dot(guia)<0
	normal=(origem.basis.inverse().transposed()*normal).normalized()
	if inv: normal=-normal
	var ton:=cor(c)
	var j:=v.size()
	if _lisos.is_empty():
		for p:Vector3 in pts:
			v.append(origem*p)
			ns.append(normal)
			col.append(ton)
	else:
		var bn:=origem.basis.inverse().transposed()
		for i in pts.size():
			v.append(origem*(pts[i] as Vector3))
			ns.append((bn*(_lisos[i] as Vector3)).normalized())
			col.append(ton)
	# Um costado espelhado inverte a ordem dos vértices, mas não a normal local.
	var inverter := inv != (origem.basis.determinant() < 0)
	for i in range(1,pts.size()-1):
		if redondo and (v[j+i]-v[j]).cross(v[j+i+1]-v[j]).length_squared()<4e-12: continue
		ix.append(j)
		ix.append(j+i if inverter else j+i+1)
		ix.append(j+i+1 if inverter else j+i)

func dupla(pts:Array,c:Variant) -> void:
	face(pts,c)
	var rev:=pts.duplicate()
	rev.reverse()
	face(rev,c)

func anel(x:float,z:float,y:float,h:float) -> Array:
	if h<=0: return [Vector3(-x,y,-z),Vector3(x,y,-z),Vector3(x,y,z),Vector3(-x,y,z)]
	return [Vector3(-x+h,y,-z),Vector3(x-h,y,-z),Vector3(x,y,h-z),Vector3(x,y,z-h),
		Vector3(x-h,y,z),Vector3(-x+h,y,z),Vector3(-x,y,z-h),Vector3(-x,y,h-z)]

func faixa(a:Array,b:Array,c:Variant) -> void:
	for i in a.size():
		var j:=(i+1)%a.size()
		face([a[i],a[j],b[j],b[i]],c,Vector3(a[i].x,0,a[i].z)+Vector3(a[j].x,0,a[j].z))

## Caixa de quinas roladas. As grandes tem divisoes para poderem entortar; a pedra sai irregular.
func _caixa_macia(p:Vector3,t:Vector3,c:Variant,h:float) -> void:
	var s:=t*.5
	var m:=minf(s.x,minf(s.y,s.z))
	var pedra:=_e_pedra(c) and m<.45
	var r:=minf(clampf(maxf(h*1.5,m*(.5 if pedra else .3)),.004,.09 if pedra else .06),m*.82)
	var e:=s-Vector3.ONE*r
	var cinzel:=[]
	if pedra:
		var j:=minf(m*.3,.045)
		for k in 8:
			var q:=origem*p+Vector3(k&1,(k>>1)&1,k>>2)
			cinzel.append(Vector3(_acaso(q),_acaso(q+X*3.1),_acaso(q+Y*5.7))*j)
	local(p)
	var marcas:=[]
	for k in 3:
		var n:=clampi(ceili(2*e[k]/.85),1,9)
		var l:=PackedFloat32Array()
		for i in n+1: l.append(lerpf(-e[k],e[k],float(i)/n))
		marcas.append(l)
	var claro:=variar(c,1.09)
	var escuro:=variar(c,.84)
	for k in 3:
		var u:=(k+1)%3
		var w:=(k+2)%3
		var mu:PackedFloat32Array=marcas[u]
		var mw:PackedFloat32Array=marcas[w]
		var mk:PackedFloat32Array=marcas[k]
		for g:float in [-1.0,1.0]:
			var nr:=O
			nr[k]=g
			for i in mu.size()-1:
				for j in mw.size()-1:
					var pts:=[]
					for d:Array in [[i,j],[i+1,j],[i+1,j+1],[i,j+1]]:
						var q:=O
						q[k]=g*s[k]
						q[u]=mu[d[0]]
						q[w]=mw[d[1]]
						pts.append(_talha(q,s,cinzel))
					_lisos=[nr,nr,nr,nr]
					face(pts,c,nr)
			for g2:float in [-1.0,1.0]:
				# aresta ao longo de k, entre as faces u e w
				var na:=O
				na[u]=g
				var nb:=O
				nb[w]=g2
				var nm:=(na+nb).normalized()
				var passos:=[na,nm,nb] if r>.018 else [na,nb]
				for i in mk.size()-1:
					for z in passos.size()-1:
						var n1:Vector3=passos[z]
						var n2:Vector3=passos[z+1]
						var c0:=O
						c0[u]=g*e[u]
						c0[w]=g2*e[w]
						var c1:=c0
						c0[k]=mk[i]
						c1[k]=mk[i+1]
						_lisos=[n1,n1,n2,n2]
						var cima:=(n1+n2).y
						face([_talha(c0+n1*r,s,cinzel),_talha(c1+n1*r,s,cinzel),_talha(c1+n2*r,s,cinzel),_talha(c0+n2*r,s,cinzel)],claro if cima>.5 else (escuro if cima<-.5 else c),nm)
	for k in 8:
		var g:=Vector3(1 if k&1 else -1,1 if k&2 else -1,1 if k&4 else -1)
		var q:=e*g
		_lisos=[X*g.x,Y*g.y,Z*g.z]
		face([_talha(q+X*g.x*r,s,cinzel),_talha(q+Y*g.y*r,s,cinzel),_talha(q+Z*g.z*r,s,cinzel)],c,g)
	_lisos=[]
	volta()

func _talha(q:Vector3,s:Vector3,cinzel:Array) -> Vector3:
	if cinzel.is_empty(): return q
	var u:=(q/s+Vector3.ONE)*.5
	var a:Vector3=(cinzel[0] as Vector3).lerp(cinzel[1],u.x).lerp((cinzel[2] as Vector3).lerp(cinzel[3],u.x),u.y)
	var b:Vector3=(cinzel[4] as Vector3).lerp(cinzel[5],u.x).lerp((cinzel[6] as Vector3).lerp(cinzel[7],u.x),u.y)
	return q+a.lerp(b,u.z)

func _e_pedra(c:Variant) -> bool:
	return c in ROCHA

func caixa(p:Vector3,t:Vector3,c:Variant,h:=0.0) -> void:
	if redondo and t[t.max_axis_index()]>.13 and t[t.min_axis_index()]>.012:
		_caixa_macia(p,t,c,h)
		return
	var s:=t*.5
	h=minf(h,minf(s.x,minf(s.y,s.z))*.77)
	local(p)
	var a:=anel(s.x,s.z,h-s.y,h)
	var b:=anel(s.x,s.z,s.y-h,h)
	faixa(a,b,c)
	if h>0:
		var f:=anel(s.x-h*.62,s.z-h*.62,-s.y,h*.56)
		var g:=anel(s.x-h*.62,s.z-h*.62,s.y,h*.56)
		faixa(f,a,variar(c,.81))
		faixa(b,g,variar(c,1.08))
		a=f
		b=g
	face(a,c,-Y)
	face(b,c,Y)
	volta()

func eixo(d:Vector3) -> Basis:
	var u:=d.normalized()
	var w:=(Z if absf(u.z)<.96 else X).cross(u).normalized()
	return Basis(w,u,w.cross(u))

func viga(a:Vector3,b:Vector3,l:float,c:Variant,prof:=0.0,h:=0.0) -> void:
	local((a+b)*.5,eixo(b-a))
	caixa(O,Vector3(l,b.distance_to(a),prof if prof>0 else l),c,h)
	volta()

## Pares (altura, raio) ao longo de Y.
func torno(p:Vector3,ar:Array,c:Variant,n:=10) -> void:
	if redondo and n>=5 and not (n==6 and ar[1]>.04):
		_torno_macio(p,ar,c,n)
		return
	local(p)
	var a:=[]
	for j in range(0,ar.size(),2):
		var b:=[]
		for i in n:
			var u:=TAU*i/n
			b.append(Vector3(cos(u)*ar[j+1],ar[j],sin(u)*ar[j+1]))
		if j==0: face(b,c,-Y)
		else: faixa(a,b,c)
		a=b
	face(a,c,Y)
	volta()

func _torno_macio(p:Vector3,ar:Array,c:Variant,n:int) -> void:
	local(p)
	var gordo:=0.0
	for j in range(1,ar.size(),2): gordo=maxf(gordo,ar[j])
	var m:=maxi(n,20 if gordo>.35 else (14 if gordo>.1 else (10 if gordo>.045 else 6)))
	var voltas:=PackedVector2Array()
	for i in m+1: voltas.append(Vector2(cos(TAU*i/m),sin(TAU*i/m)))
	var trechos:=ar.size()/2-1
	var nt:=[]
	for j in trechos: nt.append(Vector2(ar[j*2+2]-ar[j*2],-(ar[j*2+3]-ar[j*2+1])).normalized())
	for j in trechos:
		var n0:Vector2=nt[j]
		var n1:Vector2=nt[j]
		if j>0 and n0.dot(nt[j-1])>.5: n0=(n0+(nt[j-1] as Vector2)).normalized()
		if j<trechos-1 and n1.dot(nt[j+1])>.5: n1=(n1+(nt[j+1] as Vector2)).normalized()
		var y0:float=ar[j*2]
		var r0:float=ar[j*2+1]
		var y1:float=ar[j*2+2]
		var r1:float=ar[j*2+3]
		for i in m:
			var a:=voltas[i]
			var b:=voltas[i+1]
			_lisos=[Vector3(a.x*n0.x,n0.y,a.y*n0.x),Vector3(b.x*n0.x,n0.y,b.y*n0.x),Vector3(b.x*n1.x,n1.y,b.y*n1.x),Vector3(a.x*n1.x,n1.y,a.y*n1.x)]
			face([Vector3(a.x*r0,y0,a.y*r0),Vector3(b.x*r0,y0,b.y*r0),Vector3(b.x*r1,y1,b.y*r1),Vector3(a.x*r1,y1,a.y*r1)],c,Vector3((a.x+b.x)*nt[j].x,nt[j].y*2,(a.y+b.y)*nt[j].x))
	_lisos=[]
	for q:Array in [[ar[0],ar[1],-1],[ar[-2],ar[-1],1]]:
		var tampa:=[]
		for i in m: tampa.append(Vector3(voltas[i].x*q[1],q[0],voltas[i].y*q[1]))
		if q[1]>.012: face(tampa,c,Y*q[2])
	volta()

func tubo(a:Vector3,b:Vector3,r:float,c:Variant,n:=8,r2:=-1.0) -> void:
	if a.distance_squared_to(b)<.000001: return
	local(a,eixo(b-a))
	torno(O,[0,r,a.distance_to(b),r2 if r2>=0 else r],c,n)
	volta()

func bola(p:Vector3,r:Vector3,c:Variant,n:=8) -> void:
	local(p,Basis.from_scale(r))
	if redondo:
		torno(O,[-1,.06,-.92,.39,-.71,.71,-.38,.92,0,1,.38,.92,.71,.71,.92,.39,1,.06],c,n)
		volta()
		return
	torno(O,[-.98,.16,-.63,.8,0,1,.65,.79,.98,.15],c,n)
	volta()

func fio(pts:Array,r:float,c:Variant,n:=5) -> void:
	for i in pts.size()-1: tubo(pts[i],pts[i+1],r,c,n)

func argola(p:Vector3,r:float,l:float,c:Variant,n:=14) -> void:
	var pts:=[]
	for i in n+1: pts.append(p+r*(X*cos(TAU*i/n)+Y*sin(TAU*i/n)))
	fio(pts,l,c)

func arco(p:Vector3,r:float,h:float,l:float,prof:float,c:Variant,plano:=false,n:=14) -> void:
	# Ombreiras curvas ou enchimento entre arco e verga.
	for i in n:
		var q:=[]
		for j in [i,i+1]:
			var u:float=PI*j/n
			q.append(p+Vector3(cos(u)*r,sin(u)*h,0))
			q.append(p+(Vector3(cos(u)*r,l,0) if plano else Vector3(cos(u)*(r+l),sin(u)*(h+l),0)))
		face([q[0],q[2],q[3],q[1]],c,Z)
		var d:Vector3=-Z*prof
		face([q[0]+d,q[2]+d,q[3]+d,q[1]+d],c,-Z)
		face([q[0],q[2],q[2]+d,q[0]+d],c,p-q[0])
		face([q[1],q[3],q[3]+d,q[1]+d],c,Y)

func rede(a:Vector3,b:Vector3,queda:float,boias:=true) -> void:
	var m:=12
	var pts:=[]
	for j in 6:
		for i in m+1:
			var u:=float(i)/m
			var k:=j/5.0
			var p:=a.lerp(b,u)+Vector3(0,-queda*(.28+.72*k),.12*sin(PI*k))*sin(PI*u)
			if i>0: tubo(pts[-1],p,.016 if j in [0,5] else .009,"e7ba77",4)
			if j and i>0: tubo(pts[-m-2],p,.009,"e9bd7a",4)
			if boias and j==5 and i%2==1: bola(p,Vector3.ONE*.083,OURO,7)
			pts.append(p)

func pilar(p:Vector3,h:float,l:=.25) -> void:
	caixa(p+Y*h*.5,Vector3(l,h,l),P,.025)
	for q:Array in [[.17,.34,.12],[.36,.1,.08],[h-.3,.07,.07],[h-.135,.22,.12],[h-.03,.06,.22]]:
		caixa(p+Y*q[0],Vector3(l+q[2],q[1],l+q[2]),MEL if q[1]<.2 else P,.016)

func balaustres(a:Vector3,b:Vector3,h:float,n:int,c:Variant) -> void:
	viga(a+Y*h,b+Y*h,.119,c,.16,.018)
	viga(a,b,.12,c,.15,.01)
	for i in n:
		var p:=a.lerp(b,(i+.5)/n)
		torno(p,[0,.081,.14*h,.085,.20*h,.045,.36*h,.09,.46*h,.093,.7*h,.046,.83*h,.042,.88*h,.066,h,.063],c,8)

func fundacao(p:Vector3,l:float,h:float,linhas:=2) -> void:
	caixa(p+Y*h*.5,Vector3(l,h,.14),"d5b18a")
	for j in linhas:
		var x:=-l*.5
		while x<l*.5-.01:
			var t:=minf(l*.5-x,rng.randf_range(.33,.79))
			if l*.5-x-t<.24: t=l*.5-x
			var d:=h/linhas
			caixa(p+Vector3(x+t*.5,d*(j+.5),.03),Vector3(t-.015,d-.014,.15),sorte(ROCHA),.062)
			x+=t

func lampiao(p:Vector3) -> void:
	viga(p,p+Z*.42,.056,FERRO)
	var b:=p+Z*.33-Y*.59
	torno(b,[.045,.086,.34,.127],"ffc55b",6)
	torno(b,[0,.054,.06,.13,.09,.11],FERRO,6)
	torno(b,[.34,.16,.385,.17,.48,.06,.51,.025],FERRO,6)
	argola(b+Y*.53,.063,.012,FERRO,8)
	for i in 6:
		var q:=X*cos(i*PI/3)+Z*sin(i*PI/3)
		tubo(b+Y*.07+q*.10,b+Y*.35+q*.129,.012,FERRO,5)

func janela(p:Vector3,c:Variant,esc:=1.0) -> void:
	local(p,Basis.IDENTITY.scaled(Vector3.ONE*esc))
	caixa(O,Vector3(1.05,1.34,.07),ESC,.019)
	caixa(Z*.045,Vector3(.88,1.19,.04),"342536")
	caixa(Z*.107,Vector3(.045,1.23,.045),MEL)
	for i in [-1,1]:
		caixa(Vector3(.485*i,0,.074),Vector3(.086,1.29,.1),P,.012)
		caixa(Vector3(0,.202*i,.105),Vector3(.92,.053,.041),MEL)
		local(Vector3(.699*i,0,.075),i*-.21)
		caixa(O,Vector3(.37,1.27,.065),variar(c,.62),.018)
		for j in 9: caixa(Vector3(0,-.52+j*.132,.047),Vector3(.27,.105,.05),variar(c,.96 if j%2 else 1.08))
		for s in [-1,1]: caixa(Vector3(s*.163,0,.05),Vector3(.055,1.28,.074),c,.008)
		volta()
		for j in 3:
			var x:float=i*(.18+.087*j)
			viga(Vector3(x,.58,.072),Vector3(i*.36,-.18,.075),.083,variar(PANO,1-j*.1),.029)
			viga(Vector3(i*.36,-.18,.075),Vector3(x*.66+i*.12,-.58,.075),.08,PANO,.029)
	caixa(Vector3(0,-.68,.09),Vector3(1.23,.124,.2),c,.02)
	arco(Vector3(0,.59,.13),.54,.105,.098,.155,c)
	for i in [-1,1]:
		caixa(Vector3(.392*i,.021,.085),Vector3(.028,1.17,.034),MEL)
	volta()

func vaso(p:Vector3,t:=1.0,c:Variant="c56033") -> void:
	local(p,Basis.IDENTITY.scaled(Vector3.ONE*t))
	torno(O,[0,.155,.05,.18,.27,.25,.38,.22,.47,.12,.52,.13,.53,.165,.575,.16],c,12)
	tubo(Y*.574,Y*.581,.13,ESC,12)
	volta()

func flor(p:Vector3,l:float=.32) -> void:
	for j in 9:
		var d:=Vector3(rng.randf_range(-1,1),rng.randf_range(-.5,1.15),rng.randf_range(-1,1)).normalized()*l
		var u:=d.cross(Vector3(.2,1,.3)).normalized()*l*.31
		var meio:=p+d*.53+Y*.055
		var c:=sorte(["426223","779728","546e1d","99aa30"])
		dupla([p,meio-u,p+d,meio+u],c)
	for j in 5:
		var q:=p+Vector3(rng.randf_range(-.65,.65),rng.randf_range(.05,.81),rng.randf_range(-.62,.65))*l
		bola(q,Vector3.ONE*l*.24,sorte(["ff4574","ed2058","d8327b","ff779e"]),5)
		bola(q+Z*l*.195,Vector3.ONE*l*.066,"ffd486",4)

func telha(a:Vector3,b:Vector3,r:float,c:Variant,n:=5) -> void:
	var d:=(b-a).normalized()
	var u:=d.cross(Y).normalized()
	if u.length_squared()<.5: u=X
	var w:=u.cross(d).normalized()
	if w.y<0: w=-w
	var tampa:=[a-w*.015]
	for j in n:
		var x:=PI*j/n
		var y:=PI*(j+1)/n
		var p:Vector3=(u*cos(x)+w*sin(x)*.68)*r
		var q:Vector3=(u*cos(y)+w*sin(y)*.68)*r
		if redondo:
			var n1:=(u*cos(x)+w*sin(x)/.68).normalized()
			var n2:=(u*cos(y)+w*sin(y)/.68).normalized()
			_lisos=[n1,n1,n2,n2]
		face([a+p,b+p*.88,b+q*.88,a+q],c,p+q)
		_lisos=[]
		tampa.append(a+p)
	tampa.append(a-u*r)
	face(tampa,variar(c,.76),-d)

func telhado(p:Vector3,l:float,prof:float,h:float,passo:=.34,queda:=-1.0) -> void:
	# Quatro águas. A cobertura de cada fileira dobra por cima da anterior.
	var rec:=minf(l,prof)*.47 if queda<0 else queda
	var a:=l/2
	var b:=prof/2
	var fundo:=(.035 if queda==0 else .13) if redondo else 0.0  # o telhado velho cede no meio da agua
	local(p)
	for i in 4:
		var m:=a if i%2==0 else b
		var f:=b if i%2==0 else a
		var recuo:=b if i%2==0 else rec
		var esq:=rec if i%2==0 else b
		local(O,PI*.5*i)
		caixa(Vector3(0,-.116,f-.04),Vector3(m*2+.06,.22,.21),ESC,.027)
		caixa(Vector3(0,-.052,f+.036),Vector3(m*2+.16,.094,.135),P,.014)
		if recuo>0:
			var aa:=Vector3(-m,0,f)
			var bb:=Vector3(m,0,f)
			var cc:=Vector3(m-esq,h,f-recuo)
			var dd:=Vector3(-m+esq,h,f-recuo)
			if redondo:
				for z in 5:
					var t0:=z/5.0
					var t1:=(z+1)/5.0
					var q0:=-Y*(h*fundo*sin(PI*t0)+.03)
					var q1:=-Y*(h*fundo*sin(PI*t1)+.03)
					var pts:=[aa.lerp(dd,t0)+q0,bb.lerp(cc,t0)+q0,bb.lerp(cc,t1)+q1,aa.lerp(dd,t1)+q1]
					if pts[2].distance_to(pts[3])<.01: pts.pop_back()
					dupla(pts,"873621")
			else: dupla([aa,bb,cc,dd] if i%2==0 else [aa,bb,cc],"873621")
			var n:=ceili(2*m/passo)
			var r:=m/n
			var vezes:=ceili(Vector2(recuo,h).length()/.55)
			for k in n:
				var x:=-m+(k+.5)*2*r
				var fim:=minf(1,(m-absf(x))/esq) if esq>0 else 1.0
				var cor_base:=sorte(BARRO)
				for j in vezes:
					if i==0 and l==9.2 and absf(x+.67)<1.02 and j<4: continue
					if float(j)/vezes>=fim: break
					var t:=float(j)/vezes
					var q:=minf(fim,(j+1.12)/vezes)
					var ini:=Vector3(x,h*t+.044,f-recuo*t+.057)
					var ate:=Vector3(x,h*q+.014,f-recuo*q)
					if fundo>0:
						ini.y-=h*fundo*sin(PI*t)
						ate.y-=h*fundo*sin(PI*q)
					telha(ini,ate,r*(1.12 if redondo else 1.04),variar(cor_base,rng.randf_range(.8,1.14)),4)
			if rec>0 and redondo:
				for z in 5: cumeeira(aa.lerp(dd,z/5.0)+Y*(.1-h*fundo*sin(PI*z/5.0)),aa.lerp(dd,(z+1)/5.0)+Y*(.1-h*fundo*sin(PI*(z+1)/5.0)),.17)
			elif rec>0: cumeeira(aa+Y*.1,dd+Y*.10,.16)
		volta()
	if l>rec*2: cumeeira(Vector3(-a+rec,h+.1,0),Vector3(a-rec,h+.1,0),.16)
	volta()

func cumeeira(a:Vector3,b:Vector3,r:float) -> void:
	var n:=ceili(a.distance_to(b)/.48)
	for i in n: tubo(a.lerp(b,float(i)/n),a.lerp(b,(i+1.06)/n),r,sorte(BARRO),8,r*.84)

func chamine(p:Vector3,h:float,esc:=1.0,c:Variant=CAL) -> void:
	local(p,Basis.from_scale(Vector3(esc,1,esc)))
	var a:=anel(.64,.62,0,.045)
	var b:=anel(.44,.42,h-.49,.04)
	faixa(a,b,c)
	caixa(Y*(h-.55),Vector3(1,.125,1),CAL2,.025)
	caixa(Y*(h-.33),Vector3(.66,.38,.66),ESC)
	for i in [-.39,.39]:
		for j in [-.39,.39]:
			caixa(Vector3(i,h-.32,j),Vector3(.14,.43,.14),c,.018)
	caixa(Y*(h-.103),Vector3(1,.12,1),P,.012)
	for i in 5: telha(Vector3(-.408+i*.204,h-.045,.55),Vector3(-.408+i*.204,h-.044,-.55),.107,sorte(BARRO))
	volta()

func porta(c:Variant) -> void:
	caixa(Vector3(0,1.063,-.043),Vector3(1.421,2.11,.03),ANIL)
	for i in 8:
		caixa(Vector3((i-3.5)*.177,1.063,0),Vector3(.168,2.117,.085),variar(c,rng.randf_range(.77,1.1)),.009)
	for y in [.29,1.87]:
		caixa(Vector3(0,y,.05),Vector3(1.44,.125,.043),variar(c,.65),.012)
		for j in 6: bola(Vector3((j-2.5)*.22,y,.077),Vector3.ONE*.021,OURO,5)
	bola(Vector3(.40,1.06,.08),Vector3(.075,.08,.048),OURO)
	argola(Vector3(.4,.97,.12),.092,.018,OURO)

func batente(c:Variant) -> void:
	for i in [-1,1]:
		caixa(Vector3(.793*i,1.06,0), Vector3(.149,2.14,.18),c,.014)
	caixa(Y*2.176,Vector3(1.83,.18,.21),c,.017)
	caixa(Y*2.285,Vector3(1.98,.076,.26),variar(c,1.2),.012)

func remo(a:Vector3,b:Vector3) -> void:
	local(a,eixo(b-a))
	tubo(Y*.35,Y*b.distance_to(a),.035,MEL)
	local(O,Basis.from_scale(Vector3(1,1,.33)))
	torno(O,[0,.075,.05,.106,.42,.089,.61,.038],P)
	volta()
	volta()

func banqueta(p:Vector3,h:=.62) -> void:
	tubo(p+Y*(h-.086),p+Y*h,.267,MEL,14)
	for i in 4:
		var d:=X*cos(PI*i*.5+.7)+Z*sin(PI*i*.5+.7)
		viga(p+.23*d,p+.152*d+Y*(h-.059),.062,P)
	local(p+.19*Y,Basis(X,PI/2))
	argola(O,.186,.02,MEL,8)
	volta()

func mesa(p:Vector3,l:float,f:float,h:float) -> void:
	caixa(p+Y*(h-.117),Vector3(l-.17,.177,f-.17),P,.023)
	for j in 5: caixa(p+Vector3(0,h-.049,(j-2)*f/5),Vector3(l,.098,f/5-.005),variar(MEL,rng.randf_range(.8,1)),.012)
	for i in [-1,1]:
		for j in [-1,1]:
			caixa(p+Vector3((l*.5-.133)*i,h*.5-.08,(f*.5-.133)*j),Vector3(.118,h-.16,.118),P,.014)

func corda(p:Vector3,raio:float,n:=5) -> void:
	local(p,Basis(X,PI*.5))
	for i in n: argola(Z*.041*i,raio+.008*sin(i*3),.028,"d6964c",16)
	volta()

func cesto(p:Vector3,r:float,h:float) -> void:
	local(p)
	torno(O,[0,r*.76,h*.85,r,h,r],"a95627",12)
	for i in 5: tubo(Y*(.04+i*.195)*h,Y*(.102+i*.195)*h,r*(.79+.061*i),"d59243",12)
	for i in 12:
		var d:=X*cos(i*PI/6)+Z*sin(i*PI/6)
		tubo(d*r*.773,d*r+Y*h,r*.05,"e7af63",5)
	tubo(Y*h,Y*(h+.005),r*.9,ESC,12)
	volta()

func barril(p:Vector3,s:=1.0) -> void:
	local(p,Basis.from_scale(Vector3.ONE*s))
	torno(O,[0,.318,.218,.36,.48,.385,.758,.363,.95,.322],P,14)
	for i in 14:
		var d:=Vector3(cos(i*PI/7),0,sin(i*PI/7))
		tubo(d*.317,d*.387+Y*.48,.009,ESC,4)
		tubo(d*.387+Y*.48,d*.322+Y*.946,.009,ESC,4)
	for k in [.05,.225,.70,.9]:
		var r:=.354 if k<.1 or k>.85 else .387
		tubo(Y*(k-.03),Y*(k+.03),r,"474153",14)
	tubo(Y*.949,Y*.96,.294,MEL,14)
	volta()

func peixe(p:Vector3,s:float,c:Variant) -> void:
	local(p,Basis.from_scale(Vector3.ONE*s))
	bola(O,Vector3(.417,.164,.114),c,10)
	for i in [-1,1]:
		bola(Vector3(.221,.038,i*.098),Vector3.ONE*.036,ESC,6)
		bola(Vector3(-.44,i*.083,0),Vector3(.113,.091,.058),c,6)
		dupla([Vector3(-.14,.122,0),Vector3(-.21,.244,0),Vector3(.1,.161,0)],c)
	volta()
