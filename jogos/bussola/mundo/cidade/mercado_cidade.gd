extends "res://mundo/vila/pintor.gd"
## Oito bancas do mercado (peixe, fruta, legumes, pao, panos, loica, cordas, especiarias)
## com toldos as riscas, balcoes trabalhados com tabuas, travessas e pano pendurado,
## sacos de pano com boca atada e grao a vista, e apoios solidos das 3 rotas de trepar.

const ObraScript = preload("obra_cidade.gd")

const VERMELHO := "cf3e2c"
const AZUL_TOLDO := "2a5d96"
const SACO_COR := "c49f6c"
const SACO_ESC := "9d7b4f"

func construir(pai: Node3D, rotas: Array) -> Dictionary:
	rng.seed = 4813
	var colisoes: Array = []

	var bancas: Array = [
		{"u": 0.232, "lado": -1.0, "cor": AZUL_TOLDO, "tipo": "peixe"},
		{"u": 0.22, "lado": 1.0, "cor": VERMELHO, "tipo": "fruta"},
		{"u": 0.34, "lado": -1.0, "cor": AZUL_TOLDO, "tipo": "legumes"},
		{"u": 0.592, "lado": 1.0, "cor": VERMELHO, "tipo": "pao"},
		{"u": 0.58, "lado": -1.0, "cor": VERMELHO, "tipo": "panos"},
		{"u": 0.68, "lado": 1.0, "cor": AZUL_TOLDO, "tipo": "loica"},
		{"u": 0.765, "lado": -1.0, "cor": AZUL_TOLDO, "tipo": "cordas"},
		{"u": 0.90, "lado": 1.0, "cor": VERMELHO, "tipo": "especiarias"},
	]

	for b in bancas:
		var spec: Dictionary = b as Dictionary
		_posicionar_banca(spec, false)
	colisoes.append(juntar(pai, "BancasEstrutura"))

	for b in bancas:
		var spec: Dictionary = b as Dictionary
		_posicionar_banca(spec, true)
	juntar(pai, "BancasMercadoria", 88.0)

	_construir_apoios_trepar(rotas)
	colisoes.append(juntar(pai, "TreparApoios"))

	return {"colisoes": colisoes}

func _basis_frente(frente: Vector3) -> Basis:
	var fz := Vector3(frente.x, 0.0, frente.z).normalized()
	var fx := Vector3.UP.cross(fz).normalized()
	return Basis(fx, Vector3.UP, fz)

func _posicionar_banca(spec: Dictionary, so_mercadoria: bool) -> void:
	var u: float = float(spec["u"])
	var lado: float = float(spec["lado"])
	var c: Vector3 = ObraScript.rua_centro(u)
	var dir: Vector3 = ObraScript.rua_direita(u)
	var meia: float = ObraScript.rua_meia_largura(u)
	var p := c + dir * (lado * (meia - 0.88))
	p.y = ObraScript.altura_calcada(p.x, p.z)
	var bas := _basis_frente(-dir * lado)
	local(p, bas)
	if so_mercadoria:
		_mercadoria(str(spec["tipo"]))
	else:
		_estrutura_banca(str(spec["cor"]))
	volta()

func _estrutura_banca(cor_risca: String) -> void:
	# 4 postes de madeira (estendem -0,35 m para baixo acompanhando a ladeira da rua).
	for sx: float in [-1.0, 1.0]:
		for sz: float in [-1.0, 1.0]:
			var hp := 2.62 if sz < 0.0 else 2.28
			tubo(Vector3(sx * 1.18, -0.35, sz * 0.56), Vector3(sx * 1.18, hp, sz * 0.56), 0.056, P, 6)
		tubo(Vector3(sx * 1.18, 2.58, -0.56), Vector3(sx * 1.18, 2.24, 0.62), 0.048, MEL, 6)
		# Maos francesas nos postes superiores.
		viga(Vector3(sx * 1.18, 1.92, -0.56), Vector3(sx * 0.84, 2.54, -0.56), 0.06, ESC)
	tubo(Vector3(-1.32, 2.56, -0.56), Vector3(1.32, 2.56, -0.56), 0.046, P, 6)
	tubo(Vector3(-1.32, 2.24, 0.60), Vector3(1.32, 2.24, 0.60), 0.046, P, 6)

	# Toldo as riscas (camada = 6, pano pintado) inclinado para a rua com babado recortado.
	camada = 6
	var n_faixas := 10
	var larg_t := 2.64
	var w_f := larg_t / float(n_faixas)
	for i: int in n_faixas:
		var x0 := -larg_t * 0.5 + i * w_f
		var cor_f: String = PANO if i % 2 == 0 else cor_risca
		var a := Vector3(x0, 2.60, -0.64)
		var b := Vector3(x0, 2.25, 0.72)
		var m := (a + b) * 0.5 - Y * 0.06
		var w := X * w_f
		dupla([a, m, m + w, a + w], cor_f)
		dupla([m, b, b + w, m + w], cor_f)
		dupla([b, b + w, b + w - Y * 0.16, b + w * 0.5 - Y * 0.23, b - Y * 0.16], cor_f)
	camada = -1

	# === BALCAO TRABALHADO (frente, lados e costas): tabuas, travessas, prateleira e pano pendurado ===
	# Tampo superior de tabuas largas.
	for j: int in 5:
		caixa(Vector3(0.0, 0.76, -0.36 + j * 0.20), Vector3(2.34, 0.075, 0.19), variar(MEL, 0.88 + 0.14 * float(j % 2)), 0.01)
	# 4 pes de canto robustos + travessas horizontais inferiores e superiores.
	for sx: float in [-1.0, 1.0]:
		for sz: float in [-1.0, 1.0]:
			caixa(Vector3(sx * 1.04, 0.36, 0.04 + sz * 0.44), Vector3(0.11, 0.76, 0.11), ESC, 0.012)
		# Travessas laterais (topo, meio, base) e diagonal X visivel dos lados.
		caixa(Vector3(sx * 1.04, 0.67, 0.04), Vector3(0.08, 0.09, 0.92), P, 0.008)
		caixa(Vector3(sx * 1.04, 0.18, 0.04), Vector3(0.08, 0.09, 0.92), P, 0.008)
		viga(Vector3(sx * 1.04, 0.18, -0.38), Vector3(sx * 1.04, 0.67, 0.46), 0.065, MEL, 0.06)
		viga(Vector3(sx * 1.04, 0.67, -0.38), Vector3(sx * 1.04, 0.18, 0.46), 0.065, MEL, 0.06)
		# Ripas verticais laterais (tabuas individuais).
		for k: int in 4:
			caixa(Vector3(sx * 1.00, 0.42, -0.26 + k * 0.20), Vector3(0.04, 0.50, 0.175), variar(P, 0.86 + 0.22 * float(k % 2)), 0.008)

	# Frente do balcao: tabuas verticais + travessas horizontais + travessa central.
	for i: int in 10:
		var tx := -0.945 + i * 0.21
		caixa(Vector3(tx, 0.42, 0.46), Vector3(0.195, 0.56, 0.055), variar(P, 0.84 + 0.24 * float(i % 2)), 0.008)
	for hy: float in [0.16, 0.66]:
		caixa(Vector3(0.0, hy, 0.48), Vector3(2.14, 0.08, 0.07), ESC, 0.008)

	# Costas do balcao (vistas ao descer/subir a rua): tabuas, travessas em X e prateleira aberta.
	for i: int in 8:
		var bx := -0.875 + i * 0.25
		caixa(Vector3(bx, 0.44, -0.38), Vector3(0.22, 0.54, 0.045), variar(MEL, 0.80 + 0.18 * float(i % 2)), 0.008)
	for hy: float in [0.18, 0.66]:
		caixa(Vector3(0.0, hy, -0.41), Vector3(2.14, 0.085, 0.075), ESC, 0.008)
	viga(Vector3(-1.02, 0.18, -0.42), Vector3(0.0, 0.66, -0.42), 0.065, P, 0.06)
	viga(Vector3(1.02, 0.18, -0.42), Vector3(0.0, 0.66, -0.42), 0.065, P, 0.06)
	# Prateleira inferior de ripas entre os pes.
	for j: int in 3:
		caixa(Vector3(0.0, 0.20, -0.20 + j * 0.24), Vector3(2.04, 0.055, 0.21), MEL, 0.008)

	# Pano pendurado na frente e caindo sobre as laterais do balcao (camada = 6).
	camada = 6
	for k: int in 6:
		var x0 := -0.84 + k * 0.28
		var x1 := x0 + 0.28
		var cf: String = PANO if k % 2 == 0 else cor_risca
		var top_a := Vector3(x0, 0.74, 0.54)
		var top_b := Vector3(x1, 0.74, 0.54)
		var mid_a := Vector3(x0, 0.50, 0.57 + 0.015 * sin(float(k) * 1.9))
		var mid_b := Vector3(x1, 0.50, 0.57 + 0.015 * sin(float(k + 1) * 1.9))
		var bot_a := Vector3(x0, 0.36, 0.55)
		var bot_b := Vector3(x1, 0.36, 0.55)
		var bico := Vector3((x0 + x1) * 0.5, 0.30, 0.56)
		dupla([top_a, top_b, mid_b, mid_a], cf)
		dupla([mid_a, mid_b, bot_b, bico, bot_a], cf)
	# Aba de pano pendurada tambem na lateral direita e traseira parcial para leitura de tras.
	for sx: float in [-1.0, 1.0]:
		var px := sx * 1.16
		dupla([
			Vector3(px, 0.75, -0.26),
			Vector3(px, 0.75, 0.42),
			Vector3(px + sx * 0.03, 0.44, 0.40),
			Vector3(px + sx * 0.02, 0.48, -0.22),
		], cor_risca)
	# Pano as riscas pendurado nas costas do balcao com dobras suaves para leitura de tras.
	for bk: int in 4:
		var bx0 := -0.82 + float(bk) * 0.22
		var bx1 := bx0 + 0.22
		var bcf: String = PANO if bk % 2 == 0 else cor_risca
		var b_top0 := Vector3(bx0, 0.75, -0.46)
		var b_top1 := Vector3(bx1, 0.75, -0.46)
		var b_mid0 := Vector3(bx0, 0.52, -0.49 - 0.014 * sin(float(bk) * 2.1))
		var b_mid1 := Vector3(bx1, 0.52, -0.49 - 0.014 * sin(float(bk + 1) * 2.1))
		var b_bot0 := Vector3(bx0 + 0.01, 0.34, -0.48)
		var b_bot1 := Vector3(bx1 - 0.01, 0.36, -0.48)
		dupla([b_top0, b_top1, b_mid1, b_mid0], bcf)
		dupla([b_mid0, b_mid1, b_bot1, b_bot0], bcf)
	camada = -1

## Saco de pano de juta com boca atada ou borda dobrada e grao/especiaria a vista.
func _saco_pano(pos: Vector3, esc: float, aberto: bool, cor_grao: String, cor_tecido: String = SACO_COR) -> void:
	local(pos, Basis.from_scale(Vector3.ONE * esc))
	camada = 6
	if aberto:
		# Saco cheio com a boca dobrada para fora e grao a vista no topo.
		torno(O, [
			0.0, 0.25,
			0.12, 0.31,
			0.30, 0.30,
			0.44, 0.25,
			0.50, 0.28,
			0.44, 0.30,
		], cor_tecido, 10)
		# Pregas verticais no tecido do saco.
		for k: int in 5:
			var ak := k * TAU / 5.0 + 0.3
			var d := Vector3(cos(ak), 0.0, sin(ak))
			tubo(d * 0.27 + Y * 0.08, d * 0.26 + Y * 0.44, 0.022, SACO_ESC, 5)
		camada = -1
		# Corda frouxa em torno da gola dobrada.
		corda(Y * 0.41, 0.27, 2)
		# Monte de grao / especiaria bem visivel com textura limpa (camada = 6) por cima.
		camada = 6
		bola(Y * 0.47, Vector3(0.24, 0.13, 0.24), cor_grao, 7)
		for g: int in 7:
			var ag := g * 2.399
			var rg := 0.05 + 0.12 * (float(g) / 6.0)
			bola(Vector3(cos(ag) * rg, 0.54 - rg * 0.18, sin(ag) * rg), Vector3(0.055, 0.038, 0.055), variar(cor_grao, 0.88 + 0.22 * float(g % 2)), 5)
		camada = -1
	else:
		# Saco de pano cheio, bojo pesado embaixo, cintura apertada por corda e boca atada em leque.
		torno(O, [
			0.0, 0.26,
			0.14, 0.32,
			0.32, 0.30,
			0.46, 0.22,
			0.54, 0.11,
			0.62, 0.18,
			0.70, 0.22,
			0.73, 0.16,
		], cor_tecido, 10)
		for k: int in 6:
			var ak := k * TAU / 6.0
			var d := Vector3(cos(ak), 0.0, sin(ak))
			tubo(d * 0.28 + Y * 0.10, d * 0.12 + Y * 0.54, 0.020, SACO_ESC, 5)
		camada = -1
		# Corda atando a boca do saco + duas pontas pendentes.
		corda(Y * 0.53, 0.125, 3)
		fio([Vector3(0.12, 0.54, 0.04), Vector3(0.18, 0.45, 0.09), Vector3(0.21, 0.34, 0.11)], 0.014, "784d27", 4)
		fio([Vector3(0.11, 0.54, -0.04), Vector3(0.16, 0.44, -0.10)], 0.014, "784d27", 4)
		# Miolo de grao espreitando na boca atada.
		camada = 6
		bola(Y * 0.67, Vector3(0.11, 0.06, 0.11), cor_grao, 6)
		camada = -1
	volta()

func _mercadoria(tipo: String) -> void:
	if tipo == "peixe":
		for j: int in 3:
			local(Vector3((j - 1) * 0.72, 0.80, 0.06), Basis(X, 0.22))
			caixa(O, Vector3(0.66, 0.10, 0.72), P)
			for u: int in 4:
				local(Vector3((u - 1.5) * 0.15, 0.11, 0.0), PI * 0.5)
				peixe(O, 0.54, "5290a1" if (u + j) % 2 == 0 else "c3d4d6")
				volta()
			volta()
		cesto(Vector3(-0.78, 0.0, 0.78), 0.28, 0.42)
		barril(Vector3(0.84, 0.0, 0.72), 0.62)

	elif tipo == "fruta":
		var cores_f := ["e54320", "f7a828", "7ea62a"]
		for j: int in 3:
			local(Vector3((j - 1) * 0.72, 0.80, 0.06), Basis(X, 0.22))
			caixa(O, Vector3(0.66, 0.10, 0.72), MEL)
			camada = 6
			for u: int in 10:
				var fx := -0.22 + (u % 3) * 0.22 + sin(u * 2.1) * 0.03
				var fz := -0.22 + float(u / 3) * 0.18
				var fy := 0.13 + (0.06 if u >= 6 else 0.0)
				bola(Vector3(fx, fy, fz), Vector3.ONE * 0.095, cores_f[j], 5)
			camada = -1
			volta()
		cesto(Vector3(0.75, 0.0, 0.78), 0.28, 0.42)
		camada = 6
		for k: int in 5:
			bola(Vector3(0.75 + sin(k * 1.3) * 0.14, 0.46, 0.78 + cos(k * 1.3) * 0.14), Vector3.ONE * 0.095, "f7a828", 5)
		camada = -1

	elif tipo == "legumes":
		for j: int in 3:
			local(Vector3((j - 1) * 0.72, 0.80, 0.06), Basis(X, 0.20))
			caixa(O, Vector3(0.66, 0.10, 0.72), P)
			camada = 6
			if j == 0:
				for u: int in 6:
					bola(Vector3(-0.18 + (u % 3) * 0.18, 0.15, -0.15 + float(u / 3) * 0.28), Vector3(0.11, 0.10, 0.11), "5c8c2c", 6)
			elif j == 1:
				for u: int in 4:
					bola(Vector3(-0.16 + (u % 2) * 0.32, 0.16, -0.16 + float(u / 2) * 0.30), Vector3(0.14, 0.11, 0.14), "de6a20", 6)
			else:
				for u: int in 6:
					bola(Vector3(-0.20 + (u % 3) * 0.20, 0.13, -0.16 + float(u / 3) * 0.28), Vector3(0.08, 0.07, 0.14), "522a5c" if u % 2 == 0 else "e06924", 5)
			camada = -1
			volta()
		cesto(Vector3(-0.76, 0.0, 0.78), 0.30, 0.44)

	elif tipo == "pao":
		for j: int in 3:
			caixa(Vector3((j - 1) * 0.72, 0.83, 0.06), Vector3(0.66, 0.06, 0.72), MEL, 0.01)
			camada = 6
			if j != 1:
				for u: int in 4:
					bola(Vector3((j - 1) * 0.72 - 0.15 + (u % 2) * 0.30, 0.94, -0.12 + float(u / 2) * 0.30), Vector3(0.15, 0.09, 0.14), "d48c42", 6)
			else:
				for u: int in 4:
					bola(Vector3(-0.22 + u * 0.145, 0.93, 0.06), Vector3(0.065, 0.065, 0.28), "e2a452", 6)
			camada = -1
		cesto(Vector3(0.76, 0.0, 0.78), 0.30, 0.46)
		# Sacos de pano de juta com boca atada e trigo/grao dourado a vista (sem branco chapado).
		_saco_pano(Vector3(-0.84, 0.0, 0.74), 0.96, false, "dfb048", SACO_COR)
		_saco_pano(Vector3(-0.34, 0.0, 0.82), 0.78, true, "dfb048", "b89260")

	elif tipo == "panos":
		camada = 6
		var cores_p := ["c8302b", "2a558c", "e5a632", "35754b", PANO, "8a3868"]
		for i: int in 6:
			var px := -0.88 + i * 0.35
			tubo(Vector3(px, 0.80, -0.18), Vector3(px, 1.56, -0.26), 0.115, cores_p[i], 8)
		for i: int in 3:
			tubo(Vector3(-0.65 + i * 0.65, 0.88, 0.22), Vector3(-0.15 + i * 0.65, 0.88, 0.22), 0.095, cores_p[(i + 2) % 6], 8)
		dupla([Vector3(-0.55, 0.80, 0.55), Vector3(0.55, 0.80, 0.55), Vector3(0.48, 0.24, 0.58), Vector3(-0.48, 0.24, 0.58)], "c8302b")
		camada = -1

	elif tipo == "loica":
		caixa(Vector3(0.0, 0.96, -0.24), Vector3(2.05, 0.32, 0.36), MEL, 0.015)
		var cores_l := ["c56033", "35698c", "d99a45", "e6d0a8", "9e4429"]
		camada = 3
		for i: int in 5:
			vaso(Vector3(-0.80 + i * 0.40, 1.12, -0.24), 0.62, cores_l[i])
		for i: int in 4:
			var lx := -0.68 + i * 0.45
			torno(Vector3(lx, 0.79, 0.22), [0.0, 0.12, 0.08, 0.17, 0.16, 0.15], cores_l[(i + 1) % 5], 8)
		vaso(Vector3(-0.82, 0.0, 0.78), 1.05, "c56033")
		vaso(Vector3(0.78, 0.0, 0.76), 0.85, "35698c")
		camada = -1

	elif tipo == "cordas":
		for i: int in 3:
			corda(Vector3(-0.72 + i * 0.72, 0.80, 0.08), 0.26 - i * 0.03, 5)
		corda(Vector3(-0.35, 1.02, -0.10), 0.20, 4)
		corda(Vector3(0.78, 0.0, 0.76), 0.30, 5)
		cesto(Vector3(-0.78, 0.0, 0.78), 0.30, 0.44)
		rede(Vector3(-1.12, 2.20, 0.54), Vector3(1.12, 2.20, 0.54), 0.46, true)

	else:
		# Especiarias: sacos de pano com boca dobrada/atada e montinhos de grao/tempero a vista.
		var cores_e := ["f0b422", "c9321e", "e3751d", "5c7d28", "8f4522"]
		for i: int in 5:
			var sx := -0.84 + i * 0.42
			var sz := 0.12 if i % 2 == 0 else -0.12
			_saco_pano(Vector3(sx, 0.79, sz), 0.60, true, cores_e[i], SACO_COR if i % 2 == 0 else "b99464")
		_saco_pano(Vector3(-0.78, 0.0, 0.78), 0.88, true, cores_e[0], "b8925e")
		_saco_pano(Vector3(0.78, 0.0, 0.78), 0.92, false, cores_e[1], SACO_COR)

## Constroi os degraus solidos e visiveis das 3 rotas de trepar (caixotes, toldo, varanda, beiral e telhado),
## orientados ao longo da curva da rua e apoiados com maos francesas na fachada.
func _construir_apoios_trepar(rotas: Array) -> void:
	for r_i: int in rotas.size():
		var passos: Array = rotas[r_i] as Array
		for k: int in range(1, passos.size()):
			var st: Dictionary = passos[k] as Dictionary
			var p: Vector3 = st["pos"] as Vector3
			var tam: Vector3 = st["tam"] as Vector3
			var tipo: String = str(st["tipo"])
			var pr: Vector2 = ObraScript.projetar_rua(p.x, p.z)
			var dir_r: Vector3 = ObraScript.rua_direita(pr.x)
			var lado_r := -1.0 if pr.y < 0.0 else 1.0
			var bas := _basis_frente(-dir_r * lado_r)
			local(p, bas)
			if tipo == "caixote":
				# Caixote baixo com ripas e travessas (topo exato em y = 0 local = p.y).
				caixa(Vector3(0.0, -tam.y * 0.5 - 0.12, 0.0), Vector3(tam.x, tam.y + 0.24, tam.z), P, 0.02)
				caixa(Vector3(0.0, -0.05, 0.0), Vector3(tam.x + 0.04, 0.10, tam.z + 0.04), MEL, 0.012)
				caixa(Vector3(0.0, -tam.y * 0.5, 0.0), Vector3(tam.x + 0.05, 0.09, tam.z + 0.05), ESC, 0.01)
			elif tipo == "caixote_alto":
				# Pilha de dois caixotes robustos com cintas de madeira (topo exato em p.y).
				caixa(Vector3(0.0, -tam.y * 0.5 - 0.12, 0.0), Vector3(tam.x, tam.y + 0.24, tam.z), MEL, 0.02)
				caixa(Vector3(0.0, -0.05, 0.0), Vector3(tam.x + 0.04, 0.10, tam.z + 0.04), P, 0.012)
				caixa(Vector3(0.0, -tam.y * 0.50, 0.0), Vector3(tam.x + 0.06, 0.09, tam.z + 0.06), ESC, 0.01)
			elif tipo == "toldo":
				# Marquise/toldo firme com prancha de madeira, maos francesas e faixas de pano (topo exato em p.y).
				caixa(Vector3(0.0, -0.11, 0.0), Vector3(tam.x, 0.14, tam.z), P, 0.015)
				for sx: float in [-0.42, 0.42]:
					viga(Vector3(sx * tam.x, -0.68, -tam.z * 0.58), Vector3(sx * tam.x, -0.14, tam.z * 0.34), 0.09, ESC, 0.09, 0.01)
				camada = 6
				var c_risca := VERMELHO if r_i % 2 == 1 else AZUL_TOLDO
				for fi: int in 5:
					var fx := -tam.x * 0.5 + (float(fi) + 0.5) * (tam.x / 5.0)
					caixa(Vector3(fx, -0.025, 0.0), Vector3(tam.x / 5.0 - 0.004, 0.05, tam.z + 0.04), PANO if fi % 2 == 0 else c_risca)
				camada = -1
			elif tipo == "varanda":
				# Varanda saliente de madeira com maos francesas e postes de canto (topo em p.y).
				caixa(Vector3(0.0, -0.11, 0.0), Vector3(tam.x, 0.22, tam.z), MEL, 0.02)
				caixa(Vector3(0.0, -0.28, 0.0), Vector3(tam.x * 0.85, 0.14, tam.z * 0.85), ESC, 0.012)
				for sx: float in [-0.44, 0.44]:
					viga(Vector3(sx * tam.x, -0.78, -tam.z * 0.54), Vector3(sx * tam.x, -0.18, tam.z * 0.34), 0.10, ESC, 0.10, 0.01)
					tubo(Vector3(sx * tam.x, 0.0, tam.z * 0.42), Vector3(sx * tam.x, 0.65, tam.z * 0.42), 0.04, P, 6)
			elif tipo == "beiral":
				# Beiral / marquise de madeira com caibros presos na fachada (topo em p.y).
				caixa(Vector3(0.0, -0.10, 0.0), Vector3(tam.x, 0.20, tam.z), P, 0.018)
				caixa(Vector3(0.0, -0.24, 0.0), Vector3(tam.x * 0.82, 0.12, tam.z * 0.82), ESC, 0.012)
				for sx: float in [-0.40, 0.40]:
					viga(Vector3(sx * tam.x, -0.68, -tam.z * 0.52), Vector3(sx * tam.x, -0.16, tam.z * 0.30), 0.09, ESC, 0.09, 0.01)
			else:
				# Passadico solido de madeira assente sobre o beiral do telhado (topo exato em telhadoN).
				caixa(Vector3(0.0, -0.12, 0.0), Vector3(tam.x, 0.24, tam.z), MEL, 0.02)
				caixa(Vector3(0.0, -0.26, 0.0), Vector3(tam.x * 0.90, 0.12, tam.z * 0.90), ESC, 0.012)
				caixa(Vector3(0.0, -0.42, 0.0), Vector3(tam.x * 0.72, 0.22, tam.z * 0.72), P, 0.012)
			volta()
