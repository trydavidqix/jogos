extends "res://mundo/vila/pintor.gd"
## Oito bancas do mercado (peixe, fruta, legumes, pao, panos, loica, cordas, especiarias)
## com toldos as riscas, balcoes trabalhados com tabuas, travessas e pano pendurado,
## sacos de pano com boca atada e grao a vista, e apoios solidos das 3 rotas de trepar.

const ObraScript = preload("obra_cidade.gd")
const Kit := preload("res://mundo/kit/kit.gd")

const Objetos := preload("res://mundo/kit/objetos.gd")
const ESCALA := .887
const TAMPO := .7975 * ESCALA
var objetos := Objetos.new()

const VERMELHO := "cf3e2c"
const AZUL_TOLDO := "2a5d96"
const SACO_COR := "c49f6c"
const SACO_ESC := "9d7b4f"

func construir(pai: Node3D, rotas: Array) -> Dictionary:
	rng.seed = 4813
	torto = 0.0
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
		_posicionar_banca(pai, spec, false)
	colisoes.append(juntar(pai, "BancasEstrutura"))

	for b in bancas:
		var spec: Dictionary = b as Dictionary
		_posicionar_banca(pai, spec, true)
	juntar(pai, "BancasMercadoria", 88.0)

	objetos.montar(pai)
	torto = 1.0
	_construir_apoios_trepar(pai, rotas)
	colisoes.append(juntar(pai, "TreparApoios"))
	_caixas_trepar(rotas)
	var cx := juntar(pai, "TreparCaixas"); cx.visible = false; colisoes.append(cx)  # so fisica: o que se ve sao os caixotes do kit

	return {"colisoes": colisoes}

func _basis_frente(frente: Vector3) -> Basis:
	var fz := Vector3(frente.x, 0.0, frente.z).normalized()
	var fx := Vector3.UP.cross(fz).normalized()
	return Basis(fx, Vector3.UP, fz)

## A inclinação segue a calçada. Os pés, o tampo e a mercadoria usam o mesmo plano.
func _inclinacao(z: float) -> Basis:
	var queda := ObraScript.altura_calcada(0, z - .5) - ObraScript.altura_calcada(0, z + .5)
	return Basis(X, atan(queda))


func _posicionar_banca(pai: Node3D, spec: Dictionary, so_mercadoria: bool) -> void:
	var u: float = spec["u"]
	var lado: float = spec["lado"]
	var p := ObraScript.rua_ponto(u, lado * (ObraScript.rua_meia_largura(u) - .88))
	var bas := _basis_frente(-ObraScript.rua_direita(u) * lado)
	if not so_mercadoria:
		local(p, bas)
		_toldo(spec["cor"])
		if spec["tipo"] == "cordas":
			rede(Vector3(-1.12, 2.20, .54), Vector3(1.12, 2.20, .54), .46, true)
		volta()
		return
	var apoio := _inclinacao(p.z) * bas
	var corpo := StaticBody3D.new()
	corpo.name = "Balcao_" + str(spec["tipo"])
	corpo.collision_mask = 0
	corpo.transform = Transform3D(apoio, p)
	pai.add_child(corpo)
	# O tampo avança além das laterais. O corpo termina no plano das ripas.
	Objetos.caixa(corpo, Vector3(0, .35 * ESCALA, .04 * ESCALA), Vector3(2.16, .7, .93) * ESCALA)
	Objetos.caixa(corpo, Vector3(0, .74875 * ESCALA, .04 * ESCALA), Vector3(2.34, .0975, .99) * ESCALA)
	local(p, apoio)
	local(O, Basis.from_scale(Vector3.ONE * ESCALA))
	_balcao(spec["cor"])
	volta()
	_mercadoria(spec["tipo"])
	_chao(spec["tipo"], corpo)
	volta()


func _toldo(cor_risca: String) -> void:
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


func _balcao(cor_risca: String) -> void:
	# === BALCAO TRABALHADO (frente, lados e costas): tabuas, travessas, prateleira e pano pendurado ===
	# Tampo superior de tabuas largas.
	for j: int in 5:
		caixa(Vector3(0.0, 0.76, -0.36 + j * 0.20), Vector3(2.34, 0.075, 0.19), variar(MEL, 0.88 + 0.14 * float(j % 2)), 0.01)
	# 4 pes de canto robustos + travessas horizontais inferiores e superiores.
	for sx: float in [-1.0, 1.0]:
		for sz: float in [-1.0, 1.0]:
			caixa(Vector3(sx * 1.04, 0.37, 0.04 + sz * 0.44), Vector3(0.11, 0.74, 0.11), ESC, 0.012)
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

## O pivô de cada GLB está no chão. Nos rolos em pé, o apoio é a ponta do eixo X.
func _por(nome: String, p: Vector3, tamanho: float, giro := 0.0, tom := Color.WHITE) -> void:
	var b := Basis(Y, giro).scaled(Vector3.ONE * tamanho)
	objetos.incluir(nome, origem * Transform3D(b, p), tom)


func _peixeira() -> void:
	for j in 3:
		var meio := Vector3((j - 1) * .66, TAMPO, .07)
		if j == 1:
			_por("engradado", meio, .87)
			for k in 4: _peixe_banca(meio + Vector3(.02 if k % 2 == 0 else -.02, .0352 * .87 + .049 + .087 * (k / 2), .068 if k % 2 == 0 else -.068), 0.0 if k % 2 == 0 else PI, 0.0, .39, k)
			for k in 4: _peixe_banca(meio + Vector3((k - 1.5) * .137, .279, .01), -PI * .5 + .42 + .07 * (k % 3 - 1), .34, .41 if k % 2 == 0 else .37, k + 1)
		else:  # quatro em baixo e três por cima, de cabeça para o freguês
			_por("prato", meio, 1.74)
			for k in 4: _peixe_banca(meio + Vector3((k - 1.5) * .134, .097, .02), -PI * .5 + .42 * (1 - j) + .06 * (k % 3 - 1), .28, .40 if k % 2 == 0 else .36, k + j)
			for k in 3: _peixe_banca(meio + Vector3((k - 1) * .137, .182, -.035), -PI * .5 + .42 * (1 - j) - .07 * (k - 1), .28, .37 if k == 1 else .34, k + j + 2)


## Um peixe deitado de lado. `giro` aponta a cabeça; `sobe` levanta a cauda, virando-o para a rua.
func _peixe_banca(pos: Vector3, giro: float, sobe: float, tam: float, tom: int) -> void:
	local(pos, Basis(X, sobe) * Basis(Y, giro) * Basis(X, -PI * .5).scaled(Vector3.ONE * tam))
	_peixe_feira(["3f7f94", "8fa9b4", "b5654e"][tom % 3], ["d9e6e2", "eef0e8", "f1d3b4"][tom % 3])
	volta()


## Cabeça em +X, dorso em +Y, lado visível em +Z. Comprimento perto de 1.
func _peixe_feira(dorso: String, barriga: String) -> void:
	local(O, Basis(Vector3(0, 0, .5), X, Y))
	torno(O, [-.37, .032, -.26, .062, -.08, .135, .09, .168, .22, .155, .32, .108, .39, .055, .425, .012], dorso, 12)
	volta()
	bola(Vector3(.05, -.048, .012), Vector3(.29, .108, .083), barriga, 10)
	dupla([Vector3(-.33, 0, 0), Vector3(-.55, .18, .012), Vector3(-.48, 0, 0), Vector3(-.55, -.18, .012)], dorso)
	dupla([Vector3(.16, .15, 0), Vector3(-.02, .25, 0), Vector3(-.13, .215, 0), Vector3(-.16, .1, 0)], dorso)
	dupla([Vector3(.1, -.03, .092), Vector3(-.06, .0, .122), Vector3(-.03, -.09, .112)], dorso)
	fio([Vector3(.15, .045, .085), Vector3(.128, -.01, .091), Vector3(.14, -.068, .087)], .006, "6d6a68", 4)
	fio([Vector3(.41, -.012, .006), Vector3(.375, -.034, .026), Vector3(.325, -.048, .046)], .008, "4b3b3c", 4)
	bola(Vector3(.29, .038, .058), Vector3(.034, .034, .02), "f7f1df", 7)
	bola(Vector3(.293, .038, .074), Vector3(.019, .019, .011), "231d22", 6)


func _horta(fruta: bool) -> void:
	for j in 3:
		var meio := Vector3((j - 1) * .66, TAMPO, .07)
		if not fruta and j == 1:
			_por("cenouras", meio, .87)
			continue
		var macas := fruta and j == 0
		_por("macas" if macas else "engradado", meio, .87)
		# Duas camadas apoiadas nas frestas da anterior, com folhas nos talos.
		camada = 6
		for i in range(8 if macas else 0, 12):
			var cima := i >= 8
			var x := -.174 + (i % 4) * .116
			var z := 0.0 if cima else (-.058 if i < 4 else .058)
			var pos := meio + Vector3(x, .0352 * .87 + .058 + (.1005 if cima else 0.0), z)
			var cor_fruta: String = ("f7a828" if j == 1 else "86ac36") if fruta else ("73a33e" if j == 0 else "713762")
			if macas:
				cor_fruta = "e54320"
				pos.y = TAMPO + .209
			local(pos, i * 1.67 + j)
			bola(O, Vector3.ONE * .058, variar(cor_fruta, .88 + .07 * (i % 4)), 7)
			if cima:
				tubo(Y * .05, Vector3(.006, .073, 0), .004, ESC, 5)
				var folha := Y * .064
				dupla([folha, folha + Vector3(.019, .008, -.012), folha + Vector3(.042, .014, .004), folha + Vector3(.016, .006, .013)], "4b7f36")
			volta()
		camada = -1


func _padaria() -> void:
	for j in 3:
		var meio := Vector3((j - 1) * .66, TAMPO, .05)
		_por("prato", meio, 1.74)
		camada = 6
		for i in (3 if j == 1 else 4):
			var longo := j == 1
			var x := (i - 1) * .119 if longo else (-.105 if i % 2 == 0 else .105)
			var z := .0 if longo else (-.099 if i < 2 else .099)
			var centro := meio + Vector3(x, .0056 * 1.74 + (.051 if longo else .072), z)
			local(centro, -.12 + .12 * (i % 3))
			bola(O, Vector3(.057, .051, .19) if longo else Vector3(.102, .072, .096), "e2a452" if longo else "d48c42", 8)
			for k in [-1, 0, 1]:
				var corte := Vector3(0, (.05 - .004 * absf(k)) if longo else (.071 - .006 * absf(k)), k * (.071 if longo else .035))
				local(corte, .31)
				bola(O, Vector3(.03 if longo else .052, .005, .008), "ffe1a0", 6)
				volta()
			volta()
		camada = -1


func _panos() -> void:
	var cores := ["c8302b", "2a558c", "e5a632", "35754b", PANO, "8a3868"]
	for i in 6:
		var t := 2.88 + .17 * (i % 3)
		var rot := Basis(Y, i * .63) * Basis(Z, PI * .5)
		var pos := Vector3(-.78 + i * .312, TAMPO + .121945 * t, -.14)
		objetos.incluir("rolo", origem * Transform3D(rot.scaled(Vector3.ONE * t), pos), Color(cores[i]))
	for i in 3:
		_por("rolo", Vector3((i - 1) * .64, TAMPO, .235), 2.33, .06 * (i - 1), Color(cores[i + 2]))
	camada = 6
	# A amostra de tecido dobra na borda do tampo e cai por fora da saia.
	var a := Vector3(-.49, TAMPO + .001, .478)
	var b := Vector3(.49, TAMPO + .001, .478)
	var c := Vector3(.475, .59, .54)
	var d := Vector3(-.475, .59, .54)
	dupla([a - Z * .085, b - Z * .085, b, a], "c8302b")
	dupla([a, b, c, d], "c8302b")
	dupla([d, c, Vector3(.44, .21, .53), Vector3(-.44, .21, .53)], "c8302b")
	camada = -1


func _louca() -> void:
	var cores := ["c56033", "35698c", "d99a45", "e6d0a8", "9e4429"]
	camada = 3
	for i in 5:
		vaso(Vector3(-.78 + i * .39, TAMPO, -.19), .68 + .08 * (i % 2), cores[i])
	for i in 4:
		var nome := "pote" if i % 2 == 0 else "bilha"
		_por(nome, Vector3(-.7 + i * .46, TAMPO, .236), .44 if nome == "pote" else .56, .5 * i, Color(cores[i + 1]))
	camada = -1


func _mercadoria(tipo: String) -> void:
	match tipo:
		"peixe": _peixeira()
		"fruta", "legumes": _horta(tipo == "fruta")
		"pao": _padaria()
		"panos": _panos()
		"loica": _louca()
		"cordas":
			_por("corda", Vector3(-.69, TAMPO, .04), 1.0)
			_por("cabo", Vector3(0, TAMPO, .05), .57, -.12)
			_por("amarra", Vector3(.69, TAMPO, .06), .74, .16)
		"especiarias":
			var cores := ["f0b422", "c9321e", "e3751d", "5c7d28", "8f4522"]
			for i in 5:
				_saco_pano(Vector3(-.79 + i * .395, TAMPO, .12 if i % 2 == 0 else -.12), .60, true, cores[i], SACO_COR if i % 2 == 0 else "b99464")


## Cestos e sacos ficam junto ao pano, fora das marcas das pessoas e do corredor.
func _chao(tipo: String, corpo: StaticBody3D) -> void:
	match tipo:
		"peixe":
			cesto(Vector3(-.72, 0, .74), .225, .37)
			var barril := Objetos.peca(corpo.get_parent(), "barril", origem * Vector3(.73, 0, .755), .575)
			barril.basis = origem.basis.scaled(barril.scale)
			_redondo(corpo, Vector3(.73, 0, .755), .218, .575)
		"fruta":
			cesto(Vector3(-.72, 0, .75), .23, .36)
			camada = 6
			for i in 5:
				var a := i * TAU / 5.0
				bola(Vector3(-.72 + sin(a) * .122, .435, .75 + cos(a) * .122), Vector3.ONE * .07, "f7a828", 6)
			camada = -1
		"legumes": cesto(Vector3(.73, 0, .75), .235, .38)
		"pao":
			cesto(Vector3(.75, 0, .735), .215, .39)
			_saco_pano(Vector3(-.75, 0, .77), .8, false, "dfb048")
			_redondo(corpo, Vector3(-.75, 0, .77), .218, .55)
			_saco_pano(Vector3(-.23, 0, .755), .74, true, "dfb048", "b89260")
		"loica":
			camada = 3
			vaso(Vector3(-.76, 0, .76), .93, "c56033")
			_redondo(corpo, Vector3(-.76, 0, .76), .218, .534)
			vaso(Vector3(.94, 0, .695), .68, "35698c")
			camada = -1
		"cordas":
			_por("amarra", Vector3(-.05, 0, .77), .58)
			cesto(Vector3(-.74, 0, .74), .22, .39)
		"especiarias":
			_saco_pano(Vector3(-.76, 0, .77), .78, true, "f0b422", "b8925e")
			_saco_pano(Vector3(.88, 0, .75), .71, false, "c9321e")
			_redondo(corpo, Vector3(.88, 0, .75), .194, .49)


func _redondo(corpo: StaticBody3D, p: Vector3, raio: float, h: float) -> void:
	var cilindro := CylinderShape3D.new()
	cilindro.radius = raio
	cilindro.height = h
	var forma := CollisionShape3D.new()
	forma.shape = cilindro
	forma.position = p + Y * (h * .5)
	corpo.add_child(forma)

## Constroi os degraus solidos e visiveis das 3 rotas de trepar (caixotes, toldo, varanda, beiral e telhado),
## orientados ao longo da curva da rua e apoiados com maos francesas na fachada.
func _caixas_trepar(rotas: Array) -> void:
	for passos: Array in rotas:
		for st: Dictionary in passos:
			if not String(st["tipo"]).begins_with("caixote"): continue
			var p: Vector3 = st["pos"]; var tam: Vector3 = st["tam"]; local(p, _basis_rota(p))
			caixa(Vector3(0.0, -tam.y * 0.5 - 0.12, 0.0), Vector3(tam.x, tam.y + 0.24, tam.z), P, 0.02); volta()

func _basis_rota(p: Vector3) -> Basis:
	var pr: Vector2 = ObraScript.projetar_rua(p.x, p.z)
	return _basis_frente(ObraScript.rua_direita(pr.x) * (1.0 if pr.y < 0.0 else -1.0))

## Caixotes do kit no chao; dai para cima, sobrados de tabuas presos a parede por maos francesas.
## O topo de cada apoio fica exato em p.y e a tabua vai da borda da rua ate a fachada.
func _construir_apoios_trepar(pai: Node3D, rotas: Array) -> void:
	for r_i: int in rotas.size():
		var passos: Array = rotas[r_i]
		for k: int in range(1, passos.size()):
			var st: Dictionary = passos[k]; var p: Vector3 = st["pos"]; var tam: Vector3 = st["tam"]; var tipo: String = st["tipo"]
			var bas := _basis_rota(p)
			if tipo.begins_with("caixote"):
				var n := 1 if tipo == "caixote" else 2; var alto := tam.y / n
				for i in n:
					var no: Node3D = Kit.peca("caixote", false); pai.add_child(no)
					var gira := Basis(Vector3.UP, 0.05 * (1 if i else -1))
					no.transform = Transform3D(bas * gira * Basis.from_scale(Vector3((tam.x + 0.02) / 1.251, alto / 0.8625, (tam.z + 0.02) / 1.026)), p - Vector3.UP * (tam.y - i * alto))
				continue
			var pr: Vector2 = ObraScript.projetar_rua(p.x, p.z)
			var fundo := -(ObraScript.rua_meia_largura(pr.x) - absf(pr.y) + 0.45); var frente := tam.z * 0.5
			local(p, bas)
			var larg := tam.x / 5.0
			for i in 5:  # tabuas gastas, cada uma com o seu comprimento
				var sai := 0.07 * sin(i * 2.3 + k + r_i)
				caixa(Vector3((i - 2.0) * larg, -0.05, (fundo + frente + sai) * 0.5), Vector3(larg - 0.025, 0.10, frente - fundo + sai), [P, MEL, P, ESC][(i + k) % 4], 0.025)
			viga(Vector3(-tam.x * 0.54, -0.17, frente - 0.16), Vector3(tam.x * 0.54, -0.17, frente - 0.16), 0.14, ESC, 0.14, 0.03)
			viga(Vector3(-tam.x * 0.52, -0.17, fundo + 0.62), Vector3(tam.x * 0.52, -0.17, fundo + 0.62), 0.13, ESC, 0.13, 0.03)
			for sx: float in [-0.40, 0.40]:
				viga(Vector3(sx * tam.x, -0.86, fundo + 0.42), Vector3(sx * tam.x, -0.20, frente - 0.20), 0.12, P, 0.13, 0.03)
				viga(Vector3(sx * tam.x, -1.0, fundo + 0.46), Vector3(sx * tam.x, -0.10, fundo + 0.46), 0.15, ESC, 0.14, 0.03)
			if tipo == "toldo":  # sanefa de pano a volta da borda
				camada = 6
				var risca := VERMELHO if r_i % 2 == 1 else AZUL_TOLDO
				for i in 7:
					caixa(Vector3((i - 3) * tam.x / 7.0, -0.22 - 0.03 * (i % 2), frente + 0.06), Vector3(tam.x / 7.0 - 0.006, 0.30 + 0.06 * (i % 2), 0.03), PANO if i % 2 == 0 else risca, 0.012)
				camada = -1
			volta()
			if tipo in ["varanda", "telhado"]:
				for sx: float in [-0.38, 0.38]:
					var no: Node3D = Kit.peca("vaso", false); pai.add_child(no)
					no.transform = Transform3D(bas * Basis.from_scale(Vector3.ONE * 0.62), p + bas * Vector3(sx * tam.x, 0.0, fundo + 0.68))
