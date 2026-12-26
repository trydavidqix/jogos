extends "res://mundo/vila/oficina.gd"
## Desenho por seções. A unidade local é o comprimento do peixe.
const PALETAS := [
	["455576","88afc6","e9b64e","eadbcc","eda638","ffdf79"],
	["374129","afab38","f9b031","fff1b9","dc5925","f2a646"],
	["464437","a08b36","513934","caa678","372d2f","866a3f"],
	["604944","dfa454","95abb6","ffebbf","be8159","ffc974"],
	["152052","2f568d","23416d","6480a6","304686","71efff"]]
const PERFIS := [
	[.009,.057,.101,.136,.146,.14,.12,.083,.045,.042],
	[.014,.077,.135,.17,.176,.162,.13,.087,.055,.05],
	[.013,.105,.17,.211,.225,.21,.168,.104,.054,.047],
	[.008,.052,.095,.117,.13,.118,.099,.071,.044,.04],
	[.019,.113,.177,.23,.248,.232,.183,.107,.049,.043]]
var especie: int
var pal: Array
var pele: Array
var perfil: Array


func criar(id: int) -> ArrayMesh:
	especie = id
	pal = PALETAS[id]
	perfil = PERFIS[id]
	pele = pal.map(func(p): return cor(p))

	_corpo()
	_nadadeiras()
	for lado in [-1,1]:
		_rosto(lado)
		_detalhes(lado)
	var m := ShaderMaterial.new()
	m.shader = preload("escamas.gdshader")
	m.set_shader_parameter("luar", id==4)
	mat = m
	return malha()

func altura(u: float) -> float:
	var f := clampf(u*10.4,0.,8.99)
	var i := floori(f)
	return cubic_interpolate(perfil[i],perfil[i+1],perfil[maxi(0,i-1)],perfil[mini(9,i+2)],f-i)

func centro(u: float) -> float:
	return .009*sin(PI*u*2.) - .033*(1.-smoothstep(.0,.21,u)) + .014*smoothstep(.55,.82,u)

func largura(u: float) -> float:
	return altura(u)*(.73-.26*smoothstep(.09,.49,u))*(1.-.44*smoothstep(.63,.78,u))

func pele_em(u: float,h: float,lado: float) -> Vector3:
	return Vector3(u-.5,centro(u)+altura(u)*h,lado*(.002+largura(u)*sqrt(maxf(.0,1.-h*h))))

func tom(u: float,h: float) -> Color:
	var base: Color = pele[2].lerp(pele[1],smoothstep(-.17,.47,h))
	base = base.lerp(pele[0],smoothstep(.44,1,h))
	base = base.lerp(pele[3], 1.-smoothstep(-.96,-.41 if especie!=2 else -.73,h))
	if especie==0 and h>-.15 and h<.37:
		base = base.lerp(Color(.92,.97,1.),.53*(1.-smoothstep(.075,.27,absf(h-.094))))
	if especie==1:
		for i in 3:
			var d := absf(u-(.378+.147*i)+.025*h)
			var risco := 1.-smoothstep(.012,.036+.014*h,d)
			base=base.lerp(pele[0]*.63,risco*smoothstep(-.65+i*.12,-.36+i*.1,h))
	if u < .255:
		base = base.lerp(pele[1],.26)
	return base

func _corpo() -> void:
	const N := 36
	for i in 87:
		var u := .01*i
		for j in N:
			var a := TAU*j/N
			var h := cos(a)
			var p := Vector3(u-.5,centro(u)+h*altura(u),largura(u)*sin(a))
			var frente := Vector3(.003,centro(u+.003)+h*altura(u+.003)-p.y,largura(u+.003)*sin(a)-p.z)
			var normal := Vector3(0,-altura(u)*sin(a),largura(u)*h).cross(frente).normalized()
			v.append(p)
			ns.append(normal)
			col.append(tom(u,h))
			if i==86: continue
			var k := i*N+j
			var b := i*N+(j+1)%N
			ix.append_array(PackedInt32Array([k,k+N,b,b,k+N,b+N]))
	# Fecha o pedúnculo e os lábios.
	for j in 36:
		ix.append_array(PackedInt32Array([86*36+j,86*36+(j+1)%36,86*36]))
	bola(Vector3(-.498,-.024,0), Vector3(.009,altura(0),.009),pal[1])

func _raio(a: Vector3,b: Vector3,c: Vector3,d: Vector3,tom_base: Color) -> void:
	dupla([a,b,c],tom_base)
	dupla([a,c,d],tom_base)

func leque(raiz1: Vector3, raiz2: Vector3, borda: Array, tom_base: Color, brilho: Color) -> void:
	for i in range(1,borda.size()):
		var f := float(i-1)/(borda.size()-1)
		var a := raiz1.lerp(raiz2,f)
		var b := raiz1.lerp(raiz2,float(i)/(borda.size()-1))
		var p:Vector3 = borda[i-1]
		var q:Vector3 = borda[i]
		var meio := a.lerp(p,.45)+Vector3(-.013,.003,0)
		var outro := b.lerp(q,.45)+Vector3(-.013,.003,0)
		_raio(a,b,outro,meio,tom_base.lerp(brilho,.13))
		_raio(meio,outro,q,p,tom_base.lerp(brilho,.32 if i%2 else .49))
		tubo(a,meio,.0026,tom_base*.76,4,.0018)
		tubo(meio,p,.0018,tom_base*.71,4,.0008)
		tubo(p,q,.0016,tom_base*.58,4)

func dorsal(a:float,b:float,pico:float,h:float,baixo:=false,espinhos:=false) -> void:
	var lado := -1 if baixo else 1
	var pontas := []
	for i in 13:
		var u:=i/12.
		var x:=lerpf(a,b,u)+u*.035+(pico-.5)*sin(PI*u)*.066
		var elev := minf(u/pico,(1-u)/(1-pico))
		var y:=altura(x)*.94 + h*pow(maxf(elev,0),.72)
		if espinhos and i%2: y+=.013
		if especie==4 and not baixo: x += .061*elev*elev
		pontas.append(Vector3(x-.5,centro(x)+lado*y,0))
	leque(pele_em(a,.74*lado,0),pele_em(b,.61*lado,0),pontas,pele[4],pele[5])

func _nadadeiras() -> void:
	var h:float = [.132,.146,.183,.17,.239][especie]
	var cauda := []
	for i in 21:
		var k := (i-10)*.1
		var recorte:float = [.028,-.02,-.067,-.117,-.115][especie]
		var r := .5 - maxf(.0,recorte)*pow(absf(k),2.)-.012*pow(absf(k),16.)+minf(0,recorte)*(1.-pow(absf(k),.66))
		cauda.append(Vector3(r,.015+h*k,0))
	leque(Vector3(.292,-.028,0),Vector3(.302,.046,0),cauda,pele[4],pele[5])
	match especie:
		0,1:
			dorsal(.29,.51,.39,.09,false,true)
			dorsal(.50,.728,.56,.052)
		2,3:
			dorsal(.365,.595,.764,.114)
			dorsal(.623,.737,.76,.024)
		4:
			dorsal(.216,.73,.71,.228,false,true)
	dorsal(.54,.724,.69,.167 if especie==4 else .076,true)
	dorsal(.36,.462,.81,.132 if especie==4 else .076,true)

func _rosto(lado: int) -> void:
	var olho := pele_em(.113,.225,lado)
	var r := .035 if especie==4 else .026
	var iris := "69f9ff" if especie==4 else "f9be51"
	for f in [[1.14,-.003,"362837"],[1.,.002,iris],[.72,.009,"121827"]]:
		var p := olho + Z*lado*float(f[1])
		local(p,Basis(X,PI*.5*lado))
		torno(O,[-.008,r*f[0]*.91,.001,r*f[0],.005,r*f[0]*.87],f[2],24)
		volta()
	bola(olho+Vector3(-r*.21,r*.33,lado*.0185),Vector3.ONE*r*.184,"ffffff")
	var labio := []
	var guelra := []
	for i in 13:
		var u := i/12.
		labio.append(pele_em(.107*u, -.27-.19*sin(PI*u),lado))
		guelra.append(pele_em(.19+.067*sin(u*PI),.64-1.42*u,lado))
	fio(labio,.0038,"402937",5)
	fio(guelra,.0035,pal[0],5)
	for i in guelra.size(): guelra[i]+=Vector3(-.007,-.002,lado*.003)
	fio(guelra,.0027,pal[5],4)
	if especie==3:
		for j in 2:
			var fio_barba:=[]
			for i in 15:
				var u:=i/14.
				fio_barba.append(pele_em(.04,-.37,lado)+Vector3((.08+j*.24)*u,-.117*u-.05*sin(PI*u)+j*.01,lado*(.027+.097*j)*sqrt(u)))
			for i in 14: tubo(fio_barba[i],fio_barba[i+1],.0042-.00026*i,"a76f3f",5)

func _detalhes(lado:int) -> void:
	var margem:=[]
	for i in 11:
		var u:=i/10.
		margem.append(pele_em(.285,-.13,lado)+Vector3(.157-.075*u,-.027+.047*cos(PI*u),lado*(.019+.013*sin(PI*u))))
	leque(pele_em(.275,-.07,lado),pele_em(.28,-.38,lado),margem,pele[4],pele[5])
	if especie==1:
		var marca:=pele_em(.825,.087,lado)
		bola(marca,Vector3(.031,.035,.008),"ffde67",16)
		bola(marca+Z*.005*lado,Vector3(.022,.026,.008),"241b25",16)
	if especie==4:
		for centro_estrela: Vector2 in [Vector2(.32,.54),Vector2(.573,.1)]:
			var contorno := []
			for i in 17:
				var a := TAU*i/16
				var r := .014 if i%2 else (.061 if i%4==0 else .039)
				contorno.append(pele_em(centro_estrela.x+r*cos(a),centro_estrela.y+r*sin(a)*4.7,lado))
			fio(contorno,.0033,"78ffff",5)
			bola(pele_em(centro_estrela.x,centro_estrela.y,lado),Vector3.ONE*.012,"beffff")
		for i in 2:
			var risco := []
			for j in 37:
				var t:=j*.02778
				var a:=t*TAU*1.14
				risco.append(pele_em(.318+.23*i+(.108-.094*t)*cos(a),-.56+sin(a)*(.316-.265*t),lado))
			fio(risco,.0034,"62f8ff",5)
	else:
		for i in 21:
			var u := .257+i*.016
			if especie==1 and tom(u,.5).r<.18: continue
			var b := pele_em(u,.59+.043*sin(i*2),lado)
			bola(b,Vector3(.004,.004,.002),pele[1].lerp(Color.WHITE,.21),6)
