extends "res://historia/preparativos.gd"
## A baleia colossal: passa por baixo do barco, olha para os dois e levanta ondas enormes com a cauda.
## Nao se luta com ninguem. O menino vira a proa para cada onda; o mico cuida da vela. Errar so molha.
signal apareceu
signal passou_onda(certo: bool)
signal baixou_vela
signal acalmou
const CENTRO := Vector3(260, 0, 260)
const RUMOS: Array[float] = [.0, .62, -.7, .55, -.5, 0.0]   ## de que lado vem cada onda, em relacao ao rumo
const ALTAS: Array[float] = [2.8, 3.3, 3.6, 4.0, 4.3, 5.2]
const PUXA := {&"bracoE": Vector3(.2, .75, .55), &"antebracoE": Vector3(-.1, .8, .5), &"bracoD": Vector3(-.2, .25, .9), &"antebracoD": Vector3(.1, .6, .7)}
static var baleia_molde: Script   ## so nos testes
var leva := Barco.new()
var camera := preload("res://jogador/camera.gd").new()
var bicho: Node3D
var vulto := Vector4.ZERO  ## sombra na agua: x, z, rumo, forca
var _olho := Node3D.new()  ## o que a camera segue
var quem := &"menino"
var ondas: Array = []      ## [distancia, altura, largura, rumo, contada]
var feitas := 0
var pano := 1.0            ## quanto a vela esta aberta
var _puxou := 0.0
var _aviso := 0.0
var _rota := PI
var _livre_t := 0.0
var _posa_leme: PoseAlvo
var _posa_mico: PoseAlvo
var _trocava := true
var _segue := Transform3D.IDENTITY
var _agua_grande: PlaneMesh
var _mar_no: MeshInstance3D


static func completa() -> bool: return ResourceLoader.exists("res://mundo/baleia/baleia.gd")


func _ready() -> void:
	super(); convite.palavras["vela"] = "Segure: baixar"; convite.palavras["icar"] = "Segure: subir"


## Ecra ja escuro. "antes" e a cena dos preparativos: traz o barco, os sacos e quem vai a bordo
func comeca_de(antes: Node3D) -> void:
	chegada = antes.chegada; cidade = antes.cidade; dupla = antes.dupla; grande = antes.grande; antes._bordo.clear(); antes.set_process(false); antes.set_physics_process(false); antes.convite.hide(); cidade.hide(); _gente(false); mar.barco.hide()
	for q: Node in [vila.menino, vila.mico]: for p: Node in _corpo(q).esqueleto.get_children(): if p is PoseAlvo and p.peso > 0.0: p.queue_free()
	_mar_no = vila.get_node("Mar"); _agua_grande = PlaneMesh.new(); _agua_grande.size = Vector2(1200, 1200); _agua_grande.subdivide_width = 420; _agua_grande.subdivide_depth = 420; _mar_no.mesh = _agua_grande
	leva.name = "BarcoMaior"; leva.position = CENTRO; leva.rotation.y = PI; leva.velocidade_maxima = 7.0; leva.velocidade_giro_max = .62; leva.inclinacao_curva_graus = 5.0; leva.arfagem_max_graus = 22.0; leva.adernamento_max_graus = 16.0; leva.comprimento_flutuacao = 7.5; leva.largura_flutuacao = 2.6; leva.velocidade_vertical_max = 9.0; leva.altura_mar = _altura; leva.preso_a_bordo = true; leva.vento = mar.vento
	var casco := Node3D.new(); casco.name = "Casco"; leva.add_child(casco); add_child(leva); grande.get_parent().remove_child(grande); casco.add_child(grande); grande.transform = Transform3D.IDENTITY; grande.vela(1.0); leva.controle_direto = false; leva.definir_vela(2)
	_bordo = {vila.menino: Transform3D(Basis.IDENTITY, _no_navio("leme")), vila.mico: Transform3D(Basis.IDENTITY, _no_navio("mico_vela"))}
	for q: CharacterBody3D in _bordo: q.set_physics_process(false); q.collision_layer = 0; q.collision_mask = 0; _poe(q, q.global_position); q.show()
	_posa_leme = _pose(vila.menino, LEME); _posa_mico = PoseAlvo.new(); _posa_mico.alvo = PUXA; _corpo(vila.mico).esqueleto.add_child(_posa_mico)
	leva.add_child(_olho); camera.alvo = _olho; camera.deslocamento_alvo = Vector3(0, 3.2, 0); camera.distancia_base = 12.5; camera.acompanha = true; camera.distancia_min = 9.0; camera.distancia_max = 20.0; camera.inclinacao_padrao_graus = -10.0; camera.mascara_colisao = 0; add_child(camera); camera._guinada = PI; camera.camera.fov = 62.0; camera.teletransportar(); camera.camera.current = true
	bicho = (baleia_molde if baleia_molde else load("res://mundo/baleia/baleia.gd") as Script).new(); add_child(bicho); bicho.hide()
	modo = "calma"; _falando = false; objetivo(); _navega(); tela.escurece(0.0, 1.4); await get_tree().create_timer(2.5).timeout
	await _fala("Mico", "Só água, para todo lado!", 2.4); await _fala("Você", "A agulha aponta sempre em frente.", 2.6); await get_tree().create_timer(4.0).timeout; _sobe_a_baleia()


func _solta_camera() -> void: camera.camera.current = true


func _conversa(sim: bool) -> void: _falando = sim; leva.velocidade_maxima = .5 if sim else 7.0; leva.controle_direto = not sim and quem == &"menino" and modo in ["calma", "ondas", "volta"]; objetivo()


func _navega() -> void: leva.controle_direto = quem == &"menino"


## A mesma agua que se ve: marola miuda mais as ondas grandes
func _altura(p: Vector3, _t: float) -> float:
	var h: float = mar._onda(p, _t)
	for o: Array in ondas: var u: float = (Vector2(p.x - CENTRO.x, p.z - CENTRO.z).dot(Vector2(sin(o[3]), cos(o[3]))) - o[0]) / o[2]; h += o[1] * exp(-u * u)
	return h


func objetivo() -> void:
	if _falando: tela.objetivo(""); return
	var troca := Entradas.rotulo("LB") if convite.meio == Entradas.rotulo("X") else "Q"
	match modo:
		"calma": tela.objetivo("Siga em frente: %s" % ("analógico no leme" if not Input.get_connected_joypads().is_empty() else "A e D no leme"))
		"ondas": tela.objetivo("Vire a proa de frente para a onda" if quem == &"menino" else "Aperte %s para voltar ao leme" % troca)
		"vela": tela.objetivo("Aperte %s para ser o mico" % troca if quem == &"menino" else "Baixe a vela")
		"icar": tela.objetivo("Aperte %s para ser o mico" % troca if quem == &"menino" else "Suba a vela")
		_: tela.objetivo("")


func pista() -> String: return "" if _falando or _aviso > 0.0 or quem != &"mico" else ("vela" if modo == "vela" else ("icar" if modo == "icar" else ""))


## --- a baleia ---
func _sobe_a_baleia() -> void:
	var f := leva.direcao_frente(); var l := Vector3(-f.z, 0, f.x); _rota = leva._guinada; var de := leva.position - f * 46 + l * 3; var ate := leva.position + f * 52 + l * 3; vulto = Vector4(de.x, de.z, _rota, .9)
	create_tween().tween_method(func(k: float) -> void: var o := de.lerp(ate, k); vulto = Vector4(o.x, o.z, _rota, .9 * smoothstep(0.0, .15, k) * (1.0 - smoothstep(.85, 1.0, k))), 0.0, 1.0, 8.0); await get_tree().create_timer(.8).timeout; _conversa(true); leva.maos_ocupadas = true
	var g := leva.global_transform; _mostra(leva.position - f * 24 + l * 5 + Vector3.UP * 27, leva.position + f * 6, 1.6, 60.0); await _fala("Mico", "Tem uma coisa ali embaixo!", 2.6); await _fala("Você", "É maior que o barco!", 2.4); vulto.w = 0.0
	var onde := leva.position + l * 21.0; bicho.show(); bicho.global_basis = Basis(Vector3.UP, _rota); bicho.position = onde - f * 8 + Vector3.DOWN * 17; bicho.nada(1.0)
	var w := create_tween().set_parallel(); w.tween_property(bicho, "position:x", onde.x + f.x * 20, 11.0); w.tween_property(bicho, "position:z", onde.z + f.z * 20, 11.0); w.tween_property(bicho, "position:y", -1.2, 4.6).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_OUT)
	_mostra(leva.position - l * 15 - f * 7 + Vector3.UP * 3.4, leva.position + l * 8 + f * 3 + Vector3.UP * 3.6, 0.0, 62.0); await get_tree().create_timer(4.4).timeout; bicho.sopra(); apareceu.emit(); await _fala("Mico", "UMA BALEIA!", 2.2); await get_tree().create_timer(1.2).timeout
	bicho.olha(vila.menino.global_position + Vector3.UP); var olho: Vector3 = _marca(bicho, "olho_e" if l.dot(_marca(bicho, "olho_e") - bicho.global_position) < 0.0 else "olho_d"); _mostra(olho - l * 7.5 + f * 2.5 + Vector3.UP * 1.6, olho, 0.0, 46.0); await get_tree().create_timer(1.2).timeout; bicho.pisca(); await _fala("Você", "Ela está olhando para a gente.", 2.6)
	var m: Vector3 = vila.menino.global_position; _mostra(m - l * 2.4 + f * 2.6 + Vector3.UP * 1.5, m + Vector3.UP * .9 + l * .6, 0.0, 50.0); await _fala("Você", "Ela não está brava. Só está passando.", 3.0); _bate_a_cauda(f, l)


func _bate_a_cauda(f: Vector3, l: Vector3) -> void:
	bicho.nada(1.4); bicho.position = leva.position + f * 46 + l * 24 + Vector3.DOWN * 3; bicho.global_basis = Basis(Vector3.UP, _rota); var p := leva.position; _mostra(p - f * 12 - l * 4.5 + Vector3.UP * 4.4, p + f * 30 + l * 9 + Vector3.UP * 6.0, 0.0, 58.0)
	create_tween().tween_method(bicho.cauda, 0.0, 1.0, 2.6).set_trans(Tween.TRANS_SINE); await _fala("Mico", "Olha o tamanho desse rabo!", 2.8); var bate := create_tween(); bate.tween_method(bicho.cauda, 1.0, -.35, .7).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN); await bate.finished
	create_tween().tween_property(bicho, "position:y", -26.0, 6.0).set_trans(Tween.TRANS_SINE); await _fala("Você", "Segura firme! Lá vêm as ondas!", 2.8)
	modo = "ondas"; feitas = 0; leva.maos_ocupadas = false; _solta_camera(); _conversa(false); _nova_onda(); _solto_aqui("Mico", "Vire a proa para a onda!")


## --- as ondas ---
func _nova_onda() -> void:
	var d := _rota + PI + RUMOS[feitas]; var aqui := Vector2(leva.position.x - CENTRO.x, leva.position.z - CENTRO.z)
	var rumo_onda := d + PI   # para onde ela caminha
	ondas.append([aqui.dot(Vector2(sin(rumo_onda), cos(rumo_onda))) - 82.0, ALTAS[feitas], 9.0, rumo_onda, false])


func _physics_process(dt: float) -> void:
	var segura := Input.is_action_pressed(&"agir"); convite.pedido = false; convite.salto = false; convite.queue_redraw(); _aviso -= dt; _leva_o_mar()
	if modo in ["espera", "fim"]: return
	var t := Input.is_action_pressed(&"trocar"); if t and not _trocava and not _falando and modo in ["ondas", "vela", "icar"]: _muda()
	_trocava = t
	if modo in ["vela", "icar"] and quem == &"mico" and not _falando: _puxa(dt, segura)
	else: _posa_mico.peso = move_toward(_posa_mico.peso, 0.0, dt * 3.0)
	for o: Array in ondas:
		o[0] += (9.5 if o[0] < 900 else 0.0) * dt; var aqui: float = Vector2(leva.position.x - CENTRO.x, leva.position.z - CENTRO.z).dot(Vector2(sin(o[3]), cos(o[3]))) - o[0]
		if not o[4] and aqui < 3.0: o[4] = true; _julga(o)
	ondas = ondas.filter(func(o: Array) -> bool: return Vector2(leva.position.x - CENTRO.x, leva.position.z - CENTRO.z).dot(Vector2(sin(o[3]), cos(o[3]))) - o[0] > -70.0)
	if modo == "calma": leva._guinada = lerp_angle(leva._guinada, PI, 1.0 - exp(-.25 * dt))


## Quanto a proa esta de frente para a onda
func _julga(o: Array) -> void:
	var certo := leva.direcao_frente().dot(-Vector3(sin(o[3]), 0, cos(o[3]))) > .88; feitas += 1; passou_onda.emit(certo); _respinga(certo)
	if certo: _solto_aqui("Mico", ["Isso! Por cima dela!", "Boa! Mais uma!", "Que salto!", "Uhuuu!", "Ninguém segura a gente!", "Conseguimos!"][feitas - 1])
	else: _solto_aqui("Mico", ["Splash! Tudo bem, vem outra.", "Brrr! Molhei o rabo!", "Quase! De frente fica mais fácil."][feitas % 3]); leva._adernamento = signf(sin(o[3] - leva._guinada)) * .26
	await get_tree().create_timer(2.6).timeout
	match feitas:
		3: modo = "vela"; _puxou = 0.0; _solto_aqui("Você", "O vento está forte! Mico, baixe a vela!"); _troca_modo()
		6: _acalma()
		_: _nova_onda()


func _troca_modo() -> void: _navega(); leva.controle_direto = quem == &"menino" and modo == "ondas"; objetivo()


func _muda() -> void:
	quem = &"mico" if quem == &"menino" else &"menino"; var m := quem == &"mico"; var w := create_tween().set_parallel().set_trans(Tween.TRANS_SINE)
	w.tween_property(_olho, "position", _no_navio("mico_vela") if m else Vector3.ZERO, .8); w.tween_property(camera, "deslocamento_alvo", Vector3(0, .7, 0) if m else Vector3(0, 3.2, 0), .8); w.tween_property(camera, "angulo_extra", 1.9 if m else 0.0, .8); w.tween_property(camera, "_inclinacao", deg_to_rad(-30.0 if m else -10.0), .8); camera._alinhando_manual = true; w.tween_property(camera, "distancia_min", 2.6 if m else 9.0, .8); w.tween_property(camera, "distancia_base", 3.9 if m else 12.5, .8); _troca_modo()


## O mico puxa a corda enquanto se segura o botao; largar nao desfaz
func _puxa(dt: float, segura: bool) -> void:
	_posa_mico.peso = move_toward(_posa_mico.peso, 1.0 if segura else .35, dt * 3.0); if not segura: return
	_puxou += dt / 2.6; _posa_mico.alvo = PUXA.merged({&"bracoD": Vector3(-.2, .25 + .5 * sin(_tempo * 7.0), .9), &"bracoE": Vector3(.2, .3 - .5 * sin(_tempo * 7.0), .8)}, true); pano = lerpf(1.0, .25, _puxou) if modo == "vela" else lerpf(.25, 1.0, _puxou); grande.vela(clampf(pano, 0.0, 1.0))
	if _puxou < 1.0: return
	if modo == "vela": baixou_vela.emit(); leva.definir_vela(1); modo = "ondas"; _solto_aqui("Mico", "Vela baixa! O leme é seu!"); _troca_modo(); await get_tree().create_timer(1.2).timeout; _nova_onda()
	else: leva.definir_vela(2); modo = "volta"; _despede()


func _solto_aqui(nome: String, texto: String) -> void:
	if _aviso > 0.0 and nome == "Mico" and _falando: return
	_aviso = 2.4; var c := _corpo(vila.mico if nome == "Mico" else vila.menino); if c.cara: c.cara.falar(texto, 2.2)
	tela.diz(nome, texto); await get_tree().create_timer(2.4).timeout
	if _aviso <= 0.05 and not _falando: tela.diz("", "")


## Agua a saltar da proa
func _respinga(certo: bool) -> void:
	var p := CPUParticles3D.new(); p.one_shot = true; p.explosiveness = .75; p.amount = 90 if certo else 160; p.lifetime = 1.5; p.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX; p.emission_box_extents = Vector3(1.6, .2, .8); p.direction = Vector3(0, 1, .3); p.spread = 38.0; p.initial_velocity_min = 4.0; p.initial_velocity_max = 8.5; p.gravity = Vector3(0, -11, 0); p.scale_amount_min = .06; p.scale_amount_max = .2
	var bola := SphereMesh.new(); bola.radius = .5; bola.height = 1.0; bola.radial_segments = 8; bola.rings = 4; var m := StandardMaterial3D.new(); m.albedo_color = Color(.86, .95, .95, .8); m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; bola.material = m; p.mesh = bola
	leva.add_child(p); p.position = Vector3(0, 1.0, -5.0); p.emitting = true; get_tree().create_timer(3.0).timeout.connect(p.queue_free)


## O mar acompanha o barco e conhece as ondas; o casco grande nao mostra a mancha do pequeno
func _leva_o_mar() -> void:
	if _mar_no == null: return
	_mar_no.position = Vector3(snappedf(leva.position.x, 20.0), _mar_no.position.y, snappedf(leva.position.z, 20.0)); var a: ShaderMaterial = mar._agua; if a == null: return
	var v: Array[Vector4] = []; for o: Array in ondas.slice(0, 4): v.append(Vector4(o[0], o[1], o[2], o[3]))
	a.set_shader_parameter("vagas", v.size()); while v.size() < 4: v.append(Vector4(0, 0, 1, 0))
	a.set_shader_parameter("vulto", vulto); a.set_shader_parameter("vaga", v); a.set_shader_parameter("vaga_centro", Vector2(CENTRO.x, CENTRO.z)); a.set_shader_parameter("amarra", Vector2(leva.position.x, leva.position.z)); a.set_shader_parameter("giro_amarra", leva.rotation.y + PI * .5)


func _acalma() -> void:
	acalmou.emit(); modo = "icar"; _puxou = 0.0; _solto_aqui("Você", "O mar acalmou! Mico, suba a vela!"); _troca_modo()


func _despede() -> void:
	_conversa(true); var f := leva.direcao_frente(); var l := Vector3(-f.z, 0, f.x); bicho.global_basis = Basis(Vector3.UP, leva._guinada - .5); bicho.position = leva.position + f * 30 + l * 20 + Vector3.DOWN * 7; bicho.nada(1.0); var w := create_tween().set_parallel(); w.tween_property(bicho, "position:x", (leva.position + f * 58 + l * 34).x, 11.0); w.tween_property(bicho, "position:z", (leva.position + f * 58 + l * 34).z, 11.0); w.tween_property(bicho, "position:y", -1.0, 2.6).set_trans(Tween.TRANS_SINE)
	var p := leva.position; _mostra(p - f * 9 - l * 5 + Vector3.UP * 5.4, p + f * 30 + l * 16 + Vector3.UP * 2.5, 1.6, 58.0); await get_tree().create_timer(3.0).timeout; bicho.sopra(); await _fala("Mico", "Tchau, baleia!", 2.2); var tchau := _pose(vila.menino, VIVA)
	await _fala("Você", "Boa viagem, grandona!", 2.6); _tira(tchau); await _fala("Você", "E a gente segue para a Ilha dos Sonhos.", 3.0); modo = "fim"; zarpou.emit()
