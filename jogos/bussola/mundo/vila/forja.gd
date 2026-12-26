extends "res://mundo/vila/oficina.gd"

func construir(pai:Node3D,p:Vector3) -> void:
	local(p)
	# Cobertura do alpendre: empena para a rua lateral.
	caixa(Vector3(0,1.55,-4.75),Vector3(9.4,3.1,2.51),CAL)
	caixa(Vector3(3.21,1.56,-1.82),Vector3(2.98,3.12,3.64),CAL)
	caixa(Vector3(-4.626,1.56,-1.75),Vector3(.171,3.12,3.54),CAL)
	local(Vector3(-4.726,0,-3),-PI/2)
	fundacao(O,6,.64)
	janela(Vector3(.92,1.76,.03),AZ,1.02)
	dupla([Vector3(-3.1,3.1,0),Vector3(3.1,3.1,0),Vector3(0,4.987,0)],CAL)
	for i in 12: flor(Vector3(-.69+.126*sin(.8*i),.73+i*.19,.14),.265)
	volta()
	dupla([Vector3(4.697,3.1,-6.1),Vector3(4.697,3.1,.1),Vector3(4.697,4.987,-3)],CAL)
	caixa(Vector3(0,3.171,-3),Vector3(10.03,.168,6.69),ESC)
	telhado(Vector3(0,3.27,-3),10.44,7.263,1.969,.378,0)
	chamine(Vector3(-3.49,2.41,-2.67),3.79,1.44,"e0ac71")
	for j in 13: caixa(Vector3(-4.77+j*.795,3.04,-3),Vector3(.151,.181,7.14),P,.012)
	for x in [-4.54,1.65]:
		pilar(Vector3(x,.3,-.1),2.85,.27)
		fundacao(Vector3(x,0,.117),.566,.46,1)
		caixa(Vector3(x,.198,-.13),Vector3(.55,.396,.53),"917e70",.046)
		viga(Vector3(x,2.14,-.098),Vector3(x+(.9 if x<0 else -.9),3.04,-.098),.152,MEL,.152,.014)
	caixa(Vector3(-1.43,2.967,-.1),Vector3(6.88,.251,.26),P,.018)
	local(Vector3(3.23,.36,.065))
	batente(AZ)
	porta("a3402c")
	volta()
	for i in 2:
		fundacao(Vector3(2.107+i*2.235,0,.016),.808,.58)
		caixa(Vector3(3.23,.09+.18*i,.57-.38*i),Vector3(1.95,.18,.38),"d0af8d",.024)
	for i in 6: caixa(Vector3(-4.53+i*1.152,.03,.044),Vector3(1.141,.088,.29),CAL2,.014)
	juntar(pai,"Forja")
	fornalha(pai)
	ferramentas()
	juntar(pai,"Oficio",56)
	volta()

func fornalha(pai:Node3D) -> void:
	var base:=origem
	local(Vector3(-2.82,0,-2.71))
	caixa(Y*.324,Vector3(2.542,.648,1.83),"917268")
	fundacao(Vector3(0,0,.927),2.58,.672,2)
	caixa(Y*2.085,Vector3(2.43,.345,1.537),CAL2,.024)
	caixa(Y*2.1,Vector3(2.601,.094,1.66),AZ,.014)
	faixa(anel(1.204,.77,2.197,0),anel(.56,.49,3.45,0),"e4b587")
	for lado in [-1,1]:
		for i in 6:
			caixa(Vector3(lado*1.052,.766+i*.206,0),Vector3(.345,.199,1.353),sorte(ROCHA),.026)
		caixa(Vector3(.975*lado,1.871,.11),Vector3(.544,.183,1.465),P,.026)
	for i in 6:
		for j in 5: caixa(Vector3(-.748+j*.38+float(i%2)*.11,.767+i*.225,-.474),Vector3(.369,.215,.255),"692b20",.012)
	for i in 56:
		bola(Vector3(rng.randf_range(-.92,.92),.727,rng.randf_range(-.36,.652)),Vector3(.138,.091,.114),sorte(["301d24","47212a","76281d"]),5)
	var luz:=OmniLight3D.new()
	luz.light_color=Color("ff7522")
	luz.position=origem*Vector3(0,1.2,.275)
	luz.light_energy=2.18
	luz.omni_attenuation=.66
	luz.omni_range=3.98
	pai.add_child(luz)
	juntar(pai,"Fornalha")
	var fogo:=Node3D.new()
	fogo.position=origem*Vector3(0,.762,.084)
	pai.add_child(fogo)
	volta()
	volta()
	var ardor:=StandardMaterial3D.new()
	ardor.vertex_color_use_as_albedo=true
	ardor.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	for i in 56:
		bola(Vector3(rng.randf_range(-.82,.82),.019,rng.randf_range(-.32,.483)),Vector3(.108,.077,.077),sorte(["ff5104","ffad12","ff3812"]),5)
	for i in 19:
		var b:=Vector3(rng.randf_range(-.763,.763),.065,rng.randf_range(-.325,.28))
		var h:=rng.randf_range(.107,.416)
		tubo(b,b+Vector3(.1,h,.045),.146,"ff6616",6,.005)
		tubo(b+.114*Z,b+Vector3(-.074,h*.686,.122),.115,"ffde51",5,.007)
	var chama:=juntar(fogo,"Chamas",66,false)
	chama.material_override=ardor
	for i in 18: bola(Vector3(rng.randf_range(-.7,.7),rng.randf_range(.24,.81),rng.randf_range(-.19,.25)),Vector3.ONE*.016,"ffcf34",4)
	var brasa:=juntar(fogo,"Fagulhas",36,false)
	brasa.material_override=ardor
	var t:=fogo.create_tween().set_loops()
	for k in [1.095,.755,1.28,.985]:
		t.tween_property(chama,"scale:y",k,.242)
		t.parallel().tween_property(luz,"light_energy",1.3+k*.766,.242)
		t.parallel().tween_property(brasa,"position:y",(k-.8)*.49,.242)
	local(base.origin,base.basis)

func ferramentas() -> void:
	# Bigorna sobre cepo.
	local(Vector3(-1.852,0,-.863))
	torno(O,[0,.494,.55,.411,.61,.422],MEL,13)
	for i in 13:
		var d:=Vector3(cos(i*TAU/13),0,sin(i*TAU/13))
		tubo(d*.47,d*.398+Y*.578,.026,P,5)
	caixa(Y*.672,Vector3(.664,.111,.402),FERRO,.024)
	faixa(anel(.293,.183,.72,.03),anel(.155,.12,.87,.02),FERRO)
	faixa(anel(.155,.12,.87,.02),anel(.36,.163,1.028,.02),"504757")
	caixa(Y*1.074,Vector3(.857,.126,.357),"736770",.026)
	tubo(Vector3(-.42,1.023,0),Vector3(-.933,1.104,0),.128,"605764",8,.016)
	volta()
	# Ferros de lareira encostados na cantaria e braçadeira de cobre.
	for j in 2:
		var pe:=Vector3(-4.02+.196*j,.017,-1.517)
		var cabo:=pe+Vector3(-.169,1.28-.086*j,-.153)
		for lado in [-1,1]:
			fio([pe+X*lado*.085,pe+X*lado*.086+Y*.24,pe+Y*.51-X*.075,cabo+X*lado*.052],.021,FERRO)
		argola(cabo,.078,.024,FERRO)
		tubo(pe+Y*.445-X*.072,pe+Y*.494-X*.072,.066,MEL)
	for i in 4:
		var p:=Vector3(-1.212+i*.423,2.341,-3.334)
		tubo(p-Y*.64,p+Y*.07,.04,MEL)
		caixa(p,Vector3(.296,.128,.145),FERRO,.024)
	for i in 2:
		for j in 6:
			local(Vector3(.284+i*.386,2.429-.141*j,-3.328),j%2*1.36)
			argola(O,.099,.022,FERRO,8)
			volta()
	# Fole aberto e haste articulada.
	var a:=Vector3(-2.154,.95,-2.727)
	for i in 6:
		var b:=Vector3(-.475,1.02+.161*i,-2.727)
		viga(a,b,.092 if i in [0,5] else .168,P if i in [0,5] else "743020",.83 if i in [0,5] else .73)
	for j in [-1,1]: viga(Vector3(-.615,.01,-2.7+j*.286),Vector3(-.615,1.32,-2.7+j*.286),.146,MEL)
	viga(Vector3(-.81,1.07,-2.727),Vector3(.91,1.58,-2.727),.116,P)
	local(Vector3(.723,0,-1.523))
	torno(O,[0,.42,.71,.545],P,14)
	for k in [.085,.596,.719]: tubo(Y*k,Y*(k+.057),.446+k*.2,FERRO,14)
	for k in 14:
		var d:=Vector3(cos(k*PI/7),0,sin(k*PI/7))
		tubo(d*.429+Y*.142,d*.542+Y*.702,.013,ESC,5)
	tubo(Y*.771,Y*.778,.53,"427887",14)
	volta()
	local(Vector3(-4.579,.39,.385),-.598)
	local(O,Basis(Z,-.236))
	tubo(Y*-.346,Y*1.316,.064,FERRO)
	argola(Y*1.417,.12,.033,FERRO)
	tubo(Vector3(-.344,1,0),Vector3(.344,1,0),.046,FERRO)
	for i in [-1,1]:
		fio([-Y*.28,Vector3(.344*i,-.153,0),Vector3(.592*i,.11,0)],.063,FERRO)
		tubo(Vector3(.57*i,.09,0),Vector3(.659*i,.366,0),.134,FERRO,4,.008)
	volta()
	volta()
