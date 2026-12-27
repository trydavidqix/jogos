extends Node3D
## Amanhecer no mar: os dois acordam com fome, montam a linha com a maleta do avo, pescam e comem.
## Sem pressa e sem derrota: nenhuma escolha e errada e nada queima.
signal acordaram
signal linha_pronta
signal comeram
const ONDE := Vector3(-150, 0, 330)   ## mar aberto, com o farol la ao longe
const CONVES := .2
const MALETA := Vector3(-.38, .47, .1)
const FOGO := Vector3(-.05, .22, .22)
const PASSOS: Array[String] = ["linha", "boia", "anzol", "isca"]
const NOMES := {"linha": ["Linha clara", "Linha azul"], "boia": ["Boia vermelha", "Boia amarela", "Boia verde"], "anzol": ["Anzol pequeno", "Anzol médio", "Anzol grande"], "isca": ["Minhoca", "Camarão", "Peixinho de madeira"]}
const VERBO := {"linha": "Escolha a linha", "boia": "Agora a boia", "anzol": "Agora o anzol", "isca": "Por último, a isca"}
const DEITADO := {&"coluna": Vector3(0, 1, -.12), &"coxaE": Vector3(.2, .12, 1), &"canelaE": Vector3(.05, -.3, 1), &"coxaD": Vector3(-.2, .12, 1), &"canelaD": Vector3(-.05, -.3, 1)}
const ESTICA := {&"bracoE": Vector3(.65, 1, -.05), &"antebracoE": Vector3(.1, 1, 0), &"bracoD": Vector3(-.65, 1, -.05), &"antebracoD": Vector3(-.1, 1, 0)}
const BARRIGA := {&"bracoE": Vector3(.45, -1, .3), &"antebracoE": Vector3(-.75, -.1, .6), &"bracoD": Vector3(-.45, -1, .3), &"antebracoD": Vector3(.75, -.1, .6)}
const TRABALHA := {&"bracoE": Vector3(.2, -.75, .7), &"antebracoE": Vector3(-.25, -.05, 1), &"bracoD": Vector3(-.2, -.75, .7), &"antebracoD": Vector3(.25, -.05, 1)}
const BOCA := {&"bracoE": Vector3(.35, -.6, .8), &"antebracoE": Vector3(-.4, 1, .35), &"bracoD": Vector3(-.35, -.6, .8), &"antebracoD": Vector3(.4, 1, .35)}
var historia: Node3D
var mar: Node3D
var vila: Node3D
var tela: Legenda
var barco: Node3D
var festa := self
var convite := preload("res://festa/convite.gd").new()
var pesca: Node3D
var cama: Node3D
var maleta: Node3D
var montagem: Node3D
var caixote: Node3D
var _luz := OmniLight3D.new()
var refeicao: Node3D
var modo := "espera"  ## espera, acorda, maleta, escolhe, pesca, fogo, assa, come, fim
var passo := 0
var indice := 0
var escolhas := {}
var assado := 0.0
var _plano := Camera3D.new()
var _falando := false
var _segurava := true
var _lado := 0
var _poses := {}
var _balanco := true


func _ready() -> void:
	vila = historia.vila; tela = historia.tela; process_physics_priority = 6
	var camada := CanvasLayer.new(); camada.layer = 14; add_child(camada); camada.add_child(convite); convite.festa = self
	for q: Array in [["maleta", "Abrir a maleta"], ["escolher", "Usar esta"], ["pescar", "Pescar"], ["fogo", "Acender o fogo"], ["assar", "Segure para assar"], ["servir", "Vamos comer!"]]: convite.palavras[q[0]] = q[1]
	_plano.fov = 48.0; add_child(_plano)
	_luz.light_color = Color("ffe6bd"); _luz.light_energy = .9; _luz.omni_range = 1.6; _luz.position = Vector3(-.18, .22, .05); _plano.add_child(_luz); _luz.hide()


func completa() -> bool: return ResourceLoader.exists("res://mundo/manha/maleta.gd") and ResourceLoader.exists("res://mundo/manha/refeicao.gd")


## Ecra ja escuro
func comecar() -> void:
	barco = mar.barco; _falando = true; mar.modo = "espera"; tela.objetivo(""); tela.diz("", "( ao amanhecer... )")
	barco.set_physics_process(false); barco.global_transform = Transform3D(Basis(Vector3.UP, PI * .5), ONDE)
	mar._agua.set_shader_parameter("amarra", Vector2(ONDE.x, ONDE.z)); mar._agua.set_shader_parameter("giro_amarra", PI)
	mar.rumo.lanterna.hide(); historia.relogio.hora(historia.porto, 1.0, 0.0)
	if barco.has_node("Cama"): barco.get_node("Cama").hide()
	cama = preload("res://historia/pecas_farol.gd").new().cama(true); cama.name = "CamaVazia"; cama.position = Vector3(0, .72, .9); barco.add_child(cama)
	for q: CharacterBody3D in [vila.menino, vila.mico]:
		q.show(); q.set_physics_process(false); q.collision_layer = 0; q.velocity = Vector3.ZERO; q.velocidade_plana = 0.0
		var a := q.get_node_or_null("Animador"); if a: a.process_mode = Node.PROCESS_MODE_INHERIT
		var p := PoseAlvo.new(); p.peso = 1.0; _corpo(q).esqueleto.add_child(p); _poses[q] = p; _corpo(q).rotation = Vector3.ZERO
	vila.menino.estado = Jogador.Estado.PARADO; vila.mico.estado = Companheiro.Estado.SENTADO
	_poe(vila.menino, Vector3(-.36, .42, 1.12), .5); _poe(vila.mico, Vector3(-.3, .84, .42), .9); _poses[vila.menino].alvo = DEITADO
	modo = "acorda"; await get_tree().create_timer(1.8).timeout; tela.diz("", "")
	_mostra(Vector3(-2.7, 1.75, -1.0), Vector3(-.2, 1.05, .8), 0.0, 46.0); tela.escurece(0.0, 1.8); historia.relogio.hora(historia.porto, .45, 26.0)
	await get_tree().create_timer(1.4).timeout; _pose(vila.menino, DEITADO.merged(ESTICA, true), .8); _cara(&"alegre"); await _fala("Você", "Aaaah! Bom dia, Caju!", 2.6)
	_pose(vila.menino, DEITADO, .6); await _fala("Mico", "Bom dia! Olha o sol!", 2.4)
	_pose(vila.menino, DEITADO.merged(BARRIGA, true), .5); _mostra(Vector3(-1.9, 1.5, -.5), Vector3(-.3, 1.05, .8), 1.4, 40.0)
	await _fala("Mico", "Que barulho foi esse?", 2.4); await _fala("Você", "Minha barriga! Estou com fome.", 2.6); await _fala("Mico", "Eu também! E agora?", 2.2)
	_pose(vila.menino, DEITADO, .4); await _fala("Você", "A maleta de pesca do vovô!", 2.6); acordaram.emit()
	await tela.escurece(1.0, .5).finished; _arruma(); tela.escurece(0.0, .7); _falando = false; modo = "maleta"; objetivo()


func _arruma() -> void:
	cama.hide(); maleta = load("res://mundo/manha/maleta.gd").new(); barco.add_child(maleta); maleta.position = MALETA; maleta.rotation.y = PI
	caixote = preload("res://historia/pecas_farol.gd").new().caixote(Vector3(.54, MALETA.y - CONVES - .05, .38)); barco.add_child(caixote); caixote.position = Vector3(MALETA.x, CONVES, MALETA.z)
	_poses[vila.menino].alvo = mar.SENTADO.merged(TRABALHA, true); _poe(vila.menino, Vector3(-.3, .06, 1.02)); _poe(vila.mico, Vector3(-.4, .62, -.72), PI)
	_mostra(Vector3(-2.3, 1.75, -1.1), Vector3(-.2, .75, .35), 0.0, 44.0)


func objetivo() -> void:
	if _falando: tela.objetivo(""); return
	match modo:
		"maleta": tela.objetivo("Abra a maleta do vovô")
		"escolhe": tela.objetivo("%s:  ◄  %s  ►" % [VERBO[PASSOS[passo]], NOMES[PASSOS[passo]][indice]])
		"pronta": tela.objetivo("Tudo pronto. Vamos pescar!")
		"fogo": tela.objetivo("Acenda o fogareiro do vovô")
		"assa": tela.objetivo("Asse o peixe até ficar dourado" if assado < .85 else "Está dourado! Sirva")
		_: tela.objetivo("")


func em_festa() -> bool: return false


func _quem() -> CharacterBody3D: return vila.menino


func pista() -> String:
	if _falando: return ""
	return {"maleta": "maleta", "escolhe": "escolher", "pronta": "pescar", "fogo": "fogo", "assa": "assar" if assado < .85 else "servir"}.get(modo, "")


func _physics_process(dt: float) -> void:
	if modo == "espera": return
	var segura := Input.is_action_pressed(&"agir"); var fazer: bool = convite.pedido or (segura and not _segurava); _segurava = segura; convite.pedido = false; convite.salto = false
	convite.queue_redraw()
	if _falando: return
	match modo:
		"maleta": if fazer: _abre()
		"escolhe":
			var l := int(Input.is_action_pressed(&"mover_direita")) - int(Input.is_action_pressed(&"mover_esquerda"))
			if l != 0 and l != _lado: muda(-l)  # vistas de cima, as pecas vao da direita para a esquerda
			_lado = l
			if fazer: _escolhe()
		"pronta": if fazer: _pesca()
		"fogo": if fazer: _acende()
		"assa":
			if assado >= .85 and fazer: _serve()
			elif segura and assado < 1.0:
				var antes := assado; assado = minf(1.0, assado + dt / 7.0); refeicao.assa(assado)
				if antes < .85 and assado >= .85: objetivo()


## --- a maleta ---
func _abre() -> void:
	_falando = true; objetivo(); maleta.abrir(true); await _fala("Mico", "Uau! Quanta coisa!", 2.0)
	_mostra_de(maleta.get_node("camera"), 1.2); _luz.show()
	await get_tree().create_timer(1.2).timeout; passo = 0; indice = 0; modo = "escolhe"; _falando = false; _realca(); objetivo()


## A linha fica pendurada ao lado da maleta, a frente da camara
func _pendura(i: int) -> void:
	montagem = load("res://mundo/manha/montagem.gd").new(); maleta.get_node("camera").add_child(montagem); montagem.position = Vector3(.25, -.17, -.55); montagem.scale = Vector3.ONE * .92
	if i == 1: montagem._fio_mesh.queue_free(); montagem._cor_fio = "3f78a8"; montagem._construir_fio()


func _realca() -> void: maleta.realca(PASSOS[passo] + str(indice))


func muda(l: int) -> void:
	indice = posmod(indice + l, (NOMES[PASSOS[passo]] as Array).size()); _realca(); objetivo()


func _escolhe() -> void:
	var g: String = PASSOS[passo]; escolhas[g] = indice; _falando = true; maleta.tira(g + str(indice))
	if g == "linha": _pendura(indice)
	else: montagem.poe(g, indice)
	await get_tree().create_timer(.6).timeout
	if g == "boia": montagem.poe("chumbinho", 0); await get_tree().create_timer(.55).timeout
	passo += 1; indice = 0; _falando = false
	if passo < PASSOS.size(): _realca(); objetivo(); return
	_falando = true; maleta.realca(""); linha_pronta.emit(); await _fala("Você", "Igual o vovô ensinou.", 2.4); montagem.hide(); _luz.hide()
	_mostra(Vector3(-2.3, 1.75, -1.1), Vector3(-.2, .75, .35), 1.0, 44.0); await _fala("Mico", "Pega um bem grandão!", 2.2); modo = "pronta"; _falando = false; objetivo()


## --- pescar ---
func _pesca() -> void:
	_falando = true; objetivo(); modo = "pesca"; await tela.escurece(1.0, .4).finished
	maleta.hide(); caixote.hide(); for q: CharacterBody3D in _poses: _poses[q].peso = 0.0
	if historia.pesca: historia.pesca.process_mode = Node.PROCESS_MODE_DISABLED; historia.pesca.painel.hide()
	var marca := Marker3D.new(); add_child(marca); marca.global_position = barco.global_transform * Vector3(-.36, CONVES, .25) - Vector3(-.21, 0, 2.77)
	pesca = preload("res://pesca/pesca.gd").new(); pesca.name = "PescaNoBarco"; pesca.palco = preload("res://pesca/palco_barco.gd").new(); add_child(pesca)
	pesca.terminou.connect(_pescou); pesca.comecar(vila.menino, marca); pesca.objetivo(1); tela.escurece(0.0, .5)


func _pescou(quantos: int) -> void:
	pesca.set_physics_process(false); pesca.set_process_input(false)
	await tela.escurece(1.0, .4).finished
	pesca.process_mode = Node.PROCESS_MODE_DISABLED; pesca.painel.hide(); pesca.hide()
	for q: CharacterBody3D in _poses: _poses[q].peso = 1.0; _corpo(q).rotation = Vector3.ZERO
	if quantos < 1:  # guardou a vara antes do tempo: pode voltar quando quiser
		pesca.queue_free(); _arruma_de_novo(); modo = "pronta"; _falando = false; objetivo(); tela.escurece(0.0, .5); return
	_cozinha()


func _arruma_de_novo() -> void:
	maleta.show(); caixote.show(); _poe(vila.menino, Vector3(-.3, .06, 1.02)); _poe(vila.mico, Vector3(-.4, .62, -.72), PI); _mostra(Vector3(-2.3, 1.75, -1.1), Vector3(-.2, .75, .35), 0.0, 44.0)


## --- cozinhar e comer ---
func _cozinha() -> void:
	maleta.queue_free(); caixote.queue_free(); refeicao = load("res://mundo/manha/refeicao.gd").new(); barco.add_child(refeicao); refeicao.position = FOGO; refeicao.rotation.y = PI * .5; refeicao.assa(0.0)
	_poses[vila.menino].alvo = mar.SENTADO.merged(TRABALHA, true); _poe(vila.menino, Vector3(-.12, .06, 1.02)); _poe(vila.mico, Vector3(-.1, .62, -.72), PI)
	_mostra(Vector3(-1.9, 1.6, .1), Vector3(0, .6, .2), 0.0, 48.0); tela.escurece(0.0, .7); await _fala("Mico", "Que peixão! Dá para nós dois.", 2.6); modo = "fogo"; _falando = false; objetivo()


func _acende() -> void:
	refeicao.acende(true); _falando = true; objetivo(); _mostra(Vector3(-1.3, 1.4, .12), Vector3(-.08, .46, .24), 1.2, 46.0); await get_tree().create_timer(1.2).timeout; modo = "assa"; _falando = false; objetivo()


func _serve() -> void:
	_falando = true; modo = "come"; objetivo(); refeicao.serve(); await _fala("Mico", "Hummm! Que cheiro bom!", 2.2); _mostra(Vector3(-1.75, 1.75, .1), Vector3(-.05, .62, .22), 1.4, 48.0)
	for i in 3:
		_pose(vila.menino, mar.SENTADO.merged(BOCA, true), .35); await get_tree().create_timer(.75).timeout; refeicao.come((i + 1) / 3.0); _pose(vila.menino, mar.SENTADO.merged(TRABALHA, true), .35); await get_tree().create_timer(.75).timeout
	_cara(&"alegre"); await _fala("Você", "Ficou igualzinho ao da vovó.", 2.8); await _fala("Mico", "Barriga cheia!", 2.0); modo = "fim"; objetivo(); comeram.emit()


## --- ajudas ---
func _corpo(q: Node) -> ModeloPersonagem: return q.find_children("*", "ModeloPersonagem", true, false)[0]


func _cara(qual: StringName) -> void:
	for q: CharacterBody3D in [vila.menino, vila.mico]: if _corpo(q).cara: _corpo(q).cara.expressao(qual, .3)


## Passa de uma pose a outra sem salto
func _pose(q: CharacterBody3D, nova: Dictionary, t := .5) -> void:
	var p: PoseAlvo = _poses[q]; var velha := p.alvo.duplicate(); var e := _corpo(q).esqueleto
	for osso: StringName in nova:
		if not velha.has(osso): var i := OssosBussola.id(e,osso); var f := OssosBussola.id(e,PoseAlvo.FILHO[osso]); velha[osso] = (e.get_bone_global_pose(f).origin - e.get_bone_global_pose(i).origin).normalized()
	create_tween().set_trans(Tween.TRANS_SINE).tween_method(func(k: float) -> void:
		var a := {}
		for osso: StringName in nova: a[osso] = (velha[osso] as Vector3).normalized().slerp((nova[osso] as Vector3).normalized(), k)
		p.alvo = a, 0.0, 1.0, t)


func _poe(q: CharacterBody3D, onde: Vector3, frente := 0.0) -> void:
	q.global_transform = barco.global_transform * Transform3D(Basis(Vector3.UP, frente), onde); _corpo(q).rotation = Vector3.ZERO; q.reset_physics_interpolation()


func _mostra(de: Vector3, para: Vector3, t := 1.0, campo := 48.0) -> void:
	_leva(Transform3D(Basis.IDENTITY, barco.global_transform * de).looking_at(barco.global_transform * para), t, campo)


func _mostra_de(m: Node3D, t := 1.0, campo := 50.0) -> void: _leva(m.global_transform.orthonormalized(), t, campo)


func _leva(fim: Transform3D, t: float, campo: float) -> void:
	if t <= 0.0: _plano.global_transform = fim; _plano.fov = campo; _plano.reset_physics_interpolation(); _plano.current = true; return
	_plano.current = true; var w := _plano.create_tween().set_parallel().set_trans(Tween.TRANS_SINE); w.tween_property(_plano, "global_transform", fim, t); w.tween_property(_plano, "fov", campo, t)


func _fala(nome: String, texto: String, t := 2.6) -> void:
	var c := _corpo(vila.mico if nome == "Mico" else vila.menino)
	if c.cara: c.cara.falar(texto, t)
	tela.diz(nome, texto); await get_tree().create_timer(t).timeout; tela.diz("", ""); await get_tree().create_timer(.18).timeout
