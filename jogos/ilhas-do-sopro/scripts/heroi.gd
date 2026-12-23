extends CharacterBody3D
## Nilo. O comando vem de Entrada (toque) somado a teclado e comando.

signal girou(pos: Vector3)

const Arte := preload("res://scripts/arte.gd")
const VEL := 6.2
const SALTO := 8.4
const GRAVIDADE := 21.0
const ALCANCE := 1.9

var toque_eixo := Vector2.ZERO
## Os pedidos ficam guardados: um toque mais curto que um quadro nao se perde.
var toque_salto := false:
	set(v):
		if v and not toque_salto:
			_pedido = 0.13
		toque_salto = v
var toque_girar := false:
	set(v):
		if v and not toque_girar:
			_pedido_giro = 0.13
		toque_girar = v
var camera: Camera3D
var bloqueado := false
var planando := false
var giros := 0
var modelo: Node3D
var _p: Dictionary = {}
var _solo := 0.0
var _pedido := 0.0
var _pedido_giro := 0.0
var _salto_antes := false
var _girar_antes := false
var _giro := 0.0
var _espera_giro := 0.0
var _voo := 0.0
var _invenc := 0.0
var _passo := 0.0
var _seguro := Vector3.ZERO
var _tempo_seguro := 0.0
var _cata: Node3D


func _ready() -> void:
	add_to_group("heroi")
	floor_max_angle = deg_to_rad(52)
	floor_snap_length = 0.35
	modelo = Arte.modelo("nilo")
	add_child(modelo)
	for n: Node3D in modelo.find_children("*", "MeshInstance3D", true, false):
		_p[String(n.name)] = n
	_cata = Arte.modelo("cata_vento")
	var helice := Node3D.new()
	helice.name = "Helice"
	helice.position = Vector3(0, 0.42, -0.1)
	for i in 4:
		var pa := MeshInstance3D.new()
		var q := PrismMesh.new()
		q.size = Vector3(0.34, 0.42, 0.03)
		pa.mesh = q
		pa.material_override = Arte.brilho([Color("ffd23f"), Color("ff8a5b")][i % 2], 0.25)
		pa.position = Vector3(0, 0.25, 0).rotated(Vector3.BACK, i * PI * 0.5)
		pa.rotation.z = i * PI * 0.5
		helice.add_child(pa)
	_cata.add_child(helice)
	_cata.position = Vector3(0, 1.65, 0)
	_cata.visible = false
	modelo.add_child(_cata)
	_seguro = global_position


func ir_para(p: Vector3) -> void:
	global_position = p
	velocity = Vector3.ZERO
	_voo = 0.0
	_seguro = p
	reset_physics_interpolation()


func lancar(destino: Vector3, tempo: float) -> void:
	velocity = (destino - global_position) / tempo + Vector3.UP * GRAVIDADE * tempo * 0.5
	_voo = tempo
	_solo = 0.0


func atingir(origem: Vector3) -> void:
	if _invenc > 0.0 or _giro > 0.0 or bloqueado:
		return
	_invenc = 1.6
	var f := global_position - origem
	f.y = 0
	velocity = f.normalized() * 7.0 + Vector3.UP * 5.0
	Som.tocar("ferir")
	if Jogo.ferir():
		Jogo.curar(Jogo.VIDA_MAX)
		Jogo.dizer("Lumi", "Respira fundo! Eu soprei-te de volta.")
		ir_para(Jogo.ponto if Jogo.tem_ponto else _seguro)


func a_girar() -> bool:
	return _giro > 0.0


func _physics_process(delta: float) -> void:
	var eixo := toque_eixo + Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
	eixo += Vector2(float(Input.is_physical_key_pressed(KEY_D)) - float(Input.is_physical_key_pressed(KEY_A)),
		float(Input.is_physical_key_pressed(KEY_S)) - float(Input.is_physical_key_pressed(KEY_W)))
	eixo = eixo.limit_length()
	var salto := toque_salto or Input.is_physical_key_pressed(KEY_SPACE) or Input.is_joy_button_pressed(0, JOY_BUTTON_A)
	var girar := toque_girar or Input.is_physical_key_pressed(KEY_J) or Input.is_joy_button_pressed(0, JOY_BUTTON_X)
	if bloqueado:
		eixo = Vector2.ZERO
		salto = false
		girar = false
		_pedido = 0.0
		_pedido_giro = 0.0
	_pedido = 0.13 if salto and not _salto_antes else _pedido - delta
	_pedido_giro = 0.13 if girar and not _girar_antes else _pedido_giro - delta
	_solo = 0.12 if is_on_floor() and _voo <= 0.0 else _solo - delta
	_invenc -= delta
	_espera_giro -= delta
	_giro -= delta
	_voo -= delta
	if is_on_floor() and _voo < -0.05:
		_voo = 0.0

	velocity.y -= GRAVIDADE * delta
	if _voo <= 0.0:
		if _pedido > 0.0 and _solo > 0.0:
			velocity.y = SALTO
			_pedido = 0.0
			_solo = 0.0
			Som.tocar("salto")
		if not salto and _salto_antes and velocity.y > 3.0:
			velocity.y *= 0.5
		var era := planando
		planando = Jogo.cata_vento and salto and velocity.y < 0.5 and not is_on_floor() and _solo <= 0.0
		if planando:
			velocity.y = maxf(velocity.y, -1.8)
			if not era:
				Som.tocar("planar")
		var alvo := Vector3(eixo.x, 0, eixo.y) * VEL * (1.2 if planando else 1.0)
		var plano := Vector3(velocity.x, 0, velocity.z)
		plano = plano.lerp(alvo, 1.0 - exp(-(14.0 if is_on_floor() else 7.0) * delta))
		velocity.x = plano.x
		velocity.z = plano.z
	else:
		planando = false
	if _pedido_giro > 0.0 and _espera_giro <= 0.0:
		_pedido_giro = 0.0
		_giro = 0.42
		giros += 1
		_espera_giro = 0.55
		if not is_on_floor() and _voo <= 0.0:
			velocity.y = maxf(velocity.y, 2.0)
		Som.tocar("girar")
		girou.emit(global_position)
	_salto_antes = salto
	_girar_antes = girar
	# Encostado a uma parede ingreme, empurrar contra ela nao pode dar altura.
	if is_on_wall_only():
		var n := get_wall_normal()
		n.y = 0.0
		n = n.normalized()
		velocity -= n * minf(velocity.dot(n), 0.0)
	var subida := velocity.y
	move_and_slide()
	if not is_on_floor():
		velocity.y = minf(velocity.y, subida)
	if _giro > 0.0:
		get_tree().call_group("giravel", "ao_girar", self)
	_guardar_seguro(delta)
	if global_position.y < -0.6:
		Som.tocar("poof", 0.8)
		ir_para(_seguro + Vector3.UP * 0.3)
	_animar(delta)


func _guardar_seguro(delta: float) -> void:
	_tempo_seguro -= delta
	if _tempo_seguro > 0.0 or not is_on_floor() or global_position.y < 0.6:
		return
	var c := get_last_slide_collision()
	if c and c.get_collider() is StaticBody3D and not c.get_collider() is AnimatableBody3D and c.get_normal().y > 0.9:
		_seguro = global_position
		_tempo_seguro = 0.4
		if _seguro.distance_to(Jogo.ponto) > 12.0:
			Jogo.definir_ponto(_seguro)


func _animar(delta: float) -> void:
	var v := Vector2(velocity.x, velocity.z).length()
	if v > 0.6:
		modelo.rotation.y = lerp_angle(modelo.rotation.y, atan2(-velocity.x, -velocity.z), 1.0 - exp(-14.0 * delta))
	var antes := sin(_passo)
	_passo += v * delta * 1.9
	var b := sin(_passo) * clampf(v / VEL, 0, 1)
	var chao := is_on_floor()
	if chao and v > 2.0 and signf(antes) != signf(sin(_passo)):
		Som.tocar("passo", randf_range(0.9, 1.1))
	_p.PernaE.rotation.x = b * 0.95 if chao else 0.5
	_p.PernaD.rotation.x = -b * 0.95 if chao else -0.4
	var cima := planando or _voo > 0.0
	_p.BracoE.rotation = Vector3(2.7, 0, 0.3) if cima else Vector3(-b * 0.9, 0, 0.0 if chao else -0.9)
	_p.BracoD.rotation = Vector3(2.7, 0, -0.3) if cima else Vector3(b * 0.9, 0, 0.0 if chao else 0.9)
	_p.Corpo.position.y = 0.42 + absf(cos(_passo)) * 0.04 * clampf(v / VEL, 0, 1) + sin(Time.get_ticks_msec() * 0.003) * 0.008
	_p.Corpo.rotation.x = -clampf(v / VEL, 0, 1) * 0.14
	var t := Time.get_ticks_msec() * 0.006
	_p.Cachecol1.rotation = Vector3(-0.75 + v * 0.13 - clampf(velocity.y, -8, 8) * 0.06, sin(t) * 0.25, 0)
	_p.Cachecol2.rotation = Vector3(-0.35 + v * 0.05, sin(t - 0.9) * 0.4, 0)
	if _giro > 0.0:
		_p.Corpo.rotation.y = (0.42 - _giro) / 0.42 * TAU * 2.0
		_p.Cachecol1.rotation = Vector3(0.15, 0, 0)
		_p.Cachecol2.rotation = Vector3.ZERO
		_p.Cachecol1.scale = Vector3.ONE * 1.7
	else:
		_p.Corpo.rotation.y = 0.0
		_p.Cachecol1.scale = Vector3.ONE
	_cata.visible = planando
	if planando:
		_cata.get_node("Helice").rotation.z += delta * 14.0
	modelo.visible = _invenc <= 0.0 or fmod(_invenc, 0.16) < 0.1
