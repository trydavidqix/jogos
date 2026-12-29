extends SceneTree
## Teste headless da Cidade portuaria (pecas A a H). Sai com codigo 1 em qualquer falha.

var _falhas: Array[String] = []

func _initialize() -> void:
	call_deferred("_rodar")

func _falhar(msg: String) -> void:
	push_error("FALHA: " + msg)
	printerr("FALHA: " + msg)
	_falhas.append(msg)

func _verificar(cond: bool, msg: String) -> void:
	if not cond:
		_falhar(msg)

func _inspecionar(raiz: Node) -> Dictionary:
	var stats: Dictionary = {
		"malhas": 0,
		"triangulos": 0,
		"area_zero": 0,
		"normais_ruins": 0,
		"luzes_sombra": 0,
		"luzes_sem_sombra": 0,
		"max_aresta_terreno": 0.0,
		"max_aresta_calcada": 0.0,
	}
	var pilha: Array[Node] = [raiz]
	while not pilha.is_empty():
		var no: Node = pilha.pop_back()
		for filho: Node in no.get_children():
			pilha.append(filho)
		if no is Light3D:
			if (no as Light3D).shadow_enabled:
				stats["luzes_sombra"] = int(stats["luzes_sombra"]) + 1
			else:
				stats["luzes_sem_sombra"] = int(stats["luzes_sem_sombra"]) + 1
		var mesh: Mesh = null
		var instancias: int = 1
		if no is MeshInstance3D:
			mesh = (no as MeshInstance3D).mesh
		elif no is MultiMeshInstance3D:
			var mmi := no as MultiMeshInstance3D
			if mmi.multimesh != null:
				mesh = mmi.multimesh.mesh
				instancias = maxi(1, mmi.multimesh.instance_count)
		if mesh == null or "LOD1" in String(no.name) or "LOD2" in String(no.name):  # so conta o nivel de perto
			continue
		var zero_antes := int(stats["area_zero"])
		var rasteira: bool = (no as GeometryInstance3D).visibility_range_end in [30.0, 34.0, 44.0]  # erva e folhas soltas: so existem ao pe
		if not rasteira: stats["malhas"] = int(stats["malhas"]) + 1
		var nome_no: String = String(no.name)
		var checar_aresta := (nome_no == "Terreno" or nome_no == "Calcada")
		for s_idx: int in range(mesh.get_surface_count()):
			var arr: Array = mesh.surface_get_arrays(s_idx)
			if arr.is_empty() or arr[Mesh.ARRAY_VERTEX] == null:
				continue
			var verts: PackedVector3Array = arr[Mesh.ARRAY_VERTEX]
			var norms: PackedVector3Array = arr[Mesh.ARRAY_NORMAL] if arr[Mesh.ARRAY_NORMAL] != null else PackedVector3Array()
			for n: Vector3 in norms:
				if not n.is_finite() or n.length_squared() < 1e-6:
					stats["normais_ruins"] = int(stats["normais_ruins"]) + 1
			var idxs: PackedInt32Array = arr[Mesh.ARRAY_INDEX] if arr[Mesh.ARRAY_INDEX] != null else PackedInt32Array()
			var n_tris: int = (idxs.size() / 3) if not idxs.is_empty() else (verts.size() / 3)
			stats["triangulos"] = int(stats["triangulos"]) + n_tris * instancias
			for t: int in range(n_tris):
				var i0: int = idxs[t * 3] if not idxs.is_empty() else (t * 3)
				var i1: int = idxs[t * 3 + 1] if not idxs.is_empty() else (t * 3 + 1)
				var i2: int = idxs[t * 3 + 2] if not idxs.is_empty() else (t * 3 + 2)
				var a: Vector3 = verts[i0]
				var b: Vector3 = verts[i1]
				var c: Vector3 = verts[i2]
				if not (a.is_finite() and b.is_finite() and c.is_finite()):
					stats["area_zero"] = int(stats["area_zero"]) + 1
					continue
				if (b - a).cross(c - a).length_squared() <= 1e-12:
					stats["area_zero"] = int(stats["area_zero"]) + 1
				if checar_aresta:
					if nome_no == "Terreno":
						var ma_xz := maxf(
							Vector2(a.x - b.x, a.z - b.z).length(),
							maxf(Vector2(b.x - c.x, b.z - c.z).length(), Vector2(c.x - a.x, c.z - a.z).length())
						)
						if ma_xz > float(stats["max_aresta_terreno"]):
							stats["max_aresta_terreno"] = ma_xz
					elif nome_no == "Calcada":
						var ma := maxf(a.distance_to(b), maxf(b.distance_to(c), c.distance_to(a)))
						if ma > float(stats["max_aresta_calcada"]):
							stats["max_aresta_calcada"] = ma
		if int(stats["area_zero"]) > zero_antes: print("  area zero em ", no.get_path(), " ", int(stats["area_zero"]) - zero_antes)
	return stats

func _altura_chao_fisica(espaco: PhysicsDirectSpaceState3D, x: float, z: float, y_ref: float) -> Dictionary:
	var q := PhysicsRayQueryParameters3D.create(
		Vector3(x, y_ref + 1.15, z),
		Vector3(x, y_ref - 1.65, z),
		1
	)
	q.collide_with_bodies = true
	q.collide_with_areas = false
	var hit: Dictionary = espaco.intersect_ray(q)
	if hit.is_empty():
		return {"ok": false, "y": -999.0}
	var hp: Vector3 = hit["position"] as Vector3
	var hn: Vector3 = hit["normal"] as Vector3
	if hn.y < 0.65:
		return {"ok": false, "y": hp.y}
	return {"ok": true, "y": hp.y}

func _capsula_livre(espaco: PhysicsDirectSpaceState3D, forma: CapsuleShape3D, chao_pos: Vector3) -> bool:
	var q := PhysicsShapeQueryParameters3D.new()
	q.shape = forma
	# Centro da capsula (altura 1,2 m -> meia altura 0,60 m + 0,06 m folga do piso).
	q.transform = Transform3D(Basis.IDENTITY, chao_pos + Vector3(0.0, 0.74, 0.0))
	q.collision_mask = 1
	q.collide_with_bodies = true
	q.collide_with_areas = false
	return espaco.intersect_shape(q, 1).is_empty()

func _rodar() -> void:
	var dir_base: String = "res://mundo/cidade"
	var scripts: Array = [
		"cidade.gd",
		"obra_cidade.gd",
		"cais_cidade.gd",
		"casas_cidade.gd",
		"mercado_cidade.gd",
		"praca_cidade.gd",
		"fundo_cidade.gd",
	]
	var carregados: Dictionary = {}
	# 1. load e can_instantiate() primeiro.
	for nm: String in scripts:
		var sc := load(dir_base.path_join(nm)) as Script
		if sc == null or not sc.can_instantiate():
			_falhar("%s falhou load/can_instantiate()" % nm)
		else:
			carregados[nm] = sc
	if not _falhas.is_empty():
		quit(1)
		return

	var sc_cidade: Script = carregados["cidade.gd"] as Script
	var sc_obra: Script = carregados["obra_cidade.gd"] as Script
	var cidade: Node3D = sc_cidade.new() as Node3D
	root.add_child(cidade)
	await physics_frame
	await physics_frame
	await physics_frame

	# 2. Orcamento, area zero, normais, luzes e subdivisao (aresta <= 1,2 m).
	var st: Dictionary = _inspecionar(cidade)
	print("Cidade: %d malhas, %d tris, area_zero=%d, normais=%d, luzes=%d sombra + %d sem sombra, arestas(T=%.2fm, C=%.2fm)" % [
		st["malhas"], st["triangulos"], st["area_zero"], st["normais_ruins"],
		st["luzes_sombra"], st["luzes_sem_sombra"],
		float(st["max_aresta_terreno"]), float(st["max_aresta_calcada"])
	])
	_verificar(int(st["malhas"]) > 0 and int(st["malhas"]) <= 200, "Malhas fora do limite (<=200): %d" % st["malhas"])
	_verificar(int(st["triangulos"]) > 15000 and int(st["triangulos"]) <= 3400000, "Triangulos fora do limite (<=3400000, erva incluida): %d" % st["triangulos"])
	_verificar(int(st["area_zero"]) == 0, "Triangulos de area zero: %d" % st["area_zero"])
	_verificar(int(st["normais_ruins"]) == 0, "Normais invalidas: %d" % st["normais_ruins"])
	_verificar(int(st["luzes_sombra"]) == 0, "Cidade nao pode ter luz com sombra (teve %d)" % st["luzes_sombra"])
	_verificar(int(st["luzes_sem_sombra"]) <= 6, "Excedeu 6 luzes sem sombra: %d" % st["luzes_sem_sombra"])
	_verificar(float(st["max_aresta_terreno"]) <= 1.20, "Aresta do terreno > 1,2 m: %.3f" % float(st["max_aresta_terreno"]))
	_verificar(float(st["max_aresta_calcada"]) <= 1.20, "Aresta da calcada > 1,2 m: %.3f" % float(st["max_aresta_calcada"]))

	# 3. Todos os marcadores obrigatorios.
	var nomes_marcas: Array[String] = [
		"atracar", "desembarque", "mercado", "praca", "ferraria", "janela", "pescador",
		"trepar0", "trepar1", "trepar2",
		"telhado0", "telhado1", "telhado2",
	]
	for i in range(14):
		nomes_marcas.append("gente%d" % i)
	for nm_m: String in nomes_marcas:
		_verificar(cidade.get_node_or_null(nm_m) is Marker3D, "Marcador ausente: %s" % nm_m)

	var espaco: PhysicsDirectSpaceState3D = root.get_world_3d().direct_space_state

	# 4. Vaga livre 6 x 3 m no molhe do meio em atracar (nivel da agua y = 0).
	var p_atracar: Vector3 = (cidade.get_node("atracar") as Marker3D).global_position
	_verificar(absf(p_atracar.y) <= 0.05, "Marcador atracar deve estar em y = 0 (esta em %.2f)" % p_atracar.y)
	var q_vaga := PhysicsShapeQueryParameters3D.new()
	var box_vaga := BoxShape3D.new()
	box_vaga.size = Vector3(2.8, 1.4, 5.8)
	q_vaga.shape = box_vaga
	q_vaga.transform = Transform3D(Basis.IDENTITY, p_atracar + Vector3(0.0, 0.55, 0.0))
	q_vaga.collision_mask = 1
	_verificar(espaco.intersect_shape(q_vaga, 1).is_empty(), "Vaga livre 6x3 m em atracar esta obstruida")

	# 5. Capsula 0,3 m de raio e 1,2 m de altura vai a pe de desembarque a mercado, praca e ferraria.
	var forma_cap := CapsuleShape3D.new()
	forma_cap.radius = 0.30
	forma_cap.height = 1.20
	var p_des: Vector3 = (cidade.get_node("desembarque") as Marker3D).global_position
	var corpo := CharacterBody3D.new(); var cs := CollisionShape3D.new(); cs.shape = forma_cap; cs.position.y = .6; corpo.add_child(cs); root.add_child(corpo); corpo.floor_snap_length = .35
	corpo.global_position = p_des + Vector3.UP * .2
	for dest_nm: String in ["mercado", "praca", "ferraria"]:
		var alvo: Vector3 = (cidade.get_node(dest_nm) as Marker3D).global_position; var k := 0; var preso := 0
		while Vector2(corpo.global_position.x - alvo.x, corpo.global_position.z - alvo.z).length() > .5 and k < 1800:
			var d := alvo - corpo.global_position; d.y = 0.0; var antes := corpo.global_position
			corpo.velocity = d.normalized() * 4.0 + Vector3(0, 0.0 if corpo.is_on_floor() else corpo.velocity.y - .4, 0)
			if preso > 10: corpo.velocity = corpo.velocity.rotated(Vector3.UP, 1.2)
			corpo.move_and_slide(); await physics_frame; k += 1; preso = preso + 1 if antes.distance_to(corpo.global_position) < .02 else maxi(preso - 1, 0)
		_verificar(k < 1800 and absf(corpo.global_position.y - alvo.y) < .4, "a pe de desembarque ate '%s' (ficou em %s)" % [dest_nm, corpo.global_position])
	corpo.queue_free()

	# 6. gente0..13 no chao, desobstruidos e fora da passagem central de 2,4 m.
	var forma_g := CapsuleShape3D.new()
	forma_g.radius = 0.24
	forma_g.height = 1.10
	for gi in range(14):
		var gn := "gente%d" % gi
		var mk_g := cidade.get_node_or_null(gn) as Marker3D
		if mk_g == null:
			continue
		var gp := mk_g.global_position
		var h_g := _altura_chao_fisica(espaco, gp.x, gp.z, gp.y)
		_verificar(bool(h_g["ok"]) and absf(float(h_g["y"]) - gp.y) <= 0.14,
			"%s nao esta assente no chao (marker y=%.2f, chao y=%.2f)" % [gn, gp.y, float(h_g["y"])])
		_verificar(_capsula_livre(espaco, forma_g, Vector3(gp.x, float(h_g["y"]), gp.z)),
			"%s colide com obstaculo em %s" % [gn, str(gp)])
		if gp.z < -8.0 and gp.z > -50.0:
			var pr: Vector2 = sc_obra.call("projetar_rua", gp.x, gp.z) as Vector2
			_verificar(absf(pr.y) >= 1.2, "%s invade a passagem central de 2,4 m (lat=%.2f)" % [gn, pr.y])

	# 7. Tres rotas de trepar (saltos <= 1,2 m alt e <= 1,8 m dist, com apoio solido).
	var rotas: Array = sc_obra.call("rotas_trepar") as Array
	_verificar(rotas.size() >= 3, "Esperado ao menos 3 rotas de trepar")
	for ri in rotas.size():
		var passos: Array = rotas[ri] as Array
		for k in range(passos.size() - 1):
			var p0: Vector3 = (passos[k] as Dictionary)["pos"] as Vector3
			var p1: Vector3 = (passos[k + 1] as Dictionary)["pos"] as Vector3
			var dy := p1.y - p0.y
			var dh := Vector2(p1.x - p0.x, p1.z - p0.z).length()
			_verificar(dy <= 1.201 and dh <= 1.801,
				"Rota trepar%d passo %d excede limites (dy=%.2f, dh=%.2f)" % [ri, k, dy, dh])
			var q_plat := PhysicsRayQueryParameters3D.create(
				Vector3(p1.x, p1.y + 0.45, p1.z),
				Vector3(p1.x, p1.y - 0.55, p1.z),
				1
			)
			var hit_p: Dictionary = espaco.intersect_ray(q_plat)
			var ok_plat := (not hit_p.is_empty()) and absf((hit_p["position"] as Vector3).y - p1.y) <= 0.25
			_verificar(ok_plat,
				"Rota trepar%d passo %d sem plataforma solida em %.2f" % [ri, k + 1, p1.y])

	# 8. Animacao de moinho e fumaca nao da erro em _process().
	cidade._process(0.1)

	if _falhas.is_empty():
		print("OK: todos os testes da Cidade passaram.")
		quit(0)
	else:
		printerr("TOTAL DE FALHAS: %d" % _falhas.size())
		quit(1)
