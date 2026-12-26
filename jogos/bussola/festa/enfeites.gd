extends "res://mundo/vila/oficina.gd"
## Cada fio tem flecha própria. As duas faces das bandeiras têm cor de tecido.
const CORES = ["e5543e","ffbd47","29aba6","fff1c8","ed7951","317789"]
const MORANGO="d63243"
const CREME="ffe7b0"
const TOALHA="147985"

func montar(sala) -> void:
	var centro:Vector3=sala.acucar
	sala.sombra(sala.noite,centro+Y*.026,.975,.867)
	var luzes: Array[Vector3]=[]
	for j in 4:
		var z:float=-4.95+j*3.1
		var b:=Vector3(-5.3,3.98,z)
		for i in 23:
			var t:float=(i+1.)/23.
			var a:=b
			b=Vector3(-5.3+10.6*t,3.98-(.82-.17*(j%2))*sin(PI*t),z+.21*sin(TAU*t))
			tubo(a,b,.012,ESC,5)
			var m:=(a+b)*.5
			var base:=m+Vector3(.053*sin(i*3.),-.43,.09*cos(i*7.))
			var c:String=CORES[(i+j*2)%CORES.size()]
			dupla([a.lerp(b,.084),b.lerp(a,.084),base],c)
			dupla([a.lerp(b,.084),base,base+Vector3(.056,.079,.03)],variar(c,.79))
		if j==3: continue
		for k in [-1,1]:
			var p:=Vector3(k*3.06,2.52,z+1.3)
			luzes.append(p)
			tubo(p+Y*.23,p+Y*2.64,.017,P,5)
			for lado in [-1,1]:
				torno(p+Y*(.242*lado),[-.047,.139,.0,.22,.036,.172,.07,.07],ESC,8)
			for i in 8:
				var d:=Vector3(cos(i*PI/4.),0,sin(i*PI/4.))
				fio([p-Y*.2+d*.14,p+d*.212,p+Y*.2+d*.14],.009,ESC)
			tubo(p-Y*.27,p-Y*.423,.022,MORANGO,7,.046)
	juntar(sala.noite,"Bandeirolas",0.,false)
	for p in luzes:
		torno(p,[-.216,.143,0.,.21,.216,.147],"ffb341",8)
		if p.z<1.: sala.lume(p-Y*.168,Color("ffb456"),1.32,4.76,sala.noite)
	juntar(sala.noite,"Lamparinas",0.,false).material_override=sala.emissao
	local(centro)
	mesa(-Y*centro.y,4.53,1.42,centro.y)
	sala.bloco(centro-Y*.39,Vector3(4.53,.78,1.42),sala.noite)
	caixa(Y*.006,Vector3(4.535,.016,1.445),PANO,.005)
	for i in [-1,1]:
		caixa(Vector3(0,-.167,.72*i),Vector3(4.53,.358,.016),PANO)
		for j in 24:
			var p:=Vector3((j-11.5)*.188,-.275,.733*i)
			dupla([p-X*.093,p+X*.093,p-Y*.091],TOALHA)
		for h in [-.05,-.228,-.252]:
			caixa(Vector3(0,h,.73*i),Vector3(4.53,.014,.006),OURO)
	caixa(Y*.018,Vector3(4.584,.008,.598),TOALHA)
	for i in [-1,1]:
		caixa(Vector3(0,.023,.264*i),Vector3(4.591,.005,.024),OURO)
		caixa(Vector3(i*2.286,-.178,0),Vector3(.016,.4,.598),TOALHA)
		for k in 6:
			var p:=Vector3((.61+.56*(k%3))*i,.015,.479*signf(k-2.5))
			torno(p,[0,.131,.034,.18,.041,.171,.025,.121],PANO,18)
			tubo(p+Y*.027,p+Y*.03,.116,CAL2,16)
			for j in 3:
				bola(p+Vector3(.058*cos(j*2.09),.061,.059*sin(j*2.09)),Vector3(.052,.042,.044),sorte([OURO,CREME,MORANGO]),8)
		for k in 2:
			var p:=Vector3(i*(.73+.647*k),.023,0)
			sala.sombra(sala.noite,centro+p,.562,.523)
			torno(p,[0,.171,.074,.235,.082,.231,.061,.215],P,18)
			for n in 12:
				var d:=Vector3(cos(n*.954)*.138,.102+.013*sin(n),sin(n*.954)*.151)
				if n>7: d=d*.55+Y*.143
				bola(p+d,Vector3(.071,.077,.068),sorte(["be3736","fc9238","a4bd45",OURO]) if k==1 else sorte(["df9135","ffa836","eb9e40"]),9)
				if k==1: bola(p+d+Y*.079,Vector3(.052,.012,.029),"548346",6)
				else: bola(p+d+Y*.071,Vector3(.046,.007,.015),CREME,6)
		for lado in [-1,1]:
			local(Vector3(i*2.023,.014,.46*lado),Basis.from_scale(Vector3.ONE*.622))
			var p:=O
			torno(p,[0,.08,.157,.114,.247,.057,.27,.078],TOALHA,12)
			for j in 11:
				var d:=Vector3(cos(j*2.4)*.161,.41+sin(j*3.18)*.09,sin(j*2.4)*.16)
				tubo(p+Y*.16,p+d,.007,"477541",4)
				bola(p+d*.846,Vector3(.073,.046,.069),"65a443",6)
				var corola:=sorte([MORANGO,"ff7b76",CREME,OURO])
				for k in 5: bola(p+d+Vector3(.039*cos(k*TAU/5.),.029*sin(k*TAU/5.),.0),Vector3(.035,.035,.038),corola,6)
				bola(p+d+Z*.032,Vector3(.021,.021,.02),OURO,6)
			volta()
		var base:=Vector3(i*2.08,.025,0)
		torno(base,[0,.083,.05,.123,.208,.138,.237,.071,.302,.093],MEL,12)
		argola(base+Y*.15+X*.128,.081,.017,OURO)
	local(-Z*.102,Basis.from_scale(Vector3(.92,.762,.92)))
	_bolo()
	volta()
	banqueta(Vector3(0,-centro.y,-.961),.352)
	sala.bloco(Vector3(0,.176,-.741),Vector3(.49,.352,.49),sala.noite)
	volta()
	juntar(sala.noite,"MesaDeFesta")
	for i in 7:
		var p:=centro+_cima(i)*Vector3(.92,.762,.92)+Y*.111-Z*.102
		torno(p,[0,.008,.015,.024,.044,.017,.087,.001],"ffd254",8)
	sala.labaredas=juntar(sala.noite,"SeteLuzes",0.,false)
	sala.labaredas.material_override=sala.emissao
	sala.velas=sala.lume(centro+Y*.72,Color("ffb457"),1.15,1.68,sala.noite)
	_petalas(sala)
	_sopro(sala)

func _cima(i:int) -> Vector3:
	return Vector3(cos(TAU*i/7)*.134,.445,sin(TAU*i/7)*.134)

func _bolo() -> void:
	torno(O,[.022,.31,.043,.382,.063,.382,.071,.372],AZ,32)
	torno(O,[.068,.339,.097,.34,.23,.34,.268,.317],"c36c2e",32)
	torno(O,[.14,.344,.168,.346],CREME,32)
	torno(O,[.214,.343,.26,.346,.285,.323],CREME,32)
	torno(O,[.277,.234,.403,.227],"e8a147",30)
	torno(O,[.315,.235,.338,.235],MORANGO,30)
	torno(O,[.395,.235,.43,.229,.448,.209],CREME,30)
	for i in 24:
		var u:=i*TAU/24
		var d:=Vector3(cos(u),0,sin(u))
		bola(Y*.223+d*.328,Vector3(.028,.039+.027*sin(u*7.),.028),CREME,8)
		bola(Y*.293+d*.286,Vector3(.037,.038,.037),MORANGO if i%2 else PANO,8)
		bola(Y*.404+d*.218,Vector3(.028,.035,.028),CREME)
	for i in 7:
		var p:=_cima(i)
		tubo(p,p+Y*.146,.018,CORES[i%6],9)
		for j in 3: tubo(p+Y*(.024+j*.04),p+Y*(.036+j*.04),.019,PANO,9)
		tubo(p+Y*.148,p+Y*.172,.003,ESC,5)

func _petalas(sala) -> void:
	var poses:Array[Transform3D]=[]
	for j in 6:
		local(O,TAU*j/6)
		dupla([O,Vector3(.031,.01,.025),Vector3(.019,.017,.066),Vector3(-.03,.009,.031)],"fff4e2")
		volta()
	var m:=MultiMesh.new()
	m.transform_format=MultiMesh.TRANSFORM_3D
	m.use_colors=true
	m.instance_count=144
	m.mesh=malha()
	sala.confete=MultiMeshInstance3D.new()
	sala.confete.multimesh=m
	sala.confete.visible=false
	sala.confete.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for i in m.instance_count:
		m.set_instance_color(i,cor(CORES[i%6]))
	sala.noite.add_child(sala.confete)


func _sopro(sala) -> void:
	for i in 3:
		var curva:=[]
		for j in 10:
			var t:=j/9.
			curva.append(Vector3((i-1)*(.012+.048*t),.013*sin(t*4.-i)+.018*i-.092*t,.29*t))
		fio(curva,.0035,"fff9d6",5)
	sala.sopro=juntar(sala.noite,"Sopro",0.,false)
	sala.sopro.hide()
