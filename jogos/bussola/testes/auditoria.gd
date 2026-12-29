extends SceneTree
## Inspetor de defeitos: anda por todo o chao alcancavel de um lugar e compara o que se ve com o que bate.
## godot --headless --fixed-fps 60 --path . --script res://testes/auditoria.gd -- <vila|quarto|farol|torre|cidade> <saida.json>
## ATRAVESSA: passa por dentro de algo visivel. INVISIVEL: bate onde nao ha nada. CHAO: pe enterrado ou no ar. AGUA: nao consegue sair.
const VISTO := 1 << 19
const IGNORA := ["Mar", "Serras", "Erva", "Capim", "Prado", "Folha", "Fumaca", "Feixe", "Halo", "Copa", "Ceu", "Agua", "Espuma"]
const PASSO := .5
var d: Node3D
var m: CharacterBody3D
var e: PhysicsDirectSpaceState3D
var nomes := {}

func _initialize() -> void: ir.call_deferred()

func quadros(n: int) -> void: for i in n: await physics_frame

func raio(a: Vector3, b: Vector3, camada: int) -> Dictionary:
	var r := PhysicsRayQueryParameters3D.create(a, b, camada); r.exclude = [m.get_rid(), d.vila.mico.get_rid()]; r.hit_back_faces = true; return e.intersect_ray(r)

func molde(raiz: Node) -> int:
	var n := 0
	for q: MeshInstance3D in raiz.find_children("*", "MeshInstance3D", true, false):
		if q.mesh == null or not q.is_visible_in_tree() or IGNORA.any(func(x: String) -> bool: return str(q.get_path()).to_lower().contains(x.to_lower())): continue
		var pai: Node = q; var gente := false
		while pai and pai != raiz: gente = gente or pai is CharacterBody3D; pai = pai.get_parent()
		if gente: continue
		var f := q.mesh.create_trimesh_shape(); if f == null: continue
		var b := StaticBody3D.new(); b.collision_layer = VISTO; b.collision_mask = 0; var c := CollisionShape3D.new(); c.shape = f; b.add_child(c); root.add_child(b); b.global_transform = q.global_transform; nomes[b.get_instance_id()] = str(q.name); n += 1
	return n

func junta(l: Array) -> Array:
	var g := {}
	for x: Array in l:
		var k := "%s|%d|%d" % [x[1], roundi(x[0].x / 2.0), roundi(x[0].z / 2.0)]
		if not g.has(k): g[k] = [x[0], x[1], 0]
		g[k][2] += 1
	var r := g.values(); r.sort_custom(func(a: Array, b: Array) -> bool: return a[2] > b[2])
	return r.map(func(a: Array) -> Dictionary: return {"onde": [snappedf(a[0].x, .1), snappedf(a[0].y, .1), snappedf(a[0].z, .1)], "peca": a[1], "vezes": a[2]})

func ir() -> void:
	var arg := OS.get_cmdline_user_args(); var z := StringName(arg[0]); d = load("res://mundo/dev.tscn").instantiate(); root.add_child(d); await quadros(20); m = d.vila.menino
	for i in d.LUGARES.size(): if d.LUGARES[i][1] == z: await d.ir(i); break
	await quadros(60); d.dupla.ativa = false; e = d.get_world_3d().direct_space_state; var pecas := molde(d.zonas[z]); await quadros(3)
	var ini := m.global_position; var vistos := {Vector2i.ZERO: ini}; var fila: Array[Vector2i] = [Vector2i.ZERO]; var atrav := []; var invis := []; var chao := []; var margem := []
	while not fila.is_empty() and vistos.size() < 9000:
		var k: Vector2i = fila.pop_front(); var p: Vector3 = vistos[k]
		var v := raio(p + Vector3.UP * .9, p + Vector3.DOWN * 1.2, VISTO)
		if not v.is_empty() and absf(v.position.y - p.y) > .14: chao.append([p, "%s %+.2f" % [nomes.get(v.collider_id, "?"), snappedf(p.y - v.position.y, .1)]])
		for w: Vector2i in [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1)]:
			var dir := Vector3(w.x, 0, w.y); var bate := false; var ve := {}
			for h: float in [.45, .8, 1.05]:
				bate = bate or not raio(p + Vector3.UP * h, p + Vector3.UP * h + dir * PASSO, 1).is_empty()
				if ve.is_empty(): ve = raio(p + Vector3.UP * h, p + Vector3.UP * h + dir * PASSO, VISTO)
			if bate:
				var perto := false
				for h: float in [.15, .45, .8, 1.05, 1.3]: perto = perto or not raio(p + Vector3.UP * h - dir * .1, p + Vector3.UP * h + dir * (PASSO + .5), VISTO).is_empty()
				if not perto: invis.append([p + dir * PASSO, "parede"])
				continue
			var q := k + w; if vistos.has(q): continue
			var a := p + dir * PASSO; var s := raio(a + Vector3.UP * .5, a + Vector3.DOWN * 1.3, 1)
			if s.is_empty() or s.position.y < -.35:
				if p.y < 3.0: margem.append([p, a + dir * 1.6])
				continue
			if not ve.is_empty(): atrav.append([ve.position, nomes.get(ve.collider_id, "?")])
			vistos[q] = s.position; fila.append(q)
	var agua := []; var provados := 0
	if z in [&"vila", &"farol", &"cidade"]:
		var salto := maxi(margem.size() / 24, 1); d.vila.mico.global_position = ini + Vector3.UP * 40.0; d.vila.mico.process_mode = Node.PROCESS_MODE_DISABLED
		for i in range(0, margem.size(), salto):
			var t: Array = margem[i]; var b: Vector3 = t[1]; b.y = -.5; var para: Vector3 = t[0] - t[1]; provados += 1
			d.poe(b, atan2(-para.x, -para.z)); await quadros(12); Input.action_press(&"mover_frente"); var saiu := false
			for f in 300:
				if f % 40 == 20: Input.action_press(&"saltar")
				if f % 40 == 26: Input.action_release(&"saltar")
				await physics_frame
				if m.is_on_floor() and m.global_position.y > .15: saiu = true; break
			Input.action_release(&"mover_frente"); Input.action_release(&"saltar"); await quadros(4)
			if not saiu: agua.append({"de": [snappedf(b.x, .1), snappedf(b.z, .1)], "ficou": [snappedf(m.global_position.x, .1), snappedf(m.global_position.y, .1), snappedf(m.global_position.z, .1)]})
	var alturas := {}
	if z in [&"quarto", &"torre"]:
		var y0 := ini.y
		for ix in range(-50, 51): for iz in range(-50, 51):
			var a := ini + Vector3(ix * .1, 1.9, iz * .1); var s := raio(a, a + Vector3.DOWN * 2.2, VISTO)
			if not s.is_empty() and s.position.y > y0 + .12: var k := snappedf(s.position.y - y0, .1); alturas[k] = alturas.get(k, 0) + 1
	var r := {"lugar": z, "pecas": pecas, "chao_andado": vistos.size(), "ATRAVESSA": junta(atrav), "INVISIVEL": junta(invis), "CHAO": junta(chao), "agua_provados": provados, "AGUA": agua, "alturas_dm2": alturas}
	FileAccess.open(arg[1], FileAccess.WRITE).store_string(JSON.stringify(r, " ")); print("AUDITORIA %s chao %d atravessa %d invisivel %d chao %d agua %d/%d" % [z, vistos.size(), atrav.size(), invis.size(), chao.size(), agua.size(), provados]); quit()
