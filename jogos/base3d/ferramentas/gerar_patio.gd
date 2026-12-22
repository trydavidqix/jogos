extends SceneTree
## Gera cenas/patio.tscn. godot --headless --path . --script res://ferramentas/gerar_patio.gd
## Depois de ajustar a cena a mao no editor, nao voltar a correr: substitui o ficheiro.

const LADO := 14.0
const ALTURA := 3.4
const CEU := "res://arte/ceu/kloofendal_48d_partly_cloudy_puresky.hdr"

var raiz: Node3D


func _initialize() -> void:
	raiz = Node3D.new()
	raiz.name = "Patio"
	raiz.set_script(load("res://scripts/patio.gd"))
	_luz()
	var pedra := _material("cobblestone_floor_08", 0.4)
	var tijolo := _material("brick_wall_001", 0.55)
	var madeira := _material("wooden_planks", 0.6)
	madeira.uv1_world_triplanar = false  # o veio segue o comprimento (eixo X local)
	_caixa("Chao", Vector3(LADO, 0.4, LADO), Vector3(0, -0.2, 0), pedra)
	var m := LADO * 0.5
	for i in 4:
		var a := i * PI * 0.5
		var pos := Vector3(sin(a), 0, cos(a)) * m
		_caixa("Muro%d" % i, Vector3(LADO + 0.4, ALTURA, 0.4), pos + Vector3.UP * ALTURA * 0.5, tijolo, a)
		_caixa("Topo%d" % i, Vector3(LADO + 0.6, 0.14, 0.6), pos + Vector3.UP * (ALTURA + 0.07), pedra, a)
	# alpendre de madeira ao longo do muro norte
	for i in 5:
		_caixa("Pilar%d" % i, Vector3(2.6, 0.18, 0.18), Vector3(-6.0 + i * 3.0, 1.3, -4.4), madeira, 0.0, PI * 0.5)
	_caixa("Viga", Vector3(13.0, 0.2, 0.2), Vector3(0, 2.7, -4.4), madeira)
	for i in 14:
		_caixa("Ripa%d" % i, Vector3(2.9, 0.12, 0.12), Vector3(-6.2 + i * 0.95, 2.86, -5.5), madeira, PI * 0.5)
	_modelo("wooden_barrels_01", Vector3(-4.2, 0, -5.2), 0.0)
	_modelo("wooden_crate_02", Vector3(1.4, 0, -6.1), 1.5)
	_modelo("wooden_crate_02", Vector3(1.5, 0.46, -6.15), 1.65)
	_modelo("wooden_crate_02", Vector3(2.8, 0, -6.0), 1.2)
	_modelo("barrel_01", Vector3(5.9, 0, -5.9), 0.4)
	_modelo("barrel_01", Vector3(5.2, 0, -6.2), 2.0)
	_modelo("painted_wooden_bench", Vector3(6.3, 0, 0.5), -PI * 0.5)
	_modelo("tree_stump_01", Vector3(-2.6, 0, 0.6), 0.7)
	for p: Vector4 in [Vector4(-6.1, 0, 2.5, 0.3), Vector4(-5.6, 0, 5.6, 1.9), Vector4(5.6, 0, 5.5, 4.0), Vector4(-3.4, 0, 1.6, 2.6)]:
		_modelo("fern_02", Vector3(p.x, p.y, p.z), p.w, 0.8, false)
	for p: Vector4 in [Vector4(-5.7, 0, 3.9, 0.0), Vector4(5.0, 0, 5.9, 1.3), Vector4(-4.4, 0, 6.0, 2.2)]:
		_modelo("namaqualand_boulder_05", Vector3(p.x, -0.06, p.z), p.w, 0.9 / _largura("namaqualand_boulder_05"))
	_lanterna(Vector3(1.45, 0.92, -6.1))
	_lanterna(Vector3(-2.6, 0.52, 0.6))
	_lanterna(Vector3(6.2, 0.47, 0.5))
	_jogador()
	_hud()
	var cena := PackedScene.new()
	var erro := cena.pack(raiz)
	if erro == OK:
		erro = ResourceSaver.save(cena, "res://cenas/patio.tscn")
	print("CENA ", error_string(erro))
	raiz.free()
	quit(0 if erro == OK else 1)


func _add(no: Node, pai: Node = null) -> void:
	(pai if pai else raiz).add_child(no, true)
	no.owner = raiz


func _luz() -> void:
	var img := Image.load_from_file(ProjectSettings.globalize_path(CEU))
	img.resize(512, 256, Image.INTERPOLATE_BILINEAR)
	var melhor := 0.0
	var px := Vector2.ZERO
	for y in 128:
		for x in 512:
			var l := img.get_pixel(x, y).get_luminance()
			if l > melhor:
				melhor = l
				px = Vector2(x, y)
	var az := (px.x + 0.5) / 512.0 * TAU
	var pol := (px.y + 0.5) / 256.0 * PI
	var para_sol := Vector3(sin(az) * sin(pol), cos(pol), -cos(az) * sin(pol))
	print("SOL elevacao %.0f graus, direcao %s" % [90.0 - rad_to_deg(pol), para_sol])
	var sol := DirectionalLight3D.new()
	sol.name = "Sol"
	sol.basis = Basis.looking_at(-para_sol)
	sol.light_color = Color(1.0, 0.94, 0.84)
	sol.light_energy = 1.6
	sol.light_angular_distance = 0.5
	sol.shadow_enabled = true
	sol.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	sol.directional_shadow_max_distance = 26.0
	_add(sol)
	var mat := PanoramaSkyMaterial.new()
	mat.panorama = load(CEU)
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = Sky.new()
	env.sky.sky_material = mat
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.6
	env.tonemap_mode = Environment.TONE_MAPPER_AGX
	env.tonemap_exposure = 1.0
	env.glow_enabled = true
	env.glow_intensity = 0.35
	env.fog_enabled = true
	env.fog_density = 0.004
	env.fog_light_color = Color(0.72, 0.77, 0.82)
	env.fog_sky_affect = 0.0
	env.adjustment_enabled = true
	env.adjustment_contrast = 1.12
	var we := WorldEnvironment.new()
	we.name = "Ambiente"
	we.environment = env
	_add(we)
	var sonda := ReflectionProbe.new()
	sonda.name = "Reflexos"
	sonda.size = Vector3(LADO, 5.0, LADO)
	sonda.position = Vector3(0, 2.4, 0)
	sonda.box_projection = true
	sonda.update_mode = ReflectionProbe.UPDATE_ONCE
	_add(sonda)


func _material(nome: String, escala: float) -> ORMMaterial3D:
	var mat := ORMMaterial3D.new()
	mat.resource_name = nome
	mat.albedo_texture = load("res://arte/texturas/%s_diffuse.jpg" % nome)
	mat.orm_texture = load("res://arte/texturas/%s_arm.jpg" % nome)
	mat.normal_enabled = true
	mat.normal_texture = load("res://arte/texturas/%s_nor_gl.jpg" % nome)
	mat.uv1_triplanar = true
	mat.uv1_world_triplanar = true
	mat.uv1_scale = Vector3.ONE * escala
	mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	return mat


func _caixa(nome: String, tam: Vector3, pos: Vector3, mat: Material, rot := 0.0, inclina := 0.0) -> void:
	var corpo := StaticBody3D.new()
	corpo.name = nome
	corpo.position = pos
	corpo.rotation = Vector3(0, rot, inclina)
	_add(corpo)
	var mi := MeshInstance3D.new()
	mi.name = "Malha"
	var bm := BoxMesh.new()
	bm.size = tam
	bm.material = mat
	mi.mesh = bm
	_add(mi, corpo)
	var cs := CollisionShape3D.new()
	cs.name = "Colisao"
	var bs := BoxShape3D.new()
	bs.size = tam
	cs.shape = bs
	_add(cs, corpo)


func _modelo(nome: String, pos: Vector3, rot: float, escala := 1.0, colide := true) -> void:
	var no: Node3D = load("res://arte/modelos/%s.glb" % nome).instantiate()
	no.position = pos
	no.rotation.y = rot
	no.scale = Vector3.ONE * escala
	_add(no)
	if not colide:
		for c: Node in no.find_children("*", "StaticBody3D", true, false):
			raiz.set_editable_instance(no, true)
			(c as StaticBody3D).collision_layer = 0


func _largura(nome: String) -> float:
	var no: Node = load("res://arte/modelos/%s.glb" % nome).instantiate()
	var tam: Vector3 = (no.find_children("*", "MeshInstance3D", true, false)[0] as MeshInstance3D).get_aabb().size
	no.free()
	return maxf(tam.x, tam.z)


func _lanterna(pos: Vector3) -> void:
	var area := Area3D.new()
	area.name = "Lanterna"
	area.position = pos
	area.set_script(load("res://scripts/lanterna.gd"))
	area.add_to_group("lanterna", true)
	_add(area)
	var modelo: Node3D = load("res://arte/modelos/lantern_01.glb").instantiate()
	modelo.name = "Modelo"
	_add(modelo, area)
	var luz := OmniLight3D.new()
	luz.name = "Luz"
	luz.position.y = 0.16
	luz.light_color = Color(1.0, 0.62, 0.28)
	luz.omni_range = 5.0
	_add(luz, area)
	var cs := CollisionShape3D.new()
	cs.name = "Alcance"
	var s := SphereShape3D.new()
	s.radius = 1.9
	cs.shape = s
	_add(cs, area)


func _jogador() -> void:
	var j := CharacterBody3D.new()
	j.name = "Jogador"
	j.position = Vector3(2.0, 0.02, 5.0)
	j.rotation.y = 0.35
	j.set_script(load("res://scripts/jogador.gd"))
	j.add_to_group("jogador", true)
	_add(j)
	var cs := CollisionShape3D.new()
	cs.name = "Corpo"
	cs.position.y = 0.88
	var c := CapsuleShape3D.new()
	c.radius = 0.3
	c.height = 1.75
	cs.shape = c
	_add(cs, j)
	var cam := Camera3D.new()
	cam.name = "Camera3D"
	cam.position.y = 1.6
	cam.fov = 65.0
	cam.near = 0.05
	cam.far = 120.0
	cam.current = true
	_add(cam, j)


func _hud() -> void:
	var hud := CanvasLayer.new()
	hud.name = "HUD"
	_add(hud)
	var margem := MarginContainer.new()
	margem.name = "Margem"
	margem.set_anchors_preset(Control.PRESET_FULL_RECT)
	margem.mouse_filter = Control.MOUSE_FILTER_IGNORE
	for lado: String in ["left", "top", "right", "bottom"]:
		margem.add_theme_constant_override("margin_" + lado, 48)
	_add(margem, hud)
	var t := Label.new()
	t.name = "Texto"
	t.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
	t.mouse_filter = Control.MOUSE_FILTER_IGNORE
	t.add_theme_font_size_override("font_size", 30)
	t.add_theme_constant_override("outline_size", 8)
	t.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.6))
	_add(t, margem)
