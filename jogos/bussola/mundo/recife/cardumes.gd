class_name Cardumes
extends Node3D
## 5 cardumes (24 a 40 peixinhos) em 3 especies usando MultiMesh com nado no shader.

const OficinaScript = preload("res://mundo/vila/oficina.gd")
const ShaderCardume = preload("cardume.gdshader")

# 3 especies vibrantes de recife: [dorso, flanco, barriga, nadadeira, detalhe]
const PALETAS := [
	["243b6b", "f4c743", "fff2c4", "f58a2d", "1c2640"],  # Borboleta dourado
	["0f7c9e", "33d6e0", "ccf8fa", "ff6e9c", "154a66"],  # Donzela turquesa-coral
	["b8294a", "ff6a3d", "ffd6b0", "ffb84d", "6e183b"],  # Antias rubi-tangerina
]

# 5 cardumes em circuitos suaves pelas zonas do recife.
const CONFIG_CARDUMES := [
	{
		"especie": 0, "qtd": 34, "escala": 0.33,
		"centro": Vector3(-18.5, -6.4, 13.5), "raios": Vector3(6.8, 1.2, 5.0), "vel": 0.34,
	},
	{
		"especie": 1, "qtd": 38, "escala": 0.27,
		"centro": Vector3(-4.0, -6.8, 3.0), "raios": Vector3(7.6, 1.3, 5.4), "vel": 0.40,
	},
	{
		"especie": 2, "qtd": 28, "escala": 0.30,
		"centro": Vector3(15.5, -7.8, 5.5), "raios": Vector3(6.5, 1.5, 5.2), "vel": 0.32,
	},
	{
		"especie": 0, "qtd": 26, "escala": 0.31,
		"centro": Vector3(19.0, -7.0, -17.0), "raios": Vector3(5.8, 1.2, 4.4), "vel": 0.36,
	},
	{
		"especie": 1, "qtd": 32, "escala": 0.28,
		"centro": Vector3(2.5, -5.6, -10.5), "raios": Vector3(7.5, 1.4, 4.8), "vel": 0.38,
	},
]

const DURACAO_SUSTO := 2.0
const RAIO_SUSTO := 16.0

var _multimeshes: Array[MultiMesh] = []
var _cardumes: Array[Dictionary] = []
var _tempo: float = 0.0
var _construido: bool = false

func _ready() -> void:
	_garantir_construido()

func _garantir_construido() -> void:
	if _construido:
		return
	_construido = true

	var rng := RandomNumberGenerator.new()
	rng.seed = 4207

	var contagem_esp: Array[int] = [0, 0, 0]
	for cfg: Dictionary in CONFIG_CARDUMES:
		var esp: int = int(cfg["especie"])
		contagem_esp[esp] += int(cfg["qtd"])

	var cursor_esp: Array[int] = [0, 0, 0]
	for esp_i: int in range(3):
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.use_custom_data = true
		mm.mesh = _criar_malha_peixe(esp_i)
		mm.instance_count = contagem_esp[esp_i]

		var mmi := MultiMeshInstance3D.new()
		mmi.name = "CardumeEspecie%d" % esp_i
		mmi.multimesh = mm
		mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(mmi)
		_multimeshes.append(mm)

	for idx_c: int in range(CONFIG_CARDUMES.size()):
		var cfg: Dictionary = CONFIG_CARDUMES[idx_c]
		var esp: int = int(cfg["especie"])
		var qtd: int = int(cfg["qtd"])
		var inicio_mm: int = cursor_esp[esp]
		cursor_esp[esp] += qtd

		var offsets: Array[Vector3] = []
		var fugas: Array[Vector3] = []
		var fases: Array[float] = []
		var escalas: Array[float] = []
		var esc_base: float = float(cfg["escala"])
		for _i: int in range(qtd):
			var a: float = rng.randf() * TAU
			var rr: float = pow(rng.randf(), 0.55) * 1.45
			var off := Vector3(cos(a) * rr, rng.randf_range(-0.55, 0.55), sin(a) * rr)
			offsets.append(off)
			var df := Vector3(rng.randf_range(-1.0, 1.0), rng.randf_range(-0.55, 0.65), rng.randf_range(-1.0, 1.0))
			if df.length_squared() < 0.05:
				df = Vector3(1.0, 0.2, 0.0)
			fugas.append(df.normalized() * rng.randf_range(2.4, 3.8))
			fases.append(rng.randf() * TAU)
			escalas.append(esc_base * rng.randf_range(0.84, 1.18))

		_cardumes.append({
			"especie": esp,
			"inicio": inicio_mm,
			"qtd": qtd,
			"centro": cfg["centro"] as Vector3,
			"raios": cfg["raios"] as Vector3,
			"vel": float(cfg["vel"]),
			"fase": float(idx_c) * 1.35,
			"susto_t": 0.0,
			"susto_origem": Vector3.ZERO,
			"offsets": offsets,
			"fugas": fugas,
			"fases": fases,
			"escalas": escalas,
			"pos_atual": cfg["centro"] as Vector3,
		})

	_atualizar(0.0)

func assusta(p: Vector3) -> void:
	_garantir_construido()
	for c: Dictionary in _cardumes:
		var centro_c: Vector3 = c["pos_atual"] as Vector3
		if centro_c.distance_to(p) <= RAIO_SUSTO:
			c["susto_t"] = DURACAO_SUSTO
			c["susto_origem"] = p

func quantidade_cardumes() -> int:
	_garantir_construido()
	return _cardumes.size()

func contagem_cardume(idx: int) -> int:
	_garantir_construido()
	return int(_cardumes[idx]["qtd"])

func centro_cardume(idx: int) -> Vector3:
	_garantir_construido()
	return _cardumes[idx]["pos_atual"] as Vector3

func dispersao_cardume(idx: int) -> float:
	_garantir_construido()
	var c: Dictionary = _cardumes[idx]
	var mm: MultiMesh = _multimeshes[int(c["especie"])]
	var inicio: int = int(c["inicio"])
	var qtd: int = int(c["qtd"])
	var soma_pos := Vector3.ZERO
	for i: int in range(qtd):
		soma_pos += mm.get_instance_transform(inicio + i).origin
	var med: Vector3 = soma_pos / float(qtd)
	var soma_d: float = 0.0
	for i: int in range(qtd):
		soma_d += mm.get_instance_transform(inicio + i).origin.distance_to(med)
	return soma_d / float(qtd)

func _process(delta: float) -> void:
	_atualizar(delta)

func _ponto_circuito(c: Dictionary, t: float) -> Vector3:
	var cen: Vector3 = c["centro"] as Vector3
	var r: Vector3 = c["raios"] as Vector3
	var a: float = t * float(c["vel"]) + float(c["fase"])
	return Vector3(
		cen.x + cos(a) * r.x,
		cen.y + sin(a * 2.0) * r.y,
		cen.z + sin(a) * cos(a * 0.5) * r.z
	)

func _fator_susto(susto_t: float) -> float:
	if susto_t <= 0.0:
		return 0.0
	# Abre rapido nos primeiros 0,25 s e junta-se suavemente de volta ate 2,0 s.
	var decorrido: float = DURACAO_SUSTO - susto_t
	var abre: float = clampf(decorrido / 0.25, 0.0, 1.0)
	var fecha: float = smoothstep(0.0, DURACAO_SUSTO - 0.25, susto_t)
	return abre * fecha

func _atualizar(delta: float) -> void:
	_tempo += delta
	for c: Dictionary in _cardumes:
		var susto_t: float = maxf(0.0, float(c["susto_t"]) - delta)
		c["susto_t"] = susto_t
		var k_susto: float = _fator_susto(susto_t)
		var origem_s: Vector3 = c["susto_origem"] as Vector3

		var p0: Vector3 = _ponto_circuito(c, _tempo)
		var p1: Vector3 = _ponto_circuito(c, _tempo + 0.08)
		c["pos_atual"] = p0
		var dir_base: Vector3 = (p1 - p0).normalized()
		if dir_base.length_squared() < 0.01:
			dir_base = Vector3.RIGHT

		var mm: MultiMesh = _multimeshes[int(c["especie"])]
		var inicio: int = int(c["inicio"])
		var qtd: int = int(c["qtd"])
		var offsets: Array = c["offsets"] as Array
		var fugas: Array = c["fugas"] as Array
		var fases: Array = c["fases"] as Array
		var escalas: Array = c["escalas"] as Array

		for i: int in range(qtd):
			var fase_i: float = float(fases[i])
			var balanco := Vector3(
				0.18 * sin(_tempo * 1.4 + fase_i),
				0.12 * cos(_tempo * 1.9 + fase_i * 1.3),
				0.18 * cos(_tempo * 1.3 - fase_i)
			)
			var pos_peixe: Vector3 = p0 + (offsets[i] as Vector3) + balanco
			var rumo: Vector3 = dir_base
			if k_susto > 0.001:
				var fuga_i: Vector3 = fugas[i] as Vector3
				var afasta: Vector3 = pos_peixe - origem_s
				if afasta.length_squared() < 0.04:
					afasta = fuga_i
				else:
					afasta = afasta.normalized()
				var emp: Vector3 = (fuga_i * 0.72 + afasta * 1.65) * k_susto
				pos_peixe += emp
				rumo = (dir_base + emp.normalized() * (1.25 * k_susto)).normalized()

			# Peixe tem nariz em -X e cauda em +X (igual a ref/peixes.gd).
			var eixo_x: Vector3 = -rumo
			var cima_ref := Vector3.UP if absf(eixo_x.y) < 0.94 else Vector3.FORWARD
			var eixo_z: Vector3 = eixo_x.cross(cima_ref).normalized()
			var eixo_y: Vector3 = eixo_z.cross(eixo_x).normalized()
			var s: float = float(escalas[i])
			var bas := Basis(eixo_x * s, eixo_y * s, eixo_z * s)
			mm.set_instance_transform(inicio + i, Transform3D(bas, pos_peixe))
			mm.set_instance_custom_data(inicio + i, Color(fase_i, k_susto, 0.0, 0.0))

func _criar_malha_peixe(esp: int) -> ArrayMesh:
	var o: Object = OficinaScript.new()
	var pal: Array = PALETAS[esp]
	var c_dorso: Color = o.cor(pal[0])
	var c_flanco: Color = o.cor(pal[1])
	var c_barriga: Color = o.cor(pal[2])
	var c_nad: Color = o.cor(pal[3])
	var c_det: Color = o.cor(pal[4])

	# Corpo fusiforme (nariz em -0,50, pedunculo em +0,32).
	var us: Array[float] = [0.02, 0.12, 0.25, 0.42, 0.58, 0.72, 0.84, 0.94]
	var alts: Array[float] = [0.055, 0.135, 0.195, 0.220, 0.190, 0.132, 0.075, 0.048]
	var largs: Array[float] = [0.040, 0.088, 0.118, 0.116, 0.095, 0.068, 0.042, 0.028]
	if esp == 0:
		# Peixe-borboleta mais alto e achatado.
		alts = [0.055, 0.155, 0.245, 0.275, 0.235, 0.150, 0.080, 0.048]
		largs = [0.036, 0.075, 0.095, 0.092, 0.076, 0.056, 0.036, 0.026]
	elif esp == 2:
		# Antias mais esguio.
		alts = [0.050, 0.115, 0.165, 0.180, 0.155, 0.112, 0.068, 0.045]

	var segs: int = 8
	var aneis: Array = []
	for k: int in range(us.size()):
		var u: float = us[k]
		var x: float = -0.50 + u * 0.84
		var h: float = alts[k]
		var l: float = largs[k]
		var anel_p: Array = []
		for i: int in range(segs):
			var a: float = TAU * float(i) / float(segs)
			anel_p.append(Vector3(x, cos(a) * h, sin(a) * l))
		aneis.append(anel_p)

	# Tampas frente e tras.
	o.face(aneis[0], c_flanco, -Vector3.RIGHT)
	o.face(aneis[aneis.size() - 1], c_nad, Vector3.RIGHT)

	# Faixas do corpo com cor por altura (dorso/flanco/barriga) e listra no borboleta.
	for k: int in range(aneis.size() - 1):
		var a0: Array = aneis[k]
		var a1: Array = aneis[k + 1]
		for i: int in range(segs):
			var j: int = (i + 1) % segs
			var ang_m: float = TAU * (float(i) + 0.5) / float(segs)
			var h_norm: float = cos(ang_m)
			var cor_f: Color = c_barriga.lerp(c_flanco, smoothstep(-0.85, 0.05, h_norm))
			cor_f = cor_f.lerp(c_dorso, smoothstep(0.25, 0.90, h_norm))
			if esp == 0 and (k == 1 or k == 4):
				cor_f = cor_f.lerp(c_det, 0.65)
			var guia := Vector3(0.0, cos(ang_m), sin(ang_m)).normalized()
			o.face([a0[i], a0[j], a1[j], a1[i]], cor_f, guia)

	# Cauda em leque bifurcado (+0,28 .. +0,52).
	var recorte: float = 0.075 if esp != 0 else 0.025
	o.dupla([Vector3(0.26, 0.04, 0.0), Vector3(0.52, 0.185, 0.0), Vector3(0.50 - recorte, 0.0, 0.0), Vector3(0.26, -0.04, 0.0)], c_nad)
	o.dupla([Vector3(0.26, -0.04, 0.0), Vector3(0.50 - recorte, 0.0, 0.0), Vector3(0.52, -0.185, 0.0)], c_nad)

	# Nadadeira dorsal e ventral.
	var h_dor: float = alts[3]
	o.dupla([Vector3(-0.22, h_dor * 0.85, 0.0), Vector3(-0.04, h_dor + 0.13, 0.0), Vector3(0.18, h_dor * 0.72, 0.0)], c_nad)
	o.dupla([Vector3(-0.02, -h_dor * 0.78, 0.0), Vector3(0.10, -h_dor - 0.09, 0.0), Vector3(0.22, -h_dor * 0.55, 0.0)], c_nad)

	# Nadadeiras peitorais e olhos nos dois lados.
	for lado: int in [-1, 1]:
		var sl: float = float(lado)
		o.dupla([
			Vector3(-0.20, -0.04, sl * 0.085),
			Vector3(-0.03, -0.11, sl * 0.185),
			Vector3(-0.06, 0.01, sl * 0.105),
		], c_nad)
		o.bola(Vector3(-0.34, 0.045, sl * 0.072), Vector3(0.036, 0.036, 0.022), "141926", 6)

	var mat_c := ShaderMaterial.new()
	mat_c.shader = ShaderCardume
	o.mat = mat_c
	return o.malha()
