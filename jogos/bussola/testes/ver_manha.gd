extends SceneTree
## Gera 7 fotos 1920x1080 da maleta, montagem da linha e refeição no barco.
## Pasta de saída em OS.get_cmdline_user_args()[0].

const SHADER_CONVES := """
shader_type spatial;
render_mode specular_disabled;

varying vec3 mundo;
void vertex() {
	mundo = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}
void fragment() {
	vec2 p = mundo.xz;
	float tabua = floor((p.y + 4.0) * 6.5);
	float junta = smoothstep(0.025, 0.055, fract((p.y + 4.0) * 6.5)) * (1.0 - smoothstep(0.945, 0.975, fract((p.y + 4.0) * 6.5)));
	float fibra = 0.5 + 0.5 * sin(p.x * 16.0 + sin(p.y * 28.0 + tabua * 1.7) * 0.9);
	float var_t = fract(sin(tabua * 12.9898) * 43758.5453);
	vec3 mad1 = vec3(0.42, 0.27, 0.16);
	vec3 mad2 = vec3(0.55, 0.37, 0.22);
	vec3 cor = mix(mad1, mad2, var_t * 0.55 + fibra * 0.45);
	cor *= mix(0.45, 1.0, junta);
	ALBEDO = cor;
	ROUGHNESS = 0.86;
}
"""

var _vp: SubViewport = null
var _cam: Camera3D = null
var _env: Environment = null
var _ceu: ProceduralSkyMaterial = null


func _initialize() -> void:
	call_deferred("_capturar_tudo")


func _criar_viewport() -> void:
	_vp = SubViewport.new()
	_vp.size = Vector2i(1920, 1080)
	_vp.own_world_3d = true
	_vp.transparent_bg = false
	_vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	_vp.msaa_3d = Viewport.MSAA_4X
	root.add_child(_vp)

	_ceu = ProceduralSkyMaterial.new()
	_ceu.sky_top_color = Color("3c78ad")
	_ceu.sky_horizon_color = Color("e8d2b4")
	_ceu.ground_bottom_color = Color("523a26")
	_ceu.ground_horizon_color = Color("b59b80")
	var sky := Sky.new()
	sky.sky_material = _ceu

	_env = Environment.new()
	_env.background_mode = Environment.BG_SKY
	_env.sky = sky
	_env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	_env.ambient_light_color = Color("cfd9e2")
	_env.ambient_light_energy = 0.65
	_env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	_env.glow_enabled = true
	_env.glow_intensity = 0.30
	_env.glow_bloom = 0.04

	var we := WorldEnvironment.new()
	we.environment = _env
	_vp.add_child(we)

	var sol := DirectionalLight3D.new()
	sol.shadow_enabled = true
	sol.rotation_degrees = Vector3(-44.0, -34.0, 0.0)
	sol.light_color = Color("fff0d4")
	sol.light_energy = 1.15
	_vp.add_child(sol)

	var piso := MeshInstance3D.new()
	var plano := PlaneMesh.new()
	plano.size = Vector2(18.0, 18.0)
	piso.mesh = plano
	var sh := Shader.new()
	sh.code = SHADER_CONVES
	var mat_p := ShaderMaterial.new()
	mat_p.shader = sh
	piso.material_override = mat_p
	piso.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_vp.add_child(piso)

	_cam = Camera3D.new()
	_cam.near = 0.02
	_cam.far = 80.0
	_cam.current = true
	_vp.add_child(_cam)


func _tirar_foto(caminho: String, pos: Vector3, alvo: Vector3, fov_deg: float) -> bool:
	_cam.fov = fov_deg
	_cam.position = pos
	_cam.look_at(alvo, Vector3.UP)
	for _i: int in range(4):
		await process_frame
	var img: Image = _vp.get_texture().get_image()
	if img == null or img.is_empty():
		printerr("Imagem vazia: " + caminho)
		return false
	var err: Error = img.save_png(caminho)
	if err != OK:
		printerr("Erro ao salvar %s (codigo %d)" % [caminho, err])
		return false
	print("Foto salva: %s (%dx%d)" % [caminho, img.get_width(), img.get_height()])
	return true


func _capturar_tudo() -> void:
	var args: PackedStringArray = OS.get_cmdline_user_args()
	var pasta: String = args[0] if args.size() > 0 else "user://fotos_manha"
	if DirAccess.make_dir_recursive_absolute(pasta) != OK:
		printerr("Nao foi possivel criar pasta: " + pasta)
		quit(1)
		return

	var dir_base: String = "res://mundo/manha"
	var sc_maleta := load(dir_base.path_join("maleta.gd")) as Script
	var sc_montagem := load(dir_base.path_join("montagem.gd")) as Script
	var sc_refeicao := load(dir_base.path_join("refeicao.gd")) as Script

	_criar_viewport()
	await process_frame

	var ok: bool = true

	# === FOTOS 1..3: MaletaPesca ===
	var maleta: Node3D = sc_maleta.new() as Node3D
	_vp.add_child(maleta)
	await process_frame
	await process_frame

	# 1. Maleta fechada a três quartos (frente -Z, fechos, alça, cantos de latão, âncora na tampa).
	ok = await _tirar_foto(
		pasta.path_join("01_maleta_fechada.png"),
		Vector3(-0.36, 0.28, -0.44),
		Vector3(0.0, 0.085, 0.0),
		40.0
	) and ok

	# 2. Maleta aberta de cima (usa o marcador camera da maleta).
	maleta.call("abrir", true)
	for _k: int in range(8):
		maleta._process(0.1)
	var m_cam: Marker3D = maleta.get_node("camera") as Marker3D
	ok = await _tirar_foto(
		pasta.path_join("02_maleta_aberta.png"),
		m_cam.global_position,
		Vector3(0.0, 0.085, 0.0),
		46.0
	) and ok

	# 3. Uma peça realçada (boia vermelha e branca erguida 3 cm com brilho suave).
	maleta.call("realca", "boia0")
	ok = await _tirar_foto(
		pasta.path_join("03_maleta_realce.png"),
		Vector3(-0.24, 0.42, -0.46),
		Vector3(-0.08, 0.105, -0.04),
		40.0
	) and ok

	maleta.queue_free()
	await process_frame

	# === FOTO 4: MontagemLinha completa ===
	var montagem: Node3D = sc_montagem.new() as Node3D
	_vp.add_child(montagem)
	montagem.call("poe", "boia", 0)
	for _k: int in range(6):
		montagem._process(0.1)
	montagem.call("poe", "chumbinho", 0)
	for _k: int in range(6):
		montagem._process(0.1)
	montagem.call("poe", "anzol", 1)
	for _k: int in range(6):
		montagem._process(0.1)
	montagem.call("poe", "isca", 1)
	for _k: int in range(6):
		montagem._process(0.1)
	await process_frame

	ok = await _tirar_foto(
		pasta.path_join("04_montagem_completa.png"),
		Vector3(0.16, 0.22, -0.44),
		Vector3(0.01, 0.19, 0.0),
		46.0
	) and ok

	montagem.queue_free()
	await process_frame

	# === FOTOS 5..7: RefeicaoBarco ===
	var refeicao: Node3D = sc_refeicao.new() as Node3D
	_vp.add_child(refeicao)
	refeicao.call("acende", true)
	refeicao.call("assa", 0.72)
	for _k: int in range(12):
		refeicao._process(0.1)
	await process_frame
	await process_frame

	var m_ref_cam: Marker3D = refeicao.get_node("camera") as Marker3D

	# 5. Refeição a assar (brasa acesa, fumo leve, peixe dourando na grelha).
	ok = await _tirar_foto(
		pasta.path_join("05_refeicao_assar.png"),
		m_ref_cam.global_position,
		Vector3(0.0, 0.16, -0.10),
		44.0
	) and ok

	# 6. Refeição servida (peixe saiu da grelha, dois pedaços dourados nas tigelas).
	refeicao.call("assa", 1.0)
	refeicao.call("serve")
	refeicao.call("come", 0.0)
	refeicao._process(0.1)
	ok = await _tirar_foto(
		pasta.path_join("06_refeicao_servida.png"),
		Vector3(0.04, 0.50, -0.84),
		Vector3(0.0, 0.10, -0.18),
		46.0
	) and ok

	# 7. Refeição comida (só as espinhas nas tigelas).
	refeicao.call("come", 1.0)
	refeicao._process(0.1)
	ok = await _tirar_foto(
		pasta.path_join("07_refeicao_comida.png"),
		Vector3(0.04, 0.44, -0.76),
		Vector3(0.0, 0.06, -0.20),
		44.0
	) and ok

	refeicao.queue_free()
	quit(0 if ok else 1)
