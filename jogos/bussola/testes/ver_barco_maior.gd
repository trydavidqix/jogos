extends SceneTree
## Gera 6 fotos 1920x1080 do BarcoMaior na pasta em OS.get_cmdline_user_args()[0]:
## 1) tres quartos de proa, 2) de popa, 3) conves visto da roda, 4) perto do casco,
## 5) velas enroladas, 6) de cima. Sol, ceu e mar proprios so para as fotos.

var _vp: SubViewport = null
var _cam: Camera3D = null

func _initialize() -> void:
	call_deferred("_capturar_tudo")

func _criar_ambiente_fotos() -> void:
	_vp = SubViewport.new()
	_vp.size = Vector2i(1920, 1080)
	_vp.own_world_3d = true
	_vp.transparent_bg = false
	_vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	_vp.msaa_3d = Viewport.MSAA_4X
	root.add_child(_vp)

	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color("3b8bd4")
	sky_mat.sky_horizon_color = Color("cde7f8")
	sky_mat.ground_bottom_color = Color("1f6785")
	sky_mat.ground_horizon_color = Color("9fd0e6")
	sky_mat.sun_angle_max = 18.0
	var sky := Sky.new()
	sky.sky_material = sky_mat

	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_sky_contribution = 0.72
	env.ambient_light_energy = 0.88
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.fog_enabled = true
	env.fog_light_color = Color("c9e3f2")
	env.fog_light_energy = 0.85
	env.fog_density = 0.0015
	var we := WorldEnvironment.new()
	we.environment = env
	_vp.add_child(we)

	var sol := DirectionalLight3D.new()
	sol.name = "SolFoto"
	sol.shadow_enabled = true
	sol.rotation_degrees = Vector3(-42.0, -36.0, 0.0)
	sol.light_color = Color("fff2d6")
	sol.light_energy = 1.45
	sol.shadow_bias = 0.03
	_vp.add_child(sol)

	var mar := MeshInstance3D.new()
	mar.name = "MarFoto"
	var plano := PlaneMesh.new()
	plano.size = Vector2(360.0, 360.0)
	var mat_mar := StandardMaterial3D.new()
	mat_mar.albedo_color = Color("1e7b9c")
	mat_mar.roughness = 0.24
	mat_mar.metallic = 0.06
	mar.mesh = plano
	mar.material_override = mat_mar
	mar.position = Vector3(0.0, 0.0, 0.0)
	mar.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_vp.add_child(mar)

	_cam = Camera3D.new()
	_cam.near = 0.08
	_cam.far = 320.0
	_cam.current = true
	_vp.add_child(_cam)

func _tirar_foto(caminho: String, pos: Vector3, alvo: Vector3, fov_deg: float) -> bool:
	_cam.fov = fov_deg
	_cam.position = pos
	_cam.look_at(alvo, Vector3.UP)
	for _i: int in range(5):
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
	var pasta: String = args[0] if args.size() > 0 else "user://fotos_barco_maior"
	if DirAccess.make_dir_recursive_absolute(pasta) != OK:
		printerr("Nao foi possivel criar pasta: " + pasta)
		quit(1)
		return

	var dir_base: String = "res://mundo/barco_maior"
	var sc_barco: Script = load(dir_base.path_join("barco_maior.gd")) as Script
	if sc_barco == null or not sc_barco.can_instantiate():
		printerr("Falha ao carregar barco_maior.gd")
		quit(1)
		return

	_criar_ambiente_fotos()
	var barco: Node3D = sc_barco.new() as Node3D
	_vp.add_child(barco)

	for _i: int in range(5):
		await process_frame

	var ok: bool = true

	# 1. Tres quartos de proa (velas cheias).
	barco.call("vela", 1.0)
	ok = await _tirar_foto(
		pasta.path_join("01_tres_quartos_proa.png"),
		Vector3(-9.6, 4.6, -11.4),
		Vector3(0.0, 3.8, -0.8),
		46.0
	) and ok

	# 2. Tres quartos de popa (espelho, janelinhas, lanterna e castelo).
	ok = await _tirar_foto(
		pasta.path_join("02_tres_quartos_popa.png"),
		Vector3(8.6, 4.3, 10.6),
		Vector3(0.0, 3.2, 0.8),
		46.0
	) and ok

	# 3. Conves visto da roda do leme.
	ok = await _tirar_foto(
		pasta.path_join("03_conves_da_roda.png"),
		Vector3(0.0, 3.08, 4.05),
		Vector3(0.0, 2.25, -3.50),
		60.0
	) and ok

	# 4. Perto do casco (tabuas, verdugos, faixa azul-marinho, friso de latao e portalo).
	ok = await _tirar_foto(
		pasta.path_join("04_perto_casco.png"),
		Vector3(-4.2, 1.85, -1.6),
		Vector3(-1.3, 1.35, -0.2),
		44.0
	) and ok

	# 5. Velas enroladas (k = 0).
	barco.call("vela", 0.0)
	ok = await _tirar_foto(
		pasta.path_join("05_velas_enroladas.png"),
		Vector3(-9.6, 4.6, -11.4),
		Vector3(0.0, 3.8, -0.8),
		46.0
	) and ok

	# 6. Vista de cima (layout completo do conves, castelo, mastros e velas cheias).
	barco.call("vela", 1.0)
	ok = await _tirar_foto(
		pasta.path_join("06_de_cima.png"),
		Vector3(-4.5, 16.0, 7.2),
		Vector3(0.0, 1.4, -0.6),
		48.0
	) and ok

	quit(0 if ok else 1)
