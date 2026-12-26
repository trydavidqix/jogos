class_name BarcoPartido
extends Node3D
## Embarcacao de 9 m encalhada e adernada 14 graus, com mastro partido, vela com brasao indice 3 e arca aberta.

const OBRA := preload("obra_barco_partido.gd")

var _casco_pivo: Node3D = null
var _pos_brasao: Vector3 = Vector3.ZERO

func _ready() -> void:
	_casco_pivo = Node3D.new()
	_casco_pivo.name = "CascoPivo"
	_casco_pivo.transform = OBRA.transform_casco()
	add_child(_casco_pivo)

	var obra := OBRA.new()
	var refs: Dictionary = obra.montar(self, _casco_pivo)
	if refs.has("brasao_pos"):
		_pos_brasao = refs["brasao_pos"] as Vector3

	_criar_marcadores()
	_criar_colisoes()

func _criar_marcadores() -> void:
	var t_c: Transform3D = _casco_pivo.transform
	var topo_esc_w: Vector3 = t_c * Vector3(2.15, OBRA.CONVES_Y + 0.08, 1.32)
	var marcas: Dictionary = {
		"subir": Vector3(topo_esc_w.x, 0.05, topo_esc_w.z + 0.45),
		"arca": t_c * Vector3(-1.65, OBRA.CONVES_Y + 0.45, -0.22),
		"brasao": _pos_brasao,
		"manchas": t_c * Vector3(-0.50, OBRA.CONVES_Y + 0.04, 0.34),
		"conves": t_c * Vector3(0.15, OBRA.CONVES_Y, 0.0),
	}
	for nome: String in marcas:
		var m := Marker3D.new()
		m.name = nome
		m.position = marcas[nome] as Vector3
		add_child(m)

func _add_caixa(corpo: StaticBody3D, pos: Vector3, tam: Vector3, rot: Vector3 = Vector3.ZERO) -> void:
	var col := CollisionShape3D.new()
	var b := BoxShape3D.new()
	b.size = tam
	col.shape = b
	col.position = pos
	col.rotation = rot
	corpo.add_child(col)

func _criar_colisoes() -> void:
	# Colisoes no referencial inclinado do casco (conves percorrivel, amuradas, arca, mastro).
	var corpo_casco := StaticBody3D.new()
	corpo_casco.name = "ColisaoBarco"
	corpo_casco.collision_layer = 1
	corpo_casco.collision_mask = 0
	_casco_pivo.add_child(corpo_casco)

	# Conves percorrivel principal (topo exatamente em CONVES_Y = 0,62).
	_add_caixa(corpo_casco, Vector3(0.0, OBRA.CONVES_Y - 0.14, 0.0), Vector3(7.40, 0.28, 2.76))
	# Patamar da popa.
	_add_caixa(corpo_casco, Vector3(-3.35, OBRA.CONVES_Y + 0.16, 0.0), Vector3(1.15, 0.34, 2.05))
	# Amurada de bombordo (-Z, inteira).
	_add_caixa(corpo_casco, Vector3(0.0, OBRA.CONVES_Y + 0.34, -1.52), Vector3(7.80, 0.68, 0.24))
	# Amurada de boreste (+Z, deixando o vao de subida em x = 1,65 .. 2,65 livre!).
	_add_caixa(corpo_casco, Vector3(-1.12, OBRA.CONVES_Y + 0.34, 1.52), Vector3(5.50, 0.68, 0.24))
	_add_caixa(corpo_casco, Vector3(3.30, OBRA.CONVES_Y + 0.34, 1.42), Vector3(1.30, 0.68, 0.24))
	# Proa e popa fechadas.
	_add_caixa(corpo_casco, Vector3(4.05, OBRA.CONVES_Y + 0.30, 0.0), Vector3(0.75, 0.72, 1.80))
	_add_caixa(corpo_casco, Vector3(-4.10, OBRA.CONVES_Y + 0.36, 0.0), Vector3(0.60, 0.80, 2.15))
	# Obstaculos no conves: arca e toco do mastro.
	# A caixa antiga era maior que a madeira e prendia o menino no conves.
	var arca := _casco_pivo.get_node_or_null("Arca") as MeshInstance3D
	if arca != null and arca.mesh != null:
		var forma_arca: Shape3D = arca.mesh.create_convex_shape(true, true)
		if forma_arca != null:
			var col_arca := CollisionShape3D.new()
			col_arca.shape = forma_arca
			col_arca.transform = arca.transform
			corpo_casco.add_child(col_arca)
		else:
			_add_caixa(corpo_casco, Vector3(-1.65, OBRA.CONVES_Y + 0.26, -0.22), Vector3(1.26, 0.52, 0.68), Vector3(0.0, 0.34, 0.0))
	else:
		_add_caixa(corpo_casco, Vector3(-1.65, OBRA.CONVES_Y + 0.26, -0.22), Vector3(1.26, 0.52, 0.68), Vector3(0.0, 0.34, 0.0))
	_add_caixa(corpo_casco, Vector3(0.45, OBRA.CONVES_Y + 0.90, 0.0), Vector3(0.36, 1.80, 0.36))

	# Rampa suave na escada de corda (em coords do barco/mundo) para subir da areia ao conves.
	var corpo_subida := StaticBody3D.new()
	corpo_subida.name = "ColisaoSubida"
	corpo_subida.collision_layer = 1
	corpo_subida.collision_mask = 0
	add_child(corpo_subida)
	var t_c: Transform3D = _casco_pivo.transform
	var topo_w: Vector3 = t_c * Vector3(2.15, OBRA.CONVES_Y, 1.22)
	var base_w := Vector3(topo_w.x, 0.0, topo_w.z + 0.95)
	var meio_r: Vector3 = (topo_w + base_w) * 0.5 - Vector3(0.0, 0.12, 0.0)
	var ang_r: float = atan2(topo_w.y - base_w.y, base_w.z - topo_w.z)
	_add_caixa(corpo_subida, meio_r, Vector3(1.10, 0.22, topo_w.distance_to(base_w) + 0.25), Vector3(ang_r, 0.0, 0.0))
