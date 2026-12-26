extends RefCounted
## Só se emprestam os atores. A animação, a casa e o passeio da família são os da vila.
var porto:Node3D
var menino:Jogador
var mico:Companheiro
var pai:Morador
var sol:DirectionalLight3D
var _volta:Dictionary
var _aberta:=false
var _sala:Node3D
var _sombras:Array[MeshInstance3D]=[]
var _estava_dentro:=false

func preparar(cais:Node3D,sala:Node3D) -> void:
	porto=cais
	_sala=sala
	menino=cais.vila.menino
	mico=cais.vila.mico
	pai=cais.get_node("Pai")
	sol=cais.vila.find_children("*","DirectionalLight3D",false,false)[0]
	for b in [menino,mico,pai]:
		var escala:=.46 if b==mico else (1.019 if b==pai else .75)
		_sombras.append(sala.sombra(sala,Vector3.ZERO,escala,escala*.73))

func emprestar() -> void:
	if _aberta: return
	_aberta=true
	var cam:Node=porto.vila.camera
	_volta={
		"sol":sol.visible,"camera":cam.is_physics_processing(),"input":cam.is_processing_unhandled_input(),
		"menino":menino.is_physics_processing(),"mico":mico.is_physics_processing(),
		"pai":pai.is_physics_processing(),"origem":pai.global_position,"estado":pai.estado,"olhar":pai.olhar_para,
		"angulo":pai.angulo_frente,"v":pai.velocity,"plana":pai.velocidade_plana,
		"ativa":menino.get_viewport().get_camera_3d(),"referencia":mico.camera
	}
	cam.set_physics_process(false)
	cam.set_process_unhandled_input(false)
	if mico.estado==Companheiro.Estado.NAS_COSTAS: mico._descer_das_costas()
	pai.set_physics_process(false)

func colocar(b:CharacterBody3D,p:Vector3,a:float,estado:int=0) -> void:
	b.global_position=p
	b.velocity=Vector3.ZERO
	b.velocidade_plana=0.
	b.estado=estado
	b.angulo_frente=a
	b.corpo.rotation.y=a
	b.reset_physics_interpolation()
	if b!=menino: b.olhar_para=menino.global_position+Vector3.UP

func parar() -> void:
	for b:CharacterBody3D in [menino,mico]:
		b.set_physics_process(false)
		b.velocity=Vector3.ZERO
		b.velocidade_plana=0.
	menino.estado=Jogador.Estado.PARADO
	if mico.estado==Companheiro.Estado.NAS_COSTAS: mico._descer_das_costas()
	mico.estado=Companheiro.Estado.SENTADO

func andar() -> void:
	menino.set_physics_process(true)
	mico.set_physics_process(true)

func entrar() -> void:
	emprestar()
	_estava_dentro=true
	sol.hide()
	_sala.camera.current=true
	mico.camera=_sala.camera
	colocar(menino,_sala.to_global(Vector3(2.183,.029,1.154)),.257)
	colocar(mico,_sala.to_global(Vector3(1.44,.019,1.516)),.183)
	ferreiro()
	andar()
	sombras()

func ferreiro() -> void:
	if not _estava_dentro: return
	if _sala.fria: devolver_pai()
	else:
		colocar(pai,_sala.to_global(Vector3(-.685,.018,-1.135)),1.02,Morador.Estado.OLHANDO)
		pai.olhar_para=_sala.to_global(Vector3(-1.85,1.12,-.63))

func sombras() -> void:
	for i in 3:
		var b:CharacterBody3D=[menino,mico,pai][i]
		var p:Vector3=_sala.to_local(b.global_position)
		_sombras[i].visible=p.y<.46 and absf(p.z)<3.58
		_sombras[i].position=Vector3(p.x,.011,p.z)
	if not _sala.fria: pai.olhar_para=menino.global_position+Vector3.UP

func devolver_pai() -> void:
	colocar(pai,_volta.origem,_volta.angulo,_volta.estado)
	pai.olhar_para=_volta.olhar
	pai.velocity=_volta.v
	pai.velocidade_plana=_volta.plana

func devolver() -> void:
	if not _aberta: return
	_aberta=false
	_estava_dentro=false
	sol.visible=_volta.sol
	if mico.estado==Companheiro.Estado.NAS_COSTAS: mico._descer_das_costas()
	devolver_pai()
	pai.set_physics_process(_volta.pai)
	var v:Node3D=porto.vila
	colocar(menino,v.to_global(Vector3(14.03,1.645,1.394)),PI)
	colocar(mico,v.to_global(Vector3(14.785,1.655,1.379)),PI)
	menino.set_physics_process(_volta.menino)
	mico.set_physics_process(_volta.mico)
	v.camera.set_physics_process(_volta.camera)
	v.camera.set_process_unhandled_input(_volta.input)
	v.camera.teletransportar()
	if is_instance_valid(_volta.ativa): _volta.ativa.current=true
	else: v.camera.camera.current=true
	mico.camera=_volta.referencia
	_volta.clear()
