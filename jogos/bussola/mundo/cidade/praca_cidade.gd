extends "res://mundo/vila/pintor.gd"
## Praca ao fundo da rua do mercado: fonte octogonal em pedra (camada 1), arvore
## com folhagem de bosque.gd (copa.gdshader), muros de enquadramento em pedra,
## falesia rochosa esculpida (tecnica de encosta.gd com planos partidos, fendas e
## tufos de relva) e fachada completa da ferraria.

const ObraScript = preload("obra_cidade.gd")
const BosqueScript = preload("res://mundo/vila/bosque.gd")

const MINERAL := ["9d9981", "858978", "828880", "95937f", "737970", "898778"]
const MATA := ["245a37", "387444", "438840", "729833", "567235"]

var _bosque: Object = null
var _relva_falesia: Array[Transform3D] = []
var _moitas_falesia: Array[Transform3D] = []

func construir(pai: Node3D) -> Dictionary:
	rng.seed = 6211
	_bosque = BosqueScript.new()
	_relva_falesia.clear()
	_moitas_falesia.clear()
	var colisoes: Array = []

	var m_fonte := _construir_fonte(pai, ObraScript.FONTE_POS)
	colisoes.append(m_fonte)

	var m_tronco := _construir_arvore(pai, ObraScript.ARVORE_POS)
	colisoes.append(m_tronco)

	var m_muros := _construir_enquadramento(pai)
	colisoes.append(m_muros)

	var ferr_res: Dictionary = _construir_ferraria(pai, ObraScript.FERRARIA_POS)
	colisoes.append(ferr_res["malha_col"])

	_construir_falesia(pai)

	return {
		"colisoes": colisoes,
		"fumaca_mm": ferr_res["fumaca_mm"],
		"chamine_topo": ferr_res["chamine_topo"],
	}

func _construir_fonte(pai: Node3D, p: Vector3) -> MeshInstance3D:
	local(p)
	# Toda a cantaria da fonte usa camada = 1 (pedra) para nao receber textura de madeira.
	camada = 1
	torno(O, [0.0, 2.38, 0.16, 2.34, 0.17, 2.15], "b89e86", 8)
	torno(O, [0.16, 2.12, 0.72, 2.12, 0.78, 2.22, 0.86, 2.18], "d8be9e", 8)
	torno(O, [0.18, 1.82, 0.64, 1.82], "5e6d70", 8)
	torno(O, [0.18, 0.56, 0.78, 0.44, 1.48, 0.34, 1.56, 0.92, 1.72, 1.02, 1.76, 0.94, 1.80, 0.30, 2.42, 0.24, 2.50, 0.52, 2.62, 0.56, 2.66, 0.46, 2.72, 0.16, 3.06, 0.10], "e2c9aa", 10)
	# Lamina de agua turquesa brilhante e 4 jorros em arco (camada = 5).
	camada = 5
	torno(O, [0.64, 1.84, 0.67, 1.84], "58b8cc", 12)
	torno(O, [1.73, 0.88, 1.75, 0.88], "79d4e3", 10)
	torno(O, [2.63, 0.44, 2.65, 0.44], "8ee0ec", 10)
	for i: int in 4:
		var ang := i * PI * 0.5 + PI * 0.25
		var d := Vector3(cos(ang), 0.0, sin(ang))
		var pts: Array = []
		for k: int in 7:
			var t := float(k) / 6.0
			pts.append(d * lerpf(0.26, 1.38, t) + Y * (2.54 + 0.14 * sin(t * PI) - 1.88 * t * t))
		fio(pts, 0.024, "b8f2fa", 5)
		bola(d * 1.38 + Y * 0.68, Vector3(0.14, 0.04, 0.14), "ddf9fc", 6)
	camada = -1
	volta()
	return juntar(pai, "FontePraca")

func _construir_arvore(pai: Node3D, p: Vector3) -> MeshInstance3D:
	# Parte com colisao: murete circular em pedra (camada = 1) + tronco e galhos em madeira.
	local(p)
	camada = 1
	torno(O, [0.0, 1.58, 0.36, 1.56, 0.42, 1.64], "b99e85", 12)
	camada = 0
	torno(O, [0.32, 1.34, 0.36, 1.34], "5c462f", 10)
	camada = -1
	# Tronco robusto e 5 galhos abertos.
	torno(O, [0.30, 0.56, 1.05, 0.43, 2.15, 0.37, 3.15, 0.31], "6c442a", 10)
	var pontas: Array[Vector3] = []
	for i: int in 5:
		var ang := i * TAU / 5.0 + 0.3
		var d := Vector3(cos(ang), 0.0, sin(ang))
		var p_meio := d * 2.05 + Y * (4.35 + 0.22 * sin(i * 2.1))
		var p_ponta := d * 2.85 + Y * 5.05 + Vector3(-d.z, 0.0, d.x) * 0.65
		tubo(d * 0.12 + Y * 2.75, p_meio, 0.19, "6c442a", 7, 0.09)
		tubo(d * 1.35 + Y * 3.80, p_ponta, 0.11, "7a4e30", 6, 0.05)
		pontas.append(p_meio)
		pontas.append(p_ponta)
	for fi: int in 6:
		var ang := fi * TAU / 6.0
		flor(Vector3(cos(ang) * 0.98, 0.40, sin(ang) * 0.98), 0.32)
	volta()
	var m_tronco := juntar(pai, "ArvoreTronco")

	# Copa de folhagem pintada com o shader e a construcao de folha de bosque.gd / encosta.gd.
	var s := SurfaceTool.new()
	s.begin(Mesh.PRIMITIVE_TRIANGLES)
	var rf := RandomNumberGenerator.new()
	rf.seed = 9417
	var centros: Array = [
		[Vector3(0.0, 5.55, 0.0), 1.85, 1.35, 95],
		[Vector3(0.15, 6.45, -0.10), 1.45, 1.05, 72],
	]
	for pi: int in pontas.size():
		var pt: Vector3 = pontas[pi]
		var raio_l := 1.50 if pi % 2 == 0 else 1.28
		var alt_l := 1.08 if pi % 2 == 0 else 0.95
		centros.append([pt + Vector3(0.0, 0.45, 0.0), raio_l, alt_l, 68])

	for ci: int in centros.size():
		var cl: Array = centros[ci]
		var meio: Vector3 = cl[0] as Vector3
		var rx: float = float(cl[1])
		var ry: float = float(cl[2])
		var n_folhas: int = int(cl[3])
		for j: int in n_folhas:
			var a := j * 2.39996 + float(ci) * 1.13
			var h := 1.0 - 2.0 * (float(j) + 0.5) / float(n_folhas)
			var r := sqrt(maxf(0.0, 1.0 - h * h))
			var d := Vector3(r * cos(a), h, r * sin(a))
			var k_r := rf.randf_range(0.58, 1.0)
			var q := meio + Vector3(d.x * rx, d.y * ry, d.z * rx) * k_r
			var u_raw := d.cross(Vector3(0.11, 1.0, 0.05))
			var u_v := u_raw.normalized() if u_raw.length_squared() > 1e-6 else Vector3.RIGHT
			var w_v := d.cross(u_v).normalized()
			var n_raw := d * 0.54 + (q - Vector3(0.0, 4.4, 0.0)) * 0.35 + Y * 0.35
			var nrm := n_raw.normalized() if n_raw.length_squared() > 1e-6 else Vector3.UP
			var c_h := clampf(0.28 + (q.y - 3.9) * 0.24 + 0.08 * sin(float(ci) * 2.7), 0.05, 1.0)
			var cor_f := Color(c_h, rf.randf(), 0.0)
			var tam := rf.randf_range(0.28, 0.46)
			for uv: Vector2 in [Vector2(0.0, 0.0), Vector2(1.0, 0.0), Vector2(0.0, 1.0), Vector2(1.0, 0.0), Vector2(1.0, 1.0), Vector2(0.0, 1.0)]:
				s.set_normal(nrm)
				s.set_color(cor_f)
				s.set_uv(uv)
				s.add_vertex(p + q + (u_v * (2.0 * uv.x - 1.0) + w_v * (2.0 * uv.y - 1.0)) * tam)

	var m_copa := s.commit()
	m_copa.surface_set_material(0, _bosque.copa(false, false))
	var inst_copa := MeshInstance3D.new()
	inst_copa.name = "ArvoreCopa"
	inst_copa.mesh = m_copa
	inst_copa.visibility_range_end = 160.0
	pai.add_child(inst_copa)
	return m_tronco

func _construir_enquadramento(pai: Node3D) -> MeshInstance3D:
	var y0 := ObraScript.Y_PRACA
	# Muro de jardim em pedra (camada = 1) e arco de escadaria a esquerda da ferraria.
	local(Vector3(13.2, y0, -74.0))
	camada = 1
	caixa(Vector3(0.0, 1.35, -0.35), Vector3(8.2, 2.9, 0.72), "c9b194")
	caixa(Vector3(0.0, 2.86, -0.35), Vector3(8.4, 0.22, 0.86), "d8be9e", 0.024)
	camada = -1
	fundacao(Vector3(0.0, 0.0, 0.04), 8.2, 1.1, 3)
	caixa(Vector3(0.0, 1.10, -0.25), Vector3(1.85, 2.20, 0.45), "342536")
	camada = 0
	arco(Vector3(0.0, 1.48, 0.06), 0.92, 0.56, 0.76, 0.34, CAL2, true, 10)
	camada = 1
	arco(Vector3(0.0, 1.48, 0.09), 0.92, 0.56, 0.09, 0.08, "8f7a6d", false, 10)
	camada = -1
	volta()

	# Muro oeste da praca em pedra (camada = 1) com banco de madeira.
	local(Vector3(9.0, y0, -63.5), PI * 0.5)
	camada = 1
	caixa(Vector3(0.0, 1.10, -0.36), Vector3(20.6, 2.30, 0.72), "ceb79b")
	caixa(Vector3(0.0, 2.30, -0.36), Vector3(20.8, 0.20, 0.86), "e0c8a8", 0.022)
	camada = -1
	fundacao(Vector3(0.0, 0.0, 0.04), 20.6, 0.95, 3)
	caixa(Vector3(1.5, 0.48, 0.42), Vector3(2.4, 0.12, 0.48), MEL, 0.016)
	for sx: float in [-0.95, 0.95]:
		caixa(Vector3(1.5 + sx, 0.24, 0.42), Vector3(0.18, 0.46, 0.44), P, 0.015)
	volta()

	# Casa mercantil fechando o lado leste da praca (reboco camada = 0).
	local(Vector3(34.8, y0, -61.5), -PI * 0.5)
	camada = 0
	caixa(Vector3(0.0, 2.85, -3.1), Vector3(14.0, 5.9, 6.2), CAL)
	camada = -1
	fundacao(Vector3(0.0, 0.0, 0.04), 14.0, 0.95, 3)
	caixa(Vector3(0.0, 2.95, 0.18), Vector3(14.2, 0.22, 0.48), ESC, 0.02)
	for jx: float in [-4.5, -1.5, 1.5, 4.5]:
		janela(Vector3(jx, 4.35, 0.04), AZ, 0.92)
		if absf(jx) > 2.0:
			janela(Vector3(jx, 1.65, 0.04), AZ, 0.90)
	local(Vector3(0.0, 0.02, 0.07))
	batente(AZ)
	porta(P)
	volta()
	telhado(Vector3(0.0, 5.88, -3.1), 14.8, 6.9, 2.25, 0.50, 2.6)
	chamine(Vector3(-4.2, 5.8, -4.6), 3.1, 0.82, CAL)
	volta()

	return juntar(pai, "PracaMuros")

func _construir_ferraria(pai: Node3D, p: Vector3) -> Dictionary:
	local(p)
	var h_par := 3.55

	# Piso interior de pedra (camada = 1).
	camada = 1
	caixa(Vector3(0.0, -0.06, -3.25), Vector3(11.1, 0.14, 6.6), "8e7a6d")

	# === PAREDE FRONTAL (z = 0,0) em reboco (camada = 0) com VAO ABERTO de 1,8 m ===
	camada = 0
	caixa(Vector3(-3.20, h_par * 0.5, -0.18), Vector3(4.60, h_par, 0.36), CAL)
	caixa(Vector3(3.20, h_par * 0.5, -0.18), Vector3(4.60, h_par, 0.36), CAL)
	caixa(Vector3(0.0, 2.925, -0.18), Vector3(1.80, 1.25, 0.36), CAL)
	camada = -1
	fundacao(Vector3(-3.20, 0.0, 0.02), 4.60, 0.86, 3)
	fundacao(Vector3(3.20, 0.0, 0.02), 4.60, 0.86, 3)
	# Moldura pesada em madeira escura da porta de 1,8 m.
	for sx: float in [-1.0, 1.0]:
		caixa(Vector3(sx * 0.99, 1.18, 0.02), Vector3(0.18, 2.36, 0.42), ESC, 0.018)
	caixa(Vector3(0.0, 2.40, 0.04), Vector3(2.32, 0.22, 0.46), ESC, 0.02)
	caixa(Vector3(0.0, 2.54, 0.06), Vector3(2.48, 0.09, 0.50), MEL, 0.014)
	janela(Vector3(3.35, 1.82, 0.04), "2f6340", 0.94)
	janela(Vector3(-3.35, 1.82, 0.04), "2f6340", 0.94)

	# === PAREDE LATERAL ESQUERDA (x = -5,5) com JANELA de 1,4 m, PEITORIL a 1,1 m ===
	camada = 0
	caixa(Vector3(-5.32, h_par * 0.5, -0.80), Vector3(0.36, h_par, 1.60), CAL)
	caixa(Vector3(-5.32, h_par * 0.5, -4.75), Vector3(0.36, h_par, 3.50), CAL)
	caixa(Vector3(-5.32, 0.55, -2.30), Vector3(0.36, 1.10, 1.40), CAL)
	caixa(Vector3(-5.32, 2.975, -2.30), Vector3(0.36, 1.15, 1.40), CAL)
	# Peitoril em pedra (camada = 1).
	camada = 1
	caixa(Vector3(-5.42, 1.07, -2.30), Vector3(0.54, 0.14, 1.66), "c8ae92", 0.02)
	camada = -1
	caixa(Vector3(-5.40, 2.46, -2.30), Vector3(0.50, 0.18, 1.72), ESC, 0.018)
	for sz: float in [-1.54, -3.06]:
		caixa(Vector3(-5.38, 1.75, sz), Vector3(0.42, 1.32, 0.14), P, 0.014)
	local(Vector3(-5.52, 0.0, -3.25), -PI * 0.5)
	fundacao(O, 6.5, 0.86, 3)
	volta()

	# === PAREDE TRASEIRA, LATERAL DIREITA E EMPENAS EM REBOCO (camada = 0) ===
	camada = 0
	caixa(Vector3(0.0, h_par * 0.5, -6.32), Vector3(11.0, h_par, 0.36), CAL)
	caixa(Vector3(5.32, h_par * 0.5, -3.25), Vector3(0.36, h_par, 6.50), CAL)
	for sx: float in [-1.0, 1.0]:
		var gx: float = sx * 5.42
		dupla([Vector3(gx, h_par, -6.4), Vector3(gx, h_par, 2.8), Vector3(gx, h_par + 2.35, -1.8)], CAL2)
	camada = -1
	caixa(Vector3(0.0, h_par - 0.12, 0.04), Vector3(11.2, 0.22, 0.16), ESC, 0.015)

	# === TELHEIRO DE TELHA + TELHADO PRINCIPAL ===
	for px: float in [-5.2, -2.2, 2.2, 5.2]:
		local(Vector3(px, 0.0, 2.80))
		camada = 1
		caixa(Vector3(0.0, 0.34, 0.0), Vector3(0.68, 0.68, 0.68), "8f7a6c", 0.04)
		caixa(Vector3(0.0, 0.72, 0.0), Vector3(0.74, 0.12, 0.74), "c9ae90", 0.02)
		camada = -1
		pilar(Vector3(0.0, 0.76, 0.0), h_par - 0.88, 0.28)
		viga(Vector3(0.0, h_par - 0.85, 0.0), Vector3(0.0, h_par - 0.12, -0.78), 0.14, P, 0.14, 0.012)
		var dir_mao := 1.0 if px < 0.0 else -1.0
		viga(Vector3(0.0, h_par - 0.85, 0.0), Vector3(dir_mao * 0.78, h_par - 0.12, 0.0), 0.14, P, 0.14, 0.012)
		volta()
	caixa(Vector3(0.0, h_par - 0.08, 2.80), Vector3(11.1, 0.26, 0.28), ESC, 0.02)
	for ix: int in 11:
		var rx := lerpf(-5.3, 5.3, float(ix) / 10.0)
		caixa(Vector3(rx, h_par + 0.05, -1.75), Vector3(0.15, 0.18, 9.6), P, 0.012)
	caixa(Vector3(0.0, h_par + 0.15, -1.75), Vector3(11.4, 0.16, 9.5), ESC)
	telhado(Vector3(0.0, h_par + 0.24, -1.75), 11.8, 10.0, 2.45, 0.46, 0.0)

	# === FORNALHA INTERIOR EM PEDRA (camada = 1) E COIFA EM REBOCO (camada = 0) ===
	camada = 1
	caixa(Vector3(0.0, 0.48, -5.05), Vector3(3.1, 0.96, 1.75), "8a7267", 0.03)
	for sx: float in [-1.0, 1.0]:
		caixa(Vector3(sx * 1.25, 1.55, -5.05), Vector3(0.56, 1.35, 1.45), "9a8274", 0.03)
	camada = -1
	fundacao(Vector3(0.0, 0.0, -4.15), 3.1, 0.95, 3)
	camada = 0
	caixa(Vector3(0.0, 2.34, -5.05), Vector3(3.25, 0.30, 1.65), CAL2, 0.024)
	faixa(anel(1.45, 0.78, 2.45, 0.04), anel(0.68, 0.56, 3.65, 0.04), "e4b587")
	camada = 5
	for i: int in 18:
		var bx := -0.88 + (i % 6) * 0.35 + sin(i * 2.4) * 0.06
		var bz := -4.85 + float(i / 6) * 0.28
		bola(Vector3(bx, 1.00, bz), Vector3(0.16, 0.09, 0.14), sorte(["ff5508", "ff9818", "e63210"]), 5)
	camada = -1

	# === CHAMINE DE PEDRA (camada = 1) SUBINDO ACIMA DO TELHADO ===
	var cham_local := Vector3(4.25, 0.0, -2.85)
	_chamine_pedra(cham_local, 9.15)
	volta()
	var m_col := juntar(pai, "Ferraria")

	# === DETALHES DA FERRARIA (sem colisao) ===
	local(p)
	for sx: float in [-1.0, 1.0]:
		local(Vector3(sx * 0.92, 0.04, 0.10), sx * -1.18)
		caixa(Vector3(-sx * 0.44, 1.12, 0.0), Vector3(0.88, 2.24, 0.09), P, 0.012)
		camada = 5
		for hy: float in [0.42, 1.82]:
			caixa(Vector3(-sx * 0.42, hy, 0.055), Vector3(0.80, 0.09, 0.03), FERRO)
		camada = -1
		volta()

	for sz: float in [-1.0, 1.0]:
		local(Vector3(-5.54, 1.75, -2.30 + sz * 0.72), sz * 0.42)
		caixa(Vector3(0.0, 0.0, sz * 0.32), Vector3(0.07, 1.24, 0.62), "2f6340", 0.014)
		for k: int in 6:
			caixa(Vector3(-0.04, -0.45 + k * 0.18, sz * 0.32), Vector3(0.04, 0.11, 0.50), "3d7a4f")
		volta()

	# Tabuleta em ferro forjado com silhueta de bigorna.
	local(Vector3(-5.25, 2.85, 3.05), -0.35)
	camada = 5
	viga(O, -X * 1.48, 0.052, FERRO)
	viga(Vector3(0.0, -0.58, 0.0), Vector3(-0.68, 0.0, 0.0), 0.042, FERRO)
	argola(Vector3(-0.66, 0.14, 0.0), 0.13, 0.022, FERRO, 10)
	for xc: float in [-0.55, -1.20]:
		tubo(Vector3(xc, 0.0, 0.0), Vector3(xc, -0.32, 0.0), 0.018, FERRO, 5)
	local(Vector3(-0.88, 0.0, 0.0))
	caixa(Vector3(0.0, -0.50, 0.0), Vector3(0.68, 0.16, 0.14), FERRO, 0.02)
	faixa(anel(0.22, 0.06, -0.82, 0.015), anel(0.14, 0.05, -0.58, 0.015), FERRO)
	tubo(Vector3(-0.32, -0.50, 0.0), Vector3(-0.66, -0.44, 0.0), 0.075, "5c5464", 6, 0.014)
	caixa(Vector3(0.0, -0.84, 0.0), Vector3(0.56, 0.08, 0.16), "5c5464", 0.012)
	volta()
	camada = -1
	volta()

	_bigorna_cepo(Vector3(-3.35, 0.0, 1.85))
	local(Vector3(3.40, 0.0, 1.72))
	barril(O, 0.94)
	camada = 5
	tubo(Y * 0.90, Y * 0.92, 0.28, "3e7f96", 12)
	camada = -1
	volta()
	barril(Vector3(4.32, 0.0, 1.92), 0.88)
	barril(Vector3(3.85, 0.0, 0.88), 0.96)
	for i: int in 3:
		var mp := Vector3(2.35 + i * 0.22, 0.0, 2.52)
		tubo(mp, mp + Vector3(0.04, 0.88, -0.08), 0.028, MEL, 6)
		camada = 5
		caixa(mp + Vector3(0.04, 0.86, -0.08), Vector3(0.24, 0.10, 0.10), FERRO, 0.015)
		camada = -1
	lampiao(Vector3(-1.35, 2.45, 0.10))
	lampiao(Vector3(1.35, 2.45, 0.10))
	volta()
	juntar(pai, "FerrariaDetalhes", 120.0)

	# === FUMACA DA CHAMINE (camada = 6, sem veios de madeira) ===
	var topo_cham := p + cham_local + Vector3(0.0, 9.25, 0.0)
	var m_puff := _malha_fumaca()
	var poses_f: Array[Transform3D] = []
	for k: int in 12:
		var u := float(k) / 12.0
		var esc := lerpf(0.36, 1.35, u)
		poses_f.append(Transform3D(Basis.IDENTITY.scaled(Vector3.ONE * esc), topo_cham + Vector3(u * 1.8, u * 5.2, -u * 0.8)))
	lote(pai, "FumacaChamine", m_puff, poses_f, 220.0, false)
	var mmi_f: MultiMeshInstance3D = pai.get_node("FumacaChamine") as MultiMeshInstance3D

	return {
		"malha_col": m_col,
		"fumaca_mm": mmi_f.multimesh if mmi_f != null else null,
		"chamine_topo": topo_cham,
	}

func _bigorna_cepo(pos: Vector3) -> void:
	local(pos, 0.35)
	torno(O, [0.0, 0.46, 0.56, 0.39, 0.62, 0.40], MEL, 12)
	for i: int in 10:
		var d := Vector3(cos(i * TAU / 10.0), 0.0, sin(i * TAU / 10.0))
		tubo(d * 0.44, d * 0.38 + Y * 0.58, 0.024, P, 4)
	camada = 5
	caixa(Y * 0.68, Vector3(0.66, 0.12, 0.40), FERRO, 0.022)
	faixa(anel(0.28, 0.17, 0.73, 0.026), anel(0.15, 0.11, 0.88, 0.018), FERRO)
	faixa(anel(0.15, 0.11, 0.88, 0.018), anel(0.36, 0.16, 1.03, 0.02), "504757")
	caixa(Y * 1.08, Vector3(0.86, 0.13, 0.36), "736770", 0.024)
	tubo(Vector3(-0.42, 1.04, 0.0), Vector3(-0.92, 1.11, 0.0), 0.125, "605764", 8, 0.016)
	camada = -1
	volta()

func _chamine_pedra(pos: Vector3, alt: float) -> void:
	local(pos)
	var paleta := ["b8997e", "a68872", "c8aa8c", "8f7769", "d4b898", "998173"]
	# Todo o fuste de alvenaria usa camada = 1 (pedra).
	camada = 1
	faixa(anel(1.18, 1.18, 0.0, 0.08), anel(0.62, 0.62, alt - 0.85, 0.06), paleta[0])
	var fiadas := 14
	for j: int in fiadas:
		var t0 := float(j) / float(fiadas)
		var r0 := lerpf(1.22, 0.66, t0)
		var y0 := t0 * (alt - 0.85)
		var h_f := (alt - 0.85) / float(fiadas)
		for side: int in 4:
			local(O, side * PI * 0.5)
			var n_bl := 3 if r0 > 0.90 else 2
			for k: int in n_bl:
				var w := (r0 * 1.92) / float(n_bl)
				var bx := -r0 * 0.96 + (k + 0.5) * w
				caixa(Vector3(bx, y0 + h_f * 0.5, r0 - 0.04), Vector3(w - 0.03, h_f - 0.03, 0.16), sorte(paleta), 0.02)
			volta()
	# Coroa em barro/tijolo (camada = 3) e cobertura de telhas.
	camada = 3
	caixa(Y * (alt - 0.82), Vector3(1.52, 0.16, 1.52), "9a4a2b", 0.024)
	caixa(Y * (alt - 0.14), Vector3(1.54, 0.12, 1.54), "9a4a2b", 0.02)
	camada = 5
	caixa(Y * (alt - 0.48), Vector3(0.92, 0.56, 0.92), "382732")
	camada = -1
	for sx: float in [-0.56, 0.56]:
		for sz: float in [-0.56, 0.56]:
			caixa(Vector3(sx, alt - 0.48, sz), Vector3(0.22, 0.58, 0.22), sorte(BARRO), 0.016)
	for i: int in 5:
		telha(Vector3(-0.56 + i * 0.28, alt - 0.05, 0.78), Vector3(-0.56 + i * 0.28, alt - 0.05, -0.78), 0.14, sorte(BARRO), 4)
	volta()

func _malha_fumaca() -> ArrayMesh:
	camada = 6
	bola(O, Vector3(0.55, 0.45, 0.55), "e8e2d8", 6)
	bola(Vector3(0.24, 0.16, 0.10), Vector3(0.38, 0.34, 0.38), "f4efe8", 5)
	bola(Vector3(-0.22, -0.10, -0.12), Vector3(0.36, 0.30, 0.36), "d9d2c7", 5)
	camada = -1
	return malha()

# === FALESIA ROCHOSA ATRAS DA PRACA (tecnica de encosta.gd: estratos, fendas, relevo 1..3 m, relva e moitas) ===
func _estrato(baixo: Array, alto: Array, cores_face: Array, grau: float, estante: bool) -> void:
	var ultima: Array = baixo
	var niveis: Array[float]
	if is_equal_approx(grau, 0.62) and estante:
		niveis = [0.23, 0.31, 0.34, 0.72, 0.81, 0.85, 1.0]
	elif estante:
		niveis = [0.57, 0.79, 1.0]
	else:
		niveis = [1.0]
	for k: float in niveis:
		var linha: Array = []
		for i: int in 8:
			var v0: Vector3 = baixo[i] as Vector3
			var v1: Vector3 = alto[i] as Vector3
			var q: Vector3 = v0.lerp(v1, k)
			if k < 1.0:
				var fase := sin(v0.x * 1.63 + v0.z * 0.82 + q.y * 0.37)
				q.y += 0.24 * fase
				var friso := 1.074
				if is_equal_approx(k, 0.31) or is_equal_approx(k, 0.81) or is_equal_approx(k, 0.57):
					friso = 1.18
				elif is_equal_approx(k, 0.34) or is_equal_approx(k, 0.85) or is_equal_approx(k, 0.79):
					friso = 0.91
				q = Vector3(q.x * (friso + 0.08 * fase), q.y, q.z * (friso + 0.09 * cos(q.y + float(i))))
			linha.append(q)
		var eh_patamar := is_equal_approx(k, 0.34) or is_equal_approx(k, 0.85) or is_equal_approx(k, 0.79)
		var eh_sombra := is_equal_approx(k, 0.31) or is_equal_approx(k, 0.81) or is_equal_approx(k, 0.57)
		for i: int in 8:
			var j: int = (i + 1) % 8
			var guia := Vector3(cos((float(i) + 0.5) * PI / 4.0), 0.0, sin((float(i) + 0.5) * PI / 4.0))
			var brilho := 1.28 if eh_patamar else (0.68 if eh_sombra else 1.0)
			var tom := variar(cores_face[i], brilho)
			face([ultima[i], ultima[j], linha[i]], tom, guia)
			face([linha[i], ultima[j], linha[j]], variar(tom, 1.03), guia)
			if eh_patamar and (i + int((linha[i] as Vector3).y * 5.0)) % 2 == 0:
				var raiz: Vector3 = origem * ((ultima[i] as Vector3).lerp(linha[i] as Vector3, 0.48))
				if raiz.y > ObraScript.Y_PRACA + 1.0:
					_relva_falesia.append(Transform3D(Basis(Y, raiz.x * 2.1 + raiz.y).scaled(Vector3.ONE * 1.45), raiz - Y * 0.04))
		ultima = linha

func _pedra_falesia(p: Vector3, l: float, h: float, verde: bool = true, escarpa: bool = true) -> void:
	local(p, rng.randf() * TAU)
	var d := Vector3(rng.randf_range(-0.24, 0.24), 0.0, rng.randf_range(-0.26, 0.26))
	var a: Array = []
	var ks: Array[float] = [0.0, 0.62, 0.86, 1.0]
	for k: float in ks:
		var b: Array = []
		for i: int in 8:
			var u := float(i) * PI / 4.0
			var r: float = l * (1.10 - 0.28 * k * k - (0.18 if is_equal_approx(k, 1.0) else 0.0)) * rng.randf_range(0.84, 1.18)
			b.append(Vector3(r * cos(u), h * k + rng.randf_range(-0.05, 0.05) * l, r * sin(u)) + d * k * l)
		if not a.is_empty():
			var tintas_rocha: Array = []
			for i: int in 8:
				tintas_rocha.append(sorte(MINERAL))
			camada = 8
			_estrato(a, b, tintas_rocha, k, escarpa or h > 4.5)
		a = b
	face(a, sorte(MATA if verde else MINERAL), Y)
	if verde:
		for i: int in 8:
			var ai: Vector3 = a[i] as Vector3
			var ao: Vector3 = a[(i + 4) % 8] as Vector3
			var raiz: Vector3 = origem * (ai * 0.80 + ao * 0.20)
			_relva_falesia.append(Transform3D(Basis(Y, raiz.x * 5.7).scaled(Vector3.ONE * 1.35), raiz - Y * 0.05))
	camada = -1
	volta()

func _moita_falesia(p: Vector3, raio: float, alto: float) -> void:
	_moitas_falesia.append(Transform3D(Basis(Y, p.x * 0.81 + p.z).scaled(Vector3(raio, alto, raio)), p))

func _folhagem_falesia(n: int) -> ArrayMesh:
	var s := SurfaceTool.new()
	s.begin(Mesh.PRIMITIVE_TRIANGLES)
	var fonte := RandomNumberGenerator.new()
	fonte.seed = 4711
	for ramo: int in 4:
		var meio := Vector3(0.44 * cos(float(ramo) * TAU / 3.0), -0.07, 0.42 * sin(float(ramo) * TAU / 3.0)) if ramo != 3 else Vector3(0.04, 0.35, 0.04)
		for j: int in n:
			var a := float(j) * 2.39996 + float(ramo)
			var h := 1.0 - 2.0 * (float(j) + 0.5) / float(n)
			var r := sqrt(maxf(0.0, 1.0 - h * h))
			var d := Vector3(r * cos(a), h, r * sin(a))
			var p_f := meio + d * fonte.randf_range(0.37, 0.54)
			var u_raw := d.cross(Vector3(0.11, 1.0, 0.05))
			var u_v := u_raw.normalized() if u_raw.length_squared() > 1e-6 else Vector3.RIGHT
			var w_v := d.cross(u_v).normalized()
			var n_raw := d * 0.54 + p_f + Y * 0.33
			var nrm := n_raw.normalized() if n_raw.length_squared() > 1e-6 else Vector3.UP
			var cor_f := Color(clampf(0.39 + p_f.y * 0.55 + 0.08 * sin(float(ramo) * 3.1), 0.0, 1.0), fonte.randf(), 0.0)
			var l_f := fonte.randf_range(0.20, 0.29)
			for uv: Vector2 in [Vector2(0.0, 0.0), Vector2(1.0, 0.0), Vector2(0.0, 1.0), Vector2(1.0, 0.0), Vector2(1.0, 1.0), Vector2(0.0, 1.0)]:
				s.set_normal(nrm)
				s.set_color(cor_f)
				s.set_uv(uv)
				s.add_vertex(p_f + (u_v * (2.0 * uv.x - 1.0) + w_v * (2.0 * uv.y - 1.0)) * l_f)
	var m := s.commit()
	m.surface_set_material(0, _bosque.copa(false, true))
	return m

func _construir_falesia(pai: Node3D) -> void:
	# Paredao rochoso continuo atras da praca e da ferraria (x = -4..+44, z = -76..-81),
	# a frente do terreno recuado, com contrafortes fendidos, saliencias de 1 a 3 m e relva.
	var y_base := ObraScript.Y_PRACA - 0.8
	for i: int in 24:
		var t := float(i) / 23.0
		var x := lerpf(-4.0, 44.0, t)
		# Atras da ferraria (x = 18.0..31.5), recua para limpar a parede traseira (z = -76.0) e o telhado (-76.25).
		var atras_ferr := x > 18.0 and x < 31.5
		var recuo_ferr := 2.6 if atras_ferr else 0.0
		var z := -76.8 - recuo_ferr + sin(float(i) * 1.37) * 0.95
		var y_topo := maxf(ObraScript.relevo_cidade(x, -86.5), ObraScript.relevo_cidade(x, z - 6.0)) + rng.randf_range(0.6, 2.0)
		var h := maxf(12.5, y_topo - y_base)
		var larg := rng.randf_range(2.0, 2.8) if atras_ferr else rng.randf_range(2.2, 3.1)
		_pedra_falesia(Vector3(x, y_base, z), larg, h, true, true)

		# Contrafortes fendidos com planos partidos projetando 1 a 3 m a frente da rocha.
		var tom: String = sorte(["656e6b", "858a79", "7f8578", "888571"])
		for lado: float in [-1.0, 1.0]:
			var z_pe := minf(z + larg * 0.86, -77.6 if atras_ferr else -75.9)
			var pe := Vector3(x + lado * 0.72, y_base + 0.5, z_pe)
			var alto := Vector3(x + lado * 0.52, y_base + h - rng.randf_range(0.8, 2.6), z + larg * 0.58)
			var dobra := pe.lerp(alto, rng.randf_range(0.45, 0.66)) + Z * (0.62 if atras_ferr else 0.95) + X * 0.42 * sin(float(i) * 0.74)
			var pontos: Array[Vector3] = [
				pe - X * 0.85, pe + Z * 0.55, pe + X * 0.72,
				dobra - X * 0.62, dobra + Z * 0.65, dobra + X * 0.54,
				alto - X * 0.42, alto + Z * 0.30, alto + X * 0.52,
			]
			for k: int in 9:
				var ang := 1.44 * float(i) + lado * 0.38 + float(k) * 1.38
				pontos[k] += Vector3(0.40 * cos(ang), 0.72 * sin(ang), 0.35 * sin(ang * 0.74))
			camada = 8
			for j: int in [0, 3]:
				for k: int in 2:
					var f_i: int = j + k
					var p0: Vector3 = pontos[f_i]
					var p1: Vector3 = pontos[f_i + 1]
					var p2: Vector3 = pontos[f_i + 4]
					var p3: Vector3 = pontos[f_i + 3]
					var frac := 0.36 + 0.14 * sin(x * 0.55 + float(j))
					var pa := p0.lerp(p3, frac) + Z * 0.24
					var pb := p1.lerp(p2, frac) + Z * 0.24
					var vinco := Vector3(0.11, 0.22, -0.22)
					var mineral: String = tom if k == 0 else "989581"
					face([p0, p1, pb, pa], mineral, Z)
					face([pa, pb, pb + vinco, pa + vinco], "aca78d", Y + Z)
					face([pa + vinco, pb + vinco, p2, p3], variar(mineral, 0.86), Z)
			camada = -1
			_moita_falesia(Vector3(alto.x, y_base + h - 0.35, z + 0.45), larg * 0.85, 1.05)

		# Patamar intermediario escalonado com tufo verde em metade das colunas (fora do telhado da ferraria).
		if i % 2 == 0 and not atras_ferr:
			var nivel := h * rng.randf_range(0.42, 0.64)
			var p_pat := Vector3(x + 0.35, y_base + nivel, minf(z + larg * 0.95, -76.2))
			_pedra_falesia(Vector3(p_pat.x, y_base, p_pat.z), 1.85, nivel, true, true)
			_moita_falesia(p_pat + Vector3(0.0, 0.15, 0.35), 1.75, 0.92)

	# Escarpa lateral esquerda atras do muro oeste da praca e da arvore (x = 4..7, z = -75..-61).
	for i: int in 5:
		var pz := -74.5 + float(i) * 3.2
		var px := 5.6 + sin(float(i) * 1.5) * 0.9
		var yb := ObraScript.Y_PRACA - 0.8
		var h_o := rng.randf_range(8.5, 12.0)
		_pedra_falesia(Vector3(px, yb, pz), rng.randf_range(1.9, 2.5), h_o, true, true)
		_moita_falesia(Vector3(px + 0.5, yb + h_o - 0.3, pz), 1.8, 0.95)

	# Escarpa lateral direita acima da casa leste da praca (x = 38..48, z = -72..-56).
	for i: int in 6:
		var pz := -72.0 + float(i) * 3.1
		var px := 42.5 + sin(float(i) * 1.3) * 1.5
		var yb := ObraScript.relevo_cidade(px, pz) - 4.5
		_pedra_falesia(Vector3(px, yb, pz), rng.randf_range(2.2, 3.0), rng.randf_range(9.5, 13.5), true, true)
		_moita_falesia(Vector3(px - 0.6, yb + 10.5, pz), 2.1, 1.15)

	juntar(pai, "FalesiaPraca", 240.0, false)
	if not _relva_falesia.is_empty():
		lote(pai, "RelvaFalesia", _bosque.tufo(true), _relva_falesia, 150.0, false)
	if not _moitas_falesia.is_empty():
		lote(pai, "MoitasFalesia", _folhagem_falesia(54), _moitas_falesia, 180.0, false)
