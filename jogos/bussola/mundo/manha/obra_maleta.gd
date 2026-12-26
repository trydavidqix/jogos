extends RefCounted
## Construtor geométrico da maleta de pesca e das peças (linhas, anzóis, boias, iscas, chumbinhos).
## Origem no centro da base da maleta (y = 0), frente para -Z, dobradiça em +Z.

const Pintor := preload("res://mundo/vila/pintor.gd")

# Dimensões externas da maleta: 0,46 x 0,30 x 0,17 m.
const LARG := 0.460
const PROF := 0.300
const ALT_TOTAL := 0.170
const ALT_CAIXA := 0.118
const ALT_TAMPA := 0.052
const ESP_PAREDE := 0.012
const Y_BANDEJA := 0.068 # Topo do feltro onde as peças assentam.
const Y_TETO_INTERNO := 0.158

# Paleta dedicada (tons quentes envelhecidos compatíveis com pintor.gd).
const MAD_EXT := "8d512b"
const MAD_EXT2 := "7c4524"
const MAD_ESC := "58301c"
const MAD_CLARA := "ba7b46"
const MAD_DIV := "a46738"
const FELTRO := "2c4b39"
const CORTICA := "cda065"
const CORTICA_ESC := "a67b45"
const LATAO := "d49a3a"
const LATAO_ESC := "9f6e27"
const LATAO_BRILHO := "eab752"
const COURO := "6b331b"
const COURO_ESC := "4e2312"
const ACO := "4f5560"
const CHUMBO := "494d57"


## Extrusão contínua sem quebras ao longo de uma polilinha 3D (transporte paralelo).
static func tubo_curvo(o: Pintor, pts: Array, raios: Array, c: Variant, n: int = 6, fechar_ini: bool = true, fechar_fim: bool = true) -> void:
	var m: int = pts.size()
	if m < 2:
		return
	var aneis: Array = []
	var centros: Array = []
	var tang_ant := Vector3.ZERO
	var normal_ref := Vector3.ZERO
	for i: int in range(m):
		var p: Vector3 = pts[i]
		var t: Vector3
		if i == 0:
			t = (pts[1] - pts[0]).normalized()
		elif i == m - 1:
			t = (pts[m - 1] - pts[m - 2]).normalized()
		else:
			var t1: Vector3 = (pts[i] - pts[i - 1]).normalized()
			var t2: Vector3 = (pts[i + 1] - pts[i]).normalized()
			t = (t1 + t2).normalized()
			if t.length_squared() < 0.0001:
				t = t2
		if i == 0:
			var aux := Vector3.UP if absf(t.y) < 0.92 else Vector3.RIGHT
			normal_ref = t.cross(aux).normalized()
		else:
			var eixo_rot: Vector3 = tang_ant.cross(t)
			var s_len: float = eixo_rot.length()
			if s_len > 1e-6:
				var ang: float = atan2(s_len, tang_ant.dot(t))
				normal_ref = normal_ref.rotated(eixo_rot / s_len, ang)
			normal_ref = (normal_ref - t * normal_ref.dot(t)).normalized()
		tang_ant = t
		var binormal: Vector3 = t.cross(normal_ref).normalized()
		var r: float = float(raios[mini(i, raios.size() - 1)])
		var anel: Array = []
		for j: int in range(n):
			var u: float = TAU * float(j) / float(n)
			anel.append(p + (normal_ref * cos(u) + binormal * sin(u)) * r)
		aneis.append(anel)
		centros.append(p)

	for i: int in range(m - 1):
		var a: Array = aneis[i]
		var b: Array = aneis[i + 1]
		var ca: Vector3 = centros[i]
		for j: int in range(n):
			var k: int = (j + 1) % n
			var guia: Vector3 = (a[j] - ca) + (a[k] - ca)
			o.face([a[j], a[k], b[k], b[j]], c, guia)

	if fechar_ini:
		var d0: Vector3 = (pts[0] - pts[1]).normalized()
		o.face(aneis[0], c, d0)
	if fechar_fim:
		var d1: Vector3 = (pts[m - 1] - pts[m - 2]).normalized()
		o.face(aneis[m - 1], c, d1)


## Esfera / elipsoide seguro para peças pequenas (garante raio de calota sem área zero).
static func elipsoide(o: Pintor, p: Vector3, r: Vector3, c: Variant, n: int = 8) -> void:
	o.local(p, Basis.from_scale(r))
	o.torno(Vector3.ZERO, [-0.92, 0.48, -0.58, 0.84, 0.0, 1.0, 0.58, 0.84, 0.92, 0.48], c, n)
	o.volta()


## Chapa fina de latão com pequenos rebites (para cantoneiras e ferragens).
static func rebite(o: Pintor, p: Vector3, normal: Vector3, raio: float = 0.0032) -> void:
	o.local(p, o.eixo(normal))
	o.torno(Vector3.ZERO, [0.0, raio, 0.0018, raio * 0.72], LATAO_BRILHO, 6)
	o.volta()


## Constrói o corpo inferior da maleta, bandeja, divisórias, cortiça, alça de couro,
## cantoneiras inferiores, abas inferiores das dobradiças e chumbinhos soltos.
static func construir_corpo(pai: Node3D) -> void:
	var o := Pintor.new()
	var hx: float = LARG * 0.5 # 0.230
	var hz: float = PROF * 0.5 # 0.150
	var ep: float = ESP_PAREDE # 0.012
	var y_base: float = 0.004 # Folga das sapatas de latão que apoiam em y = 0.0.
	var h_par: float = ALT_CAIXA - y_base # 0.114

	# --- MADEIRA DO CORPO ---
	# Fundo maciço da caixa (y = 0.004..0.018).
	o.caixa(Vector3(0.0, y_base + 0.007, 0.0), Vector3(LARG - ep * 1.6, 0.014, PROF - ep * 1.6), MAD_ESC, 0.0)

	# Paredes dianteira (-Z) e traseira (+Z) com friso horizontal em duas tábuas.
	for sz: float in [-1.0, 1.0]:
		var z_par: float = sz * (hz - ep * 0.5)
		o.caixa(Vector3(0.0, y_base + h_par * 0.25, z_par), Vector3(LARG, h_par * 0.50, ep), MAD_EXT, 0.0022)
		o.caixa(Vector3(0.0, y_base + h_par * 0.75, z_par), Vector3(LARG, h_par * 0.50, ep), MAD_EXT2, 0.0022)

	# Paredes laterais (-X e +X), encaixadas entre frente e trás para não coplanar.
	var prof_lat: float = PROF - ep * 2.0 - 0.001
	for sx: float in [-1.0, 1.0]:
		var x_par: float = sx * (hx - ep * 0.5)
		o.caixa(Vector3(x_par, y_base + h_par * 0.25, 0.0), Vector3(ep, h_par * 0.50, prof_lat), MAD_EXT2, 0.0022)
		o.caixa(Vector3(x_par, y_base + h_par * 0.75, 0.0), Vector3(ep, h_par * 0.50, prof_lat), MAD_EXT, 0.0022)

	# Moldura/filete escuro na borda superior da caixa (relevo de 2 mm para fora, y = 0.106..0.116).
	for sz: float in [-1.0, 1.0]:
		o.caixa(Vector3(0.0, 0.112, sz * (hz + 0.0015)), Vector3(LARG + 0.004, 0.009, 0.004), MAD_ESC, 0.0)
	for sx: float in [-1.0, 1.0]:
		o.caixa(Vector3(sx * (hx + 0.0015), 0.112, 0.0), Vector3(0.004, 0.009, PROF - 0.001), MAD_ESC, 0.0)

	# --- BANDEJA INTERNA E DIVISÓRIAS ---
	var lx_int: float = LARG - ep * 2.0 - 0.002 # 0.434
	var lz_int: float = PROF - ep * 2.0 - 0.002 # 0.274
	# Sarrafos laterais de apoio da bandeja (apoiam no fundo y = 0.018 até y = 0.058).
	for sx: float in [-1.0, 1.0]:
		o.caixa(Vector3(sx * (lx_int * 0.5 - 0.008), 0.038, 0.0), Vector3(0.014, 0.040, lz_int - 0.004), MAD_ESC, 0.0)
	# Tábua da bandeja (y = 0.058..0.066).
	o.caixa(Vector3(0.0, 0.062, 0.0), Vector3(lx_int, 0.008, lz_int), MAD_CLARA, 0.0)

	# Feltro verde-musgo no fundo da bandeja (y = 0.066..0.068, camada = 6).
	o.camada = 6
	o.caixa(Vector3(0.0, 0.067, 0.0), Vector3(lx_int - 0.004, 0.002, lz_int - 0.004), FELTRO, 0.0)
	o.camada = -1

	# Divisórias internas (y = 0.068..0.102, altura 3,4 cm, espessura 8 mm).
	var y_div: float = 0.085
	var h_div: float = 0.034
	# Divisória central longitudinal (separa faixa da frente -Z da faixa de trás +Z).
	o.caixa(Vector3(0.0, y_div, 0.0), Vector3(lx_int - 0.002, h_div, 0.008), MAD_DIV, 0.0022)
	# Divisória frente: separa boias (-X) e iscas (+X), z = -0.136..-0.005.
	o.caixa(Vector3(0.0, y_div, -0.0705), Vector3(0.008, h_div, 0.131), MAD_DIV, 0.0022)
	# Divisórias trás: linhas | anzóis | chumbinhos (z = +0.005..+0.136).
	o.caixa(Vector3(-0.040, y_div, 0.0705), Vector3(0.008, h_div, 0.131), MAD_DIV, 0.0022)
	o.caixa(Vector3(0.120, y_div, 0.0705), Vector3(0.008, h_div, 0.131), MAD_DIV, 0.0022)
	# Peças de berço baixinhas no nicho de linhas (impedem carretéis de parecerem soltos).
	for x_berco: float in [-0.168, -0.090]:
		for sx_b: float in [-0.018, 0.018]:
			o.caixa(Vector3(x_berco + sx_b, 0.071, 0.071), Vector3(0.006, 0.006, 0.074), MAD_ESC, 0.0)

	# Bloco de cortiça no compartimento dos anzóis (x = -0.033..+0.113, z = +0.012..+0.128, y = 0.068..0.084).
	o.camada = 6
	o.caixa(Vector3(0.040, 0.076, 0.070), Vector3(0.144, 0.016, 0.112), CORTICA, 0.0025)
	# Ranhuras sutis de marcação para os 3 anzóis.
	for x_r: float in [-0.004, 0.040, 0.084]:
		o.caixa(Vector3(x_r, 0.0844, 0.070), Vector3(0.004, 0.0012, 0.086), CORTICA_ESC, 0.0)
	o.camada = -1

	# --- FERRAGENS DE LATÃO DO CORPO (camada = 5) ---
	o.camada = 5
	# 4 cantoneiras inferiores com sapatas que assentam exatamente em y = 0.0!
	var c_len: float = 0.034
	var c_alt: float = 0.034
	var c_esp: float = 0.0034
	for sx: float in [-1.0, 1.0]:
		for sz: float in [-1.0, 1.0]:
			# Sapata inferior tocando y = 0.0 (y = 0.0..0.0045).
			o.caixa(Vector3(sx * (hx - c_len * 0.5 + 0.002), 0.00225, sz * (hz - c_len * 0.5 + 0.002)), Vector3(c_len + 0.004, 0.0045, c_len + 0.004), LATAO_ESC, 0.0)
			# Aba na face X.
			o.caixa(Vector3(sx * (hx + c_esp * 0.4), c_alt * 0.5 + 0.002, sz * (hz - c_len * 0.5 + 0.002)), Vector3(c_esp, c_alt, c_len + 0.004), LATAO, 0.0)
			# Aba na face Z.
			o.caixa(Vector3(sx * (hx - c_len * 0.5 + 0.002), c_alt * 0.5 + 0.002, sz * (hz + c_esp * 0.4)), Vector3(c_len + 0.004, c_alt, c_esp), LATAO, 0.0)
			# Rebites nas abas.
			rebite(o, Vector3(sx * (hx + c_esp * 0.9), 0.025, sz * (hz - 0.020)), Vector3(sx, 0.0, 0.0))
			rebite(o, Vector3(sx * (hx - 0.020), 0.025, sz * (hz + c_esp * 0.9)), Vector3(0.0, 0.0, sz))

	# Bases fixas dos 2 fechos na frente (-Z), em x = -0.130 e +0.130.
	for sx: float in [-1.0, 1.0]:
		var xf: float = sx * 0.130
		o.caixa(Vector3(xf, 0.095, -hz - 0.003), Vector3(0.030, 0.036, 0.005), LATAO, 0.0)
		rebite(o, Vector3(xf - 0.009, 0.084, -hz - 0.0055), -Vector3.BACK, 0.0024)
		rebite(o, Vector3(xf + 0.009, 0.084, -hz - 0.0055), -Vector3.BACK, 0.0024)

	# Abas inferiores das 2 dobradiças atrás (+Z), em x = -0.145 e +0.145.
	for sx: float in [-1.0, 1.0]:
		var xd: float = sx * 0.145
		o.caixa(Vector3(xd, 0.104, hz + 0.003), Vector3(0.034, 0.026, 0.0045), LATAO_ESC, 0.0)
		o.tubo(Vector3(xd - 0.017, ALT_CAIXA, hz + 0.0045), Vector3(xd + 0.017, ALT_CAIXA, hz + 0.0045), 0.0042, LATAO_BRILHO, 8)
		rebite(o, Vector3(xd - 0.010, 0.098, hz + 0.0052), Vector3.BACK, 0.0024)
		rebite(o, Vector3(xd + 0.010, 0.098, hz + 0.0052), Vector3.BACK, 0.0024)

	# Ferragens da alça na frente (-Z, y = 0.056, x = +-0.068).
	for sx: float in [-1.0, 1.0]:
		var xa: float = sx * 0.068
		o.caixa(Vector3(xa, 0.056, -hz - 0.0032), Vector3(0.026, 0.028, 0.0055), LATAO, 0.0)
		o.caixa(Vector3(xa, 0.056, -hz - 0.009), Vector3(0.014, 0.016, 0.010), LATAO_ESC, 0.0)
		rebite(o, Vector3(xa, 0.065, -hz - 0.006), -Vector3.BACK, 0.0024)
		rebite(o, Vector3(xa, 0.047, -hz - 0.006), -Vector3.BACK, 0.0024)
		# Virolas de latão prendendo o couro.
		o.tubo(Vector3(xa, 0.056, -hz - 0.012), Vector3(xa, 0.056, -hz - 0.020), 0.0075, LATAO_BRILHO, 8)

	# --- CHUMBINHOS SOLTOS (enfeite no compartimento direita-trás) ---
	var chumbos: Array = [
		[Vector3(0.145, Y_BANDEJA, 0.032), 0.0062, 0.0],
		[Vector3(0.168, Y_BANDEJA, 0.026), 0.0052, 0.5],
		[Vector3(0.192, Y_BANDEJA, 0.040), 0.0068, 1.1],
		[Vector3(0.152, Y_BANDEJA, 0.064), 0.0056, 2.0],
		[Vector3(0.180, Y_BANDEJA, 0.072), 0.0072, -0.7],
		[Vector3(0.200, Y_BANDEJA, 0.095), 0.0050, 0.9],
		[Vector3(0.144, Y_BANDEJA, 0.104), 0.0064, 1.6],
		[Vector3(0.171, Y_BANDEJA, 0.114), 0.0058, -1.2],
		[Vector3(0.193, Y_BANDEJA, 0.068), 0.0046, 0.3],
	]
	for ch: Array in chumbos:
		var pc: Vector3 = ch[0]
		var rc: float = float(ch[1])
		var rot_y: float = float(ch[2])
		o.local(pc + Vector3(0.0, rc * 0.85, 0.0), Basis(Vector3.UP, rot_y) * Basis(Vector3.RIGHT, PI * 0.5))
		o.torno(Vector3.ZERO, [-rc * 1.15, rc * 0.38, -rc * 0.55, rc * 0.90, 0.0, rc, rc * 0.65, rc * 0.86, rc * 1.20, rc * 0.35], CHUMBO, 6)
		o.volta()

	# --- ALÇA DE COURO (camada = 6) ---
	o.camada = 6
	var pts_alca: Array = []
	var raios_alca: Array = []
	var n_alca: int = 15
	for i: int in range(n_alca):
		var u: float = float(i) / float(n_alca - 1)
		var ang: float = PI * u
		var x_p: float = lerpf(-0.068, 0.068, u)
		var z_p: float = -hz - 0.015 - 0.036 * pow(sin(ang), 0.72)
		var y_p: float = 0.056 - 0.004 * sin(ang)
		pts_alca.append(Vector3(x_p, y_p, z_p))
		raios_alca.append(0.0058 + 0.0032 * sin(ang))
	tubo_curvo(o, pts_alca, raios_alca, COURO, 8, true, true)
	# Reforço central da pega em couro escuro.
	var pts_pega: Array = []
	var raios_pega: Array = []
	for i: int in range(7):
		var u: float = 0.28 + 0.44 * (float(i) / 6.0)
		var ang: float = PI * u
		pts_pega.append(Vector3(lerpf(-0.068, 0.068, u), 0.056 - 0.004 * sin(ang), -hz - 0.015 - 0.036 * pow(sin(ang), 0.72)))
		raios_pega.append(0.0102)
	tubo_curvo(o, pts_pega, raios_pega, COURO_ESC, 8, true, true)
	o.camada = -1

	o.juntar(pai, "CorpoMaleta")


## Constrói a presilha móvel de um fecho (pivô na frente da caixa, gira para fora ao abrir).
static func construir_fecho(pai: Node3D, nome: String) -> MeshInstance3D:
	var o := Pintor.new()
	o.camada = 5
	# Origem do fecho em y = 0.095, z = -0.155 (gira em torno de X para "saltar" para frente).
	o.caixa(Vector3(0.0, 0.014, -0.0045), Vector3(0.020, 0.036, 0.0045), LATAO_BRILHO, 0.0)
	# Aba curvada no topo que agarra o gancho da tampa.
	o.caixa(Vector3(0.0, 0.031, -0.001), Vector3(0.018, 0.006, 0.011), LATAO, 0.0)
	# Pino / botão serrilhado na ponta inferior para o polegar.
	o.caixa(Vector3(0.0, -0.002, -0.007), Vector3(0.014, 0.007, 0.005), LATAO_ESC, 0.0)
	o.camada = -1
	return o.juntar(pai, nome)


## Constrói a tampa com pivô na linha da dobradiça: (0, ALT_CAIXA, +PROF*0.5).
## No espaço local do TampaPivo: y in [0, ALT_TAMPA], z in [-PROF, 0], x in [-LARG*0.5, +LARG*0.5].
static func construir_tampa(pivo: Node3D) -> void:
	var o := Pintor.new()
	var hx: float = LARG * 0.5 # 0.230
	var ep: float = ESP_PAREDE # 0.012
	var ht: float = ALT_TAMPA # 0.052
	var h_teto: float = 0.012 # Teto vai de y_local = 0.040 a 0.052 (teto interno = 0.118+0.040 = 0.158).
	var h_saia: float = ht - h_teto # 0.040
	var z_centro: float = -PROF * 0.5 # -0.150

	# --- MADEIRA DA TAMPA ---
	# Teto principal com leve chanfro elegante.
	o.caixa(Vector3(0.0, h_saia + h_teto * 0.5, z_centro), Vector3(LARG, h_teto, PROF), MAD_EXT, 0.0025)
	# Painel central levemente elevado no topo da tampa (estilo tampo emoldurado).
	o.caixa(Vector3(0.0, ht + 0.002, z_centro), Vector3(LARG - 0.072, 0.004, PROF - 0.068), MAD_CLARA, 0.0)

	# Paredes (saia) da tampa (y_local = 0.0..0.040).
	# Frente (z_local = -0.300 + ep/2) e trás (z_local = -ep/2).
	o.caixa(Vector3(0.0, h_saia * 0.5, -PROF + ep * 0.5), Vector3(LARG, h_saia, ep), MAD_EXT2, 0.0022)
	o.caixa(Vector3(0.0, h_saia * 0.5, -ep * 0.5), Vector3(LARG, h_saia, ep), MAD_EXT2, 0.0022)
	# Laterais (-X e +X).
	var prof_lat: float = PROF - ep * 2.0 - 0.001
	for sx: float in [-1.0, 1.0]:
		o.caixa(Vector3(sx * (hx - ep * 0.5), h_saia * 0.5, z_centro), Vector3(ep, h_saia, prof_lat), MAD_EXT, 0.0022)

	# Moldura escura na borda inferior da tampa (encontro com a caixa, y_local = 0.001..0.009).
	o.caixa(Vector3(0.0, 0.005, -PROF - 0.0015), Vector3(LARG + 0.004, 0.008, 0.004), MAD_ESC, 0.0)
	o.caixa(Vector3(0.0, 0.005, 0.0015), Vector3(LARG + 0.004, 0.008, 0.004), MAD_ESC, 0.0)
	for sx: float in [-1.0, 1.0]:
		o.caixa(Vector3(sx * (hx + 0.0015), 0.005, z_centro), Vector3(0.004, 0.008, PROF - 0.001), MAD_ESC, 0.0)

	# Duas ripinhas internas de reforço sob o teto da tampa (y_local = 0.036..0.040).
	for sx: float in [-0.125, 0.125]:
		o.caixa(Vector3(sx, h_saia - 0.002, z_centro), Vector3(0.014, 0.004, PROF - 0.036), MAD_ESC, 0.0)

	# --- PEQUENA ÂNCORA ENTALHADA NA TAMPA ---
	# Placa ovalada/chanfrada escura de fundo e âncora em relevo claro/latão no centro da tampa.
	var y_anc: float = ht + 0.0052
	o.caixa(Vector3(0.0, y_anc, z_centro), Vector3(0.082, 0.0024, 0.096), MAD_ESC, 0.0)
	o.camada = 5
	var ya: float = y_anc + 0.0026
	# Haste central da âncora (aponta para frente -Z, topo com argola em +Z local para ler de frente).
	o.caixa(Vector3(0.0, ya, z_centro), Vector3(0.0085, 0.0038, 0.056), LATAO, 0.0)
	# Cepo (travessa superior).
	o.caixa(Vector3(0.0, ya, z_centro + 0.017), Vector3(0.038, 0.0038, 0.0075), LATAO, 0.0)
	for sx: float in [-1.0, 1.0]:
		o.caixa(Vector3(sx * 0.020, ya, z_centro + 0.017), Vector3(0.006, 0.0045, 0.010), LATAO_BRILHO, 0.0)
	# Argola no topo da âncora (+Z).
	var pts_arg: Array = []
	var raios_arg: Array = []
	for i: int in range(13):
		var u: float = TAU * float(i) / 12.0
		pts_arg.append(Vector3(cos(u) * 0.0095, ya, z_centro + 0.034 + sin(u) * 0.0095))
		raios_arg.append(0.0022)
	tubo_curvo(o, pts_arg, raios_arg, LATAO_BRILHO, 6, false, false)
	# Braços curvos da âncora (-Z).
	var pts_br: Array = []
	var raios_br: Array = []
	for i: int in range(11):
		var u: float = float(i) / 10.0 # 0..1
		var ang: float = lerpf(-0.95, 0.95, u)
		var xb: float = sin(ang) * 0.031
		var zb: float = z_centro - 0.002 - cos(ang) * 0.027
		pts_br.append(Vector3(xb, ya, zb))
		raios_br.append(0.0030 if absf(u - 0.5) < 0.25 else 0.0024)
	tubo_curvo(o, pts_br, raios_br, LATAO, 6, true, true)
	# Unhas triangulares nas pontas dos braços.
	for sx: float in [-1.0, 1.0]:
		var p_ponta := Vector3(sx * 0.027, ya, z_centro - 0.016)
		o.local(p_ponta, Basis(Vector3.UP, sx * 0.55))
		o.caixa(Vector3.ZERO, Vector3(0.010, 0.0042, 0.011), LATAO_BRILHO, 0.0)
		o.volta()

	# --- FERRAGENS DA TAMPA (camada = 5) ---
	# 4 cantoneiras superiores da tampa.
	var c_len: float = 0.032
	var c_alt: float = 0.026
	var c_esp: float = 0.0034
	for sx: float in [-1.0, 1.0]:
		for sz: float in [-1.0, 1.0]:
			var zc: float = (-PROF + c_len * 0.5 - 0.002) if sz < 0.0 else (-c_len * 0.5 + 0.002)
			var z_face: float = (-PROF - c_esp * 0.4) if sz < 0.0 else (c_esp * 0.4)
			var z_reb: float = (-PROF + 0.018) if sz < 0.0 else -0.018
			# Topo da cantoneira.
			o.caixa(Vector3(sx * (hx - c_len * 0.5 + 0.002), ht + 0.0018, zc), Vector3(c_len + 0.004, 0.0036, c_len + 0.004), LATAO, 0.0)
			# Aba na face X.
			o.caixa(Vector3(sx * (hx + c_esp * 0.4), ht - c_alt * 0.5 + 0.001, zc), Vector3(c_esp, c_alt, c_len + 0.004), LATAO, 0.0)
			# Aba na face Z.
			o.caixa(Vector3(sx * (hx - c_len * 0.5 + 0.002), ht - c_alt * 0.5 + 0.001, z_face), Vector3(c_len + 0.004, c_alt, c_esp), LATAO, 0.0)
			rebite(o, Vector3(sx * (hx - 0.018), ht + 0.0036, z_reb), Vector3.UP, 0.0024)

	# 2 ganchos/encaixes dos fechos na frente da tampa (-Z local = -PROF).
	for sx: float in [-1.0, 1.0]:
		var xf: float = sx * 0.130
		o.caixa(Vector3(xf, 0.018, -PROF - 0.003), Vector3(0.026, 0.022, 0.005), LATAO, 0.0)
		o.caixa(Vector3(xf, 0.010, -PROF - 0.0065), Vector3(0.014, 0.008, 0.005), LATAO_BRILHO, 0.0)

	# 2 abas superiores das dobradiças atrás (+Z local = 0).
	for sx: float in [-1.0, 1.0]:
		var xd: float = sx * 0.145
		o.caixa(Vector3(xd, 0.013, 0.003), Vector3(0.034, 0.024, 0.0045), LATAO_ESC, 0.0)
		rebite(o, Vector3(xd - 0.010, 0.017, 0.0052), Vector3.BACK, 0.0024)
		rebite(o, Vector3(xd + 0.010, 0.017, 0.0052), Vector3.BACK, 0.0024)

	o.camada = -1
	o.juntar(pivo, "TampaMaleta")


## Carretel de linha de madeira deitado (origem na base central do carretel, y = 0..0.044).
static func criar_linha(cor_fio: String) -> ArrayMesh:
	var o := Pintor.new()
	var r_flange: float = 0.0215
	var r_miolo: float = 0.0165
	var comp: float = 0.068
	# Eixo do carretel ao longo de Z, centro em y = r_flange (assenta em y = 0.0).
	o.local(Vector3(0.0, r_flange, 0.0), Basis(Vector3.RIGHT, PI * 0.5))
	# Flanges de madeira torneada nas duas pontas.
	for sy: float in [-1.0, 1.0]:
		var y0: float = sy * (comp * 0.5 - 0.009)
		var y1: float = sy * (comp * 0.5)
		var ya: float = minf(y0, y1)
		var yb: float = maxf(y0, y1)
		o.torno(Vector3.ZERO, [ya, r_flange * 0.88, ya + 0.0025, r_flange, yb - 0.0025, r_flange, yb, r_flange * 0.84], MAD_CLARA, 12)
	# Furo central escuro nas pontas.
	o.torno(Vector3.ZERO, [-comp * 0.5 - 0.001, 0.0055, comp * 0.5 + 0.001, 0.0055], MAD_ESC, 8)
	# Enrolamento da linha em 7 voltas/faixas bem legíveis (camada = 6).
	o.camada = 6
	var n_faixas: int = 7
	var comp_fio: float = comp - 0.019
	for i: int in range(n_faixas):
		var u0: float = -comp_fio * 0.5 + comp_fio * float(i) / float(n_faixas)
		var u1: float = -comp_fio * 0.5 + comp_fio * float(i + 1) / float(n_faixas)
		var um: float = (u0 + u1) * 0.5
		var k_cor: float = 1.0 if i % 2 == 0 else 0.90
		o.torno(Vector3.ZERO, [u0, r_miolo * 0.95, um, r_miolo, u1, r_miolo * 0.95], o.variar(cor_fio, k_cor), 12)
	o.camada = -1
	o.volta()
	# Pontinha de linha solta repousando sobre o carretel.
	o.camada = 6
	tubo_curvo(o, [
		Vector3(0.012, r_flange + 0.012, -0.010),
		Vector3(0.017, r_flange + 0.008, 0.006),
		Vector3(0.016, r_flange - 0.004, 0.020),
	], [0.0015, 0.0015, 0.0014], cor_fio, 5, true, true)
	o.camada = -1
	return o.malha()


## Desenha um anzol (na orientação da maleta: deitado no plano XZ ou em pé no plano XY).
## Se `vertical == false`, fica deitado sobre a cortiça (y = 0..0.006), olhal em +Z, curva em -Z.
## Se `vertical == true`, fica em pé no plano XY (olhal em y = 0, haste descendo para -Y, ponta em +X).
static func desenhar_anzol(o: Pintor, idx: int, vertical: bool = false, escala: float = 1.0) -> void:
	var tam: float = [0.78, 1.0, 1.24][clampi(idx, 0, 2)] * escala
	var r_fio: float = maxf(0.0014, 0.0017 * tam)
	var cor_m: String = [ACO, "5c5955", LATAO_ESC][clampi(idx, 0, 2)]
	o.camada = 5
	# Pontos do anzol no plano XY (olhal em (0, 0), haste descendo, curva em J para +X).
	var pts_2d: Array = [
		Vector2(0.0, 0.0),
		Vector2(0.0, -0.014 * tam),
		Vector2(0.0, -0.027 * tam),
		Vector2(0.003 * tam, -0.036 * tam),
		Vector2(0.010 * tam, -0.040 * tam),
		Vector2(0.018 * tam, -0.037 * tam),
		Vector2(0.022 * tam, -0.029 * tam),
		Vector2(0.022 * tam, -0.019 * tam),
	]
	var pts_3d: Array = []
	var raios: Array = []
	for i: int in range(pts_2d.size()):
		var q: Vector2 = pts_2d[i]
		if vertical:
			pts_3d.append(Vector3(q.x, q.y, 0.0))
		else:
			# Deitado no plano XZ, apoiado em y = r_fio, olhal em +Z e curva em -Z.
			pts_3d.append(Vector3(q.x - 0.009 * tam, r_fio, -q.y - 0.020 * tam))
		raios.append(r_fio if i < pts_2d.size() - 1 else maxf(0.00125, r_fio * 0.78))
	tubo_curvo(o, pts_3d, raios, cor_m, 5, true, true)

	# Farpa voltada para dentro da curva.
	var p_ponta: Vector3 = pts_3d[pts_3d.size() - 1]
	var p_farpa: Vector3
	if vertical:
		p_farpa = p_ponta + Vector3(-0.0045 * tam, -0.0065 * tam, 0.0)
	else:
		p_farpa = p_ponta + Vector3(-0.0045 * tam, 0.0, 0.0065 * tam)
	tubo_curvo(o, [p_ponta, p_farpa], [maxf(0.00125, r_fio * 0.78), maxf(0.0012, r_fio * 0.72)], cor_m, 5, true, true)

	# Olhal circular no topo do anzol.
	var r_olho: float = 0.0040 * tam
	var pts_olho: Array = []
	var r_olho_arr: Array = []
	for i: int in range(9):
		var u: float = TAU * float(i) / 8.0
		if vertical:
			pts_olho.append(Vector3(cos(u) * r_olho, r_olho + sin(u) * r_olho, 0.0))
		else:
			pts_olho.append(Vector3(-0.009 * tam + cos(u) * r_olho, r_fio, -0.020 * tam - r_olho - sin(u) * r_olho))
		r_olho_arr.append(maxf(0.00125, r_fio * 0.85))
	tubo_curvo(o, pts_olho, r_olho_arr, cor_m, 5, false, false)
	o.camada = -1


static func criar_anzol(idx: int) -> ArrayMesh:
	var o := Pintor.new()
	desenhar_anzol(o, idx, false, 1.0)
	return o.malha()


## Desenha uma boia de cortiça pintada (0 = vermelha/branca, 1 = amarela, 2 = verde).
## Se `vertical == false`, fica deitada ao longo de Z apoiada em y = 0.0.
## Se `vertical == true`, fica em pé ao longo de Y com centro em (0, 0, 0).
static func desenhar_boia(o: Pintor, idx: int, vertical: bool = false, escala: float = 1.0) -> void:
	var r_max: float = 0.0155 * escala
	var cor_topo: String = ["e53422", "f2bd24", "349c4c"][clampi(idx, 0, 2)]
	var cor_base: String = ["f6f0d8", "f4e7a8", "eef3d4"][clampi(idx, 0, 2)]
	var cor_faixa: String = ["2a2528", "c8681d", "1c5730"][clampi(idx, 0, 2)]

	if vertical:
		o.local(Vector3.ZERO, Basis.from_scale(Vector3.ONE * escala))
	else:
		# Deitada ao longo de Z, assentada exatamente em y = 0.0 (centro em y = r_max).
		o.local(Vector3(0.0, r_max, 0.0), Basis(Vector3.RIGHT, PI * 0.5) * Basis.from_scale(Vector3.ONE * escala))

	# Corpo em cortiça pintada (mesma silhueta clássica de ref/vara.gd, sem faces sobrepostas).
	o.camada = 6
	o.torno(Vector3.ZERO, [
		-0.026, 0.0042,
		-0.017, 0.0115,
		-0.004, 0.0155,
		0.002, 0.0153,
	], cor_base, 12)
	o.torno(Vector3.ZERO, [
		0.002, 0.0156,
		0.006, 0.0154,
	], cor_faixa, 12)
	o.torno(Vector3.ZERO, [
		0.006, 0.0150,
		0.016, 0.0124,
		0.024, 0.0062,
		0.027, 0.0036,
	], cor_topo, 12)
	o.camada = -1

	# Haste de madeira fina atravessando a boia.
	o.torno(Vector3.ZERO, [-0.048, 0.0022, -0.025, 0.0028], MAD_ESC, 8)
	o.torno(Vector3.ZERO, [0.026, 0.0028, 0.052, 0.0022], MAD_ESC, 8)
	# Pontinha de sinalização no topo da haste.
	o.camada = 6
	elipsoide(o, Vector3(0.0, 0.053, 0.0), Vector3(0.0045, 0.0052, 0.0045), "ffd038", 6)
	# Olhal de latão na base da haste.
	o.camada = 5
	elipsoide(o, Vector3(0.0, -0.049, 0.0), Vector3(0.0036, 0.0040, 0.0036), LATAO, 6)
	o.camada = -1
	o.volta()


static func criar_boia(idx: int) -> ArrayMesh:
	var o := Pintor.new()
	desenhar_boia(o, idx, false, 1.0)
	return o.malha()


## Desenha chumbinho para a montagem (0 = oliva, 1 = gota, 2 = esfera partida).
static func desenhar_chumbinho(o: Pintor, idx: int, escala: float = 1.0) -> void:
	o.camada = 5
	o.local(Vector3.ZERO, Basis.from_scale(Vector3.ONE * escala))
	match clampi(idx, 0, 2):
		0:
			o.torno(Vector3.ZERO, [-0.011, 0.0030, -0.005, 0.0066, 0.0, 0.0074, 0.005, 0.0066, 0.011, 0.0030], CHUMBO, 8)
		1:
			o.torno(Vector3.ZERO, [-0.010, 0.0034, -0.006, 0.0080, 0.0, 0.0070, 0.007, 0.0044, 0.012, 0.0028], CHUMBO, 8)
		_:
			elipsoide(o, Vector3.ZERO, Vector3(0.0082, 0.0082, 0.0082), CHUMBO, 8)
			# Fenda de chumbinho partido.
			o.caixa(Vector3(0.0055, 0.0, 0.0), Vector3(0.0045, 0.011, 0.0024), "262930", 0.0)
	o.volta()
	o.camada = -1


## Desenha uma das 3 iscas (0 = minhoca, 1 = camarão, 2 = peixinho de madeira).
## Assenta em y = 0.0 quando `deitada == true` (na maleta).
static func desenhar_isca(o: Pintor, idx: int, deitada: bool = true, escala: float = 1.0) -> void:
	o.local(Vector3.ZERO, Basis.from_scale(Vector3.ONE * escala))
	match clampi(idx, 0, 2):
		0:
			# --- MINHOCA ---
			o.camada = 6
			var pts: Array = []
			var raios: Array = []
			var n_seg: int = 19
			for i: int in range(n_seg):
				var u: float = float(i) / float(n_seg - 1)
				var s: float = sin(u * TAU * 1.15)
				var r_base: float = 0.0052 * (0.45 + 0.55 * sin(PI * clampf(u * 0.92 + 0.04, 0.05, 0.95)))
				# Leve engrossamento do clitelo em u ~ 0.32.
				if absf(u - 0.32) < 0.11:
					r_base *= 1.18
				# Anéis suaves de segmentação.
				r_base *= (0.94 + 0.06 * sin(u * TAU * 9.0))
				if deitada:
					pts.append(Vector3(0.011 * s, r_base, lerpf(-0.040, 0.040, u)))
				else:
					pts.append(Vector3(0.011 * s, lerpf(0.020, -0.046, u), 0.005 * cos(u * TAU)))
				raios.append(maxf(0.0022, r_base))
			# Corpo em 3 trechos para mostrar o clitelo mais claro.
			tubo_curvo(o, pts.slice(0, 6), raios.slice(0, 6), "c96056", 7, true, false)
			tubo_curvo(o, pts.slice(5, 10), raios.slice(5, 10), "e79380", 7, false, false)
			tubo_curvo(o, pts.slice(9, n_seg), raios.slice(9, n_seg), "be534a", 7, false, true)
			o.camada = -1
		1:
			# --- CAMARÃO ---
			o.camada = 6
			var pts_c: Array = []
			var raios_c: Array = []
			var n_c: int = 11
			for i: int in range(n_c):
				var u: float = float(i) / float(n_c - 1)
				var ang: float = lerpf(-0.45, 2.35, u)
				var rc: float = 0.0095 * (1.0 - 0.52 * u)
				if deitada:
					# Arqueado em C deitado no plano XZ, apoiado em y = rc.
					pts_c.append(Vector3(cos(ang) * 0.018 - 0.002, rc, sin(ang) * 0.026 - 0.006))
				else:
					pts_c.append(Vector3(cos(ang) * 0.018 - 0.004, -sin(ang) * 0.024 + 0.004, 0.0))
				raios_c.append(maxf(0.0032, rc))
			# Segmentos rosado-laranja alternados para aspecto de casca.
			for i: int in range(n_c - 1):
				var cor_s: String = "ef7946" if i % 2 == 0 else "f59d68"
				tubo_curvo(o, [pts_c[i], pts_c[i + 1]], [raios_c[i], raios_c[i + 1]], cor_s, 7, i == 0, i == n_c - 2)
			# Cauda em leque na ponta final.
			var p_fim: Vector3 = pts_c[n_c - 1]
			var d_fim: Vector3 = (pts_c[n_c - 1] - pts_c[n_c - 2]).normalized()
			var lat_c: Vector3 = Vector3.RIGHT if deitada else Vector3.BACK
			for sl: float in [-1.0, 1.0]:
				var p_aba: Vector3 = p_fim + d_fim * 0.011 + lat_c * (sl * 0.006)
				tubo_curvo(o, [p_fim, p_aba], [0.0030, 0.0020], "df5732", 5, true, true)
			# Olhinhos pretos na cabeça.
			var p_cab: Vector3 = pts_c[0]
			for sl: float in [-1.0, 1.0]:
				var off_o := Vector3(0.004, 0.0045, sl * 0.0055)
				elipsoide(o, p_cab + off_o, Vector3(0.0025, 0.0025, 0.0025), "1d1920", 5)
			# Antenas finas curvas saindo da cabeça.
			var d_ini: Vector3 = (pts_c[0] - pts_c[1]).normalized()
			for sl: float in [-1.0, 1.0]:
				var off_a: Vector3 = Vector3(0.0, 0.002, sl * 0.003) if not deitada else Vector3(sl * 0.003, 0.002, 0.0)
				var a0: Vector3 = p_cab + off_a
				var a1: Vector3 = a0 + d_ini * 0.014 + off_a * 1.4
				var a2: Vector3 = a1 + d_ini * 0.013 + off_a * 2.2
				tubo_curvo(o, [a0, a1, a2], [0.0014, 0.0012, 0.0011], "d8663a", 5, true, true)
			o.camada = -1
		_:
			# --- ISCA DE MADEIRA EM FORMA DE PEIXINHO ---
			var y_off: float = 0.0125 if deitada else 0.0
			if deitada:
				# Peixinho deitado ao longo de Z, assentado em y = 0.0.
				o.local(Vector3(0.0, y_off, 0.0), Basis(Vector3.UP, PI * 0.5))
			else:
				o.local(Vector3(0.008, -0.008, 0.0), Basis(Vector3.BACK, -0.55))
			# Corpo torneado e achatado lateralmente (eixo X = comprimento do peixinho, ~0.074 m).
			o.local(Vector3.ZERO, Basis(Vector3.BACK, PI * 0.5) * Basis.from_scale(Vector3(1.12, 1.0, 0.62)))
			o.torno(Vector3.ZERO, [
				-0.036, 0.0042,
				-0.024, 0.0066,
				-0.010, 0.0098,
				0.008, 0.0112,
				0.022, 0.0098,
				0.032, 0.0064,
				0.036, 0.0040,
			], "e8bd68", 8)
			o.volta()
			# Dorso pintado azul-petróleo (camada superior ligeiramente deslocada em +Y).
			o.local(Vector3(0.002, 0.0048, 0.0), Basis(Vector3.BACK, PI * 0.5) * Basis.from_scale(Vector3(0.76, 0.92, 0.58)))
			o.torno(Vector3.ZERO, [
				-0.030, 0.0042,
				-0.012, 0.0082,
				0.010, 0.0092,
				0.026, 0.0068,
				0.033, 0.0040,
			], "2a6c85", 8)
			o.volta()
			# Cauda entalhada de madeira.
			for sy: float in [-1.0, 1.0]:
				o.local(Vector3(-0.041, sy * 0.0055, 0.0), Basis(Vector3.BACK, sy * -0.45))
				o.caixa(Vector3.ZERO, Vector3(0.013, 0.008, 0.0042), "c4522a", 0.0)
				o.volta()
			# Olhos pintados dos dois lados.
			for sz: float in [-1.0, 1.0]:
				elipsoide(o, Vector3(0.022, 0.0028, sz * 0.0054), Vector3(0.0034, 0.0034, 0.0026), "fff4d2", 5)
				elipsoide(o, Vector3(0.023, 0.0030, sz * 0.0068), Vector3(0.0024, 0.0024, 0.0024), "1b1a22", 5)
			# Barbela frontal de latão + argola traseira metálica.
			o.camada = 5
			o.local(Vector3(0.038, -0.003, 0.0), Basis(Vector3.BACK, -0.55))
			o.caixa(Vector3.ZERO, Vector3(0.012, 0.0028, 0.0085), LATAO_BRILHO, 0.0)
			o.volta()
			elipsoide(o, Vector3(-0.046, 0.0, 0.0), Vector3(0.0034, 0.0034, 0.0028), ACO, 5)
			o.camada = -1
			o.volta()
	o.volta()


static func criar_isca(idx: int) -> ArrayMesh:
	var o := Pintor.new()
	desenhar_isca(o, idx, true, 1.0)
	return o.malha()


## Retorna o dicionário com o mapa exato de peças da maleta e suas posições base.
static func posicoes_pecas() -> Dictionary:
	return {
		"linha0": Vector3(-0.168, Y_BANDEJA, 0.071),
		"linha1": Vector3(-0.090, Y_BANDEJA, 0.071),
		"anzol0": Vector3(-0.004, 0.0842, 0.070),
		"anzol1": Vector3(0.040, 0.0842, 0.070),
		"anzol2": Vector3(0.084, 0.0842, 0.070),
		"boia0": Vector3(-0.172, Y_BANDEJA, -0.071),
		"boia1": Vector3(-0.111, Y_BANDEJA, -0.071),
		"boia2": Vector3(-0.050, Y_BANDEJA, -0.071),
		"isca0": Vector3(0.048, Y_BANDEJA, -0.071),
		"isca1": Vector3(0.111, Y_BANDEJA, -0.071),
		"isca2": Vector3(0.174, Y_BANDEJA, -0.071),
	}


## Cria as 11 malhas separadas das peças da maleta como filhas diretas de `pai`.
static func construir_pecas(pai: Node3D) -> Dictionary:
	var pos_map: Dictionary = posicoes_pecas()
	var malhas_map: Dictionary = {
		"linha0": criar_linha("f2e6c4"),
		"linha1": criar_linha("2d75b5"),
		"anzol0": criar_anzol(0),
		"anzol1": criar_anzol(1),
		"anzol2": criar_anzol(2),
		"boia0": criar_boia(0),
		"boia1": criar_boia(1),
		"boia2": criar_boia(2),
		"isca0": criar_isca(0),
		"isca1": criar_isca(1),
		"isca2": criar_isca(2),
	}
	var nos: Dictionary = {}
	for nome: String in pos_map.keys():
		var mi := MeshInstance3D.new()
		mi.name = nome
		mi.mesh = malhas_map[nome]
		mi.position = pos_map[nome]
		pai.add_child(mi)
		nos[nome] = mi
	return nos
