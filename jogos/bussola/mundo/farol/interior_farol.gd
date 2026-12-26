class_name InteriorFarol
extends Node3D
## Interior amplo do farol (raio 5,2 m, altura 14 m) com escalada do mico e nicho oculto.

const OBRA := preload("obra_interior_farol.gd")
const SHADER_LUAR := preload("luar.gdshader")

const DURACAO_NICHO := 0.8

var _luz_ligada: bool = true
var _nicho_aberto: bool = false
var _tempo_nicho: float = -1.0

var _tijolo_pivo: Node3D = null
var _tijolo_pos_ini: Vector3 = Vector3.ZERO
var _tijolo_pos_meio: Vector3 = Vector3.ZERO
var _tijolo_pos_fim: Vector3 = Vector3.ZERO
var _tijolo_rot_ini: Vector3 = Vector3.ZERO
var _tijolo_rot_fim: Vector3 = Vector3.ZERO

var _cone_luar: MeshInstance3D = null
var _chama_candeia: MeshInstance3D = null
var _luz_luar: SpotLight3D = null
var _luz_candeia: OmniLight3D = null
var _luz_topo: OmniLight3D = null

func _ready() -> void:
	_criar_tijolo_pivo()
	var obra := OBRA.new()
	var refs: Dictionary = obra.montar(self, _tijolo_pivo)
	if refs.has("chama"):
		_chama_candeia = refs["chama"] as MeshInstance3D
	_criar_marcadores()
	_criar_luar_e_luzes()
	_criar_colisoes()
	_aplicar_luz()

func _process(delta: float) -> void:
	if _tempo_nicho >= 0.0 and _tempo_nicho < DURACAO_NICHO and _tijolo_pivo != null:
		_tempo_nicho = minf(DURACAO_NICHO, _tempo_nicho + delta)
		var u: float = _tempo_nicho / DURACAO_NICHO
		if u < 0.32:
			var t1: float = smoothstep(0.0, 0.32, u)
			_tijolo_pivo.position = _tijolo_pos_ini.lerp(_tijolo_pos_meio, t1)
			_tijolo_pivo.rotation = _tijolo_rot_ini.lerp(_tijolo_rot_ini + Vector3(0.22, 0.0, 0.14), t1)
		else:
			var t2: float = clampf((u - 0.32) / 0.68, 0.0, 1.0)
			var queda: float = t2 * t2
			var px: float = lerpf(_tijolo_pos_meio.x, _tijolo_pos_fim.x, t2)
			var pz: float = lerpf(_tijolo_pos_meio.z, _tijolo_pos_fim.z, t2)
			var py: float = lerpf(_tijolo_pos_meio.y, _tijolo_pos_fim.y, queda)
			_tijolo_pivo.position = Vector3(px, py, pz)
			_tijolo_pivo.rotation = (_tijolo_rot_ini + Vector3(0.22, 0.0, 0.14)).lerp(_tijolo_rot_fim, t2)

func abrir_nicho() -> void:
	if _nicho_aberto:
		return
	_nicho_aberto = true
	_tempo_nicho = 0.0

func nicho_esta_aberto() -> bool:
	return _nicho_aberto

func luz(b: bool) -> void:
	_luz_ligada = b
	_aplicar_luz()

func _aplicar_luz() -> void:
	if _luz_luar != null:
		_luz_luar.visible = _luz_ligada
	if _luz_candeia != null:
		_luz_candeia.visible = _luz_ligada
	if _luz_topo != null:
		_luz_topo.visible = _luz_ligada
	if _cone_luar != null:
		_cone_luar.visible = _luz_ligada
	if _chama_candeia != null:
		_chama_candeia.visible = _luz_ligada

func _criar_tijolo_pivo() -> void:
	_tijolo_pivo = Node3D.new()
	_tijolo_pivo.name = "TijoloPivo"
	_tijolo_pos_ini = OBRA.POS_TIJOLO
	var dir_dentro := Vector3(-sin(OBRA.ANG_NICHO), 0.0, -cos(OBRA.ANG_NICHO)).normalized()
	_tijolo_pos_meio = _tijolo_pos_ini + dir_dentro * 0.42
	_tijolo_pos_fim = Vector3(OBRA.POS_POUSO.x + 0.25, OBRA.POS_POUSO.y + 0.12, OBRA.POS_POUSO.z - 0.20)
	_tijolo_rot_ini = Vector3(0.0, OBRA.ANG_NICHO + PI, 0.0)
	_tijolo_rot_fim = Vector3(PI * 0.5, OBRA.ANG_NICHO + PI + 0.45, 0.0)
	_tijolo_pivo.position = _tijolo_pos_ini
	_tijolo_pivo.rotation = _tijolo_rot_ini
	add_child(_tijolo_pivo)

func _criar_marcadores() -> void:
	var marcas: Dictionary = {
		"entrada": OBRA.POS_ENTRADA,
		"saida": OBRA.POS_SAIDA,
		"olhar_cima": OBRA.POS_OLHAR_CIMA,
		"janela": OBRA.POS_JANELA,
		"nicho": OBRA.POS_NICHO,
		"corda1": OBRA.POS_CORDA1,
		"corda2": OBRA.POS_CORDA2,
		"corda3": OBRA.POS_CORDA3,
		"viga1": OBRA.POS_VIGA1,
		"viga2": OBRA.POS_VIGA2,
		"viga3": OBRA.POS_VIGA3,
		"viga4": OBRA.POS_VIGA4,
		"pouso": OBRA.POS_POUSO,
	}
	for nome: String in marcas:
		var m := Marker3D.new()
		m.name = nome
		m.position = marcas[nome] as Vector3
		add_child(m)

func _criar_luar_e_luzes() -> void:
	# 1. Luar azul-frio entrando pela janela alta, batendo nas vigas e no chao (unica luz com sombra).
	var alvo_luar := Vector3(1.10, 0.0, 0.70)
	_luz_luar = SpotLight3D.new()
	_luz_luar.name = "LuzLuar"
	_luz_luar.position = OBRA.POS_JANELA
	_luz_luar.shadow_enabled = true
	_luz_luar.shadow_bias = 0.08
	_luz_luar.shadow_normal_bias = 2.2
	_luz_luar.shadow_blur = 1.4
	_luz_luar.light_color = Color("7fb8ff")
	_luz_luar.light_energy = 16.0
	_luz_luar.spot_range = 24.0
	_luz_luar.spot_angle = 27.0
	_luz_luar.spot_angle_attenuation = 1.25
	add_child(_luz_luar)
	_luz_luar.look_at_from_position(OBRA.POS_JANELA, alvo_luar, Vector3.UP)

	# Cone aditivo de luar azul-frio bem legivel com poeira flutuando.
	_cone_luar = MeshInstance3D.new()
	_cone_luar.name = "ConeLuar"
	var comp_l: float = OBRA.POS_JANELA.distance_to(alvo_luar)
	_cone_luar.mesh = _criar_cone_luar(0.48, 2.85, comp_l, 24, 10)
	var mat_l := ShaderMaterial.new()
	mat_l.shader = SHADER_LUAR
	mat_l.set_shader_parameter("cor_luar", Color("6fb2ff"))
	mat_l.set_shader_parameter("intensidade", 0.44)
	mat_l.set_shader_parameter("suavidade_borda", 1.9)
	_cone_luar.material_override = mat_l
	_cone_luar.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_cone_luar)
	_cone_luar.look_at_from_position(OBRA.POS_JANELA, alvo_luar, Vector3.UP)

	# 2. Resto de luz quente da candeia caida ainda acesa junto a mesa (sem sombra).
	_luz_candeia = OmniLight3D.new()
	_luz_candeia.name = "LuzCandeia"
	_luz_candeia.position = OBRA.POS_CANDEIA + Vector3(-0.08, 0.46, 0.08)
	_luz_candeia.shadow_enabled = false
	_luz_candeia.light_color = Color("ffab48")
	_luz_candeia.light_energy = 4.2
	_luz_candeia.omni_range = 10.5
	_luz_candeia.omni_attenuation = 1.05
	add_child(_luz_candeia)

	# 3. Preenchimento azulado suave no alto para leitura das vigas, cordas e nicho (sem sombra).
	_luz_topo = OmniLight3D.new()
	_luz_topo.name = "LuzPenumbraTopo"
	_luz_topo.position = Vector3(0.4, 10.6, -1.2)
	_luz_topo.shadow_enabled = false
	_luz_topo.light_color = Color("9bc0eb")
	_luz_topo.light_energy = 1.9
	_luz_topo.omni_range = 14.0
	add_child(_luz_topo)

func _criar_cone_luar(r0: float, r1: float, comp: float, segs_r: int, segs_c: int) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var dr: float = (r1 - r0) / maxf(comp, 0.01)
	for j: int in range(segs_c):
		var u0: float = float(j) / float(segs_c)
		var u1: float = float(j + 1) / float(segs_c)
		var ra: float = lerpf(r0, r1, u0)
		var rb: float = lerpf(r0, r1, u1)
		var za: float = -u0 * comp
		var zb: float = -u1 * comp
		for i: int in range(segs_r):
			var a0: float = TAU * float(i) / float(segs_r)
			var a1: float = TAU * float(i + 1) / float(segs_r)
			var am: float = (a0 + a1) * 0.5
			var n0 := Vector3(cos(a0), sin(a0), dr).normalized()
			var n1 := Vector3(cos(a1), sin(a1), dr).normalized()
			var ng := Vector3(cos(am), sin(am), dr).normalized()
			var p00 := Vector3(cos(a0) * ra, sin(a0) * ra, za)
			var p10 := Vector3(cos(a1) * ra, sin(a1) * ra, za)
			var p01 := Vector3(cos(a0) * rb, sin(a0) * rb, zb)
			var p11 := Vector3(cos(a1) * rb, sin(a1) * rb, zb)
			var uv00 := Vector2(float(i) / float(segs_r), u0)
			var uv10 := Vector2(float(i + 1) / float(segs_r), u0)
			var uv01 := Vector2(float(i) / float(segs_r), u1)
			var uv11 := Vector2(float(i + 1) / float(segs_r), u1)
			OBRA._tri(st, p00, p10, p11, ng, n0, n1, n1, uv00, uv10, uv11)
			OBRA._tri(st, p00, p11, p01, ng, n0, n1, n0, uv00, uv11, uv01)
	return st.commit()

func _novo_corpo(nome: String, escalavel: bool = false) -> StaticBody3D:
	var c := StaticBody3D.new()
	c.name = nome
	c.collision_layer = 1
	c.collision_mask = 0
	if escalavel:
		c.add_to_group(&"escalavel")
	add_child(c)
	return c

func _add_caixa(corpo: StaticBody3D, pos: Vector3, tam: Vector3, rot_y: float = 0.0) -> void:
	var col := CollisionShape3D.new()
	var b := BoxShape3D.new()
	b.size = tam
	col.shape = b
	col.position = pos
	col.rotation.y = rot_y
	corpo.add_child(col)

func _criar_colisoes() -> void:
	var estrutura := _novo_corpo("ColisaoEstrutura", false)
	var piso := CollisionShape3D.new()
	var cilindro := CylinderShape3D.new()
	cilindro.radius = 5.12
	cilindro.height = 0.50
	piso.shape = cilindro
	piso.position = Vector3(0.0, -0.25, 0.0)
	estrutura.add_child(piso)
	_add_caixa(estrutura, Vector3(0.0, OBRA.ALTURA + 0.25, 0.0), Vector3(10.4, 0.50, 10.4))
	# Face interna rente aos blocos visiveis (cerca de 5,06 m). A porta sul fica com vao.
	for i: int in range(16):
		var a: float = TAU * (float(i) + 1.0) / 16.0
		var d := Vector3(sin(a), 0.0, cos(a))
		if i == 15:
			_add_caixa(estrutura, Vector3(-0.94, 1.22, 5.30), Vector3(0.48, 2.44, 0.50))
			_add_caixa(estrutura, Vector3(0.94, 1.22, 5.30), Vector3(0.48, 2.44, 0.50))
			_add_caixa(estrutura, Vector3(0.0, 8.22, 5.30), Vector3(2.20, 11.56, 0.50))
			_add_caixa(estrutura, Vector3(0.0, 1.16, 5.04), Vector3(1.18, 2.28, 0.12))
		else:
			_add_caixa(estrutura, d * 5.30 + Vector3(0.0, OBRA.ALTURA * 0.5, 0.0), Vector3(2.16, OBRA.ALTURA, 0.50), a)

	var escada := _novo_corpo("ColisaoEscada", false)
	# So os degraus: historia/farol.gd le os filhos deste corpo como a lista da escada.
	var corrimao := _novo_corpo("ColisaoCorrimao", false)
	for i: int in range(24):
		var d: Dictionary = OBRA.degrau_info(i)
		var p: Vector3 = d["pos"] as Vector3
		var ang: float = float(d["ang"])
		var larg_x: float = 1.15 if i == 23 else 0.94
		var desloc := Vector3(0.0, -0.055, 0.16).rotated(Vector3.UP, ang)
		_add_caixa(escada, p + desloc, Vector3(larg_x, 0.11, 1.92), ang)
		# Corrimão e balaustre visíveis, do lado de dentro do degrau.
		var r_cor: float = 4.35 - 0.74
		var pe := Vector3(sin(ang) * r_cor, p.y, cos(ang) * r_cor)
		_add_caixa(corrimao, pe + Vector3(0.0, 0.46, 0.0), Vector3(0.10, 0.92, 0.10), ang)
		_add_caixa(corrimao, pe + Vector3(0.0, 0.92, 0.0), Vector3(0.42, 0.10, 0.12), ang)

	var vigas := _novo_corpo("ColisaoVigas", true)
	_add_caixa(vigas, Vector3(0.0, 7.00 - 0.19, -0.15), Vector3(10.30, 0.38, 0.52))
	_add_caixa(vigas, Vector3(0.0, 9.00 - 0.19, -1.75), Vector3(9.65, 0.38, 0.52))
	_add_caixa(vigas, Vector3(-3.05, 9.95 - 0.16, -2.10), Vector3(3.35, 0.32, 0.52))
	_add_caixa(vigas, Vector3(0.0, 11.00 - 0.19, -2.55), Vector3(9.05, 0.38, 0.52))

	var lustre := _novo_corpo("ColisaoLustre", true)
	_add_caixa(lustre, OBRA.POS_LUSTRE - Vector3(0.0, 0.08, 0.0), Vector3(2.35, 0.16, 2.35))

	var cordas := _novo_corpo("ColisaoCordas", true)
	_add_caixa(cordas, Vector3(-3.45, 6.42, 0.12), Vector3(0.42, 0.16, 0.42))
	_add_caixa(cordas, Vector3(-3.45, 6.92, 0.12), Vector3(0.42, 0.16, 0.42))
	_add_caixa(cordas, Vector3(1.45, 7.98, -1.42), Vector3(0.56, 1.74, 0.14))  # corda inteira: o mico sobe por ela ate a viga
	_add_caixa(cordas, Vector3(-2.75, 10.37, -2.55), Vector3(0.42, 0.16, 0.42))
	_add_caixa(cordas, Vector3(-2.75, 10.92, -2.55), Vector3(0.42, 0.16, 0.42))

	var pouso := _novo_corpo("ColisaoPouso", true)
	_add_caixa(pouso, OBRA.POS_POUSO - Vector3(0.0, 0.08, 0.0), Vector3(1.96, 0.16, 1.76), OBRA.ANG_NICHO)

	var moveis := _novo_corpo("ColisaoMoveis", false)
	# Mesa tombada: a caixa segue o tampo de lado, nao um bloco em pe.
	_add_caixa(moveis, Vector3(-2.05, 0.40, 0.72), Vector3(1.50, 0.80, 0.90), 0.56)
	_add_caixa(moveis, Vector3(-3.35, 0.27, -1.85), Vector3(0.80, 0.54, 1.88), 0.38)
	_add_caixa(moveis, Vector3(-2.15, 0.46, -3.55), Vector3(0.88, 0.92, 0.88), 0.32)
	_add_caixa(moveis, Vector3(2.25, 1.15, -3.95), Vector3(1.52, 2.30, 0.46), -0.48)
	_add_caixa(moveis, Vector3(-0.95, 0.48, -0.95), Vector3(0.50, 0.96, 0.50), -0.52)
	_add_caixa(moveis, Vector3(1.48, 0.20, -0.42), Vector3(0.48, 0.40, 0.48))
