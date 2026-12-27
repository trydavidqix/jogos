extends Node3D
## A primeira transformacao: o medalhao brilha, o menino mergulha e vira peixe. Depois, nadar a vontade.
## Exploracao livre: nenhum enigma, nenhum relogio, nenhuma derrota. Volta-se a subir quando se quiser.
signal virou_peixe
signal voltou
const FUNDO := Vector3(900, 0, 900)  ## o recife fica longe do mundo de cima
const SEGURA := {&"bracoE": Vector3(.25, -.6, .75), &"antebracoE": Vector3(-.35, .45, .8), &"bracoD": Vector3(-.25, -.6, .75), &"antebracoD": Vector3(.35, .45, .8)}
const MERGULHO := {&"coluna": Vector3(0, 1, .1), &"bracoE": Vector3(.22, 1, .3), &"antebracoE": Vector3(-.12, 1, .2), &"bracoD": Vector3(-.22, 1, .3), &"antebracoD": Vector3(.12, 1, .2), &"coxaE": Vector3(.1, -1, 0), &"canelaE": Vector3(.05, -1, -.15), &"coxaD": Vector3(-.1, -1, 0), &"canelaD": Vector3(-.05, -1, -.3)}
const FLUTUA := {&"coxaE": Vector3(.18, -1, .25), &"canelaE": Vector3(.05, -1, -.5), &"coxaD": Vector3(-.18, -1, .05), &"canelaD": Vector3(-.05, -1, -.35)}
var historia: Node3D
var mar: Node3D
var manha: Node3D
var vila: Node3D
var tela: Legenda
var barco: Node3D
var festa := self
var convite := preload("res://festa/convite.gd").new()
var recife: Node3D
var peixe: Nado
var camera := CameraOrbital.new()
var medalhao: Node3D
var roda := RodaCriaturas.new()
var _ja_brilhou := false
var modo := "espera"  ## espera, medalhao, mergulha, nado, sobe, fim
var perolas: Array = []
var apanhadas := 0
var visto := {}
var _plano := Camera3D.new()
var _falando := false
var _segurava := true
var _aneis: Array[MeshInstance3D] = []
var _luz: OmniLight3D
var _claro := ColorRect.new()


func _ready() -> void:
	vila = historia.vila; tela = historia.tela; barco = mar.barco; process_physics_priority = 6; process_priority = 60
	var camada := CanvasLayer.new(); camada.layer = 14; add_child(camada); camada.add_child(convite); convite.festa = self
	_claro.color = Color(.84, .97, 1.0, 0.0); _claro.set_anchors_preset(Control.PRESET_FULL_RECT); _claro.mouse_filter = Control.MOUSE_FILTER_IGNORE; camada.add_child(_claro)
	convite.palavras["medalhao"] = "Olhar o medalhão"; convite.palavras["subir"] = "Voltar para o barco"
	_plano.fov = 48.0; add_child(_plano)
	add_child(roda); roda.escolheu.connect(func(_f: StringName) -> void: _parte()); roda.fechou.connect(func() -> void: _falando = false; objetivo())


static func completa() -> bool: return ResourceLoader.exists("res://mundo/recife/recife.gd") and ResourceLoader.exists("res://peixe/peixe.glb")


func comecar() -> void:
	_segura_medalhao(); modo = "medalhao"; objetivo()


func objetivo() -> void:
	if _falando: tela.objetivo(""); return
	match modo:
		"medalhao": tela.objetivo("Olhe o medalhão")
		"nado": tela.objetivo("Nade à vontade · pérolas: %d de %d" % [apanhadas, perolas.size()])
		_: tela.objetivo("")


func em_festa() -> bool: return false


func _quem() -> CharacterBody3D: return peixe if modo == "nado" else vila.menino


func pista() -> String:
	if _falando: return ""
	if modo == "medalhao": return "medalhao"
	if modo == "nado" and peixe.global_position.distance_to(_marca("subida")) < 3.2: return "subir"
	return ""


func _marca(nome: String) -> Vector3: return (recife.get_node(nome) as Node3D).global_position


func _physics_process(dt: float) -> void:
	if modo == "espera": return
	var segura := Input.is_action_pressed(&"agir"); var fazer: bool = convite.pedido or (segura and not _segurava); _segurava = segura; convite.pedido = false; convite.salto = false
	convite.queue_redraw(); _gira_aneis(dt)
	if _falando: return
	if modo == "nado": _repara()
	if not fazer: return
	match pista():
		"medalhao": _transforma()
		"subir": _volta()


## A camara nunca sai da agua
func _process(_dt: float) -> void:
	if modo == "nado" and camera.camera.global_position.y > FUNDO.y - .45: camera.camera.global_position.y = FUNDO.y - .45


## --- o medalhao ---
func _segura_medalhao() -> void:
	medalhao = preload("res://historia/pecas_farol.gd").new().medalhao(); add_child(medalhao); medalhao.scale = Vector3.ONE * .085
	_luz = OmniLight3D.new(); _luz.light_color = Color("8fe6ff"); _luz.light_energy = 0.0; _luz.omni_range = 3.4; add_child(_luz)
	manha._poe(vila.menino, Vector3(-.12, .06, 1.02)); manha._poses[vila.menino].alvo = mar.SENTADO.merged(SEGURA, true)
	_leva_medalhao(vila.menino, Vector3(.0, .80, .36)); manha._mostra(Vector3(-1.05, 1.62, -.35), Vector3(-.1, 1.0, .85), 1.4, 42.0)


## O corpo olha para -Z; `onde` conta com +Z para a frente dele
func _leva_medalhao(q: Node3D, onde: Vector3) -> void:
	var postura: PoseAlvo = manha._poses[q]
	if OssosBussola.ual(postura.get_skeleton()):
		postura.segurar(medalhao,.068)
		_luz.global_position = medalhao.global_position
		return
	medalhao.global_transform = q.global_transform * Transform3D(Basis(Vector3.UP, PI) * Basis(Vector3.RIGHT, -.45).scaled(Vector3.ONE * .068), Vector3(-onde.x, onde.y, -onde.z)); _luz.global_position = medalhao.global_position


func _transforma() -> void:
	_falando = true; objetivo()
	if not _ja_brilhou:
		_ja_brilhou = true; await _fala("Você", "Este medalhão... Ele está quente!", 2.6)
		create_tween().tween_property(_luz, "light_energy", 1.6, 1.4).set_trans(Tween.TRANS_SINE); await _fala("Mico", "Está brilhando! Olha o peixinho!", 2.8)
	roda.abrir()


func _parte() -> void:
	await _fala("Você", "Parece que ele quer a água. Me espera aqui!", 3.0); await _fala("Mico", "Eu fico no barco!", 1.8); modo = "mergulha"
	await _mergulha(); await _vira()


func _mergulha() -> void:
	await tela.escurece(1.0, .35).finished; medalhao.hide(); _luz.light_energy = 0.0
	var m: CharacterBody3D = vila.menino; var b: Transform3D = barco.global_transform; manha._poses[m].alvo = MERGULHO.duplicate()
	var de := b * Vector3(-.75, .95, .3); var ate := b * Vector3(-3.0, -1.6, .3); var frente := (ate - de).slide(Vector3.UP).normalized()
	m.global_transform = Transform3D(Basis.looking_at(frente), de); m.reset_physics_interpolation()
	manha._poe(vila.mico, Vector3(-.4, .62, -.72), PI * .5 + PI)
	manha._mostra(Vector3(-4.6, 1.5, -3.4), Vector3(-1.5, .7, .2), 0.0, 48.0); tela.escurece(0.0, .3)
	var w := create_tween(); w.tween_method(func(k: float) -> void:
		var p := de.lerp(ate, k) + Vector3.UP * 3.4 * k * (1.0 - k); var q := de.lerp(ate, minf(1.0, k + .03)) + Vector3.UP * 3.4 * minf(1.0, k + .03) * (1.0 - minf(1.0, k + .03))
		var rumo := (q - p).normalized() if k < .97 else (ate - de).normalized(); var eixo := frente.cross(Vector3.UP).normalized()
		m.global_transform = Transform3D(Basis(eixo, Vector3.UP.signed_angle_to(rumo, eixo) * smoothstep(0.0, .35, k)) * Basis.looking_at(frente), p), 0.0, 1.0, 1.15).set_trans(Tween.TRANS_LINEAR)
	await get_tree().create_timer(.92).timeout; _espirra(Vector3(ate.x, barco.global_position.y, ate.z).lerp(Vector3(de.x, barco.global_position.y, de.z), .18)); await w.finished
	await get_tree().create_timer(.5).timeout; await tela.escurece(1.0, .5).finished


func _espirra(onde: Vector3) -> void:
	var g := CPUParticles3D.new(); g.one_shot = true; g.amount = 90; g.lifetime = .9; g.explosiveness = .95; g.direction = Vector3.UP; g.spread = 38.0; g.initial_velocity_min = 2.0; g.initial_velocity_max = 5.2; g.gravity = Vector3(0, -9.8, 0); g.scale_amount_min = .5; g.scale_amount_max = 1.3
	var e := SphereMesh.new(); e.radius = .035; e.height = .07; e.radial_segments = 6; e.rings = 3; var m := StandardMaterial3D.new(); m.albedo_color = Color("e6f7ff"); m.emission_enabled = true; m.emission = Color("bfe6f2") * .25; e.material = m; g.mesh = e
	add_child(g); g.global_position = onde; g.emitting = true; get_tree().create_timer(2.0).timeout.connect(g.queue_free)


## --- debaixo de agua ---
func _desce_ao_recife() -> void:
	if recife == null:
		recife = load("res://mundo/recife/recife.gd").new(); recife.position = FUNDO; add_child(recife)
		perolas = recife.perolas
		for p: Node3D in perolas: p.set_meta(&"livre", true)
	recife.show(); vila.exterior.hide(); mar.farol.hide(); barco.hide(); vila.get_node("Mar").hide(); vila.mico.hide(); _sol_de_cima(false)
	var ar: Environment = recife.ambiente(); _plano.environment = ar; camera.set_meta(&"ar", ar)


func _sol_de_cima(liga: bool) -> void:
	for l: Node in vila.get_children(): if l is DirectionalLight3D: l.visible = liga


func _vira() -> void:
	_desce_ao_recife(); var m: CharacterBody3D = vila.menino; var onde := _marca("chegada") + Vector3.UP * 1.2
	m.global_transform = Transform3D(Basis.IDENTITY, onde - Vector3.UP * .8); m.reset_physics_interpolation(); manha._poses[m].alvo = FLUTUA.merged(SEGURA, true); medalhao.show(); _leva_medalhao(m, Vector3(.0, .80, .36))
	var olho := onde + Vector3(.35, .35, -2.1); _corta(olho, onde + Vector3(0, .1, 0), 42.0); _bolhas(onde); _faz_aneis(onde + Vector3(0, .1, 0)); tela.escurece(0.0, .8)
	create_tween().tween_property(_luz, "light_energy", 3.2, 2.6).set_trans(Tween.TRANS_SINE); var sobe := create_tween().set_trans(Tween.TRANS_SINE); sobe.tween_method(func(k: float) -> void: m.global_position = onde - Vector3.UP * (.8 - .12 * sin(k * PI)); _leva_medalhao(m, Vector3(.0, .80, .36)), 0.0, 1.0, 3.4)
	await _fala("Você", "Eu consigo respirar!", 2.4); await get_tree().create_timer(.9).timeout
	await _clarao().finished
	m.hide(); medalhao.hide(); _nasce_peixe(onde); _clarao(0.0, 1.2); virou_peixe.emit(); create_tween().tween_property(_luz, "light_energy", 0.0, 1.6)
	for a in _aneis: create_tween().tween_property(a, "scale", Vector3.ONE * 3.2, 1.2).set_trans(Tween.TRANS_SINE); create_tween().tween_property(a, "transparency", 1.0, 1.1)
	_corta(onde + Vector3(.9, .25, -1.5), onde, 40.0); await get_tree().create_timer(1.2).timeout
	await _fala("Você", "Eu virei um peixe!", 2.6); for a in _aneis: a.queue_free()
	_aneis.clear(); camera.camera.current = true; camera.camera.environment = camera.get_meta(&"ar"); peixe.set_physics_process(true); modo = "nado"; _falando = false; objetivo(); _ensina()


func _ensina() -> void:
	var pad := not Input.get_connected_joypads().is_empty()
	tela.diz("", "( %s sobe · %s desce · %s dá um arranco )" % ([Entradas.rotulo("A"), "L2", Entradas.rotulo("B")] if pad else ["Espaço", "C", "Shift"])); await get_tree().create_timer(4.5).timeout
	if not _falando: tela.diz("", "")


func _nasce_peixe(onde: Vector3) -> void:
	peixe = Nado.new(); peixe.name = "Peixe"; add_child(peixe); peixe.global_position = onde; peixe.superficie = FUNDO.y - .8; peixe.centro = FUNDO; peixe.bacia = Vector2(39, 30); peixe.correntes = _correntes(); peixe.set_physics_process(false)
	peixe.guinada = 0.0; peixe.corpo.add_child(load("res://peixe/modelo_peixe.gd").new()); peixe.reset_physics_interpolation()
	camera.alvo = peixe; camera.deslocamento_alvo = Vector3(0, .35, 0); camera.distancia_base = 1.9; camera.distancia_min = 1.3; camera.distancia_max = 4.5; camera.distancia_extra_correr = .5; camera.inclinacao_padrao_graus = -12.0; add_child(camera); peixe.camera = camera
	camera._guinada = 0.0; camera.teletransportar(); _plano.current = true


func _correntes() -> Array:
	var r := []
	for c: Dictionary in recife.correntes: var d := c.duplicate(); d.centro = recife.global_transform * (c.centro as Vector3); r.append(d)
	return r


## O que ha para descobrir comenta-se uma vez so
func _repara() -> void:
	var p := peixe.global_position
	for q: Node3D in perolas:
		if q.get_meta(&"livre") and p.distance_to(q.global_position + Vector3.UP * .25) < .95:
			q.set_meta(&"livre", false); q.apanha(); apanhadas += 1; objetivo(); if apanhadas == perolas.size(): _comenta("Você", "Achei todas as pérolas!")
	for k: Array in [["arco", 5.0, "Que arco enorme!"], ["naufragio", 7.0, "Um barco muito antigo..."], ["jardim", 6.0, "Uau! Que lugar lindo!"], ["subida", 3.0, "Dá para voltar por aqui."]]:
		if not visto.has(k[0]) and p.distance_to(_marca(k[0])) < float(k[1]): visto[k[0]] = true; _comenta("Você", k[2])
	if recife.has_method("assusta"): recife.assusta(p)


func _comenta(nome: String, texto: String) -> void:
	tela.diz(nome, texto); await get_tree().create_timer(2.6).timeout
	if not _falando: tela.diz("", "")


func _volta() -> void:
	_falando = true; objetivo(); peixe.set_physics_process(false); modo = "sobe"; await _clarao().finished
	peixe.hide(); recife.hide(); recife.process_mode = Node.PROCESS_MODE_DISABLED; _sol_de_cima(true); vila.exterior.show(); mar.farol.show(); barco.show(); vila.get_node("Mar").show(); vila.mico.show(); vila.menino.show(); camera.set_physics_process(false); _plano.environment = null
	manha._poses[vila.menino].alvo = mar.SENTADO.merged(manha.TRABALHA, true); manha._poe(vila.menino, Vector3(-.12, .06, 1.02)); manha._poe(vila.mico, Vector3(-.1, .62, -.72), PI); manha._mostra(Vector3(-2.3, 1.75, -1.1), Vector3(-.1, .9, .35), 0.0, 44.0); _clarao(0.0, 1.0)
	await _fala("Mico", "Você sumiu! E voltou todo molhado!", 2.8); await _fala("Você", "Caju, eu virei um peixe de verdade!", 2.8); await _fala("Mico", "E eu perdi isso?", 2.2); modo = "fim"; objetivo(); voltou.emit()


## --- brilho ---
## Uma luz suave que cobre a tela devagar, sem piscar
func _clarao(ate := 1.0, t := .8) -> Tween:
	var w := create_tween().set_trans(Tween.TRANS_SINE); w.tween_property(_claro, "color:a", ate, t); return w


func _faz_aneis(onde: Vector3) -> void:
	for i in 3:
		var a := MeshInstance3D.new(); var t := TorusMesh.new(); t.inner_radius = .62 + i * .16; t.outer_radius = t.inner_radius + .018; t.rings = 64; t.ring_segments = 6; a.mesh = t
		var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.albedo_color = Color("bff4ff"); m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; a.material_override = m; a.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(a); a.global_position = onde; a.rotation = Vector3(.5 + i * .5, i, .3); a.scale = Vector3.ONE * .05; create_tween().tween_property(a, "scale", Vector3.ONE, 1.6 + i * .3).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT); _aneis.append(a)


func _gira_aneis(dt: float) -> void:
	for i in _aneis.size(): if is_instance_valid(_aneis[i]): _aneis[i].rotate_y(dt * (1.4 + i * .7)); _aneis[i].rotate_x(dt * (.9 - i * .5))


func _bolhas(onde: Vector3) -> void:
	var g := CPUParticles3D.new(); g.amount = 36; g.lifetime = 3.0; g.preprocess = 1.0; g.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE; g.emission_sphere_radius = .9; g.gravity = Vector3(0, .5, 0); g.direction = Vector3.UP; g.initial_velocity_min = .2; g.initial_velocity_max = .6; g.scale_amount_min = .4; g.scale_amount_max = 1.4
	var e := SphereMesh.new(); e.radius = .025; e.height = .05; e.radial_segments = 8; e.rings = 4; var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.albedo_color = Color(.8, .96, 1, .55); m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; e.material = m; g.mesh = e
	add_child(g); g.global_position = onde - Vector3.UP * .6; get_tree().create_timer(9.0).timeout.connect(func() -> void: g.emitting = false)


func _corta(de: Vector3, para: Vector3, campo: float) -> void:
	_plano.global_transform = Transform3D(Basis.IDENTITY, de).looking_at(para); _plano.fov = campo; _plano.reset_physics_interpolation(); _plano.current = true


func _fala(nome: String, texto: String, t := 2.6) -> void:
	var c: ModeloPersonagem = manha._corpo(vila.mico if nome == "Mico" else vila.menino)
	if c.cara: c.cara.falar(texto, t)
	tela.diz(nome, texto); await get_tree().create_timer(t).timeout; tela.diz("", ""); await get_tree().create_timer(.18).timeout
