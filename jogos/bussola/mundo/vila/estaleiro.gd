extends "res://mundo/vila/pintor.gd"

static func casco(t:float,k:float) -> Vector3:
	# Quilha, bojo e amurada levantada nas extremidades.
	var u:=t*2-1
	var x:=u*(1.71+.798*k)+.123*k*k
	var z:=(.38+.538*sin(k*1.51))*(.048+.962*pow(maxf(0,1.0-u*u),.69))
	var y:float=-.386+k*1.103+u*u*(.324+(.144 if u>0 else 0))
	return Vector3(x,y,z)

func equipar(pai:Node3D,longe:bool) -> void:
	var n:=10 if longe else 22
	fibra=13
	for lado in [-1,1]:
		local(O,Basis.from_scale(Vector3(1,1,lado)))
		for i in n:
			var u:=float(i)/n
			var w:=float(i+1)/n
			for j in 6:
				var k:=j/6.0
				var t:=(j+1)/6.0
				var a:=casco(u,k)
				var b:=casco(w,k)
				var c:=casco(w,t)
				var d:=casco(u,t)
				var cor_t:Variant=["41242a","693727","844126","ab562c","bd6534","96411d"][j]
				face([a,b,c,d],cor_t,Z)
				var e:=-Z*.034
				face([a+e,b+e,c+e,d+e],P,-Z)
				if j>1 and not longe:
					tubo(a,b,.012,ESC,4)
			var ini:=casco(u,1)
			var fim:=casco(w,1)
			tubo(ini,fim,.067,"db8c48",7)
			tubo(ini-Y*.067,fim-Y*.067,.046,ESC,5)
			if not longe and i%2==1: viga(casco(u,.396)-Z*.045,ini-Z*.049,.072,MEL)
		volta()
	fibra=2
	for i in [0,1]:
		viga(casco(i,.12),casco(i,1)+Y*.122,.148,P,.215,.025)
		tubo(casco(i,1)+Y*.069,casco(i,1)+Y*.148,.126,MEL)
	for j in 9:
		var l:=j*.148-.592
		# Cada tabua para onde o casco fecha, para a ponta nao furar o costado
		var pontas:=[0.0,0.0]
		for s in 2:
			for i in 40:
				var h:=.5+(.5-i/80.0)*(1 if s else -1)
				var uu:=(h*2-1)*(h*2-1)
				var k:=clampf((.2+.386-uu*(.324+(.144 if s else 0)))/1.103,0,1)-.09
				var q:=casco(h,maxf(k,0))
				if q.z>absf(l)+.12: pontas[s]=q.x; break
		var larg:float=minf(pontas[1]-pontas[0],3.34-absf(l)*2.1)
		if larg>.1: caixa(Vector3(clampf(0,pontas[0]+larg*.5,pontas[1]-larg*.5),.154,l),Vector3(larg,.093,.142),MEL)
	for x in [-1.01,.703]:
		caixa(Vector3(x,.506,0),Vector3(.32,.08,1.267),MEL,.019)
	tubo(Vector3(.496,.165,0),Vector3(.39,3.892,0),.084,P,10,.058)
	var a:=Vector3(-1.986,1.241,0)
	var b:=Vector3(-1.478,3.492,0)
	var c:=Vector3(.455,1.023,0)
	var d:=Vector3(.395,2.964,0)
	tubo(a-X*.135,c+X*.196,.054,MEL)
	tubo(b-X*.138+Y*.037,d+X*.111,.063,MEL)
	fio([casco(0,1),a,b,Vector3(.39,3.846,0),casco(1,1)],.014,"ffd896")
	var e:=Vector3(.472,3.626,.01)
	var f:=Vector3(.642,1.055,.01)
	var g:=Vector3(2.149,1.325,.01)
	fio([e,f,g,casco(1,1)],.012,"d8a053")
	if not longe:
		for j in 6:
			var pos:=Vector3(.5-j*.017,.915+j*.566,0)
			corda(pos,.092,2)
			for q in [a.lerp(c,j*.191),b.lerp(d,j*.191)]: 
				argola(q,.076,.017,OURO,7)
		remo(Vector3(-2.611,-.273,0),Vector3(-2.064,1.129,0))
		rede(Vector3(-.973,.762,.888),Vector3(1.002,.779,.887),.597)
		cesto(Vector3(-1.41,.2,.031),.256,.413)
		corda(Vector3(1.24,.379,-.109),.296,6)
		for j in [-1,1]:
			remo(Vector3(.535,.281,j*.305),Vector3(-1.46,.36,j*.369))
		for q in [-1.595,.455,1.676]:
			var p:=casco((q+2.382)/5,1)
			tubo(p,p+Y*.115,.036,P)
			tubo(p+Y*.114-X*.091,p+Y*.114+X*.091,.033,MEL)
	juntar(pai,"Caravela",155,not longe)
	pano(a,b,c,d,false)
	pano(f,e,g,e,true)
	var material:=pintar(preload("vela.gdshader"))
	var vela:=juntar(pai,"Velame",155,not longe)
	vela.material_override=material

func ponto(a:Vector3,b:Vector3,c:Vector3,d:Vector3,x:float,y:float,tri:bool) -> Vector3:
	var par:=a.lerp(b,y).lerp(c.lerp(d,y),x)
	par.z+=sin(PI*x)*sin(PI*y)*.393+(sin(PI*y)*.068)
	if tri: par.y+=sin(PI*x)*.125*(1-y)
	else: par.x+=.216*sin(PI*y)*(1-x)
	return par

func pano(a:Vector3,b:Vector3,c:Vector3,d:Vector3,tri:bool) -> void:
	var linhas:=[0.0,.021,.12,.24,.35,.47,.59,.7,.81,.9,.98,1.0]
	for i in 11:
		for j in 11:
			var pts:=[]
			for q in [Vector2i(i,j),Vector2i(i+1,j),Vector2i(i+1,j+1),Vector2i(i,j+1)]:
				pts.append(ponto(a,b,c,d,linhas[q.x],linhas[q.y],tri))
			var c0:=variar("f1cd94",1-.067*(i%3))
			if i in [0,10] or j in [0,10]: c0=cor(ANIL)
			if not tri and i==2 and j==2: c0=cor("dba66d")
			face(pts,c0,Z)
