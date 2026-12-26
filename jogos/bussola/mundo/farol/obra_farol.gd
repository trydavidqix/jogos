extends "res://mundo/vila/pintor.gd"
## Construtor geometrico da ilha do farol (versao completa e versao distante).

const TORRE_POS := Vector3(-5.0, 7.80, -4.2)
const TORRE_RAIO_BASE := 3.50
const TORRE_RAIO_TOPO := 2.15
const TORRE_ALT_VARANDA := 13.40
const TORRE_ALT_LANTERNA := 15.15
const TORRE_ALT_CUPULA := 17.55

const CASINHA_POS := Vector3(6.2, 6.15, -6.2)
const CASINHA_ANG := -0.24

const ATRACADOURO_X := 5.5
const ATRACADOURO_Y := 1.15
const ATRACADOURO_Z0 := 9.0
const ATRACADOURO_Z1 := 15.0
const ATRACADOURO_LARG := 2.4

const PRAIA_XZ := Vector2(-4.5, 12.2)

const ROCHA_CLARA := ["9c9581", "8e8a78", "a69c84", "868779", "98917d", "7d8174"]
const ROCHA_MOLHADA := ["4d544f", "555c55", "454c49", "5b6057"]
const PEDRA_TORRE := ["b6a892", "a89882", "9a8a76", "c1b198", "8f816f"]
const CAL_FAROL := "e7dcc7"
const CAL_SOMBRA := "d8ccb5"
const OCRE_FAROL := "c79558"
const OCRE_DESBOTADO := "ba8950"
const COBRE := ["568574", "658572", "4b7566", "739f8c"]
const MADEIRA_VELHA := ["8c6648", "7c583f", "9b7352", "6f4f3b", "a37b58"]
const MATA_TOPO := ["4a6f33", "597d38", "3f622f", "678a3d"]

# Espinha do caminho em degraus do atracadouro ate a porta do farol.
# static var (nunca const PackedArray).
static var CAMINHO_PONTOS: Array[Vector3] = [
	Vector3(5.5, 1.15, 9.0),
	Vector3(7.2, 2.50, 5.2),
	Vector3(6.8, 4.15, 0.8),
	Vector3(4.0, 5.75, -1.8),
	Vector3(0.0, 7.00, 0.2),
	Vector3(-3.6, 7.80, 2.5),
	Vector3(-5.0, 7.80, 1.9),
	Vector3(-5.0, 8.80, -0.35),
]

static var ROTA_COMPLETA: Array[Vector3] = [
	Vector3(5.5, 1.15, 14.6),
	Vector3(5.5, 1.15, 9.0),
	Vector3(7.2, 2.50, 5.2),
	Vector3(6.8, 4.15, 0.8),
	Vector3(4.0, 5.75, -1.8),
	Vector3(0.0, 7.00, 0.2),
	Vector3(-3.6, 7.80, 2.5),
	Vector3(-5.0, 7.80, 1.9),
	Vector3(-5.0, 8.80, -0.35),
]

static func _ponto_mais_proximo_caminho(x: float, z: float, ate_indice: int = 6) -> Vector2:
	# Retorna Vector2(distancia_horizontal, altura_y_no_caminho).
	var melhor_d2: float = 1e9
	var melhor_y: float = 0.0
	var p_xz := Vector2(x, z)
	for i: int in range(ate_indice):
		var a3: Vector3 = CAMINHO_PONTOS[i]
		var b3: Vector3 = CAMINHO_PONTOS[i + 1]
		var a := Vector2(a3.x, a3.z)
		var b := Vector2(b3.x, b3.z)
		var ab := b - a
		var len2: float = ab.length_squared()
		var t: float = 0.0
		if len2 > 1e-6:
			t = clampf((p_xz - a).dot(ab) / len2, 0.0, 1.0)
		var q := a + ab * t
		var d2: float = p_xz.distance_squared_to(q)
		if d2 < melhor_d2:
			melhor_d2 = d2
			melhor_y = lerpf(a3.y, b3.y, t)
	return Vector2(sqrt(melhor_d2), melhor_y)

static func distancia_caminho(x: float, z: float) -> float:
	var c := _ponto_mais_proximo_caminho(x, z, 7)
	# Inclui a faixa do atracadouro.
	var dx_doca: float = maxf(0.0, absf(x - ATRACADOURO_X) - ATRACADOURO_LARG * 0.5)
	var dz_doca: float = maxf(0.0, maxf(ATRACADOURO_Z0 - z, z - ATRACADOURO_Z1))
	var d_doca: float = sqrt(dx_doca * dx_doca + dz_doca * dz_doca)
	return minf(c.x, d_doca)

static func relevo_ilha(x: float, z: float) -> float:
	var u: float = x / 22.5
	var v: float = z / 16.5
	var ang: float = atan2(z, x)
	var bordo: float = 1.0 + 0.10 * sin(ang * 2.0 + 0.5) + 0.07 * cos(ang * 3.0 - 0.8) + 0.04 * sin(ang * 5.0 + 1.2)
	var r: float = Vector2(u, v).length() / bordo
	var costa: float = 1.0 - smoothstep(0.68, 1.03, r)
	var base: float = lerpf(-3.4, 5.4, costa)
	var onda: float = 0.45 * sin(x * 0.21 + z * 0.17) + 0.35 * cos(x * 0.13 - z * 0.27) + 0.22 * sin(x * 0.43 - z * 0.31)
	base += onda * costa
	# Ponto mais alto da rocha: 9,0 m no esporao noroeste atras do farol.
	var d_pico: float = Vector2((x + 11.2) * 0.85, (z + 6.4) * 1.05).length()
	base = lerpf(base, 9.0, smoothstep(7.6, 1.4, d_pico))
	# Patamar do farol em 7,80 m.
	var d_torre: float = Vector2(x - TORRE_POS.x, z - TORRE_POS.z).length()
	base = lerpf(base, TORRE_POS.y, smoothstep(8.2, 4.4, d_torre))
	# Patamar da casinha do faroleiro em 6,15 m.
	var d_casa: float = Vector2((x - CASINHA_POS.x) * 0.9, (z - CASINHA_POS.z) * 1.05).length()
	base = lerpf(base, CASINHA_POS.y, smoothstep(7.0, 3.6, d_casa))
	# Prainha de areia a sul.
	var dx_p: float = (x - PRAIA_XZ.x) / 7.2
	var dz_p: float = (z - 12.0) / 5.4
	var d_praia: float = Vector2(dx_p, dz_p).length()
	var y_praia: float = clampf((14.2 - z) * 0.24 - 0.12 * dx_p * dx_p, -1.6, 2.2)
	base = lerpf(base, y_praia, smoothstep(1.25, 0.55, d_praia))
	# Bacia de agua sob o atracadouro para o barco encostar.
	var dx_d: float = (x - ATRACADOURO_X) / 3.8
	var dz_d: float = (z - 13.5) / 4.2
	var d_doca: float = Vector2(dx_d, dz_d).length()
	var y_doca: float = lerpf(0.6, -2.6, smoothstep(8.6, 11.6, z))
	base = lerpf(base, minf(base, y_doca), smoothstep(1.3, 0.55, d_doca) * smoothstep(8.2, 9.8, z))
	# Rebaixo suave para o caminho em degraus (do atracadouro ate o pe da escada da torre).
	var cam := _ponto_mais_proximo_caminho(x, z, 6)
	if cam.x < 3.2:
		var w_cam: float = smoothstep(3.2, 1.35, cam.x)
		base = lerpf(base, cam.y - 0.08, w_cam)
	return minf(base, 9.0)

static func normal_ilha(x: float, z: float) -> Vector3:
	var e: float = 0.45
	var dx: float = relevo_ilha(x - e, z) - relevo_ilha(x + e, z)
	var dz: float = relevo_ilha(x, z - e) - relevo_ilha(x, z + e)
	return Vector3(dx, 2.0 * e, dz).normalized()

static func _tri(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3, n_guia: Vector3,
		na: Vector3, nb: Vector3, nc: Vector3,
		ca: Color, cb: Color, cc: Color,
		uva: Vector2, uvb: Vector2, uvc: Vector2) -> void:
	if (b - a).cross(c - a).length_squared() < 1e-10:
		return
	# Em Godot, face frontal e horaria vista de fora: (c - a) x (b - a) aponta para n_guia.
	var invertido: bool = (c - a).cross(b - a).dot(n_guia) < 0.0
	if invertido:
		st.set_normal(na); st.set_color(ca); st.set_uv(uva); st.add_vertex(a)
		st.set_normal(nc); st.set_color(cc); st.set_uv(uvc); st.add_vertex(c)
		st.set_normal(nb); st.set_color(cb); st.set_uv(uvb); st.add_vertex(b)
	else:
		st.set_normal(na); st.set_color(ca); st.set_uv(uva); st.add_vertex(a)
		st.set_normal(nb); st.set_color(cb); st.set_uv(uvb); st.add_vertex(b)
		st.set_normal(nc); st.set_color(cc); st.set_uv(uvc); st.add_vertex(c)

func montar(pai: Node3D, porta_no: Node3D, longe: bool) -> Dictionary:
	rng.seed = 7391
	var resultado: Dictionary = {}
	_construir_terreno(pai, longe)
	_construir_penhascos_e_lenho(pai, longe)
	_construir_caminho_e_porto(pai, longe)
	_construir_farol(pai, porta_no, longe)
	_construir_casinha_e_muro(pai, longe)
	if not longe:
		_construir_folhagem(pai)
	resultado["vidro"] = _construir_vidro_lanterna(pai, longe)
	return resultado

func _construir_terreno(pai: Node3D, longe: bool) -> void:
	var nx: int = 16 if longe else 46
	var nz: int = 12 if longe else 36
	var x0: float = -24.5
	var x1: float = 24.5
	var z0: float = -18.5
	var z1: float = 18.5
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var grades: Array[Vector3] = []
	var normais: Array[Vector3] = []
	var cols: int = nx + 1
	for j: int in range(nz + 1):
		var vz: float = lerpf(z0, z1, float(j) / float(nz))
		for i: int in range(nx + 1):
			var vx: float = lerpf(x0, x1, float(i) / float(nx))
			var vy: float = relevo_ilha(vx, vz)
			grades.append(Vector3(vx, vy, vz))
			normais.append(normal_ilha(vx, vz))
	for j: int in range(nz):
		for i: int in range(nx):
			var k: int = j * cols + i
			var p00: Vector3 = grades[k]
			var p10: Vector3 = grades[k + 1]
			var p01: Vector3 = grades[k + cols]
			var p11: Vector3 = grades[k + cols + 1]
			# Descarta celulas totalmente submersas longe da ilha.
			if maxf(maxf(p00.y, p10.y), maxf(p01.y, p11.y)) < -2.7:
				continue
			var n00: Vector3 = normais[k]
			var n10: Vector3 = normais[k + 1]
			var n01: Vector3 = normais[k + cols]
			var n11: Vector3 = normais[k + cols + 1]
			_tri(st, p00, p10, p01, Y, n00, n10, n01, Color.WHITE, Color.WHITE, Color.WHITE, Vector2.ZERO, Vector2.ZERO, Vector2.ZERO)
			_tri(st, p10, p11, p01, Y, n10, n11, n01, Color.WHITE, Color.WHITE, Color.WHITE, Vector2.ZERO, Vector2.ZERO, Vector2.ZERO)
	var m := MeshInstance3D.new()
	m.name = "Terreno"
	m.mesh = st.commit()
	m.material_override = pintar(preload("res://mundo/vila/restinga.gdshader"))
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if not longe else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	pai.add_child(m)

func _rocha_camadas(p: Vector3, rx: float, rz: float, h: float, niveis: int, verde: bool, lados: int = 8) -> void:
	local(p, rng.randf() * TAU)
	var inclina := Vector3(rng.randf_range(-0.18, 0.18) * rx, 0.0, rng.randf_range(-0.18, 0.18) * rz)
	var fatores: Array[float] = []
	for i: int in range(lados):
		fatores.append(rng.randf_range(0.82, 1.18))
	var cores_lado: Array[String] = []
	for i: int in range(lados):
		cores_lado.append(str(sorte(ROCHA_CLARA)))
	var aneis: Array = []
	for s: int in range(niveis + 1):
		var t: float = float(s) / float(niveis)
		var afina: float = 1.08 - 0.30 * t * t - (0.14 if s == niveis else 0.0)
		var ressalto: float = 1.0 + (0.09 if s > 0 and s < niveis and s % 2 == 1 else -0.05)
		var anel_pts: Array = []
		for i: int in range(lados):
			var a: float = TAU * float(i) / float(lados)
			var rr: float = afina * ressalto * fatores[i]
			var vy: float = h * t + (0.0 if s == 0 else rng.randf_range(-0.08, 0.08) * (h / float(niveis)))
			if s == niveis:
				vy = maxf(vy, h * 0.88)
			anel_pts.append(Vector3(cos(a) * rx * rr, vy, sin(a) * rz * rr) + inclina * t)
		aneis.append(anel_pts)
	camada = 8
	for s: int in range(niveis):
		var baixo: Array = aneis[s]
		var alto: Array = aneis[s + 1]
		var y_mundo_med: float = p.y + h * (float(s) + 0.5) / float(niveis)
		var brilho: float = 0.72 if s % 2 == 1 and niveis >= 3 else 1.05
		for i: int in range(lados):
			var j: int = (i + 1) % lados
			var ang_m: float = TAU * (float(i) + 0.5) / float(lados)
			var guia := Vector3(cos(ang_m), 0.15, sin(ang_m)).normalized()
			var base_cor: String = str(sorte(ROCHA_MOLHADA)) if y_mundo_med < 0.75 else cores_lado[i]
			var tom := variar(base_cor, brilho)
			face([baixo[i], baixo[j], alto[i]], tom, guia)
			face([alto[i], baixo[j], alto[j]], variar(tom, 1.04), guia)
	var topo: Array = aneis[niveis]
	if verde:
		camada = 9
		face(topo, sorte(MATA_TOPO), Y)
	else:
		camada = 8
		var c_topo: String = str(sorte(ROCHA_MOLHADA)) if p.y + h < 0.85 else str(sorte(ROCHA_CLARA))
		face(topo, variar(c_topo, 1.08), Y)
	camada = -1
	volta()

func _construir_penhascos_e_lenho(pai: Node3D, longe: bool) -> void:
	# Penhascos costeiros em camadas facetadas ao redor da ilha (exceto enseada da praia).
	var passos_borda: int = 10 if longe else 32
	for i: int in range(passos_borda):
		var ang: float = TAU * float(i) / float(passos_borda) + rng.randf_range(-0.04, 0.04)
		var px: float = cos(ang) * 20.5
		var pz: float = sin(ang) * 14.8
		# Deixa livre a enseada de areia a sul e a frente do atracadouro.
		if pz > 7.5 and px > -10.0 and px < 8.5:
			continue
		if distancia_caminho(px, pz) < 2.6:
			continue
		var h_solo: float = relevo_ilha(px * 0.78, pz * 0.78)
		var alt: float = clampf(h_solo + rng.randf_range(1.6, 3.0), 3.4, 9.2)
		var rx: float = rng.randf_range(2.6, 4.4)
		var rz: float = rng.randf_range(2.2, 3.8)
		var niv: int = 1 if longe else 4
		_rocha_camadas(Vector3(px, -2.5, pz), rx, rz, alt, niv, alt > 5.0, 5 if longe else 8)

	# Esporao rochoso atras do farol atingindo 9,0 m.
	var cristas: Array = [
		[Vector3(-11.8, 3.2, -6.8), 3.6, 3.2, 5.8, true],
		[Vector3(-14.6, 1.8, -3.5), 3.3, 2.9, 6.2, true],
		[Vector3(-9.5, 4.2, -9.8), 3.2, 2.8, 4.6, true],
		[Vector3(-1.2, 3.4, -11.4), 3.5, 2.6, 4.4, true],
		[Vector3(12.2, 2.2, -7.8), 3.2, 2.8, 5.0, true],
		[Vector3(14.5, 0.8, 1.2), 3.4, 2.9, 5.1, true],
		[Vector3(-13.8, 1.4, 4.8), 3.1, 2.8, 4.5, true],
		[Vector3(-11.2, -1.2, 10.6), 2.8, 2.4, 3.4, false],
	]
	var max_cristas: int = 5 if longe else cristas.size()
	for ci: int in range(max_cristas):
		var q: Array = cristas[ci]
		_rocha_camadas(q[0] as Vector3, float(q[1]), float(q[2]), float(q[3]), 1 if longe else 4, bool(q[4]), 5 if longe else 8)

	# Pedras caidas na agua ao redor da ilha e junto a praia/atracadouro.
	var pedras_mar: Array = [
		[Vector3(-14.5, -1.8, 13.8), 2.1, 1.7, 3.2],
		[Vector3(-17.8, -1.9, 10.5), 1.6, 1.4, 2.6],
		[Vector3(-10.8, -1.4, 15.8), 1.4, 1.2, 2.1],
		[Vector3(0.8, -1.3, 15.2), 1.3, 1.1, 1.9],
		[Vector3(11.6, -1.7, 13.4), 2.2, 1.8, 3.4],
		[Vector3(14.8, -1.6, 9.8), 1.7, 1.5, 2.7],
		[Vector3(21.5, -2.0, -4.5), 2.4, 1.9, 3.8],
		[Vector3(17.5, -1.9, -13.2), 2.0, 1.7, 3.1],
		[Vector3(-2.5, -2.0, -17.5), 2.3, 1.8, 3.4],
		[Vector3(-18.2, -2.0, -12.4), 2.5, 2.0, 3.9],
		[Vector3(-22.8, -1.9, -1.2), 2.1, 1.7, 3.3],
		[Vector3(9.4, -1.2, 15.8), 1.1, 0.9, 1.8],
	]
	var max_pedras: int = 4 if longe else pedras_mar.size()
	for idx: int in range(max_pedras):
		var pm: Array = pedras_mar[idx]
		_rocha_camadas(pm[0] as Vector3, float(pm[1]), float(pm[2]), float(pm[3]), 1 if longe else 3, false, 5 if longe else 7)

	if not longe:
		# Lascas menores na margem da praia e encosta.
		for k: int in range(18):
			var ang: float = rng.randf() * TAU
			var dist: float = rng.randf_range(11.0, 20.5)
			var rx_p: float = cos(ang) * dist
			var rz_p: float = sin(ang) * dist * 0.76
			if distancia_caminho(rx_p, rz_p) < 2.2:
				continue
			if Vector2(rx_p - TORRE_POS.x, rz_p - TORRE_POS.z).length() < 4.5:
				continue
			if Vector2(rx_p - CASINHA_POS.x, rz_p - CASINHA_POS.z).length() < 4.0:
				continue
			var y_p: float = relevo_ilha(rx_p, rz_p)
			if y_p < -0.5 or y_p > 7.8:
				continue
			_rocha_camadas(Vector3(rx_p, y_p - 0.5, rz_p), rng.randf_range(0.55, 1.25), rng.randf_range(0.45, 1.1), rng.randf_range(0.8, 1.65), 2, false, 6)

		# Arvore seca no topo oeste, inclinada pelo vento do mar.
		_arvore_seca(Vector3(-11.8, relevo_ilha(-11.8, -1.4), -1.4))
		# Troncos e galhos lenhosos dos tres arbustos vergados pelo vento.
		for pos_arb: Vector3 in _posicoes_arbustos():
			_tronco_arbusto(pos_arb)

	juntar(pai, "Penhascos", 0, not longe)

static func _posicoes_arbustos() -> Array[Vector3]:
	return [
		Vector3(-9.6, relevo_ilha(-9.6, 2.2), 2.2),
		Vector3(10.6, relevo_ilha(10.6, -2.2), -2.2),
		Vector3(-8.8, relevo_ilha(-8.8, -8.2), -8.2),
	]

func _arvore_seca(base: Vector3) -> void:
	local(base)
	var casca: String = "7c7469"
	var casca_clara: String = "92897c"
	var casca_escura: String = "5f5850"
	camada = 2
	# Raizes agarradas na rocha.
	for i: int in range(5):
		var a: float = float(i) * TAU / 5.0 + 0.3
		var d := Vector3(cos(a), 0.0, sin(a))
		tubo(d * 0.16 + Y * 0.35, d * rng.randf_range(0.85, 1.35) - Y * 0.55, 0.14, casca_escura, 6, 0.04)
	# Tronco torto inclinado para leste-sudeste pelo vento.
	var t0 := Vector3(0.0, -0.45, 0.0)
	var t1 := Vector3(0.28, 1.15, 0.12)
	var t2 := Vector3(0.82, 2.35, 0.25)
	var t3 := Vector3(1.48, 3.25, 0.42)
	var t4 := Vector3(2.25, 3.72, 0.55)
	tubo(t0, t1, 0.34, casca_escura, 8, 0.27)
	tubo(t1, t2, 0.27, casca, 8, 0.21)
	tubo(t2, t3, 0.21, casca_clara, 7, 0.14)
	tubo(t3, t4, 0.14, casca_clara, 6, 0.05)
	# Galhos secos assimetricos varridos pelo vento.
	var galhos: Array = [
		[t1, t1 + Vector3(1.15, 0.85, -0.65), 0.13, 0.04],
		[t2, t2 + Vector3(1.55, 0.65, 0.72), 0.12, 0.035],
		[t2, t2 + Vector3(-0.75, 0.92, -0.58), 0.11, 0.035],
		[t3, t3 + Vector3(1.25, 0.48, -0.62), 0.09, 0.03],
		[t3, t3 + Vector3(0.45, 0.95, 0.78), 0.085, 0.025],
		[t4, t4 + Vector3(0.85, 0.18, 0.32), 0.05, 0.018],
	]
	for g: Array in galhos:
		var a_g: Vector3 = g[0] as Vector3
		var b_g: Vector3 = g[1] as Vector3
		var r_ini: float = float(g[2])
		var r_fim: float = float(g[3])
		var meio: Vector3 = a_g.lerp(b_g, 0.52) + Vector3(0.08, 0.22, -0.06)
		tubo(a_g, meio, r_ini, casca, 6, (r_ini + r_fim) * 0.5)
		tubo(meio, b_g, (r_ini + r_fim) * 0.5, casca_clara, 5, r_fim)
		# Sub-galho seco.
		var ponta: Vector3 = meio + (b_g - a_g).normalized() * 0.62 + Vector3(0.28, 0.34, 0.22)
		tubo(meio, ponta, r_fim * 1.4, casca_clara, 5, 0.016)
	camada = -1
	volta()

func _tronco_arbusto(base: Vector3) -> void:
	local(base)
	camada = 2
	for i: int in range(4):
		var a: float = float(i) * 1.55 + rng.randf_range(-0.2, 0.2)
		var p0 := Vector3(cos(a) * 0.14, -0.35, sin(a) * 0.14)
		var p1 := Vector3(0.42 + cos(a) * 0.25, 0.48, 0.18 + sin(a) * 0.22)
		var p2 := Vector3(1.05 + cos(a) * 0.35, 0.88 + rng.randf_range(-0.1, 0.18), 0.42 + sin(a) * 0.30)
		tubo(p0, p1, 0.075, P, 5, 0.052)
		tubo(p1, p2, 0.052, ESC, 5, 0.025)
	camada = -1
	volta()

func _construir_caminho_e_porto(pai: Node3D, longe: bool) -> void:
	_construir_atracadouro(longe)
	_construir_caminho_pedra(longe)
	if not longe:
		_construir_barco_virado(Vector3(-6.6, relevo_ilha(-6.6, 8.8), 8.8))
		_construir_caixotes()
	juntar(pai, "CaminhoEPorto", 0, not longe)

func _construir_atracadouro(longe: bool) -> void:
	# Cabeceira de pedra onde o atracadouro encontra a rocha (z = 8,2 .. 9,4).
	camada = 1
	caixa(Vector3(ATRACADOURO_X, ATRACADOURO_Y - 1.25, 8.65), Vector3(2.9, 2.5, 1.5), "8a7c6b", 0.0 if longe else 0.04)
	if not longe:
		for k: int in range(5):
			caixa(Vector3(ATRACADOURO_X - 1.1 + float(k) * 0.55, ATRACADOURO_Y - 0.04, 8.85), Vector3(0.52, 0.16, 0.62), sorte(ROCHA_CLARA), 0.02)
	camada = -1

	if longe:
		caixa(Vector3(ATRACADOURO_X, ATRACADOURO_Y - 0.05, 12.0), Vector3(ATRACADOURO_LARG, 0.14, 6.0), MADEIRA_VELHA[0])
		for zp_l: float in [10.0, 14.5]:
			for lado_l: int in [-1, 1]:
				tubo(Vector3(ATRACADOURO_X + float(lado_l) * 1.04, -3.0, zp_l), Vector3(ATRACADOURO_X + float(lado_l) * 1.04, ATRACADOURO_Y + 0.08, zp_l), 0.13, P, 5)
		tubo(Vector3(ATRACADOURO_X - 1.16, -3.0, 14.75), Vector3(ATRACADOURO_X - 1.48, ATRACADOURO_Y + 1.38, 15.05), 0.16, P, 5)
		tubo(Vector3(ATRACADOURO_X + 1.18, -3.0, 11.45), Vector3(ATRACADOURO_X + 1.46, ATRACADOURO_Y + 1.18, 11.22), 0.15, ESC, 5)
		return

	# Longarinas sob o deque (comprimento 6,0 m: z = 9,0 ate 15,0).
	for lado: int in [-1, 1]:
		caixa(Vector3(ATRACADOURO_X + float(lado) * 0.88, ATRACADOURO_Y - 0.19, 12.0), Vector3(0.18, 0.22, 6.2), ESC, 0.015)
	# Estacas na agua.
	for j: int in range(4):
		var zp: float = 9.3 + float(j) * 1.85
		for lado: int in [-1, 1]:
			var xp: float = ATRACADOURO_X + float(lado) * 1.04
			var topo_y: float = ATRACADOURO_Y + (0.14 if j < 3 else 0.06)
			tubo(Vector3(xp, -3.2, zp), Vector3(xp, topo_y, zp), 0.13, P, 8, 0.115)

	# Tabuas do atracadouro com 2 falhas (tabuas em falta / quebradas).
	var num_tabuas: int = 20
	var passo_z: float = 6.0 / float(num_tabuas)
	for i: int in range(num_tabuas):
		var zt: float = ATRACADOURO_Z0 + (float(i) + 0.5) * passo_z
		if i == 7:
			caixa(Vector3(ATRACADOURO_X - 0.78, ATRACADOURO_Y - 0.05, zt), Vector3(0.76, 0.09, passo_z - 0.03), sorte(MADEIRA_VELHA), 0.012)
			continue
		if i == 14:
			caixa(Vector3(ATRACADOURO_X + 0.82, ATRACADOURO_Y - 0.05, zt), Vector3(0.68, 0.09, passo_z - 0.03), sorte(MADEIRA_VELHA), 0.012)
			continue
		var larg_t: float = ATRACADOURO_LARG + rng.randf_range(-0.08, 0.08)
		var dy_t: float = rng.randf_range(-0.012, 0.012)
		var tilt_z: float = rng.randf_range(-0.025, 0.025)
		local(Vector3(ATRACADOURO_X + rng.randf_range(-0.04, 0.04), ATRACADOURO_Y - 0.05 + dy_t, zt), Basis(Z, tilt_z))
		caixa(O, Vector3(larg_t, 0.095, passo_z - 0.028), sorte(MADEIRA_VELHA), 0.014)
		volta()

	# Dois postes tortos de amarracao (um no fim a oeste, outro no meio a leste).
	var p1_base := Vector3(ATRACADOURO_X - 1.16, -3.2, 14.75)
	var p1_topo := Vector3(ATRACADOURO_X - 1.48, ATRACADOURO_Y + 1.38, 15.05)
	tubo(p1_base, p1_topo, 0.16, P, 9, 0.13)
	var p2_base := Vector3(ATRACADOURO_X + 1.18, -3.2, 11.45)
	var p2_topo := Vector3(ATRACADOURO_X + 1.46, ATRACADOURO_Y + 1.18, 11.22)
	tubo(p2_base, p2_topo, 0.15, ESC, 9, 0.12)
	# Cordas enroladas nos postes tortos e rede pendurada.
	corda(p1_topo - Vector3(-0.06, 0.34, 0.06), 0.155, 3)
	corda(p2_topo - Vector3(0.06, 0.28, -0.05), 0.145, 3)
	corda(Vector3(ATRACADOURO_X - 0.65, ATRACADOURO_Y + 0.04, 13.85), 0.24, 4)
	rede(Vector3(ATRACADOURO_X + 1.24, ATRACADOURO_Y + 0.72, 11.35), Vector3(ATRACADOURO_X + 1.12, ATRACADOURO_Y + 0.18, 13.8), 0.42, false)

func _construir_caminho_pedra(longe: bool) -> void:
	# Degraus de pedra ao longo dos segmentos P0..P6 (sempre >= 1,8 m de largura util).
	camada = 1
	var largura_degrau: float = 1.95
	for seg: int in range(6):
		var a: Vector3 = CAMINHO_PONTOS[seg]
		var b: Vector3 = CAMINHO_PONTOS[seg + 1]
		var dir_h := Vector3(b.x - a.x, 0.0, b.z - a.z)
		var comp: float = dir_h.length()
		if comp < 0.05:
			continue
		var frente := dir_h / comp
		var ang_y: float = atan2(frente.x, frente.z)
		var passos: int = 1 if longe else maxi(2, int(round(comp / 0.56)))
		var prof: float = maxf(0.18, comp / float(passos) - 0.016)
		for k: int in range(passos):
			var t: float = (float(k) + 0.5) / float(passos)
			var pos: Vector3 = a.lerp(b, t)
			local(pos, ang_y)
			if longe:
				caixa(Vector3(0.0, -0.10, 0.0), Vector3(largura_degrau, 0.20, prof), sorte(ROCHA_CLARA))
			else:
				# Tres lajes irregulares por degrau + mureta lateral baixa nas curvas.
				var pedras_larg: Array[float] = [0.64, 0.68, 0.64]
				var cur_x: float = -largura_degrau * 0.5
				for m_idx: int in range(3):
					var l_p: float = pedras_larg[m_idx] + rng.randf_range(-0.04, 0.04)
					var cx: float = cur_x + l_p * 0.5
					var esp_y: float = 0.26
					caixa(Vector3(cx, -esp_y * 0.5 + rng.randf_range(-0.012, 0.012), rng.randf_range(-0.02, 0.02)),
						Vector3(l_p - 0.025, esp_y, prof + rng.randf_range(-0.03, 0.04)),
						sorte(ROCHA_CLARA), 0.024)
					cur_x += l_p
				# Pedras de contencao nas bordas, fora da faixa livre de 1,4 m (em +/- 1,10 m).
				if k % 2 == 0:
					for lado: int in [-1, 1]:
						caixa(Vector3(float(lado) * 1.12, -0.14, 0.0),
							Vector3(0.28, 0.34, prof * 0.9),
							variar(sorte(ROCHA_CLARA), 0.86), 0.028)
			volta()
	camada = -1

func _casco_barco(t: float, k: float) -> Vector3:
	var u: float = t * 2.0 - 1.0
	var x: float = u * (1.28 + 0.52 * k) + 0.08 * k * k
	var z: float = (0.30 + 0.42 * sin(k * 1.50)) * (0.05 + 0.95 * pow(maxf(0.0, 1.0 - u * u), 0.68))
	var y: float = -0.30 + k * 0.86 + u * u * (0.24 + (0.10 if u > 0.0 else 0.0))
	return Vector3(x, y, z)

func _construir_barco_virado(pos: Vector3) -> void:
	# Barco pequeno virado sobre a areia alta, apoiado em dormentes de madeira.
	local(pos + Vector3(0.0, 0.52, 0.0), Basis(Y, 0.48) * Basis(Z, PI + 0.14) * Basis(X, 0.08))
	# Dois calcos sob as bordas do casco para apoiar firme na areia.
	caixa(Vector3(-0.75, 0.62, 0.0), Vector3(0.22, 0.22, 1.45), ESC, 0.02)
	caixa(Vector3(0.75, 0.62, 0.0), Vector3(0.22, 0.22, 1.45), ESC, 0.02)
	var n: int = 12
	fibra = 13
	var faixas_cor: Array[String] = ["4c3b36", "5f483b", "765944", "86674c", "5d7470", "6c5342"]
	for lado: int in [-1, 1]:
		local(O, Basis.from_scale(Vector3(1.0, 1.0, float(lado))))
		for i: int in range(n):
			var u: float = float(i) / float(n)
			var w: float = float(i + 1) / float(n)
			for j: int in range(6):
				var k0: float = float(j) / 6.0
				var k1: float = float(j + 1) / 6.0
				var a := _casco_barco(u, k0)
				var b := _casco_barco(w, k0)
				var c := _casco_barco(w, k1)
				var d := _casco_barco(u, k1)
				face([a, b, c, d], faixas_cor[j], Z)
				var e := -Z * 0.032
				face([a + e, b + e, c + e, d + e], P, -Z)
			tubo(_casco_barco(u, 1.0), _casco_barco(w, 1.0), 0.048, MEL, 5)
		volta()
	fibra = 2
	# Quilha proeminente voltada para cima.
	viga(_casco_barco(0.0, 0.0), _casco_barco(1.0, 0.0), 0.11, ESC, 0.14, 0.015)
	volta()
	# Dois remos apoiados junto ao barco virado.
	var r_y: float = relevo_ilha(pos.x + 1.1, pos.z + 0.9)
	remo(Vector3(pos.x + 0.4, pos.y + 0.18, pos.z + 0.9), Vector3(pos.x + 1.9, r_y + 0.12, pos.z + 1.5))
	remo(Vector3(pos.x + 0.2, pos.y + 0.16, pos.z + 1.15), Vector3(pos.x + 1.7, r_y + 0.10, pos.z + 1.75))

func _caixote(p: Vector3, tam: Vector3, ang: float) -> void:
	local(p + Y * (tam.y * 0.5), ang)
	caixa(O, tam, sorte(MADEIRA_VELHA), 0.016)
	var mx: float = tam.x * 0.5 + 0.018
	var my: float = tam.y * 0.5 - 0.04
	var mz: float = tam.z * 0.5 + 0.018
	for s: int in [-1, 1]:
		caixa(Vector3(0.0, float(s) * my, mz), Vector3(tam.x + 0.04, 0.07, 0.03), P, 0.008)
		caixa(Vector3(0.0, float(s) * my, -mz), Vector3(tam.x + 0.04, 0.07, 0.03), P, 0.008)
		caixa(Vector3(mx, float(s) * my, 0.0), Vector3(0.03, 0.07, tam.z + 0.04), P, 0.008)
		caixa(Vector3(-mx, float(s) * my, 0.0), Vector3(0.03, 0.07, tam.z + 0.04), P, 0.008)
	viga(Vector3(-tam.x * 0.44, -tam.y * 0.42, mz), Vector3(tam.x * 0.44, tam.y * 0.42, mz), 0.055, MEL, 0.03)
	volta()

## O sitio menos inclinado de um retangulo, para nada ficar no ar
func _canto_plano(de: Vector2, ate: Vector2) -> Vector3:
	var melhor := Vector3(de.x, relevo_ilha(de.x, de.y), de.y)
	var menor: float = 1e9
	for i: int in 9:
		for j: int in 9:
			var x: float = lerpf(de.x, ate.x, i / 8.0)
			var z: float = lerpf(de.y, ate.y, j / 8.0)
			var y: float = relevo_ilha(x, z)
			var alto: float = -1e9
			var baixo: float = 1e9
			for d: Vector2 in [Vector2(0.4, 0.4), Vector2(-1.1, 0.7), Vector2(0.4, 1.2), Vector2(-1.1, -0.4)]:
				var h: float = relevo_ilha(x + d.x, z + d.y)
				alto = maxf(alto, h)
				baixo = minf(baixo, h)
			var custo: float = alto - baixo + (5.0 if baixo < 0.45 else 0.0)
			if custo < menor:
				menor = custo
				melhor = Vector3(x, minf(y, baixo + 0.1), z)
	return melhor

func _construir_caixotes() -> void:
	# Grupo junto a cabeceira do atracadouro (fora da faixa do caminho).
	var p1 := _canto_plano(Vector2(0.4, 9.0), Vector2(3.9, 13.4)); p1.y -= 0.05
	_caixote(p1, Vector3(0.76, 0.66, 0.72), 0.24)
	_caixote(p1 + Vector3(-0.78, -0.06, 0.35), Vector3(0.64, 0.58, 0.64), -0.35)
	_caixote(p1 + Vector3(-0.08, 0.66, 0.04), Vector3(0.54, 0.48, 0.54), 0.62)
	cesto(Vector3(p1.x + 0.15, relevo_ilha(p1.x + 0.15, p1.z + 0.95) - 0.06, p1.z + 0.95), 0.32, 0.56)
	# Grupo junto a casinha do faroleiro.
	var p2 := Vector3(3.2, relevo_ilha(3.2, -5.0) - 0.05, -5.0)
	_caixote(p2, Vector3(0.72, 0.62, 0.68), -0.18)
	_caixote(p2 + Vector3(0.78, -0.04, -0.22), Vector3(0.62, 0.54, 0.60), 0.42)

func _anel_torre(y_loc: float, r: float, segs: int) -> Array[Vector3]:
	var pts: Array[Vector3] = []
	for i: int in range(segs):
		# Angulo com face centrada em +Z (sin=0, cos=1 no indice 0/meio).
		var a: float = TAU * (float(i) + 0.5) / float(segs)
		pts.append(Vector3(sin(a) * r, y_loc, cos(a) * r))
	return pts

func _construir_farol(pai: Node3D, porta_no: Node3D, longe: bool) -> void:
	local(TORRE_POS)
	var segs: int = 10 if longe else 16

	# 1. Fundacao de pedra embutida na rocha (h = -2,2 ate 1,0).
	camada = 1
	torno(O, [-2.2, 3.68, 0.0, 3.58, 0.92, 3.45, 1.00, 3.36], PEDRA_TORRE[1], segs)
	camada = -1

	# 2. Corpo conico principal com faixa ocre desbotada (h = 1,0 ate 12,6).
	# Em versao completa, abre vao real da porta no lado +Z entre h = 1,0 e h = 3,05.
	var faixas_torre: Array = [
		[1.0, 3.05, 3.36, 3.12, CAL_FAROL, true],
		[3.05, 6.2, 3.12, 2.75, CAL_FAROL, false],
		[6.2, 8.8, 2.75, 2.48, OCRE_FAROL, false],
		[8.8, 12.6, 2.48, 2.15, CAL_FAROL, false],
	]
	camada = 0
	for fx: Array in faixas_torre:
		var y0: float = float(fx[0])
		var y1: float = float(fx[1])
		var r0: float = float(fx[2])
		var r1: float = float(fx[3])
		var c_fx: String = str(fx[4])
		var abre_porta: bool = bool(fx[5]) and not longe
		var a0 := _anel_torre(y0, r0, segs)
		var a1 := _anel_torre(y1, r1, segs)
		for i: int in range(segs):
			var j: int = (i + 1) % segs
			# Face i = segs - 1 cruza diretamente o eixo +Z (porta!).
			if abre_porta and i == segs - 1:
				continue
			var ang_m: float = TAU * (float(i) + 1.0) / float(segs)
			var guia := Vector3(sin(ang_m), 0.05, cos(ang_m)).normalized()
			var tom := variar(c_fx, 0.97 + 0.05 * sin(float(i) * 1.7 + y0))
			face([a0[i], a0[j], a1[j], a1[i]], tom, guia)
	camada = -1

	# Interior oco da torre na base (visivel se a porta abrir).
	if not longe:
		var r_in: float = 2.45
		var in0 := _anel_torre(0.0, r_in, segs)
		var in1 := _anel_torre(4.8, r_in, segs)
		camada = 1
		for i: int in range(segs):
			var j: int = (i + 1) % segs
			var ang_m: float = TAU * (float(i) + 1.0) / float(segs)
			var guia_in := Vector3(-sin(ang_m), 0.0, -cos(ang_m)).normalized()
			face([in0[j], in0[i], in1[i], in1[j]], "5c554c", guia_in)
		face(in0, "655c50", Y)
		face(in1, "423c36", -Y)
		camada = -1

		# Aneis sutis de reboco delimitando a faixa ocre.
		camada = 1
		tubo(Y * 6.16, Y * 6.26, 2.77, CAL_SOMBRA, segs, 2.76)
		tubo(Y * 8.76, Y * 8.86, 2.50, OCRE_DESBOTADO, segs, 2.49)
		camada = -1

		# 3. Reboco caido a mostrar pedra (manchas 3D com blocos salientes, sem z-fighting).
		var manchas: Array = [
			[0.35, 2.2, 4, 3],
			[-0.55, 4.3, 5, 3],
			[1.85, 5.4, 4, 3],
			[-1.75, 7.3, 5, 4],
			[0.95, 9.8, 4, 3],
			[2.85, 3.2, 5, 3],
		]
		camada = 1
		for m_info: Array in manchas:
			var ang_c: float = float(m_info[0])
			var y_c: float = float(m_info[1])
			var cols_p: int = int(m_info[2])
			var rows_p: int = int(m_info[3])
			for ry: int in range(rows_p):
				var py: float = y_c + (float(ry) - float(rows_p) * 0.5) * 0.29
				var r_torre: float = lerpf(3.36, 2.15, clampf((py - 1.0) / 11.6, 0.0, 1.0))
				for rx_i: int in range(cols_p):
					if (rx_i == 0 or rx_i == cols_p - 1) and (ry == 0 or ry == rows_p - 1) and (rx_i + ry) % 2 == 0:
						continue
					var da: float = (float(rx_i) - float(cols_p - 1) * 0.5 + (0.28 if ry % 2 == 1 else 0.0)) * 0.145
					var a_b: float = ang_c + da
					var pos_b := Vector3(sin(a_b) * (r_torre + 0.03), py, cos(a_b) * (r_torre + 0.03))
					local(pos_b, a_b)
					caixa(O, Vector3(rng.randf_range(0.32, 0.44), rng.randf_range(0.22, 0.27), 0.09), sorte(PEDRA_TORRE), 0.018)
					volta()
		camada = -1

		# 4. Tres janelinhas em espiral ao longo da torre.
		var janelas: Array = [
			[0.92, 4.1],
			[-0.82, 7.45],
			[0.34, 10.65],
		]
		for jn: Array in janelas:
			var ang_j: float = float(jn[0])
			var y_j: float = float(jn[1])
			var r_j: float = lerpf(3.36, 2.15, clampf((y_j - 1.0) / 11.6, 0.0, 1.0))
			local(Vector3(sin(ang_j) * r_j, y_j, cos(ang_j) * r_j), ang_j)
			camada = 1
			caixa(Vector3(0.0, -0.46, 0.08), Vector3(0.84, 0.14, 0.30), PEDRA_TORRE[0], 0.02)
			caixa(Vector3(0.0, 0.48, 0.06), Vector3(0.82, 0.15, 0.26), PEDRA_TORRE[2], 0.02)
			for lado: int in [-1, 1]:
				caixa(Vector3(float(lado) * 0.36, 0.0, 0.05), Vector3(0.14, 0.86, 0.22), PEDRA_TORRE[1], 0.015)
			camada = -1
			caixa(Vector3(0.0, 0.0, 0.055), Vector3(0.56, 0.78, 0.06), "242a34")
			caixa(Vector3(0.0, 0.0, 0.095), Vector3(0.56, 0.055, 0.045), FERRO, 0.008)
			caixa(Vector3(0.0, 0.0, 0.095), Vector3(0.055, 0.78, 0.045), FERRO, 0.008)
			volta()

	# 5. Degraus externos (1,0 m de altura) e portal arqueado da porta no lado +Z.
	_construir_entrada_torre(longe)

	# 6. Cornija em balanco e varanda (h = 12,6 .. 13,44).
	camada = 1
	torno(O, [12.60, 2.15, 12.88, 2.48, 13.18, 2.86, 13.40, 2.90, 13.44, 2.82], PEDRA_TORRE[0], segs)
	# Piso da varanda 1 cm acima da borda do torno para evitar z-fighting caso torno tampe o topo.
	var deck_ring := _anel_torre(13.45, 2.78, segs)
	face(deck_ring, PEDRA_TORRE[1], Y)
	if not longe:
		# 16 misulas de pedra sob a varanda.
		for i: int in range(16):
			var a: float = TAU * float(i) / 16.0
			local(Vector3(sin(a) * 2.38, 12.78, cos(a) * 2.38), a)
			viga(Vector3(0.0, -0.34, -0.22), Vector3(0.0, 0.32, 0.36), 0.18, PEDRA_TORRE[2], 0.22, 0.02)
			volta()
	camada = -1

	# 7. Grade de ferro da varanda (h = 13,45 .. 14,48).
	camada = 5
	var n_grade: int = 8 if longe else 16
	for i: int in range(n_grade):
		var a: float = TAU * float(i) / float(n_grade)
		var d := Vector3(sin(a), 0.0, cos(a))
		tubo(d * 2.74 + Y * 13.45, d * 2.74 + Y * 14.48, 0.042, FERRO, 4 if longe else 6)
		if not longe:
			var a2: float = TAU * (float(i) + 0.5) / float(n_grade)
			var d2 := Vector3(sin(a2), 0.0, cos(a2))
			tubo(d2 * 2.74 + Y * 13.48, d2 * 2.74 + Y * 14.42, 0.024, FERRO, 5)
	var aneis_grade: Array = [14.46] if longe else [13.54, 13.98, 14.46]
	for h_an: float in aneis_grade:
		local(Y * h_an, Basis(X, PI * 0.5))
		argola(O, 2.74, 0.044 if h_an > 14.2 else 0.028, FERRO, 10 if longe else 20)
		volta()
	camada = -1

	# 8. Mureta octogonal e armacao da lanterna em 8 faces (h = 13,45 .. 16,08).
	camada = 1
	torno(O, [13.45, 1.86, 14.22, 1.82, 14.28, 1.88], PEDRA_TORRE[2], 8)
	camada = 5
	var n_mont: int = 4 if longe else 8
	for i: int in range(n_mont):
		var a: float = TAU * float(i) / float(n_mont) + PI / 8.0
		var d := Vector3(sin(a), 0.0, cos(a))
		tubo(d * 1.74 + Y * 14.24, d * 1.74 + Y * 16.08, 0.055, FERRO, 4 if longe else 6)
	var aneis_lanterna: Array = [16.06] if longe else [14.28, 15.16, 16.06]
	for h_l: float in aneis_lanterna:
		local(Y * h_l, Basis(X, PI * 0.5))
		argola(O, 1.74, 0.048, FERRO, 8)
		volta()
	if not longe:
		tubo(Y * 13.46, Y * 14.55, 0.58, FERRO, 8, 0.42)
	camada = -1

	# 9. Cupula de cobre esverdeado (h = 16,06 .. 17,55) com nervuras e catavento.
	camada = 5
	torno(O, [16.06, 1.98, 16.20, 1.94, 16.60, 1.66, 17.02, 1.18, 17.36, 0.58, 17.55, 0.14], COBRE[0], 8 if longe else 16)
	if not longe:
		# Nervuras radiais da cupula de cobre.
		for i: int in range(8):
			var a: float = TAU * float(i) / 8.0 + PI / 8.0
			var d := Vector3(sin(a), 0.0, cos(a))
			fio([d * 1.95 + Y * 16.18, d * 1.68 + Y * 16.60, d * 1.20 + Y * 17.02, d * 0.60 + Y * 17.36, d * 0.14 + Y * 17.56], 0.036, COBRE[3])
	# Catavento no topo (h = 17,52 .. 19,02).
	bola(Y * 17.64, Vector3(0.20, 0.20, 0.20), OURO, 5 if longe else 6)
	tubo(Y * 17.55, Y * 19.02, 0.036, FERRO, 4 if longe else 6, 0.022)
	if not longe:
		tubo(Vector3(-0.62, 18.28, 0.0), Vector3(0.62, 18.28, 0.0), 0.022, FERRO, 5)
		tubo(Vector3(0.0, 18.28, -0.62), Vector3(0.0, 18.28, 0.62), 0.022, FERRO, 5)
	local(Y * 18.68, 0.42)
	tubo(Vector3(-0.78, 0.0, 0.0), Vector3(0.72, 0.0, 0.0), 0.024, OURO, 4 if longe else 5)
	dupla([Vector3(0.45, 0.16, 0.0), Vector3(0.86, 0.0, 0.0), Vector3(0.45, -0.16, 0.0)], OURO)
	dupla([Vector3(-0.84, 0.24, 0.0), Vector3(-0.42, 0.08, 0.0), Vector3(-0.42, -0.08, 0.0), Vector3(-0.84, -0.24, 0.0)], COBRE[3])
	volta()
	camada = -1

	volta()
	juntar(pai, "Farol", 0, not longe)

	# 10. Folha arqueada de madeira da porta com ferragens, filha do corpo `porta`.
	if not longe and porta_no != null:
		_construir_folha_porta(porta_no)

func _construir_entrada_torre(longe: bool) -> void:
	# Degraus de pedra (5 degraus de 0,20 m cada, de z = 5,80 ate z = 4,05 em coords locais da torre).
	# Em coords globais: TORRE_POS.z = -4,2 -> z_local 4,05 = z_global -0,15; z_local 5,80 = z_global +1,60.
	camada = 1
	if longe:
		caixa(Vector3(0.0, 0.45, 4.55), Vector3(2.10, 1.00, 2.30), PEDRA_TORRE[1])
		camada = 2
		caixa(Vector3(0.0, 1.95, 3.44), Vector3(1.16, 1.92, 0.14), P)
		camada = -1
		return
	# Patamar diante da porta (h = 1,0 m, z_local = 3,32 .. 4,04).
	caixa(Vector3(0.0, 0.45, 3.68), Vector3(2.24, 1.10, 0.72), PEDRA_TORRE[1], 0.025)
	for i: int in range(5):
		var h_deg: float = 0.20 * float(i + 1)
		var z_deg: float = 5.62 - float(i) * 0.35
		caixa(Vector3(0.0, h_deg * 0.5 - 0.08, z_deg), Vector3(2.06, h_deg + 0.16, 0.345), sorte(PEDRA_TORRE), 0.02)
	# Muretas baixas laterais da escadinha (fora dos 1,4 m livres, em +/- 1,08 m).
	for lado: int in [-1, 1]:
		viga(Vector3(float(lado) * 1.12, 0.12, 5.75), Vector3(float(lado) * 1.12, 1.14, 3.85), 0.26, PEDRA_TORRE[2], 0.44, 0.02)

	# Moldura arqueada saliente de pedra da porta (h = 1,0 .. 3,15, z_local = 3,42).
	var z_porta: float = 3.42
	for lado: int in [-1, 1]:
		caixa(Vector3(float(lado) * 0.72, 1.82, z_porta), Vector3(0.28, 1.66, 0.54), PEDRA_TORRE[0], 0.02)
	arco(Vector3(0.0, 2.55, z_porta + 0.02), 0.60, 0.52, 0.62, 0.54, PEDRA_TORRE[0], true)
	# Aduelas do arco da porta.
	for k: int in range(9):
		var u0: float = PI * float(k) / 9.0
		var u1: float = PI * float(k + 1) / 9.0
		var um: float = (u0 + u1) * 0.5
		local(Vector3(cos(um) * 0.72, 2.55 + sin(um) * 0.62, z_porta + 0.26), Basis(Z, um - PI * 0.5))
		caixa(O, Vector3(0.20, 0.26, 0.14), sorte(PEDRA_TORRE), 0.015)
		volta()
	camada = -1

func _construir_folha_porta(porta_no: Node3D) -> void:
	# Construida no sistema local do no `porta`, centrado na abertura da porta.
	# Abertura: largura 1,18 m, base em y = -1,00 ate arco no topo y = +1,05.
	camada = 2
	for i: int in range(5):
		var tx: float = -0.46 + float(i) * 0.23
		var alt_b: float = 1.54 + 0.44 * sqrt(maxf(0.0, 1.0 - (tx / 0.62) * (tx / 0.62)))
		caixa(Vector3(tx, -1.0 + alt_b * 0.5, 0.0), Vector3(0.215, alt_b, 0.11), P if i % 2 == 0 else MEL, 0.012)
	# Ferragens: duas dobradicas em faixa horizontal de ferro, rebites e argola.
	camada = 5
	for hy: float in [-0.46, 0.34]:
		caixa(Vector3(-0.08, hy, 0.068), Vector3(0.96, 0.095, 0.032), FERRO, 0.008)
		for rx_r: int in range(4):
			bola(Vector3(-0.46 + float(rx_r) * 0.26, hy, 0.088), Vector3.ONE * 0.026, OURO, 5)
	argola(Vector3(0.36, -0.06, 0.10), 0.095, 0.022, FERRO, 8)
	bola(Vector3(0.36, 0.02, 0.075), Vector3.ONE * 0.042, FERRO, 6)
	camada = -1
	juntar(porta_no, "PortaFolha", 0, true)

func _construir_casinha_e_muro(pai: Node3D, longe: bool) -> void:
	# 1. Casinha do faroleiro com telhado meio caido.
	local(CASINHA_POS, CASINHA_ANG)
	var h_par: float = 2.65
	if longe:
		camada = 1
		caixa(Vector3(0.0, -0.95, 0.0), Vector3(5.65, 2.10, 4.45), PEDRA_TORRE[2])
		camada = -1
		caixa(Vector3(0.0, h_par * 0.5, 0.0), Vector3(5.50, h_par, 4.20), CAL_FAROL)
		caixa(Vector3(-1.75, 3.65, -1.25), Vector3(0.76, 2.20, 0.76), PEDRA_TORRE[1])
		var cume_l: float = h_par + 1.58
		for lado_zl: int in [-1, 1]:
			var szl: float = float(lado_zl)
			var b_l := Vector3(0.0, h_par - 0.14, szl * 2.52)
			var t_l := Vector3(0.0, cume_l, 0.0)
			var ang_xl: float = atan2(t_l.y - b_l.y, absf(b_l.z)) * (-szl)
			local(Vector3(-1.30, (b_l.y + t_l.y) * 0.5, (b_l.z + t_l.z) * 0.5), Basis(X, ang_xl))
			caixa(O, Vector3(3.38, 0.14, b_l.distance_to(t_l)), BARRO[0])
			volta()
		volta()
		camada = 1
		caixa(Vector3(0.85, relevo_ilha(0.85, -5.2) + 0.35, -5.2), Vector3(4.5, 1.1, 0.50), PEDRA_TORRE[1])
		camada = -1
		juntar(pai, "Casinha", 0, false)
		return

	# Fundacao de pedra funda na encosta (nunca flutua).
	camada = 1
	caixa(Vector3(0.0, -0.95, 0.0), Vector3(5.65, 2.10, 4.45), PEDRA_TORRE[2], 0.04)
	fundacao(Vector3(0.0, -0.35, 2.22), 5.6, 0.72, 2)
	fundacao(Vector3(0.0, -0.35, -2.22), 5.6, 0.72, 2)
	camada = -1
	# Parede oeste (intacta) e leste (meio arruinada), encaixadas entre frente e fundos (z = -1,79 .. +1,79).
	caixa(Vector3(-2.60, h_par * 0.5, 0.0), Vector3(0.34, h_par, 3.58), CAL_FAROL)
	caixa(Vector3(0.0, h_par * 0.5, -1.96), Vector3(5.54, h_par, 0.34), CAL_FAROL)
	# Frente com vao limpo da porta (-1,70 .. -0,70, altura 2,00) e janela (+0,95).
	caixa(Vector3(-2.235, h_par * 0.5, 1.96), Vector3(1.07, h_par, 0.34), CAL_FAROL)
	caixa(Vector3(1.035, h_par * 0.5, 1.96), Vector3(3.47, h_par, 0.34), CAL_FAROL)
	caixa(Vector3(-1.20, 2.325, 1.96), Vector3(1.00, 0.65, 0.34), CAL_FAROL)
	# Parede leste mais baixa/quebrada onde o telhado cedeu.
	caixa(Vector3(2.60, 1.05, 0.0), Vector3(0.34, 2.10, 3.58), CAL_SOMBRA)
	caixa(Vector3(2.60, 2.34, -0.78), Vector3(0.34, 0.48, 2.02), PEDRA_TORRE[1])
	# Piso interior escuro.
	caixa(Vector3(0.0, 0.06, 0.0), Vector3(4.84, 0.14, 3.56), "483e36")

	# Empena oeste (intacta).
	dupla([Vector3(-2.60, h_par, -2.10), Vector3(-2.60, h_par, 2.10), Vector3(-2.60, h_par + 1.55, 0.0)], CAL_FAROL)
	# Cunhais de pedra.
	if not longe:
		camada = 1
		for sx: int in [-1, 1]:
			for sz: int in [-1, 1]:
				for fi: int in range(6):
					if sx == 1 and fi >= 5:
						continue
					caixa(Vector3(float(sx) * 2.74, 0.25 + float(fi) * 0.42, float(sz) * 2.08),
						Vector3(0.34 if fi % 2 == 0 else 0.24, 0.36, 0.24 if fi % 2 == 0 else 0.34),
						sorte(PEDRA_TORRE), 0.018)
		camada = -1

	# Porta de madeira e janelas com venezianas (uma torta!).
	caixa(Vector3(-1.20, 1.00, 1.92), Vector3(0.98, 1.98, 0.10), P, 0.012)
	caixa(Vector3(-1.20, 2.04, 2.14), Vector3(1.26, 0.16, 0.16), MEL, 0.014)
	# Janela frontal com veneziana azul desbotada.
	caixa(Vector3(0.95, 1.48, 2.08), Vector3(0.92, 1.04, 0.10), "272d36")
	caixa(Vector3(0.95, 0.92, 2.14), Vector3(1.12, 0.12, 0.22), PEDRA_TORRE[0], 0.015)
	if not longe:
		caixa(Vector3(0.36, 1.48, 2.15), Vector3(0.28, 0.98, 0.06), AZ, 0.01)
		local(Vector3(1.56, 1.44, 2.17), Basis(Z, -0.22))
		caixa(O, Vector3(0.28, 0.98, 0.06), AZ, 0.01)
		volta()

	# Chamine de pedra no canto noroeste.
	camada = 1
	caixa(Vector3(-1.75, 3.65, -1.25), Vector3(0.76, 2.20, 0.76), PEDRA_TORRE[1], 0.025)
	caixa(Vector3(-1.75, 4.78, -1.25), Vector3(0.92, 0.18, 0.92), BARRO[1], 0.02)
	camada = -1

	# TELHADO MEIO CAIDO:
	# Metade oeste (-2,95 .. +0,35): telhado inteiro com caibros e telhas de barro.
	var cume_y: float = h_par + 1.58
	viga(Vector3(-2.95, cume_y, 0.0), Vector3(0.45, cume_y, 0.0), 0.18, ESC, 0.18, 0.014)
	# Cumeeira quebrada caida para o lado leste!
	viga(Vector3(0.45, cume_y, 0.0), Vector3(2.45, h_par + 0.18, 0.35), 0.16, ESC, 0.16, 0.012)
	for lado_z: int in [-1, 1]:
		var s_z: float = float(lado_z)
		var beiral := Vector3(0.0, h_par - 0.14, s_z * 2.52)
		var topo_c := Vector3(0.0, cume_y, 0.0)
		var meio_ab := (beiral + topo_c) * 0.5
		var comp_ab: float = beiral.distance_to(topo_c)
		var ang_x: float = atan2(topo_c.y - beiral.y, absf(beiral.z)) * (-s_z)
		# Prancha de base da metade intacta.
		local(Vector3(-1.30, meio_ab.y - 0.04, meio_ab.z), Basis(X, ang_x))
		caixa(O, Vector3(3.38, 0.12, comp_ab), "9b4628" if longe else ESC, 0.014)
		volta()
		if not longe:
			# Telhas na metade intacta (x = -2,85 .. +0,25).
			for t_i: int in range(11):
				var tx: float = -2.85 + float(t_i) * 0.31
				if t_i >= 9 and lado_z == 1:
					continue
				telha(Vector3(tx, beiral.y + 0.08, beiral.z), Vector3(tx, topo_c.y + 0.06, s_z * 0.08), 0.155, sorte(BARRO), 4)
			# Caibros quebrados / tortos na metade leste desabada!
			for c_i: int in range(4):
				var cx: float = 0.65 + float(c_i) * 0.55
				var queda: float = float(c_i + 1) * 0.34
				viga(Vector3(cx, cume_y - queda, 0.05 * s_z), Vector3(cx + 0.18, h_par - 0.35 - queda * 0.45, s_z * 2.15), 0.11, P, 0.12, 0.01)
	if not longe:
		cumeeira(Vector3(-2.95, cume_y + 0.10, 0.0), Vector3(0.28, cume_y + 0.08, 0.0), 0.14)
		# Entulho de telhas e madeira caidas apoiadas sobre o piso interno do lado leste.
		for d_i: int in range(12):
			var dx: float = rng.randf_range(0.45, 2.20)
			var dz: float = rng.randf_range(-1.55, 1.55)
			local(Vector3(dx, 0.16, dz), rng.randf() * TAU)
			caixa(O, Vector3(rng.randf_range(0.22, 0.42), 0.08, rng.randf_range(0.18, 0.32)), sorte(BARRO), 0.012)
			volta()
		viga(Vector3(1.1, 0.20, -1.2), Vector3(2.3, 0.88, 0.9), 0.13, P, 0.13)
	volta()

	# 2. Muro baixo de pedra entre a casinha e o patamar do farol (com abrigo para as flores!).
	var nos_muro: Array[Vector2] = [
		Vector2(3.1, -5.6),
		Vector2(1.5, -5.2),
		Vector2(-0.1, -5.0),
		Vector2(-1.4, -5.6),
	]
	camada = 1
	for s_m: int in range(nos_muro.size() - 1):
		var a2: Vector2 = nos_muro[s_m]
		var b2: Vector2 = nos_muro[s_m + 1]
		var comp_m: float = a2.distance_to(b2)
		var passos_m: int = 3 if longe else maxi(3, int(round(comp_m / 0.55)))
		var ang_m: float = atan2(b2.x - a2.x, b2.y - a2.y)
		for k: int in range(passos_m):
			var t: float = (float(k) + 0.5) / float(passos_m)
			var p2: Vector2 = a2.lerp(b2, t)
			var ym: float = relevo_ilha(p2.x, p2.y)
			# Pequena brecha rustica no meio do muro.
			var alt_m: float = 0.55 if (s_m == 1 and k == 1) else rng.randf_range(0.82, 1.02)
			local(Vector3(p2.x, ym + alt_m * 0.5 - 0.18, p2.y), ang_m)
			var bloco_comp: float = maxf(0.18, comp_m / float(passos_m) - 0.018)
			caixa(O, Vector3(0.48, alt_m + 0.36, bloco_comp), sorte(PEDRA_TORRE), 0.026)
			if not longe:
				caixa(Vector3(0.0, alt_m * 0.5 + 0.23, 0.0), Vector3(0.56, 0.12, bloco_comp - 0.02), sorte(ROCHA_CLARA), 0.02)
			volta()
	camada = -1
	if not longe:
		# Rede velha estendida sobre o trecho leste do muro baixo.
		var r_a := Vector3(2.9, relevo_ilha(2.9, -5.5) + 0.88, -5.5)
		var r_b := Vector3(1.1, relevo_ilha(1.1, -5.1) + 0.84, -5.1)
		rede(r_a, r_b, 0.52, false)

	juntar(pai, "Casinha", 0, not longe)

func _add_folha(st: SurfaceTool, base: Vector3, dir_h: Vector3, alt: float, larg: float, cor_base: Color, cor_ponta: Color) -> void:
	var d_len: float = dir_h.length()
	var dir_n: Vector3 = dir_h / maxf(d_len, 0.001)
	var lat: Vector3 = dir_n.cross(Y)
	if lat.length_squared() < 1e-4:
		lat = X
	else:
		lat = lat.normalized()
	var lado := lat * larg
	var meio := base + dir_h * 0.38 + Y * (alt * 0.70 + d_len * 0.12)
	var ponta := base + dir_h + Y * alt
	var pts: Array[Vector3] = [base - lado * 0.65, base + lado * 0.65, meio - lado, meio + lado, ponta]
	var fs: Array[float] = [0.0, 0.0, 0.58, 0.58, 1.0]
	var us: Array[float] = [-1.0, 1.0, -1.0, 1.0, 0.0]
	var idx_tris: Array[int] = [0, 1, 2, 2, 1, 3, 2, 3, 4]
	for t_k: int in range(0, idx_tris.size(), 3):
		var i0: int = idx_tris[t_k]
		var i1: int = idx_tris[t_k + 1]
		var i2: int = idx_tris[t_k + 2]
		var c0 := cor_base.lerp(cor_ponta, fs[i0]); c0.a = fs[i0] * fs[i0]
		var c1 := cor_base.lerp(cor_ponta, fs[i1]); c1.a = fs[i1] * fs[i1]
		var c2 := cor_base.lerp(cor_ponta, fs[i2]); c2.a = fs[i2] * fs[i2]
		var n0 := (Y + dir_n * 0.9 + lat * (0.2 if i0 % 2 == 1 else -0.2)).normalized()
		var n1 := (Y + dir_n * 0.9 + lat * (0.2 if i1 % 2 == 1 else -0.2)).normalized()
		var n2 := (Y + dir_n * 0.9 + lat * (0.2 if i2 % 2 == 1 else -0.2)).normalized()
		_tri(st, pts[i0], pts[i1], pts[i2], n0, n0, n1, n2, c0, c1, c2,
			Vector2(us[i0], fs[i0]), Vector2(us[i1], fs[i1]), Vector2(us[i2], fs[i2]))

func _construir_folhagem(pai: Node3D) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var verde_esc := Color("2e4a22").srgb_to_linear()
	var verde_sol := Color("9bb843").srgb_to_linear()
	var verde_oliva := Color("6f8a36").srgb_to_linear()

	# 1. Relva alta espalhada no topo e encostas verdes (respeitando caminho, torre, casinha e praia).
	var tufos_colocados: int = 0
	for _tent: int in range(420):
		if tufos_colocados >= 170:
			break
		var gx: float = rng.randf_range(-17.5, 16.5)
		var gz: float = rng.randf_range(-13.0, 9.5)
		var gy: float = relevo_ilha(gx, gz)
		if gy < 2.2 or normal_ilha(gx, gz).y < 0.72:
			continue
		if distancia_caminho(gx, gz) < 1.75:
			continue
		if Vector2(gx - TORRE_POS.x, gz - TORRE_POS.z).length() < 4.2:
			continue
		if Vector2(gx - CASINHA_POS.x, gz - CASINHA_POS.z).length() < 3.6:
			continue
		tufos_colocados += 1
		var laminas: int = rng.randi_range(5, 7)
		var base_t := Vector3(gx, gy - 0.06, gz)
		var k_alt: float = rng.randf_range(0.45, 0.92)
		for l_i: int in range(laminas):
			var a: float = float(l_i) * 2.399 + rng.randf_range(-0.3, 0.3)
			# Leve inclinacao para leste-sudeste acompanhando o vento do mar.
			var d := Vector3(cos(a) * 0.24 + 0.14, 0.0, sin(a) * 0.24 + 0.05) * k_alt
			var cor_p := verde_sol if l_i % 2 == 0 else verde_oliva
			_add_folha(st, base_t + Vector3(cos(a), 0.0, sin(a)) * 0.09, d, k_alt * rng.randf_range(0.75, 1.15), rng.randf_range(0.045, 0.072), verde_esc, cor_p)

	# 2. Copas dos tres arbustos vergados pelo vento.
	var arb_base := Color("244625").srgb_to_linear()
	var arb_topo := Color("769b3a").srgb_to_linear()
	for pos_arb: Vector3 in _posicoes_arbustos():
		for m_i: int in range(42):
			var u: float = rng.randf()
			var ang: float = rng.randf() * TAU
			var centro := pos_arb + Vector3(0.45 + u * 0.95 + cos(ang) * 0.42, 0.45 + u * 0.55 + rng.randf_range(-0.12, 0.22), 0.20 + u * 0.38 + sin(ang) * 0.42)
			var dir_v := Vector3(0.38 + cos(ang) * 0.18, 0.0, 0.16 + sin(ang) * 0.18)
			_add_folha(st, centro, dir_v, rng.randf_range(0.18, 0.36), rng.randf_range(0.11, 0.18), arb_base, arb_topo)

	# 3. Flores pequenas no abrigo do muro baixo (lado sul do muro, protegidas do vento norte).
	var cores_flor: Array[Color] = [
		Color("f2cf57").srgb_to_linear(),
		Color("e87a64").srgb_to_linear(),
		Color("f7efe0").srgb_to_linear(),
		Color("d69ce6").srgb_to_linear(),
	]
	var nos_abrigo: Array[Vector2] = [
		Vector2(2.7, -5.05), Vector2(1.9, -4.85), Vector2(1.1, -4.65),
		Vector2(0.3, -4.58), Vector2(-0.5, -4.75), Vector2(-1.2, -5.15),
	]
	for p_ab: Vector2 in nos_abrigo:
		for f_i: int in range(8):
			var fx: float = p_ab.x + rng.randf_range(-0.42, 0.42)
			var fz: float = p_ab.y + rng.randf_range(-0.22, 0.36)
			var fy: float = relevo_ilha(fx, fz) - 0.03
			var p_f := Vector3(fx, fy, fz)
			var cor_pet: Color = cores_flor[rng.randi_range(0, cores_flor.size() - 1)]
			# Haste verde curta + 3 petalas pequenas.
			for k_l: int in range(2):
				var al: float = float(k_l) * 3.1 + rng.randf()
				_add_folha(st, p_f, Vector3(cos(al), 0.0, sin(al)) * 0.10, 0.20, 0.032, verde_esc, verde_sol)
			var h_flor: float = rng.randf_range(0.22, 0.36)
			for pet: int in range(3):
				var ap: float = float(pet) * TAU / 3.0 + rng.randf() * 0.5
				var dp := Vector3(cos(ap), 0.0, sin(ap)) * 0.085
				_add_folha(st, p_f + Y * (h_flor * 0.55), dp, h_flor * 0.45, 0.052, cor_pet * 0.72, cor_pet)

	var mat_folha := ShaderMaterial.new()
	mat_folha.shader = preload("res://mundo/vila/folhas_vila.gdshader")
	var m_folha := MeshInstance3D.new()
	m_folha.name = "Folhagem"
	m_folha.mesh = st.commit()
	m_folha.material_override = mat_folha
	m_folha.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	pai.add_child(m_folha)

func _construir_vidro_lanterna(pai: Node3D, longe: bool) -> MeshInstance3D:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var y0: float = TORRE_POS.y + 14.26
	var y1: float = TORRE_POS.y + 16.06
	var r: float = 1.70
	var cx: float = TORRE_POS.x
	var cz: float = TORRE_POS.z
	for i: int in range(8):
		var a0: float = TAU * float(i) / 8.0 + PI / 8.0
		var a1: float = TAU * float(i + 1) / 8.0 + PI / 8.0
		var am: float = (a0 + a1) * 0.5
		var n_out := Vector3(sin(am), 0.0, cos(am)).normalized()
		var p0 := Vector3(cx + sin(a0) * r, y0, cz + cos(a0) * r)
		var p1 := Vector3(cx + sin(a1) * r, y0, cz + cos(a1) * r)
		var p2 := Vector3(cx + sin(a1) * r, y1, cz + cos(a1) * r)
		var p3 := Vector3(cx + sin(a0) * r, y1, cz + cos(a0) * r)
		_tri(st, p0, p1, p2, n_out, n_out, n_out, n_out, Color.WHITE, Color.WHITE, Color.WHITE, Vector2(0, 0), Vector2(1, 0), Vector2(1, 1))
		_tri(st, p0, p2, p3, n_out, n_out, n_out, n_out, Color.WHITE, Color.WHITE, Color.WHITE, Vector2(0, 0), Vector2(1, 1), Vector2(0, 1))
	var mat_vidro := StandardMaterial3D.new()
	mat_vidro.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat_vidro.cull_mode = BaseMaterial3D.CULL_DISABLED
	mat_vidro.albedo_color = Color(0.76, 0.89, 0.92, 0.34)
	mat_vidro.roughness = 0.14
	mat_vidro.metallic = 0.08
	mat_vidro.emission_enabled = true
	mat_vidro.emission = Color("ffd27d")
	mat_vidro.emission_energy_multiplier = 0.45 if not longe else 0.75
	var m := MeshInstance3D.new()
	m.name = "VidroFarol"
	m.mesh = st.commit()
	m.material_override = mat_vidro
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	pai.add_child(m)
	return m
