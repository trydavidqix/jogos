extends SceneTree
## Teste headless do BarcoMaior (pecas A a H). Sai com codigo 1 em qualquer falha.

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
		"omni_sem_sombra": 0,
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
				if no is OmniLight3D:
					stats["omni_sem_sombra"] = int(stats["omni_sem_sombra"]) + 1
		var mesh: Mesh = null
		var instancias: int = 1
		if no is MeshInstance3D:
			mesh = (no as MeshInstance3D).mesh
		elif no is MultiMeshInstance3D:
			var mmi := no as MultiMeshInstance3D
			if mmi.multimesh != null:
				mesh = mmi.multimesh.mesh
				instancias = maxi(1, mmi.multimesh.instance_count)
		if mesh == null:
			continue
		stats["malhas"] = int(stats["malhas"]) + 1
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
	return stats

func _altura_chao(espaco: PhysicsDirectSpaceState3D, p: Vector3) -> Dictionary:
	var q := PhysicsRayQueryParameters3D.create(
		p + Vector3(0.0, 0.75, 0.0),
		p + Vector3(0.0, -0.75, 0.0),
		1
	)
	q.collide_with_bodies = true
	q.collide_with_areas = false
	var hit: Dictionary = espaco.intersect_ray(q)
	if hit.is_empty():
		return {"ok": false, "y": -999.0}
	var hp: Vector3 = hit["position"] as Vector3
	var hn: Vector3 = hit["normal"] as Vector3
	return {"ok": hn.y >= 0.7, "y": hp.y}

func _capsula_livre(espaco: PhysicsDirectSpaceState3D, forma: CapsuleShape3D, chao_pos: Vector3) -> bool:
	var q := PhysicsShapeQueryParameters3D.new()
	q.shape = forma
	q.transform = Transform3D(Basis.IDENTITY, chao_pos + Vector3(0.0, 0.72, 0.0))
	q.collision_mask = 1
	q.collide_with_bodies = true
	q.collide_with_areas = false
	return espaco.intersect_shape(q, 1).is_empty()

func _caminhar_ate(corpo: CharacterBody3D, inicio: Vector3, alvo: Vector3, nome_rota: String) -> void:
	corpo.global_position = inicio + Vector3.UP * 0.12
	corpo.velocity = Vector3.ZERO
	await physics_frame
	var k: int = 0
	var preso: int = 0
	while Vector2(corpo.global_position.x - alvo.x, corpo.global_position.z - alvo.z).length() > 0.42 and k < 1200:
		var d: Vector3 = alvo - corpo.global_position
		d.y = 0.0
		var antes: Vector3 = corpo.global_position
		var vy: float = 0.0 if corpo.is_on_floor() else corpo.velocity.y - 0.35
		var dir_h: Vector3 = d.normalized()
		if preso > 10:
			dir_h = dir_h.rotated(Vector3.UP, 1.15)
		corpo.velocity = dir_h * 3.5 + Vector3(0.0, vy, 0.0)
		corpo.move_and_slide()
		await physics_frame
		k += 1
		if antes.distance_to(corpo.global_position) < 0.015:
			preso += 1
		else:
			preso = maxi(preso - 1, 0)
	var dist_xz: float = Vector2(corpo.global_position.x - alvo.x, corpo.global_position.z - alvo.z).length()
	var dist_y: float = absf(corpo.global_position.y - alvo.y)
	_verificar(
		k < 1200 and dist_xz <= 0.45 and dist_y <= 0.35,
		"Rota %s falhou (passos=%d, pos=%s, alvo=%s)" % [nome_rota, k, str(corpo.global_position), str(alvo)]
	)

func _rodar() -> void:
	var dir_base: String = "res://mundo/barco_maior"
	var scripts: Array[String] = [
		"obra_barco_maior.gd",
		"barco_maior.gd",
	]
	var carregados: Dictionary = {}
	# 1. load e can_instantiate() primeiro.
	for nm: String in scripts:
		var sc: Script = load(dir_base.path_join(nm)) as Script
		if sc == null or not sc.can_instantiate():
			_falhar("%s falhou load/can_instantiate()" % nm)
		else:
			carregados[nm] = sc
	if not _falhas.is_empty():
		quit(1)
		return

	var sc_barco: Script = carregados["barco_maior.gd"] as Script
	var barco: Node3D = sc_barco.new() as Node3D
	root.add_child(barco)
	await physics_frame
	await physics_frame
	await physics_frame

	# 2. Orcamento, area zero, normais e luzes.
	var st: Dictionary = _inspecionar(barco)
	print("BarcoMaior: %d malhas, %d tris, area_zero=%d, normais=%d, luzes=%d sombra + %d sem sombra (%d omni)" % [
		int(st["malhas"]), int(st["triangulos"]), int(st["area_zero"]), int(st["normais_ruins"]),
		int(st["luzes_sombra"]), int(st["luzes_sem_sombra"]), int(st["omni_sem_sombra"])
	])
	_verificar(int(st["malhas"]) > 0 and int(st["malhas"]) <= 14, "Malhas fora do limite (<=14): %d" % int(st["malhas"]))
	_verificar(int(st["triangulos"]) > 4000 and int(st["triangulos"]) <= 90000, "Triangulos fora do limite (<=90000): %d" % int(st["triangulos"]))
	_verificar(int(st["area_zero"]) == 0, "Triangulos de area zero (k=1): %d" % int(st["area_zero"]))
	_verificar(int(st["normais_ruins"]) == 0, "Normais invalidas (k=1): %d" % int(st["normais_ruins"]))
	_verificar(int(st["luzes_sombra"]) == 0, "Nao pode ter luz com sombra (teve %d)" % int(st["luzes_sombra"]))
	_verificar(int(st["luzes_sem_sombra"]) == 1 and int(st["omni_sem_sombra"]) == 1, "Esperada exatamente 1 OmniLight3D sem sombra")

	# 3. Nos proprios: Roda, VelaGrande, VelaProa e funcao vela(k).
	var roda: Node3D = barco.get_node_or_null("Roda") as Node3D
	var vela_g: MeshInstance3D = barco.get_node_or_null("VelaGrande") as MeshInstance3D
	var vela_p: MeshInstance3D = barco.get_node_or_null("VelaProa") as MeshInstance3D
	_verificar(roda != null, "No Roda ausente")
	_verificar(vela_g != null and vela_g.mesh != null, "No VelaGrande ausente ou sem malha")
	_verificar(vela_p != null and vela_p.mesh != null, "No VelaProa ausente ou sem malha")
	_verificar(barco.has_method("vela"), "BarcoMaior sem metodo vela(k)")

	if roda != null:
		roda.rotation.z = 0.65
		_verificar(absf(roda.rotation.z - 0.65) < 0.001, "Roda nao rodou em Z")
		roda.rotation.z = 0.0

	if barco.has_method("vela"):
		for kf: float in [0.0, 0.5, 1.0]:
			barco.call("vela", kf)
			var st_v: Dictionary = _inspecionar(barco)
			_verificar(int(st_v["area_zero"]) == 0, "Triangulos de area zero com vela(%.1f): %d" % [kf, int(st_v["area_zero"])])
			_verificar(int(st_v["normais_ruins"]) == 0, "Normais invalidas com vela(%.1f): %d" % [kf, int(st_v["normais_ruins"])])

	# 4. Grupo escalavel nas enxarcias.
	var achou_escalavel: bool = false
	for filho: Node in barco.get_children():
		if filho is StaticBody3D and filho.is_in_group("escalavel"):
			achou_escalavel = true
	_verificar(achou_escalavel, "Corpo das enxarcias no grupo 'escalavel' ausente")

	# 5. Todos os marcadores obrigatorios e verificacao de chao.
	var nomes_marcas: Array[String] = [
		"leme", "prancha", "mico_vela", "cesto_gavea",
		"carga0", "carga1", "carga2", "carga3", "carga4", "carga5",
		"proa", "popa",
	]
	for nm_m: String in nomes_marcas:
		_verificar(barco.get_node_or_null(nm_m) is Marker3D, "Marcador ausente: %s" % nm_m)

	var espaco: PhysicsDirectSpaceState3D = root.get_world_3d().direct_space_state
	var p_prancha: Vector3 = (barco.get_node("prancha") as Marker3D).global_position
	var p_leme: Vector3 = (barco.get_node("leme") as Marker3D).global_position
	var p_proa: Vector3 = (barco.get_node("proa") as Marker3D).global_position
	var p_cesto: Vector3 = (barco.get_node("cesto_gavea") as Marker3D).global_position

	_verificar(p_prancha.x < -1.0 and absf(p_prancha.z - 0.40) <= 0.15, "prancha fora da borda -X, z=0,4: %s" % str(p_prancha))
	_verificar(absf(p_leme.y - 1.85) <= 0.05 and p_leme.z > 3.10, "leme deve ficar atras da roda em y=1,85: %s" % str(p_leme))
	_verificar(absf(p_cesto.y - 6.60) <= 0.05, "cesto_gavea deve ficar em y=6,6: %s" % str(p_cesto))

	var chao_cesto: Dictionary = _altura_chao(espaco, p_cesto)
	_verificar(bool(chao_cesto["ok"]) and absf(float(chao_cesto["y"]) - 6.60) <= 0.10, "cesto_gavea sem chao solido em y=6,6")

	var forma_cap := CapsuleShape3D.new()
	forma_cap.radius = 0.28
	forma_cap.height = 1.20
	for ci: int in range(6):
		var p_c: Vector3 = (barco.get_node("carga%d" % ci) as Marker3D).global_position
		var hc: Dictionary = _altura_chao(espaco, p_c)
		_verificar(bool(hc["ok"]) and absf(float(hc["y"]) - 1.05) <= 0.08, "carga%d sem chao em y=1,05" % ci)
		_verificar(_capsula_livre(espaco, forma_cap, Vector3(p_c.x, float(hc["y"]), p_c.z)), "carga%d obstruido" % ci)

	# Passagem livre >= 0,9 m dos dois lados do mastro em z = -0,60.
	for lado: int in [-1, 1]:
		var p_pass := Vector3(float(lado) * 0.85, 1.05, -0.60)
		_verificar(_capsula_livre(espaco, forma_cap, p_pass), "Passagem junto ao mastro bloqueada em %s" % str(p_pass))

	# 6. Corpo real CharacterBody3D (altura 1,2 m) a andar da prancha ao leme e a proa sem prender.
	var corpo := CharacterBody3D.new()
	var cs := CollisionShape3D.new()
	cs.shape = forma_cap
	cs.position.y = 0.60
	corpo.add_child(cs)
	corpo.floor_snap_length = 0.35
	root.add_child(corpo)

	for lado: float in [-1.0, 1.0]:  # pelos degraus de cada lado
		var pe: Vector3 = Vector3(lado * .96, 1.05, .6); var topo: Vector3 = Vector3(lado * .96, 1.85, 2.4)
		await _caminhar_ate(corpo, p_prancha if lado < 0.0 else Vector3(.96, 1.05, 0.0), pe, "ate aos degraus")
		await _caminhar_ate(corpo, corpo.global_position, topo, "degraus")
		await _caminhar_ate(corpo, corpo.global_position, p_leme, "leme")
	await _caminhar_ate(corpo, p_prancha, p_proa, "prancha->proa")

	corpo.queue_free()

	if _falhas.is_empty():
		print("OK: todos os testes do BarcoMaior passaram.")
		quit(0)
	else:
		printerr("TOTAL DE FALHAS: %d" % _falhas.size())
		quit(1)
