extends SceneTree
## Teste headless do Recife (pecas A a F). Sai com codigo 1 em qualquer falha.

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

func _esfera_livre(espaco: PhysicsDirectSpaceState3D, forma: SphereShape3D, pos: Vector3) -> bool:
	var q := PhysicsShapeQueryParameters3D.new()
	q.shape = forma
	q.transform = Transform3D(Basis.IDENTITY, pos)
	q.collision_mask = 1
	q.collide_with_bodies = true
	q.collide_with_areas = false
	return espaco.intersect_shape(q, 1).is_empty()

func _celula_livre(cel: Vector3i, origem: Vector3, passo: float, cache: Dictionary,
		espaco: PhysicsDirectSpaceState3D, forma: SphereShape3D) -> bool:
	if cache.has(cel):
		return bool(cache[cel])
	var p: Vector3 = origem + Vector3(cel.x, cel.y, cel.z) * passo
	if p.x < -41.0 or p.x > 41.0 or p.z < -31.0 or p.z > 31.0 or p.y < -13.8 or p.y > -0.55:
		cache[cel] = false
		return false
	var ok: bool = _esfera_livre(espaco, forma, p)
	cache[cel] = ok
	return ok

func _heap_push(heap: Array, item: Array) -> void:
	heap.append(item)
	var i: int = heap.size() - 1
	while i > 0:
		var pai: int = (i - 1) >> 1
		if float((heap[i] as Array)[0]) >= float((heap[pai] as Array)[0]):
			break
		var tmp: Variant = heap[i]
		heap[i] = heap[pai]
		heap[pai] = tmp
		i = pai

func _heap_pop(heap: Array) -> Array:
	var topo: Array = heap[0] as Array
	var ultimo: Variant = heap.pop_back()
	if not heap.is_empty():
		heap[0] = ultimo
		var n: int = heap.size()
		var i: int = 0
		while true:
			var esq: int = i * 2 + 1
			var dir: int = esq + 1
			var menor: int = i
			if esq < n and float((heap[esq] as Array)[0]) < float((heap[menor] as Array)[0]):
				menor = esq
			if dir < n and float((heap[dir] as Array)[0]) < float((heap[menor] as Array)[0]):
				menor = dir
			if menor == i:
				break
			var tmp: Variant = heap[i]
			heap[i] = heap[menor]
			heap[menor] = tmp
			i = menor
	return topo

func _buscar_caminho_grelha(origem: Vector3, destino: Vector3, passo: float, cache: Dictionary,
		espaco: PhysicsDirectSpaceState3D, forma: SphereShape3D) -> bool:
	if not _esfera_livre(espaco, forma, origem):
		return false
	if not _esfera_livre(espaco, forma, destino):
		return false

	var ini := Vector3i.ZERO
	var alvo_cel := Vector3i(
		int(round((destino.x - origem.x) / passo)),
		int(round((destino.y - origem.y) / passo)),
		int(round((destino.z - origem.z) / passo))
	)
	var vizinhos: Array[Vector3i] = [
		Vector3i(1, 0, 0), Vector3i(-1, 0, 0),
		Vector3i(0, 1, 0), Vector3i(0, -1, 0),
		Vector3i(0, 0, 1), Vector3i(0, 0, -1),
	]

	var g_score: Dictionary = {ini: 0.0}
	var fechados: Dictionary = {}
	var abertos: Array = []
	var h0: float = origem.distance_to(destino)
	_heap_push(abertos, [h0, ini])

	var max_expansoes: int = 200000
	var expansoes: int = 0

	while not abertos.is_empty() and expansoes < max_expansoes:
		var atual_item: Array = _heap_pop(abertos)
		var c: Vector3i = atual_item[1] as Vector3i
		if fechados.has(c):
			continue
		fechados[c] = true
		expansoes += 1

		var pc: Vector3 = origem + Vector3(c.x, c.y, c.z) * passo
		if c == alvo_cel or pc.distance_to(destino) <= passo * 1.15:
			if _esfera_livre(espaco, forma, (pc + destino) * 0.5):
				return true

		var gc: float = float(g_score[c])
		for d: Vector3i in vizinhos:
			var nb: Vector3i = c + d
			if fechados.has(nb):
				continue
			if not _celula_livre(nb, origem, passo, cache, espaco, forma):
				continue
			var ng: float = gc + passo
			if not g_score.has(nb) or ng < float(g_score[nb]):
				g_score[nb] = ng
				var pnb: Vector3 = origem + Vector3(nb.x, nb.y, nb.z) * passo
				var f: float = ng + pnb.distance_to(destino) * 1.15
				_heap_push(abertos, [f, nb])

	return false

func _rodar() -> void:
	var dir_base: String = "res://mundo/recife"
	var sc_recife := load(dir_base.path_join("recife.gd")) as Script
	var sc_obra := load(dir_base.path_join("obra_recife.gd")) as Script
	var sc_perola := load(dir_base.path_join("perola.gd")) as Script
	var sc_cardumes := load(dir_base.path_join("cardumes.gd")) as Script

	# 1. load e can_instantiate() primeiro.
	for par: Array in [
		[sc_recife, "recife.gd"],
		[sc_obra, "obra_recife.gd"],
		[sc_perola, "perola.gd"],
		[sc_cardumes, "cardumes.gd"],
	]:
		var sc: Script = par[0] as Script
		var nm: String = str(par[1])
		if sc == null or not sc.can_instantiate():
			_falhar("%s falhou load/can_instantiate()" % nm)
	if not _falhas.is_empty():
		quit(1)
		return

	var recife: Node3D = sc_recife.new() as Node3D
	root.add_child(recife)
	await physics_frame
	await physics_frame
	await physics_frame

	# 2. Limites de orcamento, area zero e normais.
	var st: Dictionary = _inspecionar(recife)
	print("Recife: %d malhas, %d tris, area_zero=%d, normais=%d, luzes=%d sombra + %d sem sombra" % [
		st["malhas"], st["triangulos"], st["area_zero"], st["normais_ruins"],
		st["luzes_sombra"], st["luzes_sem_sombra"]
	])
	_verificar(int(st["malhas"]) > 0 and int(st["malhas"]) <= 40, "Malhas fora do limite (<=40): %d" % st["malhas"])
	_verificar(int(st["triangulos"]) > 5000 and int(st["triangulos"]) <= 270000, "Triangulos fora do limite (<=270000): %d" % st["triangulos"])
	_verificar(int(st["area_zero"]) == 0, "Triangulos de area zero: %d" % st["area_zero"])
	_verificar(int(st["normais_ruins"]) == 0, "Normais invalidas: %d" % st["normais_ruins"])
	_verificar(int(st["luzes_sombra"]) <= 1, "Excedeu 1 luz com sombra: %d" % st["luzes_sombra"])
	_verificar(int(st["luzes_sem_sombra"]) <= 4, "Excedeu 4 luzes sem sombra: %d" % st["luzes_sem_sombra"])

	# 3. Ambiente e correntes.
	var env_res: Variant = recife.call("ambiente")
	_verificar(env_res is Environment and (env_res as Environment).fog_enabled, "ambiente() invalido ou sem nevoeiro")
	var corrs: Array = recife.get("correntes") as Array
	_verificar(corrs != null and corrs.size() == 2, "correntes deve ter 2 caixas")
	if corrs != null:
		for ci: int in range(corrs.size()):
			var cb: Dictionary = corrs[ci] as Dictionary
			for ch: String in ["centro", "meia", "direcao", "forca"]:
				_verificar(cb.has(ch), "correntes[%d] sem chave '%s'" % [ci, ch])

	# 4. Marcadores obrigatorios.
	var nomes_marcas: Array[String] = [
		"chegada", "arco", "gruta", "naufragio", "cortina", "jardim", "subida"
	]
	for i: int in range(12):
		nomes_marcas.append("perola%d" % i)
	for nm_m: String in nomes_marcas:
		_verificar(recife.get_node_or_null(nm_m) is Marker3D, "Marcador ausente: %s" % nm_m)

	# 5. Perolas fora das rochas e navegacao com esfera de 0,5 m em grelha de 0,8 m.
	var espaco: PhysicsDirectSpaceState3D = root.get_world_3d().direct_space_state
	var forma_esf := SphereShape3D.new()
	forma_esf.radius = 0.5
	var pos_chegada: Vector3 = (recife.get_node("chegada") as Marker3D).global_position
	var cache_grelha: Dictionary = {}

	for i: int in range(12):
		var mk_p: Marker3D = recife.get_node("perola%d" % i) as Marker3D
		var pp: Vector3 = mk_p.global_position
		var y_solo: float = float(sc_obra.call("relevo_recife", pp.x, pp.z))
		_verificar(pp.y > y_solo + 0.45, "perola%d enterrada ou rente ao chao (y=%.2f, solo=%.2f)" % [i, pp.y, y_solo])
		_verificar(_esfera_livre(espaco, forma_esf, pp), "perola%d dentro ou colada em rocha/casco em %s" % [i, str(pp)])

	var alcancados: int = 0
	for nm_m: String in nomes_marcas:
		if nm_m == "chegada":
			continue
		var destino: Vector3 = (recife.get_node(nm_m) as Marker3D).global_position
		var ok_cam: bool = _buscar_caminho_grelha(pos_chegada, destino, 0.8, cache_grelha, espaco, forma_esf)
		if ok_cam:
			alcancados += 1
		else:
			_falhar("Esfera 0,5 m nao conseguiu ir de chegada ate '%s' (%s)" % [nm_m, str(destino)])
	print("Navegacao 0,5 m (grelha 0,8 m): %d/%d marcadores alcancados (celulas consultadas: %d)" % [
		alcancados, nomes_marcas.size() - 1, cache_grelha.size()
	])

	# 6. Teste funcional de Perola (abre a 2 m, apanha() com brilho e sinal apanhada).
	var p_concha: Node3D = sc_perola.new() as Node3D
	root.add_child(p_concha)
	var recebeu_sinal: Array[int] = [0]
	p_concha.connect("apanhada", func() -> void: recebeu_sinal[0] += 1)
	p_concha.call("verificar_proximidade", Vector3(5.0, 0.0, 0.0))
	for _k: int in range(5):
		p_concha._process(0.1)
	_verificar(float(p_concha.get("abertura")) < 0.1, "Concha abriu a 5 m de distancia")
	p_concha.call("verificar_proximidade", Vector3(1.5, 0.0, 0.0))
	for _k: int in range(8):
		p_concha._process(0.1)
	_verificar(float(p_concha.get("abertura")) > 0.85, "Concha nao abriu a 1,5 m")
	p_concha.call("apanha")
	p_concha.call("apanha")
	for _k: int in range(6):
		p_concha._process(0.1)
	_verificar(recebeu_sinal[0] == 1, "Sinal apanhada deve disparar exatamente 1 vez (foi %d)" % recebeu_sinal[0])
	p_concha.queue_free()

	# 7. Teste funcional de Cardumes (5 cardumes 24..40, assusta abre e junta em 2 s).
	var card: Node3D = recife.get("cardumes") as Node3D
	_verificar(card != null, "Cardumes ausente no Recife")
	if card != null:
		var n_card: int = int(card.call("quantidade_cardumes"))
		_verificar(n_card == 5, "Esperado 5 cardumes, encontrado %d" % n_card)
		for ci: int in range(n_card):
			var q_c: int = int(card.call("contagem_cardume", ci))
			_verificar(q_c >= 24 and q_c <= 40, "Cardume %d fora de 24..40 peixes: %d" % [ci, q_c])
		var disp_antes: float = float(card.call("dispersao_cardume", 0))
		var cen0: Vector3 = card.call("centro_cardume", 0) as Vector3
		card.call("assusta", cen0)
		for _k: int in range(5):
			card._process(0.05)
		var disp_aberto: float = float(card.call("dispersao_cardume", 0))
		_verificar(disp_aberto > disp_antes + 1.0, "Cardume nao abriu ao assustar (antes=%.2f, depois=%.2f)" % [disp_antes, disp_aberto])
		for _k: int in range(40):
			card._process(0.05)
		var disp_junto: float = float(card.call("dispersao_cardume", 0))
		_verificar(absf(disp_junto - disp_antes) < 0.35, "Cardume nao juntou de volta em 2 s (antes=%.2f, 2s=%.2f)" % [disp_antes, disp_junto])
		print("Cardumes: 5 cardumes OK, dispersao antes=%.2f -> susto=%.2f -> 2s=%.2f" % [disp_antes, disp_aberto, disp_junto])

	if _falhas.is_empty():
		print("OK: todos os testes do Recife passaram.")
		quit(0)
	else:
		printerr("TOTAL DE FALHAS: %d" % _falhas.size())
		quit(1)
