extends "res://oficina_pai/ferros.gd"
## As peças derrubadas são decorativas. Só o volume grande dos móveis bloqueia a passagem.
func montar(s) -> void:
	bigorna(Vector3(-1.846,0,-.624))
	s.sombra(s,Vector3(-1.846,0,-.624),1.62,1.51)
	s.bloco(Vector3(-1.959,.584,-.624),Vector3(1.079,1.176,.862))
	fole()
	s.bloco(Vector3(-.754,.913,-2.682),Vector3(1.57,1.851,1.355))
	tina(Vector3(3.836,0,.064))
	s.juntar(juntar(s,"TinaEFole"))
	tubo(Vector3(3.836,.814,.064),Vector3(3.836,.829,.064),.555,"4895a2",26)
	s.agua.shader=preload("tina.gdshader")
	juntar(s,"Agua",0,false).material_override=s.agua
	s.sombra(s,Vector3(3.836,0,.064),1.875,1.775)
	s.bloco(Vector3(3.91,.427,.064),Vector3(1.25,.875,1.12))
	# Correntes da talha e balancim, fora do caminho da câmera.
	for i in 2:
		corrente(Vector3(-.78+i*.43,3.073,-1.993),6+i*3)
	caixa(Vector3(.011,3.124,-1.994),Vector3(2.89,.187,.246),P,.017)
	corrente(Vector3(4.052,3.134,-1.164),11)
	caixa(Vector3(4.04,3.131,-1.161),Vector3(.96,.23,.184),P,.017)
	argola(Vector3(4.052,1.697,-1.164),.17,.029,BRONZE)
	caixa(Vector3(-.663,2.638,-3.527),Vector3(1.649,.128,.116),CABO,.013)
	for j in 4:
		var q:=Vector3(-1.219+j*.373,2.637,-3.452)
		tubo(q,q+Z*.233,.033,BRONZE)
		martelo(q+Z*.121-Y*.433,.061*sin(j*2.7),.97+.1*sin(j))
	local(Vector3(2.176,0,-3.476))
	for h in [1.328,2.159]:
		caixa(Y*h,Vector3(2.891,.136,.116),ESC,.019)
		caixa(Y*h+Z*.061,Vector3(2.798,.076,.018),MEL)
		for j in [-1,1]: bola(Vector3(j*1.35,h,.074),Vector3.ONE*.025,OURO)
	for i in 6:
		var x:float=(i-2.5)*.454
		for j in [-1,1]: tubo(Vector3(x+j*.069,2.156,.069),Vector3(x+j*.069,2.156,.236),.018,BRONZE)
		if i in [1,3]: tenaz(Vector3(x,1.613,.167),.04)
		else: martelo(Vector3(x,1.68,.17),-.03,.98)
	volta()
	local(Vector3(4.517,0,-1.022),-PI*.5)
	for h in [2.148,1.565]: caixa(Y*h,Vector3(1.894,.152,.168),P,.024)
	for i in 4:
		var p:=Vector3(.435*i-.641,2.187,.182)
		tubo(p-Z*.16,p+Z*.053,.028,BRONZE)
		lamina(p,.144 if i%2 else .0)
	volta()
	local(Vector3(4.202,0,1.971),-1.812)
	ancora(Vector3(0,-.042,0),1.186,.035)
	corda(Vector3(.37,.059,.244),.228,3)
	volta()
	s.bloco(Vector3(4.148,1.03,1.974),Vector3(.686,2.108,1.614))
	local(Vector3(-4.035,0,2.862),.845)
	ancora(Vector3(0,-.064,0),1.274,-.12)
	volta()
	s.bloco(Vector3(-4.065,.975,2.964),Vector3(.876,1.974,1.201))
	for i in 2:
		var b:=Vector3(-1.635+i*.838,0,3.072)
		barril(b,1.04)
		s.sombra(s,b,1.34,1.24)
		corda(b+Y*1.023,.211,3+i)
	s.bloco(Vector3(-1.203,.515,3.126),Vector3(1.53,1.03,.86))
	carvao(Vector3(-4.137,0,-1.186))
	s.bloco(Vector3(-4.137,.404,-1.186),Vector3(.891,.82,.862))
	s.sombra(s,Vector3(-4.137,0,-1.186),1.313,1.306)
	lampiao(Vector3(3.928,2.886,-3.569))
	detalhes()
	s.juntar(juntar(s,"Oficio"))
	for lado in 2:
		var partida:=lado==1
		var grupo:Node3D=s.avesso if partida else s.ordem
		bancada(s,grupo,partida)
		prateleira(partida)
		s.sombra(grupo,s.BARRIL,1.591,1.463)
		if partida:
			aberto(s.BARRIL)
			desordem()
		else:
			barril(s.BARRIL,1.245)
			corda(s.BARRIL+Y*1.212,.274,3)
			martelo(Vector3(-1.923,1.211,-.807),.49,.871,true)
		s.juntar(juntar(grupo,"Ferramentas"))
	s.bloco(s.BARRIL+Y*.601,Vector3(.902,1.21,.901))
	fagulha(s,s.BANCA)
	fagulha(s,s.PEGADA)

func detalhes() -> void:
	# Uma âncora por forjar, seu risco a giz e gabaritos de madeira.
	local(Vector3(-2.917,1.939,3.546),PI)
	caixa(O,Vector3(2.036,1.532,.083),ESC,.027)
	caixa(Z*.047,Vector3(1.93,1.401,.048),"294953",.016)
	local(Z*.097)
	argola(Y*.493,.088,.011,PANO)
	fio([Y*.411,-Y*.49],.012,PANO)
	fio([-X*.308+Y*.24,X*.308+Y*.24],.015,PANO)
	for i in [-1,1]:
		fio([-Y*.487,Vector3(.264*i,-.404,0),Vector3(.475*i,-.186,0),Vector3(.364*i,-.19,0)],.014,PANO)
		fio([Vector3(.474*i,-.181,0),Vector3(.467*i,-.316,0)],.014,PANO)
		for j in 8:
			var p:=Vector3(.693*i,-.47+j*.14,0)
			tubo(p,p+X*(.12 if j%2 else .061),.006,CAL)
	volta()
	volta()
	local(Vector3(-4.516,0,2.658),PI*.5)
	caixa(Y*2.39,Vector3(1.44,.127,.106),P,.012)
	for i in 3:
		var q:=Vector3((i-1)*.443,2.372,.161)
		tubo(q-Z*.15,q+Z*.069,.028,FERRO)
		local(q,Basis.from_scale(Vector3(.908,1.72,1.)))
		for j in 3: argola(-Y*.169+Z*.033*j,.188+j*.009,.019,"d1934c")
		volta()
	volta()
	# Pinças longas para o carvão junto ao ombro da fornalha.
	for i in 3:
		var a:=Vector3(-4.372+i*.14,.015,-1.62)
		var b:=a+Vector3(-.052,1.336+.193*sin(i*2),-.244)
		viga(a,b,.036,FERRO)
		argola(b,.078,.018,ACO)
	for j in 2:
		var a:=Vector3(1.044+j*.94,1.51,-3.35)
		for k in 3:
			var p:=a+X*(k*.212)
			tubo(p-Y*.174,p,.042,FERRO,8)
			tubo(p,p+Y*.069,.049,BRONZE,8)
			tubo(p+Y*.045,p+Y*.166,.024,ACO)
		caixa(a+Vector3(.212,-.148,-.026),Vector3(.827,.067,.284),MEL,.009)

func tina(p:Vector3) -> void:
	local(p)
	torno(O,[0,.423,.744,.586],P,16)
	for j in 16:
		local(O,TAU*j/16.)
		viga(Vector3(0,.02,.422),Vector3(0,.845,.594),.219,sorte([MEL,CABO,P]),.061,.012)
		volta()
	for k in [.127,.685,.773]: tubo(Y*k,Y*(k+.055),.481+k*.211,FERRO,16)
	volta()

func carvao(p:Vector3) -> void:
	cesto(p,.392,.603)
	for i in 47:
		var d:=Vector3(cos(i*2.4),0,sin(i*2.4))*sqrt(i/47.)*.331
		bola(p+d+Y*(.774-.177*i/47.),Vector3(.089,.078,.099),sorte(["231f2d","342d3b","281f26","474453"]),5)

func bancada(s,g:Node3D,quebrada:bool) -> void:
	s.sombra(g,s.BANCA,4.542,2.226)
	var h:float=s.ALTURA if quebrada else .925
	# A bancada tombou sobre a travessa. Um tampo de 1,34 m deixa a pista inteira livre.
	local(s.BANCA)
	s.bloco(s.BANCA+Y*h*.5,Vector3(2.923,h,1.343),g)
	for j in 6:
		caixa(Vector3(0,h-.065,(j-2.5)*.224),Vector3(2.95,.13,.223),sorte([MEL,CABO,"b96636"]),.012)
	for i in [-1,1]:
		for j in [-1,1]:
			var a:=Vector3(i*1.242,h-.123,j*.468)
			var b:=Vector3(i*1.242,.003,j*.468)
			if quebrada: b+=Vector3(-.71*i,.0,-.136)
			viga(a,b,.137,P,.143,.01)
			bola(a+Vector3(0,.049,j*.197),Vector3.ONE*.026,OURO)
		caixa(Vector3(0,h-.202,i*.464),Vector3(2.605,.15,.106),ESC,.014)
		caixa(Vector3(1.32*i,h-.074,0),Vector3(.139,.17,1.371),P,.013)
		if not quebrada: caixa(Vector3(i*1.241,.214,0),Vector3(.125,.122,1.144),MEL,.01)
	if quebrada:
		viga(Vector3(-1.26,h,-.633),Vector3(-.868,1.217,-.91),.148,MEL,.121,.011)
		viga(Vector3(1.239,h,-.648),Vector3(1.49,1.197,-.915),.153,P,.13,.014)
		tenaz(Vector3(.931,h+.046,.531),2.95,true)
		martelo(Vector3(-1.279,h+.076,-.121),.611,.883,true)
	else:
		local(Vector3(-.699,h+.035,0),Basis(X,-PI*.5))
		lamina(O,.095)
		volta()
		tenaz(Vector3(.596,h+.046,.252),-2.108,true)
		martelo(Vector3(.866,h+.083,.117),2.31,.943,true)
		for i in 6: tubo(Vector3(1.134,h,i*.088-.451),Vector3(1.134,h+.15,i*.088-.451),.038,FERRO)
	for i in 6:
		var p:=Vector3(1.08+sin(i)*.138,h+.018,.332+cos(i*4.27)*.121)
		tubo(p,p+Y*.033,.048,BRONZE)
	volta()

func prateleira(partida:bool) -> void:
	local(Vector3(2.201,2.681,-3.339))
	for i in [-1,1]:
		# Cada metade gira no seu próprio suporte de ferro. A quebra fica fora do centro.
		local(X*1.395*i,Basis(Z,(.327 if i<0 else .787)*i if partida else 0.))
		local(X*i*(-.421 if partida and i>0 else -.61))
		caixa(O,Vector3(1.235 if partida and i>0 else 1.57,.097,.422),MEL,.012)
		if not partida:
			for k in 3: vaso(Vector3(-.53+k*.478,.048,.021),.55,sorte([ANIL,ESC,CABO]))
		else:
			for j in 4: tubo(X*(-i*.559 if i>0 else -i*.714)+Z*(j*.09-.137),X*(-i*((.758 if i>0 else .933)+sin(j)*.051))+Z*(j*.09-.127),.041,"e69853",5,.002)
		volta()
		volta()
		viga(Vector3(i*1.4,-.314,-.251),Vector3(i*1.4,-.037,.169),.057,FERRO)
		caixa(Vector3(i*1.4,-.05,-.027),Vector3(.085,.073,.464),FERRO,.007)
		bola(Vector3(i*1.4,-.036,.203),Vector3.ONE*.044,BRONZE)
	volta()

func aberto(p:Vector3) -> void:
	local(p)
	for i in 15:
		local(O,TAU*i/15)
		var a:=Vector3(0,.55,.457)
		viga(Z*.403,a,.184,sorte([P,MEL]),.064,.009)
		viga(a,Vector3(0,1.105+.025*sin(i*3),.409),.184,sorte([P,MEL]),.061,.009)
		volta()
	for j in 3:
		local(Y*[.102,.55,.994][j],Basis(X,PI*.5))
		argola(O,.489 if j==1 else .451,.047,FERRO,18)
		volta()
	tubo(Y*.124,Y*.834,.403,"291e26",20)
	local(Vector3(.543,.063,.366),Basis(Z,-.064))
	tubo(O,Y*.05,.391,CABO,14)
	for i in [-1,1]: caixa(Vector3(i*.107,.057,0),Vector3(.049,.031,.619),MEL,.009)
	volta()
	volta()

func desordem() -> void:
	for a in [[.602,-1.49,1.141],[3.103,-.918,-1.13],[-1.001,1.699,.63]]:
		martelo(Vector3(a[0],.059,a[1]),a[2],.91,true)
	tenaz(Vector3(-.136,.064,.466),-.982,true)
	tenaz(Vector3(2.462,.061,-1.664),-.687,true)
	for j in 23:
		var p:=Vector3(-2.368+rng.randf_range(-.92,.687),.012,1.545+rng.randf_range(-.287,.55))
		bola(p,Vector3(.053,.038,.045),FERRO,5)
	# De um pé para o outro. O rastro perde carvão ao se afastar do barril.
	for i in 11:
		var t:=float(i)/10.
		var q:=Vector3(-2.28+4.781*t,.011,1.16-2.82*t+sin(t*PI)*.466)
		local(q+Z*(.107 if i%2 else -.107),-1.377+.531*t)
		var tom:=variar("372830",1.+t*2.)
		bola(-Z*.061,Vector3(.087,.006,.119),tom,8)
		bola(Z*.079,Vector3(.069,.006,.051),tom,8)
		for k in 5: bola(Vector3(.157*sin(k+i),0,.161*cos(k*8)),Vector3(.012,.006,.013),tom,4)
		volta()

func fagulha(s,p:Vector3) -> void:
	var luz:=StandardMaterial3D.new()
	luz.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	luz.albedo_color=Color("fff1a7")
	luz.emission_enabled=true
	luz.emission=Color("ffb641")
	luz.emission_energy_multiplier=2.19
	for a in [O,Vector3(.133,.112,.021),Vector3(-.127,.039,-.1)]:
		var r:=.072 if a==O else .031
		tubo(a-Y*r,a,r*.054,OURO,5,r*.31)
		tubo(a,a+Y*r,r*.31,OURO,5,r*.03)
		tubo(a-X*r*.69,a,r*.027,OURO,5,r*.205)
		tubo(a,a+X*r*.69,r*.205,OURO,5,r*.027)
	var ponto:=juntar(s.avesso,"Brilho",0,false)
	ponto.material_override=luz
	ponto.position=p
	s.pistas.append(ponto)
