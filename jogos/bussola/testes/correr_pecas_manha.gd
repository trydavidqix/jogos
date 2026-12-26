extends SceneTree
## Teste headless de MaletaPesca (A), MontagemLinha (B) e RefeicaoBarco (C).
## Sai com código 1 em qualquer falha.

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
		"faces_invertidas": 0,
		"luzes": 0,
		"luzes_sombra": 0,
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
				var cruz: Vector3 = (b - a).cross(c - a)
				if cruz.length_squared() <= 1e-12:
					stats["area_zero"] = int(stats["area_zero"]) + 1
					continue
				if norms.size() == verts.size():
					# Em Godot (CW = frente), (c - a).cross(b - a) = -cruz deve apontar no mesmo sentido da normal.
					var n_med: Vector3 = norms[i0] + norms[i1] + norms[i2]
					if (-cruz).dot(n_med) < 0.0:
						stats["faces_invertidas"] = int(stats["faces_invertidas"]) + 1
	return stats


func _cor_media_malha(mi: MeshInstance3D) -> Color:
	var arr: Array = mi.mesh.surface_get_arrays(0)
	var cols: PackedColorArray = arr[Mesh.ARRAY_COLOR]
	if cols.is_empty():
		return Color.BLACK
	var r: float = 0.0
	var g: float = 0.0
	var b: float = 0.0
	for c: Color in cols:
		r += c.r
		g += c.g
		b += c.b
	var inv: float = 1.0 / float(cols.size())
	return Color(r * inv, g * inv, b * inv)


func _rodar() -> void:
	var dir_base: String = "res://mundo/manha"
	var sc_obra := load(dir_base.path_join("obra_maleta.gd")) as Script
	var sc_maleta := load(dir_base.path_join("maleta.gd")) as Script
	var sc_montagem := load(dir_base.path_join("montagem.gd")) as Script
	var sc_refeicao := load(dir_base.path_join("refeicao.gd")) as Script

	# 1. load e can_instantiate() primeiro.
	for par: Array in [
		["obra_maleta.gd", sc_obra],
		["maleta.gd", sc_maleta],
		["montagem.gd", sc_montagem],
		["refeicao.gd", sc_refeicao],
	]:
		var sc: Script = par[1]
		if sc == null or not sc.can_instantiate():
			_falhar("%s falhou load/can_instantiate()" % String(par[0]))
			quit(1)
			return

	var total_luzes: int = 0

	# === TESTE A: MaletaPesca ===
	var maleta: Node3D = sc_maleta.new() as Node3D
	root.add_child(maleta)
	await process_frame

	var st_a: Dictionary = _inspecionar(maleta)
	total_luzes += int(st_a["luzes"])
	print("A MaletaPesca: %d malhas, %d tris, area_zero=%d, normais=%d, inv=%d, luzes=%d" % [
		st_a["malhas"], st_a["triangulos"], st_a["area_zero"],
		st_a["normais_ruins"], st_a["faces_invertidas"], st_a["luzes"]
	])
	_verificar(int(st_a["triangulos"]) > 500 and int(st_a["triangulos"]) <= 24000, "A triangulos fora do limite (<=24000): %d" % st_a["triangulos"])
	_verificar(int(st_a["area_zero"]) == 0, "A triangulos de area zero: %d" % st_a["area_zero"])
	_verificar(int(st_a["normais_ruins"]) == 0, "A normais invalidas: %d" % st_a["normais_ruins"])
	_verificar(int(st_a["faces_invertidas"]) == 0, "A faces viradas ao contrario: %d" % st_a["faces_invertidas"])
	_verificar(int(st_a["luzes"]) == 0, "A nao deve ter luzes: %d" % st_a["luzes"])

	# Marcadores obrigatórios de A.
	for nm_m: String in ["camera", "mao_e", "mao_d"]:
		_verificar(maleta.get_node_or_null(nm_m) is Marker3D, "A marcador ausente: %s" % nm_m)
	var m_cam: Marker3D = maleta.get_node("camera") as Marker3D
	var dist_cam: float = m_cam.position.distance_to(Vector3(0.0, 0.085, 0.0))
	_verificar(absf(dist_cam - 0.62) < 0.03, "A marcador camera fora de 0,62 m: %.3f" % dist_cam)

	# Nomes exatos das 11 peças separadas.
	var nomes_pecas: Array = [
		"linha0", "linha1",
		"anzol0", "anzol1", "anzol2",
		"boia0", "boia1", "boia2",
		"isca0", "isca1", "isca2",
	]
	var y_base_pecas: Dictionary = {}
	for np: String in nomes_pecas:
		var mi := maleta.get_node_or_null(np) as MeshInstance3D
		_verificar(mi != null and mi.mesh != null, "A peca ausente ou sem malha: %s" % np)
		if mi != null:
			y_base_pecas[np] = mi.position.y

	# Testa abrir(true) -> 108 graus em 0,7 s + sinal abriu.
	var abriu_flag: Array = [false]
	maleta.connect("abriu", func() -> void: abriu_flag[0] = true)
	maleta.call("abrir", true)
	for _k: int in range(8):
		maleta._process(0.1)
	var pivo: Node3D = maleta.get_node_or_null("TampaPivo") as Node3D
	_verificar(pivo != null, "A TampaPivo ausente")
	_verificar(bool(abriu_flag[0]), "A sinal 'abriu' nao foi emitido apos 0,7 s")
	if pivo != null:
		var ang_deg: float = rad_to_deg(pivo.rotation.x)
		_verificar(absf(ang_deg - 108.0) < 0.5, "A angulo da tampa aberta != 108 graus: %.2f" % ang_deg)

	# Testa realca, troca de realce, tira e repor.
	var p_boia0: MeshInstance3D = maleta.get_node("boia0") as MeshInstance3D
	var p_isca2: MeshInstance3D = maleta.get_node("isca2") as MeshInstance3D
	maleta.call("realca", "boia0")
	_verificar(absf(p_boia0.position.y - (float(y_base_pecas["boia0"]) + 0.03)) < 0.002, "A realca('boia0') nao subiu 3 cm")
	_verificar(p_boia0.material_overlay != null, "A realca('boia0') sem brilho")
	maleta.call("realca", "isca2")
	_verificar(absf(p_boia0.position.y - float(y_base_pecas["boia0"])) < 0.002, "A peca anterior nao voltou ao trocar realce")
	_verificar(p_boia0.material_overlay == null, "A peca anterior manteve brilho")
	_verificar(absf(p_isca2.position.y - (float(y_base_pecas["isca2"]) + 0.03)) < 0.002, "A realca('isca2') nao subiu 3 cm")
	maleta.call("tira", "isca2")
	_verificar(not p_isca2.visible, "A tira('isca2') nao escondeu a peca")
	maleta.call("repor")
	for np: String in nomes_pecas:
		var mi := maleta.get_node(np) as MeshInstance3D
		_verificar(mi.visible, "A repor() nao restaurou visibilidade de %s" % np)
		_verificar(absf(mi.position.y - float(y_base_pecas[np])) < 0.002, "A repor() nao restaurou altura de %s" % np)

	# Testa fechar(false) e verifica que a tampa fecha sem atravessar nenhuma peça.
	maleta.call("abrir", false)
	for _k: int in range(8):
		maleta._process(0.1)
	if pivo != null:
		_verificar(absf(pivo.rotation.x) < 0.01, "A tampa nao fechou a 0 graus: %.3f" % pivo.rotation.x)
		var y_dobradica: float = pivo.position.y # 0.118 m (plano inferior de fechamento da tampa).
		for np: String in nomes_pecas:
			var mi := maleta.get_node(np) as MeshInstance3D
			var aabb: AABB = mi.mesh.get_aabb()
			var y_min: float = mi.position.y + aabb.position.y
			var y_max: float = mi.position.y + aabb.position.y + aabb.size.y
			var x_min: float = mi.position.x + aabb.position.x
			var x_max: float = mi.position.x + aabb.position.x + aabb.size.x
			var z_min: float = mi.position.z + aabb.position.z
			var z_max: float = mi.position.z + aabb.position.z + aabb.size.z
			_verificar(y_min >= 0.064, "A peca %s atravessa o fundo da bandeja (y_min=%.4f)" % [np, y_min])
			_verificar(y_max < y_dobradica - 0.002, "A peca %s ultrapassa plano de fechamento da tampa (y_max=%.4f >= %.4f)" % [np, y_max, y_dobradica])
			_verificar(x_min > -0.218 and x_max < 0.218, "A peca %s sai das paredes X (%.4f..%.4f)" % [np, x_min, x_max])
			_verificar(z_min > -0.138 and z_max < 0.138, "A peca %s sai das paredes Z (%.4f..%.4f)" % [np, z_min, z_max])

	maleta.queue_free()
	await process_frame

	# === TESTE B: MontagemLinha ===
	var montagem: Node3D = sc_montagem.new() as Node3D
	root.add_child(montagem)
	await process_frame

	var pronta_flag: Array = [false]
	montagem.connect("ficou_pronta", func() -> void: pronta_flag[0] = true)

	# poe deve recusar ordem errada!
	_verificar(not bool(montagem.call("poe", "chumbinho", 0)), "B aceitou chumbinho antes da boia")
	_verificar(not bool(montagem.call("poe", "anzol", 0)), "B aceitou anzol antes da boia")
	_verificar(not bool(montagem.call("poe", "isca", 0)), "B aceitou isca antes da boia")
	_verificar(not bool(montagem.call("completa")), "B reportou completa() antes de montar")

	# 1. boia
	_verificar(bool(montagem.call("poe", "boia", 0)), "B recusou boia na 1a etapa")
	for _k: int in range(6):
		montagem._process(0.1)
	_verificar(not bool(montagem.call("poe", "anzol", 1)), "B aceitou anzol antes do chumbinho")
	_verificar(not bool(montagem.call("poe", "boia", 1)), "B aceitou segunda boia")

	# 2. chumbinho
	_verificar(bool(montagem.call("poe", "chumbinho", 0)), "B recusou chumbinho na 2a etapa")
	for _k: int in range(6):
		montagem._process(0.1)
	_verificar(not bool(montagem.call("poe", "isca", 0)), "B aceitou isca antes do anzol")

	# 3. anzol
	_verificar(bool(montagem.call("poe", "anzol", 1)), "B recusou anzol na 3a etapa")
	for _k: int in range(6):
		montagem._process(0.1)
	_verificar(not bool(montagem.call("completa")), "B reportou completa() sem isca")

	# 4. isca
	_verificar(bool(montagem.call("poe", "isca", 1)), "B recusou isca na 4a etapa")
	for _k: int in range(6):
		montagem._process(0.1)
	_verificar(bool(montagem.call("completa")), "B nao ficou completa() apos as 4 pecas")
	_verificar(bool(pronta_flag[0]), "B sinal 'ficou_pronta' nao foi emitido")
	_verificar(not bool(montagem.call("poe", "isca", 2)), "B aceitou peca extra apos completa")

	var st_b: Dictionary = _inspecionar(montagem)
	total_luzes += int(st_b["luzes"])
	print("B MontagemLinha: %d malhas, %d tris, area_zero=%d, normais=%d, inv=%d, luzes=%d" % [
		st_b["malhas"], st_b["triangulos"], st_b["area_zero"],
		st_b["normais_ruins"], st_b["faces_invertidas"], st_b["luzes"]
	])
	_verificar(int(st_b["triangulos"]) > 200 and int(st_b["triangulos"]) <= 6000, "B triangulos fora do limite (<=6000): %d" % st_b["triangulos"])
	_verificar(int(st_b["area_zero"]) == 0, "B triangulos de area zero: %d" % st_b["area_zero"])
	_verificar(int(st_b["normais_ruins"]) == 0, "B normais invalidas: %d" % st_b["normais_ruins"])
	_verificar(int(st_b["faces_invertidas"]) == 0, "B faces viradas ao contrario: %d" % st_b["faces_invertidas"])
	_verificar(int(st_b["luzes"]) == 0, "B nao deve ter luzes: %d" % st_b["luzes"])

	montagem.queue_free()
	await process_frame

	# === TESTE C: RefeicaoBarco ===
	var refeicao: Node3D = sc_refeicao.new() as Node3D
	root.add_child(refeicao)
	await process_frame

	var st_c: Dictionary = _inspecionar(refeicao)
	total_luzes += int(st_c["luzes"])
	print("C RefeicaoBarco: %d malhas, %d tris, area_zero=%d, normais=%d, inv=%d, luzes=%d (sombra=%d)" % [
		st_c["malhas"], st_c["triangulos"], st_c["area_zero"],
		st_c["normais_ruins"], st_c["faces_invertidas"], st_c["luzes"], st_c["luzes_sombra"]
	])
	_verificar(int(st_c["triangulos"]) > 500 and int(st_c["triangulos"]) <= 18000, "C triangulos fora do limite (<=18000): %d" % st_c["triangulos"])
	_verificar(int(st_c["area_zero"]) == 0, "C triangulos de area zero: %d" % st_c["area_zero"])
	_verificar(int(st_c["normais_ruins"]) == 0, "C normais invalidas: %d" % st_c["normais_ruins"])
	_verificar(int(st_c["faces_invertidas"]) == 0, "C faces viradas ao contrario: %d" % st_c["faces_invertidas"])
	_verificar(int(st_c["luzes"]) == 1, "C deve ter exatamente 1 luz: %d" % st_c["luzes"])
	_verificar(int(st_c["luzes_sombra"]) == 0, "C luz nao deve ter sombra: %d" % st_c["luzes_sombra"])
	_verificar(total_luzes <= 1, "Orcamento global de luzes (<=1) excedido: %d" % total_luzes)

	# Marcadores obrigatórios de C.
	for nm_c: String in ["menino", "mico", "camera"]:
		_verificar(refeicao.get_node_or_null(nm_c) is Marker3D, "C marcador ausente: %s" % nm_c)

	# Testa acende(true/false).
	var luz: OmniLight3D = refeicao.get_node_or_null("LuzBrasa") as OmniLight3D
	var fumo: CPUParticles3D = refeicao.get_node_or_null("Fumo") as CPUParticles3D
	_verificar(luz != null and fumo != null, "C LuzBrasa ou Fumo ausente")
	refeicao.call("acende", true)
	refeicao._process(0.25)
	if luz != null and fumo != null:
		_verificar(luz.light_energy > 0.5 and fumo.emitting, "C acende(true) nao acendeu brasa/fumo")
	refeicao.call("acende", false)
	if luz != null and fumo != null:
		_verificar(luz.light_energy == 0.0 and not fumo.emitting, "C acende(false) nao apagou brasa/fumo")

	# Testa assa(t) nos extremos (0 e 1, e clamp de valores fora do intervalo).
	var peixe_espeto: Node3D = refeicao.get_node("PeixeEspeto") as Node3D
	var peixe_mi: MeshInstance3D = peixe_espeto.get_node("Peixe") as MeshInstance3D
	refeicao.call("assa", -0.5)
	refeicao.call("assa", 0.0)
	var cor_cru: Color = _cor_media_malha(peixe_mi)
	refeicao.call("assa", 1.5)
	refeicao.call("assa", 1.0)
	var cor_assado: Color = _cor_media_malha(peixe_mi)
	# Em prateado (0.0) o azul é próximo do vermelho; em dourado (1.0) R - B cresce bastante!
	var calor_cru: float = cor_cru.r - cor_cru.b
	var calor_assado: float = cor_assado.r - cor_assado.b
	_verificar(calor_assado > calor_cru + 0.15, "C assa(0..1) nao esquentou cor do peixe de prateado para dourado (cru=%.3f, ass=%.3f)" % [calor_cru, calor_assado])

	# Testa serve() e come(t) nos extremos (0.0, 0.5, 1.0).
	var carne1: MeshInstance3D = refeicao.get_node("Carne1") as MeshInstance3D
	var carne2: MeshInstance3D = refeicao.get_node("Carne2") as MeshInstance3D
	var esp1: MeshInstance3D = refeicao.get_node("Espinha1") as MeshInstance3D
	var esp2: MeshInstance3D = refeicao.get_node("Espinha2") as MeshInstance3D
	_verificar(peixe_espeto.visible and not carne1.visible and not esp1.visible, "C estado inicial antes de serve() incorreto")

	refeicao.call("serve")
	_verificar(not peixe_espeto.visible, "C serve() nao tirou peixe da grelha")
	_verificar(carne1.visible and carne2.visible and esp1.visible and esp2.visible, "C serve() nao colocou pedacos nas duas tigelas")

	refeicao.call("come", 0.0)
	var esc0: float = carne1.scale.x
	refeicao.call("come", 0.5)
	var esc_meio: float = carne1.scale.x
	_verificar(esc_meio < esc0 - 0.15 and carne1.visible and carne2.visible, "C come(0.5) nao diminuiu os pedacos")
	refeicao.call("come", 1.0)
	_verificar(not carne1.visible and not carne2.visible, "C come(1.0) nao escondeu a carne")
	_verificar(esp1.visible and esp2.visible, "C come(1.0) nao deixou as espinhas visiveis")

	refeicao.queue_free()
	await process_frame

	if _falhas.is_empty():
		print("OK: todos os testes de MaletaPesca, MontagemLinha e RefeicaoBarco passaram.")
		quit(0)
	else:
		printerr("TOTAL DE FALHAS: %d" % _falhas.size())
		quit(1)
