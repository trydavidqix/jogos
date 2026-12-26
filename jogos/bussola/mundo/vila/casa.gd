extends "res://mundo/vila/oficina.gd"
## Fachada de cal azulada, beiral corrido e água-furtada.
func construir(pai:Node3D,p:Vector3) -> Node3D:
	local(p)
	# Patamar, dois espelhos e varanda lateral.
	caixa(Vector3(0,.15,-2.8),Vector3(8.42,.3,6.42),CAL2)
	fundacao(Vector3(0,0,.4),8.43,.36,1)
	for i in [-1,1]:
		local(Vector3(i*4.18,0,-2.8),PI*.5*i)
		fundacao(O,6.4,.36,1)
		volta()
	for i in 2:
		caixa(Vector3(1.55,.09+i*.18,.998-.40*i),Vector3(2,.18,.43),"dabc91",.034)
	for i in 16: caixa(Vector3(-3.59,.334,.21-.397*i),Vector3(1.21,.06,.388),sorte(BARRO),.009)
	# A última fiada azul amarra o batente ao peitoril, acima da pedra.
	for j in [-1,1]:
		var x:float=1.52+j*1.03
		caixa(Vector3(x,.466,.083),Vector3(.133,.229,.14),ANIL,.012)
	for q:Array in [[-.88,3.42],[3.135,1.73]]:
		caixa(Vector3(q[0],1.785,-.12),Vector3(q[1],2.87,.24),CAL)
		caixa(Vector3(q[0],.458,.02),Vector3(q[1],.19,.1),AZ)
	caixa(Vector3(1.55,2.85,-.12),Vector3(1.5,.7,.24),CAL)
	caixa(Vector3(.5,1.77,-5.88),Vector3(7,.94+2,.25),CAL)
	caixa(Vector3(.45,.32,-3.3),Vector3(7.06,.08,5.9),P)
	for lado in [-1,1]:
		local(Vector3(4 if lado==1 else -3,0,-3),PI*.5*lado)
		caixa(Vector3(0,1.78,-.108),Vector3(6,2.86,.24),CAL)
		caixa(Vector3(0,.459,.028),Vector3(6,.19,.09),AZ)
		for j in [-1.46,1.46]: janela(Vector3(j,1.78,.022),AZ,.92)
		volta()
	janela(Vector3(-.72,1.741,.007),AZ)
	local(Vector3(1.55,.36,.065))
	batente(AZ)
	volta()
	for z in [.09,-3,-5.68]: pilar(Vector3(-4,.36,z),2.79)
	for i in [-2.84,3.8]:
		pilar(Vector3(i,.36,-.09),2.79,.215)
		viga(Vector3(i,2.59,.018),Vector3(i,3.16,.52),.14,P,.145,.015)
	for i in range(-4,5):
		viga(Vector3(i,2.87,.035),Vector3(i,3.115,.58),.12,MEL,.13,.01)
	for i in 12: caixa(Vector3(-4.14+i*.745,3.05,-2.8),Vector3(.144,.195,6.88),P,.016)
	for i in 8: caixa(Vector3(-.05,3,-.033-.79*i),Vector3(8.78,.186,.157),P,.014)
	caixa(Vector3(-.05,3.16,-2.8),Vector3(8.9,.18,6.8),ESC)
	telhado(Vector3(-.05,3.245,-2.8),9.2,7.23,2.16,.36,3.34)
	chamine(Vector3(2.85,3.14,-4.4),2.77,.87)
	# Água-furtada: empenas, arco, folhas abertas, peitoril azul.
	local(Vector3(-.72,3.24,.84))
	for i in [-1,1]:
		caixa(Vector3(i*.893,.762,-.58),Vector3(.36,1.391,1.27),CAL)
		local(Vector3(i*.87,.77,.13),.44*i)
		caixa(O,Vector3(.36,1,.078),ANIL,.02)
		for j in 7: caixa(Vector3(0,.122*j-.366,.05),Vector3(.294,.092,.04),AZ)
		volta()
	caixa(Vector3(0,.675,-.12),Vector3(1.58,1.42,.07),"302333")
	arco(Vector3(0,.86,.04),.718,.524,.584,.2,CAL,true)
	arco(Vector3(0,.86,.068),.718,.524,.109,.19,AZ)
	caixa(Vector3(0,1.48,-.02),Vector3(1.84,.151,.108),CAL)
	dupla([Vector3(-1.08,1.414,.035),Vector3(1.08,1.414,.035),Vector3(0,2.028,.035)],CAL)
	caixa(Vector3(0,.09,.13),Vector3(2.19,.18,.4),CAL2,.023)
	balaustres(Vector3(-.77,.215,.258),Vector3(.77,.215,.258),.496,5,AZ)
	for i in [-1,1]:
		var a:=Vector3(1.315*i,1.19,.296)
		var b:=Vector3(0,2.02,.296)
		viga(a,b,.136,ESC,.175,.012)
		dupla([a,b,b-2.37*Z,a-2.37*Z],P)
		for k in 8:
			telha(a+Y*.05-Z*(k*.316),b+Y*.05-Z*(k*.316),.165,sorte(BARRO))
	cumeeira(Vector3(0,2.13,.46),Vector3(0,2.13,-2.05),.142)
	volta()
	rede(Vector3(-4,2.93,.185),Vector3(-2.51,2.92,.17),.61)
	for i in 2: remo(Vector3(-3.62+i*.277,.37,.09),Vector3(-3.28+i*.196,2.16,-.46))
	lampiao(Vector3(-2.04,2.57,.05))
	vaso(Vector3(-2.63,.357,.174),1.09)
	fio([Vector3(-2.73,.8,.046),Vector3(-2.44,1.6,.1),Vector3(-2.72,2.17,.1),Vector3(-2.35,2.92,.207)],.048,P)
	for i in 14:
		flor(Vector3(-2.59+sin(i*.79)*.153,.867+i*.159,.154),.29)
	for i in 6: flor(Vector3(-2.77+i*.16,2.94+sin(i)*.07,.212),.27)
	volta()
	juntar(pai,"Casa")
	local(Vector3(.71,0,0))
	porta(AZ)
	volta()
	var folha:=juntar(pai,"PortaAzul")
	folha.position=p+Vector3(.84,.36,.063)
	return folha
