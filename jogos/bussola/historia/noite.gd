extends Node3D
## A noite da fuga: janela do quarto, taverna fechada, equipamento e barco do avo. Sem pressa e sem derrota.
signal ouviram
signal reconheceu
signal fugiu
signal entrou_taverna
signal tudo_pronto
signal partiu
const Rede := preload("res://historia/rede.gd")
const INTERIOR := "res://festa/noite.tscn"
const SALA_CASA := "res://casa/sala_noite.tscn"
const LONGE := Vector3(60, 2.3, 154)  ## onde o interior fica, fora da vista do porto
const REDE := Vector3(-3.4, 1.62, 1.36)
const PORTA_TAVERNA := Vector2(0, 1.0)
const PARTIDA := Vector2(-8.3, 10.9)  ## tabuado ao lado do barco
const COISAS := {&"mochila": "A minha mochila!", &"faixa": "A faixa azul do papai.", &"lanterna": "A lanterna. Assim não fica escuro.", &"corda": "Uma corda sempre ajuda.", &"luneta": "A luneta do vovô!", &"comida": "Peguei a comida!"}
const ALTAS := [&"luneta", &"comida"]  ## so o mico chega la
var historia: Node3D
var vila: Node3D
var tela: Legenda
var dupla := Dupla.new()
var rede: Node3D
var sala: Node3D
var escada := preload("res://historia/escada.gd").new()
var livro: LivroBrasoes
var modo := "espera"  ## espera, vozes, livro, janela, rua, porta, subir, equipar, saida, pier, fim
var levadas := {}
var festa := self  ## o convite le daqui
var convite := preload("res://festa/convite.gd").new()
var cena_sala: PackedScene
var _falando := false
var _segurava := true
var _aviso := 0.0


func _ready() -> void:
	vila = historia.vila; tela = historia.tela
	var camada := CanvasLayer.new(); camada.layer = 14; add_child(camada); camada.add_child(convite); convite.festa = self
	for q: Array in [["escada", "Espiar da escada"], ["livro", "Abrir o livro"], ["janela", "Sair pela janela"], ["varanda", "Entrar pela janela"], ["pegar", "Pegar"], ["porta", "Abrir"], ["fora", "Sair"], ["barco", "Partir"]]: convite.palavras[q[0]] = q[1]
	add_child(dupla); dupla.preparar(vila.menino, vila.mico, vila.camera); dupla.trocou.connect(func(_q: StringName) -> void: objetivo())
	rede = Rede.new().montar(); rede.position = REDE; add_child(rede)
	add_child(escada); escada.tela = tela
	if escada.cena == null and ResourceLoader.exists(SALA_CASA): escada.cena = load(SALA_CASA)
	if cena_sala == null and ResourceLoader.exists(INTERIOR): cena_sala = load(INTERIOR)


## Todas as pecas da noite ja estao no jogo?
func completa() -> bool:
	return escada.cena != null and cena_sala != null and ResourceLoader.exists("res://personagens/%s.glb" % escada.capitao_glb)


## Depois do "vai dormir": escurece, passa um tempo e ouvem-se vozes la embaixo
func anoitecer() -> void:
	_falando = true; modo = "vozes"; await tela.escurece(1.0, 1.0).finished
	if historia.volta != null: historia.volta.modo = "acabou"; historia.volta._mostra(); historia.volta.process_mode = Node.PROCESS_MODE_DISABLED; historia.volta.convite.hide()
	_dorme_a_vila(); vila.trancada = true
	if not vila.dentro: vila.mudar(true)
	_poe(vila.menino, vila.origem_quarto + Vector3(.9, .05, .9), PI); _poe(vila.mico, vila.origem_quarto + Vector3(.2, .05, .6), PI)
	tela.diz("", "( mais tarde, naquela noite... )"); await get_tree().create_timer(2.2).timeout; tela.diz("", ""); await tela.escurece(0.0, 1.0).finished
	await _fala("Mico", "Ei... está ouvindo? Vozes lá embaixo.", 2.8); await _fala("Você", "Vamos espiar. Sem barulho.", 2.4)
	_conversa(false)


func _espia() -> void:
	_conversa(true); await tela.escurece(1.0, .5).finished
	vila.quarto.hide(); escada.tocar(); await escada.acabou
	vila.quarto.show(); vila.vista_quarto.current = true
	_poe(vila.menino, vila.origem_quarto + Vector3(.6, .05, .4)); _poe(vila.mico, vila.origem_quarto + Vector3(1.3, .05, .7)); modo = "livro"; ouviram.emit()
	await tela.escurece(0.0, .6).finished; await _fala("Você", "O brasão do mapa! Vamos procurar no livro.", 3.0); _conversa(false)


func _le() -> void:
	_conversa(true)
	if livro == null: livro = LivroBrasoes.new(); add_child(livro)
	livro.abrir(); var certo: bool = await livro.fechou
	if not certo: _conversa(false); return
	reconheceu.emit()
	await _fala("Você", "É este! O papai deve estar lá.", 2.8); await _fala("Mico", "Então a gente precisa salvar o papai!", 2.8); await _fala("Você", "Vamos. Pela janela!", 2.2)
	_conversa(false); vila.trancada = true; comecar()


func _dorme_a_vila() -> void:
	historia.relogio.hora(historia.porto, 2.0, 1.0)
	for m: Morador in historia.porto.moradores.duplicate():
		historia.porto.moradores.erase(m); m.visible = false; m.process_mode = Node.PROCESS_MODE_DISABLED
	if historia.pesca != null: historia.pesca.painel.hide()


## Chamado quando os dois decidem salvar o papai, ainda no quarto
func comecar() -> void:
	modo = "janela"; _dorme_a_vila()
	objetivo()


func objetivo() -> void:
	if _falando: tela.objetivo(""); return
	var troca := Entradas.rotulo("LB") if convite.meio == Entradas.rotulo("X") else "Q"
	match modo:
		"vozes": tela.objetivo("Vá até a porta do quarto e escute")
		"livro": tela.objetivo("Abra o livro de brasões")
		"janela": tela.objetivo("Vá até a janela do quarto")
		"rua", "porta": tela.objetivo("Vá até a taverna da vovó, sem fazer barulho")
		"subir": tela.objetivo("Aperte %s para ser o mico" % troca if dupla.atual() == &"menino" else "Suba pela rede até a varanda")
		"equipar":
			var faltam_altas := ALTAS.any(func(c: StringName) -> bool: return not levadas.has(c)); var baixas := COISAS.size() - ALTAS.size(); var feitas := 0
			for c: StringName in levadas: if c not in ALTAS: feitas += 1
			if feitas == baixas and faltam_altas and dupla.atual() == &"menino": tela.objetivo("O resto está no alto. Aperte %s para ser o mico" % troca)
			else: tela.objetivo("Pegue as coisas da viagem: %d de %d" % [levadas.size(), COISAS.size()])
		"saida": tela.objetivo("Tudo pronto! Saiam pela porta")
		"pier": tela.objetivo("Vá até o barco do vovô, no píer")
		_: tela.objetivo("")


func em_festa() -> bool: return false


func _quem() -> CharacterBody3D: return vila.mico if dupla.atual() == &"mico" else vila.menino


func _plano(p: Vector3) -> Vector2: return Vector2(p.x, p.z)


func pista() -> String:
	if _falando or dupla._voando: return ""
	var p: Vector3 = _quem().global_position
	match modo:
		"vozes": if vila.dentro and p.z - vila.origem_quarto.z < -2.4 and absf(p.x - vila.origem_quarto.x) < 1.5: return "escada"
		"livro": if vila.dentro: return "livro"
		"janela":
			var q: Vector3 = p - vila.origem_quarto
			if vila.dentro and q.z > 2.2 and absf(q.x) < 1.6: return "janela"
		"rua": if not vila.dentro and _plano(p).distance_to(PORTA_TAVERNA) < 2.2: return "porta"
		"subir": if dupla.atual() == &"mico" and _na_varanda(): return "varanda"
		"equipar": if _perto() != &"": return "pegar"
		"saida": if p.distance_to(_marca("saida")) < 1.7: return "fora"
		"pier": if dupla.atual() == &"menino" and _plano(p).distance_to(PARTIDA) < 2.0: return "barco"
	return ""


func _na_varanda() -> bool:
	var p: Vector3 = vila.mico.global_position
	return p.y > 4.5 and p.z < 1.5 and p.z > -.2 and absf(p.x) < 5.0 and vila.mico.is_on_floor()


func _marca(nome: String) -> Vector3: return (sala.get_node(nome) as Node3D).global_position


## A coisa ao alcance de quem o jogador comanda. As altas pedem o mico la em cima.
func _perto() -> StringName:
	var p: Vector3 = _quem().global_position; var qual := &""; var menor := 1.35
	for c: StringName in COISAS:
		if levadas.has(c): continue
		if c in ALTAS and dupla.atual() != &"mico": continue
		var m := _marca("item_" + c); var d := _plano(p).distance_to(_plano(m))
		if absf(p.y - m.y) < (.7 if c in ALTAS else 1.5) and d < menor: menor = d; qual = c
	return qual


func _physics_process(dt: float) -> void:
	var segura := Input.is_action_pressed(&"agir"); var fazer: bool = convite.pedido or (segura and not _segurava); _segurava = segura; convite.pedido = false; convite.salto = false
	convite.queue_redraw()
	if modo in ["espera", "fim"] or _falando: return
	var id := pista(); _aviso -= dt
	if not fazer or id == "":
		if modo == "equipar" and fazer: _alto_demais()
		return
	match id:
		"escada": _espia()
		"livro": _le()
		"janela": _foge()
		"porta": _trancada()
		"varanda": _entra()
		"pegar": _pega(_perto())
		"fora": _sai()
		"barco": _parte()


func _fala(nome: String, texto: String, t := 2.6) -> void:
	var quem: CharacterBody3D = {"Você": vila.menino, "Mico": vila.mico}.get(nome)
	if quem != null:
		var corpo := quem.find_children("*", "ModeloPersonagem", true, false)
		if not corpo.is_empty() and corpo[0].cara: corpo[0].cara.falar(texto, t)
	tela.diz(nome, texto); await get_tree().create_timer(t).timeout; tela.diz("", ""); await get_tree().create_timer(.18).timeout


## Para os dois enquanto falam, sem lhes tirar o chao
func _conversa(sim: bool) -> void:
	_falando = sim; objetivo()
	vila.menino.set_physics_process(not sim and dupla.atual() == &"menino"); vila.menino.velocity = Vector3.ZERO; vila.menino.velocidade_plana = 0.0
	if sim: vila.menino._definir_estado(Jogador.Estado.PARADO)
	if dupla._controle_mico != null: dupla._controle_mico.set_physics_process(not sim and dupla.atual() == &"mico")
	dupla.set_physics_process(not sim); dupla.set_process_unhandled_input(not sim)


func _poe(quem: CharacterBody3D, onde: Vector3, frente := 0.0) -> void:
	quem.global_position = onde; quem.velocity = Vector3.ZERO; quem.angulo_frente = frente; quem.corpo.rotation.y = frente; quem.reset_physics_interpolation()


func _foge() -> void:
	_conversa(true)
	await _fala("Mico", "Pela janela? Adoro janelas!", 2.4); await _fala("Você", "Shhh! Não acorda a mamãe.", 2.4)
	await tela.escurece(1.0, .6).finished
	tela.diz("", "( os lençóis viram uma corda... )")
	vila.trancada = false; vila.mudar(false); var y: float = vila.altura(-10.6, -12.4)
	_poe(vila.menino, Vector3(-10.6, y + .06, -12.4), PI); _poe(vila.mico, Vector3(-11.3, vila.altura(-11.3, -12.2) + .06, -12.2), PI); vila.camera.teletransportar()
	await get_tree().create_timer(1.8).timeout; tela.diz("", ""); tela.escurece(0.0, .8)
	modo = "rua"; _conversa(false); fugiu.emit()


func _trancada() -> void:
	_conversa(true); modo = "subir"
	await _fala("Você", "Trancada... A vovó já foi dormir.", 2.6); await _fala("Mico", "Olha a rede na varanda!", 2.2); await _fala("Mico", "Eu subo e abro por dentro.", 2.4)
	vila.mico.mascara_mundo |= Rede.CAMADA; vila.mico.collision_mask = vila.mico.mascara_mundo
	dupla.ativa = true; _conversa(false)


func _entra() -> void:
	if cena_sala == null: push_error("Falta o interior da taverna à noite"); return
	_conversa(true); await tela.escurece(1.0, .5).finished
	dupla.set_physics_process(true); dupla.ativa = false; vila.mico.mascara_mundo &= ~Rede.CAMADA; vila.mico.collision_mask = vila.mico.mascara_mundo
	if sala == null: sala = cena_sala.instantiate(); sala.position = LONGE; add_child(sala); await get_tree().physics_frame
	var frente := PI if _marca("saida").z < sala.global_position.z else 0.0
	_poe(vila.menino, _marca("entra_menino") + Vector3.UP * .05, frente); _poe(vila.mico, _marca("entra_mico") + Vector3.UP * .05, frente)
	vila.camera._guinada = frente; vila.camera._inclinacao = -.2; vila.camera.teletransportar(); vila.exterior.hide()
	if sala.has_method("noite"): sala.noite(true)
	modo = "equipar"; tela.escurece(0.0, .7); await _fala("Mico", "Pode entrar! Sou bom nisso.", 2.4); await _fala("Você", "Vamos pegar tudo para a viagem.", 2.6)
	dupla.ativa = true; _conversa(false); entrou_taverna.emit()


func _alto_demais() -> void:
	if _aviso > 0.0 or dupla.atual() != &"menino": return
	for c: StringName in ALTAS:
		if not levadas.has(c) and _plano(vila.menino.global_position).distance_to(_plano(_marca("item_" + c))) < 1.8: _aviso = 4.0; _dica(); return


func _dica() -> void:
	_conversa(true); await _fala("Você", "Não alcanço. O mico consegue!", 2.4); _conversa(false)


func _pega(c: StringName) -> void:
	levadas[c] = true; var quem := _quem(); var no := sala.get_node("item_" + c) as Node3D
	_conversa(true)
	var a := quem.get_node_or_null("Animador")
	if a: a.gesto(&"pegar", .9)
	var de := no.global_position; var w := create_tween(); w.tween_interval(.25)
	w.tween_method(func(k: float) -> void: no.global_position = de.lerp(quem.global_position + Vector3.UP * .6, k); no.scale = Vector3.ONE * lerpf(1.0, .05, k * k), 0.0, 1.0, .45).set_trans(Tween.TRANS_SINE); w.tween_callback(no.hide)
	await _fala("Mico" if quem == vila.mico else "Você", COISAS[c], 2.0)
	_veste(c)
	if levadas.size() == COISAS.size(): modo = "saida"; await _fala("Você", "Agora o barco do vovô.", 2.2); tudo_pronto.emit()
	_conversa(false)


## Mochila e faixa ficam no menino para o resto da viagem
func _veste(c: StringName) -> void:
	if c not in [&"mochila", &"faixa"] or not ResourceLoader.exists("res://equipamento/equipamento.gd"): return
	var e: Node = vila.menino.get_node_or_null("Equipamento")
	if e == null: e = load("res://equipamento/equipamento.gd").new(); e.name = "Equipamento"; vila.menino.add_child(e)
	e.vestir(vila.menino.find_children("*", "ModeloPersonagem", true, false)[0], c)


func _sai() -> void:
	_conversa(true); await tela.escurece(1.0, .5).finished
	dupla.set_physics_process(true); dupla.ativa = false; vila.exterior.show(); sala.hide(); sala.process_mode = Node.PROCESS_MODE_DISABLED
	_poe(vila.menino, Vector3(0, vila.altura(0, 2.2) + .06, 2.2), PI); _poe(vila.mico, Vector3(.8, vila.altura(.8, 2.4) + .06, 2.4), PI); vila.camera._guinada = PI; vila.camera.teletransportar()
	modo = "pier"; dupla.ativa = true; tela.escurece(0.0, .7); _conversa(false)


func _parte() -> void:
	_conversa(true); dupla.set_physics_process(true); dupla.ativa = false; vila.menino.set_physics_process(false); modo = "fim"
	await _fala("Você", "Papai, a gente está indo.", 2.6); await _fala("Mico", "Solta a corda, capitão!", 2.4)
	await tela.escurece(1.0, 1.2).finished
	_falando = false; objetivo(); partiu.emit()
