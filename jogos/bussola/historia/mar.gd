extends Node3D
## A travessia: o barco do vovo sai do porto de verdade e segue a agulha ate a luz do farol.
## Sem cronometro, sem minimapa e sem derrota: quem se perde e trazido de volta com jeito.
signal viu_a_luz
signal chegou
const FAROL_GD := "res://mundo/farol/ilha_farol.gd"
const SAIDA := Vector3(-2, 0, 112)      ## ja fora da baia, com a vila pelas costas
const FAROL := Vector3(-38, 0, 420)
const REINO := Vector3(-90, 0, 960)   ## a agulha aponta para la; o farol fica no caminho
const LARGURA := 230.0                ## quanto se pode afastar do rumo antes de o mico avisar
const SENTADO := {&"coluna": Vector3(0, 1, .12), &"coxaE": Vector3(.28, -.12, 1), &"canelaE": Vector3(.05, -1, .15), &"coxaD": Vector3(-.28, -.12, 1), &"canelaD": Vector3(-.05, -1, .15), &"bracoE": Vector3(.35, -.9, .3), &"antebracoE": Vector3(-.1, -.35, 1), &"bracoD": Vector3(-.55, -.75, -.1), &"antebracoD": Vector3(-.35, -.35, -.8)}
const VIGIA := {&"coluna": Vector3(0, 1, .45), &"coxaE": Vector3(.35, -.2, 1), &"canelaE": Vector3(.05, -1, -.7), &"coxaD": Vector3(-.35, -.2, 1), &"canelaD": Vector3(-.05, -1, -.7), &"bracoE": Vector3(.3, -.8, .6), &"bracoD": Vector3(-.3, -.8, .6)}
var historia: Node3D
var vila: Node3D
var tela: Legenda
var barco := Barco.new()
var vento := preload("res://barco/vento.gd").new()
var rumo := preload("res://navegar/rumo.gd").new()
var camera := preload("res://jogador/camera.gd").new()
var farol: Node3D
var modo := "espera"  ## espera, vela, rumo, luz, fim
var _avo: Node3D
var alvo := FAROL       ## onde esta viagem acaba
var saida := SAIDA
var avista := 220.0     ## a que distancia se ve o destino
var perto := 40.0
var cidade := false     ## segunda viagem, de dia, para a cidade portuaria
var _poses: Array[PoseAlvo] = []
## O mar troca de material com a hora do dia: usar sempre o que esta posto
var _agua: ShaderMaterial:
	get:
		if not _aberto: return null
		var a := vila.get_node("Mar").material_override as ShaderMaterial
		if a: a.set_shader_parameter("mar_alto", 1.0)
		return a
var _aberto := false
var _falando := false
var _aviso := 0.0
var _direcionais := {}


func _ready() -> void:
	process_physics_priority = 5; vila = historia.vila; tela = historia.tela


func completa() -> bool: return ResourceLoader.exists(FAROL_GD)


## Ecra ja escuro: monta tudo e abre no mar
func comecar() -> void:
	_abre_a_baia(); _abre_o_horizonte(); _aberto = true; _agua.set_shader_parameter("mar_alto", 1.0)
	vento.direcao = Vector3(-.12, 0, 1); vento.forca = 8.0; vento.rajada_amplitude = 1.2; add_child(vento); vento.add_to_group(&"vento")
	_avo = vila.get_node("BarcoAvo"); _avo.atracado = false; _avo.set_process(false); _avo.casco.transform = Transform3D.IDENTITY
	var forma := CollisionShape3D.new(); var caixa := BoxShape3D.new(); caixa.size = Vector3(1.9, 1.0, 4.6); forma.shape = caixa; forma.position.y = .45; barco.add_child(forma)
	var casco := Node3D.new(); casco.name = "Casco"; barco.add_child(casco)
	barco.name = "BarcoDoVovo"; barco.position = SAIDA; barco.rotation.y = PI; barco.velocidade_maxima = 8.5; barco.velocidade_giro_max = .8; barco.inclinacao_curva_graus = 7.0
	barco.comprimento_flutuacao = 4.2; barco.altura_mar = _onda; barco.preso_a_bordo = true; barco.vento = vento; add_child(barco)
	_avo.reparent(casco, false); _avo.transform = Transform3D(Basis(Vector3.UP, PI * .5), Vector3.ZERO); _avo.reset_physics_interpolation()
	for quem: CharacterBody3D in [vila.menino, vila.mico]:
		quem.show(); quem.velocity = Vector3.ZERO; quem.set_physics_process(false)
		var corpo: ModeloPersonagem = quem.find_children("*", "ModeloPersonagem", true, false)[0]; var pose := PoseAlvo.new()
		pose.alvo = SENTADO if quem == vila.menino else VIGIA; pose.peso = 1.0; corpo.esqueleto.add_child(pose); _poses.append(pose)
	barco.embarcar(vila.menino); vila.mico.collision_layer = 0; vila.mico.collision_mask = 0
	camera.alvo = barco; camera.deslocamento_alvo = Vector3(0, 1.7, 0); camera.distancia_base = 6.6; camera.distancia_min = 5.0; camera.distancia_max = 13.0; camera.inclinacao_padrao_graus = -19.0; camera.mascara_colisao = 0; add_child(camera)
	camera.angulo_extra = -.5; camera._guinada = PI - .5; camera.camera.fov = 62.0; camera.teletransportar(); camera.camera.current = true
	_solta_direcional(); add_child(rumo); rumo.preparar(barco, camera.camera, REINO); rumo.dicas_ligadas = false; rumo.lanterna.reparent(_avo, false); rumo.lanterna.acender()
	rumo.carta.ilhas = [{"pos": Vector2(0, 0), "raio": 34.0, "tipo": &"vila", "nome": "Nossa vila"}, {"pos": Vector2(FAROL.x, FAROL.z), "raio": 24.0, "tipo": &"farol", "nome": "Farol"}, {"pos": Vector2(150, 250), "raio": 14.0, "tipo": &"rocha", "nome": "Pedras"}, {"pos": Vector2(REINO.x, REINO.z), "raio": 44.0, "tipo": &"destino", "nome": "Reino da Torre"}]
	rumo.dica.connect(func(texto: String) -> void: _diz("Mico", texto, 3.0))
	if completa(): farol = load(FAROL_GD).new(); farol.position = FAROL; farol.rotation.y = PI; add_child(farol); farol.luz_acesa = true
	modo = "vela"; _posa(); objetivo()


## Segunda viagem: sai de novo com a vela em baixo, ecra ja escuro
func retoma(de: Vector3, para: Vector3) -> void:
	cidade = true; saida = de; alvo = para; avista = 170.0; perto = 46.0
	barco.definir_vela(0); barco.global_position = de; var d := para - de; barco._guinada = atan2(-d.x, -d.z); barco.rotation = Vector3(0, barco._guinada, 0); barco.velocidade_plana = 0.0; barco.velocity = Vector3.ZERO; barco.reset_physics_interpolation()
	for quem: CharacterBody3D in [vila.menino, vila.mico]:
		quem.show(); quem.velocity = Vector3.ZERO; quem.set_physics_process(false); quem.collision_layer = 0
		var corpo: ModeloPersonagem = quem.find_children("*", "ModeloPersonagem", true, false)[0]; var pose := PoseAlvo.new()
		pose.alvo = SENTADO if quem == vila.menino else VIGIA; pose.peso = 1.0; corpo.esqueleto.add_child(pose); _poses.append(pose)
	barco.embarcar(vila.menino); vila.mico.collision_mask = 0; barco.set_physics_process(true)
	rumo.process_mode = Node.PROCESS_MODE_INHERIT
	for c: Node in rumo.get_children(): if c is CanvasLayer or c is CanvasItem or c is Node3D: c.show()
	rumo.bussola.show(); rumo.lanterna.hide(); rumo.dicas_ligadas = false
	var ilhas: Array = rumo.carta.ilhas.duplicate(); ilhas.append({"pos": Vector2(para.x - 190.0, para.z - 90.0), "raio": 26.0, "tipo": &"vila", "nome": "Porto"}); rumo.carta.ilhas = ilhas
	camera.set_physics_process(true); camera.set_process_unhandled_input(true); camera._guinada = barco._guinada - .5; camera.teletransportar(); camera.camera.current = true
	modo = "vela"; _posa(); objetivo()


## Um plano calmo da ilha, com o barco a deslizar para o atracadouro
func _chega() -> void:
	var c := Camera3D.new(); add_child(c); rumo.bussola.hide()
	var olha := (alvo + Vector3(0, 9.5, 0)); var de := barco.position + (barco.position - alvo).normalized() * 9.0 + Vector3(5.5, 2.2, 0)
	c.fov = 58.0; c.global_position = de; c.look_at(olha); c.current = true
	create_tween().tween_property(c, "global_position", de + Vector3(-2.5, 1.4, 3.0), 7.0).set_trans(Tween.TRANS_SINE)


## A baia deixa de ter paredes; o casco amarrado deixa de existir como obstaculo
func _abre_a_baia() -> void:
	for f: Node in vila.solido.get_children():
		var c := f as CollisionShape3D
		if c == null: continue
		if c.shape is BoxShape3D and (c.shape as BoxShape3D).size.y > 100.0: c.disabled = true
		elif c.shape is ConvexPolygonShape3D:
			var meio := Vector3.ZERO; var pts: PackedVector3Array = (c.shape as ConvexPolygonShape3D).points
			for p: Vector3 in pts: meio += p / pts.size()
			if Vector2(meio.x + 5.85, meio.z - 10.85).length() < 1.0: c.disabled = true


## As serras do fundo dao a volta a baia; do lado do mar ficariam no caminho
func _abre_o_horizonte() -> void:
	var serras := vila.find_child("Serras", true, false) as MeshInstance3D
	if serras == null: return
	var nova := ArrayMesh.new()
	for s in serras.mesh.get_surface_count():
		var dados := MeshDataTool.new(); var origem := ArrayMesh.new(); origem.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, serras.mesh.surface_get_arrays(s)); dados.create_from_surface(origem, 0)
		var a: Array = serras.mesh.surface_get_arrays(s); var ficam := PackedInt32Array()
		for f in dados.get_face_count():
			var i := dados.get_face_vertex(f, 0); var j := dados.get_face_vertex(f, 1); var k := dados.get_face_vertex(f, 2)
			if dados.get_vertex(i).z < 35.0: ficam.append_array([i, j, k])
		if ficam.is_empty(): continue
		a[Mesh.ARRAY_INDEX] = ficam; nova.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a)
	serras.mesh = nova


## A mesma onda do shader da agua
func _onda(p: Vector3, _t: float) -> float:
	var t := Time.get_ticks_msec() * .001
	return .10 * sin(p.x * .25 + t * .9) + .07 * sin(p.z * .4 - t * 1.2) - .04


## No barco a cruz do comando cuida da lanterna; quem conduz e o analogico
func _solta_direcional() -> void:
	for acao: StringName in [&"mover_tras"]:
		for e: InputEvent in InputMap.action_get_events(acao):
			if e is InputEventJoypadButton: _direcionais[acao] = e; InputMap.action_erase_event(acao, e)


func _exit_tree() -> void:
	for acao: StringName in _direcionais: InputMap.action_add_event(acao, _direcionais[acao])
	_direcionais.clear()


func objetivo() -> void:
	match modo:
		"vela": tela.objetivo("Suba a vela: %s" % ("analógico para a frente" if not Input.get_connected_joypads().is_empty() else "W ou seta para cima"))
		"rumo": tela.objetivo("Siga para onde a agulha vermelha aponta")
		"luz": tela.objetivo("Vá até o porto" if cidade else "Vá até a luz")
		_: tela.objetivo("")


func _diz(nome: String, texto: String, t := 2.8) -> void:
	if _falando: return
	_falando = true; var quem: Node = vila.mico if nome == "Mico" else vila.menino
	var corpo: ModeloPersonagem = quem.find_children("*", "ModeloPersonagem", true, false)[0]
	if corpo.cara: corpo.cara.falar(texto, t)
	tela.diz(nome, texto); await get_tree().create_timer(t).timeout; tela.diz("", ""); await get_tree().create_timer(.25).timeout; _falando = false


func _posa() -> void:
	var b := barco.global_transform
	vila.menino.global_transform = b * Transform3D(Basis.IDENTITY, Vector3(0, .06, 1.02)); vila.mico.global_transform = b * Transform3D(Basis.IDENTITY, Vector3(0, .62, -1.45))
	for q: CharacterBody3D in [vila.menino, vila.mico]:
		var corpo: Node3D = q.find_children("*", "ModeloPersonagem", true, false)[0]; corpo.rotation = Vector3.ZERO


func _physics_process(dt: float) -> void:
	if modo == "espera": return
	barco.maos_ocupadas = rumo.carta.aberta; _posa()
	if _agua: _agua.set_shader_parameter("amarra", Vector2(barco.position.x, barco.position.z)); _agua.set_shader_parameter("giro_amarra", barco.rotation.y + PI * .5)
	_aviso -= dt; var p := barco.position; var para := REINO - p; para.y = 0
	if modo == "vela" and barco.posicao_vela > 0: modo = "rumo"; rumo.dicas_ligadas = true; objetivo()
	var fim_x := alvo.x if cidade else REINO.x; var fim_z := alvo.z if cidade else REINO.z; var meio := lerpf(saida.x, fim_x, clampf((p.z - saida.z) / (fim_z - saida.z), 0, 1))
	if p.z < saida.z - 14.0 or absf(p.x - meio) > (110.0 if cidade else LARGURA) or p.z > alvo.z + (-20.0 if cidade else 130.0):
		var la := alvo - p; barco._guinada = lerp_angle(barco._guinada, atan2(-la.x, -la.z), 1.0 - exp(-1.6 * dt))
		if _aviso <= 0.0: _aviso = 9.0; _diz("Mico", "Por aí não! Olha a agulha." if modo != "luz" else ("A cidade é para lá!" if cidade else "A luz ficou para trás!"))
	var falta := Vector2(p.x - alvo.x, p.z - alvo.z).length()
	if modo == "rumo" and falta < avista and not _falando: modo = "luz"; objetivo(); viu_a_luz.emit(); _diz("Mico", "Terra à vista! Uma cidade inteira!" if cidade else "Olha! Uma luz lá na frente!")
	elif modo == "luz" and falta < perto: modo = "fim"; objetivo(); barco.definir_vela(0); _chega(); chegou.emit()
