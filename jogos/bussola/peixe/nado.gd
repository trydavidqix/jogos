class_name Nado
extends CharacterBody3D
## Nado livre do peixe. Frente segue o olhar da camara; saltar sobe, `descer` desce, correr da um arranco.
## Nunca para de repente nem bate: escorrega nas pedras e volta sozinho para dentro de agua.
signal arrancou
@export var ritmo := 4.6
@export var arranco := 9.0
@export var superficie := -.45   ## o dorso nunca sai da agua
var camera: CameraOrbital
var centro := Vector3.ZERO
var bacia := Vector2.ZERO  ## meias medidas da zona onde se nada; zero = sem limite
var corpo := Node3D.new()        ## o modelo entra aqui, a olhar para -Z
var correntes: Array = []        ## {centro, meia, direcao, forca}
var vontade := Vector3.ZERO
var guinada := 0.0
var inclina := 0.0
var rola := 0.0
var fase := 0.0                  ## bater da cauda, em radianos
var esforco := 0.0               ## 0 parado, 1 a nadar, 2 no arranco
var _descanso := 0.0
var _folego := 0.0


static func garantir_acoes() -> void:
	Entradas.garantir_acoes()
	if InputMap.has_action(&"descer"): return
	InputMap.add_action(&"descer", .2)
	for t: Key in [KEY_C, KEY_CTRL]: var e := InputEventKey.new(); e.physical_keycode = t; InputMap.action_add_event(&"descer", e)
	var g := InputEventJoypadMotion.new(); g.axis = JOY_AXIS_TRIGGER_LEFT; g.axis_value = 1.0; InputMap.action_add_event(&"descer", g)


func _ready() -> void:
	garantir_acoes(); motion_mode = CharacterBody3D.MOTION_MODE_FLOATING; wall_min_slide_angle = 0.0; add_child(corpo); corpo.name = "Corpo"
	var c := CollisionShape3D.new(); var s := SphereShape3D.new(); s.radius = .28; c.shape = s; add_child(c)


func ler_vontade() -> Vector3:
	var a := Input.get_vector(&"mover_esquerda", &"mover_direita", &"mover_frente", &"mover_tras"); var g := camera._guinada if camera else guinada; var i := camera._inclinacao if camera else 0.0
	# A camara descansa um pouco de cima: esse angulo conta como olhar em frente
	var olha := Basis(Vector3.UP, g) * Basis(Vector3.RIGHT, clampf(i + deg_to_rad(12.0), -1.2, 1.2))
	var v := olha * Vector3(0, 0, a.y) + Basis(Vector3.UP, g) * Vector3(a.x, 0, 0)
	v.y += Input.get_action_strength(&"saltar") - Input.get_action_strength(&"descer")
	return v.limit_length(1.0)


## Perto da borda a mare empurra de volta, cada vez mais: nao ha parede nem saida
func corrente() -> Vector3:
	var r := Vector3.ZERO
	if bacia != Vector2.ZERO:
		var fora := Vector3(global_position.x - centro.x, 0, global_position.z - centro.z); var k := Vector2(fora.x / bacia.x, fora.z / bacia.y).length()
		if k > .86: r -= fora.normalized() * smoothstep(.86, 1.0, k) * arranco * 1.25
	for c: Dictionary in correntes:
		var d := ((global_position - (c.centro as Vector3)) / (c.meia as Vector3)).abs(); var k := maxf(d.x, maxf(d.y, d.z))
		if k < 1.0: r += (c.direcao as Vector3).normalized() * float(c.forca) * smoothstep(1.0, .6, k)
	return r


func _physics_process(dt: float) -> void:
	vontade = ler_vontade(); _descanso = maxf(0.0, _descanso - dt); _folego = maxf(0.0, _folego - dt)
	if Input.is_action_just_pressed(&"correr") and _descanso <= 0.0 and vontade.length() > .2: _folego = .55; _descanso = 1.1; arrancou.emit()
	var alvo := vontade * (arranco if _folego > 0.0 else ritmo) + corrente()
	velocity = velocity.lerp(alvo, 1.0 - exp(-(6.5 if _folego > 0.0 else 2.6) * dt))
	if global_position.y > superficie: velocity.y = minf(velocity.y, (superficie - global_position.y) * 4.0)
	move_and_slide(); _vira(dt)


func _vira(dt: float) -> void:
	var v := velocity; var plano := Vector2(v.x, v.z).length(); var antes := guinada
	if vontade.length() > .1 and plano > .3: guinada = lerp_angle(guinada, atan2(-v.x, -v.z), 1.0 - exp(-6.0 * dt))
	inclina = lerpf(inclina, atan2(v.y, maxf(plano, .8)) * minf(1.0, v.length()), 1.0 - exp(-5.0 * dt))
	rola = lerpf(rola, clampf(angle_difference(antes, guinada) / maxf(dt, .001) * .16, -.55, .55), 1.0 - exp(-5.0 * dt))
	esforco = lerpf(esforco, clampf(v.length() / ritmo, 0.0, 2.0), 1.0 - exp(-7.0 * dt)); fase += dt * (3.2 + 7.5 * esforco)
	corpo.basis = Basis(Vector3.UP, guinada) * Basis(Vector3.RIGHT, inclina) * Basis(Vector3.BACK, rola); corpo.position.y = .05 * sin(fase * .35) * (1.0 - minf(1.0, esforco))
