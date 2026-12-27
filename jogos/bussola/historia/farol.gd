extends Node3D
## A ilha do farol: o barco abandonado, o rasto, a torre e o Medalhao das Criaturas.
## Sem pressa e sem derrota: quem cai volta ao ultimo apoio.
signal achou_marca
signal entrou_farol
signal achou_medalhao
signal dormiram
const Pecas := preload("res://historia/pecas_farol.gd")
const Obra := preload("res://mundo/farol/obra_farol.gd")
const LONGE := Vector3(-38, 60, 760)   ## onde o interior fica, fora da vista
const CASCO := Vector3(-4.6, .12, 12.9)  ## na prainha, com a escada virada para terra
const DOCA := Vector2(5.5, 10.6)
const SOB := {&"bracoD": Vector3(-.28, -.25, .95), &"antebracoD": Vector3(-.12, .12, 1)}
var historia: Node3D
var mar: Node3D
var vila: Node3D
var tela: Legenda
var ilha: Node3D
var dupla := Dupla.new()
var festa := self  ## o convite le daqui
var convite := preload("res://festa/convite.gd").new()
var pecas := Pecas.new()
var navio: Node3D
var torre: Node3D
var rasto: Node3D
var medalhao: Node3D
var lanterna: Node3D
var modo := "espera"  ## espera, navio, rasto, torre, sobe, sai, barco, fim
var vistas := {}
var apoio := Vector3.ZERO  ## ultimo sitio firme do mico la em cima
var _plano := Camera3D.new()
var _falando := false
var _segurava := true
var _braco: PoseAlvo
var _luz: OmniLight3D


func _ready() -> void:
	vila = historia.vila; tela = historia.tela; process_physics_priority = 6
	var camada := CanvasLayer.new(); camada.layer = 14; add_child(camada); camada.add_child(convite); convite.festa = self
	for q: Array in [["brasao", "Olhar a vela"], ["manchas", "Olhar o chão"], ["arca", "Abrir a arca"], ["porta", "Abrir"], ["cima", "Olhar para cima"], ["nicho", "Mexer na pedra"], ["fora", "Sair"], ["dormir", "Descansar"]]: convite.palavras[q[0]] = q[1]
	_plano.fov = 48.0; add_child(_plano)
	var l := OmniLight3D.new(); l.light_color = Color("ffd9a0"); l.light_energy = .55; l.omni_range = 4.0; l.position = Vector3(-.5, .4, 0); _plano.add_child(l); _luz = l; l.hide()


## Ecra escuro ou nao: junta tudo e poe os dois no atracadouro
func comecar() -> void:
	_falando = true; ilha = mar.farol; await tela.escurece(1.0, .8).finished
	mar.modo = "espera"; mar.rumo.process_mode = Node.PROCESS_MODE_DISABLED
	for c: Node in mar.rumo.get_children(): if c is CanvasLayer or c is CanvasItem or c is Node3D: c.hide()
	mar.barco.desembarcar(); mar.barco.set_physics_process(false); mar.barco.global_transform = Transform3D(Basis(Vector3.UP, 0.0), _ilha(Vector3(8.1, -.05, 14.2)))
	mar._agua.set_shader_parameter("amarra", Vector2(mar.barco.position.x, mar.barco.position.z)); mar._agua.set_shader_parameter("giro_amarra", PI * .5)
	for pose: PoseAlvo in mar._poses: pose.queue_free()
	mar._poses.clear(); vila.mico.collision_layer = vila.mico.camada_companheiro; vila.mico.collision_mask = vila.mico.mascara_mundo; vila.mico.set_physics_process(true)
	mar.camera.set_physics_process(false); mar.camera.set_process_unhandled_input(false)
	navio = load("res://mundo/farol/barco_partido.gd").new(); navio.position = CASCO; navio.rotation.y = PI; ilha.add_child(navio)
	_grava_marcas()
	add_child(dupla); dupla.preparar(vila.menino, vila.mico, vila.camera); dupla.trocou.connect(func(_q: StringName) -> void: objetivo())
	_poe(vila.menino, _ilha(Vector3(5.2, 1.21, 13.4)), 0.0); _poe(vila.mico, _ilha(Vector3(6.1, 1.21, 13.0)), 0.0); _acende()
	vila.camera._guinada = 0.0; vila.camera._inclinacao = -.2; vila.camera.teletransportar(); vila.camera.camera.current = true; vila.mico.camera = vila.camera.camera
	dupla.ativa = true; modo = "navio"; await get_tree().create_timer(.4).timeout; tela.escurece(0.0, 1.0)
	_mostra(_ilha(Vector3(2.4, 4.0, 18.5)), navio.global_position + Vector3.UP * 1.6); _conversa(true)
	await _fala("Mico", "Um barco quebrado... Será que tem alguém?", 3.0); _solta_camera(); _conversa(false)


func _ilha(p: Vector3) -> Vector3: return ilha.global_transform * p


var _suporte_lanterna: Node3D

func _acende() -> void:
	lanterna = load("res://navegar/lanterna.gd").new(); lanterna.alcance_luz = 7.5; add_child(lanterna)
	if lanterna._suporte_mesh: lanterna._suporte_mesh.hide()
	_suporte_lanterna = OssosBussola.suporte(_corpo(vila.menino).esqueleto,"D")
	_braco = PoseAlvo.new(); _braco.alvo = SOB; _braco.objeto = "lanterna"; _braco.peso = .85; _corpo(vila.menino).esqueleto.add_child(_braco)


func _corpo(q: Node) -> ModeloPersonagem: return q.find_children("*", "ModeloPersonagem", true, false)[0]


func _process(_dt: float) -> void:
	if _luz: _luz.visible = _plano.current and modo in ["navio", "sobe"]
	if lanterna == null: return
	if is_instance_valid(_suporte_lanterna) and _braco.peso>0.:
		lanterna.global_position = _suporte_lanterna.global_position - Vector3.UP*.004
		lanterna.global_basis = _corpo(vila.menino).esqueleto.global_basis.orthonormalized()
	lanterna.visible = vila.menino.visible and modo != "fim"


func _grava_marcas() -> void:
	var casco: Transform3D = (navio.get_node("CascoPivo") as Node3D).transform; var arca := Transform3D(Basis(Vector3.UP, .34), Vector3(-1.65, load("res://mundo/farol/obra_barco_partido.gd").CONVES_Y, -.22))
	var m := pecas.marca(); m.name = "MarcaDoPai"; navio.add_child(m)
	m.transform = casco * arca * Transform3D(Basis(Vector3.UP, .05), Vector3(-.04, .392, .17)) * Transform3D(Basis(Vector3.UP, 0).scaled(Vector3.ONE * .046), Vector3(-.08, .0195, 0))


func objetivo() -> void:
	if _falando: tela.objetivo(""); return
	var troca := Entradas.rotulo("LB") if convite.meio == Entradas.rotulo("X") else "Q"
	match modo:
		"navio": tela.objetivo("Investigue o barco quebrado: %d de 3" % vistas.size())
		"rasto": tela.objetivo("Siga o rastro até o farol")
		"torre": tela.objetivo("Procure pistas no farol")
		"sobe": tela.objetivo("Aperte %s para ser o Caju" % troca if dupla.atual() == &"menino" else "Suba até o brilho, lá no alto")
		"sai": tela.objetivo("Volte para fora")
		"barco": tela.objetivo("Volte para o barco do vovô")
		_: tela.objetivo("")


func em_festa() -> bool: return false


func _quem() -> CharacterBody3D: return vila.mico if dupla.atual() == &"mico" else vila.menino


func _marca(de: Node3D, nome: String) -> Vector3: return (de.get_node(nome) as Node3D).global_position


func _longe(a: Vector3, b: Vector3) -> float: return Vector2(a.x - b.x, a.z - b.z).length()


func pista() -> String:
	if _falando or dupla._voando: return ""
	var p: Vector3 = _quem().global_position; var eu := dupla.atual() == &"menino"
	match modo:
		"navio":
			var melhor := ""; var perto := 1.7
			for c: String in ["arca", "manchas", "brasao"]:
				if vistas.has(c): continue
				var d := _longe(p, _marca(navio, c)) - (.5 if c == "brasao" else 0.0)
				if d < perto and (c == "brasao" or p.y > navio.global_position.y + .5): perto = d; melhor = c
			return melhor
		"rasto": if _longe(p, _marca(ilha, "porta")) < 1.8 and absf(p.y - _marca(ilha, "porta").y) < 1.8: return "porta"
		"torre": if eu and _longe(p, _marca(torre, "olhar_cima")) < 2.2: return "cima"
		"sobe": if not eu and _longe(p, _marca(torre, "nicho")) < 1.7 and p.y > _marca(torre, "pouso").y - .4: return "nicho"
		"sai": if _longe(p, _marca(torre, "saida")) < 1.7: return "fora"
		"barco": if eu and _longe(p, _ilha(Vector3(DOCA.x, 0, 12.6))) < 2.0: return "dormir"
	return ""


func _physics_process(_dt: float) -> void:
	var segura := Input.is_action_pressed(&"agir"); var fazer: bool = convite.pedido or (segura and not _segurava); _segurava = segura; convite.pedido = false; convite.salto = false
	convite.queue_redraw()
	if modo in ["espera", "fim"] or _falando: return
	if modo == "sobe": _ampara()
	var id := pista()
	if not fazer or id == "": return
	match id:
		"brasao", "manchas", "arca": _investiga(id)
		"porta": _entra()
		"cima": _olha_cima()
		"nicho": _pega()
		"fora": _sai()
		"dormir": _dorme()


## Cada viga alcancada fica guardada; cair nao obriga a comecar de novo
func _ampara() -> void:
	var m: Companheiro = vila.mico; var chao := torre.global_position.y
	if dupla.atual() != &"mico": return
	if m.is_on_floor() and m.global_position.y > chao + 5.6 and m.global_position.y > apoio.y - .6: apoio = m.global_position
	elif apoio != Vector3.ZERO and m.global_position.y < apoio.y - 2.6: _devolve()


func _devolve() -> void:
	_conversa(true); await tela.escurece(1.0, .25).finished
	_poe(vila.mico, apoio + Vector3.UP * .08, vila.mico.angulo_frente); vila.camera.teletransportar(); tela.escurece(0.0, .35)
	await _fala("Mico", ["Ops! Quase. De novo!", "Agora vai!", "Tô firme!"].pick_random(), 1.3); _conversa(false)


## --- o barco abandonado ---
func _investiga(c: String) -> void:
	vistas[c] = true; _conversa(true); var m := _marca(navio, c)
	match c:
		"brasao":
			_mostra(m + Vector3(-1.1, .7, 3.0), m); await _fala("Você", "Este desenho... É o brasão do livro!", 3.0); await _fala("Mico", "Então eles passaram por aqui.", 2.6)
		"manchas":
			_mostra(m + Vector3(.7, 1.5, -.9), m); await _fala("Mico", "Isso é... óleo de lanterna?", 2.6); await _fala("Você", "Derrubaram uma lanterna. Teve briga aqui!", 2.8)
		"arca":
			_mostra(m + Vector3(-.3, .95, 1.05), m + Vector3(0, -.1, 0)); await _fala("Você", "Espadas... e um machado de ferreiro.", 2.8)
			var marca := navio.get_node("MarcaDoPai") as Node3D; _mostra(marca.global_position + Vector3(-.03, .28, .17), marca.global_position, 1.1, 34.0)
			await get_tree().create_timer(.9).timeout; await _fala("Você", "Eu conheço esta marca. O martelo e a onda.", 3.2); achou_marca.emit(); await _fala("Você", "Foi o papai que fez!", 2.6)
			_mostra(m + Vector3(-.3, .95, 1.05), m + Vector3(0, -.1, 0), .7); _guarda_armas(); await _fala("Mico", "Guarda na mochila. A gente devolve para ele.", 3.2)
	if vistas.size() == 3:
		modo = "rasto"; _faz_rasto(); _mostra(_ilha(Vector3(-1.4, 3.2, 14.0)), _ilha(Vector3(2.6, 1.0, 8.6)), 1.2); await _fala("Mico", "Olha! Tem mais no chão. Vai para o farol!", 3.2); await _fala("Você", "Fica perto de mim.", 2.0)
	_solta_camera(); _conversa(false)


func _guarda_armas() -> void:
	var armas := navio.find_child("Armas", true, false) as Node3D; var marca := navio.get_node("MarcaDoPai") as Node3D
	marca.hide()
	if armas: armas.hide()


func _faz_rasto() -> void:
	var pontos := [Vector2(-5.6, 11.2), Vector2(-3.0, 10.7), Vector2(1.0, 10.2), Vector2(4.9, 9.2)]
	for p: Vector3 in Obra.CAMINHO_PONTOS.slice(1, 7): pontos.append(Vector2(p.x, p.z))
	rasto = pecas.rasto(pontos, _chao); ilha.add_child(rasto)


## Altura verdadeira do que se pisa, medida com um raio
func _chao(q: Vector2) -> float:
	var de := _ilha(Vector3(q.x, 14, q.y)); var r := get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(de, de + Vector3.DOWN * 20.0, 1))
	return Obra.relevo_ilha(q.x, q.y) if r.is_empty() else ilha.to_local(r.position).y


## --- o farol ---
func _entra() -> void:
	_conversa(true); await _fala("Você", "Está aberta... Tem alguém aí?", 2.6); await tela.escurece(1.0, .6).finished
	if torre == null: torre = load("res://mundo/farol/interior_farol.gd").new(); torre.position = LONGE; add_child(torre); await get_tree().physics_frame
	dupla.set_physics_process(true); dupla.ativa = false; ilha.hide(); vila.exterior.hide()
	_poe(vila.menino, _marca(torre, "entrada") + Vector3(0, .05, -.4), PI); _poe(vila.mico, _marca(torre, "entrada") + Vector3(.9, .05, -.2), PI)
	vila.camera._guinada = 0.0; vila.camera._inclinacao = -.12; vila.camera.teletransportar(); apoio = Vector3.ZERO
	modo = "torre"; entrou_farol.emit(); tela.escurece(0.0, .9); await _fala("Mico", "Que silêncio...", 2.0); await _fala("Você", "Só tem poeira. Faz tempo que ninguém mora aqui.", 3.2); dupla.ativa = true; _conversa(false)


func _olha_cima() -> void:
	_conversa(true); var n := _marca(torre, "nicho"); _mostra(torre.global_position + Vector3(-.8, 1.7, 2.2), n, 1.6, 55.0)
	await _fala("Mico", "Lá em cima! Alguma coisa brilhou!", 2.8); _mostra(torre.global_position + Vector3(-1.4, 7.6, 1.6), n, 1.8, 40.0); await _fala("Você", "A escada está quebrada. Eu não passo.", 2.8); await _fala("Mico", "Mas eu passo!", 1.8)
	modo = "sobe"; _solta_camera(); _conversa(false)


func _pega() -> void:
	_conversa(true); var n := _marca(torre, "nicho"); var dentro := (torre.global_position + Vector3(0, n.y - torre.global_position.y, 0) - n).normalized()
	_mostra(n + dentro * 1.7 + Vector3(.5, .45, 0), n, .8); await get_tree().create_timer(.7).timeout; torre.abrir_nicho(); await get_tree().create_timer(1.0).timeout; await _fala("Mico", "Achei! É bem redondo.", 2.4)
	await tela.escurece(1.0, .5).finished
	dupla.set_physics_process(true); dupla.ativa = false
	_poe(vila.menino, torre.global_position + Vector3(.4, .05, 1.9), 0.0); _poe(vila.mico, torre.global_position + Vector3(1.15, .05, 2.05), -.4); vila.mico.set_physics_process(false); vila.menino.set_physics_process(false)
	var peito: Vector3 = vila.menino.global_position + Vector3(0, .98, 0)
	medalhao = pecas.medalhao(); add_child(medalhao); medalhao.scale = Vector3.ONE * .085; medalhao.global_position = peito + Vector3(.02, -.13, .34); medalhao.rotation = Vector3(-.5, .1, 0)
	var maos := PoseAlvo.new(); maos.alvo = {&"bracoE": Vector3(.25, -.6, .75), &"antebracoE": Vector3(-.35, .45, .8), &"bracoD": Vector3(-.25, -.6, .75), &"antebracoD": Vector3(.35, .45, .8)}; maos.peso = 1.0; maos.segurar(medalhao,.085); maos.cabeca = Vector3(.3, 0, 0); _corpo(vila.menino).esqueleto.add_child(maos); _braco.peso = 0.0; lanterna.top_level = true
	var luz := OmniLight3D.new(); luz.light_color = Color("ffd58a"); luz.light_energy = .7; luz.omni_range = 2.4; medalhao.add_child(luz); luz.position = Vector3(0, 4, 9)
	_mostra(peito + Vector3(.75, .35, 1.75), peito + Vector3(.12, .12, .1), 0.0, 40.0); tela.escurece(0.0, .7)
	await _fala("Você", "Um medalhão... Tem bichos desenhados.", 3.0); _mostra(peito + Vector3(.12, .34, 1.0), peito + Vector3(.02, -.03, .3), 1.4, 28.0); await get_tree().create_timer(1.8).timeout
	await _fala("Mico", "Para que serve?", 2.0); await _fala("Você", "Não sei. Mas vou guardar.", 2.6); achou_medalhao.emit()
	await tela.escurece(1.0, .4).finished; medalhao.hide(); maos.queue_free(); _braco.peso = .85; vila.menino.set_physics_process(true); vila.mico.set_physics_process(true)
	vila.camera._guinada = PI; vila.camera.teletransportar(); _solta_camera(); dupla.ativa = true; modo = "sai"; tela.escurece(0.0, .6); await _fala("Mico", "Estou com sono...", 2.0); _conversa(false)


func _sai() -> void:
	_conversa(true); await tela.escurece(1.0, .5).finished
	dupla.set_physics_process(true); dupla.ativa = false; ilha.show(); vila.exterior.show(); torre.hide(); torre.process_mode = Node.PROCESS_MODE_DISABLED
	var porta := _marca(ilha, "porta"); var fora := (ilha.global_basis * Vector3(0, 0, 1)); var p := porta + fora * 1.0
	_poe(vila.menino, p, PI); _poe(vila.mico, p + Vector3(.7, 0, 0), PI); vila.camera._guinada = 0.0; vila.camera.teletransportar()
	modo = "barco"; dupla.ativa = true; tela.escurece(0.0, .7); _conversa(false)


## --- a noite no barco ---
func _dorme() -> void:
	_conversa(true); await _fala("Você", "Amanhã a gente continua.", 2.2); await tela.escurece(1.0, .8).finished
	dupla.set_physics_process(true); dupla.ativa = false; modo = "fim"; var b: Node3D = mar.barco
	for q: CharacterBody3D in [vila.menino, vila.mico]: q.set_physics_process(false); q.collision_layer = 0; q.velocity = Vector3.ZERO
	_braco.peso = 0.0; var eu: bool = true
	for q: CharacterBody3D in [vila.menino, vila.mico]:
		var a := q.get_node_or_null("Animador"); if a: a.process_mode = Node.PROCESS_MODE_DISABLED
		_corpo(q).rotation = Vector3.ZERO
		q.global_transform = b.global_transform * Transform3D(Basis(Vector3.UP, 0) * Basis(Vector3.RIGHT, PI * .5), Vector3(.24, .8, .16) if eu else Vector3(-.33, .8, .78)); eu = false; q.reset_physics_interpolation()
	var cama := pecas.cama(); b.add_child(cama); cama.position = Vector3(0, .72, .9); lanterna.hide(); mar.rumo.lanterna.show()
	_mostra(b.global_transform * Vector3(-1.55, 1.95, 2.45), b.global_transform * Vector3(.0, .82, 1.0), 0.0, 46.0); tela.escurece(0.0, 1.6)
	await get_tree().create_timer(2.6).timeout; await _fala("Você", "Boa noite, Caju.", 2.4); await _fala("Mico", "Boa noite. A gente vai achar ele.", 3.0)
	for q: CharacterBody3D in [vila.menino, vila.mico]: if _corpo(q).cara: _corpo(q).cara.expressao(&"piscar", .5)
	await get_tree().create_timer(1.6).timeout
	_mostra(b.global_transform * Vector3(-3.5, 3.4, -10.5), _ilha(Obra.TORRE_POS + Vector3(2, 6, 2)), 5.0, 58.0); await get_tree().create_timer(5.4).timeout
	await tela.escurece(1.0, 1.6).finished; dormiram.emit()


## --- ajudas ---
func _mostra(de: Vector3, para: Vector3, t := 1.0, campo := 48.0) -> void:
	var fim := Transform3D(Basis.IDENTITY, de).looking_at(para); var agora := get_viewport().get_camera_3d()
	if t <= 0.0 or agora == null: _plano.global_transform = fim; _plano.fov = campo; _plano.reset_physics_interpolation(); _plano.current = true; return
	if agora != _plano: _plano.global_transform = agora.global_transform; _plano.fov = agora.fov
	_plano.current = true; var w := _plano.create_tween().set_parallel().set_trans(Tween.TRANS_SINE); w.tween_property(_plano, "global_transform", fim, t); w.tween_property(_plano, "fov", campo, t)


func _solta_camera() -> void: vila.camera.camera.current = true


func _conversa(sim: bool) -> void:
	_falando = sim; objetivo()
	vila.menino.set_physics_process(not sim and dupla.atual() == &"menino"); vila.menino.velocity = Vector3.ZERO; vila.menino.velocidade_plana = 0.0
	if sim: vila.menino._definir_estado(Jogador.Estado.PARADO)
	if dupla._controle_mico != null: dupla._controle_mico.set_physics_process(not sim and dupla.atual() == &"mico")
	dupla.set_physics_process(not sim); dupla.set_process_unhandled_input(not sim)


func _poe(quem: CharacterBody3D, onde: Vector3, frente := 0.0) -> void:
	quem.global_transform = Transform3D(Basis.IDENTITY, onde); quem.velocity = Vector3.ZERO; quem.angulo_frente = frente; quem.corpo.rotation = Vector3(0, frente, 0); quem.reset_physics_interpolation()


func _fala(nome: String, texto: String, t := 2.6) -> void:
	var c := _corpo(vila.mico if nome == "Mico" else vila.menino)
	if c.cara: c.cara.falar(texto, t)
	tela.diz(nome, texto); await get_tree().create_timer(t).timeout; tela.diz("", ""); await get_tree().create_timer(.18).timeout


## Centro de cada degrau que resta, de baixo para cima
func degraus() -> Array:
	var r := []
	for c: Node in torre.get_node("ColisaoEscada").get_children(): if c is CollisionShape3D: r.append((c as Node3D).global_position + Vector3.UP * .08)
	r.sort_custom(func(a: Vector3, b: Vector3) -> bool: return a.y < b.y); return r
