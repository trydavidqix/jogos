extends RefCounted
## Organiza o elenco já existente sem substituir esqueletos, modelos ou animações.
const Figurante=preload("figurante.gd")
const VISITAS := [
	Vector3(-1.45,0,-.95),Vector3(-2.45,0,-1.1),Vector3(-3.337,0,-.35),
	Vector3(2.467,0,-1.144),Vector3(3.105,0,-.36),Vector3(3.47,0,.546)]
const CLIENTES:=[Vector3(-3.55,0,-5.24),Vector3(-2.23,0,1.37),Vector3(2.37,0,.125)]
## So os avos: o papai nao aparece na festa e a mamae so chega depois
const FAMILIA := {"AvoCozinheira":Vector3(.848,0,-.89),"AvoPescador":Vector3(1.727,0,-.931)}
var porto:Node3D
var sala:Node3D
var menino:Jogador
var mico:Companheiro
var avo:Morador
var povo:Array[Figurante]=[]
var origens:Dictionary={}
var sol:DirectionalLight3D
var havia_sol:=true
var sombra_menino:MeshInstance3D
var sombra_avo:MeshInstance3D


func montar(p:Node3D,s:Node3D) -> void:
	porto=p
	sala=s
	menino=porto.vila.menino
	mico=porto.vila.mico
	avo=porto.get_node("AvoCozinheira")
	sol=porto.vila.get_child(0)
	sombra_menino=sala.sombra(sala,Vector3.ZERO,.71,.505)
	sombra_avo=sala.sombra(sala,Vector3.ZERO,.89,.655)
	for p_familia:Vector3 in FAMILIA.values(): sala.sombra(sala.noite,p_familia,.92,.717)
	for i in 6:
		var pessoa:=Figurante.new()
		sala.add_child(pessoa.criar(i))
		povo.append(pessoa)
		sala.sombra(pessoa.corpo,Vector3.ZERO,.75,.49)
		sala.bloco(VISITAS[i]+Vector3.UP*.718,Vector3(.48,1.436,.48),sala.noite)
	for q:Vector3 in CLIENTES: sala.bloco(q+Vector3.UP*.8,Vector3(.48,1.6,.48),sala.dia)

func _levar(b:CharacterBody3D,p:Vector3,a:float,estado:int=0) -> void:
	b.set_physics_process(false)
	b.global_position=sala.to_global(p)
	b.velocity=Vector3.ZERO
	b.velocidade_plana=0.
	b.estado=estado
	b.angulo_frente=a
	b.corpo.rotation.y=a
	b.reset_physics_interpolation()
	if b!=menino: b.olhar_para=menino.global_position+Vector3.UP

func entrar() -> void:
	havia_sol=sol.visible
	sol.hide()
	porto.vila.camera.set_physics_process(false)
	porto.vila.camera.set_process_unhandled_input(false)
	if mico.estado==Companheiro.Estado.NAS_COSTAS: mico._descer_das_costas()
	for b:Morador in porto.moradores:
		origens[b]=[b.global_position,b.angulo_frente,b.estado,b.olhar_para,b.velocity,b.velocidade_plana,b.is_physics_processing()]
		b.set_physics_process(false)
	sala.camera.current=true
	mico.camera=sala.camera
	sala.festa(false)
	dia()

func dia() -> void:
	for b:Morador in porto.moradores:
		b.global_position=origens[b][0]
		b.corpo.rotation.y=origens[b][1]
		b.estado=Morador.Estado.PARADO
		b.reset_physics_interpolation()
	_clientes(false)
	avo_no_fogao()
	andar(Vector3(0,.023,3.54))

func _clientes(festas:bool) -> void:
	for i in 6:
		var o:=povo[i].corpo
		o.visible=festas or i>2
		if not o.visible: continue
		o.position=VISITAS[i] if festas else CLIENTES[i-3]
		o.rotation.y=atan2(-o.position.x,1.896-o.position.z) if festas else [.36,1.07,-1.2][i-3]
		o.reset_physics_interpolation()

func avo_no_fogao() -> void:
	_levar(avo,Vector3(1.948,.009,-4.454),-2.37,Morador.Estado.OLHANDO)

func andar(p:Vector3) -> void:
	_levar(menino,p,0.)
	_levar(mico,p+Vector3(.61,.015,.24),0.)
	menino.set_physics_process(true)
	mico.set_physics_process(true)

func cozinhar() -> void:
	_levar(menino,Vector3(3.88,.006,-4.46),.56)
	_levar(mico,Vector3(4.09,.908,-5.394),1.22,Companheiro.Estado.SENTADO)
	_levar(avo,Vector3(2.283,.009,-4.511),-.66,Morador.Estado.OLHANDO)
	avo.olhar_para=sala.to_global(Vector3(3.2,1.1,-5.57))
	mico.olhar_para=avo.olhar_para

func celebrar() -> void:
	_clientes(true)
	_levar(menino,Vector3(0,.353,-.741),PI)
	_levar(mico,Vector3(-.63,.8,-.157),-1.93,Companheiro.Estado.SENTADO)
	mico.olhar_para=sala.to_global(sala.acucar+Vector3.UP*.63)
	for nome:String in FAMILIA:
		var p:Vector3=FAMILIA[nome]
		var b:Morador=porto.get_node(nome)
		_levar(b,p,atan2(p.x,-2.16),Morador.Estado.OLHANDO)
		b.olhar_para=mico.olhar_para

func animar(t:float,festas:bool,sopro:float) -> void:
	sombra_menino.position=sala.to_local(menino.global_position)*Vector3(1.,0.,1.)+Vector3.UP*.006
	sombra_avo.position=sala.to_local(avo.global_position)*Vector3(1.,0.,1.)+Vector3.UP*.006
	sombra_avo.visible=not sala.acesa
	for f in povo:
		if f.corpo.visible: f.mover(t,festas)
	if not festas: return
	var k:=smoothstep(.0,.48,sopro)*(1.-smoothstep(.68,1.54,sopro))
	menino.rotation.x=k*.256
	mico.olhar_para=menino.global_position+Vector3.UP*1.04
	for i in FAMILIA.size():
		var b:Morador=porto.get_node(FAMILIA.keys()[i])
		b.corpo.rotation.y=b.angulo_frente+sin(t*3.2+i*.9)*.072
		var saudar:bool=fposmod(t+i*1.57,6.69)<1.53 and (sopro<0. or sopro>1.3)
		b.estado=Morador.Estado.ACENANDO if saudar else Morador.Estado.OLHANDO

func devolver() -> void:
	sol.visible=havia_sol
	menino.rotation.x=0.
	for b:Morador in porto.moradores:
		var antes:Array=origens[b]
		b.global_position=antes[0]
		b.angulo_frente=antes[1]
		b.corpo.rotation.y=b.angulo_frente
		b.estado=antes[2]
		b.olhar_para=antes[3]
		b.velocity=antes[4]
		b.velocidade_plana=antes[5]
		b.set_physics_process(antes[6])
		b.reset_physics_interpolation()
	origens.clear()
	var v:Node3D=porto.vila
	# Saída pelo arco do meio, além da posição de espera da cozinheira.
	andar(sala.to_local(v.to_global(Vector3(0,1.66,1.23))))
	menino.angulo_frente=PI
	menino.corpo.rotation.y=PI
	v.camera.set_physics_process(true)
	v.camera.set_process_unhandled_input(true)
	v.camera._guinada=0.
	v.camera._inclinacao=-.16
	v.camera.teletransportar()
	v.camera.camera.current=true
	mico.camera=v.camera.camera
