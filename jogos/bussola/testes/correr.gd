extends SceneTree
## godot --headless --path jogos/bussola --script res://testes/correr.gd

const _Entradas := preload("res://jogador/entradas.gd")
const _Jogador := preload("res://jogador/jogador.gd")
const _Camera := preload("res://jogador/camera.gd")

var feitos: int = 0
var falhas: int = 0

var _cont_saltou: int = 0
var _ultima_forca_pouso: float = 0.0


func _initialize() -> void:
	_Entradas.garantir_acoes()
	await _correr()
	print("TESTES %d, falhas %d" % [feitos, falhas])
	quit(1 if falhas > 0 else 0)


func ver(cond: bool, nome: String) -> void:
	feitos += 1
	if not cond:
		falhas += 1
		printerr("FALHOU: ", nome)


func _correr() -> void:
	await process_frame
	var lista: Array[String] = [
		"test_acelera_e_trava",
		"test_altura_salto",
		"test_tolerancia_borda",
		"test_planar_cai_mais_devagar",
		"test_nadar_nao_afunda",
		"test_escalar_gasta_folego_e_cai",
		"test_degrau_sobe",
		"test_camera_nao_atravessa_parede",
		"test_entradas_toque",
	]
	for nome: String in lista:
		_soltar_tudo()
		var ok: Variant = await call(nome)
		_soltar_tudo()
		if ok != true:
			falhas += 1
			printerr("FALHOU: %s (nao concluiu)" % nome)


func _avancar(quadros: int) -> void:
	for _i: int in quadros:
		await physics_frame


func _soltar_tudo() -> void:
	for acao: StringName in [
		&"mover_esquerda", &"mover_direita", &"mover_frente", &"mover_tras",
		&"saltar", &"correr", &"agir",
		&"camera_esquerda", &"camera_direita", &"camera_cima", &"camera_baixo",
		&"camera_centralizar",
	]:
		if InputMap.has_action(acao):
			Input.action_release(acao)


func _criar_caixa(pai: Node3D, pos: Vector3, tam: Vector3, grupo: StringName = &"") -> StaticBody3D:
	var corpo := StaticBody3D.new()
	corpo.position = pos
	var forma := CollisionShape3D.new()
	var caixa := BoxShape3D.new()
	caixa.size = tam
	forma.shape = caixa
	corpo.add_child(forma)
	if grupo != &"":
		corpo.add_to_group(grupo)
	pai.add_child(corpo)
	return corpo


func _criar_jogador(pai: Node3D, pos: Vector3) -> _Jogador:
	var j := _Jogador.new()
	var forma := CollisionShape3D.new()
	var capsula := CapsuleShape3D.new()
	capsula.radius = 0.35
	capsula.height = 1.8
	forma.shape = capsula
	forma.position = Vector3(0.0, 0.9, 0.0)
	j.add_child(forma)
	var visual := Node3D.new()
	visual.name = "Corpo"
	j.add_child(visual)
	j.position = pos
	pai.add_child(j)
	j.reset_physics_interpolation()
	return j


func _limpar(cena: Node) -> void:
	cena.queue_free()
	await process_frame


func _ao_saltar() -> void:
	_cont_saltou += 1


func _ao_pousar(forca: float) -> void:
	_ultima_forca_pouso = forca


func test_acelera_e_trava() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)
	_criar_caixa(cena, Vector3(0.0, -0.5, 0.0), Vector3(60.0, 1.0, 60.0))
	var j: _Jogador = _criar_jogador(cena, Vector3(0.0, 0.05, 0.0))
	await _avancar(10)
	ver(j.is_on_floor() and j.estado == _Jogador.Estado.PARADO, "pousa parado")

	Input.action_press(&"mover_frente")
	await _avancar(3)
	ver(j.velocidade_plana > 0.3 and j.velocidade_plana < j.velocidade_andar, "acelera gradualmente")

	await _avancar(20)
	ver(j.velocidade_plana > 4.5 and j.estado == _Jogador.Estado.ANDANDO, "atinge velocidade de andar")

	Input.action_press(&"correr")
	await _avancar(20)
	ver(j.velocidade_plana > 7.5 and j.estado == _Jogador.Estado.CORRENDO, "correr acelera acima de andar")

	Input.action_release(&"mover_frente")
	Input.action_release(&"correr")
	await _avancar(3)
	ver(j.velocidade_plana < j.velocidade_correr, "comeca a travar")

	await _avancar(25)
	ver(j.velocidade_plana < 0.05 and j.estado == _Jogador.Estado.PARADO, "trava ate parar")

	await _limpar(cena)
	return true


func test_altura_salto() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)
	_criar_caixa(cena, Vector3(0.0, -0.5, 0.0), Vector3(40.0, 1.0, 40.0))
	var j: _Jogador = _criar_jogador(cena, Vector3(0.0, 0.05, 0.0))
	_cont_saltou = 0
	_ultima_forca_pouso = 0.0
	j.saltou.connect(_ao_saltar)
	j.pousou.connect(_ao_pousar)
	await _avancar(10)

	# Salto curto
	Input.action_press(&"saltar")
	var altura_curta: float = 0.0
	for i: int in 50:
		if i == 3:
			Input.action_release(&"saltar")
		await physics_frame
		altura_curta = maxf(altura_curta, j.global_position.y)
		if i > 6 and j.is_on_floor():
			break
	ver(_cont_saltou == 1, "sinal saltou disparou")
	ver(_ultima_forca_pouso > 1.0, "sinal pousou disparou com forca")

	# Salto cheio
	Input.action_press(&"saltar")
	var altura_cheia: float = 0.0
	for i: int in 75:
		if i == 24:
			Input.action_release(&"saltar")
		await physics_frame
		altura_cheia = maxf(altura_cheia, j.global_position.y)
		if i > 26 and j.is_on_floor():
			break
	ver(altura_cheia > 1.7 and altura_cheia < 2.6, "altura do salto dentro do esperado (%.2f)" % altura_cheia)
	ver(altura_cheia > altura_curta + 0.4, "salto variavel: cheio (%.2f) > curto (%.2f)" % [altura_cheia, altura_curta])

	# Pedido antecipado (buffer)
	Input.action_press(&"saltar")
	await _avancar(3)
	Input.action_release(&"saltar")
	var pediu_antes: bool = false
	for _i: int in 60:
		await physics_frame
		if not pediu_antes and j.velocity.y < 0.0 and j.global_position.y < 0.35:
			Input.action_press(&"saltar")
			pediu_antes = true
		elif pediu_antes and _cont_saltou >= 4:
			break
	Input.action_release(&"saltar")
	ver(_cont_saltou == 4, "pedido antecipado executa salto ao pousar (%d)" % _cont_saltou)

	await _limpar(cena)
	return true


func test_tolerancia_borda() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)
	_criar_caixa(cena, Vector3(0.0, 1.5, 0.0), Vector3(4.0, 1.0, 4.0))
	var j: _Jogador = _criar_jogador(cena, Vector3(0.0, 2.05, -1.2))
	await _avancar(10)
	ver(j.is_on_floor(), "comeca na plataforma")

	Input.action_press(&"mover_frente")
	var saiu: bool = false
	for _i: int in 45:
		await physics_frame
		if not j.is_on_floor():
			saiu = true
			break
	ver(saiu, "saiu da borda")

	# 4 quadros (~0,067 s) fora da borda ainda permitem saltar
	await _avancar(4)
	Input.action_press(&"saltar")
	await _avancar(3)
	ver(j.velocity.y > 5.0 and j.estado == _Jogador.Estado.PULANDO, "tolerancia na borda permite salto no ar")
	Input.action_release(&"saltar")
	Input.action_release(&"mover_frente")

	await _limpar(cena)
	return true


func test_planar_cai_mais_devagar() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)
	var j_normal: _Jogador = _criar_jogador(cena, Vector3(-4.0, 40.0, 0.0))
	await _avancar(90)
	var queda_normal: float = 40.0 - j_normal.global_position.y
	var vel_normal: float = -j_normal.velocity.y
	j_normal.queue_free()
	await process_frame

	var j_planar: _Jogador = _criar_jogador(cena, Vector3(4.0, 40.0, 0.0))
	await _avancar(4)
	Input.action_press(&"saltar")
	await _avancar(86)
	var queda_planar: float = 40.0 - j_planar.global_position.y
	var vel_planar: float = -j_planar.velocity.y
	ver(j_planar.estado == _Jogador.Estado.PLANANDO, "entra em estado PLANANDO")
	ver(vel_planar < vel_normal * 0.35, "planar reduz velocidade de queda (%.2f vs %.2f)" % [vel_planar, vel_normal])
	ver(queda_planar < queda_normal * 0.4, "planar cai menos distancia (%.2f vs %.2f)" % [queda_planar, queda_normal])
	Input.action_release(&"saltar")

	await _limpar(cena)
	return true


func test_nadar_nao_afunda() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)
	_criar_caixa(cena, Vector3(0.0, -10.5, 0.0), Vector3(40.0, 1.0, 40.0))
	var j: _Jogador = _criar_jogador(cena, Vector3(0.0, 1.0, 0.0))
	j.nivel_agua = 0.0
	await _avancar(120)
	ver(j.estado == _Jogador.Estado.NADANDO, "entra em estado NADANDO")
	ver(j.global_position.y > j.nivel_agua - j.profundidade_nado - 0.5, "nadar nao afunda (y=%.2f)" % j.global_position.y)

	Input.action_press(&"mover_frente")
	await _avancar(45)
	Input.action_release(&"mover_frente")
	ver(j.global_position.z < -1.0, "desloca na agua")
	ver(j.global_position.y > j.nivel_agua - j.profundidade_nado - 0.5, "continua flutuando ao nadar (y=%.2f)" % j.global_position.y)

	await _limpar(cena)
	return true


func test_escalar_gasta_folego_e_cai() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)
	_criar_caixa(cena, Vector3(0.0, -0.5, 0.0), Vector3(20.0, 1.0, 20.0))
	_criar_caixa(cena, Vector3(0.0, 10.0, -2.0), Vector3(6.0, 20.0, 1.0), &"escalavel")
	var j: _Jogador = _criar_jogador(cena, Vector3(0.0, 0.05, -0.8))
	j.folego_maximo = 30.0
	j.folego = 30.0
	await _avancar(10)

	Input.action_press(&"mover_frente")
	await _avancar(35)
	ver(j.estado == _Jogador.Estado.ESCALANDO, "agarra parede escalavel")
	ver(j.global_position.y > 0.5, "sobe na parede (y=%.2f)" % j.global_position.y)
	ver(j.folego < 28.0, "escalar gasta folego (%.1f)" % j.folego)

	for _i: int in 140:
		await physics_frame
		if j.folego <= 0.01:
			break
	ver(j.folego <= 0.01, "folego chega a zero (%.2f)" % j.folego)

	await _avancar(12)
	ver(j.estado != _Jogador.Estado.ESCALANDO and j.velocity.y < -0.5, "cai da parede quando folego zera")
	Input.action_release(&"mover_frente")

	await _limpar(cena)
	return true


func test_degrau_sobe() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)
	_criar_caixa(cena, Vector3(0.0, -0.5, 0.0), Vector3(20.0, 1.0, 20.0))
	_criar_caixa(cena, Vector3(0.0, 0.15, -3.0), Vector3(6.0, 0.30, 4.0))
	var j: _Jogador = _criar_jogador(cena, Vector3(0.0, 0.05, 0.5))
	await _avancar(10)

	Input.action_press(&"mover_frente")
	await _avancar(60)
	Input.action_release(&"mover_frente")
	ver(j.global_position.z < -1.5, "atravessa o degrau sem travar (z=%.2f)" % j.global_position.z)
	ver(j.global_position.y >= 0.25 and j.global_position.y <= 0.40, "sobe degrau de 0,3 m (y=%.2f)" % j.global_position.y)
	ver(j.is_on_floor(), "pousado em cima do degrau")

	await _limpar(cena)
	return true


func test_camera_nao_atravessa_parede() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)
	_criar_caixa(cena, Vector3(0.0, -0.5, 0.0), Vector3(30.0, 1.0, 30.0))
	var parede: StaticBody3D = _criar_caixa(cena, Vector3(0.0, 3.0, 2.5), Vector3(10.0, 6.0, 1.0))
	var j: _Jogador = _criar_jogador(cena, Vector3(0.0, 0.05, 0.0))
	var cam := _Camera.new()
	cam.alvo = j
	cam.distancia_base = 5.0
	cena.add_child(cam)
	await _avancar(20)

	ver(cam.camera.global_position.z < 2.0, "camera fica antes da parede (z=%.2f)" % cam.camera.global_position.z)
	ver(cam.distancia_efetiva() < 2.3, "braco encurta com parede (%.2f)" % cam.distancia_efetiva())

	# Sem parede, distancia abre ao correr e responde ao zoom
	parede.queue_free()
	await _avancar(25)
	var dist_parado: float = cam.braco.spring_length
	ver(cam.distancia_efetiva() > 4.2, "sem parede braco volta a abrir (%.2f)" % cam.distancia_efetiva())

	Input.action_press(&"mover_frente")
	Input.action_press(&"correr")
	await _avancar(30)
	ver(cam.braco.spring_length > dist_parado + 0.5, "distancia abre ao correr (%.2f vs %.2f)" % [cam.braco.spring_length, dist_parado])
	Input.action_release(&"mover_frente")
	Input.action_release(&"correr")

	cam.ajustar_zoom(-1.5)
	ver(is_equal_approx(cam.distancia_base, 3.5), "zoom ajusta distancia base")

	await _limpar(cena)
	return true


func test_entradas_toque() -> bool:
	var e := _Entradas.new()
	root.add_child(e)
	await process_frame
	ver(InputMap.has_action(&"saltar") and InputMap.has_action(&"agir"), "acoes criadas no InputMap")
	ver(not e.controles_toque_visiveis(), "controles de toque ocultos sem ecra tatil")

	e.forcar_toque = true
	await process_frame
	ver(e.controles_toque_visiveis(), "controles de toque visiveis quando ativados")

	var tam: Vector2 = root.get_visible_rect().size
	var esq: Vector2 = tam * Vector2(0.2, 0.6)
	var dir: Vector2 = tam * Vector2(0.8, 0.4)

	var t0 := InputEventScreenTouch.new()
	t0.index = 0
	t0.position = esq
	t0.pressed = true
	root.push_input(t0, true)

	var d0 := InputEventScreenDrag.new()
	d0.index = 0
	d0.position = esq + Vector2(0.0, -200.0)
	d0.relative = Vector2(0.0, -200.0)
	root.push_input(d0, true)
	ver(e.direcao_toque.y < -0.9, "analogico esquerdo move para frente")

	var t1 := InputEventScreenTouch.new()
	t1.index = 1
	t1.position = dir
	t1.pressed = true
	root.push_input(t1, true)

	var d1 := InputEventScreenDrag.new()
	d1.index = 1
	d1.position = dir + Vector2(60.0, 0.0)
	d1.relative = Vector2(60.0, 0.0)
	root.push_input(d1, true)
	ver(e.consumir_arrasto_camera().x > 50.0, "arrasto direito move camera")

	var s0 := InputEventScreenTouch.new()
	s0.index = 0
	s0.position = esq
	s0.pressed = false
	root.push_input(s0, true)
	ver(e.direcao_toque == Vector2.ZERO, "soltar analogico zera direcao")

	await _limpar(e)
	return true
