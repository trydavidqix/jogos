class_name BarcoMaior
extends Node3D
## Veleiro maior da marinha (10,5 m x 3,4 m). Proa em -Z, popa em +Z, agua em y = 0.

const ObraBarcoMaior := preload("obra_barco_maior.gd")

var _montado: bool = false
var _fator_vela: float = 1.0
var _roda: MeshInstance3D = null
var _vela_grande: MeshInstance3D = null
var _vela_proa: MeshInstance3D = null

func _ready() -> void:
	_montar()

func _montar() -> void:
	if _montado:
		return
	_montado = true

	var obra := ObraBarcoMaior.new()
	var refs: Dictionary = obra.montar(self)
	_roda = refs["roda"] as MeshInstance3D
	_vela_grande = refs["vela_grande"] as MeshInstance3D
	_vela_proa = refs["vela_proa"] as MeshInstance3D

	if absf(_fator_vela - 1.0) > 1e-4:
		vela(_fator_vela)

	_criar_luz_lanterna()
	_criar_marcadores()
	_criar_colisoes()

func vela(k: float) -> void:
	_fator_vela = clampf(k, 0.0, 1.0)
	if _vela_grande != null:
		_vela_grande.mesh = ObraBarcoMaior.construir_malha_vela_grande(_fator_vela)
	if _vela_proa != null:
		_vela_proa.mesh = ObraBarcoMaior.construir_malha_vela_proa(_fator_vela)

func _criar_luz_lanterna() -> void:
	var luz := OmniLight3D.new()
	luz.name = "LanternaLuz"
	luz.position = Vector3(0.0, 2.93, 5.52)
	luz.shadow_enabled = false
	luz.light_color = Color("ffc86b")
	luz.light_energy = 1.5
	luz.omni_range = 6.0
	luz.omni_attenuation = 1.4
	add_child(luz)

func _add_marcador(nome: String, pos: Vector3) -> void:
	var mk := Marker3D.new()
	mk.name = nome
	mk.position = pos
	add_child(mk)

func _criar_marcadores() -> void:
	_add_marcador("leme", Vector3(0.0, ObraBarcoMaior.CASTELO_Y, 3.68))
	_add_marcador("prancha", Vector3(-1.42, ObraBarcoMaior.CONVES_Y, 0.40))
	_add_marcador("mico_vela", Vector3(0.0, ObraBarcoMaior.CONVES_Y, 0.12))
	_add_marcador("cesto_gavea", Vector3(0.0, ObraBarcoMaior.CESTO_Y, -1.04))
	_add_marcador("carga0", Vector3(0.86, ObraBarcoMaior.CONVES_Y, -1.05))
	_add_marcador("carga1", Vector3(0.86, ObraBarcoMaior.CONVES_Y, -0.35))
	_add_marcador("carga2", Vector3(0.00, ObraBarcoMaior.CONVES_Y, 1.22))
	_add_marcador("carga3", Vector3(-0.86, ObraBarcoMaior.CONVES_Y, -1.35))
	_add_marcador("carga4", Vector3(-0.86, ObraBarcoMaior.CONVES_Y, -2.30))
	_add_marcador("carga5", Vector3(0.84, ObraBarcoMaior.CONVES_Y, -1.75))
	_add_marcador("proa", Vector3(0.0, ObraBarcoMaior.CONVES_Y, -3.75))
	_add_marcador("popa", Vector3(0.0, ObraBarcoMaior.CASTELO_Y, 4.18))

func _add_caixa_col(corpo: StaticBody3D, nome: String, pos: Vector3, tam: Vector3, bas: Basis = Basis.IDENTITY) -> void:
	var cs := CollisionShape3D.new()
	cs.name = nome
	var box := BoxShape3D.new()
	box.size = tam
	cs.shape = box
	cs.transform = Transform3D(bas, pos)
	corpo.add_child(cs)

func _add_parede_entre(corpo: StaticBody3D, nome: String, a: Vector3, b: Vector3, altura: float, esp: float) -> void:
	var d := Vector3(b.x - a.x, 0.0, b.z - a.z)
	var comp: float = d.length()
	if comp < 0.05:
		return
	var ang: float = atan2(d.x, d.z)
	var centro := Vector3((a.x + b.x) * 0.5, a.y + altura * 0.5, (a.z + b.z) * 0.5)
	_add_caixa_col(corpo, nome, centro, Vector3(esp, altura, comp), Basis(Vector3.UP, ang))

func _criar_colisoes() -> void:
	var corpo := StaticBody3D.new()
	corpo.name = "Colisao"
	corpo.collision_layer = 1
	corpo.collision_mask = 0
	add_child(corpo)

	var y_conv: float = ObraBarcoMaior.CONVES_Y
	var y_cast: float = ObraBarcoMaior.CASTELO_Y

	# 1. Conves principal plano em y = 1,05 (com prolongamento ate a proa).
	_add_caixa_col(corpo, "ConvesPrincipal", Vector3(0.0, y_conv - 0.12, -0.96), Vector3(3.12, 0.24, 5.76))
	_add_caixa_col(corpo, "ConvesProa", Vector3(0.0, y_conv - 0.12, -4.25), Vector3(1.64, 0.24, 0.84))

	# 2. Castelo de popa plano em y = 1,85 + antepara central entre as escadas.
	_add_caixa_col(corpo, "CasteloPopa", Vector3(0.0, y_cast - 0.12, 3.33), Vector3(2.86, 0.24, 2.86))
	_add_caixa_col(corpo, "AnteparaCastelo", Vector3(0.0, y_conv + 0.64, 1.94), Vector3(0.94, 1.28, 0.14))

	# 3. Degraus largos dos dois lados (rampas suaves em caixa para o CharacterBody3D subir sem prender).
	var dz_esc: float = 1.86 - 0.70
	var dy_esc: float = y_cast - y_conv
	var comp_esc: float = sqrt(dz_esc * dz_esc + dy_esc * dy_esc)
	var ang_esc: float = -atan2(dy_esc, dz_esc)
	var bas_esc := Basis(Vector3.RIGHT, ang_esc)
	var normal_esc: Vector3 = bas_esc * Vector3.UP
	for lado: int in [-1, 1]:
		var p0 := Vector3(float(lado) * 0.96, y_conv, 0.70)
		var p1 := Vector3(float(lado) * 0.96, y_cast, 1.86)
		var centro_r: Vector3 = (p0 + p1) * 0.5 - normal_esc * 0.08
		_add_caixa_col(corpo, "Degraus_" + ("Esq" if lado < 0 else "Dir"), centro_r, Vector3(0.92, 0.16, comp_esc), bas_esc)

	# 4. Amuradas (com vao livre em z = -0,12..0,92 no lado -X para a prancha).
	_add_parede_entre(corpo, "AmuradaEsqProa", Vector3(-0.62, y_conv, -4.68), Vector3(-1.56, y_conv, -2.50), 0.72, 0.14)
	_add_parede_entre(corpo, "AmuradaEsqMeio", Vector3(-1.58, y_conv, -2.50), Vector3(-1.58, y_conv, -0.12), 0.62, 0.14)
	_add_parede_entre(corpo, "AmuradaEsqAft", Vector3(-1.58, y_conv, 0.92), Vector3(-1.56, y_conv, 1.90), 0.80, 0.14)
	_add_parede_entre(corpo, "AmuradaEsqCastelo", Vector3(-1.54, y_cast, 1.90), Vector3(-1.18, y_cast, 4.80), 0.64, 0.14)

	_add_parede_entre(corpo, "AmuradaDirProa", Vector3(0.62, y_conv, -4.68), Vector3(1.56, y_conv, -2.50), 0.72, 0.14)
	_add_parede_entre(corpo, "AmuradaDirMeio", Vector3(1.58, y_conv, -2.50), Vector3(1.58, y_conv, 1.90), 0.62, 0.14)
	_add_parede_entre(corpo, "AmuradaDirCastelo", Vector3(1.54, y_cast, 1.90), Vector3(1.18, y_cast, 4.80), 0.64, 0.14)

	_add_caixa_col(corpo, "AmuradaProaFrente", Vector3(0.0, y_conv + 0.45, -4.76), Vector3(1.24, 0.90, 0.18))
	_add_caixa_col(corpo, "AmuradaPopaEspelho", Vector3(0.0, y_cast + 0.36, 4.84), Vector3(2.36, 0.72, 0.18))

	# 5. Mastros (mastro grande partido abaixo/acima do cesto para folga no cesto_gavea) e pedestal do leme.
	_add_caixa_col(corpo, "MastroGrandeBase", Vector3(0.0, y_conv + 2.74, ObraBarcoMaior.MASTRO_Z), Vector3(0.38, 5.48, 0.38))
	_add_caixa_col(corpo, "MastroGrandeTopo", Vector3(0.0, ObraBarcoMaior.CESTO_Y + 1.73, ObraBarcoMaior.MASTRO_Z), Vector3(0.24, 3.46, 0.24))
	_add_caixa_col(corpo, "MastroMezena", Vector3(0.0, y_cast + 2.58, ObraBarcoMaior.MEZENA_Z), Vector3(0.24, 5.16, 0.24))
	_add_caixa_col(corpo, "PedestalLeme", Vector3(0.0, y_cast + 0.42, 2.92), Vector3(0.32, 0.84, 0.34))

	# 6. Cesto da gavea com chao plano exato em y = 6,60 e parapeito frontal/traseiro.
	_add_caixa_col(corpo, "CestoGaveaChao", Vector3(0.0, ObraBarcoMaior.CESTO_Y - 0.08, ObraBarcoMaior.MASTRO_Z), Vector3(1.66, 0.16, 1.54))
	_add_caixa_col(corpo, "CestoGaveaFrente", Vector3(0.0, ObraBarcoMaior.CESTO_Y + 0.22, ObraBarcoMaior.MASTRO_Z - 0.73), Vector3(1.66, 0.44, 0.10))
	_add_caixa_col(corpo, "CestoGaveaAtras", Vector3(0.0, ObraBarcoMaior.CESTO_Y + 0.22, ObraBarcoMaior.MASTRO_Z + 0.73), Vector3(1.66, 0.44, 0.10))

	# 7. Enxarcias num corpo separado no grupo "escalavel".
	var esc_corpo := StaticBody3D.new()
	esc_corpo.name = "EnxarciasColisao"
	esc_corpo.collision_layer = 1
	esc_corpo.collision_mask = 0
	esc_corpo.add_to_group("escalavel")
	add_child(esc_corpo)

	for lado: int in [-1, 1]:
		var fl: float = float(lado)
		var p_base := Vector3(fl * 1.66, y_conv + 0.40, ObraBarcoMaior.MASTRO_Z)
		var p_topo := Vector3(fl * 0.62, ObraBarcoMaior.CESTO_Y - 0.10, ObraBarcoMaior.MASTRO_Z)
		var eixo_y: Vector3 = (p_topo - p_base).normalized()
		var eixo_z := Vector3.BACK
		var eixo_x: Vector3 = eixo_y.cross(eixo_z).normalized()
		var bas_enx := Basis(eixo_x, eixo_y, eixo_z)
		var comp_enx: float = p_base.distance_to(p_topo)
		_add_caixa_col(
			esc_corpo,
			"Enxarcia_" + ("Esq" if lado < 0 else "Dir"),
			(p_base + p_topo) * 0.5,
			Vector3(0.12, comp_enx, 0.96),
			bas_enx
		)
