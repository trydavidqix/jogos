extends "res://mundo/vila/pintor.gd"
## Dez casas distintas ao longo da rua do mercado (5 de cada lado) e duas fachadas
## portuarias de esquina no cais: 2 e 3 pisos, saliencias em enxaimel, portadas
## verdes e azuis, varandas, agua-furtada, telhados de barro, tabuletas em ferro,
## candeeiros e floreiras.

const ObraScript = preload("obra_cidade.gd")

const VERDE := "356e45"
const VERDE2 := "2b593a"
const AZUL2 := "2e699c"

var _detalhes: Array = []

func construir(pai: Node3D) -> Dictionary:
	rng.seed = 3107
	_detalhes.clear()
	var colisoes: Array = []

	# 5 casas do lado esquerdo (curva externa, lado = -1).
	var specs_esq: Array = [
		{"u": 0.12, "larg": 7.8, "prof": 6.2, "pisos": 2, "cal": CAL, "cor_j": AZ, "telha_tipo": "quatro", "varanda": true, "agua": true, "arco_t": true, "sinal": "ancora"},
		{"u": 0.31, "larg": 8.0, "prof": 6.4, "pisos": 3, "cal": CAL2, "cor_j": VERDE, "telha_tipo": "duas", "varanda": false, "agua": false, "arco_t": false, "sinal": "barril"},
		{"u": 0.50, "larg": 7.8, "prof": 6.0, "pisos": 2, "cal": "f7e8cc", "cor_j": AZUL2, "telha_tipo": "quatro", "varanda": true, "agua": true, "arco_t": true, "sinal": "jarro"},
		{"u": 0.69, "larg": 8.0, "prof": 6.2, "pisos": 3, "cal": "ecc49e", "cor_j": VERDE2, "telha_tipo": "duas", "varanda": true, "agua": false, "arco_t": false, "sinal": "pao"},
		{"u": 0.87, "larg": 7.6, "prof": 6.0, "pisos": 2, "cal": "f2dfc2", "cor_j": AZ, "telha_tipo": "quatro", "varanda": true, "agua": true, "arco_t": true, "sinal": "corda"},
	]
	# 5 casas do lado direito (curva interna, lado = +1).
	var specs_dir: Array = [
		{"u": 0.11, "larg": 7.6, "prof": 6.0, "pisos": 3, "cal": CAL, "cor_j": VERDE, "telha_tipo": "quatro", "varanda": true, "agua": false, "arco_t": true, "sinal": "peixe"},
		{"u": 0.29, "larg": 7.4, "prof": 5.8, "pisos": 2, "cal": "e9bd8d", "cor_j": AZUL2, "telha_tipo": "duas", "varanda": false, "agua": true, "arco_t": false, "sinal": "fruta"},
		{"u": 0.48, "larg": 7.5, "prof": 5.9, "pisos": 2, "cal": "f8ead2", "cor_j": VERDE2, "telha_tipo": "quatro", "varanda": true, "agua": false, "arco_t": true, "sinal": "pao"},
		{"u": 0.66, "larg": 7.4, "prof": 5.8, "pisos": 3, "cal": "f0cfa6", "cor_j": AZ, "telha_tipo": "duas", "varanda": true, "agua": false, "arco_t": false, "sinal": "pano"},
		{"u": 0.84, "larg": 7.4, "prof": 5.8, "pisos": 2, "cal": CAL2, "cor_j": VERDE, "telha_tipo": "quatro", "varanda": true, "agua": true, "arco_t": true, "sinal": "jarro"},
	]

	# Lado esquerdo parte A (casa portuaria oeste do cais + L0, L1, L2).
	_casa_cais_frente(Vector3(-12.2, ObraScript.Y_CAIS, -9.0), 8.2, 6.2, 2, CAL2, AZ, true, "ancora")
	_casa_cais_frente(Vector3(-21.2, ObraScript.Y_CAIS, -9.2), 8.4, 6.0, 3, "f4dfc0", VERDE, false, "peixe")
	for i in range(0, 3):
		_posicionar_casa_rua(specs_esq[i] as Dictionary, -1.0)
	colisoes.append(juntar(pai, "CasasEsquerdaA"))

	# Lado esquerdo parte B (L3, L4).
	for i in range(3, 5):
		_posicionar_casa_rua(specs_esq[i] as Dictionary, -1.0)
	colisoes.append(juntar(pai, "CasasEsquerdaB"))

	# Lado direito parte A (casas portuarias leste do cais + R0, R1, R2).
	_casa_cais_frente(Vector3(12.2, ObraScript.Y_CAIS, -9.0), 8.2, 6.2, 2, "f7e7cb", VERDE2, true, "barril")
	_casa_cais_frente(Vector3(21.2, ObraScript.Y_CAIS, -9.2), 8.4, 6.0, 3, CAL, AZUL2, false, "corda")
	for i in range(0, 3):
		_posicionar_casa_rua(specs_dir[i] as Dictionary, 1.0)
	colisoes.append(juntar(pai, "CasasDireitaA"))

	# Lado direito parte B (R3, R4).
	for i in range(3, 5):
		_posicionar_casa_rua(specs_dir[i] as Dictionary, 1.0)
	colisoes.append(juntar(pai, "CasasDireitaB"))

	# Detalhes pequenos sem colisao (tabuletas de ferro, candeeiros, flores nas janelas).
	for item in _detalhes:
		var d: Dictionary = item as Dictionary
		var tr: Transform3D = d["tr"] as Transform3D
		local(tr.origin, tr.basis)
		var tipo: String = str(d["tipo"])
		if tipo == "lampiao":
			lampiao(O)
		elif tipo == "floreira":
			_floreira()
		elif tipo == "sinal":
			_tabuleta_ferro(str(d["motivo"]))
		volta()
	juntar(pai, "FachadaRuaDetalhes", 110.0)

	return {"colisoes": colisoes}

func _basis_frente(frente: Vector3) -> Basis:
	var fz := Vector3(frente.x, 0.0, frente.z).normalized()
	var fx := Vector3.UP.cross(fz).normalized()
	return Basis(fx, Vector3.UP, fz)

func _posicionar_casa_rua(spec: Dictionary, lado: float) -> void:
	var u: float = float(spec["u"])
	var c: Vector3 = ObraScript.rua_centro(u)
	var dir: Vector3 = ObraScript.rua_direita(u)
	var meia: float = ObraScript.rua_meia_largura(u)
	var p := c + dir * (lado * meia)
	p.y = ObraScript.altura_calcada(p.x, p.z)
	var bas := _basis_frente(-dir * lado)
	local(p, bas)
	_construir_casa(spec)
	volta()

func _casa_cais_frente(p: Vector3, larg: float, prof: float, pisos: int, cal: String, cor_j: String, agua: bool, sinal: String) -> void:
	local(p, 0.0)
	_construir_casa({
		"larg": larg,
		"prof": prof,
		"pisos": pisos,
		"cal": cal,
		"cor_j": cor_j,
		"telha_tipo": "quatro" if pisos == 2 else "duas",
		"varanda": true,
		"agua": agua,
		"arco_t": pisos == 2,
		"sinal": sinal,
	})
	volta()

func _construir_casa(spec: Dictionary) -> void:
	var larg: float = float(spec["larg"])
	var prof: float = float(spec["prof"])
	var pisos: int = int(spec["pisos"])
	var cal: String = str(spec["cal"])
	var cor_j: String = str(spec["cor_j"])
	var telha_tipo: String = str(spec["telha_tipo"])
	var tem_varanda: bool = bool(spec["varanda"])
	var tem_agua: bool = bool(spec["agua"])
	var arco_terreo: bool = bool(spec["arco_t"])
	var motivo_sinal: String = str(spec["sinal"])

	var h1 := 2.95
	var h2 := 2.75
	var h3 := 2.65
	var sali1 := 0.42
	var sali2 := 0.34
	var y_beiral := h1 + h2 + (h3 if pisos >= 3 else 0.0)

	# Alicerce profundo (-1,0 m) para assentar firme na ladeira da rua sem nunca flutuar.
	caixa(Vector3(0.0, -0.35, -prof * 0.5), Vector3(larg + 0.16, 1.35, prof + 0.14), "8f7a6c")
	fundacao(Vector3(0.0, -0.55, 0.04), larg + 0.08, 1.25, 3)

	# === 1o PISO (TERREO): pedra clara + arco ou portal com batente e porta ===
	caixa(Vector3(0.0, h1 * 0.5, -prof * 0.5), Vector3(larg, h1, prof), cal)
	# Moldura horizontal de pedra / faixas laterais de cantaria nos cantos.
	for sx in [-1.0, 1.0]:
		for k in 5:
			var qh := 0.48
			var qx = sx * (larg * 0.5 - 0.18 + (0.04 if k % 2 == 0 else 0.0))
			caixa(Vector3(qx, 0.55 + k * 0.49, 0.02), Vector3(0.38 if k % 2 == 0 else 0.28, qh - 0.03, 0.18), sorte(ROCHA), 0.022)
	# Porta com batente (deslocada para um lado) e arco/janela do outro.
	var porta_x := -larg * 0.24
	local(Vector3(porta_x, 0.02, 0.07))
	batente(cor_j)
	porta(P if cor_j == VERDE or cor_j == VERDE2 else cor_j)
	volta()
	if arco_terreo:
		# Vao arqueado em pedra como oficina/armazem no terreo (estilo taverna.gd).
		var ax := larg * 0.22
		caixa(Vector3(ax, 1.12, -0.05), Vector3(2.0, 2.2, 0.24), "342536")
		arco(Vector3(ax, 1.48, 0.11), 0.96, 0.56, 0.72, 0.24, CAL2, true, 12)
		arco(Vector3(ax, 1.48, 0.14), 0.96, 0.56, 0.08, 0.08, "8d776a", false, 12)
		caixa(Vector3(ax, 0.78, 0.18), Vector3(2.15, 0.14, 0.36), MEL, 0.02)
	else:
		var jx := larg * 0.22
		janela(Vector3(jx, 1.62, 0.04), cor_j, 0.94)
		_agendar_detalhe("floreira", Vector3(jx, 0.96, 0.24))

	# Vigas de balanco e maos francesas sustentando a saliencia em enxaimel do 2o piso.
	caixa(Vector3(0.0, h1 - 0.04, sali1 * 0.5 - 0.06), Vector3(larg + 0.14, 0.22, sali1 + 0.24), ESC, 0.02)
	var n_vig := 6
	for iv in n_vig:
		var vx := lerpf(-larg * 0.45, larg * 0.45, float(iv) / float(n_vig - 1))
		viga(Vector3(vx, h1 - 0.62, 0.02), Vector3(vx, h1 - 0.06, sali1 - 0.04), 0.13, P, 0.14, 0.012)

	# === 2o PISO: saliencia em enxaimel (madeira escura + reboco claro) ===
	var p2_prof := prof + sali1
	var p2_zc := -prof * 0.5 + sali1 * 0.5
	caixa(Vector3(0.0, h1 + h2 * 0.5, p2_zc), Vector3(larg + 0.06, h2, p2_prof), cal)
	_enxaimel_fachada(h1, h2, larg + 0.06, sali1 + 0.02, true)
	# Janelas do 2o piso com portadas verdes/azuis e floreiras.
	var jxs2: Array[float] = [-larg * 0.27, larg * 0.27]
	for jx2 in jxs2:
		janela(Vector3(jx2, h1 + h2 * 0.52, sali1 + 0.04), cor_j, 0.96)
		_agendar_detalhe("floreira", Vector3(jx2, h1 + h2 * 0.52 - 0.68, sali1 + 0.24))
	# Varanda de madeira com balaustres quando prevista.
	if tem_varanda:
		var vl := larg * 0.56
		var vprof := 0.84
		var vy := h1 + 0.06
		var vz := sali1 + vprof * 0.5
		caixa(Vector3(0.0, vy, vz), Vector3(vl, 0.16, vprof), P, 0.02)
		for sx in [-1.0, 0.0, 1.0]:
			viga(Vector3(sx * vl * 0.44, vy - 0.55, sali1), Vector3(sx * vl * 0.44, vy - 0.04, sali1 + vprof - 0.08), 0.12, ESC, 0.12, 0.012)
		balaustres(Vector3(-vl * 0.46, vy + 0.08, sali1 + vprof - 0.08), Vector3(vl * 0.46, vy + 0.08, sali1 + vprof - 0.08), 0.78, 7, P)
		for sx in [-1.0, 1.0]:
			balaustres(Vector3(sx * vl * 0.46, vy + 0.08, sali1 + 0.04), Vector3(sx * vl * 0.46, vy + 0.08, sali1 + vprof - 0.08), 0.78, 2, P)

	# === 3o PISO (quando houver): segunda saliencia em enxaimel ===
	var z_frente_topo := sali1
	if pisos >= 3:
		var y3 := h1 + h2
		z_frente_topo = sali1 + sali2
		caixa(Vector3(0.0, y3 - 0.03, sali1 + sali2 * 0.5), Vector3(larg + 0.18, 0.20, sali2 + 0.24), ESC, 0.018)
		for iv in 5:
			var vx := lerpf(-larg * 0.42, larg * 0.42, float(iv) / 4.0)
			viga(Vector3(vx, y3 - 0.52, sali1 + 0.02), Vector3(vx, y3 - 0.04, z_frente_topo - 0.04), 0.12, P, 0.12, 0.01)
		caixa(Vector3(0.0, y3 + h3 * 0.5, -prof * 0.5 + z_frente_topo * 0.5), Vector3(larg + 0.12, h3, prof + z_frente_topo), cal)
		_enxaimel_fachada(y3, h3, larg + 0.12, z_frente_topo + 0.02, false)
		for jx3: float in [-larg * 0.25, larg * 0.25]:
			janela(Vector3(jx3, y3 + h3 * 0.50, z_frente_topo + 0.04), cor_j, 0.88)
			_agendar_detalhe("floreira", Vector3(jx3, y3 + h3 * 0.50 - 0.62, z_frente_topo + 0.22))

	# === BEIRAL, CAIBROS E TELHADO DE BARRO ===
	var tel_l := larg + 0.78
	var tel_p := prof + z_frente_topo + 0.88
	var tel_zc := -prof * 0.5 + z_frente_topo * 0.5
	var tel_h := 2.05 if telha_tipo == "quatro" else 2.35
	# Cornija e pontas de caibro sob o beiral.
	caixa(Vector3(0.0, y_beiral + 0.06, tel_zc), Vector3(tel_l - 0.14, 0.16, tel_p - 0.16), ESC)
	for ic in 9:
		var cx := lerpf(-larg * 0.48, larg * 0.48, float(ic) / 8.0)
		caixa(Vector3(cx, y_beiral - 0.06, z_frente_topo + 0.26), Vector3(0.12, 0.14, 0.65), MEL, 0.012)
	if telha_tipo == "duas":
		# Empenas laterais de reboco com enxaimel no triangulo do telhado.
		for sx in [-1.0, 1.0]:
			var gx = sx * (larg * 0.5 + 0.04)
			var zf := z_frente_topo + 0.02
			var zb := -prof - 0.02
			dupla([Vector3(gx, y_beiral, zb), Vector3(gx, y_beiral, zf), Vector3(gx, y_beiral + tel_h, (zb + zf) * 0.5)], cal)
		telhado(Vector3(0.0, y_beiral + 0.14, tel_zc), tel_l, tel_p, tel_h, 0.48, 0.0)
	else:
		# Quatro aguas (garantindo tel_l > 2*rec + 0,5 para nunca gerar triangulo degenerado).
		var rec := minf(tel_l * 0.34, tel_p * 0.44)
		telhado(Vector3(0.0, y_beiral + 0.14, tel_zc), tel_l, tel_p, tel_h, 0.48, rec)

	# Chamine no telhado.
	chamine(Vector3(larg * 0.28, y_beiral + 0.1, tel_zc - prof * 0.22), tel_h + 1.15, 0.78, cal)

	# Agua-furtada (estilo casa.gd) nas casas selecionadas.
	if tem_agua:
		_agua_furtada(Vector3(-larg * 0.10, y_beiral + 0.15, z_frente_topo + 0.12), cor_j, cal)

	# Candeeiro e tabuleta em ferro (sem colisao, construidos no lote de detalhes).
	_agendar_detalhe("lampiao", Vector3(larg * 0.02, h1 - 0.35, 0.08))
	_agendar_detalhe("sinal", Vector3(larg * 0.43, h1 + 0.32, sali1 + 0.05), motivo_sinal)

func _enxaimel_fachada(y0: float, h: float, larg: float, zf: float, com_cruz: bool) -> void:
	# Travessas horizontais (base, peitoril e topo).
	caixa(Vector3(0.0, y0 + 0.09, zf), Vector3(larg + 0.04, 0.16, 0.10), ESC, 0.012)
	caixa(Vector3(0.0, y0 + h - 0.09, zf), Vector3(larg + 0.04, 0.16, 0.10), ESC, 0.012)
	caixa(Vector3(0.0, y0 + h * 0.30, zf), Vector3(larg + 0.02, 0.12, 0.08), P, 0.01)
	# Prumos verticais.
	for fx: float in [-0.48, -0.02, 0.48]:
		caixa(Vector3(fx * larg, y0 + h * 0.5, zf), Vector3(0.14, h, 0.10), ESC, 0.012)
	# Diagonais nos cantos (enxaimel caracteristico).
	for sx in [-1.0, 1.0]:
		var x_fora: float = sx * larg * 0.47
		var x_dentro: float = sx * larg * 0.34
		viga(Vector3(x_fora, y0 + 0.14, zf), Vector3(x_dentro, y0 + h * 0.32, zf), 0.10, P, 0.08, 0.008)
		viga(Vector3(x_fora, y0 + h - 0.14, zf), Vector3(x_dentro, y0 + h * 0.68, zf), 0.10, P, 0.08, 0.008)
		if com_cruz:
			viga(Vector3(sx * larg * 0.04, y0 + 0.14, zf), Vector3(sx * larg * 0.15, y0 + h * 0.30, zf), 0.09, P, 0.07, 0.008)

func _agua_furtada(p: Vector3, cor_j: String, cal: String) -> void:
	local(p)
	for sx in [-1.0, 1.0]:
		caixa(Vector3(sx * 0.78, 0.66, -0.68), Vector3(0.28, 1.24, 1.38), cal)
		local(Vector3(sx * 0.74, 0.68, 0.08), 0.40 * sx)
		caixa(O, Vector3(0.32, 0.92, 0.07), variacao_escura(cor_j), 0.016)
		volta()
	caixa(Vector3(0.0, 0.62, -0.14), Vector3(1.36, 1.24, 0.07), "302333")
	arco(Vector3(0.0, 0.74, 0.02), 0.62, 0.42, 0.52, 0.18, cal, true, 10)
	caixa(Vector3(0.0, 1.28, -0.02), Vector3(1.68, 0.14, 0.12), cal)
	dupla([Vector3(-0.96, 1.22, 0.04), Vector3(0.96, 1.22, 0.04), Vector3(0.0, 1.82, 0.04)], cal)
	caixa(Vector3(0.0, 0.06, 0.12), Vector3(1.88, 0.14, 0.34), CAL2, 0.018)
	for sx in [-1.0, 1.0]:
		var a := Vector3(1.12 * sx, 1.04, 0.24)
		var b := Vector3(0.0, 1.82, 0.24)
		viga(a, b, 0.12, ESC, 0.14, 0.01)
		dupla([a, b, b - Z * 1.95, a - Z * 1.95], P)
		for k in 5:
			telha(a + Y * 0.04 - Z * (k * 0.38), b + Y * 0.04 - Z * (k * 0.38), 0.19, sorte(BARRO), 4)
	cumeeira(Vector3(0.0, 1.90, 0.34), Vector3(0.0, 1.90, -1.75), 0.13)
	volta()

func variacao_escura(c: String) -> Color:
	return variar(c, 0.65)

func _agendar_detalhe(tipo: String, p_local: Vector3, motivo: String = "") -> void:
	var tr := origem * Transform3D(Basis.IDENTITY, p_local)
	_detalhes.append({"tipo": tipo, "tr": tr, "motivo": motivo})

func _floreira() -> void:
	caixa(Vector3(0.0, 0.0, 0.0), Vector3(0.96, 0.18, 0.22), P, 0.016)
	caixa(Vector3(0.0, 0.08, 0.0), Vector3(0.88, 0.06, 0.16), ESC)
	for i in 3:
		flor(Vector3((i - 1) * 0.28, 0.12, 0.02), 0.28)

func _tabuleta_ferro(motivo: String) -> void:
	# Suporte em ferro forjado projetado para a rua (+Z local).
	camada = 5
	viga(O, Z * 1.28, 0.046, FERRO)
	viga(Vector3(0.0, -0.48, 0.0), Vector3(0.0, 0.0, 0.56), 0.038, FERRO)
	argola(Vector3(0.0, 0.12, 0.55), 0.11, 0.018, FERRO, 10)
	for zd: float in [0.46, 1.04]:
		tubo(Vector3(0.0, 0.0, zd), Vector3(0.0, -0.26, zd), 0.016, FERRO, 5)
	camada = -1
	# Placa de madeira pendurada com simbolo pintado/esculpido.
	caixa(Vector3(0.0, -0.52, 0.75), Vector3(0.07, 0.48, 0.68), MEL, 0.016)
	caixa(Vector3(0.0, -0.52, 0.75), Vector3(0.09, 0.52, 0.06), FERRO)
	if motivo == "peixe":
		local(Vector3(0.0, -0.52, 0.75), PI * 0.5)
		peixe(O, 0.68, OURO)
		volta()
	elif motivo == "ancora":
		camada = 5
		tubo(Vector3(0.0, -0.72, 0.75), Vector3(0.0, -0.32, 0.75), 0.025, FERRO, 6)
		tubo(Vector3(0.0, -0.42, 0.62), Vector3(0.0, -0.42, 0.88), 0.020, FERRO, 6)
		argola(Vector3(0.0, -0.64, 0.75), 0.13, 0.022, FERRO, 8)
		camada = -1
	elif motivo == "barril":
		local(Vector3(0.0, -0.68, 0.75), Basis.from_scale(Vector3.ONE * 0.34))
		torno(O, [0.0, 0.32, 0.48, 0.38, 0.95, 0.32], P, 8)
		volta()
	elif motivo == "jarro":
		vaso(Vector3(0.0, -0.72, 0.75), 0.64, "c56033")
	elif motivo == "pao":
		bola(Vector3(0.0, -0.52, 0.75), Vector3(0.09, 0.14, 0.22), "d69244", 7)
	elif motivo == "fruta":
		bola(Vector3(0.0, -0.52, 0.75), Vector3(0.11, 0.15, 0.15), "d83b28", 7)
	elif motivo == "pano":
		camada = 6
		caixa(Vector3(0.0, -0.56, 0.75), Vector3(0.09, 0.36, 0.44), "d33526", 0.01)
		camada = -1
	else:
		corda(Vector3(0.0, -0.52, 0.75), 0.15, 3)
