extends "res://mundo/vila/oficina.gd"
## Um só molde. Em coordenadas locais a frente é +Z.
const ROUPAS := [
	# Pele, cabelo, blusa, calça/saia, faixa
	["d68954","21181e","d9533a","e9cb8b","ffd88a"],
	["945033","321d23","37b9bb","f7ae35","ffd36b"],
	["edb078","713820","ffeac0","83512d","256b6b"],
	["ad6443","48252a","548592","593f4c","cf7051"],
	["ce8058","321d24","fff0cc","af4438","2c7084"],
	["e5a165","74423a","e8bf7b","485670","653339"]]
var id:int
var pele:String
var cabelo:String
var camisa:String
var calca:String
var faixa_cor:String
var corpo:=Node3D.new()
var busto:=Node3D.new()
var bracos:Array[MeshInstance3D]=[]
var maos:Array[MeshInstance3D]=[]
var triangulos:=0
var alto:float

func criar(n:int) -> Node3D:
	id=n
	var cores_roupa:Array=ROUPAS[id]
	pele=cores_roupa[0]
	cabelo=cores_roupa[1]
	camisa=cores_roupa[2]
	calca=cores_roupa[3]
	faixa_cor=cores_roupa[4]
	alto=1. if n<3 else 1.22
	corpo.name="Amigo"+str(n+1) if n<3 else "Cliente"+str(n-2)
	corpo.scale=Vector3.ONE*[.99,1.,1.056,1.08,1.04,1.13][n]
	corpo.add_child(busto)
	busto.position.y=.56*alto
	for s in [-1,1]:
		local(X*.082*s,Basis.from_scale(Vector3(1.,alto,1.)))
		bola(Y*.028+Z*.038,Vector3(.059,.026,.097),ESC,8)
		bola(Y*.051+Z*.038,Vector3(.052,.031,.087),pele,8)
		tubo(Y*.054,Y*.105,.05,P)
		tubo(Vector3(-.052,.057,.091),Vector3(.052,.057,.091),.024,P,7)
		tubo(Y*.082,Y*.312,.041,pele,8,.057)
		torno(O,[.233,.053,.27,.077,.405,.071,.491,.073],calca,8)
		tubo(Y*.234,Y*.265,.069,variar(calca,.79))
		volta()
	if id in [1,4]:
		torno(O,[.31*alto,.226,.38*alto,.219,.605*alto,.157],calca,14)
		tubo(Y*.365*alto,Y*.381*alto,.219,variar(calca,.81),14,.214)
	_parte(corpo,"Passos")
	local(O,Basis.from_scale(Vector3(1.,alto,.736)))
	torno(O,[-.064,.18,.034,.15,.217,.164,.277,.157,.316,.085],camisa,12)
	tubo(Y*.034,Y*.075,.157,faixa_cor,14)
	tubo(Y*.311,Y*.394,.069,pele,10)
	torno(O,[.301,.102,.318,.106,.322,.081],variar(camisa,.66),14)
	if id in [2,3,5]:
		for s in [-1,1]:
			bola(Vector3(.105*s,.18,.082),Vector3(.072,.157,.075),faixa_cor,9)
			tubo(Vector3(.12*s,.269,.121),Vector3(0,.202,.163),.013,OURO,7)
		bola(Vector3(0,.22,.156),Vector3(.027,.037,.021),faixa_cor)
	elif id==0:
		tubo(Vector3(.056,.067,.141),Vector3(.112,-.093,.138),.019,faixa_cor)
		bola(Vector3(.057,.062,.141),Vector3(.031,.024,.022),faixa_cor)
	volta()
	local(Y*(.492*alto),Basis.from_scale(Vector3.ONE*(1. if id<3 else .97)))
	_cabeca()
	volta()
	_parte(busto,"RostoECamisa")
	for s in [-1,1]:
		torno(O,[-.17,.046,-.131,.062,-.01,.066,.026,.042],camisa,8)
		tubo(-Y*.155,-Y*.124,.063,variar(camisa,.66))
		tubo(-Y*.181,-Y*.158,.042,pele)
		bracos.append(_parte(busto,"Manga"))
		tubo(Y*.012,-Y*.136,.043,pele,8,.028)
		bola(-Y*.157,Vector3(.028,.052,.04),pele,7)
		bola(Vector3(-s*.018,-.143,.031),Vector3(.019,.028,.016),pele,6)
		maos.append(_parte(busto,"Mao"))
	mover(0.,false)
	return corpo

func _parte(pai:Node3D,nome:String) -> MeshInstance3D:
	triangulos+=ix.size()/3
	return juntar(pai,nome)

func _cabeca() -> void:
	# Bochechas cheias. As normais radiais suavizam apenas a pele.
	var ini:=v.size()
	local(O,Basis.from_scale(Vector3(1.,1.,.945)))
	torno(O,[-.153,.044,-.111,.118,-.056,.158,.01,.163,.085,.155,.135,.12,.166,.054],pele,16)
	volta()
	for k in range(ini,v.size()):
		ns[k]=(v[k]-origem.origin).normalized()
	bola(Vector3(0,-.045,.148),Vector3(.023,.017,.016),variar(pele,1.09),7)
	for s in [-1,1]:
		bola(X*.155*s-Y*.024,Vector3(.032,.046,.026),pele)
		local(Vector3(.062*s,-.013,.139),s*.36)
		bola(O,Vector3(.036,.024,.011),"fff6da",9)
		bola(Z*.007,Vector3(.021,.024,.01),"693021",8)
		bola(Z*.014,Vector3(.016,.017,.006),"21182a",7)
		bola(Vector3(-.006,.009,.021),Vector3.ONE*.0056,"ffffff",5)
		fio([Vector3(-.034,.009,.004),Vector3(0,.024,.006),Vector3(.034,.009,.004)],.004,cabelo)
		fio([Vector3(-.033,.046,-.005),Vector3(0,.054,.001),Vector3(.033,.043,-.004)],.006,cabelo)
		volta()
	fio([Vector3(-.044,-.073,.132),Vector3(-.02,-.087,.133),Vector3(.02,-.087,.133),Vector3(.044,-.073,.132)],.0055,"81362c")
	if id in [1,3]: bola(Vector3(0,-.081,.136),Vector3(.033,.008,.004),PANO)
	bola(Vector3(0,.103,-.015),Vector3(.18,.099,.176),cabelo,12)
	bola(Vector3(0,.017,-.089),Vector3(.169,.146,.119),cabelo,10)
	if id==0:
		for i in 12:
			var a:=.92+4.44*i/11.
			bola(Vector3(.161*sin(a),-.022,.152*cos(a)),Vector3(.049,.163,.049),cabelo,7)
		for i in 9:
			var u:float=(i-4)*.029
			bola(Vector3(u,.114,.137-u*u*3.),Vector3(.033,.053+.007*cos(i),.031),cabelo,6)
	elif id==1:
		for s in [-1,1]:
			var q:Vector3=Vector3(s*.159,.138,-.038)
			bola(q,Vector3.ONE*.072,faixa_cor,7)
			tubo(q,q+Vector3(.055*s,-.076,.042),.012,faixa_cor,6,.026)
			for k in 9:
				var p:Vector3=q+Vector3(.072*s+.057*sin(k*2.39),.045+.063*cos(k*2.39),.044*cos(k*4.))
				bola(p,Vector3.ONE*.056,variar(cabelo,1.+.2*sin(k)),6)
			for k in 4:
				bola(Vector3(s*(.154+.007*sin(k*4.)),.068-k*.028,.084),Vector3(.021,.032,.024),cabelo,5)
	elif id==4:
		bola(Vector3(.0,.145,-.113),Vector3(.108,.113,.108),cabelo)
		tubo(Y*.081,Y*.102,.183,calca,13)
		bola(Vector3(-.133,.095,.105),Vector3(.045,.037,.036),OURO)
		for s in [-1,1]:
			bola(Vector3(.176*s,-.056,.018),Vector3(.012,.026,.016),OURO)
	else:
		for i in 14:
			var a:=i*TAU/14
			local(Vector3(.137*sin(a),.065+.008*sin(i*8.) if id==3 else .105+.034*sin(i*7.7),.119*cos(a)),Basis(Z,.25+.54*cos(i*.49)))
			bola(O,Vector3(.045,.051 if id==3 else .091,.057),variar(cabelo,.94+.15*sin(i)),7)
			volta()
		if id==3:
			torno(O,[.121,.263,.141,.263,.143,.201,.241,.17,.26,.115],"dfaa64",18)
			tubo(Y*.147,Y*.184,.207,"a44838",16,.198)
		if id==3 or id==5:
			bola(Vector3(0,-.132,.071),Vector3(.118,.054,.059),cabelo)
			for s in [-1,1]: bola(Vector3(.069*s,-.075,.113),Vector3(.059,.026,.029),cabelo)

func mover(t:float,palmas:bool) -> void:
	var fase:=t*2.72+id*1.52
	busto.rotation.z=sin(fase)*(.074 if palmas else .033)
	busto.scale.y=1.+sin(fase*1.1)*.019
	var toque:=pow(absf(sin(t*6.37+.15*id)),1.6)
	var aceno:=not palmas and fposmod(t+id*1.6,7.)<2.1
	for j in 2:
		var s:=2*j-1
		var b:=bracos[j]
		var m:=maos[j]
		b.position=Vector3(.155*s,.26*alto,.004)
		var cot:=Vector3(.201*s,.103*alto,.041)
		var mao:=cot+Vector3(.027*s,-.156,.009)
		if palmas:
			cot=Vector3(.163*s,.146*alto,.133)
			mao=Vector3((.033+.09*toque)*s,.217*alto,.228+.062*toque)
		elif aceno and j==0:
			cot=Vector3(.3*s,.316*alto,.025)
			mao=cot+Vector3(.064*sin(t*12.),.157,.036)
		m.position=cot
		b.basis=_segmento(cot-b.position,.178)
		m.basis=_segmento(mao-cot,.159)

func _segmento(d:Vector3,comprimento:float) -> Basis:
	return Basis(Quaternion(-Y,d.normalized()))*Basis.from_scale(Vector3(1,d.length()/comprimento,1))
