extends "res://mundo/vila/pintor.gd"
## Construtor geometrico do veleiro maior da marinha (10,5 m x 3,4 m).
## Proa em -Z, popa em +Z, linha d'agua em y = 0, centro do casco em (0, 0, 0).

const CONVES_Y := 1.05
const CASTELO_Y := 1.85
const AMURADA_H := 0.55
const MASTRO_Z := -0.60
const MASTRO_H := 9.0
const MEZENA_Z := 4.62
const CESTO_Y := 6.60
const RODA_POS := Vector3(0.0, 1.85, 3.10)
const RODA_EIXO_Y := 2.57
const VERGA_POS := Vector3(0.0, 6.15, -0.82)
const VELA_PROA_ORIGEM := Vector3(0.0, 2.72, -4.50)

const COR_FAIXA_AZUL := "173257"
const COR_FAIXA_AZUL2 := "204472"
const COR_LATAO := "e7a545"
const COR_LATAO_CLARO := "f2c063"
const COR_CORDA := "d49c54"
const COR_CORDA_ESC := "9d6e37"
const COR_PANO_BASE := "f3dfb8"
const COR_PANO_FAIXA := "e7cea0"
const COR_VIDRO_LUZ := "f0b956"
const COR_LANTERNA := "ffd46d"

const TABUAS_CASCO := [
	"3d2224",
	"4f2b25",
	"693a26",
	"82492b",
	"995a33",
	COR_FAIXA_AZUL,
	COR_FAIXA_AZUL2,
	"7c4427",
]
const TABUAS_CONVES := ["9a724d", "8c6544", "a77e56", "805c3f"]
const TABUAS_CASTELO := ["a27852", "926b49", "ad845b", "866143"]

static func _y_quilha(u: float) -> float:
	return -0.96 + 0.26 * u * u

static func _y_borda(u: float) -> float:
	var z_est: float = u * 5.0
	var base: float = CONVES_Y + AMURADA_H
	var proa_alt: float = 0.34 * pow(clampf((-2.60 - z_est) / 2.65, 0.0, 1.0), 1.85)
	var degrau_popa: float = (CASTELO_Y - CONVES_Y) * smoothstep(1.22, 1.92, z_est)
	var popa_alt: float = 0.12 * clampf((z_est - 1.95) / 3.30, 0.0, 1.0)
	return base + proa_alt + degrau_popa + popa_alt

static func casco_ponto(t: float, k: float) -> Vector3:
	# t = 0 proa (-Z), t = 1 popa (+Z); k = 0 quilha, k = 1 topo da amurada.
	var u: float = clampf(t, 0.0, 1.0) * 2.0 - 1.0
	var kc: float = clampf(k, 0.0, 1.0)
	var rake_proa: float = -0.35 * kc * pow(maxf(0.0, -u), 2.0)
	var rake_popa: float = 0.22 * kc * pow(maxf(0.0, u), 2.0)
	var z: float = u * 4.965 + 0.065 + rake_proa + rake_popa
	var y: float = lerpf(_y_quilha(u), _y_borda(u), kc)
	var bojo: float = 0.10 + 0.90 * pow(sin(kc * 1.78), 0.68)
	var env: float = 1.0
	if u <= 0.0:
		env = 0.03 + 0.97 * pow(maxf(0.0, 1.0 - u * u), 0.56)
	else:
		var popa_topo: float = lerpf(1.0, 0.66, pow(u, 1.85))
		var popa_fundo: float = lerpf(1.0, 0.14, pow(u, 1.45))
		env = lerpf(popa_fundo, popa_topo, smoothstep(0.08, 0.72, kc))
	var x: float = 1.70 * bojo * env
	return Vector3(x, y, z)

static func meia_boca_em(z: float, y_alvo: float) -> float:
	var u: float = clampf((z - 0.065) / 4.965, -0.995, 0.995)
	var y0: float = _y_quilha(u)
	var y1: float = _y_borda(u)
	var k: float = clampf((y_alvo - y0) / maxf(0.1, y1 - y0), 0.0, 1.0)
	return casco_ponto((u + 1.0) * 0.5, k).x

static func _t_de_z(z: float) -> float:
	return clampf(((z - 0.065) / 4.965 + 1.0) * 0.5, 0.0, 1.0)

static func _k_de_y(t: float, y_alvo: float) -> float:
	var u: float = clampf(t, 0.0, 1.0) * 2.0 - 1.0
	var y0: float = _y_quilha(u)
	var y1: float = _y_borda(u)
	return clampf((y_alvo - y0) / maxf(0.1, y1 - y0), 0.0, 1.0)

static func _cor_linear_pano(hex: String) -> Color:
	var c: Color = Color(hex).srgb_to_linear()
	c.a = 6.0 / 255.0
	return c

static func _montar_grade_vela(pts: Array[Vector3], cores_v: Array[Color], nx: int, ny: int, inverter_normal: bool) -> ArrayMesh:
	var cols: int = nx + 1
	var verts := PackedVector3Array()
	var norms := PackedVector3Array()
	var cols_arr := PackedColorArray()
	var uvs := PackedVector2Array()
	var idxs := PackedInt32Array()

	verts.resize(pts.size())
	norms.resize(pts.size())
	cols_arr.resize(pts.size())
	uvs.resize(pts.size())

	for j: int in range(ny + 1):
		var j0: int = maxi(0, j - 1)
		var j1: int = mini(ny, j + 1)
		for i: int in range(nx + 1):
			var i0: int = maxi(0, i - 1)
			var i1: int = mini(nx, i + 1)
			var idx: int = j * cols + i
			verts[idx] = pts[idx]
			cols_arr[idx] = cores_v[idx]
			uvs[idx] = Vector2.ZERO
			var tu: Vector3 = pts[j * cols + i1] - pts[j * cols + i0]
			var tv: Vector3 = pts[j1 * cols + i] - pts[j0 * cols + i]
			var n: Vector3 = tv.cross(tu)
			if inverter_normal:
				n = -n
			if n.length_squared() < 1e-10:
				n = Vector3.BACK
			else:
				n = n.normalized()
			norms[idx] = n

	for j: int in range(ny):
		for i: int in range(nx):
			var k00: int = j * cols + i
			var k10: int = k00 + 1
			var k01: int = k00 + cols
			var k11: int = k01 + 1
			idxs.append(k00)
			idxs.append(k10)
			idxs.append(k11)
			idxs.append(k00)
			idxs.append(k11)
			idxs.append(k01)

	var arrays: Array = []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = verts
	arrays[Mesh.ARRAY_NORMAL] = norms
	arrays[Mesh.ARRAY_COLOR] = cols_arr
	arrays[Mesh.ARRAY_TEX_UV] = uvs
	arrays[Mesh.ARRAY_INDEX] = idxs

	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	return mesh

static func construir_malha_vela_grande(k: float) -> ArrayMesh:
	var kf: float = smoothstep(0.0, 1.0, clampf(k, 0.0, 1.0))
	var nx: int = 16
	var ny: int = 16
	var pts: Array[Vector3] = []
	var cores_v: Array[Color] = []
	var c_base: Color = _cor_linear_pano(COR_PANO_BASE)
	var c_faixa: Color = _cor_linear_pano(COR_PANO_FAIXA)
	var c_borda: Color = _cor_linear_pano(ANIL)

	for j: int in range(ny + 1):
		var vf: float = float(j) / float(ny)
		for i: int in range(nx + 1):
			var uf: float = float(i) / float(nx)
			var su: float = uf * 2.0 - 1.0

			# Cheia (k = 1): pano quadrado arredondado com barriga suave para -Z.
			var meia_larg: float = lerpf(2.04, 2.24, vf) + 0.14 * sin(PI * vf)
			var x_cheia: float = su * meia_larg
			var arco_pe: float = 0.44 * sin(PI * uf) * pow(vf, 1.35)
			var y_cheia: float = -0.06 - 3.60 * vf + arco_pe
			var barriga: float = pow(sin(PI * uf), 0.74) * pow(sin(PI * vf), 0.85)
			var z_cheia: float = -0.88 * barriga - 0.14 * sin(PI * vf) * (0.35 + 0.65 * vf)

			# Enrolada na verga (k = 0): cilindro cheio com apertos de gaxetas.
			var x_enr: float = su * 2.02
			var aperto: float = 1.0 - 0.15 * pow(sin(uf * PI * 6.0), 4.0)
			var raio: float = (0.145 - 0.045 * su * su) * aperto
			var ang: float = lerpf(0.10 * PI, 1.55 * PI, vf)
			var y_enr: float = -0.08 + cos(ang) * raio
			var z_enr: float = -sin(ang) * raio

			var p_furl := Vector3(x_enr, y_enr, z_enr)
			var p_full := Vector3(x_cheia, y_cheia, z_cheia)
			pts.append(p_furl.lerp(p_full, kf))

			var eh_borda: bool = (i == 0 or i == nx or j == 0 or j == ny)
			if eh_borda:
				cores_v.append(c_borda)
			elif (i / 2) % 2 == 1:
				cores_v.append(c_faixa)
			else:
				cores_v.append(c_base)

	return _montar_grade_vela(pts, cores_v, nx, ny, false)

static func construir_malha_vela_proa(k: float) -> ArrayMesh:
	# No espaco local de VelaProa (rotacionada +90 graus em Y):
	# +X local = -Z mundo (proa), +Y local = +Y mundo, +Z local = +X mundo (barriga lateral).
	var kf: float = smoothstep(0.0, 1.0, clampf(k, 0.0, 1.0))
	var nx: int = 16
	var ny: int = 16
	var pts: Array[Vector3] = []
	var cores_v: Array[Color] = []
	var c_base: Color = _cor_linear_pano(COR_PANO_BASE)
	var c_faixa: Color = _cor_linear_pano(COR_PANO_FAIXA)
	var c_borda: Color = _cor_linear_pano(ANIL)

	var punho_proa := Vector3(2.75, 0.00, 0.0)
	var tope_a := Vector3(-3.75, 6.02, 0.0)
	var tope_b := Vector3(-3.75, 5.95, 0.0)
	var punho_escota := Vector3(-2.65, -0.07, 0.0)
	var dir_estai: Vector3 = (tope_a - punho_proa).normalized()
	var perp_plano := Vector3(-dir_estai.y, dir_estai.x, 0.0).normalized()

	for j: int in range(ny + 1):
		var vf: float = float(j) / float(ny)
		var p_estai: Vector3 = punho_proa.lerp(tope_a, vf)
		var p_valuma: Vector3 = punho_escota.lerp(tope_b, vf)
		for i: int in range(nx + 1):
			var uf: float = float(i) / float(nx)

			# Cheia (k = 1): vela triangular curva e lisa.
			var p_full: Vector3 = p_estai.lerp(p_valuma, uf)
			p_full.y -= 0.16 * sin(PI * uf) * (1.0 - vf)
			p_full.x -= 0.18 * sin(PI * vf) * uf
			p_full.z = 0.62 * pow(sin(PI * uf), 0.78) * pow(sin(PI * vf), 0.76) * (1.0 - 0.12 * vf)

			# Enrolada no estai (k = 0).
			var sv: float = vf * 2.0 - 1.0
			var aperto: float = 1.0 - 0.14 * pow(sin(vf * PI * 7.0), 4.0)
			var raio: float = (0.095 - 0.032 * sv * sv) * aperto
			var ang: float = lerpf(0.0, 1.55 * PI, uf)
			var p_furl: Vector3 = p_estai + perp_plano * (raio * (1.0 - cos(ang))) + Vector3(0.0, 0.0, raio * sin(ang))

			pts.append(p_furl.lerp(p_full, kf))

			var eh_borda: bool = (i == 0 or i == nx or j == 0 or j == ny)
			if eh_borda:
				cores_v.append(c_borda)
			elif (i / 2) % 2 == 1:
				cores_v.append(c_faixa)
			else:
				cores_v.append(c_base)

	return _montar_grade_vela(pts, cores_v, nx, ny, true)

func montar(pai: Node3D) -> Dictionary:
	rng.seed = 4812
	var refs: Dictionary = {}
	_construir_casco(pai)
	_construir_conves_e_castelo(pai)
	_construir_acessorios(pai)
	refs["roda"] = _construir_roda(pai)
	_construir_mastros(pai)
	_construir_enxarcias(pai)
	var mat_vela: ShaderMaterial = pintar(preload("res://mundo/vila/vela.gdshader"))
	refs["mat_vela"] = mat_vela

	var vela_grande := MeshInstance3D.new()
	vela_grande.name = "VelaGrande"
	vela_grande.position = VERGA_POS
	vela_grande.mesh = construir_malha_vela_grande(1.0)
	vela_grande.material_override = mat_vela
	pai.add_child(vela_grande)
	refs["vela_grande"] = vela_grande

	var vela_proa := MeshInstance3D.new()
	vela_proa.name = "VelaProa"
	vela_proa.position = VELA_PROA_ORIGEM
	vela_proa.rotation = Vector3(0.0, PI * 0.5, 0.0)
	vela_proa.mesh = construir_malha_vela_proa(1.0)
	vela_proa.material_override = mat_vela
	pai.add_child(vela_proa)
	refs["vela_proa"] = vela_proa

	return refs

func _construir_casco(pai: Node3D) -> void:
	var n_z: int = 26
	var n_k: int = 8
	fibra = 14

	for lado: int in [-1, 1]:
		local(O, Basis.from_scale(Vector3(float(lado), 1.0, 1.0)))
		for i: int in range(n_z):
			var t0: float = float(i) / float(n_z)
			var t1: float = float(i + 1) / float(n_z)
			var p_mid: Vector3 = casco_ponto((t0 + t1) * 0.5, 0.85)
			var eh_portalo: bool = (lado == -1 and p_mid.z > -0.10 and p_mid.z < 0.90)

			for j: int in range(n_k):
				if eh_portalo and j == 7:
					continue
				var k0: float = float(j) / float(n_k)
				var k1: float = float(j + 1) / float(n_k)
				if eh_portalo and j == 6:
					k1 = minf(k1, _k_de_y((t0 + t1) * 0.5, CONVES_Y + 0.02))
					if k1 <= k0 + 0.015:
						continue
				var a: Vector3 = casco_ponto(t0, k0)
				var b: Vector3 = casco_ponto(t1, k0)
				var c: Vector3 = casco_ponto(t1, k1)
				var d: Vector3 = casco_ponto(t0, k1)
				var cor_t: String = TABUAS_CASCO[j]
				face([a, b, c, d], cor_t, X)

				# Forro interior deslocado 10 cm para dentro (nunca atravessa o costado externo).
				var a_in := Vector3(maxf(0.0, a.x - 0.10), a.y, a.z)
				var b_in := Vector3(maxf(0.0, b.x - 0.10), b.y, b.z)
				var c_in := Vector3(maxf(0.0, c.x - 0.10), c.y, c.z)
				var d_in := Vector3(maxf(0.0, d.x - 0.10), d.y, d.z)
				var cor_in: String = P if j < 6 else MEL
				face([a_in, b_in, c_in, d_in], cor_in, -X)

				# Calafeto fino entre tabuas acima da linha d'agua.
				if j >= 2 and j <= 6:
					tubo(a + X * 0.008, b + X * 0.008, 0.011, ESC, 4)

			# Verdugos (cintoes escuros) e frisos de latao em volta da faixa azul-marinho.
			var p_v1a: Vector3 = casco_ponto(t0, 0.625)
			var p_v1b: Vector3 = casco_ponto(t1, 0.625)
			tubo(p_v1a + X * 0.028, p_v1b + X * 0.028, 0.046, ESC, 6)

			camada = 5
			var p_f1a: Vector3 = casco_ponto(t0, 0.655)
			var p_f1b: Vector3 = casco_ponto(t1, 0.655)
			tubo(p_f1a + X * 0.026, p_f1b + X * 0.026, 0.020, COR_LATAO, 5)
			if not eh_portalo:
				var p_f2a: Vector3 = casco_ponto(t0, 0.875)
				var p_f2b: Vector3 = casco_ponto(t1, 0.875)
				tubo(p_f2a + X * 0.028, p_f2b + X * 0.028, 0.022, COR_LATAO_CLARO, 5)
			camada = -1

			# Borda / tapa-borda (cap rail) no topo da amurada.
			if not eh_portalo:
				var topo_a: Vector3 = casco_ponto(t0, 1.0)
				var topo_b: Vector3 = casco_ponto(t1, 1.0)
				var topo_a_in := Vector3(maxf(0.04, topo_a.x - 0.10), topo_a.y, topo_a.z)
				var topo_b_in := Vector3(maxf(0.04, topo_b.x - 0.10), topo_b.y, topo_b.z)
				face([topo_a, topo_b, topo_b_in, topo_a_in], MEL, Y)
				tubo(topo_a + X * 0.015, topo_b + X * 0.015, 0.055, "cf8142", 6)
				tubo(topo_a_in - X * 0.005, topo_b_in - X * 0.005, 0.038, P, 5)
			else:
				var soleira_a: Vector3 = casco_ponto(t0, _k_de_y(t0, CONVES_Y + 0.02))
				var soleira_b: Vector3 = casco_ponto(t1, _k_de_y(t1, CONVES_Y + 0.02))
				tubo(soleira_a - X * 0.04, soleira_b - X * 0.04, 0.036, MEL, 5)

			# Cavernas interiores: estritamente dentro do forro interno (x <= x_casco - 0,13 m).
			if i % 2 == 1 and i >= 2 and i <= n_z - 2 and not eh_portalo:
				var tm: float = (t0 + t1) * 0.5
				var z_c: float = casco_ponto(tm, 0.85).z
				var y_base: float = CASTELO_Y if z_c >= 1.90 else CONVES_Y
				var k_ini: float = _k_de_y(tm, y_base + 0.02)
				var k_meio: float = lerpf(k_ini, 0.97, 0.5)
				var q0: Vector3 = casco_ponto(tm, k_ini)
				var q1: Vector3 = casco_ponto(tm, k_meio)
				var q2: Vector3 = casco_ponto(tm, 0.97)
				if q0.x > 0.30 and q2.x > 0.30:
					var r0 := Vector3(q0.x - 0.155, q0.y, q0.z)
					var r1 := Vector3(q1.x - 0.155, q1.y, q1.z)
					var r2 := Vector3(q2.x - 0.155, q2.y, q2.z)
					viga(r0, r1, 0.064, ESC, 0.068, 0.008)
					viga(r1, r2, 0.064, ESC, 0.068, 0.008)

		# Cadeiras/mesas das enxarcias (chainwales) do lado de fora abaixo da borda.
		var cw_z0: float = -1.24
		var cw_z1: float = 0.04
		var cw_x: float = meia_boca_em(MASTRO_Z, CONVES_Y + 0.36) + 0.09
		caixa(Vector3(cw_x, CONVES_Y + 0.36, (cw_z0 + cw_z1) * 0.5), Vector3(0.20, 0.075, cw_z1 - cw_z0), ESC, 0.012)
		camada = 5
		for k_c: int in range(4):
			var cz: float = lerpf(-1.10, -0.10, float(k_c) / 3.0)
			caixa(Vector3(cw_x + 0.06, CONVES_Y + 0.18, cz), Vector3(0.036, 0.36, 0.045), FERRO, 0.005)
		camada = -1

		volta()
	fibra = 2

	# Pilares do portalo de embarque (lado -X, em torno de z = 0,4).
	for pz: float in [-0.12, 0.92]:
		var px: float = -(meia_boca_em(pz, CONVES_Y + 0.25) - 0.05)
		caixa(Vector3(px, CONVES_Y + 0.31, pz), Vector3(0.11, 0.62, 0.11), P, 0.014)
		camada = 5
		bola(Vector3(px, CONVES_Y + 0.66, pz), Vector3(0.065, 0.065, 0.065), COR_LATAO_CLARO, 7)
		camada = -1

	# Quilha macica, roda de proa curva e cadaste de popa.
	var k_pts: Array[Vector3] = []
	for i: int in range(13):
		var ti: float = float(i) / 12.0
		var kp: Vector3 = casco_ponto(ti, 0.0)
		k_pts.append(Vector3(0.0, kp.y - 0.14, kp.z))
	for i: int in range(k_pts.size() - 1):
		viga(k_pts[i], k_pts[i + 1], 0.22, ESC, 0.28, 0.018)

	# Roda de proa (stempost) acompanhando o recorte da proa.
	var proa_pts: Array[Vector3] = []
	for j: int in range(7):
		var kj: float = float(j) / 6.0
		var pp: Vector3 = casco_ponto(0.0, kj)
		proa_pts.append(Vector3(0.0, pp.y, pp.z - 0.05))
	for j: int in range(proa_pts.size() - 1):
		viga(proa_pts[j], proa_pts[j + 1], 0.22, P, 0.26, 0.022)
	# Ornamento original de proa (voluta de latao no talhamar).
	var ponta_proa: Vector3 = proa_pts[proa_pts.size() - 1]
	camada = 5
	viga(ponta_proa + Vector3(0.0, -0.35, -0.02), ponta_proa + Vector3(0.0, 0.12, -0.36), 0.10, COR_LATAO, 0.14, 0.016)
	bola(ponta_proa + Vector3(0.0, 0.16, -0.40), Vector3(0.11, 0.12, 0.13), COR_LATAO_CLARO, 8)
	camada = -1

	# Gurupes na proa (com cinta de ferro/latao, pau de martingala e ponta torneada).
	var guru_ini := Vector3(0.0, 1.56, -4.15)
	var guru_fim := Vector3(0.0, 2.75, -7.42)
	tubo(guru_ini, guru_fim, 0.135, P, 10, 0.068)
	camada = 5
	for frac: float in [0.18, 0.42, 0.72, 0.96]:
		var pa: Vector3 = guru_ini.lerp(guru_fim, frac - 0.015)
		var pb: Vector3 = guru_ini.lerp(guru_fim, frac + 0.015)
		var r_a: float = lerpf(0.148, 0.078, frac)
		tubo(pa, pb, r_a, COR_LATAO if frac > 0.5 else FERRO, 10)
	bola(guru_fim, Vector3(0.085, 0.085, 0.085), COR_LATAO_CLARO, 7)
	camada = -1
	# Martingala (pau sob o gurupes) e travessao da proa.
	var p_mart: Vector3 = guru_ini.lerp(guru_fim, 0.62)
	tubo(p_mart, p_mart + Vector3(0.0, -0.82, 0.16), 0.042, P, 6, 0.026)
	tubo(p_mart + Vector3(-0.62, -0.04, 0.0), p_mart + Vector3(0.62, -0.04, 0.0), 0.036, MEL, 6, 0.036)

	# Cadaste e leme na popa.
	var cad_base: Vector3 = casco_ponto(1.0, 0.0)
	var cad_topo: Vector3 = casco_ponto(1.0, 0.62)
	viga(Vector3(0.0, cad_base.y - 0.18, cad_base.z - 0.04), Vector3(0.0, cad_topo.y, cad_topo.z - 0.04), 0.22, ESC, 0.22, 0.016)
	# Pa do leme submersa com ferragens de latao.
	caixa(Vector3(0.0, -0.34, cad_base.z + 0.26), Vector3(0.11, 1.38, 0.52), P, 0.016)
	camada = 5
	for y_fer: float in [-0.72, -0.26, 0.18]:
		caixa(Vector3(0.0, y_fer, cad_base.z + 0.12), Vector3(0.15, 0.065, 0.38), COR_LATAO, 0.008)
	camada = -1

	# Espelho de popa fechado (entre os dois costados em t = 1.0), janelinhas e lanterna.
	_construir_espelho_popa()

	juntar(pai, "Casco", 0.0, true)

func _construir_espelho_popa() -> void:
	var n_k: int = 8
	for j: int in range(n_k):
		var k0: float = float(j) / float(n_k)
		var k1: float = float(j + 1) / float(n_k)
		var r0: Vector3 = casco_ponto(1.0, k0)
		var r1: Vector3 = casco_ponto(1.0, k1)
		var l0 := Vector3(-r0.x, r0.y, r0.z)
		var l1 := Vector3(-r1.x, r1.y, r1.z)
		var cor_e: String = TABUAS_CASCO[j]
		face([l0, r0, r1, l1], cor_e, Z)
		var off := Vector3(0.0, 0.0, -0.10)
		face([l0 + off, r0 + off, r1 + off, l1 + off], P, -Z)

	# Moldura superior do espelho de popa (balaustrada e frisos de latao).
	var p_top: Vector3 = casco_ponto(1.0, 1.0)
	var p_faixa0: Vector3 = casco_ponto(1.0, 0.625)
	var p_faixa1: Vector3 = casco_ponto(1.0, 0.875)
	tubo(Vector3(-p_top.x, p_top.y + 0.02, p_top.z), Vector3(p_top.x, p_top.y + 0.02, p_top.z), 0.072, MEL, 8)
	camada = 5
	tubo(Vector3(-p_faixa0.x, p_faixa0.y, p_faixa0.z + 0.025), Vector3(p_faixa0.x, p_faixa0.y, p_faixa0.z + 0.025), 0.026, COR_LATAO, 6)
	tubo(Vector3(-p_faixa1.x, p_faixa1.y, p_faixa1.z + 0.025), Vector3(p_faixa1.x, p_faixa1.y, p_faixa1.z + 0.025), 0.028, COR_LATAO_CLARO, 6)
	# Ornamento central no topo do espelho.
	arco(Vector3(0.0, p_top.y + 0.03, p_top.z + 0.03), 0.44, 0.18, 0.075, 0.08, COR_LATAO, false, 10)
	camada = -1

	# Tres janelinhas da camara de popa (emolduradas em madeira e latao).
	var p_jan: Vector3 = casco_ponto(1.0, 0.75)
	for x_j: float in [-0.56, 0.0, 0.56]:
		var pj := Vector3(x_j, p_jan.y, p_jan.z + 0.03)
		caixa(pj, Vector3(0.40, 0.44, 0.07), ESC, 0.012)
		camada = 5
		caixa(pj + Vector3(0.0, 0.0, 0.028), Vector3(0.32, 0.36, 0.024), COR_VIDRO_LUZ, 0.005)
		# Grade fina (cruzeta de latao) na janelinha.
		caixa(pj + Vector3(0.0, 0.0, 0.044), Vector3(0.028, 0.38, 0.020), COR_LATAO)
		caixa(pj + Vector3(0.0, 0.0, 0.044), Vector3(0.34, 0.028, 0.020), COR_LATAO)
		caixa(pj + Vector3(0.0, -0.23, 0.035), Vector3(0.44, 0.042, 0.09), COR_LATAO, 0.006)
		camada = -1

	# Lanterna de popa vistosa (suporte de ferro curvo + corpo hexagonal iluminado + cupula de latao).
	var sup_base := Vector3(0.0, p_top.y - 0.08, p_top.z + 0.02)
	var lant_base := Vector3(0.0, p_top.y + 0.14, p_top.z + 0.24)
	camada = 5
	viga(sup_base, lant_base + Vector3(0.0, -0.04, 0.0), 0.065, FERRO, 0.065, 0.010)
	viga(sup_base + Vector3(0.0, -0.24, 0.0), lant_base + Vector3(0.0, -0.06, -0.02), 0.042, FERRO, 0.042)
	# Base torneada da lanterna.
	torno(lant_base, [0.0, 0.065, 0.05, 0.14, 0.10, 0.13], COR_LATAO, 6)
	# Corpo de vidro aceso (amarelo quente).
	torno(lant_base + Vector3(0.0, 0.10, 0.0), [0.0, 0.115, 0.34, 0.158], COR_LANTERNA, 6)
	# Arestas metalicas da gaiola da lanterna.
	for i: int in range(6):
		var a: float = TAU * float(i) / 6.0
		var d := Vector3(cos(a), 0.0, sin(a))
		tubo(lant_base + Vector3(0.0, 0.10, 0.0) + d * 0.122, lant_base + Vector3(0.0, 0.44, 0.0) + d * 0.165, 0.015, FERRO, 5)
	# Cupula e pinaculo de latao.
	torno(lant_base + Vector3(0.0, 0.44, 0.0), [0.0, 0.195, 0.05, 0.185, 0.16, 0.085, 0.23, 0.032], COR_LATAO, 6)
	bola(lant_base + Vector3(0.0, 0.70, 0.0), Vector3(0.045, 0.055, 0.045), COR_LATAO_CLARO, 6)
	camada = -1

func _construir_conves_e_castelo(pai: Node3D) -> void:
	fibra = 14
	# 1. Conves principal plano em y = 1,05 (de z = -4,85 ate z = 1,92).
	var n_tabuas: int = 16
	var larg_total: float = 3.12
	var passo_x: float = larg_total / float(n_tabuas)
	for i: int in range(n_tabuas):
		var xc: float = -larg_total * 0.5 + (float(i) + 0.5) * passo_x
		var z_ini: float = 1.92
		var z_fim: float = -4.85
		var achou: bool = false
		for s: int in range(68):
			var zt: float = lerpf(-4.85, 1.92, float(s) / 67.0)
			if meia_boca_em(zt, CONVES_Y) - 0.11 >= absf(xc) + passo_x * 0.48:
				if not achou:
					z_fim = zt
					achou = true
				z_ini = zt
		if not achou or (z_ini - z_fim) < 0.25:
			continue
		var comp_z: float = z_ini - z_fim
		var zc: float = (z_ini + z_fim) * 0.5
		var cor_p: String = TABUAS_CONVES[i % TABUAS_CONVES.size()]
		caixa(Vector3(xc, CONVES_Y - 0.05, zc), Vector3(passo_x - 0.012, 0.10, comp_z), cor_p, 0.008)

	# Sub-conves escuro vedando qualquer fresta sobre a agua.
	caixa(Vector3(0.0, CONVES_Y - 0.12, -1.05), Vector3(2.45, 0.06, 5.80), ESC)
	caixa(Vector3(0.0, CONVES_Y - 0.12, -4.15), Vector3(1.15, 0.06, 1.05), ESC)

	# 2. Castelo de popa plano em y = 1,85 (de z = 1,90 ate z = 4,88).
	var n_tabuas_c: int = 14
	var larg_c: float = 2.94
	var passo_xc: float = larg_c / float(n_tabuas_c)
	for i: int in range(n_tabuas_c):
		var xc: float = -larg_c * 0.5 + (float(i) + 0.5) * passo_xc
		var z_ini: float = 1.90
		var z_fim: float = 1.90
		var achou: bool = false
		for s: int in range(32):
			var zt: float = lerpf(1.90, 4.92, float(s) / 31.0)
			if meia_boca_em(zt, CASTELO_Y) - 0.11 >= absf(xc) + passo_xc * 0.48:
				if not achou:
					z_ini = zt
					achou = true
				z_fim = zt
		if not achou or (z_fim - z_ini) < 0.22:
			continue
		var comp_z: float = z_fim - z_ini
		var zc: float = (z_ini + z_fim) * 0.5
		var cor_c: String = TABUAS_CASTELO[i % TABUAS_CASTELO.size()]
		caixa(Vector3(xc, CASTELO_Y - 0.05, zc), Vector3(passo_xc - 0.012, 0.10, comp_z), cor_c, 0.008)

	caixa(Vector3(0.0, CASTELO_Y - 0.12, 3.35), Vector3(2.15, 0.06, 2.75), ESC)
	fibra = 2

	# 3. Antepara frontal do castelo de popa (z = 1,90) com porta da camara no centro.
	var larg_ant: float = (meia_boca_em(1.90, CONVES_Y + 0.4) - 0.11) * 2.0
	caixa(Vector3(0.0, CONVES_Y + 0.40, 1.94), Vector3(larg_ant, 0.80, 0.12), P, 0.012)
	# Moldura e portinha da camara (entre as duas escadas, x = -0,44..0,44).
	caixa(Vector3(0.0, CONVES_Y + 0.39, 1.875), Vector3(0.76, 0.72, 0.06), ESC, 0.010)
	for j: int in range(5):
		var px: float = -0.28 + float(j) * 0.14
		caixa(Vector3(px, CONVES_Y + 0.39, 1.848), Vector3(0.125, 0.66, 0.036), MEL if j % 2 == 0 else P, 0.006)
	camada = 5
	bola(Vector3(0.24, CONVES_Y + 0.40, 1.815), Vector3(0.032, 0.032, 0.032), COR_LATAO_CLARO, 6)
	for y_dob: float in [CONVES_Y + 0.22, CONVES_Y + 0.56]:
		caixa(Vector3(-0.28, y_dob, 1.825), Vector3(0.18, 0.038, 0.022), FERRO, 0.004)
	camada = -1

	# Balaustrada curta na frente do castelo de popa (centro entre as escadas, x = -0,50..+0,50).
	for sx: float in [-0.50, 0.50]:
		caixa(Vector3(sx, CASTELO_Y + 0.28, 1.94), Vector3(0.095, 0.56, 0.095), P, 0.012)
		camada = 5
		bola(Vector3(sx, CASTELO_Y + 0.59, 1.94), Vector3(0.056, 0.056, 0.056), COR_LATAO, 6)
		camada = -1
	caixa(Vector3(0.0, CASTELO_Y + 0.50, 1.94), Vector3(1.06, 0.075, 0.10), MEL, 0.012)
	for b_i: int in range(5):
		var bx: float = lerpf(-0.36, 0.36, float(b_i) / 4.0)
		torno(Vector3(bx, CASTELO_Y, 1.94), [0.0, 0.034, 0.12, 0.038, 0.25, 0.024, 0.38, 0.036, 0.48, 0.028], MEL, 7)

	# 4. Dois degraus largos dos dois lados (-X e +X) subindo de y = 1,05 para y = 1,85.
	for lado: int in [-1, 1]:
		var xc_esc: float = float(lado) * 0.96
		var larg_deg: float = 0.84
		# Degrau 1 (topo em y = 1,32, z = 0,92..1,42).
		caixa(Vector3(xc_esc, CONVES_Y + 0.135, 1.17), Vector3(larg_deg, 0.27, 0.50), MEL, 0.014)
		caixa(Vector3(xc_esc, CONVES_Y + 0.262, 0.935), Vector3(larg_deg + 0.02, 0.036, 0.05), P, 0.006)
		# Degrau 2 (topo em y = 1,59, z = 1,42..1,92).
		caixa(Vector3(xc_esc, CONVES_Y + 0.27, 1.67), Vector3(larg_deg, 0.54, 0.50), MEL, 0.014)
		caixa(Vector3(xc_esc, CONVES_Y + 0.532, 1.435), Vector3(larg_deg + 0.02, 0.036, 0.05), P, 0.006)
		# Vigas laterais (banzos) e corrimao interno da escada.
		var x_int: float = float(lado) * 0.53
		viga(Vector3(x_int, CONVES_Y + 0.08, 0.88), Vector3(x_int, CASTELO_Y + 0.02, 1.92), 0.075, P, 0.12, 0.010)
		caixa(Vector3(x_int, CONVES_Y + 0.26, 0.90), Vector3(0.085, 0.52, 0.085), P, 0.010)
		camada = 5
		bola(Vector3(x_int, CONVES_Y + 0.55, 0.90), Vector3(0.05, 0.05, 0.05), COR_LATAO, 6)
		camada = -1
		viga(Vector3(x_int, CONVES_Y + 0.50, 0.90), Vector3(x_int, CASTELO_Y + 0.50, 1.94), 0.068, MEL, 0.075, 0.010)

	# 5. Mesas de malaguetas (pinrails com malaguetas torneadas nas amuradas).
	for lado: int in [-1, 1]:
		for faixa_m: Array in [[-1.18, -0.22, CONVES_Y], [2.25, 3.15, CASTELO_Y]]:
			var za: float = float(faixa_m[0])
			var zb: float = float(faixa_m[1])
			var y_d: float = float(faixa_m[2])
			var zm: float = (za + zb) * 0.5
			var xm: float = float(lado) * (meia_boca_em(zm, y_d + 0.36) - 0.17)
			caixa(Vector3(xm, y_d + 0.36, zm), Vector3(0.11, 0.055, zb - za), P, 0.010)
			for p_i: int in range(6):
				var pz: float = lerpf(za + 0.08, zb - 0.08, float(p_i) / 5.0)
				var px: float = float(lado) * (meia_boca_em(pz, y_d + 0.36) - 0.17)
				torno(Vector3(px, y_d + 0.24, pz), [0.0, 0.014, 0.12, 0.016, 0.16, 0.025, 0.24, 0.020, 0.27, 0.012], MEL, 6)

	juntar(pai, "Conves", 0.0, true)

func _construir_acessorios(pai: Node3D) -> void:
	# 1. Pedestal do leme e bitacula de bussola em latão (logo a frente da roda em z = 2,90).
	var p_ped := Vector3(0.0, CASTELO_Y, 2.88)
	caixa(p_ped + Vector3(0.0, 0.36, 0.0), Vector3(0.32, 0.72, 0.34), P, 0.016)
	caixa(p_ped + Vector3(0.0, 0.05, 0.0), Vector3(0.40, 0.10, 0.42), ESC, 0.012)
	caixa(p_ped + Vector3(0.0, 0.74, 0.0), Vector3(0.36, 0.07, 0.38), MEL, 0.010)
	# Eixo metalico que liga o pedestal ate a roda em z = 3,10.
	camada = 5
	tubo(Vector3(0.0, RODA_EIXO_Y, 2.88), Vector3(0.0, RODA_EIXO_Y, RODA_POS.z + 0.04), 0.052, FERRO, 8)
	# Bitacula de bussola no topo do pedestal.
	torno(p_ped + Vector3(0.0, 0.77, -0.04), [0.0, 0.10, 0.11, 0.11, 0.17, 0.08, 0.21, 0.03], COR_LATAO, 8)
	camada = -1

	# 2. Cabecos de amarracao (junto as amuradas, fora das passagens).
	var cabecos: Array = [
		[Vector3(-1.18, CONVES_Y, -2.55), 1.0],
		[Vector3(1.18, CONVES_Y, -2.55), 1.0],
		[Vector3(-1.34, CONVES_Y, 0.98), 1.0],
		[Vector3(1.34, CONVES_Y, 0.98), 1.0],
		[Vector3(-1.08, CASTELO_Y, 4.18), 0.9],
		[Vector3(1.08, CASTELO_Y, 4.18), 0.9],
	]
	for cb: Array in cabecos:
		var cp: Vector3 = cb[0] as Vector3
		var esc_c: float = float(cb[1])
		local(cp, Basis.from_scale(Vector3.ONE * esc_c))
		caixa(Vector3(0.0, 0.03, 0.0), Vector3(0.24, 0.06, 0.34), ESC, 0.008)
		for dz: float in [-0.085, 0.085]:
			torno(Vector3(0.0, 0.05, dz), [0.0, 0.055, 0.24, 0.048, 0.28, 0.068, 0.32, 0.058], P, 8)
		camada = 5
		tubo(Vector3(0.0, 0.23, -0.15), Vector3(0.0, 0.23, 0.15), 0.022, FERRO, 6)
		camada = -1
		volta()

	# 3. Escotilha de carga a frente do mastro (z = -2,38; folga > 1,0 m ate o mastro).
	var esc_p := Vector3(0.0, CONVES_Y, -2.38)
	caixa(esc_p + Vector3(0.0, 0.07, 0.0), Vector3(0.96, 0.14, 1.04), ESC, 0.014)
	caixa(esc_p + Vector3(0.0, 0.135, 0.0), Vector3(0.84, 0.04, 0.92), "3b241d")
	# Grade de madeira da escotilha.
	for g_i: int in range(6):
		var gx: float = lerpf(-0.34, 0.34, float(g_i) / 5.0)
		caixa(esc_p + Vector3(gx, 0.156, 0.0), Vector3(0.048, 0.034, 0.86), MEL, 0.005)
	for g_j: int in range(6):
		var gz: float = lerpf(-0.38, 0.38, float(g_j) / 5.0)
		caixa(esc_p + Vector3(0.0, 0.158, gz), Vector3(0.80, 0.030, 0.048), P, 0.005)
	camada = 5
	for r_z: float in [-0.46, 0.46]:
		argola(esc_p + Vector3(0.0, 0.165, r_z), 0.048, 0.012, FERRO, 8)
	camada = -1

	# 4. Duas caixas de carga reforcadas (encostadas a boreste na proa, fora da passagem).
	_caixa_carga(Vector3(0.86, CONVES_Y, -2.92), Vector3(0.52, 0.44, 0.50), -0.18)
	_caixa_carga(Vector3(1.04, CONVES_Y, -2.32), Vector3(0.46, 0.40, 0.46), 0.12)

	# 5. Barris amarrados junto a amurada de boreste e um no castelo de popa.
	barril(Vector3(1.16, CONVES_Y, 0.36), 0.62)
	barril(Vector3(1.18, CONVES_Y, -0.06), 0.58)
	barril(Vector3(0.96, CASTELO_Y, 3.74), 0.54)

	# 6. Rolos de corda no conves e castelo (corda() empilha para baixo a partir de p.y).
	camada = 6
	corda(Vector3(-0.76, CONVES_Y + 0.19, -3.22), 0.24, 5)
	corda(Vector3(1.14, CONVES_Y + 0.15, 0.72), 0.20, 4)
	corda(Vector3(-0.88, CASTELO_Y + 0.15, 3.68), 0.21, 4)
	camada = -1

	# 7. Ancora na proa (suspensa no turco de boreste, bem visivel de fora e de cima).
	_construir_ancora_proa()

	juntar(pai, "Acessorios", 0.0, true)

func _caixa_carga(pos: Vector3, tam: Vector3, ang: float) -> void:
	local(pos + Vector3(0.0, tam.y * 0.5, 0.0), ang)
	caixa(O, tam, MEL, 0.012)
	# Ripas de reforco nas bordas.
	for sy: float in [-tam.y * 0.42, tam.y * 0.42]:
		caixa(Vector3(0.0, sy, 0.0), Vector3(tam.x + 0.03, 0.06, tam.z + 0.03), P, 0.008)
	for sx: float in [-tam.x * 0.44, tam.x * 0.44]:
		for sz: float in [-tam.z * 0.44, tam.z * 0.44]:
			caixa(Vector3(sx, 0.0, sz), Vector3(0.065, tam.y + 0.01, 0.065), P, 0.008)
	# Cinta de ferro.
	camada = 5
	caixa(Vector3(0.0, 0.0, 0.0), Vector3(tam.x + 0.022, 0.042, tam.z + 0.022), FERRO, 0.004)
	camada = -1
	volta()

func _construir_ancora_proa() -> void:
	# Turco (viga curta saindo pela amurada de boreste na proa).
	var turco_a := Vector3(0.42, CONVES_Y + 0.56, -4.18)
	var turco_b := Vector3(1.06, CONVES_Y + 0.66, -4.34)
	viga(turco_a, turco_b, 0.13, P, 0.13, 0.014)

	# Ancora grande de ferro forjado com cepo de madeira e anete de latao.
	local(Vector3(1.00, 1.18, -4.32), Basis(Y, 0.34) * Basis(Z, 0.18))
	camada = 5
	# Haste central.
	tubo(Vector3(0.0, -0.56, 0.0), Vector3(0.0, 0.48, 0.0), 0.042, FERRO, 8, 0.034)
	# Anete superior (argola de latao).
	argola(Vector3(0.0, 0.54, 0.0), 0.095, 0.022, COR_LATAO, 12)
	# Bracos curvos e unhas da ancora.
	for s: int in [-1, 1]:
		var fs: float = float(s)
		var b0 := Vector3(0.0, -0.50, 0.0)
		var b1 := Vector3(fs * 0.24, -0.44, 0.0)
		var b2 := Vector3(fs * 0.42, -0.22, 0.0)
		tubo(b0, b1, 0.044, FERRO, 7, 0.036)
		tubo(b1, b2, 0.036, FERRO, 7, 0.020)
		# Unha em ponta (pata da ancora).
		local(b2, Basis(Z, fs * -0.55))
		caixa(Vector3(0.0, 0.02, 0.0), Vector3(0.14, 0.16, 0.04), FERRO, 0.012)
		volta()
	camada = -1
	# Cepo de madeira com cintas de ferro.
	caixa(Vector3(0.0, 0.36, 0.0), Vector3(0.11, 0.10, 0.84), ESC, 0.014)
	camada = 5
	for cz: float in [-0.28, 0.28]:
		caixa(Vector3(0.0, 0.36, cz), Vector3(0.125, 0.115, 0.045), FERRO, 0.005)
	camada = -1
	volta()

	# Cabo grosso da ancora entrando pela proa ate o rolo no conves.
	camada = 6
	fio([
		Vector3(1.00, 1.66, -4.30),
		Vector3(0.95, 1.78, -4.34),
		Vector3(0.56, 1.56, -4.16),
		Vector3(0.32, CONVES_Y + 0.05, -3.72),
		Vector3(-0.56, CONVES_Y + 0.05, -3.32),
	], 0.028, COR_CORDA, 6)
	camada = -1

func _construir_roda(pai: Node3D) -> MeshInstance3D:
	# Roda do leme em no proprio "Roda", centrada no eixo para rodar limpo em Z.
	var raio_aro: float = 0.42
	# Cubo central torneado em latao e madeira.
	local(O, Basis(X, PI * 0.5))
	torno(Vector3(0.0, -0.09, 0.0), [0.0, 0.085, 0.18, 0.085], P, 12)
	camada = 5
	torno(Vector3(0.0, 0.08, 0.0), [0.0, 0.075, 0.06, 0.062, 0.09, 0.032], COR_LATAO_CLARO, 12)
	camada = -1
	volta()

	# Aro de madeira + aro interno de latao (no plano XY, eixo Z).
	argola(O, raio_aro, 0.042, MEL, 20)
	camada = 5
	argola(O, raio_aro - 0.052, 0.016, COR_LATAO, 20)
	camada = -1

	# Oito raios torneados com punhos salientes.
	for i: int in range(8):
		var ang: float = TAU * float(i) / 8.0
		var dir := Vector3(cos(ang), sin(ang), 0.0)
		local(O, eixo(dir))
		torno(Vector3(0.0, 0.06, 0.0), [
			0.0, 0.024,
			0.18, 0.020,
			0.34, 0.024,
			0.44, 0.028,
			0.51, 0.022,
			0.55, 0.015,
		], P if i % 2 == 0 else MEL, 7)
		camada = 5
		if i == 2:
			# Pino superior (cabeca do leme) marcado em latao.
			bola(Vector3(0.0, 0.56, 0.0), Vector3(0.028, 0.034, 0.028), COR_LATAO_CLARO, 6)
		camada = -1
		volta()

	var roda: MeshInstance3D = juntar(pai, "Roda", 0.0, true)
	roda.position = Vector3(RODA_POS.x, RODA_EIXO_Y, RODA_POS.z)
	return roda

func _construir_mastros(pai: Node3D) -> void:
	# 1. Mastro grande em z = -0,60 (altura 9,0 m acima do conves: y = 1,05 ate y = 10,05).
	var base_m := Vector3(0.0, CONVES_Y, MASTRO_Z)
	var topo_inf := Vector3(0.0, CESTO_Y + 0.35, MASTRO_Z)
	var topo_m := Vector3(0.0, CONVES_Y + MASTRO_H, MASTRO_Z)

	# Enora (anel reforco no conves).
	caixa(base_m + Vector3(0.0, 0.07, 0.0), Vector3(0.52, 0.14, 0.52), ESC, 0.024)
	camada = 5
	tubo(base_m + Vector3(0.0, 0.06, 0.0), base_m + Vector3(0.0, 0.19, 0.0), 0.23, FERRO, 12)
	camada = -1

	# Tronco principal e mastareu superior.
	tubo(base_m, topo_inf, 0.195, P, 12, 0.145)
	tubo(topo_inf - Vector3(0.0, 0.25, 0.0), topo_m, 0.125, MEL, 10, 0.062)

	# Arcos de ferro e latao ao longo do mastro grande.
	camada = 5
	for h_a: float in [2.1, 3.3, 4.5, 5.65, 7.6, 8.8]:
		var frac: float = clampf((h_a - CONVES_Y) / MASTRO_H, 0.0, 1.0)
		var r_a: float = lerpf(0.20, 0.085, frac)
		tubo(Vector3(0.0, h_a, MASTRO_Z), Vector3(0.0, h_a + 0.075, MASTRO_Z), r_a, COR_LATAO if h_a > 6.6 else FERRO, 10)
	# Borla dourada no topo.
	bola(topo_m + Vector3(0.0, 0.05, 0.0), Vector3(0.10, 0.085, 0.10), COR_LATAO_CLARO, 8)
	camada = -1

	# Flamula azul-marinho e dourada no tope do mastro grande (voando para -Z).
	camada = 6
	var f0 := Vector3(0.0, topo_m.y - 0.10, MASTRO_Z - 0.08)
	var f1 := Vector3(0.0, topo_m.y - 0.34, MASTRO_Z - 0.08)
	var f2 := Vector3(0.14, topo_m.y - 0.16, MASTRO_Z - 1.05)
	var f3 := Vector3(0.14, topo_m.y - 0.30, MASTRO_Z - 1.05)
	var f4 := Vector3(0.24, topo_m.y - 0.23, MASTRO_Z - 1.85)
	dupla([f0, f2, f3, f1], ANIL)
	dupla([f2, f4, f3], COR_LATAO_CLARO)
	camada = -1

	# Cesto da gavea em y = 6,60 (plataforma com chao plano e parapeito ripado).
	var pc := Vector3(0.0, CESTO_Y, MASTRO_Z)
	# Vaus e curvatas de apoio sob o cesto.
	for sx: float in [-0.46, 0.46]:
		viga(pc + Vector3(sx * 0.35, -0.58, 0.0), pc + Vector3(sx * 1.45, -0.07, 0.0), 0.075, ESC, 0.095, 0.010)
	for sz: float in [-0.36, 0.36]:
		caixa(pc + Vector3(0.0, -0.14, sz), Vector3(1.52, 0.09, 0.10), ESC, 0.010)
	# Chao plano da plataforma (topo exato em y = 6,60).
	caixa(pc + Vector3(0.0, -0.045, 0.0), Vector3(1.66, 0.09, 1.54), MEL, 0.022)
	# Borda e parapeito do cesto (altura 0,44 m, com entrada aberta nos lados das enxarcias).
	for fz: float in [-0.73, 0.73]:
		caixa(pc + Vector3(0.0, 0.20, fz), Vector3(1.64, 0.40, 0.07), P, 0.012)
		caixa(pc + Vector3(0.0, 0.42, fz), Vector3(1.70, 0.065, 0.11), MEL, 0.010)
	for sx: float in [-0.80, 0.80]:
		for dz: float in [-0.54, 0.54]:
			caixa(pc + Vector3(sx, 0.21, dz), Vector3(0.075, 0.42, 0.32), P, 0.010)
		caixa(pc + Vector3(sx, 0.42, 0.0), Vector3(0.11, 0.065, 1.56), MEL, 0.010)
	camada = 5
	caixa(pc + Vector3(0.0, 0.22, -0.775), Vector3(1.60, 0.045, 0.022), COR_LATAO)
	camada = -1

	# Verga grande em y = 6,15, z = -0,82 (sustenta VelaGrande).
	var v_esq := Vector3(-2.38, VERGA_POS.y, VERGA_POS.z)
	var v_dir := Vector3(2.38, VERGA_POS.y, VERGA_POS.z)
	tubo(Vector3(0.0, VERGA_POS.y, VERGA_POS.z), v_esq, 0.095, P, 10, 0.052)
	tubo(Vector3(0.0, VERGA_POS.y, VERGA_POS.z), v_dir, 0.095, P, 10, 0.052)
	camada = 5
	tubo(Vector3(-0.14, VERGA_POS.y, VERGA_POS.z), Vector3(0.14, VERGA_POS.y, VERGA_POS.z), 0.115, FERRO, 10)
	viga(Vector3(0.0, VERGA_POS.y, MASTRO_Z), Vector3(0.0, VERGA_POS.y, VERGA_POS.z), 0.11, FERRO, 0.11, 0.010)
	for sx: float in [-2.38, 2.38]:
		bola(Vector3(sx, VERGA_POS.y, VERGA_POS.z), Vector3(0.065, 0.065, 0.065), COR_LATAO, 6)
	camada = -1

	# 2. Mastro pequeno a re (mezena em z = 4,62, altura ~5,15 m acima do castelo).
	var mez_base := Vector3(0.0, CASTELO_Y, MEZENA_Z)
	var mez_topo := Vector3(0.0, CASTELO_Y + 5.15, MEZENA_Z + 0.18)
	caixa(mez_base + Vector3(0.0, 0.06, 0.0), Vector3(0.36, 0.12, 0.36), ESC, 0.018)
	tubo(mez_base, mez_topo, 0.115, P, 10, 0.052)
	camada = 5
	for frac: float in [0.25, 0.55, 0.82]:
		var pa: Vector3 = mez_base.lerp(mez_topo, frac)
		var pb: Vector3 = mez_base.lerp(mez_topo, frac + 0.015)
		tubo(pa, pb, lerpf(0.125, 0.065, frac), COR_LATAO if frac > 0.5 else FERRO, 8)
	bola(mez_topo + Vector3(0.0, 0.04, 0.0), Vector3(0.075, 0.065, 0.075), COR_LATAO_CLARO, 7)
	camada = -1
	# Cruzeta e retranca/carangueja do mastro de mezena (silhueta de um mastro e meio).
	var mez_cru: Vector3 = mez_base.lerp(mez_topo, 0.66)
	tubo(mez_cru + Vector3(-0.62, 0.0, 0.0), mez_cru + Vector3(0.62, 0.0, 0.0), 0.036, MEL, 6)
	var carang_a: Vector3 = mez_base.lerp(mez_topo, 0.58) + Vector3(0.0, 0.0, 0.06)
	var carang_b: Vector3 = carang_a + Vector3(0.0, 0.72, 1.55)
	tubo(carang_a, carang_b, 0.052, P, 7, 0.032)
	var retr_a: Vector3 = mez_base + Vector3(0.0, 0.72, 0.08)
	var retr_b: Vector3 = retr_a + Vector3(0.0, 0.18, 1.78)
	tubo(retr_a, retr_b, 0.058, P, 7, 0.042)
	# Bandeira da marinha na carangueja de popa.
	camada = 6
	var bp0: Vector3 = carang_b + Vector3(0.0, -0.05, -0.08)
	var bp1: Vector3 = carang_b + Vector3(0.0, -0.52, -0.08)
	var bp2: Vector3 = carang_b + Vector3(0.10, -0.10, 0.92)
	var bp3: Vector3 = carang_b + Vector3(0.10, -0.50, 0.92)
	dupla([bp0, bp2, bp3, bp1], ANIL)
	camada = -1

	juntar(pai, "Mastros", 0.0, true)

func _construir_enxarcias(pai: Node3D) -> void:
	camada = 6
	# 1. Enxarcias com degraus (enfrechates) dos dois lados do mastro grande.
	var n_cabos: int = 4
	var n_degraus: int = 13
	for lado: int in [-1, 1]:
		var fl: float = float(lado)
		var base_pts: Array[Vector3] = []
		var topo_pts: Array[Vector3] = []
		for c_i: int in range(n_cabos):
			var frac: float = float(c_i) / float(n_cabos - 1)
			var zb: float = lerpf(-1.10, -0.10, frac)
			var zt: float = lerpf(-0.82, -0.38, frac)
			var xb: float = fl * (meia_boca_em(zb, CONVES_Y + 0.44) + 0.08)
			var xt: float = fl * 0.62
			var pb := Vector3(xb, CONVES_Y + 0.40, zb)
			var pt := Vector3(xt, CESTO_Y - 0.10, zt)
			base_pts.append(pb)
			topo_pts.append(pt)
			tubo(pb, pt, 0.022, COR_CORDA_ESC, 5)
			# Bigota (bloco ovalado de madeira na base do cabo).
			camada = -1
			bola(pb + Vector3(0.0, 0.12, 0.0), Vector3(0.036, 0.068, 0.058), ESC, 6)
			camada = 6

		# Degraus horizontais (enfrechates) ligando os 4 cabos.
		for d_i: int in range(n_degraus):
			var u: float = lerpf(0.06, 0.94, float(d_i) / float(n_degraus - 1))
			var deg_pts: Array = []
			for c_i: int in range(n_cabos):
				deg_pts.append(base_pts[c_i].lerp(topo_pts[c_i], u))
			fio(deg_pts, 0.013, COR_CORDA, 4)

		# Enxarcias leves do mastro de mezena (2 cabos por lado).
		for m_i: int in range(2):
			var zm: float = 4.42 + float(m_i) * 0.34
			var xm: float = fl * (meia_boca_em(zm, CASTELO_Y + 0.42) - 0.02)
			tubo(Vector3(xm, CASTELO_Y + 0.44, zm), Vector3(fl * 0.46, CASTELO_Y + 3.42, MEZENA_Z + 0.12), 0.015, COR_CORDA_ESC, 4)

		# Amantilhos e bracos da verga grande (sempre ligados a pontos fixos).
		tubo(Vector3(fl * 2.24, VERGA_POS.y, VERGA_POS.z), Vector3(fl * 0.10, 9.45, MASTRO_Z), 0.014, COR_CORDA, 4)
		tubo(Vector3(fl * 2.28, VERGA_POS.y, VERGA_POS.z), Vector3(fl * 1.46, CASTELO_Y + 0.50, 2.35), 0.014, COR_CORDA, 4)
		# Estais volantes (brandais) do topo do mastro ate a amurada do castelo.
		tubo(Vector3(fl * 0.12, 9.25, MASTRO_Z), Vector3(fl * 1.48, CASTELO_Y + 0.48, 2.10), 0.015, COR_CORDA_ESC, 4)

	# 2. Estais longitudinais (estai de proa, contra-estai, estai do gurupes e estai de mezena).
	var p_guru_ponta := Vector3(0.0, 2.72, -7.25)
	var p_guru_meio := Vector3(0.0, 2.30, -6.18)
	var p_proa_roda := Vector3(0.0, 0.48, -5.05)
	tubo(p_guru_ponta, Vector3(0.0, 8.75, MASTRO_Z - 0.15), 0.024, COR_CORDA_ESC, 5)
	tubo(p_guru_meio, Vector3(0.0, CESTO_Y - 0.18, MASTRO_Z - 0.15), 0.022, COR_CORDA_ESC, 5)
	tubo(p_guru_ponta, Vector3(0.0, 1.50, -6.02), 0.018, COR_CORDA_ESC, 4)
	tubo(Vector3(0.0, 1.50, -6.02), p_proa_roda, 0.022, COR_CORDA_ESC, 5)
	# Estai entre o mastro grande e o mastro pequeno de popa.
	tubo(Vector3(0.0, 9.55, MASTRO_Z + 0.08), Vector3(0.0, CASTELO_Y + 4.85, MEZENA_Z + 0.14), 0.018, COR_CORDA_ESC, 5)
	tubo(Vector3(0.0, CESTO_Y + 0.25, MASTRO_Z + 0.10), Vector3(0.0, CASTELO_Y + 3.45, MEZENA_Z + 0.10), 0.016, COR_CORDA, 4)
	tubo(Vector3(0.0, CASTELO_Y + 4.95, MEZENA_Z + 0.16), Vector3(0.0, CASTELO_Y + 3.70, MEZENA_Z + 1.62), 0.013, COR_CORDA, 4)

	camada = -1
	juntar(pai, "Enxarcias", 0.0, true)
