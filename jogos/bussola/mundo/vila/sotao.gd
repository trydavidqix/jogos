extends "res://mundo/vila/pintor.gd"

func montar(pai:Node3D) -> void:
	mat=pintar(preload("janela.gdshader"))
	# Piso de réguas e tábuas do forro, saída a norte.
	for i in 34:
		for j in 3:
			var z:=-4.5+i*.267
			caixa(Vector3((j-1)*3,-.069,z),Vector3(2.997,.134,.264),variar(MEL,rng.randf_range(.69,1.12)),.005)
	for i in [-1,1]:
		caixa(Vector3(i*4.34,1,0),Vector3(.18,2,9),CAL)
		caixa(Vector3(i*2.88,2,4.41),Vector3(3.12,4,.18),CAL2)
		caixa(Vector3(0,2.4,-4.47),Vector3(8.81,4.8,.12),CAL2)
		for j in 11:
			var x:=4.46*(j+.5)/11
			local(Vector3(i*x,5.02-.738*x,0),Basis(Z,-i*.636))
			caixa(O,Vector3(.514,.067,9.12),"552917")
			for k in 27:
				var a:=Vector3(.265*i,-.051,k*.339-4.42)
				var cor_t:=variar(sorte(BARRO),rng.randf_range(.71,1.15))
				for l in 6:
					var p:=a+Vector3(.0,-sin(l*PI/6)*.076,cos(l*PI/6)*.168)
					var q:=a+Vector3(.0,-sin((l+1)*PI/6)*.076,cos((l+1)*PI/6)*.168)
					var d:Vector3=X*i*.508
					face([p,q,q-d,p-d],cor_t,-Y)
			caixa(Vector3(.222*i,-.118,0),Vector3(.067,.093,9.129),P,.012)
			volta()
		for j in 6:
			viga(Vector3(0,4.87,j*1.72-4.3),Vector3(4.39*i,1.624,j*1.72-4.3),.226,ESC,.22,.022)
		for j in 5:
			caixa(Vector3(4.19*i,.88,2*j-4),Vector3(.209,1.8,.236),ESC,.019)
	caixa(Vector3(0,.26,4.41),Vector3(2.65,.52,.18),CAL2)
	arco(Vector3(0,2.48,4.46),1.32,.914,1.53,.14,CAL2,true,22)
	caixa(Vector3(0,4.39,4.41),Vector3(3, .81,.18),CAL2)
	local(Vector3(0,0,4.296),PI)
	arco(Y*2.48,1.291,.893,.166,.205,AZ,false,24)
	for i in [-1,1]:
		caixa(Vector3(i*1.386,1.48,.033),Vector3(.144,2.045,.22),AZ,.019)
	caixa(Y*.52,Vector3(3.03,.185,.41),AZ,.022)
	balaustres(Vector3(-1.355,.594,.025),Vector3(1.355,.594,.025),.43,5,AZ)
	volta()
	local(Vector3(0,0,-4.27))
	batente(AZ)
	porta(AZ)
	volta()
	caixa(Vector3(0,.253,4.259),Vector3(2.925,.098,.119),ANIL,.012)
	cama()
	escrivaninha()
	miudezas()
	for lado in [-1,1]:
		viga(Vector3(1.61*lado,.07,4.253),Vector3(1.61*lado,3.589,4.253),.135,MEL,.13,.014)
		caixa(Vector3(4.21*lado,.154,0),Vector3(.13,.31,9),ESC,.02)
		caixa(Vector3(4.11*lado,1.81,0),Vector3(.19,.21,9),P,.02)
		caixa(Vector3(0,.09,lado*4.29),Vector3(8.64,.18,.132),P,.01)
	for i in 2:
		var q:=Vector3(1.813+i*.364,2.447,4.217)
		bola(q,Vector3(.067,.064,.117),P)
		fio([q,q+Vector3(.16,-.43,-.082),q+Vector3(0,-.584,-.114),q+Vector3(-.175,-.44,-.058),q],.023,OURO)
		bola(q-Y*.586-Z*.162,Vector3(.153,.213,.105),AZ if i==0 else MEL)
	for i in 4:
		local(Vector3(-2.98+i*.136,1.21,.977),Basis(Z,.352*i))
		bola(O,Vector3(.126,.184,.078),PANO if i%2 else "ef865f")
		volta()
	torno(Vector3(-2.764,1.01,.968),[0,.134,.081,.198,.196,.274],AZ)
	enchimento(Vector3(1.113,.107,2.443),Vector3(.508,.094,.352),"b43c28")
	enchimento(Vector3(.77,.059,2.283),Vector3(.366,.053,.272),AZ)
	# A beirada das telhas da varanda continua fora da janela.
	local(Vector3(3.27,-.344,6.91),-.076)
	telhado(O,4.63,2.995,1.076,.251)
	chamine(Vector3(-1.696,.625,-.35),1.171,.539)
	volta()
	juntar(pai,"Sotao")
	var luz:=OmniLight3D.new()
	luz.light_color=Color("ffcc98")
	luz.omni_attenuation=.42
	luz.light_energy=.65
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
	roupa_cama(p)
	rede(Vector3(3.93,2.17,3.12),Vector3(1.849,3.366,4.07),1.025)
	var b:=Vector3(1.339,.02,3.331)
	caixa(b+Y*.31,Vector3(1.09,.605,.83),P,.043)
	for i in [-1,1]:
		caixa(b+Vector3(i*.41,.309,0),Vector3(.086,.633,.857),ESC,.012)
	local(b+Vector3(0,.63,.36),Basis(X,-1.48))
	caixa(Vector3(0,.017,.427),Vector3(1.106,.151,.831),MEL,.036)
	for i in [-1,1]:
		caixa(Vector3(i*.41,.017,.427),Vector3(.08,.174,.854),OURO)
		for j in 4: bola(Vector3(i*.41,.112,.12+.205*j),Vector3.ONE*.021,ESC,5)
	for j in 5: caixa(Vector3(0,.098,.099+.162*j),Vector3(.73,.021,.154),variar(P,1.0+j*.089),.008)
	caixa(Vector3(0,.103,.78),Vector3(.157,.054,.15),OURO,.018)
	argola(Vector3(0,.142,.735),.053,.014,ESC,10)
	volta()
	for i in 4:
		enchimento(b+Vector3(i*.218-.325,.631,-.262),Vector3(.169,.117+.042*sin(i*8),.252),[AZ,PANO,"b42a22","ffcb76"][i])
		caixa(b+Vector3(i*.218-.325,.491,-.476),Vector3(.238,.33,.06),[AZ,PANO,"b42a22","ffcb76"][i],.024)

func escrivaninha() -> void:
	mesa(Vector3(-2.74,0,2.38),1.832,3.5,1.02)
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
	carta(Vector3(-2.476,1.033,2.198),-.176,.958)
	carta(Vector3(-2.332,1.066,1.46),.217,.812)
	candeeiro()
	bussola()
	local(Vector3(-4.11,1.321,3.54),PI*.5)
	for i in 5: argola(Vector3(0,0,.043*i),.31+.012*sin(i*3),.038,"c38242",23)
	for i in 4: argola(Vector3(.014,-.148,.057*i),.218,.026,OURO,20)
	fio([Vector3(.01,.29,.2), Vector3(.187,.12,.171), Vector3(.169,-.224,.117), Vector3(.055,-.249,.055), Vector3(.011,-.426,.091)],.03,"dc9e51")
	viga(Vector3(0,.285,-.13),Vector3(0,.285,.29),.061,P)
	volta()
	local(Vector3(-4.05,1.5,1.71),PI*.5)
	for i in 4: argola(.131*Z,.365-.032*i,.013,OURO,24)
	tubo(Z*.07,Z*.123,.395,"edb04c",26)
	tubo(Z*.123,Z*.243,.209,MEL,16)
	volta()
	var b:=Vector3(-1.735,0,3.553)
	vaso(b,1.345)
	for i in 4:
		tubo(b+Y*.66,b+Vector3(.303-i*.186,1.3+sin(i*4)*.21,.031*i),.071,PANO)
	viga(b+X*.297,b+Vector3(-.82,3.022,.31),.036,P)
	fio([b+Vector3(-.82,3.022,.31),b+Vector3(-.438,2.23,.164),b+Vector3(-.392,1.63,.081)],.01,OURO)
	bola(b+Vector3(-.392,1.63,.081),Vector3(.079,.131,.079),"c42b15")
	corda(Vector3(-1.43,.227,2.96),.31,5)
	local(Vector3(-1.423,.363,3.045),Basis(X,-.37))
	for i in 5: argola(-Z*i*.051,.306-.01*i,.034,ESC if i%2 else "cd8444",23)
	volta()

func miudezas() -> void:
	camada=6
	# Orlas tecidas do tapete e soleira do quarto.
	for j in [-1,1]:
		for k in [0,.082,.135]:
			caixa(Vector3(.15,.033,-.19+j*(1.249-k)),Vector3(2.48,.006,.024),AZ if k==0 else PANO)
	# Cordel e duas rolhas esquecidas entre a cama e o tapete.
	fio([Vector3(.905,.032,2.273),Vector3(.48,.029,2.08),Vector3(.41,.026,1.875),Vector3(.504,.028,1.787),Vector3(.36,.03,1.517)],.011,PANO)
	for z in [1.51,2.276]: tubo(Vector3(.31,.062,z),Vector3(.443,.062,z+.022),.059,MEL)
	for i in 19:
		var x:=i*.131-1.024
		caixa(Vector3(x,.017,-.19),Vector3(.13,.027,2.6),[PANO,AZ,AZ,ANIL,PANO][i%5])
		for j in [-1,1]: tubo(Vector3(x,.017,j*1.3-.19),Vector3(x+.023,.025,j*1.442-.19),.021,PANO,5)
	camada=-1
	cesto(Vector3(1.751,0,-.033),.34,.426)
	for i in 9:
		bola(Vector3(1.75+cos(i*4)*.18,.444+.085*sin(i),.17*sin(i*4)),Vector3(.137,.101,.092),PANO if i%2 else "fb9771",6)
	bota(Vector3(1.246,0,1.52),Basis(Y,-.605))
	bota(Vector3(.825,.158,1.649),Basis(Y,-1.082)*Basis(Z,1.49))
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

# Curvas cheias com costuras e pregas nas bordas do tecido.
func curva(x:float,expo:float) -> float:
	return signf(x)*pow(absf(x),expo)

func tecido(u:float,w:float,tam:Vector3) -> Vector3:
	var h:=curva(cos(w),.48)
	var a:=curva(cos(u),.42)*h
	var b:=curva(sin(u),.42)*h
	var sulco:=.09*cos(11*a+b*2)*pow(absf(b),6)+.047*sin(12*b)*pow(absf(a),5)
	return tam*Vector3(a,curva(sin(w),.65)*(1+sulco),b)

func enchimento(p:Vector3,tam:Vector3,tom:String) -> void:
	var fibra_antes:=camada
	camada=6
	var costura:=[]
	for i in 40:
		var u:=i*PI/20
		costura.append(p+tecido(u,0,tam*1.005))
		var a:Vector3
		var b:Vector3
		for j in 17:
			var w:=(j-8)*PI/16.0
			var d:=tecido(u,w,tam)
			var e:=tecido(u+.05*PI,w,tam)
			if j:
				var c:=variar(tom,.71+.34*smoothstep(-.4,.85,w)+.04*sin(8*u+w))
				face([p+a,p+b,p+e,p+d],c,(a+d)/tam)
			a=d
			b=e
	costura.append(costura[0])
	fio(costura,.012,variar(tom,.81))
	camada=fibra_antes

func dobra(i:int,j:int) -> Vector3:
	var z:=j/21.0
	var u:=i/32.0
	var x:=maxf(-.967,1.055-2.85*u)
	var y:=1.026+.031*sin(11*z+5*u)+.019*sin(21*u+z)
	var canto:=smoothstep(.597,.754,u)
	y-=.096*canto+maxf(0,u-.709)*1.95
	x+=canto*(.032*sin(19*z+.51)+.018*cos(32*z)+.039*(.8-u))
	return Vector3(x,y,-.235-z*1.196+.04*sin(10*u+z))

func roupa_cama(p:Vector3) -> void:
	camada=6
	enchimento(p+Y*.647,Vector3(.899,.217,1.665),"dda672")
	enchimento(p+Y*.805,Vector3(.935,.166,1.643),"fff3d5")
	local(p+Vector3(-.06,.998,1.121),Basis(Y,-.16)*Basis(X,-.52))
	enchimento(O,Vector3(.768,.192,.517),"ffebc7")
	volta()
	# Lençol virado por cima da manta e almofada menor.
	local(p+Vector3(.446,.99,.677),Basis(Y,.39)*Basis(X,-.3))
	enchimento(O,Vector3(.465,.138,.371),"efc99c")
	volta()
	local(p)
	for i in 32:
		for j in 21:
			var cor_m:="28518a"
			if j in [1,2,6,12,17,18,20]: cor_m="ffebc6"
			elif j in [3,16]: cor_m="6085a4"
			dupla([dobra(i,j),dobra(i+1,j),dobra(i+1,j+1),dobra(i,j+1)],variar(cor_m,.95+.095*sin(j*.91+i*.36)))
		for j in [0,21]: tubo(dobra(i,j),dobra(i+1,j),.023,PANO)
	for j in 22:
		var a:=dobra(32,j)
		tubo(a,a-Y*(.079+.024*sin(j))-.018*X,.017,PANO,5)
	volta()
	camada=-1

func bota(p:Vector3,g:Basis) -> void:
	local(p,g)
	bola(Vector3(0,.106,-.074),Vector3(.136,.102,.232),"914126",12)
	bola(Vector3(0,.046,-.074),Vector3(.145,.044,.241),ESC,12)
	torno(O,[.086,.125,.22,.102,.356,.14,.361,.153,.443,.156],P,14)
	tubo(Y*.354,Y*.441,.159,"c67534",14)
	tubo(Y*.441,Y*.446,.125,"361c1d",14)
	tubo(Y*.448,Y*.45,.09,"231929",14)
	for k in 3:
		var q:=Vector3(0,.146+k*.037,-.141+.018*k)
		viga(q-X*.067,q+X*.067,.014,OURO)
	volta()

func bussola() -> void:
	camada=5
	local(Vector3(-2.089,1.07,1.203),Basis(Y,-.212)*Basis(X,-.32))
	torno(Y*.038,[0,.224,.042,.237,.104,.23,.139,.217],"b06219",24)
	tubo(Y*.172,Y*.179,.198,"ffdf88",24)
	local(Y*.191,Basis(X,PI/2))
	argola(O,.212,.018,"f0a935",24)
	for i in 24:
		var a:=TAU*i/24
		var d:=Vector3(sin(a),cos(a),0)
		tubo(d*.146,d*(.194 if i%3==0 else .178),.006,P,4)
	for i in 8:
		local(O, Basis(Z,i*PI/4))
		dupla([-X*.036,Y*(.147 if i%2==0 else .094),X*.036],ANIL)
		volta()
	viga(Vector3(.077,-.114,-.013),Vector3(-.084,.121,-.013),.024,"d4261d")
	bola(-Z*.031,Vector3.ONE*.028,OURO)
	volta()
	tubo(Vector3(-.15,.149,.22),Vector3(.15,.149,.22),.027,P)
	local(Vector3(0,.341,.282),Basis(X,.326))
	tubo(-Z*.025,Z*.025,.213,OURO,24)
	tubo(-Z*.028,-Z*.026,.183,"b06927",24)
	argola(-Z*.036,.191,.013,"ffd973",24)
	volta()
	volta()
	camada=-1

func candeeiro() -> void:
	camada=5
	local(Vector3(-3.144,1.031,1.725))
	torno(O,[0,.193,.054,.21,.084,.173,.277,.145,.32,.084,.36,.107,.391,.099],"ac621f",14)
	for h in [.077,.266,.39]: tubo(Y*h,Y*(h+.029),.181 if h<.26 else .15,OURO,16)
	argola(Vector3(-.174,.187,0),.077,.018,OURO)
	torno(O,[.421,.089,.51,.167,.616,.145,.739,.088,.888,.081,.922,.101],"ffe6aa",16)
	tubo(Y*.909,Y*.939,.106,OURO,16)
	tubo(Y*.941,Y*.943,.076,P,16)
	bola(Vector3(0,.542,-.123),Vector3(.053,.108,.043),"fff7c0",9)
	fio([Vector3(.111,.418,0),Vector3(.191,.529,0),Vector3(.145,.71,0),Vector3(.089,.9,0)],.011,OURO)
	volta()
	camada=-1

func carta(p:Vector3,angulo:float,escala:float) -> void:
	camada=6
	local(p,Basis(Y,angulo).scaled(Vector3.ONE*escala))
	caixa(O,Vector3(1.45,.013,.838),"ffe8ac")
	for lado in [-1,1]:
		viga(Vector3(-.67,.008,.37*lado),Vector3(.67,.008,.37*lado),.008,"b48249")
		viga(Vector3(.67*lado,.008,-.37),Vector3(.67*lado,.008,.37),.008,"b48249")
	for k in 3:
		var b:=Vector3(-.376+.339*k,.012,.112*cos(k*2.7))
		var ilha:=[]
		for j in 16:
			var a:=TAU*j/16
			ilha.append(b+Vector3(sin(a),0,cos(a)*.78)*(.16+.046*sin(a*3+k)+.02*sin(a*7)))
		for j in 16:
			face([b,ilha[j],ilha[(j+1)%16]],"699576",Y)
			tubo(ilha[j],ilha[(j+1)%16],.008,"425c51",4)
		for j in 3: bola(b+X*(j-1)*.056+Y*.006,Vector3(.041,.006,.039),"b6bc58",5)
	for j in 14:
		var q:=Vector3(-.531+.081*j,.033,.195*sin(j*.471+.8))
		tubo(q,q+Vector3(.043,0,.043*cos(j*.471+.8)),.009,"ac3623",5)
	for i in [-1,1]:
		var d:=Vector3(.071,.0,i*.072)
		var b:=Vector3(.491,.034,.131)
		tubo(b-d,b+d,.012,"b32f1a")
	volta()
	camada=-1
