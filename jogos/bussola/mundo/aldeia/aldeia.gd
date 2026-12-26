extends Node3D
## Amostra: prado ondulado, casas de reboco grosso e serras ao fundo. Formas primeiro, detalhe depois.
const Pintor:=preload("res://mundo/vila/pintor.gd")
const Oficina:=preload("res://mundo/vila/oficina.gd")
const TINTAS:=preload("res://mundo/vila/pintura/tintas.res")
const Y:=Vector3.UP
const LADO:=74.0
## x, z, giro, largura, fundo, parede, tipo
const CASAS:=[
	[-9.5,-7.0,.55,7.4,5.6,2.7,0],
	[10.5,-15.0,-.62,8.6,6.2,3.0,1],
	[-6.0,-27.0,.18,6.6,5.2,2.6,2],
	[21.0,-31.0,-.95,7.6,5.6,2.8,0],
	[-22.0,-20.0,1.0,7.0,5.4,2.7,1],
	[6.0,-41.0,.1,9.4,6.6,3.3,1],
]
const TORRE:=Vector2(-15.5,-44.0)
const TRILHO:=[Vector2(1.5,16),Vector2(.5,4),Vector2(-1.5,-8),Vector2(2.5,-20),Vector2(4.5,-32),Vector2(-4.,-42),Vector2(-14,-40)]
const RAMAIS:=[[Vector2(-1.5,-8),Vector2(-6.6,-3.6)],[Vector2(1.6,-17),Vector2(7.6,-11.6)],[Vector2(4,-30),Vector2(17,-28)]]
var r:=RandomNumberGenerator.new()
var n1:=FastNoiseLite.new()
var e:Object

func _init() -> void:
	r.seed=11
	n1.seed=5
	n1.frequency=.022
	n1.fractal_octaves=2

func _bruto(x:float,z:float) -> float:
	var h:=1.3*n1.get_noise_2d(x,z)*2.0+.35*sin(x*.21+z*.13)+.22*sin(z*.33-x*.11)
	h+=5.2*smoothstep(-12.,-58.,z)                                   # sobe para o fundo
	h+=3.4*smoothstep(10.,34.,x+.25*z)                               # ombro direito
	h+=2.6*smoothstep(-13.,-36.,x)                                   # ombro esquerdo
	h+=3.6*exp(-pow(Vector2(x-TORRE.x,z-TORRE.y).length()/9.5,4.))    # morro da torre
	return h

func altura(x:float,z:float) -> float:
	var h:=_bruto(x,z)
	for c:Array in CASAS:
		var d:=Vector2(x-c[0],z-c[1]).length()
		h=lerpf(_bruto(c[0],c[1]),h,smoothstep(maxf(c[3],c[4])*.55,maxf(c[3],c[4])*1.05,d))
	return h

func trilho(x:float,z:float) -> float:
	var q:=Vector2(x,z)
	var d:=99.
	for i in TRILHO.size()-1: d=minf(d,q.distance_to(Geometry2D.get_closest_point_to_segment(q,TRILHO[i],TRILHO[i+1])))
	var l:=1.25+.35*sin(x*.7+z*.5)
	var m:=1.-smoothstep(l*.55,l*1.3,d)
	for s:Array in RAMAIS: m=maxf(m,1.-smoothstep(.4,1.15,q.distance_to(Geometry2D.get_closest_point_to_segment(q,s[0],s[1]))))
	return m

func _ready() -> void:
	Oficina.redondo=true
	_chao()
	_serras()
	for c:Array in CASAS:
		e=Pintor.new()
		e.rng.seed=int(c[0]*31+c[1]*7)
		e.torto=.8
		e.local(Vector3(c[0],altura(c[0],c[1])-.05,c[1]),c[2])
		_casa(c[3],c[4],c[5],c[6])
		e.volta()
		_fecha("Casa")
	e=Pintor.new()
	_torre()
	_fecha("Torre")
	e=Pintor.new()
	_arredores()
	_fecha("Arredores")
	_arvores()
	_erva()
	Oficina.redondo=false

func _fecha(nome:String) -> void:
	var m:MeshInstance3D=e.juntar(self,nome,0.,true)
	var corpo:=StaticBody3D.new()
	var f:=CollisionShape3D.new()
	f.shape=m.mesh.create_trimesh_shape()
	corpo.add_child(f)
	m.add_child(corpo)

# ---------- casas ----------
## Perfil do telhado: 0 no beiral, 1 na cumeeira. Abre em sino para fora.
func _agua(t:float) -> float:
	return .30*t+.70*pow(t,1.55)

func _casa(l:float,f:float,h:float,tipo:int) -> void:
	var ht:=f*.56
	var beira:=.95
	var base:Color=e.cor(Oficina.CAL)
	var mf:=f*.5+beira
	# altura do telhado num ponto; a cumeeira cede no meio e levanta nas pontas
	var tel:=func(x:float,z:float) -> float:
		var t:=clampf(1.-absf(z)/mf,0.,1.)
		var ponta:=pow(absf(x)/(l*.5+.8),2.2)
		return h-.62+ht*1.18*_agua(t)+ponta*(.12+.34*t)
	# paredes: planta de cantos moles, mais larga em baixo, com barriga
	e.camada=0
	var m:=56
	var nv:=9
	var pontos:=[]
	var fora:=[]
	for j in nv+1:
		var t:=j/float(nv)
		var linha:=[]
		for i in m+1:
			var a:=TAU*i/m
			var c:=cos(a)
			var s:=sin(a)
			var k:=pow(pow(absf(c),7.)+pow(absf(s),7.),-1./7.)
			var alarga:=.26*pow(1.-t,2.2)+.05*sin(a*3.+t*4.+l)
			var x:=k*c*(l*.5)+c*alarga
			var z:=k*s*(f*.5)+s*alarga
			linha.append(Vector3(x,-.7+t*(tel.call(x,z)-.12+.7),z))
		pontos.append(linha)
	for j in nv+1:
		var linha:=[]
		for i in m+1:
			var a:Vector3=pontos[j][(i+1)%m]-pontos[j][(i-1+m)%m]
			var b:Vector3=pontos[mini(j+1,nv)][i]-pontos[maxi(j-1,0)][i]
			linha.append(b.cross(a).normalized())
		fora.append(linha)
	for j in nv:
		for i in m:
			var g:Vector3=fora[j][i]
			e._lisos=[fora[j][i],fora[j][i+1],fora[j+1][i+1],fora[j+1][i]]
			e.face([pontos[j][i],pontos[j][i+1],pontos[j+1][i+1],pontos[j+1][i]],base,g)
	e._lisos=[]
	e.camada=-1
	_pedras(l,f)
	_telhado(l+1.7,mf,tel)
	# barrotes do beiral
	for i in int(l/1.15):
		var x:=(i-(int(l/1.15)-1)*.5)*1.15
		for s:float in [-1.,1.]: e.viga(Vector3(x,h-.42,s*(f*.5-.2)),Vector3(x,tel.call(x,mf-.18)-.24,s*(mf-.12)),.17,Oficina.P,.2)
	# empenas: viga da cumeeira e duas tesouras grossas
	for s:float in [-1.,1.]:
		var x:=s*(l*.5+.62)
		e.viga(Vector3(s*(l*.5-.3),tel.call(x,0.)-.36,0),Vector3(s*(l*.5+.98),tel.call(x,0.)-.30,0),.26,Oficina.P,.3)
		for g:float in [-1.,1.]:
			for k in 4: e.viga(Vector3(x,tel.call(x,mf*k/4.)-.24,g*mf*k/4.),Vector3(x,tel.call(x,mf*(k+1)/4.)-.24,g*mf*(k+1)/4.),.15,Oficina.ESC,.24)
	# porta e janelas: poucas e grandes
	e.local(Vector3(-l*.16,.0,f*.5+.13))
	_porta()
	e.volta()
	_janela(Vector3(l*.27,1.45,f*.5+.13),0.)
	_janela(Vector3(l*.5+.13,1.5,f*.08),PI*.5)
	_janela(Vector3(-l*.5-.13,1.5,-f*.05),-PI*.5)
	if tipo!=2: _janela(Vector3(l*.5+.03,h+.62,0),PI*.5,.72)
	if tipo!=1:
		_chamine(Vector3(-l*.5-.35,0,-f*.12),h+ht+1.5)
	else:
		_chamine(Vector3(l*.2,h*.7,-f*.22),ht+2.0,.78)
	if tipo!=2: _alpendre(l,f,h)

func _pedras(l:float,f:float) -> void:
	# soco irregular: pedras roladas que sobem mais nos cantos
	for lado in 4:
		var c:=l if lado%2==0 else f
		var d:=(f if lado%2==0 else l)*.5+.17
		e.local(Vector3.ZERO,PI*.5*lado)
		var x:=-c*.5-.1
		while x<c*.5:
			var larg:=e.rng.randf_range(.42,.85) as float
			var canto:=1.-smoothstep(.3,1.5,c*.5-absf(x+larg*.5))
			var topo:=.18+canto*1.05+e.rng.randf_range(-.1,.22) as float
			var y:=-.45
			while y<topo:
				var a:=e.rng.randf_range(.34,.5) as float
				if not (lado==0 and absf(x+larg*.5+l*.16)<1.05):
					e.caixa(Vector3(x+larg*.5,y+a*.5,d-.1),Vector3(larg-.02,a-.02,.42),e.sorte(Oficina.ROCHA),.05)
				y+=a
			x+=larg
		e.volta()

func _telhado(l:float,mf:float,tel:Callable) -> void:
	var nx:=12
	var nt:=8
	for s:float in [-1.,1.]:
		for i in nx:
			for k in nt:
				var q:=[]
				var b:=[]
				for d:Array in [[i,k],[i+1,k],[i+1,k+1],[i,k+1]]:
					var x:float=(d[0]/float(nx)-.5)*l
					var z:float=mf*(1.-d[1]/float(nt))
					q.append(Vector3(x,tel.call(x,z)-.02,s*z))
					b.append(Vector3(x,tel.call(x,z)-.2,s*z))
				e.face(q,"873621",Y)
				e.face(b,Oficina.P,-Y)
				if k==0: e.face([q[0],q[1],b[1],b[0]],Oficina.ESC,Vector3(0,0,s))
				if i==0: e.face([q[0],q[3],b[3],b[0]],Oficina.ESC,Vector3.LEFT)
				if i==nx-1: e.face([q[1],q[2],b[2],b[1]],Oficina.ESC,Vector3.RIGHT)
		var cols:=int(l/.40)
		var fil:=int(mf*1.25/.52)
		for i in cols:
			var x:=(i+.5-cols*.5)*l/cols
			var tom:String=e.sorte(Oficina.BARRO)
			for k in fil:
				var z0:=mf*(1.-k/float(fil))+.07
				var z1:=mf*(1.-(k+1.15)/float(fil))
				if z1<0.: z1=0.
				var dx:=e.rng.randf_range(-.02,.02) as float
				e.telha(Vector3(x+dx,tel.call(x,z0-.07)+.05,s*z0),Vector3(x,tel.call(x,z1)+.02,s*z1),.225,e.variar(tom,e.rng.randf_range(.78,1.16)),5)
	for i in 14:
		var x0:=(i/14.-.5)*l
		var x1:=((i+1.12)/14.-.5)*l
		e.tubo(Vector3(x0,tel.call(x0,0.)+.04,0),Vector3(x1,tel.call(x1,0.)+.02,0),.24,e.sorte(Oficina.BARRO),10,.2)

func _porta() -> void:
	e.caixa(Vector3(0,1.05,-.12),Vector3(1.5,2.3,.25),"342536")
	for i in 5: e.caixa(Vector3((i-2)*.25,1.02,.02),Vector3(.24,2.05,.12),e.variar(Oficina.P,e.rng.randf_range(.85,1.2)),.03)
	for y:float in [.42,1.62]: e.caixa(Vector3(0,y,.1),Vector3(1.2,.16,.07),Oficina.ESC,.03)
	for s:float in [-1.,1.]: e.caixa(Vector3(s*.78,1.08,.06),Vector3(.26,2.35,.34),Oficina.MEL,.06)
	e.caixa(Vector3(0,2.3,.08),Vector3(2.15,.32,.42),Oficina.P,.08)
	e.argola(Vector3(.36,1.0,.14),.09,.02,Oficina.FERRO)
	e.caixa(Vector3(0,-.12,.5),Vector3(1.7,.26,.8),e.sorte(Oficina.ROCHA),.08)

func _janela(p:Vector3,g:float,esc:=1.) -> void:
	e.local(p,g)
	e.local(Vector3.ZERO,Basis.from_scale(Vector3.ONE*esc))
	e.caixa(Vector3(0,0,-.06),Vector3(.98,1.02,.2),"342536")
	e.caixa(Vector3(0,0,.05),Vector3(.07,1.0,.07),Oficina.MEL)
	e.caixa(Vector3(0,.02,.05),Vector3(.96,.07,.07),Oficina.MEL)
	for s:float in [-1.,1.]:
		e.caixa(Vector3(s*.52,0,.03),Vector3(.15,1.16,.22),Oficina.P,.04)
		e.local(Vector3(s*.93,-.01,.13),s*-.22)
		for i in 3: e.caixa(Vector3((i-1)*.22,0,0),Vector3(.21,1.1,.075),e.variar(Oficina.AZ,e.rng.randf_range(.8,1.1)),.025)
		for y:float in [-.32,.32]: e.caixa(Vector3(0,y,.05),Vector3(.62,.11,.05),e.variar(Oficina.AZ,.7),.02)
		e.volta()
	e.caixa(Vector3(0,.66,.06),Vector3(1.5,.22,.32),Oficina.P,.06)
	e.caixa(Vector3(0,-.62,.09),Vector3(1.36,.16,.36),Oficina.MEL,.05)
	e.volta()
	e.volta()

func _chamine(p:Vector3,h:float,esc:=1.) -> void:
	e.local(p)
	e.camada=0
	e.torno(Vector3.ZERO,[-.7,1.08*esc,.5,1.0*esc,h*.45,.78*esc,h*.75,.6*esc,h-.7,.52*esc,h-.5,.6*esc,h-.38,.6*esc],Oficina.CAL,16)
	e.camada=-1
	for i in 4:
		var a:=PI*.5*i+.4
		e.caixa(Vector3(cos(a)*.38*esc,h-.16,sin(a)*.38*esc),Vector3(.2,.5,.2),Oficina.CAL2,.05)
	e.torno(Vector3(0,h+.06,0),[0,.72*esc,.1,.74*esc,.34,.42*esc,.62,.06],"c74725",14)
	e.volta()

func _alpendre(l:float,f:float,h:float) -> void:
	# telheiro torto sobre a porta, em dois troncos
	var x:=-l*.16
	var z0:=f*.5+.05
	var z1:=z0+1.95
	var y0:=h-.12
	var y1:=h-.78
	for s:float in [-1.,1.]:
		e.tubo(Vector3(x+s*1.45,-.3,z1-.22),Vector3(x+s*1.38,y1-.02,z1-.25),.15,Oficina.P,9,.11)
		e.viga(Vector3(x+s*1.4,y1-.75,z1-.25),Vector3(x+s*.75,y1-.08,z1-.25),.12,Oficina.ESC)
		e.viga(Vector3(x+s*1.38,y0-.12,z0-.2),Vector3(x+s*1.38,y1-.02,z1),.15,Oficina.P)
	e.viga(Vector3(x-1.85,y1-.02,z1-.25),Vector3(x+1.85,y1-.05,z1-.25),.19,Oficina.P)
	e.dupla([Vector3(x-1.8,y0,z0),Vector3(x+1.8,y0,z0),Vector3(x+1.8,y1+.08,z1),Vector3(x-1.8,y1+.08,z1)],Oficina.ESC)
	for i in 9:
		var c:=x-1.62+i*.405
		var tom:String=e.sorte(Oficina.BARRO)
		for k in 4:
			var a:=Vector3(c,lerpf(y1,y0,k/4.)+.13,lerpf(z1+.12,z0,k/4.))
			var b:=Vector3(c,lerpf(y1,y0,(k+1.15)/4.)+.1,lerpf(z1+.12,z0,(k+1.15)/4.))
			e.telha(a,b,.225,e.variar(tom,e.rng.randf_range(.8,1.15)),5)
	e.lampiao(Vector3(x+1.0,h-.75,z0+.05))

func _torre() -> void:
	var y:=altura(TORRE.x,TORRE.y)
	e.torto=1.
	e.local(Vector3(TORRE.x,y,TORRE.y))
	e.camada=0
	e.torno(Vector3.ZERO,[-1.,2.75,.8,2.5,4.,2.1,9.,1.75,12.6,1.68,13.2,2.05,13.7,2.1],Oficina.CAL,20)
	e.camada=-1
	for i in 26:
		var a:=r.randf()*TAU
		var h:=pow(r.randf(),1.8)*3.
		var d:=lerpf(2.62,2.2,h/4.)
		e.local(Vector3(cos(a)*d,h,sin(a)*d),-a+PI*.5)
		e.caixa(Vector3.ZERO,Vector3(r.randf_range(.5,.95),r.randf_range(.35,.55),.4),e.sorte(Oficina.ROCHA),.06)
		e.volta()
	for i in 8:
		var a:=TAU*i/8
		var d:=Vector3(cos(a),0,sin(a))
		e.tubo(d*1.72+Y*13.6,d*1.72+Y*15.9,.15,Oficina.P,9,.13)
		e.viga(d*1.7+Y*12.6,d*2.45+Y*13.45,.2,Oficina.ESC)
	e.torno(Y*13.6,[0,2.5,.22,2.55,.3,2.3],Oficina.P,20)
	for j in 9:
		var t:=j/9.
		var q:=(j+1.25)/9.
		var r0:=2.75*pow(1.-t,1.25)+.1
		var r1:=2.75*pow(maxf(1.-q,0.),1.25)+.06
		var nn:=maxi(8,int(r0*TAU/.46))
		for i in nn:
			var a:=TAU*(i+.5*(j%2))/nn
			var d:=Vector3(cos(a),0,sin(a))
			e.telha(d*r0+Y*(15.75+4.*t+.08),d*r1+Y*(15.75+4.*q),r0*TAU/nn*.56,e.variar(e.sorte(Oficina.BARRO),r.randf_range(.8,1.15)),4)
	e.torno(Y*15.6,[0,2.6,.3,2.3,4.,.12],Oficina.ESC,18)
	e.bola(Y*19.9,Vector3.ONE*.24,Oficina.OURO)
	e.local(Vector3.ZERO,-1.2)
	for i in 3: _janela(Vector3(0,3.6+i*3.6,1.98-.17*i),0.,.8)
	e.volta()
	e.volta()

func _arredores() -> void:
	e.torto=.6
	# muro de pedra seca que acompanha o relevo
	for linha:Array in [[Vector2(4.6,2.5),Vector2(8.5,-3.5),Vector2(15.5,-6.),Vector2(23.,-5.)],[Vector2(-15.,1.5),Vector2(-19.,-6.),Vector2(-20.,-12.)]]:
		for i in linha.size()-1:
			var a:Vector2=linha[i]
			var b:Vector2=linha[i+1]
			var n:=int(a.distance_to(b)/.58)
			for k in n:
				var q:=a.lerp(b,(k+.5)/n)
				var h:=altura(q.x,q.y)
				for j in 3:
					e.local(Vector3(q.x,h+.1+j*.36,q.y),-(b-a).angle()+r.randf_range(-.12,.12))
					e.caixa(Vector3(r.randf_range(-.1,.1),0,0),Vector3(r.randf_range(.5,.78),r.randf_range(.34,.44),r.randf_range(.5,.68)-.08*j),e.sorte(Oficina.ROCHA),.07)
					e.volta()
	# rochedos moles meio enterrados
	for q:Array in [[14.,-3.,1.9],[16.6,-2.2,1.2],[-17.,-33.,3.2],[-19.8,-36.,2.6],[-11.8,-37.,2.4],[25.,-15.,3.],[-4.5,1.5,.6],[7.,6.,.75],[27.5,-18.,2.1]]:
		_rochedo(Vector3(q[0],altura(q[0],q[1])+q[2]*.12,q[1]),q[2])
	# postes com lanternas e estandartes
	for q:Array in [[3.4,-3.6,.3],[-3.9,-14.,-.4],[7.,-25.5,.2],[.6,-35.,-.2]]: _poste(Vector3(q[0],altura(q[0],q[1]),q[1]),q[2])
	# cerca de troncos
	for i in 9:
		var a:=Vector2(-5.2-i*1.25,3.4+.9*sin(i*.6))
		var b:=Vector2(-5.2-(i+1)*1.25,3.4+.9*sin((i+1)*.6))
		var ha:=altura(a.x,a.y)
		var hb:=altura(b.x,b.y)
		e.tubo(Vector3(a.x,ha-.3,a.y),Vector3(a.x+r.randf_range(-.08,.08),ha+1.15,a.y),.12,Oficina.P,9,.09)
		if i<8:
			for y:float in [.45,.88]: e.tubo(Vector3(a.x,ha+y,a.y),Vector3(b.x,hb+y+r.randf_range(-.06,.06),b.y),.07,Oficina.MEL,8,.055)
	for q:Array in [[-4.9,-3.3],[-4.2,-4.],[6.9,-9.9]]: e.barril(Vector3(q[0],altura(q[0],q[1]),q[1]),1.05)

func _rochedo(p:Vector3,t:float) -> void:
	e.camada=8
	var a:=20
	var b:=11
	var pts:=[]
	for j in b+1:
		var linha:=[]
		for i in a+1:
			var u:=TAU*(i%a)/a
			var w:=PI*j/b-PI*.5
			var d:=Vector3(cos(w)*cos(u),sin(w),cos(w)*sin(u))
			var k:=1.+.55*n1.get_noise_3dv(d*28.+p*9.)+.32*n1.get_noise_3dv(d*70.+p*9.)
			var q:=d*k
			q.y=minf(q.y,.62+.2*q.x)*.86      # topo cortado, como laje inclinada
			linha.append(p+q*t)
		pts.append(linha)
	var nr:=[]
	for j in b+1:
		var linha:=[]
		for i in a+1:
			var g:Vector3=(pts[mini(j+1,b)][i]-pts[maxi(j-1,0)][i]).cross(pts[j][(i+1)%a]-pts[j][(i-1+a)%a])
			linha.append(g.normalized() if g.length()>.0001 else (pts[j][i]-p).normalized())
		nr.append(linha)
	for j in b:
		for i in a:
			var q:=[pts[j][i],pts[j][i+1],pts[j+1][i+1],pts[j+1][i]]
			var l:=[nr[j][i],nr[j][i+1],nr[j+1][i+1],nr[j+1][i]]
			if j==0:
				q.pop_front()
				l.pop_front()
			elif j==b-1:
				q.pop_back()
				l.pop_back()
			e._lisos=l
			e.face(q,"998376",nr[j][i])
	e._lisos=[]
	e.camada=-1

func _poste(p:Vector3,g:float) -> void:
	e.local(p,g)
	e.tubo(Vector3(0,-.4,0),Vector3(.1,4.3,0),.15,Oficina.P,10,.1)
	e.tubo(Vector3(-1.05,3.55,0),Vector3(1.15,3.85,0),.085,Oficina.ESC,9,.07)
	e.viga(Vector3(.08,3.05,0),Vector3(.7,3.72,0),.09,Oficina.ESC)
	for x:float in [-.9,1.]: e.lampiao(Vector3(x,3.65+x*.1,-.33))
	e.volta()

# ---------- chao, erva, arvores, serras ----------
func _chao() -> void:
	var nn:=148
	var passo:=LADO*2/nn
	var st:=SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for j in nn+1:
		for i in nn+1:
			var x:=-LADO+i*passo
			var z:=-LADO-16+j*passo
			st.set_color(Color(trilho(x,z),0,0))
			st.add_vertex(Vector3(x,altura(x,z),z))
	for j in nn:
		for i in nn:
			var k:=j*(nn+1)+i
			for q:int in [k,k+1,k+nn+1,k+1,k+nn+2,k+nn+1]: st.add_index(q)
	st.generate_normals()
	var m:=MeshInstance3D.new()
	m.name="Chao"
	m.mesh=st.commit()
	m.material_override=Pintor.pintar(preload("chao.gdshader"))
	add_child(m)
	m.create_trimesh_collision()

static func tufo(r:RandomNumberGenerator) -> Mesh:
	# touceira de laminas curvas
	var st:=SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 7:
		var a:=TAU*i/7+r.randf()
		var d:=Vector3(cos(a),0,sin(a))
		var u:=Vector3(-d.z,0,d.x)
		var pe:=d*r.randf_range(.03,.2)
		var h:=r.randf_range(.30,.52)
		var l:=r.randf_range(.022,.034)
		var ps:=[pe-u*l,pe+u*l,pe+d*.05+Y*h*.55-u*l*.8,pe+d*.05+Y*h*.55+u*l*.8,pe+d*h*.42+Y*h]
		var us:=[0.,0.,.55,.55,1.]
		for k:int in [0,1,2,1,3,2,2,3,4]:
			st.set_uv(Vector2(0,us[k]))
			st.set_normal(Y)
			st.add_vertex(ps[k])
	return st.commit()

func _erva() -> void:
	var touceira:=tufo(r)
	var mat:=Pintor.pintar(preload("erva.gdshader"))
	var bloco:=9.
	var gi:=int(LADO*2/bloco)
	for cx in gi:
		for cz in gi:
			var ox:=-LADO+cx*bloco
			var oz:=-LADO-16+cz*bloco
			if oz>24.: continue
			var xs:Array[Transform3D]=[]
			for k in 1050:
				var x:=ox+r.randf()*bloco
				var z:=oz+r.randf()*bloco
				if trilho(x,z)>r.randf_range(.1,.5) or _dentro(x,z): continue
				var s:=r.randf_range(.65,1.15)*(1.+.5*n1.get_noise_2d(x*4.,z*4.))
				xs.append(Transform3D(Basis(Y,r.randf()*TAU).scaled(Vector3(1.15,s,1.15)),Vector3(x-ox,altura(x,z)-.03,z-oz)))
			if xs.is_empty(): continue
			var mm:=MultiMesh.new()
			mm.transform_format=MultiMesh.TRANSFORM_3D
			mm.mesh=touceira
			mm.instance_count=xs.size()
			for k in xs.size(): mm.set_instance_transform(k,xs[k])
			var mi:=MultiMeshInstance3D.new()
			mi.multimesh=mm
			mi.position=Vector3(ox,0,oz)
			mi.material_override=mat
			mi.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			mi.visibility_range_end=66.
			add_child(mi)

func _dentro(x:float,z:float) -> bool:
	for c:Array in CASAS:
		var q:=Vector2(x-c[0],z-c[1]).rotated(c[2])
		if absf(q.x)<c[3]*.5+.1 and absf(q.y)<c[4]*.5+.1: return true
	return Vector2(x,z).distance_to(TORRE)<2.6

func _arvores() -> void:
	var b:Object=load("res://mundo/vila/bosque.gd").new()
	var m:ArrayMesh=b.arvore(preload("res://mundo/vila/arvore.res"),false)
	for q:Array in [[-8.2,-15.5,1.75],[-15.5,-1.5,1.5],[17.,-20.,1.35],[-14.,-31.,1.2],[13.5,-37.,1.1],[-30.,-10.,1.4],[31.,-26.,1.4],[-27.,-38.,1.3],[24.,-46.,1.3],[-3.,-54.,1.2],[36.,-40.,1.3],[-38.,-30.,1.3]]:
		var i:=MeshInstance3D.new()
		i.mesh=m
		i.position=Vector3(q[0],altura(q[0],q[1])-.1,q[1])
		i.rotation.y=q[0]
		i.scale=Vector3.ONE*q[2]
		add_child(i)

func _serras() -> void:
	var fr:=FastNoiseLite.new()
	fr.seed=8
	fr.frequency=.0042
	fr.fractal_type=FastNoiseLite.FRACTAL_RIDGED
	fr.fractal_gain=.36
	fr.fractal_octaves=5
	var st:=SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var na:=420
	var nr:=60
	for j in nr+1:
		for i in na+1:
			var a:=PI*2.*(i%na)/na
			var d:=lerpf(62.,520.,pow(j/float(nr),1.35))
			var x:=sin(a)*d
			var z:=-cos(a)*d-16.
			var h:=(fr.get_noise_2d(x,z)*.5+.5)
			var sobe:=smoothstep(85.,360.,d)
			var y:=-5.+7.*smoothstep(60.,110.,d)*h+pow(h,1.5)*105.*sobe*(.55+.45*cos(a))
			st.add_vertex(Vector3(x,y,z))
	for j in nr:
		for i in na:
			var k:=j*(na+1)+i
			for q:int in [k,k+na+1,k+1,k+1,k+na+1,k+na+2]: st.add_index(q)
	st.generate_normals()
	var m:=MeshInstance3D.new()
	m.name="Serras"
	m.mesh=st.commit()
	var mat:=ShaderMaterial.new()
	mat.shader=preload("serra.gdshader")
	m.material_override=mat
	m.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(m)

static func ceu(pai:Node) -> void:
	var sol:=DirectionalLight3D.new()
	sol.rotation_degrees=Vector3(-37,-57,0)
	sol.light_energy=1.5
	sol.light_color=Color("ffe9bd")
	sol.shadow_enabled=true
	sol.shadow_blur=1.2
	sol.shadow_bias=.05
	sol.shadow_normal_bias=1.
	sol.directional_shadow_mode=DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS
	sol.directional_shadow_max_distance=95
	sol.directional_shadow_blend_splits=true
	pai.add_child(sol)
	var a:=Environment.new()
	a.background_mode=Environment.BG_SKY
	a.sky=Sky.new()
	var m:=ShaderMaterial.new()
	m.shader=preload("res://ceu/horizonte.gdshader")
	a.sky.sky_material=m
	a.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	a.ambient_light_color=Color("b4cbd0")
	a.ambient_light_energy=.62
	a.tonemap_mode=Environment.TONE_MAPPER_LINEAR
	a.fog_enabled=true
	a.fog_mode=Environment.FOG_MODE_DEPTH
	a.fog_light_color=Color("a9d3d2")
	a.fog_depth_begin=14.
	a.fog_depth_end=210.
	a.fog_density=.8
	a.fog_depth_curve=1.2
	a.fog_sky_affect=0.
	a.glow_enabled=true
	a.glow_intensity=.4
	a.glow_bloom=.05
	a.adjustment_enabled=true
	a.adjustment_saturation=1.12
	a.adjustment_contrast=1.03
	a.ssao_enabled=true
	a.ssao_radius=.8
	a.ssao_intensity=2.
	a.ssao_light_affect=.35
	var w:=WorldEnvironment.new()
	w.environment=a
	pai.add_child(w)
