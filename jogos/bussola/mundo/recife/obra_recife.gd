extends "res://mundo/vila/pintor.gd"
## Construtor geometrico do recife subaquatico (90 x 70 m): areia, bordas, arco,
## gruta de duas saidas, naufragio de 14 m tombado 25 graus, cortina de algas e jardim de corais.

const ShaderAgua = preload("agua_funda.gdshader")
const ShaderAlgas = preload("algas_balanco.gdshader")
const ShaderSuperficie = preload("superficie_agua.gdshader")
const ShaderRaios = preload("raios_luz.gdshader")

const BACIA_MEIA_X := 45.0
const BACIA_MEIA_Z := 35.0

const ARCO_POS := Vector3(-4.0, -11.4, 3.0)
const ARCO_ANG := -0.52

const NAUFRAGIO_POS := Vector3(18.0, -12.0, 6.0)
const NAUFRAGIO_YAW := -0.45
const NAUFRAGIO_TOMBO := 0.4363323  # 25 graus em radianos

const ROCHA_RECIFE := ["7c746a", "6f6d65", "887d6e", "62655f", "908575", "747169"]
const ROCHA_TOPO := ["647566", "5a6d5f", "707c67", "55665c"]
const TABUAS_NAUFRAGIO := ["3b2824", "4b3328", "593d2d", "463529", "523a2c", "3e3028"]
const TABUAS_CONVES_N := ["6b513b", "5e4633", "745840", "554030"]
const CORAIS_CEREBRO := ["c7be4e", "dfad54", "d9997b", "9cc254", "e8c468"]
const CORAIS_TUBOS := ["9d4fd9", "28cfd6", "f2a43b", "e0569a", "548ef2"]
const CORAIS_GALHOS := ["ff66a1", "ff7a3d", "7b8ff7", "f7b53b", "3bd6b8", "d65cf2"]
const CORAIS_MESA := ["e3744f", "d99e48", "c9598d", "5eb58c"]

func _init() -> void:
	rng.seed = 9413
	mat = pintar(ShaderAgua)

static func transform_naufragio() -> Transform3D:
	return Transform3D(Basis(Vector3.UP, NAUFRAGIO_YAW) * Basis(Vector3.RIGHT, NAUFRAGIO_TOMBO), NAUFRAGIO_POS)

static func ponto_gruta(t: float) -> Vector3:
	var p0 := Vector3(-15.6, -11.2, -5.2)
	var p1 := Vector3(-19.8, -11.2, -11.4)
	var p2 := Vector3(-13.8, -11.0, -17.8)
	var u: float = 1.0 - t
	return p0 * (u * u) + p1 * (2.0 * u * t) + p2 * (t * t)

static func tangente_gruta(t: float) -> Vector3:
	var p0 := Vector3(-15.6, -11.2, -5.2)
	var p1 := Vector3(-19.8, -11.2, -11.4)
	var p2 := Vector3(-13.8, -11.0, -17.8)
	return ((p1 - p0) * (2.0 * (1.0 - t)) + (p2 - p1) * (2.0 * t)).normalized()

static func relevo_recife(x: float, z: float) -> float:
	# Areia ondulada de -9 a -14 m no interior, subindo em rocha nas bordas ate perto da superficie.
	var base: float = -11.35 + 0.62 * sin(x * 0.11 + z * 0.08) + 0.52 * cos(x * 0.07 - z * 0.13) + 0.24 * sin(x * 0.24 - z * 0.19)

	# Zona 1 (chegada): banco de areia clara mais raso e iluminado (-9,4 .. -10,0 m).
	var d_cheg: float = Vector2((x + 21.0) / 14.5, (z - 15.5) / 11.5).length()
	var y_cheg: float = -9.55 + 0.26 * sin(x * 0.34 + z * 0.26)
	base = lerpf(base, y_cheg, smoothstep(1.35, 0.42, d_cheg))

	# Zona 2 (arco e gruta): piso uniforme sob o arco (-11,4 m) e ao longo da gruta (-11,2 m).
	var d_arco: float = Vector2((x + 4.0) / 11.5, (z - 3.0) / 10.5).length()
	base = lerpf(base, -11.40 + 0.16 * sin(x * 0.32), smoothstep(1.20, 0.45, d_arco))

	var d_gruta: float = Vector2((x + 17.2) / 9.5, (z + 11.5) / 9.5).length()
	base = lerpf(base, -11.20 + 0.14 * cos(z * 0.35), smoothstep(1.20, 0.50, d_gruta))

	# Zona 3 (naufragio): bacia de areia mais funda (-13,2 m) acomodando o casco de 14 m.
	var d_nauf: float = Vector2((x - 18.0) / 13.5, (z - 6.0) / 11.5).length()
	base = lerpf(base, -13.15 + 0.22 * sin(x * 0.28 - z * 0.22), smoothstep(1.30, 0.48, d_nauf))

	# Zona 4 (jardim de corais): anfiteatro luminoso entre -10,4 e -11,0 m.
	var d_jard: float = Vector2((x - 19.0) / 12.5, (z + 17.5) / 10.5).length()
	base = lerpf(base, -10.55 + 0.25 * cos(x * 0.29 + z * 0.31), smoothstep(1.25, 0.45, d_jard))

	# Limite natural em rocha a subir ate perto da superficie nas bordas da bacia 90 x 70 m.
	var ang: float = atan2(z, x)
	var recorte: float = 1.0 + 0.055 * sin(ang * 3.0 + 0.5) + 0.04 * cos(ang * 5.0 - 0.8) + 0.025 * sin(ang * 7.0 + 1.1)
	var rb: float = Vector2(x / 42.5, z / 32.5).length() / recorte
	var sobe: float = smoothstep(0.74, 1.02, rb)
	var crista: float = -0.35 + 0.34 * sin(ang * 4.0 + 0.8) + 0.22 * cos(ang * 6.0 - 0.3)
	base = lerpf(base, crista, sobe)
	return clampf(base, -13.9, 0.35)

static func normal_recife(x: float, z: float) -> Vector3:
	var e: float = 0.65
	var dx: float = relevo_recife(x - e, z) - relevo_recife(x + e, z)
	var dz: float = relevo_recife(x, z - e) - relevo_recife(x, z + e)
	return Vector3(dx, 2.0 * e, dz).normalized()

static func marcadores_mapa() -> Dictionary:
	var t_n := transform_naufragio()
	var g_mid: Vector3 = ponto_gruta(0.46) + Vector3(0.0, 2.25, 0.0)
	var g_luz: Vector3 = ponto_gruta(0.75) + Vector3(0.0, 1.35, 0.0)
	return {
		"chegada": Vector3(-22.0, -7.2, 16.0),
		"arco": Vector3(-4.0, -7.6, 3.0),
		"gruta": g_mid,
		"naufragio": Vector3(11.5, -8.6, 12.2),
		"cortina": Vector3(11.5, -7.8, -9.2),
		"jardim": Vector3(19.0, -7.4, -17.5),
		"subida": Vector3(-14.0, -2.5, 14.0),
		# 12 perolas em sitios que fazem olhar em volta; 3 delas (2, 6, 10) dentro de conchas.
		"perola0": Vector3(-27.0, relevo_recife(-27.0, 10.0) + 1.25, 10.0),
		"perola1": Vector3(-13.5, relevo_recife(-13.5, 21.0) + 1.15, 21.0),
		"perola2": Vector3(-9.6, relevo_recife(-9.6, 7.6) + 0.80, 7.6),
		"perola3": Vector3(-4.0, -5.2, 3.0),
		"perola4": g_luz,
		"perola5": Vector3(-8.5, relevo_recife(-8.5, -20.5) + 1.45, -20.5),
		"perola6": t_n * Vector3(-0.3, 0.25, 0.0),
		"perola7": Vector3(15.2, relevo_recife(15.2, 14.5) + 1.25, 14.5),
		"perola8": Vector3(26.5, relevo_recife(26.5, 1.2) + 1.65, 1.2),
		"perola9": Vector3(13.0, relevo_recife(13.0, -14.8) + 1.35, -14.8),
		"perola10": Vector3(21.2, relevo_recife(21.2, -18.8) + 0.80, -18.8),
		"perola11": Vector3(24.8, -6.6, -13.6),
	}

static func indices_conchas() -> Array[int]:
	return [2, 6, 10]

static func definicao_correntes() -> Array:
	return [
		{
			"centro": Vector3(-4.0, -7.4, 3.2),
			"meia": Vector3(10.5, 2.5, 4.2),
			"direcao": Vector3(0.84, -0.04, -0.54).normalized(),
			"forca": 1.8,
		},
		{
			"centro": Vector3(-1.5, -8.0, -14.2),
			"meia": Vector3(10.0, 2.4, 4.0),
			"direcao": Vector3(0.92, 0.07, 0.38).normalized(),
			"forca": 1.5,
		},
	]

static func _tri(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3, n_guia: Vector3,
		na: Vector3, nb: Vector3, nc: Vector3,
		ca: Color, cb: Color, cc: Color,
		uva: Vector2, uvb: Vector2, uvc: Vector2) -> void:
	if (b - a).cross(c - a).length_squared() <= 1e-10:
		return
	var invertido: bool = (c - a).cross(b - a).dot(n_guia) < 0.0
	if invertido:
		st.set_normal(na); st.set_color(ca); st.set_uv(uva); st.add_vertex(a)
		st.set_normal(nc); st.set_color(cc); st.set_uv(uvc); st.add_vertex(c)
		st.set_normal(nb); st.set_color(cb); st.set_uv(uvb); st.add_vertex(b)
	else:
		st.set_normal(na); st.set_color(ca); st.set_uv(uva); st.add_vertex(a)
		st.set_normal(nb); st.set_color(cb); st.set_uv(uvb); st.add_vertex(b)
		st.set_normal(nc); st.set_color(cc); st.set_uv(uvc); st.add_vertex(c)

func montar(pai: Node3D) -> Dictionary:
	rng.seed = 9413
	var colisoes: Array = []

	var m_areia: MeshInstance3D = _construir_areia(pai)
	colisoes.append(m_areia)

	var m_bordas: MeshInstance3D = _construir_bordas_rocha(pai)
	colisoes.append(m_bordas)

	var m_arco_gruta: MeshInstance3D = _construir_arco_e_gruta(pai)
	colisoes.append(m_arco_gruta)

	var m_pedras: MeshInstance3D = _construir_pedras_recife(pai)
	colisoes.append(m_pedras)

	var nauf_pivo := Node3D.new()
	nauf_pivo.name = "NaufragioPivo"
	nauf_pivo.transform = transform_naufragio()
	pai.add_child(nauf_pivo)
	var m_casco: MeshInstance3D = _construir_naufragio_casco(nauf_pivo)
	colisoes.append(m_casco)

	var m_mastro: MeshInstance3D = _construir_naufragio_mastro_e_acessorios(pai, nauf_pivo)
	colisoes.append(m_mastro)

	# Corais pequenos, algas e anemonas SEM colisao para o peixe nadar livre.
	_construir_corais(pai)
	_construir_algas_e_leques(pai)
	_construir_anemonas(pai)
	_construir_superficie_agua(pai)
	_construir_raios_luz(pai)
	var bolhas_mm: MultiMesh = _construir_bolhas_correntes(pai)

	return {
		"colisoes": colisoes,
		"bolhas": bolhas_mm,
	}

func _construir_areia(pai: Node3D) -> MeshInstance3D:
	var nx: int = 72
	var nz: int = 56
	var x0: float = -46.0
	var x1: float = 46.0
	var z0: float = -36.0
	var z1: float = 36.0
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)

	var areia_clara := Color("f0deb5").srgb_to_linear()
	var areia_media := Color("dcc293").srgb_to_linear()
	var areia_funda := Color("bca67d").srgb_to_linear()
	var rocha_enc := Color("767268").srgb_to_linear()
	var rocha_alta := Color("626d61").srgb_to_linear()

	var cols: int = nx + 1
	var pts: Array[Vector3] = []
	var norms: Array[Vector3] = []
	var cores_v: Array[Color] = []

	for j: int in range(nz + 1):
		var vz: float = lerpf(z0, z1, float(j) / float(nz))
		for i: int in range(nx + 1):
			var vx: float = lerpf(x0, x1, float(i) / float(nx))
			var vy: float = relevo_recife(vx, vz)
			var n: Vector3 = normal_recife(vx, vz)
			pts.append(Vector3(vx, vy, vz))
			norms.append(n)

			var ond: float = 0.5 + 0.5 * sin(vx * 0.95 + vz * 0.65 + sin(vx * 0.25) * 1.4)
			var c_areia: Color = areia_funda.lerp(areia_media, smoothstep(-13.6, -10.4, vy))
			c_areia = c_areia.lerp(areia_clara, smoothstep(-10.8, -9.2, vy) * (0.55 + 0.45 * ond))
			var peso_rocha: float = clampf(maxf(smoothstep(-8.4, -5.0, vy), smoothstep(0.84, 0.62, n.y)), 0.0, 1.0)
			var c_rocha: Color = rocha_enc.lerp(rocha_alta, smoothstep(-4.2, -0.6, vy))
			var cf: Color = c_areia.lerp(c_rocha, peso_rocha)
			cf.a = (8.0 if peso_rocha > 0.42 else 4.0) / 255.0
			cores_v.append(cf)

	for j: int in range(nz):
		for i: int in range(nx):
			var k: int = j * cols + i
			_tri(st, pts[k], pts[k + 1], pts[k + cols], Y,
				norms[k], norms[k + 1], norms[k + cols],
				cores_v[k], cores_v[k + 1], cores_v[k + cols],
				Vector2.ZERO, Vector2.ZERO, Vector2.ZERO)
			_tri(st, pts[k + 1], pts[k + cols + 1], pts[k + cols], Y,
				norms[k + 1], norms[k + cols + 1], norms[k + cols],
				cores_v[k + 1], cores_v[k + cols + 1], cores_v[k + cols],
				Vector2.ZERO, Vector2.ZERO, Vector2.ZERO)

	var m := MeshInstance3D.new()
	m.name = "AreiaFundo"
	m.mesh = st.commit()
	m.material_override = mat
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	pai.add_child(m)
	return m

func _rocha_recife(p: Vector3, rx: float, rz: float, h: float, niveis: int = 3, lados: int = 7, musgo: bool = false) -> void:
	local(p, rng.randf() * TAU)
	var inclina := Vector3(rng.randf_range(-0.14, 0.14) * rx, 0.0, rng.randf_range(-0.14, 0.14) * rz)
	var fatores: Array = []
	for _i: int in range(lados):
		fatores.append(rng.randf_range(0.82, 1.18))
	var cores_l: Array = []
	for _i: int in range(lados):
		cores_l.append(str(sorte(ROCHA_RECIFE)))
	var aneis: Array = []
	for s: int in range(niveis + 1):
		var t: float = float(s) / float(niveis)
		var afina: float = 1.08 - 0.34 * t * t - (0.14 if s == niveis else 0.0)
		var degrau: float = 1.0 + (0.08 if s > 0 and s < niveis and s % 2 == 1 else -0.04)
		var anel_p: Array = []
		for i: int in range(lados):
			var a: float = TAU * float(i) / float(lados)
			var rr: float = afina * degrau * float(fatores[i])
			var vy: float = h * t
			if s > 0 and s < niveis:
				vy += rng.randf_range(-0.07, 0.07) * (h / float(niveis))
			anel_p.append(Vector3(cos(a) * rx * rr, vy, sin(a) * rz * rr) + inclina * t)
		aneis.append(anel_p)
	camada = 8
	for s: int in range(niveis):
		var baixo: Array = aneis[s]
		var alto: Array = aneis[s + 1]
		var brilho: float = 0.78 if s % 2 == 1 and niveis >= 3 else 1.05
		for i: int in range(lados):
			var j: int = (i + 1) % lados
			var ang_m: float = TAU * (float(i) + 0.5) / float(lados)
			var guia := Vector3(cos(ang_m), 0.14, sin(ang_m)).normalized()
			var tom: Color = variar(str(cores_l[i]), brilho)
			face([baixo[i], baixo[j], alto[i]], tom, guia)
			face([alto[i], baixo[j], alto[j]], variar(tom, 1.05), guia)
	var topo: Array = aneis[niveis]
	var cor_t: String = str(sorte(ROCHA_TOPO)) if musgo else str(sorte(ROCHA_RECIFE))
	face(topo, variar(cor_t, 1.08), Y)
	camada = -1
	volta()

func _construir_bordas_rocha(pai: Node3D) -> MeshInstance3D:
	# Contrafortes de rocha natural em volta de toda a bacia (90 x 70 m), subindo ate perto de y = 0.
	var n_borda: int = 38
	for i: int in range(n_borda):
		var ang: float = TAU * float(i) / float(n_borda) + rng.randf_range(-0.03, 0.03)
		var recorte: float = 1.0 + 0.055 * sin(ang * 3.0 + 0.5) + 0.04 * cos(ang * 5.0 - 0.8)
		var px: float = cos(ang) * 40.5 * recorte
		var pz: float = sin(ang) * 30.8 * recorte
		var y_base: float = relevo_recife(px * 0.82, pz * 0.82) - 1.4
		var y_topo: float = rng.randf_range(-0.85, 0.25)
		var alt: float = maxf(4.2, y_topo - y_base)
		var rx: float = rng.randf_range(4.2, 6.4)
		var rz: float = rng.randf_range(3.6, 5.4)
		_rocha_recife(Vector3(px, y_base, pz), rx, rz, alt, 3, 6, true)

	# Segundo anel interno mais baixo de degraus rochosos ao pe das paredes.
	for i: int in range(20):
		var ang: float = TAU * (float(i) + 0.5) / 20.0
		var px: float = cos(ang) * 35.8
		var pz: float = sin(ang) * 26.8
		var y_chao: float = relevo_recife(px, pz)
		_rocha_recife(Vector3(px, y_chao - 1.2, pz), rng.randf_range(2.6, 4.0), rng.randf_range(2.2, 3.5), rng.randf_range(3.2, 5.8), 2, 6, true)

	return juntar(pai, "BordasRocha", 0.0, true)

func _construir_arco_e_gruta(pai: Node3D) -> MeshInstance3D:
	# === 1. GRANDE ARCO DE PEDRA (vao livre > 7,4 m de largura e > 7,4 m de altura) ===
	local(ARCO_POS, ARCO_ANG)
	# Pilares de base profundamente enterrados na areia (-2,0 m local).
	for lado: int in [-1, 1]:
		var sl: float = float(lado)
		_rocha_recife(Vector3(sl * 5.8, -2.0, 0.0), 1.95, 2.45, 5.4, 3, 7, false)
		_rocha_recife(Vector3(sl * 8.1, -2.2, sl * 0.6), 2.15, 2.20, 4.1, 2, 6, true)

	# Vao arqueado esculpido em 14 aduelas organicas de pedra estratificada.
	camada = 8
	var n_seg: int = 14
	var r_in_x: float = 3.85
	var r_in_y: float = 4.85
	var r_out_x: float = 5.95
	var r_out_y: float = 6.95
	var y_imp: float = 2.60

	var perfis_arco: Array = []
	for k: int in range(n_seg + 1):
		var u: float = PI * float(k) / float(n_seg)
		var cu: float = -cos(u)
		var su: float = sin(u)
		var irreg: float = 1.0 + 0.055 * sin(float(k) * 2.1 + 0.4)
		var prof_z: float = (1.85 + 0.25 * cos(u * 2.0)) * (0.94 + 0.12 * sin(float(k) * 1.7))

		var p_in := Vector3(cu * r_in_x, y_imp + su * r_in_y, 0.0)
		var p_out := Vector3(cu * r_out_x * irreg, y_imp + su * r_out_y * irreg, 0.0)
		var p_med: Vector3 = p_in.lerp(p_out, 0.48)
		var z_mid: float = prof_z * 1.14
		var z_in: float = prof_z * 0.88
		var z_out: float = prof_z * 0.82

		# Secao hexagonal espessa e organica (6 vertices no sentido anti-horario ao redor do eixo da secao).
		var anel_a: Array = [
			p_in + Vector3(0.0, 0.0, z_in),
			p_med + Vector3(0.0, 0.0, z_mid),
			p_out + Vector3(0.0, 0.0, z_out),
			p_out + Vector3(0.0, 0.0, -z_out),
			p_med + Vector3(0.0, 0.0, -z_mid),
			p_in + Vector3(0.0, 0.0, -z_in),
		]
		perfis_arco.append({"pts": anel_a, "centro": p_med})

	for k: int in range(n_seg):
		var a_d: Dictionary = perfis_arco[k]
		var b_d: Dictionary = perfis_arco[k + 1]
		var a: Array = a_d["pts"] as Array
		var b: Array = b_d["pts"] as Array
		var ca: Vector3 = a_d["centro"] as Vector3
		var cb: Vector3 = b_d["centro"] as Vector3
		var cm: Vector3 = (ca + cb) * 0.5
		for s: int in range(6):
			var s2: int = (s + 1) % 6
			var pm: Vector3 = ((a[s] as Vector3) + (a[s2] as Vector3) + (b[s] as Vector3) + (b[s2] as Vector3)) * 0.25
			var guia: Vector3 = (pm - cm).normalized()
			var cor_ped: String = str(ROCHA_RECIFE[(k + s) % ROCHA_RECIFE.size()])
			var fator: float = 0.84 if s == 5 else (1.10 if s == 2 else 1.0)
			face([a[s], b[s], b[s2], a[s2]], variar(cor_ped, fator), guia)
	camada = -1
	volta()

	# === 2. GRUTA CURTA DE DUAS SAIDAS COM CLARABOIA E LUZ AO FUNDO ===
	_construir_gruta_tunel()

	return juntar(pai, "ArcoEGruta", 0.0, true)

func _construir_gruta_tunel() -> void:
	camada = 8
	var n_seg: int = 10
	var n_arc: int = 8  # 9 pontos do chao esquerdo ate o chao direito formando a abobada
	var rx_in: float = 3.15
	var h_in: float = 4.65
	var rx_out: float = 5.45
	var h_out: float = 7.45

	var aneis_in: Array = []
	var aneis_out: Array = []
	var centros: Array = []

	for k: int in range(n_seg + 1):
		var t: float = float(k) / float(n_seg)
		var cen: Vector3 = ponto_gruta(t)
		var tang: Vector3 = tangente_gruta(t)
		var lat: Vector3 = tang.cross(Y).normalized()
		centros.append(cen + Y * 2.1)

		var ring_in: Array = []
		var ring_out: Array = []
		var flare: float = 1.0 + 0.14 * pow(absf(t * 2.0 - 1.0), 2.0)
		for i: int in range(n_arc + 1):
			var ang: float = PI * float(i) / float(n_arc)  # 0 (direita) -> PI/2 (teto) -> PI (esquerda)
			var c_a: float = cos(ang)
			var s_a: float = sin(ang)
			var rug: float = 1.0 + 0.07 * sin(float(k) * 1.9 + float(i) * 1.3)
			var y_in: float = -1.6 if (i == 0 or i == n_arc) else (s_a * h_in * rug)
			var y_out: float = -2.2 if (i == 0 or i == n_arc) else (s_a * h_out * (0.94 + 0.12 * cos(float(k) * 1.4 + float(i))))
			ring_in.append(cen + lat * (c_a * rx_in * flare * rug) + Y * y_in)
			ring_out.append(cen + lat * (c_a * rx_out * flare * rug) + Y * y_out)
		aneis_in.append(ring_in)
		aneis_out.append(ring_out)

	for k: int in range(n_seg):
		var in0: Array = aneis_in[k]
		var in1: Array = aneis_in[k + 1]
		var out0: Array = aneis_out[k]
		var out1: Array = aneis_out[k + 1]
		var cm: Vector3 = ((centros[k] as Vector3) + (centros[k + 1] as Vector3)) * 0.5
		var eh_claraboia: bool = (k == 6 or k == 7)

		for i: int in range(n_arc):
			# Abre claraboia luminosa no teto perto da saida do fundo!
			if eh_claraboia and (i == 3 or i == 4):
				continue
			var a0: Vector3 = in0[i] as Vector3
			var a1: Vector3 = in0[i + 1] as Vector3
			var b0: Vector3 = in1[i] as Vector3
			var b1: Vector3 = in1[i + 1] as Vector3
			var pm_in: Vector3 = (a0 + a1 + b0 + b1) * 0.25
			var guia_in: Vector3 = (cm - pm_in).normalized()
			var cor_in: String = str(ROCHA_RECIFE[(k + i) % ROCHA_RECIFE.size()])
			face([a0, b0, b1, a1], variar(cor_in, 0.78 if k < 6 else 0.96), guia_in)

			var o_a0: Vector3 = out0[i] as Vector3
			var o_a1: Vector3 = out0[i + 1] as Vector3
			var o_b0: Vector3 = out1[i] as Vector3
			var o_b1: Vector3 = out1[i + 1] as Vector3
			var pm_out: Vector3 = (o_a0 + o_a1 + o_b0 + o_b1) * 0.25
			var guia_out: Vector3 = (pm_out - cm).normalized()
			var cor_out: String = str(ROCHA_TOPO[(k + i) % ROCHA_TOPO.size()]) if (i >= 2 and i <= 5) else cor_in
			face([o_a0, o_a1, o_b1, o_b0], variar(cor_out, 1.04), guia_out)

			# Bordas espessas da abertura da claraboia para nao parecer folha fina.
			if eh_claraboia and i == 2:
				var guia_c1: Vector3 = ((in0[4] as Vector3) - a1).normalized()
				face([a1, b1, o_b1, o_a1], variar(cor_in, 0.92), guia_c1)
			if eh_claraboia and i == 5:
				var guia_c2: Vector3 = ((in0[4] as Vector3) - a0).normalized()
				face([a0, o_a0, o_b0, b0], variar(cor_in, 0.92), guia_c2)

		# Paredes dianteira e traseira da claraboia.
		if k == 6:
			for i_c: int in [3, 4]:
				var t_a0: Vector3 = in0[i_c] as Vector3
				var t_a1: Vector3 = in0[i_c + 1] as Vector3
				var t_o0: Vector3 = out0[i_c] as Vector3
				var t_o1: Vector3 = out0[i_c + 1] as Vector3
				face([t_a0, t_a1, t_o1, t_o0], ROCHA_RECIFE[1], tangente_gruta(0.6))
		if k == 7:
			for i_c: int in [3, 4]:
				var t_b0: Vector3 = in1[i_c] as Vector3
				var t_b1: Vector3 = in1[i_c + 1] as Vector3
				var t_o0: Vector3 = out1[i_c] as Vector3
				var t_o1: Vector3 = out1[i_c + 1] as Vector3
				face([t_b0, t_o0, t_o1, t_b1], ROCHA_RECIFE[2], -tangente_gruta(0.8))

	# Fecha a espessura dos dois portais (entrada t=0 e saida t=1).
	var t_in: Vector3 = -tangente_gruta(0.0)
	var t_out: Vector3 = tangente_gruta(1.0)
	var r_in_0: Array = aneis_in[0]
	var r_out_0: Array = aneis_out[0]
	var r_in_f: Array = aneis_in[n_seg]
	var r_out_f: Array = aneis_out[n_seg]
	for i: int in range(n_arc):
		face([r_in_0[i], r_in_0[i + 1], r_out_0[i + 1], r_out_0[i]], ROCHA_RECIFE[i % ROCHA_RECIFE.size()], t_in)
		face([r_in_f[i], r_out_f[i], r_out_f[i + 1], r_in_f[i + 1]], ROCHA_RECIFE[(i + 2) % ROCHA_RECIFE.size()], t_out)
	camada = -1

func _livre_de_marcadores(pos_xz: Vector2, folga: float, marcas: Dictionary) -> bool:
	for k: String in marcas.keys():
		var mp: Vector3 = marcas[k] as Vector3
		if Vector2(mp.x, mp.z).distance_to(pos_xz) < folga:
			return false
	# Mantem livres tambem a entrada e saida da gruta e o corredor do arco.
	for t_g: float in [0.0, 0.25, 0.5, 0.75, 1.0]:
		var pg: Vector3 = ponto_gruta(t_g)
		if Vector2(pg.x, pg.z).distance_to(pos_xz) < folga + 2.8:
			return false
	if Vector2(NAUFRAGIO_POS.x, NAUFRAGIO_POS.z).distance_to(pos_xz) < folga + 6.5:
		return false
	return true

func _construir_pedras_recife(pai: Node3D) -> MeshInstance3D:
	var marcas: Dictionary = marcadores_mapa()

	# 1. Primeiras pedras com coral na Zona 1 (chegada), emoldurando o caminho para o arco.
	var pedras_fixas: Array = [
		# Chegada (em torno de -22, 16)
		[Vector2(-28.5, 16.5), 2.4, 2.0, 2.8, true],
		[Vector2(-25.5, 6.2), 2.1, 1.8, 2.5, true],
		[Vector2(-15.8, 10.2), 1.9, 1.6, 2.2, true],
		[Vector2(-17.8, 22.8), 2.5, 2.1, 3.1, true],
		[Vector2(-9.2, 16.5), 2.2, 1.9, 2.7, true],
		# Promontorios que escondem o Jardim de Corais atras da cortina de algas (entrada em 11,5, -9,2)
		[Vector2(4.0, -11.4), 3.6, 3.2, 7.2, true],
		[Vector2(19.2, -6.5), 3.5, 3.1, 6.8, true],
		[Vector2(2.2, -16.8), 3.2, 2.8, 6.2, true],
		# Terracos rochosos nas margens do Jardim de Corais
		[Vector2(14.5, -23.5), 3.0, 2.5, 4.2, true],
		[Vector2(25.2, -23.2), 3.2, 2.6, 4.8, true],
		[Vector2(28.5, -16.2), 3.1, 2.7, 5.2, true],
		[Vector2(25.2, -10.8), 2.4, 2.1, 3.4, true],
		# Afloramentos cenograficos no fundo sul-leste
		[Vector2(4.5, 17.5), 2.8, 2.4, 3.8, true],
		[Vector2(8.5, -1.8), 2.2, 1.9, 2.9, true],
		[Vector2(-1.5, -22.5), 2.9, 2.4, 4.0, true],
	]
	for pf: Array in pedras_fixas:
		var p2: Vector2 = pf[0] as Vector2
		var y_ch: float = relevo_recife(p2.x, p2.y)
		_rocha_recife(Vector3(p2.x, y_ch - 0.9, p2.y), float(pf[1]), float(pf[2]), float(pf[3]), 3, 7, bool(pf[4]))

	# 2. Pedras medias espalhadas respeitando com folga todos os marcadores e passagens.
	var colocadas: int = 0
	for _t: int in range(60):
		if colocadas >= 16:
			break
		var px: float = rng.randf_range(-33.0, 31.0)
		var pz: float = rng.randf_range(-25.0, 23.0)
		var rx: float = rng.randf_range(1.2, 2.1)
		if not _livre_de_marcadores(Vector2(px, pz), rx + 2.8, marcas):
			continue
		var yc: float = relevo_recife(px, pz)
		if yc > -7.8:
			continue
		colocadas += 1
		_rocha_recife(Vector3(px, yc - 0.65, pz), rx, rx * rng.randf_range(0.75, 1.15), rng.randf_range(1.6, 3.0), 2, 6, true)

	return juntar(pai, "PedrasRecife", 0.0, true)

static func _casco_naufragio(t: float, k: float) -> Vector3:
	# Veleiro antigo de 14 m ao longo de X (popa -7 m, proa +7 m).
	var u: float = t * 2.0 - 1.0
	var x: float = u * (6.15 + 0.88 * k) + 0.18 * k * k
	var z: float = (0.76 + 1.66 * sin(k * 1.48)) * (0.08 + 0.92 * pow(maxf(0.0, 1.0 - u * u), 0.56))
	var curva: float = (0.36 + 0.24 * k) * u * u + (0.28 * k if u > 0.0 else 0.0) * u * u
	var y: float = -1.10 + k * 3.55 + curva
	return Vector3(x, y, z)

func _construir_naufragio_casco(nauf_pivo: Node3D) -> MeshInstance3D:
	var n_seg: int = 20
	fibra = 13
	for lado: int in [-1, 1]:
		local(O, Basis.from_scale(Vector3(1.0, 1.0, float(lado))))
		for i: int in range(n_seg):
			var u: float = float(i) / float(n_seg)
			var w: float = float(i + 1) / float(n_seg)
			# Grande rombo aberto nos dois bordos para o peixe nadar por dentro do casco!
			var rombo_estibordo: bool = (lado == 1 and i >= 5 and i <= 13)
			var rombo_bombordo: bool = (lado == -1 and i >= 7 and i <= 14)
			var eh_rombo: bool = rombo_estibordo or rombo_bombordo

			for j: int in range(6):
				if eh_rombo and j >= 1:
					# Mantem uma tabua irregular partida na borda do rombo para silhueta dramatica.
					if not ((i == 5 or i == 13) and lado == 1 and j == 5) and not ((i == 7 or i == 14) and lado == -1 and j == 5):
						continue
				var k0: float = float(j) / 6.0
				var k1: float = float(j + 1) / 6.0
				var a: Vector3 = _casco_naufragio(u, k0)
				var b: Vector3 = _casco_naufragio(w, k0)
				var c: Vector3 = _casco_naufragio(w, k1)
				var d: Vector3 = _casco_naufragio(u, k1)
				var cor_t: String = TABUAS_NAUFRAGIO[j]
				face([a, b, c, d], cor_t, Z)
				var esp := -Z * 0.11
				face([a + esp, b + esp, c + esp, d + esp], ESC, -Z)

			# Amurada superior onde o casco nao esta partido.
			if not eh_rombo:
				tubo(_casco_naufragio(u, 1.0), _casco_naufragio(w, 1.0), 0.12, P, 6)

			# Cavernas estruturais expostas (evitando o centro do rombo para passagem ampla!).
			if i in [2, 4, 15, 17]:
				viga(_casco_naufragio(u, 0.12) - Z * 0.13, _casco_naufragio(u, 0.96) - Z * 0.13, 0.16, ESC, 0.14)
			elif eh_rombo and i % 2 == 0:
				# Pontas de cavernas partidas embaixo e em cima, deixando >3,2 m livres no meio.
				viga(_casco_naufragio(u, 0.08) - Z * 0.12, _casco_naufragio(u, 0.22) - Z * 0.12, 0.15, ESC, 0.13)
		volta()
	fibra = 2

	# Quilha macica, roda de proa e cadaste de popa.
	viga(_casco_naufragio(0.04, 0.0), _casco_naufragio(0.96, 0.0), 0.34, ESC, 0.34, 0.025)
	viga(_casco_naufragio(0.0, 0.04), _casco_naufragio(0.0, 1.0) + Y * 0.35, 0.28, P, 0.32, 0.025)
	viga(_casco_naufragio(1.0, 0.04), _casco_naufragio(1.0, 1.0) + Y * 0.32, 0.28, P, 0.32, 0.025)

	# Gurupes longo e partido projetando-se da proa (+X).
	tubo(Vector3(6.2, 2.35, 0.0), Vector3(10.1, 3.65, 0.0), 0.17, P, 8, 0.095)
	# Leme de madeira caido na popa (-X).
	caixa(Vector3(-7.05, 0.55, 0.0), Vector3(0.75, 2.15, 0.16), ESC, 0.02)

	# Fundo do porao (em y_local = -0,62) para o casco parecer solido por dentro.
	for j: int in range(8):
		var zc: float = -1.40 + (float(j) + 0.5) * 0.40
		var x_lim: float = 5.45 * sqrt(maxf(0.12, 1.0 - (zc / 1.85) * (zc / 1.85)))
		caixa(Vector3(0.0, -0.66, zc), Vector3(x_lim * 2.0, 0.14, 0.37), sorte(TABUAS_CONVES_N), 0.012)

	# Conves da popa (x = -6,4 .. -3,6) e da proa (x = +3,6 .. +6,3), deixando o porao central aberto!
	for sec: Array in [[-5.0, 2.8, 1.75], [4.95, 2.7, 1.65]]:
		var cx: float = float(sec[0])
		var comp_x: float = float(sec[1])
		var y_conv: float = float(sec[2])
		for j: int in range(7):
			var zc: float = -1.35 + (float(j) + 0.5) * 0.45
			caixa(Vector3(cx, y_conv, zc), Vector3(comp_x, 0.14, 0.41), sorte(TABUAS_CONVES_N), 0.014)

	# Espelho de popa com janelas do camarote do capitao.
	caixa(Vector3(-6.45, 2.35, 0.0), Vector3(0.24, 1.35, 2.45), P, 0.02)
	camada = 5
	for sj: float in [-0.72, 0.0, 0.72]:
		caixa(Vector3(-6.56, 2.42, sj), Vector3(0.10, 0.58, 0.46), FERRO, 0.01)
	camada = -1

	# Duas vigas altas do conves partidas sobre o porao (bem acima da passagem, em y = 2,25).
	viga(Vector3(-3.3, 2.15, -1.9), Vector3(-3.3, 2.15, 1.8), 0.18, ESC, 0.18)
	viga(Vector3(3.4, 2.10, -1.8), Vector3(3.4, 2.10, 1.7), 0.18, ESC, 0.18)

	# Toco do mastro principal partido no conves de proa.
	var base_m := Vector3(3.75, 1.68, 0.0)
	var topo_toco := Vector3(3.70, 4.45, 0.05)
	tubo(base_m, topo_toco, 0.24, P, 9, 0.21)
	camada = 5
	tubo(base_m, base_m + Y * 0.24, 0.31, FERRO, 9)
	camada = -1
	for s_i: int in range(4):
		var a: float = TAU * float(s_i) / 4.0 + 0.3
		var off := Vector3(cos(a) * 0.11, 0.0, sin(a) * 0.11)
		tubo(topo_toco + off - Y * 0.15, topo_toco + off * 0.6 + Y * rng.randf_range(0.30, 0.65), 0.06, MEL, 5, 0.018)

	return juntar(nauf_pivo, "NaufragioCasco", 0.0, true)

static func mastro_caido_extremos() -> Array:
	var t_n := transform_naufragio()
	var a_w: Vector3 = t_n * Vector3(3.65, 4.25, 0.25)
	var b_w := Vector3(14.8, relevo_recife(14.8, 13.6) + 0.25, 13.6)
	return [a_w, b_w]

static func verga_caida_extremos() -> Array:
	var ext: Array = mastro_caido_extremos()
	var ma: Vector3 = ext[0] as Vector3
	var mb: Vector3 = ext[1] as Vector3
	var no: Vector3 = ma.lerp(mb, 0.42)
	return [no + Vector3(-2.6, 0.55, -1.1), no + Vector3(2.8, -0.45, 1.2)]

func _construir_naufragio_mastro_e_acessorios(pai: Node3D, _nauf_pivo: Node3D) -> MeshInstance3D:
	var t_n := transform_naufragio()
	var ext_m: Array = mastro_caido_extremos()
	var ma: Vector3 = ext_m[0] as Vector3
	var mb: Vector3 = ext_m[1] as Vector3

	# Mastro caido do navio ate repousar na areia.
	tubo(ma, mb, 0.21, P, 9, 0.13)
	# Cesto de gavea quebrado preso ao mastro caido.
	var gavea: Vector3 = ma.lerp(mb, 0.62)
	local(gavea, Basis(Y, 0.55) * Basis(X, 0.78))
	caixa(O, Vector3(1.45, 0.14, 0.88), ESC, 0.018)
	for sx: float in [-0.62, 0.62]:
		caixa(Vector3(sx, 0.28, 0.0), Vector3(0.09, 0.45, 0.84), P, 0.01)
	volta()

	# Verga cruzada presa ao mastro tombado.
	var ext_v: Array = verga_caida_extremos()
	var va: Vector3 = ext_v[0] as Vector3
	var vb: Vector3 = ext_v[1] as Vector3
	tubo(va, vb, 0.11, P, 7, 0.085)

	# Cordas esticadas e caidas ligando mastro, verga, gurupes e popa (onde crescem algas!).
	camada = 6
	var p_gurupes: Vector3 = t_n * Vector3(9.4, 3.4, 0.0)
	var p_popa: Vector3 = t_n * Vector3(-5.8, 2.7, 0.9)
	var p_borda: Vector3 = t_n * Vector3(1.5, 2.0, -1.9)
	fio([ma, ma.lerp(p_gurupes, 0.5) - Y * 0.45, p_gurupes], 0.036, "9c8258", 5)
	fio([ma, ma.lerp(p_popa, 0.5) - Y * 0.75, p_popa], 0.034, "8f7751", 5)
	fio([va, va.lerp(p_borda, 0.5) - Y * 0.40, p_borda], 0.030, "9c8258", 5)
	fio([vb, vb.lerp(mb, 0.5) - Y * 0.30, mb + Vector3(0.4, 0.1, 0.4)], 0.030, "8f7751", 5)
	camada = -1

	# Ancora grande de ferro meio enterrada na areia junto a proa.
	var p_anc := Vector3(25.2, relevo_recife(25.2, 4.0) + 0.15, 4.0)
	local(p_anc, Basis(Y, 0.65) * Basis(Z, 0.85))
	camada = 5
	tubo(Vector3(0.0, -0.35, 0.0), Vector3(0.0, 2.25, 0.0), 0.11, FERRO, 7)
	tubo(Vector3(-0.78, 1.82, 0.0), Vector3(0.78, 1.82, 0.0), 0.09, ESC, 6)
	argola(Vector3(0.0, 2.42, 0.0), 0.24, 0.055, FERRO, 10)
	fio([Vector3(-0.92, 0.35, 0.0), Vector3(-0.52, -0.18, 0.0), Vector3(0.0, -0.35, 0.0), Vector3(0.52, -0.18, 0.0), Vector3(0.92, 0.35, 0.0)], 0.10, FERRO, 6)
	camada = -1
	volta()

	# Barris naufragados na areia ao lado do casco e junto a popa.
	var barris_pos: Array = [
		[Vector3(12.8, relevo_recife(12.8, 9.8) + 0.34, 9.8), 0.45, true],
		[Vector3(11.9, relevo_recife(11.9, 8.9) + 0.0, 8.9), -0.30, false],
		[Vector3(21.8, relevo_recife(21.8, 11.2) + 0.34, 11.2), 1.10, true],
	]
	for bp: Array in barris_pos:
		var pos_b: Vector3 = bp[0] as Vector3
		var ang_b: float = float(bp[1])
		if bool(bp[2]):
			local(pos_b, Basis(Y, ang_b) * Basis(Z, PI * 0.5))
			barril(Vector3(0.0, -0.47, 0.0), 0.98)
			volta()
		else:
			local(pos_b, ang_b)
			barril(Vector3(0.0, -0.05, 0.0), 1.02)
			volta()

	return juntar(pai, "NaufragioMastro", 0.0, true)

func _coral_cerebro(p: Vector3, r: float, cor_a: String, cor_b: String) -> void:
	# Cupula estriada de coral-cerebro com sulcos marcados.
	local(p, rng.randf() * TAU)
	camada = 1
	var segs: int = 10
	var aneis: int = 4
	var rings: Array = []
	for j: int in range(aneis + 1):
		var t: float = float(j) / float(aneis)
		var phi: float = t * PI * 0.48
		var rr: float = maxf(0.10, cos(phi) * r)
		var yy: float = -0.18 * r + sin(phi) * r * 0.86
		var ring: Array = []
		for i: int in range(segs):
			var a: float = TAU * float(i) / float(segs)
			var sulco: float = 1.0 + 0.08 * sin(a * 5.0 + t * 4.5)
			ring.append(Vector3(cos(a) * rr * sulco, yy, sin(a) * rr * sulco))
		rings.append(ring)
	for j: int in range(aneis):
		var a0: Array = rings[j]
		var a1: Array = rings[j + 1]
		for i: int in range(segs):
			var i2: int = (i + 1) % segs
			var ang_m: float = TAU * (float(i) + 0.5) / float(segs)
			var guia := Vector3(cos(ang_m), 0.55, sin(ang_m)).normalized()
			var c_f: String = cor_a if (i + j) % 2 == 0 else cor_b
			face([a0[i], a0[i2], a1[i2], a1[i]], c_f, guia)
	face(rings[aneis], cor_a, Y)
	camada = -1
	volta()

func _coral_tubos(p: Vector3, esc: float, cor_base: String) -> void:
	# Conjunto de tubos esponjosos e corais tubulares em leque vertical.
	local(p, rng.randf() * TAU)
	camada = 1
	var qtd: int = rng.randi_range(4, 6)
	for i: int in range(qtd):
		var a: float = TAU * float(i) / float(qtd) + rng.randf_range(-0.2, 0.2)
		var dist: float = rng.randf_range(0.08, 0.34) * esc
		var h: float = rng.randf_range(0.65, 1.55) * esc
		var r_b: float = rng.randf_range(0.11, 0.17) * esc
		var r_t: float = r_b * rng.randf_range(1.12, 1.38)
		var base_t := Vector3(cos(a) * dist, -0.18, sin(a) * dist)
		var incl := Vector3(cos(a) * rng.randf_range(0.08, 0.28), 1.0, sin(a) * rng.randf_range(0.08, 0.28)).normalized()
		local(base_t, eixo(incl))
		var tom: Color = variar(cor_base, rng.randf_range(0.84, 1.16))
		torno(O, [0.0, r_b * 0.85, h * 0.45, r_b * 1.08, h * 0.88, r_t, h, r_t * 0.88], tom, 7)
		# Garganta escura no topo do tubo para dar profundidade real.
		tubo(Y * (h - 0.01), Y * (h + 0.025), r_t * 0.62, "2a1d33", 7)
		volta()
	camada = -1
	volta()

func _coral_galhos(p: Vector3, esc: float, cor_base: String) -> void:
	# Coral ramificado tipo galhos/chifre-de-veado com pontas mais claras.
	local(p, rng.randf() * TAU)
	camada = 1
	var tom_b: Color = cor(cor_base)
	var tom_p: Color = tom_b.lerp(Color(1.0, 0.96, 0.88, tom_b.a), 0.38)
	var ramos: int = rng.randi_range(4, 5)
	for i: int in range(ramos):
		var a: float = TAU * float(i) / float(ramos) + rng.randf_range(-0.25, 0.25)
		var p0 := Vector3(cos(a) * 0.08 * esc, -0.18, sin(a) * 0.08 * esc)
		var p1 := Vector3(cos(a) * 0.42 * esc, rng.randf_range(0.55, 0.95) * esc, sin(a) * 0.42 * esc)
		tubo(p0, p1, 0.095 * esc, tom_b, 6, 0.068 * esc)
		for f_i: int in [-1, 1]:
			var af: float = a + float(f_i) * rng.randf_range(0.45, 0.78)
			var p2: Vector3 = p1 + Vector3(cos(af) * 0.48 * esc, rng.randf_range(0.42, 0.78) * esc, sin(af) * 0.48 * esc)
			tubo(p1, p2, 0.064 * esc, tom_p, 5, 0.036 * esc)
			bola(p2, Vector3.ONE * (0.045 * esc), tom_p, 5)
	camada = -1
	volta()

func _coral_mesa(p: Vector3, r: float, cor_c: String) -> void:
	# Coral prato / mesa em patamares esculpidos.
	local(p, rng.randf() * TAU)
	camada = 1
	var h: float = r * 0.58
	torno(O, [-0.18, r * 0.32, h * 0.55, r * 0.24, h * 0.85, r * 0.96, h, r * 0.88], cor_c, 9)
	torno(Vector3(r * 0.26, h * 0.32, r * 0.18), [0.0, r * 0.22, h * 0.38, r * 0.62, h * 0.48, r * 0.56], variar(cor_c, 1.12), 8)
	camada = -1
	volta()

func _construir_corais(pai: Node3D) -> MeshInstance3D:
	# 1. Pedestais de coral sob perolas abertas baixas (para nenhuma perola parecer perdida no vazio).
	var marcas: Dictionary = marcadores_mapa()
	for idx_p: int in [0, 1, 5, 7, 8, 9]:
		var mp: Vector3 = marcas["perola%d" % idx_p] as Vector3
		var yc: float = relevo_recife(mp.x, mp.z)
		_coral_mesa(Vector3(mp.x, yc, mp.z), 0.72, CORAIS_MESA[idx_p % CORAIS_MESA.size()])

	# 2. Zona 1 Chegada: primeiras pedras com corais alegres.
	var cheg_corais: Array = [
		Vector2(-28.0, 15.6), Vector2(-25.2, 7.2), Vector2(-16.0, 11.2),
		Vector2(-18.2, 21.8), Vector2(-10.2, 16.2), Vector2(-24.0, 18.8),
		Vector2(-20.5, 11.5), Vector2(-15.5, 18.0),
	]
	for i: int in range(cheg_corais.size()):
		var c2: Vector2 = cheg_corais[i] as Vector2
		var p3 := Vector3(c2.x, relevo_recife(c2.x, c2.y), c2.y)
		if i % 3 == 0:
			_coral_cerebro(p3, rng.randf_range(0.55, 0.85), CORAIS_CEREBRO[i % CORAIS_CEREBRO.size()], "9e7b47")
		elif i % 3 == 1:
			_coral_tubos(p3, rng.randf_range(0.85, 1.15), CORAIS_TUBOS[i % CORAIS_TUBOS.size()])
		else:
			_coral_galhos(p3, rng.randf_range(0.95, 1.25), CORAIS_GALHOS[i % CORAIS_GALHOS.size()])

	# 3. Zona 2 Arco & Gruta: corais agarrados aos pilares do arco e portais da gruta.
	var arco_c: Array = [
		Vector2(-9.5, 1.5), Vector2(-7.8, 0.2), Vector2(1.2, 6.2), Vector2(2.6, 5.2),
		Vector2(-13.0, -5.2), Vector2(-18.2, -5.8), Vector2(-11.2, -16.8), Vector2(-16.2, -19.2),
	]
	for i: int in range(arco_c.size()):
		var c2: Vector2 = arco_c[i] as Vector2
		var p3 := Vector3(c2.x, relevo_recife(c2.x, c2.y), c2.y)
		if i % 2 == 0:
			_coral_mesa(p3, rng.randf_range(0.75, 1.15), CORAIS_MESA[i % CORAIS_MESA.size()])
		else:
			_coral_tubos(p3, rng.randf_range(0.9, 1.25), CORAIS_TUBOS[(i + 1) % CORAIS_TUBOS.size()])

	# 4. Zona 3 Naufragio: corais a colonizar o entorno do casco.
	var nauf_c: Array = [
		Vector2(14.0, 2.2), Vector2(22.5, 9.8), Vector2(23.5, 2.5),
		Vector2(13.8, 12.2), Vector2(18.5, 13.5), Vector2(26.0, 6.8),
	]
	for i: int in range(nauf_c.size()):
		var c2: Vector2 = nauf_c[i] as Vector2
		var p3 := Vector3(c2.x, relevo_recife(c2.x, c2.y), c2.y)
		if i % 2 == 0:
			_coral_cerebro(p3, rng.randf_range(0.55, 0.85), CORAIS_CEREBRO[(i + 2) % CORAIS_CEREBRO.size()], "7c6c46")
		else:
			_coral_galhos(p3, rng.randf_range(0.85, 1.15), CORAIS_GALHOS[(i + 3) % CORAIS_GALHOS.size()])

	# 5. Zona 4 JARDIM DE CORAIS (o sitio mais colorido do recife!):
	#    Grande variedade de cerebros, tubos, galhos e mesas em profusao de cores!
	var jardim_pontos: Array = [
		Vector2(15.2, -14.2), Vector2(17.5, -13.5), Vector2(20.5, -13.2), Vector2(23.2, -14.0),
		Vector2(25.2, -15.5), Vector2(26.4, -18.0), Vector2(25.0, -20.5), Vector2(22.6, -21.8),
		Vector2(19.6, -22.2), Vector2(16.8, -21.6), Vector2(14.6, -19.8), Vector2(14.0, -17.0),
		Vector2(17.2, -16.2), Vector2(19.4, -15.6), Vector2(22.2, -16.4), Vector2(23.5, -18.6),
		Vector2(18.2, -19.4), Vector2(16.2, -18.2), Vector2(20.8, -20.5), Vector2(15.4, -21.2),
		Vector2(24.8, -12.6), Vector2(26.8, -14.2), Vector2(12.2, -17.8), Vector2(13.4, -12.8),
		Vector2(18.0, -11.6), Vector2(22.0, -11.8), Vector2(27.2, -19.6), Vector2(21.4, -23.4),
	]
	for i: int in range(jardim_pontos.size()):
		var c2: Vector2 = jardim_pontos[i] as Vector2
		var p3 := Vector3(c2.x, relevo_recife(c2.x, c2.y), c2.y)
		var tipo_c: int = i % 4
		if tipo_c == 0:
			_coral_galhos(p3, rng.randf_range(1.10, 1.65), CORAIS_GALHOS[i % CORAIS_GALHOS.size()])
		elif tipo_c == 1:
			_coral_tubos(p3, rng.randf_range(1.05, 1.55), CORAIS_TUBOS[i % CORAIS_TUBOS.size()])
		elif tipo_c == 2:
			_coral_cerebro(p3, rng.randf_range(0.65, 1.10), CORAIS_CEREBRO[i % CORAIS_CEREBRO.size()], "8f6a49")
		else:
			_coral_mesa(p3, rng.randf_range(0.85, 1.35), CORAIS_MESA[i % CORAIS_MESA.size()])

	# Torre de coral alta sob perola11 (em 24,8, -13,6) para fazer olhar para cima!
	var y11: float = relevo_recife(24.8, -13.6)
	_coral_tubos(Vector3(24.8, y11, -13.6), 1.95, "e0569a")
	_coral_galhos(Vector3(24.8, y11 + 1.5, -13.6), 1.45, "ff7a3d")

	return juntar(pai, "Corais", 0.0, true)

func _add_fita(st: SurfaceTool, base: Vector3, dir_topo: Vector3, alt: float, larg: float, segs: int, cor_b: Color, cor_t: Color, curva: float) -> void:
	segs *= 3
	var dir_n: Vector3 = dir_topo.normalized()
	var lat: Vector3 = dir_n.cross(Vector3.UP).rotated(dir_n, base.x * 7.3 + base.z * 3.1)
	if lat.length_squared() < 0.01:
		lat = Vector3.RIGHT.rotated(Vector3.UP, base.x * 7.3 + base.z * 3.1)
	else:
		lat = lat.normalized()
	var frente: Vector3 = lat.cross(dir_n).normalized()

	var esq_pts: Array[Vector3] = []
	var dir_pts: Array[Vector3] = []
	var pesos: Array[float] = []
	for s: int in range(segs + 1):
		var f: float = float(s) / float(segs)
		var w_l: float = larg * (0.06 + 0.94 * pow(sin(PI * (0.10 + 0.90 * f)), 0.7)) * (0.92 + 0.10 * sin(f * alt * 7.0 + base.x * 5.0))
		var desloc_c: Vector3 = frente * (sin(f * PI) * curva) + lat * (sin(f * PI * 2.0) * curva * 0.35)
		var cen: Vector3 = base + dir_n * (alt * f) + desloc_c
		esq_pts.append(cen - lat * w_l)
		dir_pts.append(cen + lat * w_l)
		pesos.append(f * f)

	for s: int in range(segs):
		var f0: float = float(s) / float(segs)
		var f1: float = float(s + 1) / float(segs)
		var c0: Color = cor_b.lerp(cor_t, f0); c0.a = pesos[s]
		var c1: Color = cor_b.lerp(cor_t, f1); c1.a = pesos[s + 1]
		var n0: Vector3 = frente
		var ne: Vector3 = (n0 - lat * 0.75).normalized()
		var nd: Vector3 = (n0 + lat * 0.75).normalized()
		_tri(st, esq_pts[s], dir_pts[s], esq_pts[s + 1], n0, ne, nd, ne, c0, c0, c1,
			Vector2(0.0, f0), Vector2(1.0, f0), Vector2(0.0, f1))
		_tri(st, dir_pts[s], dir_pts[s + 1], esq_pts[s + 1], n0, nd, nd, ne, c0, c1, c1,
			Vector2(1.0, f0), Vector2(1.0, f1), Vector2(0.0, f1))

func _add_leque_coral(st: SurfaceTool, base: Vector3, ang_y: float, alt: float, larg: float, cor_b: Color, cor_t: Color) -> void:
	# Leque gorgonia (ramo central + 5 ramos radiantes com laminas finas rendilhadas).
	var bas := Basis(Vector3.UP, ang_y)
	var ramos: int = 7
	for i: int in range(ramos):
		var u: float = (float(i) / float(ramos - 1)) * 2.0 - 1.0
		var ang_r: float = u * 0.92
		var dir_loc := Vector3(sin(ang_r) * 0.85, cos(ang_r), sin(u * 3.0) * 0.12).normalized()
		var comp: float = alt * (1.0 - 0.28 * u * u)
		_add_fita(st, base, bas * dir_loc, comp, larg * 0.14, 3, cor_b, cor_t, 0.12 * u)

func _construir_algas_e_leques(pai: Node3D) -> MeshInstance3D:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)

	var capim_esc := Color("1f5434").srgb_to_linear()
	var capim_sol := Color("6f9a3a").srgb_to_linear()
	var alga_esc := Color("224c2e").srgb_to_linear()
	var alga_ouro := Color("8c8a35").srgb_to_linear()
	var alga_nauf := Color("2e5938").srgb_to_linear()
	var alga_nauf_p := Color("6a8f3e").srgb_to_linear()

	# 1. Capim-marinho na Zona 1 (chegada) e clareiras arenosas.
	for _i: int in range(125):
		var gx: float = rng.randf_range(-30.0, -8.0)
		var gz: float = rng.randf_range(8.5, 23.0)
		var gy: float = relevo_recife(gx, gz)
		if gy > -8.6:
			continue
		var base := Vector3(gx, gy - 0.08, gz)
		var laminas: int = rng.randi_range(3, 4)
		for l_i: int in range(laminas):
			var a: float = float(l_i) * 1.9 + rng.randf()
			var dir := Vector3(cos(a) * 0.25, 1.0, sin(a) * 0.25).normalized()
			_add_fita(st, base + Vector3(cos(a), 0.0, sin(a)) * 0.12, dir,
				rng.randf_range(0.75, 1.45), rng.randf_range(0.08, 0.13), 3,
				capim_esc, capim_sol, rng.randf_range(0.10, 0.24))

	# 2. CORTINA DE ALGAS escondendo o Jardim de Corais (vao entre 7,4,-10,3 e 15,6,-8,1).
	var p_esq := Vector3(6.8, 0.0, -10.5)
	var p_dir := Vector3(16.2, 0.0, -8.0)
	var n_cortina: int = 120
	for i: int in range(n_cortina):
		var u: float = float(i) / float(n_cortina - 1)
		var p_lin: Vector3 = p_esq.lerp(p_dir, u)
		var prof_z: float = rng.randf_range(-1.35, 1.35)
		var px: float = p_lin.x + rng.randf_range(-0.22, 0.22)
		var pz: float = p_lin.z + prof_z
		var py: float = relevo_recife(px, pz)
		var alt_kelp: float = rng.randf_range(4.2, 8.8)
		var dir_k := Vector3(rng.randf_range(-0.12, 0.16), 1.0, rng.randf_range(-0.12, 0.12)).normalized()
		var c_base: Color = alga_esc.lerp(capim_esc, rng.randf() * 0.4)
		var c_ponta: Color = alga_ouro.lerp(capim_sol, rng.randf() * 0.45)
		_add_fita(st, Vector3(px, py - 0.15, pz), dir_k, alt_kelp, rng.randf_range(0.11, 0.24), 6, c_base, c_ponta, rng.randf_range(0.28, 0.55))

	# 3. Algas penduradas nas cordas e verga do naufragio!
	var t_n := transform_naufragio()
	var ext_m: Array = mastro_caido_extremos()
	var ext_v: Array = verga_caida_extremos()
	var ma: Vector3 = ext_m[0] as Vector3
	var mb: Vector3 = ext_m[1] as Vector3
	var va: Vector3 = ext_v[0] as Vector3
	var vb: Vector3 = ext_v[1] as Vector3
	var p_gurupes: Vector3 = t_n * Vector3(9.4, 3.4, 0.0)
	var p_popa: Vector3 = t_n * Vector3(-5.8, 2.7, 0.9)

	var linhas_algas: Array = [
		[ma, p_gurupes, 8],
		[ma, p_popa, 8],
		[va, vb, 9],
		[ma, mb, 9],
	]
	for ln: Array in linhas_algas:
		var a_l: Vector3 = ln[0] as Vector3
		var b_l: Vector3 = ln[1] as Vector3
		var qtd_l: int = int(ln[2])
		for k: int in range(qtd_l):
			var u: float = (float(k) + 0.5) / float(qtd_l)
			var p_anc: Vector3 = a_l.lerp(b_l, u) - Vector3(0.0, 0.12 * sin(u * PI), 0.0)
			# Fitas pendentes descendo da corda e balancando na corrente.
			_add_fita(st, p_anc, Vector3(0.18, -1.0, -0.10), rng.randf_range(0.9, 1.9), rng.randf_range(0.14, 0.24), 3,
				alga_nauf, alga_nauf_p, rng.randf_range(0.15, 0.30))

	# 4. Leques de coral (gorgonias coloridas) no Jardim de Corais e pilares do arco.
	var leques_cores: Array = [
		[Color("b82068").srgb_to_linear(), Color("ff6cb2").srgb_to_linear()],
		[Color("c43e1d").srgb_to_linear(), Color("ff9a42").srgb_to_linear()],
		[Color("b57b1b").srgb_to_linear(), Color("ffdf5c").srgb_to_linear()],
		[Color("6a2ea8").srgb_to_linear(), Color("d178ff").srgb_to_linear()],
	]
	var leques_pos: Array = [
		# Jardim de Corais
		Vector2(15.6, -15.5), Vector2(17.8, -14.8), Vector2(21.4, -14.6), Vector2(24.0, -16.8),
		Vector2(22.8, -20.2), Vector2(18.8, -21.0), Vector2(15.2, -18.8), Vector2(20.0, -17.2),
		Vector2(25.6, -18.8), Vector2(16.4, -20.6), Vector2(23.6, -13.2), Vector2(13.8, -16.2),
		# Arco e Chegada
		Vector2(-8.6, 0.8), Vector2(1.6, 5.8), Vector2(-24.8, 7.6), Vector2(-15.2, 10.6),
	]
	for i: int in range(leques_pos.size()):
		var p2: Vector2 = leques_pos[i] as Vector2
		var p3 := Vector3(p2.x, relevo_recife(p2.x, p2.y) - 0.05, p2.y)
		var par_c: Array = leques_cores[i % leques_cores.size()]
		_add_leque_coral(st, p3, rng.randf() * TAU, rng.randf_range(1.25, 2.05), rng.randf_range(0.95, 1.45),
			par_c[0] as Color, par_c[1] as Color)

	var mat_alg := ShaderMaterial.new()
	mat_alg.shader = ShaderAlgas
	mat_alg.set_shader_parameter("velocidade", 1.55)
	mat_alg.set_shader_parameter("amplitude", 0.28)
	var m := MeshInstance3D.new()
	m.name = "AlgasECapim"
	m.mesh = st.commit()
	m.material_override = mat_alg
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	pai.add_child(m)
	return m

func _add_anemona(st: SurfaceTool, p: Vector3, esc: float, cor_base: Color, cor_ponta: Color) -> void:
	# Coroa densa de tentaculos flexiveis irradiando de um bulbo carnudo.
	var n_tent: int = 14
	for i: int in range(n_tent):
		var a: float = TAU * float(i) / float(n_tent) + rng.randf_range(-0.15, 0.15)
		var anel_ext: float = 0.55 if i % 2 == 0 else 0.26
		var raiz: Vector3 = p + Vector3(cos(a) * 0.24 * anel_ext * esc, -0.05, sin(a) * 0.24 * anel_ext * esc)
		var incl: float = (0.52 if i % 2 == 0 else 0.22) + rng.randf_range(-0.08, 0.08)
		var dir := Vector3(cos(a) * incl, 1.0, sin(a) * incl).normalized()
		_add_fita(st, raiz, dir, rng.randf_range(0.62, 1.08) * esc, 0.095 * esc, 3,
			cor_base, cor_ponta, rng.randf_range(0.10, 0.20) * esc)

func _construir_anemonas(pai: Node3D) -> MeshInstance3D:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)

	var pares_anem: Array = [
		[Color("c42975").srgb_to_linear(), Color("66f5ff").srgb_to_linear()],
		[Color("e8542a").srgb_to_linear(), Color("fff09e").srgb_to_linear()],
		[Color("7a32bf").srgb_to_linear(), Color("ff80df").srgb_to_linear()],
		[Color("1d9e8c").srgb_to_linear(), Color("f5fa78").srgb_to_linear()],
	]

	var pos_anem: Array = [
		# Profusao de anemonas no Jardim de Corais
		Vector2(16.2, -14.8), Vector2(18.6, -14.2), Vector2(21.8, -14.0), Vector2(24.2, -15.4),
		Vector2(25.0, -17.6), Vector2(23.8, -19.8), Vector2(21.0, -21.0), Vector2(18.0, -20.6),
		Vector2(15.6, -19.2), Vector2(14.8, -16.6), Vector2(17.8, -17.2), Vector2(20.4, -16.4),
		Vector2(22.4, -17.8), Vector2(19.6, -18.8), Vector2(16.8, -18.8), Vector2(23.0, -21.4),
		Vector2(19.0, -12.8), Vector2(24.8, -14.2),
		# Alguns apontamentos de cor na chegada e no arco
		Vector2(-26.0, 11.2), Vector2(-19.5, 19.2), Vector2(-9.0, 3.6), Vector2(0.8, 5.0),
	]
	for i: int in range(pos_anem.size()):
		var p2: Vector2 = pos_anem[i] as Vector2
		var p3 := Vector3(p2.x, relevo_recife(p2.x, p2.y), p2.y)
		var par: Array = pares_anem[i % pares_anem.size()]
		_add_anemona(st, p3, rng.randf_range(0.85, 1.35), par[0] as Color, par[1] as Color)

	var mat_an := ShaderMaterial.new()
	mat_an.shader = ShaderAlgas
	mat_an.set_shader_parameter("velocidade", 2.35)
	mat_an.set_shader_parameter("amplitude", 0.22)
	var m := MeshInstance3D.new()
	m.name = "Anemonas"
	m.mesh = st.commit()
	m.material_override = mat_an
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	pai.add_child(m)
	return m

func _construir_superficie_agua(pai: Node3D) -> MeshInstance3D:
	# Superficie em y = 0 voltada para baixo (-Y), visivel debaixo de agua e livre de cima.
	var nx: int = 38
	var nz: int = 30
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var cols: int = nx + 1
	var pts: Array[Vector3] = []
	for j: int in range(nz + 1):
		var vz: float = lerpf(-37.0, 37.0, float(j) / float(nz))
		for i: int in range(nx + 1):
			var vx: float = lerpf(-47.0, 47.0, float(i) / float(nx))
			pts.append(Vector3(vx, 0.0, vz))
	for j: int in range(nz):
		for i: int in range(nx):
			var k: int = j * cols + i
			_tri(st, pts[k], pts[k + 1], pts[k + cols], -Y, -Y, -Y, -Y,
				Color.WHITE, Color.WHITE, Color.WHITE,
				Vector2.ZERO, Vector2.ZERO, Vector2.ZERO)
			_tri(st, pts[k + 1], pts[k + cols + 1], pts[k + cols], -Y, -Y, -Y, -Y,
				Color.WHITE, Color.WHITE, Color.WHITE,
				Vector2.ZERO, Vector2.ZERO, Vector2.ZERO)

	var mat_sup := ShaderMaterial.new()
	mat_sup.shader = ShaderSuperficie
	var m := MeshInstance3D.new()
	m.name = "SuperficieAgua"
	m.mesh = st.commit()
	m.material_override = mat_sup
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	pai.add_child(m)
	return m

func _construir_raios_luz(pai: Node3D) -> MeshInstance3D:
	# 7 raios de luz volumetricos suaves (<= 8), em cones abertos de 8 lados sem aresta dura.
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)

	var g_claraboia: Vector3 = ponto_gruta(0.74)
	var raios_def: Array = [
		# [ponto_topo (y=-0.3), raio_topo, raio_fundo, comprimento, cor_tint]
		[Vector3(-21.5, -0.3, 15.5), 1.6, 3.8, 10.5, Color("fff6db")],       # Chegada 1
		[Vector3(-13.8, -0.3, 13.8), 1.4, 3.2, 10.8, Color("e6fffb")],       # Subida / Chegada 2
		[Vector3(-3.8, -0.3, 3.5), 1.8, 4.2, 11.8, Color("dffcf8")],         # Arco
		[Vector3(g_claraboia.x, -0.3, g_claraboia.z), 1.1, 2.5, 11.2, Color("b8fbff")], # Claraboia da gruta!
		[Vector3(17.2, -0.3, 6.2), 1.7, 3.9, 12.6, Color("d8faf4")],         # Naufragio
		[Vector3(18.5, -0.3, -17.0), 1.8, 4.2, 11.0, Color("fff3d4")],       # Jardim 1
		[Vector3(22.2, -0.3, -18.5), 1.4, 3.4, 10.6, Color("ffe8c9")],       # Jardim 2
	]

	var dir_luz := Vector3(0.22, -1.0, -0.15).normalized()
	var lat1: Vector3 = dir_luz.cross(Vector3.FORWARD).normalized()
	var lat2: Vector3 = dir_luz.cross(lat1).normalized()
	var lados: int = 8

	for rd: Array in raios_def:
		var topo: Vector3 = rd[0] as Vector3
		var r0: float = float(rd[1])
		var r1: float = float(rd[2])
		var comp: float = float(rd[3])
		var tint: Color = (rd[4] as Color).srgb_to_linear()
		var fundo: Vector3 = topo + dir_luz * comp
		for i: int in range(lados):
			var a0: float = TAU * float(i) / float(lados)
			var a1: float = TAU * float(i + 1) / float(lados)
			var d0: Vector3 = lat1 * cos(a0) + lat2 * sin(a0)
			var d1: Vector3 = lat1 * cos(a1) + lat2 * sin(a1)
			var u0: float = float(i) / float(lados)
			var u1: float = float(i + 1) / float(lados)
			var p00: Vector3 = topo + d0 * r0
			var p10: Vector3 = topo + d1 * r0
			var p01: Vector3 = fundo + d0 * r1
			var p11: Vector3 = fundo + d1 * r1
			var nm: Vector3 = (d0 + d1).normalized()
			_tri(st, p00, p10, p01, nm, d0, d1, d0, tint, tint, tint, Vector2(u0, 0.0), Vector2(u1, 0.0), Vector2(u0, 1.0))
			_tri(st, p10, p11, p01, nm, d1, d1, d0, tint, tint, tint, Vector2(u1, 0.0), Vector2(u1, 1.0), Vector2(u0, 1.0))

	var mat_r := ShaderMaterial.new()
	mat_r.shader = ShaderRaios
	var m := MeshInstance3D.new()
	m.name = "RaiosLuz"
	m.mesh = st.commit()
	m.material_override = mat_r
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	pai.add_child(m)
	return m

func _construir_bolhas_correntes(pai: Node3D) -> MultiMesh:
	# Malha leve de risco de bolha alongado (capsula octogonal) para as duas correntes.
	var o: Object = preload("res://mundo/vila/oficina.gd").new()
	o.torno(O, [-0.2, 0.004, -0.08, 0.011, 0.08, 0.011, 0.2, 0.004], "dcfbff", 6)
	var mat_b := StandardMaterial3D.new()
	mat_b.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat_b.albedo_color = Color(0.84, 0.98, 1.0, 0.52)
	mat_b.roughness = 0.08
	mat_b.emission_enabled = true
	mat_b.emission = Color("8ef4ff")
	mat_b.emission_energy_multiplier = 0.72
	o.mat = mat_b

	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = o.malha()
	mm.instance_count = 136

	var mmi := MultiMeshInstance3D.new()
	mmi.name = "CorrentesBolhas"
	mmi.multimesh = mm
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	pai.add_child(mmi)
	return mm
