extends "res://mundo/vila/pintor.gd"
## Construtor geometrico do barco abandonado de 9 m, encalhado e adernado 14 graus.

const ADERNAMENTO := 0.2443461  # 14 graus em radianos (pende para boreste +Z)
const CASCO_Y := 0.48
const CONVES_Y := 0.62

const TABUAS_CASCO := ["3e2524", "553124", "6b3d28", "7e4a2d", "8e5735", "6b3b24"]
const TABUAS_CONVES := ["8b6545", "7b573b", "9a714d", "6e4e37"]
const ACO_ARMA := "cfd8e2"
const ACO_BORDA := "e2ebf2"
const CHAPA_MARCA := "ecd8a8"

static func transform_casco() -> Transform3D:
	return Transform3D(Basis(Vector3.RIGHT, ADERNAMENTO), Vector3(0.0, CASCO_Y, 0.0))

static func casco_ponto(t: float, k: float) -> Vector3:
	# Embarcacao de 9 m ao longo de X (proa em +X, popa em -X).
	var u: float = t * 2.0 - 1.0
	var x: float = u * (3.75 + 0.75 * k) + 0.12 * k * k
	var z: float = (0.58 + 1.04 * sin(k * 1.48)) * (0.06 + 0.94 * pow(maxf(0.0, 1.0 - u * u), 0.62))
	var curva_quilha: float = (0.20 + 0.18 * k) * u * u + (0.14 * k if u > 0.0 else 0.0) * u * u
	var y: float = -0.68 + k * 1.90 + curva_quilha
	return Vector3(x, y, z)

static func meia_boca_conves(x: float) -> float:
	var u: float = clampf(x / 4.15, -0.96, 0.96)
	return (0.58 + 1.04 * sin(0.68 * 1.48)) * (0.06 + 0.94 * pow(maxf(0.0, 1.0 - u * u), 0.62)) - 0.10

static func mastro_caido_extremos_mundo() -> Array:
	var t_c := transform_casco()
	var a_loc := Vector3(0.45, 2.55, 0.08)
	var b_loc := Vector3(2.35, 0.46, 3.50)
	return [t_c * a_loc, t_c * b_loc]

static func _tri(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3, n_guia: Vector3,
		na: Vector3, nb: Vector3, nc: Vector3,
		uva: Vector2, uvb: Vector2, uvc: Vector2) -> void:
	if (b - a).cross(c - a).length_squared() < 1e-10:
		return
	var invertido: bool = (c - a).cross(b - a).dot(n_guia) < 0.0
	if invertido:
		st.set_normal(na); st.set_uv(uva); st.add_vertex(a)
		st.set_normal(nc); st.set_uv(uvc); st.add_vertex(c)
		st.set_normal(nb); st.set_uv(uvb); st.add_vertex(b)
	else:
		st.set_normal(na); st.set_uv(uva); st.add_vertex(a)
		st.set_normal(nb); st.set_uv(uvb); st.add_vertex(b)
		st.set_normal(nc); st.set_uv(uvc); st.add_vertex(c)

func montar(pai: Node3D, casco_pivo: Node3D) -> Dictionary:
	rng.seed = 5813
	var refs: Dictionary = {}
	_construir_casco_e_conves(casco_pivo)
	_construir_acessorios(pai, casco_pivo)
	refs["brasao_pos"] = _construir_vela_rasgada(pai)
	_construir_manchas(casco_pivo)
	return refs

func _construir_casco_e_conves(casco_pivo: Node3D) -> void:
	# 1. Costado curvo em tabuas (9 m de comprimento) + amurada interna + cavernas.
	var n_seg: int = 20
	fibra = 13
	for lado: int in [-1, 1]:
		local(O, Basis.from_scale(Vector3(1.0, 1.0, float(lado))))
		for i: int in range(n_seg):
			var u: float = float(i) / float(n_seg)
			var w: float = float(i + 1) / float(n_seg)
			var x_med: float = lerpf(-4.2, 4.2, (u + w) * 0.5)
			var eh_vao_subida: bool = (lado == 1 and x_med > 1.65 and x_med < 2.65)
			for j: int in range(6):
				# No vao de subida da escada de corda (boreste), rebaixa a fiada superior da amurada.
				if eh_vao_subida and j == 5:
					continue
				var k0: float = float(j) / 6.0
				var k1: float = float(j + 1) / 6.0
				var a := casco_ponto(u, k0)
				var b := casco_ponto(w, k0)
				var c := casco_ponto(w, k1)
				var d := casco_ponto(u, k1)
				var cor_t: String = TABUAS_CASCO[j]
				face([a, b, c, d], cor_t, Z)
				var esp := -Z * 0.07
				face([a + esp, b + esp, c + esp, d + esp], P, -Z)
			if not eh_vao_subida:
				var ini := casco_ponto(u, 1.0)
				var fim := casco_ponto(w, 1.0)
				tubo(ini, fim, 0.085, MEL, 6)
				tubo(ini - Y * 0.09, fim - Y * 0.09, 0.052, ESC, 5)
			if i % 2 == 1 and i > 1 and i < n_seg - 1:
				var k_top: float = 0.84 if eh_vao_subida else 0.98
				viga(casco_ponto(u, 0.50) - Z * 0.09, casco_ponto(u, k_top) - Z * 0.09, 0.09, ESC, 0.09)
		volta()
	fibra = 2

	# Roda de proa e cadaste de popa + quilha macica.
	for ext: int in [0, 1]:
		viga(casco_ponto(float(ext), 0.04), casco_ponto(float(ext), 1.0) + Y * 0.16, 0.20, P, 0.24, 0.025)
	viga(casco_ponto(0.05, 0.0), casco_ponto(0.95, 0.0), 0.22, ESC, 0.22, 0.02)
	# Toco de gurupes partido na proa.
	tubo(Vector3(4.10, 1.48, 0.0), Vector3(5.15, 1.88, 0.0), 0.11, P, 7, 0.075)

	# 2. Conves percorrivel em tabuas longitudinais (topo em CONVES_Y = 0,62).
	var faixas_z: int = 12
	var passo_z: float = 2.84 / float(faixas_z)
	for j: int in range(faixas_z):
		var zc: float = -1.42 + (float(j) + 0.5) * passo_z
		var x_lim: float = 3.72 * sqrt(maxf(0.08, 1.0 - (zc / 1.56) * (zc / 1.56)))
		if x_lim < 0.6:
			continue
		caixa(Vector3(0.0, CONVES_Y - 0.055, zc), Vector3(x_lim * 2.0, 0.11, passo_z - 0.018), sorte(TABUAS_CONVES), 0.010)
	# Espelho/degrau de popa.
	caixa(Vector3(-3.35, CONVES_Y + 0.16, 0.0), Vector3(1.15, 0.34, 2.05), P, 0.016)

	# 3. Golpes na madeira (entalhes escuros e lascas na amurada, conves e toco do mastro).
	_golpe_madeira(Vector3(0.15, 1.24, 1.56), 0.34, 0.28)
	_golpe_madeira(Vector3(-1.35, 1.26, 1.42), 0.28, -0.35)
	_golpe_madeira(Vector3(-0.65, 1.25, -1.52), 0.32, 0.42)
	_golpe_madeira(Vector3(1.10, CONVES_Y + 0.008, 0.35), 0.42, 0.55)
	_golpe_madeira(Vector3(-0.95, CONVES_Y + 0.008, -0.45), 0.36, -0.24)

	# 4. Mastro partido: toco lascado no conves + parte superior caida sobre a amurada ate a areia.
	var base_m := Vector3(0.45, CONVES_Y, 0.0)
	var quebra_m := Vector3(0.42, 2.42, 0.02)
	tubo(base_m, quebra_m, 0.16, P, 10, 0.145)
	# Aro de ferro na enora do mastro.
	camada = 5
	tubo(base_m, base_m + Y * 0.16, 0.22, FERRO, 10)
	camada = -1
	# Lascas pontudas no ponto de quebra do mastro.
	for s_i: int in range(5):
		var a: float = TAU * float(s_i) / 5.0 + 0.3
		var d := Vector3(cos(a) * 0.09, 0.0, sin(a) * 0.09)
		tubo(quebra_m + d - Y * 0.15, quebra_m + d * 0.7 + Y * rng.randf_range(0.18, 0.46), 0.048, MEL, 5, 0.012)
	# Golpe fundo no toco do mastro.
	local(Vector3(0.56, 1.55, 0.09), 0.65)
	caixa(O, Vector3(0.14, 0.06, 0.12), "261614")
	volta()

	# Parte superior do mastro partida e tombada sobre a amurada de boreste ate a areia.
	var m_a := Vector3(0.45, 2.55, 0.08)
	var m_b := Vector3(2.35, 0.46, 3.50)
	tubo(m_a, m_b, 0.135, P, 10, 0.095)
	# Lascas na ponta quebrada do mastro caido.
	var dir_m := (m_a - m_b).normalized()
	for s_i: int in range(4):
		var off := Vector3(rng.randf_range(-0.07, 0.07), rng.randf_range(-0.07, 0.07), rng.randf_range(-0.07, 0.07))
		tubo(m_a + off, m_a + off + dir_m * rng.randf_range(0.24, 0.48), 0.04, MEL, 5, 0.012)
	# Cesto/cruzeta de gavia quebrada presa no mastro tombado.
	var gavia: Vector3 = m_a.lerp(m_b, 0.66)
	local(gavia, Basis(Y, 0.5) * Basis(X, 0.85))
	caixa(O, Vector3(0.85, 0.08, 0.48), ESC, 0.012)
	volta()

	juntar(casco_pivo, "CascoEConves", 0, true)

func _golpe_madeira(p: Vector3, comp: float, ang: float) -> void:
	local(p, ang)
	caixa(O, Vector3(comp, 0.032, 0.052), "2b1815")
	caixa(Vector3(0.0, 0.016, 0.038), Vector3(comp * 0.72, 0.018, 0.020), MEL)
	volta()

func _construir_acessorios(pai: Node3D, casco_pivo: Node3D) -> void:
	var t_c := transform_casco()
	# 1. Arca aberta no conves com 3 armas de ferreiro (espada curta, machado, faca) + chapinha lisa.
	_construir_arca_e_armas(casco_pivo, Vector3(-1.65, CONVES_Y, -0.22), 0.34)

	# 2. Dois barris tombados no conves (assentados firmes nas tabuas).
	local(Vector3(-3.05, CONVES_Y + 0.36, 0.52), Basis(Y, 0.65) * Basis(Z, PI * 0.5))
	barril(Vector3(0.0, -0.47, 0.0), 0.96)
	volta()
	local(Vector3(2.45, CONVES_Y + 0.36, -0.42), Basis(Y, -0.45) * Basis(Z, PI * 0.5))
	barril(Vector3(0.0, -0.47, 0.0), 0.92)
	volta()

	# 3. Cordas soltas e rolos sobre o conves (corda() empilha para baixo a partir de p.y).
	corda(Vector3(2.95, CONVES_Y + 0.20, 0.25), 0.30, 5)
	corda(Vector3(-0.35, CONVES_Y + 0.16, -0.95), 0.24, 4)
	# Cabos soltos caidos do mastro sobre o conves e amurada.
	camada = 6
	fio([Vector3(0.45, 2.25, 0.05), Vector3(-0.45, 1.30, -0.75), Vector3(-1.25, CONVES_Y + 0.04, -1.10), Vector3(-2.10, CONVES_Y + 0.03, -0.85)], 0.022, "c89c5b")
	fio([Vector3(0.45, 2.05, 0.12), Vector3(1.15, 1.25, -0.55), Vector3(1.95, CONVES_Y + 0.04, -0.90), Vector3(2.55, CONVES_Y + 0.04, -0.15)], 0.020, "b88b4d")
	fio([Vector3(1.25, 1.55, 1.50), Vector3(1.55, 1.05, 1.75), Vector3(1.95, 0.35, 2.15)], 0.022, "c89c5b")
	camada = -1
	juntar(casco_pivo, "AcessoriosConves", 0, true)

	# 4. Itens em coordenadas de mundo (assentados direto na areia em y = 0,0):
	#    - Escada de corda pendurada no vao de boreste ate a areia
	#    - Verga presa ao mastro caido
	#    - Um barril tombado na areia junto a popa
	var topo_esc_w: Vector3 = t_c * Vector3(2.15, CONVES_Y + 0.08, 1.32)
	var base_esc_w := Vector3(topo_esc_w.x, 0.0, topo_esc_w.z + 0.22)
	var larg_esc: float = 0.56
	camada = 6
	for lado: int in [-1, 1]:
		var off_x := Vector3(float(lado) * larg_esc * 0.5, 0.0, 0.0)
		fio([
			t_c * Vector3(2.15 + float(lado) * larg_esc * 0.5, CONVES_Y + 0.04, 0.98),
			topo_esc_w + off_x,
			base_esc_w + off_x + Vector3(0.0, 0.02, 0.0),
		], 0.022, "c99b59")
	camada = 2
	var num_deg: int = 5
	for d_i: int in range(num_deg):
		var u: float = (float(d_i) + 0.5) / float(num_deg)
		var pd: Vector3 = topo_esc_w.lerp(base_esc_w, u)
		caixa(pd, Vector3(larg_esc + 0.08, 0.048, 0.095), MEL, 0.008)

	# Verga amarrada ao mastro tombado (sustenta a vela rasgada a re da escada de corda).
	var ext_m: Array = mastro_caido_extremos_mundo()
	var m_a_w: Vector3 = ext_m[0] as Vector3
	var m_b_w: Vector3 = ext_m[1] as Vector3
	var no_verga: Vector3 = m_a_w.lerp(m_b_w, 0.28)
	var v_esq: Vector3 = no_verga + Vector3(-2.05, 0.24, 0.26)
	var v_dir: Vector3 = no_verga + Vector3(0.30, -0.14, 0.42)
	tubo(v_esq, v_dir, 0.068, P, 8, 0.056)
	corda(no_verga + Vector3(0.0, 0.02, 0.05), 0.13, 3)

	# Terceiro barril tombado diretamente na areia junto a popa.
	local(Vector3(-4.10, 0.35, 1.55), Basis(Y, 0.85) * Basis(Z, PI * 0.5))
	barril(Vector3(0.0, -0.47, 0.0), 0.94)
	volta()
	camada = -1
	juntar(pai, "AcessoriosAreia", 0, true)

func _construir_arca_e_armas(pai: Node3D, pos: Vector3, ang: float) -> void:
	local(pos, ang)
	var l: float = 1.24
	var p_d: float = 0.66
	var h: float = 0.48
	var esp: float = 0.06
	# Corpo oco da arca (fundo + 4 paredes, sem faces coplanares).
	caixa(Vector3(0.0, esp * 0.5, 0.0), Vector3(l, esp, p_d), ESC, 0.008)
	caixa(Vector3(0.0, h * 0.5, p_d * 0.5 - esp * 0.5), Vector3(l, h, esp), P, 0.01)
	caixa(Vector3(0.0, h * 0.5, -p_d * 0.5 + esp * 0.5), Vector3(l, h, esp), P, 0.01)
	caixa(Vector3(-l * 0.5 + esp * 0.5, h * 0.5, 0.0), Vector3(esp, h, p_d - esp * 2.0), P, 0.01)
	caixa(Vector3(l * 0.5 - esp * 0.5, h * 0.5, 0.0), Vector3(esp, h, p_d - esp * 2.0), P, 0.01)
	# Pano dobrado enchendo a arca ate 12 cm abaixo da borda (y = 0,35), com dobra suave.
	camada = 6
	caixa(Vector3(0.0, 0.20, 0.0), Vector3(l - esp * 2.05, 0.28, p_d - esp * 2.05), "5e4036")
	caixa(Vector3(-0.04, 0.345, -0.02), Vector3(l - esp * 2.2, 0.045, p_d - esp * 2.2), "8d6c53", 0.015)
	caixa(Vector3(0.24, 0.362, -0.10), Vector3(0.54, 0.032, 0.30), "9e7f62", 0.012)
	# Faixas e fechadura de ferro centrada e bem assentada na frente da arca.
	camada = 5
	for sx: float in [-0.46, 0.46]:
		caixa(Vector3(sx, h * 0.5, p_d * 0.5 + 0.010), Vector3(0.075, h + 0.01, 0.022), FERRO, 0.005)
		caixa(Vector3(sx, h * 0.5, -p_d * 0.5 - 0.010), Vector3(0.075, h + 0.01, 0.022), FERRO, 0.005)
	# Fechadura de ferro centrada em x = 0,0, encostada na parede frontal.
	caixa(Vector3(0.0, h - 0.11, p_d * 0.5 + 0.010), Vector3(0.16, 0.14, 0.022), FERRO, 0.006)
	caixa(Vector3(0.0, h - 0.12, p_d * 0.5 + 0.023), Vector3(0.022, 0.056, 0.008), "1a1720")
	camada = -1

	# Tampa aberta para tras (-112 graus na dobradica traseira).
	local(Vector3(0.0, h, -p_d * 0.5 + 0.02), Basis(X, deg_to_rad(-112.0)))
	caixa(Vector3(0.0, 0.04, p_d * 0.5), Vector3(l + 0.02, 0.08, p_d), P, 0.012)
	caixa(Vector3(0.0, 0.11, p_d * 0.5), Vector3(l - 0.04, 0.07, p_d * 0.72), MEL, 0.012)
	camada = 5
	for sx: float in [-0.46, 0.46]:
		caixa(Vector3(sx, 0.12, p_d * 0.5), Vector3(0.075, 0.11, p_d + 0.02), FERRO, 0.005)
	# Lingua do fecho de ferro centrada na borda da tampa.
	caixa(Vector3(0.0, 0.02, p_d + 0.012), Vector3(0.055, 0.11, 0.022), FERRO, 0.004)
	camada = -1
	volta()

	juntar(pai, "Arca", 0, true)
	# Tres armas de ferreiro bem visiveis sobre o pano (~12 cm abaixo da borda),
	# com cabos apontados para fora sobre a borda frontal e laminas de metal claro + chapinha lisa.
	# 1. Espada curta (esquerda-centro: lamina de aco claro no pano, cabo saindo na borda frontal).
	local(Vector3(-0.04, 0.392, 0.17), Basis(Y, 0.05))
	caixa(Vector3(-0.32, 0.0, 0.0), Vector3(0.20, 0.036, 0.038), ESC, 0.008)
	camada = 5
	bola(Vector3(-0.44, 0.0, 0.0), Vector3(0.034, 0.028, 0.034), FERRO, 6)
	caixa(Vector3(-0.21, 0.0, 0.0), Vector3(0.036, 0.034, 0.22), FERRO, 0.006)
	caixa(Vector3(0.04, 0.0, 0.0), Vector3(0.46, 0.018, 0.076), ACO_ARMA, 0.004)
	caixa(Vector3(0.04, 0.009, 0.0), Vector3(0.42, 0.006, 0.026), ACO_BORDA)
	face([Vector3(0.27, 0.009, -0.038), Vector3(0.39, 0.0, 0.0), Vector3(0.27, 0.009, 0.038)], ACO_BORDA, Y)
	face([Vector3(0.27, -0.009, 0.038), Vector3(0.39, 0.0, 0.0), Vector3(0.27, -0.009, -0.038)], ACO_ARMA, -Y)
	# Chapinha lisa para gravar a marca.
	caixa(Vector3(-0.08, 0.014, 0.0), Vector3(0.14, 0.008, 0.054), CHAPA_MARCA)
	camada = -1
	volta()

	# 2. Machado de ferreiro (centro: cabeca larga de metal claro no pano, cabo saindo na borda frontal).
	local(Vector3(0.02, 0.408, -0.02), Basis(Y, PI + 0.06))
	tubo(Vector3(-0.38, 0.0, 0.0), Vector3(0.26, 0.0, 0.0), 0.028, MEL, 7, 0.030)
	camada = 5
	caixa(Vector3(0.19, 0.0, 0.02), Vector3(0.11, 0.052, 0.14), FERRO, 0.008)
	caixa(Vector3(0.20, 0.0, 0.15), Vector3(0.18, 0.028, 0.14), ACO_ARMA, 0.005)
	caixa(Vector3(0.20, 0.0, 0.215), Vector3(0.19, 0.014, 0.024), ACO_BORDA)
	# Chapinha lisa na lateral superior da cabeca do machado.
	caixa(Vector3(0.19, 0.030, 0.06), Vector3(0.090, 0.008, 0.068), CHAPA_MARCA)
	camada = -1
	volta()

	# 3. Faca simples de ferreiro (direita: lamina clara no pano, cabo apontado para a borda frontal).
	local(Vector3(0.30, 0.396, -0.17), Basis(Y, -0.12))
	caixa(Vector3(-0.16, 0.0, 0.0), Vector3(0.15, 0.030, 0.034), P, 0.006)
	camada = 5
	caixa(Vector3(-0.075, 0.0, 0.0), Vector3(0.022, 0.032, 0.040), FERRO, 0.004)
	caixa(Vector3(0.055, 0.0, 0.0), Vector3(0.23, 0.014, 0.046), ACO_ARMA, 0.003)
	face([Vector3(0.170, 0.007, -0.023), Vector3(0.255, 0.0, -0.008), Vector3(0.170, 0.007, 0.023)], ACO_BORDA, Y)
	face([Vector3(0.170, -0.007, 0.023), Vector3(0.255, 0.0, -0.008), Vector3(0.170, -0.007, -0.023)], ACO_ARMA, -Y)
	# Chapinha lisa para a marca.
	caixa(Vector3(0.010, 0.011, 0.0), Vector3(0.078, 0.008, 0.028), CHAPA_MARCA)
	camada = -1
	volta()
	juntar(pai, "Armas", 0, true)

	volta()

func _construir_vela_rasgada(pai: Node3D) -> Vector3:
	# Vela pendente da verga presa ao mastro tombado, voltada para +Z (areia/camera).
	var ext_m: Array = mastro_caido_extremos_mundo()
	var m_a_w: Vector3 = ext_m[0] as Vector3
	var m_b_w: Vector3 = ext_m[1] as Vector3
	var no_verga: Vector3 = m_a_w.lerp(m_b_w, 0.28)
	var v_esq: Vector3 = no_verga + Vector3(-2.00, 0.22, 0.28)
	var v_dir: Vector3 = no_verga + Vector3(0.25, -0.12, 0.42)
	var b_esq := Vector3(v_esq.x - 0.10, 0.16, v_esq.z + 0.56)
	var b_dir := Vector3(v_dir.x + 0.06, 0.14, v_dir.z + 0.58)

	var nx: int = 20
	var ny: int = 20
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var grades: Array[Vector3] = []
	var uvs: Array[Vector2] = []
	var cols: int = nx + 1
	for j: int in range(ny + 1):
		var v_f: float = float(j) / float(ny)
		for i: int in range(nx + 1):
			var u_f: float = float(i) / float(nx)
			var topo_p: Vector3 = v_esq.lerp(v_dir, u_f)
			var base_p: Vector3 = b_esq.lerp(b_dir, u_f)
			var p: Vector3 = topo_p.lerp(base_p, v_f)
			# Barriga e dobras marcadas de tecido pesado pendente.
			var dobra: float = 0.11 * sin(PI * u_f) * sin(PI * v_f) + 0.055 * sin(u_f * 11.5 + v_f * 2.8) * v_f + 0.024 * cos(u_f * 21.0 - v_f * 4.5) * v_f
			p.z += dobra
			p.y = maxf(p.y, 0.10)
			grades.append(p)
			uvs.append(Vector2(u_f, v_f))

	for j: int in range(ny):
		for i: int in range(nx):
			var k: int = j * cols + i
			var p00: Vector3 = grades[k]
			var p10: Vector3 = grades[k + 1]
			var p01: Vector3 = grades[k + cols]
			var p11: Vector3 = grades[k + cols + 1]
			var n0: Vector3 = (p01 - p00).cross(p10 - p00)
			if n0.length_squared() < 1e-8:
				n0 = Z
			else:
				n0 = n0.normalized()
				if n0.z < 0.0:
					n0 = -n0
			_tri(st, p00, p10, p11, n0, n0, n0, n0, uvs[k], uvs[k + 1], uvs[k + cols + 1])
			_tri(st, p00, p11, p01, n0, n0, n0, n0, uvs[k], uvs[k + cols + 1], uvs[k + cols])

	var mat_vela := ShaderMaterial.new()
	mat_vela.shader = preload("vela_brasao.gdshader")
	var m_vela := MeshInstance3D.new()
	m_vela.name = "VelaRasgada"
	m_vela.mesh = st.commit()
	m_vela.material_override = mat_vela
	m_vela.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	pai.add_child(m_vela)

	# Retorna a posicao central exata do brasao (uv = 0,50, 0,40) para o marcador `brasao`.
	var mid_top: Vector3 = v_esq.lerp(v_dir, 0.5)
	var mid_bot: Vector3 = b_esq.lerp(b_dir, 0.5)
	var pos_br: Vector3 = mid_top.lerp(mid_bot, 0.40) + Vector3(0.0, 0.0, 0.10)
	return pos_br

func _construir_manchas(casco_pivo: Node3D) -> void:
	# Duas manchas de oleo escuro pequenas e discretas sobre as tabuas do conves (8 mm acima para zero z-fighting).
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var manchas_def: Array = [
		[Vector3(-0.68, CONVES_Y + 0.008, 0.22), 0.14, 0.11, 0.3],
		[Vector3(-0.28, CONVES_Y + 0.008, 0.48), 0.095, 0.080, 1.1],
	]
	for md: Array in manchas_def:
		var c: Vector3 = md[0] as Vector3
		var rx: float = float(md[1])
		var rz: float = float(md[2])
		var fase: float = float(md[3])
		# Poca arredondada: miolo cheio e borda que some, com pingos em volta.
		var pocas: Array = [[c, rx, rz]]
		for g: int in range(4):
			var ag: float = fase * 2.0 + float(g) * 1.7
			var rg: float = 0.016 + 0.007 * float(g % 3)
			pocas.append([c + Vector3(cos(ag) * (rx + 0.05 + 0.02 * float(g)), 0.0, sin(ag) * (rz + 0.05)), rg, rg])
		for pc: Array in pocas:
			var cp: Vector3 = pc[0] as Vector3
			var aneis: Array = []
			for q: float in [0.0, 0.80, 1.0]:
				var anel: Array = []
				for i: int in range(33):
					var a: float = TAU * float(i % 32) / 32.0
					var k: float = q * (1.0 + 0.10 * sin(a * 2.0 + fase) + 0.06 * cos(a * 3.0 - fase))
					anel.append(cp + Vector3(cos(a) * float(pc[1]) * k, 0.0, sin(a) * float(pc[2]) * k))
				aneis.append(anel)
			for i: int in range(32):
				for t: Array in [[0, i, 1, i, 1, i + 1], [1, i, 2, i, 2, i + 1], [1, i, 2, i + 1, 1, i + 1]]:
					for v: int in range(3):
						st.set_color(Color(1.0, 1.0, 1.0, 0.0 if int(t[v * 2]) == 2 else 0.88))
						st.set_normal(Y)
						st.add_vertex(aneis[int(t[v * 2])][int(t[v * 2 + 1])] as Vector3)
	var mat_m := StandardMaterial3D.new()
	mat_m.albedo_color = Color("23262a")
	mat_m.vertex_color_use_as_albedo = true
	mat_m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat_m.cull_mode = BaseMaterial3D.CULL_DISABLED
	mat_m.roughness = 0.18
	mat_m.metallic_specular = 0.7
	var m := MeshInstance3D.new()
	m.name = "Manchas"
	m.mesh = st.commit()
	m.material_override = mat_m
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	casco_pivo.add_child(m)
