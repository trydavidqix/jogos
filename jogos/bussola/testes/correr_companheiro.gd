extends SceneTree
## godot --headless --path jogos/bussola --script res://testes/correr_companheiro.gd

const _Entradas := preload("res://jogador/entradas.gd")
const _Jogador := preload("res://jogador/jogador.gd")
const _Camera := preload("res://jogador/camera.gd")
const _Companheiro := preload("res://companheiro/companheiro.gd")
const _Barco := preload("res://barco/barco.gd")

var feitos: int = 0
var falhas: int = 0
var _cont_subiu: int = 0
var _cont_desceu: int = 0


func _initialize() -> void:
	_Entradas.garantir_acoes()
	await _correr()
	print("TESTES COMPANHEIRO %d, falhas %d" % [feitos, falhas])
	quit(1 if falhas > 0 else 0)


func ver(cond: bool, nome: String) -> void:
	feitos += 1
	if not cond:
		falhas += 1
		printerr("FALHOU: ", nome)


func _correr() -> void:
	await process_frame
	var lista: Array[String] = [
		"test_segue_lado_atras_e_corre",
		"test_nao_bloqueia_nem_tapa_camera",
		"test_passeia_e_senta_quando_parado",
		"test_salta_degrau_e_desnivel",
		"test_sobe_costas_e_desce",
		"test_reaparece_fora_da_camera",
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
	var encaixe := Node3D.new()
	encaixe.name = "EncaixeCostas"
	encaixe.position = Vector3(0.0, 1.2, 0.25)
	j.add_child(encaixe)
	j.position = pos
	pai.add_child(j)
	j.reset_physics_interpolation()
	return j


func _criar_mico(pai: Node3D, j: Node3D, pos: Vector3) -> _Companheiro:
	var m := _Companheiro.new()
	var forma := CollisionShape3D.new()
	var capsula := CapsuleShape3D.new()
	capsula.radius = 0.24
	capsula.height = 0.7
	forma.shape = capsula
	forma.position = Vector3(0.0, 0.35, 0.0)
	m.add_child(forma)
	m.jogador = j
	m.encaixe_costas = j.get_node_or_null("EncaixeCostas") as Node3D
	m.position = pos
	pai.add_child(m)
	m.reset_physics_interpolation()
	return m


func _limpar(cena: Node) -> void:
	cena.queue_free()
	await process_frame


func _ao_subir() -> void:
	_cont_subiu += 1


func _ao_descer() -> void:
	_cont_desceu += 1


func test_segue_lado_atras_e_corre() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)
	_criar_caixa(cena, Vector3(0.0, -0.5, 0.0), Vector3(80.0, 1.0, 80.0))
	var j: _Jogador = _criar_jogador(cena, Vector3(0.0, 0.05, 0.0))
	var m: _Companheiro = _criar_mico(cena, j, Vector3(0.0, 0.05, 7.0))
	await _avancar(22)
	ver(m.estado == _Companheiro.Estado.CORRENDO and m.velocidade_plana > 5.5, "corre para apanhar o menino")

	await _avancar(90)
	var rel: Vector3 = m.global_position - j.global_position
	ver(rel.z > 0.2 and absf(rel.x) > 0.4, "para ao lado e um pouco atras (%.2f, %.2f)" % [rel.x, rel.z])
	ver(m.velocidade_plana < 0.3, "para quando chega perto")
	ver(m.olhar_para.distance_to(j.global_position + Vector3.UP * 1.4) < 0.2, "olha para o menino")
	ver(m.get_node_or_null("Corpo") != null, "possui no filho Corpo")

	await _limpar(cena)
	return true


func test_nao_bloqueia_nem_tapa_camera() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)
	_criar_caixa(cena, Vector3(0.0, -0.5, 0.0), Vector3(60.0, 1.0, 60.0))
	var j: _Jogador = _criar_jogador(cena, Vector3(0.0, 0.05, 0.0))
	var cam := _Camera.new()
	cam.alvo = j
	cena.add_child(cam)
	# Coloca o mico bem no meio da frente do menino
	var m: _Companheiro = _criar_mico(cena, j, Vector3(0.0, 0.05, -0.9))
	m.camera = cam.camera
	await _avancar(5)

	ver((j.collision_mask & m.collision_layer) == 0, "camada de colisao do mico nao bloqueia o menino")
	Input.action_press(&"mover_frente")
	await _avancar(50)
	Input.action_release(&"mover_frente")
	ver(j.global_position.z < -3.0, "menino passa sem ser bloqueado pelo mico (z=%.2f)" % j.global_position.z)

	await _avancar(45)
	var a := Vector2(cam.camera.global_position.x, cam.camera.global_position.z)
	var b := Vector2(j.global_position.x, j.global_position.z)
	var p := Vector2(m.global_position.x, m.global_position.z)
	var dist_linha: float = _Companheiro._dist_ponto_segmento(p, a, b)
	ver(dist_linha > 0.7, "mico nao fica na linha da camera (dist=%.2f)" % dist_linha)

	await _limpar(cena)
	return true


func test_passeia_e_senta_quando_parado() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)
	_criar_caixa(cena, Vector3(0.0, -0.5, 0.0), Vector3(40.0, 1.0, 40.0))
	var j: _Jogador = _criar_jogador(cena, Vector3(0.0, 0.05, 0.0))
	var m: _Companheiro = _criar_mico(cena, j, Vector3(1.4, 0.05, 1.1))
	m.tempo_passear = 0.4
	m.tempo_sentar = 1.4

	var viu_passeando: bool = false
	for _i: int in 95:
		await physics_frame
		if m.estado == _Companheiro.Estado.PASSEANDO:
			viu_passeando = true
	ver(viu_passeando, "passeia por perto quando o menino esta parado")

	await _avancar(30)
	ver(m.estado == _Companheiro.Estado.SENTADO, "senta-se passado um tempo (estado=%d)" % m.estado)

	await _limpar(cena)
	return true


func test_salta_degrau_e_desnivel() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)
	# Chao inicial, degrau de 0,3 m, depois vao de 1,2 m ate a plataforma do menino
	_criar_caixa(cena, Vector3(0.0, -0.5, 2.0), Vector3(8.0, 1.0, 8.0))
	_criar_caixa(cena, Vector3(0.0, 0.15, -1.0), Vector3(8.0, 0.30, 2.0))
	_criar_caixa(cena, Vector3(0.0, -0.2, -8.2), Vector3(10.0, 1.0, 10.0))
	var j: _Jogador = _criar_jogador(cena, Vector3(0.0, 0.35, -5.5))
	var m: _Companheiro = _criar_mico(cena, j, Vector3(0.0, 0.05, 2.0))

	var saltou_no_caminho: bool = false
	for _i: int in 140:
		await physics_frame
		if m.estado == _Companheiro.Estado.PULANDO:
			saltou_no_caminho = true
	ver(saltou_no_caminho, "salta desnivel no caminho")
	ver(m.global_position.z < -2.8 and m.global_position.y >= 0.2, "sobe degrau e atravessa vao (y=%.2f, z=%.2f)" % [m.global_position.y, m.global_position.z])

	await _limpar(cena)
	return true


func test_sobe_costas_e_desce() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)
	_criar_caixa(cena, Vector3(0.0, -0.5, 0.0), Vector3(40.0, 1.0, 40.0))
	var j: _Jogador = _criar_jogador(cena, Vector3(0.0, 0.05, 0.0))
	var m: _Companheiro = _criar_mico(cena, j, Vector3(1.4, 0.05, 1.0))
	_cont_subiu = 0
	_cont_desceu = 0
	m.subiu.connect(_ao_subir)
	m.desceu.connect(_ao_descer)
	await _avancar(10)

	# 1. Nadar -> sobe para o encaixe das costas
	j.nivel_agua = 2.0
	await _avancar(25)
	ver(m.estado == _Companheiro.Estado.NAS_COSTAS and _cont_subiu == 1, "sobe nas costas ao nadar")
	var encaixe: Node3D = j.get_node("EncaixeCostas") as Node3D
	ver(m.global_position.distance_to(encaixe.global_position) < 0.25, "fica preso no no de encaixe")

	# Sai da agua e pousa -> desce
	j.nivel_agua = -1000.0
	await _avancar(45)
	ver(m.estado != _Companheiro.Estado.NAS_COSTAS and _cont_desceu == 1, "desce das costas ao voltar ao chao")

	# 2. Entrar no barco -> sobe nas costas automaticamente
	var barco := _Barco.new()
	var forma_b := CollisionShape3D.new()
	var caixa_b := BoxShape3D.new()
	caixa_b.size = Vector3(1.6, 0.8, 3.0)
	forma_b.shape = caixa_b
	barco.add_child(forma_b)
	barco.position = Vector3(1.5, 0.0, 0.0)
	barco.altura_mar = func(_p: Vector3, _t: float) -> float: return 0.0
	cena.add_child(barco)
	await _avancar(5)

	barco.embarcar(j)
	await _avancar(15)
	ver(m.estado == _Companheiro.Estado.NAS_COSTAS and _cont_subiu == 2, "sobe nas costas ao entrar no barco")
	barco.desembarcar()
	await _avancar(30)
	ver(m.estado != _Companheiro.Estado.NAS_COSTAS and _cont_desceu == 2, "desce ao sair do barco")

	# 3. Planar -> sobe nas costas
	j.global_position = Vector3(0.0, 25.0, 0.0)
	j.reset_physics_interpolation()
	await _avancar(14)  # passa o tempo de borda, senao conta como salto
	Input.action_press(&"saltar")
	await _avancar(18)
	Input.action_release(&"saltar")
	ver(m.estado == _Companheiro.Estado.NAS_COSTAS and _cont_subiu == 3, "sobe nas costas ao planar")

	await _limpar(cena)
	return true


func test_reaparece_fora_da_camera() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)
	_criar_caixa(cena, Vector3(0.0, -0.5, 0.0), Vector3(120.0, 1.0, 120.0))
	var j: _Jogador = _criar_jogador(cena, Vector3(0.0, 0.05, 0.0))
	var cam := _Camera.new()
	cam.alvo = j
	cena.add_child(cam)
	# Mico longe demais
	var m: _Companheiro = _criar_mico(cena, j, Vector3(45.0, 0.05, 0.0))
	m.camera = cam.camera
	await _avancar(5)

	ver(m.global_position.distance_to(j.global_position) < 12.0, "reaparece perto quando longe demais")
	var atras_cam: bool = (m.global_position - cam.camera.global_position).dot(-cam.camera.global_basis.z) < 0.0
	ver(atras_cam or not cam.camera.is_position_in_frustum(m.global_position), "reaparece fora da vista da camera")

	# Preso numa caixa fechada -> reaparece fora da vista
	m.tempo_preso_reaparecer = 0.5
	_criar_caixa(cena, Vector3(0.0, 1.5, -10.0), Vector3(4.0, 3.0, 0.4))
	_criar_caixa(cena, Vector3(0.0, 1.5, -6.0), Vector3(4.0, 3.0, 0.4))
	_criar_caixa(cena, Vector3(-2.0, 1.5, -8.0), Vector3(0.4, 3.0, 4.0))
	_criar_caixa(cena, Vector3(2.0, 1.5, -8.0), Vector3(0.4, 3.0, 4.0))
	m.global_position = Vector3(0.0, 0.05, -8.0)
	m.reset_physics_interpolation()
	await _avancar(80)
	ver(m.global_position.z > -5.0, "escapa reaparecendo quando fica preso (z=%.2f)" % m.global_position.z)

	await _limpar(cena)
	return true
