extends SceneTree
## Gera 8 fotos 1920x1080 de InteriorFarol (4) e BarcoPartido (4) na pasta em user args[0].

const SHADER_AREIA := """
shader_type spatial;
render_mode specular_disabled;

varying vec3 mundo;
void vertex() {
	mundo = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}
void fragment() {
	vec2 p = mundo.xz;
	float onda = 0.5 + 0.5 * sin(p.x * 0.42 + p.y * 0.28) * cos(p.x * 0.19 - p.y * 0.51);
	float duna = 0.5 + 0.5 * sin(p.y * 1.4 + sin(p.x * 0.6) * 0.8);
	vec3 areia = mix(vec3(0.62, 0.53, 0.36), vec3(0.76, 0.66, 0.47), onda * 0.65 + duna * 0.35);
	// Faixa de mar distante ao fundo (z < -18).
	float mar = smoothstep(-14.0, -24.0, p.y);
	vec3 agua = mix(vec3(0.09, 0.35, 0.42), vec3(0.05, 0.21, 0.34), smoothstep(-20.0, -60.0, p.y));
	ALBEDO = mix(areia, agua, mar);
	ROUGHNESS = 0.92;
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
	var sky := Sky.new()
	sky.sky_material = _ceu

	_env = Environment.new()
	_env.background_mode = Environment.BG_SKY
	_env.sky = sky
	_env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	_env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	_env.glow_enabled = true
	_env.glow_intensity = 0.35
	_env.glow_bloom = 0.05

	var we := WorldEnvironment.new()
	we.environment = _env
	_vp.add_child(we)

	_cam = Camera3D.new()
	_cam.near = 0.08
	_cam.far = 300.0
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
	var pasta: String = args[0] if args.size() > 0 else "user://fotos_farol2"
	if DirAccess.make_dir_recursive_absolute(pasta) != OK:
		printerr("Nao foi possivel criar pasta: " + pasta)
		quit(1)
		return

	var dir_base: String = "res://mundo/farol"
	var sc_int := load(dir_base.path_join("interior_farol.gd")) as Script
	var sc_barco := load(dir_base.path_join("barco_partido.gd")) as Script
	var sc_obra_barco := load(dir_base.path_join("obra_barco_partido.gd")) as Script

	_criar_viewport()
	await process_frame

	var ok: bool = true

	# === FOTOS A: InteriorFarol ===
	_env.background_mode = Environment.BG_COLOR
	_env.background_color = Color("090f1b")
	_env.ambient_light_color = Color("6b82a3")
	_env.ambient_light_energy = 0.24
	_env.fog_enabled = true
	_env.fog_light_color = Color("131e30")
	_env.fog_density = 0.008

	var interior: Node3D = sc_int.new() as Node3D
	_vp.add_child(interior)
	await process_frame
	await process_frame

	# 1. A da entrada (mostra chao de tabuas, candeia quente, luar azul, livros, casaco, fiadas de pedra e caminho)
	ok = await _tirar_foto(pasta.path_join("01_interior_entrada.png"), Vector3(0.25, 1.78, 4.35), Vector3(-0.35, 1.55, -1.80), 66.0) and ok
	# 2. A a olhar para cima (mostra cone de luar, vigas claras, cordas claras, bandeirolas ocre, lustre e nicho ao alto)
	ok = await _tirar_foto(pasta.path_join("02_interior_cima.png"), Vector3(0.25, 1.45, 2.55), Vector3(-0.20, 9.60, -1.45), 74.0) and ok
	# 3. A do pouso para baixo
	ok = await _tirar_foto(pasta.path_join("03_interior_pouso.png"), Vector3(2.75, 12.15, -2.65), Vector3(-0.85, 4.80, 0.45), 64.0) and ok
	# 4. A nicho aberto
	interior.call("abrir_nicho")
	for _k: int in range(10):
		interior._process(0.1)
	var p_nicho: Vector3 = (interior.get_node("nicho") as Marker3D).global_position
	ok = await _tirar_foto(pasta.path_join("04_interior_nicho.png"), Vector3(1.95, 11.75, -1.95), p_nicho + Vector3(0.0, -0.05, 0.0), 50.0) and ok

	interior.queue_free()
	await process_frame

	# === FOTOS B: BarcoPartido ===
	_env.background_mode = Environment.BG_SKY
	_ceu.sky_top_color = Color("2e6da6")
	_ceu.sky_horizon_color = Color("b9dbe0")
	_ceu.ground_bottom_color = Color("6b5d42")
	_ceu.ground_horizon_color = Color("b2c9cf")
	_env.ambient_light_color = Color("a2bdd0")
	_env.ambient_light_energy = 0.62
	_env.fog_enabled = true
	_env.fog_light_color = Color("b9d8db")
	_env.fog_density = 0.0025

	var sol := DirectionalLight3D.new()
	sol.shadow_enabled = true
	sol.rotation_degrees = Vector3(-38.0, -42.0, 0.0)
	sol.light_color = Color("fff0cf")
	sol.light_energy = 1.15
	_vp.add_child(sol)

	var areia := MeshInstance3D.new()
	var plano := PlaneMesh.new()
	plano.size = Vector2(220.0, 220.0)
	areia.mesh = plano
	var sh := Shader.new()
	sh.code = SHADER_AREIA
	var mat_a := ShaderMaterial.new()
	mat_a.shader = sh
	areia.material_override = mat_a
	areia.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_vp.add_child(areia)

	var barco: Node3D = sc_barco.new() as Node3D
	_vp.add_child(barco)
	await process_frame
	await process_frame

	var t_c: Transform3D = sc_obra_barco.call("transform_casco") as Transform3D
	var p_arca: Vector3 = (barco.get_node("arca") as Marker3D).global_position
	var p_brasao: Vector3 = (barco.get_node("brasao") as Marker3D).global_position

	# 5. B de longe na areia
	ok = await _tirar_foto(pasta.path_join("05_barco_longe.png"), Vector3(6.2, 3.6, 11.4), Vector3(0.0, 1.35, 0.6), 44.0) and ok
	# 6. B conves
	ok = await _tirar_foto(pasta.path_join("06_barco_conves.png"), Vector3(3.8, 3.3, 2.3), Vector3(-0.7, 1.05, -0.1), 52.0) and ok
	# 7. B arca de perto (mostra fechadura de ferro, pano interno e as 3 armas com cabos para fora)
	ok = await _tirar_foto(pasta.path_join("07_barco_arca.png"), t_c * Vector3(-1.12, 2.02, 0.80), p_arca + Vector3(0.0, -0.08, 0.04), 44.0) and ok
	# 8. B brasao
	ok = await _tirar_foto(pasta.path_join("08_barco_brasao.png"), p_brasao + Vector3(0.18, 0.08, 2.35), p_brasao, 42.0) and ok

	quit(0 if ok else 1)
