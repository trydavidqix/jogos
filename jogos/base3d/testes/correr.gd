extends SceneTree
## godot --headless --path . --script res://testes/correr.gd

var falhas := 0
var feitos := 0


func _initialize() -> void:
	_correr()


func ver(cond: bool, nome: String) -> void:
	feitos += 1
	if not cond:
		falhas += 1
		printerr("FALHOU: ", nome)


func toque(dedo: int, pos: Vector2, baixo: bool) -> void:
	var e := InputEventScreenTouch.new()
	e.index = dedo
	e.position = pos
	e.pressed = baixo
	root.push_input(e, true)


func arrasto(dedo: int, pos: Vector2, rel: Vector2) -> void:
	var e := InputEventScreenDrag.new()
	e.index = dedo
	e.position = pos
	e.relative = rel
	root.push_input(e, true)


func _testar_toque(j: CharacterBody3D) -> void:
	var tam := root.get_visible_rect().size
	var esq := tam * Vector2(0.2, 0.6)
	var dir := tam * Vector2(0.8, 0.6)
	var rot := j.rotation.y
	toque(0, esq, true)
	toque(1, dir, true)
	arrasto(0, esq + Vector2(0, -300), Vector2(0, -300))
	ver(j.direcao_toque.is_equal_approx(Vector2(0, -1)), "dedo esquerdo anda, com limite")
	ver(is_equal_approx(j.rotation.y, rot), "dedo esquerdo nao roda")
	arrasto(1, dir + Vector2(100, 0), Vector2(100, 0))
	ver(j.rotation.y < rot, "dedo direito roda ao mesmo tempo")
	toque(1, dir, false)
	ver(j.direcao_toque.length() > 0.9, "soltar o direito nao trava")
	toque(0, esq, false)
	ver(j.direcao_toque == Vector2.ZERO, "soltar o esquerdo para")
	j.rotation.y = rot


func _correr() -> void:
	var q: GDScript = load("res://scripts/qualidade.gd")
	ver(is_equal_approx(q.proxima_escala(1.0, 40.0, 60.0), 0.9), "baixa com fps fraco")
	ver(is_equal_approx(q.proxima_escala(0.6, 20.0, 60.0), 0.6), "respeita minimo")
	ver(is_equal_approx(q.proxima_escala(1.0, 60.0, 60.0), 1.0), "respeita maximo")
	var cena: Node = load("res://cenas/patio.tscn").instantiate()
	root.add_child(cena)
	for i in 30:
		await physics_frame
	var j: CharacterBody3D = cena.get_node("Jogador")
	ver(j.is_on_floor() and absf(j.position.y) < 0.1, "jogador pousa no chao")
	_testar_toque(j)
	var antes := j.position
	j.direcao_toque = Vector2(0, -1)
	for i in 60:
		await physics_frame
	ver(j.position.distance_to(antes) > 1.5, "joystick anda")
	j.rotation.y = PI
	for i in 420:
		await physics_frame
	ver(absf(j.position.z) < 7.0 and absf(j.position.x) < 7.0, "muros travam")
	j.direcao_toque = Vector2.ZERO
	ver(cena.total == 3 and cena.acesas == 0, "3 lanternas apagadas")
	for l: Area3D in get_nodes_in_group("lanterna"):
		j.global_position = Vector3(l.global_position.x * 0.8, 0.05, l.global_position.z * 0.8)
		j.reset_physics_interpolation()
		for i in 12:
			await physics_frame
	ver(cena.completo(), "aproximar acende todas (%d)" % cena.acesas)
	print("TESTES %d, falhas %d" % [feitos, falhas])
	quit(1 if falhas else 0)
