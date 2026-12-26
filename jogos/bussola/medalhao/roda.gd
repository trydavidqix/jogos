class_name RodaCriaturas
extends CanvasLayer
## Roda do Medalhao das Criaturas: aponta-se com o direcional ou o rato, confirma-se com "agir".
## As pecas sao 3D (o mesmo medalhao que o menino segura), com camara plana: 1 unidade = 100 pixels do desenho.
signal escolheu(forma: StringName)
signal fechou

const MEDIDA := Vector2(1600, 900)
const CENTRO := Vector2(535, 482)
const RAIO := 2.46
const PAPEL := Color("fff0c8")
const TINTA := Color("4a2c1a")
const TURQUESA := Color("5ff0e6")
const LIVRES := [&"peixe"]
const FORMAS := [&"peixe", &"gaivota", &"caranguejo", &"misterio", &"golfinho", &"macaco", &"tartaruga", &"misterio"]
const BICHO := {&"peixe": 1, &"gaivota": 0, &"caranguejo": 3, &"golfinho": 5, &"macaco": 4, &"tartaruga": 2}

var aberta := false
var qual := 0
var _tela := Control.new()       ## o pergaminho e o que fica por baixo do bronze
var _frente := Control.new()     ## letras, cartao e botoes
var _janela := SubViewport.new()
var _bronze := TextureRect.new()
var _discos: Array[Node3D] = []
var _cadeados: Array[Node3D] = []
var _estrela: Node3D
var _centro: Node3D
var _peixe: Node3D
var _t := 0.0
var _abre := 0.0
var _abano := 0.0
var _feito := false
var _rato := Input.MOUSE_MODE_VISIBLE
var _preso := true
var _meio := "F"
var _fonte := FontVariation.new()
var _sim := Rect2()
var _nao := Rect2()


func _ready() -> void:
	layer = 16; hide(); _fonte.base_font = ThemeDB.fallback_font; _fonte.variation_embolden = .6
	var noite := ColorRect.new(); noite.color = Color(.03, .05, .08, .62); noite.set_anchors_preset(Control.PRESET_FULL_RECT); add_child(noite)
	var folha := ColorRect.new(); folha.position = Vector2(120, 62); folha.size = Vector2(1360, 790); var pano := ShaderMaterial.new(); pano.shader = preload("res://medalhao/pergaminho.gdshader"); pano.set_shader_parameter("medida", folha.size); folha.material = pano
	_tela.size = MEDIDA; add_child(_tela); _tela.add_child(folha)
	var brilho := Control.new(); brilho.size = MEDIDA; brilho.draw.connect(_desenha_brilho.bind(brilho)); brilho.name = "Brilho"; _tela.add_child(brilho)
	_janela.own_world_3d = true; _janela.transparent_bg = true; _janela.msaa_3d = Viewport.MSAA_4X; _janela.render_target_update_mode = SubViewport.UPDATE_DISABLED; add_child(_janela)
	_bronze.texture = _janela.get_texture(); _bronze.size = MEDIDA; _bronze.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; _tela.add_child(_bronze)
	_frente.size = MEDIDA; _frente.draw.connect(_desenha_frente); _tela.add_child(_frente); _monta()


## Pixel do desenho -> sitio no mundo do bronze
func _onde(p: Vector2, z := 0.0) -> Vector3: return Vector3((p.x - MEDIDA.x * .5) / 100.0, (MEDIDA.y * .5 - p.y) / 100.0, z)
func _disco(i: int) -> Vector2: return CENTRO + Vector2(sin(TAU * i / 8.0), -cos(TAU * i / 8.0)) * RAIO * 100.0
func livre(i: int) -> bool: return FORMAS[i] in LIVRES


func _monta() -> void:
	var k := Camera3D.new(); k.projection = Camera3D.PROJECTION_ORTHOGONAL; k.size = 9.0; k.position.z = 12.0; k.near = .5; k.far = 30.0; _janela.add_child(k)
	var am := Environment.new(); am.background_mode = Environment.BG_CLEAR_COLOR; am.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; am.ambient_light_color = Color("ffe2bd"); am.ambient_light_energy = .38; am.tonemap_mode = Environment.TONE_MAPPER_ACES
	var mundo := WorldEnvironment.new(); mundo.environment = am; _janela.add_child(mundo)
	var sol := DirectionalLight3D.new(); sol.rotation = Vector3(-.75, -.6, 0); sol.light_color = Color("ffe9c4"); sol.light_energy = .72; sol.shadow_enabled = true; sol.directional_shadow_max_distance = 30.0; _janela.add_child(sol)
	var o: Object = preload("res://historia/pecas_farol.gd").new(); var x := Vector3.RIGHT; var z := Vector3.BACK
	_centro = o.medalhao(); _centro.scale = Vector3.ONE * 1.32; _centro.position = _onde(CENTRO, .1); _janela.add_child(_centro)
	# aro que prende os oito discos, com cravos
	var aro := Node3D.new(); aro.position = _onde(CENTRO, -.35); _janela.add_child(aro); o.camada = 5
	for q: Array in [[RAIO - .13, .055, "8a5a2c"], [RAIO + .13, .055, "8a5a2c"], [RAIO, .1, "5d3a1e"]]:
		for i in 96:
			var a := TAU * i / 96; var b := TAU * (i + 1) / 96; o.tubo(Vector3(sin(a), cos(a), 0) * q[0], Vector3(sin(b), cos(b), 0) * q[0], q[1], q[2], 8)
	for i in 8:
		var a := TAU * (i + .5) / 8; o.bola(Vector3(sin(a), cos(a), 0) * RAIO + z * .06, Vector3.ONE * .13, "e0ab55", 12)
	o.juntar(aro, "Aro")
	for i in 8:
		var d := Node3D.new(); d.position = _onde(_disco(i)); _janela.add_child(d); _discos.append(d); var sim := livre(i); o.camada = 5
		o.local(Vector3.ZERO, Basis(x, PI * .5)); o.torno(Vector3.ZERO, [-.1, .5, -.05, .62, .04, .66, .12, .62, .13, .54, .07, .5], "d99a45" if sim else "6b4626", 44); o.volta()
		o.local(Vector3.ZERO, Basis(x, PI * .5)); o.torno(Vector3.ZERO, [.0, .53, .1, .5, .115, .02], "0f7f93" if sim else "24170f", 44); o.volta(); o.camada = 5
		for j in 16: var a := TAU * j / 16; o.bola(Vector3(sin(a) * .585, cos(a) * .585, .12), Vector3.ONE * .024, "ffe0a0" if sim else "8a6238", 6)
		if BICHO.has(FORMAS[i]): o.local(Vector3(0, -.02, .14), Basis.from_scale(Vector3(2.3, 2.3, 1.6))); o._bicho(BICHO[FORMAS[i]], "e9fff8" if sim else "a87c49"); o.volta()
		var p := Node3D.new(); d.add_child(p); o.juntar(p, "Disco")
		if not sim:
			(p.get_child(0) as MeshInstance3D).set_meta(&"escuro", true)
			var c := Node3D.new(); c.position = Vector3(.43, -.43, .55); d.add_child(c); _cadeados.append(c)
			o.caixa(Vector3(0, -.05, 0), Vector3(.28, .22, .12), "d99a45", .03); o.caixa(Vector3(0, -.05, .062), Vector3(.06, .09, .02), "4a2c1a")
			var antes := Vector3(-.09, .05, 0)
			for j in range(1, 11): var a := PI * j / 10; var q := Vector3(-cos(a) * .09, .08 + sin(a) * .11, 0); o.tubo(antes, q, .025, "b9874a", 7); antes = q
			o.tubo(antes, Vector3(.09, .05, 0), .025, "b9874a", 7); o.juntar(c, "Cadeado")
		else: _cadeados.append(null)
	# estrela dos ventos que marca a escolha
	_estrela = Node3D.new(); _janela.add_child(_estrela)
	for i in 8:
		var a := TAU * i / 8; var f := Vector3(sin(a), cos(a), 0); var l := Vector3(cos(a), -sin(a), 0) * .15; var ponta := f * (1.06 if i % 2 == 0 else .9)
		o.face([f * .6 + l, ponta, f * .6 + z * .1], "ffd27a", z); o.face([f * .6 - l, f * .6 + z * .1, ponta], "c17f35", z)
	o.juntar(_estrela, "Estrela")
	# cordas enroladas em dois cantos da moldura
	o.camada = 6; var cordas := Node3D.new(); _janela.add_child(cordas)
	for q: Array in [[Vector2(100, 236), Vector2(330, 44)], [Vector2(124, 262), Vector2(352, 62)], [Vector2(1500, 676), Vector2(1270, 868)], [Vector2(1476, 650), Vector2(1246, 850)]]:
		var a := _onde(q[0], 1.0); var b := _onde(q[1], 1.0); var eixo := (b - a).normalized(); var lado := eixo.cross(z)
		for fio in 3:
			var antes := Vector3.ZERO
			for j in 49:
				var u := j / 48.0; var g := u * 30.0 + TAU * fio / 3; var pt := a.lerp(b, u) + (lado * cos(g) + z * sin(g)) * .05 - Vector3.UP * .16 * sin(PI * u)
				if j: o.tubo(antes, pt, .052, ["c79a5d", "b08048", "d6ab6e"][fio], 6)
				antes = pt
		for p: Vector3 in [a, b]: # remate de fio fino nas pontas
			var f := eixo * (.13 if p == a else -.13)
			for j in 4: o.tubo(p + f * (.2 + j * .32) - lado * 0, p + f * (.44 + j * .32), .125 - .008 * (j % 2), "7a4d2a" if j % 2 else "8f5c33", 12)
	o.juntar(cordas, "Cordas"); o.camada = -1
	var modelo := Node3D.new(); modelo.position = _onde(Vector2(1175, 372), 1.5); _janela.add_child(modelo); _peixe = Node3D.new(); modelo.add_child(_peixe)
	var corpo: Node3D = preload("res://peixe/modelo_peixe.gd").new(); _peixe.add_child(corpo); _peixe.scale = Vector3.ONE * 2.15


func abrir(em: StringName = &"peixe") -> void:
	qual = maxi(0, FORMAS.find(em)); aberta = true; _feito = false; _preso = true; _abre = 0.0; _abano = 0.0; show(); _janela.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	_rato = Input.mouse_mode; Input.mouse_mode = Input.MOUSE_MODE_VISIBLE; _passo(0.0)


func fechar() -> void:
	if not aberta: return
	aberta = false; hide(); _janela.render_target_update_mode = SubViewport.UPDATE_DISABLED; Input.mouse_mode = _rato


func confirmar() -> void:
	if _feito or _abre < .8: return
	if not livre(qual): _abano = 1.0; return
	_feito = true; create_tween().tween_interval(1.0).finished.connect(func() -> void: fechar(); escolheu.emit(FORMAS[qual]))


func voltar() -> void:
	if _feito: return
	fechar(); fechou.emit()


func _input(e: InputEvent) -> void:
	if not aberta: return
	if e is InputEventKey: _meio = "F"
	elif e is InputEventJoypadButton or (e is InputEventJoypadMotion and absf(e.axis_value) > .4): _meio = Entradas.rotulo("X")
	if e is InputEventMouse and not _feito:
		var p: Vector2 = _tela.get_transform().affine_inverse() * e.position
		for i in 8: if p.distance_to(_disco(i)) < 72.0: qual = i
		if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
			if _nao.has_point(p): voltar()
			elif _sim.has_point(p) or p.distance_to(_disco(qual)) < 72.0: confirmar()
	get_viewport().set_input_as_handled()


func _process(dt: float) -> void:
	if aberta: _passo(dt)


func _passo(dt: float) -> void:
	_t += dt; _abre = minf(1.0, _abre + dt * 2.6); _abano = maxf(0.0, _abano - dt * 1.8)
	var rumo := Input.get_vector(&"mover_esquerda", &"mover_direita", &"mover_frente", &"mover_tras")
	if rumo.length() > .55 and not _feito: qual = posmod(roundi(atan2(rumo.x, -rumo.y) / (TAU / 8.0)), 8)
	var agir := Input.is_action_pressed(&"agir"); var sair := Input.is_key_pressed(KEY_ESCAPE) or Input.is_joy_button_pressed(0, JOY_BUTTON_B)
	if _preso: _preso = agir or sair
	elif agir: _preso = true; confirmar()
	elif sair: _preso = true; voltar(); return
	var v := get_viewport().get_visible_rect().size; var s := minf(v.x / MEDIDA.x, v.y / MEDIDA.y); var e := s * lerpf(.9, 1.0, ease(_abre, .3)); _tela.scale = Vector2.ONE * e; _tela.position = (v - MEDIDA * e) * .5; _tela.modulate.a = smoothstep(0.0, .7, _abre)
	var tam := Vector2i(MEDIDA * minf(s, 1.6)); if _janela.size != tam: _janela.size = tam
	_centro.rotation = Vector3(sin(_t * .7) * .1, cos(_t * .55) * .14, 0)
	for i in 8:
		var d := _discos[i]; var alvo := 1.17 if i == qual else 1.0; d.scale = d.scale.lerp(Vector3.ONE * alvo, minf(1.0, dt * 12.0 + .001)); d.position.z = .3 if i == qual else 0.0
		d.rotation = Vector3(sin(_t * 1.3 + i) * .05, cos(_t * 1.1 + i * 2.0) * .07, sin(_t * 34.0) * .07 * _abano if i == qual else 0.0)
	_estrela.position = _onde(_disco(qual), .12); _estrela.rotation.z = -_t * .22; _estrela.scale = Vector3.ONE * (1.0 + .03 * sin(_t * 2.2))
	_peixe.visible = livre(qual); _peixe.rotation = Vector3(.06 * sin(_t * .9), PI * .5 + .42 * sin(_t * .7), .05 * sin(_t * 1.3)); _peixe.position.y = .07 * sin(_t * 1.5)
	var tinta: ShaderMaterial = _peixe.get_child(0).tinta; tinta.set_shader_parameter("fase", _t * 6.0); tinta.set_shader_parameter("forca", .5)
	_tela.get_node("Brilho").queue_redraw(); _frente.queue_redraw()


func _halo(c: Control, p: Vector2, r: float, cor: Color) -> void:
	for i in 14: var u := (i + 1) / 14.0; c.draw_circle(p, r * (1.0 - u * .72), Color(cor, cor.a * u * .16))


func _desenha_brilho(c: Control) -> void:
	c.draw_circle(CENTRO + Vector2(5, 9), RAIO * 100.0 + 24.0, Color(.2, .1, .04, .13)); c.draw_circle(CENTRO + Vector2(4, 8), 142, Color(.2, .1, .04, .2))
	for i in 8: c.draw_circle(_disco(i) + Vector2(5, 9), 72, Color(.2, .1, .04, .22))
	var pulso := .8 + .2 * sin(_t * 2.0); _halo(c, _disco(0), 128 + (60 if _feito else 0), Color(TURQUESA, pulso))
	if qual != 0: _halo(c, _disco(qual), 112, Color("ffcf7a"))
	# cartao
	var r := Rect2(975, 176, 400, 432); var s := StyleBoxFlat.new(); s.bg_color = Color("f6e4b9"); s.border_color = Color("8a5a2c"); s.set_border_width_all(5); s.set_corner_radius_all(16); s.shadow_size = 10; s.shadow_offset = Vector2(3, 7); s.shadow_color = Color(.2, .1, .04, .3); c.draw_style_box(s, r)
	s = StyleBoxFlat.new(); s.draw_center = false; s.border_color = Color("c39a5e"); s.set_border_width_all(2); s.set_corner_radius_all(10); c.draw_style_box(s, r.grow(-12))
	var m := Vector2(1175, 372); var agua := livre(qual)
	for i in 26: var u := i / 25.0; c.draw_circle(m + Vector2(0, 16) * (1 - u), 122 - 58 * u, (Color("1b7f93") if agua else Color("2a2420")).lerp(Color("6fdfe0") if agua else Color("5b4c40"), u))
	c.draw_arc(m, 122, 0, TAU, 64, Color("e2f8f0") if agua else Color("8d7964"), 3.0, true); c.draw_arc(m, 108, PI * 1.08, PI * 1.42, 18, Color(1, 1, 1, .55), 7.0, true)
	if agua:
		for i in 7: var u := fmod(_t * .16 + i * .143, 1.0); c.draw_circle(m + Vector2(sin(i * 2.4 + u * 4.0) * 74, 92 - 176 * u), 3.0 + i % 3 * 2.0, Color(1, 1, 1, .5 * sin(PI * u)))


func _letra(texto: String, p: Vector2, larg: float, tam: int, cor: Color) -> void: _frente.draw_string(_fonte, Vector2(p.x - larg * .5, p.y + tam * .36), texto, HORIZONTAL_ALIGNMENT_CENTER, larg, tam, cor)


func _placa(r: Rect2, cor: Color, borda: Color, luz := 0.0) -> void:
	var s := StyleBoxFlat.new(); s.bg_color = cor; s.border_color = borda; s.set_border_width_all(4); s.set_corner_radius_all(14); s.shadow_size = roundi(8 + luz * 14); s.shadow_offset = Vector2(0, 5) * (1 - luz); s.shadow_color = Color(.15, .07, .02, .4).lerp(Color(TURQUESA, .6), luz); _frente.draw_style_box(s, r)
	for q: Vector2 in [Vector2(17, r.size.y * .5), Vector2(r.size.x - 17, r.size.y * .5)]: _frente.draw_circle(r.position + q, 5.5, borda); _frente.draw_circle(r.position + q - Vector2(1.5, 1.5), 2.2, Color(1, 1, 1, .5))


func _desenha_frente() -> void:
	_placa(Rect2(520, 34, 560, 78), Color("6d4325"), Color("d9a251")); _letra("Medalhão das Criaturas", Vector2(800, 73), 500, 38, PAPEL)
	_letra("Escolha uma forma", Vector2(1175, 148), 420, 28, TINTA)
	var sim := livre(qual); _letra("Peixe" if sim else "Ainda escondida", Vector2(1175, 214), 360, 38 if sim else 32, TINTA)
	if sim: _letra("Nada e respira", Vector2(1175, 530), 370, 29, TINTA); _letra("debaixo d'água", Vector2(1175, 566), 370, 29, TINTA)
	else: _letra("?", Vector2(1175, 372), 200, 120, Color("d9c19a")); _letra("Uma descoberta", Vector2(1175, 530), 370, 29, TINTA); _letra("para mais tarde", Vector2(1175, 566), 370, 29, TINTA)
	for i in 8: if FORMAS[i] == &"misterio": _letra("?", _disco(i) - Vector2(0, 2), 100, 56, Color("b98d55"))
	var pad := _meio != "F"; _sim = Rect2(985, 634, 380, 76); _nao = Rect2(1055, 728, 240, 60)
	_placa(_sim, Color("b8742c") if sim else Color("77685a"), Color("ffd990") if sim else Color("a59683"), (.75 + .25 * sin(_t * 2.6)) if sim else 0.0); _letra("Transformar   " + _meio, _sim.get_center(), 330, 32, PAPEL if sim else Color("cfc3b2"))
	_placa(_nao, Color("6d4325"), Color("c08d4c")); _letra("Voltar   " + (Entradas.rotulo("B") if pad else "Esc"), _nao.get_center(), 200, 25, PAPEL)
