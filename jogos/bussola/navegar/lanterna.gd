class_name Lanterna
extends Node3D

## Lanterna de oleo (latao, vidro e alca, ~36 cm) pendurada fora do mastro.
## Balanca com inercia estavel (ate 40 graus, estavel com passos de 0,05 s),
## chama viva, OmniLight3D quente sem sombra (alcance 9 m), rasto vertical
## quebrado na agua (nivel_agua) e apaga-se com rajada forte sem castigo.

signal acendeu
signal apagou(por_rajada: bool)
signal efeito(nome: StringName)

const _SH_CHAMA: Shader = preload("res://navegar/chama.gdshader")
const _SH_REFLEXO: Shader = preload("res://navegar/reflexo_agua.gdshader")

const MAX_PASSO_PENDULO: float = 0.01
const MAX_BALANCO_RAD: float = 0.6981317 # 40.0 graus
const RIGIDEZ_PENDULO: float = 18.0
const AMORTECIMENTO_PENDULO: float = 3.2
const ENERGIA_LUZ_BASE: float = 1.7

const COR_LATAO: String = "e5a73c"
const COR_BRONZE: String = "a6601e"
const COR_ESCURO: String = "4a2a14"
const COR_COBRE: String = "cc7b2c"

@export var nivel_agua: float = 0.0
@export var alcance_luz: float = 9.0
@export var rajada_apaga: float = 13.5
@export var duracao_rajada_apaga: float = 0.40
@export var barco: Node3D = null
@export var vento: Node = null
@export var haste_para_mastro: Vector3 = Vector3(-0.22, 0.04, -0.70)

var acesa: bool = true

var _suporte_mesh: MeshInstance3D = null
var _pivo: Node3D = null
var _luz: OmniLight3D = null
var _chama_mesh: MeshInstance3D = null
var _vidro_mesh: MeshInstance3D = null
var _reflexo_mesh: MeshInstance3D = null

var _mat_metal: StandardMaterial3D = null
var _mat_chama: ShaderMaterial = null
var _mat_reflexo: ShaderMaterial = null
var _mat_vidro: StandardMaterial3D = null

var _ang_x: float = 0.0
var _ang_z: float = 0.0
var _vel_x: float = 0.0
var _vel_z: float = 0.0

var _pos_anterior: Vector3 = Vector3.ZERO
var _vel_pivo_anterior: Vector3 = Vector3.ZERO
var _tem_historico: bool = false

var _intensidade: float = 1.0
var _tempo: float = 0.0
var _tempo_rajada: float = 0.0
var _protecao_reacender: float = 0.0

# Buffers de construcao unica
var _v: PackedVector3Array = PackedVector3Array()
var _ns: PackedVector3Array = PackedVector3Array()
var _col: PackedColorArray = PackedColorArray()
var _ix: PackedInt32Array = PackedInt32Array()
var _origem: Transform3D = Transform3D.IDENTITY
var _pilha: Array[Transform3D] = []


func _ready() -> void:
	_construir_modelo()
	_intensidade = 1.0 if acesa else 0.0
	_atualizar_visuais(0.0)


func configurar_haste(vetor_ate_mastro: Vector3) -> void:
	haste_para_mastro = vetor_ate_mastro
	if _suporte_mesh != null and is_instance_valid(_suporte_mesh):
		_suporte_mesh.queue_free()
		_suporte_mesh = null
	if _mat_metal != null:
		_construir_suporte()


func acender() -> void:
	if acesa:
		return
	acesa = true
	_tempo_rajada = 0.0
	_protecao_reacender = 1.4
	acendeu.emit()
	efeito.emit(&"lanterna_acender")


func apagar(por_rajada: bool = false) -> void:
	if not acesa:
		return
	acesa = false
	_tempo_rajada = 0.0
	apagou.emit(por_rajada)
	efeito.emit(&"lanterna_rajada" if por_rajada else &"lanterna_apagar")


func alternar() -> void:
	if acesa:
		apagar(false)
	else:
		acender()


func aplicar_rajada(intensidade_vento: float) -> void:
	if acesa and _protecao_reacender <= 0.0 and intensidade_vento >= rajada_apaga:
		apagar(true)


func angulo_balanco() -> Vector2:
	return Vector2(_ang_x, _ang_z)


func intensidade_atual() -> float:
	return _intensidade


func posicao_corpo_global() -> Vector3:
	if _pivo != null and is_inside_tree():
		return _pivo.to_global(Vector3(0.0, -0.24, 0.0))
	return global_position if is_inside_tree() else position


func _process(delta: float) -> void:
	passo(delta)


func passo(delta: float) -> void:
	var dt: float = clampf(delta, 0.0, 0.25)
	if dt <= 0.0:
		return
	_tempo += dt

	if _protecao_reacender > 0.0:
		_protecao_reacender = maxf(0.0, _protecao_reacender - dt)

	_verificar_rajada_vento(dt)
	_atualizar_pendulo(dt)
	_atualizar_visuais(dt)


func _verificar_rajada_vento(dt: float) -> void:
	if not acesa or _protecao_reacender > 0.0:
		_tempo_rajada = 0.0
		return
	var no_vento: Node = _obter_vento()
	if no_vento == null:
		_tempo_rajada = 0.0
		return
	var forca: float = 0.0
	if no_vento.has_method(&"forca_atual"):
		forca = float(no_vento.call(&"forca_atual"))
	elif no_vento.get(&"forca") != null:
		forca = float(no_vento.get(&"forca"))

	if forca >= rajada_apaga:
		_tempo_rajada += dt
		if _tempo_rajada >= duracao_rajada_apaga:
			apagar(true)
	else:
		_tempo_rajada = maxf(0.0, _tempo_rajada - dt * 1.5)


func _obter_vento() -> Node:
	if vento != null and is_instance_valid(vento):
		return vento
	if is_inside_tree() and get_tree() != null:
		return get_tree().get_first_node_in_group(&"vento")
	return null


func _atualizar_pendulo(dt: float) -> void:
	var pos_atual: Vector3 = global_position if is_inside_tree() else position
	var acel_mundo: Vector3 = Vector3.ZERO

	if not _tem_historico:
		_pos_anterior = pos_atual
		_vel_pivo_anterior = Vector3.ZERO
		_tem_historico = true
	else:
		var vel_atual: Vector3 = (pos_atual - _pos_anterior) / maxf(dt, 0.001)
		if vel_atual.length_squared() > 900.0:
			vel_atual = Vector3.ZERO
			_vel_pivo_anterior = Vector3.ZERO
		acel_mundo = (vel_atual - _vel_pivo_anterior) / maxf(dt, 0.001)
		if acel_mundo.length() > 22.0:
			acel_mundo = acel_mundo.normalized() * 22.0
		_pos_anterior = pos_atual
		_vel_pivo_anterior = vel_atual

	var base_inv: Basis = global_basis.orthonormalized().inverse() if is_inside_tree() else basis.orthonormalized().inverse()
	var grav_local: Vector3 = base_inv * Vector3.DOWN
	var acel_local: Vector3 = base_inv * acel_mundo

	var eq_x: float = clampf(atan2(-grav_local.z, maxf(0.15, -grav_local.y)), -MAX_BALANCO_RAD, MAX_BALANCO_RAD)
	var eq_z: float = clampf(atan2(grav_local.x, maxf(0.15, -grav_local.y)), -MAX_BALANCO_RAD, MAX_BALANCO_RAD)

	var imp_x: float = clampf(-acel_local.z * 0.95, -14.0, 14.0)
	var imp_z: float = clampf(acel_local.x * 0.95, -14.0, 14.0)

	var restante: float = dt
	while restante > 0.0:
		var h: float = minf(restante, MAX_PASSO_PENDULO)
		restante -= h

		var acel_ang_x: float = -RIGIDEZ_PENDULO * sin(_ang_x - eq_x) + imp_x
		var acel_ang_z: float = -RIGIDEZ_PENDULO * sin(_ang_z - eq_z) + imp_z

		var fator_amort: float = exp(-AMORTECIMENTO_PENDULO * h)
		_vel_x = clampf((_vel_x + acel_ang_x * h) * fator_amort, -6.5, 6.5)
		_vel_z = clampf((_vel_z + acel_ang_z * h) * fator_amort, -6.5, 6.5)

		_ang_x += _vel_x * h
		_ang_z += _vel_z * h

		var mag_sq: float = _ang_x * _ang_x + _ang_z * _ang_z
		var lim_sq: float = MAX_BALANCO_RAD * MAX_BALANCO_RAD
		if mag_sq > lim_sq:
			var mag: float = sqrt(mag_sq)
			var nx: float = _ang_x / mag
			var nz: float = _ang_z / mag
			_ang_x = nx * MAX_BALANCO_RAD
			_ang_z = nz * MAX_BALANCO_RAD
			var v_rad: float = _vel_x * nx + _vel_z * nz
			if v_rad > 0.0:
				_vel_x -= 1.25 * v_rad * nx
				_vel_z -= 1.25 * v_rad * nz

	if not is_finite(_ang_x) or not is_finite(_ang_z):
		_ang_x = 0.0
		_ang_z = 0.0
		_vel_x = 0.0
		_vel_z = 0.0

	if _pivo != null:
		_pivo.rotation = Vector3(_ang_x, 0.0, _ang_z)


func _atualizar_visuais(dt: float) -> void:
	var alvo: float = 1.0 if acesa else 0.0
	var vel_trans: float = 8.0 if acesa else 12.0
	if dt > 0.0:
		_intensidade = move_toward(_intensidade, alvo, vel_trans * dt)
	else:
		_intensidade = alvo

	var tremor: float = sin(_tempo * 13.7) * 0.45 + sin(_tempo * 23.3 + 0.8) * 0.35 + cos(_tempo * 31.1) * 0.20

	if _luz != null:
		_luz.omni_range = alcance_luz
		_luz.light_energy = _intensidade * ENERGIA_LUZ_BASE * (1.0 + 0.10 * tremor)
		_luz.visible = _intensidade > 0.01
		_luz.position = Vector3(tremor * 0.008, -0.235 + tremor * 0.005, -tremor * 0.006)

	if _mat_chama != null:
		_mat_chama.set_shader_parameter(&"intensidade", _intensidade)
		_mat_chama.set_shader_parameter(&"inclinacao_x", clampf(-_vel_z * 0.35 - _ang_z * 0.6, -1.0, 1.0))
		_mat_chama.set_shader_parameter(&"inclinacao_z", clampf(_vel_x * 0.35 + _ang_x * 0.6, -1.0, 1.0))
	if _chama_mesh != null:
		_chama_mesh.visible = _intensidade > 0.01

	if _mat_vidro != null:
		var cor_v: Color = Color(0.62, 0.74, 0.88, 0.28).lerp(Color(1.0, 0.88, 0.56, 0.42), _intensidade)
		_mat_vidro.albedo_color = cor_v
		_mat_vidro.emission = Color(1.0, 0.72, 0.26)
		_mat_vidro.emission_energy_multiplier = _intensidade * (0.95 + 0.14 * tremor)

	# Rasto vertical quebrado na agua diretamente abaixo da lanterna, orientado para a camera
	if _reflexo_mesh != null and _pivo != null and is_inside_tree():
		var pos_chama: Vector3 = _pivo.to_global(Vector3(0.0, -0.24, 0.0))
		var altura_sobre_agua: float = maxf(0.1, pos_chama.y - nivel_agua)
		var fator_altura: float = clampf(1.0 - (altura_sobre_agua - 1.2) / 9.0, 0.30, 1.0)

		var yaw_cam: float = 0.0
		var dir_para_cam: Vector3 = Vector3(0.0, 0.0, 1.0)
		var vp: Viewport = get_viewport()
		var cam: Camera3D = vp.get_camera_3d() if vp != null else null
		if cam != null and is_instance_valid(cam):
			var d_cam: Vector3 = Vector3(cam.global_position.x - pos_chama.x, 0.0, cam.global_position.z - pos_chama.z)
			if d_cam.length_squared() > 0.01:
				dir_para_cam = d_cam.normalized()
				yaw_cam = atan2(dir_para_cam.x, dir_para_cam.z)

		# Centra o rasto logo abaixo da lanterna estendendo-se levemente na direcao da camera
		var pos_ref: Vector3 = Vector3(pos_chama.x, nivel_agua + 0.035, pos_chama.z) + dir_para_cam * 0.45
		_reflexo_mesh.global_position = pos_ref
		_reflexo_mesh.global_rotation = Vector3(0.0, yaw_cam, 0.0)
		_reflexo_mesh.visible = _intensidade > 0.01
		if _mat_reflexo != null:
			_mat_reflexo.set_shader_parameter(&"intensidade", _intensidade * fator_altura)
			_mat_reflexo.set_shader_parameter(&"pulso", tremor)
			_mat_reflexo.set_shader_parameter(&"tempo_mar", _tempo * 0.42)


# ==============================================================================
# Construcao procedural da lanterna de oleo (~36 cm, visivel de tras e de lado)
# ==============================================================================

func _construir_modelo() -> void:
	_mat_metal = StandardMaterial3D.new()
	_mat_metal.vertex_color_use_as_albedo = true
	_mat_metal.vertex_color_is_srgb = true
	_mat_metal.metallic = 0.58
	_mat_metal.roughness = 0.32
	_mat_metal.emission_enabled = true
	_mat_metal.emission = Color(0.32, 0.20, 0.08)
	_mat_metal.emission_energy_multiplier = 0.28

	_construir_suporte()

	# Pivo do pendulo no gancho superior
	_pivo = Node3D.new()
	_pivo.name = "Pivo"
	_pivo.position = Vector3.ZERO
	add_child(_pivo)

	# Corpo de latao (~36 cm de altura total de 0.00 a -0.37, diametro ~24 cm)
	_limpar_buffers()
	# Argola superior e alca curva
	_argola(Vector3(0.0, -0.022, 0.0), 0.028, 0.007, COR_LATAO, 12)
	var pts_alca: Array = []
	for i: int in 13:
		var ang: float = PI * float(i) / 12.0
		pts_alca.append(Vector3(cos(ang) * 0.105, -0.105 + sin(ang) * 0.085, 0.0))
	_fio(pts_alca, 0.0075, COR_LATAO, 6)

	# Chamine superior e tampa ventilada
	_torno(Vector3(0.0, -0.155, 0.0), [
		0.000, 0.122,
		0.018, 0.128,
		0.044, 0.078,
		0.068, 0.046,
		0.082, 0.052,
		0.094, 0.030,
	], COR_LATAO, 16)
	_torno(Vector3(0.0, -0.164, 0.0), [0.0, 0.100, 0.012, 0.122], COR_BRONZE, 16)

	# 4 hastes de protecao ao redor do vidro
	for i: int in 4:
		var a: float = PI * 0.25 + float(i) * PI * 0.5
		var dx: float = cos(a)
		var dz: float = sin(a)
		_tubo(
			Vector3(dx * 0.108, -0.156, dz * 0.108),
			Vector3(dx * 0.122, -0.238, dz * 0.122),
			0.0075, COR_BRONZE, 6
		)
		_tubo(
			Vector3(dx * 0.122, -0.238, dz * 0.122),
			Vector3(dx * 0.112, -0.312, dz * 0.112),
			0.0075, COR_BRONZE, 6
		)

	# Anel de protecao horizontal no meio do vidro
	for i: int in 16:
		var a1: float = TAU * float(i) / 16.0
		var a2: float = TAU * float(i + 1) / 16.0
		_tubo(
			Vector3(cos(a1) * 0.120, -0.238, sin(a1) * 0.120),
			Vector3(cos(a2) * 0.120, -0.238, sin(a2) * 0.120),
			0.0055, COR_LATAO, 5
		)

	# Reservatorio de oleo e queimador do pavio
	_torno(Vector3(0.0, -0.382, 0.0), [
		0.000, 0.094,
		0.014, 0.124,
		0.042, 0.132,
		0.064, 0.114,
		0.074, 0.100,
	], COR_BRONZE, 16)
	_torno(Vector3(0.0, -0.314, 0.0), [
		0.000, 0.048,
		0.024, 0.038,
		0.036, 0.024,
	], COR_COBRE, 12)
	_tubo(Vector3(0.0, -0.282, 0.0), Vector3(0.0, -0.266, 0.0), 0.008, COR_ESCURO, 6)
	_juntar(_pivo, "CorpoLatao", _mat_metal)

	# Vidro bojudo da lanterna com brilho quente suave quando acesa
	_mat_vidro = StandardMaterial3D.new()
	_mat_vidro.albedo_color = Color(1.0, 0.88, 0.56, 0.42)
	_mat_vidro.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_mat_vidro.roughness = 0.16
	_mat_vidro.metallic = 0.05
	_mat_vidro.cull_mode = BaseMaterial3D.CULL_DISABLED
	_mat_vidro.emission_enabled = true
	_mat_vidro.emission = Color(1.0, 0.72, 0.26)
	_mat_vidro.emission_energy_multiplier = 0.95

	_limpar_buffers()
	_torno_aberto(Vector3(0.0, -0.312, 0.0), [
		0.000, 0.088,
		0.040, 0.105,
		0.082, 0.110,
		0.124, 0.098,
		0.156, 0.082,
	], "ffffff", 16)
	_vidro_mesh = _juntar(_pivo, "Vidro", _mat_vidro)

	# Chama viva dentro do vidro
	_mat_chama = ShaderMaterial.new()
	_mat_chama.shader = _SH_CHAMA
	_mat_chama.set_shader_parameter(&"intensidade", 1.0)

	_chama_mesh = MeshInstance3D.new()
	_chama_mesh.name = "Chama"
	_chama_mesh.mesh = _criar_malha_chama(0.115, 0.165)
	_chama_mesh.material_override = _mat_chama
	_chama_mesh.position = Vector3(0.0, -0.218, 0.0)
	_chama_mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_pivo.add_child(_chama_mesh)

	# OmniLight3D quente, alcance 9 m, sem sombra, especular baixo para nao criar bola dura na agua
	_luz = OmniLight3D.new()
	_luz.name = "LuzQuente"
	_luz.position = Vector3(0.0, -0.235, 0.0)
	_luz.light_color = Color(1.0, 0.74, 0.36)
	_luz.light_energy = ENERGIA_LUZ_BASE
	_luz.light_specular = 0.12
	_luz.omni_range = alcance_luz
	_luz.omni_attenuation = 1.45
	_luz.shadow_enabled = false
	_pivo.add_child(_luz)

	# Quad de reflexo na agua (rasto vertical quebrado em 5-7 riscos sob a lanterna)
	_mat_reflexo = ShaderMaterial.new()
	_mat_reflexo.shader = _SH_REFLEXO
	_mat_reflexo.set_shader_parameter(&"intensidade", 1.0)

	var quad: PlaneMesh = PlaneMesh.new()
	quad.size = Vector2(2.4, 5.2)
	quad.subdivide_width = 0
	quad.subdivide_depth = 0

	_reflexo_mesh = MeshInstance3D.new()
	_reflexo_mesh.name = "ReflexoAgua"
	_reflexo_mesh.mesh = quad
	_reflexo_mesh.material_override = _mat_reflexo
	_reflexo_mesh.top_level = true
	_reflexo_mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_reflexo_mesh)


func _construir_suporte() -> void:
	_limpar_buffers()
	var ponta_haste: Vector3 = Vector3(0.0, 0.04, 0.0)
	var base_mastro: Vector3 = haste_para_mastro
	if base_mastro.length_squared() < 0.01:
		base_mastro = Vector3(0.0, 0.04, 0.22)
	# Braco superior horizontal/inclinado ligando o mastro ao gancho da lanterna
	_tubo(base_mastro, ponta_haste, 0.018, COR_ESCURO, 8)
	# Mao francesa (escora diagonal abaixo) para parecer suporte naval de verdade
	var pe_escora: Vector3 = base_mastro + Vector3(0.0, -0.22, 0.0)
	var meio_braco: Vector3 = base_mastro.lerp(ponta_haste, 0.58)
	_tubo(pe_escora, meio_braco, 0.013, COR_ESCURO, 6)
	# Gancho e argola fixa no mastro
	_tubo(ponta_haste, Vector3(0.0, 0.0, 0.0), 0.012, COR_LATAO, 8)
	_torno(base_mastro + Vector3(0.0, -0.04, 0.0), [0.0, 0.045, 0.08, 0.045], COR_BRONZE, 10)
	_suporte_mesh = _juntar(self, "SuporteMastro", _mat_metal)


func _criar_malha_chama(larg: float, alt: float) -> ArrayMesh:
	var mw: float = larg * 0.5
	var mh: float = alt * 0.5
	var verts: PackedVector3Array = PackedVector3Array([
		Vector3(-mw, -mh, 0.0), Vector3(mw, -mh, 0.0), Vector3(mw, mh, 0.0), Vector3(-mw, mh, 0.0),
		Vector3(0.0, -mh, -mw), Vector3(0.0, -mh, mw), Vector3(0.0, mh, mw), Vector3(0.0, mh, -mw),
	])
	var uvs: PackedVector2Array = PackedVector2Array([
		Vector2(0.0, 1.0), Vector2(1.0, 1.0), Vector2(1.0, 0.0), Vector2(0.0, 0.0),
		Vector2(0.0, 1.0), Vector2(1.0, 1.0), Vector2(1.0, 0.0), Vector2(0.0, 0.0),
	])
	var norms: PackedVector3Array = PackedVector3Array([
		Vector3.BACK, Vector3.BACK, Vector3.BACK, Vector3.BACK,
		Vector3.RIGHT, Vector3.RIGHT, Vector3.RIGHT, Vector3.RIGHT,
	])
	var idx: PackedInt32Array = PackedInt32Array([
		0, 1, 2, 0, 2, 3,
		4, 5, 6, 4, 6, 7,
	])
	var arr: Array = []
	arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX] = verts
	arr[Mesh.ARRAY_TEX_UV] = uvs
	arr[Mesh.ARRAY_NORMAL] = norms
	arr[Mesh.ARRAY_INDEX] = idx
	var m: ArrayMesh = ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
	return m


# ==============================================================================
# Auxiliares de geometria (construcao unica em _ready)
# ==============================================================================

func _limpar_buffers() -> void:
	_v.clear()
	_ns.clear()
	_col.clear()
	_ix.clear()
	_origem = Transform3D.IDENTITY
	_pilha.clear()


func _local(p: Vector3, b: Basis = Basis.IDENTITY) -> void:
	_pilha.append(_origem)
	_origem = _origem * Transform3D(b, p)


func _volta() -> void:
	_origem = _pilha.pop_back() as Transform3D


func _juntar(pai: Node3D, nome: String, mat: Material) -> MeshInstance3D:
	var arr: Array = []
	arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX] = _v.duplicate()
	arr[Mesh.ARRAY_NORMAL] = _ns.duplicate()
	arr[Mesh.ARRAY_COLOR] = _col.duplicate()
	arr[Mesh.ARRAY_INDEX] = _ix.duplicate()

	var malha: ArrayMesh = ArrayMesh.new()
	malha.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
	malha.surface_set_material(0, mat)

	var mi: MeshInstance3D = MeshInstance3D.new()
	mi.name = nome
	mi.mesh = malha
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	pai.add_child(mi)
	_limpar_buffers()
	return mi


func _face(pts: Array, c_hex: String, guia: Vector3 = Vector3.ZERO) -> void:
	if pts.size() < 3:
		return
	var a: Vector3 = pts[0] as Vector3
	var b: Vector3 = pts[1] as Vector3
	var c: Vector3 = pts[2] as Vector3
	var normal: Vector3 = (b - a).cross(c - a)
	if normal.length_squared() < 1e-16:
		return
	var inv: bool = normal.dot(guia) < 0.0
	normal = (_origem.basis.inverse().transposed() * normal).normalized()
	if inv:
		normal = -normal
	var cor_v: Color = Color(c_hex)
	var base_idx: int = _v.size()
	for p_var: Variant in pts:
		var p: Vector3 = p_var as Vector3
		_v.append(_origem * p)
		_ns.append(normal)
		_col.append(cor_v)
	var inverter: bool = inv != (_origem.basis.determinant() < 0.0)
	for i: int in range(1, pts.size() - 1):
		_ix.append(base_idx)
		_ix.append(base_idx + i if inverter else base_idx + i + 1)
		_ix.append(base_idx + i + 1 if inverter else base_idx + i)


func _faixa(a: Array, b: Array, c_hex: String) -> void:
	var n: int = a.size()
	for i: int in n:
		var j: int = (i + 1) % n
		var pa: Vector3 = a[i] as Vector3
		var pb: Vector3 = a[j] as Vector3
		_face([pa, pb, b[j], b[i]], c_hex, Vector3(pa.x, 0.0, pa.z) + Vector3(pb.x, 0.0, pb.z))


func _eixo(d: Vector3) -> Basis:
	var u: Vector3 = d.normalized()
	var ref_v: Vector3 = Vector3.BACK if absf(u.z) < 0.96 else Vector3.RIGHT
	var w: Vector3 = ref_v.cross(u).normalized()
	return Basis(w, u, w.cross(u))


func _torno(p: Vector3, ar: Array, c_hex: String, n: int = 10) -> void:
	_local(p)
	var anterior: Array = []
	for j: int in range(0, ar.size(), 2):
		var atual: Array = []
		var alt: float = float(ar[j])
		var raio: float = float(ar[j + 1])
		for i: int in n:
			var u: float = TAU * float(i) / float(n)
			atual.append(Vector3(cos(u) * raio, alt, sin(u) * raio))
		if j == 0:
			_face(atual, c_hex, Vector3.DOWN)
		else:
			_faixa(anterior, atual, c_hex)
		anterior = atual
	_face(anterior, c_hex, Vector3.UP)
	_volta()


func _torno_aberto(p: Vector3, ar: Array, c_hex: String, n: int = 12) -> void:
	_local(p)
	var anterior: Array = []
	for j: int in range(0, ar.size(), 2):
		var atual: Array = []
		var alt: float = float(ar[j])
		var raio: float = float(ar[j + 1])
		for i: int in n:
			var u: float = TAU * float(i) / float(n)
			atual.append(Vector3(cos(u) * raio, alt, sin(u) * raio))
		if j > 0:
			_faixa(anterior, atual, c_hex)
		anterior = atual
	_volta()


func _tubo(a: Vector3, b: Vector3, r: float, c_hex: String, n: int = 8, r2: float = -1.0) -> void:
	if a.distance_squared_to(b) < 0.000001:
		return
	_local(a, _eixo(b - a))
	_torno(Vector3.ZERO, [0.0, r, a.distance_to(b), r2 if r2 >= 0.0 else r], c_hex, n)
	_volta()


func _fio(pts: Array, r: float, c_hex: String, n: int = 5) -> void:
	for i: int in pts.size() - 1:
		_tubo(pts[i] as Vector3, pts[i + 1] as Vector3, r, c_hex, n)


func _argola(p: Vector3, raio: float, esp: float, c_hex: String, n: int = 12) -> void:
	var pts: Array = []
	for i: int in n + 1:
		var u: float = TAU * float(i) / float(n)
		pts.append(p + Vector3(cos(u) * raio, sin(u) * raio, 0.0))
	_fio(pts, esp, c_hex, 5)
