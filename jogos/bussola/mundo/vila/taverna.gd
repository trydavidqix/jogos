extends "res://mundo/vila/pintor.gd"

func construir(pai:Node3D,p:Vector3) -> void:
	local(p)
	caixa(Vector3(0,4.412,-3),Vector3(9,3.051,6),CAL)
	caixa(Vector3(0,1.461,-5.932),Vector3(8.95,2.93,.222),CAL)
	for i in [-1,1]:
		local(Vector3(i*4.452,0,-3),i*PI*.5)
		caixa(Vector3(0,1.47,-.062),Vector3(6,2.94,.274),CAL)
		fundacao(Vector3(0,0,.076),6,.822,3)
		for j in [-1.46,1.46]: janela(Vector3(j,4.286,.082),"dc841d")
		caixa(Vector3(0,1.066,.296),Vector3(3.627,.131,.45),MEL,.022)
		for j in [-1.26,1.26]: viga(Vector3(j,.702,.061),Vector3(j,1.0,.384),.127,P)
		volta()
	# Arcos de lados estreitos e arco central abatido. Colunas de cantaria.
	for x in [-4.25,-1.92,1.92,4.25]:
		caixa(Vector3(x,1.486,-.124),Vector3(.462,2.972,.559),CAL)
		fundacao(Vector3(x,0,.177),.558,.825,3)
		caixa(Vector3(x,.897,-.12),Vector3(.612,.153,.66),CAL2,.023)
		caixa(Vector3(x,.404,-.113),Vector3(.569,.806,.568),"9c8271",.033)
		pilar(Vector3(x,3,-.001)+Z*1.14,2.859)
		caixa(Vector3(x,2.751,.614),Vector3(.316,.33,1.32),P,.042)
		viga(Vector3(x,2.3,.13),Vector3(x,2.7,.986),.234,P,.246,.027)
		viga(Vector3(x,5.358,1.139),Vector3(x+.406*signf(-x),5.774,1.14),.164,MEL)
	for x in [-3.085,0,3.085]:
		var meio:bool=x==0
		var r:=1.694 if meio else .942
		var h:=.682 if meio else .931
		var b:=2.593-h
		arco(Vector3(x,b,.153),r,h,3-b,.55,CAL,true)
		arco(Vector3(x,b,.169),r,h,.08,.063,CAL2)
		janela(Vector3(x,4.369,.028),"f49d16",1.24)
	for i in [-1,1]:
		balaustres(Vector3(4.197*i,3.041,0),Vector3(4.197*i,3.041,1.13),.828,5,P)
		balaustres(Vector3(4.145*i,3.041,1.121),Vector3(2.035*i,3.041,1.121),.828,7,P)
	balaustres(Vector3(-1.83,3.041,1.121),Vector3(1.83,3.041,1.121),.828,12,P)
	caixa(Vector3(0,2.965,.445),Vector3(8.997,.222,1.729),P,.024)
	caixa(Vector3(0,2.844,.616),Vector3(8.98,.067,1.419),MEL)
	caixa(Vector3(0,5.874,-2.297),Vector3(9.64,.225,7.867),ESC)
	for j in 15: caixa(Vector3(-4.72+j*.672,5.774,-2.288),Vector3(.147,.153,8.314),MEL,.015)
	for j in 12: caixa(Vector3(0,5.766,1.301-j*.671),Vector3(9.877,.187,.151),P,.014)
	telhado(Vector3(0,6.014,-2.302),10.32,8.674,1.916,.363)
	chamine(Vector3(3.07,5.932,-4.531),2.142)
	placa()
	toldo(Vector3(0,2.602,.106),3.12)
	juntar(pai,"Taverna")
	sala()
	juntar(pai,"Balcao",81)
	# Luz rebatida na madeira atrás do balcão.
	var reflexo:=OmniLight3D.new()
	reflexo.position=p+Vector3(-.57,2.1,-2.62)
	reflexo.light_color=Color("ffcc8f")
	reflexo.light_energy=.78
	reflexo.omni_range=4.62
	reflexo.omni_attenuation=.66
	pai.add_child(reflexo)
	volta()

func sala() -> void:
	caixa(Vector3(0,.51,-1.731),Vector3(3.57,1.026,.653),ESC)
	for i in 16: caixa(Vector3((i-7.5)*.216,.49,-1.385),Vector3(.207,.909,.087),variar(P,rng.randf_range(.783,1.29)),.01)
	caixa(Vector3(0,1.039,-1.715),Vector3(3.92,.133,.899),MEL,.023)
	caixa(Vector3(0,.152,-1.324),Vector3(3.6,.147,.079),MEL)
	for i in [-1.204,1.204]: banqueta(Vector3(i,0,-.674),.721)
	for x in [-3.2,0,3.2]:
		caixa(Vector3(x,1.4,-5.56),Vector3(1.982,2.786,.461),ESC)
		for k in 4:
			caixa(Vector3(x,.435+.58*k,-5.262),Vector3(2,.084,.531),MEL)
			for i in 6:
				torno(Vector3(x-.818+i*.32,.476+.58*k,-5.178),[0,.108,.199,.113,.269,.05,.402,.047],sorte(["658572","b9843c","822c25","566688"]),6)
	for i in [-1,1]:
		mesa(Vector3(i*3.373,0,-3.089),1.403,1.185,.854)
		vaso(Vector3(i*3.349,.854,-3.11),.66)
		banqueta(Vector3(i*3.174,0,-1.908),.518)
		lampiao(Vector3(1.936*i,2.452,.271))
		barril(Vector3(3.873-i*.396,0,.762),1.056)
	barril(Vector3(3.855,1.013,.762),.869)
	barril(Vector3(3.501,0,1.495),.819)
	local(Vector3(.812,1.402,-1.667),Basis(X,PI/2).scaled(Vector3.ONE*.746))
	barril(-Y*.455)
	volta()
	for i in 3: vaso(Vector3(-1.467+i*.351,1.106,-1.515),.54)

func placa() -> void:
	local(Vector3(4.521,3.27,-.36),Basis.from_scale(Vector3(.781,.86,.86)))
	viga(O,X*1.998,.064,FERRO)
	viga(-Y*.661,X*.761,.053,FERRO)
	for i in [.51,1.543]: tubo(X*i,X*i-Y*.462,.021,FERRO)
	argola(Vector3(.709,.143,0),.163,.026,FERRO)
	for i in 6: bola(Vector3(.46+i*.222,-.578,.099),Vector3(.098,.069,.021),OURO,5)
	peixe(Vector3(1.043,-.602,0),1.79,MEL)
	for j in [-1,1]:
		bola(Vector3(1.443,-.547,.183*j),Vector3.ONE*.056,ESC)
		for i in 4:
			var x:=.68+i*.155
			fio([Vector3(x,-.425,.193*j),Vector3(x+.071,-.604,.207*j),Vector3(x,-.776,.191*j)],.012,"783918")
	volta()

func toldo(p:Vector3,l:float) -> void:
	local(p)
	for i in 11:
		var x:=(i-5.5)*l/11
		var c:=PANO if i%2 else "d33526"
		var w:=X*l/11
		for j in 6:
			var u:=float(j)/6
			var t:=float(j+1)/6
			var a:=Vector3(x,-.409*u*u,1.186*u)
			var b:=Vector3(x,-.409*t*t,1.186*t)
			dupla([a,a+w,b+w,b],c)
			if j==5:
				dupla([b,b+w,b+w-Y*.127,b+w*.754-Y*.188,b+w*.24-Y*.188,b-Y*.127],c)
	tubo(Vector3(-l*.55,-.406,1.116),Vector3(l*.55,-.406,1.116),.046,P)
	volta()
