class_name Perola
extends Node3D
## Perola luminosa sobre concha bivalve que abre a 2 m, com brilho curto ao apanhar.

signal apanhada

const PintorScript = preload("res://mundo/vila/pintor.gd")
const ShaderAgua = preload("agua_funda.gdshader")

@export var com_concha: bool = true
@export var raio_abrir: float = 2.0
@export var altura_pe: float = 0.0

var aberta: bool = false
var abertura: float = 0.0
var foi_apanhada: bool = false

var _tampa_pivo: Node3D = null
var _perola_mesh: MeshInstance3D = null
var _perola_mat: StandardMaterial3D = null
var _sensor: Area3D = null
var _perto_sensor: int = 0
var _perto_manual: bool = false
var _tempo: float = 0.0
var _brilho_t: float = 0.0
var _construido: bool = false

func _ready() -> void:
	_garantir_construido()

func _garantir_construido() -> void:
	if _construido:
		return
	_construido = true

	if com_concha:
		var mat_concha: ShaderMaterial = PintorScript.pintar(ShaderAgua)
		_construir_base_concha(mat_concha)
		_tampa_pivo = Node3D.new()
		_tampa_pivo.name = "TampaPivo"
		_tampa_pivo.position = Vector3(0.0, -0.02, -0.34)
		_tampa_pivo.rotation.x = -0.14
		add_child(_tampa_pivo)
		_construir_tampa_concha(mat_concha)

		_sensor = Area3D.new()
		_sensor.name = "Sensor"
		_sensor.collision_layer = 0
		_sensor.collision_mask = 0xFFFFFFFF
		_sensor.monitoring = true
		_sensor.monitorable = false
		var col := CollisionShape3D.new()
		var sf := SphereShape3D.new()
		sf.radius = raio_abrir
		col.shape = sf
		_sensor.add_child(col)
		_sensor.body_entered.connect(_ao_entrar)
		_sensor.body_exited.connect(_ao_sair)
		_sensor.area_entered.connect(_ao_entrar)
		_sensor.area_exited.connect(_ao_sair)
		add_child(_sensor)

	_construir_perola()

func _ao_entrar(_no: Node) -> void:
	_perto_sensor += 1

func _ao_sair(_no: Node) -> void:
	_perto_sensor = maxi(0, _perto_sensor - 1)

func verificar_proximidade(pos_mundo: Vector3) -> bool:
	_garantir_construido()
	_perto_manual = global_position.distance_to(pos_mundo) <= raio_abrir
	aberta = _perto_manual or _perto_sensor > 0
	return aberta

func apanha() -> void:
	_garantir_construido()
	if foi_apanhada:
		return
	foi_apanhada = true
	_brilho_t = 0.45
	if com_concha:
		aberta = true
		_perto_manual = true
	apanhada.emit()

func _process(delta: float) -> void:
	_tempo += delta
	if com_concha:
		var perto_jogador: bool = false
		var arvore := get_tree()
		if arvore != null:
			for jog: Node in arvore.get_nodes_in_group(&"jogador"):
				if jog is Node3D:
					if (jog as Node3D).global_position.distance_to(global_position) <= raio_abrir:
						perto_jogador = true
						break
		aberta = _perto_manual or _perto_sensor > 0 or perto_jogador
		var alvo: float = 1.0 if aberta else 0.0
		abertura = move_toward(abertura, alvo, delta * 2.4)
		if _tampa_pivo != null:
			_tampa_pivo.rotation.x = lerpf(-0.14, -1.22, _suave(abertura))

	if _perola_mesh != null and _perola_mat != null:
		if _brilho_t > 0.0:
			_brilho_t = maxf(0.0, _brilho_t - delta)
			var u: float = 1.0 - (_brilho_t / 0.45)
			var pico: float = sin(u * PI)
			var esc: float = (1.0 + 0.85 * pico) * (1.0 - smoothstep(0.55, 1.0, u))
			_perola_mesh.scale = Vector3.ONE * maxf(esc, 0.001)
			_perola_mat.emission_energy_multiplier = 0.95 + 5.2 * pico
			if _brilho_t <= 0.0:
				_perola_mesh.visible = false
		elif not foi_apanhada:
			var flutua: float = 0.025 * sin(_tempo * 2.2 + global_position.x * 0.7)
			_perola_mesh.position.y = flutua
			_perola_mesh.rotation.y = _tempo * 0.8
			_perola_mat.emission_energy_multiplier = 0.85 + 0.22 * sin(_tempo * 3.1)

static func _suave(t: float) -> float:
	var c: float = clampf(t, 0.0, 1.0)
	return c * c * (3.0 - 2.0 * c)

func _ponto_valva(u: float, v: float, superior: bool) -> Vector3:
	# u in [-1, 1] largura em leque; v in [0, 1] da dobradica (z=0) ate a borda frontal.
	var ang: float = u * 1.12
	var raio: float = 0.08 + v * 0.62
	var onda_costela: float = 0.028 * sin(u * 14.0) * smoothstep(0.15, 0.95, v)
	var x: float = sin(ang) * raio * 0.78
	var z: float = cos(ang) * raio - 0.04
	var bojo: float = sin(v * PI) * cos(u * 1.25) * 0.17
	var y: float = (bojo + onda_costela) if superior else (-bojo - onda_costela)
	return Vector3(x, y, z)

func _construir_valva(p: Object, superior: bool, desloc: Vector3) -> void:
	var nu: int = 10
	var nv: int = 5
	var esp: float = 0.042
	var s_out: float = 1.0 if superior else -1.0
	var cor_ext: Array = ["d6c8b2", "c8b8a0", "dfd4bf", "bfb098"]
	var cor_int: String = "faeae4" if superior else "f8dcd7"
	p.local(desloc)
	p.camada = 1
	for j: int in range(nv):
		var v0: float = float(j) / float(nv)
		var v1: float = float(j + 1) / float(nv)
		for i: int in range(nu):
			var u0: float = -1.0 + 2.0 * float(i) / float(nu)
			var u1: float = -1.0 + 2.0 * float(i + 1) / float(nu)
			var a: Vector3 = _ponto_valva(u0, v0, superior)
			var b: Vector3 = _ponto_valva(u1, v0, superior)
			var c: Vector3 = _ponto_valva(u1, v1, superior)
			var d: Vector3 = _ponto_valva(u0, v1, superior)
			var off := Vector3(0.0, -esp * s_out, 0.0)
			var tom_e: String = str(cor_ext[(i + j) % cor_ext.size()])
			# Face externa canelada.
			p.face([a, b, c, d], tom_e, Vector3(0.0, s_out, 0.25))
			# Face interna nacarada.
			p.face([a + off, d + off, c + off, b + off], cor_int, Vector3(0.0, -s_out, -0.15))
			# Borda frontal ondulada fechada.
			if j == nv - 1:
				p.face([d, c, c + off, d + off], "f2c9bc", Vector3(0.0, 0.0, 1.0))
	p.camada = -1
	p.volta()

func _construir_base_concha(mat_concha: ShaderMaterial) -> void:
	var p: Object = PintorScript.new()
	p.mat = mat_concha
	# Base da valva inferior centrada sob a perola (dobradica em z = -0,34).
	_construir_valva(p, false, Vector3(0.0, -0.02, -0.34))
	# Manto macio colorido dentro da concha para destacar a perola.
	p.camada = 6
	p.torno(Vector3(0.0, -0.16, 0.02), [0.0, 0.24, 0.05, 0.30, 0.09, 0.22], "388f96", 10)
	# Pedestal de rocha-coral se a concha precisar assentar no fundo abaixo.
	if altura_pe > 0.01:
		p.camada = 8
		var y_base: float = minf(-0.34, -altura_pe - 0.18)
		p.torno(Vector3(0.0, 0.0, -0.02), [
			y_base, 0.56,
			lerpf(y_base, -0.14, 0.42), 0.45,
			lerpf(y_base, -0.14, 0.78), 0.36,
			-0.14, 0.28,
		], "8a7f70", 9)
	p.camada = -1
	p.juntar(self, "ConchaBase", 0.0, false)

func _construir_tampa_concha(mat_concha: ShaderMaterial) -> void:
	var p: Object = PintorScript.new()
	p.mat = mat_concha
	# Construida no sistema local do TampaPivo (dobradica em O).
	_construir_valva(p, true, Vector3.ZERO)
	p.juntar(_tampa_pivo, "ConchaTampa", 0.0, false)

func _construir_perola() -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var r: float = 0.17
	var aneis: int = 8
	var segs: int = 12
	for j: int in range(aneis):
		var t0: float = -PI * 0.5 + PI * float(j) / float(aneis)
		var t1: float = -PI * 0.5 + PI * float(j + 1) / float(aneis)
		var y0: float = sin(t0) * r
		var y1: float = sin(t1) * r
		var r0: float = cos(t0) * r
		var r1: float = cos(t1) * r
		for i: int in range(segs):
			var a0: float = TAU * float(i) / float(segs)
			var a1: float = TAU * float(i + 1) / float(segs)
			var p00 := Vector3(cos(a0) * r0, y0, sin(a0) * r0)
			var p10 := Vector3(cos(a1) * r0, y0, sin(a1) * r0)
			var p01 := Vector3(cos(a0) * r1, y1, sin(a0) * r1)
			var p11 := Vector3(cos(a1) * r1, y1, sin(a1) * r1)
			if j > 0:
				_tri_fora(st, p00, p10, p01)
			if j < aneis - 1:
				_tri_fora(st, p10, p11, p01)

	_perola_mat = StandardMaterial3D.new()
	_perola_mat.albedo_color = Color("fff6e8")
	_perola_mat.roughness = 0.14
	_perola_mat.metallic = 0.12
	_perola_mat.emission_enabled = true
	_perola_mat.emission = Color("ffe9be")
	_perola_mat.emission_energy_multiplier = 0.85

	_perola_mesh = MeshInstance3D.new()
	_perola_mesh.name = "PerolaEsfera"
	_perola_mesh.mesh = st.commit()
	_perola_mesh.material_override = _perola_mat
	_perola_mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_perola_mesh)

static func _tri_fora(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3) -> void:
	if (b - a).cross(c - a).length_squared() <= 1e-10:
		return
	var centro: Vector3 = (a + b + c).normalized()
	var invertido: bool = (c - a).cross(b - a).dot(centro) < 0.0
	if invertido:
		st.set_normal(a.normalized()); st.add_vertex(a)
		st.set_normal(c.normalized()); st.add_vertex(c)
		st.set_normal(b.normalized()); st.add_vertex(b)
	else:
		st.set_normal(a.normalized()); st.add_vertex(a)
		st.set_normal(b.normalized()); st.add_vertex(b)
		st.set_normal(c.normalized()); st.add_vertex(c)
