extends Node3D
## Cena de prova com Porto como filho ou componente chamado pela história.
signal prato_pronto
signal velas_apagadas
signal festa_acabou
signal efeito(nome:StringName)

const Sala=preload("sala.gd")
const Casa=preload("carpintaria.gd")
const Prato=preload("prato.gd")
const GESTOS:=["panela","mexer","farinha"]
const DURACOES:=[1.78,2.38,1.67]
var sala: Sala
var palco:=preload("palco.gd").new()
var lente:=preload("camera.gd").new()
var convite:=preload("convite.gd").new()
var prato: Prato
var modo:="fora"
var tempo:=0.
var peixe_da_vez:StringName=&"pescada"
var gesto:=0
var movimento:=-1.
var sopro:=-1.
var pronto:=false
var apagou:=false
var _segurava:=false
var porto:Node3D  ## quem oferece a porta da taverna; vazio = a historia chama entrar()
var _demonstracao:=false

func _ready() -> void:
	Entradas.garantir_acoes()
	if not get_tree().get_first_node_in_group(&"entradas"): add_child(Entradas.new())
	var camada:=CanvasLayer.new()
	camada.layer=14
	add_child(camada)
	camada.add_child(convite)
	convite.festa=self
	_demonstracao=has_node("Porto")
	if _demonstracao:
		porto=$Porto
		entrar(porto)

func entrar(cais) -> void:
	if modo!="fora" or cais.vila.dentro: return
	if not sala:
		sala=Sala.new()
		sala.name="Interior"
		sala.position=Vector3(0,2.3,154.)
		add_child(sala)
		prato=preload("prato.tscn").instantiate()
		sala.add_child(prato)
		prato.position=Casa.FOGAO
		sala.sombra(prato,Vector3(-.204,0,.029),.344,.337)
		sala.sombra(prato,Vector3(.037,0,-.189),.26,.257)
		sala.sombra(prato,Vector3(.121,0,.098),.582,.436).rotation.y=.36
		palco.montar(cais,sala)
		lente.montar(sala)
	sala.show()
	sala.process_mode=Node.PROCESS_MODE_INHERIT
	palco.entrar()
	prato.visible=pronto
	prato.position=Casa.FOGAO
	prato.animar(3,1.)
	lente.obstrucao=0.
	lente.seguir(palco.menino,0.)
	_trocar("sala")
	efeito.emit(&"porta")

func _trocar(novo:String) -> void:
	modo=novo
	tempo=0.
	_segurava=Input.is_action_pressed(&"agir")
	convite.queue_redraw()

func cozinhar(peixe:StringName) -> void:
	if modo!="sala" or sala.acesa: return
	peixe_da_vez=peixe
	prato.escolher(peixe)
	prato.position=Casa.FOGAO
	prato.show()
	pronto=false
	gesto=0
	movimento=-1.
	palco.cozinhar()
	prato.animar(gesto,0.)
	lente.cozinhar(0,0.)
	_trocar("cozinha")

func comemorar() -> void:
	if modo not in ["sala","prato"]: return
	apagou=false
	sopro=-1.
	sala.festa(true)
	palco.celebrar()
	prato.visible=pronto
	prato.position=Vector3(.0,.815,.709)
	prato.scale=Vector3.ONE*.66
	lente.aniversario(0.,-1.)
	_trocar("velas")
	efeito.emit(&"parabens")

func festa(ligada:bool) -> void:
	if not sala or modo!="sala" or sala.acesa==ligada: return
	sala.festa(ligada)
	if ligada:
		palco.celebrar()
		palco.andar(Vector3(0,.01,2.49))
	else:
		palco.dia()
		prato.position=Casa.FOGAO
		prato.scale=Vector3.ONE
	lente.seguir(palco.menino,0.)

func em_festa() -> bool:
	return modo in ["velas","palmas"]

func _apagar() -> void:
	if apagou: return
	apagou=true
	sala.soprar(0.)
	efeito.emit(&"sopro")
	velas_apagadas.emit()

func _concluir() -> void:
	if not em_festa(): return
	_apagar()
	if not em_festa(): return
	palco.menino.rotation.x=0.
	sala.confete.hide()
	sala.vento(-1.)
	palco.andar(Vector3(0,.03,2.69))
	lente.seguir(palco.menino,0.)
	_trocar("sala")
	efeito.emit(&"fim")
	festa_acabou.emit()

func sair() -> void:
	if modo=="fora": return
	if em_festa(): _concluir()
	if modo=="fora": return
	palco.devolver()
	prato.scale=Vector3.ONE
	sala.hide()
	sala.process_mode=Node.PROCESS_MODE_DISABLED
	_trocar("fora")
	efeito.emit(&"porta")

func _no_fogao() -> bool:
	var p:=sala.to_local(palco.menino.global_position)
	return p.z< -2.52 and p.x>1.16 and p.x<4.6

func _na_saida() -> bool:
	var p:=sala.to_local(palco.menino.global_position)
	return absf(p.x)<1.32 and p.z>4.95

func _na_entrada() -> bool:
	return porto!=null and not porto.vila.dentro and porto.vila.menino.global_position.distance_to(porto.vila.get_node("taverna").global_position)<2.43

func pista() -> String:
	match modo:
		"fora": return "entrar" if _na_entrada() else ""
		"sala":
			if _na_saida(): return "sair"
			if not sala.acesa and _no_fogao(): return "mesa" if pronto else "cozinhar"
		"cozinha": return GESTOS[gesto] if movimento<0. and tempo>=2.1 else ""
		"prato": return "servir" if tempo>1.56 else "pronto"
		"velas": return "velas" if tempo>=7. and sopro<0. else ""
	return ""

func _physics_process(dt:float) -> void:
	var segura:=Input.is_action_pressed(&"agir")
	var fazer:=convite.pedido or (not _segurava and (segura or Input.is_action_just_pressed(&"agir")))
	var pular:=convite.salto
	_segurava=segura
	convite.pedido=false
	convite.salto=false
	tempo+=dt
	convite.queue_redraw()
	match modo:
		"fora":
			if fazer and _na_entrada(): entrar(porto)
			return
		"sala":
			if pular or (fazer and _na_saida()): sair()
			elif fazer and not sala.acesa and _no_fogao():
				if pronto: comemorar()
				else: cozinhar(peixe_da_vez)
			else: lente.seguir(palco.menino,dt)
		"cozinha","prato":
			if pular:
				prato.visible=pronto
				palco.avo_no_fogao()
				palco.andar(Vector3(2.84,.01,-3.69))
				lente.seguir(palco.menino,0.)
				_trocar("sala")
			elif modo=="cozinha":
				_gesto(dt,fazer)
			elif fazer and tempo>1.56: comemorar()
		"velas","palmas":
			_aniversario(dt,fazer,pular)
	if modo!="fora": palco.animar(sala.relogio,em_festa(),sopro)

func _gesto(dt:float,fazer:bool) -> void:
	var ate:=smoothstep(.75,1.,movimento/DURACOES[gesto])
	lente.cozinhar(gesto,tempo,ate)
	if movimento<0.:
		if fazer and tempo>=2.1:
			movimento=0.
			efeito.emit(GESTOS[gesto])
		return
	movimento+=dt
	var u:=movimento/float(DURACOES[gesto])
	prato.animar(gesto,u)
	if u<1.: return
	gesto+=1
	movimento=-1.
	prato.animar(gesto,0.)
	if gesto<3: return
	lente.cozinhar(3,2.1)
	pronto=true
	_trocar("prato")
	efeito.emit(&"prato")
	prato_pronto.emit()

func _aniversario(dt:float,fazer:bool,pular:bool) -> void:
	if pular:
		_concluir()
		return
	if modo=="velas":
		if fazer and tempo>=7. and sopro<0.: sopro=0.
		if sopro>=0.:
			sopro+=dt
			if sopro>=.56:
				_trocar("palmas")
				_apagar()
				if modo!="palmas": return
	else:
		sopro+=dt
		sala.soprar(sopro-.56)
		if tempo>=22.:
			_concluir()
			return
	sala.vento(sopro)
	lente.aniversario(minf(tempo,7.) if modo=="velas" else 7.+sopro,sopro)
