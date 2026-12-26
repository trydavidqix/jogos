extends SceneTree
## Gera 8 fotos 1920x1080 da Cidade portuaria na pasta em OS.get_cmdline_user_args()[0]:
## do mar a 60 m, do molhe para a cidade, entrada da rua a 1,5 m do chao, meio da rua,
## praca, ferraria de frente, telhados e vista geral. Sol, ceu e mar proprios so para as fotos.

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

	# Ceu claro de fim de manha (so para as fotos).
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
	env.ambient_light_energy = 0.85
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.fog_enabled = true
	env.fog_light_color = Color("c9e3f2")
	env.fog_light_energy = 0.9
	env.fog_density = 0.0022
	var we := WorldEnvironment.new()
	we.environment = env
	_vp.add_child(we)

	# Sol de fim de manha com sombra (so para as fotos).
	var sol := DirectionalLight3D.new()
	sol.name = "SolFoto"
	sol.shadow_enabled = true
	sol.rotation_degrees = Vector3(-48.0, -32.0, 0.0)
	sol.light_color = Color("fff2d6")
	sol.light_energy = 1.45
	sol.shadow_bias = 0.04
	_vp.add_child(sol)

	# Superficie do mar em y = 0 (so para as fotos).
	var mar := MeshInstance3D.new()
	mar.name = "MarFoto"
	var plano := PlaneMesh.new()
	plano.size = Vector2(420.0, 420.0)
	var mat_mar := StandardMaterial3D.new()
	mat_mar.albedo_color = Color("1e7b9c")
	mat_mar.roughness = 0.24
	mat_mar.metallic = 0.06
	mar.mesh = plano
	mar.material_override = mat_mar
	mar.position = Vector3(0.0, 0.0, 80.0)
	mar.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_vp.add_child(mar)

	_cam = Camera3D.new()
	_cam.near = 0.08
	_cam.far = 380.0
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
	var pasta: String = args[0] if args.size() > 0 else "user://fotos_cidade"
	if DirAccess.make_dir_recursive_absolute(pasta) != OK:
		printerr("Nao foi possivel criar pasta: " + pasta)
		quit(1)
		return

	var dir_base: String = "res://mundo/cidade"
	var sc_cidade := load(dir_base.path_join("cidade.gd")) as Script
	var sc_obra := load(dir_base.path_join("obra_cidade.gd")) as Script
	if sc_cidade == null or not sc_cidade.can_instantiate():
		printerr("Falha ao carregar cidade.gd")
		quit(1)
		return

	_criar_ambiente_fotos()
	var cidade: Node3D = sc_cidade.new() as Node3D
	_vp.add_child(cidade)

	for _i: int in range(5):
		await process_frame

	var p_meio_rua: Vector3 = sc_obra.call("rua_centro", 0.44) as Vector3
	var p_fim_rua: Vector3 = sc_obra.call("rua_centro", 0.88) as Vector3
	var p_ferr: Vector3 = (cidade.get_node("ferraria") as Marker3D).global_position
	var p_telh1: Vector3 = (cidade.get_node("telhado1") as Marker3D).global_position

	var ok: bool = true

	# 1. Do mar a 60 m: farol a esquerda, dois veleiros ao largo, 3 molhes, casario, muralha e moinho.
	ok = await _tirar_foto(
		pasta.path_join("01_mar_60m.png"),
		Vector3(0.0, 11.5, 60.0),
		Vector3(0.0, 8.5, -22.0),
		52.0
	) and ok

	# 2. Do molhe do meio para a cidade: vaga do barco, cais, guindaste e boca da rua do mercado.
	ok = await _tirar_foto(
		pasta.path_join("02_molhe_cidade.png"),
		Vector3(-0.35, 2.75, 14.5),
		Vector3(0.0, 4.6, -15.0),
		58.0
	) and ok

	# 3. Entrada da rua do mercado a 1,5 m do chao (y = 1,2 + 1,5 = 2,7 m): curva suave esconde o fim.
	ok = await _tirar_foto(
		pasta.path_join("03_entrada_rua.png"),
		Vector3(0.0, 2.70, -5.5),
		Vector3(2.2, 3.6, -24.0),
		60.0
	) and ok

	# 4. Meio da rua do mercado: bancas com toldos as riscas, enxaimel, portadas, tabuletas e flores.
	ok = await _tirar_foto(
		pasta.path_join("04_meio_rua.png"),
		p_meio_rua + Vector3(-0.35, 1.65, 0.0),
		p_fim_rua + Vector3(0.6, 2.1, 0.0),
		60.0
	) and ok

	# 5. Praca ao fundo: fonte octogonal, arvore frondosa e ferraria ao fundo.
	ok = await _tirar_foto(
		pasta.path_join("05_praca.png"),
		Vector3(15.2, 6.2, -51.8),
		Vector3(23.0, 6.1, -67.5),
		58.0
	) and ok

	# 6. Ferraria de frente: telheiro, chamine a fumegar, porta de 1,8 m aberta, bigorna e barris.
	ok = await _tirar_foto(
		pasta.path_join("06_ferraria.png"),
		Vector3(23.8, 6.1, -60.0),
		p_ferr + Vector3(0.0, 2.1, -1.2),
		56.0
	) and ok

	# 7. Telhados: vista pelos telhados de barro, aguas-furtadas, rotas de trepar e porto ao fundo.
	ok = await _tirar_foto(
		pasta.path_join("07_telhados.png"),
		p_telh1 + Vector3(1.8, 3.2, -2.5),
		Vector3(0.5, 5.8, -10.0),
		58.0
	) and ok

	# 8. Vista geral da cidade portuaria.
	ok = await _tirar_foto(
		pasta.path_join("08_vista_geral.png"),
		Vector3(-26.0, 48.0, 38.0),
		Vector3(8.0, 5.0, -34.0),
		54.0
	) and ok

	quit(0 if ok else 1)
