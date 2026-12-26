extends "res://mundo/vila/pintor.gd"
## Obra da cidade portuaria: curvas da rua, relevo, calcada continua de lajes
## irregulares (aresta <= 1,2 m), marcadores, rotas de trepar e orquestracao.

const CaisCidadeScript = preload("cais_cidade.gd")
const CasarioScript = preload("casario_kit.gd")
var _ys := PackedFloat32Array()  ## alturas da malha do terreno
const MercadoCidadeScript = preload("mercado_cidade.gd")
const PracaCidadeScript = preload("praca_cidade.gd")
const FundoCidadeScript = preload("fundo_cidade.gd")

const Y_CAIS := 1.2
const Y_PRACA := 4.4
const RUA_Z_INI := -8.0
const RUA_Z_FIM := -50.0
const RUA_DZ := 42.0
const RUA_CURVA_X := 15.5

const PRACA_X0 := 9.2
const PRACA_X1 := 34.8
const PRACA_Z0 := -74.0
const PRACA_Z1 := -49.5

const FONTE_POS := Vector3(20.2, Y_PRACA, -60.5)
const ARVORE_POS := Vector3(13.8, Y_PRACA, -62.5)
const FERRARIA_POS := Vector3(24.5, Y_PRACA, -69.5)

static func _smooth01(t: float) -> float:
	var u := clampf(t, 0.0, 1.0)
	return u * u * (3.0 - 2.0 * u)

static func rua_y(u: float) -> float:
	return Y_CAIS + (Y_PRACA - Y_CAIS) * _smooth01(u)

static func rua_centro(u: float) -> Vector3:
	var t := clampf(u, 0.0, 1.0)
	return Vector3(RUA_CURVA_X * t * t, rua_y(t), RUA_Z_INI - RUA_DZ * t)

static func rua_tangente(u: float) -> Vector3:
	var t := clampf(u, 0.0, 1.0)
	return Vector3(2.0 * RUA_CURVA_X * t, 0.0, -RUA_DZ).normalized()

static func rua_direita(u: float) -> Vector3:
	var tang := rua_tangente(u)
	return Vector3(-tang.z, 0.0, tang.x)

static func rua_meia_largura(u: float) -> float:
	var t := clampf(u, 0.0, 1.0)
	return 3.85 - 0.50 * sin(PI * t)

static func rua_ponto(u: float, lat: float, dy: float = 0.0) -> Vector3:
	var c := rua_centro(u)
	var d := rua_direita(u)
	var p := c + d * lat
	p.y = altura_calcada(p.x, p.z) + dy
	return p

## Retorna Vector2(u_proximo, deslocamento_lateral_com_sinal).
static func projetar_rua(x: float, z: float) -> Vector2:
	var u := clampf((-z - 8.0) / RUA_DZ, 0.0, 1.0)
	for _i in 4:
		var rx := RUA_CURVA_X * u * u
		var rz := RUA_Z_INI - RUA_DZ * u
		var dx := 2.0 * RUA_CURVA_X * u
		var dz := -RUA_DZ
		var f := (rx - x) * dx + (rz - z) * dz
		var df := dx * dx + dz * dz + (rx - x) * (2.0 * RUA_CURVA_X)
		if absf(df) > 1e-4:
			u = clampf(u - f / df, 0.0, 1.0)
	var c := rua_centro(u)
	var dir := rua_direita(u)
	var lat := (x - c.x) * dir.x + (z - c.z) * dir.z
	return Vector2(u, lat)

## Altura continua (C1) da calcada em todo o cais, rua do mercado e praca.
static func altura_calcada(x: float, z: float) -> float:
	var _unused := x
	if z >= RUA_Z_INI:
		return Y_CAIS
	if z <= RUA_Z_FIM:
		return Y_PRACA
	var u := (-z + RUA_Z_INI) / RUA_DZ
	return rua_y(u)

## Verifica se (x, z) pertence a area pavimentada continua (cais + rua + praca).
static func na_calcada(x: float, z: float, margem: float = 0.0) -> bool:
	# Cais: 60 m de largura por 9 m de fundo.
	if z <= 0.0 + margem and z >= -9.0 - margem and absf(x) <= 30.0 + margem:
		return true
	# Praca ao fundo (estende tambem ao redor da lateral da ferraria para a janela).
	if z <= PRACA_Z1 + margem and z >= PRACA_Z0 - margem and x >= PRACA_X0 - margem and x <= PRACA_X1 + margem:
		return true
	# Rua do mercado (estende sob os alicerces das casas para nao abrir frestas).
	if z <= RUA_Z_INI + 1.2 + margem and z >= RUA_Z_FIM - 1.5 - margem:
		var pr := projetar_rua(x, z)
		var meia := rua_meia_largura(pr.x) + 1.05 + margem
		if absf(pr.y) <= meia:
			return true
	return false

## Relevo natural do terreno costeiro, fundo da baia, cabo do farol e encosta.
static func relevo_cidade(x: float, z: float) -> float:
	# Fundo do mar a +Z, subindo a partir de z = 0 para a encosta em -Z.
	var onda := 0.85 * sin(x * 0.09 + z * 0.05) + 0.55 * cos(x * 0.17 - z * 0.11)
	var h := -3.8
	if z < 12.0:
		var t_costa := _smooth01((12.0 - z) / 22.0)
		h = lerpf(-3.8, 2.2, t_costa)
	if z < -6.0:
		var t_enc := _smooth01((-z - 6.0) / 84.0)
		h += 24.5 * t_enc * t_enc * (1.25 - 0.25 * t_enc)
	# Morro do moinho a direita (leste, +X) ao fundo.
	var d_moinho := Vector2((x - 36.0) * 0.85, z + 72.0).length()
	h += 9.5 * _smooth01((26.0 - d_moinho) / 22.0)
	# Encosta oeste mais alta a esquerda da rua e da praca.
	var d_oeste := _smooth01((-x - 14.0) / 24.0) * _smooth01((-z - 10.0) / 26.0)
	h += 8.2 * d_oeste
	# Cabo rochoso do farol a esquerda do porto (-34, 10).
	var d_farol := Vector2((x + 34.0) * 0.88, (z - 10.0) * 0.92).length()
	var cabo := _smooth01((13.5 - d_farol) / 10.5)
	h = maxf(h, lerpf(-3.4, 2.45, cabo))
	# Pequena restinga rochosa ligando o cabo do farol a ponta oeste do cais.
	var d_istmo := absf((x + 32.0) - (z - 5.0) * 0.25)
	if z >= -6.0 and z <= 12.0:
		var ist := _smooth01((5.5 - d_istmo) / 4.2) * _smooth01((12.5 - z) / 4.0)
		h = maxf(h, lerpf(-2.6, 1.35, ist))
	# Ruido organico suave nas encostas e no fundo do mar.
	h += onda * (0.45 + 0.55 * _smooth01((-z - 12.0) / 35.0))
	# Mantem o leito do porto limpo e fundo diante dos molhes e da vaga do barco.
	if z > 0.2 and absf(x) < 28.0:
		var t_canal := _smooth01((z - 0.2) / 4.5) * _smooth01((28.0 - absf(x)) / 6.0)
		h = lerpf(h, minf(h, -2.65 + 0.22 * sin(x * 0.25 + z * 0.2)), t_canal)
	# Recua a subida do terreno atras da praca e da ferraria para a falesia rochosa
	# (FalesiaPraca) ficar a frente, sem cortina esticada atravessando a rocha.
	var faixa_praca := _smooth01((x + 2.0) / 8.0) * _smooth01((37.0 - x) / 6.0)
	if faixa_praca > 0.0 and z < -73.0 and z > -88.0:
		var z_rec := _smooth01((-z - 73.0) / 3.0) * _smooth01((88.0 + z) / 6.0)
		var h_poco := lerpf(Y_PRACA - 0.35, h, _smooth01((-z - 80.5) / 6.5))
		h = lerpf(h, minf(h, h_poco), faixa_praca * z_rec)
	# Ajusta suavemente a borda do terreno para encontrar a calcada sem frestas.
	var y_calc := altura_calcada(x, z)
	var dist_borda := _distancia_a_calcada(x, z)
	if dist_borda < 7.0:
		var k := _smooth01((7.0 - dist_borda) / 6.5)
		var alvo := y_calc - 0.08 if dist_borda < 1.2 else y_calc + 0.12
		h = lerpf(h, alvo, k)
	if z > -5.5 and absf(x) < 31.0:  # a areia mergulha por baixo do cais e a muralha fica a vista
		h = lerpf(h, minf(h, -2.6), _smooth01((z + 5.5) / 5.0) * _smooth01((31.0 - absf(x)) / 2.6))
	return h

static func _distancia_a_calcada(x: float, z: float) -> float:
	if na_calcada(x, z, 0.0):
		return 0.0
	var d_min := 999.0
	# Distancia ao cais.
	var dx_c := maxf(0.0, absf(x) - 30.0)
	var dz_c := 0.0
	if z > 0.0:
		dz_c = z
	elif z < -9.0:
		dz_c = -9.0 - z
	d_min = minf(d_min, sqrt(dx_c * dx_c + dz_c * dz_c))
	# Distancia a praca.
	var dx_p := 0.0
	if x < PRACA_X0:
		dx_p = PRACA_X0 - x
	elif x > PRACA_X1:
		dx_p = x - PRACA_X1
	var dz_p := 0.0
	if z < PRACA_Z0:
		dz_p = PRACA_Z0 - z
	elif z > PRACA_Z1:
		dz_p = z - PRACA_Z1
	d_min = minf(d_min, sqrt(dx_p * dx_p + dz_p * dz_p))
	# Distancia a rua.
	var pr := projetar_rua(x, z)
	var c := rua_centro(pr.x)
	var meia := rua_meia_largura(pr.x) + 1.05
	var d_r := Vector2(x - c.x, z - c.z).length() - meia
	d_min = minf(d_min, maxf(0.0, d_r))
	return d_min

## Tres rotas de trepar para o personagem de 0,6 m (salto <= 1,2 m alt, <= 1,8 m dist).
## Cada rota tem passos {pos, tam, tipo} do chao (treparN) ate o telhado (telhadoN).
static func rotas_trepar() -> Array:
	var rotas: Array = []
	var specs: Array = [
		# Rota 0: inicio da rua, lado esquerdo (casa L0 + banca de peixe)
		[0.16, -1.0],
		# Rota 1: meio da rua, lado direito (casa R2 + banca de pao)
		[0.52, 1.0],
		# Rota 2: alto da rua, lado esquerdo (casa L4 + banca de cordas)
		[0.85, -1.0],
	]
	for s_i: int in specs.size():
		var sp: Array = specs[s_i]
		var u0: float = float(sp[0])
		var lado: float = float(sp[1])
		var meia := rua_meia_largura(u0)
		var y_base := rua_y(u0)
		var passos: Array = [
			{"pos": rua_ponto(u0 - 0.055, lado * (meia - 1.85), 0.0), "tam": Vector3(0.9, 0.05, 0.9), "tipo": "chao"},
			{"pos": _ponto_rota(u0 - 0.042, lado * (meia - 1.15), y_base + 0.62), "tam": Vector3(0.95, 0.62, 0.95), "tipo": "caixote"},
			{"pos": _ponto_rota(u0 - 0.028, lado * (meia - 1.10), y_base + 1.28), "tam": Vector3(0.95, 1.28, 0.95), "tipo": "caixote_alto"},
			{"pos": _ponto_rota(u0, lado * (meia - 1.32), y_base + 2.05), "tam": Vector3(1.60, 0.18, 1.45), "tipo": "toldo"},
			{"pos": _ponto_rota(u0 + 0.016, lado * (meia - 1.06), y_base + 2.95), "tam": Vector3(1.65, 0.22, 1.25), "tipo": "varanda"},
			{"pos": _ponto_rota(u0 + 0.002, lado * (meia - 1.04), y_base + 3.85), "tam": Vector3(1.55, 0.20, 1.20), "tipo": "beiral"},
			{"pos": _ponto_rota(u0 + 0.014, lado * (meia - 0.84), y_base + 4.75), "tam": Vector3(1.95, 0.24, 1.65), "tipo": "telhado"},
		]
		rotas.append(passos)
	return rotas

static func _ponto_rota(u: float, lat: float, y_topo: float) -> Vector3:
	var c := rua_centro(u)
	var d := rua_direita(u)
	var p := c + d * lat
	p.y = y_topo
	return p

## Mapa de marcadores: nome -> {pos: Vector3, olhar: Vector3} (-Z local olha para olhar).
static func marcadores_cidade() -> Dictionary:
	var m: Dictionary = {}
	# Porto e cais
	m["atracar"] = {"pos": Vector3(3.3, 0.0, 10.0), "olhar": Vector3(3.3, 0.0, 4.0)}
	m["desembarque"] = {"pos": Vector3(0.0, 1.1, 10.0), "olhar": Vector3(0.0, 1.1, 0.0)}
	m["pescador"] = {"pos": Vector3(18.6, 1.15, 10.6), "olhar": Vector3(18.6, 1.15, 22.0)}

	# Rua, praca e ferraria
	var p_merc := rua_ponto(0.48, 0.0, 0.0)
	var t_merc := rua_tangente(0.48)
	m["mercado"] = {"pos": p_merc, "olhar": p_merc + t_merc * 6.0}
	m["praca"] = {"pos": Vector3(18.0, Y_PRACA, -55.8), "olhar": FERRARIA_POS + Vector3(0.0, 1.2, 0.0)}
	m["ferraria"] = {"pos": Vector3(24.5, Y_PRACA, -68.4), "olhar": Vector3(24.5, Y_PRACA + 1.0, -73.0)}
	m["janela"] = {"pos": Vector3(18.35, Y_PRACA + 1.1, -71.8), "olhar": Vector3(22.0, Y_PRACA + 1.1, -71.8)}

	# Rotas de trepar
	var rotas := rotas_trepar()
	for i in rotas.size():
		var r: Array = rotas[i]
		var ini: Vector3 = (r[0] as Dictionary)["pos"]
		var seg: Vector3 = (r[1] as Dictionary)["pos"]
		var fim: Vector3 = (r[r.size() - 1] as Dictionary)["pos"]
		m["trepar%d" % i] = {"pos": ini, "olhar": Vector3(seg.x, ini.y, seg.z)}
		m["telhado%d" % i] = {"pos": fim, "olhar": Vector3(fim.x, fim.y, fim.z + 10.0)}

	# 14 moradores (gente0..13): sempre no pavimento e fora da passagem central de 2,4 m.
	var gentes: Array = [
		# 0..3 no cais
		[Vector3(-7.5, Y_CAIS, -3.6), Vector3(-12.5, Y_CAIS + 1.5, -1.3)],
		[Vector3(7.4, Y_CAIS, -3.4), Vector3(0.0, Y_CAIS, 10.0)],
		[Vector3(-14.2, Y_CAIS, -4.8), Vector3(-18.0, Y_CAIS, 6.0)],
		[Vector3(14.5, Y_CAIS, -4.4), Vector3(19.0, Y_CAIS, 6.0)],
		# 4..11 na rua do mercado (deslocamento lateral +/-1,55 a +/-1,75 m -> fora de +/-1,2 m)
		[rua_ponto(0.11, -1.62, 0.0), rua_ponto(0.14, -3.0, 0.5)],
		[rua_ponto(0.21, 1.58, 0.0), rua_ponto(0.23, 3.0, 0.5)],
		[rua_ponto(0.32, -1.55, 0.0), rua_ponto(0.35, -3.0, 0.5)],
		[rua_ponto(0.42, 1.52, 0.0), rua_ponto(0.44, 2.9, 0.5)],
		[rua_ponto(0.57, -1.55, 0.0), rua_ponto(0.58, -2.9, 0.5)],
		[rua_ponto(0.67, 1.54, 0.0), rua_ponto(0.68, 2.9, 0.5)],
		[rua_ponto(0.78, -1.58, 0.0), rua_ponto(0.80, -3.0, 0.5)],
		[rua_ponto(0.89, 1.62, 0.0), rua_ponto(0.90, 3.0, 0.5)],
		# 12..13 na praca
		[Vector3(17.1, Y_PRACA, -60.2), FONTE_POS + Vector3(0.0, 0.8, 0.0)],
		[Vector3(24.8, Y_PRACA, -62.2), FERRARIA_POS + Vector3(0.0, 1.2, 0.0)],
	]
	for gi in gentes.size():
		var par: Array = gentes[gi]
		var gp: Vector3 = par[0]
		var go: Vector3 = par[1]
		m["gente%d" % gi] = {"pos": gp, "olhar": Vector3(go.x, gp.y, go.z)}
	return m

func montar(pai: Node3D) -> Dictionary:
	rng.seed = 2026
	torto = 0.0  # o chao fica onde a fisica e a erva contam com ele
	var colisoes: Array = []

	var m_terreno := _construir_terreno(pai)
	colisoes.append(m_terreno)

	var m_calcada := _construir_calcada(pai)
	colisoes.append(m_calcada)

	var cais_b := CaisCidadeScript.new()
	var cais_res: Dictionary = cais_b.construir(pai)
	colisoes.append_array(cais_res["colisoes"] as Array)

	var kit := CasarioScript.new()
	kit.rua(pai)
	kit.encosta(pai)
	kit.pedras(pai)
	kit.falesia(pai)
	kit.arvores(pai)
	kit.erva(pai, _altura_malha)

	var merc_b := MercadoCidadeScript.new()
	var merc_res: Dictionary = merc_b.construir(pai, rotas_trepar())
	colisoes.append_array(merc_res["colisoes"] as Array)

	var praca_b := PracaCidadeScript.new()
	var praca_res: Dictionary = praca_b.construir(pai)
	colisoes.append_array(praca_res["colisoes"] as Array)

	var fundo_b := FundoCidadeScript.new()
	var fundo_res: Dictionary = fundo_b.construir(pai)

	return {
		"colisoes": colisoes,
		"velas_moinho": fundo_res["velas_moinho"],
		"fumaca_mm": praca_res["fumaca_mm"],
		"chamine_topo": praca_res["chamine_topo"],
	}

## Malha regular subdividida do terreno (passo 0,84 m -> diagonal <= 1,19 m <= 1,2 m).
func _construir_terreno(pai: Node3D) -> MeshInstance3D:
	var passo := 0.80
	var x0 := -52.0
	var z0 := -98.0
	var nx := 134 # 107,2 m de largura (-52 a +55,2)
	var nz := 150 # 120,0 m de fundo (-98 a +22,0)
	var cols := nx + 1
	var ys := PackedFloat32Array()
	ys.resize((nx + 1) * (nz + 1))
	for j in range(nz + 1):
		var z := z0 + j * passo
		for i in range(nx + 1):
			var x := x0 + i * passo
			ys[j * cols + i] = relevo_cidade(x, z)

	_ys = ys
	var v_idx := PackedInt32Array()
	v_idx.resize((nx + 1) * (nz + 1))
	v_idx.fill(-1)

	var grama := ["6b8836", "5d7b31", "7b963d", "526e2b", "879f44"]
	var terra := ["9c7f5a", "8f7455", "a98b66"]

	for j in range(nz):
		var zm := z0 + (j + 0.5) * passo
		for i in range(nx):
			var xm := x0 + (i + 0.5) * passo
			# Pula celulas estritamente interiores a calcada (mantem aba sob a borda).
			if na_calcada(xm, zm, -0.55):
				continue
			var k00 := j * cols + i
			var k10 := k00 + 1
			var k01 := k00 + cols
			var k11 := k01 + 1
			for kk: int in [k00, k10, k01, k11]:
				if v_idx[kk] < 0:
					var ci := kk % cols
					var cj := kk / cols
					var px := x0 + ci * passo
					var pz := z0 + cj * passo
					var py := ys[kk]
					var hl := relevo_cidade(px - 0.5, pz)
					var hr := relevo_cidade(px + 0.5, pz)
					var hb := relevo_cidade(px, pz - 0.5)
					var hf := relevo_cidade(px, pz + 0.5)
					var nrm := Vector3(hl - hr, 1.0, hb - hf).normalized()
					var c_hex: String
					var cam_id := -1
					if py < 0.85:
						# Pedra e areia molhada junto a agua: camada 8.
						c_hex = ROCHA[(ci * 7 + cj * 13) % ROCHA.size()] if py > -0.6 else "8b7c68"
						cam_id = 8
					elif nrm.y < 0.72 or py < 2.2:
						c_hex = ROCHA[(ci * 5 + cj * 11) % ROCHA.size()]
						cam_id = 1
					elif py < 3.4:
						c_hex = terra[(ci * 3 + cj * 7) % terra.size()]
						cam_id = 0
					else:
						c_hex = grama[(ci * 11 + cj * 17) % grama.size()]
						cam_id = 0
					var c_lin := cor(c_hex)
					var fator := 0.90 + 0.18 * sin(px * 0.23 + pz * 0.19)
					var c_fin := Color(c_lin.r * fator, c_lin.g * fator, c_lin.b * fator, (cam_id / 255.0) if cam_id >= 0 else c_lin.a)
					v_idx[kk] = v.size()
					v.append(Vector3(px, py, pz))
					ns.append(nrm)
					col.append(c_fin)
					bordas.append(Vector2.ZERO)
			var i00 := v_idx[k00]
			var i10 := v_idx[k10]
			var i01 := v_idx[k01]
			var i11 := v_idx[k11]
			ix.append(i00); ix.append(i10); ix.append(i01)
			ix.append(i10); ix.append(i11); ix.append(i01)

	for i in v.size():  # chao da aldeia: vermelho = terra batida e areia
		var q := v[i]
		var terra_a := 1.0 - _smooth01((q.y - 2.1) / 1.0)
		terra_a = maxf(terra_a, 0.8 * (1.0 - _smooth01((_distancia_a_calcada(q.x, q.z) - 0.2) / 1.1)))
		col[i] = Color(terra_a, 0.0, 0.0)
	var m := juntar(pai, "Terreno", 0.0, false)
	m.material_override = pintar(preload("res://mundo/aldeia/chao.gdshader"))
	return m

## Altura da malha do terreno (a erva assenta nela, nao na formula)
func _altura_malha(x: float, z: float) -> float:
	var fx := clampf((x + 52.0) / 0.80, 0.0, 133.99)
	var fz := clampf((z + 98.0) / 0.80, 0.0, 149.99)
	var i := int(fx)
	var j := int(fz)
	var k := j * 135 + i
	return lerpf(lerpf(_ys[k], _ys[k + 1], fx - i), lerpf(_ys[k + 135], _ys[k + 136], fx - i), fz - j)

## Calcada continua de lajes irregulares (passo 0,72 m, aresta <= 1,18 m <= 1,2 m).
## Cada laje tem cor propria da paleta PISO e UV [-1,1] para o rejunte pintado do porto.gdshader,
## partilhando as posicoes exatas dos cantos para nao existir nenhum degrau invisivel.
func _construir_calcada(pai: Node3D) -> MeshInstance3D:
	var passo := 0.68
	var x0 := -30.60
	var z0 := -74.80
	var nx := 98 # -30.60 ate +36.04
	var nz := 110 # -74.80 ate 0.00 exato
	var cols := nx + 1

	var pts := PackedVector3Array()
	pts.resize((nx + 1) * (nz + 1))
	for j in range(nz + 1):
		var zb := z0 + j * passo
		for i in range(nx + 1):
			var xb := x0 + i * passo
			# Perturbacao deterministica suave: cria lajes irregulares mantendo aresta 3D <= 1,14 m.
			var jx := 0.055 * sin(i * 2.17 + j * 4.31)
			var jz := 0.055 * cos(i * 3.73 - j * 1.91)
			# Mantem a borda frontal do cais (j == nz, z = 0) reta para encostar na muralha.
			if j == nz:
				jz = 0.0
			var px := xb + jx
			var pz := zb + jz
			var py := altura_calcada(px, pz)
			pts[j * cols + i] = Vector3(px, py, pz)

	var uvs: Array[Vector2] = [
		Vector2(-1.0, -1.0),
		Vector2(1.0, -1.0),
		Vector2(1.0, 1.0),
		Vector2(-1.0, 1.0),
	]
	for j in range(nz):
		for i in range(nx):
			var p00 := pts[j * cols + i]
			var p10 := pts[j * cols + i + 1]
			var p11 := pts[(j + 1) * cols + i + 1]
			var p01 := pts[(j + 1) * cols + i]
			var centro := (p00 + p10 + p11 + p01) * 0.25
			if not na_calcada(centro.x, centro.z, 0.25):
				continue
			# Escolhe tom de laje (PISO -> camada 4). Leve destaque na faixa central da rua.
			var idx_cor: int = abs(i * 17 + j * 31 + (i * j) * 7) % PISO.size()
			var c_laje := cor(PISO[idx_cor])
			var brilho := 0.94 + 0.12 * sin(i * 1.3 + j * 2.9)
			if centro.z < RUA_Z_INI and centro.z > RUA_Z_FIM:
				var pr := projetar_rua(centro.x, centro.z)
				if absf(pr.y) < 1.25:
					brilho *= 1.05
			var c_fin := Color(c_laje.r * brilho, c_laje.g * brilho, c_laje.b * brilho, 4.0 / 255.0)
			var nrm := Vector3(
				altura_calcada(centro.x - 0.3, centro.z) - altura_calcada(centro.x + 0.3, centro.z),
				0.6,
				altura_calcada(centro.x, centro.z - 0.3) - altura_calcada(centro.x, centro.z + 0.3)
			).normalized()
			var base := v.size()
			var quad: Array[Vector3] = [p00, p10, p11, p01]
			for k in 4:
				v.append(quad[k])
				ns.append(nrm)
				col.append(c_fin)
				bordas.append(uvs[k])
			# Ordem horaria vista de +Y: (0, 1, 3) e (1, 2, 3).
			ix.append(base); ix.append(base + 1); ix.append(base + 3)
			ix.append(base + 1); ix.append(base + 2); ix.append(base + 3)

	return juntar(pai, "Calcada", 0.0, false)
