extends "res://mundo/vila/pintor.gd"
## Fundo que se ve do mar: 4 formas variadas de casario em degraus na encosta (lote)
## com muros de socalco e caminhos, muralha de pedra com torres e portao, moinho
## com base em pedra e velas a rodar, farol de riscas a esquerda, dois veleiros
## com velas curvadas ao vento e enxarcias, e arvores da encosta com copa de bosque.gd.

const ObraScript = preload("obra_cidade.gd")
const BosqueScript = preload("res://mundo/vila/bosque.gd")

func construir(pai: Node3D) -> Dictionary:
	rng.seed = 7723

	_construir_casario_e_socalcos(pai)
	_construir_muralha_encosta(pai)
	var velas_moinho := _construir_moinho(pai, Vector3(36.0, ObraScript.relevo_cidade(36.0, -72.0) - 0.3, -72.0))
	_construir_farol(pai, Vector3(-34.0, ObraScript.relevo_cidade(-34.0, 10.0) - 0.25, 10.0))
	_construir_veleiro(pai, "Veleiro1", Vector3(-24.0, 0.0, 26.0), 0.56, "a63628", 1.05)
	_construir_veleiro(pai, "Veleiro2", Vector3(23.0, 0.0, 25.0), -0.66, AZ, 0.96)
	_construir_arvores_encosta(pai)

	return {"velas_moinho": velas_moinho}

## 4 prototipos bem distintos (dois corpos, telhados a cruzar, varanda, agua-furtada, chamine)
## mais juntos pela encosta, com muros de socalco em pedra e caminhos em laje.
func _construir_casario_e_socalcos(pai: Node3D) -> void:
	var m0 := _casa_encosta_L()
	var m1 := _casa_encosta_torre()
	var m2 := _casa_encosta_larga()
	var m3 := _casa_encosta_degrau()

	var poses0: Array[Transform3D] = []
	var poses1: Array[Transform3D] = []
	var poses2: Array[Transform3D] = []
	var poses3: Array[Transform3D] = []

	# Terracos mais densos e organicos seguindo a encosta (z = -20 ate -81, x = -46 ate +46).
	var faixas_z: Array[float] = [-22.0, -30.5, -39.5, -48.5, -57.5, -66.5, -75.5, -82.0]
	var idx: int = 0
	for zi: int in faixas_z.size():
		var zb := faixas_z[zi]
		var x := -45.5 + float(zi % 2) * 3.1
		while x <= 45.5:
			var px := x + sin(float(idx) * 2.13 + float(zi)) * 1.15
			var pz := zb + cos(float(idx) * 1.77 - float(zi) * 0.6) * 1.35
			var passo_x := 5.8 + 1.4 * absf(sin(float(idx) * 1.41))
			x += passo_x
			idx += 1
			if ObraScript.na_calcada(px, pz, 7.6):
				continue
			if Vector2(px - 36.0, pz + 72.0).length() < 10.5:
				continue
			# Nao invade a falesia rochosa nem a ferraria atras da praca.
			if px > -5.0 and px < 44.0 and pz < -69.5 and pz > -84.0:
				continue
			# Fica sempre dentro da linha da muralha no alto da encosta.
			var z_mur := -90.0 + 12.0 * pow(clampf(absf(px) / 46.0, 0.0, 1.0), 1.8)
			if pz < z_mur + 5.2:
				continue
			var py := ObraScript.relevo_cidade(px, pz)
			if py < 3.2:
				continue
			# Rotacoes e alturas variadas (algumas casas de perfil mostrando o telhado a cruzar).
			var giro_base := sin(float(idx) * 1.63) * 0.48 + (0.22 if px < 0.0 else -0.22)
			if idx % 5 == 0:
				giro_base += 1.28 if (idx % 10 == 0) else -1.25
			var esc_xz := 0.84 + 0.28 * absf(sin(float(idx) * 2.87))
			var esc_y := 0.82 + 0.34 * absf(cos(float(idx) * 1.93))
			var tr := Transform3D(Basis(Y, giro_base).scaled(Vector3(esc_xz, esc_y, esc_xz)), Vector3(px, py - 0.55, pz))
			var tipo := (idx + zi) % 4
			if tipo == 0:
				poses0.append(tr)
			elif tipo == 1:
				poses1.append(tr)
			elif tipo == 2:
				poses2.append(tr)
			else:
				poses3.append(tr)

	lote(pai, "CasarioEncosta0", m0, poses0, 450.0)
	lote(pai, "CasarioEncosta1", m1, poses1, 450.0)
	lote(pai, "CasarioEncosta2", m2, poses2, 450.0)
	lote(pai, "CasarioEncosta3", m3, poses3, 450.0)

	# Muros de socalco em pedra (camada = 1) e caminhos em laje (camada = 4) entre o casario.
	_construir_socalcos_e_caminhos(pai)

func _telhado_duas(p: Vector3, l: float, prof: float, h: float, cal: String, c_barro: String) -> void:
	local(p)
	var a := l * 0.5
	var b := prof * 0.5
	var p_fl := Vector3(-a, 0.0, b)
	var p_fr := Vector3(a, 0.0, b)
	var p_bl := Vector3(-a, 0.0, -b)
	var p_br := Vector3(a, 0.0, -b)
	var c_l := Vector3(-a, h, 0.0)
	var c_r := Vector3(a, h, 0.0)
	camada = 3
	face([p_fl, p_fr, c_r, c_l], c_barro, Vector3(0.0, 1.0, 1.0))
	face([p_br, p_bl, c_l, c_r], variar(c_barro, 0.88), Vector3(0.0, 1.0, -1.0))
	tubo(c_l, c_r, 0.13, BARRO[0], 6)
	camada = 0
	face([p_bl, p_fl, c_l], cal, -X)
	face([p_fr, p_br, c_r], cal, X)
	camada = -1
	volta()

func _telhado_quatro(p: Vector3, l: float, prof: float, h: float, c_barro: String) -> void:
	local(p)
	var a := l * 0.5
	var b := prof * 0.5
	var rec := minf(a * 0.48, b * 0.72)
	var p_fl := Vector3(-a, 0.0, b)
	var p_fr := Vector3(a, 0.0, b)
	var p_bl := Vector3(-a, 0.0, -b)
	var p_br := Vector3(a, 0.0, -b)
	var c_l := Vector3(-a + rec, h, 0.0)
	var c_r := Vector3(a - rec, h, 0.0)
	camada = 3
	face([p_fl, p_fr, c_r, c_l], c_barro, Vector3(0.0, 1.0, 1.0))
	face([p_br, p_bl, c_l, c_r], variar(c_barro, 0.88), Vector3(0.0, 1.0, -1.0))
	face([p_bl, p_fl, c_l], variar(c_barro, 0.94), Vector3(-1.0, 1.0, 0.0))
	face([p_fr, p_br, c_r], variar(c_barro, 0.94), Vector3(1.0, 1.0, 0.0))
	tubo(c_l, c_r, 0.13, BARRO[0], 6)
	camada = -1
	volta()

func _janela_longe(pos: Vector3, cor_j: String, larg: float = 0.72, alt: float = 1.02) -> void:
	caixa(pos, Vector3(larg + 0.42, alt + 0.08, 0.07), cor_j)
	camada = 5
	caixa(pos + Z * 0.03, Vector3(larg * 0.86, alt * 0.90, 0.05), "302436")
	camada = -1
	caixa(pos - Y * (alt * 0.52) + Z * 0.06, Vector3(larg + 0.30, 0.10, 0.16), MEL)

## Forma 0: Casa em L com dois corpos e telhados a cruzar, varanda de madeira e chamine.
func _casa_encosta_L() -> ArrayMesh:
	camada = 1
	caixa(Vector3(0.0, -1.7, 0.0), Vector3(6.0, 3.8, 4.6), "8e7a6d")
	caixa(Vector3(2.4, -1.7, 1.5), Vector3(3.2, 3.8, 3.6), "8e7a6d")
	camada = 0
	caixa(Vector3(0.0, 2.75, 0.0), Vector3(5.8, 5.5, 4.4), CAL)
	caixa(Vector3(2.35, 1.95, 1.45), Vector3(3.1, 3.9, 3.5), CAL2)
	camada = -1
	caixa(Vector3(0.0, 5.58, 0.0), Vector3(6.2, 0.18, 4.8), ESC)
	caixa(Vector3(2.35, 3.98, 1.45), Vector3(3.5, 0.16, 3.9), ESC)
	# Telhado principal (eixo X) cruzado pelo telhado da ala lateral (eixo Z).
	_telhado_duas(Vector3(0.0, 5.65, 0.0), 6.5, 5.1, 2.05, CAL, BARRO[0])
	local(Vector3(2.35, 4.05, 1.45), PI * 0.5)
	_telhado_duas(O, 4.3, 3.7, 1.55, CAL2, BARRO[2])
	volta()
	# Varanda de madeira no corpo principal.
	caixa(Vector3(-1.1, 2.85, 2.55), Vector3(2.8, 0.14, 0.85), P)
	caixa(Vector3(-1.1, 3.55, 2.92), Vector3(2.8, 0.10, 0.10), ESC)
	for k: int in 4:
		caixa(Vector3(-2.35 + k * 0.82, 3.22, 2.92), Vector3(0.09, 0.68, 0.09), P)
	# Janelas assimetricas (frente + ala lateral).
	_janela_longe(Vector3(-1.55, 4.10, 2.24), AZ, 0.72, 1.04)
	_janela_longe(Vector3(0.15, 4.10, 2.24), AZ, 0.72, 1.04)
	_janela_longe(Vector3(2.35, 2.65, 3.24), AZ, 0.78, 0.96)
	# Chamine em reboco + barro.
	camada = 0
	caixa(Vector3(-1.85, 6.75, -0.85), Vector3(0.72, 2.2, 0.72), CAL)
	camada = 3
	caixa(Vector3(-1.85, 7.90, -0.85), Vector3(0.88, 0.20, 0.88), BARRO[1])
	camada = -1
	return malha()

## Forma 1: Casa alta de 3 pisos com enxaimel + corpo anexo mais baixo e telhado de 4 aguas.
func _casa_encosta_torre() -> ArrayMesh:
	camada = 1
	caixa(Vector3(-0.7, -1.8, 0.0), Vector3(4.5, 4.0, 4.4), "8a7669")
	caixa(Vector3(2.2, -1.8, -0.3), Vector3(3.1, 4.0, 3.8), "8a7669")
	camada = 0
	caixa(Vector3(-0.7, 3.55, 0.0), Vector3(4.3, 7.1, 4.2), CAL2)
	caixa(Vector3(2.15, 2.25, -0.3), Vector3(3.0, 4.5, 3.6), "f6e6c8")
	camada = -1
	# Enxaimel no 3o piso da torre.
	caixa(Vector3(-0.7, 4.65, 2.15), Vector3(4.45, 0.16, 0.14), ESC)
	caixa(Vector3(-0.7, 7.05, 2.15), Vector3(4.45, 0.16, 0.14), ESC)
	for sx: float in [-2.75, -0.7, 1.35]:
		caixa(Vector3(sx, 5.85, 2.15), Vector3(0.14, 2.4, 0.12), ESC)
	_telhado_quatro(Vector3(-0.7, 7.18, 0.0), 4.9, 4.8, 1.95, BARRO[1])
	_telhado_duas(Vector3(2.15, 4.58, -0.3), 3.6, 4.1, 1.45, "f6e6c8", BARRO[3])
	_janela_longe(Vector3(-1.55, 5.85, 2.14), "356e45", 0.68, 0.98)
	_janela_longe(Vector3(0.20, 5.85, 2.14), "356e45", 0.68, 0.98)
	_janela_longe(Vector3(-0.70, 3.35, 2.14), "356e45", 0.80, 1.08)
	_janela_longe(Vector3(2.25, 2.95, 1.54), "356e45", 0.72, 0.96)
	camada = 0
	caixa(Vector3(0.65, 8.25, -0.9), Vector3(0.68, 2.1, 0.68), CAL2)
	camada = 3
	caixa(Vector3(0.65, 9.35, -0.9), Vector3(0.84, 0.18, 0.84), BARRO[0])
	camada = -1
	return malha()

## Forma 2: Casa larga mediterranea com agua-furtada central, 3 janelas e alpendre.
func _casa_encosta_larga() -> ArrayMesh:
	camada = 1
	caixa(Vector3(0.0, -1.7, 0.0), Vector3(7.0, 3.8, 4.7), "948071")
	camada = 0
	caixa(Vector3(0.0, 2.45, 0.0), Vector3(6.8, 4.9, 4.5), "f4e2c2")
	# Agua-furtada central no telhado.
	caixa(Vector3(0.0, 5.45, 1.55), Vector3(1.85, 1.35, 1.55), "f4e2c2")
	camada = -1
	caixa(Vector3(0.0, 4.98, 0.0), Vector3(7.3, 0.18, 5.0), ESC)
	_telhado_quatro(Vector3(0.0, 5.06, 0.0), 7.6, 5.3, 2.10, BARRO[4])
	local(Vector3(0.0, 6.12, 1.55), PI * 0.5)
	_telhado_duas(O, 2.0, 2.2, 0.82, "f4e2c2", BARRO[0])
	volta()
	for jx: float in [-2.15, 0.0, 2.15]:
		_janela_longe(Vector3(jx, 3.55, 2.28), "2c6899", 0.68, 0.98)
	_janela_longe(Vector3(0.0, 5.55, 2.34), "2c6899", 0.62, 0.78)
	# Alpendre frontal com pilares de madeira.
	caixa(Vector3(-1.35, 2.35, 2.75), Vector3(3.2, 0.14, 1.15), BARRO[2])
	for sx: float in [-2.75, 0.05]:
		tubo(Vector3(sx, 0.0, 3.20), Vector3(sx, 2.32, 3.20), 0.09, P, 6)
	camada = 0
	caixa(Vector3(2.15, 6.25, -0.85), Vector3(0.70, 2.0, 0.70), CAL)
	camada = 3
	caixa(Vector3(2.15, 7.30, -0.85), Vector3(0.86, 0.18, 0.86), BARRO[1])
	camada = -1
	return malha()

## Forma 3: Casa dupla em degrau na encosta (corpo frontal baixo + corpo traseiro alto + varanda).
func _casa_encosta_degrau() -> ArrayMesh:
	camada = 1
	caixa(Vector3(0.0, -1.7, 1.2), Vector3(5.2, 3.8, 3.4), "8c786c")
	caixa(Vector3(-0.3, -1.7, -1.6), Vector3(5.6, 4.2, 3.8), "8c786c")
	camada = 0
	caixa(Vector3(0.0, 2.05, 1.2), Vector3(5.0, 4.1, 3.2), "ecc8a2")
	caixa(Vector3(-0.3, 3.25, -1.55), Vector3(5.4, 6.5, 3.6), CAL)
	camada = -1
	_telhado_duas(Vector3(0.0, 4.18, 1.2), 5.6, 3.8, 1.55, "ecc8a2", BARRO[5])
	_telhado_duas(Vector3(-0.3, 6.58, -1.55), 6.0, 4.2, 1.90, CAL, BARRO[1])
	# Varanda no corpo alto olhando por cima do telhado da frente.
	caixa(Vector3(-0.3, 4.65, 0.55), Vector3(3.2, 0.14, 0.82), P)
	caixa(Vector3(-0.3, 5.30, 0.90), Vector3(3.2, 0.10, 0.10), ESC)
	_janela_longe(Vector3(-1.30, 2.65, 2.84), "2f6340", 0.74, 1.00)
	_janela_longe(Vector3(1.15, 2.65, 2.84), "2f6340", 0.74, 1.00)
	_janela_longe(Vector3(-1.35, 5.45, 0.28), AZ, 0.70, 0.96)
	_janela_longe(Vector3(0.85, 5.45, 0.28), AZ, 0.70, 0.96)
	camada = 0
	caixa(Vector3(-2.0, 7.65, -2.2), Vector3(0.68, 1.9, 0.68), CAL)
	camada = 3
	caixa(Vector3(-2.0, 8.65, -2.2), Vector3(0.84, 0.18, 0.84), BARRO[0])
	camada = -1
	return malha()

## Muros de socalco em pedra (camada = 1) e caminhos em laje (camada = 4) ligando as casas da encosta.
func _construir_socalcos_e_caminhos(pai: Node3D) -> void:
	# 4 linhas de muros de socalco acompanhando as curvas de nivel da encosta oeste e leste.
	var linhas: Array = [
		[Vector3(-45.0, 0.0, -25.0), Vector3(-28.0, 0.0, -26.5), Vector3(-13.0, 0.0, -24.0)],
		[Vector3(-45.0, 0.0, -43.0), Vector3(-26.0, 0.0, -44.5), Vector3(-9.0, 0.0, -42.5)],
		[Vector3(-45.0, 0.0, -61.0), Vector3(-25.0, 0.0, -62.0), Vector3(-7.0, 0.0, -60.0)],
		[Vector3(24.0, 0.0, -26.0), Vector3(36.0, 0.0, -28.0), Vector3(46.0, 0.0, -26.0)],
		[Vector3(28.0, 0.0, -44.0), Vector3(38.0, 0.0, -46.0), Vector3(46.0, 0.0, -43.0)],
	]
	for li: int in linhas.size():
		var pts: Array = linhas[li] as Array
		for s: int in range(pts.size() - 1):
			var a: Vector3 = pts[s] as Vector3
			var b: Vector3 = pts[s + 1] as Vector3
			var dist := Vector2(b.x - a.x, b.z - a.z).length()
			var n_seg := maxi(3, ceili(dist / 3.8))
			var ang := atan2(-(b.z - a.z), b.x - a.x)
			var dir_up := Vector3(-sin(ang), 0.0, -cos(ang))
			for k: int in n_seg:
				var mid := a.lerp(b, (float(k) + 0.5) / float(n_seg))
				mid.y = ObraScript.relevo_cidade(mid.x, mid.z)
				var comp := dist / float(n_seg) + 0.25
				local(mid, ang)
				# Muro de pedra de contencao (camada = 1) + capeamento de lajes.
				camada = 1
				caixa(Vector3(0.0, 0.35, 0.0), Vector3(comp, 2.2, 0.68), sorte(ROCHA), 0.03)
				caixa(Vector3(0.0, 1.50, 0.0), Vector3(comp + 0.06, 0.16, 0.82), "cbb498", 0.02)
				# Caminho em lajes (camada = 4) acompanhando o patamar acima do muro.
				var p_cam := mid + dir_up * 1.25
				var dy_cam := ObraScript.relevo_cidade(p_cam.x, p_cam.z) - mid.y + 0.08
				camada = 4
				caixa(Vector3(0.0, dy_cam, -1.25), Vector3(comp, 0.16, 1.95), sorte(PISO), 0.015)
				camada = -1
				volta()

	# Caminho em zigue-zague subindo da encosta oeste ate o portao da muralha (x = 4, z = -89).
	var trilha: Array[Vector3] = [
		Vector3(-24.0, 0.0, -24.0),
		Vector3(-19.0, 0.0, -37.0),
		Vector3(-22.0, 0.0, -52.0),
		Vector3(-15.0, 0.0, -68.0),
		Vector3(-8.0, 0.0, -80.0),
		Vector3(3.0, 0.0, -88.0),
	]
	for ti: int in range(trilha.size() - 1):
		var pa := trilha[ti]
		var pb := trilha[ti + 1]
		var dist := Vector2(pb.x - pa.x, pb.z - pa.z).length()
		var n_p := maxi(4, ceili(dist / 2.2))
		var ang := atan2(pb.x - pa.x, pb.z - pa.z)
		for k: int in n_p:
			var q := pa.lerp(pb, (float(k) + 0.5) / float(n_p))
			q.y = ObraScript.relevo_cidade(q.x, q.z) + 0.08
			local(q, ang)
			camada = 4
			caixa(O, Vector3(2.1, 0.18, dist / float(n_p) + 0.30), sorte(PISO), 0.02)
			camada = -1
			volta()

	juntar(pai, "SocalcosEncosta", 450.0, false)

## Muralha fortificada em pedra (camada = 1) coroando a encosta com ameias, 4 torres e portao.
func _construir_muralha_encosta(pai: Node3D) -> void:
	var pontos: Array[Vector3] = [
		Vector3(-46.0, 0.0, -78.0),
		Vector3(-32.0, 0.0, -85.0),
		Vector3(-16.0, 0.0, -88.5),
		Vector3(-2.0, 0.0, -90.0),
		Vector3(12.0, 0.0, -89.5),
		Vector3(28.0, 0.0, -86.5),
		Vector3(44.0, 0.0, -81.0),
	]
	for i: int in pontos.size():
		pontos[i].y = ObraScript.relevo_cidade(pontos[i].x, pontos[i].z) - 0.8

	for i: int in range(pontos.size() - 1):
		var a := pontos[i]
		var b := pontos[i + 1]
		var dist := Vector2(b.x - a.x, b.z - a.z).length()
		var n_seg := maxi(3, ceili(dist / 3.4))
		var ang := atan2(-(b.z - a.z), b.x - a.x)
		for s: int in n_seg:
			var t0 := float(s) / float(n_seg)
			var t1 := float(s + 1) / float(n_seg)
			var mid := a.lerp(b, (t0 + t1) * 0.5)
			mid.y = ObraScript.relevo_cidade(mid.x, mid.z) - 0.8
			if i == 3 and s == n_seg / 2:
				_portao_muralha(mid, ang)
				continue
			var comp := dist / float(n_seg) + 0.35
			local(mid, ang)
			camada = 1
			caixa(Vector3(0.0, 2.4, 0.0), Vector3(comp, 6.4, 1.55), "a89382", 0.04)
			caixa(Vector3(0.0, 5.65, 0.08), Vector3(comp, 0.28, 1.85), "c8b098", 0.025)
			for m: int in 3:
				var mx := (m - 1) * (comp / 3.0)
				caixa(Vector3(mx, 6.20, 0.62), Vector3(0.66, 0.88, 0.44), "bfa68e", 0.02)
			camada = -1
			volta()

	for ti: int in [0, 2, 4, 6]:
		var tp := pontos[ti]
		local(tp)
		camada = 1
		torno(O, [-1.5, 2.55, 0.0, 2.45, 7.6, 2.15, 7.9, 2.42, 8.7, 2.42], "9e8979", 10)
		for k: int in 8:
			var a_k := float(k) * TAU / 8.0
			caixa(Vector3(cos(a_k) * 2.18, 9.05, sin(a_k) * 2.18), Vector3(0.62, 0.72, 0.52), "bfa78f", 0.02)
		camada = 3
		torno(O, [8.95, 2.75, 10.6, 1.55, 12.1, 0.16], BARRO[ti % BARRO.size()], 10)
		camada = 5
		tubo(Vector3(0.0, 12.0, 0.0), Vector3(0.0, 13.0, 0.0), 0.05, FERRO, 6, 0.015)
		camada = -1
		volta()

	juntar(pai, "MuralhaEncosta", 450.0)

func _portao_muralha(p: Vector3, ang: float) -> void:
	local(p, ang)
	camada = 1
	for sx: float in [-1.0, 1.0]:
		caixa(Vector3(sx * 2.45, 3.3, 0.0), Vector3(2.2, 8.2, 2.3), "9a8475", 0.05)
		caixa(Vector3(sx * 2.45, 7.55, 0.0), Vector3(2.45, 0.34, 2.55), "c8b098", 0.025)
		camada = 3
		torno(Vector3(sx * 2.45, 7.70, 0.0), [0.0, 1.68, 2.15, 0.14], BARRO[2], 8)
		camada = 1
	camada = 5
	caixa(Vector3(0.0, 1.75, -0.35), Vector3(2.8, 3.5, 0.35), "2c212c")
	camada = 1
	arco(Vector3(0.0, 2.15, 0.92), 1.38, 1.05, 1.95, 1.85, "b39b88", true, 10)
	caixa(Vector3(0.0, 5.35, 0.0), Vector3(3.1, 2.5, 1.9), "a89382", 0.04)
	for m: int in 3:
		caixa(Vector3((m - 1) * 0.95, 6.95, 0.72), Vector3(0.58, 0.78, 0.42), "c2a890", 0.02)
	camada = -1
	volta()

## Moinho de vento no alto da encosta direita com base em pedra (camada = 1) e velas giratorias.
func _construir_moinho(pai: Node3D, p: Vector3) -> Node3D:
	local(p, -0.24)
	# Base em pedra (camada = 1) e torre conica rebocada (camada = 0).
	camada = 1
	torno(O, [-1.6, 3.05, 0.8, 2.95, 1.1, 2.78], "958072", 12)
	camada = 0
	torno(O, [1.0, 2.74, 4.4, 2.32, 7.6, 1.96], CAL, 12)
	camada = -1
	torno(O, [7.45, 2.28, 7.75, 2.34], P, 12)
	camada = 3
	torno(O, [7.72, 2.46, 9.25, 1.38, 10.65, 0.14], BARRO[0], 12)
	camada = -1
	caixa(Vector3(0.0, 1.75, 2.66), Vector3(1.08, 1.85, 0.24), P, 0.02)
	caixa(Vector3(0.0, 4.95, 2.28), Vector3(0.85, 1.05, 0.20), AZ, 0.02)
	camada = 5
	caixa(Vector3(0.0, 4.95, 2.34), Vector3(0.54, 0.76, 0.14), "302434")
	camada = -1
	tubo(Vector3(0.0, 7.15, 1.55), Vector3(0.0, 7.15, 2.75), 0.24, ESC, 8)
	var hub_mundo := origem * Vector3(0.0, 7.15, 2.65)
	var bas_moinho := origem.basis
	volta()
	juntar(pai, "Moinho", 450.0)

	var no_velas := Node3D.new()
	no_velas.name = "VelasMoinhoEixo"
	no_velas.position = hub_mundo
	no_velas.basis = bas_moinho
	pai.add_child(no_velas)

	torno(O, [-0.18, 0.34, 0.18, 0.30], P, 8)
	for i: int in 4:
		local(O, Basis(Z, float(i) * PI * 0.5))
		viga(Vector3(0.0, 0.0, 0.0), Vector3(0.0, 4.95, 0.0), 0.14, ESC, 0.14, 0.01)
		viga(Vector3(0.76, 0.95, 0.02), Vector3(0.76, 4.82, 0.02), 0.07, P)
		for k: int in 7:
			var yk := 1.05 + float(k) * 0.62
			viga(Vector3(0.0, yk, 0.02), Vector3(0.78, yk, 0.02), 0.06, MEL)
		camada = 6
		dupla([
			Vector3(0.08, 1.08, 0.06),
			Vector3(0.78, 1.08, 0.12),
			Vector3(0.78, 4.78, 0.14),
			Vector3(0.08, 4.78, 0.06),
		], PANO)
		camada = -1
		volta()
	juntar(no_velas, "VelasMoinho", 450.0)
	return no_velas

## Farol pequeno de riscas vermelhas e creme (camada = 0) com base e galeria em pedra (camada = 1/8).
func _construir_farol(pai: Node3D, p: Vector3) -> void:
	local(p)
	camada = 8
	torno(O, [-2.6, 3.25, -1.35, 3.05], "7c6c65", 10)
	camada = 1
	torno(O, [-1.35, 3.05, 0.85, 2.72, 1.05, 2.52], "a69180", 10)

	camada = 0
	var cores_f := [CAL, "c73c28", CAL, "c73c28", CAL]
	var y_ini := 1.05
	var h_faixa := 1.65
	for i: int in 5:
		var y0 := y_ini + float(i) * h_faixa
		var y1 := y0 + h_faixa
		var r0 := lerpf(2.26, 1.48, float(i) / 5.0)
		var r1 := lerpf(2.26, 1.48, float(i + 1) / 5.0)
		torno(O, [y0, r0, y1, r1], cores_f[i], 12)
	camada = -1

	caixa(Vector3(0.0, 1.95, 2.15), Vector3(0.95, 1.65, 0.25), P, 0.02)

	var y_gal := y_ini + 5.0 * h_faixa
	camada = 1
	torno(O, [y_gal - 0.18, 1.48, y_gal + 0.18, 1.92, y_gal + 0.34, 1.92], "b59e88", 12)
	camada = 5
	for k: int in 10:
		var a0 := float(k) * TAU / 10.0
		var a1 := float(k + 1) * TAU / 10.0
		var q0 := Vector3(cos(a0) * 1.82, y_gal + 0.34, sin(a0) * 1.82)
		var q1 := Vector3(cos(a1) * 1.82, y_gal + 0.34, sin(a1) * 1.82)
		tubo(q0, q0 + Y * 0.82, 0.032, FERRO, 5)
		tubo(q0 + Y * 0.82, q1 + Y * 0.82, 0.032, FERRO, 5)
	torno(O, [y_gal + 0.34, 1.18, y_gal + 1.95, 1.18], "ffe182", 10)
	for k: int in 6:
		var ak := float(k) * TAU / 6.0
		tubo(Vector3(cos(ak) * 1.24, y_gal + 0.34, sin(ak) * 1.24), Vector3(cos(ak) * 1.24, y_gal + 1.98, sin(ak) * 1.24), 0.04, FERRO, 5)
	camada = 3
	torno(O, [y_gal + 1.95, 1.42, y_gal + 2.45, 1.15, y_gal + 3.05, 0.42, y_gal + 3.35, 0.10], "c73c28", 10)
	camada = 5
	tubo(Vector3(0.0, y_gal + 3.30, 0.0), Vector3(0.0, y_gal + 4.10, 0.0), 0.045, OURO, 6, 0.015)
	camada = -1
	volta()
	juntar(pai, "Farol", 450.0)

## Malha curva de vela enfunada com barriga ao vento e esteira arqueada (camada = 6).
func _vela_curva(larg_topo: float, larg_base: float, alt: float, barriga: float, z_off: float, y_topo: float) -> void:
	camada = 6
	var nx := 6
	var ny := 5
	for j: int in ny:
		var v0 := float(j) / float(ny)
		var v1 := float(j + 1) / float(ny)
		var tom := variar(PANO, 0.90 + 0.12 * sin(PI * (v0 + v1) * 0.5))
		for i: int in nx:
			var u0 := float(i) / float(nx)
			var u1 := float(i + 1) / float(nx)
			var p00 := _pt_vela(u0, v0, larg_topo, larg_base, alt, barriga, z_off, y_topo)
			var p10 := _pt_vela(u1, v0, larg_topo, larg_base, alt, barriga, z_off, y_topo)
			var p11 := _pt_vela(u1, v1, larg_topo, larg_base, alt, barriga, z_off, y_topo)
			var p01 := _pt_vela(u0, v1, larg_topo, larg_base, alt, barriga, z_off, y_topo)
			dupla([p00, p10, p11, p01], tom)
	camada = -1

func _pt_vela(u: float, v: float, lt: float, lb: float, alt: float, barriga: float, z_off: float, y_topo: float) -> Vector3:
	var half_w := lerpf(lt, lb, v) * (1.0 + 0.06 * sin(PI * v))
	var px := (u * 2.0 - 1.0) * half_w
	# Esteira inferior suavemente arqueada para cima no centro (sem retangulo rigido).
	var arco_pe := 0.34 * sin(PI * u) * v * v
	var py := y_topo - alt * v + arco_pe
	# Barriga tridimensional cheia ao vento: maior no centro vertical e horizontal.
	var bulge := barriga * sin(PI * v) * (0.48 + 0.52 * sin(PI * u))
	var pz := z_off + bulge + 0.18 * v
	return Vector3(px, py, pz)

## Vela triangular / bujarrona curvada ao vento (malha subdividida 4x4, camada = 6).
func _vela_triangular_curva(p_topo: Vector3, p_proa: Vector3, p_escota: Vector3, barriga_x: float) -> void:
	camada = 6
	var n := 4
	for j: int in n:
		var v0 := float(j) / float(n)
		var v1 := float(j + 1) / float(n)
		for i: int in n:
			var u0 := float(i) / float(n)
			var u1 := float(i + 1) / float(n)
			var q00 := _pt_tri(u0, v0, p_topo, p_proa, p_escota, barriga_x)
			var q10 := _pt_tri(u1, v0, p_topo, p_proa, p_escota, barriga_x)
			var q11 := _pt_tri(u1, v1, p_topo, p_proa, p_escota, barriga_x)
			var q01 := _pt_tri(u0, v1, p_topo, p_proa, p_escota, barriga_x)
			if j == 0:
				dupla([p_topo, q11, q01], PANO)
			else:
				dupla([q00, q10, q11, q01], variar(PANO, 0.93 + 0.08 * sin(PI * v0)))
	camada = -1

func _pt_tri(u: float, v: float, p_topo: Vector3, p_proa: Vector3, p_escota: Vector3, barriga_x: float) -> Vector3:
	var borda_a := p_topo.lerp(p_proa, v)
	var borda_b := p_topo.lerp(p_escota, v)
	var p := borda_a.lerp(borda_b, u)
	var k := sin(PI * v) * sin(PI * u)
	p.x += barriga_x * k
	p.z += 0.28 * k
	return p

## Veleiro grande ancorado ao largo com velas enfunadas em curva e enxarcias completas.
func _construir_veleiro(pai: Node3D, nome: String, p: Vector3, ang: float, cor_faixa: String, esc: float) -> void:
	local(p, Basis(Y, ang).scaled(Vector3.ONE * esc))
	var secs: Array = [
		[-7.2, 1.45, -0.85, 2.35],
		[-4.8, 2.35, -1.10, 1.75],
		[-1.0, 2.55, -1.15, 1.45],
		[3.2, 2.20, -1.05, 1.55],
		[6.4, 1.15, -0.75, 1.95],
		[8.6, 0.14, -0.25, 2.45],
	]
	for i: int in range(secs.size() - 1):
		var s0: Array = secs[i]
		var s1: Array = secs[i + 1]
		var z0: float = float(s0[0]); var w0: float = float(s0[1]); var yb0: float = float(s0[2]); var yt0: float = float(s0[3])
		var z1: float = float(s1[0]); var w1: float = float(s1[1]); var yb1: float = float(s1[2]); var yt1: float = float(s1[3])
		var ym0 := lerpf(yb0, yt0, 0.62)
		var ym1 := lerpf(yb1, yt1, 0.62)
		for sx: float in [-1.0, 1.0]:
			var b0 := Vector3(sx * w0 * 0.48, yb0, z0)
			var b1 := Vector3(sx * w1 * 0.48, yb1, z1)
			var m0 := Vector3(sx * w0, ym0, z0)
			var m1 := Vector3(sx * w1, ym1, z1)
			var t0 := Vector3(sx * w0 * 0.94, yt0, z0)
			var t1 := Vector3(sx * w1 * 0.94, yt1, z1)
			var g := Vector3(sx, -0.2, 0.0)
			face([b0, b1, m1, m0], ESC, g)
			face([m0, m1, t1, t0], cor_faixa if i % 2 == 1 else P, Vector3(sx, 0.2, 0.0))
		face([
			Vector3(-w0 * 0.92, yt0 - 0.12, z0),
			Vector3(w0 * 0.92, yt0 - 0.12, z0),
			Vector3(w1 * 0.92, yt1 - 0.12, z1),
			Vector3(-w1 * 0.92, yt1 - 0.12, z1),
		], MEL, Y)
	# Espelho de popa e castelo com janelas.
	caixa(Vector3(0.0, 1.35, -7.25), Vector3(2.85, 2.25, 0.26), ESC, 0.04)
	caixa(Vector3(0.0, 2.15, -5.85), Vector3(3.35, 1.05, 2.85), P, 0.03)
	camada = 5
	for jx: float in [-0.75, 0.0, 0.75]:
		caixa(Vector3(jx, 1.85, -7.38), Vector3(0.42, 0.56, 0.08), "ffdf84")
	camada = -1
	# Gurupes (mastro de proa) + estai de cabresto.
	tubo(Vector3(0.0, 2.05, 6.8), Vector3(0.0, 3.65, 12.4), 0.16, P, 7, 0.07)
	tubo(Vector3(0.0, 0.85, 8.1), Vector3(0.0, 3.35, 11.4), 0.03, ESC, 4)

	var mastros: Array = [
		[0.2, 14.8, 4.4, 2.28],
		[4.6, 11.6, 3.4, 1.88],
	]
	for mi: int in mastros.size():
		var m_spec: Array = mastros[mi]
		var mz: float = float(m_spec[0])
		var mh: float = float(m_spec[1])
		var mv: float = float(m_spec[2])
		var boca_m: float = float(m_spec[3])
		tubo(Vector3(0.0, 1.35, mz), Vector3(0.0, mh, mz), 0.22, P, 8, 0.085)
		caixa(Vector3(0.0, mh * 0.62, mz), Vector3(1.55, 0.22, 1.20), ESC, 0.03)
		# Duas vergas levemente braceadas com velas curvas de barriga ao vento.
		for k: int in 2:
			var yv := mh * (0.44 if k == 0 else 0.77)
			var lv := mv * (1.0 if k == 0 else 0.72)
			var hv := 3.65 if k == 0 else 2.55
			var barr := 1.25 if k == 0 else 0.88
			local(Vector3(0.0, 0.0, mz), 0.16 if mi == 0 else 0.20)
			tubo(Vector3(-lv, yv, 0.20), Vector3(lv, yv, 0.20), 0.095, MEL, 6, 0.068)
			_vela_curva(lv * 0.90, lv * 0.96, hv, barr, 0.24, yv - 0.06)
			# Amantilhos (cabos das pontas da verga ate o topo do mastro).
			for sx: float in [-1.0, 1.0]:
				tubo(Vector3(sx * lv * 0.92, yv, 0.20), Vector3(0.0, minf(mh - 0.3, yv + 2.8), 0.0), 0.020, ESC, 4)
			volta()

		# Enxarcias completas (4 cabos por bordo + degraus horizontais enfrechates + enxarcia superior).
		var y_base_e := 1.62
		var y_topo_e := mh * 0.62
		for sx: float in [-1.0, 1.0]:
			var z_cabos: Array[float] = [mz - 1.15, mz - 0.38, mz + 0.38, mz + 1.15]
			var bases: Array[Vector3] = []
			var topos: Array[Vector3] = []
			for ci: int in 4:
				var p_b := Vector3(sx * boca_m, y_base_e, z_cabos[ci])
				var p_t := Vector3(sx * 0.42, y_topo_e, mz + (float(ci) - 1.5) * 0.18)
				bases.append(p_b)
				topos.append(p_t)
				tubo(p_b, p_t, 0.036, ESC, 4)
			# Enfrechates (degraus horizontais da escada de corda).
			for r_i: int in range(1, 9):
				var fr := float(r_i) / 9.0
				var q_ini := bases[0].lerp(topos[0], fr)
				var q_fim := bases[3].lerp(topos[3], fr)
				tubo(q_ini, q_fim, 0.020, "5c3c28", 4)
			# Enxarcia superior do cesto de gavea ate o tope.
			tubo(Vector3(sx * 0.72, y_topo_e, mz - 0.22), Vector3(sx * 0.14, mh * 0.94, mz), 0.024, ESC, 4)
			tubo(Vector3(sx * 0.72, y_topo_e, mz + 0.22), Vector3(sx * 0.14, mh * 0.94, mz), 0.024, ESC, 4)

		# Flamula no topo do mastro acompanhando o vento que enfunou as velas (+Z).
		camada = 6
		dupla([
			Vector3(0.0, mh - 0.15, mz),
			Vector3(0.0, mh - 0.65, mz),
			Vector3(0.55, mh - 0.38, mz + 2.15),
		], cor_faixa)
		camada = -1

	# Estais longitudinais entre mastros, popa e proa.
	tubo(Vector3(0.0, 14.4, 0.2), Vector3(0.0, 2.35, -6.9), 0.036, ESC, 4)
	tubo(Vector3(0.0, 14.2, 0.2), Vector3(0.0, 11.2, 4.6), 0.036, ESC, 4)
	tubo(Vector3(0.0, 9.2, 0.2), Vector3(0.0, 3.8, 4.6), 0.030, ESC, 4)
	tubo(Vector3(0.0, 11.2, 4.6), Vector3(0.0, 3.60, 12.1), 0.036, ESC, 4)
	tubo(Vector3(0.0, 7.6, 4.6), Vector3(0.0, 3.05, 9.8), 0.030, ESC, 4)

	# Duas velas triangulares de proa (bujarronas) e vela de estai entre mastros, todas curvadas.
	_vela_triangular_curva(Vector3(0.0, 10.9, 4.8), Vector3(0.0, 3.68, 11.8), Vector3(0.25, 3.85, 6.8), 0.85)
	_vela_triangular_curva(Vector3(0.0, 7.4, 4.7), Vector3(0.0, 3.12, 9.6), Vector3(0.20, 3.30, 5.2), 0.62)
	_vela_triangular_curva(Vector3(0.0, 13.4, 0.4), Vector3(0.0, 5.6, 4.4), Vector3(0.25, 5.4, 1.0), 0.78)
	# Mezena curva na popa (retranca + carangueja + vela completa ligada ao mastro).
	tubo(Vector3(0.0, 3.35, 0.0), Vector3(0.0, 3.55, -6.2), 0.085, MEL, 6)
	tubo(Vector3(0.0, 8.85, 0.0), Vector3(0.0, 10.6, -4.4), 0.075, MEL, 6)
	_vela_triangular_curva(Vector3(0.0, 10.3, -4.2), Vector3(0.0, 3.55, -5.9), Vector3(0.0, 3.45, -0.3), 0.92)
	_vela_triangular_curva(Vector3(0.0, 8.85, -0.15), Vector3(0.0, 10.3, -4.2), Vector3(0.0, 3.45, -0.3), 0.78)
	volta()
	juntar(pai, nome, 450.0)

## Arvores costeiras na encosta usando tronco + folhagem de bosque.gd (copa.gdshader, sem cones de madeira).
func _construir_arvores_encosta(pai: Node3D) -> void:
	var bosque: Object = BosqueScript.new()
	# Superficie 0: tronco em madeira.
	torno(O, [-0.5, 0.24, 1.4, 0.19, 2.8, 0.13], "63422b", 6)
	var m_arvore := malha()
	# Superficie 1: copa folhosa construida com o material copa.gdshader de bosque.gd.
	var s := SurfaceTool.new()
	s.begin(Mesh.PRIMITIVE_TRIANGLES)
	var rf := RandomNumberGenerator.new()
	rf.seed = 5531
	var lobes: Array = [
		[Vector3(0.0, 3.2, 0.0), 1.45, 1.15, 22],
		[Vector3(0.0, 4.6, 0.0), 1.15, 1.10, 18],
		[Vector3(0.0, 5.8, 0.0), 0.72, 0.85, 12],
	]
	for li: int in lobes.size():
		var lb: Array = lobes[li]
		var meio: Vector3 = lb[0] as Vector3
		var rx: float = float(lb[1])
		var ry: float = float(lb[2])
		var nf: int = int(lb[3])
		for j: int in nf:
			var a := float(j) * 2.39996 + float(li) * 1.4
			var h := 1.0 - 2.0 * (float(j) + 0.5) / float(nf)
			var r := sqrt(maxf(0.0, 1.0 - h * h))
			var d := Vector3(r * cos(a), h, r * sin(a))
			var q := meio + Vector3(d.x * rx, d.y * ry, d.z * rx) * rf.randf_range(0.65, 1.0)
			var u_raw := d.cross(Vector3(0.11, 1.0, 0.05))
			var u_v := u_raw.normalized() if u_raw.length_squared() > 1e-6 else Vector3.RIGHT
			var w_v := d.cross(u_v).normalized()
			var n_raw := d * 0.55 + Y * 0.45
			var nrm := n_raw.normalized() if n_raw.length_squared() > 1e-6 else Vector3.UP
			var c_f := Color(clampf(0.28 + (q.y - 2.0) * 0.16, 0.1, 1.0), rf.randf(), 0.0)
			var tam := rf.randf_range(0.38, 0.56)
			for uv: Vector2 in [Vector2(0.0, 0.0), Vector2(1.0, 0.0), Vector2(0.0, 1.0), Vector2(1.0, 0.0), Vector2(1.0, 1.0), Vector2(0.0, 1.0)]:
				s.set_normal(nrm)
				s.set_color(c_f)
				s.set_uv(uv)
				s.add_vertex(q + (u_v * (2.0 * uv.x - 1.0) + w_v * (2.0 * uv.y - 1.0)) * tam)
	s.set_material(bosque.copa(false, true))
	s.commit(m_arvore)

	var poses: Array[Transform3D] = []
	for i: int in 44:
		var px := -46.0 + fposmod(float(i) * 19.7 + 7.3, 92.0)
		var pz := -16.0 - fposmod(float(i) * 13.9 + 5.1, 70.0)
		if ObraScript.na_calcada(px, pz, 6.2):
			continue
		if Vector2(px - 36.0, pz + 72.0).length() < 8.5:
			continue
		if px > 15.0 and px < 33.5 and pz < -64.0 and pz > -79.0:
			continue
		var py := ObraScript.relevo_cidade(px, pz)
		if py < 2.6:
			continue
		var esc := 0.78 + 0.50 * absf(sin(float(i) * 2.31))
		poses.append(Transform3D(Basis(Y, float(i) * 1.1).scaled(Vector3(esc, esc * 1.08, esc)), Vector3(px, py - 0.25, pz)))

	lote(pai, "ArvoresEncosta", m_arvore, poses, 450.0, false)
