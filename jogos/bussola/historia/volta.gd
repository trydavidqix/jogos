extends Node3D
## Depois da festa: a mamae busca o menino, levam-se a casa, ele arruma o quarto e vao os dois a forja.
signal chegou_casa
signal quarto_arrumado
signal chegou_forja
const CESTO := Vector3(1.75, .5, -.03)  ## cesto de roupa do quarto
const LUGAR_MAE := Vector3(1.3, 0, 1.1)
const CASA: Array[Vector2] = [Vector2(-3.4, 3.2), Vector2(-7, .8), Vector2(-7, -9.6), Vector2(-8.6, -11.4), Vector2(-9.0, -12.6)]
const FORJA: Array[Vector2] = [Vector2(-8.6, -11.4), Vector2(-7, -9.6), Vector2(-7, .8), Vector2(-3.4, 3.2), Vector2(3.0, 3.4), Vector2(9.4, 2.2)]
var historia: Node3D
var vila: Node3D
var tela: Legenda
var mae: Morador
var modo := "encontro"  ## encontro, casa, quarto, conversa, caminho, forja
var arrumados := 0
var montes: Array[Node3D] = []
var convite := preload("res://festa/convite.gd").new()
var _na_sala: Ator
var _corpo := StaticBody3D.new()
var _rota: Array[Vector2] = []
var _falando := false
var _segurava := true
var _estava := false
var _brilhos: Array[Node3D] = []


func _ready() -> void:
	vila = historia.vila; tela = historia.tela; mae = historia.porto.get_node("Mae")
	var camada := CanvasLayer.new(); camada.layer = 14; add_child(camada); camada.add_child(convite); convite.festa = self
	for m: Node3D in historia.bagunca.get_children(): montes.append(m); _brilhos.append(_brilho(m))
	_na_sala = Ator.criar("mae", Color(.90, .62, .48), .58); vila.quarto.add_child(_na_sala); _na_sala.hide()
	var f := CollisionShape3D.new(); var c := CapsuleShape3D.new(); c.radius = .26; c.height = 1.6; f.shape = c; f.position.y = .8; f.disabled = true; _corpo.add_child(f); _corpo.position = LUGAR_MAE; vila.quarto.add_child(_corpo)
	mae.position = Vector3(-8.5, vila.altura(-8.5, 3.0) + .05, 3.0); mae.velocity = Vector3.ZERO; mae.pontos_passeio.clear(); mae.pausa_min = 0.0; mae.pausa_max = 0.0; mae.velocidade_andar = 2.0; mae.distancia_acenar = 3.0; mae.distancia_olhar = 3.0; mae.reset_physics_interpolation()
	var livre: Array[Vector2] = [Vector2(1.7, 2.4)]; historia._espera(&"AvoCozinheira", livre)  # deixa a porta livre
	_rota.assign([Vector2(-3.4, 3.3), Vector2(-1.7, 2.9)]); _mostra(); objetivo()


func _brilho(m: Node3D) -> Node3D:
	var b := MeshInstance3D.new(); var g := SphereMesh.new(); g.radius = .055; g.height = .15; g.radial_segments = 4; g.rings = 1; b.mesh = g
	var t := StandardMaterial3D.new(); t.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; t.albedo_color = Color("ffd45c"); b.material_override = t; b.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; b.hide(); m.get_parent().add_child(b); return b


## O que o menino tem de fazer agora
func objetivo() -> void:
	match modo:
		"encontro": tela.objetivo("A mamãe chegou!")
		"casa": tela.objetivo("Volte para casa com a mamãe")
		"quarto": tela.objetivo("Arrume o quarto: %d de %d" % [arrumados, montes.size()] if vila.dentro else "Volte para casa: falta arrumar o quarto")
		"caminho": tela.objetivo("Vá com a mamãe até a forja do papai")
		_: tela.objetivo("")


func em_festa() -> bool: return false


func pista() -> String:
	return "arrumar" if modo == "quarto" and not _falando and _perto() >= 0 else ""


func _perto() -> int:
	if not vila.dentro: return -1
	var p: Vector3 = vila.menino.position - vila.origem_quarto; var qual := -1; var menor := 1.25
	for i in montes.size():
		var d := Vector2(p.x - montes[i].position.x, p.z - montes[i].position.z).length() if not montes[i].has_meta(&"feito") else INF
		if d < menor: menor = d; qual = i
	return qual


## Dentro de casa a rua fica sem colisao: a mamae da rua espera, e a do quarto aparece
func _mostra() -> void:
	var rua: bool = not vila.dentro and modo != "espera" and modo != "quarto" and modo != "conversa"
	mae.visible = rua; mae.process_mode = Node.PROCESS_MODE_INHERIT if rua else Node.PROCESS_MODE_DISABLED
	var sala: bool = vila.dentro and modo in ["quarto", "conversa"]
	_na_sala.visible = sala; (_corpo.get_child(0) as CollisionShape3D).disabled = not sala


func _physics_process(_dt: float) -> void:
	_mostra()
	var segura := Input.is_action_pressed(&"agir"); var fazer: bool = convite.pedido or (segura and not _segurava); _segurava = segura; convite.pedido = false; convite.salto = false
	if historia.festa != null: historia.festa.porto = null  # a festa acabou: a taverna nao volta a abrir nesta parte
	vila.trancada = _falando and vila.dentro
	convite.queue_redraw()
	if _estava != vila.dentro:
		_estava = vila.dentro
		if not _falando: objetivo()
	match modo:
		"encontro": if not _falando and _guiar(): _encontro()
		"casa":
			if vila.dentro: _quarto()
			elif not _falando: _guiar()
		"quarto":
			if fazer and pista() != "": _arruma(_perto())
		"caminho": if not _falando and _guiar(): _forja()


func _process(_dt: float) -> void:
	if _na_sala.visible:
		var p: Vector3 = vila.menino.position - vila.origem_quarto; p.y = 0.0; _na_sala.de_pe(LUGAR_MAE, p)
	var t := Time.get_ticks_msec() * .001
	for i in _brilhos.size():
		_brilhos[i].visible = modo == "quarto" and not montes[i].has_meta(&"feito"); _brilhos[i].position = montes[i].position + Vector3(0, .62 + .06 * sin(t * 2.6 + i), 0); _brilhos[i].rotation.y = t * 1.6


## A mamae vai a frente e espera se o menino ficar para tras; verdadeiro quando os dois chegaram
## O menino correu a frente? Entao ela nao para: apressa-se atras dele
func _a_frente() -> bool:
	var fim: Vector2 = CASA[-1] if modo == "casa" else FORJA[-1]; var m := Vector2(vila.menino.position.x, vila.menino.position.z)
	var resta := 0.0; var de := Vector2(mae.position.x, mae.position.z)
	for q: Vector2 in _rota: resta += de.distance_to(q); de = q
	var dele := INF; var soma := 0.0; var pontos: Array[Vector2] = CASA if modo == "casa" else FORJA
	for i in range(pontos.size() - 1, -1, -1):
		if i < pontos.size() - 1: soma += pontos[i].distance_to(pontos[i + 1])
		dele = minf(dele, soma + m.distance_to(pontos[i]))
	return dele < resta - 1.0 or m.distance_to(fim) < 3.0


func _guiar() -> bool:
	if vila.dentro: return false
	var p := Vector2(mae.position.x, mae.position.z); var perto: float = mae.position.distance_to(vila.menino.position)
	if not _rota.is_empty() and p.distance_to(_rota[0]) < .6: _rota.pop_front()
	mae.pontos_passeio.clear()
	if _rota.is_empty(): return perto < 4.0
	if modo == "encontro" and perto < 2.4: _rota.clear(); return true
	var frente := modo != "encontro" and _a_frente(); mae.velocidade_andar = 3.4 if frente and perto > 3.0 else 2.0
	if perto < 6.0 or frente or modo == "encontro": mae.pontos_passeio.append(Vector3(_rota[0].x, vila.altura(_rota[0].x, _rota[0].y), _rota[0].y))
	return false


func _fala(nome: String, texto: String, t := 2.8) -> void:
	if nome == "Mamãe":
		if _na_sala.visible: _na_sala.toca(&"conversar")
		else: mae.get_node("Animador").gesto(&"conversar", t)
	tela.diz(nome, texto); await get_tree().create_timer(t).timeout; tela.diz("", "")
	if nome == "Mamãe" and _na_sala.visible: _na_sala.toca(&"parado")
	await get_tree().create_timer(.2).timeout


func _encontro() -> void:
	_falando = true; tela.objetivo("")
	await _fala("Mamãe", "Oi, mãe! Oi, pai! Oi, meu amor!"); await _fala("Vovó", "Ele cozinhou comigo. Que ajudante!")
	await _fala("Mamãe", "Cadê seu pai, filho? Papai não chegou?", 3.2); await _fala("Você", "Não, mamãe. Ainda não."); await _fala("Mamãe", "Então vamos para casa esperar.")
	_rota.assign(CASA); modo = "casa"; _falando = false; objetivo()


func _quarto() -> void:
	_falando = true; tela.objetivo("")
	if mae.position.distance_to(Vector3(-9, vila.altura(-9, -12.6), -12.6)) > 5.0:  # ele chegou primeiro
		modo = "espera"; await _fala("Mico", "Ganhamos da mamãe!", 2.6)
	modo = "quarto"; chegou_casa.emit(); _mostra()
	await _fala("Mamãe", "Filho, seu quarto está uma bagunça!"); await _fala("Mamãe", "Arruma para mim, por favor?")
	_falando = false; objetivo()


func _arruma(i: int) -> void:
	var m := montes[i]; m.set_meta(&"feito", true); arrumados += 1; objetivo()
	vila.menino.get_node("Animador").gesto(&"pegar", .9)
	var de := m.position; var w := create_tween(); w.tween_interval(.25)
	w.tween_method(func(k: float) -> void: m.position = de.lerp(CESTO, k) + Vector3.UP * sin(PI * k) * .7; m.scale = Vector3.ONE * lerpf(1.0, .05, k * k); m.rotation.y = k * 3.0, 0.0, 1.0, .75).set_trans(Tween.TRANS_SINE)
	w.tween_callback(m.hide)
	_hora(float(arrumados) / montes.size())
	if arrumados == montes.size(): _preocupada()
	elif arrumados == 2: _mico("Essa meia é minha! Eu acho...")


func _mico(texto: String) -> void:
	tela.diz("Mico", texto); await get_tree().create_timer(2.4).timeout
	if tela.quem.text == "Mico": tela.diz("", "")


## O dia vai escurecendo enquanto o quarto fica arrumado
func _hora(h: float) -> void:
	if ResourceLoader.exists("res://ceu/hora.gd"): load("res://ceu/hora.gd").hora(historia.porto, h, 3.0)


func _preocupada() -> void:
	modo = "conversa"; _falando = true; tela.objetivo(""); quarto_arrumado.emit(); await get_tree().create_timer(1.4).timeout
	await _fala("Mamãe", "Que quarto lindo! Obrigada, filho."); await _fala("Mamãe", "Já está escurecendo e o papai não voltou..."); await _fala("Mamãe", "Filho, tô preocupada com o papai."); await _fala("Você", "Vamos na forja procurar ele!"); await _fala("Mamãe", "Vamos. Fica perto de mim.")
	mae.position = Vector3(-8.9, vila.altura(-8.9, -12.0) + .05, -12.0); mae.velocity = Vector3.ZERO; mae.reset_physics_interpolation()
	_rota.assign(FORJA); modo = "caminho"; _falando = false; objetivo()


func _forja() -> void:
	modo = "forja"; _falando = true; tela.objetivo("")
	await _fala("Mamãe", "A porta está fechada..."); await _fala("Mamãe", "Calma. Eu tenho a chave.")
	_falando = false; chegou_forja.emit()
