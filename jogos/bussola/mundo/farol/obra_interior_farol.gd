extends "res://mundo/vila/pintor.gd"
## Construtor geometrico do interior do farol (raio 5,2 m, altura 14 m).

const RAIO := 5.2
const ALTURA := 14.0
const SEGS := 16

const PEDRA_QUENTE := ["9e8e7a", "8c7d6b", "ac9a83", "7c7063", "b5a38b", "867969"]
const RODAPE_UMIDO := ["474d49", "515650", "3e4442", "595e56"]
const REBOCO_CLARO := ["e2d4bc", "d8c9b0", "e8dcc6"]
const OCRE_VELHO := ["b98f62", "ad8459", "c49a6c"]
const TABUA_CHAO := ["8b6849", "7a593e", "977250", "6e5038", "836144"]
const MADEIRA_ESC := ["765339", "694832", "855e40", "5e402c"]
const TOPO_VIGA := "d8be94"
const PANO_OCRE := "e5a136"
const PANO_OCRE_SOMBRA := "c98222"
const LONA_VELHA := "cfc09e"
const FOLHA_SECA := ["9c6c31", "855529", "b4803c", "724a26", "c48c44"]

# Posicoes principais compartilhadas com colisoes, marcadores e testes.
const POS_ENTRADA := Vector3(0.0, 0.0, 3.80)
const POS_SAIDA := Vector3(0.0, 0.0, 4.70)
const POS_OLHAR_CIMA := Vector3(0.0, 1.60, 1.50)

# Painel 5 (centro 135 deg -> +X, -Z): nicho a 11,4 m e patamar pouso a 11,0 m.
const ANG_NICHO := 2.3561945  # 135 graus
const POS_POUSO := Vector3(3.02, 11.00, -3.02)
const POS_NICHO := Vector3(3.55, 11.40, -3.55)
const POS_TIJOLO := Vector3(3.60, 11.40, -3.60)

# Painel 9 (centro 225 deg -> -X, -Z): janelinha alta de luar a 11,6 m.
const ANG_JANELA := 3.9269908  # 225 graus
const POS_JANELA := Vector3(-3.55, 11.60, -3.55)

const POS_CANDEIA := Vector3(-0.85, 0.0, 1.05)

const POS_CORDA1 := Vector3(-3.45, 6.50, 0.12)
const POS_CORDA2 := Vector3(1.45, 8.40, -1.65)
const POS_CORDA3 := Vector3(-2.75, 10.45, -2.55)

const POS_VIGA1 := Vector3(-1.25, 7.00, -0.15)
const POS_VIGA2 := Vector3(1.20, 9.00, -1.75)
const POS_VIGA3 := Vector3(-2.35, 9.95, -2.10)
const POS_VIGA4 := Vector3(-0.90, 11.00, -2.55)
const POS_LUSTRE := Vector3(0.0, 7.85, -0.45)

static func degrau_info(i: int) -> Dictionary:
	var ang: float = 0.55 + float(i) * 0.19
	var y: float = float(i + 1) * 0.25
	var r: float = 4.35
	return {
		"pos": Vector3(sin(ang) * r, y, cos(ang) * r),
		"ang": ang,
	}

static func rota_mico() -> Array[Vector3]:
	var pts: Array[Vector3] = [
		POS_ENTRADA,
		Vector3(1.20, 0.0, 3.80),
		Vector3(2.27, 0.0, 3.71),
	]
	for i: int in range(24):
		var d: Dictionary = degrau_info(i)
		pts.append(d["pos"] as Vector3)
	pts.append_array([
		Vector3(-3.45, 6.50, 0.12),  # corda1 base
		Vector3(-3.45, 7.00, 0.12),  # corda1 topo
		Vector3(-2.50, 7.00, -0.15), # viga1 oeste
		POS_VIGA1,
		Vector3(0.00, 7.00, -0.15),  # viga1 centro
		Vector3(0.00, 7.85, 0.25),   # lustre borda sul
		POS_LUSTRE,
		Vector3(0.75, 7.85, -1.15),  # lustre borda NE
		Vector3(1.45, 8.40, -1.65),  # corda2 base
		Vector3(1.45, 9.00, -1.65),  # corda2 topo
		POS_VIGA2,
		Vector3(0.00, 9.00, -1.75),  # viga2 centro
		Vector3(-1.20, 9.00, -1.75), # viga2 oeste
		Vector3(-2.10, 9.00, -1.75), # viga2 extremo oeste
		POS_VIGA3,                   # viga3 a 9,95 m
		Vector3(-2.75, 10.45, -2.55),# corda3 base
		Vector3(-2.75, 11.00, -2.55),# corda3 topo
		Vector3(-2.10, 11.00, -2.55),# viga4 oeste
		POS_VIGA4,
		Vector3(0.35, 11.00, -2.55), # viga4 centro
		Vector3(1.55, 11.00, -2.55), # viga4 leste
		Vector3(2.25, 11.00, -2.55), # viga4 encontro com pouso
		POS_POUSO,                   # patamar pouso perto do nicho
	])
	return pts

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

func montar(pai: Node3D, tijolo_pivo: Node3D) -> Dictionary:
	rng.seed = 9421
	var refs: Dictionary = {}
	_construir_paredes_e_piso(pai)
	_construir_escada_vigas_lustre(pai)
	_construir_moveis_e_objetos(pai)
	_construir_tijolo_solto(tijolo_pivo)
	refs["reliquia"] = _construir_reliquia_nicho(pai)
	refs["chama"] = _construir_chama_candeia(pai)
	_construir_teias(pai)
	return refs

func _anel_int(y_loc: float, r: float) -> Array:
	var pts: Array = []
	for i: int in range(SEGS):
		var a: float = TAU * (float(i) + 0.5) / float(SEGS)
		pts.append(Vector3(sin(a) * r, y_loc, cos(a) * r))
	return pts

func _construir_paredes_e_piso(pai: Node3D) -> void:
	# 1. Chao de tabuas de madeira velha (contraste claro contra a parede de pedra), sobre subpiso escuro.
	camada = 2
	var anel_sub: Array = _anel_int(-0.025, RAIO + 0.08)
	face(anel_sub, "2d221b", Y)
	fibra = 13
	var n_tabuas: int = 26
	var passo_z: float = (RAIO * 2.0) / float(n_tabuas)
	for tz: int in range(n_tabuas):
		var zc: float = -RAIO + (float(tz) + 0.5) * passo_z
		var x_lim: float = sqrt(maxf(0.0, (RAIO + 0.04) * (RAIO + 0.04) - zc * zc))
		if x_lim < 0.35:
			continue
		# Divide cada fiada de tabuas em 2 ou 3 pecas com juntas desencontradas.
		var cortes: int = 3 if x_lim > 3.2 else 2
		var x0: float = -x_lim
		for c_i: int in range(cortes):
			var frac: float = float(c_i + 1) / float(cortes)
			var x1: float = x_lim if c_i == cortes - 1 else lerpf(-x_lim, x_lim, frac) + rng.randf_range(-0.35, 0.35)
			var comp_t: float = x1 - x0 - 0.014
			if comp_t > 0.25:
				var xm: float = (x0 + x1) * 0.5
				var tom_t: String = sorte(TABUA_CHAO)
				face([
					Vector3(xm - comp_t * 0.5, 0.0, zc - passo_z * 0.48),
					Vector3(xm + comp_t * 0.5, 0.0, zc - passo_z * 0.48),
					Vector3(xm + comp_t * 0.5, 0.0, zc + passo_z * 0.48),
					Vector3(xm - comp_t * 0.5, 0.0, zc + passo_z * 0.48),
				], variar(tom_t, rng.randf_range(0.92, 1.08)), Y)
			x0 = x1
	fibra = 2

	# 2. Fundo de argamassa escura nas paredes (r = 5,20) com recortes reais do nicho e da janela.
	camada = 1
	for t_i: int in range(7):
		var y0: float = float(t_i) * 2.0
		var y1: float = y0 + 2.0
		var a0: Array = _anel_int(y0, RAIO)
		var a1: Array = _anel_int(y1, RAIO)
		for i: int in range(SEGS):
			var j: int = (i + 1) % SEGS
			var ang_m: float = TAU * (float(i) + 1.0) / float(SEGS)
			var guia_in := Vector3(-sin(ang_m), 0.0, -cos(ang_m)).normalized()
			if t_i == 5 and i == 5:
				_painel_com_abertura(a0[i] as Vector3, a0[j] as Vector3, y0, y1, guia_in, 0.36, 0.64, 11.18, 11.62, true)
				continue
			if t_i == 5 and i == 9:
				_painel_com_abertura(a0[i] as Vector3, a0[j] as Vector3, y0, y1, guia_in, 0.28, 0.72, 11.05, 11.98, false)
				continue
			# Argamassa escura recuada atras das fiadas de pedra.
			face([a0[j], a0[i], a1[i], a1[j]], "786b5b", guia_in)

	# 3. Fiadas reais de blocos de pedra (0,5 a 0,8 m) com juntas visiveis, rodape humido,
	#    faixa ocre velha (2,8..4,5 m) e manchas de reboco claro em alguns pontos.
	var n_fiadas: int = 24
	var alt_f: float = ALTURA / float(n_fiadas)
	var a_base: Array = _anel_int(0.0, RAIO)
	for f: int in range(n_fiadas):
		var fy0: float = float(f) * alt_f + 0.007
		var fy1: float = float(f + 1) * alt_f - 0.007
		var fy_m: float = (fy0 + fy1) * 0.5
		for i: int in range(SEGS):
			var j: int = (i + 1) % SEGS
			var p_esq: Vector3 = a_base[i] as Vector3
			var p_dir: Vector3 = a_base[j] as Vector3
			var ang_m: float = TAU * (float(i) + 1.0) / float(SEGS)
			var guia_in := Vector3(-sin(ang_m), 0.0, -cos(ang_m)).normalized()
			# Nao tampa porta (i=15, y<2,5), nicho (i=5, 11..11,8) nem janela (i=9, 10,9..12,1).
			if i == 15 and fy0 < 2.55:
				continue
			if i == 5 and fy1 > 11.08 and fy0 < 11.72:
				continue
			if i == 9 and fy1 > 10.95 and fy0 < 12.10:
				continue
			# 3 blocos por painel de ~2,04 m (~0,68 m cada), desencontrados a cada fiada.
			var div_pts: Array = [0.0, 0.34, 0.67, 1.0] if f % 2 == 0 else [0.0, 0.22, 0.56, 0.84, 1.0]
			for b_i: int in range(div_pts.size() - 1):
				var u0: float = float(div_pts[b_i]) + 0.0055
				var u1: float = float(div_pts[b_i + 1]) - 0.0055
				if u1 - u0 < 0.08:
					continue
				var pe: Vector3 = p_esq.lerp(p_dir, u0)
				var pd: Vector3 = p_esq.lerp(p_dir, u1)
				# Profundidade do bloco para dentro da torre (juntas escuras visiveis entre blocos).
				var sali: float = rng.randf_range(0.016, 0.040)
				var cor_bloco: String
				if fy_m < 1.15:
					camada = 8
					cor_bloco = sorte(RODAPE_UMIDO)
				elif fy_m >= 2.75 and fy_m <= 4.50 and rng.randf() > 0.38:
					camada = 0
					cor_bloco = sorte(OCRE_VELHO)
					sali = 0.036
				elif sin(ang_m * 2.1 + fy_m * 0.42) > 0.58 and rng.randf() > 0.25:
					camada = 0
					cor_bloco = sorte(REBOCO_CLARO)
					sali = 0.036
				else:
					camada = 1
					cor_bloco = sorte(PEDRA_QUENTE)
				var tom_b := variar(cor_bloco, rng.randf_range(0.86, 1.12))
				var q0 := Vector3(pd.x, fy0, pd.z) + guia_in * sali
				var q1 := Vector3(pe.x, fy0, pe.z) + guia_in * sali
				var q2 := Vector3(pe.x, fy1, pe.z) + guia_in * sali
				var q3 := Vector3(pd.x, fy1, pd.z) + guia_in * sali
				face([q0, q1, q2, q3], tom_b, guia_in)
				# Bordas chanfradas de cima e de baixo acentuando as fiadas horizontais.
				var b0 := Vector3(pd.x, fy0, pd.z) + guia_in * 0.004
				var b1 := Vector3(pe.x, fy0, pe.z) + guia_in * 0.004
				var b2 := Vector3(pe.x, fy1, pe.z) + guia_in * 0.004
				var b3 := Vector3(pd.x, fy1, pd.z) + guia_in * 0.004
				face([q2, b2, b3, q3], variar(tom_b, 1.16), Y)
				face([q0, b0, b1, q1], variar(tom_b, 0.68), -Y)

	# 4. Teto escuro a 14 m + pilastras de pedra + frisos sob as vigas.
	camada = 1
	var anel_teto: Array = _anel_int(ALTURA, RAIO + 0.08)
	face(anel_teto, "4a433d", -Y)
	for i: int in range(8):
		var a: float = TAU * (float(i) * 2.0 + 0.5) / float(SEGS)
		local(Vector3(sin(a) * (RAIO - 0.12), ALTURA * 0.5, cos(a) * (RAIO - 0.12)), a)
		caixa(O, Vector3(0.36, ALTURA, 0.28), PEDRA_QUENTE[1], 0.018)
		volta()
	for h_friso: float in [6.80, 8.80, 10.80]:
		for i: int in range(SEGS):
			var a: float = TAU * (float(i) + 1.0) / float(SEGS)
			local(Vector3(sin(a) * (RAIO - 0.08), h_friso, cos(a) * (RAIO - 0.08)), a)
			caixa(O, Vector3(1.94, 0.18, 0.20), PEDRA_QUENTE[2], 0.014)
			volta()

	# 5. Porta de entrada vista por dentro (lado sul +Z, z = 5,04).
	local(Vector3(0.0, 0.0, RAIO - 0.16), PI)
	camada = 1
	for lado: int in [-1, 1]:
		caixa(Vector3(float(lado) * 0.78, 1.10, 0.04), Vector3(0.30, 2.20, 0.42), PEDRA_QUENTE[0], 0.02)
	arco(Vector3(0.0, 1.90, 0.08), 0.64, 0.52, 0.54, 0.42, PEDRA_QUENTE[0], true)
	camada = 2
	for i: int in range(5):
		var tx: float = -0.48 + float(i) * 0.24
		var alt_b: float = 1.95 + 0.42 * sqrt(maxf(0.0, 1.0 - (tx / 0.65) * (tx / 0.65)))
		caixa(Vector3(tx, alt_b * 0.5, -0.05), Vector3(0.225, alt_b, 0.10), P if i % 2 == 0 else MEL, 0.012)
	camada = 5
	for hy: float in [0.58, 1.56]:
		caixa(Vector3(0.0, hy, 0.03), Vector3(1.06, 0.09, 0.03), FERRO, 0.008)
	argola(Vector3(-0.38, 1.02, 0.07), 0.085, 0.02, FERRO, 8)
	volta()

	# Vigas do teto em y = 13,68 m.
	camada = 2
	for ang_t: float in [0.0, PI * 0.5]:
		local(Vector3(0.0, ALTURA - 0.32, 0.0), ang_t)
		caixa(O, Vector3(RAIO * 1.94, 0.36, 0.34), ESC, 0.018)
		volta()
	camada = -1
	juntar(pai, "ParedesEPiso", 0, true)

func _painel_com_abertura(p_esq: Vector3, p_dir: Vector3, y0: float, y1: float,
		guia_in: Vector3, u0: float, u1: float, ha: float, hb: float, eh_nicho: bool) -> void:
	var e_base := Vector3(p_esq.x, y0, p_esq.z)
	var d_base := Vector3(p_dir.x, y0, p_dir.z)
	var a_esq: Vector3 = e_base.lerp(d_base, u0)
	var a_dir: Vector3 = e_base.lerp(d_base, u1)
	var tom := PEDRA_QUENTE[1]
	face([d_base, e_base, Vector3(p_esq.x, ha, p_esq.z), Vector3(p_dir.x, ha, p_dir.z)], tom, guia_in)
	face([Vector3(p_dir.x, hb, p_dir.z), Vector3(p_esq.x, hb, p_esq.z), Vector3(p_esq.x, y1, p_esq.z), Vector3(p_dir.x, y1, p_dir.z)], tom, guia_in)
	face([Vector3(a_esq.x, ha, a_esq.z), Vector3(p_esq.x, ha, p_esq.z), Vector3(p_esq.x, hb, p_esq.z), Vector3(a_esq.x, hb, a_esq.z)], tom, guia_in)
	face([Vector3(p_dir.x, ha, p_dir.z), Vector3(a_dir.x, ha, a_dir.z), Vector3(a_dir.x, hb, a_dir.z), Vector3(p_dir.x, hb, p_dir.z)], tom, guia_in)

	var prof: float = 0.44 if eh_nicho else 0.52
	var rec: Vector3 = -guia_in * prof
	var f0 := Vector3(a_esq.x, ha, a_esq.z)
	var f1 := Vector3(a_dir.x, ha, a_dir.z)
	var f2 := Vector3(a_dir.x, hb, a_dir.z)
	var f3 := Vector3(a_esq.x, hb, a_esq.z)
	var b0 := f0 + rec
	var b1 := f1 + rec
	var b2 := f2 + rec
	var b3 := f3 + rec
	var dir_lat := (f1 - f0).normalized()
	face([f0, f1, b1, b0], "5b544c", Y)
	face([f3, b3, b2, f2], "504942", -Y)
	face([f0, b0, b3, f3], "58514a", dir_lat)
	face([f1, f2, b2, b1], "58514a", -dir_lat)
	if eh_nicho:
		face([b1, b0, b3, b2], "3a332d", guia_in)
		var centro_n: Vector3 = (f0 + f1 + b0 + b1) * 0.25 + Y * 0.04
		camada = 6
		tubo(centro_n - dir_lat * 0.14, centro_n + dir_lat * 0.14, 0.042, "e6d5b2", 8)
		camada = 1
	else:
		camada = 6
		face([b1, b0, b3, b2], "4675b8", guia_in)
		camada = 5
		for g_i: int in range(3):
			var u_g: float = 0.25 + float(g_i) * 0.25
			var bg: Vector3 = f0.lerp(f1, u_g) + rec * 0.45
			tubo(bg, bg + Y * (hb - ha), 0.022, FERRO, 6)
		camada = 1

func _construir_escada_vigas_lustre(pai: Node3D) -> void:
	# 1. Escada em caracol de madeira intacta ate 6,0 m (engastada na parede + mao-francesa presa na pedra).
	camada = 2
	for i: int in range(24):
		var d: Dictionary = degrau_info(i)
		var pos: Vector3 = d["pos"] as Vector3
		var ang: float = float(d["ang"])
		var eh_patamar: bool = (i == 23)
		var larg_x: float = 1.15 if eh_patamar else 0.94
		local(pos, ang)
		# Degrau estendido ate dentro da parede (z_local = -0,80 .. +1,12 -> r = 5,47, zero flutuacao).
		caixa(Vector3(0.0, -0.055, 0.16), Vector3(larg_x, 0.11, 1.92), sorte(MADEIRA_ESC), 0.012)
		# Mao-francesa presa firmemente na parede de pedra (z = +0,98) ate sob o degrau.
		viga(Vector3(0.0, -0.68, 0.98), Vector3(0.0, -0.09, -0.58), 0.12, ESC, 0.13, 0.01)
		if i % 2 == 0 or eh_patamar:
			tubo(Vector3(0.0, 0.0, -0.74), Vector3(0.0, 0.92, -0.74), 0.040, P, 6)
		volta()
		if i > 0:
			var d_ant: Dictionary = degrau_info(i - 1)
			var p_ant: Vector3 = d_ant["pos"] as Vector3
			var ang_ant: float = float(d_ant["ang"])
			var r_cor: float = 4.35 - 0.74
			var c0 := Vector3(sin(ang_ant) * r_cor, p_ant.y + 0.92, cos(ang_ant) * r_cor)
			var c1 := Vector3(sin(ang) * r_cor, pos.y + 0.92, cos(ang) * r_cor)
			tubo(c0, c1, 0.044, MEL, 6)
			# Longarina junto a parede amarrando todos os degraus.
			var r_par: float = 5.02
			var w0 := Vector3(sin(ang_ant) * r_par, p_ant.y - 0.10, cos(ang_ant) * r_par)
			var w1 := Vector3(sin(ang) * r_par, pos.y - 0.10, cos(ang) * r_par)
			viga(w0, w1, 0.14, ESC, 0.22)

	# 2. Restos de degraus acima dos 6 m: engastados fundo na parede e apoiados em mao-francesa solida.
	var restos: Array = [27, 32, 37]
	for idx_r: int in restos:
		var dr: Dictionary = degrau_info(idx_r)
		var pr: Vector3 = dr["pos"] as Vector3
		var ar: float = float(dr["ang"])
		local(pr, ar)
		caixa(Vector3(0.0, -0.055, 0.56), Vector3(0.76, 0.11, 1.06), sorte(MADEIRA_ESC), 0.012)
		viga(Vector3(0.0, -0.62, 1.02), Vector3(0.0, -0.09, 0.12), 0.12, ESC, 0.13, 0.01)
		volta()

	# 3. Vigas principais (7, 9, 9,95 e 11 m) com a FACE DE CIMA MAIS CLARA para leitura imediata.
	_viga_com_topo_claro(Vector3(0.0, 7.00, -0.15), 10.30, 0.38, 0.46, P)
	_viga_com_topo_claro(Vector3(0.0, 9.00, -1.75), 9.65, 0.38, 0.46, ESC)
	_viga_com_topo_claro(Vector3(-3.05, 9.95, -2.10), 3.35, 0.32, 0.46, P)
	viga(Vector3(-4.65, 9.05, -2.10), Vector3(-2.65, 9.75, -2.10), 0.18, ESC, 0.18, 0.012)
	_viga_com_topo_claro(Vector3(0.0, 11.00, -2.55), 9.05, 0.38, 0.46, P)

	# Patamar seguro `pouso` engastado na parede perto do nicho, tambem com topo claro.
	local(POS_POUSO, ANG_NICHO)
	caixa(Vector3(0.0, -0.10, 0.0), Vector3(1.92, 0.14, 1.76), P, 0.014)
	caixa(Vector3(0.0, -0.015, 0.0), Vector3(1.90, 0.032, 1.72), TOPO_VIGA, 0.008)
	for lx: float in [-0.72, 0.72]:
		viga(Vector3(lx, -0.95, 0.85), Vector3(lx, -0.14, -0.62), 0.14, ESC, 0.16, 0.012)
	volta()

	# 4. Tres panos / bandeirolas ocre marcando os apoios do caminho do mico (visiveis da entrada).
	_bandeirola_ocre(Vector3(-3.12, 7.00, -0.15), 0.48, 0.92, 0.15)
	_bandeirola_ocre(Vector3(1.42, 9.00, -1.75), 0.46, 0.95, -0.25)
	_bandeirola_ocre(Vector3(1.95, 11.00, -2.55), 0.50, 1.05, 0.10)

	# 5. Tres cordas claras grossas com nos proeminentes (corda1, corda2, corda3).
	_corda_escalavel(Vector3(-3.45, 5.75, 0.12), Vector3(-3.45, 7.18, 0.12))
	_corda_escalavel(Vector3(1.45, 7.12, -1.42), Vector3(1.45, 9.10, -1.42))
	_corda_escalavel(Vector3(-2.75, 9.65, -2.55), Vector3(-2.75, 11.18, -2.55))

	# 6. Lustre velho de ferro forjado pendurado por correntes do teto (topo util em y = 7,85).
	_construir_lustre(POS_LUSTRE)

	camada = -1
	juntar(pai, "EscadaEVigas", 0, true)

func _viga_com_topo_claro(centro_topo: Vector3, comp: float, alt: float, larg: float, cor_corpo: String) -> void:
	camada = 2
	# Corpo escuro da viga abaixo do topo claro (sem sobreposicao coplanar).
	var h_corpo: float = alt - 0.036
	caixa(centro_topo - Vector3(0.0, 0.036 + h_corpo * 0.5, 0.0), Vector3(comp, h_corpo, larg), cor_corpo, 0.016)
	# Prancha superior mais clara (poeira / madeira gasta) para destacar o caminho do mico.
	caixa(centro_topo - Vector3(0.0, 0.018, 0.0), Vector3(comp - 0.04, 0.036, larg + 0.02), TOPO_VIGA, 0.008)

func _bandeirola_ocre(p_topo: Vector3, larg: float, queda: float, ang_y: float) -> void:
	local(p_topo, ang_y)
	camada = 6
	# Faixa de pano ocre dobrada sobre a viga e pendendo para baixo em ponta rasgada.
	var z_f: float = 0.25
	dupla([
		Vector3(-larg * 0.5, 0.02, -z_f), Vector3(larg * 0.5, 0.02, -z_f),
		Vector3(larg * 0.5, 0.02, z_f), Vector3(-larg * 0.5, 0.02, z_f)
	], PANO_OCRE)
	dupla([
		Vector3(-larg * 0.5, 0.02, z_f), Vector3(larg * 0.5, 0.02, z_f),
		Vector3(larg * 0.42, -queda * 0.55, z_f + 0.06), Vector3(-larg * 0.46, -queda * 0.62, z_f + 0.05)
	], PANO_OCRE)
	dupla([
		Vector3(-larg * 0.46, -queda * 0.62, z_f + 0.05), Vector3(larg * 0.42, -queda * 0.55, z_f + 0.06),
		Vector3(-larg * 0.08, -queda, z_f + 0.11)
	], PANO_OCRE_SOMBRA)
	camada = 2
	volta()

func _corda_escalavel(base: Vector3, topo: Vector3) -> void:
	camada = 6
	var cor_c: String = "f0dbb0"
	tubo(base, topo, 0.066, cor_c, 8)
	var h_tot: float = topo.y - base.y
	var nos: int = maxi(4, int(round(h_tot / 0.34)))
	for k: int in range(nos):
		var ty: float = base.y + (float(k) + 0.5) * (h_tot / float(nos))
		bola(Vector3(base.x, ty, base.z), Vector3(0.135, 0.088, 0.135), "e4c890", 6)
	corda(topo - Y * 0.04, 0.16, 3)

func _construir_lustre(centro: Vector3) -> void:
	camada = 5
	var topo_teto := Vector3(centro.x, ALTURA - 0.30, centro.z)
	var no_sup := centro + Y * 1.45
	tubo(no_sup, topo_teto, 0.042, FERRO, 6)
	for k: int in range(10):
		var cy: float = lerpf(no_sup.y + 0.25, topo_teto.y - 0.25, float(k) / 9.0)
		local(Vector3(centro.x, cy, centro.z), float(k % 2) * PI * 0.5)
		argola(O, 0.095, 0.022, FERRO, 7)
		volta()
	local(centro - Y * 0.05, Basis(X, PI * 0.5))
	argola(O, 1.12, 0.088, FERRO, 16)
	volta()
	for i: int in range(4):
		var a: float = float(i) * PI * 0.5 + PI * 0.25
		var d := Vector3(cos(a), 0.0, sin(a))
		viga(centro + d * 1.12 - Y * 0.05, centro - d * 1.12 - Y * 0.05, 0.12, FERRO, 0.10, 0.01)
		viga(centro + d * 1.08, no_sup, 0.045, FERRO, 0.045)
	bola(centro - Y * 0.08, Vector3(0.22, 0.16, 0.22), FERRO, 7)
	for i: int in range(6):
		var a: float = TAU * float(i) / 6.0
		var p_vel: Vector3 = centro + Vector3(cos(a) * 1.12, 0.03, sin(a) * 1.12)
		tubo(p_vel, p_vel + Y * 0.04, 0.11, FERRO, 7)
		camada = 6
		var h_vela: float = 0.09 + 0.07 * sin(float(i) * 2.1)
		tubo(p_vel + Y * 0.04, p_vel + Y * (0.04 + h_vela), 0.044, "ede0c4", 6)
		camada = 5

func _construir_moveis_e_objetos(pai: Node3D) -> void:
	# 1. Tapete velho desbotado no centro da sala (quebra o vazio central, 1 cm acima das tabuas).
	camada = 6
	local(Vector3(0.25, 0.010, -0.35), 0.18)
	caixa(O, Vector3(2.35, 0.016, 1.65), "8a523c", 0.004)
	caixa(Vector3(0.0, 0.008, 0.0), Vector3(1.95, 0.008, 1.28), "b98b52", 0.002)
	camada = -1
	volta()

	# 2. Mesa tombada de lado, assentada no chao (y = 0,0).
	local(Vector3(-2.05, 0.44, 0.72), Basis(Y, 0.56) * Basis(X, PI * 0.5))
	mesa(Vector3(0.0, -0.39, 0.0), 1.50, 0.88, 0.78)
	volta()

	# 3. Candeia de latao tombada ainda acesa junto a mesa (assentada em y = 0,0).
	local(POS_CANDEIA + Vector3(0.0, 0.07, 0.0), Basis(Y, 0.65) * Basis(Z, 1.32))
	camada = 5
	torno(Vector3(0.0, -0.14, 0.0), [0.0, 0.085, 0.06, 0.105, 0.16, 0.068, 0.24, 0.088, 0.30, 0.042], OURO, 8)
	argola(Vector3(0.10, -0.02, 0.0), 0.055, 0.014, FERRO, 7)
	camada = -1
	volta()

	# 4. Cadeira de madeira simples (4 pernas assentadas em y = 0,0).
	local(Vector3(-0.95, 0.0, -0.95), -0.52)
	caixa(Vector3(0.0, 0.46, 0.0), Vector3(0.48, 0.06, 0.48), MEL, 0.01)
	for sx: int in [-1, 1]:
		for sz: int in [-1, 1]:
			var h_p: float = 0.96 if sz == -1 else 0.46
			caixa(Vector3(float(sx) * 0.20, h_p * 0.5, float(sz) * 0.20), Vector3(0.06, h_p, 0.06), P, 0.008)
	caixa(Vector3(0.0, 0.72, -0.20), Vector3(0.44, 0.08, 0.04), MEL, 0.008)
	caixa(Vector3(0.0, 0.90, -0.20), Vector3(0.44, 0.10, 0.04), MEL, 0.008)
	volta()

	# 5. Livros caidos no chao ao redor da mesa e do tapete (assentados em y = 0,0).
	var livros_def: Array = [
		[Vector3(-0.45, 0.0, 0.45), 0.42, "7c2f29", true],
		[Vector3(-0.15, 0.0, 0.15), -0.85, "2a4468", false],
		[Vector3(0.55, 0.0, 0.28), 1.12, "8e6234", true],
		[Vector3(-1.35, 0.0, 1.55), 0.24, "5c4333", false],
		[Vector3(-1.28, 0.055, 1.58), 0.58, "7c2f29", false],
		[Vector3(0.75, 0.0, -0.78), -0.35, "3a5642", false],
		[Vector3(-0.62, 0.0, -0.35), 2.10, "9a6d38", true],
	]
	for lv: Array in livros_def:
		var lp: Vector3 = lv[0] as Vector3
		var la: float = float(lv[1])
		var lc: String = str(lv[2])
		var aberto: bool = bool(lv[3])
		local(lp, la)
		camada = 6
		if aberto:
			# Livro aberto com paginas creme voltadas para cima.
			caixa(Vector3(0.0, 0.012, 0.0), Vector3(0.44, 0.016, 0.30), lc, 0.003)
			caixa(Vector3(-0.10, 0.026, 0.0), Vector3(0.19, 0.018, 0.26), "e5d7ba", 0.003)
			caixa(Vector3(0.10, 0.026, 0.0), Vector3(0.19, 0.018, 0.26), "ede0c6", 0.003)
		else:
			caixa(Vector3(0.0, 0.026, 0.0), Vector3(0.24, 0.052, 0.32), lc, 0.005)
			caixa(Vector3(0.015, 0.026, 0.0), Vector3(0.22, 0.036, 0.29), "e3d4b5")
		camada = -1
		volta()

	# 6. Balde de madeira com aros de ferro no centro-leste (assentado em y = 0,0).
	local(Vector3(1.48, 0.0, -0.42))
	torno(O, [0.0, 0.18, 0.38, 0.24], MEL, 12)
	tubo(Y * 0.37, Y * 0.38, 0.21, "3c3028", 12)
	camada = 5
	tubo(Y * 0.08, Y * 0.12, 0.20, FERRO, 12)
	tubo(Y * 0.28, Y * 0.32, 0.232, FERRO, 12)
	argola(Vector3(0.0, 0.38, 0.0), 0.24, 0.014, FERRO, 12)
	camada = -1
	volta()

	# 7. Corda enrolada no chao junto ao pe da escada (corda() empilha para baixo a partir de p.y).
	corda(Vector3(1.95, 0.21, 1.35), 0.32, 5)

	# 8. Cama de lona encostada na parede oeste (pernas em X assentadas em y = 0,0).
	local(Vector3(-3.35, 0.0, -1.85), 0.38)
	for sz: float in [-0.82, 0.82]:
		viga(Vector3(-0.38, 0.0, sz), Vector3(0.38, 0.50, sz), 0.07, P, 0.07, 0.008)
		viga(Vector3(0.38, 0.0, sz), Vector3(-0.38, 0.50, sz), 0.07, P, 0.07, 0.008)
	for sx: float in [-0.40, 0.40]:
		caixa(Vector3(sx, 0.50, 0.0), Vector3(0.07, 0.07, 1.98), MEL, 0.008)
	camada = 6
	caixa(Vector3(0.0, 0.51, 0.0), Vector3(0.76, 0.04, 1.84), LONA_VELHA, 0.01)
	tubo(Vector3(-0.30, 0.58, -0.70), Vector3(0.30, 0.58, -0.70), 0.11, "8b634b", 8)
	camada = -1
	volta()

	# 9. Fogareiro frio de ferro sobre base de pedra (sem chama!).
	local(Vector3(-2.15, 0.0, -3.55), 0.32)
	camada = 1
	caixa(Vector3(0.0, 0.02, 0.0), Vector3(1.15, 0.04, 1.15), PEDRA_QUENTE[3], 0.012)
	camada = 5
	for i: int in range(4):
		var a: float = float(i) * PI * 0.5 + PI * 0.25
		viga(Vector3(cos(a) * 0.34, 0.04, sin(a) * 0.34), Vector3(cos(a) * 0.28, 0.28, sin(a) * 0.28), 0.06, FERRO, 0.06)
	torno(O, [0.22, 0.34, 0.26, 0.42, 0.82, 0.40, 0.88, 0.44], FERRO, 10)
	caixa(Vector3(0.0, 0.52, 0.40), Vector3(0.30, 0.26, 0.06), "474153", 0.01)
	tubo(Y * 0.88, Y * 0.90, 0.36, "565458", 10)
	for c_i: int in range(5):
		bola(Vector3(rng.randf_range(-0.18, 0.18), 0.91, rng.randf_range(-0.18, 0.18)), Vector3(0.07, 0.04, 0.06), "333136", 5)
	tubo(Vector3(0.0, 0.88, -0.14), Vector3(0.0, 2.85, -0.14), 0.10, FERRO, 8)
	tubo(Vector3(0.0, 2.82, -0.14), Vector3(-0.35, 3.05, -1.15), 0.10, FERRO, 8)
	camada = -1
	volta()

	# 10. Casaco de marinheiro pendurado num gancho de ferro na parede norte (visivel da entrada).
	local(Vector3(0.35, 1.88, -(RAIO - 0.22)), 0.08)
	camada = 5
	tubo(Vector3(0.0, 0.0, -0.18), Vector3(0.0, 0.0, 0.10), 0.022, FERRO, 6)
	tubo(Vector3(0.0, 0.0, 0.10), Vector3(0.0, 0.08, 0.12), 0.020, FERRO, 6)
	camada = 6
	# Corpo do casaco azul-marinho desbotado pendendo do gancho + mangas caidas.
	torno(Vector3(0.0, -1.02, 0.06), [0.0, 0.24, 0.45, 0.21, 0.88, 0.16, 1.02, 0.07], "2a3d56", 9)
	tubo(Vector3(-0.14, -0.18, 0.08), Vector3(-0.26, -0.82, 0.10), 0.075, "223349", 7, 0.062)
	tubo(Vector3(0.14, -0.18, 0.08), Vector3(0.24, -0.85, 0.08), 0.075, "223349", 7, 0.062)
	caixa(Vector3(0.0, -0.12, 0.14), Vector3(0.16, 0.14, 0.08), "3a4e68", 0.015)
	camada = -1
	volta()

	# 11. Prateleira de madeira com frascos e jarras contra a parede nordeste (base em y = 0,0).
	local(Vector3(2.25, 0.0, -3.95), -0.48)
	for sx: float in [-0.72, 0.72]:
		caixa(Vector3(sx, 1.15, 0.0), Vector3(0.08, 2.30, 0.44), P, 0.01)
	for py: float in [0.12, 0.76, 1.40, 2.04]:
		caixa(Vector3(0.0, py, 0.0), Vector3(1.52, 0.06, 0.44), MEL, 0.008)
	vaso(Vector3(-0.46, 0.79, 0.0), 0.58, "b85c36")
	vaso(Vector3(0.10, 0.79, 0.04), 0.46, "4a6c6f")
	vaso(Vector3(0.48, 0.79, -0.02), 0.52, "8e6e48")
	vaso(Vector3(-0.38, 1.43, 0.02), 0.44, "5c7a52")
	vaso(Vector3(0.02, 1.43, -0.03), 0.62, "b37b42")
	vaso(Vector3(0.45, 1.43, 0.03), 0.40, "3d5d75")
	vaso(Vector3(-0.22, 2.07, 0.0), 0.50, "c56033")
	vaso(Vector3(0.32, 2.07, -0.02), 0.42, "6c5b74")
	volta()

	# 12. Mapa rasgado pregado na parede noroeste (afastado da alvenaria, sem z-fighting).
	var ang_mapa: float = -2.35
	local(Vector3(sin(ang_mapa) * (RAIO - 0.12), 1.88, cos(ang_mapa) * (RAIO - 0.12)), ang_mapa + PI)
	camada = 6
	face([
		Vector3(-0.62, -0.44, 0.0), Vector3(0.18, -0.46, 0.0),
		Vector3(0.44, -0.14, 0.0), Vector3(0.58, 0.46, 0.0), Vector3(-0.60, 0.44, 0.0)
	], "e5d1a6", Z)
	face([Vector3(-0.38, 0.05, 0.014), Vector3(-0.08, 0.16, 0.014), Vector3(-0.14, -0.12, 0.014)], "7c5c3b", Z)
	face([Vector3(0.06, 0.22, 0.014), Vector3(0.32, 0.18, 0.014), Vector3(0.24, 0.02, 0.014)], "8a6642", Z)
	camada = 5
	for px_p: float in [-0.54, 0.50]:
		bola(Vector3(px_p, 0.39, 0.02), Vector3.ONE * 0.026, FERRO, 5)
	camada = -1
	volta()

	# 13. Folhas secas sopradas junto a porta (55 folhas bem visiveis no chao).
	camada = 6
	for f_i: int in range(55):
		var lx: float = rng.randf_range(-2.10, 2.10)
		var lz: float = rng.randf_range(2.45, 4.92)
		var d: float = rng.randf_range(0.09, 0.19)
		var w: float = rng.randf_range(0.04, 0.075)
		local(Vector3(lx, 0.014, lz), rng.randf() * TAU)
		var dobra := Vector3(d * 0.5, d * 0.12, 0.0)
		var fim := Vector3(d, rng.randf_range(0.010, 0.030), 0.0)
		var cor_f: String = sorte(FOLHA_SECA)
		face([O, Vector3(d * 0.45, 0.016, w), dobra], cor_f, Y)
		face([dobra, Vector3(d * 0.45, 0.016, w), fim], variar(cor_f, 1.14), Y)
		face([O, dobra, Vector3(d * 0.45, 0.016, -w)], variar(cor_f, 0.86), Y)
		face([dobra, fim, Vector3(d * 0.45, 0.016, -w)], cor_f, Y)
		volta()
	camada = -1
	juntar(pai, "MoveisEObjetos", 0, true)

func _construir_tijolo_solto(tijolo_pivo: Node3D) -> void:
	camada = 1
	caixa(O, Vector3(0.54, 0.42, 0.24), "a89882", 0.022)
	camada = -1
	juntar(tijolo_pivo, "TijoloSolto", 0, true)

func _construir_reliquia_nicho(pai: Node3D) -> MeshInstance3D:
	# Pequeno brilho dourado emissivo dentro do nicho (sem luz nova), perceptivel de baixo.
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var dir_fora := Vector3(sin(ANG_NICHO), 0.0, cos(ANG_NICHO)).normalized()
	var centro := Vector3(sin(ANG_NICHO) * 5.26, 11.27, cos(ANG_NICHO) * 5.26)
	var r: float = 0.085
	var segs_o: int = 8
	var aneis_o: Array = [
		Vector2(0.04, -0.055),
		Vector2(r, 0.0),
		Vector2(0.04, 0.055),
	]
	for k: int in range(aneis_o.size() - 1):
		var ra: float = (aneis_o[k] as Vector2).x
		var ya: float = (aneis_o[k] as Vector2).y
		var rb: float = (aneis_o[k + 1] as Vector2).x
		var yb: float = (aneis_o[k + 1] as Vector2).y
		for i: int in range(segs_o):
			var a0: float = TAU * float(i) / float(segs_o)
			var a1: float = TAU * float(i + 1) / float(segs_o)
			var am: float = (a0 + a1) * 0.5
			var n_g := Vector3(cos(am), 0.35 * (ya + yb), sin(am)).normalized()
			var p00 := centro + Vector3(cos(a0) * ra, ya, sin(a0) * ra)
			var p10 := centro + Vector3(cos(a1) * ra, ya, sin(a1) * ra)
			var p01 := centro + Vector3(cos(a0) * rb, yb, sin(a0) * rb)
			var p11 := centro + Vector3(cos(a1) * rb, yb, sin(a1) * rb)
			_tri(st, p00, p10, p11, n_g, n_g, n_g, n_g, Vector2.ZERO, Vector2.ZERO, Vector2.ZERO)
			_tri(st, p00, p11, p01, n_g, n_g, n_g, n_g, Vector2.ZERO, Vector2.ZERO, Vector2.ZERO)
	# Tampinha superior para brilho visivel de cima e de baixo.
	var p_top := centro + Vector3(0.0, 0.06, 0.0) - dir_fora * 0.01
	for i: int in range(segs_o):
		var a0: float = TAU * float(i) / float(segs_o)
		var a1: float = TAU * float(i + 1) / float(segs_o)
		_tri(st, p_top, centro + Vector3(cos(a0) * 0.04, 0.055, sin(a0) * 0.04), centro + Vector3(cos(a1) * 0.04, 0.055, sin(a1) * 0.04), Y, Y, Y, Y, Vector2.ZERO, Vector2.ZERO, Vector2.ZERO)

	var mat_rel := StandardMaterial3D.new()
	mat_rel.albedo_color = Color("ffd970")
	mat_rel.metallic = 0.65
	mat_rel.roughness = 0.25
	mat_rel.emission_enabled = true
	mat_rel.emission = Color("ffc848")
	mat_rel.emission_energy_multiplier = 3.6
	var m := MeshInstance3D.new()
	m.name = "ReliquiaNicho"
	m.mesh = st.commit()
	m.material_override = mat_rel
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	pai.add_child(m)
	return m

func _construir_chama_candeia(pai: Node3D) -> MeshInstance3D:
	# Pequena chama emissiva da candeia tombada ainda acesa junto a mesa.
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var c := POS_CANDEIA + Vector3(-0.14, 0.11, 0.08)
	var topo := c + Vector3(0.0, 0.12, 0.0)
	var base := c + Vector3(0.0, -0.03, 0.0)
	var r: float = 0.042
	for i: int in range(6):
		var a0: float = TAU * float(i) / 6.0
		var a1: float = TAU * float(i + 1) / 6.0
		var am: float = (a0 + a1) * 0.5
		var n := Vector3(cos(am), 0.25, sin(am)).normalized()
		var p0 := c + Vector3(cos(a0) * r, 0.0, sin(a0) * r)
		var p1 := c + Vector3(cos(a1) * r, 0.0, sin(a1) * r)
		_tri(st, p0, p1, topo, n, n, n, Y, Vector2.ZERO, Vector2.ZERO, Vector2.ZERO)
		_tri(st, p1, p0, base, -Y, n, n, -Y, Vector2.ZERO, Vector2.ZERO, Vector2.ZERO)
	var mat_ch := StandardMaterial3D.new()
	mat_ch.albedo_color = Color("ffe699")
	mat_ch.emission_enabled = true
	mat_ch.emission = Color("ffad33")
	mat_ch.emission_energy_multiplier = 5.5
	var m := MeshInstance3D.new()
	m.name = "ChamaCandeia"
	m.mesh = st.commit()
	m.material_override = mat_ch
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	pai.add_child(m)
	return m

func _add_teia_canto(st: SurfaceTool, apice: Vector3, lado_a: Vector3, lado_b: Vector3) -> void:
	# Teia de canto com veu sutil + fios radiais e arcos concentricos.
	var n := (lado_a - apice).cross(lado_b - apice)
	if n.length_squared() < 1e-6:
		return
	n = n.normalized()
	# Veu triangulado com curva concava na borda solta.
	var segs: int = 5
	for i: int in range(segs):
		var u0: float = float(i) / float(segs)
		var u1: float = float(i + 1) / float(segs)
		var p0: Vector3 = lado_a.lerp(lado_b, u0).lerp(apice, 0.22 * sin(PI * u0))
		var p1: Vector3 = lado_a.lerp(lado_b, u1).lerp(apice, 0.22 * sin(PI * u1))
		_tri(st, apice, p0, p1, n, n, n, n, Vector2(0.0, 0.0), Vector2(u0, 1.0), Vector2(u1, 1.0))

func _construir_teias(pai: Node3D) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	# Teias grandes e expressivas nos cantos (escada, prateleira, fogareiro, lustre, vigas).
	_add_teia_canto(st, Vector3(4.85, 1.95, 1.35), Vector3(3.45, 0.65, 2.75), Vector3(4.45, 2.85, 0.55))
	_add_teia_canto(st, Vector3(2.95, 2.35, -4.15), Vector3(4.45, 1.85, -2.65), Vector3(2.65, 3.65, -4.35))
	_add_teia_canto(st, Vector3(-2.35, 3.05, -4.45), Vector3(-1.10, 2.45, -4.85), Vector3(-2.45, 1.55, -4.35))
	_add_teia_canto(st, Vector3(-4.85, 2.55, 1.45), Vector3(-3.65, 1.45, 2.65), Vector3(-4.65, 3.95, 0.85))
	_add_teia_canto(st, Vector3(0.0, 9.25, -0.45), Vector3(1.10, 7.90, -0.45), Vector3(0.0, 7.90, 0.65))
	_add_teia_canto(st, Vector3(-4.75, 6.80, -0.15), Vector3(-3.25, 6.80, -0.15), Vector3(-4.85, 5.45, -0.15))
	_add_teia_canto(st, Vector3(4.15, 10.85, -2.55), Vector3(2.45, 10.85, -2.55), Vector3(4.25, 9.35, -2.55))
	var mat_teia := StandardMaterial3D.new()
	mat_teia.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat_teia.cull_mode = BaseMaterial3D.CULL_DISABLED
	mat_teia.albedo_color = Color(0.88, 0.88, 0.90, 0.28)
	mat_teia.roughness = 0.96
	var m := MeshInstance3D.new()
	m.name = "Teias"
	m.mesh = st.commit()
	m.material_override = mat_teia
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	pai.add_child(m)
