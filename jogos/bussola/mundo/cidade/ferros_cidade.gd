extends "res://mundo/vila/pintor.gd"
## As ferramentas da oficina do pai, com a pintura da cidade. O eixo +Y acompanha o cabo.
const ACO:="56526a"
const FIO:="b3c2c7"
const BRONZE:="c97c37"
const COBRE:="e79d52"
const CABO:="99512c"
func martelo(p:Vector3,a:float,t:=1.,deitado:=false) -> void:
	var rot:=Basis(Y,a)*Basis(X,PI*.5) if deitado else Basis(Z,a)
	local(p,rot.scaled(Vector3.ONE*t))
	torno(O,[0,.037,.04,.043,.19,.035,.43,.031,.489,.048,.604,.04],MEL)
	for j in 4: tubo(Y*(.04+j*.04),Y*(.063+j*.04),.041,CABO)
	caixa(Y*.518,Vector3(.302,.128,.145),ACO,.018)
	caixa(Vector3(.143,.518,0),Vector3(.06,.14,.15),"928994",.011)
	tubo(Vector3(-.14,.518,0),Vector3(-.23,.518,0),.071,FERRO,6,.026)
	tubo(Y*.412,Y*.455,.046,OURO)
	volta()

func tenaz(p:Vector3,a:float,deitada:=false) -> void:
	local(p,Basis(Y,a)*Basis(X,PI*.5) if deitada else Basis(Z,a))
	for i in [-1,1]:
		fio([X*.091*i,Vector3(.072*i,.24,0),Vector3(.008*i,.465,0),Vector3(-.085*i,.578,0),Vector3(-.08*i,.644,0),Vector3(-.041*i,.679,0)],.023,ACO,6)
		tubo(X*.091*i,Vector3(.079*i,.154,0),.033,ESC)
	tubo(Y*.466-Z*.044,Y*.466+Z*.044,.045,FERRO)
	bola(Y*.466+Z*.045,Vector3.ONE*.021,OURO)
	volta()

func ancora(p:Vector3,t:float,inclina:float) -> void:
	local(p,Basis(Z,inclina).scaled(Vector3.ONE*t))
	torno(O,[.02,.079,.113,.101,.21,.062,1.34,.048,1.46,.092],ACO)
	tubo(Y*1.23-X*.47,Y*1.23+X*.47,.055,FERRO)
	for i in [-1,1]:
		bola(Y*1.23+X*.47*i,Vector3.ONE*.069,ACO)
		fio([Y*.108,Vector3(.182*i,.144,.0),Vector3(.359*i,.231,0),Vector3(.529*i,.426,0)],.078,ACO,7)
		tubo(Vector3(.448*i,.361,0),Vector3(.592*i,.651,0),.148,ACO,4,.013)
		tubo(Y*(1.231+.089*i),Y*(1.261+.089*i),.069,BRONZE)
	argola(Y*1.584,.141,.032,ACO,16)
	volta()

func lamina(p:Vector3,curva:float) -> void:
	local(p)
	var a:=Vector3(0,.01,0)
	for i in 7:
		var b:=Vector3(curva*pow(float(i+1)/7.,3.),-.139*(i+1),.0)
		var largura:=.06 if i<6 else 0.
		face([a+X*.06,b+X*largura,b+Z*.026,a+Z*.026],FIO,Z)
		face([a-X*.06,b-X*largura,b+Z*.026,a+Z*.026],"768597",Z)
		a=b
	tubo(-X*.174,X*.174,.034,OURO,8)
	torno(O,[.012,.037,.047,.051,.097,.03,.256,.028,.29,.047],P,8)
	bola(Y*.306,Vector3.ONE*.05,OURO,7)
	for i in 4: tubo(Y*(.084+i*.038),Y*(.099+i*.038),.034,BRONZE)
	fio([X*.148,Y*.074+X*.151,Y*.2+X*.097,Y*.254],.017,OURO)
	volta()

func corrente(p:Vector3,n:int,r:=.082) -> void:
	for i in n:
		local(p-Y*1.45*r*i,Basis(Y,.41+1.53*(i%2)).scaled_local(Vector3(.761,1.,1.)))
		argola(O,r,r*.224,FERRO,10)
		volta()

func bigorna(p:Vector3) -> void:
	local(p,-.133)
	torno(O,[0,.477,.141,.434,.5,.386,.587,.399],CABO,15)
	tubo(Y*.578,Y*.592,.387,MEL,15)
	for i in 15:
		var d:=Vector3(cos(i*TAU/15),0,sin(i*TAU/15))
		tubo(d*.46,d*.379+Y*.578,.026,sorte([MEL,P,ESC]),5)
	tubo(Y*.41,Y*.481,.425,FERRO,15)
	for i in 9: bola(Vector3(cos(i*TAU/9)*.425,.444,sin(i*TAU/9)*.425),Vector3.ONE*.023,COBRE,5)
	caixa(Y*.642,Vector3(.667,.102,.434),FERRO,.022)
	faixa(anel(.293,.183,.687,.03),anel(.155,.12,.868,.02),FERRO)
	faixa(anel(.155,.12,.868,.02),anel(.36,.163,1.016,.02),ACO)
	caixa(Y*1.053,Vector3(.853,.118,.334),ACO,.023)
	caixa(Y*1.118,Vector3(.862,.039,.351),"888395",.013)
	tubo(Vector3(-.414,1.012,0),Vector3(-.94,1.117,0),.127,"797381",10,.009)
	caixa(Vector3(.32,1.139,0),Vector3(.071,.004,.071),FERRO)
	volta()

func fole() -> void:
	# Bico de cobre e seis gomos em couro presos entre as duas placas.
	var a:=Vector3(-1.61,.987,-2.53)
	tubo(a-X*.45,a+X*.114,.061,BRONZE,10,.126)
	for i in 11:
		var b:=Vector3(-.519,.845+i*.075,-2.53)
		var r:=.285 if i%2 else .371
		var c:=ESC if i%2 else "9c4630"
		var j:=a+Vector3(0,(i-5)*.021,0)
		if i in [0,10]:
			c=MEL
			r=.397
		face([j-Z*.091,j+Z*.091,b+Z*r,b-Z*r],c,Y if i>0 else -Y)
		for k in [-1,1]: viga(j+Z*.081*k,b+Z*r*k,.087,c,.093)
		tubo(b-Y*.057,b+Y*.034,r,c,12)
		if i in [0,10]:
			for k in 6: bola(j.lerp(b+Z*r,.28+.124*k)+Z*.054,Vector3.ONE*.022,OURO)
	for j in [-1,1]: viga(Vector3(-.515,.025,-2.53+j*.286),Vector3(-.515,1.06,-2.53+j*.286),.129,P)
	viga(Vector3(-.643,1.514,-2.53),Vector3(.521,1.821,-2.53),.09,CABO,.085,.014)
	tubo(Vector3(.418,1.794,-2.53),Vector3(.61,1.845,-2.53),.066,BRONZE)
