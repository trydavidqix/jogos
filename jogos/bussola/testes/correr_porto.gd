extends SceneTree
## godot --headless --fixed-fps 60 --path jogos/bussola --script res://testes/correr_porto.gd
var feitos := 0
var falhas := 0
func ver(ok: bool, nome: String) -> void:
	feitos += 1
	if not ok: falhas += 1; printerr("FALHOU ", nome)
func _initialize() -> void:
	await process_frame
	var p: Node3D = load("res://mundo/porto.tscn").instantiate(); root.add_child(p)
	for i in 12: await physics_frame
	p.vila.menino.position = Vector3(-28, p.vila.altura(-28, -20) + .1, -20)  # longe, para ninguem parar a olhar
	var visto := {}; var pior := {}
	for m: Morador in p.moradores: visto[m.name] = {}; pior[m.name] = 0.0
	for i in 3600:
		await physics_frame
		for m: Morador in p.moradores:
			var q := m.global_position; pior[m.name] = maxf(pior[m.name], absf(q.y - p.vila.altura(q.x, q.z)))
			for k in m.pontos_passeio.size():
				if Vector2(q.x - m.pontos_passeio[k].x, q.z - m.pontos_passeio[k].z).length() < .6: visto[m.name][k] = true
	for m: Morador in p.moradores:
		ver(visto[m.name].size() == m.pontos_passeio.size(), "%s chega a todos os pontos: %s em %s" % [m.name, visto[m.name].keys(), m.global_position])
		ver(pior[m.name] < .25, "%s sempre no chao: %.2f" % [m.name, pior[m.name]])
	p.vila.mudar(true)
	for i in 90: await physics_frame
	var y := {}
	for m: Morador in p.moradores: y[m.name] = m.global_position.y; ver(not m.visible, "%s escondido" % m.name)
	for i in 60: await physics_frame
	for m: Morador in p.moradores: ver(absf(m.global_position.y - y[m.name]) < .01, "%s nao cai" % m.name)
	p.vila.mudar(false)
	for i in 60: await physics_frame
	for m: Morador in p.moradores: ver(m.visible and m.is_on_floor(), "%s de volta" % m.name)
	print("TESTES PORTO %d, falhas %d" % [feitos, falhas]); quit(1 if falhas else 0)
