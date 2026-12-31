class_name Recife
extends Node3D
## Bacia submarina de 90 x 70 m: chegada, arco de pedra, gruta, naufragio,
## cortina de algas, jardim de corais, correntes, cardumes e 12 perolas.

const ObraRecifeScript = preload("obra_recife.gd")
const PerolaScript = preload("perola.gd")
const CardumesScript = preload("cardumes.gd")

var correntes: Array = []
var perolas: Array = []
var cardumes: Cardumes = null

var _bolhas_mm: MultiMesh = null
var _bolhas_dados: Array = []
var _tempo: float = 0.0
var _construido: bool = false

func _ready() -> void:
	_garantir_construido()

func _garantir_construido() -> void:
	if _construido:
		return
	_construido = true

	correntes = ObraRecifeScript.definicao_correntes()

	var obra: Object = ObraRecifeScript.new()
	var refs: Dictionary = obra.montar(self)

	# Colisoes na camada 1 com malha igual a visivel nas rochas grandes e no casco.
	var colisoes: Array = refs["colisoes"] as Array
	_vestir()
	for m_node: Variant in colisoes:
		if m_node is MeshInstance3D:
			_adicionar_colisao(m_node as MeshInstance3D)

	_bolhas_mm = refs["bolhas"] as MultiMesh
	_inicializar_bolhas()
	_construir_marcadores_e_perolas()
	_construir_cardumes()
	_vestir()
	_construir_luzes()
	_atualizar_bolhas(0.0)

## Pedras e corais esculpidos (testes/assar_recife.gd) e a pintura do porto vista debaixo de agua
func _vestir() -> void:
	if has_meta(&"cru"): return
	var fundo := ShaderMaterial.new(); fundo.shader = preload("fundo.gdshader"); fundo.set_shader_parameter("tintas", preload("res://mundo/vila/pintura/atlas.gd").obter()); var coral: ShaderMaterial = fundo.duplicate(); coral.set_shader_parameter("coral", 1.0)
	for m: MeshInstance3D in find_children("*", "MeshInstance3D", true, false):
		var n := String(m.name).to_lower(); var f := "res://mundo/recife/formas/%s.res" % n
		var mt := m.get_active_material(0) as ShaderMaterial
		if ResourceLoader.exists(f): m.mesh = load(f)
		if mt and mt.shader == ObraRecifeScript.ShaderAgua: m.material_override = coral if n.contains("cora") else fundo

func assusta(p: Vector3) -> void:
	if cardumes: cardumes.assusta(to_local(p))

func ambiente() -> Environment:
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color("0c4e64")
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("4fa3b8")
	env.ambient_light_energy = 0.55
	env.fog_enabled = true
	env.fog_mode = Environment.FOG_MODE_EXPONENTIAL
	env.fog_light_color = Color("166d80")
	env.fog_light_energy = 1.0
	env.fog_density = 0.021
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.glow_enabled = true
	env.glow_intensity = 0.22
	env.glow_bloom = 0.08
	return env

func _adicionar_colisao(mesh_inst: MeshInstance3D) -> void:
	if mesh_inst == null or mesh_inst.mesh == null:
		return
	var corpo := StaticBody3D.new()
	corpo.name = mesh_inst.name + "Col"
	corpo.collision_layer = 1
	corpo.collision_mask = 0
	var forma := CollisionShape3D.new()
	forma.shape = mesh_inst.mesh.create_trimesh_shape()
	corpo.add_child(forma)
	mesh_inst.add_child(corpo)

func _construir_marcadores_e_perolas() -> void:
	var marcas: Dictionary = ObraRecifeScript.marcadores_mapa()
	var conchas_idx: Array[int] = ObraRecifeScript.indices_conchas()

	for nome_m: String in marcas.keys():
		var mk := Marker3D.new()
		mk.name = nome_m
		mk.position = marcas[nome_m] as Vector3
		add_child(mk)

	for i: int in range(12):
		var chave: String = "perola%d" % i
		var pos_p: Vector3 = marcas[chave] as Vector3
		var p: Perola = PerolaScript.new() as Perola
		p.name = "PerolaNo%d" % i
		p.position = pos_p
		var em_concha: bool = i in conchas_idx
		p.com_concha = em_concha
		if em_concha:
			# Assenta o pe de rocha da concha direto na areia ou no fundo do porao (nada flutua).
			if i == 6:
				p.altura_pe = 0.78
				p.rotation.y = 0.55
			else:
				var y_chao: float = ObraRecifeScript.relevo_recife(pos_p.x, pos_p.z)
				p.altura_pe = maxf(0.25, pos_p.y - y_chao)
				p.rotation.y = 0.65 if i == 2 else -0.45
		add_child(p)
		perolas.append(p)

func _construir_cardumes() -> void:
	cardumes = CardumesScript.new() as Cardumes
	cardumes.name = "Cardumes"
	add_child(cardumes)

func _construir_luzes() -> void:
	# 1 luz direcional com sombra (sol atravessando a agua).
	var sol := DirectionalLight3D.new()
	sol.name = "SolAgua"
	sol.shadow_enabled = true
	sol.rotation_degrees = Vector3(-62.0, -28.0, 0.0)
	sol.light_color = Color("dff8ff")
	sol.light_energy = 1.9
	sol.shadow_bias = 0.06
	add_child(sol)

	# Ate 4 luzes pontuais sem sombra destacando as zonas principais.
	var g_luz: Vector3 = ObraRecifeScript.ponto_gruta(0.76) + Vector3(0.0, 2.1, 0.0)
	var pontos_luz: Array = [
		["LuzGruta", g_luz, Color("6cf2ff"), 2.35, 18.0],
		["LuzJardim", Vector3(19.2, -6.2, -17.4), Color("ffe6b8"), 1.95, 22.0],
		["LuzNaufragio", Vector3(17.8, -8.8, 6.2), Color("7de8e0"), 1.55, 19.0],
		["LuzArco", Vector3(-4.0, -6.8, 3.0), Color("7ce8f5"), 1.45, 18.0],
	]
	for pl: Array in pontos_luz:
		var l := OmniLight3D.new()
		l.name = str(pl[0])
		l.position = pl[1] as Vector3
		l.light_color = pl[2] as Color
		l.light_energy = float(pl[3])
		l.omni_range = float(pl[4])
		l.shadow_enabled = false
		add_child(l)

func _inicializar_bolhas() -> void:
	if _bolhas_mm == null:
		return
	var rng := RandomNumberGenerator.new()
	rng.seed = 6109
	_bolhas_dados.clear()
	var total: int = _bolhas_mm.instance_count
	for i: int in range(total):
		var c_idx: int = 0 if i < total / 2 else 1
		var c_box: Dictionary = correntes[c_idx] as Dictionary
		var meia: Vector3 = c_box["meia"] as Vector3
		_bolhas_dados.append({
			"c_idx": c_idx,
			"u": rng.randf(),
			"lat": rng.randf_range(-meia.z * 0.85, meia.z * 0.85),
			"alt": rng.randf_range(-meia.y * 0.78, meia.y * 0.78),
			"vel": rng.randf_range(0.75, 1.32),
			"fase": rng.randf() * TAU,
			"escala": rng.randf_range(0.65, 1.35),
		})

func _atualizar_bolhas(delta: float) -> void:
	if _bolhas_mm == null:
		return
	_tempo += delta
	for i: int in range(_bolhas_dados.size()):
		var d: Dictionary = _bolhas_dados[i] as Dictionary
		var c_box: Dictionary = correntes[int(d["c_idx"])] as Dictionary
		var centro: Vector3 = c_box["centro"] as Vector3
		var meia: Vector3 = c_box["meia"] as Vector3
		var dir: Vector3 = (c_box["direcao"] as Vector3).normalized()
		var forca: float = float(c_box["forca"])

		var comp: float = meia.x * 2.0
		var u: float = fposmod(float(d["u"]) + (delta * forca * float(d["vel"])) / maxf(comp, 1.0), 1.0)
		d["u"] = u

		var lat_eixo: Vector3 = dir.cross(Vector3.UP).normalized()
		if lat_eixo.length_squared() < 0.01:
			lat_eixo = Vector3.RIGHT
		var up_eixo: Vector3 = lat_eixo.cross(dir).normalized()

		var fase: float = float(d["fase"])
		var onda_lat: float = 0.28 * sin(_tempo * 2.2 + fase)
		var onda_alt: float = 0.22 * cos(_tempo * 1.8 + fase * 1.3)
		var pos: Vector3 = centro + dir * ((u - 0.5) * comp) + lat_eixo * (float(d["lat"]) + onda_lat) + up_eixo * (float(d["alt"]) + onda_alt)

		# Alinha o risco alongado (eixo +Y da capsula) com a direcao da corrente.
		var s: float = float(d["escala"]) * sin(u * PI)
		s = maxf(s, 0.08)
		var bas := Basis(lat_eixo * s, dir * (s * 1.35), up_eixo * s)
		_bolhas_mm.set_instance_transform(i, Transform3D(bas, pos))

func _process(delta: float) -> void:
	_atualizar_bolhas(delta)
