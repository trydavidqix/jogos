class_name AmbientePorto
extends Node3D
## Vida no ar do porto: polen, folhas em rajadas, riscos de vento, borboletas,
## caranguejos na areia, vaga-lumes noturnos e poeira de pisada.
## Autocontido (7 MultiMeshInstance3D, zero nos criados em jogo, Forward+ e Mobile).

const SHADER_PARTICULA: Shader = preload("ar_particula.gdshader")
const SHADER_FOLHA: Shader = preload("folha_vento.gdshader")
const SHADER_RISCO: Shader = preload("risco_vento.gdshader")
const SHADER_BORBOLETA: Shader = preload("borboleta.gdshader")
const SHADER_CARANGUEJO: Shader = preload("caranguejo.gdshader")
const SHADER_VAGALUME: Shader = preload("vagalume.gdshader")

const VENTO_DIR: Vector2 = Vector2(0.932, 0.362)

const MAX_POLEN: int = 96
const MAX_FOLHAS: int = 48
const MAX_RISCOS: int = 12
const MAX_BORBOLETAS: int = 16
const MAX_CARANGUEJOS: int = 18
const MAX_VAGALUMES: int = 48
const MAX_PISADAS: int = 64

var _montado: bool = false
var _preparado: bool = false
var _dentro: bool = false
var _intensidade: float = 1.0
var _hora_atual: float = 0.0
var _hora_alvo: float = 0.0
var _tempo: float = 0.0
var _rng: RandomNumberGenerator = RandomNumberGenerator.new()

var _jogador: Node3D
var _altura: Callable = Callable()
var _area: AABB = AABB(Vector3(-30.0, -5.0, -30.0), Vector3(60.0, 25.0, 60.0))
var _mar_y: float = 0.0

# 7 MultiMeshInstance3D (7 chamadas de desenho no maximo)
var _mmi_polen: MultiMeshInstance3D
var _mmi_folhas: MultiMeshInstance3D
var _mmi_riscos: MultiMeshInstance3D
var _mmi_borboletas: MultiMeshInstance3D
var _mmi_caranguejos: MultiMeshInstance3D
var _mmi_vagalumes: MultiMeshInstance3D
var _mmi_pisadas: MultiMeshInstance3D

var _mat_polen: ShaderMaterial
var _mat_folhas: ShaderMaterial
var _mat_riscos: ShaderMaterial
var _mat_borboletas: ShaderMaterial
var _mat_caranguejos: ShaderMaterial
var _mat_vagalumes: ShaderMaterial
var _mat_pisadas: ShaderMaterial

# --- Estado: polen ---
var _polen_pos: PackedVector3Array = PackedVector3Array()
var _polen_vel: PackedVector3Array = PackedVector3Array()
var _polen_fase: PackedFloat32Array = PackedFloat32Array()
var _polen_tam: PackedFloat32Array = PackedFloat32Array()
var _polen_altura_rel: PackedFloat32Array = PackedFloat32Array()

# --- Estado: folhas em rajadas ---
var _rajada_forca: float = 0.0
var _rajada_tempo: float = 0.0
var _rajada_espera: float = 2.5
var _folha_pos: PackedVector3Array = PackedVector3Array()
var _folha_vel: PackedVector3Array = PackedVector3Array()
var _folha_rot: PackedVector3Array = PackedVector3Array()
var _folha_chao: PackedFloat32Array = PackedFloat32Array()
var _folha_vida: PackedFloat32Array = PackedFloat32Array()
var _folha_dur: PackedFloat32Array = PackedFloat32Array()
var _folha_fase: PackedFloat32Array = PackedFloat32Array()
var _folha_tam: PackedFloat32Array = PackedFloat32Array()
var _folha_cursor_chao: int = 0

# --- Estado: riscos de vento ---
var _risco_pos: PackedVector3Array = PackedVector3Array()
var _risco_vida: PackedFloat32Array = PackedFloat32Array()
var _risco_dur: PackedFloat32Array = PackedFloat32Array()
var _risco_fase: PackedFloat32Array = PackedFloat32Array()
var _risco_esc: PackedFloat32Array = PackedFloat32Array()
var _risco_vel: PackedFloat32Array = PackedFloat32Array()
var _risco_espera: float = 1.6

# --- Estado: borboletas ---
var _borb_pos: PackedVector3Array = PackedVector3Array()
var _borb_alvo: PackedVector3Array = PackedVector3Array()
var _borb_estado: PackedInt32Array = PackedInt32Array() # 0 pousada, 1 voando, 2 fugindo
var _borb_timer: PackedFloat32Array = PackedFloat32Array()
var _borb_yaw: PackedFloat32Array = PackedFloat32Array()
var _borb_fase: PackedFloat32Array = PackedFloat32Array()
var _borb_tam: PackedFloat32Array = PackedFloat32Array()

# --- Estado: caranguejos na areia ---
var _car_ativos: int = 0
var _car_pos: PackedVector3Array = PackedVector3Array()
var _car_dir: PackedVector2Array = PackedVector2Array()
var _car_estado: PackedInt32Array = PackedInt32Array() # 0 parado, 1 andando, 2 fugindo, 3 enterrado
var _car_timer: PackedFloat32Array = PackedFloat32Array()
var _car_prof: PackedFloat32Array = PackedFloat32Array()
var _car_yaw: PackedFloat32Array = PackedFloat32Array()
var _car_fase: PackedFloat32Array = PackedFloat32Array()
var _car_tam: PackedFloat32Array = PackedFloat32Array()

# --- Estado: vaga-lumes ---
var _vaga_ativos: int = 0
var _vaga_base: PackedVector3Array = PackedVector3Array()
var _vaga_fase: PackedFloat32Array = PackedFloat32Array()
var _vaga_freq: PackedFloat32Array = PackedFloat32Array()
var _vaga_raio: PackedFloat32Array = PackedFloat32Array()
var _vaga_tam: PackedFloat32Array = PackedFloat32Array()

# --- Estado: poeira nos pes (ring buffer) ---
var _pis_pos: PackedVector3Array = PackedVector3Array()
var _pis_vel: PackedVector3Array = PackedVector3Array()
var _pis_vida: PackedFloat32Array = PackedFloat32Array()
var _pis_dur: PackedFloat32Array = PackedFloat32Array()
var _pis_tam: PackedFloat32Array = PackedFloat32Array()
var _pis_rot: PackedFloat32Array = PackedFloat32Array()
var _pis_cursor: int = 0
var _pis_vivas: int = 0


func _ready() -> void:
	_montar()
	if not _preparado:
		set_process(false)


## Configura o ambiente para a area do porto. Pode ser chamada antes ou depois de entrar na arvore.
func preparar(jogador: Node3D, altura: Callable, area: AABB, mar_y: float) -> void:
	_montar()
	_jogador = jogador
	_altura = altura
	_area = area
	_mar_y = mar_y
	_rng.seed = 42071
	_preparado = true

	var aabb_visivel: AABB = area.grow(18.0)
	var lista_mmi: Array[MultiMeshInstance3D] = [
		_mmi_polen, _mmi_folhas, _mmi_riscos, _mmi_borboletas,
		_mmi_caranguejos, _mmi_vagalumes, _mmi_pisadas
	]
	for mmi: MultiMeshInstance3D in lista_mmi:
		mmi.multimesh.custom_aabb = aabb_visivel

	_popular_polen()
	_popular_folhas()
	_popular_riscos()
	_popular_borboletas()
	_popular_caranguejos()
	_popular_vagalumes()
	_limpar_pisadas()
	_aplicar_hora(_hora_atual)
	_atualizar_ativo()


## Define a hora alvo (0 = dia, 1 = entardecer, 2 = noite) com transicao suave.
func hora(h: float) -> void:
	if not is_finite(h):
		return
	_hora_alvo = clampf(h, 0.0, 2.0)


## Dentro de casa tudo some e o no deixa de processar.
func dentro(sim: bool) -> void:
	_dentro = sim
	_atualizar_ativo()


## Escala de densidade e movimento (0 a 1).
func intensidade(v: float) -> void:
	if not is_finite(v):
		return
	_intensidade = clampf(v, 0.0, 1.0)
	_atualizar_ativo()


## Emite um pequeno puff de poeira nos pes do jogador sem criar nos.
func pisada(posicao: Vector3, forca: float) -> void:
	if not _preparado or _dentro or _intensidade <= 0.001:
		return
	if posicao.y < _mar_y + 0.05:
		return
	var f: float = clampf(forca, 0.2, 2.0)
	var qtd: int = clampi(int(roundf((2.0 + f * 2.5) * _intensidade)), 1, 6)
	var noite: float = smoothstep(1.0, 2.0, _hora_atual)
	var tarde: float = smoothstep(0.0, 1.0, _hora_atual)
	var cor_base: Color = Color(0.92, 0.85, 0.72, 0.62).lerp(Color(0.96, 0.78, 0.56, 0.66), tarde).lerp(Color(0.45, 0.52, 0.66, 0.42), noite)

	for i: int in qtd:
		var idx: int = _pis_cursor
		_pis_cursor = (_pis_cursor + 1) % MAX_PISADAS
		if _pis_vida[idx] <= 0.0:
			_pis_vivas += 1
		var ang: float = _rng.randf_range(0.0, TAU)
		var vel_r: float = _rng.randf_range(0.35, 1.15) * (0.65 + 0.45 * f)
		_pis_pos[idx] = posicao + Vector3(cos(ang) * 0.12, 0.06, sin(ang) * 0.12)
		_pis_vel[idx] = Vector3(
			cos(ang) * vel_r + VENTO_DIR.x * 0.45,
			_rng.randf_range(0.35, 0.85) * (0.7 + 0.3 * f),
			sin(ang) * vel_r + VENTO_DIR.y * 0.45
		)
		_pis_dur[idx] = _rng.randf_range(0.42, 0.72)
		_pis_vida[idx] = _pis_dur[idx]
		_pis_tam[idx] = _rng.randf_range(0.16, 0.30) * (0.75 + 0.3 * f)
		_pis_rot[idx] = _rng.randf_range(0.0, TAU)
		_mmi_pisadas.multimesh.set_instance_color(idx, cor_base)
	_mmi_pisadas.visible = true


func _atualizar_ativo() -> void:
	var ativo: bool = _preparado and not _dentro and _intensidade > 0.001
	visible = ativo
	set_process(ativo)
	if not _montado:
		return
	if ativo:
		_aplicar_hora(_hora_atual)
		_mmi_pisadas.visible = _pis_vivas > 0
	else:
		_mmi_polen.visible = false
		_mmi_folhas.visible = false
		_mmi_riscos.visible = false
		_mmi_borboletas.visible = false
		_mmi_caranguejos.visible = false
		_mmi_vagalumes.visible = false
		_mmi_pisadas.visible = false


func _process(delta: float) -> void:
	if delta <= 0.0 or not _preparado or _dentro:
		return
	var dt: float = minf(delta, 0.05)
	_tempo += dt

	if not is_equal_approx(_hora_atual, _hora_alvo):
		var passo: float = 0.85 * dt
		_hora_atual = move_toward(_hora_atual, _hora_alvo, passo)
		_aplicar_hora(_hora_atual)

	var foco: Vector3 = _pos_foco()
	_atualizar_rajada(dt)
	_atualizar_polen(dt, foco)
	_atualizar_folhas(dt, foco)
	_atualizar_riscos(dt, foco)
	_atualizar_borboletas(dt, foco)
	_atualizar_caranguejos(dt, foco)
	_atualizar_vagalumes(dt)
	_atualizar_pisadas(dt)


func _pos_foco() -> Vector3:
	if _jogador != null and is_instance_valid(_jogador):
		return _jogador.global_position
	return _area.get_center()


func _chao(x: float, z: float) -> float:
	if _altura.is_valid():
		return float(_altura.call(x, z))
	return _mar_y + 1.5


## Sem parede, telhado ou cais por cima: nada nasce dentro das casas.
func _ceu_aberto(x: float, y: float, z: float) -> bool:
	if not is_inside_tree():
		return true
	var raio: PhysicsRayQueryParameters3D = PhysicsRayQueryParameters3D.create(Vector3(x, y + 30.0, z), Vector3(x, y + 0.35, z))
	return get_world_3d().direct_space_state.intersect_ray(raio).is_empty()


func _aplicar_hora(h: float) -> void:
	var tarde: float = smoothstep(0.0, 1.0, h)
	var noite: float = smoothstep(1.0, 2.0, h)

	var peso_polen: float = (1.0 - smoothstep(1.15, 1.85, h)) * _intensidade
	_mat_polen.set_shader_parameter(&"opacidade", lerpf(0.68, 0.92, tarde) * peso_polen)
	var cor_polen: Color = Color(1.0, 0.98, 0.88, 1.0).lerp(Color(1.0, 0.78, 0.30, 1.0), tarde)
	var mm_p: MultiMesh = _mmi_polen.multimesh
	var vis_p: int = int(roundf(float(MAX_POLEN) * _intensidade))
	mm_p.visible_instance_count = vis_p if peso_polen > 0.01 else 0
	_mmi_polen.visible = mm_p.visible_instance_count > 0
	if _mmi_polen.visible:
		for i: int in vis_p:
			var var_cor: float = 0.88 + 0.12 * sin(float(i) * 1.9)
			mm_p.set_instance_color(i, Color(cor_polen.r * var_cor, cor_polen.g * var_cor, cor_polen.b, 1.0))

	var tinta: Color = Color(1.0, 1.0, 1.0).lerp(Color(1.05, 0.84, 0.62), tarde).lerp(Color(0.45, 0.56, 0.78), noite)
	_mat_folhas.set_shader_parameter(&"tinta_hora", tinta)
	_mat_borboletas.set_shader_parameter(&"tinta_hora", tinta)
	_mat_caranguejos.set_shader_parameter(&"tinta_hora", tinta)

	var cor_risco: Color = Color(1.0, 0.98, 0.93).lerp(Color(1.0, 0.86, 0.66), tarde).lerp(Color(0.70, 0.82, 1.0), noite)
	_mat_riscos.set_shader_parameter(&"cor_vento", cor_risco)
	_mat_riscos.set_shader_parameter(&"opacidade", lerpf(0.50, 0.30, noite) * _intensidade)

	var brilho_vaga: float = smoothstep(0.90, 1.70, h) * _intensidade
	_mat_vagalumes.set_shader_parameter(&"brilho_noite", brilho_vaga * 1.15)
	var vis_v: int = int(roundf(float(_vaga_ativos) * _intensidade))
	_mmi_vagalumes.multimesh.visible_instance_count = vis_v if brilho_vaga > 0.01 else 0
	_mmi_vagalumes.visible = _mmi_vagalumes.multimesh.visible_instance_count > 0

	var vis_f: int = int(roundf(float(MAX_FOLHAS) * _intensidade))
	_mmi_folhas.multimesh.visible_instance_count = vis_f
	_mmi_folhas.visible = vis_f > 0

	var vis_r: int = int(roundf(float(MAX_RISCOS) * _intensidade))
	_mmi_riscos.multimesh.visible_instance_count = vis_r
	_mmi_riscos.visible = vis_r > 0

	var fator_borb: float = 1.0 - smoothstep(1.15, 1.75, h)
	var vis_b: int = int(roundf(float(MAX_BORBOLETAS) * _intensidade * fator_borb))
	_mmi_borboletas.multimesh.visible_instance_count = vis_b
	_mmi_borboletas.visible = vis_b > 0

	var vis_c: int = int(roundf(float(_car_ativos) * _intensidade))
	_mmi_caranguejos.multimesh.visible_instance_count = vis_c
	_mmi_caranguejos.visible = vis_c > 0


# =============================================================================
# MONTAGEM UNICA (ZERO CRIACAO DE NOS EM JOGO)
# =============================================================================

func _montar() -> void:
	if _montado:
		return
	_montado = true

	var tex_brilho: GradientTexture2D = _tex_radial(Color(1.0, 1.0, 1.0, 1.0), Color(1.0, 0.96, 0.85, 0.0))
	var tex_poeira: GradientTexture2D = _tex_radial(Color(1.0, 0.97, 0.92, 0.92), Color(0.95, 0.90, 0.82, 0.0))
	var tex_folha: ImageTexture = _tex_folha()
	var tex_risco: ImageTexture = _tex_risco()
	var tex_asa: ImageTexture = _tex_borboleta()

	var quad: QuadMesh = QuadMesh.new()
	quad.size = Vector2(1.0, 1.0)

	_mat_polen = ShaderMaterial.new()
	_mat_polen.shader = SHADER_PARTICULA
	_mat_polen.set_shader_parameter(&"textura", tex_brilho)
	_mmi_polen = _criar_mmi("Polen", quad, MAX_POLEN, _mat_polen)

	_mat_folhas = ShaderMaterial.new()
	_mat_folhas.shader = SHADER_FOLHA
	_mat_folhas.set_shader_parameter(&"textura", tex_folha)
	_mmi_folhas = _criar_mmi("Folhas", _malha_folha(), MAX_FOLHAS, _mat_folhas)

	_mat_riscos = ShaderMaterial.new()
	_mat_riscos.shader = SHADER_RISCO
	_mat_riscos.set_shader_parameter(&"textura", tex_risco)
	_mmi_riscos = _criar_mmi("RiscosVento", _malha_risco(), MAX_RISCOS, _mat_riscos)

	_mat_borboletas = ShaderMaterial.new()
	_mat_borboletas.shader = SHADER_BORBOLETA
	_mat_borboletas.set_shader_parameter(&"textura", tex_asa)
	_mmi_borboletas = _criar_mmi("Borboletas", _malha_borboleta(), MAX_BORBOLETAS, _mat_borboletas, true)

	_mat_caranguejos = ShaderMaterial.new()
	_mat_caranguejos.shader = SHADER_CARANGUEJO
	_mmi_caranguejos = _criar_mmi("Caranguejos", _malha_caranguejo(), MAX_CARANGUEJOS, _mat_caranguejos, true)

	_mat_vagalumes = ShaderMaterial.new()
	_mat_vagalumes.shader = SHADER_VAGALUME
	_mmi_vagalumes = _criar_mmi("Vagalumes", quad, MAX_VAGALUMES, _mat_vagalumes)

	_mat_pisadas = ShaderMaterial.new()
	_mat_pisadas.shader = SHADER_PARTICULA
	_mat_pisadas.set_shader_parameter(&"textura", tex_poeira)
	_mat_pisadas.set_shader_parameter(&"opacidade", 0.85)
	_mmi_pisadas = _criar_mmi("Pisadas", quad, MAX_PISADAS, _mat_pisadas)


func _criar_mmi(nome: String, malha: Mesh, total: int, mat: Material, sombra: bool = false) -> MultiMeshInstance3D:
	var mm: MultiMesh = MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_colors = true
	mm.use_custom_data = true
	mm.mesh = malha
	mm.instance_count = total
	mm.visible_instance_count = 0

	var mmi: MultiMeshInstance3D = MultiMeshInstance3D.new()
	mmi.name = nome
	mmi.multimesh = mm
	mmi.material_override = mat
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if sombra else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mmi.gi_mode = GeometryInstance3D.GI_MODE_DISABLED
	# As posicoes ja sao escritas a cada quadro de imagem: sem interpolacao da fisica
	mmi.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	RenderingServer.multimesh_set_physics_interpolated(mm.get_rid(), false)
	add_child(mmi)
	return mmi


# =============================================================================
# 1. POLEN E POEIRA DE LUZ
# =============================================================================

func _popular_polen() -> void:
	_polen_pos.resize(MAX_POLEN)
	_polen_vel.resize(MAX_POLEN)
	_polen_fase.resize(MAX_POLEN)
	_polen_tam.resize(MAX_POLEN)
	_polen_altura_rel.resize(MAX_POLEN)
	var foco: Vector3 = _pos_foco()
	var mm: MultiMesh = _mmi_polen.multimesh
	for i: int in MAX_POLEN:
		var ang: float = _rng.randf_range(0.0, TAU)
		var r: float = sqrt(_rng.randf()) * 14.0
		var x: float = foco.x + cos(ang) * r
		var z: float = foco.z + sin(ang) * r
		var h_rel: float = _rng.randf_range(0.45, 4.2)
		var y_base: float = maxf(_chao(x, z), _mar_y)
		_polen_pos[i] = Vector3(x, y_base + h_rel, z)
		_polen_vel[i] = Vector3(
			VENTO_DIR.x * _rng.randf_range(0.25, 0.70),
			_rng.randf_range(-0.08, 0.12),
			VENTO_DIR.y * _rng.randf_range(0.25, 0.70)
		)
		_polen_fase[i] = _rng.randf()
		_polen_tam[i] = _rng.randf_range(0.055, 0.14)
		_polen_altura_rel[i] = h_rel
		var esc_p: float = _polen_tam[i]
		mm.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3(esc_p, esc_p, esc_p)), _polen_pos[i]))
		mm.set_instance_custom_data(i, Color(1.0, 0.0, _polen_fase[i], 1.0))


func _atualizar_polen(dt: float, foco: Vector3) -> void:
	if not _mmi_polen.visible:
		return
	var mm: MultiMesh = _mmi_polen.multimesh
	var vis: int = mm.visible_instance_count
	var raio_max: float = 15.0
	var boost: float = 1.0 + _rajada_forca * 1.4
	for i: int in vis:
		var p: Vector3 = _polen_pos[i]
		var fase: float = _polen_fase[i]
		p.x += _polen_vel[i].x * boost * dt
		p.z += _polen_vel[i].z * boost * dt
		p.y += (sin(_tempo * 1.4 + fase * TAU) * 0.18 + _polen_vel[i].y) * dt

		var dx: float = p.x - foco.x
		var dz: float = p.z - foco.z
		var dist2: float = dx * dx + dz * dz
		if dist2 > raio_max * raio_max:
			# Reposiciona do lado contra o vento
			var ang: float = _rng.randf_range(-1.3, 1.3)
			var dir_x: float = -VENTO_DIR.x * cos(ang) + VENTO_DIR.y * sin(ang)
			var dir_z: float = -VENTO_DIR.x * sin(ang) - VENTO_DIR.y * cos(ang)
			var r: float = _rng.randf_range(9.0, 14.0)
			p.x = foco.x + dir_x * r
			p.z = foco.z + dir_z * r
			p.y = maxf(_chao(p.x, p.z), _mar_y) + _polen_altura_rel[i]
			dx = p.x - foco.x
			dz = p.z - foco.z
			dist2 = dx * dx + dz * dz

		_polen_pos[i] = p
		var margem: float = 1.0 - smoothstep(10.5 * 10.5, raio_max * raio_max, dist2)
		var esc: float = _polen_tam[i]
		mm.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3(esc, esc, esc)), p))
		mm.set_instance_custom_data(i, Color(margem, 0.0, fase, 1.0))


# =============================================================================
# 2. FOLHAS SOLTAS EM RAJADAS RENTE AO CHAO
# =============================================================================

func _atualizar_rajada(dt: float) -> void:
	if _rajada_tempo > 0.0:
		_rajada_tempo -= dt
		var u: float = clampf(1.0 - _rajada_tempo / 3.6, 0.0, 1.0)
		_rajada_forca = sin(u * PI)
	else:
		_rajada_forca = move_toward(_rajada_forca, 0.0, dt * 0.8)
		_rajada_espera -= dt
		if _rajada_espera <= 0.0:
			_rajada_tempo = 3.6
			_rajada_espera = _rng.randf_range(5.5, 11.0)


func _popular_folhas() -> void:
	_folha_pos.resize(MAX_FOLHAS)
	_folha_vel.resize(MAX_FOLHAS)
	_folha_rot.resize(MAX_FOLHAS)
	_folha_chao.resize(MAX_FOLHAS)
	_folha_vida.resize(MAX_FOLHAS)
	_folha_dur.resize(MAX_FOLHAS)
	_folha_fase.resize(MAX_FOLHAS)
	_folha_tam.resize(MAX_FOLHAS)
	var paleta: Array[Color] = [
		Color(0.38, 0.49, 0.22),
		Color(0.50, 0.58, 0.27),
		Color(0.66, 0.65, 0.34),
		Color(0.84, 0.77, 0.48),
	]
	var mm: MultiMesh = _mmi_folhas.multimesh
	var foco: Vector3 = _pos_foco()
	for i: int in MAX_FOLHAS:
		_folha_fase[i] = _rng.randf()
		_folha_tam[i] = _rng.randf_range(0.06, 0.12)
		_folha_dur[i] = _rng.randf_range(2.6, 4.6)
		_folha_vida[i] = -_rng.randf_range(0.0, 4.0)
		_folha_pos[i] = foco
		_folha_vel[i] = Vector3.ZERO
		_folha_rot[i] = Vector3(_rng.randf_range(0.0, TAU), _rng.randf_range(0.0, TAU), _rng.randf_range(0.0, TAU))
		_folha_chao[i] = foco.y
		mm.set_instance_color(i, paleta[i % paleta.size()])
		mm.set_instance_custom_data(i, Color(_folha_fase[i], 0.0, 0.0, 0.0))
		mm.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ZERO), foco))


func _nascer_folha(i: int, foco: Vector3) -> void:
	var lateral: float = _rng.randf_range(-11.0, 11.0)
	var atras: float = _rng.randf_range(5.0, 14.0)
	var x: float = foco.x - VENTO_DIR.x * atras - VENTO_DIR.y * lateral
	var z: float = foco.z - VENTO_DIR.y * atras + VENTO_DIR.x * lateral
	var y_c: float = maxf(_chao(x, z), _mar_y + 0.1)
	_folha_chao[i] = y_c
	_folha_pos[i] = Vector3(x, y_c + _rng.randf_range(0.25, 1.35), z)
	var spd: float = _rng.randf_range(2.2, 4.6) * (0.65 + 0.85 * _rajada_forca)
	_folha_vel[i] = Vector3(VENTO_DIR.x * spd, _rng.randf_range(-0.15, 0.25), VENTO_DIR.y * spd)
	_folha_dur[i] = _rng.randf_range(2.6, 4.5)
	_folha_vida[i] = _folha_dur[i]


func _atualizar_folhas(dt: float, foco: Vector3) -> void:
	if not _mmi_folhas.visible:
		return
	var mm: MultiMesh = _mmi_folhas.multimesh
	var vis: int = mm.visible_instance_count
	# Atualiza altura do chao de forma escalonada (max 6 chamadas por quadro)
	for step: int in mini(6, vis):
		var idx: int = (_folha_cursor_chao + step) % vis
		if _folha_vida[idx] > 0.0:
			var pf: Vector3 = _folha_pos[idx]
			_folha_chao[idx] = maxf(_chao(pf.x, pf.z), _mar_y + 0.1)
	_folha_cursor_chao = (_folha_cursor_chao + 6) % maxi(vis, 1)

	var oculto: Transform3D = Transform3D(Basis.from_scale(Vector3.ZERO), foco)
	for i: int in vis:
		if _folha_vida[i] <= 0.0:
			_folha_vida[i] -= dt
			var chance: float = (0.35 + 3.2 * _rajada_forca) * dt
			if _folha_vida[i] < -0.4 and _rng.randf() < chance:
				_nascer_folha(i, foco)
			else:
				mm.set_instance_transform(i, oculto)
				continue

		_folha_vida[i] -= dt
		if _folha_vida[i] <= 0.0:
			mm.set_instance_transform(i, oculto)
			continue

		var u: float = 1.0 - _folha_vida[i] / _folha_dur[i]
		var fase: float = _folha_fase[i]
		var p: Vector3 = _folha_pos[i]
		var vel: Vector3 = _folha_vel[i]
		var impulso: float = 0.75 + 1.15 * _rajada_forca
		p.x += (vel.x * impulso + sin(_tempo * 3.1 + fase * TAU) * 0.45) * dt
		p.z += (vel.z * impulso + cos(_tempo * 2.7 + fase * TAU) * 0.45) * dt
		var alvo_y: float = _folha_chao[i] + 0.18 + (0.28 + 0.72 * _rajada_forca) * (0.5 + 0.5 * sin(_tempo * 2.4 + fase * TAU))
		p.y = lerpf(p.y, alvo_y, 1.0 - exp(-4.0 * dt))
		_folha_pos[i] = p

		var rot: Vector3 = _folha_rot[i]
		rot.x += (2.4 + 2.8 * _rajada_forca) * dt
		rot.y += (1.7 + 1.9 * _rajada_forca) * dt
		rot.z += (2.1 + 1.4 * _rajada_forca) * dt
		_folha_rot[i] = rot

		var fade: float = smoothstep(0.0, 0.12, u) * (1.0 - smoothstep(0.82, 1.0, u))
		var esc: float = _folha_tam[i] * fade
		var b: Basis = Basis.from_euler(rot).scaled(Vector3(esc, esc, esc))
		mm.set_instance_transform(i, Transform3D(b, p))


# =============================================================================
# 3. RISCOS DE VENTO FINOS E CURVOS, RAROS
# =============================================================================

func _popular_riscos() -> void:
	_risco_pos.resize(MAX_RISCOS)
	_risco_vida.resize(MAX_RISCOS)
	_risco_dur.resize(MAX_RISCOS)
	_risco_fase.resize(MAX_RISCOS)
	_risco_esc.resize(MAX_RISCOS)
	_risco_vel.resize(MAX_RISCOS)
	var mm: MultiMesh = _mmi_riscos.multimesh
	var foco: Vector3 = _pos_foco()
	var oculto: Transform3D = Transform3D(Basis.from_scale(Vector3.ZERO), foco)
	for i: int in MAX_RISCOS:
		_risco_pos[i] = foco
		_risco_vida[i] = 0.0
		_risco_dur[i] = 2.2
		_risco_fase[i] = _rng.randf()
		_risco_esc[i] = 1.0
		_risco_vel[i] = 3.2
		mm.set_instance_color(i, Color(1.0, 1.0, 1.0, _rng.randf_range(0.65, 1.0)))
		mm.set_instance_custom_data(i, Color(0.0, _risco_fase[i], 0.0, 0.0))
		mm.set_instance_transform(i, oculto)


func _atualizar_riscos(dt: float, foco: Vector3) -> void:
	if not _mmi_riscos.visible:
		return
	var mm: MultiMesh = _mmi_riscos.multimesh
	var vis: int = mm.visible_instance_count
	var oculto: Transform3D = Transform3D(Basis.from_scale(Vector3.ZERO), foco)
	var yaw_vento: float = atan2(-VENTO_DIR.y, VENTO_DIR.x)

	_risco_espera -= dt * (1.0 + _rajada_forca * 2.2)
	if _risco_espera <= 0.0:
		for i: int in vis:
			if _risco_vida[i] <= 0.0:
				var lat: float = _rng.randf_range(-12.0, 12.0)
				var recuo: float = _rng.randf_range(3.0, 12.0)
				var x: float = foco.x - VENTO_DIR.x * recuo - VENTO_DIR.y * lat
				var z: float = foco.z - VENTO_DIR.y * recuo + VENTO_DIR.x * lat
				var y_base: float = maxf(_chao(x, z), _mar_y)
				_risco_pos[i] = Vector3(x, y_base + _rng.randf_range(1.1, 4.0), z)
				_risco_dur[i] = _rng.randf_range(1.7, 2.8)
				_risco_vida[i] = _risco_dur[i]
				_risco_esc[i] = _rng.randf_range(0.85, 1.45)
				_risco_vel[i] = _rng.randf_range(2.6, 4.4)
				_risco_fase[i] = _rng.randf()
				break
		_risco_espera = _rng.randf_range(2.2, 5.2)

	for i: int in vis:
		if _risco_vida[i] <= 0.0:
			mm.set_instance_transform(i, oculto)
			continue
		_risco_vida[i] -= dt
		if _risco_vida[i] <= 0.0:
			mm.set_instance_transform(i, oculto)
			continue
		var u: float = 1.0 - _risco_vida[i] / _risco_dur[i]
		var p: Vector3 = _risco_pos[i]
		p.x += VENTO_DIR.x * _risco_vel[i] * dt
		p.z += VENTO_DIR.y * _risco_vel[i] * dt
		p.y += sin(_tempo * 2.0 + _risco_fase[i] * TAU) * 0.14 * dt
		_risco_pos[i] = p

		var esc: float = _risco_esc[i]
		var b: Basis = Basis(Vector3.UP, yaw_vento).scaled(Vector3(esc, esc, esc))
		mm.set_instance_transform(i, Transform3D(b, p))
		mm.set_instance_custom_data(i, Color(u, _risco_fase[i], 0.0, 0.0))


# =============================================================================
# 4. BORBOLETAS (FOGEM A < 2 M E VOLTAM A POUSAR)
# =============================================================================

func _ponto_terra(min_acima_mar: float, perto_de: Vector3, raio_min: float, raio_max: float) -> Vector3:
	for _t: int in 14:
		var ang: float = _rng.randf_range(0.0, TAU)
		var r: float = _rng.randf_range(raio_min, raio_max)
		var x: float = clampf(perto_de.x + cos(ang) * r, _area.position.x + 1.0, _area.end.x - 1.0)
		var z: float = clampf(perto_de.z + sin(ang) * r, _area.position.z + 1.0, _area.end.z - 1.0)
		var y: float = _chao(x, z)
		if y >= _mar_y + min_acima_mar and _ceu_aberto(x, y, z):
			return Vector3(x, y, z)
	var cx: float = clampf(perto_de.x, _area.position.x + 1.0, _area.end.x - 1.0)
	var cz: float = clampf(perto_de.z, _area.position.z + 1.0, _area.end.z - 1.0)
	return Vector3(cx, maxf(_chao(cx, cz), _mar_y + min_acima_mar), cz)


func _popular_borboletas() -> void:
	_borb_pos.resize(MAX_BORBOLETAS)
	_borb_alvo.resize(MAX_BORBOLETAS)
	_borb_estado.resize(MAX_BORBOLETAS)
	_borb_timer.resize(MAX_BORBOLETAS)
	_borb_yaw.resize(MAX_BORBOLETAS)
	_borb_fase.resize(MAX_BORBOLETAS)
	_borb_tam.resize(MAX_BORBOLETAS)

	var cores: Array[Color] = [
		Color(0.93, 0.86, 0.56),
		Color(0.56, 0.68, 0.78),
		Color(0.84, 0.46, 0.30),
		Color(0.94, 0.90, 0.78),
	]
	var mm: MultiMesh = _mmi_borboletas.multimesh
	var centro: Vector3 = _area.get_center()
	var raio_area: float = maxf(4.0, minf(_area.size.x, _area.size.z) * 0.45)

	for i: int in MAX_BORBOLETAS:
		var pt: Vector3 = _ponto_terra(0.55, centro, 1.0, raio_area)
		var pouso: Vector3 = pt + Vector3(0.0, _rng.randf_range(0.14, 0.42), 0.0)
		_borb_pos[i] = pouso
		_borb_alvo[i] = pouso
		_borb_estado[i] = 0
		_borb_timer[i] = _rng.randf_range(3.0, 12.0)
		_borb_yaw[i] = _rng.randf_range(0.0, TAU)
		_borb_fase[i] = _rng.randf()
		_borb_tam[i] = _rng.randf_range(0.82, 1.18)
		mm.set_instance_color(i, cores[i % cores.size()])
		mm.set_instance_transform(i, Transform3D(Basis(Vector3.UP, _borb_yaw[i]).scaled(Vector3(_borb_tam[i], _borb_tam[i], _borb_tam[i])), pouso))
		mm.set_instance_custom_data(i, Color(3.2, _borb_fase[i], 0.0, 0.0))


func _atualizar_borboletas(dt: float, foco: Vector3) -> void:
	if not _mmi_borboletas.visible:
		return
	var mm: MultiMesh = _mmi_borboletas.multimesh
	var vis: int = mm.visible_instance_count
	var tem_jogador: bool = _jogador != null and is_instance_valid(_jogador)

	for i: int in vis:
		var p: Vector3 = _borb_pos[i]
		var est: int = _borb_estado[i]
		var fase: float = _borb_fase[i]

		if tem_jogador:
			var dx: float = p.x - foco.x
			var dz: float = p.z - foco.z
			var dist2: float = dx * dx + dz * dz
			if dist2 < 4.0 and est != 2:
				# Foge para longe do jogador quando ele chega a menos de 2 m
				est = 2
				_borb_estado[i] = 2
				var dir_fuga: Vector2 = Vector2(dx, dz)
				if dir_fuga.length_squared() < 0.001:
					dir_fuga = Vector2(cos(fase * TAU), sin(fase * TAU))
				else:
					dir_fuga = dir_fuga.normalized()
				var dest_ref: Vector3 = p + Vector3(dir_fuga.x * 6.5, 0.0, dir_fuga.y * 6.5)
				var chao_dest: Vector3 = _ponto_terra(0.55, dest_ref, 0.5, 3.0)
				_borb_alvo[i] = chao_dest + Vector3(0.0, _rng.randf_range(0.16, 0.42), 0.0)
				_borb_timer[i] = _rng.randf_range(2.6, 4.2)

		var freq_asa: float = 3.2
		if est == 0:
			# Pousada ou pairando bem baixinho
			_borb_timer[i] -= dt
			p.y = _borb_alvo[i].y + sin(_tempo * 2.2 + fase * TAU) * 0.03
			if _borb_timer[i] <= 0.0:
				_borb_estado[i] = 1
				var novo: Vector3 = _ponto_terra(0.55, p, 2.5, 6.5)
				_borb_alvo[i] = novo + Vector3(0.0, _rng.randf_range(0.16, 0.44), 0.0)
				_borb_timer[i] = _rng.randf_range(3.0, 5.5)
		else:
			# Voando (1) ou fugindo (2)
			freq_asa = 24.0 if est == 2 else 16.0
			var vel: float = 3.4 if est == 2 else 1.8
			var alvo: Vector3 = _borb_alvo[i]
			var para_alvo: Vector3 = alvo - p
			var dist_h: float = Vector2(para_alvo.x, para_alvo.z).length()
			_borb_timer[i] -= dt

			if dist_h < 0.35 or _borb_timer[i] <= 0.0:
				p = p.lerp(alvo, minf(1.0, dt * 6.0))
				if p.distance_to(alvo) < 0.25 or _borb_timer[i] <= -0.6:
					_borb_estado[i] = 0
					_borb_timer[i] = _rng.randf_range(4.0, 11.0)
					p = alvo
			else:
				var dir_h: Vector2 = Vector2(para_alvo.x, para_alvo.z) / dist_h
				var zigue: float = sin(_tempo * 6.2 + fase * TAU) * 0.55
				p.x += (dir_h.x * vel - dir_h.y * zigue) * dt
				p.z += (dir_h.y * vel + dir_h.x * zigue) * dt
				var arco_y: float = clampf(dist_h * 0.32, 0.0, 1.55) + sin(_tempo * 7.5 + fase * TAU) * 0.14
				var y_desejado: float = alvo.y + arco_y
				p.y = lerpf(p.y, y_desejado, 1.0 - exp(-5.0 * dt))
				_borb_yaw[i] = lerp_angle(_borb_yaw[i], atan2(-dir_h.x, -dir_h.y), 1.0 - exp(-9.0 * dt))

		_borb_pos[i] = p
		var esc: float = _borb_tam[i]
		var incl: float = 0.22 if est != 0 else 0.05
		var b: Basis = Basis(Vector3.UP, _borb_yaw[i]) * Basis(Vector3.RIGHT, incl)
		b = b.scaled(Vector3(esc, esc, esc))
		mm.set_instance_transform(i, Transform3D(b, p))
		mm.set_instance_custom_data(i, Color(freq_asa, fase, 0.0, 0.0))


# =============================================================================
# 5. CARANGUEJOS PEQUENOS NA AREIA (0 A 1,2 M ACIMA DO MAR)
# =============================================================================

func _popular_caranguejos() -> void:
	_car_pos.resize(MAX_CARANGUEJOS)
	_car_dir.resize(MAX_CARANGUEJOS)
	_car_estado.resize(MAX_CARANGUEJOS)
	_car_timer.resize(MAX_CARANGUEJOS)
	_car_prof.resize(MAX_CARANGUEJOS)
	_car_yaw.resize(MAX_CARANGUEJOS)
	_car_fase.resize(MAX_CARANGUEJOS)
	_car_tam.resize(MAX_CARANGUEJOS)

	var mm: MultiMesh = _mmi_caranguejos.multimesh
	# Variacao suave por individuo preservando barriga creme, pontas claras e olhos pintados nos vertices
	var cores: Array[Color] = [
		Color(1.0, 1.0, 1.0),
		Color(1.05, 0.96, 0.90),
		Color(0.92, 0.93, 0.98),
	]
	_car_ativos = 0
	var tentativas: int = 0
	while _car_ativos < MAX_CARANGUEJOS and tentativas < 420:
		tentativas += 1
		var x: float = _rng.randf_range(_area.position.x + 1.0, _area.end.x - 1.0)
		var z: float = _rng.randf_range(_area.position.z + 1.0, _area.end.z - 1.0)
		var y: float = _chao(x, z)
		var h_mar: float = y - _mar_y
		if h_mar >= 0.02 and h_mar <= 1.2 and _ceu_aberto(x, y, z):
			var i: int = _car_ativos
			_car_ativos += 1
			_car_pos[i] = Vector3(x, y, z)
			var ang: float = _rng.randf_range(0.0, TAU)
			_car_dir[i] = Vector2(cos(ang), sin(ang))
			_car_estado[i] = 0
			_car_timer[i] = _rng.randf_range(0.8, 3.2)
			_car_prof[i] = 0.0
			_car_yaw[i] = atan2(-_car_dir[i].y, _car_dir[i].x)
			_car_fase[i] = _rng.randf()
			_car_tam[i] = _rng.randf_range(0.85, 1.25)
			mm.set_instance_color(i, cores[i % cores.size()])
			mm.set_instance_transform(i, Transform3D(Basis(Vector3.UP, _car_yaw[i]).scaled(Vector3(_car_tam[i], _car_tam[i], _car_tam[i])), _car_pos[i]))
			mm.set_instance_custom_data(i, Color(0.0, _car_fase[i], 0.0, 0.0))


func _atualizar_caranguejos(dt: float, foco: Vector3) -> void:
	if not _mmi_caranguejos.visible or _car_ativos <= 0:
		return
	var mm: MultiMesh = _mmi_caranguejos.multimesh
	var vis: int = mm.visible_instance_count
	var tem_jogador: bool = _jogador != null and is_instance_valid(_jogador)

	for i: int in vis:
		var p: Vector3 = _car_pos[i]
		var est: int = _car_estado[i]
		var prof: float = _car_prof[i]
		var ritmo: float = 0.0
		var dist2: float = 9999.0
		var dx: float = 0.0
		var dz: float = 0.0

		if tem_jogador:
			dx = p.x - foco.x
			dz = p.z - foco.z
			dist2 = dx * dx + dz * dz

		if est == 3:
			# Enterrado na areia: desenterra quando o jogador se afasta
			prof = move_toward(prof, 1.0, dt * 3.8)
			if dist2 > 4.5 * 4.5:
				_car_timer[i] -= dt
				if _car_timer[i] <= 0.0:
					_car_estado[i] = 0
					_car_timer[i] = _rng.randf_range(1.2, 3.0)
			else:
				_car_timer[i] = 2.2
		else:
			prof = move_toward(prof, 0.0, dt * 2.4)
			if tem_jogador and dist2 < 3.2 * 3.2:
				if dist2 < 1.85 * 1.85 or (est == 2 and _car_timer[i] <= 0.0):
					_car_estado[i] = 3
					_car_timer[i] = 2.5
				else:
					if est != 2:
						_car_estado[i] = 2
						_car_timer[i] = _rng.randf_range(0.75, 1.25)
					var dir_f: Vector2 = Vector2(dx, dz)
					_car_dir[i] = dir_f.normalized() if dir_f.length_squared() > 0.001 else Vector2(1.0, 0.0)
			elif est == 2:
				_car_estado[i] = 0
				_car_timer[i] = _rng.randf_range(1.0, 2.5)

			est = _car_estado[i]
			if est == 0:
				_car_timer[i] -= dt
				if _car_timer[i] <= 0.0:
					var ang: float = _rng.randf_range(0.0, TAU)
					_car_dir[i] = Vector2(cos(ang), sin(ang))
					_car_estado[i] = 1
					_car_timer[i] = _rng.randf_range(0.7, 2.0)
			elif est == 1 or est == 2:
				_car_timer[i] -= dt
				var vel: float = 2.35 if est == 2 else 0.95
				var dir: Vector2 = _car_dir[i]
				var nx: float = clampf(p.x + dir.x * vel * dt, _area.position.x + 0.5, _area.end.x - 0.5)
				var nz: float = clampf(p.z + dir.y * vel * dt, _area.position.z + 0.5, _area.end.z - 0.5)
				var ny: float = _chao(nx, nz)
				var h_mar: float = ny - _mar_y
				if h_mar >= 0.02 and h_mar <= 1.2:
					p.x = nx
					p.y = ny
					p.z = nz
					ritmo = 1.0 if est == 2 else 0.65
					# Corpo perpendicular a direcao da corrida (anda de lado!)
					var yaw_alvo: float = atan2(-dir.y, dir.x)
					_car_yaw[i] = lerp_angle(_car_yaw[i], yaw_alvo, 1.0 - exp(-12.0 * dt))
				else:
					# Borda da areia: se assustado enterra, senao vira
					if est == 2:
						_car_estado[i] = 3
						_car_timer[i] = 2.5
					else:
						_car_dir[i] = -dir
				if est == 1 and _car_timer[i] <= 0.0:
					_car_estado[i] = 0
					_car_timer[i] = _rng.randf_range(1.2, 3.5)

		_car_pos[i] = p
		_car_prof[i] = prof
		var esc: float = _car_tam[i] * (1.0 - prof * 0.45)
		var pos_vis: Vector3 = p + Vector3(0.0, -prof * 0.14, 0.0)
		var b: Basis = Basis(Vector3.UP, _car_yaw[i]).scaled(Vector3(esc, esc, esc))
		mm.set_instance_transform(i, Transform3D(b, pos_vis))
		mm.set_instance_custom_data(i, Color(ritmo, _car_fase[i], 0.0, 0.0))


# =============================================================================
# 6. VAGA-LUMES A NOITE, LONGE DA AGUA
# =============================================================================

func _popular_vagalumes() -> void:
	_vaga_base.resize(MAX_VAGALUMES)
	_vaga_fase.resize(MAX_VAGALUMES)
	_vaga_freq.resize(MAX_VAGALUMES)
	_vaga_raio.resize(MAX_VAGALUMES)
	_vaga_tam.resize(MAX_VAGALUMES)

	var mm: MultiMesh = _mmi_vagalumes.multimesh
	var cores: Array[Color] = [
		Color(0.86, 1.0, 0.42),
		Color(1.0, 0.92, 0.40),
		Color(0.68, 1.0, 0.56),
	]
	_vaga_ativos = 0
	var tentativas: int = 0
	while _vaga_ativos < MAX_VAGALUMES and tentativas < 520:
		tentativas += 1
		var x: float = _rng.randf_range(_area.position.x + 1.0, _area.end.x - 1.0)
		var z: float = _rng.randf_range(_area.position.z + 1.0, _area.end.z - 1.0)
		var y: float = _chao(x, z)
		# Longe da agua: terreno claramente acima do nivel do mar
		if y > _mar_y + 1.4 and _ceu_aberto(x, y, z):
			var i: int = _vaga_ativos
			_vaga_ativos += 1
			_vaga_base[i] = Vector3(x, y + _rng.randf_range(0.65, 2.7), z)
			_vaga_fase[i] = _rng.randf()
			_vaga_freq[i] = _rng.randf_range(1.25, 2.35)
			_vaga_raio[i] = _rng.randf_range(0.45, 1.4)
			_vaga_tam[i] = _rng.randf_range(0.22, 0.30)
			mm.set_instance_color(i, cores[i % cores.size()])
			mm.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3(_vaga_tam[i], _vaga_tam[i], _vaga_tam[i])), _vaga_base[i]))
			mm.set_instance_custom_data(i, Color(_vaga_fase[i], _vaga_freq[i], 1.0, 0.0))


func _atualizar_vagalumes(_dt: float) -> void:
	if not _mmi_vagalumes.visible or _vaga_ativos <= 0:
		return
	var mm: MultiMesh = _mmi_vagalumes.multimesh
	var vis: int = mm.visible_instance_count
	for i: int in vis:
		var base: Vector3 = _vaga_base[i]
		var fase: float = _vaga_fase[i]
		var r: float = _vaga_raio[i]
		var t: float = _tempo * 0.55 + fase * TAU
		var p: Vector3 = Vector3(
			base.x + cos(t) * r,
			base.y + sin(t * 1.37 + 0.8) * 0.38,
			base.z + sin(t * 0.83) * r
		)
		var esc: float = _vaga_tam[i]
		mm.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3(esc, esc, esc)), p))


# =============================================================================
# 7. POEIRA NOS PES (PISADAS)
# =============================================================================

func _limpar_pisadas() -> void:
	_pis_pos.resize(MAX_PISADAS)
	_pis_vel.resize(MAX_PISADAS)
	_pis_vida.resize(MAX_PISADAS)
	_pis_dur.resize(MAX_PISADAS)
	_pis_tam.resize(MAX_PISADAS)
	_pis_rot.resize(MAX_PISADAS)
	_pis_cursor = 0
	_pis_vivas = 0
	var mm: MultiMesh = _mmi_pisadas.multimesh
	mm.visible_instance_count = MAX_PISADAS
	var oculto: Transform3D = Transform3D(Basis.from_scale(Vector3.ZERO), Vector3.ZERO)
	for i: int in MAX_PISADAS:
		_pis_vida[i] = 0.0
		_pis_dur[i] = 0.5
		mm.set_instance_transform(i, oculto)
		mm.set_instance_custom_data(i, Color(0.0, 0.0, 0.0, 0.0))
	_mmi_pisadas.visible = false


func _atualizar_pisadas(dt: float) -> void:
	if _pis_vivas <= 0:
		_mmi_pisadas.visible = false
		return
	var mm: MultiMesh = _mmi_pisadas.multimesh
	var oculto: Transform3D = Transform3D(Basis.from_scale(Vector3.ZERO), Vector3.ZERO)
	var restam: int = 0
	for i: int in MAX_PISADAS:
		if _pis_vida[i] <= 0.0:
			continue
		_pis_vida[i] -= dt
		if _pis_vida[i] <= 0.0:
			mm.set_instance_transform(i, oculto)
			mm.set_instance_custom_data(i, Color(0.0, 0.0, 0.0, 0.0))
			continue
		restam += 1
		var u: float = 1.0 - _pis_vida[i] / _pis_dur[i]
		var v: Vector3 = _pis_vel[i]
		v *= exp(-3.4 * dt)
		v.y += 0.25 * dt
		_pis_vel[i] = v
		_pis_pos[i] += v * dt
		_pis_rot[i] += 1.2 * dt
		var esc: float = _pis_tam[i] * (0.65 + 1.15 * smoothstep(0.0, 1.0, u))
		var alfa: float = smoothstep(0.0, 0.14, u) * (1.0 - smoothstep(0.35, 1.0, u))
		mm.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3(esc, esc, esc)), _pis_pos[i]))
		mm.set_instance_custom_data(i, Color(alfa, _pis_rot[i], 0.0, 0.0))
	_pis_vivas = restam
	_mmi_pisadas.visible = restam > 0


# =============================================================================
# TEXTURAS E MALHAS PROCEDURAIS (SEM FICHEIROS EXTERNOS)
# =============================================================================

func _tex_radial(centro: Color, borda: Color) -> GradientTexture2D:
	var g: Gradient = Gradient.new()
	g.offsets = PackedFloat32Array([0.0, 0.45, 1.0])
	g.colors = PackedColorArray([centro, centro.lerp(borda, 0.35), borda])
	var t: GradientTexture2D = GradientTexture2D.new()
	t.gradient = g
	t.width = 64
	t.height = 64
	t.fill = GradientTexture2D.FILL_RADIAL
	t.fill_from = Vector2(0.5, 0.5)
	t.fill_to = Vector2(0.5, 0.0)
	return t


func _tex_folha() -> ImageTexture:
	var w: int = 128
	var h: int = 64
	var img: Image = Image.create_empty(w, h, false, Image.FORMAT_RGBA8)
	for y: int in h:
		var ny: float = (float(y) + 0.5) / float(h) * 2.0 - 1.0
		for x: int in w:
			var nx: float = (float(x) + 0.5) / float(w)
			# Pecíolo curto na base (nx < 0.12) e lamina alongada com ponta aguda
			var lamina: float = clampf((nx - 0.10) / 0.90, 0.0, 1.0)
			var curv_eixo: float = sin(lamina * PI) * 0.07
			var dy: float = ny - curv_eixo
			var larg: float = pow(sin(lamina * PI), 0.78) * (1.0 - 0.35 * lamina) * 0.68
			if nx < 0.12:
				larg = maxf(larg, 0.055 * smoothstep(0.0, 0.05, nx))
			var d: float = absf(dy) - larg
			if d < 0.0:
				var borda_a: float = clampf(-d * 14.0, 0.0, 1.0)
				var nerv_central: float = 1.0 - smoothstep(0.0, 0.055, absf(dy))
				var nerv_lat: float = 1.0 - smoothstep(0.0, 0.06, absf(sin((lamina * 7.5 - absf(dy) * 3.8) * PI)))
				nerv_lat *= smoothstep(0.06, 0.18, absf(dy)) * (1.0 - smoothstep(0.75, 0.98, lamina))
				var sombra_borda: float = smoothstep(0.65, 1.0, absf(dy) / maxf(larg, 0.01))
				var tom: float = lerpf(1.06, 0.80, sombra_borda) + nerv_central * 0.14 - nerv_lat * 0.07
				img.set_pixel(x, y, Color(tom, tom * 1.01, tom * 0.93, borda_a))
			else:
				img.set_pixel(x, y, Color(0.0, 0.0, 0.0, 0.0))
	return ImageTexture.create_from_image(img)


func _tex_risco() -> ImageTexture:
	var w: int = 128
	var h: int = 16
	var img: Image = Image.create_empty(w, h, false, Image.FORMAT_RGBA8)
	for y: int in h:
		var ny: float = absf((float(y) + 0.5) / float(h) * 2.0 - 1.0)
		var perfil_y: float = 1.0 - smoothstep(0.15, 0.95, ny)
		for x: int in w:
			var nx: float = (float(x) + 0.5) / float(w)
			var perfil_x: float = smoothstep(0.0, 0.14, nx) * (1.0 - smoothstep(0.84, 1.0, nx))
			img.set_pixel(x, y, Color(1.0, 1.0, 1.0, perfil_x * perfil_y))
	return ImageTexture.create_from_image(img)


func _tex_borboleta() -> ImageTexture:
	var w: int = 128
	var h: int = 128
	var img: Image = Image.create_empty(w, h, false, Image.FORMAT_RGBA8)
	for y: int in h:
		var vy: float = (float(y) + 0.5) / float(h)
		for x: int in w:
			var vx: float = (float(x) + 0.5) / float(w)
			# Asa da frente (alongada, inclinada para cima/fora)
			var p1: Vector2 = Vector2(vx - 0.48, vy - 0.31)
			var a1: float = -0.34
			var r1: Vector2 = Vector2(p1.x * cos(a1) - p1.y * sin(a1), p1.x * sin(a1) + p1.y * cos(a1))
			var rec1: float = 0.05 * sin(atan2(r1.y, r1.x) * 7.0)
			var d1: float = (r1.x / (0.47 + rec1)) * (r1.x / (0.47 + rec1)) + (r1.y / (0.24 + rec1 * 0.6)) * (r1.y / (0.24 + rec1 * 0.6))

			# Asa de tras (mais redonda, recortada, distinta da frente com leve reentrancia)
			var p2: Vector2 = Vector2(vx - 0.36, vy - 0.69)
			var a2: float = 0.28
			var r2: Vector2 = Vector2(p2.x * cos(a2) - p2.y * sin(a2), p2.x * sin(a2) + p2.y * cos(a2))
			var ang2: float = atan2(r2.y, r2.x)
			var rec2: float = 0.055 * sin(ang2 * 6.0)
			var d2: float = (r2.x / (0.34 + rec2)) * (r2.x / (0.34 + rec2)) + (r2.y / (0.24 + rec2 * 0.7)) * (r2.y / (0.24 + rec2 * 0.7))

			# Recorte nitido entre a asa da frente e a de tras
			var d: float = minf(d1, d2)
			if vx > 0.42 and absf(vy - 0.52) < 0.05:
				d += 0.22 * smoothstep(0.42, 0.72, vx)

			if d < 1.0 and vx > 0.02:
				var alfa: float = clampf((1.0 - d) * 18.0, 0.0, 1.0)
				var orla: float = smoothstep(0.70, 0.93, d)
				# Nervuras irradiando da base da asa (0.04, 0.48)
				var rel: Vector2 = Vector2(vx - 0.04, vy - 0.48)
				var ang_n: float = atan2(rel.y, rel.x)
				var dist_n: float = rel.length()
				var nerv: float = 1.0 - smoothstep(0.0, 0.065, absf(sin(ang_n * 6.5)))
				nerv *= smoothstep(0.08, 0.22, dist_n) * (1.0 - smoothstep(0.68, 0.92, d))
				# Pontinhos claros suaves dentro da orla escura
				var pinta: float = (1.0 - smoothstep(0.0, 0.18, absf(sin(ang_n * 9.0)))) * smoothstep(0.76, 0.85, d) * (1.0 - smoothstep(0.88, 0.95, d))
				var cor_base: Color = Color(1.0, 1.0, 1.0, 1.0).lerp(Color(0.92, 0.88, 0.80, 1.0), smoothstep(0.0, 0.45, dist_n))
				var escuro: Color = Color(0.20, 0.16, 0.17, 1.0)
				cor_base = cor_base.lerp(escuro, clampf(orla * 0.85 + nerv * 0.52, 0.0, 0.92))
				cor_base = cor_base.lerp(Color(1.0, 0.98, 0.92, 1.0), pinta * 0.55)
				cor_base.a = alfa
				img.set_pixel(x, y, cor_base)
			else:
				img.set_pixel(x, y, Color(0.0, 0.0, 0.0, 0.0))
	return ImageTexture.create_from_image(img)


func _malha_folha() -> ArrayMesh:
	var st: SurfaceTool = SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var nx: int = 5
	var nz: int = 2
	for j: int in nz + 1:
		var v_uv: float = float(j) / float(nz)
		var z: float = (v_uv - 0.5) * 0.42
		for i: int in nx + 1:
			var u_uv: float = float(i) / float(nx)
			var x: float = (u_uv - 0.5) * 1.0
			var curv: float = -0.09 * (u_uv - 0.5) * (u_uv - 0.5) * 4.0 + 0.045 * absf(v_uv - 0.5)
			st.set_uv(Vector2(u_uv, v_uv))
			st.set_normal(Vector3.UP)
			st.add_vertex(Vector3(x, curv, z))
	for j: int in nz:
		for i: int in nx:
			var a: int = j * (nx + 1) + i
			var b: int = a + 1
			var c: int = a + (nx + 1)
			var d: int = c + 1
			st.add_index(a); st.add_index(b); st.add_index(c)
			st.add_index(b); st.add_index(d); st.add_index(c)
	st.generate_normals()
	return st.commit()


func _malha_risco() -> ArrayMesh:
	var st: SurfaceTool = SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var segs: int = 20
	var comp: float = 4.6
	for i: int in segs + 1:
		var u: float = float(i) / float(segs)
		# Trajetoria fina e curva com espiral leve na ponta
		var x: float = (u - 0.5) * comp
		var curva_z: float = sin(u * PI * 1.35) * 0.42
		var curva_y: float = sin(u * PI) * 0.24
		if u > 0.72:
			var s: float = (u - 0.72) / 0.28
			var ang: float = s * PI * 1.65
			x -= (1.0 - cos(ang)) * 0.24
			curva_y += sin(ang) * 0.22
		var larg: float = (0.042 + 0.022 * sin(u * PI)) * (1.0 - 0.45 * smoothstep(0.75, 1.0, u))
		st.set_uv(Vector2(u, 0.0))
		st.set_normal(Vector3.UP)
		st.add_vertex(Vector3(x, curva_y - larg, curva_z))
		st.set_uv(Vector2(u, 1.0))
		st.set_normal(Vector3.UP)
		st.add_vertex(Vector3(x, curva_y + larg, curva_z))
	for i: int in segs:
		var a: int = i * 2
		st.add_index(a); st.add_index(a + 2); st.add_index(a + 1)
		st.add_index(a + 1); st.add_index(a + 2); st.add_index(a + 3)
	return st.commit()


func _malha_borboleta() -> ArrayMesh:
	var st: SurfaceTool = SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	# Envergadura base ~11 cm (escala 0.82..1.18 -> 9 a 13 cm), asas com dobra leve + corpo fino e antenas
	for lado: int in [-1, 1]:
		var s: float = float(lado)
		var x0: float = 0.005 * s
		var xm: float = 0.032 * s
		var x1: float = 0.056 * s
		var z_f: float = -0.046
		var z_t: float = 0.048
		var p0: Vector3 = Vector3(x0, 0.0, z_f)
		var pm0: Vector3 = Vector3(xm, 0.003, z_f - 0.003)
		var p1: Vector3 = Vector3(x1, -0.002, z_f - 0.002)
		var p2: Vector3 = Vector3(x1, -0.002, z_t)
		var pm1: Vector3 = Vector3(xm, 0.002, z_t)
		var p3: Vector3 = Vector3(x0, 0.0, z_t - 0.004)
		st.set_normal(Vector3.UP)
		st.set_color(Color.WHITE)
		# Metade interna da asa
		st.set_uv(Vector2(0.0, 0.0)); st.add_vertex(p0)
		st.set_uv(Vector2(0.5, 0.0)); st.add_vertex(pm0)
		st.set_uv(Vector2(0.5, 1.0)); st.add_vertex(pm1)
		st.set_uv(Vector2(0.0, 0.0)); st.add_vertex(p0)
		st.set_uv(Vector2(0.5, 1.0)); st.add_vertex(pm1)
		st.set_uv(Vector2(0.0, 1.0)); st.add_vertex(p3)
		# Metade externa da asa
		st.set_uv(Vector2(0.5, 0.0)); st.add_vertex(pm0)
		st.set_uv(Vector2(1.0, 0.0)); st.add_vertex(p1)
		st.set_uv(Vector2(1.0, 1.0)); st.add_vertex(p2)
		st.set_uv(Vector2(0.5, 0.0)); st.add_vertex(pm0)
		st.set_uv(Vector2(1.0, 1.0)); st.add_vertex(p2)
		st.set_uv(Vector2(0.5, 1.0)); st.add_vertex(pm1)

	# Corpo fino (cabeca, torax e abdomen) com UV.x = -1.0
	var pts_corpo: Array[Vector3] = [
		Vector3(0.0, 0.002, -0.025),
		Vector3(0.0, 0.003, -0.012),
		Vector3(0.0, 0.002, 0.004),
		Vector3(0.0, -0.001, 0.028),
	]
	var raios_corpo: Array[float] = [0.0032, 0.0046, 0.0038, 0.0014]
	var cores_corpo: Array[Color] = [Color.WHITE, Color.WHITE, Color.WHITE, Color.WHITE]
	var uvs_corpo: Array[Vector2] = [Vector2(-1.0, 0.0), Vector2(-1.0, 0.0), Vector2(-1.0, 0.0), Vector2(-1.0, 0.0)]
	_add_tubo_suave(st, pts_corpo, raios_corpo, cores_corpo, uvs_corpo, 5, true)

	# Duas antenas finas e curvas saindo da cabeca
	for lado: int in [-1, 1]:
		var s: float = float(lado)
		var pts_ant: Array[Vector3] = [
			Vector3(s * 0.0015, 0.004, -0.024),
			Vector3(s * 0.007, 0.012, -0.036),
			Vector3(s * 0.013, 0.015, -0.045),
		]
		var raios_ant: Array[float] = [0.0010, 0.0008, 0.0013]
		var cores_ant: Array[Color] = [Color.WHITE, Color.WHITE, Color.WHITE]
		var uvs_ant: Array[Vector2] = [Vector2(-1.0, 0.0), Vector2(-1.0, 0.0), Vector2(-1.0, 0.0)]
		_add_tubo_suave(st, pts_ant, raios_ant, cores_ant, uvs_ant, 4, true)
	return st.commit()


func _add_elipsoide_suave(
	st: SurfaceTool,
	centro: Vector3,
	raios: Vector3,
	rot: Basis,
	segs_u: int,
	segs_v: int,
	fn_cor: Callable,
	borda_carapaca: bool,
	uv_valor: Vector2
) -> void:
	var anel: int = segs_u + 1
	var verts: PackedVector3Array = PackedVector3Array()
	var norms: PackedVector3Array = PackedVector3Array()
	var cols: PackedColorArray = PackedColorArray()
	verts.resize((segs_v + 1) * anel)
	norms.resize((segs_v + 1) * anel)
	cols.resize((segs_v + 1) * anel)

	for iv: int in segs_v + 1:
		var fv: float = float(iv) / float(segs_v)
		var phi: float = -PI * 0.5 + PI * fv
		var cp: float = cos(phi)
		var sp: float = sin(phi)
		for iu: int in anel:
			var fu: float = float(iu) / float(segs_u)
			var th: float = TAU * fu
			var ct: float = cos(th)
			var st_a: float = sin(th)
			var d: Vector3 = Vector3(ct * cp, sp, st_a * cp)
			var lp: Vector3
			if borda_carapaca:
				var tras: float = 1.0 - 0.14 * maxf(0.0, d.z)
				var aba: float = 1.0 + 0.095 * exp(-pow((sp - 0.06) / 0.22, 2.0))
				var ry: float = raios.y * (0.68 if sp < 0.0 else 1.0)
				lp = Vector3(d.x * raios.x * tras * aba, d.y * ry, d.z * raios.z * tras)
			else:
				lp = Vector3(d.x * raios.x, d.y * raios.y, d.z * raios.z)
			var nl: Vector3 = Vector3(
				d.x / maxf(raios.x, 0.001),
				d.y / maxf(raios.y, 0.001),
				d.z / maxf(raios.z, 0.001)
			).normalized()
			var idx: int = iv * anel + iu
			verts[idx] = centro + rot * lp
			norms[idx] = (rot * nl).normalized()
			cols[idx] = fn_cor.call(lp, d)

	for iv: int in segs_v:
		for iu: int in segs_u:
			var a: int = iv * anel + iu
			var b: int = a + 1
			var c: int = a + anel
			var d_i: int = c + 1
			if iv > 0:
				st.set_uv(uv_valor)
				st.set_normal(norms[a]); st.set_color(cols[a]); st.add_vertex(verts[a])
				st.set_normal(norms[b]); st.set_color(cols[b]); st.add_vertex(verts[b])
				st.set_normal(norms[c]); st.set_color(cols[c]); st.add_vertex(verts[c])
			if iv < segs_v - 1:
				st.set_uv(uv_valor)
				st.set_normal(norms[b]); st.set_color(cols[b]); st.add_vertex(verts[b])
				st.set_normal(norms[d_i]); st.set_color(cols[d_i]); st.add_vertex(verts[d_i])
				st.set_normal(norms[c]); st.set_color(cols[c]); st.add_vertex(verts[c])


func _add_tubo_suave(
	st: SurfaceTool,
	pts: Array[Vector3],
	raios: Array[float],
	cores: Array[Color],
	uvs: Array[Vector2],
	lados: int,
	fechar_ponta: bool
) -> void:
	var n_pts: int = pts.size()
	if n_pts < 2:
		return
	var anel: int = lados + 1
	var verts: PackedVector3Array = PackedVector3Array()
	var norms: PackedVector3Array = PackedVector3Array()
	verts.resize(n_pts * anel)
	norms.resize(n_pts * anel)

	for k: int in n_pts:
		var t: Vector3
		if k == 0:
			t = (pts[1] - pts[0]).normalized()
		elif k == n_pts - 1:
			t = (pts[k] - pts[k - 1]).normalized()
		else:
			t = (pts[k + 1] - pts[k - 1]).normalized()
		var ref_up: Vector3 = Vector3.UP if absf(t.y) < 0.92 else Vector3.RIGHT
		var u_vec: Vector3 = ref_up.cross(t).normalized()
		var v_vec: Vector3 = t.cross(u_vec).normalized()
		var r: float = raios[k]
		for j: int in anel:
			var ang: float = TAU * float(j) / float(lados)
			var n: Vector3 = (u_vec * cos(ang) + v_vec * sin(ang)).normalized()
			var idx: int = k * anel + j
			verts[idx] = pts[k] + n * r
			norms[idx] = n

	for k: int in n_pts - 1:
		for j: int in lados:
			var a: int = k * anel + j
			var b: int = a + 1
			var c: int = a + anel
			var d_i: int = c + 1
			st.set_normal(norms[a]); st.set_color(cores[k]); st.set_uv(uvs[k]); st.add_vertex(verts[a])
			st.set_normal(norms[c]); st.set_color(cores[k + 1]); st.set_uv(uvs[k + 1]); st.add_vertex(verts[c])
			st.set_normal(norms[b]); st.set_color(cores[k]); st.set_uv(uvs[k]); st.add_vertex(verts[b])

			st.set_normal(norms[b]); st.set_color(cores[k]); st.set_uv(uvs[k]); st.add_vertex(verts[b])
			st.set_normal(norms[c]); st.set_color(cores[k + 1]); st.set_uv(uvs[k + 1]); st.add_vertex(verts[c])
			st.set_normal(norms[d_i]); st.set_color(cores[k + 1]); st.set_uv(uvs[k + 1]); st.add_vertex(verts[d_i])

	if fechar_ponta:
		var ult: int = n_pts - 1
		var ponta_n: Vector3 = (pts[ult] - pts[ult - 1]).normalized()
		var ponta_p: Vector3 = pts[ult] + ponta_n * raios[ult] * 0.85
		for j: int in lados:
			var a: int = ult * anel + j
			var b: int = a + 1
			st.set_normal(norms[a]); st.set_color(cores[ult]); st.set_uv(uvs[ult]); st.add_vertex(verts[a])
			st.set_normal(ponta_n); st.set_color(cores[ult]); st.set_uv(uvs[ult]); st.add_vertex(ponta_p)
			st.set_normal(norms[b]); st.set_color(cores[ult]); st.set_uv(uvs[ult]); st.add_vertex(verts[b])


func _malha_caranguejo() -> ArrayMesh:
	var st: SurfaceTool = SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)

	var cor_costas: Color = Color(0.68, 0.22, 0.16)
	var cor_mancha: Color = Color(0.42, 0.13, 0.11)
	var cor_borda: Color = Color(0.86, 0.38, 0.23)
	var cor_barriga: Color = Color(0.95, 0.88, 0.72)
	var cor_pata_base: Color = Color(0.84, 0.36, 0.22)
	var cor_pata_ponta: Color = Color(0.92, 0.74, 0.56)
	var cor_pinca_clara: Color = Color(0.96, 0.86, 0.68)

	# 1) Carapaca larga e achatada (elipsoide com borda, costas escuras manchadas, barriga creme) ~120 tris
	var fn_carapaca: Callable = func(lp: Vector3, d: Vector3) -> Color:
		if d.y < -0.10:
			return cor_barriga.lerp(cor_borda, smoothstep(-0.45, -0.10, d.y) * 0.35)
		var topo: float = smoothstep(-0.08, 0.55, d.y)
		var base: Color = cor_borda.lerp(cor_costas, topo)
		var ruido_m: float = sin(lp.x * 46.0 + 0.7) * cos(lp.z * 52.0 - 0.4) + 0.5 * sin((lp.x - lp.z) * 70.0)
		var mancha: float = smoothstep(0.32, 0.88, ruido_m) * smoothstep(0.18, 0.65, d.y)
		return base.lerp(cor_mancha, mancha * 0.72)

	_add_elipsoide_suave(
		st, Vector3(0.0, 0.056, 0.0), Vector3(0.082, 0.032, 0.063),
		Basis.IDENTITY, 12, 6, fn_carapaca, true, Vector2(0.0, 0.0)
	)

	# 2) 8 patas (4 por lado) em dois segmentos curvos que afinam, com fase alternada ~200 tris
	for lado: int in [-1, 1]:
		var s: float = float(lado)
		for k: int in 4:
			var t_z: float = float(k) / 3.0
			var z0: float = lerpf(-0.022, 0.038, t_z)
			var leque: float = lerpf(-0.018, 0.038, t_z)
			var pts_p: Array[Vector3] = [
				Vector3(s * 0.068, 0.047, z0),
				Vector3(s * 0.112, 0.062, z0 + leque * 0.55),
				Vector3(s * 0.146, 0.005, z0 + leque),
			]
			var raios_p: Array[float] = [0.0105, 0.0080, 0.0026]
			var cores_p: Array[Color] = [cor_pata_base, cor_pata_base.lerp(cor_pata_ponta, 0.35), cor_pata_ponta]
			var fase_alt: float = 0.0 if ((k + (0 if lado < 0 else 1)) % 2 == 0) else 0.5
			var uvs_p: Array[Vector2] = [
				Vector2(fase_alt, 0.0),
				Vector2(fase_alt, 0.48),
				Vector2(fase_alt, 1.0),
			]
			_add_tubo_suave(st, pts_p, raios_p, cores_p, uvs_p, 5, true)

	# 3) Duas pincas abertas de tamanhos diferentes (+X maior, -X menor) com pontas claras ~268 tris
	var uvs_zero3: Array[Vector2] = [Vector2.ZERO, Vector2.ZERO, Vector2.ZERO]
	var uvs_zero2: Array[Vector2] = [Vector2.ZERO, Vector2.ZERO]
	for lado: int in [-1, 1]:
		var s: float = float(lado)
		var esc_p: float = 1.28 if lado > 0 else 0.84
		var ombro: Vector3 = Vector3(s * 0.060, 0.048, -0.044)
		var cotovelo: Vector3 = Vector3(s * (0.088 + 0.012 * esc_p), 0.046, -0.068 - 0.008 * esc_p)
		var pulso: Vector3 = Vector3(s * (0.072 + 0.014 * esc_p), 0.052, -0.092 - 0.014 * esc_p)
		var pts_br: Array[Vector3] = [ombro, cotovelo, pulso]
		var raios_br: Array[float] = [0.012 * esc_p, 0.013 * esc_p, 0.014 * esc_p]
		var cores_br: Array[Color] = [cor_pata_base, cor_borda, cor_borda]
		_add_tubo_suave(st, pts_br, raios_br, cores_br, uvs_zero3, 5, false)

		var rot_palma: Basis = Basis(Vector3.UP, s * 0.45) * Basis(Vector3.RIGHT, -0.15)
		var centro_palma: Vector3 = pulso + Vector3(-s * 0.012 * esc_p, 0.004 * esc_p, -0.018 * esc_p)
		var fn_palma: Callable = func(_lp: Vector3, d: Vector3) -> Color:
			return cor_borda.lerp(cor_pinca_clara, smoothstep(-0.3, 0.7, -d.y) * 0.45 + smoothstep(0.1, 0.9, -d.z) * 0.35)
		_add_elipsoide_suave(
			st, centro_palma, Vector3(0.017, 0.016, 0.024) * esc_p,
			rot_palma, 8, 5, fn_palma, false, Vector2.ZERO
		)
		# Dedo inferior (fixo) e dedo superior (movel) abertos em V com pontas claras
		var d_inf_0: Vector3 = centro_palma + Vector3(-s * 0.008 * esc_p, -0.008 * esc_p, -0.016 * esc_p)
		var d_inf_1: Vector3 = d_inf_0 + Vector3(-s * 0.020 * esc_p, -0.006 * esc_p, -0.015 * esc_p)
		var d_inf_2: Vector3 = d_inf_1 + Vector3(-s * 0.014 * esc_p, 0.004 * esc_p, -0.005 * esc_p)
		var pts_di: Array[Vector3] = [d_inf_0, d_inf_1, d_inf_2]
		var raios_di: Array[float] = [0.0085 * esc_p, 0.0062 * esc_p, 0.0022 * esc_p]
		var cores_di: Array[Color] = [cor_borda, cor_pinca_clara, cor_pinca_clara]
		_add_tubo_suave(st, pts_di, raios_di, cores_di, uvs_zero3, 5, true)

		var d_sup_0: Vector3 = centro_palma + Vector3(-s * 0.006 * esc_p, 0.008 * esc_p, -0.014 * esc_p)
		var d_sup_1: Vector3 = d_sup_0 + Vector3(-s * 0.018 * esc_p, 0.011 * esc_p, -0.015 * esc_p)
		var d_sup_2: Vector3 = d_sup_1 + Vector3(-s * 0.015 * esc_p, 0.001 * esc_p, -0.004 * esc_p)
		var pts_ds: Array[Vector3] = [d_sup_0, d_sup_1, d_sup_2]
		var raios_ds: Array[float] = [0.0078 * esc_p, 0.0056 * esc_p, 0.0020 * esc_p]
		var cores_ds: Array[Color] = [cor_costas, cor_pinca_clara, cor_pinca_clara]
		_add_tubo_suave(st, pts_ds, raios_ds, cores_ds, uvs_zero3, 5, true)

	# 4) Olhos em hastes finas com globo escuro e ponto de brilho branco ~124 tris
	var fn_olho: Callable = func(_lp: Vector3, _d: Vector3) -> Color: return Color(0.08, 0.07, 0.10)
	var fn_brilho: Callable = func(_lp: Vector3, _d: Vector3) -> Color: return Color(1.35, 1.35, 1.35)
	for lado: int in [-1, 1]:
		var s: float = float(lado)
		var h0: Vector3 = Vector3(s * 0.024, 0.068, -0.052)
		var h1: Vector3 = Vector3(s * 0.028, 0.095, -0.060)
		var pts_h: Array[Vector3] = [h0, h1]
		var raios_h: Array[float] = [0.0048, 0.0040]
		var cores_h: Array[Color] = [cor_borda, cor_barriga]
		_add_tubo_suave(st, pts_h, raios_h, cores_h, uvs_zero2, 5, false)
		_add_elipsoide_suave(
			st, h1 + Vector3(0.0, 0.005, -0.002), Vector3(0.0088, 0.0088, 0.0088),
			Basis.IDENTITY, 6, 4, fn_olho, false, Vector2.ZERO
		)
		_add_elipsoide_suave(
			st, h1 + Vector3(s * 0.0025, 0.0095, -0.0082), Vector3(0.0032, 0.0032, 0.0032),
			Basis.IDENTITY, 4, 3, fn_brilho, false, Vector2.ZERO
		)

	return st.commit()
