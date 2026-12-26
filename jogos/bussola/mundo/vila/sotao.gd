extends "res://mundo/vila/oficina.gd"

func montar(pai:Node3D) -> void:
	# Piso de réguas e tábuas do forro, saída a norte.
	for i in 34:
		for j in 3:
			var z:=-4.5+i*.267
			caixa(Vector3((j-1)*3,-.069,z),Vector3(2.997,.134,.264),variar(MEL,rng.randf_range(.69,1.12)),.005)
	for i in [-1,1]:
		caixa(Vector3(i*4.34,1,0),Vector3(.18,2,9),P)
		caixa(Vector3(i*2.88,2,4.41),Vector3(3.12,4,.18),CAL2)
		caixa(Vector3(0,2.4,-4.47),Vector3(8.81,4.8,.12),CAL2)
		for j in 17:
			var x:=4.46*(j+.5)/17
			local(Vector3(i*x,5.02-.738*x,0),Basis(Z,-i*.636))
			caixa(O,Vector3(.328,.121,9.12),variar(P,rng.randf_range(.68,1.18)),.009)
			volta()
		for j in 6:
			viga(Vector3(0,4.87,j*1.72-4.3),Vector3(4.39*i,1.624,j*1.72-4.3),.226,ESC,.22,.022)
		for j in 5:
			caixa(Vector3(4.19*i,.88,2*j-4),Vector3(.209,1.8,.236),ESC,.019)
	caixa(Vector3(0,.438,4.41),Vector3(2.65,.876,.18),CAL2)
	arco(Vector3(0,2.48,4.46),1.32,.914,1.53,.14,CAL2,true,22)
	caixa(Vector3(0,4.39,4.41),Vector3(3, .81,.18),CAL2)
	local(Vector3(0,0,4.296),PI)
	arco(Y*2.48,1.291,.893,.166,.205,AZ,false,24)
	for i in [-1,1]:
		caixa(Vector3(i*1.386,1.64,.033),Vector3(.144,1.68,.22),AZ,.019)
	caixa(Y*.81,Vector3(3.03,.185,.41),AZ,.022)
	balaustres(Vector3(-1.355,.9,.025),Vector3(1.355,.9,.025),.516,5,AZ)
	volta()
	local(Vector3(0,0,-4.27))
	batente(AZ)
	porta(AZ)
	volta()
	caixa(Vector3(0,.556,4.259),Vector3(2.925,.098,.119),ANIL,.012)
	cama()
	escrivaninha()
	miudezas()
	for lado in [-1,1]:
		viga(Vector3(1.61*lado,.07,4.253),Vector3(1.61*lado,3.589,4.253),.135,MEL,.13,.014)
		caixa(Vector3(4.21*lado,.154,0),Vector3(.13,.31,9),ESC,.02)
		caixa(Vector3(4.11*lado,1.81,0),Vector3(.19,.21,9),P,.02)
		caixa(Vector3(0,.09,lado*4.29),Vector3(8.64,.18,.132),P,.01)
		for j in 28:
			caixa(Vector3(4.213*lado,.926,j*.311-4.25),Vector3(.054,1.629,.302),variar(P,rng.randf_range(.8,1.1)),.012)
	for i in 2:
		var q:=Vector3(1.813+i*.364,2.447,4.217)
		bola(q,Vector3(.067,.064,.117),P)
		fio([q,q+Vector3(.16,-.43,-.082),q+Vector3(0,-.584,-.114),q+Vector3(-.175,-.44,-.058),q],.023,OURO)
		bola(q-Y*.586-Z*.162,Vector3(.153,.213,.105),AZ if i==0 else MEL)
	for i in 4:
		local(Vector3(-2.61+i*.136,1.21,.988),Basis(Z,.352*i))
		bola(O,Vector3(.126,.184,.078),PANO if i%2 else "ef865f")
		volta()
	torno(Vector3(-2.394,1.01,.92),[0,.134,.081,.198,.196,.274],AZ)
	caixa(Vector3(.94,.069,2.44),Vector3(.858,.142,.64),"b43c28",.065)
	

	juntar(pai,"Sotao")
	var luz:=OmniLight3D.new()
	luz.light_color=Color("ffcc98")
	luz.omni_attenuation=.42
	luz.light_energy=.48
	luz.omni_range=8.5
	luz.position=Vector3(-.8,2.65,1.3)
	pai.add_child(luz)

func cama() -> void:
	# +X é a esquerda de quem olha a janela.
	var p:=Vector3(2.87,0,2.37)
	caixa(p+Y*.44,Vector3(1.84,.165,3.55),P,.045)
	caixa(p+Vector3(0,.99,1.62),Vector3(1.84,1.17,.18),MEL,.084)
	for i in [-1,1]:
		for j in [-1,1]:
			var h:=1.61 if j>0 else .92
			var b:=p+Vector3(i*.892,0,j*1.648)
			tubo(b,b+Y*h,.104,P)
			bola(b+Y*h,Vector3.ONE*.14,MEL)
			caixa(b+Vector3(0,.517,-j*.78),Vector3(.121,.27,1.57),MEL,.032)
	caixa(p+Y*.689,Vector3(1.74,.407,3.124),PANO,.178)
	for i in 2:
		local(p+Vector3(.04,1.019,1.059-i*.27),Basis(X,-.43+i*.2))
		caixa(O,Vector3(1.38,.295,.67),PANO if i else "d4a47a",.133)
		volta()
	for i in 14:
		var c:=AZ if i%7 not in [1,2] else PANO
		var b:=p+Vector3(-.95, .939+cos(i*.9)*.018, -.34-i*.07)
		caixa(b+X*.953,Vector3(1.917,.067,.073),c,.018)
		caixa(b-Y*.287,Vector3(.084,.64+sin(i)*.055,.075),c,.016)
		tubo(b-Y*.58,b-Y*(.7+sin(i)*.027),.015,PANO,4)
	rede(Vector3(3.93,2.17,3.12),Vector3(1.849,3.366,4.07),1.025)
	var b:=Vector3(1.245,.02,3.4)
	caixa(b+Y*.31,Vector3(1.09,.605,.83),P,.043)
	for i in [-1,1]:
		caixa(b+Vector3(i*.41,.309,0),Vector3(.086,.633,.857),ESC,.012)
	local(b+Vector3(0,.63,.36),Basis(X,1.04))
	caixa(Vector3(0,.017,.427),Vector3(1.106,.151,.831),MEL,.036)
	for i in [-1,1]: caixa(Vector3(i*.41,.017,.427),Vector3(.08,.174,.854),OURO)
	volta()
	for i in 4:
		caixa(b+Vector3(i*.218-.325,.631,-.262),Vector3(.253,.25,.414),[AZ,PANO,"b42a22","ffcb76"][i],.10)
		caixa(b+Vector3(i*.218-.325,.491,-.476),Vector3(.238,.33,.06),[AZ,PANO,"b42a22","ffcb76"][i],.024)

func escrivaninha() -> void:
	mesa(Vector3(-2.87,0,2.38),1.484,3.5,1.02)
	banqueta(Vector3(-1.569,0,1.76))
	# Maquete do barco, cartas náuticas e bússola.
	local(Vector3(-2.84,1.04,3.17),-.46)
	caixa(Vector3(0,.085,0),Vector3(.51,.17,.22),ESC,.035)
	for i in [-1,1]:
		viga(Vector3(0,.118,0),Vector3(.61*i,.21,0),.168,P,.336,.042)
		viga(Vector3(0,.19,0),Vector3(.664*i,.284,0),.044,MEL,.352)
	tubo(Vector3(.08,.19,0),Vector3(.08,1.073,0),.024,P)
	dupla([Vector3(-.55,.29,0),Vector3(-.42,.97,0),Vector3(.026,.87,0),Vector3(.044,.27,0)],PANO)
	dupla([Vector3(.145,.3,0),Vector3(.128,.966,0),Vector3(.59,.336,0)],PANO)
	fio([Vector3(-.56,.227,0),Vector3(.08,1.06,0),Vector3(.596,.25,0)],.008,OURO)
	volta()
	for j in 2:
		local(Vector3(-2.68,1.029+j*.012,1.54+j*.364),j*.39-.27)
		caixa(O,Vector3(.846,.017,.64),PANO)
		for i in 3: bola(Vector3(i*.185-.2,.01,sin(i*3.4)*.26),Vector3(.136,.008,.102),"85904f",6)
		volta()
	var c:=Vector3(-2.336,1.08,1.33)
	tubo(c,c+Y*.064,.135,OURO,14)
	tubo(c+Y*.064,c+Y*.067,.119,PANO,14)
	viga(c+Vector3(.061,.08,-.077),c+Vector3(-.061,.08,.077),.024,"a13320")
	torno(Vector3(-3.21,1.02,1.93),[0,.134,.105,.15,.18,.076,.28,.107,.342,.071],OURO)
	bola(Vector3(-3.21,1.47,1.93),Vector3(.096,.183,.096),"ffdf9a")
	local(Vector3(-4.11,1.4,1.88),PI*.5)
	for i in 4: argola(O,.312-.05*i,.022,OURO,17)
	tubo(Z*.07,Z*.123,.36,"edb04c",17)
	tubo(Z*.123,Z*.243,.209,MEL,16)
	volta()
	var b:=Vector3(-1.735,0,3.553)
	vaso(b,1.345)
	for i in 4:
		tubo(b+Y*.66,b+Vector3(.303-i*.186,1.3+sin(i*4)*.21,.031*i),.071,PANO)
	viga(b+X*.297,b+Vector3(-.82,3.022,.31),.036,P)
	fio([b+Vector3(-.82,3.022,.31),b+Vector3(-.438,2.23,.164),b+Vector3(-.392,1.63,.081)],.01,OURO)
	bola(b+Vector3(-.392,1.63,.081),Vector3(.079,.131,.079),"c42b15")
	corda(Vector3(-1.43,.218,2.96),.31,5)

func miudezas() -> void:
	# Orlas tecidas do tapete e soleira do quarto.
	for j in [-1,1]:
		for k in [0,.082,.135]:
			caixa(Vector3(.15,.033,-.19+j*(1.249-k)),Vector3(2.48,.006,.024),AZ if k==0 else PANO)
	for i in 19:
		var x:=i*.131-1.024
		caixa(Vector3(x,.017,-.19),Vector3(.13,.027,2.6),[PANO,AZ,AZ,ANIL,PANO][i%5])
		for j in [-1,1]: tubo(Vector3(x,.017,j*1.3-.19),Vector3(x+.023,.025,j*1.442-.19),.021,PANO,5)
	cesto(Vector3(1.751,0,-.033),.34,.426)
	for i in 9:
		bola(Vector3(1.75+cos(i*4)*.18,.444+.085*sin(i),.17*sin(i*4)),Vector3(.137,.101,.092),PANO if i%2 else "fb9771",6)
	for i in 2:
		local(Vector3(.72+i*.26,.02,1.81),-.66+i*.9)
		tubo(O,Y*.27,.1,P)
		bola(Vector3(0,.093,-.059),Vector3(.106,.092,.183),MEL)
		tubo(Y*.24,Y*.289,.126,MEL)
		volta()
	# Pequena tartaruga com rodas.
	local(Vector3(-1.31,0,.427),-.6)
	bola(Y*.15,Vector3(.238,.175,.161),MEL)
	tubo(Vector3(.1,.117,0),Vector3(.267,.279,0),.055,OURO)
	bola(Vector3(.29,.284,0),Vector3.ONE*.091,OURO)
	for i in [-1,1]:
		bola(Vector3(.31,.306,.077*i),Vector3.ONE*.015,ESC,6)
		for j in [-1,1]:
			tubo(Vector3(j*.14,.087,.124*i),Vector3(j*.14,.087,.177*i),.084,OURO)
	volta()
