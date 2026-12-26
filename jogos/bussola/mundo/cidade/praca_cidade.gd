extends "res://mundo/vila/pintor.gd"
## Praca ao fundo da rua do mercado: fonte octogonal de pedra, arvore frondosa,
## muros/casas de enquadramento e fachada completa da ferraria (telheiro de telha,
## chamine de pedra a fumegar, porta larga de 1,8 m aberta, janela lateral de 1,4 m
## com peitoril a 1,1 m, tabuleta com bigorna, bigorna e barris ca fora).

const ObraScript = preload("obra_cidade.gd")

func construir(pai: Node3D) -> Dictionary:
	rng.seed = 6211
	var colisoes: Array = []

	var m_fonte := _construir_fonte(pai, ObraScript.FONTE_POS)
	colisoes.append(m_fonte)

	var m_tronco := _construir_arvore(pai, ObraScript.ARVORE_POS)
	colisoes.append(m_tronco)

	var m_muros := _construir_enquadramento(pai)
	colisoes.append(m_muros)

	var ferr_res: Dictionary = _construir_ferraria(pai, ObraScript.FERRARIA_POS)
	colisoes.append(ferr_res["malha_col"])

	return {
		"colisoes": colisoes,
		"fumaca_mm": ferr_res["fumaca_mm"],
		"chamine_topo": ferr_res["chamine_topo"],
	}

func _construir_fonte(pai: Node3D, p: Vector3) -> MeshInstance3D:
	local(p)
	# Degrau octogonal e bacia de pedra clara.
	torno(O, [0.0, 2.38, 0.16, 2.34, 0.17, 2.15], "b89e86", 8)
	torno(O, [0.16, 2.12, 0.72, 2.12, 0.78, 2.22, 0.86, 2.18], "d8be9e", 8)
	# Interior escuro da bacia e lamina de agua turquesa brilhante.
	torno(O, [0.18, 1.82, 0.64, 1.82], "3e6875", 8)
	camada = 5
	torno(O, [0.64, 1.84, 0.67, 1.84], "58b8cc", 12)
	camada = -1
	# Coluna central esculpida com duas tacas sobrepostas.
	torno(O, [0.18, 0.56, 0.78, 0.44, 1.48, 0.34, 1.56, 0.92, 1.72, 1.02, 1.76, 0.94, 1.80, 0.30, 2.42, 0.24, 2.50, 0.52, 2.62, 0.56, 2.66, 0.46, 2.72, 0.16, 3.06, 0.10], "e2c9aa", 10)
	# Agua nas tacas e 4 jorros em arco caindo na bacia.
	camada = 5
	torno(O, [1.73, 0.88, 1.75, 0.88], "79d4e3", 10)
	torno(O, [2.63, 0.44, 2.65, 0.44], "8ee0ec", 10)
	for i in 4:
		var ang := i * PI * 0.5 + PI * 0.25
		var d := Vector3(cos(ang), 0.0, sin(ang))
		var pts: Array = []
		for k in 7:
			var t := float(k) / 6.0
			pts.append(d * lerpf(0.26, 1.38, t) + Y * (2.54 + 0.14 * sin(t * PI) - 1.88 * t * t))
		fio(pts, 0.024, "b8f2fa", 5)
		bola(d * 1.38 + Y * 0.68, Vector3(0.14, 0.04, 0.14), "ddf9fc", 6)
	camada = -1
	volta()
	return juntar(pai, "FontePraca")

func _construir_arvore(pai: Node3D, p: Vector3) -> MeshInstance3D:
	# Parte com colisao: murete circular de pedra + tronco principal.
	local(p)
	torno(O, [0.0, 1.58, 0.36, 1.56, 0.42, 1.64], "b99e85", 12)
	torno(O, [0.32, 1.34, 0.36, 1.34], "5c462f", 10)
	# Tronco robusto e nodoso.
	torno(O, [0.30, 0.58, 1.05, 0.44, 2.15, 0.38, 3.15, 0.33], "6c442a", 10)
	for i in 5:
		var ang := i * TAU / 5.0 + 0.3
		var d := Vector3(cos(ang), 0.0, sin(ang))
		tubo(d * 0.12 + Y * 2.75, d * 2.15 + Y * (4.45 + 0.25 * sin(i * 2.1)), 0.19, "6c442a", 7, 0.09)
		tubo(d * 1.45 + Y * 3.85, d * 2.85 + Y * 5.05 + Vector3(-d.z, 0.0, d.x) * 0.65, 0.11, "7a4e30", 6, 0.05)
	volta()
	var m_tronco := juntar(pai, "ArvoreTronco")

	# Copa frondosa pintada + flores na floreira (sem colisao).
	local(p)
	var verdes := ["4d7829", "608e31", "77a33a", "3f6623", "86ae42"]
	var blocos: Array = [
		[Vector3(0.0, 5.45, 0.0), Vector3(2.35, 1.55, 2.35)],
		[Vector3(1.85, 4.75, 0.75), Vector3(1.75, 1.25, 1.65)],
		[Vector3(-1.95, 4.85, 0.55), Vector3(1.85, 1.30, 1.75)],
		[Vector3(0.65, 4.95, -1.85), Vector3(1.80, 1.28, 1.70)],
		[Vector3(-0.95, 4.65, -1.65), Vector3(1.65, 1.20, 1.60)],
		[Vector3(0.25, 4.70, 1.95), Vector3(1.75, 1.22, 1.65)],
		[Vector3(-1.35, 5.65, -0.55), Vector3(1.45, 1.15, 1.45)],
		[Vector3(1.25, 5.75, -0.45), Vector3(1.40, 1.10, 1.40)],
		[Vector3(0.10, 6.25, 0.15), Vector3(1.55, 1.05, 1.55)],
	]
	for bi in blocos.size():
		var b: Array = blocos[bi]
		bola(b[0] as Vector3, b[1] as Vector3, verdes[bi % verdes.size()], 8)
	for fi in 6:
		var ang := fi * TAU / 6.0
		flor(Vector3(cos(ang) * 0.95, 0.42, sin(ang) * 0.95), 0.34)
	volta()
	juntar(pai, "ArvoreCopa", 140.0)
	return m_tronco

func _construir_enquadramento(pai: Node3D) -> MeshInstance3D:
	var y0 := ObraScript.Y_PRACA
	# Muro de jardim e arco de escadaria a esquerda da ferraria (z = -74.0, x = 9.2..17.2).
	local(Vector3(13.2, y0, -74.0))
	caixa(Vector3(0.0, 1.35, -0.35), Vector3(8.2, 2.9, 0.72), "c9b194")
	fundacao(Vector3(0.0, 0.0, 0.04), 8.2, 1.1, 3)
	caixa(Vector3(0.0, 2.86, -0.35), Vector3(8.4, 0.22, 0.86), "d8be9e", 0.024)
	# Portal arqueado decorativo levando para a cidade alta.
	caixa(Vector3(0.0, 1.10, -0.25), Vector3(1.85, 2.20, 0.45), "342536")
	arco(Vector3(0.0, 1.48, 0.06), 0.92, 0.56, 0.76, 0.34, CAL2, true, 10)
	arco(Vector3(0.0, 1.48, 0.09), 0.92, 0.56, 0.09, 0.08, "8f7a6d", false, 10)
	volta()

	# Muro oeste da praca com banco de madeira (x = 9.0, z = -73.8..-53.5).
	local(Vector3(9.0, y0, -63.5), PI * 0.5)
	caixa(Vector3(0.0, 1.10, -0.36), Vector3(20.6, 2.30, 0.72), "ceb79b")
	fundacao(Vector3(0.0, 0.0, 0.04), 20.6, 0.95, 3)
	caixa(Vector3(0.0, 2.30, -0.36), Vector3(20.8, 0.20, 0.86), "e0c8a8", 0.022)
	# Banco encostado ao muro oeste.
	caixa(Vector3(1.5, 0.48, 0.42), Vector3(2.4, 0.12, 0.48), MEL, 0.016)
	for sx in [-0.95, 0.95]:
		caixa(Vector3(1.5 + sx, 0.24, 0.42), Vector3(0.18, 0.46, 0.44), P, 0.015)
	volta()

	# Casa mercantil fechando o lado leste da praca (x = 34.8, z = -61.5, frente -X).
	local(Vector3(34.8, y0, -61.5), -PI * 0.5)
	caixa(Vector3(0.0, 2.85, -3.1), Vector3(14.0, 5.9, 6.2), CAL)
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
	# Dimensoes da ferraria: largura 11,0 m (x=-5,5..+5,5), fundo 6,5 m (z=-6,5..0,0),
	# telheiro frontal projetado de z = 0,0 ate z = +3,0.
	# Porta larga de 1,8 m aberta em x = [-0,9..+0,9], z = 0,0, altura 2,3 m.
	# Janela lateral de 1,4 m na parede esquerda (x = -5,5), z = [-3,0..-1,6] (centro -2,3 -> mundo -71,8),
	# peitoril a 1,1 m (y = 1,1 -> mundo 5,5), topo a 2,4 m.
	local(p)
	var h_par := 3.55

	# Piso interior de pedra da ferraria (nivelado com a praca).
	caixa(Vector3(0.0, -0.06, -3.25), Vector3(11.1, 0.14, 6.6), "8e7a6d")

	# === PAREDE FRONTAL (z = 0,0) com VAO ABERTO de 1,8 m (x = -0,9 a +0,9, y = 0 a 2,3) ===
	caixa(Vector3(-3.20, h_par * 0.5, -0.18), Vector3(4.60, h_par, 0.36), CAL)
	caixa(Vector3(3.20, h_par * 0.5, -0.18), Vector3(4.60, h_par, 0.36), CAL)
	caixa(Vector3(0.0, 2.925, -0.18), Vector3(1.80, 1.25, 0.36), CAL)
	fundacao(Vector3(-3.20, 0.0, 0.02), 4.60, 0.86, 3)
	fundacao(Vector3(3.20, 0.0, 0.02), 4.60, 0.86, 3)
	# Moldura pesada em madeira escura e pedra da porta de 1,8 m.
	for sx in [-1.0, 1.0]:
		caixa(Vector3(sx * 0.99, 1.18, 0.02), Vector3(0.18, 2.36, 0.42), ESC, 0.018)
	caixa(Vector3(0.0, 2.40, 0.04), Vector3(2.32, 0.22, 0.46), ESC, 0.02)
	caixa(Vector3(0.0, 2.54, 0.06), Vector3(2.48, 0.09, 0.50), MEL, 0.014)
	# Janela pequena gradeada a direita da porta na fachada.
	janela(Vector3(3.35, 1.82, 0.04), "2f6340", 0.94)
	janela(Vector3(-3.35, 1.82, 0.04), "2f6340", 0.94)

	# === PAREDE LATERAL ESQUERDA (x = -5,5) com JANELA de 1,4 m, PEITORIL a 1,1 m ===
	# Vao: z de -3,0 a -1,6 (largura 1,40 m), y de 1,10 a 2,40 (altura 1,30 m).
	# Trecho frontal (z = -1,6..0,0 -> comp 1,6 m, centro -0,8)
	caixa(Vector3(-5.32, h_par * 0.5, -0.80), Vector3(0.36, h_par, 1.60), CAL)
	# Trecho traseiro (z = -6,5..-3,0 -> comp 3,5 m, centro -4,75)
	caixa(Vector3(-5.32, h_par * 0.5, -4.75), Vector3(0.36, h_par, 3.50), CAL)
	# Parede abaixo do peitoril (y = 0..1,10, z = -3,0..-1,6)
	caixa(Vector3(-5.32, 0.55, -2.30), Vector3(0.36, 1.10, 1.40), CAL)
	# Parede acima da janela (y = 2,40..3,55, z = -3,0..-1,6)
	caixa(Vector3(-5.32, 2.975, -2.30), Vector3(0.36, 1.15, 1.40), CAL)
	# Peitoril de pedra a 1,1 m, ombreiras e verga de madeira da janela de 1,4 m.
	caixa(Vector3(-5.42, 1.07, -2.30), Vector3(0.54, 0.14, 1.66), "c8ae92", 0.02)
	caixa(Vector3(-5.40, 2.46, -2.30), Vector3(0.50, 0.18, 1.72), ESC, 0.018)
	for sz in [-1.54, -3.06]:
		caixa(Vector3(-5.38, 1.75, sz), Vector3(0.42, 1.32, 0.14), P, 0.014)
	# Fundacao de pedra na lateral esquerda.
	local(Vector3(-5.52, 0.0, -3.25), -PI * 0.5)
	fundacao(O, 6.5, 0.86, 3)
	volta()

	# === PAREDE TRASEIRA E LATERAL DIREITA ===
	caixa(Vector3(0.0, h_par * 0.5, -6.32), Vector3(11.0, h_par, 0.36), CAL)
	caixa(Vector3(5.32, h_par * 0.5, -3.25), Vector3(0.36, h_par, 6.50), CAL)
	# Enxaimel superior na fachada e empenas laterais.
	caixa(Vector3(0.0, h_par - 0.12, 0.04), Vector3(11.2, 0.22, 0.16), ESC, 0.015)
	for sx in [-1.0, 1.0]:
		var gx: float = sx * 5.42
		dupla([Vector3(gx, h_par, -6.4), Vector3(gx, h_par, 2.8), Vector3(gx, h_par + 2.35, -1.8)], CAL2)

	# === TELHEIRO DE TELHA (alpendre frontal de 3,0 m) + TELHADO PRINCIPAL ===
	# 4 pilares com sapatas de pedra (contraforte) em z = +2,80 (vao central de 4,4 m livre).
	for px: float in [-5.2, -2.2, 2.2, 5.2]:
		local(Vector3(px, 0.0, 2.80))
		caixa(Vector3(0.0, 0.34, 0.0), Vector3(0.68, 0.68, 0.68), "8f7a6c", 0.04)
		caixa(Vector3(0.0, 0.72, 0.0), Vector3(0.74, 0.12, 0.74), "c9ae90", 0.02)
		pilar(Vector3(0.0, 0.76, 0.0), h_par - 0.88, 0.28)
		viga(Vector3(0.0, h_par - 0.85, 0.0), Vector3(0.0, h_par - 0.12, -0.78), 0.14, P, 0.14, 0.012)
		var dir_mao := 1.0 if px < 0.0 else -1.0
		viga(Vector3(0.0, h_par - 0.85, 0.0), Vector3(dir_mao * 0.78, h_par - 0.12, 0.0), 0.14, P, 0.14, 0.012)
		volta()
	# Vigamento principal do telheiro.
	caixa(Vector3(0.0, h_par - 0.08, 2.80), Vector3(11.1, 0.26, 0.28), ESC, 0.02)
	for ix in 11:
		var rx := lerpf(-5.3, 5.3, float(ix) / 10.0)
		caixa(Vector3(rx, h_par + 0.05, -1.75), Vector3(0.15, 0.18, 9.6), P, 0.012)
	caixa(Vector3(0.0, h_par + 0.15, -1.75), Vector3(11.4, 0.16, 9.5), ESC)
	# Telhado em duas aguas cobrindo corpo da ferraria e o telheiro frontal.
	telhado(Vector3(0.0, h_par + 0.24, -1.75), 11.8, 10.0, 2.45, 0.46, 0.0)

	# === FORNALHA INTERIOR VISIVEL PELA PORTA ABERTA DE 1,8 M ===
	caixa(Vector3(0.0, 0.48, -5.05), Vector3(3.1, 0.96, 1.75), "8a7267", 0.03)
	fundacao(Vector3(0.0, 0.0, -4.15), 3.1, 0.95, 3)
	for sx in [-1.0, 1.0]:
		caixa(Vector3(sx * 1.25, 1.55, -5.05), Vector3(0.56, 1.35, 1.45), "9a8274", 0.03)
	caixa(Vector3(0.0, 2.34, -5.05), Vector3(3.25, 0.30, 1.65), CAL2, 0.024)
	faixa(anel(1.45, 0.78, 2.45, 0.04), anel(0.68, 0.56, 3.65, 0.04), "d4a97d")
	# Brasas acesas dentro da fornalha.
	for i in 18:
		var bx := -0.88 + (i % 6) * 0.35 + sin(i * 2.4) * 0.06
		var bz := -4.85 + float(i / 6) * 0.28
		bola(Vector3(bx, 1.00, bz), Vector3(0.16, 0.09, 0.14), sorte(["ff5508", "ff9818", "e63210"]), 5)

	# === CHAMINE DE PEDRA (ALVENARIA) SUBINDO ACIMA DO TELHADO ===
	var cham_local := Vector3(4.25, 0.0, -2.85)
	_chamine_pedra(cham_local, 9.15)
	volta()
	var m_col := juntar(pai, "Ferraria")

	# === DETALHES DA FERRARIA (sem colisao): folhas abertas da porta, portadas da janela,
	#     tabuleta com bigorna, bigorna no cepo, barris e ferramentas ca fora ===
	local(p)
	# Folhas de madeira da porta de 1,8 m abertas para fora com dobradicas de ferro.
	for sx in [-1.0, 1.0]:
		local(Vector3(sx * 0.92, 0.04, 0.10), sx * -1.18)
		caixa(Vector3(-sx * 0.44, 1.12, 0.0), Vector3(0.88, 2.24, 0.09), P, 0.012)
		camada = 5
		for hy: float in [0.42, 1.82]:
			caixa(Vector3(-sx * 0.42, hy, 0.055), Vector3(0.80, 0.09, 0.03), FERRO)
		camada = -1
		volta()

	# Portadas verdes abertas na janela lateral de 1,4 m (x = -5,5, z = -2,3, y = 1,1..2,4).
	for sz in [-1.0, 1.0]:
		local(Vector3(-5.54, 1.75, -2.30 + sz * 0.72), sz * 0.42)
		caixa(Vector3(0.0, 0.0, sz * 0.32), Vector3(0.07, 1.24, 0.62), "2f6340", 0.014)
		for k in 6:
			caixa(Vector3(-0.04, -0.45 + k * 0.18, sz * 0.32), Vector3(0.04, 0.11, 0.50), "3d7a4f")
		volta()

	# Tabuleta em ferro forjado com silhueta de bigorna na esquina frontal esquerda.
	local(Vector3(-5.25, 2.85, 3.05), -0.35)
	camada = 5
	viga(O, -X * 1.48, 0.052, FERRO)
	viga(Vector3(0.0, -0.58, 0.0), Vector3(-0.68, 0.0, 0.0), 0.042, FERRO)
	argola(Vector3(-0.66, 0.14, 0.0), 0.13, 0.022, FERRO, 10)
	for xc: float in [-0.55, -1.20]:
		tubo(Vector3(xc, 0.0, 0.0), Vector3(xc, -0.32, 0.0), 0.018, FERRO, 5)
	# Bigorna pendurada na tabuleta.
	local(Vector3(-0.88, 0.0, 0.0))
	caixa(Vector3(0.0, -0.50, 0.0), Vector3(0.68, 0.16, 0.14), FERRO, 0.02)
	faixa(anel(0.22, 0.06, -0.82, 0.015), anel(0.14, 0.05, -0.58, 0.015), FERRO)
	tubo(Vector3(-0.32, -0.50, 0.0), Vector3(-0.66, -0.44, 0.0), 0.075, "5c5464", 6, 0.014)
	caixa(Vector3(0.0, -0.84, 0.0), Vector3(0.56, 0.08, 0.16), "5c5464", 0.012)
	volta()
	camada = -1
	volta()

	# Bigorna sobre cepo ca fora (ala esquerda do telheiro: x = -3,3, z = +1,85).
	_bigorna_cepo(Vector3(-3.35, 0.0, 1.85))
	# Barril de tempera com agua e barris de madeira ca fora (ala direita: x = +3,4..+4,4).
	local(Vector3(3.40, 0.0, 1.72))
	barril(O, 0.94)
	camada = 5
	tubo(Y * 0.90, Y * 0.92, 0.28, "3e7f96", 12)
	camada = -1
	volta()
	barril(Vector3(4.32, 0.0, 1.92), 0.88)
	barril(Vector3(3.85, 0.0, 0.88), 0.96)
	# Martelos e tenazes encostados no pilar direito.
	for i in 3:
		var mp := Vector3(2.35 + i * 0.22, 0.0, 2.52)
		tubo(mp, mp + Vector3(0.04, 0.88, -0.08), 0.028, MEL, 6)
		camada = 5
		caixa(mp + Vector3(0.04, 0.86, -0.08), Vector3(0.24, 0.10, 0.10), FERRO, 0.015)
		camada = -1
	# Lampiao sob o telheiro.
	lampiao(Vector3(-1.35, 2.45, 0.10))
	lampiao(Vector3(1.35, 2.45, 0.10))
	volta()
	juntar(pai, "FerrariaDetalhes", 120.0)

	# === FUMACA DA CHAMINE (MultiMesh animado em cidade.gd) ===
	var topo_cham := p + cham_local + Vector3(0.0, 9.25, 0.0)
	var m_puff := _malha_fumaca()
	var poses_f: Array[Transform3D] = []
	for k in 12:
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
	for i in 10:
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
	# Nucleo conico em cantaria.
	faixa(anel(1.18, 1.18, 0.0, 0.08), anel(0.62, 0.62, alt - 0.85, 0.06), paleta[0])
	# Fiadas de blocos salientes de pedra ao longo da chamine.
	var fiadas := 14
	for j in fiadas:
		var t0 := float(j) / float(fiadas)
		var t1 := float(j + 1) / float(fiadas)
		var r0 := lerpf(1.22, 0.66, t0)
		var y0 := t0 * (alt - 0.85)
		var h_f := (alt - 0.85) / float(fiadas)
		for side in 4:
			local(O, side * PI * 0.5)
			var n_bl := 3 if r0 > 0.90 else 2
			for k in n_bl:
				var w := (r0 * 1.92) / float(n_bl)
				var bx := -r0 * 0.96 + (k + 0.5) * w
				caixa(Vector3(bx, y0 + h_f * 0.5, r0 - 0.04), Vector3(w - 0.03, h_f - 0.03, 0.16), sorte(paleta), 0.02)
			volta()
	# Coroa de tijolo, boca da chamine e cobertura de telha.
	caixa(Y * (alt - 0.82), Vector3(1.52, 0.16, 1.52), "9a4a2b", 0.024)
	caixa(Y * (alt - 0.48), Vector3(0.92, 0.56, 0.92), "382732")
	for sx in [-0.56, 0.56]:
		for sz in [-0.56, 0.56]:
			caixa(Vector3(sx, alt - 0.48, sz), Vector3(0.22, 0.58, 0.22), sorte(BARRO), 0.016)
	caixa(Y * (alt - 0.14), Vector3(1.54, 0.12, 1.54), "9a4a2b", 0.02)
	for i in 5:
		telha(Vector3(-0.56 + i * 0.28, alt - 0.05, 0.78), Vector3(-0.56 + i * 0.28, alt - 0.05, -0.78), 0.14, sorte(BARRO), 4)
	volta()

func _malha_fumaca() -> ArrayMesh:
	bola(O, Vector3(0.55, 0.45, 0.55), "e8e2d8", 6)
	bola(Vector3(0.24, 0.16, 0.10), Vector3(0.38, 0.34, 0.38), "f4efe8", 5)
	bola(Vector3(-0.22, -0.10, -0.12), Vector3(0.36, 0.30, 0.36), "d9d2c7", 5)
	return malha()
