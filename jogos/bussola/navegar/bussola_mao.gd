class_name BussolaMao
extends Node3D

## Bussola quebrada de ref/pistas.gd presa ao barco no canto inferior da vista.
## Camadas separadas por >= 5 mm (sem z-fighting): caixa de bronze, mostrador
## creme liso, rosa anil de 8 pontas com N grande vermelho, agulha vermelha e
## branca bem acima, aro grosso de latao amassado num ponto e vidro com duas
## rachas claras e um brilho suave. Virada ~60 graus para a camera, ~300 px a 1080p.

const MAX_PASSO_FISICA: float = 0.02
const DIAMETRO_MODELO: float = 0.340 # diametro externo com o aro grosso

# Alturas de cada camada do mostrador em metros (todas separadas por >= 5 mm)
const Y_FUNDO_CAIXA: float = 0.092
const Y_MOSTRADOR: float = 0.104
const Y_ROSA: float = 0.112
const Y_LETRAS: float = 0.118
const Y_AGULHA: float = 0.131
const Y_RACHAS: float = 0.146
const Y_BRILHO: float = 0.151

const COR_BRONZE: String = "b06219"
const COR_BRONZE_ESC: String = "753e10"
const COR_MOSTRADOR: String = "fff0c2"
const COR_ARO: String = "f0a935"
const COR_MARCA: String = "854122"
const COR_ANIL: String = "173257"
const COR_CAUDA: String = "f8f4ec"
const COR_PONTA: String = "d4261d"
const COR_OURO: String = "e7a545"
const COR_FERRO: String = "353343"
const COR_VIDRO: String = "f7fdff"

@export var destino: Vector3 = Vector3(0.0, 0.0, -200.0)
@export var deslocamento_canto: Vector2 = Vector2(0.72, -0.56) # NDC [-1..1], toda dentro da tela
@export var distancia_camera: float = 0.88
@export var fracao_altura_tela: float = 0.278 # ~300 px em 1080p
@export var mostrar_na_camera: bool = true

var barco: Node3D = null
var camera: Camera3D = null
var luz_lanterna: float = 1.0

var _suporte: Node3D = null
var _rosa: Node3D = null
var _agulha: Node3D = null
var _mat_corpo: StandardMaterial3D = null
var _mat_mostrador: StandardMaterial3D = null
var _mat_agulha: StandardMaterial3D = null
var _mat_brilho: StandardMaterial3D = null
var _mat_rachas: StandardMaterial3D = null

var _ang_rosa: float = 0.0
var _vel_rosa: float = 0.0
var _ang_agulha: float = 0.0
var _vel_agulha: float = 0.0
var _tempo: float = 0.0
var _inicializada: bool = false
var _balanco_x: float = 0.0
var _balanco_z: float = 0.0

# Buffers temporarios usados somente na construcao inicial da malha (nunca por quadro)
var _v: PackedVector3Array = PackedVector3Array()
var _ns: PackedVector3Array = PackedVector3Array()
var _col: PackedColorArray = PackedColorArray()
var _ix: PackedInt32Array = PackedInt32Array()
var _origem: Transform3D = Transform3D.IDENTITY
var _pilha: Array[Transform3D] = []


func _ready() -> void:
	_construir_modelo()
	_sincronizar_imediato()


func configurar(p_barco: Node3D, p_camera: Camera3D, p_destino: Vector3) -> void:
	barco = p_barco
	camera = p_camera
	destino = p_destino
	_sincronizar_imediato()


func definir_luz_lanterna(valor: float) -> void:
	luz_lanterna = clampf(valor, 0.0, 1.0)
	_atualizar_brilho_noturno()


## Retorna de 0.0 (proa oposta ao destino) ate 1.0 (proa alinhada com o destino).
func rumo_certo() -> float:
	var ref: Node3D = _no_referencia()
	var frente: Vector3 = _frente_plana(ref)
	var pos: Vector3 = ref.global_position
	var v_dest: Vector3 = Vector3(destino.x - pos.x, 0.0, destino.z - pos.z)
	if v_dest.length_squared() < 0.0001:
		return 1.0
	var dir_dest: Vector3 = v_dest.normalized()
	return clampf((frente.dot(dir_dest) + 1.0) * 0.5, 0.0, 1.0)


func angulo_agulha() -> float:
	return _ang_agulha


func angulo_destino() -> float:
	var ref: Node3D = _no_referencia()
	return _angulo_para_direcao(ref, _direcao_destino(ref))


func angulo_rosa() -> float:
	return _ang_rosa


func erro_agulha_graus() -> float:
	return rad_to_deg(absf(angle_difference(_ang_agulha, angulo_destino())))


## Retorna a menor separacao vertical em milimetros entre camadas consecutivas do mostrador.
func menor_separacao_camadas_mm() -> float:
	var ys: PackedFloat32Array = PackedFloat32Array([
		_topo_mesh("FundoMostrador", Y_MOSTRADOR),
		_base_mesh_em(_rosa, "EstrelaRosa", Y_ROSA),
		_y_letra_rosa("Letra_N", Y_LETRAS),
		_base_mesh_em(_agulha, "Ponteiro", Y_AGULHA - 0.004),
		_base_mesh("RachadurasVidro", Y_RACHAS),
		_base_mesh("BrilhoVidro", Y_BRILHO),
	])
	var menor: float = 999.0
	for i: int in ys.size() - 1:
		var dif_mm: float = (ys[i + 1] - ys[i]) * 1000.0
		menor = minf(menor, dif_mm)
	return menor


func _topo_mesh(nome: String, padrao: float) -> float:
	if _suporte == null:
		return padrao
	var mi: MeshInstance3D = _suporte.get_node_or_null(nome) as MeshInstance3D
	if mi == null or mi.mesh == null:
		return padrao
	var bb: AABB = mi.mesh.get_aabb()
	return mi.position.y + bb.end.y


func _base_mesh(nome: String, padrao: float) -> float:
	if _suporte == null:
		return padrao
	var mi: MeshInstance3D = _suporte.get_node_or_null(nome) as MeshInstance3D
	if mi == null or mi.mesh == null:
		return padrao
	var bb: AABB = mi.mesh.get_aabb()
	return mi.position.y + bb.position.y


func _base_mesh_em(pai: Node3D, nome: String, padrao: float) -> float:
	if pai == null:
		return padrao
	var mi: MeshInstance3D = pai.get_node_or_null(nome) as MeshInstance3D
	if mi == null or mi.mesh == null:
		return padrao
	var bb: AABB = mi.mesh.get_aabb()
	return pai.position.y + mi.position.y + bb.position.y


func _y_letra_rosa(nome: String, padrao: float) -> float:
	if _rosa == null:
		return padrao
	var lbl: Node3D = _rosa.get_node_or_null(nome) as Node3D
	if lbl == null:
		return padrao
	return _rosa.position.y + lbl.position.y


func _process(delta: float) -> void:
	passo(delta)


func passo(delta: float) -> void:
	if not visible:
		return
	var dt: float = clampf(delta, 0.0, 0.25)
	if dt <= 0.0:
		return
	if not _inicializada:
		_sincronizar_imediato()

	_tempo += dt
	var ref: Node3D = _no_referencia()
	var alvo_rosa: float = _angulo_para_direcao(ref, Vector3(0.0, 0.0, -1.0))
	var alvo_agulha: float = _angulo_para_direcao(ref, _direcao_destino(ref))

	var restante: float = dt
	while restante > 0.0:
		var h: float = minf(restante, MAX_PASSO_FISICA)
		restante -= h
		_integrar_mecanica(h, alvo_rosa, alvo_agulha)

	# Tremor metalico sutil da agulha presa pelo pino (max ~1.35 grau)
	var tremor: float = sin(_tempo * 23.0) * 0.015 + sin(_tempo * 37.3 + 1.1) * 0.0085
	var folga_estatica: float = clampf(absf(angle_difference(_ang_agulha, alvo_agulha)) * 0.5, 0.0, 1.0)
	var tremor_total: float = tremor * (0.55 + 0.45 * folga_estatica)

	if _rosa != null:
		_rosa.rotation.y = _ang_rosa
	if _agulha != null:
		_agulha.rotation.y = _ang_agulha + tremor_total
		_agulha.rotation.z = clampf(_vel_agulha * 0.018, -0.04, 0.04)

	_atualizar_pose_camera(dt)
	_atualizar_brilho_noturno()


func _integrar_mecanica(h: float, alvo_rosa: float, alvo_agulha: float) -> void:
	var erro_r: float = angle_difference(_ang_rosa, alvo_rosa)
	var acel_r: float = erro_r * 52.0 - _vel_rosa * 11.5
	_vel_rosa = clampf(_vel_rosa + acel_r * h, -18.0, 18.0)
	_ang_rosa = wrapf(_ang_rosa + _vel_rosa * h, -PI, PI)

	var erro_a: float = angle_difference(_ang_agulha, alvo_agulha)
	var abs_erro: float = absf(erro_a)

	var hesitacao: float = 1.0
	if abs_erro > 0.14:
		var pulso_trava: float = 0.5 + 0.5 * sin(_tempo * 14.5 + _ang_agulha * 3.0)
		hesitacao = lerpf(0.62, 1.12, pulso_trava)

	var rigidez: float = 42.0 * hesitacao
	var amortecimento: float = 9.2
	var acel_a: float = erro_a * rigidez - _vel_agulha * amortecimento

	if abs_erro > 0.03 and absf(_vel_agulha) < 0.35:
		acel_a -= signf(_vel_agulha) * 1.4

	_vel_agulha = clampf(_vel_agulha + acel_a * h, -14.0, 14.0)
	_ang_agulha = wrapf(_ang_agulha + _vel_agulha * h, -PI, PI)


func _sincronizar_imediato() -> void:
	if not is_inside_tree():
		return
	var ref: Node3D = _no_referencia()
	_ang_rosa = _angulo_para_direcao(ref, Vector3(0.0, 0.0, -1.0))
	_ang_agulha = _angulo_para_direcao(ref, _direcao_destino(ref))
	_vel_rosa = 0.0
	_vel_agulha = 0.0
	_inicializada = true
	if _rosa != null:
		_rosa.rotation.y = _ang_rosa
	if _agulha != null:
		_agulha.rotation.y = _ang_agulha


func _atualizar_pose_camera(dt: float) -> void:
	if not mostrar_na_camera or camera == null or not is_instance_valid(camera):
		return
	if not is_inside_tree() or not camera.is_inside_tree():
		return

	var vp: Viewport = camera.get_viewport()
	var tam: Vector2 = vp.get_visible_rect().size if vp != null else Vector2(1920.0, 1080.0)
	var aspecto: float = tam.x / maxf(tam.y, 1.0)
	var meia_alt: float = distancia_camera * tan(deg_to_rad(camera.fov) * 0.5)
	var meia_larg: float = meia_alt * aspecto

	# Escala exata para ~300 px de diametro em 1080p (fracao_altura_tela ~ 0.278)
	var diam_mundo_alvo: float = fracao_altura_tela * (meia_alt * 2.0)
	var esc_exata: float = diam_mundo_alvo / DIAMETRO_MODELO

	var alvo_bx: float = 0.0
	var alvo_bz: float = 0.0
	if barco != null and is_instance_valid(barco):
		alvo_bx = clampf(barco.rotation.x * 0.25, -0.10, 0.10)
		alvo_bz = clampf(barco.rotation.z * 0.28, -0.12, 0.12)
	var f_suave: float = 1.0 - exp(-7.0 * dt)
	_balanco_x = lerpf(_balanco_x, alvo_bx, f_suave)
	_balanco_z = lerpf(_balanco_z, alvo_bz, f_suave)

	# Garante que a bussola inteira fique dentro da tela com folga confortavel
	var raio_ndc_y: float = fracao_altura_tela
	var raio_ndc_x: float = raio_ndc_y / maxf(aspecto, 0.5)
	var cx: float = clampf(deslocamento_canto.x, -1.0 + raio_ndc_x + 0.04, 1.0 - raio_ndc_x - 0.05)
	var cy: float = clampf(deslocamento_canto.y, -1.0 + raio_ndc_y + 0.08, 1.0 - raio_ndc_y - 0.05)

	var pos_local: Vector3 = Vector3(
		cx * meia_larg + _balanco_z * 0.025,
		cy * meia_alt - _balanco_x * 0.020,
		-distancia_camera
	)
	var base_cam: Transform3D = camera.global_transform
	# Virada ~60 graus para a camera (1.047 rad em X) para leitura imediata
	var rot_local: Basis = Basis(Vector3.UP, -0.14 + _balanco_z * 0.20) \
		* Basis(Vector3.RIGHT, deg_to_rad(60.0) + _balanco_x * 0.35) \
		* Basis(Vector3.BACK, _balanco_z * 0.28)

	global_transform = Transform3D(
		base_cam.basis * rot_local.scaled(Vector3.ONE * esc_exata),
		base_cam * pos_local
	)


func _atualizar_brilho_noturno() -> void:
	if _mat_mostrador == null or _mat_agulha == null:
		return
	# Mantem o mostrador creme sempre nitido e livre de manchas roxas do ambiente noturno
	var tom_luz: Color = Color(0.76, 0.84, 0.96).lerp(Color(1.0, 0.92, 0.76), luz_lanterna)
	_mat_mostrador.albedo_color = tom_luz
	_mat_agulha.albedo_color = Color(0.86, 0.88, 0.94).lerp(Color(1.0, 0.96, 0.88), luz_lanterna)


func _no_referencia() -> Node3D:
	if barco != null and is_instance_valid(barco):
		return barco
	return self


func _frente_plana(no: Node3D) -> Vector3:
	var f: Vector3 = -no.global_basis.z
	f.y = 0.0
	if f.length_squared() < 0.0001:
		return Vector3(0.0, 0.0, -1.0)
	return f.normalized()


func _direcao_destino(no: Node3D) -> Vector3:
	var pos: Vector3 = no.global_position
	var v: Vector3 = Vector3(destino.x - pos.x, 0.0, destino.z - pos.z)
	if v.length_squared() < 0.0001:
		return _frente_plana(no)
	return v.normalized()


func _angulo_para_direcao(no: Node3D, dir_mundo: Vector3) -> float:
	var frente: Vector3 = _frente_plana(no)
	var direita: Vector3 = Vector3(-frente.z, 0.0, frente.x)
	var avanco: float = dir_mundo.dot(frente)
	var lateral: float = dir_mundo.dot(direita)
	return atan2(-lateral, avanco)


# ==============================================================================
# Construcao procedural limpa (camadas com >= 5 mm de separacao vertical)
# ==============================================================================

func _construir_modelo() -> void:
	# Latao e bronze com volume 3D quente
	_mat_corpo = StandardMaterial3D.new()
	_mat_corpo.vertex_color_use_as_albedo = true
	_mat_corpo.vertex_color_is_srgb = true
	_mat_corpo.metallic = 0.55
	_mat_corpo.roughness = 0.34
	_mat_corpo.emission_enabled = true
	_mat_corpo.emission = Color(0.42, 0.28, 0.12)
	_mat_corpo.emission_energy_multiplier = 0.75

	# Mostrador e rosa: leitura limpa e lisa, sem reflexo roxo do ceu noturno
	_mat_mostrador = StandardMaterial3D.new()
	_mat_mostrador.vertex_color_use_as_albedo = true
	_mat_mostrador.vertex_color_is_srgb = true
	_mat_mostrador.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED

	# Agulha vermelha e branca nitida e vibrante bem acima da rosa
	_mat_agulha = StandardMaterial3D.new()
	_mat_agulha.vertex_color_use_as_albedo = true
	_mat_agulha.vertex_color_is_srgb = true
	_mat_agulha.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_mat_agulha.metallic = 0.18
	_mat_agulha.roughness = 0.32
	_mat_agulha.emission_enabled = true
	_mat_agulha.emission = Color(0.55, 0.42, 0.28)
	_mat_agulha.emission_energy_multiplier = 0.45

	# Rachaduras claras do vidro (unshaded puro, sem tampa opaca por baixo)
	_mat_rachas = StandardMaterial3D.new()
	_mat_rachas.vertex_color_use_as_albedo = true
	_mat_rachas.vertex_color_is_srgb = true
	_mat_rachas.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED

	# Brilho sutil do vidro em meia-lua diagonal (sem tingir o mostrador)
	_mat_brilho = StandardMaterial3D.new()
	_mat_brilho.albedo_color = Color(1.0, 0.99, 0.94, 0.24)
	_mat_brilho.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_mat_brilho.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_mat_brilho.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED

	_suporte = Node3D.new()
	_suporte.name = "CorpoBussola"
	add_child(_suporte)

	# 1. Caixa de bronze rebaixada (topo interno em Y_FUNDO_CAIXA = 0.092, 12 mm abaixo do mostrador)
	_limpar_buffers()
	_torno(Vector3.ZERO, [
		0.000, 0.145,
		0.025, 0.168,
		0.075, 0.166,
		Y_FUNDO_CAIXA, 0.156,
	], COR_BRONZE, 28)
	# Parede lateral externa subindo ate o aro de latao (anel oco, sem tampar o mostrador!)
	_anel_parede(Y_FUNDO_CAIXA, 0.128, 0.140, 0.164, COR_BRONZE, COR_BRONZE_ESC, 28)
	# Aro grosso de latao amassado num ponto (i == 3 e 4 faltam, pontas amassadas para dentro)
	for i: int in 24:
		if i == 3 or i == 4:
			continue
		var a: float = TAU * float(i) / 24.0
		var b: float = TAU * float(i + 1) / 24.0
		var r_a: float = 0.141 if i == 5 else 0.152
		var r_b: float = 0.141 if i == 2 else 0.152
		_tubo(
			Vector3(sin(a) * r_a, 0.130, cos(a) * r_a),
			Vector3(sin(b) * r_b, 0.130, cos(b) * r_b),
			0.017, COR_ARO, 8
		)
	# Haste de fixacao no barco
	_torno(Vector3(0.0, -0.055, 0.0), [0.0, 0.048, 0.042, 0.036, 0.062, 0.064], COR_BRONZE, 14)
	_tubo(Vector3(0.0, -0.055, 0.0), Vector3(0.0, -0.18, 0.035), 0.022, COR_FERRO, 8)
	# Seta fixa de proa no topo do aro (-Z)
	_face([
		Vector3(-0.018, 0.149, -0.168),
		Vector3(0.0, 0.149, -0.136),
		Vector3(0.018, 0.149, -0.168),
	], COR_PONTA, Vector3.UP)
	_juntar(_suporte, "Caixa", _mat_corpo)

	# 2. Mostrador creme liso (disco plano de y = 0.100 ate Y_MOSTRADOR = 0.104)
	_limpar_buffers()
	_tubo(Vector3(0.0, 0.100, 0.0), Vector3(0.0, Y_MOSTRADOR, 0.0), 0.138, COR_MOSTRADOR, 32)
	_juntar(_suporte, "FundoMostrador", _mat_mostrador)

	# 3. Rosa dos ventos azul-anil de 8 pontas + riscos da borda (em Y_ROSA = 0.112, +8 mm do mostrador)
	_rosa = Node3D.new()
	_rosa.name = "Rosa"
	_rosa.position = Vector3(0.0, Y_ROSA, 0.0)
	_suporte.add_child(_rosa)

	_limpar_buffers()
	# Riscos cardeais e intermediarios na borda do mostrador
	for i: int in 24:
		var a: float = TAU * float(i) / 24.0
		var r_in: float = 0.116 if i % 3 == 0 else 0.124
		var larg_r: float = 0.0042 if i % 3 == 0 else 0.0022
		var dx: float = sin(a)
		var dz: float = cos(a)
		var px: float = cos(a) * larg_r
		var pz: float = -sin(a) * larg_r
		_face([
			Vector3(dx * r_in - px, 0.0, dz * r_in - pz),
			Vector3(dx * 0.134 - px, 0.0, dz * 0.134 - pz),
			Vector3(dx * 0.134 + px, 0.0, dz * 0.134 + pz),
			Vector3(dx * r_in + px, 0.0, dz * r_in + pz),
		], COR_MARCA, Vector3.UP)

	# Estrela de 8 pontas em azul-anil (sem triangulos sobrepostos no mesmo plano!)
	for i: int in 8:
		_local(Vector3.ZERO, Basis(Vector3.UP, float(i) * PI * 0.25))
		var comp: float = 0.094 if i % 2 == 0 else 0.060
		var larg: float = 0.023 if i % 2 == 0 else 0.017
		var cor_esq: String = COR_PONTA if i == 0 else COR_ANIL
		var cor_dir: String = COR_OURO if i == 0 else "254a7a"
		_face([Vector3.ZERO, Vector3(0.0, 0.0, -comp), Vector3(-larg, 0.0, -0.010)], cor_esq, Vector3.UP)
		_face([Vector3.ZERO, Vector3(larg, 0.0, -0.010), Vector3(0.0, 0.0, -comp)], cor_dir, Vector3.UP)
		_volta()
	_juntar(_rosa, "EstrelaRosa", _mat_mostrador)

	# N grande vermelho e S, L, O em anil (em Y_LETRAS = 0.118, +6 mm acima da rosa)
	var dy_letra: float = Y_LETRAS - Y_ROSA
	_criar_letra_rosa("N", Vector3(0.0, dy_letra, -0.106), Color("#c91f17"), 64)
	_criar_letra_rosa("S", Vector3(0.0, dy_letra, 0.108), Color("#173257"), 38)
	_criar_letra_rosa("L", Vector3(0.108, dy_letra, 0.0), Color("#173257"), 38)
	_criar_letra_rosa("O", Vector3(-0.108, dy_letra, 0.0), Color("#173257"), 38)

	# 4. Agulha quebrada vermelha e branca bem por cima (em Y_AGULHA = 0.131, +13 mm das letras)
	# Espessura vertical enxuta [-0.003, +0.004] para garantir folga >= 9 mm acima e abaixo
	_agulha = Node3D.new()
	_agulha.name = "Agulha"
	_agulha.position = Vector3(0.0, Y_AGULHA, 0.0)
	_suporte.add_child(_agulha)

	_limpar_buffers()
	# Cauda branca larga e nitida, ligeiramente torta (+Z)
	_barra_plana(Vector2(0.0, 0.0), Vector2(0.010, 0.094), 0.011, -0.003, 0.003, COR_CAUDA)
	# Ponta vermelha quebrada no meio, alinhada exatamente no eixo -Z na extremidade
	_barra_plana(Vector2(0.0, 0.0), Vector2(0.012, -0.046), 0.013, -0.003, 0.004, COR_PONTA)
	_barra_plana(Vector2(0.012, -0.046), Vector2(0.0, -0.100), 0.010, -0.003, 0.004, COR_PONTA)
	# Ponta triangular frontal nitida em -Z
	_prisma_tri(
		Vector2(-0.018, -0.076),
		Vector2(0.0, -0.118),
		Vector2(0.018, -0.076),
		-0.003, 0.004, COR_PONTA
	)
	# Botao dourado no pivo e pino de ferro torto dentro da folga segura [-0.003 .. +0.008]
	_bola(Vector3(0.0, 0.002, 0.0), Vector3(0.019, 0.005, 0.019), COR_OURO)
	_barra_plana(Vector2(0.024, -0.036), Vector2(0.036, -0.048), 0.0055, -0.002, 0.008, COR_FERRO)
	_juntar(_agulha, "Ponteiro", _mat_agulha)

	# 5. Vidro: apenas DUAS rachas claras (em Y_RACHAS = 0.146, +10 mm acima do topo da agulha)
	_limpar_buffers()
	_racha_plana(Vector2(-0.045, -0.095), Vector2(0.018, -0.010), Vector2(0.118, 0.042), Y_RACHAS, 0.0011)
	_racha_plana(Vector2(0.018, -0.010), Vector2(-0.038, 0.046), Vector2(-0.105, 0.078), Y_RACHAS, 0.0009)
	_juntar(_suporte, "RachadurasVidro", _mat_rachas)

	# 6. Um brilho suave diagonal do vidro (em Y_BRILHO = 0.151, +5 mm acima das rachas)
	_limpar_buffers()
	var pts_brilho: Array = [
		Vector3(-0.092, Y_BRILHO, -0.072),
		Vector3(-0.030, Y_BRILHO, -0.112),
		Vector3(0.048, Y_BRILHO, -0.098),
		Vector3(0.012, Y_BRILHO, -0.072),
		Vector3(-0.046, Y_BRILHO, -0.068),
		Vector3(-0.088, Y_BRILHO, -0.028),
	]
	_face(pts_brilho, COR_VIDRO, Vector3.UP)
	_juntar(_suporte, "BrilhoVidro", _mat_brilho)


func _racha_plana(p0: Vector2, p1: Vector2, p2: Vector2, y_alt: float, meia_larg: float) -> void:
	var segs: Array = [[p0, p1], [p1, p2]]
	for s_var: Variant in segs:
		var s: Array = s_var as Array
		var a: Vector2 = s[0] as Vector2
		var b: Vector2 = s[1] as Vector2
		var d: Vector2 = (b - a).normalized()
		var n: Vector2 = Vector2(-d.y, d.x) * meia_larg
		_face([
			Vector3(a.x - n.x, y_alt, a.y - n.y),
			Vector3(b.x - n.x, y_alt, b.y - n.y),
			Vector3(b.x + n.x, y_alt, b.y + n.y),
			Vector3(a.x + n.x, y_alt, a.y + n.y),
		], COR_VIDRO, Vector3.UP)


func _anel_parede(y0: float, y1: float, r_in: float, r_out: float, c_ext: String, c_int: String, n: int) -> void:
	var ext0: Array = []
	var ext1: Array = []
	var int0: Array = []
	var int1: Array = []
	for i: int in n:
		var u: float = TAU * float(i) / float(n)
		var cu: float = cos(u)
		var su: float = sin(u)
		ext0.append(Vector3(cu * r_out, y0, su * r_out))
		ext1.append(Vector3(cu * r_out, y1, su * r_out))
		int0.append(Vector3(cu * r_in, y0, su * r_in))
		int1.append(Vector3(cu * r_in, y1, su * r_in))
	_faixa(ext0, ext1, c_ext)
	for i: int in n:
		var j: int = (i + 1) % n
		var pa: Vector3 = int0[i] as Vector3
		var pb: Vector3 = int0[j] as Vector3
		# Parede interna voltada para o centro
		_face([pa, pb, int1[j], int1[i]], c_int, -(Vector3(pa.x, 0.0, pa.z) + Vector3(pb.x, 0.0, pb.z)))
		# Borda superior do anel
		_face([int1[i], ext1[i], ext1[j], int1[j]], c_ext, Vector3.UP)


func _criar_letra_rosa(texto: String, pos: Vector3, cor_letra: Color, tam_fonte: int) -> void:
	var lbl: Label3D = Label3D.new()
	lbl.name = "Letra_" + texto
	lbl.text = texto
	lbl.font_size = tam_fonte
	lbl.pixel_size = 0.00072
	lbl.outline_size = 8
	lbl.outline_modulate = Color(1.0, 0.96, 0.84, 0.96)
	lbl.modulate = cor_letra
	lbl.shaded = false
	lbl.double_sided = false
	lbl.position = pos
	lbl.rotation = Vector3(-PI * 0.5, 0.0, 0.0)
	_rosa.add_child(lbl)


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


func _tubo(a: Vector3, b: Vector3, r: float, c_hex: String, n: int = 8, r2: float = -1.0) -> void:
	if a.distance_squared_to(b) < 0.000001:
		return
	_local(a, _eixo(b - a))
	_torno(Vector3.ZERO, [0.0, r, a.distance_to(b), r2 if r2 >= 0.0 else r], c_hex, n)
	_volta()


func _caixa(p: Vector3, t: Vector3, c_hex: String) -> void:
	var s: Vector3 = t * 0.5
	_local(p)
	var a: Array = [
		Vector3(-s.x, -s.y, -s.z), Vector3(s.x, -s.y, -s.z),
		Vector3(s.x, -s.y, s.z), Vector3(-s.x, -s.y, s.z),
	]
	var b: Array = [
		Vector3(-s.x, s.y, -s.z), Vector3(s.x, s.y, -s.z),
		Vector3(s.x, s.y, s.z), Vector3(-s.x, s.y, s.z),
	]
	_faixa(a, b, c_hex)
	_face(a, c_hex, Vector3.DOWN)
	_face(b, c_hex, Vector3.UP)
	_volta()


func _viga(a: Vector3, b: Vector3, larg: float, c_hex: String, prof: float = 0.0) -> void:
	if a.distance_squared_to(b) < 0.000001:
		return
	_local((a + b) * 0.5, _eixo(b - a))
	_caixa(Vector3.ZERO, Vector3(larg, b.distance_to(a), prof if prof > 0.0 else larg), c_hex)
	_volta()


func _bola(p: Vector3, r: Vector3, c_hex: String, n: int = 8) -> void:
	_local(p, Basis.from_scale(r))
	_torno(Vector3.ZERO, [-0.98, 0.16, -0.63, 0.80, 0.0, 1.0, 0.65, 0.79, 0.98, 0.15], c_hex, n)
	_volta()


func _barra_plana(a: Vector2, b: Vector2, meia_larg: float, y0: float, y1: float, c_hex: String) -> void:
	var d: Vector2 = b - a
	if d.length_squared() < 1e-8:
		return
	var n: Vector2 = Vector2(-d.y, d.x).normalized() * meia_larg
	var base_pts: Array = [
		Vector3(a.x - n.x, y0, a.y - n.y),
		Vector3(b.x - n.x, y0, b.y - n.y),
		Vector3(b.x + n.x, y0, b.y + n.y),
		Vector3(a.x + n.x, y0, a.y + n.y),
	]
	var topo_pts: Array = [
		Vector3(a.x - n.x, y1, a.y - n.y),
		Vector3(b.x - n.x, y1, b.y - n.y),
		Vector3(b.x + n.x, y1, b.y + n.y),
		Vector3(a.x + n.x, y1, a.y + n.y),
	]
	var centro: Vector2 = (a + b) * 0.5
	_faixa_centrada(base_pts, topo_pts, centro, c_hex)
	_face(base_pts, c_hex, Vector3.DOWN)
	_face(topo_pts, c_hex, Vector3.UP)


func _prisma_tri(p0: Vector2, p1: Vector2, p2: Vector2, y0: float, y1: float, c_hex: String) -> void:
	var base_pts: Array = [
		Vector3(p0.x, y0, p0.y),
		Vector3(p1.x, y0, p1.y),
		Vector3(p2.x, y0, p2.y),
	]
	var topo_pts: Array = [
		Vector3(p0.x, y1, p0.y),
		Vector3(p1.x, y1, p1.y),
		Vector3(p2.x, y1, p2.y),
	]
	var centro: Vector2 = (p0 + p1 + p2) / 3.0
	_faixa_centrada(base_pts, topo_pts, centro, c_hex)
	_face(base_pts, c_hex, Vector3.DOWN)
	_face(topo_pts, c_hex, Vector3.UP)


func _faixa_centrada(a: Array, b: Array, centro: Vector2, c_hex: String) -> void:
	var n: int = a.size()
	for i: int in n:
		var j: int = (i + 1) % n
		var pa: Vector3 = a[i] as Vector3
		var pb: Vector3 = a[j] as Vector3
		var guia: Vector3 = Vector3(pa.x + pb.x - centro.x * 2.0, 0.0, pa.z + pb.z - centro.y * 2.0)
		_face([pa, pb, b[j], b[i]], c_hex, guia)
