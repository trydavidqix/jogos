extends "res://mundo/vila/pintor.gd"

const LAJES:=["dcbb98","f1d4ae","eac59d","d7b093","d1b195","e2be97","f3cd9c"]

func construir(pai:Node3D) -> void:
	# A face recua atrás de cada arco. Os degraus centrais continuam sob a água.
	local(Y*1.62)
	caixa(Vector3(0,-1.69,-2.576),Vector3(36,3.291,12.827),"8b7371")
	caixa(Vector3(0,-.191,4.27),Vector3(36,.31,1.379),"aa8e78")
	piso(-18,18,-9,4.65,.501)
	folhas_caidas()
	for a in [-17.96,-14.85,-11.74,-8.63,-5.52,-2.41,3.4,6.32,9.24,12.16,15.08]:
		arco_cais(a,3.11 if a<0 else 2.92)
	for i in 12:
		var b:=Vector3(2,-.186-i*.18,5.17+i/3.0)
		caixa(b-Y*.346,Vector3(2.797,.682,.344),"b29079")
		for j in 3: caixa(b+X*(j-1)*.933+Y*.05,Vector3(.929,.105,.364),sorte(LAJES),.019)
	for i in [-1,1]:
		local(Vector3(17.968*i,-2,-2),i*PI*.5)
		fundacao(O,14,1.976,6)
		volta()
	caixa(Vector3(-7,-.196,-.05),Vector3(3.43,.37,.45),"b9987d")
	for i in 26:
		var b:=Vector3(-7,(i+1)*.18,-(i+.5)*10/26)
		caixa(b-Y*b.y*.5-Y*.061,Vector3(3.394,b.y+.019,.391),"b69477")
		for j in 4: caixa(b+X*(j-1.5)*.85-Y*.055,Vector3(.847,.115,.418),sorte(LAJES),.016)
		for j in [-1,1]:
			caixa(b+X*j*1.69,Vector3(.286,.371,.416),sorte(ROCHA),.026)
	# Ombreiras do lance revestidas em cantaria sob as buganvílias.
	for j in [-1,1]:
		for i in 26:
			var h:=(i+1)*.18
			caixa(Vector3(-7+j*1.711,h*.48,-(i+.5)*10/26),Vector3(.191,h,.386),"967263")
			for k in range(0,i+1,2):
				var d:=minf(.36,h-k*.18)
				caixa(Vector3(-7+j*1.785,k*.18+d*.5,-(i+.5)*10/26),Vector3(.11,d-.006,.384),sorte(ROCHA),.013)
	# Patamar alto e muros de arrimo.
	caixa(Vector3(-13.5,2.01,-16.99),Vector3(17,5.223,14),"9a806f")
	piso(-22,-5,-24,-10,.641,4.674)
	local(Vector3(-15.377,-.401,-10))
	fundacao(O,13.245,5.1,13)
	volta()
	for i in 18:
		caixa(Vector3(-21.637+i*.73,4.64,-9.991),Vector3(.723,.181,.48),sorte(LAJES),.017)
	local(Vector3(-5,-.35,-17),PI*.5)
	fundacao(O,14,5,11)
	volta()
	volta()
	juntar(pai,"Cantaria",0,false)
	pier(pai)

func piso(x0:float,x1:float,z0:float,z1:float,pas:float,y:=0.0) -> void:
	var linhas:=ceili((z1-z0)/pas)
	# Leito nas fendas entre peças. Não muda a altura de contato.
	face([Vector3(x0,y-.021,z0),Vector3(x1,y-.021,z0),Vector3(x1,y-.021,z1),Vector3(x0,y-.021,z1)],"67563a",Y)
	var d:=(z1-z0)/linhas
	for i in linhas:
		var z:=z0+d*i+d*.5
		var x:=x0
		while x<x1-.01:
			var l:=minf(x1-x,rng.randf_range(.57,1.21))
			if x1-x-l<.31: l=x1-x
			var p:=Vector3(x+l*.5,y,z)
			var c:=sorte(LAJES)
			local(p)
			var h:=rng.randf_range(.024,.096)
			var t:=anel(l*.5-.008,d*.5-.009,0,h)
			metade=Vector3(l*.5,.025,d*.5)
			for k in t.size():
				var peca:Vector3=t[k]
				peca.x+=.009*sin(x*137+z*79+k*1.3)
				peca.z+=.008*cos(x*38+z*287-k*2.7)
				peca.z+=.041*sin((peca.x+x+l*.5)*2.1+floor((z+peca.z-z0)/d+.5)*7.2)
				t[k]=peca
			face(t,c,Y)
			var fundo:=t.duplicate()
			for k in fundo.size(): fundo[k]=fundo[k]*Vector3(1.031,1,1.037)-Y*.024
			faixa(fundo,t,variar(c,.46))
			metade=O
			volta()
			x+=l

func arco_cais(x:float,l:float) -> void:
	local(Vector3(x+l*.5,-1.581,4.94))
	var r:=l*.307
	caixa(Vector3(0,.3,-1.056),Vector3(l,2,.155),"382f39")
	caixa(Vector3(0,1.323,-.069),Vector3(l,.37,.098),"bb9470")
	arco(Vector3(0,.279,.037),r,.68,1.12,1.05,"998377",true)
	for i in [-1,1]:
		var m:=l*.5-r
		var p:=Vector3((l*.5-m*.5)*i,-.606,-.472)
		caixa(p,Vector3(m,1.835,1.059),"877167")
		fundacao(Vector3(p.x,-.35,.028),m,1.737,6)
	for i in 11:
		var u:=PI*i/11+.012
		var v:=PI*(i+1)/11-.012
		var a:=Vector3(cos(u)*r,.279+sin(u)*.68,.112)
		var b:=Vector3(cos(v)*r,.279+sin(v)*.68,.112)
		var e:=Vector3(cos(u)*.218,sin(u)*.286,0)
		var f:=Vector3(cos(v)*.218,sin(v)*.286,0)
		face([a,b,b+f,a+e],sorte(ROCHA),Z)
		face([a,b,b-Z*.226,a-Z*.226],"594f50",-Y)
		face([a,a+e,a+e-Z*.115,a-Z*.115],"65524e")
		face([b,b+f,b+f-Z*.115,b-Z*.115],"65524e")
	for i in 5: caixa(Vector3((i-2)*l/5,1.492,-.115),Vector3(l/5-.007,.173,.52),sorte(LAJES),.021)
	volta()

func pier(pai:Node3D) -> void:
	for i in 43:
		var z:=5.172+i*.34
		var y:=maxf(1.08,1.62-(z-5)*.4)
		local(Vector3(-10,y-.068,z),Basis(X,-.381 if i<4 else 0))
		caixa(O,Vector3(rng.randf_range(2.88,2.97),.15,.336),sorte(["ac6940","9f5331","b36b45","c18051","a7663f"]),.016)
		for j in [-1,1]: tubo(X*j*1.121+Y*.073,X*j*1.121+Y*.079,.021,FERRO,6)
		volta()
	for j in [-1,1]:
		caixa(Vector3(-10+j*1.085,.836,12.49),Vector3(.213,.233,14.4),ESC,.019)
		for i in 6:
			var b:=Vector3(-10+j*1.367,1.446+(.43 if i==0 else .03*cos(i)),5.09+i*2.849)
			tubo(b-Y*4.137,b,.158,P,10,.141)
			tubo(b,b+Y*.021,.134,MEL,10)
			corda(b-Y*.124,.159,3)
	rede(Vector3(-11.428,1.624,8),Vector3(-11.43,1.487,10.784),.45,false)
	corda(Vector3(-10.97,1.243,14.4),.242,4)
	cesto(Vector3(-11.01,1.091,8.52),.371,.668)
	juntar(pai,"Pier")


## Folhas de amendoeira enroladas. A nervura sobe alguns milímetros do piso.
func folhas_caidas() -> void:
	var r:=RandomNumberGenerator.new()
	r.seed=9337
	var tons:=["a78238","957034","ba7333","87962d","737a22","bac046","c88e3e"]
	for i in 235:
		var b:=Vector3(-5.61,.004,.35)
		if i<78: b=Vector3(-8.14,.004,3.54)
		elif i<116: b=Vector3(3.887,.004,1.74)
		elif i<177: b=Vector3(-10.74,.004,.211)
		b.x+=r.randfn(.0,1.43)
		b.z+=absf(r.randfn(.0,1.18))
		if b.z>4.49: continue
		var d:=r.randf_range(.046,.133)
		var lado:=Z*r.randf_range(.016,.039)
		var cor_f:String=tons[r.randi_range(0,6)]
		local(b,r.randf()*TAU)
		var dobra:=X*d*.46+Y*d*.067
		var fim:=X*d+Y*r.randf_range(.003,.022)
		for j in [-1,1]:
			var ponta:Vector3=X*d*.42+lado*j
			var tinta:=variar(cor_f,.87 if j<0 else 1.14)
			face([O,ponta,dobra],tinta,Y)
			face([dobra,ponta,fim],tinta,Y)
		volta()
