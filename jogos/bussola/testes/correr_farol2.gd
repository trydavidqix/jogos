extends SceneTree
## Teste headless de InteriorFarol e BarcoPartido. Sai com codigo 1 em qualquer falha.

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
		"luzes": 0,
		"luzes_sombra": 0,
		"escalaveis": 0,
	}
	var pilha: Array[Node] = [raiz]
	while not pilha.is_empty():
		var no: Node = pilha.pop_back()
		for filho: Node in no.get_children():
			pilha.append(filho)
		if no is Light3D:
			stats["luzes"] = int(stats["luzes"]) + 1
			if (no as Light3D).shadow_enabled:
				stats["luzes_sombra"] = int(stats["luzes_sombra"]) + 1
		if no is StaticBody3D and no.is_in_group(&"escalavel"):
			stats["escalaveis"] = int(stats["escalaveis"]) + 1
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

func _rodar() -> void:
	var dir_base: String = "res://mundo/farol"
	var sc_int := load(dir_base.path_join("interior_farol.gd")) as Script
	var sc_barco := load(dir_base.path_join("barco_partido.gd")) as Script
	var sc_obra_int := load(dir_base.path_join("obra_interior_farol.gd")) as Script
	var sc_obra_barco := load(dir_base.path_join("obra_barco_partido.gd")) as Script

	# 1. can_instantiate() primeiro (com load, nao preload).
	if sc_int == null or not sc_int.can_instantiate():
		_falhar("interior_farol.gd falhou can_instantiate()")
		quit(1)
		return
	if sc_barco == null or not sc_barco.can_instantiate():
		_falhar("barco_partido.gd falhou can_instantiate()")
		quit(1)
		return

	# === TESTE A: InteriorFarol ===
	var interior: Node3D = sc_int.new() as Node3D
	root.add_child(interior)
	await physics_frame
	await physics_frame
	await physics_frame

	var st_a: Dictionary = _inspecionar(interior)
	print("A InteriorFarol: %d malhas, %d tris, area_zero=%d, normais=%d, luzes=%d (sombra=%d), escalaveis=%d" % [
		st_a["malhas"], st_a["triangulos"], st_a["area_zero"], st_a["normais_ruins"],
		st_a["luzes"], st_a["luzes_sombra"], st_a["escalaveis"]
	])
	_verificar(int(st_a["malhas"]) > 0 and int(st_a["malhas"]) <= 12, "A malhas fora do limite (<=12): %d" % st_a["malhas"])
	_verificar(int(st_a["triangulos"]) > 1000 and int(st_a["triangulos"]) <= 60000, "A triangulos fora do limite (<=60000): %d" % st_a["triangulos"])
	_verificar(int(st_a["area_zero"]) == 0, "A triangulos de area zero: %d" % st_a["area_zero"])
	_verificar(int(st_a["normais_ruins"]) == 0, "A normais invalidas: %d" % st_a["normais_ruins"])
	_verificar(int(st_a["luzes"]) <= 3, "A excedeu 3 luzes: %d" % st_a["luzes"])
	_verificar(int(st_a["luzes_sombra"]) <= 1, "A excedeu 1 luz com sombra: %d" % st_a["luzes_sombra"])
	_verificar(int(st_a["escalaveis"]) >= 3, "A poucos corpos no grupo 'escalavel': %d" % st_a["escalaveis"])

	var marcas_a: Array = [
		"entrada", "saida", "olhar_cima", "janela", "nicho",
		"corda1", "corda2", "corda3", "viga1", "viga2", "viga3", "viga4", "pouso"
	]
	for nm: String in marcas_a:
		_verificar(interior.get_node_or_null(nm) is Marker3D, "A marcador ausente: %s" % nm)

	# Verifica percurso do mico de entrada ate pouso (saltos <= 1,6 m horiz e <= 1,2 m cima).
	var espaco: PhysicsDirectSpaceState3D = root.get_world_3d().direct_space_state
	var rota: Array = sc_obra_int.call("rota_mico") as Array
	var ent_pos: Vector3 = (interior.get_node("entrada") as Marker3D).global_position
	var pouso_pos: Vector3 = (interior.get_node("pouso") as Marker3D).global_position
	_verificar((rota[0] as Vector3).distance_to(ent_pos) < 0.15, "Rota do mico nao comeca em entrada")
	_verificar((rota[rota.size() - 1] as Vector3).distance_to(pouso_pos) < 0.15, "Rota do mico nao termina em pouso")

	var anterior_hit := Vector3.ZERO
	var tem_ant: bool = false
	var max_dh: float = 0.0
	var max_dy: float = 0.0
	for idx_p: int in range(rota.size()):
		var p: Vector3 = rota[idx_p] as Vector3
		var q := PhysicsRayQueryParameters3D.create(p + Vector3(0.0, 0.32, 0.0), p - Vector3(0.0, 0.45, 0.0), 1)
		var res: Dictionary = espaco.intersect_ray(q)
		if res.is_empty():  # na corda inteira o mico vai agarrado de lado, sem chao por baixo
			var agarra := PhysicsShapeQueryParameters3D.new(); var bola := SphereShape3D.new(); bola.radius = 0.35
			agarra.shape = bola; agarra.transform.origin = p; agarra.collision_mask = 1
			if not espaco.intersect_shape(agarra, 1).is_empty(): res = {"position": p}
		if res.is_empty():
			_falhar("Apoio do mico sem colisao no passo %d em %s" % [idx_p, str(p)])
			continue
		var hit_p: Vector3 = res["position"] as Vector3
		if tem_ant:
			var dh: float = Vector2(hit_p.x - anterior_hit.x, hit_p.z - anterior_hit.z).length()
			var dy: float = hit_p.y - anterior_hit.y
			max_dh = maxf(max_dh, dh)
			max_dy = maxf(max_dy, dy)
			if dh > 1.60:
				_falhar("Salto horizontal do mico > 1.6 m (%.2f m) no passo %d" % [dh, idx_p])
			if dy > 1.20:
				_falhar("Salto vertical do mico > 1.2 m (%.2f m) no passo %d" % [dy, idx_p])
		anterior_hit = hit_p
		tem_ant = true
	print("A Percurso mico: %d apoios, max_dh=%.2f m, max_dy=%.2f m" % [rota.size(), max_dh, max_dy])

	# Testa abrir_nicho() (abre em 0,8 s e uma so vez) e luz(b).
	var tijolo: Node3D = interior.get_node_or_null("TijoloPivo") as Node3D
	_verificar(tijolo != null, "TijoloPivo ausente em InteriorFarol")
	if tijolo != null:
		var pos_ini: Vector3 = tijolo.position
		interior.call("abrir_nicho")
		for _k: int in range(10):
			interior._process(0.1)
		var pos_aberta: Vector3 = tijolo.position
		_verificar(pos_aberta.distance_to(pos_ini) > 0.35, "Tijolo do nicho nao saiu ao chamar abrir_nicho()")
		# Segunda chamada nao pode mover ou reiniciar o tijolo.
		interior.call("abrir_nicho")
		for _k: int in range(10):
			interior._process(0.1)
		_verificar(tijolo.position.is_equal_approx(pos_aberta), "abrir_nicho() alterou o tijolo numa segunda chamada")
	interior.call("luz", false)
	interior.call("luz", true)

	interior.queue_free()
	await process_frame
	await physics_frame

	# === TESTE B: BarcoPartido ===
	var barco: Node3D = sc_barco.new() as Node3D
	root.add_child(barco)
	await physics_frame
	await physics_frame
	await physics_frame

	var st_b: Dictionary = _inspecionar(barco)
	print("B BarcoPartido: %d malhas, %d tris, area_zero=%d, normais=%d, luzes=%d (sombra=%d)" % [
		st_b["malhas"], st_b["triangulos"], st_b["area_zero"], st_b["normais_ruins"],
		st_b["luzes"], st_b["luzes_sombra"]
	])
	_verificar(int(st_b["malhas"]) > 0 and int(st_b["malhas"]) <= 8, "B malhas fora do limite (<=8): %d" % st_b["malhas"])
	_verificar(int(st_b["triangulos"]) > 1000 and int(st_b["triangulos"]) <= 40000, "B triangulos fora do limite (<=40000): %d" % st_b["triangulos"])
	_verificar(int(st_b["area_zero"]) == 0, "B triangulos de area zero: %d" % st_b["area_zero"])
	_verificar(int(st_b["normais_ruins"]) == 0, "B normais invalidas: %d" % st_b["normais_ruins"])
	_verificar(int(st_b["luzes"]) <= 3, "B excedeu 3 luzes: %d" % st_b["luzes"])
	_verificar(int(st_b["luzes_sombra"]) == 0, "B nao deve ter luz com sombra: %d" % st_b["luzes_sombra"])

	for nm_b: String in ["subir", "arca", "brasao", "manchas", "conves"]:
		_verificar(barco.get_node_or_null(nm_b) is Marker3D, "B marcador ausente: %s" % nm_b)

	# Verifica conves percorrivel por raios de cima na camada 1.
	var t_casco: Transform3D = sc_obra_barco.call("transform_casco") as Transform3D
	var acertos_conves: int = 0
	var pontos_conves: Array = [
		Vector3(-2.6, 0.62, 0.4), Vector3(-0.6, 0.62, 0.3), Vector3(0.0, 0.62, -0.5),
		Vector3(1.2, 0.62, 0.2), Vector3(2.1, 0.62, 0.6), Vector3(2.8, 0.62, 0.0),
	]
	for pl: Vector3 in pontos_conves:
		var pw: Vector3 = t_casco * pl
		var qb := PhysicsRayQueryParameters3D.create(pw + Vector3(0.0, 2.5, 0.0), pw - Vector3(0.0, 2.0, 0.0), 1)
		var rb: Dictionary = espaco.intersect_ray(qb)
		if not rb.is_empty():
			acertos_conves += 1
		else:
			_falhar("Conves do barco sem colisao em %s" % str(pl))
	print("B Conves: %d/%d pontos com piso solido" % [acertos_conves, pontos_conves.size()])

	if _falhas.is_empty():
		print("OK: todos os testes de InteriorFarol e BarcoPartido passaram.")
		quit(0)
	else:
		printerr("TOTAL DE FALHAS: %d" % _falhas.size())
		quit(1)
