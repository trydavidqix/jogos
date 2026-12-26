extends SceneTree

## Gera capturas de tela da navegacao noturna (1920x1080 e 1280x720) na pasta
## passada em OS.get_cmdline_user_args()[0].
## Fotos:
##  1. barco com lanterna acesa
##  2. barco com lanterna apagada
##  3. bussola na vista normal
##  4. carta a abrir
##  5. carta aberta com 2 marcas
##  6. carta aproximada
##  7. resolucao 1280x720
##  8. bussola de perto
##  9. lanterna de perto

const _RumoScript := preload("res://navegar/rumo.gd")

const SHADER_MAR_CODIGO: String = """
shader_type spatial;
render_mode specular_schlick_ggx;

float hash21(vec2 p) {
	vec3 q = fract(vec3(p.xyx) * 0.1031);
	q += dot(q, q.yzx + 33.33);
	return fract((q.x + q.y) * q.z);
}

float ruido(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	float a = hash21(i);
	float b = hash21(i + vec2(1.0, 0.0));
	float c = hash21(i + vec2(0.0, 1.0));
	float d = hash21(i + vec2(1.0, 1.0));
	return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

void fragment() {
	vec2 uv_m = UV * 52.0;
	float w1 = ruido(uv_m + vec2(TIME * 0.35, -TIME * 0.55));
	float w2 = ruido(uv_m * 2.1 - vec2(TIME * 0.45, TIME * 0.30));
	float ondinha = w1 * 0.65 + w2 * 0.35;
	vec3 mar_fundo = vec3(0.016, 0.042, 0.086);
	vec3 mar_crista = vec3(0.038, 0.088, 0.155);
	ALBEDO = mix(mar_fundo, mar_crista, smoothstep(0.32, 0.84, ondinha));
	ROUGHNESS = mix(0.68, 0.52, ondinha);
	SPECULAR = 0.22;
	METALLIC = 0.04;
}
"""

var _pasta: String = ""
var _vp: SubViewport = null
var _cam: Camera3D = null
var _barco: Node3D = null
var _rumo: Node = null


func _initialize() -> void:
	var args: PackedStringArray = OS.get_cmdline_user_args()
	_pasta = args[0] if args.size() > 0 else ProjectSettings.globalize_path("user://fotos_navegar")
	DirAccess.make_dir_recursive_absolute(_pasta)
	call_deferred("_executar")


func _executar() -> void:
	_montar_cena()
	await _esperar_quadros(4)

	var carta: Carta = _rumo.get(&"carta") as Carta
	var bussola: BussolaMao = _rumo.get(&"bussola") as BussolaMao
	var lanterna: Lanterna = _rumo.get(&"lanterna") as Lanterna

	# 1. Barco com lanterna acesa (3/4 frente-lado: lanterna de 36 cm e rasto vertical na agua bem visiveis)
	_posicionar_camera(_barco.to_global(Vector3(3.7, 2.35, 4.1)), _barco.to_global(Vector3(0.35, 1.35, 0.15)))
	bussola.visible = false
	lanterna.acender()
	await _simular(0.45, 0.025)
	await _salvar_foto("01_barco_lanterna_acesa.png")

	# 2. Barco com lanterna apagada (mesmo enquadramento para contraste noturno)
	lanterna.apagar(false)
	await _simular(0.40, 0.025)
	await _salvar_foto("02_barco_lanterna_apagada.png")

	# 3. Vista normal de navegacao (atras-lado olhando para a proa: lanterna visivel + bussola 300 px no canto)
	lanterna.acender()
	bussola.visible = true
	_posicionar_camera(_barco.to_global(Vector3(-4.5, 2.55, 3.1)), _barco.to_global(Vector3(2.4, 1.45, 0.0)))
	await _simular(0.90, 0.025)
	await _salvar_foto("03_bussola_vista_normal.png")

	# 4. Carta a abrir (metade da animacao de 0,5 s)
	carta.abrir()
	await _simular(0.24, 0.02)
	await _salvar_foto("04_carta_abrindo.png")

	# 5. Carta aberta com 2 marcas a carvao
	await _simular(0.45, 0.02)
	carta.marcar(Vector2(-38.0, -18.0))
	carta.marcar(Vector2(68.0, -76.0))
	carta.definir_cursor_mundo(Vector2(18.0, -42.0))
	await _simular(0.15, 0.025)
	await _salvar_foto("05_carta_aberta_marcas.png")

	# 6. Carta aproximada (nivel 2 focado perto do destino e do brasao)
	carta.definir_cursor_mundo(Vector2(105.0, -96.0))
	carta.definir_zoom(2)
	await _simular(0.55, 0.025)
	await _salvar_foto("06_carta_aproximada.png")

	# 7. Resolucao 1280x720 com carta aberta e 2 marcas
	carta.definir_zoom(0)
	_vp.size = Vector2i(1280, 720)
	await _simular(0.50, 0.025)
	await _salvar_foto("07_resolucao_1280x720.png")

	# Volta para 1920x1080 e fecha a carta para as duas fotos de perto
	carta.fechar()
	_vp.size = Vector2i(1920, 1080)
	await _simular(0.55, 0.025)

	# 8. Foto de perto da bussola (centrada na tela, detalhes nitidos do mostrador, rosa, N, agulha, aro e 2 rachas)
	bussola.visible = true
	bussola.mostrar_na_camera = false
	var pos_b_perto: Vector3 = _barco.to_global(Vector3(-4.5, 2.55, 3.1))
	_posicionar_camera(pos_b_perto, _barco.to_global(Vector3(2.4, 1.45, 0.0)))
	var base_cam: Transform3D = _cam.global_transform
	var rot_perto: Basis = Basis(Vector3.RIGHT, deg_to_rad(68.0)) * Basis(Vector3.UP, -0.06)
	bussola.global_transform = Transform3D(base_cam.basis * rot_perto, base_cam * Vector3(0.0, -0.02, -0.46))
	await _simular(0.25, 0.025)
	await _salvar_foto("08_bussola_perto.png")

	# 9. Foto de perto da lanterna acesa pendurada no mastro fora da vela pequena
	bussola.visible = false
	var pos_l: Vector3 = lanterna.posicao_corpo_global()
	var pos_cam_l: Vector3 = _barco.to_global(Vector3(1.55, 1.80, 1.95))
	_posicionar_camera(pos_cam_l, pos_l)
	await _simular(0.30, 0.025)
	await _salvar_foto("09_lanterna_perto.png")

	print("Fotos salvas em: " + _pasta)
	quit(0)


func _montar_cena() -> void:
	_vp = SubViewport.new()
	_vp.name = "ViewportFotos"
	_vp.size = Vector2i(1920, 1080)
	_vp.own_world_3d = true
	_vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	_vp.msaa_3d = Viewport.MSAA_4X
	root.add_child(_vp)

	var amb: WorldEnvironment = WorldEnvironment.new()
	var env: Environment = Environment.new()
	var ceu: Sky = Sky.new()
	var mat_ceu: ProceduralSkyMaterial = ProceduralSkyMaterial.new()
	mat_ceu.sky_top_color = Color(0.015, 0.030, 0.075)
	mat_ceu.sky_horizon_color = Color(0.055, 0.095, 0.165)
	mat_ceu.ground_bottom_color = Color(0.012, 0.025, 0.052)
	mat_ceu.ground_horizon_color = Color(0.040, 0.075, 0.135)
	ceu.sky_material = mat_ceu
	env.background_mode = Environment.BG_SKY
	env.sky = ceu
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.16, 0.24, 0.40)
	env.ambient_light_energy = 0.45
	env.fog_enabled = true
	env.fog_light_color = Color(0.045, 0.080, 0.145)
	env.fog_density = 0.0020
	amb.environment = env
	_vp.add_child(amb)

	var lua: DirectionalLight3D = DirectionalLight3D.new()
	lua.light_color = Color(0.62, 0.76, 1.0)
	lua.light_energy = 0.62
	lua.rotation_degrees = Vector3(-34.0, 28.0, 0.0)
	lua.shadow_enabled = false
	_vp.add_child(lua)

	# Mar escuro subdividido (64x64) para evitar emenda diagonal de neblina por vertice
	var mar: MeshInstance3D = MeshInstance3D.new()
	mar.name = "MarEscuro"
	var plano: PlaneMesh = PlaneMesh.new()
	plano.size = Vector2(520.0, 520.0)
	plano.subdivide_width = 64
	plano.subdivide_depth = 64
	mar.mesh = plano
	var sh_mar: Shader = Shader.new()
	sh_mar.code = SHADER_MAR_CODIGO
	var mat_mar: ShaderMaterial = ShaderMaterial.new()
	mat_mar.shader = sh_mar
	mar.material_override = mat_mar
	_vp.add_child(mar)

	var ilhas: Array = [
		{"pos": Vector2(-135.0, 82.0), "raio": 28.0, "tipo": &"vila", "nome": "Vila do Porto"},
		{"pos": Vector2(-78.0, -76.0), "raio": 22.0, "tipo": &"farol", "nome": "Ilha do Farol"},
		{"pos": Vector2(-14.0, -32.0), "raio": 12.0, "tipo": &"recife", "nome": "Recifes do Norte"},
		{"pos": Vector2(128.0, -112.0), "raio": 36.0, "tipo": &"destino", "nome": "Reino da Torre"},
		{"pos": Vector2(92.0, 58.0), "raio": 16.0, "tipo": &"rocha", "nome": "Pedras Negras"},
		{"pos": Vector2(18.0, 96.0), "raio": 24.0, "tipo": &"ilha", "nome": "Ilha Verde"},
	]
	_construir_silhuetas_ilhas(ilhas)

	if ResourceLoader.exists("res://mundo/vila/barco_avo.tscn"):
		var cena_barco: PackedScene = load("res://mundo/vila/barco_avo.tscn") as PackedScene
		if cena_barco != null:
			_barco = cena_barco.instantiate() as Node3D
	if _barco == null:
		_barco = _criar_barco_caixas()
	_barco.name = "Barco"
	_barco.position = Vector3(0.0, 0.12, 0.0)
	_barco.rotation = Vector3(0.02, deg_to_rad(-18.0), -0.04)
	_vp.add_child(_barco)

	_cam = Camera3D.new()
	_cam.name = "CameraPrincipal"
	_cam.fov = 58.0
	_cam.near = 0.08
	_cam.far = 450.0
	_vp.add_child(_cam)
	_cam.make_current()

	var destino: Vector3 = Vector3(128.0, 0.0, -112.0)
	_rumo = _RumoScript.new()
	_rumo.name = "Rumo"
	_vp.add_child(_rumo)
	_rumo.call(&"preparar", _barco, _cam, destino)

	var carta: Carta = _rumo.get(&"carta") as Carta
	carta.ilhas = ilhas
	var bussola: BussolaMao = _rumo.get(&"bussola") as BussolaMao
	var lanterna: Lanterna = _rumo.get(&"lanterna") as Lanterna
	lanterna.nivel_agua = 0.0

	_rumo.set_process(false)
	carta.set_process(false)
	bussola.set_process(false)
	lanterna.set_process(false)


func _criar_barco_caixas() -> Node3D:
	# Orientado igual a ref/estaleiro.gd (proa +X, popa -X, mastro em x=0.45)
	var b: Node3D = Node3D.new()
	var mat_madeira: StandardMaterial3D = StandardMaterial3D.new()
	mat_madeira.albedo_color = Color("#7d4624")
	mat_madeira.roughness = 0.78

	var mat_escuro: StandardMaterial3D = StandardMaterial3D.new()
	mat_escuro.albedo_color = Color("#4f2b18")
	mat_escuro.roughness = 0.82

	var mat_vela: StandardMaterial3D = StandardMaterial3D.new()
	mat_vela.albedo_color = Color("#efe2c2")
	mat_vela.roughness = 0.90

	_add_caixa(b, Vector3(0.0, 0.16, 0.0), Vector3(3.60, 0.34, 1.65), mat_madeira)
	_add_caixa(b, Vector3(0.0, 0.50, -0.78), Vector3(3.45, 0.42, 0.14), mat_escuro)
	_add_caixa(b, Vector3(0.0, 0.50, 0.78), Vector3(3.45, 0.42, 0.14), mat_escuro)
	_add_caixa(b, Vector3(-1.72, 0.48, 0.0), Vector3(0.16, 0.44, 1.62), mat_escuro)
	_add_caixa(b, Vector3(1.95, 0.46, 0.0), Vector3(0.65, 0.42, 0.95), mat_madeira)
	_add_caixa(b, Vector3(-0.75, 0.45, 0.0), Vector3(0.36, 0.10, 1.42), mat_escuro)
	_add_caixa(b, Vector3(0.65, 0.45, 0.0), Vector3(0.36, 0.10, 1.42), mat_escuro)

	# Mastro e velas (grande atras, pequena na frente)
	_add_caixa(b, Vector3(0.45, 1.95, 0.0), Vector3(0.14, 3.60, 0.14), mat_escuro)
	_add_caixa(b, Vector3(-0.60, 2.95, 0.0), Vector3(2.10, 0.09, 0.09), mat_escuro)
	_add_caixa(b, Vector3(-0.62, 2.02, 0.08), Vector3(1.90, 1.65, 0.06), mat_vela)
	_add_caixa(b, Vector3(1.15, 1.85, 0.10), Vector3(1.10, 1.35, 0.06), mat_vela)

	var ponto: Node3D = Node3D.new()
	ponto.name = "PontoLanterna"
	ponto.position = Vector3(0.76, 1.92, 0.72)
	b.add_child(ponto)
	return b


func _add_caixa(pai: Node3D, pos: Vector3, tam: Vector3, mat: Material) -> void:
	var mi: MeshInstance3D = MeshInstance3D.new()
	var box: BoxMesh = BoxMesh.new()
	box.size = tam
	mi.mesh = box
	mi.material_override = mat
	mi.position = pos
	pai.add_child(mi)


func _construir_silhuetas_ilhas(ilhas: Array) -> void:
	var mat_ilha: StandardMaterial3D = StandardMaterial3D.new()
	mat_ilha.albedo_color = Color(0.06, 0.09, 0.13)
	mat_ilha.roughness = 0.96

	for item: Variant in ilhas:
		var d: Dictionary = item as Dictionary
		var p: Vector2 = d.get("pos", Vector2.ZERO) as Vector2
		var r: float = float(d.get("raio", 20.0))
		var tipo: StringName = StringName(str(d.get("tipo", "ilha")))

		var cone: CylinderMesh = CylinderMesh.new()
		cone.top_radius = r * 0.25
		cone.bottom_radius = r * 0.95
		cone.height = r * (0.55 if tipo != &"rocha" else 0.35)
		cone.radial_segments = 12

		var mi: MeshInstance3D = MeshInstance3D.new()
		mi.mesh = cone
		mi.material_override = mat_ilha
		mi.position = Vector3(p.x, cone.height * 0.35, p.y)
		_vp.add_child(mi)


func _posicionar_camera(pos: Vector3, olhar: Vector3) -> void:
	_cam.position = pos
	_cam.look_at(olhar, Vector3.UP)


func _simular(duracao: float, dt: float) -> void:
	var passos: int = maxi(1, int(round(duracao / dt)))
	var carta: Carta = _rumo.get(&"carta") as Carta
	var bussola: BussolaMao = _rumo.get(&"bussola") as BussolaMao
	var lanterna: Lanterna = _rumo.get(&"lanterna") as Lanterna
	for _i: int in passos:
		_rumo.call(&"passo", dt)
		carta.passo(dt)
		bussola.passo(dt)
		lanterna.passo(dt)
		await process_frame


func _esperar_quadros(n: int) -> void:
	for _i: int in n:
		await process_frame


func _salvar_foto(nome_arquivo: String) -> void:
	await _esperar_quadros(2)
	await RenderingServer.frame_post_draw
	var tex: ViewportTexture = _vp.get_texture()
	if tex == null:
		printerr("Sem textura do SubViewport para " + nome_arquivo)
		return
	var img: Image = tex.get_image()
	if img == null:
		printerr("Imagem nula para " + nome_arquivo)
		return
	var caminho: String = _pasta.path_join(nome_arquivo)
	var err: Error = img.save_png(caminho)
	if err != OK:
		printerr("Erro ao salvar %s: %d" % [caminho, err])
	else:
		print("Salvo: %s (%dx%d)" % [caminho, img.get_width(), img.get_height()])
