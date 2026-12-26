extends SceneTree
## Teste headless completo da IlhaFarol. Sai com codigo 1 em qualquer falha.

var SCRIPT_ILHA: GDScript = load("res://mundo/farol/ilha_farol.gd")
var OBRA: GDScript = load("res://mundo/farol/obra_farol.gd")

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

func _inspecionar_malhas(raiz: Node) -> Dictionary:
	var stats: Dictionary = {
		"malhas": 0,
		"triangulos": 0,
		"area_zero": 0,
		"normais_ruins": 0,
	}
	var pilha: Array[Node] = [raiz]
	while not pilha.is_empty():
		var no: Node = pilha.pop_back()
		for filho: Node in no.get_children():
			pilha.append(filho)
		var mesh: Mesh = null
		var instancias: int = 1
		if no is MeshInstance3D:
			var mi := no as MeshInstance3D
			mesh = mi.mesh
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
	# 1. Verifica can_instantiate() antes de tudo.
	if SCRIPT_ILHA == null or not SCRIPT_ILHA.can_instantiate():
		_falhar("ilha_farol.gd nao pode ser instanciado (can_instantiate() == false)")
		quit(1)
		return

	# 2. Testa versao completa.
	var ilha: Node3D = SCRIPT_ILHA.new() as Node3D
	ilha.set("longe", false)
	root.add_child(ilha)
	await physics_frame
	await physics_frame
	await physics_frame

	var st_full: Dictionary = _inspecionar_malhas(ilha)
	print("Completa: %d malhas, %d triangulos, area_zero=%d, normais_ruins=%d" % [
		st_full["malhas"], st_full["triangulos"], st_full["area_zero"], st_full["normais_ruins"]
	])
	_verificar(int(st_full["malhas"]) > 0 and int(st_full["malhas"]) <= 12,
		"Malhas fora do limite (<=12): %d" % st_full["malhas"])
	_verificar(int(st_full["triangulos"]) > 1000 and int(st_full["triangulos"]) < 90000,
		"Triangulos da versao completa fora do limite (<90000): %d" % st_full["triangulos"])
	_verificar(int(st_full["area_zero"]) == 0,
		"Triangulos de area zero na versao completa: %d" % st_full["area_zero"])
	_verificar(int(st_full["normais_ruins"]) == 0,
		"Normais nao finitas ou nulas na versao completa: %d" % st_full["normais_ruins"])

	# 3. Marcadores obrigatorios.
	for nome_m: String in ["atracar", "praia", "porta", "topo", "centro"]:
		var m := ilha.get_node_or_null(nome_m)
		_verificar(m is Marker3D, "Marcador ausente ou nao e Marker3D: %s" % nome_m)

	# 4. Corpo proprio `porta` na camada 1 e SpotLight3D sem sombra.
	var porta_corpo := ilha.get_node_or_null("CorpoPorta")
	_verificar(porta_corpo is StaticBody3D, "Corpo StaticBody3D 'porta' ausente")
	if porta_corpo is StaticBody3D:
		_verificar(((porta_corpo as StaticBody3D).collision_layer & 1) != 0,
			"Corpo 'porta' nao esta na camada de colisao 1")

	var achou_spot: bool = false
	var spot_sem_sombra: bool = false
	var pilha_l: Array[Node] = [ilha]
	while not pilha_l.is_empty():
		var no_l: Node = pilha_l.pop_back()
		for f: Node in no_l.get_children():
			pilha_l.append(f)
		if no_l is SpotLight3D:
			achou_spot = true
			spot_sem_sombra = not (no_l as SpotLight3D).shadow_enabled
	_verificar(achou_spot, "SpotLight3D do farol ausente")
	_verificar(spot_sem_sombra, "SpotLight3D deve estar sem sombra (shadow_enabled == false)")

	# 5. Raios de cima ao longo de todo o caminho (atracadouro ate a porta).
	var espaco: PhysicsDirectSpaceState3D = root.get_world_3d().direct_space_state
	var rota: Array[Vector3] = OBRA.ROTA_COMPLETA
	var ultimo_y: float = NAN
	var maior_salto: float = 0.0
	var total_raios: int = 0
	for seg: int in range(rota.size() - 1):
		var a: Vector3 = rota[seg]
		var b: Vector3 = rota[seg + 1]
		var comp_h: float = Vector2(b.x - a.x, b.z - a.z).length()
		var passos: int = maxi(2, ceili(comp_h / 0.35))
		var dir_h := Vector3(b.x - a.x, 0.0, b.z - a.z).normalized()
		var lat := Vector3(-dir_h.z, 0.0, dir_h.x)
		for k: int in range(passos + 1):
			if seg > 0 and k == 0:
				continue
			var t: float = float(k) / float(passos)
			var p: Vector3 = a.lerp(b, t)
			var q := PhysicsRayQueryParameters3D.create(
				Vector3(p.x, 40.0, p.z),
				Vector3(p.x, -5.0, p.z),
				1
			)
			var res: Dictionary = espaco.intersect_ray(q)
			total_raios += 1
			if res.is_empty():
				_falhar("Raio nao encontrou chao no caminho em %s" % str(p))
				continue
			var hit_y: float = (res["position"] as Vector3).y
			if not is_nan(ultimo_y):
				var salto: float = absf(hit_y - ultimo_y)
				maior_salto = maxf(maior_salto, salto)
				if salto > 0.35:
					_falhar("Salto maior que 0.35 m (%.3f m) no caminho em %s" % [salto, str(p)])
			ultimo_y = hit_y
			# Verifica tambem largura livre de 1,4 m (+/- 0,65 m) nos trechos do caminho.
			for desl: float in [-0.65, 0.65]:
				var pl: Vector3 = p + lat * desl
				var ql := PhysicsRayQueryParameters3D.create(
					Vector3(pl.x, 40.0, pl.z),
					Vector3(pl.x, -5.0, pl.z),
					1
				)
				var res_l: Dictionary = espaco.intersect_ray(ql)
				if res_l.is_empty():
					_falhar("Largura livre falhou (sem chao) em %s" % str(pl))
				else:
					var diff_l: float = absf((res_l["position"] as Vector3).y - hit_y)
					if diff_l > 0.35:
						_falhar("Degrau lateral > 0.35 m (%.3f m) em %s" % [diff_l, str(pl)])
	print("Caminho: %d raios centrais, maior salto = %.3f m" % [total_raios, maior_salto])

	# 6. brilho_para varia entre 0 e 1 ao longo da rotacao de 9 s e zera quando apagado.
	var alvo := Vector3(60.0, 1.5, 42.0)
	ilha.set("luz_acesa", true)
	var min_b: float = 1e9
	var max_b: float = -1e9
	for passo: int in range(36):
		ilha._process(0.25)
		var b_val: float = float(ilha.call("brilho_para", alvo))
		_verificar(is_finite(b_val) and b_val >= 0.0 and b_val <= 1.0,
			"brilho_para fora de [0,1]: %s" % str(b_val))
		min_b = minf(min_b, b_val)
		max_b = maxf(max_b, b_val)
	_verificar(min_b <= 0.01, "brilho_para nao chegou perto de 0 (min=%.3f)" % min_b)
	_verificar(max_b >= 0.92, "brilho_para nao chegou perto de 1 (max=%.3f)" % max_b)
	ilha.set("luz_acesa", false)
	var b_off: float = float(ilha.call("brilho_para", alvo))
	_verificar(b_off == 0.0, "brilho_para deve retornar 0.0 com luz_acesa=false (deu %.3f)" % b_off)
	print("Brilho: min=%.3f, max=%.3f, apagado=%.3f" % [min_b, max_b, b_off])

	# 7. Testa versao distante (longe = true, < 4000 triangulos).
	ilha.queue_free()
	await process_frame
	var ilha_longe: Node3D = SCRIPT_ILHA.new() as Node3D
	ilha_longe.set("longe", true)
	root.add_child(ilha_longe)
	await process_frame

	var st_longe: Dictionary = _inspecionar_malhas(ilha_longe)
	print("Longe: %d malhas, %d triangulos, area_zero=%d, normais_ruins=%d" % [
		st_longe["malhas"], st_longe["triangulos"], st_longe["area_zero"], st_longe["normais_ruins"]
	])
	_verificar(int(st_longe["triangulos"]) > 100 and int(st_longe["triangulos"]) < 4000,
		"Triangulos da versao longe fora do limite (<4000): %d" % st_longe["triangulos"])
	_verificar(int(st_longe["area_zero"]) == 0,
		"Triangulos de area zero na versao longe: %d" % st_longe["area_zero"])
	_verificar(int(st_longe["normais_ruins"]) == 0,
		"Normais nao finitas ou nulas na versao longe: %d" % st_longe["normais_ruins"])

	if _falhas.is_empty():
		print("OK: todos os testes de IlhaFarol passaram.")
		quit(0)
	else:
		printerr("TOTAL DE FALHAS: %d" % _falhas.size())
		quit(1)
