extends "res://mundo/vila/pintor.gd"
## Cais portuaria: muralha de pedra de 60 m, escadas para a agua, tres molhes
## de madeira (vaga livre 6 x 3 m no molhe do meio), cabecos, guindaste de madeira,
## caixotes, redes, barris e cestos.

const LAJES := ["dcbb98", "f1d4ae", "eac59d", "d7b093", "d1b195", "e2be97", "f3cd9c"]
const MADEIRA_DECK := ["ac6940", "9f5331", "b36b45", "c18051", "a7663f"]

func construir(pai: Node3D) -> Dictionary:
	rng.seed = 1409
	var colisoes: Array = []

	var m_muralha := _construir_muralha(pai)
	colisoes.append(m_muralha)

	var m_molhes := _construir_molhes(pai)
	colisoes.append(m_molhes)

	_construir_aderecos(pai)
	return {"colisoes": colisoes}

func _construir_muralha(pai: Node3D) -> MeshInstance3D:
	# Muralha de 60 m (x = -30 a +30) com arcos recuados, base molhada (camada = 8) e capeamento.
	local(Vector3(0.0, 1.2, 0.0))
	# Corpo solido de sustentacao atras da face frontal.
	camada = 8
	caixa(Vector3(0.0, -2.35, -1.6), Vector3(60.0, 2.3, 3.0), "7b6b64")
	camada = -1
	caixa(Vector3(0.0, -0.62, -1.55), Vector3(60.0, 1.2, 2.9), "998377")

	# 16 vaos com arcos de cantaria ao longo dos 60 m (pulando as duas escadarias de agua).
	var larg_vao := 3.75
	for i in 16:
		var cx := -30.0 + (i + 0.5) * larg_vao
		if absf(cx + 8.5) < 1.9 or absf(cx - 9.5) < 1.9:
			continue
		_arco_muralha(cx, larg_vao)

	# Pontas laterais da muralha (-30 e +30) fechadas com cantaria.
	for lado: float in [-1.0, 1.0]:
		local(Vector3(lado * 30.0, -1.2, -4.5), lado * PI * 0.5)
		camada = 8
		fundacao(Vector3(0.0, -1.2, 0.0), 9.0, 1.4, 3)
		camada = -1
		fundacao(Vector3(0.0, 0.2, 0.0), 9.0, 1.0, 3)
		volta()

	# Duas escadarias de pedra descendo do cais (y = 1.2) ate a agua (y = -0.5).
	for ex: float in [-8.5, 9.5]:
		_escada_pedra_agua(ex)

	# Capeamento de lajes de borda ao longo de todo o cais (exceto nos lances de escada).
	for i in 56:
		var x := -29.46 + i * (58.92 / 55.0)
		if absf(x + 8.5) < 1.45 or absf(x - 9.5) < 1.45:
			continue
		caixa(Vector3(x, -0.085, -0.18), Vector3(1.04, 0.17, 0.52), sorte(LAJES), 0.02)
	volta()
	return juntar(pai, "MuralhaCais", 0.0, false)

func _arco_muralha(cx: float, larg: float) -> void:
	local(Vector3(cx, -1.2, 0.05))
	var r := larg * 0.30
	# Fundo escuro sob o arco.
	camada = 8
	caixa(Vector3(0.0, 0.05, -0.82), Vector3(larg, 2.0, 0.2), "382f39")
	# Pilares laterais com pedra molhada (camada = 8) na zona da mare e pedra seca (camada = 1) acima.
	var m := larg * 0.5 - r
	for s: float in [-1.0, 1.0]:
		var px: float = (larg * 0.5 - m * 0.5) * s
		camada = 8
		caixa(Vector3(px, -0.55, -0.42), Vector3(m, 1.65, 0.88), "7c6c65")
		fundacao(Vector3(px, -0.85, 0.02), m, 1.15, 3)
		camada = 1
		caixa(Vector3(px, 0.65, -0.42), Vector3(m, 0.85, 0.88), "917a6e")
		camada = -1
		fundacao(Vector3(px, 0.30, 0.02), m, 0.85, 2)
	# Arco de pedra seca acima da linha de mare.
	camada = -1
	arco(Vector3(0.0, 0.25, 0.02), r, 0.58, 0.90, 0.86, "998377", true, 10)
	for i in 9:
		var u0 := PI * i / 9.0 + 0.015
		var u1 := PI * (i + 1) / 9.0 - 0.015
		var a := Vector3(cos(u0) * r, 0.25 + sin(u0) * 0.58, 0.08)
		var b := Vector3(cos(u1) * r, 0.25 + sin(u1) * 0.58, 0.08)
		var e := Vector3(cos(u0) * 0.21, sin(u0) * 0.25, 0.0)
		var f := Vector3(cos(u1) * 0.21, sin(u1) * 0.25, 0.0)
		face([a, b, b + f, a + e], sorte(ROCHA), Z)
		face([a, b, b - Z * 0.16, a - Z * 0.16], "594f50", -Y)
	volta()

func _escada_pedra_agua(ex: float) -> void:
	# Degraus de pedra de z = 0 ate z = 3.0 descendo de y_rel = 0 ate y_rel = -1.62.
	for i: int in 9:
		var y_deg := -0.09 - i * 0.18
		var z_deg := 0.18 + i * 0.33
		camada = 8 if y_deg < -0.35 else 1
		caixa(Vector3(ex, y_deg - 0.32, z_deg), Vector3(2.6, 0.64, 0.34), "968274")
		camada = -1
		for j: int in 3:
			caixa(Vector3(ex + (j - 1) * 0.86, y_deg + 0.04, z_deg), Vector3(0.84, 0.10, 0.35), sorte(LAJES), 0.015)
	# Muretes laterais da escada.
	for s: float in [-1.0, 1.0]:
		camada = 8
		caixa(Vector3(ex + s * 1.44, -1.25, 1.45), Vector3(0.32, 1.65, 3.0), "7b6b64")
		camada = 1
		caixa(Vector3(ex + s * 1.44, -0.22, 1.05), Vector3(0.34, 0.52, 2.2), "9b8577", 0.02)
	camada = -1

func _construir_molhes(pai: Node3D) -> MeshInstance3D:
	# 1. Molhe do meio (x = 0, largura 3,6 m, z = 0..16, vaga livre 6 x 3 m em x=1,8..4,8 z=7..13).
	_molhe_madeira(0.0, 3.6, 16.0, 1.10, -1.0, true)
	# 2. Molhe esquerdo (x = -18, largura 3,2 m, z = 0..14).
	_molhe_madeira(-18.0, 3.2, 14.0, 1.15, 1.0, false)
	# 3. Molhe direito (x = +19, largura 3,2 m, z = 0..13,5).
	_molhe_madeira(19.0, 3.2, 13.5, 1.15, -1.0, false)
	return juntar(pai, "Molhes")

func _molhe_madeira(cx: float, larg: float, comp: float, y_deck: float, lado_escada: float, eh_meio: bool) -> void:
	var rampa_z := 2.0
	# Tabuas do piso bem juntas para que a colisao seja continua e sem degraus.
	var n_tab := ceili(comp / 0.38)
	var dz := comp / float(n_tab)
	for i in n_tab:
		var z := (i + 0.5) * dz
		var t_r := clampf(z / rampa_z, 0.0, 1.0)
		var y := lerpf(1.2, y_deck, t_r)
		var incl := atan2(1.2 - y_deck, rampa_z) if z < rampa_z else 0.0
		local(Vector3(cx, y - 0.075, z), Basis(X, incl))
		caixa(O, Vector3(larg, 0.15, dz - 0.004), sorte(MADEIRA_DECK), 0.012)
		for s: float in [-1.0, 1.0]:
			tubo(Vector3(s * (larg * 0.40), 0.072, 0.0), Vector3(s * (larg * 0.40), 0.082, 0.0), 0.022, FERRO, 5)
		volta()

	# Longarinas inferiores e travessas.
	for s: float in [-1.0, 1.0]:
		caixa(Vector3(cx + s * (larg * 0.38), y_deck - 0.28, comp * 0.5), Vector3(0.24, 0.26, comp), ESC, 0.016)
	caixa(Vector3(cx, y_deck - 0.28, comp * 0.5), Vector3(0.22, 0.24, comp), ESC, 0.014)

	# Estacas (pares ao longo do molhe) e cabecos de amarracao.
	var n_est := ceili(comp / 3.2) + 1
	for i in n_est:
		var z := minf(comp - 0.35, 0.6 + i * 3.15)
		for s: float in [-1.0, 1.0]:
			var px: float = cx + s * (larg * 0.44)
			# No molhe do meio, mantem a vaga livre (lado +X, z = 7..13) sem cabeco saliente.
			var tem_cabeco := (i == 0 or i == n_est - 1 or i % 2 == 0)
			if eh_meio and s > 0.0 and z > 6.6 and z < 13.4:
				tem_cabeco = false
			var topo := (y_deck + 0.58) if tem_cabeco else (y_deck - 0.14)
			tubo(Vector3(px, -3.2, z), Vector3(px, topo, z), 0.16, P, 8, 0.145)
			if tem_cabeco:
				tubo(Vector3(px, topo, z), Vector3(px, topo + 0.05, z), 0.175, MEL, 8)
				corda(Vector3(px, y_deck + 0.26, z), 0.17, 3)
		# Travessa horizontal entre as estacas.
		viga(Vector3(cx - larg * 0.44, y_deck - 0.45, z), Vector3(cx + larg * 0.44, y_deck - 0.45, z), 0.16, P)

	# Escada de madeira na lateral do molhe ate o nivel da agua.
	var esc_x := cx + lado_escada * (larg * 0.5 + 0.42)
	var esc_z0 := 4.4
	for k in 5:
		var yk := y_deck - 0.16 - k * 0.20
		var zk := esc_z0 + k * 0.36
		caixa(Vector3(esc_x, yk, zk), Vector3(0.84, 0.09, 0.32), MEL, 0.012)
	for s: float in [-1.0, 1.0]:
		viga(Vector3(esc_x + s * 0.38, y_deck - 0.10, esc_z0 - 0.15), Vector3(esc_x + s * 0.38, 0.08, esc_z0 + 1.85), 0.10, ESC)
		tubo(Vector3(esc_x + s * 0.38, -2.5, esc_z0 + 1.75), Vector3(esc_x + s * 0.38, y_deck + 0.35, esc_z0 + 1.75), 0.09, P, 7)

func _construir_aderecos(pai: Node3D) -> void:
	# Guindaste de madeira robusto na borda do cais perto do molhe esquerdo.
	_guindaste_madeira(Vector3(-12.5, 1.2, -1.4))

	# Lampioes de cais em postes de madeira/ferro (molhes e muralha).
	for lp: Vector3 in [
		Vector3(-1.45, 1.1, 15.2),
		Vector3(-19.2, 1.15, 13.2),
		Vector3(20.2, 1.15, 12.8),
		Vector3(-5.2, 1.2, -0.55),
		Vector3(5.2, 1.2, -0.55),
	]:
		tubo(lp, lp + Y * 3.1, 0.095, ESC, 7, 0.075)
		caixa(lp + Y * 0.14, Vector3(0.32, 0.28, 0.32), P, 0.02)
		local(lp + Y * 2.95, PI if lp.z < 0.0 else 0.0)
		lampiao(O)
		volta()

	# Redes de pesca estendidas em cavaletes de madeira no cais e nos molhes laterais.
	_cavalete_rede(Vector3(-23.5, 1.2, -2.4), 0.18)
	_cavalete_rede(Vector3(24.0, 1.2, -2.2), -0.22)
	rede(Vector3(-19.35, 1.72, 4.0), Vector3(-19.35, 1.68, 9.8), 0.65, true)
	rede(Vector3(20.35, 1.72, 3.8), Vector3(20.35, 1.68, 9.5), 0.62, true)

	# Pilhas de caixotes, barris, cestos e cordas pelo cais e molhes laterais
	# (nunca bloqueando o eixo central do molhe do meio nem a vaga 6 x 3 m).
	_pilha_carga(Vector3(-15.5, 1.2, -2.2), 0.15)
	_pilha_carga(Vector3(-26.5, 1.2, -3.5), -0.35)
	_pilha_carga(Vector3(12.2, 1.2, -2.5), -0.18)
	_pilha_carga(Vector3(26.5, 1.2, -3.2), 0.28)

	# Aderecos no molhe esquerdo.
	_caixote(Vector3(-18.7, 1.15, 5.2), Vector3(0.75, 0.62, 0.72), 0.22)
	barril(Vector3(-17.1, 1.15, 8.6), 0.82)
	cesto(Vector3(-17.2, 1.15, 9.5), 0.34, 0.48)
	corda(Vector3(-18.6, 1.15, 11.4), 0.28, 5)

	# Aderecos no molhe direito perto do marcador 'pescador' (18.6, 1.15, 10.6).
	cesto(Vector3(19.65, 1.15, 10.5), 0.36, 0.50)
	cesto(Vector3(19.55, 1.15, 11.25), 0.30, 0.40)
	for fi in 4:
		local(Vector3(19.6 + sin(fi * 1.9) * 0.12, 1.66, 10.48 + cos(fi * 1.9) * 0.12), fi * 0.8)
		peixe(O, 0.58, "5290a1" if fi % 2 == 0 else "c3d4d6")
		volta()
	barril(Vector3(18.0, 1.15, 7.6), 0.85)
	_caixote(Vector3(19.7, 1.15, 6.2), Vector3(0.74, 0.58, 0.68), -0.14)
	corda(Vector3(18.2, 1.15, 12.2), 0.26, 4)
	# Vara de pescar apoiada junto ao pescador.
	tubo(Vector3(19.1, 1.18, 11.1), Vector3(19.5, 2.55, 13.4), 0.024, MEL, 5, 0.010)
	fio([Vector3(19.5, 2.55, 13.4), Vector3(19.5, 0.25, 13.6)], 0.008, PANO, 4)

	# Aderecos discretos na borda oeste do molhe do meio (mantendo passagem central > 2,4 m livre).
	corda(Vector3(-1.35, 1.1, 8.2), 0.24, 4)
	cesto(Vector3(-1.32, 1.1, 13.4), 0.30, 0.42)
	remo(Vector3(-1.45, 1.1, 12.2), Vector3(-1.18, 2.45, 12.6))

	juntar(pai, "AderecosCais", 140.0)

func _guindaste_madeira(p: Vector3) -> void:
	local(p, 0.12)
	# Base octogonal de pedra e vigas em cruz.
	camada = 1
	caixa(Vector3(0.0, 0.24, 0.0), Vector3(1.65, 0.48, 1.65), "8f7b6e", 0.05)
	camada = -1
	caixa(Vector3(0.0, 0.54, 0.0), Vector3(1.85, 0.18, 0.42), ESC, 0.02)
	caixa(Vector3(0.0, 0.54, 0.0), Vector3(0.42, 0.18, 1.85), ESC, 0.02)
	# Mastro central giratorio e maos francesas.
	pilar(Vector3(0.0, 0.55, 0.0), 4.6, 0.34)
	for s: float in [-1.0, 1.0]:
		viga(Vector3(s * 0.78, 0.60, 0.0), Vector3(s * 0.14, 2.15, 0.0), 0.15, P, 0.15, 0.015)
	viga(Vector3(0.0, 0.60, -0.78), Vector3(0.0, 2.25, -0.14), 0.16, P, 0.16, 0.015)
	# Lanca inclinada projetada sobre a agua (+Z) com escora e contrapeso.
	viga(Vector3(0.0, 2.55, 0.05), Vector3(0.0, 5.45, 3.45), 0.20, MEL, 0.22, 0.018)
	viga(Vector3(0.0, 4.95, 0.0), Vector3(0.0, 5.45, 3.45), 0.13, P, 0.14, 0.012)
	viga(Vector3(0.0, 4.85, 0.0), Vector3(0.0, 4.10, -1.65), 0.14, P, 0.14, 0.012)
	# Caixa de pedras de contrapeso atras.
	caixa(Vector3(0.0, 3.85, -1.65), Vector3(0.76, 0.58, 0.72), ESC, 0.02)
	# Guincho com manivela e tambor de corda.
	tubo(Vector3(-0.42, 1.55, -0.32), Vector3(0.42, 1.55, -0.32), 0.14, MEL, 10)
	argola(Vector3(0.50, 1.55, -0.32), 0.36, 0.026, FERRO, 10)
	# Roldana na ponta, cabo e caixote icado sobre a agua.
	camada = 5
	argola(Vector3(0.0, 5.20, 3.35), 0.20, 0.04, FERRO, 10)
	camada = -1
	fio([Vector3(0.0, 1.65, -0.32), Vector3(0.0, 4.98, 0.15), Vector3(0.0, 5.38, 3.35), Vector3(0.0, 2.55, 3.35)], 0.028, "d6964c", 5)
	# Gancho de ferro e carga suspensa.
	camada = 5
	argola(Vector3(0.0, 2.42, 3.35), 0.12, 0.024, FERRO, 8)
	camada = -1
	_caixote(Vector3(0.0, 1.52, 3.35), Vector3(0.86, 0.78, 0.86), 0.35)
	volta()

func _cavalete_rede(p: Vector3, ang: float) -> void:
	local(p, ang)
	for s: float in [-1.0, 1.0]:
		tubo(Vector3(s * 1.35, 0.0, 0.0), Vector3(s * 1.48, 2.25, 0.0), 0.072, P, 7)
		tubo(Vector3(s * 1.35, 0.0, 0.45), Vector3(s * 1.46, 2.15, 0.04), 0.055, ESC, 6)
	tubo(Vector3(-1.55, 2.15, 0.0), Vector3(1.55, 2.15, 0.0), 0.058, MEL, 7)
	rede(Vector3(-1.42, 2.10, 0.04), Vector3(1.42, 2.10, 0.04), 1.08, true)
	cesto(Vector3(-0.75, 0.0, 0.42), 0.36, 0.48)
	barril(Vector3(0.85, 0.0, 0.35), 0.84)
	volta()

func _pilha_carga(p: Vector3, ang: float) -> void:
	local(p, ang)
	_caixote(Vector3(-0.55, 0.0, 0.0), Vector3(0.92, 0.78, 0.88), 0.08)
	_caixote(Vector3(0.45, 0.0, 0.12), Vector3(0.84, 0.72, 0.82), -0.18)
	_caixote(Vector3(-0.10, 0.76, 0.04), Vector3(0.74, 0.64, 0.74), 0.32)
	barril(Vector3(1.32, 0.0, -0.15), 0.92)
	barril(Vector3(1.10, 0.0, 0.68), 0.82)
	cesto(Vector3(-1.32, 0.0, 0.35), 0.34, 0.48)
	corda(Vector3(-0.45, 0.0, 0.92), 0.26, 4)
	volta()

func _caixote(p: Vector3, tam: Vector3, ang: float) -> void:
	local(p + Y * (tam.y * 0.5), ang)
	caixa(O, tam * 0.92, P, 0.015)
	# Moldura exterior de ripas.
	var sx := tam.x * 0.5
	var sy := tam.y * 0.5
	var sz := tam.z * 0.5
	for i: float in [-1.0, 1.0]:
		caixa(Vector3(i * (sx - 0.045), 0.0, 0.0), Vector3(0.09, tam.y, tam.z), MEL, 0.01)
		caixa(Vector3(0.0, i * (sy - 0.045), 0.0), Vector3(tam.x, 0.09, tam.z), MEL, 0.01)
	viga(Vector3(-sx + 0.06, -sy + 0.06, sz - 0.01), Vector3(sx - 0.06, sy - 0.06, sz - 0.01), 0.075, MEL, 0.04)
	viga(Vector3(-sx + 0.06, -sy + 0.06, -sz + 0.01), Vector3(sx - 0.06, sy - 0.06, -sz + 0.01), 0.075, MEL, 0.04)
	volta()
