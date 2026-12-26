extends Node3D
## F6: a porta vermelha, F para abrir, Tab alterna a arrumação só na demonstração.
## Na história, ligar(porto) instala a fechadura. A chave é autorizada pelo roteiro.
signal porta_aberta
signal entrou
signal saiu
signal efeito(nome:StringName)

const Sala=preload("sala.gd")
const Porta=preload("fechadura.gd")
const MARCAS:=[&"achado_menino",&"achado_mico"]
var porto:Node3D
var sala:Sala
var porta:=Porta.new()
var dupla:=preload("dupla.gd").new()
var lente:=preload("camera.gd").new()
var gesto:=preload("gesto.gd").new()
var modo:=&"fora"
var tempo:=0.
var aberta:=false
var com_chave:=false
var marca_atual:=&""
var feitas:={}  # pistas já recolhidas pela história
var ocupada:=false  # enquanto alguém fala, os botões esperam
var _avesso:=false
var _segurava:=false
var _demo:=false
var _clarear:=false
var _pode_abrir:=false

func _ready() -> void:
	Entradas.garantir_acoes()
	if not get_tree().get_first_node_in_group(&"entradas"): add_child(Entradas.new())
	var camada:=CanvasLayer.new()
	camada.layer=14
	add_child(camada)
	camada.add_child(gesto)
	_demo=has_node("Porto")
	if _demo:
		ligar($Porto)
		com_chave=true
		dupla.colocar(dupla.menino,porto.vila.to_global(Vector3(13.974,1.67,1.784)),0.)
		dupla.colocar(dupla.mico,porto.vila.to_global(Vector3(13.282,1.73,1.677)),0.)
		porto.vila.camera.teletransportar()

func ligar(cais:Node3D) -> void:
	if porto: return
	porto=cais
	# Os dois ambientes ficam em posições distintas, incluindo as colisões.
	sala=Sala.new()
	sala.name="Interior"
	sala.position=Vector3(0,2.3,154.)
	sala.hide()
	sala.process_mode=PROCESS_MODE_DISABLED
	add_child(sala)
	dupla.preparar(porto,sala)
	lente.montar(sala)
	porta.montar(self)
	porta.base.global_transform=porto.vila.global_transform*Transform3D(Basis.IDENTITY,Porta.PE)
	for id in MARCAS:
		var marca:=Marker3D.new()
		marca.name=id
		add_child(marca)
		marca.global_position=sala.to_global(Sala.BANCA+Vector3.UP*Sala.ALTURA if id==MARCAS[0] else Sala.PEGADA)
		marca.hide()
	revirada(_avesso)

func _trocar(estado:StringName) -> void:
	modo=estado
	tempo=0.
	_segurava=Input.is_action_pressed(&"agir")
	gesto.mostrar("")

func entrar(cais) -> void:
	if modo not in [&"fora",&"porta"] or cais.vila.dentro: return
	ligar(cais)
	if cais!=porto: return
	_clarear=modo==&"porta"
	porta.animar(0.)
	sala.show()
	sala.sol.show()
	sala.process_mode=PROCESS_MODE_INHERIT
	dupla.entrar()
	_trocar(&"sala")
	if _clarear: gesto.mostrar("",1.)
	_mostrar_marcas()
	lente.seguir(dupla.menino,0.,false)
	entrou.emit()

func revirada(ligada:bool) -> void:
	_avesso=ligada
	if not sala: return
	if modo==&"olhar": afastar()
	sala.revirada(ligada)
	if modo==&"sala":
		# Ao levantar a bancada, não juntar o menino ao tampo nem ao pai.
		for b:CharacterBody3D in [dupla.menino,dupla.mico]:
			var p:=sala.to_local(b.global_position)
			if not ligada and ((absf(p.x-2.18)<1.76 and p.z< -1.7) or p.distance_to(Vector3(-.685,0,-1.23))<.7):
				dupla.colocar(b,sala.to_global(Vector3(.56 if b==dupla.mico else 1.42,.03,-.43)),0.)
		dupla.ferreiro()
	_mostrar_marcas()

func _mostrar_marcas() -> void:
	for i in 2:
		var id:StringName=MARCAS[i]
		get_node(NodePath(id)).visible=_avesso and modo in [&"sala",&"olhar"] and not feitas.has(id)
		sala.pistas[i].visible=not feitas.has(id)

func recolher(id:StringName) -> void:
	feitas[id]=true
	_mostrar_marcas()

func abrir_porta(quem:Node3D) -> void:
	if modo!=&"fora" or not is_instance_valid(quem): return
	if not porto:
		var pai:=quem.get_parent()
		if pai and pai.get_parent() and "vila" in pai.get_parent(): ligar(pai.get_parent())
	if not porto or porto.vila.dentro: return
	if aberta:
		entrar(porto)
		return
	dupla.emprestar()
	dupla.parar()
	dupla.colocar(dupla.menino,porto.vila.to_global(Vector3(14.03,1.621,1.93)),0.)
	dupla.colocar(dupla.mico,porto.vila.to_global(Vector3(13.196,1.634,1.267)),-.964,Companheiro.Estado.SENTADO)
	porta.animar(0.)
	# O visor e o cenário partilham a geometria, sem desenhar uma segunda sala durante o jogo.
	if DisplayServer.get_name()!="headless":
		sala.sol.hide()
		sala.show()
		porta.ver_sala(sala)
	porta.camera.current=true
	porta.enquadrar(0.)
	porta.camera.reset_physics_interpolation()
	_trocar(&"porta")
	efeito.emit(&"chave")

func _abrindo(dt:float) -> void:
	if tempo>.83 and sala.visible: sala.hide()
	porta.animar(tempo)
	porta.enquadrar(tempo)
	if tempo>=1.35 and tempo-dt<1.35: efeito.emit(&"ferrolho")
	if tempo>=1.68 and tempo-dt<1.68: efeito.emit(&"dobradica")
	if tempo>3.1:
		var k:=smoothstep(3.1,4.075,tempo)
		var z:=lerpf(1.93,.336,k)
		var h:=1.622+.18*smoothstep(.0,.24,.944-z)+.18*smoothstep(.0,.24,.556-z)
		dupla.menino.global_position=porto.vila.to_global(Vector3(14.03,h,z))
		dupla.menino.estado=Jogador.Estado.ANDANDO
		dupla.menino.velocidade_plana=1.986
	if tempo>=3.55 and not aberta:
		aberta=true
		porta_aberta.emit()
	if modo!=&"porta": return
	gesto.mostrar("",smoothstep(3.604,4.039,tempo))
	if tempo>=4.04: entrar(porto)

func aproximar(marca:StringName) -> void:
	if modo!=&"sala" or not _avesso or marca not in MARCAS: return
	marca_atual=marca
	var ponto:Vector3=get_node(NodePath(marca)).global_position
	lente.apontar(sala.to_local(ponto),marca==MARCAS[0],sala.to_local(dupla.menino.global_position))
	dupla.parar()
	dupla.mico.olhar_para=ponto
	_trocar(&"olhar")
	efeito.emit(&"achado")

func afastar() -> void:
	if modo!=&"olhar": return
	marca_atual=&""
	dupla.andar()
	_trocar(&"sala")

func sair() -> void:
	if modo==&"fora": return
	if modo==&"porta": aberta=false
	dupla.devolver()
	sala.hide()
	sala.process_mode=PROCESS_MODE_DISABLED
	porta.animar(0.)
	_clarear=false
	marca_atual=&""
	_trocar(&"fora")
	_mostrar_marcas()
	saiu.emit()

func _proxima() -> StringName:
	if _avesso:
		for id in MARCAS:
			if feitas.has(id): continue
			var alvo:Vector3=get_node(NodePath(id)).global_position
			if dupla.menino.global_position.distance_to(alvo)<1.76 or dupla.mico.global_position.distance_to(alvo)<1.12:
				return id
	return &""

func _physics_process(dt:float) -> void:
	var segura:=Input.is_action_pressed(&"agir")
	var acao:=gesto.pedido or (not _segurava and (segura or Input.is_action_just_pressed(&"agir")))
	var voltar:=gesto.voltar
	_segurava=segura
	gesto.pedido=false
	gesto.voltar=false
	if gesto.calado!=ocupada:
		gesto.calado=ocupada
		gesto.queue_redraw()
	if ocupada:
		acao=false
		voltar=false
	if not porto: return
	tempo+=dt
	match modo:
		&"fora":
			_pode_abrir=(com_chave or aberta) and not porto.vila.dentro and dupla.menino.global_position.distance_to(porta.base.global_position)<2.13
			gesto.mostrar(("Entrar" if aberta else "Abrir") if _pode_abrir else "")
			if acao and _pode_abrir: abrir_porta(dupla.menino)
		&"porta":
			if voltar: sair()
			else: _abrindo(dt)
		&"sala":
			var p:=sala.to_local(dupla.menino.global_position)
			var porta_perto:=p.z>1.91 and absf(p.x-Sala.PORTA.x)<1.04
			var marca:=_proxima()
			gesto.mostrar("Sair" if porta_perto else ("Olhar" if marca!=&"" else ""),1.-smoothstep(.0,.47,tempo) if _clarear else 0.)
			if (voltar and not gesto.pelo_b) or (acao and porta_perto):
				sair()
				return
			if acao and marca!=&"": aproximar(marca)
		&"olhar":
			gesto.mostrar("Voltar")
			if acao or voltar: afastar()
	if modo in [&"sala",&"olhar"]:
		dupla.sombras()
		lente.seguir(dupla.menino,dt,modo==&"olhar")

func _unhandled_input(e:InputEvent) -> void:
	if _demo and e is InputEventKey and e.pressed and not e.echo and e.keycode==KEY_TAB:
		revirada(not _avesso)

func _exit_tree() -> void:
	if modo!=&"fora" and is_instance_valid(porto) and porto.is_inside_tree() and not porto.is_queued_for_deletion():
		dupla.devolver()
