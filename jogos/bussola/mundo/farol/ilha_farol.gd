class_name IlhaFarol
extends Node3D
## Ilhota rochosa com farol antigo, atracadouro, caminho em degraus, casinha e feixe rotativo.

const OBRA := preload("obra_farol.gd")
const SHADER_FEIXE := preload("feixe.gdshader")

const PERIODO_FEIXE := 9.0
const INCLINACAO_FEIXE := -0.087  # ~ -5 graus para varrer o mar ao redor

@export var longe: bool = false

var _luz_acesa: bool = true
@export var luz_acesa: bool:
	get:
		return _luz_acesa
	set(valor):
		_luz_acesa = valor
		_atualizar_estado_luz()

var feixe_pivo: Node3D = null
var _feixe_interno: MeshInstance3D = null
var _feixe_externo: MeshInstance3D = null
var _optica_malha: MeshInstance3D = null
var _vidro_malha: MeshInstance3D = null
var _spot_luz: SpotLight3D = null
var _halo: MeshInstance3D = null
var _omni_lanterna: OmniLight3D = null
var _angulo_feixe: float = 0.0

func _ready() -> void:
	var porta_corpo := _criar_corpo_porta()
	var obra := OBRA.new()
	var refs: Dictionary = obra.montar(self, porta_corpo, longe)
	if refs.has("vidro"):
		_vidro_malha = refs["vidro"] as MeshInstance3D
	_criar_marcadores()
	_criar_luz_e_feixe()
	_criar_colisoes()
	_atualizar_estado_luz()

func _process(delta: float) -> void:
	if feixe_pivo == null:
		return
	if _luz_acesa:
		_angulo_feixe = fmod(_angulo_feixe + delta * (TAU / PERIODO_FEIXE), TAU)
		feixe_pivo.rotation.y = _angulo_feixe
	var vista: Camera3D = get_viewport().get_camera_3d()
	if _halo != null and vista != null:
		_halo.set_instance_shader_parameter(&"pulso", brilho_para(vista.global_position))

func definir_angulo_feixe(rad: float) -> void:
	_angulo_feixe = fposmod(rad, TAU)
	if feixe_pivo != null:
		feixe_pivo.rotation.y = _angulo_feixe

func brilho_para(pos: Vector3) -> float:
	if not _luz_acesa or feixe_pivo == null:
		return 0.0
	var origem_luz: Vector3 = feixe_pivo.global_position
	var delta: Vector3 = pos - origem_luz
	var dist_sq: float = delta.length_squared()
	if dist_sq < 1e-4:
		return 1.0
	var dir_h := Vector2(delta.x, delta.z)
	var dist_h: float = dir_h.length()
	if dist_h < 1e-4:
		return 0.0
	var frente_3d: Vector3 = -feixe_pivo.global_basis.z
	var feixe_h := Vector2(frente_3d.x, frente_3d.z)
	if feixe_h.length_squared() < 1e-6:
		return 0.0
	var alin_h: float = feixe_h.normalized().dot(dir_h / dist_h)
	var cone_h: float = smoothstep(0.76, 0.998, alin_h)
	var elev: float = absf(atan2(delta.y, dist_h) - INCLINACAO_FEIXE)
	var cone_v: float = 1.0 - smoothstep(0.36, 0.96, elev)
	return clampf(cone_h * cone_v, 0.0, 1.0)

func _atualizar_estado_luz() -> void:
	if _feixe_interno != null:
		_feixe_interno.visible = _luz_acesa
	if _feixe_externo != null:
		_feixe_externo.visible = _luz_acesa
	if _spot_luz != null:
		_spot_luz.visible = _luz_acesa
	if _halo != null:
		_halo.visible = _luz_acesa
	if _omni_lanterna != null:
		_omni_lanterna.visible = _luz_acesa
	if _optica_malha != null and _optica_malha.material_override is StandardMaterial3D:
		var m_opt := _optica_malha.material_override as StandardMaterial3D
		m_opt.emission_enabled = _luz_acesa
		m_opt.emission_energy_multiplier = 4.2 if _luz_acesa else 0.0
	if _vidro_malha != null and _vidro_malha.material_override is StandardMaterial3D:
		var m_vid := _vidro_malha.material_override as StandardMaterial3D
		m_vid.emission_enabled = _luz_acesa
		m_vid.emission_energy_multiplier = (0.70 if not longe else 1.0) if _luz_acesa else 0.0

func _criar_marcadores() -> void:
	var mapa_marcas: Dictionary = {
		"atracar": Vector3(OBRA.ATRACADOURO_X, OBRA.ATRACADOURO_Y, 14.6),
		"praia": Vector3(OBRA.PRAIA_XZ.x, OBRA.relevo_ilha(OBRA.PRAIA_XZ.x, OBRA.PRAIA_XZ.y), OBRA.PRAIA_XZ.y),
		"porta": Vector3(OBRA.TORRE_POS.x, OBRA.TORRE_POS.y + 1.0, OBRA.TORRE_POS.z + 3.85),
		"topo": Vector3(OBRA.TORRE_POS.x, OBRA.TORRE_POS.y + OBRA.TORRE_ALT_VARANDA, OBRA.TORRE_POS.z),
		"centro": Vector3(0.0, OBRA.relevo_ilha(0.0, 0.0), 0.0),
	}
	for nome: String in mapa_marcas:
		var m := Marker3D.new()
		m.name = nome
		m.position = mapa_marcas[nome] as Vector3
		add_child(m)

func _criar_luz_e_feixe() -> void:
	feixe_pivo = Node3D.new()
	feixe_pivo.name = "FeixePivo"
	feixe_pivo.position = OBRA.TORRE_POS + Vector3(0.0, OBRA.TORRE_ALT_LANTERNA, 0.0)
	feixe_pivo.rotation.y = _angulo_feixe
	add_child(feixe_pivo)

	# Nucleo luminoso / lente de Fresnel dentro da lanterna.
	if not longe:
		_optica_malha = MeshInstance3D.new()
		_optica_malha.name = "OpticaFarol"
		_optica_malha.mesh = _criar_optica_malha()
		var mat_opt := StandardMaterial3D.new()
		mat_opt.albedo_color = Color("f2ca77")
		mat_opt.roughness = 0.25
		mat_opt.metallic = 0.45
		mat_opt.emission_enabled = true
		mat_opt.emission = Color("ffda85")
		mat_opt.emission_energy_multiplier = 4.2
		_optica_malha.material_override = mat_opt
		_optica_malha.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		feixe_pivo.add_child(_optica_malha)

	# Dois cones de malha com shader aditivo suave (nucleo + halo externo, inclinados para o mar).
	var segs_r: int = 10 if longe else 26
	var segs_c: int = 2 if longe else 9

	var mat_interno := ShaderMaterial.new()
	mat_interno.shader = SHADER_FEIXE
	mat_interno.set_shader_parameter("cor_feixe", Color("ffe39c"))
	mat_interno.set_shader_parameter("intensidade", 0.38)
	mat_interno.set_shader_parameter("suavidade_borda", 2.7)
	mat_interno.set_shader_parameter("decaimento_dist", 1.55)

	_feixe_interno = MeshInstance3D.new()
	_feixe_interno.name = "FeixeInterno"
	_feixe_interno.mesh = _criar_cone_feixe(0.38, 8.4, 130.0, segs_r, segs_c)
	_feixe_interno.material_override = mat_interno
	_feixe_interno.rotation.x = INCLINACAO_FEIXE
	_feixe_interno.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	feixe_pivo.add_child(_feixe_interno)

	var mat_externo := ShaderMaterial.new()
	mat_externo.shader = SHADER_FEIXE
	mat_externo.set_shader_parameter("cor_feixe", Color("ffd47a"))
	mat_externo.set_shader_parameter("intensidade", 0.17)
	mat_externo.set_shader_parameter("suavidade_borda", 3.3)
	mat_externo.set_shader_parameter("decaimento_dist", 1.75)

	_feixe_externo = MeshInstance3D.new()
	_feixe_externo.name = "FeixeExterno"
	_feixe_externo.mesh = _criar_cone_feixe(0.56, 17.0, 150.0, segs_r, segs_c)
	_feixe_externo.material_override = mat_externo
	_feixe_externo.rotation.x = INCLINACAO_FEIXE
	_feixe_externo.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	feixe_pivo.add_child(_feixe_externo)

	# SpotLight3D sem sombra alinhado com o feixe.
	_spot_luz = SpotLight3D.new()
	_spot_luz.name = "LuzFeixe"
	_spot_luz.shadow_enabled = false
	_spot_luz.light_color = Color("ffd98a")
	_spot_luz.light_energy = 8.0
	_spot_luz.spot_range = 115.0
	_spot_luz.spot_angle = 20.0
	_spot_luz.spot_angle_attenuation = 1.6
	_spot_luz.spot_attenuation = 1.05
	_spot_luz.rotation.x = INCLINACAO_FEIXE
	feixe_pivo.add_child(_spot_luz)

	# Brilho quente suave dentro da lanterna para iluminar a varanda e a cupula a noite.
	_omni_lanterna = OmniLight3D.new()
	_omni_lanterna.name = "BrilhoLanterna"
	_omni_lanterna.shadow_enabled = false
	_omni_lanterna.light_color = Color("ffc86b")
	_omni_lanterna.light_energy = 2.6
	_omni_lanterna.omni_range = 10.5
	_omni_lanterna.omni_attenuation = 1.2
	feixe_pivo.add_child(_omni_lanterna)

	_halo = MeshInstance3D.new()
	_halo.name = "Halo"
	var q := QuadMesh.new()
	q.size = Vector2(5.0, 5.0)
	_halo.mesh = q
	var m := ShaderMaterial.new()
	m.shader = preload("halo.gdshader")
	_halo.material_override = m
	_halo.custom_aabb = AABB(Vector3.ONE * -20.0, Vector3.ONE * 40.0)
	_halo.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_halo.visible = _luz_acesa
	feixe_pivo.add_child(_halo)

func _criar_cone_feixe(r_inicio: float, r_fim: float, comp: float, segs_rad: int, segs_comp: int) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var dr: float = (r_fim - r_inicio) / maxf(comp, 0.01)
	for j: int in range(segs_comp):
		var u0: float = float(j) / float(segs_comp)
		var u1: float = float(j + 1) / float(segs_comp)
		var r0: float = lerpf(r_inicio, r_fim, u0)
		var r1: float = lerpf(r_inicio, r_fim, u1)
		var z0: float = -u0 * comp
		var z1: float = -u1 * comp
		for i: int in range(segs_rad):
			var a0: float = TAU * float(i) / float(segs_rad)
			var a1: float = TAU * float(i + 1) / float(segs_rad)
			var am: float = (a0 + a1) * 0.5
			var n0 := Vector3(cos(a0), sin(a0), dr).normalized()
			var n1 := Vector3(cos(a1), sin(a1), dr).normalized()
			var n_guia := Vector3(cos(am), sin(am), dr).normalized()
			var p00 := Vector3(cos(a0) * r0, sin(a0) * r0, z0)
			var p10 := Vector3(cos(a1) * r0, sin(a1) * r0, z0)
			var p01 := Vector3(cos(a0) * r1, sin(a0) * r1, z1)
			var p11 := Vector3(cos(a1) * r1, sin(a1) * r1, z1)
			var uv00 := Vector2(float(i) / float(segs_rad), u0)
			var uv10 := Vector2(float(i + 1) / float(segs_rad), u0)
			var uv01 := Vector2(float(i) / float(segs_rad), u1)
			var uv11 := Vector2(float(i + 1) / float(segs_rad), u1)
			OBRA._tri(st, p00, p10, p11, n_guia, n0, n1, n1, Color.WHITE, Color.WHITE, Color.WHITE, uv00, uv10, uv11)
			OBRA._tri(st, p00, p11, p01, n_guia, n0, n1, n0, Color.WHITE, Color.WHITE, Color.WHITE, uv00, uv11, uv01)
	return st.commit()

func _criar_optica_malha() -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var perf: Array[Vector2] = [
		Vector2(0.18, -0.52),
		Vector2(0.56, -0.36),
		Vector2(0.68, 0.0),
		Vector2(0.56, 0.36),
		Vector2(0.18, 0.52),
	]
	var segs: int = 12
	for j: int in range(perf.size() - 1):
		var r0: float = perf[j].x
		var y0: float = perf[j].y
		var r1: float = perf[j + 1].x
		var y1: float = perf[j + 1].y
		for i: int in range(segs):
			var a0: float = TAU * float(i) / float(segs)
			var a1: float = TAU * float(i + 1) / float(segs)
			var am: float = (a0 + a1) * 0.5
			var n_g := Vector3(cos(am), 0.2 * (y0 + y1), sin(am)).normalized()
			var p00 := Vector3(cos(a0) * r0, y0, sin(a0) * r0)
			var p10 := Vector3(cos(a1) * r0, y0, sin(a1) * r0)
			var p01 := Vector3(cos(a0) * r1, y1, sin(a0) * r1)
			var p11 := Vector3(cos(a1) * r1, y1, sin(a1) * r1)
			OBRA._tri(st, p00, p10, p11, n_g, n_g, n_g, n_g, Color.WHITE, Color.WHITE, Color.WHITE, Vector2.ZERO, Vector2.ZERO, Vector2.ZERO)
			OBRA._tri(st, p00, p11, p01, n_g, n_g, n_g, n_g, Color.WHITE, Color.WHITE, Color.WHITE, Vector2.ZERO, Vector2.ZERO, Vector2.ZERO)
	return st.commit()

func _novo_corpo(nome: String) -> StaticBody3D:
	var corpo := StaticBody3D.new()
	corpo.name = nome
	corpo.collision_layer = 1
	corpo.collision_mask = 0
	add_child(corpo)
	return corpo

func _add_caixa(corpo: StaticBody3D, pos: Vector3, tam: Vector3, rot_y: float = 0.0) -> void:
	var col := CollisionShape3D.new()
	var forma := BoxShape3D.new()
	forma.size = tam
	col.shape = forma
	col.position = pos
	col.rotation.y = rot_y
	corpo.add_child(col)

func _add_convexo(corpo: StaticBody3D, pts: PackedVector3Array) -> void:
	if pts.size() < 4:
		return
	var col := CollisionShape3D.new()
	var forma := ConvexPolygonShape3D.new()
	forma.points = pts
	col.shape = forma
	corpo.add_child(col)

func _criar_corpo_porta() -> StaticBody3D:
	var porta_corpo := _novo_corpo("CorpoPorta")
	porta_corpo.position = OBRA.TORRE_POS + Vector3(0.0, 2.02, 3.42)
	var col := CollisionShape3D.new()
	var forma := BoxShape3D.new()
	forma.size = Vector3(1.18, 2.08, 0.24)
	col.shape = forma
	porta_corpo.add_child(col)
	return porta_corpo

func _criar_colisoes() -> void:
	_colisao_rocha()
	_colisao_volume_sob_ilha()
	_colisao_rampa_praia()
	_colisao_atracadouro()
	_colisao_caminho()
	_colisao_torre_oca()
	_colisao_da_malha("Penhascos", "ColisaoPenhascos")
	_encher_penhascos()
	_colisao_da_malha("Farol", "ColisaoFarolMalha")
	_colisao_da_malha("Casinha", "ColisaoCasinhaMalha")
	_colisao_barco_e_caixotes()

func _colisao_da_malha(nome_malha: String, nome_corpo: String) -> void:
	var mi := get_node_or_null(nome_malha) as MeshInstance3D
	if mi == null or mi.mesh == null:
		return
	var forma_malha: Shape3D = mi.mesh.create_trimesh_shape()
	if forma_malha == null:
		return
	if forma_malha is ConcavePolygonShape3D:
		(forma_malha as ConcavePolygonShape3D).backface_collision = true
	var corpo := _novo_corpo(nome_corpo)
	var col := CollisionShape3D.new()
	col.shape = forma_malha
	corpo.add_child(col)
	corpo.global_transform = mi.global_transform

func _encher_penhascos() -> void:
	# Cada pedra e um tubo sem fundo. O casco convexo fecha o oco sem mudar o que se ve.
	var mi := get_node_or_null("Penhascos") as MeshInstance3D
	if mi == null or mi.mesh == null:
		return
	var faces: PackedVector3Array = mi.mesh.get_faces()
	if faces.size() < 3:
		return
	var pai := {}
	var pontos := {}
	for i: int in range(0, faces.size(), 3):
		var ids: Array[String] = []
		for k: int in range(3):
			var v: Vector3 = faces[i + k]
			var id := "%d_%d_%d" % [roundi(v.x * 50.0), roundi(v.y * 50.0), roundi(v.z * 50.0)]
			ids.append(id)
			pontos[id] = v
			if not pai.has(id):
				pai[id] = id
		_unir_id(pai, ids[0], ids[1])
		_unir_id(pai, ids[1], ids[2])
	var grupos := {}
	for id: String in pai:
		var raiz: String = _raiz_id(pai, id)
		if not grupos.has(raiz):
			grupos[raiz] = PackedVector3Array()
		var lista: PackedVector3Array = grupos[raiz]
		lista.append(pontos[id] as Vector3)
		grupos[raiz] = lista
	var corpo := _novo_corpo("ColisaoPenhascosCheios")
	corpo.global_transform = mi.global_transform
	var n_cheio := 0
	for raiz2: String in grupos:
		var verts: PackedVector3Array = grupos[raiz2]
		if verts.size() < 8:
			continue
		var y_min := INF
		var y_max := -INF
		for v0: Vector3 in verts:
			y_min = minf(y_min, v0.y)
			y_max = maxf(y_max, v0.y)
		# So a pedra que desce abaixo do nado. O fundo aberto e a entrada do bolso.
		if y_min > -1.8 or y_max < -0.35:
			continue
		# Miolo dentro da pedra, do fundo ate abaixo do topo visivel. Sem tampo na linha d'agua.
		var centro := Vector3.ZERO
		for v: Vector3 in verts:
			centro += v
		centro /= float(verts.size())
		# O miolo atravessa a altura do nado, senao o menino fica no oco da pedra.
		# O topo fica dentro da pedra, abaixo do chao que se anda.
		var teto: float = minf(y_max - 0.50, 0.88)
		# A pedra pequena do bolso leste precisa de miolo um pouco maior para o menino sair.
		var escala: float = 0.99 if centro.x > 20.0 and centro.z < 1.0 and centro.z > -5.0 else 0.93
		# O bolso oeste prende o menino na junta da malha com o miolo. Um miolo maior tira-o dessa junta.
		if centro.x < -16.0 and centro.z > 1.0 and centro.z < 6.5:
			escala = 1.0
		var miolo := PackedVector3Array()
		for v2: Vector3 in verts:
			var p: Vector3 = centro + (v2 - centro) * escala
			p.y = minf(v2.y, teto)
			miolo.append(p)
			miolo.append(Vector3(p.x, y_min - 0.04, p.z))
		if miolo.size() < 8:
			continue
		var forma := ConvexPolygonShape3D.new()
		forma.points = miolo
		var col := CollisionShape3D.new()
		col.shape = forma
		# Um corpo por pedra: varias pedras no mesmo corpo prendiam o menino no bolso.
		var corpo_pedra := _novo_corpo("ColisaoPenhascoCheio_%d" % n_cheio)
		corpo_pedra.global_transform = mi.global_transform
		corpo_pedra.add_child(col)
		n_cheio += 1
	if corpo.get_child_count() == 0:
		corpo.queue_free()

func _raiz_id(pai: Dictionary, a: String) -> String:
	var x: String = a
	while str(pai[x]) != x:
		pai[x] = pai[pai[x]]
		x = str(pai[x])
	return x

func _unir_id(pai: Dictionary, a: String, b: String) -> void:
	var ra := _raiz_id(pai, a)
	var rb := _raiz_id(pai, b)
	if ra != rb:
		pai[rb] = ra

func _colisao_rocha() -> void:
	# Mesma grelha do terreno visivel, para o pe nao ficar no ar nem enterrado.
	var rocha := _novo_corpo("ColisaoRocha")
	var nx: int = 46
	var nz: int = 36
	var altos := PackedVector3Array()
	for j: int in range(nz + 1):
		for i: int in range(nx + 1):
			var x: float = lerpf(-24.5, 24.5, float(i) / float(nx))
			var z: float = lerpf(-18.5, 18.5, float(j) / float(nz))
			var y: float = OBRA.relevo_ilha(x, z)
			if absf(x - OBRA.ATRACADOURO_X) < 1.5 and z > 8.75 and z < 15.6:
				y = minf(y, OBRA.ATRACADOURO_Y - 0.06)
			altos.append(Vector3(x, y, z))
	var faces := PackedVector3Array()
	for j: int in range(nz):
		for i: int in range(nx):
			var a: Vector3 = altos[j * (nx + 1) + i]
			var b: Vector3 = altos[j * (nx + 1) + i + 1]
			var c: Vector3 = altos[(j + 1) * (nx + 1) + i + 1]
			var d: Vector3 = altos[(j + 1) * (nx + 1) + i]
			# Mesma diagonal da malha Terreno: p00-p10-p01 e p10-p11-p01.
			faces.append_array([a, b, d, b, c, d])
	var malha := ConcavePolygonShape3D.new()
	malha.backface_collision = true
	malha.set_faces(faces)
	var forma := CollisionShape3D.new()
	forma.shape = malha
	rocha.add_child(forma)

func _colisao_celula_cheia(y00: float, y10: float, y01: float, y11: float) -> bool:
	# So debaixo do chao seco. A agua rasa da praia e a bacia do cais ficam livres.
	return maxf(maxf(y00, y10), maxf(y01, y11)) > 0.08

func _colisao_volume_sob_ilha() -> void:
	# A grelha do terreno e so uma pele. Prismas convexos fecham o vao por baixo.
	var corpo := _novo_corpo("ColisaoVolumeIlha")
	var nx: int = 46
	var nz: int = 36
	var fundo: float = -3.55
	var altos := PackedVector3Array()
	for j: int in range(nz + 1):
		for i: int in range(nx + 1):
			var x: float = lerpf(-24.5, 24.5, float(i) / float(nx))
			var z: float = lerpf(-18.5, 18.5, float(j) / float(nz))
			var y: float = OBRA.relevo_ilha(x, z)
			if absf(x - OBRA.ATRACADOURO_X) < 1.5 and z > 8.75 and z < 15.6:
				y = minf(y, OBRA.ATRACADOURO_Y - 0.06)
			altos.append(Vector3(x, y, z))
	var n_prismas: int = 0
	var usado := {}
	# Primeiro os maiores retangulos altos, para o bloco do cais nao ficar numa tira estreita.
	while true:
		var melhor := _maior_retangulo_alto(altos, usado, nx, nz)
		if melhor.is_empty():
			break
		var i0: int = melhor[0]
		var j0: int = melhor[1]
		var i1: int = melhor[2]
		var j1: int = melhor[3]
		for jj: int in range(j0, j1 + 1):
			for ii: int in range(i0, i1 + 1):
				usado[jj * nx + ii] = true
		n_prismas += _prisma_bloco(corpo, altos, nx, i0, j0, i1, j1, fundo)
	for j: int in range(nz):
		for i: int in range(nx):
			if usado.has(j * nx + i):
				continue
			if not _celula_cheia_em(altos, nx, i, j):
				continue
			var a: Vector3 = altos[j * (nx + 1) + i]
			var b: Vector3 = altos[j * (nx + 1) + i + 1]
			var c: Vector3 = altos[(j + 1) * (nx + 1) + i + 1]
			var d: Vector3 = altos[(j + 1) * (nx + 1) + i]
			n_prismas += _prisma_triangulo(corpo, a, b, d, fundo)
			n_prismas += _prisma_triangulo(corpo, b, c, d, fundo)
	_tirar_prisma_coberto(corpo)
	var formas: Array[CollisionShape3D] = []
	for c: Node in corpo.get_children():
		if c is CollisionShape3D:
			formas.append(c as CollisionShape3D)
	for col: CollisionShape3D in formas:
		var novo := StaticBody3D.new()
		novo.collision_layer = corpo.collision_layer
		novo.collision_mask = 0
		add_child(novo)
		novo.global_transform = corpo.global_transform
		corpo.remove_child(col)
		novo.add_child(col)
	_fechar_cavidade_cais()
	if n_prismas == 0:
		corpo.queue_free()

func _fechar_cavidade_cais() -> void:
	# A junta do bloco com os prismas prendia o menino debaixo da margem do cais.
	# Um solido a mais, com a face virada para a bacia, empurra-o para a agua.
	# As formas antigas ficam: tira-las voltava a prender o bolso do penhasco.
	# Face da bacia um pouco para dentro da linha em que o nado ja sai.
	var borda: Array[Vector2] = [
		Vector2(7.40, 9.85),
		Vector2(14.00, 9.85),
		Vector2(14.00, 12.20),
		Vector2(8.70, 12.20),
		Vector2(8.25, 11.82),
		Vector2(7.85, 11.42),
		Vector2(7.40, 11.18),
	]
	var pts := PackedVector3Array()
	for v: Vector2 in borda:
		var topo: float = OBRA.relevo_ilha(v.x, v.y) - 0.12
		pts.append(Vector3(v.x, topo, v.y))
		pts.append(Vector3(v.x, -3.55, v.y))
	var corpo_novo := _novo_corpo("ColisaoCavidadeCais")
	var forma2 := ConvexPolygonShape3D.new()
	forma2.points = pts
	var no := CollisionShape3D.new()
	no.shape = forma2
	corpo_novo.add_child(no)

func _tirar_prisma_coberto(corpo: StaticBody3D) -> void:
	# Prisma em cima do bloco prendia o menino na junta. O bloco ja fecha esse miolo.
	var blocos: Array[Rect2] = []
	for c: Node in corpo.get_children():
		var forma := (c as CollisionShape3D).shape as ConvexPolygonShape3D
		if forma == null or forma.points.size() != 8:
			continue
		blocos.append(_retangulo_xz(forma))
	for c2: Node in corpo.get_children():
		var col := c2 as CollisionShape3D
		var prisma := col.shape as ConvexPolygonShape3D
		if prisma == null or prisma.points.size() == 8:
			continue
		var caixa := _retangulo_xz(prisma)
		var meio := caixa.get_center()
		var coberto := false
		for bloco: Rect2 in blocos:
			if bloco.has_point(meio):
				corpo.remove_child(col)
				col.free()
				coberto = true
				break
		if coberto:
			continue

func _retangulo_xz(forma: ConvexPolygonShape3D) -> Rect2:
	var mn := Vector2(INF, INF)
	var mx := Vector2(-INF, -INF)
	for p: Vector3 in forma.points:
		mn = mn.min(Vector2(p.x, p.z))
		mx = mx.max(Vector2(p.x, p.z))
	return Rect2(mn, mx - mn)

func _celula_cheia_em(altos: PackedVector3Array, nx: int, i: int, j: int) -> bool:
	var a: Vector3 = altos[j * (nx + 1) + i]
	var b: Vector3 = altos[j * (nx + 1) + i + 1]
	var c: Vector3 = altos[(j + 1) * (nx + 1) + i + 1]
	var d: Vector3 = altos[(j + 1) * (nx + 1) + i]
	return _colisao_celula_cheia(a.y, b.y, d.y, c.y)

func _maior_retangulo_alto(altos: PackedVector3Array, usado: Dictionary, nx: int, nz: int) -> Array:
	var melhor: Array = []
	var melhor_n: int = 1
	for j0: int in range(nz):
		for i0: int in range(nx):
			if usado.has(j0 * nx + i0) or not _celula_alta_em(altos, nx, i0, j0):
				continue
			var i1: int = i0
			while i1 + 1 < nx and not usado.has(j0 * nx + i1 + 1) and _celula_alta_em(altos, nx, i1 + 1, j0):
				i1 += 1
			var j1: int = j0
			var largura: int = i1 - i0 + 1
			while j1 + 1 < nz:
				var cabe := true
				var lim: int = i0
				while lim <= i1:
					if usado.has((j1 + 1) * nx + lim) or not _celula_alta_em(altos, nx, lim, j1 + 1):
						cabe = false
						break
					lim += 1
				if not cabe:
					break
				j1 += 1
			# Encolhe a largura se uma linha de baixo for mais curta: ja paramos ao falhar.
			var n: int = largura * (j1 - j0 + 1)
			if n > melhor_n:
				melhor_n = n
				melhor = [i0, j0, i1, j1]
	return melhor

func _celula_alta_em(altos: PackedVector3Array, nx: int, i: int, j: int) -> bool:
	# So junta celula cujo chao inteiro fica acima da cabeca de quem nada.
	var a: Vector3 = altos[j * (nx + 1) + i]
	var b: Vector3 = altos[j * (nx + 1) + i + 1]
	var c: Vector3 = altos[(j + 1) * (nx + 1) + i + 1]
	var d: Vector3 = altos[(j + 1) * (nx + 1) + i]
	return minf(minf(a.y, b.y), minf(c.y, d.y)) >= 0.72

func _prisma_bloco(corpo: StaticBody3D, altos: PackedVector3Array, nx: int, i0: int, j0: int, i1: int, j1: int, fundo: float) -> int:
	var a: Vector3 = altos[j0 * (nx + 1) + i0]
	var b: Vector3 = altos[j0 * (nx + 1) + i1 + 1]
	var c: Vector3 = altos[(j1 + 1) * (nx + 1) + i1 + 1]
	var d: Vector3 = altos[(j1 + 1) * (nx + 1) + i0]
	var ymin: float = a.y
	for j: int in range(j0, j1 + 2):
		for i: int in range(i0, i1 + 2):
			ymin = minf(ymin, altos[j * (nx + 1) + i].y)
	# Topo chato abaixo do ponto mais baixo do bloco, sem folga para fora da celula.
	var topo: float = ymin - 0.10
	var pts := PackedVector3Array([
		Vector3(a.x, topo, a.z),
		Vector3(b.x, topo, b.z),
		Vector3(c.x, topo, c.z),
		Vector3(d.x, topo, d.z),
		Vector3(a.x, fundo, a.z),
		Vector3(b.x, fundo, b.z),
		Vector3(c.x, fundo, c.z),
		Vector3(d.x, fundo, d.z),
	])
	var forma := ConvexPolygonShape3D.new()
	forma.points = pts
	var col := CollisionShape3D.new()
	col.shape = forma
	corpo.add_child(col)
	return 1

func _prisma_triangulo(corpo: StaticBody3D, a: Vector3, b: Vector3, c: Vector3, fundo: float) -> int:
	var pts := PackedVector3Array([
		Vector3(a.x, a.y - 0.08, a.z),
		Vector3(b.x, b.y - 0.08, b.z),
		Vector3(c.x, c.y - 0.08, c.z),
		Vector3(a.x, fundo, a.z),
		Vector3(b.x, fundo, b.z),
		Vector3(c.x, fundo, c.z),
	])
	var forma := ConvexPolygonShape3D.new()
	forma.points = pts
	var col := CollisionShape3D.new()
	col.shape = forma
	corpo.add_child(col)
	return 1

func _linha_seca_praia(x: float) -> Vector2:
	# z e altura do primeiro chao seco, vindo do mar para a ilha.
	var z: float = 17.6
	while z >= 9.6:
		var y: float = OBRA.relevo_ilha(x, z)
		if y >= 0.12:
			return Vector2(z, y)
		z -= 0.08
	return Vector2(9.6, maxf(OBRA.relevo_ilha(x, 9.6), 0.12))

func _colisao_rampa_praia() -> void:
	# So na areia: a linha d'agua passa de 45 graus e o menino nao sobe.
	# A bacia do cais fica de fora; dali a saida e a rampa do deque.
	var praia := _novo_corpo("ColisaoRampaPraia")
	var nx: int = 28
	var nz: int = 20
	var altos := PackedVector3Array()
	for j: int in range(nz + 1):
		for i: int in range(nx + 1):
			var x: float = lerpf(-12.2, 1.4, float(i) / float(nx))
			var z: float = lerpf(10.2, 18.4, float(j) / float(nz))
			var y_chao: float = OBRA.relevo_ilha(x, z)
			var seco: Vector2 = _linha_seca_praia(x)
			var y: float = y_chao
			if z > seco.x:
				var y_rampa: float = maxf(-1.20, seco.y - (z - seco.x) * 0.52)
				y = maxf(y_chao, y_rampa)
			altos.append(Vector3(x, y, z))
	var faces := PackedVector3Array()
	for j: int in range(nz):
		for i: int in range(nx):
			var a: Vector3 = altos[j * (nx + 1) + i]
			var b: Vector3 = altos[j * (nx + 1) + i + 1]
			var c: Vector3 = altos[(j + 1) * (nx + 1) + i + 1]
			var d: Vector3 = altos[(j + 1) * (nx + 1) + i]
			faces.append_array([a, b, d, b, c, d])
	var malha := ConcavePolygonShape3D.new()
	malha.backface_collision = true
	malha.set_faces(faces)
	var forma := CollisionShape3D.new()
	forma.shape = malha
	praia.add_child(forma)

func _colisao_atracadouro() -> void:
	var doca := _novo_corpo("ColisaoAtracadouro")
	# Deque continuo (estende ate z = 8,75 para encontrar suavemente a rampa do caminho).
	_add_caixa(doca, Vector3(OBRA.ATRACADOURO_X, OBRA.ATRACADOURO_Y - 0.20, 11.95), Vector3(OBRA.ATRACADOURO_LARG, 0.40, 6.40))
	# Dois postes tortos fora do corredor livre de 1,4 m.
	_add_caixa(doca, Vector3(OBRA.ATRACADOURO_X - 1.32, OBRA.ATRACADOURO_Y + 0.65, 14.90), Vector3(0.36, 1.50, 0.36))
	_add_caixa(doca, Vector3(OBRA.ATRACADOURO_X + 1.32, OBRA.ATRACADOURO_Y + 0.55, 11.34), Vector3(0.34, 1.30, 0.34))
	# Rampa na ponta do cais, abaixo de 45 graus, para sair da agua pelo deque.
	var r0 := Vector3(OBRA.ATRACADOURO_X, -1.15, 18.05)
	var r1 := Vector3(OBRA.ATRACADOURO_X, OBRA.ATRACADOURO_Y, 15.05)
	var lr := Vector3(1.15, 0.0, 0.0)
	_add_convexo(doca, PackedVector3Array([
		r0 - lr, r0 + lr, r1 + lr, r1 - lr,
		r0 - lr - Vector3.UP * 0.35, r0 + lr - Vector3.UP * 0.35,
		r1 + lr - Vector3.UP * 0.28, r1 - lr - Vector3.UP * 0.28,
	]))

func _colisao_caminho() -> void:
	var caminho := _novo_corpo("ColisaoCaminho")
	# Fita continua de rampas convexas compartilhando arestas entre segmentos P0..P6 (largura 2,1 m).
	var meia_larg: float = 1.05
	var n_pts: int = 7  # indices 0..6 (P6 e o pe da escada da torre)
	var laterais: Array[Vector3] = []
	for i: int in range(n_pts):
		var d := Vector3.ZERO
		if i > 0:
			var prev: Vector3 = OBRA.CAMINHO_PONTOS[i] - OBRA.CAMINHO_PONTOS[i - 1]
			d += Vector3(prev.x, 0.0, prev.z).normalized()
		if i < n_pts - 1:
			var prox: Vector3 = OBRA.CAMINHO_PONTOS[i + 1] - OBRA.CAMINHO_PONTOS[i]
			d += Vector3(prox.x, 0.0, prox.z).normalized()
		d = d.normalized()
		laterais.append(Vector3(-d.z, 0.0, d.x).normalized() * meia_larg)

	# Superficie unica: convexos em curva faziam uma quina de 37 cm
	var fita := PackedVector3Array()
	for i: int in range(n_pts - 1):
		var a: Vector3 = OBRA.CAMINHO_PONTOS[i]
		var b: Vector3 = OBRA.CAMINHO_PONTOS[i + 1]
		var la: Vector3 = laterais[i]
		var lb: Vector3 = laterais[i + 1]
		fita.append_array([a - la, b - lb, b + lb, a - la, b + lb, a + la])

	var malha := ConcavePolygonShape3D.new()
	malha.backface_collision = true
	malha.set_faces(fita)
	var col_fita := CollisionShape3D.new()
	col_fita.shape = malha
	caminho.add_child(col_fita)

	# Patamar plano no pe da escada da torre (z = 1,55 .. 2,75, topo em y = 7,80).
	_add_caixa(caminho, Vector3(OBRA.TORRE_POS.x, OBRA.TORRE_POS.y - 0.35, 2.15), Vector3(2.80, 0.70, 1.25))
	# Rampa da escada de entrada do farol (z = 1,65, y = 7,80 ate patamar em z = -0,15, y = 8,80).
	var e0 := Vector3(OBRA.TORRE_POS.x, OBRA.TORRE_POS.y, 1.65)
	var e1 := Vector3(OBRA.TORRE_POS.x, OBRA.TORRE_POS.y + 1.0, -0.15)
	var le := Vector3(1.05, 0.0, 0.0)
	var pts_esc := PackedVector3Array([
		e0 - le, e0 + le, e1 + le, e1 - le,
		e0 - le - Vector3.UP * 0.70, e0 + le - Vector3.UP * 0.70,
		e1 + le - Vector3.UP * 1.40, e1 - le - Vector3.UP * 1.40,
	])
	_add_convexo(caminho, pts_esc)
	# Patamar diante da porta (z = -0,87 .. -0,13, topo em y = 8,80).
	_add_caixa(caminho, Vector3(OBRA.TORRE_POS.x, OBRA.TORRE_POS.y + 0.50, -0.50), Vector3(2.24, 1.00, 0.74))

func _colisao_torre_oca() -> void:
	var torre := _novo_corpo("ColisaoTorre")
	# Piso interior da torre oca e patamar da varanda superior.
	# As paredes vem da malha visivel do farol, com o vao da porta.
	# Chao redondo: o quadrado antigo saia do patamar e deixava o pe no ar.
	var piso := CollisionShape3D.new()
	var cilindro := CylinderShape3D.new()
	cilindro.radius = 3.28
	cilindro.height = 0.50
	piso.shape = cilindro
	piso.position = OBRA.TORRE_POS + Vector3(0.0, -0.25, 0.0)
	torre.add_child(piso)
	var varanda := CollisionShape3D.new()
	var cil_v := CylinderShape3D.new()
	cil_v.radius = 2.55
	cil_v.height = 0.50
	varanda.shape = cil_v
	varanda.position = OBRA.TORRE_POS + Vector3(0.0, OBRA.TORRE_ALT_VARANDA - 0.25, 0.0)
	torre.add_child(varanda)

func _colisao_barco_e_caixotes() -> void:
	# A caixa cheia tapava a areia ao lado do casco. A colisao segue a madeira que se ve.
	_colisao_do_casco_virado()
	var caixas := _novo_corpo("ColisaoCaixotes")
	var p2 := Vector3(3.2, OBRA.relevo_ilha(3.2, -5.0) - 0.05, -5.0)
	_add_caixa(caixas, p2 + Vector3(0.0, 0.31, 0.0), Vector3(0.72, 0.62, 0.68), -0.18)
	_add_caixa(caixas, p2 + Vector3(0.78, 0.23, -0.22), Vector3(0.62, 0.54, 0.60), 0.42)

func _colisao_do_casco_virado() -> void:
	var mi := get_node_or_null("CaminhoEPorto") as MeshInstance3D
	if mi == null or mi.mesh == null:
		return
	var faces: PackedVector3Array = mi.mesh.get_faces()
	var casco := PackedVector3Array()
	for i: int in range(0, faces.size(), 3):
		var a: Vector3 = faces[i]
		var b: Vector3 = faces[i + 1]
		var c: Vector3 = faces[i + 2]
		var m: Vector3 = (a + b + c) / 3.0
		if m.x < -8.6 or m.x > -4.4 or m.z < 7.0 or m.z > 10.8 or m.y < 1.05:
			continue
		casco.append_array([a, b, c])
	if casco.size() < 3:
		return
	var forma := ConcavePolygonShape3D.new()
	forma.backface_collision = true
	forma.set_faces(casco)
	var corpo := _novo_corpo("ColisaoBarcoPraia")
	var col := CollisionShape3D.new()
	col.shape = forma
	corpo.add_child(col)
	corpo.global_transform = mi.global_transform
