extends SceneTree
## Gera 8 fotos 1920x1080 do Recife na pasta em OS.get_cmdline_user_args()[0]:
## chegada, arco, gruta por dentro, naufragio, dentro do casco, cortina, jardim e vista geral de cima.

var _vp: SubViewport = null
var _cam: Camera3D = null
var _env: Environment = null

func _initialize() -> void:
	call_deferred("_capturar_tudo")

func _criar_viewport(env: Environment) -> void:
	_vp = SubViewport.new()
	_vp.size = Vector2i(1920, 1080)
	_vp.own_world_3d = true
	_vp.transparent_bg = false
	_vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	_vp.msaa_3d = Viewport.MSAA_4X
	root.add_child(_vp)

	_env = env
	var we := WorldEnvironment.new()
	we.environment = _env
	_vp.add_child(we)

	_cam = Camera3D.new()
	_cam.near = 0.08
	_cam.far = 260.0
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
	var pasta: String = args[0] if args.size() > 0 else "user://fotos_recife"
	if DirAccess.make_dir_recursive_absolute(pasta) != OK:
		printerr("Nao foi possivel criar pasta: " + pasta)
		quit(1)
		return

	var dir_base: String = "res://mundo/recife"
	var sc_recife := load(dir_base.path_join("recife.gd")) as Script
	var sc_obra := load(dir_base.path_join("obra_recife.gd")) as Script
	if sc_recife == null or not sc_recife.can_instantiate():
		printerr("Falha ao carregar recife.gd")
		quit(1)
		return

	var recife: Node3D = sc_recife.new() as Node3D
	var env_recife: Environment = recife.call("ambiente") as Environment
	_criar_viewport(env_recife)
	_vp.add_child(recife)

	# Abre duas conchas de destaque (no casco e no jardim) para mostrar as perolas nas fotos.
	var perolas: Array = recife.get("perolas") as Array
	for idx_c: int in [6, 10]:
		if idx_c < perolas.size():
			var pn: Node3D = perolas[idx_c] as Node3D
			pn.call("verificar_proximidade", pn.global_position)
			for _k: int in range(8):
				pn._process(0.1)

	for _i: int in range(4):
		await process_frame

	var p_cheg: Vector3 = (recife.get_node("chegada") as Marker3D).global_position
	var p_arco: Vector3 = (recife.get_node("arco") as Marker3D).global_position
	var p_nauf: Vector3 = (recife.get_node("naufragio") as Marker3D).global_position
	var p_cort: Vector3 = (recife.get_node("cortina") as Marker3D).global_position
	var p_jard: Vector3 = (recife.get_node("jardim") as Marker3D).global_position
	var p_p6: Vector3 = (recife.get_node("perola6") as Marker3D).global_position
	var p_p10: Vector3 = (recife.get_node("perola10") as Marker3D).global_position
	var g_ent: Vector3 = sc_obra.call("ponto_gruta", 0.10) as Vector3
	var g_saida: Vector3 = sc_obra.call("ponto_gruta", 0.85) as Vector3
	var t_nauf: Transform3D = sc_obra.call("transform_naufragio") as Transform3D

	var ok: bool = true

	# 1. Chegada: areia clara, capim-marinho, primeiras pedras com coral, raios de luz e arco ao fundo.
	ok = await _tirar_foto(
		pasta.path_join("01_chegada.png"),
		p_cheg + Vector3(-2.0, 0.8, 2.8),
		p_arco + Vector3(-1.5, -0.5, 1.5),
		64.0
	) and ok

	# 2. Arco de pedra com 7 m de vao livre, bolhas de corrente e cardume.
	ok = await _tirar_foto(
		pasta.path_join("02_arco.png"),
		p_arco + Vector3(-9.5, -0.4, 9.2),
		p_arco + Vector3(0.5, 0.4, -0.5),
		62.0
	) and ok

	# 3. Gruta por dentro, olhando para a claraboia e luz ao fundo.
	ok = await _tirar_foto(
		pasta.path_join("03_gruta.png"),
		g_ent + Vector3(0.2, 2.1, 0.6),
		g_saida + Vector3(0.0, 1.5, 0.0),
		68.0
	) and ok

	# 4. Naufragio de 14 m tombado 25 graus, rombo aberto, mastro caido e algas nas cordas.
	ok = await _tirar_foto(
		pasta.path_join("04_naufragio.png"),
		p_nauf + Vector3(-3.8, 1.6, 5.4),
		t_nauf * Vector3(0.5, 0.8, 0.0),
		58.0
	) and ok

	# 5. Dentro do casco aberto: cavernas, fundo do porao e concha aberta com perola.
	ok = await _tirar_foto(
		pasta.path_join("05_dentro_casco.png"),
		t_nauf * Vector3(-2.1, 1.25, 2.35),
		p_p6 + Vector3(0.8, 0.1, -0.6),
		66.0
	) and ok

	# 6. Cortina de algas entre os promontorios escondendo o jardim de corais.
	ok = await _tirar_foto(
		pasta.path_join("06_cortina.png"),
		p_cort + Vector3(-2.2, 0.3, 7.6),
		p_cort + Vector3(1.2, -0.4, -2.5),
		64.0
	) and ok

	# 7. Jardim de corais: leques, tubos, cerebro, galhos, anemonas e concha com perola.
	ok = await _tirar_foto(
		pasta.path_join("07_jardim.png"),
		p_jard + Vector3(-5.8, 1.2, 4.8),
		p_p10 + Vector3(-0.6, 0.3, -0.4),
		64.0
	) and ok

	# 8. Vista geral de cima (superficie da agua tem cull_back para baixo, deixando a bacia toda visivel).
	_env.fog_density = 0.0022
	ok = await _tirar_foto(
		pasta.path_join("08_vista_geral.png"),
		Vector3(-4.0, 56.0, 34.0),
		Vector3(2.0, -10.0, -2.0),
		56.0
	) and ok

	quit(0 if ok else 1)
