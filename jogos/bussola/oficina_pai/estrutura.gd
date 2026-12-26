extends "res://mundo/vila/oficina.gd"
## Empena, travessas e telhas de barro na mesma direção do telhado da rua.
const PISO=["bb8b66","ae7651","c59065","c9946f","b38364","aa7357"]
func montar(s) -> void:
	caixa(Vector3(0,-.116,0),Vector3(9.6,.201,7.64),"6b4a40")
	s.bloco(-Y*.145,Vector3(9.72,.29,7.64))
	for j in 14:
		var x:=-4.71
		while x<4.7:
			var l:=minf(rng.randf_range(.485,.945),4.71-x)
			if 4.71-x-l<.27: l=4.71-x
			var p:=Vector3(x+l*.5,-.043,-3.51+.54*j)
			var tom:=sorte(PISO)
			caixa(p,Vector3(l-.008,.086,.534),tom,.015)
			if rng.randf()<.38:
				for k in 3:
					bola(p+Vector3(rng.randf_range(-.34,.34)*l,.042,rng.randf_range(-.2,.2)),Vector3(.028,.002,.013),variar(tom,.67),5)
			x+=l
	for lado in [-1,1]:
		local(Vector3(0,0,-3.735*lado),0. if lado==1 else PI)
		parede(9.51)
		volta()
		s.bloco(Vector3(0,2.,-3.77*lado),Vector3(9.72,4.,.42))
		s.bloco(Vector3(4.715*lado,2.,0),Vector3(.46,4.,7.6))
		local(Vector3(-4.65*lado,0,0),PI*.5*lado)
		if lado==1:
			# Abertura para o mar com travessa alta e venezianas recolhidas.
			caixa(Vector3(0,.462,0),Vector3(7.46,.94,.18),CAL)
			caixa(Vector3(0,2.978,0),Vector3(7.46,.542,.18),CAL)
			caixa(Vector3(-2.659,1.8,0),Vector3(2.086,1.9,.18),CAL)
			caixa(Vector3(2.093,1.8,0),Vector3(3.234,1.9,.18),CAL)
			fundacao(Z*.095,7.45,.641)
			janela_aberta()
		else: parede(7.45)
		dupla([Vector3(-3.76,3.126,.04),Vector3(3.76,3.126,.04),Vector3(0,5.24,.04)],CAL)
		volta()
	local(Vector3(3.21,0,3.538),PI)
	batente(AZ)
	porta("a3402c")
	for c in [.29,1.87]: caixa(Vector3(0,c,.064),Vector3(1.405,.101,.032),FERRO,.009)
	caixa(Vector3(.515,.907,.116),Vector3(.499,.083,.061),FERRO,.01)
	volta()
	teto()
	s.juntar(juntar(s,"CalMadeiraETelha"))
	# Reutiliza a boca de fogo da rua com a sua luz, mas deixa a cantaria visível ao apagar.
	var rua:=preload("res://mundo/vila/forja.gd").new()
	rua.local(O)
	rua.fornalha(s)
	s.fogo=s.find_child("Chamas",true,false).get_parent()
	s.brasa=s.find_children("*","OmniLight3D",false,false)[0]
	s.juntar(s.get_node("Fornalha"))
	s.bloco(Vector3(-2.835,1.46,-2.678),Vector3(2.65,2.92,1.96))
	rua.volta()
	rua.local(Vector3(-2.82,0,-2.71))
	rua.alvenaria(3.44,1.98,.584,.481,7,["c69271","e6ac79","b37d6e","ad795b"])
	rua.volta()
	s.juntar(rua.juntar(s,"Chamine"))
	preload("res://festa/carpintaria.gd").new().exterior(s)
	s.get_node("Ancoradouro").position.z+=5.
	var veleiro:Node3D=s.get_node_or_null("Barco_avo")
	if veleiro: veleiro.position.z=2.86

func parede(l:float) -> void:
	caixa(Y*1.643,Vector3(l,3.3,.179),CAL)
	fundacao(Z*.098,l,.668,3)
	caixa(Y*.669+Z*.193,Vector3(l,.067,.088),ESC,.008)
	for x in [-.475,0.,.475]:
		caixa(Vector3(l*x,1.72,.087),Vector3(.196,3.42,.211),P,.02)
	caixa(Vector3(0,3.02,.087),Vector3(l,.188,.243),P,.021)

func janela_aberta() -> void:
	local(Vector3(-.57,0,.115))
	for i in [-1,1]:
		caixa(Vector3(i*1.042,1.836,0),Vector3(.128,1.851,.264),AZ,.018)
		for j in 5: caixa(Vector3(i*(1.15+.087*j),1.81,.046),Vector3(.086,1.586,.105),variar(AZ,.8+.11*j),.009)
		for y in [1.16,2.44]: caixa(Vector3(1.336*i,y,.113),Vector3(.465,.091,.065),ANIL,.009)
	caixa(Y*2.7,Vector3(2.47,.157,.307),ANIL,.01)
	caixa(Y*.976,Vector3(2.48,.13,.495),MEL,.022)
	caixa(Y*1.84,Vector3(.073,1.76,.12),P,.008)
	caixa(Y*2.27,Vector3(2.02,.064,.108),P,.008)
	vaso(Vector3(-.766,1.042,.16),.58)
	for i in 5: flor(Vector3(-.746+sin(i)*.089,1.428+.089*cos(i*2),.192),.119)
	volta()

func teto() -> void:
	for lado in [-1,1]:
		for i in 12:
			var z1:float=i*.317*lado
			var z2:float=(i+1)*.317*lado
			var a:=Vector3(0,5.202-absf(z1)*.52,z1)
			var b:=Vector3(0,5.202-absf(z2)*.52,z2)
			viga(a,b,9.6,"a85231",.12)
			for k in 30:
				var x:=X*(-4.72+.319*k)
				tubo(a+x,b+x,.084,sorte(["93472e","aa5533","b55c37"]),6)
			if i%2==1: caixa(b-.093*Y,Vector3(9.5,.137,.145),ESC,.015)
		for x in [-4.453,-1.27,1.225,4.432]:
			viga(Vector3(x,4.96,0),Vector3(x,3.043,3.68*lado),.232,P,.19,.014)
			viga(Vector3(x,3.042,2.41*lado),Vector3(x,2.432,3.594*lado),.151,MEL,.154,.014)
		for x in [-1.27,1.225]:
			caixa(Vector3(x,1.552,3.553*lado),Vector3(.204,3.103,.174),P,.012)
	for x in [-4.453,-1.27,1.225,4.432]:
		caixa(Vector3(x,3.151,0),Vector3(.229,.239,7.453),ESC,.014)
		caixa(Vector3(x,4.03,0),Vector3(.189,1.897,.189),MEL,.011)
	caixa(Vector3(0,4.901,0),Vector3(9.56,.225,.245),ESC,.023)
