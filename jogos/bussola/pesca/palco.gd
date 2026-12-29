extends RefCounted
## Marcas em metros, relativas ao Marker3D pier. Para a água é +Z.
const ALVOS := [Vector3(-.21,0,2.77),Vector3(.79,0,2.51),Vector3(-.95,0,2.72)]
## Sem o avo (no barco) so mudam estes valores; ver palco_barco.gd
var com_avo := true
var lugar_cesto := Vector3(.37,.015,2.96)
var descanso := Vector3(-.535,.035,1.39)
var elenco: Array[CharacterBody3D] = []
var origem: Vector3
var vila: Node3D
var camera: Camera3D
const Vara := preload("vara.gd")
const Gesto := preload("gesto.gd")
const Oficina := preload("res://mundo/vila/oficina.gd")
const Lance := preload("lance.gd")
var varas: Array[Vara] = []
var poses: Array[Gesto] = []
var cesto: Vector3
var captura := MeshInstance3D.new()
var cardume := preload("cardume.gd").new()
var peixe: MeshInstance3D
var mar: Vector3
var olhar: Vector3
var centro_maos: Vector3
var vigor := 0.0
var pronto := false
var _ninguem: Gesto
var cronometro := 0.0
var centro: Vector3
var tempo := 0.0

func ligar(dono: Node3D, jogador: Jogador, lugar: Marker3D) -> void:
	origem = lugar.global_position
	vila = jogador.get_parent()
	elenco = [jogador,vila.get_parent().get_node("AvoPescador"),vila.mico]
	if camera:
		return
	camera = Camera3D.new()
	dono.add_child(camera)
	camera.fov = 46
	camera.near = .035
	cesto = origem + lugar_cesto
	var o := Oficina.new()
	o.cesto(cesto,.262,.315)
	o.tubo(cesto+Vector3.UP*.316,cesto+Vector3.UP*.318,.217,"532c21",18)
	o.local(cesto+Vector3.UP*.325,Basis(Vector3.RIGHT,PI*.5))
	o.argola(Vector3.ZERO,.248,.021,"f9c066",20)
	o.volta()
	o.juntar(dono,"Sambura")
	captura.name = "NoCesto"
	captura.visible = false
	dono.add_child(captura)
	for i in 2:
		var s: Skeleton3D = elenco[i].corpo.esqueleto
		var m := Gesto.new()
		m.adulto = i==1
		m.active = false
		s.add_child(m)
		poses.append(m)
		var v := Vara.new()
		dono.add_child(v)
		v.montar(i==1)
		v.visible = false
		varas.append(v)
	dono.add_child(cardume)
	cardume.montar()
	cardume.visible = false
	peixe = cardume.peixe

func iniciar() -> void:
	if vila.mico.estado == Companheiro.Estado.NAS_COSTAS: vila.mico._descer_das_costas()
	for b in elenco:
		b.set_physics_process(false)
		b.velocity = Vector3.ZERO
		# Quem ainda vem longe aparece no comeco do pier, atras da camera: a pesca nunca fica a espera.
		if b != elenco[0] and (b.global_position-origem-ALVOS[elenco.find(b)]).length() > 9.0:
			b.global_position = Vector3(origem.x+ALVOS[elenco.find(b)].x,origem.y,origem.z-5.8)
			b.reset_physics_interpolation()
	tempo = 0
	pronto = false
	vigor = 0

func chegar(dt: float) -> bool:
	tempo += dt
	var todos := true
	for i in 3:
		var b = elenco[i]
		var alvo: Vector3 = origem + ALVOS[i]
		var delta: Vector3 = alvo - b.global_position
		if b.global_position.z < 5. and absf(b.global_position.x-origem.x)>.64:
			delta = Vector3(origem.x,b.global_position.y,4.14)-b.global_position
		elif b.global_position.z < 6.37:
			delta = Vector3(origem.x,origem.y,6.45)-b.global_position
		var ritmo: float = [2.4,1.63,3.8][i]
		# Primeiro alinhar cada um à sua faixa para não atravessar o cesto ou os postes.
		if delta.z>1.3 and absf(delta.x)>.15:
			delta.z = minf(delta.z,absf(delta.x)*1.38)
		var andar := delta.length() > .02
		if andar:
			todos = false
			b.global_position = b.global_position.move_toward(b.global_position+delta, ritmo*dt)
			if b.global_position.z<=6.45: b.position.y=vila.altura(b.position.x,b.position.z)
		else: b.global_position = alvo
		b.velocidade_plana = ritmo if andar else 0.0
		b.angulo_frente = lerp_angle(b.angulo_frente,atan2(-delta.x,-delta.z) if andar else PI,1-exp(-10*dt))
		b.corpo.rotation.y = b.angulo_frente
		match i:
			0: b.estado = Jogador.Estado.ANDANDO if andar else Jogador.Estado.PARADO
			1: b.estado = Morador.Estado.PASSEANDO if andar else Morador.Estado.PARADO
			2: b.estado = Companheiro.Estado.CORRENDO if andar else Companheiro.Estado.SENTADO
	if todos:
		camera.global_transform = vila.camera.camera.global_transform
		olhar = camera.global_transform * Vector3(0,0,-3.9)
		camera.current = true
		camera.reset_physics_interpolation()
		cronometro = 0.0
		for pose in poses:
			pose.influence = 0.0
			pose.active = true
		for vara in varas: vara.visible = false
		cardume.visible = true
	return todos

func chao_mico() -> float: return origem.y

func agua(p: Vector3) -> Vector3:
	# A malha da enseada interpola as ondas entre amostras de 1600/201 m.
	var passo := 1600.0/201.0
	var a := (p.x+800)/passo
	var b := (p.z+800)/passo
	var x := floorf(a)*passo-800
	var z := floorf(b)*passo-800
	var t := Time.get_ticks_msec()*.001
	p.y = .10*lerpf(sin(x*.25+t*.9),sin((x+passo)*.25+t*.9),a-floorf(a))
	p.y += .07*lerpf(sin(z*.4-t*1.2),sin((z+passo)*.4-t*1.2),b-floorf(b))
	return p

func atualizar(dt: float, l: Lance) -> void:
	tempo += dt
	cronometro += dt
	var t := l.tempo
	var fase := l.fase
	var solavanco := 0.0
	var tras := l.carga if fase == &"carrega" else 0.0
	if fase == &"lanca":
		tras = l.carga*(1.-smoothstep(0,.27,t))
		solavanco = sin(PI*smoothstep(0,.57,t))
	var salto := smoothstep(.0,Lance.SALTO,t) if fase == &"salto" else 0.0
	var exibir := smoothstep(.26,.9,salto) if fase == &"salto" else 0.0
	if fase in [&"mostra",&"cesto"]: exibir = 1.
	var largar := smoothstep(0,.77,t) if fase == &"cesto" else 0.0
	var puxa := (.21+l.tensao*.71+.19*l.puxao if l.puxando else .12+l.puxao*.14) if fase == &"luta" else 0.
	if fase == &"salto": puxa = 1.-exibir
	vigor = lerpf(vigor,puxa,1.-exp(-dt*11))
	var menino := poses[0]
	var avo: Gesto = poses[1] if com_avo else _ninguem
	for pose in poses: pose.influence = smoothstep(0,.32,cronometro)
	menino.recuar = tras
	menino.soltar = solavanco
	menino.mostrar = exibir
	menino.baixar = largar
	menino.puxar = vigor
	menino.acao = minf(1.,vigor*2.7+.3*tras)
	var festa := exibir*(1.-largar)
	avo.puxar = .045+.048*sin(tempo*1.82)+festa*.24
	avo.aceno = festa*(.68+.32*cos(t*8))
	avo.acao = .25+avo.aceno*.56
	elenco[0].corpo.rotation.y = PI+.04+1.09*largar
	if com_avo: elenco[1].corpo.rotation.y = PI+.13-.95*festa-.37*largar
	# O olhar do mico segue a boia. Dois pulinhos quando o peixe chega.
	var mico = elenco[2]
	var q := absf(sin(minf(t*7,2*PI))) if fase==&"mostra" else 0.0
	mico.global_position.y = chao_mico() + .257*q
	mico.estado = Companheiro.Estado.PULANDO if q>0 else Companheiro.Estado.SENTADO
	mico.corpo.rotation.y = lerp_angle(mico.corpo.rotation.y,PI+.093+1.24*exibir,1-exp(-dt*7))
	if not pronto and cronometro > .04: pronto = true
	if not pronto: return
	for vara in varas: vara.visible = true
	var v := varas[0]
	var vg := varas[1] if com_avo else v
	var base := menino.pega
	# Ao mostrar o peixe, a vara repousa nas tábuas ao lado direito.
	var pouso := smoothstep(.05,.54,salto) if fase == &"salto" else exibir
	var apoio := origem + descanso
	var altura := .324+.017*sin(tempo*2.6)+1.39*tras-.38*solavanco+.85*vigor
	var arco := .075+.05*tras+.35*solavanco+1.50*vigor
	menino.eixo_cana = Basis(Vector3.UP,-.092+.077*pouso)*Basis(Vector3.RIGHT,-lerpf(altura,.035,pouso))*Vector3.BACK
	v.inclinar(base.lerp(apoio,pouso), lerpf(altura,.035,pouso),-.092+.077*pouso,lerpf(arco,.019,pouso))
	if com_avo: vg.inclinar(avo.pega,.236+avo.puxar*.49-.37*exibir,.39+.64*exibir,.16+.15*avo.puxar)
	if com_avo: vg.estender(agua(origem+Vector3(2.69,0,8.17)) + Vector3.UP*.05,0,.32)
	mar = origem + Vector3(-.67,0,6.53+l.carga*2.53)
	if fase==&"luta" or fase==&"salto":
		mar.z = lerpf(mar.z,origem.z+4.49,l.progresso)
		mar.x += .54*sin(t*3)*sin(PI*l.progresso)
	mar = agua(mar)
	centro = mar + Vector3.UP*.044
	var pre := v.ponta-Vector3.UP*(1.07+.13*tras)
	if fase in [&"pronto",&"carrega"]:
		centro = pre
	elif fase == &"lanca":
		var u := smoothstep(.055,Lance.TEMPO_AR,t)
		var no_ar := origem+Vector3(-.65,.82,4.7)
		centro = pre.lerp(no_ar,smoothstep(0,.27,t)).lerp(centro,u)+Vector3.UP*5.9*u*(1-u)
	elif fase == &"morde":
		centro.y += -.182+.106*cos(12*t)
	elif fase == &"luta":
		centro.y -= .12*l.puxao
	centro_maos = (menino.pega+menino.apoio)*.5+Vector3.UP*maxf(.069,.033+l.tamanho*.0017)
	peixe.visible = fase in [&"salto",&"mostra",&"cesto"]
	if peixe.visible:
		var a := salto if fase == &"salto" else 1.
		var fim := smoothstep(.32,.94,t) if fase == &"cesto" else 0.
		peixe.position = mar.lerp(centro_maos,a) + Vector3.UP*6.47*a*(1-a)
		peixe.position = peixe.position.lerp(cesto+Vector3.UP*.347,fim)+Vector3.UP*.39*fim*(1-fim)
		peixe.rotation = Vector3(0,-1.23*(1.-smoothstep(.59,.98,a))+.15*largar, .42*(1.-a)*sin(t*5.)+.035*cos(tempo*7))
		if fase==&"salto":
			centro = peixe.position.lerp(mar,smoothstep(.03,.46,salto))
	v.estender(centro,l.tensao if fase==&"luta" else 0.,.04 if fase in [&"luta",&"carrega",&"pronto"] else .17)
	mico.olhar_para = peixe.position if peixe.visible else centro
	if com_avo: elenco[1].olhar_para = mico.olhar_para
	cardume.mexer(dt,l,self,mar)
	_enquadrar(dt,l)

func _enquadrar(dt: float,l: Lance) -> void:
	var longe := l.carga
	var olho := Vector3(-3.74,2.83,-.19)
	var alvo := Vector3(-.08,.56,4.52+longe*.87)
	var zoom := 44.
	if l.fase in [&"pronto",&"carrega",&"lanca"]:
		olho = Vector3(-3.52,2.24,.64)
		alvo = Vector3(-.16,1.05,3.38)
		zoom = 49.
	elif l.fase == &"salto":
		olho = Vector3(-2.52,1.27,4.36)
		alvo = Vector3(-.24,1.017,3.39)
	elif l.fase in [&"mostra",&"cesto"]:
		olho = Vector3(-.32,1.08,5.72)
		alvo = Vector3(.04,.79,2.73)
		zoom = 39.
	var k := 1.-exp(-dt*5.8)
	camera.global_position = camera.global_position.lerp(origem+olho,k)
	olhar = olhar.lerp(origem+alvo,k)
	camera.look_at(olhar)
	camera.fov = lerpf(camera.fov,zoom,k)

func guardar() -> void:
	# Uma só peça visível no topo do cesto, mesmo nas metas de vários peixes.
	captura.mesh = peixe.mesh
	captura.scale = peixe.scale
	captura.position = cesto+Vector3.UP*.347
	captura.rotation = Vector3(.18,.15,-.045)
	captura.visible = true

func encerrar() -> void:
	for b in elenco:
		b.set_physics_process(true)
		b.angulo_frente = b.corpo.rotation.y
	if pronto: elenco[2].global_position.y = chao_mico()
	for pose in poses: pose.active = false
	for vara in varas: vara.visible = false
	peixe.visible = false
	cardume.visible = false
	vila.camera.camera.current = true
