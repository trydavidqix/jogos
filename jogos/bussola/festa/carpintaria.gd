extends "res://mundo/vila/oficina.gd"
## Eixo do corredor em -Z. O lado do mar fica em -X.
const TELHA := ["9a4525","a8502e","bc5f37","8d4023","ab552e"]
const TABUA := ["ad6c42","a76039","a16039","b97044","a45a30","b1683e"]
const CANELA := "874725"
const PINHO := "cf8746"
const AZULEJO := "17676c"
const BRANCO := "ffe9be"
const TERRA := "974426"
const FOGAO := Vector3(3.16, .91, -5.57)

func montar(sala) -> void:
	var madeira:=ShaderMaterial.new()
	madeira.shader=preload("madeira.gdshader")
	mat=madeira
	sala.madeira=madeira
	for i in 41:
		var x:float=(i-20)*.268
		var z:=-6.93
		while z<6.87:
			var l:=minf(rng.randf_range(2.45,4.83),6.94-z)
			var c:=sorte(TABUA)
			caixa(Vector3(x,-.067,z+l*.5),Vector3(.267,.132,l-.003),c,.004)
			if i%2==0:
				for s in [-.073,.073]:
					tubo(Vector3(x+s,-.004,z+.072),Vector3(x+s,.0001,z+.072),.008,ESC,5)
			if l>1.:
				var p:=Vector3(x+rng.randf_range(-.089,.09),.0002,z+.34)
				face([p,p+Vector3(.007,0,.24),p+Z*rng.randf_range(.32,.68)],variar(c,.76),Y)
			z+=l
	sala.bloco(Vector3(0,-.16,0),Vector3(11.4,.32,14.4))
	for lado in [-1,1]:
		sala.bloco(Vector3(lado*5.47,2.,0),Vector3(.28,4.2,14.))
		sala.bloco(Vector3(0,2.,lado*6.92),Vector3(11.1,4.2,.26))
		caixa(Vector3(0,2.14,lado*6.96),Vector3(11.1,4.44,.27),CAL)
		dupla([Vector3(-5.45,4.22,lado*6.88),Vector3(0,6.42,lado*6.88),Vector3(5.45,4.22,lado*6.88)],CAL)
		caixa(Vector3(0,4.12,lado*6.72),Vector3(10.9,.26,.25),ESC,.019)
		caixa(Vector3(lado*5.31,4.12,0),Vector3(.28,.28,13.89),ESC,.018)
		for j in 17:
			var z:=-6.42+.802*j
			for i in 3:
				caixa(Vector3(lado*5.31,.148+i*.293,z+sin(i*4.2)*.116),Vector3(.186,.286,.786),sorte(ROCHA),.062)
		caixa(Vector3(lado*5.32,.93,0),Vector3(.216,.09,13.64),P,.014)
	caixa(Vector3(5.48,2.1,0),Vector3(.28,4.32,14),CAL)
	caixa(Vector3(-5.47,.5,0),Vector3(.28,1.,14),CAL2)
	for j in [-1,1]:
		caixa(Vector3(-5.47,2.61,j*2.1),Vector3(.28,3.41,2.24),CAL)
		caixa(Vector3(-5.47,2.61,j*6.08),Vector3(.28,3.41,1.83),CAL)
	for z in [-4.2,0.,4.2]: janela_mar(z)
	for j in [-6.65,-2.14,2.14,6.65]: trelica(j)
	telhado_interno()
	local(Vector3(0,0,6.74),PI)
	batente(ESC)
	porta(AZULEJO)
	volta()
	for i in 3:
		local(Vector3(5.285,2.21,4.18-i*3.67),-PI*.5)
		caixa(O,Vector3(1.51,1.08,.11),ESC,.04)
		caixa(Z*.065,Vector3(1.36,.94,.04),AZULEJO,.014)
		peixe(Z*.145,1.01,OURO)
		volta()
	juntar(sala,"Sala")
	balcao(sala)
	juntar(sala,"Balcao")
	cozinha(sala)
	mesas(sala)
	exterior(sala)

func janela_mar(z:float) -> void:
	local(Vector3(-5.334,0,z),PI*.5)
	arco(Y*2.51,.99,.796,1.87,.28,CAL,true,20)
	arco(Y*2.51+Z*.074,.985,.8,.142,.34,PINHO,false,20)
	arco(Y*2.51+Z*.084,.999,.81,.039,.096,MEL,false,20)
	caixa(Y*.98,Vector3(2.37,.115,.448),PINHO,.024)
	for i in [-1,1]:
		caixa(Vector3(1.05*i,1.754,.0),Vector3(.15,1.552,.36),PINHO,.019)
		local(Vector3(1.515*i,1.799,.136),-.13*i)
		caixa(O,Vector3(.767,1.575,.066),"925323",.021)
		for j in 11:
			local(Vector3(0,.68-j*.136,.063),Basis(X,-.37))
			caixa(O,Vector3(.676,.126,.071),"e9a23c",.009)
			volta()
		for j in [-1,1]:
			caixa(Vector3(j*.354,0,.055),Vector3(.076,1.614,.101),"e3972a",.009)
			caixa(Vector3(0,.772*j,.048),Vector3(.745,.084,.093),"e3972a",.009)
			caixa(Vector3(-i*.331,.54*j,.111),Vector3(.224,.059,.046),FERRO,.006)
		volta()
	volta()

func trelica(z:float) -> void:
	caixa(Vector3(0,4.04,z),Vector3(10.72,.29,.238),P,.024)
	caixa(Vector3(0,5.15,z),Vector3(.19,2.18,.198),ESC,.01)
	for i in [-1,1]:
		caixa(Vector3(5.224*i,2.,z),Vector3(.266,4.1,.268),P,.021)
		viga(Vector3(5.14*i,2.94,z),Vector3(4.29*i,3.99,z),.18,CANELA,.186,.018)
		viga(Vector3(2.02*i,4.14,z),Vector3(.02*i,5.92,z),.18,P,.18,.016)
		viga(Vector3(5.4*i,4.04,z),Vector3(0,6.12,z),.24,P,.217,.022)
		for h in [3.14,3.93]:
			tubo(Vector3(5.22*i,h,z-.17),Vector3(5.22*i,h,z+.17),.042,FERRO,8)

func telhado_interno() -> void:
	for i in [-1,1]:
		for j in 10:
			var x:float=(j+.5)*.546
			local(Vector3(i*x,6.38-.388*x,0),Basis(Z,-i*.37))
			caixa(O,Vector3(.59,.066,13.91),ESC)
			for k in 38:
				var a:=Vector3(-.29,-.042,k*.366-6.78)
				var cor_t:=sorte(TELHA)
				for m in 4:
					var p:=a+Vector3(0,-.085*sin(m*PI/4),cos(m*PI/4)*.183)
					var q:=a+Vector3(0,-.085*sin((m+1)*PI/4),cos((m+1)*PI/4)*.183)
					face([p,q,q+X*.59,p+X*.59],cor_t,-Y)
			caixa(Y*-.148,Vector3(.055,.078,13.836),CANELA)
			volta()
		for k in 16:
			var z:float=-6.56+k*.875
			viga(Vector3(0,6.18,z),Vector3(i*5.42,4.082,z),.115,CANELA,.116,.01)
	caixa(Y*6.1,Vector3(.241,.183,13.94),ESC)

func pote(p:Vector3,s:float,c:Variant) -> void:
	local(p,Basis.from_scale(Vector3.ONE*s))
	torno(O,[0,.09,.028,.115,.18,.161,.236,.13,.253,.107,.267,.131,.279,.124],c,14)
	tubo(Y*.28,Y*.281,.102,ESC,14)
	volta()

func garrafa(p:Vector3,t:float) -> void:
	local(p,Basis.from_scale(Vector3.ONE*t))
	torno(O,[0,.089,.017,.1,.254,.097,.325,.043,.402,.035,.416,.046,.446,.044],sorte(["317369","654131","925532","448771"]),10)
	tubo(Y*.446,Y*.48,.032,PINHO)
	tubo(Y*.082,Y*.204,.1,CAL,10)
	volta()

func balcao(sala) -> void:
	var b:=Vector3(-1.72,0,-4.36)
	caixa(b+Y*.49,Vector3(5.81,.98,.826),ESC,.03)
	for i in 24: caixa(b+Vector3((i-11.5)*.237,.49,.42),Vector3(.232,.886,.042),variar(P,rng.randf_range(.81,1.31)),.009)
	caixa(b+Y*.986,Vector3(6.08,.124,1.08),PINHO,.036)
	for h in [.086,.889]: caixa(b+Vector3(0,h,.452),Vector3(5.81,.085,.062),MEL,.009)
	for i in 5: caixa(b+Vector3((i-2)*1.341,.49,.463),Vector3(.096,.87,.084),CANELA,.012)
	sala.bloco(b+Y*.531,Vector3(6.06,1.06,1.058))
	for i in 5:
		var q:=b+Vector3((i-2)*1.175,0,.96)
		banqueta(q,.693)
		sala.sombra(sala,q,.702,.65)
		sala.bloco(q+Y*.345,Vector3(.51,.69,.51))
	local(Vector3(-1.77,0,-6.398))
	caixa(Y*1.62,Vector3(5.036,3.25,.176),ESC)
	for h in [.157,.904,1.607,2.313,3.017,3.208]:
		caixa(Vector3(-1.248,h,.131),Vector3(2.58,.091,.54),MEL,.014)
		if h<3.:
			for i in 6:
				var p:=Vector3(-2.324+i*.425,h+.048,.176)
				if (i+int(h*10))%3==0: pote(p,1.32,sorte([TERRA,CAL2,AZULEJO]))
				elif i%3==0:
					for k in 4: torno(p+k*Y*.055,[0,.136,.066,.176],BRANCO,12)
				else: garrafa(p,rng.randf_range(.84,1.24))
	for x in [-2.54,.0,2.54]: caixa(Vector3(x,1.58,.135),Vector3(.132,3.15,.571),P,.016)
	for y in [.319,1.504,2.703]: caixa(Vector3(1.26,y,.18),Vector3(2.39,.14,.654),MEL,.014)
	for x in [.642,1.869]:
		for h in [.91,2.103]:
			local(Vector3(x,h,.046),Basis(X,PI*.5))
			barril(O,1.326)
			tubo(Y*1.29,Y*1.322,.354,CANELA,16)
			for j in 3: caixa(Vector3(-.16+j*.156,1.33,0),Vector3(.017,.018,.63),P)
			tubo(Vector3(0,1.31,.17),Vector3(0,1.442,.17),.054,OURO,8)
			tubo(Vector3(0,1.441,.14),Vector3(0,1.441,.251),.035,OURO)
			volta()
	caixa(Y*3.277,Vector3(5.423,.176,.816),CANELA,.022)
	for j in 4: vaso(Vector3(-2+j*.784,3.368,.16),.86,sorte([TERRA,CAL2]))
	cesto(Vector3(1.64,3.368,.213),.331,.289)
	volta()
	sala.bloco(Vector3(-1.76,1.65,-6.17),Vector3(5.25,3.3,1.32))
	for i in 2:
		var p:=Vector3(-4.21+i*.382,1.05,-4.43)
		if i==0: garrafa(p,.94)
		else: pote(p,.87,AZULEJO)
	for i in 2:
		barril(Vector3(4.754,0,-4.17+i*.87),1.0-i*.117)
	sala.bloco(Vector3(4.754,.49,-3.78),Vector3(.83,.98,1.7))

func cozinha(sala) -> void:
	local(FOGAO-Y*.91)
	caixa(Vector3(0,.39,-.45),Vector3(3.59,.77,1.6),"803f2b",.025)
	caixa(Vector3(.0,1.528,-.92),Vector3(3.64,1.453,.066),"723829")
	for i in 11:
		for j in 7:
			var frente:bool=j<3
			if frente and abs(i-5)<2: continue
			caixa(Vector3((i-5)*.32+(j%2)*.061,.132+j*.254,.371 if frente else -.831),Vector3(.311,.244,.056),sorte(["bd6340","a44f35","cf7149","a75637"]),.012)
	caixa(Vector3(0,.832,-.387),Vector3(3.7,.145,1.693),FERRO,.029)
	caixa(Vector3(0,.355,.392),Vector3(1.26,.656,.049),"391b22")
	arco(Vector3(0,.286,.52),.584,.341,.118,.128,TERRA)
	for i in 4:
		local(Vector3((i-1.5)*.261,.119+.056*sin(i),.663),Basis(Y,.21*cos(i)))
		tubo(-Z*.279,Z*.047,.086,ESC,7)
		tubo(Z*.046,Z*.06,.077,PINHO,7)
		tubo(Z*.06,Z*.063,.046,P,7)
		volta()
	caixa(Vector3(0,2.46,-.726),Vector3(3.58,1.57,.14),TERRA)
	for j in 6:
		for i in 10: caixa(Vector3((i-4.5)*.351+.049*(j%2),1.812+j*.255,-.627),Vector3(.342,.249,.086),sorte(["ae543a","b75c3c","ce714b"]),.012)
	var a:=anel(1.78,.759,2.61,.093)
	var b:=anel(.58,.47,4.065,.031)
	local(Vector3(0,0,-.488))
	faixa(a,b,CAL)
	volta()
	caixa(Vector3(0,2.576,-.429),Vector3(3.814,.198,1.755),CANELA,.026)
	caixa(Vector3(0,2.412,-.343),Vector3(3.615,.127,1.504),MEL,.015)
	for i in [-1,1]:
		pote(Vector3(1.414*i,.906,-.425),1.92,TERRA)
		torno(Vector3(1.414*i,1.436,-.425),[0,.268,.081,.121,.092,.057,.147,.045],CANELA)
		pote(Vector3(1.16*i,2.687,-.03),1.45,TERRA)
	tubo(Vector3(-1.37,2.23,-.52),Vector3(1.37,2.23,-.52),.035,FERRO)
	for i in 6:
		var p:=Vector3(-1.1+i*.448,2.23,-.498)
		tubo(p,p-Y*.423,.021,FERRO)
		if i%2: tubo(p-Y*.501,p-Y*.501+Z*.091,.156,FERRO,12,.17)
		else: bola(p-Y*.44,Vector3(.064,.12,.038),MEL)
	for i in [-1,1]:
		var alho:=Vector3(1.605*i,2.319,-.419)
		tubo(alho,alho-Y*.69,.013,MEL,6)
		for j in 10:
			var p:=alho+Vector3(.055*cos(j*2.4),-.196-j*.052,.045*sin(j*2.4))
			tubo(p,p+Y*.128,.016,OURO,5,.008)
			bola(p,Vector3(.052,.073,.052),sorte([PANO,CAL2,BRANCO]),8)
	volta()
	sala.bloco(FOGAO+Vector3(0,-.454,-.21),Vector3(3.68,.928,1.78))
	juntar(sala,"Fogao")
	for i in 7:
		var q:=FOGAO+Vector3((i-3)*.128,-.69,.548)
		var h:=.16+.256*absf(sin(i*1.658))
		torno(q,[0,.065,.09,.099,h*.64,.049,h,.002], "ff6725",7)
		torno(q+Z*.066,[0,.028,h*.32,.063,h*.74,.003],"ffcc3e",7)
	sala.fogo=juntar(sala,"Brasa",0.,false)
	sala.fogo.material_override=sala.emissao
	sala.lume(FOGAO+Vector3(0,-.42,.84),Color("ff903e"),2.37,2.59)

func mesas(sala) -> void:
	for i in [-1,1]:
		for j in [-1,1]:
			var p:=Vector3(3.44*i,0,.52+2.1*j)
			mesa(p,2.37,1.034,.815)
			sala.bloco(p+Y*.406,Vector3(2.39,.818,1.063),sala.dia)
			for lado in [-1,1]:
				var banco:Vector3=p+Z*.856*lado
				caixa(banco+Y*.404,Vector3(1.945,.099,.445),PINHO,.016)
				for k in [-1,1]:
					caixa(banco+Vector3(k*.748,.182,0),Vector3(.167,.37,.352),P,.018)
				sala.bloco(banco+Y*.24,Vector3(1.94,.48,.447),sala.dia)
			var assento:Vector3=p-X*i*1.56
			banqueta(assento,.467)
			sala.sombra(sala.dia,assento,.694,.665)
			sala.bloco(assento+Y*.234,Vector3(.49,.474,.49),sala.dia)
			pote(p+Vector3(.81*i,.815,.117),.72,AZULEJO)
	juntar(sala.dia,"Conjuntos")

func exterior(sala) -> void:
	for z in [-6.,-3.,0.,3.]:
		var p:=Vector3(-14.,-1.53,z-4.28)
		tubo(p-Y*2.,p+Y*.54,.131,P,8)
		corda(p+Y*.39,.138,3)
	for i in 32: caixa(Vector3(-14,-1.62,-10.475+.299*i),Vector3(1.68,.168,.298),MEL,.017)
	for i in 9:
		var p:=Vector3(-48.-sin(i)*10.,-3.63,-41.+i*8.)
		bola(p,Vector3(9.,2.29+1.06*cos(i*2.),9.),"6b9b9c",10)
		bola(p+Y*1.13,Vector3(8.81,2.24+1.07*cos(i*2.),9.),"669051",10)
	juntar(sala,"Ancoradouro",0.,false)
	var barco:=preload("res://mundo/vila/barco_avo.tscn").instantiate()
	barco.simples=true
	barco.position=Vector3(-20,-2.3,-10.3)
	barco.rotation.y=1.27
	barco.scale=Vector3.ONE*.99
	sala.add_child(barco)
	var palmas:Array[Transform3D]=[]
	for p in [Vector3(-9.61,-1.42,3.63),Vector3(-9.36,-1.48,-4.12),Vector3(-10.12,-1.42,-2.36)]:
		palmas.append(Transform3D(Basis(Y,1.3).scaled(Vector3.ONE*.796),p))
		bola(p-Y*.901,Vector3(2.42,1.19,3.91),"e7ad59",12)
	juntar(sala,"Areia",0.,false)
	var praia:=preload("res://mundo/praia.gd").new()
	lote(sala,"Palmas",praia._palmeira(),palmas,45.,false)
	praia.free()
