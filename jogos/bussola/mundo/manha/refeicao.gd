class_name RefeicaoBarco
extends Node3D
## Refeição no barco: fogareiro de barro (0,34 m) com brasa sobre laje de pedra,
## grelha de ferro, peixe no espeto, duas tigelas de madeira, folha de bananeira com farinha e metade de limão.

const Pintor := preload("res://mundo/vila/pintor.gd")
const Obra := preload("obra_maleta.gd")

const Y_LAJE := 0.032
const Y_BORDA_FOG := 0.236
const Y_GRELHA := 0.242
const Y_FUNDO_TIGELA := 0.016

const POS_TIGELA1 := Vector3(-0.33, 0.0, -0.16)
const POS_TIGELA2 := Vector3(0.31, 0.0, -0.18)
const POS_FOLHA := Vector3(-0.02, 0.0, -0.34)
const POS_LIMAO := Vector3(0.115, 0.005, -0.305)

var _aceso: bool = false
var _tempo_pulso: float = 0.0
var _t_assado: float = 0.0
var _servido: bool = false
var _t_comido: float = 0.0

var _luz_brasa: OmniLight3D = null
var _mat_brasa: StandardMaterial3D = null
var _fumo: CPUParticles3D = null

var _peixe_espeto: Node3D = null
var _peixe_mesh: MeshInstance3D = null
var _peixe_v := PackedVector3Array()
var _peixe_ns := PackedVector3Array()
var _peixe_uv := PackedVector2Array()
var _peixe_ix := PackedInt32Array()
var _peixe_col_cru := PackedColorArray()
var _peixe_col_assado := PackedColorArray()
var _peixe_mat: Material = null

var _carne1: MeshInstance3D = null
var _carne2: MeshInstance3D = null
var _espinha1: MeshInstance3D = null
var _espinha2: MeshInstance3D = null


func _init() -> void:
	_construir()


func _construir() -> void:
	_construir_laje()
	_construir_fogareiro()
	_construir_brasa_e_fumo()
	_construir_grelha()
	_construir_peixe_no_espeto()
	_construir_tigelas_e_postas()
	_construir_folha_farinha_e_limao()
	_construir_marcadores()
	acende(false)
	assa(0.0)


func _construir_laje() -> void:
	var o := Pintor.new()
	o.camada = 8
	var n_lados: int = 10
	var base_pts: Array = []
	var meio_pts: Array = []
	var topo_pts: Array = []
	var raios: Array = [0.245, 0.228, 0.252, 0.236, 0.224, 0.248, 0.232, 0.250, 0.230, 0.238]
	for i: int in range(n_lados):
		var ang: float = TAU * float(i) / float(n_lados) + 0.15
		var r: float = float(raios[i])
		var ca: float = cos(ang)
		var sa: float = sin(ang)
		base_pts.append(Vector3(ca * r, 0.0, sa * r * 0.92))
		meio_pts.append(Vector3(ca * (r + 0.004), Y_LAJE - 0.006, sa * (r + 0.004) * 0.92))
		topo_pts.append(Vector3(ca * (r - 0.010), Y_LAJE, sa * (r - 0.010) * 0.92))
	# Lateral inferior e chanfro superior.
	for i: int in range(n_lados):
		var j: int = (i + 1) % n_lados
		var g: Vector3 = Vector3(base_pts[i].x + base_pts[j].x, 0.0, base_pts[i].z + base_pts[j].z)
		o.face([base_pts[i], base_pts[j], meio_pts[j], meio_pts[i]], "84756e", g)
		o.face([meio_pts[i], meio_pts[j], topo_pts[j], topo_pts[i]], "9a897e", g + Vector3.UP * 0.15)
	o.face(base_pts, "6e615c", -Vector3.UP)
	o.face(topo_pts, "a89587", Vector3.UP)

	# Pedrinhas de calço encostadas na borda da laje (assentadas em y = 0.0).
	o.caixa(Vector3(-0.225, 0.011, 0.095), Vector3(0.056, 0.022, 0.044), "7c6d66", 0.004)
	o.caixa(Vector3(0.215, 0.010, -0.105), Vector3(0.048, 0.020, 0.042), "917f75", 0.004)
	o.camada = -1
	o.juntar(self, "LajePedra")


func _anel_circ(y: float, r: float, n: int) -> Array:
	var pts: Array = []
	for i: int in range(n):
		var u: float = TAU * float(i) / float(n)
		pts.append(Vector3(cos(u) * r, y, sin(u) * r))
	return pts


func _construir_fogareiro() -> void:
	var o := Pintor.new()
	o.camada = 3
	var n: int = 16
	# Perfil externo (diâmetro externo na boca = 0,340 m -> raio 0,170 m).
	var ext_perf: Array = [
		[Y_LAJE, 0.126, "a94222"],
		[Y_LAJE + 0.024, 0.138, "b94c27"],
		[Y_LAJE + 0.068, 0.124, "c5552c"],
		[Y_LAJE + 0.126, 0.160, "d26233"],
		[Y_LAJE + 0.172, 0.168, "cb582d"],
		[Y_BORDA_FOG - 0.008, 0.170, "be4e28"],
		[Y_BORDA_FOG, 0.165, "c8592f"],
	]
	var aneis_ext: Array = []
	for item: Array in ext_perf:
		aneis_ext.append(_anel_circ(float(item[0]), float(item[1]), n))
	for s: int in range(aneis_ext.size() - 1):
		var a: Array = aneis_ext[s]
		var b: Array = aneis_ext[s + 1]
		var c_seg: String = String(ext_perf[s + 1][2])
		for i: int in range(n):
			var j: int = (i + 1) % n
			var g: Vector3 = Vector3(a[i].x + a[j].x, 0.0, a[i].z + a[j].z)
			o.face([a[i], a[j], b[j], b[i]], c_seg, g)
	# Fecha a base do fogareiro apoiada na laje.
	o.face(aneis_ext[0], "8c361c", -Vector3.UP)

	# Lábio superior + cavidade interna oca descendo até o fundo do braseiro (y = 0.146).
	var int_perf: Array = [
		[Y_BORDA_FOG, 0.142, "b04926"],
		[Y_BORDA_FOG - 0.026, 0.136, "7a311d"],
		[0.148, 0.106, "4a231c"],
	]
	var aneis_int: Array = []
	for item: Array in int_perf:
		aneis_int.append(_anel_circ(float(item[0]), float(item[1]), n))
	# Anel horizontal do lábio superior (guia +Y).
	var topo_ext: Array = aneis_ext[aneis_ext.size() - 1]
	var topo_int: Array = aneis_int[0]
	for i: int in range(n):
		var j: int = (i + 1) % n
		o.face([topo_ext[i], topo_ext[j], topo_int[j], topo_int[i]], "c95b31", Vector3.UP)
	# Parede interna voltada para dentro (guia -radial).
	for s: int in range(aneis_int.size() - 1):
		var a: Array = aneis_int[s]
		var b: Array = aneis_int[s + 1]
		var c_seg: String = String(int_perf[s + 1][2])
		for i: int in range(n):
			var j: int = (i + 1) % n
			var g_in: Vector3 = -Vector3(a[i].x + a[j].x, 0.0, a[i].z + a[j].z)
			o.face([a[i], a[j], b[j], b[i]], c_seg, g_in)
	# Fundo interno do braseiro (guia +Y).
	o.face(aneis_int[aneis_int.size() - 1], "342422", Vector3.UP)

	# 3 apoios de barro na borda para segurar a grelha.
	for k: int in range(3):
		var ang: float = TAU * float(k) / 3.0 + PI / 6.0
		var p_ap := Vector3(cos(ang) * 0.154, Y_BORDA_FOG + 0.004, sin(ang) * 0.154)
		o.local(p_ap, Basis(Vector3.UP, -ang))
		o.caixa(Vector3.ZERO, Vector3(0.024, 0.010, 0.030), "b54824", 0.0022)
		o.volta()

	# 2 alças laterais de barro moldadas no bojo (em x = +-0.162, y = 0.168).
	for sx: float in [-1.0, 1.0]:
		var pts_alca: Array = []
		var r_alca: Array = []
		for i: int in range(9):
			var u: float = float(i) / 8.0
			var a: float = lerpf(-0.9, 0.9, u)
			pts_alca.append(Vector3(sx * (0.156 + 0.030 * cos(a)), 0.172 + 0.022 * sin(a * 0.6), sin(a) * 0.044))
			r_alca.append(0.0085)
		Obra.tubo_curvo(o, pts_alca, r_alca, "c35329", 6, true, true)

	# Respiro frontal (abertura de tiragem de ar voltada para -Z).
	o.caixa(Vector3(0.0, Y_LAJE + 0.050, -0.132), Vector3(0.068, 0.054, 0.018), "9e3d20", 0.003)
	o.caixa(Vector3(0.0, Y_LAJE + 0.048, -0.141), Vector3(0.048, 0.038, 0.006), "231c1e", 0.0)

	# Cama de cinzas escuras no fundo interno do fogareiro (y = 0.148..0.164).
	o.camada = 8
	o.torno(Vector3(0.0, 0.149, 0.0), [0.0, 0.104, 0.011, 0.096, 0.016, 0.070], "352e30", 12)
	o.camada = -1
	o.juntar(self, "FogareiroBarco")


func _construir_brasa_e_fumo() -> void:
	# 14 pedaços irregulares de carvão/brasa assentados na cama de cinzas (y = 0.158..0.204).
	var o := Pintor.new()
	o.camada = 8
	var pedacos: Array = [
		[Vector3(0.000, 0.174, 0.000), Vector3(0.044, 0.026, 0.036), 0.3],
		[Vector3(-0.046, 0.170, 0.020), Vector3(0.038, 0.024, 0.030), 1.1],
		[Vector3(0.048, 0.171, 0.018), Vector3(0.040, 0.024, 0.028), -0.6],
		[Vector3(-0.022, 0.172, -0.044), Vector3(0.036, 0.022, 0.030), 0.8],
		[Vector3(0.032, 0.170, -0.042), Vector3(0.034, 0.022, 0.032), -1.2],
		[Vector3(0.002, 0.172, 0.052), Vector3(0.042, 0.022, 0.028), 0.2],
		[Vector3(-0.068, 0.168, -0.020), Vector3(0.032, 0.020, 0.026), 1.5],
		[Vector3(0.068, 0.168, -0.014), Vector3(0.030, 0.020, 0.028), -0.9],
		[Vector3(-0.040, 0.168, 0.056), Vector3(0.032, 0.018, 0.026), 0.5],
		[Vector3(0.046, 0.168, 0.054), Vector3(0.032, 0.018, 0.024), -0.4],
		[Vector3(-0.020, 0.189, 0.010), Vector3(0.032, 0.020, 0.026), 0.7],
		[Vector3(0.024, 0.190, -0.012), Vector3(0.030, 0.020, 0.024), -0.8],
		[Vector3(0.000, 0.192, -0.024), Vector3(0.028, 0.018, 0.024), 1.3],
		[Vector3(0.004, 0.188, 0.028), Vector3(0.028, 0.018, 0.022), -0.2],
	]
	for p: Array in pedacos:
		o.local(p[0], Basis(Vector3.UP, float(p[2])))
		o.caixa(Vector3.ZERO, p[1], "52352c", 0.004)
		o.volta()
	o.camada = -1
	var brasa_mi: MeshInstance3D = o.juntar(self, "Brasa", 0.0, false)

	_mat_brasa = StandardMaterial3D.new()
	_mat_brasa.albedo_color = Color("3a231c")
	_mat_brasa.roughness = 0.88
	_mat_brasa.emission_enabled = true
	_mat_brasa.emission = Color("ff4c12")
	_mat_brasa.emission_energy_multiplier = 0.0
	brasa_mi.material_override = _mat_brasa

	# Luz única sem sombra.
	_luz_brasa = OmniLight3D.new()
	_luz_brasa.name = "LuzBrasa"
	_luz_brasa.position = Vector3(0.0, 0.58, -0.22)
	_luz_brasa.light_color = Color("ff8e3a")
	_luz_brasa.omni_range = 2.4
	_luz_brasa.omni_attenuation = 1.4
	_luz_brasa.light_energy = 0.0
	_luz_brasa.shadow_enabled = false
	add_child(_luz_brasa)

	# Fumo leve em partículas (CPUParticles3D determinístico em CPU).
	_fumo = CPUParticles3D.new()
	_fumo.name = "Fumo"
	_fumo.position = Vector3(0.0, 0.228, 0.0)
	_fumo.amount = 14
	_fumo.lifetime = 2.4
	_fumo.preprocess = 2.0
	_fumo.emitting = false
	_fumo.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
	_fumo.emission_sphere_radius = 0.075
	_fumo.direction = Vector3(0.08, 1.0, 0.04)
	_fumo.spread = 16.0
	_fumo.gravity = Vector3(0.02, 0.06, 0.01)
	_fumo.initial_velocity_min = 0.08
	_fumo.initial_velocity_max = 0.14
	_fumo.damping_min = 0.02
	_fumo.damping_max = 0.05

	var curva_esc := Curve.new()
	curva_esc.add_point(Vector2(0.0, 0.55))
	curva_esc.add_point(Vector2(0.5, 1.35))
	curva_esc.add_point(Vector2(1.0, 2.25))
	_fumo.scale_amount_curve = curva_esc

	var grad := Gradient.new()
	grad.set_color(0, Color(0.90, 0.86, 0.80, 0.0))
	grad.add_point(0.20, Color(0.88, 0.84, 0.78, 0.24))
	grad.add_point(0.70, Color(0.82, 0.80, 0.78, 0.14))
	grad.set_color(grad.get_point_count() - 1, Color(0.78, 0.78, 0.78, 0.0))
	_fumo.color_ramp = grad

	# Nuvem macia sempre virada para a camara, sem borda
	var esfera_fumo := QuadMesh.new()
	esfera_fumo.size = Vector2(0.13, 0.13)
	var nevoa := GradientTexture2D.new()
	nevoa.gradient = Gradient.new()
	nevoa.gradient.set_color(0, Color(1, 1, 1, 0.5))
	nevoa.gradient.set_color(1, Color(1, 1, 1, 0.0))
	nevoa.fill = GradientTexture2D.FILL_RADIAL
	nevoa.fill_from = Vector2(0.5, 0.5)
	nevoa.fill_to = Vector2(0.5, 0.0)
	var mat_fumo := StandardMaterial3D.new()
	mat_fumo.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat_fumo.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat_fumo.vertex_color_use_as_albedo = true
	mat_fumo.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	mat_fumo.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	mat_fumo.albedo_texture = nevoa
	esfera_fumo.material = mat_fumo
	_fumo.mesh = esfera_fumo
	_fumo.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_fumo)


func _construir_grelha() -> void:
	var o := Pintor.new()
	o.camada = 5
	var r_aro: float = 0.166
	var pts_aro: Array = []
	var r_tubo: Array = []
	var n_aro: int = 24
	for i: int in range(n_aro + 1):
		var u: float = TAU * float(i) / float(n_aro)
		pts_aro.append(Vector3(cos(u) * r_aro, Y_GRELHA, sin(u) * r_aro))
		r_tubo.append(0.0052)
	Obra.tubo_curvo(o, pts_aro, r_tubo, "353440", 6, false, false)

	# 9 barras paralelas de ferro atravessando o aro (alinhadas a X).
	for i: int in range(-4, 5):
		var z_b: float = float(i) * 0.034
		if absf(z_b) >= r_aro - 0.010:
			continue
		var x_lim: float = sqrt(maxf(0.0001, r_aro * r_aro - z_b * z_b))
		o.tubo(Vector3(-x_lim, Y_GRELHA, z_b), Vector3(x_lim, Y_GRELHA, z_b), 0.0032, "3d3c49", 6)

	# 2 travessas perpendiculares de reforço sob as barras.
	for x_tr: float in [-0.075, 0.075]:
		var z_lim: float = sqrt(r_aro * r_aro - x_tr * x_tr)
		o.tubo(Vector3(x_tr, Y_GRELHA - 0.004, -z_lim), Vector3(x_tr, Y_GRELHA - 0.004, z_lim), 0.0028, "2d2c36", 5)

	# 2 cabos laterais de ferro com punhos de madeira (em x = +-0.166..+-0.250).
	for sx: float in [-1.0, 1.0]:
		o.tubo(Vector3(sx * r_aro, Y_GRELHA, -0.020), Vector3(sx * (r_aro + 0.044), Y_GRELHA + 0.006, -0.020), 0.0038, "353440", 6)
		o.tubo(Vector3(sx * r_aro, Y_GRELHA, 0.020), Vector3(sx * (r_aro + 0.044), Y_GRELHA + 0.006, 0.020), 0.0038, "353440", 6)
		o.camada = -1
		o.tubo(Vector3(sx * (r_aro + 0.046), Y_GRELHA + 0.006, -0.032), Vector3(sx * (r_aro + 0.046), Y_GRELHA + 0.006, 0.032), 0.0095, Obra.MAD_EXT, 8)
		o.camada = 5

	o.camada = -1
	o.juntar(self, "GrelhaFerro")


func _altura_peixe(u: float) -> float:
	# Perfil dorso-barriga de um peixe de ~27 cm (u in [0, 1], cabeça em 0, pedúnculo em 1).
	var p: Array = [0.012, 0.028, 0.040, 0.046, 0.047, 0.043, 0.035, 0.024, 0.014, 0.012]
	var f: float = clampf(u * 9.0, 0.0, 8.999)
	var idx: int = floori(f)
	var frac: float = f - float(idx)
	return lerpf(float(p[idx]), float(p[idx + 1]), frac * frac * (3.0 - 2.0 * frac))


func _construir_peixe_no_espeto() -> void:
	_peixe_espeto = Node3D.new()
	_peixe_espeto.name = "PeixeEspeto"
	add_child(_peixe_espeto)

	# Espeto de madeira atravessando o peixe e apoiado sobre a grelha (y = 0.256).
	var y_esp: float = Y_GRELHA + 0.017 # 0.259 m (flanco inferior do peixe encosta na grelha em 0.242).
	var o_esp := Pintor.new()
	o_esp.tubo(Vector3(-0.228, y_esp, 0.0), Vector3(0.240, y_esp, 0.0), 0.0042, Obra.MAD_CLARA, 6)
	# Cabo ergonômico na ponta direita fora do calor.
	o_esp.tubo(Vector3(0.185, y_esp, 0.0), Vector3(0.256, y_esp, 0.0), 0.0092, Obra.MAD_EXT, 8)
	# Anel de latão no encontro do cabo.
	o_esp.camada = 5
	o_esp.tubo(Vector3(0.178, y_esp, 0.0), Vector3(0.188, y_esp, 0.0), 0.0096, Obra.LATAO, 8)
	o_esp.camada = -1
	o_esp.juntar(_peixe_espeto, "Espeto")

	# Peixe inteiro deitado de lado sobre a grelha (cabeça em -X, cauda em +X, dorso em +Z, flancos em +-Y).
	var o := Pintor.new()
	_peixe_mat = o.mat
	var n_u: int = 20
	var n_a: int = 16

	# Paletas cru (prateado) e assado (dourado tostado).
	var cru_dorso: Color = o.cor("556e86")
	var cru_flanco: Color = o.cor("c6d4dc")
	var cru_barriga: Color = o.cor("edf3f7")
	var cru_nad: Color = o.cor("7c8f9e")

	var ass_dorso: Color = o.cor("8a4414")
	var ass_flanco: Color = o.cor("dfa038")
	var ass_barriga: Color = o.cor("f2cd72")
	var ass_marca: Color = o.cor("4a210c")
	var ass_nad: Color = o.cor("9c5b22")

	var camada_peixe: float = 6.0 / 255.0
	var cols_cru: Array = []
	var cols_ass: Array = []

	# Malha por seções (corpo fusiforme).
	var base_v: int = 0
	for i: int in range(n_u + 1):
		var u: float = float(i) / float(n_u)
		var x: float = lerpf(-0.130, 0.115, u)
		var h: float = _altura_peixe(u) # Meia largura dorso-barriga (ao longo de Z).
		var esp: float = maxf(0.0042, h * 0.42 * (1.0 - 0.30 * u)) # Meia espessura (ao longo de Y).
		for j: int in range(n_a):
			var ang: float = TAU * float(j) / float(n_a)
			var cz: float = cos(ang) # +1 dorso, -1 barriga.
			var sy: float = sin(ang) # +1 flanco superior, -1 flanco inferior.
			var z: float = cz * h
			var y: float = y_esp + sy * esp
			var p := Vector3(x, y, z)
			var nrm := Vector3(0.0, sy / maxf(esp, 0.003), cz / maxf(h, 0.005)).normalized()
			_peixe_v.append(p)
			_peixe_ns.append(nrm)
			_peixe_uv.append(Vector2.ZERO)

			# Cor crua (prateada) vs assada (dourada + marcas de grelha e cortes de tempero).
			var c_cru: Color = cru_barriga.lerp(cru_flanco, smoothstep(-0.75, 0.15, cz))
			c_cru = c_cru.lerp(cru_dorso, smoothstep(0.25, 0.95, cz))
			var c_ass: Color = ass_barriga.lerp(ass_flanco, smoothstep(-0.70, 0.15, cz))
			c_ass = c_ass.lerp(ass_dorso, smoothstep(0.28, 0.95, cz))
			# Listras transversais caramelizadas da grelha nos flancos.
			var listra: float = pow(maxf(0.0, cos((x + 0.015) * 92.0)), 6.0) * smoothstep(0.20, 0.75, absf(sy))
			c_ass = c_ass.lerp(ass_marca, listra * 0.65)
			c_cru.a = camada_peixe
			c_ass.a = camada_peixe
			cols_cru.append(c_cru)
			cols_ass.append(c_ass)

			if i < n_u:
				var k0: int = base_v + i * n_a + j
				var k1: int = base_v + i * n_a + ((j + 1) % n_a)
				var k2: int = base_v + (i + 1) * n_a + j
				var k3: int = base_v + (i + 1) * n_a + ((j + 1) % n_a)
				# Winding CW olhando de fora: (k1 - k0) x (k2 - k0) = (+Y) x (+X) = -Z (oposto a normal +Z).
				_peixe_ix.append_array(PackedInt32Array([k0, k1, k2, k1, k3, k2]))

	# Fecha nariz (-X) e pedúnculo (+X) com polos seguros (sem área zero).
	var p_boca := Vector3(-0.138, y_esp, 0.0)
	var idx_boca: int = _peixe_v.size()
	_peixe_v.append(p_boca)
	_peixe_ns.append(-Vector3.RIGHT)
	_peixe_uv.append(Vector2.ZERO)
	var cb_cru: Color = cru_flanco
	cb_cru.a = camada_peixe
	var cb_ass: Color = ass_flanco
	cb_ass.a = camada_peixe
	cols_cru.append(cb_cru)
	cols_ass.append(cb_ass)
	for j: int in range(n_a):
		var jn: int = (j + 1) % n_a
		_peixe_ix.append_array(PackedInt32Array([idx_boca, jn, j]))

	var p_rabo := Vector3(0.122, y_esp, 0.0)
	var idx_rabo: int = _peixe_v.size()
	_peixe_v.append(p_rabo)
	_peixe_ns.append(Vector3.RIGHT)
	_peixe_uv.append(Vector2.ZERO)
	cols_cru.append(cb_cru)
	cols_ass.append(cb_ass)
	var off_fim: int = n_u * n_a
	for j: int in range(n_a):
		var jn: int = (j + 1) % n_a
		_peixe_ix.append_array(PackedInt32Array([idx_rabo, off_fim + j, off_fim + jn]))

	# Função auxiliar local para acrescentar peças do pintor no peixe (cauda, dorsal, olhos).
	var add_detalhe := func(o_det: Pintor, c_cru_d: Color, c_ass_d: Color) -> void:
		var inicio: int = _peixe_v.size()
		for k: int in range(o_det.v.size()):
			_peixe_v.append(o_det.v[k])
			_peixe_ns.append(o_det.ns[k])
			_peixe_uv.append(Vector2.ZERO)
			var cc: Color = c_cru_d
			cc.a = camada_peixe
			var ca: Color = c_ass_d
			ca.a = camada_peixe
			cols_cru.append(cc)
			cols_ass.append(ca)
		for idx_val: int in o_det.ix:
			_peixe_ix.append(inicio + idx_val)

	# Nadadeira caudal bifurcada (espessura real de 4 mm).
	var o_cauda := Pintor.new()
	for sz: float in [-1.0, 1.0]:
		o_cauda.local(Vector3(0.136, y_esp, sz * 0.018), Basis(Vector3.UP, sz * -0.45))
		o_cauda.caixa(Vector3.ZERO, Vector3(0.044, 0.005, 0.024), "8ca0ae", 0.0)
		o_cauda.volta()
	# Nadadeira dorsal (+Z).
	o_cauda.local(Vector3(-0.005, y_esp, 0.052), Basis(Vector3.UP, 0.14))
	o_cauda.caixa(Vector3.ZERO, Vector3(0.088, 0.005, 0.022), "7c8f9e", 0.0)
	o_cauda.volta()
	# Nadadeira ventral (-Z).
	o_cauda.local(Vector3(0.032, y_esp, -0.042), Basis(Vector3.UP, -0.18))
	o_cauda.caixa(Vector3.ZERO, Vector3(0.042, 0.005, 0.016), "93a6b4", 0.0)
	o_cauda.volta()
	add_detalhe.call(o_cauda, cru_nad, ass_nad)

	# Olhos dos dois lados (claro + pupila escura).
	var o_olho_b := Pintor.new()
	var o_olho_p := Pintor.new()
	for sy: float in [-1.0, 1.0]:
		Obra.elipsoide(o_olho_b, Vector3(-0.098, y_esp + sy * 0.012, 0.010), Vector3(0.0075, 0.0040, 0.0075), "fff4da", 6)
		Obra.elipsoide(o_olho_p, Vector3(-0.099, y_esp + sy * 0.015, 0.010), Vector3(0.0042, 0.0030, 0.0042), "1a1922", 6)
	add_detalhe.call(o_olho_b, o.cor("f2ead4"), o.cor("e6cda0"))
	add_detalhe.call(o_olho_p, o.cor("1a1922"), o.cor("1f1818"))

	_peixe_col_cru = PackedColorArray(cols_cru)
	_peixe_col_assado = PackedColorArray(cols_ass)

	_peixe_mesh = MeshInstance3D.new()
	_peixe_mesh.name = "Peixe"
	_peixe_espeto.add_child(_peixe_mesh)
	_atualizar_cor_peixe(0.0)


func _atualizar_cor_peixe(t: float) -> void:
	var n_v: int = _peixe_v.size()
	var col_atual := PackedColorArray()
	col_atual.resize(n_v)
	for i: int in range(n_v):
		var c0: Color = _peixe_col_cru[i]
		var c1: Color = _peixe_col_assado[i]
		var c: Color = c0.lerp(c1, t)
		c.a = c0.a
		col_atual[i] = c
	var arr := []
	arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX] = _peixe_v
	arr[Mesh.ARRAY_NORMAL] = _peixe_ns
	arr[Mesh.ARRAY_COLOR] = col_atual
	arr[Mesh.ARRAY_TEX_UV] = _peixe_uv
	arr[Mesh.ARRAY_INDEX] = _peixe_ix
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
	m.surface_set_material(0, _peixe_mat)
	_peixe_mesh.mesh = m


func _desenhar_tigela(o: Pintor, pos: Vector3) -> void:
	o.local(pos)
	var n: int = 16
	# Parede externa (assenta exatamente em y = 0.0).
	var ext_p: Array = [
		[0.0, 0.056, Obra.MAD_ESC],
		[0.012, 0.070, Obra.MAD_EXT],
		[0.034, 0.085, Obra.MAD_CLARA],
		[0.054, 0.090, Obra.MAD_EXT],
		[0.058, 0.088, Obra.MAD_CLARA],
	]
	var ae: Array = []
	for item: Array in ext_p:
		ae.append(_anel_circ(float(item[0]), float(item[1]), n))
	for s: int in range(ae.size() - 1):
		var a: Array = ae[s]
		var b: Array = ae[s + 1]
		var c_s: String = String(ext_p[s + 1][2])
		for i: int in range(n):
			var j: int = (i + 1) % n
			var g: Vector3 = Vector3(a[i].x + a[j].x, 0.0, a[i].z + a[j].z)
			o.face([a[i], a[j], b[j], b[i]], c_s, g)
	o.face(ae[0], Obra.MAD_ESC, -Vector3.UP)

	# Lábio superior e cavidade interna (fundo interno em y = Y_FUNDO_TIGELA = 0.016).
	var int_p: Array = [
		[0.058, 0.078, "cfa068"],
		[0.036, 0.072, "c4925a"],
		[Y_FUNDO_TIGELA, 0.050, "b27d47"],
	]
	var ai: Array = []
	for item: Array in int_p:
		ai.append(_anel_circ(float(item[0]), float(item[1]), n))
	var te: Array = ae[ae.size() - 1]
	var ti: Array = ai[0]
	for i: int in range(n):
		var j: int = (i + 1) % n
		o.face([te[i], te[j], ti[j], ti[i]], "d5a66e", Vector3.UP)
	for s: int in range(ai.size() - 1):
		var a: Array = ai[s]
		var b: Array = ai[s + 1]
		var c_s: String = String(int_p[s + 1][2])
		for i: int in range(n):
			var j: int = (i + 1) % n
			var g_in: Vector3 = -Vector3(a[i].x + a[j].x, 0.0, a[i].z + a[j].z)
			o.face([a[i], a[j], b[j], b[i]], c_s, g_in)
	o.face(ai[ai.size() - 1], "a9743f", Vector3.UP)
	o.volta()


func _criar_espinha(com_cauda: bool) -> ArrayMesh:
	var o := Pintor.new()
	o.camada = 6
	var osso := "efe4c4"
	var osso2 := "dccca6"
	# Coluna vertebral ligeiramente curva assentada em y = 0.003 (sobre o fundo da tigela).
	var pts_col: Array = [
		Vector3(-0.044, 0.004, -0.004),
		Vector3(-0.016, 0.0045, 0.002),
		Vector3(0.016, 0.0045, 0.002),
		Vector3(0.044, 0.004, -0.003),
	]
	Obra.tubo_curvo(o, pts_col, [0.0028, 0.0034, 0.0032, 0.0024], osso, 5, true, true)
	# 6 pares de costelas arqueadas saindo da coluna.
	for i: int in range(6):
		var u: float = float(i) / 5.0
		var xc: float = lerpf(-0.032, 0.028, u)
		var comp_c: float = 0.024 * (0.65 + 0.35 * sin(PI * u))
		for sz: float in [-1.0, 1.0]:
			var p0 := Vector3(xc, 0.004, 0.0)
			var p1 := Vector3(xc + 0.005, 0.0055, sz * comp_c * 0.55)
			var p2 := Vector3(xc + 0.010, 0.003, sz * comp_c)
			Obra.tubo_curvo(o, [p0, p1, p2], [0.0020, 0.0017, 0.0013], osso2, 5, true, true)
	if com_cauda:
		# Rabinho de espinha na ponta direita.
		for sz: float in [-1.0, 1.0]:
			Obra.tubo_curvo(o, [
				Vector3(0.043, 0.004, -0.002),
				Vector3(0.058, 0.004, sz * 0.014),
			], [0.0024, 0.0016], osso, 5, true, true)
	else:
		# Pequena extremidade frontal de cabeça/guelra de espinha na ponta esquerda.
		Obra.elipsoide(o, Vector3(-0.046, 0.007, -0.003), Vector3(0.011, 0.006, 0.010), osso2, 6)
	o.camada = -1
	return o.malha()


func _criar_carne_posta() -> ArrayMesh:
	var o := Pintor.new()
	o.camada = 6
	# Posta suculenta assentada em y = 0.0 (envolve a espinha): base de carne clara + pele dourada em cima.
	Obra.elipsoide(o, Vector3(0.0, 0.015, 0.0), Vector3(0.044, 0.015, 0.028), "f4e2b8", 8)
	# Cobertura dourada tostada da pele assada no topo.
	o.local(Vector3(0.0, 0.021, 0.0), Basis.from_scale(Vector3(0.043, 0.010, 0.027)))
	o.torno(Vector3.ZERO, [-0.15, 0.96, 0.35, 0.90, 0.78, 0.65, 0.96, 0.42], "d99530", 8)
	o.volta()
	# 3 marcas de grelha caramelizadas no topo da posta.
	for xm: float in [-0.020, 0.0, 0.020]:
		o.caixa(Vector3(xm, 0.030, 0.0), Vector3(0.005, 0.003, 0.034), "592910", 0.0)
	o.camada = -1
	return o.malha()


func _construir_tigelas_e_postas() -> void:
	var o := Pintor.new()
	_desenhar_tigela(o, POS_TIGELA1)
	_desenhar_tigela(o, POS_TIGELA2)
	o.juntar(self, "Tigelas")

	_espinha1 = MeshInstance3D.new()
	_espinha1.name = "Espinha1"
	_espinha1.mesh = _criar_espinha(false)
	_espinha1.position = POS_TIGELA1 + Vector3(0.0, Y_FUNDO_TIGELA, 0.0)
	_espinha1.rotation.y = 0.35
	_espinha1.visible = false
	add_child(_espinha1)

	_espinha2 = MeshInstance3D.new()
	_espinha2.name = "Espinha2"
	_espinha2.mesh = _criar_espinha(true)
	_espinha2.position = POS_TIGELA2 + Vector3(0.0, Y_FUNDO_TIGELA, 0.0)
	_espinha2.rotation.y = -0.45
	_espinha2.visible = false
	add_child(_espinha2)

	_carne1 = MeshInstance3D.new()
	_carne1.name = "Carne1"
	_carne1.mesh = _criar_carne_posta()
	_carne1.position = POS_TIGELA1 + Vector3(0.0, Y_FUNDO_TIGELA, 0.0)
	_carne1.rotation.y = 0.35
	_carne1.visible = false
	add_child(_carne1)

	_carne2 = MeshInstance3D.new()
	_carne2.name = "Carne2"
	_carne2.mesh = _criar_carne_posta()
	_carne2.position = POS_TIGELA2 + Vector3(0.0, Y_FUNDO_TIGELA, 0.0)
	_carne2.rotation.y = -0.45
	_carne2.visible = false
	add_child(_carne2)


func _construir_folha_farinha_e_limao() -> void:
	var o := Pintor.new()
	o.camada = 6

	# --- FOLHA DE BANANEIRA (assenta em y = 0.0, espessura real 4 mm) ---
	o.local(POS_FOLHA, Basis(Vector3.UP, 0.14))
	var n_seg: int = 8
	var comp_f: float = 0.32
	for i: int in range(n_seg):
		var u0: float = float(i) / float(n_seg)
		var u1: float = float(i + 1) / float(n_seg)
		var x0: float = lerpf(-comp_f * 0.5, comp_f * 0.5, u0)
		var x1: float = lerpf(-comp_f * 0.5, comp_f * 0.5, u1)
		var w0: float = 0.095 * pow(sin(PI * clampf(u0 * 0.90 + 0.05, 0.05, 0.95)), 0.65)
		var w1: float = 0.095 * pow(sin(PI * clampf(u1 * 0.90 + 0.05, 0.05, 0.95)), 0.65)
		var cor_l: String = "3c7b28" if i % 2 == 0 else "46892e"
		var y_borda: float = 0.008
		for sz: float in [-1.0, 1.0]:
			var a0 := Vector3(x0, 0.004, 0.0)
			var a1 := Vector3(x1, 0.004, 0.0)
			var b1 := Vector3(x1, y_borda, sz * w1)
			var b0 := Vector3(x0, y_borda, sz * w0)
			var a0_d := Vector3(x0, 0.0, 0.0)
			var a1_d := Vector3(x1, 0.0, 0.0)
			var b1_d := Vector3(x1, y_borda - 0.004, sz * w1)
			var b0_d := Vector3(x0, y_borda - 0.004, sz * w0)
			# Topo, fundo e borda externa fechada.
			o.face([a0, a1, b1, b0], cor_l, Vector3.UP)
			o.face([a0_d, a1_d, b1_d, b0_d], "2b591e", -Vector3.UP)
			o.face([b0_d, b1_d, b1, b0], "356d23", Vector3(0.0, 0.0, sz))
	# Nervura central clara ao longo da folha.
	o.tubo(Vector3(-comp_f * 0.52, 0.006, 0.0), Vector3(comp_f * 0.52, 0.006, 0.0), 0.0038, "74ad40", 6)

	# --- FARINHA DE MANDIOCA (monte amarelinho assentado sobre a folha em y = 0.005) ---
	o.torno(Vector3(-0.025, 0.005, 0.002), [
		0.0, 0.072,
		0.010, 0.064,
		0.022, 0.044,
		0.032, 0.022,
		0.038, 0.008,
	], "f2d98e", 12)
	# Montinhos laterais de grãos de farinha ao redor.
	Obra.elipsoide(o, Vector3(-0.072, 0.010, 0.028), Vector3(0.022, 0.008, 0.018), "ebd080", 6)
	Obra.elipsoide(o, Vector3(0.028, 0.010, -0.026), Vector3(0.020, 0.007, 0.018), "f5df9c", 6)
	Obra.elipsoide(o, Vector3(-0.048, 0.009, -0.036), Vector3(0.018, 0.006, 0.015), "e4c470", 6)
	o.volta()

	# --- METADE DE LIMÃO (assentada sobre a ponta direita da folha, inclinada para mostrar os gomos) ---
	o.local(POS_LIMAO + Vector3(0.0, 0.022, 0.0), Basis(Vector3.BACK, 0.24) * Basis(Vector3.RIGHT, -0.28))
	# Casca externa verde-limão (hemisfério inferior, raio 0,029 m).
	o.torno(Vector3.ZERO, [
		-0.024, 0.006,
		-0.020, 0.016,
		-0.012, 0.025,
		0.0, 0.029,
		0.003, 0.0285,
	], "469e2e", 12)
	# Anel branco da casca na face cortada (y = 0.0032).
	o.torno(Vector3.ZERO, [0.0022, 0.0278, 0.0044, 0.0272], "f3f6de", 12)
	# Disco de polpa verde-amarelada (y = 0.0045).
	o.torno(Vector3.ZERO, [0.0032, 0.0235, 0.0054, 0.0230], "d5ea6d", 12)
	# 8 divisórias brancas dos gomos + 3 sementinhas no centro.
	for k: int in range(4):
		var ang: float = PI * float(k) / 4.0
		o.local(Vector3(0.0, 0.0058, 0.0), Basis(Vector3.UP, ang))
		o.caixa(Vector3.ZERO, Vector3(0.044, 0.0014, 0.0016), "f6f8e4", 0.0)
		o.volta()
	for k: int in range(3):
		var ang: float = TAU * float(k) / 3.0 + 0.4
		Obra.elipsoide(o, Vector3(cos(ang) * 0.0075, 0.0066, sin(ang) * 0.0075), Vector3(0.0028, 0.0022, 0.0024), "fff6d0", 5)
	o.volta()

	o.camada = -1
	o.juntar(self, "FolhaFarinhaLimao")


func _construir_marcadores() -> void:
	var alvo := Vector3(0.0, 0.16, -0.10)

	var m_menino := Marker3D.new()
	m_menino.name = "menino"
	var p_men := Vector3(-0.48, 0.0, -0.46)
	m_menino.transform = Transform3D(Basis.looking_at((Vector3(alvo.x, 0.0, alvo.z) - p_men).normalized(), Vector3.UP), p_men)
	add_child(m_menino)

	var m_mico := Marker3D.new()
	m_mico.name = "mico"
	var p_mico := Vector3(0.46, 0.0, -0.44)
	m_mico.transform = Transform3D(Basis.looking_at((Vector3(alvo.x, 0.0, alvo.z) - p_mico).normalized(), Vector3.UP), p_mico)
	add_child(m_mico)

	var m_cam := Marker3D.new()
	m_cam.name = "camera"
	var p_cam := Vector3(0.06, 0.56, -0.94)
	m_cam.transform = Transform3D(Basis.looking_at((alvo - p_cam).normalized(), Vector3.UP), p_cam)
	add_child(m_cam)


func acende(b: bool) -> void:
	_aceso = b
	_fumo.emitting = b
	if b:
		_mat_brasa.albedo_color = Color("5a2212")
		_mat_brasa.emission_energy_multiplier = 1.85
		_luz_brasa.light_energy = .62
	else:
		_mat_brasa.albedo_color = Color("2d2628")
		_mat_brasa.emission_energy_multiplier = 0.0
		_luz_brasa.light_energy = 0.0


func assa(t: float) -> void:
	_t_assado = clampf(t, 0.0, 1.0)
	_atualizar_cor_peixe(_t_assado)


func serve() -> void:
	_servido = true
	_peixe_espeto.visible = false
	_espinha1.visible = true
	_espinha2.visible = true
	come(_t_comido)


func come(t: float) -> void:
	_t_comido = clampf(t, 0.0, 1.0)
	if not _servido:
		_carne1.visible = false
		_carne2.visible = false
		return
	if _t_comido >= 0.96:
		_carne1.visible = false
		_carne2.visible = false
		return
	_carne1.visible = true
	_carne2.visible = true
	var sx: float = lerpf(1.0, 0.22, _t_comido)
	var sy: float = lerpf(1.0, 0.18, _t_comido)
	var sz: float = lerpf(1.0, 0.22, _t_comido)
	_carne1.scale = Vector3(sx, sy, sz)
	_carne2.scale = Vector3(sx, sy, sz)


func _process(delta: float) -> void:
	if not _aceso:
		return
	_tempo_pulso += delta
	var onda: float = 0.5 + 0.5 * sin(_tempo_pulso * 3.8) * 0.72 + 0.28 * sin(_tempo_pulso * 7.3 + 0.9)
	_mat_brasa.emission_energy_multiplier = lerpf(1.35, 2.45, onda)
	_luz_brasa.light_energy = lerpf(.5, .72, onda)
