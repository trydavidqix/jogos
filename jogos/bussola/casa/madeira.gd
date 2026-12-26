extends "res://mundo/vila/pintor.gd"
const PISO_ALTO := 2.70
const RUA := -1.32
const VIDRO := 1.02
const TABUAS := ["985735","b9784a","9d623b","bc7b46","a75c32"]
const RIPA := "693625"

func construir(pai: Node3D, folha: Node3D):
	rng.seed = 19023
	_caixa_da_casa()
	_janela()
	_escada()
	juntar(pai,"CasaAzul")
	_folha(folha)
	_paisagem(pai)

func _parede(a: float,b: float,baixo:=0.,alto:=2.7):
	caixa(Vector3((a+b)*.5,(baixo+alto)*.5,-2.61),Vector3(b-a,alto-baixo,.22),CAL)
	if baixo==0.:
		caixa(Vector3((a+b)*.5,.117,-2.467),Vector3(b-a,.235,.072),ANIL,.012)
		caixa(Vector3((a+b)*.5,.252,-2.458),Vector3(b-a,.046,.094),AZ,.01)

func _caixa_da_casa():
	caixa(Vector3(0,-.071,0),Vector3(6.6,.04,5.1),ESC)
	for j in 23:
		var z := (j-11)*.218
		var ini := -3.30
		while ini<3.299:
			var fim := minf(3.30,ini+rng.randf_range(1.46,3.54))
			if fim>2.65: fim=3.30
			caixa(Vector3((ini+fim)*.5,-.029,z),Vector3(fim-ini-.006,.058,.215),sorte(TABUAS),.005)
			for lado in [-1,1]:
				tubo(Vector3(ini+.042,0,z+lado*.062),Vector3(ini+.042,.002,z+lado*.062),.006,FERRO,6)
			ini=fim
	_parede(-3.30,RUA-.68)
	_parede(RUA-.68,RUA+.68,2.13)
	_parede(RUA+.68,VIDRO-.77)
	_parede(VIDRO-.77,VIDRO+.77,0.,.85)
	_parede(VIDRO-.77,VIDRO+.77,2.17)
	_parede(VIDRO+.77,3.30)
	for lado in [-1,1]:
		caixa(Vector3(3.38*lado,1.35,0),Vector3(.2,2.7,5.),CAL)
		caixa(Vector3(3.24*lado,.124,0),Vector3(.1,.248,5.),ANIL,.013)
		caixa(Vector3(3.235*lado,.26,0),Vector3(.126,.04,5.),AZ,.008)
		caixa(Vector3(3.225*lado,2.55,0),Vector3(.155,.22,5.),RIPA,.019)
		caixa(Vector3(0,2.54,2.433*lado),Vector3(6.52,.23,.175),RIPA,.014)
		for z in [-2.4,.74,2.38]:
			caixa(Vector3(3.16*lado,1.35,z),Vector3(.19,2.70,.20),P,.014)
	caixa(Vector3(0,2.93,2.59),Vector3(6.58,5.86,.18),CAL)
	# Teto baixo sobre a sala, pé-direito duplo no vão da escada.
	for i in 6:
		caixa(Vector3(0,2.728,-2.425+i*.169),Vector3(6.56,.056,.166),sorte(TABUAS),.004)
	for x in [-2.07,-.2,1.75]:
		caixa(Vector3(x,2.615,-1.98),Vector3(.132,.172,1.04),RIPA,.011)
	for lado in [-1,1]:
		local(Vector3(lado*1.72,4.92,.45),Basis(Z,-lado*.482))
		for j in 19: caixa(Vector3((j-9)*.233,0,0),Vector3(.232,.105,4.36),sorte(BARRO),.011)
		for z in [-1.81,.15,1.63]:
			caixa(Vector3(0,-.13,z),Vector3(4.44,.18,.154),RIPA,.014)
		volta()
	caixa(Vector3(0,4.12,-1.64),Vector3(6.7,3.65,.13),CAL2)
	caixa(Vector3(0,2.72,-1.527),Vector3(6.7,.20,.18),P,.02)
	for lado in [-1,1]:
		caixa(Vector3(3.38*lado,3.60,.45),Vector3(.2,1.83,4.12),CAL)
		caixa(Vector3(3.20*lado,3.998,.45),Vector3(.24,.23,4.12),P,.02)
		for z in [-1.21,.6,1.93]:
			caixa(Vector3(3.19*lado,3.40,z),Vector3(.143,1.45,.145),P,.012)
	# Alçapão azul e reboco do sótão.
	for j in 11:
		caixa(Vector3(1.84+(j-5)*.136,3.64,2.49),Vector3(.133,1.92,.06),AZ,.012)
	# O avô pendurou búzios e uma pequena estrela de latão na saída.
	for j in 3:
		var p := Vector3(1.63+j*.184,4.18,2.411)
		var d := .28+.107*(j%2)
		tubo(p,p-Y*d,.006,PANO,6)
		for k in 3:
			bola(p-Y*(.06+k*.054),Vector3(.017,.02,.016),OURO if k==1 else PANO)
		if j!=1:
			bola(p-Y*d,Vector3(.041,.062,.032),"ddac76")
		else:
			local(p-Y*d,Basis(Z,.15))
			for k in 5:
				local(O,Basis(Z,TAU*k/5.))
				dupla([-X*.032,Y*.096,Z*.016+X*.032],OURO)
				volta()
			volta()
	for h in [2.91,4.34]: caixa(Vector3(1.84,h,2.44),Vector3(1.49,.12,.068),ANIL,.01)
	for x in [1.052,2.628]:
		caixa(Vector3(x,3.59,2.42),Vector3(.104,1.84,.12),RIPA,.012)
	argola(Vector3(2.42,3.4,2.384),.06,.011,OURO)
	for i in 3:
		viga(Vector3(.21+i*.25,2.7,2.444),Vector3(.21+i*.25,3.60+i*.16,2.444),.075,RIPA)
	for lado in [-1,1]:
		caixa(Vector3(RUA+lado*.727,1.084,-2.49),Vector3(.113,2.17,.304),AZ,.018)
		caixa(Vector3(RUA+lado*.728,.122,-2.446),Vector3(.18,.244,.33),ANIL,.012)
	caixa(Vector3(RUA,2.215,-2.495),Vector3(1.65,.18,.312),AZ,.015)
	caixa(Vector3(RUA,2.31,-2.467),Vector3(1.73,.055,.365),ANIL,.013)
	caixa(Vector3(RUA,.013,-2.59),Vector3(1.375,.026,.29),MEL,.007)

func _folha(folha: Node3D):
	folha.position = Vector3(RUA-.665,.026,-2.535)
	for i in 8:
		caixa(Vector3(.084+i*.166,1.044,0),Vector3(.165,2.085,.087),variar(AZ,.90+rng.randf()*.24),.009)
	for h in [.172,1.91]:
		caixa(Vector3(.667,h,.073),Vector3(1.322,.157,.068),ANIL,.011)
		for j in 8: bola(Vector3(.08+j*.166,h,.111),Vector3(.015,.015,.01),OURO)
	for h in [.32,1.71]:
		caixa(Vector3(.22,h,.061),Vector3(.47,.055,.033),FERRO,.006)
		for j in 4: bola(Vector3(.047+j*.117,h,.08),Vector3.ONE*.013,OURO)
	tubo(Vector3(1.16,1.04,.044),Vector3(1.16,1.04,.069),.066,OURO,12)
	argola(Vector3(1.16,.986,.097),.073,.012,OURO,18)
	tubo(Vector3(1.16,1.04,.063),Vector3(1.16,1.04,.107),.018,FERRO)
	juntar(folha,"Tabuas")

func _janela():
	local(Vector3(VIDRO,.85,-2.5))
	for lado in [-1,1]:
		caixa(Vector3(lado*.78,.665,0),Vector3(.12,1.42,.25),AZ,.014)
		caixa(Vector3(lado*.243,.665,0),Vector3(.035,1.32,.08),MEL,.005)
	for h in [0.,1.33]:
		caixa(Vector3(0,h,0),Vector3(1.63,.105,.27),AZ,.013)
	caixa(Vector3(0,-.04,.051),Vector3(1.842,.094,.37),ANIL,.015)
	caixa(Vector3(0,.70,.02),Vector3(1.468,.04,.063),P,.004)
	tubo(Vector3(-1.,1.465,.205),Vector3(1.,1.465,.205),.023,P)
	for lado in [-1,1]:
		bola(Vector3(lado*1.03,1.465,.205),Vector3.ONE*.048,OURO)
		var ultimo := []
		for j in 17:
			var t := j/16.
			var cinta := exp(-pow((t-.665)/.15,2.))
			var faixa_pano := []
			for k in 21:
				var u := k/20.
				var a := pow(t,.8)
				var largo := lerpf(.54,.18,a)+.087*t-.176*cinta
				var x := .884-(1.-u)*largo+.033*cinta
				var y := 1.44-1.42*t+.032*sin(3.*PI*u+.5)*t
				var z := .185+(.055-.037*cinta)*cos(8.*PI*u)+.05*a
				faixa_pano.append(Vector3(lado*x,y,z))
				if k>0 and j>0:
					dupla([ultimo[k-1],ultimo[k],faixa_pano[k],faixa_pano[k-1]],PANO if j!=15 else "6e9dae")
			ultimo=faixa_pano
		for i in 5:
			local(Vector3(lado*(.36+i*.125),1.454,.205),PI*.5)
			argola(O,.039,.007,OURO)
			volta()
		bola(Vector3(.842*lado,.497,.22),Vector3(.105,.04,.085),OURO)
	vaso(Vector3(.42,.055,.072),.35,"40797a")
	flor(Vector3(.42,.25,.072),.14)
	volta()

func _escada():
	for i in 15:
		var p := Vector3(-2.48+.241*i,.18*(i+1),1.92)
		caixa(p-Y*.045,Vector3(.264,.09,1.09),sorte(TABUAS),.012)
		caixa(p+Vector3(-.09,-.119,0),Vector3(.043,.124,1.05),P,.006)
		if i%2==0:
			torno(p-Z*.49,[0,.048,.155,.044,.23,.061,.41,.026,.67,.031,.74,.052],RIPA)
	for z in [1.39,2.411]:
		viga(Vector3(-2.59,.01,z),Vector3(1.,2.55,z),.14,P,.165,.016)
	viga(Vector3(-2.51,.91,1.43),Vector3(1.,3.52,1.43),.096,MEL,.121,.016)
	for i in 10: caixa(Vector3(1.90,2.656,.98+.16*i),Vector3(1.81,.088,.159),sorte(TABUAS),.008)
	viga(Vector3(1.002,3.519,1.43),Vector3(1.045,3.469,.93),.105,MEL,.12,.012)
	torno(Vector3(1.002,2.68,1.43),[0,.049,.46,.038,.72,.041,.86,.066],P)
	for x in [1.04,2.76]:
		caixa(Vector3(x,1.78,.938),Vector3(.122,3.51,.123),RIPA,.018)
		torno(Vector3(x,3.444,.938),[0,.104,.04,.10,.079,.065,.114,.093,.162,.061,.18,.021],MEL,10)
		caixa(Vector3(x,2.51,1.687),Vector3(.115,.188,1.6),P,.009)
	caixa(Vector3(1.9,2.563,.942),Vector3(1.94,.206,.15),P,.019)
	for h in [2.724,3.461]:
		caixa(Vector3(1.9,h,.93),Vector3(1.82,.072,.10),MEL,.012)
	for x in [1.10,1.922,2.018,2.67]:
		torno(Vector3(x,2.75,.93),[0,.055,.105,.048,.164,.032,.221,.042,.38,.027,.529,.022,.58,.047,.623,.035,.68,.051],P,10)
	caixa(Vector3(2.757,3.462,1.68),Vector3(.097,.084,1.52),MEL,.01)
	for j in 5: torno(Vector3(2.757,2.7,1.16+j*.252),[0,.04,.32,.034,.45,.048,.68,.028,.76,.045],P)

func _paisagem(pai: Node3D):
	# A varanda e as silhuetas ficam atrás das duas aberturas.
	caixa(Vector3(0,-.089,-3.9),Vector3(8,.17,3.2),P)
	for x in [-2.57,2.38]:
		pilar(Vector3(x,0,-3.82),2.72)
	for i in 12:
		var y := rng.randf_range(-.016,.01)
		caixa(Vector3((i-5.5)*.64,y,-4.42),Vector3(.62,.094,1.22),sorte(PISO))
	juntar(pai,"Varanda")
	var tela := MeshInstance3D.new()
	tela.name = "Horizonte"
	var painel := QuadMesh.new()
	painel.size = Vector2(70,36)
	var horizonte := ShaderMaterial.new()
	horizonte.shader = preload("baia.gdshader")
	painel.material = horizonte
	tela.mesh = painel
	tela.position = Vector3(0,0,-16)
	pai.add_child(tela)
