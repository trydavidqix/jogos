extends "res://mundo/vila/pintor.gd"
const MOGNO := "6c3823"
const LOMBADAS := ["3c7272","376182","893945","ac5636","875526","613446","416155"]
const LATAO := "daa451"

func construir(pai: Node3D, livro: Marker3D):
	rng.seed=1608
	_biblioteca()
	_lareira()
	_mesa()
	_entrada()
	_balanco()
	_retratos()
	juntar(pai,"Pertences")
	_brasoes(livro)
	_lume(pai)

func _biblioteca():
	local(Vector3(3.022,0,-.94),-PI*.5)
	caixa(Vector3(0,1.08,-.198),Vector3(1.69,2.13,.052),ESC)
	for i in [-1,1]:
		caixa(Vector3(i*.847,1.074,0),Vector3(.107,2.148,.46),P,.012)
		caixa(Vector3(i*.856,1.18,.24),Vector3(.087,1.75,.09),MEL,.008)
	for altura: float in [.099,.512,1.024,1.548,2.003,2.139]:
		caixa(Y*altura,Vector3(1.721,.062,.494),MOGNO,.011)
		caixa(Y*altura+Z*.238,Vector3(1.744,.029,.03),MEL,.004)
	caixa(Y*2.186,Vector3(1.902,.074,.572),MEL,.018)
	for j in 4:
		var y: float=[.13,.543,1.055,1.579][j]
		var x := -.792
		while x<.741:
			var l := rng.randf_range(.051,.099)
			if j==2 and x+l>-.258 and x<.29:
				x=.294
				continue
			if x+l>.791: break
			var h := rng.randf_range(.245,.321)+(.06 if j in [1,2] else 0.)
			var tinta := sorte(LOMBADAS)
			var z := rng.randf_range(.131,.203)
			var p := Vector3(x+l*.5,y+h*.5,z)
			caixa(p-Z*.134,Vector3(l-.005,h,.272),tinta,.006)
			caixa(p+Z*.006,Vector3(l-.009,h-.008,.021),tinta,.007)
			for k in [-1,1]:
				caixa(p+Vector3(0,k*h*.36,.018),Vector3(l-.013,.008,.008),OURO,.003)
			if rng.randf()>.35:
				caixa(p+Vector3(0,h*.12,.019),Vector3(l*.68,h*.22,.006),sorte([PANO,OURO,ESC]),.003)
			x+=l
	for i in [-1,1]:
		caixa(Vector3(.414*i,.313,.256),Vector3(.797,.355,.052),P,.014)
		caixa(Vector3(.414*i,.313,.283),Vector3(.714,.29,.03),MEL,.01)
		bola(Vector3(.174*i,.316,.329),Vector3.ONE*.033,OURO)
	vaso(Vector3(-.57,2.22,0),.57,"548383")
	for j in 3:
		local(Vector3(.42,2.25+j*.048,.045),.092*j)
		caixa(O,Vector3(.438,.048,.282),sorte(LOMBADAS),.007)
		volta()
	volta()

func _brasoes(livro: Marker3D):
	# Centro do pé do volume. O livro inteiro pode ser ocultado ou destacado.
	var tinta := "215081"
	camada=6
	caixa(Y*.214,Vector3(.296,.407,.072),"f1cf8b",.009)
	for lado in [-1,1]:
		caixa(Vector3(0,.214,.044*lado),Vector3(.32,.428,.021),tinta,.007)
	caixa(Vector3(-.151,.214,0),Vector3(.039,.426,.108),ANIL,.009)
	camada=5
	for lado in [-1,1]:
		caixa(Vector3(.13*lado,.213,.057),Vector3(.005,.384,.004),OURO)
		caixa(Vector3(0,.213+lado*.19,.057),Vector3(.261,.005,.004),OURO)
		for j in [-1,1]:
			var p := Vector3(.157*lado,.214+j*.213,.058)
			face([p,p-X*.057*lado,p-Y*.056*j],LATAO,Z)
			bola(p-Vector3(.014*lado,.014*j,-.003),Vector3(.005,.005,.003),PANO)
	for i in 2:
		var z := .06+i*.003
		var r := .093-i*.012
		var p := Vector3(0,.217,z)
		var escudo := [p+Vector3(-r,r,0),p+Vector3(0,r*.79,0),p+Vector3(r,r,0),p+Vector3(r,-.36*r,0),p-Y*1.21*r,p+Vector3(-r,-.36*r,0)]
		for j in 6: face([p,escudo[j-1],escudo[j]],OURO if i==0 else "b23d29",Z)
	local(Vector3(0,.219,.071),0.)
	_rosa(.066)
	volta()
	for i in 3: bola(Vector3((i-1)*.032,.348,.061),Vector3(.009,.009,.005),LATAO)
	for j in [-1,1]:
		for i in 5:
			var a := i*.27
			local(Vector3(j*.106*sin(a+.15),.17-.09*cos(a),.068),Basis(Z,-j*(a+.22)))
			bola(O,Vector3(.006,.013,.004),OURO)
			volta()
	camada=-1
	var volume := juntar(livro,"LivroDeBrasoes")
	volume.material_override = pintar(preload("capa.gdshader"))

func _rosa(r: float):
	for i in 8:
		local(O,Basis(Z,i*TAU/8))
		var ponta := Y*r*(1. if i%2==0 else .60)
		face([Z*.002,X*r*.191+Y*r*.156,ponta],"e3a343",Z)
		face([Z*.002,-X*r*.191+Y*r*.156,ponta],"ffe3a2",Z)
		volta()

func _lareira():
	local(Vector3(-3.265,0,.12),PI*.5)
	caixa(Vector3(0,.30,.038),Vector3(1.38,.6,.078),"2f2331")
	caixa(Vector3(0,.078,.405),Vector3(1.85,.156,.86),"736571",.044)
	for lado in [-1,1]:
		for j in 4:
			caixa(Vector3(.65*lado,.237+.178*j,.251),Vector3(.281,.176,.518),sorte(ROCHA),.026)
	for j in 7: caixa(Vector3((j-3)*.214,.909,.249),Vector3(.21,.173,.526),sorte(ROCHA),.019)
	caixa(Vector3(0,1.015,.263),Vector3(1.715,.117,.681),P,.024)
	caixa(Vector3(0,1.86,.135),Vector3(1.34,1.61,.268),CAL2,.019)
	for i in 5:
		var p := Vector3((i-2)*.158,.205,.425)
		tubo(p-Z*.201,p+Z*.163,.071,"33212a",9)
	tubo(Vector3(-.476,.312,.35),Vector3(.456,.238,.599),.068,ESC)
	for i in [-1,1]:
		vaso(Vector3(i*.532,1.08,.401),.47,"579091")
		flor(Vector3(i*.53,1.337,.41),.204)
	_tela(Vector3(0,1.80,.288),.79,.925,false)
	local(Vector3(1.094,0,.305))
	cesto(O,.256,.33)
	for i in 5:
		var p := Vector3((i-2)*.075,.26,.027*(i%2))
		tubo(p,p+Vector3((i-2)*.049,.263+.06*(i%3),.038),.051,P)
	volta()
	volta()

func _mesa():
	camada=6
	caixa(Vector3(.10,.012,.10),Vector3(2.42,.022,1.73),"882f36",.01)
	for i in [-1,1]:
		for d in [0.,.078]:
			caixa(Vector3(.1+i*(1.175-d),.024,.10),Vector3(.025,.003,1.66-2*d),"edbf77")
			caixa(Vector3(.1,.024,.10+i*(.83-d)),Vector3(2.36-2*d,.003,.026),"edbf77")
		for j in 32:
			tubo(Vector3(.10+i*1.20,.016,.072+(j-15)*.051),Vector3(.10+i*1.288,.007,.08+(j-15)*.051),.009,PANO,5)
	camada=-1
	mesa(Vector3(.23,.023,.127),1.54,.785,.76)
	for i in 3:
		local(Vector3(.485+i*.084,.788+i*.006,.176),-.43+i*.26)
		caixa(O,Vector3(.334,.006,.42),PANO)
		for j in 7: caixa(Vector3(0,.004,.031*j-.132),Vector3(.207*(1.-.104*(j%3)),.001,.005),P)
		if i==2: tubo(Vector3(.10,.003,.127),Vector3(.1,.014,.127),.026,"b92926",12)
		volta()
	local(Vector3(.1,.79,.14))
	torno(O,[0,.111,.032,.123,.051,.041,.105,.026,.13,.057,.161,.064],OURO,16)
	torno(Y*.158,[0,.043,.125,.043,.134,.037],PANO,15)
	tubo(Y*.276,Y*.31,.004,ESC,5)
	volta()
	vaso(Vector3(-.219,.786,.036),.31,ANIL)
	var q := Vector3(-.218,.916,.042)
	tubo(q,q+Vector3(-.153,.29,.009),.004,PANO)
	for i in 8:
		local(q+Vector3(-.076-.009*i,.153+.017*i,0.),Basis(Z,.62))
		bola(O,Vector3(.026-.002*i,.038,.006),PANO)
		volta()
	banqueta(Vector3(.672,.023,.831),.472)

func _entrada():
	local(Vector3(-2.611,0.,-2.46))
	caixa(Y*1.77,Vector3(1.,.181,.065),P,.012)
	for i in 4:
		var x := (i-1.42)*.258
		tubo(Vector3(x,1.76,.031),Vector3(x,1.798,.168),.021,MEL)
		bola(Vector3(x,1.798,.168),Vector3.ONE*.029,OURO)
	for i in 2:
		var p := Vector3(-.32+.34*i,1.756,.136)
		camada=6
		var tinta := "834932" if i==0 else "325062"
		torno(p,[-1.1,.19,-.98,.166,-.25,.148,-.128,.151,0.,.05],tinta,9)
		for lado in [-1,1]:
			tubo(p+Vector3(lado*.091,-.177,0),p+Vector3(lado*.19,-.74,.043),.069,tinta,8,.051)
		for j in 4: bola(p+Vector3(0,-.224-j*.12,.147),Vector3.ONE*.015,OURO)
		camada=-1
	local(Vector3(.34,1.766,.142),Basis(X,1.37))
	torno(O,[0,.237,.018,.24,.029,.14,.123,.119,.133,.097],"dcab5b",20)
	torno(Y*.03,[0,.143,.044,.138],"ac4832",20)
	volta()
	volta()

func _balanco():
	local(Vector3(2.04,0,.24),-1.1)
	for i in [-1,1]:
		var a:=Vector3.ZERO
		for j in 10:
			var p:=Vector3(.32*i,.046+.006*pow(j-4.5,2),.118*(j-4.5))
			if j: viga(a,p,.058,MOGNO,.064,.009)
			a=p
		for z in [-.24,.23]:
			torno(Vector3(.32*i,.08,z),[0,.043,.125,.032,.18,.051,.23,.033,.554,.044],P)
		viga(Vector3(.32*i,.65,-.335),Vector3(.32*i,.65,.36),.086,MEL,.068,.015)
	for j in 7:
		var x := .093*(j-3)
		viga(Vector3(x,.41,-.24),Vector3(x,1.22,-.488),.069,P,.043,.009)
	caixa(Vector3(0,.41,0),Vector3(.67,.084,.625),MEL,.025)
	caixa(Vector3(0,1.19,-.469),Vector3(.708,.117,.082),MEL,.026)
	camada=6
	bola(Vector3(.0,.473,.016),Vector3(.313,.079,.311),"9d4240",14)
	camada=-1
	volta()

func _tela(p: Vector3,l: float,h: float,dupla_pessoa: bool):
	local(p)
	caixa(O,Vector3(l,h,.064),ESC,.018)
	caixa(Z*.036,Vector3(l-.051,h-.051,.023),OURO,.005)
	caixa(Z*.055,Vector3(l-.076,h-.076,.015),"214860")
	for i in (2 if dupla_pessoa else 1):
		var x := 0. if not dupla_pessoa else (-.17 if i==0 else .17)
		local(Vector3(x*l,-.073*h,.069),Basis.IDENTITY.scaled(Vector3.ONE*minf(l,h)*(.66 if dupla_pessoa else 1.)))
		bola(Vector3(0,-.185,0),Vector3(.298,.185,.008),"8d4337" if i==0 else AZ,12)
		bola(Vector3(0,.134,.009),Vector3(.16,.196,.012),MOGNO,12)
		bola(Vector3(.022,.095,.023),Vector3(.126,.145,.012),"e2a36e",12)
		bola(Vector3(.02,-.054,.021),Vector3(.154,.041,.018),PANO)
		if i==0: bola(Vector3(-.096,.284,.025),Vector3(.084,.086,.009),ESC)
		volta()
	volta()

func _retratos():
	_tela(Vector3(-.24,1.836,-2.445),.51,.653,false)
	local(Vector3(3.21,0,1.613),-PI*.5)
	_tela(Vector3(0,1.723,0),1.071,.743,true)
	volta()
	local(Vector3(-3.23,0,-1.47),PI*.5)
	caixa(Y*1.838,Vector3(1.134,.065,.285),MEL,.009)
	for i in 3:
		local(Vector3((i-1)*.343,1.859,.096),0.)
		vaso(O,.46,["c56033",AZ,PANO][i])
		volta()
	tubo(Vector3(-.51,1.69,.122),Vector3(.51,1.69,.122),.013,OURO)
	for j in 4:
		var p := Vector3((j-1.5)*.255,1.68,.125)
		argola(p,.032,.006,OURO)
		viga(p,p-Y*.297,.023,MEL)
		bola(p-Y*.342,Vector3(.068,.102,.033),FERRO)
	volta()

func _acender(o: MeshInstance3D,tinta: Color,intensidade: float):
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.albedo_color=tinta
	m.emission_enabled=true
	m.emission=tinta
	m.emission_energy_multiplier=intensidade
	o.material_override=m
	o.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func _lume(pai: Node3D):
	torno(O,[0,.003,.022,.021,.047,.015,.11,.001],PANO,10)
	var chama:=juntar(pai,"Pavio")
	chama.position=Vector3(.10,1.083,.14)
	_acender(chama,"ffbd5b",4.4)
	for i in 42:
		var p:=Vector3(-2.88+rng.randf_range(-.133,.182),.256+rng.randf_range(-.032,.073),.114+rng.randf_range(-.388,.388))
		bola(p,Vector3(.043,.024,.034),PANO,6)
	_acender(juntar(pai,"CarvaoVivo"),"ff580d",1.94)
