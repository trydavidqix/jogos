extends "res://mundo/vila/pintor.gd"
## Fundo que se ve do mar: casario em degraus pela encosta em lote (MultiMesh),
## muralha com torres e portao, moinho com velas a rodar devagar, farol pequeno
## de riscas a esquerda do porto, dois veleiros grandes ancorados ao largo e
## arvores costeiras na encosta. Pouca geometria, silhueta trabalhada.

const ObraScript = preload("obra_cidade.gd")

func construir(pai: Node3D) -> Dictionary:
	rng.seed = 7723

	_construir_casario_encosta(pai)
	_construir_muralha_encosta(pai)
	var velas_moinho := _construir_moinho(pai, Vector3(36.0, ObraScript.relevo_cidade(36.0, -72.0) - 0.3, -72.0))
	_construir_farol(pai, Vector3(-34.0, ObraScript.relevo_cidade(-34.0, 10.0) - 0.25, 10.0))
	_construir_veleiro(pai, "Veleiro1", Vector3(-24.0, 0.0, 26.0), 0.56, "a63628", 1.05)
	_construir_veleiro(pai, "Veleiro2", Vector3(23.0, 0.0, 25.0), -0.66, AZ, 0.96)
	_construir_arvores_encosta(pai)

	return {"velas_moinho": velas_moinho}

## Casario em degraus pela encosta usando 3 prototipos leves em MultiMesh (lote).
func _construir_casario_encosta(pai: Node3D) -> void:
	var m0 := _prototipo_casa_encosta(5.4, 4.4, 5.2, CAL, AZ, "duas")
	var m1 := _prototipo_casa_encosta(6.4, 4.8, 4.6, CAL2, "356e45", "quatro")
	var m2 := _prototipo_casa_encosta(4.6, 4.2, 6.4, "f4e2c2", "2c6899", "duas")

	var poses0: Array[Transform3D] = []
	var poses1: Array[Transform3D] = []
	var poses2: Array[Transform3D] = []

	# Terracos em degraus pela encosta (z = -24 ate -80, x = -46 ate +46).
	var faixas_z: Array[float] = [-26.0, -36.0, -47.0, -58.0, -69.0, -79.0]
	var idx := 0
	for zi in faixas_z.size():
		var zb := faixas_z[zi]
		var x := -44.0 + float(zi % 2) * 3.8
		while x <= 44.0:
			var px := x + sin(idx * 2.13) * 1.4
			var pz := zb + cos(idx * 1.77) * 1.8
			x += 8.6
			idx += 1
			# Nao invade a calcada, a faixa das casas da rua, a praca, a ferraria nem o moinho.
			if ObraScript.na_calcada(px, pz, 8.8):
				continue
			if Vector2(px - 36.0, pz + 72.0).length() < 11.5:
				continue
			if px > 15.0 and px < 33.5 and pz < -63.0 and pz > -79.5:
				continue
			var py := ObraScript.relevo_cidade(px, pz)
			if py < 3.5:
				continue
			var ang := sin(idx * 1.37) * 0.28 + (0.18 if px < 0.0 else -0.18)
			var esc := 0.88 + 0.24 * absf(sin(idx * 3.11))
			var tr := Transform3D(Basis(Y, ang).scaled(Vector3.ONE * esc), Vector3(px, py - 0.45, pz))
			var tipo := idx % 3
			if tipo == 0:
				poses0.append(tr)
			elif tipo == 1:
				poses1.append(tr)
			else:
				poses2.append(tr)

	lote(pai, "CasarioEncosta0", m0, poses0, 260.0)
	lote(pai, "CasarioEncosta1", m1, poses1, 260.0)
	lote(pai, "CasarioEncosta2", m2, poses2, 260.0)

func _prototipo_casa_encosta(l: float, prof: float, h: float, cal: String, cor_j: String, telha_t: String) -> ArrayMesh:
	# Base profunda de pedra para assentar no declive da encosta sem nunca flutuar.
	caixa(Vector3(0.0, -1.6, 0.0), Vector3(l + 0.2, 3.6, prof + 0.2), "8e7a6d")
	# Corpo rebocado + beiral de madeira.
	caixa(Vector3(0.0, h * 0.5, 0.0), Vector3(l, h, prof), cal)
	caixa(Vector3(0.0, h + 0.08, 0.0), Vector3(l + 0.45, 0.18, prof + 0.45), ESC)
	# Janelas simples de bom contraste vistas de longe (portadas + vao escuro).
	var fz := prof * 0.5 + 0.04
	for sx in [-1.0, 1.0]:
		caixa(Vector3(sx * l * 0.25, h * 0.68, fz), Vector3(0.76, 1.05, 0.08), "302436")
		caixa(Vector3(sx * l * 0.25, h * 0.68, fz + 0.02), Vector3(1.18, 1.12, 0.05), cor_j)
		caixa(Vector3(sx * l * 0.25, h * 0.68, fz + 0.05), Vector3(0.62, 0.96, 0.04), "302436")
	# Faixa de enxaimel horizontal.
	caixa(Vector3(0.0, h * 0.44, fz), Vector3(l + 0.06, 0.16, 0.10), P)
	# Telhado leve em planos de barro (excelente silhueta, poucos triangulos).
	var th := 1.85
	var a := (l + 0.65) * 0.5
	var b := (prof + 0.65) * 0.5
	var c_barro := sorte(BARRO)
	if telha_t == "duas":
		var p_fl := Vector3(-a, h + 0.14, b)
		var p_fr := Vector3(a, h + 0.14, b)
		var p_bl := Vector3(-a, h + 0.14, -b)
		var p_br := Vector3(a, h + 0.14, -b)
		var c_l := Vector3(-a, h + 0.14 + th, 0.0)
		var c_r := Vector3(a, h + 0.14 + th, 0.0)
		face([p_fl, p_fr, c_r, c_l], c_barro, Vector3(0.0, 1.0, 1.0))
		face([p_br, p_bl, c_l, c_r], variar(c_barro, 0.88), Vector3(0.0, 1.0, -1.0))
		face([p_bl, p_fl, c_l], cal, -X)
		face([p_fr, p_br, c_r], cal, X)
		tubo(c_l, c_r, 0.14, BARRO[0], 6)
	else:
		var rec := minf(a * 0.45, b * 0.72)
		var p_fl := Vector3(-a, h + 0.14, b)
		var p_fr := Vector3(a, h + 0.14, b)
		var p_bl := Vector3(-a, h + 0.14, -b)
		var p_br := Vector3(a, h + 0.14, -b)
		var c_l := Vector3(-a + rec, h + 0.14 + th, 0.0)
		var c_r := Vector3(a - rec, h + 0.14 + th, 0.0)
		face([p_fl, p_fr, c_r, c_l], c_barro, Vector3(0.0, 1.0, 1.0))
		face([p_br, p_bl, c_l, c_r], variar(c_barro, 0.88), Vector3(0.0, 1.0, -1.0))
		face([p_bl, p_fl, c_l], variar(c_barro, 0.94), Vector3(-1.0, 1.0, 0.0))
		face([p_fr, p_br, c_r], variar(c_barro, 0.94), Vector3(1.0, 1.0, 0.0))
		tubo(c_l, c_r, 0.14, BARRO[0], 6)
	# Chamine simples coroando a silhueta.
	caixa(Vector3(a * 0.48, h + th * 0.75, -b * 0.25), Vector3(0.68, 1.9, 0.68), cal)
	caixa(Vector3(a * 0.48, h + th * 0.75 + 0.98, -b * 0.25), Vector3(0.84, 0.18, 0.84), BARRO[1])
	return malha()

## Muralha fortificada coroando a encosta com ameias, 4 torres e portao arqueado.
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
	for i in pontos.size():
		pontos[i].y = ObraScript.relevo_cidade(pontos[i].x, pontos[i].z) - 0.8

	# Cortinas de pedra entre os nos da muralha com ameias no topo.
	for i in range(pontos.size() - 1):
		var a := pontos[i]
		var b := pontos[i + 1]
		var dist := Vector2(b.x - a.x, b.z - a.z).length()
		var n_seg := maxi(3, ceili(dist / 3.4))
		var ang := atan2(b.x - a.x, b.z - a.z) - PI * 0.5
		for s in n_seg:
			var t0 := float(s) / float(n_seg)
			var t1 := float(s + 1) / float(n_seg)
			var mid := a.lerp(b, (t0 + t1) * 0.5)
			mid.y = ObraScript.relevo_cidade(mid.x, mid.z) - 0.8
			# Deixa o vao central para o portao da cidade perto de x = 5, z = -90.
			if i == 3 and s == n_seg / 2:
				_portao_muralha(mid, ang)
				continue
			var comp := dist / float(n_seg) + 0.35
			local(mid, -ang)
			caixa(Vector3(0.0, 2.4, 0.0), Vector3(comp, 6.4, 1.55), "a89382", 0.04)
			caixa(Vector3(0.0, 5.65, 0.08), Vector3(comp, 0.28, 1.85), "c8b098", 0.025)
			# Ameias (merloes) recortando a silhueta contra o ceu.
			for m in 3:
				var mx := (m - 1) * (comp / 3.0)
				caixa(Vector3(mx, 6.20, 0.62), Vector3(0.66, 0.88, 0.44), "bfa68e", 0.02)
			volta()

	# Quatro torres cilindricas/octogonais com telhado conico de barro.
	for ti: int in [0, 2, 4, 6]:
		var tp := pontos[ti]
		local(tp)
		torno(O, [-1.5, 2.55, 0.0, 2.45, 7.6, 2.15, 7.9, 2.42, 8.7, 2.42], "9e8979", 10)
		# Ameias e seteiras na coroa da torre.
		for k in 8:
			var a_k := k * TAU / 8.0
			caixa(Vector3(cos(a_k) * 2.18, 9.05, sin(a_k) * 2.18), Vector3(0.62, 0.72, 0.52), "bfa78f", 0.02)
		# Telhado conico de barro.
		torno(O, [8.95, 2.75, 10.6, 1.55, 12.1, 0.16], BARRO[ti % BARRO.size()], 10)
		camada = 5
		tubo(Vector3(0.0, 12.0, 0.0), Vector3(0.0, 13.0, 0.0), 0.05, FERRO, 6, 0.015)
		camada = -1
		volta()

	juntar(pai, "MuralhaEncosta", 280.0)

func _portao_muralha(p: Vector3, ang: float) -> void:
	local(p, -ang)
	# Duas torres gemeas de flanco + arco do portao + telhado de guarita.
	for sx in [-1.0, 1.0]:
		caixa(Vector3(sx * 2.45, 3.3, 0.0), Vector3(2.2, 8.2, 2.3), "9a8475", 0.05)
		caixa(Vector3(sx * 2.45, 7.55, 0.0), Vector3(2.45, 0.34, 2.55), "c8b098", 0.025)
		torno(Vector3(sx * 2.45, 7.70, 0.0), [0.0, 1.68, 2.15, 0.14], BARRO[2], 8)
	caixa(Vector3(0.0, 1.75, -0.35), Vector3(2.8, 3.5, 0.35), "2c212c")
	arco(Vector3(0.0, 2.15, 0.92), 1.38, 1.05, 1.95, 1.85, "b39b88", true, 10)
	caixa(Vector3(0.0, 5.35, 0.0), Vector3(3.1, 2.5, 1.9), "a89382", 0.04)
	for m in 3:
		caixa(Vector3((m - 1) * 0.95, 6.95, 0.72), Vector3(0.58, 0.78, 0.42), "c2a890", 0.02)
	volta()

## Moinho de vento no alto da encosta direita com velas separadas para rodar devagar.
func _construir_moinho(pai: Node3D, p: Vector3) -> Node3D:
	local(p, -0.24)
	# Base em pedra e torre conica branca.
	torno(O, [-1.6, 3.05, 0.8, 2.95, 1.1, 2.78], "958072", 12)
	torno(O, [1.0, 2.74, 4.4, 2.32, 7.6, 1.96], CAL, 12)
	# Galeria de madeira e cobertura conica de barro.
	torno(O, [7.45, 2.28, 7.75, 2.34], P, 12)
	torno(O, [7.72, 2.46, 9.25, 1.38, 10.65, 0.14], BARRO[0], 12)
	# Porta e janelinha voltadas para o porto.
	caixa(Vector3(0.0, 1.75, 2.66), Vector3(1.08, 1.85, 0.24), P, 0.02)
	caixa(Vector3(0.0, 4.95, 2.28), Vector3(0.85, 1.05, 0.20), AZ, 0.02)
	caixa(Vector3(0.0, 4.95, 2.34), Vector3(0.54, 0.76, 0.14), "302434")
	# Eixo das pas saindo do topo.
	tubo(Vector3(0.0, 7.15, 1.55), Vector3(0.0, 7.15, 2.75), 0.24, ESC, 8)
	var hub_mundo := origem * Vector3(0.0, 7.15, 2.65)
	var bas_moinho := origem.basis
	volta()
	juntar(pai, "Moinho", 300.0)

	# Velas do moinho em no proprio centrado no eixo para animacao suave em _process().
	var no_velas := Node3D.new()
	no_velas.name = "VelasMoinhoEixo"
	no_velas.position = hub_mundo
	no_velas.basis = bas_moinho
	pai.add_child(no_velas)

	torno(O, [-0.18, 0.34, 0.18, 0.30], P, 8)
	for i in 4:
		local(O, Basis(Z, i * PI * 0.5))
		# Haste principal de madeira.
		viga(Vector3(0.0, 0.0, 0.0), Vector3(0.0, 4.95, 0.0), 0.14, ESC, 0.14, 0.01)
		# Grade lateral de sarrafos.
		viga(Vector3(0.76, 0.95, 0.02), Vector3(0.76, 4.82, 0.02), 0.07, P)
		for k in 7:
			var yk := 1.05 + k * 0.62
			viga(Vector3(0.0, yk, 0.02), Vector3(0.78, yk, 0.02), 0.06, MEL)
		# Lona creme da vela (camada = 6).
		camada = 6
		dupla([
			Vector3(0.08, 1.08, 0.06),
			Vector3(0.78, 1.08, 0.12),
			Vector3(0.78, 4.78, 0.14),
			Vector3(0.08, 4.78, 0.06),
		], PANO)
		camada = -1
		volta()
	juntar(no_velas, "VelasMoinho", 300.0)
	return no_velas

## Farol pequeno de riscas vermelhas e creme no cabo rochoso a esquerda do porto.
func _construir_farol(pai: Node3D, p: Vector3) -> void:
	local(p)
	# Plinto de pedra (camada 8 junto a agua abaixo de y = 0,85).
	camada = 8
	torno(O, [-2.6, 3.25, -1.35, 3.05], "7c6c65", 10)
	camada = -1
	torno(O, [-1.35, 3.05, 0.85, 2.72, 1.05, 2.52], "a69180", 10)

	# Corpo conico com 5 faixas horizontais alternadas creme e vermelho.
	var cores_f := [CAL, "c73c28", CAL, "c73c28", CAL]
	var y_ini := 1.05
	var h_faixa := 1.65
	for i in 5:
		var y0 := y_ini + i * h_faixa
		var y1 := y0 + h_faixa
		var r0 := lerpf(2.26, 1.48, float(i) / 5.0)
		var r1 := lerpf(2.26, 1.48, float(i + 1) / 5.0)
		torno(O, [y0, r0, y1, r1], cores_f[i], 12)

	# Porta arqueada pequena na base do farol.
	caixa(Vector3(0.0, 1.95, 2.15), Vector3(0.95, 1.65, 0.25), P, 0.02)

	# Galeria saliente com guarda-corpo de ferro.
	var y_gal := y_ini + 5.0 * h_faixa
	torno(O, [y_gal - 0.18, 1.48, y_gal + 0.18, 1.92, y_gal + 0.34, 1.92], "b59e88", 12)
	camada = 5
	for k in 10:
		var a0 := k * TAU / 10.0
		var a1 := (k + 1) * TAU / 10.0
		var q0 := Vector3(cos(a0) * 1.82, y_gal + 0.34, sin(a0) * 1.82)
		var q1 := Vector3(cos(a1) * 1.82, y_gal + 0.34, sin(a1) * 1.82)
		tubo(q0, q0 + Y * 0.82, 0.032, FERRO, 5)
		tubo(q0 + Y * 0.82, q1 + Y * 0.82, 0.032, FERRO, 5)
	# Lanterna luminosa com montantes de ferro e cupula vermelha.
	torno(O, [y_gal + 0.34, 1.18, y_gal + 1.95, 1.18], "ffe182", 10)
	for k in 6:
		var ak := k * TAU / 6.0
		tubo(Vector3(cos(ak) * 1.24, y_gal + 0.34, sin(ak) * 1.24), Vector3(cos(ak) * 1.24, y_gal + 1.98, sin(ak) * 1.24), 0.04, FERRO, 5)
	camada = -1
	torno(O, [y_gal + 1.95, 1.42, y_gal + 2.45, 1.15, y_gal + 3.05, 0.42, y_gal + 3.35, 0.10], "c73c28", 10)
	camada = 5
	tubo(Vector3(0.0, y_gal + 3.30, 0.0), Vector3(0.0, y_gal + 4.10, 0.0), 0.045, OURO, 6, 0.015)
	camada = -1
	volta()
	juntar(pai, "Farol", 320.0)

## Veleiro grande ancorado ao largo (pouca geometria, silhueta elegante com 2 mastros).
func _construir_veleiro(pai: Node3D, nome: String, p: Vector3, ang: float, cor_faixa: String, esc: float) -> void:
	local(p, Basis(Y, ang).scaled(Vector3.ONE * esc))
	# Casco composto por secoes longitudinais ao longo do eixo Z (proa em +Z, popa em -Z).
	var secs: Array = [
		[-7.2, 1.45, -0.85, 2.35],
		[-4.8, 2.35, -1.10, 1.75],
		[-1.0, 2.55, -1.15, 1.45],
		[3.2, 2.20, -1.05, 1.55],
		[6.4, 1.15, -0.75, 1.95],
		[8.6, 0.14, -0.25, 2.45],
	]
	for i in range(secs.size() - 1):
		var s0: Array = secs[i]
		var s1: Array = secs[i + 1]
		var z0: float = float(s0[0]); var w0: float = float(s0[1]); var yb0: float = float(s0[2]); var yt0: float = float(s0[3])
		var z1: float = float(s1[0]); var w1: float = float(s1[1]); var yb1: float = float(s1[2]); var yt1: float = float(s1[3])
		var ym0 := lerpf(yb0, yt0, 0.62)
		var ym1 := lerpf(yb1, yt1, 0.62)
		for sx in [-1.0, 1.0]:
			var b0 := Vector3(sx * w0 * 0.48, yb0, z0)
			var b1 := Vector3(sx * w1 * 0.48, yb1, z1)
			var m0 := Vector3(sx * w0, ym0, z0)
			var m1 := Vector3(sx * w1, ym1, z1)
			var t0 := Vector3(sx * w0 * 0.94, yt0, z0)
			var t1 := Vector3(sx * w1 * 0.94, yt1, z1)
			var g := Vector3(sx, -0.2, 0.0)
			face([b0, b1, m1, m0], ESC, g)
			face([m0, m1, t1, t0], cor_faixa if i % 2 == 1 else P, Vector3(sx, 0.2, 0.0))
		# Conves superior.
		face([
			Vector3(-w0 * 0.92, yt0 - 0.12, z0),
			Vector3(w0 * 0.92, yt0 - 0.12, z0),
			Vector3(w1 * 0.92, yt1 - 0.12, z1),
			Vector3(-w1 * 0.92, yt1 - 0.12, z1),
		], MEL, Y)
	# Espelho de popa e castelo de popa com janelinhas douradas.
	caixa(Vector3(0.0, 1.35, -7.25), Vector3(2.85, 2.25, 0.26), ESC, 0.04)
	caixa(Vector3(0.0, 2.15, -5.85), Vector3(3.35, 1.05, 2.85), P, 0.03)
	for jx: float in [-0.75, 0.0, 0.75]:
		caixa(Vector3(jx, 1.85, -7.38), Vector3(0.42, 0.56, 0.08), "ffdf84")
	# Gurupes (mastro inclinado na proa).
	tubo(Vector3(0.0, 2.05, 6.8), Vector3(0.0, 3.65, 12.2), 0.16, P, 7, 0.07)

	# Mastro grande (centro) e mastro de proa com vergas, cestos de gavea e velas (camada = 6).
	var mastros: Array = [
		[0.2, 14.5, 4.4],
		[4.6, 11.4, 3.4],
	]
	for m_spec in mastros:
		var mz: float = float((m_spec as Array)[0])
		var mh: float = float((m_spec as Array)[1])
		var mv: float = float((m_spec as Array)[2])
		tubo(Vector3(0.0, 1.35, mz), Vector3(0.0, mh, mz), 0.22, P, 8, 0.09)
		# Cesto de gavea.
		caixa(Vector3(0.0, mh * 0.64, mz), Vector3(1.45, 0.22, 1.15), ESC, 0.03)
		# Duas vergas horizontais por mastro.
		for k in 2:
			var yv := mh * (0.42 if k == 0 else 0.76)
			var lv := mv * (1.0 if k == 0 else 0.72)
			tubo(Vector3(-lv, yv, mz + 0.18), Vector3(lv, yv, mz + 0.18), 0.095, MEL, 6, 0.07)
			# Vela panuda / semi-colhida (camada = 6) com barriga para o vento.
			camada = 6
			var hv := 3.1 if k == 0 else 2.2
			var top_l := Vector3(-lv * 0.92, yv - 0.06, mz + 0.22)
			var top_r := Vector3(lv * 0.92, yv - 0.06, mz + 0.22)
			var mid_l := Vector3(-lv * 0.94, yv - hv * 0.50, mz + 0.92)
			var mid_r := Vector3(lv * 0.94, yv - hv * 0.50, mz + 0.92)
			var bot_l := Vector3(-lv * 0.86, yv - hv, mz + 0.42)
			var bot_r := Vector3(lv * 0.86, yv - hv, mz + 0.42)
			dupla([top_l, top_r, mid_r, mid_l], PANO)
			dupla([mid_l, mid_r, bot_r, bot_l], variar(PANO, 0.95))
			camada = -1
		# Enxarcias laterais (cabos de apoio do mastro).
		for sx in [-1.0, 1.0]:
			tubo(Vector3(sx * 2.15, 1.55, mz - 0.4), Vector3(sx * 0.22, mh * 0.64, mz), 0.028, ESC, 4)
			tubo(Vector3(sx * 2.15, 1.55, mz + 0.4), Vector3(sx * 0.22, mh * 0.64, mz), 0.028, ESC, 4)
		# Flâmula no topo do mastro.
		camada = 6
		dupla([
			Vector3(0.0, mh - 0.15, mz),
			Vector3(0.0, mh - 0.65, mz),
			Vector3(0.45, mh - 0.40, mz - 1.95),
		], cor_faixa)
		camada = -1

	# Vela triangular de proa (bujarrona) e estai entre mastros.
	tubo(Vector3(0.0, 11.1, 4.6), Vector3(0.0, 3.60, 12.0), 0.032, ESC, 4)
	tubo(Vector3(0.0, 14.2, 0.2), Vector3(0.0, 11.1, 4.6), 0.032, ESC, 4)
	camada = 6
	dupla([
		Vector3(0.0, 10.6, 4.8),
		Vector3(0.0, 3.70, 11.6),
		Vector3(0.35, 3.85, 6.2),
	], PANO)
	camada = -1
	volta()
	juntar(pai, nome, 340.0)

## Ciprestes e pinheiros costeiros leves na encosta em MultiMesh (lote).
func _construir_arvores_encosta(pai: Node3D) -> void:
	# Prototipo cipreste mediterraneo (~92 tris).
	torno(O, [-0.5, 0.24, 1.2, 0.18], "63422b", 6)
	torno(O, [1.0, 0.55, 2.3, 1.12, 4.4, 0.88, 6.5, 0.42, 7.6, 0.08], "3d682a", 7)
	torno(O, [1.6, 0.95, 3.5, 1.05, 5.4, 0.62], "548231", 7)
	var m_cip := malha()

	var poses: Array[Transform3D] = []
	for i in 48:
		var px := -46.0 + fposmod(i * 19.7 + 7.3, 92.0)
		var pz := -16.0 - fposmod(i * 13.9 + 5.1, 72.0)
		if ObraScript.na_calcada(px, pz, 6.5):
			continue
		if Vector2(px - 36.0, pz + 72.0).length() < 8.5:
			continue
		if px > 16.0 and px < 32.0 and pz < -64.0 and pz > -78.0:
			continue
		var py := ObraScript.relevo_cidade(px, pz)
		if py < 2.6:
			continue
		var esc := 0.72 + 0.52 * absf(sin(i * 2.31))
		poses.append(Transform3D(Basis(Y, i * 1.1).scaled(Vector3(esc, esc * 1.12, esc)), Vector3(px, py - 0.2, pz)))

	lote(pai, "ArvoresEncosta", m_cip, poses, 250.0)
