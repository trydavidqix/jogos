extends Node3D
## Passeio livre para testar (nao faz parte da historia): todos os lugares no mesmo mundo, com mapa e teletransporte.
## godot --path . res://mundo/dev.tscn    M mapa, 1 a 7 lugares, V voar, N hora do dia
const MEIO := Vector3(-64, 0, 700)      ## a cidade, onde a historia a poe
const FAROL := Vector3(-38, 0, 420)
const TORRE := Vector3(-38, 60, 760)
const FUNDO := Vector3(900, 0, 900)
## nome: [zona, marcador ou ponto, metros do mapa, frente]
const LUGARES := [
	["Porto e vila", &"vila", Vector3(-5, 1.7, 5), 62.0, 0.0], ["Quarto do menino", &"quarto", Vector3.ZERO, 62.0, PI],
	["Ilha do farol", &"farol", Vector3(5.2, 1.21, 13.4), 60.0, PI], ["Dentro do farol", &"torre", "entrada", 14.0, 0.0],
	["Cidade: cais", &"cidade", "desembarque", 130.0, PI], ["Cidade: praça", &"cidade", "praca", 130.0, PI], ["Fundo do mar", &"recife", "chegada", 90.0, 0.0],
]
const HORAS := ["Dia", "Entardecer", "Noite"]
const JOGO := preload("res://mundo/jogo.gd")
var porto: Node3D
var vila: Node3D
var relogio := preload("res://ceu/hora.gd").new()
var dupla: Node = load("res://dupla/dupla.gd").new()
var zonas := {}
var zona := &"vila"
var aberto := false
var voando := false
var hora := 0
var mapa := Camera3D.new()
var capa := CanvasLayer.new()
var aviso := Label.new()
var painel := PanelContainer.new()
var marca := Label.new()
var peixe: Node3D
var olho: CameraOrbital  ## camera do peixe
var _arrasto := false
var _andou := 0.0


func _ready() -> void:
	porto = preload("res://mundo/porto.tscn").instantiate(); porto.process_mode = Node.PROCESS_MODE_PAUSABLE; dupla.process_mode = Node.PROCESS_MODE_PAUSABLE; add_child(porto); vila = porto.vila; porto.add_child(relogio)
	zonas[&"vila"] = vila.exterior; zonas[&"quarto"] = vila.quarto
	_abre_a_baia(); add_child(dupla); dupla.preparar(vila.menino, vila.mico, vila.camera); dupla.ativa = true
	mapa.projection = Camera3D.PROJECTION_ORTHOGONAL; mapa.rotation.x = -PI * .5; mapa.near = .5; mapa.far = 900.0
	var ar := Environment.new(); ar.background_mode = Environment.BG_COLOR; ar.background_color = Color("2f7f8f"); ar.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; ar.ambient_light_color = Color("dfe8ea"); ar.ambient_light_energy = .7; ar.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	mapa.environment = ar; add_child(mapa); _interface()


## As paredes da baia sao da historia; aqui pode-se nadar para fora
func _abre_a_baia() -> void:
	for f: Node in vila.solido.get_children():
		var c := f as CollisionShape3D
		if c and c.shape is BoxShape3D and (c.shape as BoxShape3D).size.y > 100.0: c.disabled = true


func _interface() -> void:
	add_child(capa); capa.layer = 20
	for l: Label in [aviso, marca]: l.add_theme_font_size_override("font_size", 24); l.add_theme_color_override("font_outline_color", Color(0, 0, 0, .8)); l.add_theme_constant_override("outline_size", 8); capa.add_child(l)
	aviso.position = Vector2(24, 20); marca.text = "◆ Você"; marca.modulate = Color("ffd34d"); marca.hide()
	var lista := VBoxContainer.new(); painel.add_child(lista); painel.position = Vector2(24, 96); painel.hide(); capa.add_child(painel)
	for i in LUGARES.size():
		var b := Button.new(); b.text = "%d  %s" % [i + 1, LUGARES[i][0]]; b.alignment = HORIZONTAL_ALIGNMENT_LEFT; b.focus_mode = Control.FOCUS_NONE; b.custom_minimum_size = Vector2(300, 46); b.add_theme_font_size_override("font_size", 24)
		b.pressed.connect(ir.bind(i)); lista.add_child(b)
	_escreve()


func _escreve() -> void:
	aviso.text = "MAPA   arraste ou WASD para mover, roda para aproximar, clique para ir até lá, M fecha" if aberto else "DEV   M mapa   1 a 7 lugares   V voar%s   N hora: %s" % [" (ligado: Espaço sobe, Ctrl desce, Shift rápido)" if voando else "", HORAS[hora]]


func _cria(z: StringName) -> Node3D:
	if zonas.has(z): return zonas[z]
	var n: Node3D
	match z:
		&"farol": n = load("res://mundo/farol/ilha_farol.gd").new(); n.position = FAROL; n.rotation.y = PI
		&"torre": n = load("res://mundo/farol/interior_farol.gd").new(); n.position = TORRE
		&"cidade": n = load("res://mundo/cidade/cidade.gd").new(); n.position = MEIO; n.rotation.y = PI
		&"recife": n = load("res://mundo/recife/recife.gd").new(); n.position = FUNDO
	n.name = "Dev_" + z; n.process_mode = Node.PROCESS_MODE_PAUSABLE; add_child(n); zonas[z] = n
	if z == &"cidade": _povoa(n)
	return n


## A mesma gente que a historia poe na cidade
func _povoa(cidade: Node3D) -> void:
	var c: GDScript = load("res://historia/chegada.gd"); var quem: Array = c.LUGARES.duplicate(); quem.append("redeiro")
	for i in quem.size():
		if not ResourceLoader.exists("res://personagens/%s.glb" % quem[i]): continue  ## modelo ainda por fazer
		var f: Array = c.GENTE[quem[i]]; var no := cidade.get_node("gente%d" % i if i < c.LUGARES.size() else "pescador") as Node3D; var m := Morador.new(); m.name = "Pessoa%d" % i
		m.add_child(JOGO._capsula(f[0], f[1])); JOGO.veste(m, "res://personagens/%s.glb" % quem[i], f[2], .7, 1.85); m.position = cidade.to_local(no.global_position + Vector3.UP * .06); m.rotation.y = -cidade.rotation.y; cidade.add_child(m)
		var olha := -no.global_basis.z; m.angulo_frente = atan2(-olha.x, -olha.z); m.corpo.rotation.y = m.angulo_frente; vila.camera.braco.add_excluded_object(m.get_rid())


## No fundo do mar quem nada e o peixe, como na historia
func _vira_peixe(onde: Vector3) -> void:
	if peixe == null:
		peixe = load("res://peixe/nado.gd").new(); peixe.process_mode = Node.PROCESS_MODE_PAUSABLE; add_child(peixe); peixe.superficie = FUNDO.y - .8; peixe.centro = FUNDO; peixe.bacia = Vector2(39, 30)
		peixe.corpo.add_child(load("res://peixe/modelo_peixe.gd").new()); var r := []
		for c: Dictionary in zonas[&"recife"].correntes: var d := c.duplicate(); d.centro = zonas[&"recife"].global_transform * (c.centro as Vector3); r.append(d)
		peixe.correntes = r; olho = CameraOrbital.new(); olho.process_mode = Node.PROCESS_MODE_PAUSABLE; olho.alvo = peixe; olho.deslocamento_alvo = Vector3(0, .35, 0); olho.distancia_base = 1.9; olho.distancia_min = 1.3; olho.distancia_max = 4.5; olho.inclinacao_padrao_graus = -12.0; add_child(olho); peixe.camera = olho; olho.camera.environment = zonas[&"recife"].ambiente()
	peixe.global_position = onde; peixe.reset_physics_interpolation(); olho.teletransportar(); olho.camera.current = true


func _quem() -> Node3D: return peixe if zona == &"recife" else vila.menino


## Leva os dois para um lugar da lista
func ir(i: int) -> void:
	var l: Array = LUGARES[i]; var z: StringName = l[1]; var n := _cria(z)
	await get_tree().physics_frame; await get_tree().physics_frame
	if vila.dentro and z != &"quarto": vila.mudar(false)
	zona = z; _mostra_zonas(); fecha()
	if z == &"quarto": voa(false); vila.mudar(true); return
	voa(false)
	var onde: Vector3 = (n.get_node(l[2]) as Node3D).global_position if l[2] is String else (l[2] if z == &"vila" else n.global_transform * (l[2] as Vector3))
	if z == &"recife": _vira_peixe(onde + Vector3.UP * 1.2)
	else: poe(onde + Vector3(0, .1, 0), l[4])


func _mostra_zonas() -> void:
	for z: StringName in zonas:
		if z != &"quarto" and z != &"vila": zonas[z].visible = z == zona
	vila.exterior.visible = zona == &"vila"
	for m: Morador in porto.moradores: m.visible = zona == &"vila"
	(vila.get_node("Mar") as Node3D).visible = zona != &"recife" and zona != &"torre"
	for s: Node in vila.get_children(): if s is DirectionalLight3D: s.visible = zona != &"recife"
	var mar := zona == &"recife"; dupla.ativa = not mar
	for q: CharacterBody3D in [vila.menino, vila.mico]: q.visible = not mar; q.process_mode = Node.PROCESS_MODE_DISABLED if mar else Node.PROCESS_MODE_INHERIT
	vila.camera.process_mode = Node.PROCESS_MODE_DISABLED if mar else Node.PROCESS_MODE_INHERIT
	if peixe: peixe.visible = mar
	for x: Node in [peixe, olho]: if x: x.process_mode = Node.PROCESS_MODE_PAUSABLE if mar else Node.PROCESS_MODE_DISABLED


func poe(onde: Vector3, frente := 0.0) -> void:
	var lado := Vector3(.9, .1, .3).rotated(Vector3.UP, frente)
	for q: CharacterBody3D in [vila.menino, vila.mico]:
		q.velocity = Vector3.ZERO; q.global_position = onde + (lado if q == vila.mico else Vector3.ZERO); q.reset_physics_interpolation()
	vila.menino.angulo_frente = frente + PI; vila.camera._guinada = frente; vila.camera._inclinacao = -.2; vila.camera.teletransportar(); vila.camera.camera.current = true; vila.mico.camera = vila.camera.camera


func voa(sim: bool) -> void:
	if sim and dupla.atual() != &"menino": dupla.controlar(&"menino")
	voando = sim; dupla.ativa = not sim; dupla.set_physics_process(not sim); vila.menino.set_physics_process(not sim); vila.menino.velocity = Vector3.ZERO; _escreve()


func abre() -> void:
	if vila.dentro: vila.mudar(false); zona = &"vila"; _mostra_zonas()
	aberto = true; var p: Vector3 = _quem().global_position; mapa.size = 60.0
	for l: Array in LUGARES: if l[1] == zona: mapa.size = l[3]
	mapa.global_position = Vector3(p.x, p.y + (3.2 if zona == &"torre" else 300.0), p.z); mapa.reset_physics_interpolation(); mapa.current = true
	get_tree().paused = true; painel.show(); marca.show(); Input.mouse_mode = Input.MOUSE_MODE_VISIBLE; _escreve()


func fecha() -> void:
	if not aberto: return
	aberto = false; get_tree().paused = false; painel.hide(); marca.hide(); (olho if zona == &"recife" else vila.camera).camera.current = true; _escreve()


## Clique no mapa: cai no chao mais alto daquele ponto; sem chao, cai na agua
func _clica(p: Vector2) -> void:
	var de := mapa.project_ray_origin(p); var r := PhysicsRayQueryParameters3D.create(de, de + Vector3.DOWN * 420.0, 1); r.exclude = [vila.menino.get_rid(), vila.mico.get_rid()]
	fecha(); await get_tree().physics_frame
	var b := get_world_3d().direct_space_state.intersect_ray(r); var y: float = b.position.y if not b.is_empty() else 0.0
	if zona == &"recife": _vira_peixe(Vector3(de.x, minf(y + 1.0, FUNDO.y - 1.2), de.z))
	else: poe(Vector3(de.x, y + (1.2 if voando else .1), de.z), vila.camera._guinada)


func _input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and not e.echo:
		if e.keycode == KEY_M:
			if aberto: fecha()
			else: abre()
		elif e.keycode == KEY_ESCAPE and aberto: fecha()
		elif e.keycode >= KEY_1 and e.keycode < KEY_1 + LUGARES.size(): get_tree().paused = false; ir(e.keycode - KEY_1)
		elif e.keycode == KEY_V and not aberto and not vila.dentro and zona != &"recife": voa(not voando)
		elif e.keycode == KEY_N and not aberto: hora = (hora + 1) % 3; relogio.hora(porto, float(hora), 1.0); _escreve()


func _unhandled_input(e: InputEvent) -> void:
	if not aberto: return
	if e is InputEventMouseButton:
		if e.button_index == MOUSE_BUTTON_WHEEL_UP: mapa.size = maxf(mapa.size * .88, 6.0)
		elif e.button_index == MOUSE_BUTTON_WHEEL_DOWN: mapa.size = minf(mapa.size * 1.14, 420.0)
		elif e.button_index == MOUSE_BUTTON_LEFT:
			if e.pressed: _arrasto = true; _andou = 0.0
			elif _arrasto:
				_arrasto = false
				if _andou < 8.0: _clica(e.position)
	elif e is InputEventMouseMotion and _arrasto:
		_andou += e.relative.length(); var k: float = mapa.size / get_viewport().get_visible_rect().size.y
		if _andou >= 8.0: mapa.position -= Vector3(e.relative.x, 0, e.relative.y) * k; mapa.reset_physics_interpolation()
	get_viewport().set_input_as_handled()


func _process(dt: float) -> void:
	if not aberto: return
	var d := Input.get_vector(&"mover_esquerda", &"mover_direita", &"mover_frente", &"mover_tras"); mapa.position += Vector3(d.x, 0, d.y) * mapa.size * dt; mapa.reset_physics_interpolation()
	marca.position = mapa.unproject_position(_quem().global_position) - Vector2(10, 18)


func _physics_process(dt: float) -> void:
	if not voando or aberto: return
	var d := Input.get_vector(&"mover_esquerda", &"mover_direita", &"mover_frente", &"mover_tras"); var c: Camera3D = vila.camera.camera
	var v := c.global_basis * Vector3(d.x, 0, d.y); v.y += float(Input.is_key_pressed(KEY_SPACE)) - float(Input.is_key_pressed(KEY_CTRL))
	vila.menino.global_position += v * dt * (32.0 if Input.is_key_pressed(KEY_SHIFT) else 9.0)
