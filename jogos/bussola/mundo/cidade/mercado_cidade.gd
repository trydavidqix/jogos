extends "res://mundo/vila/pintor.gd"
## Oito bancas do mercado (peixe, fruta, legumes, pao, panos, loica, cordas, especiarias)
## com toldos as riscas (vermelho/creme e azul/creme) e apoios solidos de trepar
## (caixotes, toldos, varandas e beirais) das tres rotas ate aos telhados.

const ObraScript = preload("obra_cidade.gd")

const VERMELHO := "cf3e2c"
const AZUL_TOLDO := "2a5d96"

func construir(pai: Node3D, rotas: Array) -> Dictionary:
	rng.seed = 4813
	var colisoes: Array = []

	# Oito bancas escalonadas de cada lado da rua (deixando a passagem central > 3,2 m livre).
	var bancas: Array = [
		{"u": 0.16, "lado": -1.0, "cor": AZUL_TOLDO, "tipo": "peixe"},
		{"u": 0.22, "lado": 1.0, "cor": VERMELHO, "tipo": "fruta"},
		{"u": 0.34, "lado": -1.0, "cor": AZUL_TOLDO, "tipo": "legumes"},
		{"u": 0.52, "lado": 1.0, "cor": VERMELHO, "tipo": "pao"},
		{"u": 0.58, "lado": -1.0, "cor": VERMELHO, "tipo": "panos"},
		{"u": 0.68, "lado": 1.0, "cor": AZUL_TOLDO, "tipo": "loica"},
		{"u": 0.85, "lado": -1.0, "cor": AZUL_TOLDO, "tipo": "cordas"},
		{"u": 0.90, "lado": 1.0, "cor": VERMELHO, "tipo": "especiarias"},
	]

	# 1. Estruturas das 8 bancas (postes, balcao, toldo solido) -> camada 1 de colisao.
	for b in bancas:
		var spec: Dictionary = b as Dictionary
		_posicionar_banca(spec, false)
	colisoes.append(juntar(pai, "BancasEstrutura"))

	# 2. Mercadorias ricas sobre as 8 bancas (sem colisao).
	for b in bancas:
		var spec: Dictionary = b as Dictionary
		_posicionar_banca(spec, true)
	juntar(pai, "BancasMercadoria", 88.0)

	# 3. Apoios solidos das 3 rotas de trepar (caixotes, toldos, varandas, beirais, plataformas).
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
	# Encostada a parede das casas (deslocamento meia - 0,88 -> frente da banca a >= 1,85 m do eixo).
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
	# 4 postes de madeira (estendem -0,35 m para baixo para compensar a inclinacao da rua).
	for sx in [-1.0, 1.0]:
		for sz in [-1.0, 1.0]:
			var hp := 2.62 if sz < 0.0 else 2.28
			tubo(Vector3(sx * 1.18, -0.35, sz * 0.56), Vector3(sx * 1.18, hp, sz * 0.56), 0.056, P, 6)
		tubo(Vector3(sx * 1.18, 2.58, -0.56), Vector3(sx * 1.18, 2.24, 0.62), 0.048, MEL, 6)
	tubo(Vector3(-1.32, 2.56, -0.56), Vector3(1.32, 2.56, -0.56), 0.046, P, 6)
	tubo(Vector3(-1.32, 2.24, 0.60), Vector3(1.32, 2.24, 0.60), 0.046, P, 6)

	# Toldo as riscas (camada = 6, pano pintado) inclinado para a rua com babado recortado.
	camada = 6
	var n_faixas := 10
	var larg_t := 2.64
	var w_f := larg_t / float(n_faixas)
	for i in n_faixas:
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

	# Balcao robusto de madeira.
	mesa(Vector3(0.0, 0.0, 0.04), 2.30, 1.02, 0.78)
	# Saia frontal de tabuas para dar volume.
	caixa(Vector3(0.0, 0.34, 0.04), Vector3(2.14, 0.68, 0.88), P, 0.015)

func _mercadoria(tipo: String) -> void:
	if tipo == "peixe":
		for j in 3:
			local(Vector3((j - 1) * 0.72, 0.80, 0.06), Basis(X, 0.22))
			caixa(O, Vector3(0.66, 0.10, 0.72), P)
			for u in 4:
				local(Vector3((u - 1.5) * 0.15, 0.11, 0.0), PI * 0.5)
				peixe(O, 0.54, "5290a1" if (u + j) % 2 == 0 else "c3d4d6")
				volta()
			volta()
		cesto(Vector3(-0.78, 0.0, 0.78), 0.28, 0.42)
		barril(Vector3(0.84, 0.0, 0.72), 0.62)

	elif tipo == "fruta":
		var cores_f := ["e54320", "f7a828", "7ea62a"]
		for j in 3:
			local(Vector3((j - 1) * 0.72, 0.80, 0.06), Basis(X, 0.22))
			caixa(O, Vector3(0.66, 0.10, 0.72), MEL)
			for u in 10:
				var fx := -0.22 + (u % 3) * 0.22 + sin(u * 2.1) * 0.03
				var fz := -0.22 + float(u / 3) * 0.18
				var fy := 0.13 + (0.06 if u >= 6 else 0.0)
				bola(Vector3(fx, fy, fz), Vector3.ONE * 0.095, cores_f[j], 5)
			volta()
		cesto(Vector3(0.75, 0.0, 0.78), 0.28, 0.42)
		for k in 5:
			bola(Vector3(0.75 + sin(k * 1.3) * 0.14, 0.46, 0.78 + cos(k * 1.3) * 0.14), Vector3.ONE * 0.095, "f7a828", 5)

	elif tipo == "legumes":
		for j in 3:
			local(Vector3((j - 1) * 0.72, 0.80, 0.06), Basis(X, 0.20))
			caixa(O, Vector3(0.66, 0.10, 0.72), P)
			if j == 0:
				# Repolhos verdes.
				for u in 6:
					bola(Vector3(-0.18 + (u % 3) * 0.18, 0.15, -0.15 + float(u / 3) * 0.28), Vector3(0.11, 0.10, 0.11), "5c8c2c", 6)
			elif j == 1:
				# Aboboras alaranjadas.
				for u in 4:
					bola(Vector3(-0.16 + (u % 2) * 0.32, 0.16, -0.16 + float(u / 2) * 0.30), Vector3(0.14, 0.11, 0.14), "de6a20", 6)
			else:
				# Beringelas roxas e cenouras.
				for u in 6:
					bola(Vector3(-0.20 + (u % 3) * 0.20, 0.13, -0.16 + float(u / 3) * 0.28), Vector3(0.08, 0.07, 0.14), "522a5c" if u % 2 == 0 else "e06924", 5)
			volta()
		cesto(Vector3(-0.76, 0.0, 0.78), 0.30, 0.44)

	elif tipo == "pao":
		for j in 3:
			caixa(Vector3((j - 1) * 0.72, 0.83, 0.06), Vector3(0.66, 0.06, 0.72), MEL, 0.01)
			if j != 1:
				for u in 4:
					bola(Vector3((j - 1) * 0.72 - 0.15 + (u % 2) * 0.30, 0.94, -0.12 + float(u / 2) * 0.30), Vector3(0.15, 0.09, 0.14), "d48c42", 6)
			else:
				for u in 4:
					bola(Vector3(-0.22 + u * 0.145, 0.93, 0.06), Vector3(0.065, 0.065, 0.28), "e2a452", 6)
		cesto(Vector3(0.76, 0.0, 0.78), 0.30, 0.46)
		# Saco de farinha.
		camada = 6
		torno(Vector3(-0.76, 0.0, 0.76), [0.0, 0.24, 0.28, 0.27, 0.56, 0.20, 0.66, 0.14], PANO, 8)
		camada = -1

	elif tipo == "panos":
		camada = 6
		var cores_p := ["c8302b", "2a558c", "e5a632", "35754b", PANO, "8a3868"]
		for i in 6:
			var px := -0.88 + i * 0.35
			tubo(Vector3(px, 0.80, -0.18), Vector3(px, 1.56, -0.26), 0.115, cores_p[i], 8)
		for i in 3:
			tubo(Vector3(-0.65 + i * 0.65, 0.88, 0.22), Vector3(-0.15 + i * 0.65, 0.88, 0.22), 0.095, cores_p[(i + 2) % 6], 8)
		# Pano caido na frente do balcao.
		dupla([Vector3(-0.55, 0.80, 0.55), Vector3(0.55, 0.80, 0.55), Vector3(0.48, 0.24, 0.58), Vector3(-0.48, 0.24, 0.58)], "c8302b")
		camada = -1

	elif tipo == "loica":
		caixa(Vector3(0.0, 0.96, -0.24), Vector3(2.05, 0.32, 0.36), MEL, 0.015)
		var cores_l := ["c56033", "35698c", "d99a45", "e6d0a8", "9e4429"]
		for i in 5:
			vaso(Vector3(-0.80 + i * 0.40, 1.12, -0.24), 0.62, cores_l[i])
		for i in 4:
			var lx := -0.68 + i * 0.45
			torno(Vector3(lx, 0.79, 0.22), [0.0, 0.12, 0.08, 0.17, 0.16, 0.15], cores_l[(i + 1) % 5], 8)
		vaso(Vector3(-0.82, 0.0, 0.78), 1.05, "c56033")
		vaso(Vector3(0.78, 0.0, 0.76), 0.85, "35698c")

	elif tipo == "cordas":
		for i in 3:
			corda(Vector3(-0.72 + i * 0.72, 0.80, 0.08), 0.26 - i * 0.03, 5)
		corda(Vector3(-0.35, 1.02, -0.10), 0.20, 4)
		corda(Vector3(0.78, 0.0, 0.76), 0.30, 5)
		cesto(Vector3(-0.78, 0.0, 0.78), 0.30, 0.44)
		rede(Vector3(-1.12, 2.20, 0.54), Vector3(1.12, 2.20, 0.54), 0.46, true)

	else:
		# Especiarias: sacos abertos com montinhos coloridos (acafrao, paprica, curcuma, ervas).
		var cores_e := ["f0b422", "c9321e", "e3751d", "5c7d28", "8f4522"]
		for i in 5:
			var sx := -0.84 + i * 0.42
			var sz := 0.12 if i % 2 == 0 else -0.12
			camada = 6
			torno(Vector3(sx, 0.79, sz), [0.0, 0.16, 0.18, 0.19, 0.30, 0.16], "c8a36c", 8)
			camada = -1
			bola(Vector3(sx, 0.99, sz), Vector3(0.15, 0.10, 0.15), cores_e[i], 6)
		for k in 2:
			var bx := -0.78 + k * 1.56
			camada = 6
			torno(Vector3(bx, 0.0, 0.78), [0.0, 0.22, 0.24, 0.26, 0.44, 0.22], "b8925e", 8)
			camada = -1
			bola(Vector3(bx, 0.45, 0.78), Vector3(0.20, 0.12, 0.20), cores_e[k], 6)

## Constroi os degraus solidos das 3 rotas de trepar (caixotes, toldo, varanda, beiral e telhado).
func _construir_apoios_trepar(rotas: Array) -> void:
	for r_i in rotas.size():
		var passos: Array = rotas[r_i] as Array
		for k in range(1, passos.size()):
			var st: Dictionary = passos[k] as Dictionary
			var p: Vector3 = st["pos"] as Vector3
			var tam: Vector3 = st["tam"] as Vector3
			var tipo: String = str(st["tipo"])
			if tipo == "caixote":
				# Caixote baixo assente no pavimento (topo em p.y).
				caixa(Vector3(p.x, p.y - tam.y * 0.5 - 0.12, p.z), Vector3(tam.x, tam.y + 0.24, tam.z), P, 0.02)
				caixa(Vector3(p.x, p.y - 0.05, p.z), Vector3(tam.x + 0.04, 0.10, tam.z + 0.04), MEL, 0.012)
			elif tipo == "caixote_alto":
				# Pilha de dois caixotes robustos encostados a banca/parede (topo em p.y).
				caixa(Vector3(p.x, p.y - tam.y * 0.5 - 0.12, p.z), Vector3(tam.x, tam.y + 0.24, tam.z), MEL, 0.02)
				caixa(Vector3(p.x, p.y - 0.05, p.z), Vector3(tam.x + 0.04, 0.10, tam.z + 0.04), P, 0.012)
				caixa(Vector3(p.x, p.y - tam.y * 0.52, p.z), Vector3(tam.x + 0.05, 0.08, tam.z + 0.05), ESC, 0.01)
			elif tipo == "toldo":
				# Plataforma firme do toldo com vigas e riscas coloridas.
				caixa(Vector3(p.x, p.y - 0.08, p.z), Vector3(tam.x, 0.16, tam.z), VERMELHO if r_i % 2 == 1 else AZUL_TOLDO, 0.015)
				caixa(Vector3(p.x, p.y - 0.19, p.z), Vector3(tam.x + 0.08, 0.08, tam.z + 0.08), P, 0.01)
			elif tipo == "varanda":
				# Varanda de madeira saliente com maos francesas.
				caixa(Vector3(p.x, p.y - 0.11, p.z), Vector3(tam.x, 0.22, tam.z), MEL, 0.02)
				caixa(Vector3(p.x, p.y - 0.28, p.z), Vector3(tam.x * 0.85, 0.14, tam.z * 0.85), ESC, 0.012)
			elif tipo == "beiral":
				# Beiral / guarda-sol de madeira de apoio antes do telhado.
				caixa(Vector3(p.x, p.y - 0.10, p.z), Vector3(tam.x, 0.20, tam.z), P, 0.018)
				caixa(Vector3(p.x, p.y - 0.24, p.z), Vector3(tam.x * 0.82, 0.12, tam.z * 0.82), ESC, 0.012)
			else:
				# Passadico / patamar de madeira assente no telhado (topo exato em telhadoN).
				caixa(Vector3(p.x, p.y - 0.12, p.z), Vector3(tam.x, 0.24, tam.z), MEL, 0.02)
				caixa(Vector3(p.x, p.y - 0.26, p.z), Vector3(tam.x * 0.9, 0.10, tam.z * 0.9), ESC, 0.012)
