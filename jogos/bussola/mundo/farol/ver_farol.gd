extends SceneTree
## Gera 7 fotos 1920x1080 (dia e noite) da IlhaFarol na pasta passada em user args[0].

const SCRIPT_ILHA := preload("ilha_farol.gd")

const SHADER_MAR_CODIGO := """
shader_type spatial;
render_mode specular_disabled;

uniform float noite : hint_range(0.0, 1.0) = 0.0;
varying vec3 mundo;

void vertex() {
	mundo = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	VERTEX.y += 0.08 * sin(mundo.x * 0.24 + TIME * 0.9) + 0.06 * cos(mundo.z * 0.31 - TIME * 1.1);
}

void fragment() {
	vec2 p = mundo.xz;
	float r = length(p / vec2(24.0, 18.0));
	float raso = 1.0 - smoothstep(0.65, 1.35, r);
	float onda1 = sin(p.x * 0.55 + p.y * 0.32);
	float onda2 = cos(p.x * 0.27 - p.y * 0.64);
	float espuma_borda = smoothstep(0.95, 1.04, r) * (1.0 - smoothstep(1.04, 1.16, r));
	vec3 dia_fundo = vec3(0.04, 0.20, 0.34);
	vec3 dia_raso = vec3(0.11, 0.44, 0.45);
	vec3 mar_dia = mix(dia_fundo, dia_raso, raso) * (0.92 + 0.09 * onda1 + 0.06 * onda2);
	mar_dia = mix(mar_dia, vec3(0.78, 0.86, 0.84), espuma_borda * 0.55);

	vec3 mar_noite = mix(vec3(0.008, 0.022, 0.046), vec3(0.018, 0.055, 0.078), raso) * (0.90 + 0.12 * onda1);
	mar_noite = mix(mar_noite, vec3(0.08, 0.14, 0.18), espuma_borda * 0.35);

	vec3 n = normalize(vec3(onda1 * 0.06, 1.0, onda2 * 0.06));
	vec3 v = normalize(CAMERA_POSITION_WORLD - mundo);
	float fres = pow(clamp(1.0 - max(0.0, dot(n, v)), 0.0, 1.0), 3.6);
	vec3 ceu = mix(vec3(0.55, 0.74, 0.84), vec3(0.02, 0.045, 0.085), noite);

	ALBEDO = mix(mix(mar_dia, mar_noite, noite), ceu, fres * 0.58);
	ROUGHNESS = 0.22;
	METALLIC = 0.05;
}
"""

var _vp: SubViewport = null
var _cam: Camera3D = null
var _sol: DirectionalLight3D = null
var _env: Environment = null
var _ceu: ProceduralSkyMaterial = null
var _mar_mat: ShaderMaterial = null
var _ilha: Node3D = null

func _initialize() -> void:
	call_deferred("_capturar_tudo")

func _montar_cena() -> void:
	_vp = SubViewport.new()
	_vp.size = Vector2i(1920, 1080)
	_vp.own_world_3d = true
	_vp.transparent_bg = false
	_vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	_vp.msaa_3d = Viewport.MSAA_4X
	root.add_child(_vp)

	_ceu = ProceduralSkyMaterial.new()
	var sky := Sky.new()
	sky.sky_material = _ceu

	_env = Environment.new()
	_env.background_mode = Environment.BG_SKY
	_env.sky = sky
	_env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	_env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	_env.fog_enabled = true
	_env.glow_enabled = true
	_env.glow_intensity = 0.45
	_env.glow_bloom = 0.08

	var we := WorldEnvironment.new()
	we.environment = _env
	_vp.add_child(we)

	_sol = DirectionalLight3D.new()
	_sol.shadow_enabled = true
	_sol.shadow_blur = 1.0
	_sol.directional_shadow_max_distance = 160.0
	_vp.add_child(_sol)

	var mar := MeshInstance3D.new()
	mar.name = "Mar"
	var plano := PlaneMesh.new()
	plano.size = Vector2(900.0, 900.0)
	plano.subdivide_width = 48
	plano.subdivide_depth = 48
	mar.mesh = plano
	var sh := Shader.new()
	sh.code = SHADER_MAR_CODIGO
	_mar_mat = ShaderMaterial.new()
	_mar_mat.shader = sh
	mar.material_override = _mar_mat
	mar.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_vp.add_child(mar)

	_ilha = SCRIPT_ILHA.new() as Node3D
	_ilha.set("longe", false)
	_vp.add_child(_ilha)

	_cam = Camera3D.new()
	_cam.fov = 46.0
	_cam.near = 0.1
	_cam.far = 600.0
	_cam.current = true
	_vp.add_child(_cam)

func _configurar_clima(eh_noite: bool) -> void:
	if not eh_noite:
		_ceu.sky_top_color = Color("2d6ca8")
		_ceu.sky_horizon_color = Color("b6d8df")
		_ceu.ground_bottom_color = Color("1f4d63")
		_ceu.ground_horizon_color = Color("a2c8d2")
		_env.ambient_light_color = Color("9ab8ca")
		_env.ambient_light_energy = 0.58
		_env.fog_light_color = Color("b4d5d6")
		_env.fog_density = 0.0022
		_sol.rotation_degrees = Vector3(-36.0, -48.0, 0.0)
		_sol.light_color = Color("fff0cf")
		_sol.light_energy = 1.15
		_mar_mat.set_shader_parameter("noite", 0.0)
		_ilha.set("luz_acesa", false)
	else:
		_ceu.sky_top_color = Color("040a16")
		_ceu.sky_horizon_color = Color("0e1e33")
		_ceu.ground_bottom_color = Color("030812")
		_ceu.ground_horizon_color = Color("0b1829")
		_env.ambient_light_color = Color("1d324d")
		_env.ambient_light_energy = 0.34
		_env.fog_light_color = Color("0b1728")
		_env.fog_density = 0.0032
		_sol.rotation_degrees = Vector3(-28.0, 145.0, 0.0)
		_sol.light_color = Color("7699c4")
		_sol.light_energy = 0.36
		_mar_mat.set_shader_parameter("noite", 1.0)
		_ilha.set("luz_acesa", true)

func _tirar_foto(caminho: String, pos: Vector3, alvo: Vector3, fov_deg: float = 46.0) -> bool:
	_cam.fov = fov_deg
	_cam.position = pos
	_cam.look_at(alvo, Vector3.UP)
	for _i: int in range(4):
		await process_frame
	var img: Image = _vp.get_texture().get_image()
	if img == null or img.is_empty():
		printerr("Imagem vazia ao capturar: " + caminho)
		return false
	var err: Error = img.save_png(caminho)
	if err != OK:
		printerr("Erro ao gravar %s (codigo %d)" % [caminho, err])
		return false
	print("Foto salva: %s (%dx%d)" % [caminho, img.get_width(), img.get_height()])
	return true

func _capturar_tudo() -> void:
	var args: PackedStringArray = OS.get_cmdline_user_args()
	var pasta: String = args[0] if args.size() > 0 else "user://fotos_farol"
	var err_dir: Error = DirAccess.make_dir_recursive_absolute(pasta)
	if err_dir != OK:
		printerr("Nao foi possivel criar pasta: " + pasta)
		quit(1)
		return

	_montar_cena()
	await process_frame
	await process_frame

	var ok: bool = true

	# Fotos de dia.
	_configurar_clima(false)
	ok = await _tirar_foto(pasta.path_join("01_dia_longe.png"), Vector3(48.0, 22.0, 110.0), Vector3(0.0, 10.5, -2.0), 38.0) and ok
	ok = await _tirar_foto(pasta.path_join("02_dia_atracadouro.png"), Vector3(13.8, 4.4, 20.8), Vector3(2.8, 2.2, 10.5), 48.0) and ok
	ok = await _tirar_foto(pasta.path_join("03_dia_porta.png"), Vector3(-1.2, 10.2, 4.8), Vector3(-5.0, 9.8, -1.2), 46.0) and ok
	ok = await _tirar_foto(pasta.path_join("04_dia_topo.png"), Vector3(3.2, 24.6, 3.6), Vector3(-5.0, 22.8, -4.2), 42.0) and ok
	ok = await _tirar_foto(pasta.path_join("05_dia_casinha.png"), Vector3(12.2, 9.4, 1.2), Vector3(4.8, 7.6, -5.8), 48.0) and ok

	# Fotos de noite com feixe ativo.
	_configurar_clima(true)
	_ilha.call("definir_angulo_feixe", 1.10)
	ok = await _tirar_foto(pasta.path_join("06_noite_longe.png"), Vector3(50.0, 20.0, 109.0), Vector3(-2.0, 13.5, -2.0), 40.0) and ok
	_ilha.call("definir_angulo_feixe", 0.55)
	ok = await _tirar_foto(pasta.path_join("07_noite_atracadouro.png"), Vector3(10.6, 3.4, 17.8), Vector3(-2.5, 13.5, -1.5), 50.0) and ok

	quit(0 if ok else 1)
