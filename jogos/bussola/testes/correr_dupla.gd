extends SceneTree
## godot --headless --fixed-fps 60 --path jogos/bussola --script res://testes/correr_dupla.gd

const _Entradas := preload("res://jogador/entradas.gd")
const _Jogador := preload("res://jogador/jogador.gd")
const _Camera := preload("res://jogador/camera.gd")
const _Companheiro := preload("res://companheiro/companheiro.gd")
const _Dupla := preload("res://dupla/dupla.gd")

var feitos: int = 0
var falhas: int = 0
var _ev_trocou: Array[StringName] = []
var _ev_assobiou: Array[StringName] = []
var _ev_chegou: Array[StringName] = []


func _initialize() -> void:
	_Entradas.garantir_acoes()
	_Dupla.garantir_acoes()
	await _correr()
	print("TESTES DUPLA %d, falhas %d" % [feitos, falhas])
	quit(1 if falhas > 0 else 0)


func ver(cond: bool, nome: String) -> void:
	feitos += 1
	if not cond:
		falhas += 1
		printerr("FALHOU: ", nome)


func _correr() -> void:
	await process_frame
	var lista: Array[String] = [
		"test_troca_e_volta",
		"test_recusa_ativa_falsa_e_outra_camera",
		"test_recusa_no_ar_nadar_e_escalar",
		"test_mico_nas_costas",
		"test_ocupado_fica_no_lugar_5s",
		"test_assobio_traz_o_outro",
		"test_mico_escala_parede_3m_e_nao_escala_comum",
		"test_mico_nao_cai_na_agua",
		"test_40_trocas_seguidas_com_teclas_premidas",
		"test_desligar_a_meio_do_voo",
	]
	for nome: String in lista:
		_soltar_tudo()
		_limpar_eventos()
		var ok: Variant = await call(nome)
		_soltar_tudo()
		if ok != true:
			falhas += 1
			printerr("FALHOU: %s (nao concluiu)" % nome)


func _limpar_eventos() -> void:
	_ev_trocou.clear()
	_ev_assobiou.clear()
	_ev_chegou.clear()


func _avancar(quadros: int) -> void:
	for _i: int in quadros:
		await physics_frame


func _soltar_tudo() -> void:
	var lista_acoes: Array[StringName] = [
		&"mover_esquerda", &"mover_direita", &"mover_frente", &"mover_tras",
		&"saltar", &"correr", &"agir", &"trocar", &"assobiar",
	]
	for acao: StringName in lista_acoes:
		if InputMap.has_action(acao):
			Input.action_release(acao)


func _criar_caixa(pai: Node3D, pos: Vector3, tam: Vector3, grupo: StringName = &"") -> StaticBody3D:
	var corpo: StaticBody3D = StaticBody3D.new()
	corpo.position = pos
	var forma: CollisionShape3D = CollisionShape3D.new()
	var caixa: BoxShape3D = BoxShape3D.new()
	caixa.size = tam
	forma.shape = caixa
	corpo.add_child(forma)
	if grupo != &"":
		corpo.add_to_group(grupo)
	pai.add_child(corpo)
	return corpo


func _criar_jogador(pai: Node3D, pos: Vector3) -> _Jogador:
	var j: _Jogador = _Jogador.new()
	var forma: CollisionShape3D = CollisionShape3D.new()
	var capsula: CapsuleShape3D = CapsuleShape3D.new()
	capsula.radius = 0.35
	capsula.height = 1.8
	forma.shape = capsula
	forma.position = Vector3(0.0, 0.9, 0.0)
	j.add_child(forma)
	var encaixe: Node3D = Node3D.new()
	encaixe.name = "EncaixeCostas"
	encaixe.position = Vector3(0.0, 1.2, 0.25)
	j.add_child(encaixe)
	j.position = pos
	pai.add_child(j)
	j.reset_physics_interpolation()
	return j


func _criar_mico(pai: Node3D, j: Node3D, pos: Vector3) -> _Companheiro:
	var m: _Companheiro = _Companheiro.new()
	var forma: CollisionShape3D = CollisionShape3D.new()
	var capsula: CapsuleShape3D = CapsuleShape3D.new()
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


func _montar_base(pos_menino: Vector3 = Vector3.ZERO, pos_mico: Vector3 = Vector3(2.0, 0.05, 1.2)) -> Dictionary:
	var cena: Node3D = Node3D.new()
	root.add_child(cena)
	_criar_caixa(cena, Vector3(0.0, -0.5, 0.0), Vector3(120.0, 1.0, 120.0))
	var j: _Jogador = _criar_jogador(cena, pos_menino + Vector3(0.0, 0.05, 0.0))
	var cam: _Camera = _Camera.new()
	cam.alvo = j
	cena.add_child(cam)
	var m: _Companheiro = _criar_mico(cena, j, pos_mico)
	m.camera = cam.camera
	var d: _Dupla = _Dupla.new()
	cena.add_child(d)
	d.preparar(j, m, cam)
	d.ativa = true
	d.trocou.connect(func(q: StringName) -> void: _ev_trocou.append(q))
	d.assobiou.connect(func(q: StringName) -> void: _ev_assobiou.append(q))
	d.chegou.connect(func(q: StringName) -> void: _ev_chegou.append(q))
	return {"cena": cena, "menino": j, "mico": m, "cam": cam, "dupla": d}


func _esperar_voo(d: _Dupla, limite: int = 120) -> int:
	var k: int = 0
	while d._voando and k < limite:
		await physics_frame
		k += 1
	return k


func _limpar(cena: Node) -> void:
	cena.queue_free()
	await process_frame


func test_troca_e_volta() -> bool:
	var b: Dictionary = _montar_base()
	var j: _Jogador = b["menino"]
	var m: _Companheiro = b["mico"]
	var cam: _Camera = b["cam"]
	var d: _Dupla = b["dupla"]
	await _avancar(10)

	var dist_menino: float = cam.distancia_base
	var desloc_menino_y: float = cam.deslocamento_alvo.y
	ver(d.atual() == &"menino", "comeca no menino")

	# Troca para o mico
	ver(d.trocar(), "aceita trocar para o mico")
	ver(d._voando and d.atual() == &"menino", "durante o voo controlo ainda nao passou")
	ver(not d.trocar(), "recusa segunda troca durante o voo")
	var quadros_voo: int = await _esperar_voo(d)
	var dur_s: float = float(quadros_voo) / 60.0
	ver(dur_s >= 0.42 and dur_s <= 0.95, "voo dura entre 0.45 e 0.9s (%.2fs)" % dur_s)
	ver(d.atual() == &"mico", "passou controlo ao mico")
	ver(_ev_trocou == [&"mico"], "emitiu sinal trocou(&mico)")
	ver(cam.distancia_base < dist_menino and cam.deslocamento_alvo.y < desloc_menino_y, "camara do mico mais perto e mais baixa")

	# Anda com o mico; menino nao le teclado e fica parado
	var pos_j_antes: Vector3 = j.global_position
	var pos_m_antes: Vector3 = m.global_position
	Input.action_press(&"mover_frente")
	await _avancar(35)
	Input.action_release(&"mover_frente")
	ver(m.global_position.distance_to(pos_m_antes) > 1.5, "mico anda quando controlado")
	ver(j.global_position.distance_to(pos_j_antes) < 0.05 and j.estado == _Jogador.Estado.PARADO, "menino parado e nao le teclado")

	# Volta para o menino
	await _avancar(15)
	ver(d.trocar(), "aceita voltar ao menino")
	await _esperar_voo(d)
	ver(d.atual() == &"menino" and _ev_trocou == [&"mico", &"menino"], "voltou ao menino")
	ver(m.is_physics_processing(), "mico volta ao seguimento normal")

	await _limpar(b["cena"] as Node)
	return true


func test_recusa_ativa_falsa_e_outra_camera() -> bool:
	var b: Dictionary = _montar_base()
	var d: _Dupla = b["dupla"]
	var cena: Node3D = b["cena"]
	await _avancar(8)

	d.ativa = false
	ver(not d.trocar(), "recusa trocar com ativa = false")
	ver(not d.controlar(&"mico"), "recusa controlar(&mico) com ativa = false")

	d.ativa = true
	var cam_extra: Camera3D = Camera3D.new()
	cena.add_child(cam_extra)
	cam_extra.current = true
	await _avancar(2)
	ver(not d.trocar(), "recusa trocar com outra camara ativa")

	d.pode_trocar = func() -> bool: return false
	(b["cam"] as _Camera).camera.current = true
	await _avancar(2)
	ver(not d.trocar(), "recusa quando pode_trocar devolve false")

	await _limpar(cena)
	return true


func test_recusa_no_ar_nadar_e_escalar() -> bool:
	var b: Dictionary = _montar_base()
	var j: _Jogador = b["menino"]
	var d: _Dupla = b["dupla"]
	var cena: Node3D = b["cena"]
	await _avancar(10)

	# 1. Menino no ar
	Input.action_press(&"saltar")
	await _avancar(5)
	Input.action_release(&"saltar")
	ver(not j.is_on_floor() and not d.trocar(), "recusa trocar com menino no ar")
	await _avancar(60)
	ver(j.is_on_floor(), "menino pousou")

	# 2. Menino a nadar
	j.nivel_agua = 2.0
	await _avancar(12)
	ver(j.estado == _Jogador.Estado.NADANDO and not d.trocar(), "recusa trocar com menino a nadar")
	j.nivel_agua = -1000.0
	await _avancar(45)

	# 3. Menino a escalar
	_criar_caixa(cena, Vector3(0.0, 2.0, -1.6), Vector3(4.0, 4.0, 0.5), &"escalavel")
	Input.action_press(&"mover_frente")
	await _avancar(25)
	Input.action_release(&"mover_frente")
	ver(j.estado == _Jogador.Estado.ESCALANDO and not d.trocar(), "recusa trocar com menino a escalar")
	Input.action_press(&"agir")
	await _avancar(3)
	Input.action_release(&"agir")
	await _avancar(55)

	# 4. Mico no ar
	ver(d.trocar(), "troca para o mico no chao")
	await _esperar_voo(d)
	Input.action_press(&"saltar")
	await _avancar(5)
	Input.action_release(&"saltar")
	ver(not d.trocar(), "recusa trocar com mico no ar")
	await _avancar(65)

	await _limpar(cena)
	return true


func test_mico_nas_costas() -> bool:
	var b: Dictionary = _montar_base()
	var m: _Companheiro = b["mico"]
	var d: _Dupla = b["dupla"]
	await _avancar(10)

	# Coloca o mico as costas em terra firme (via no_barco)
	m.no_barco = true
	await _avancar(10)
	ver(m.estado == _Companheiro.Estado.NAS_COSTAS, "mico esta as costas")
	ver(d.trocar(), "trocar com mico as costas e aceite")
	ver(m.estado != _Companheiro.Estado.NAS_COSTAS, "mico desceu das costas primeiro")
	await _esperar_voo(d)
	ver(d.atual() == &"mico", "controlo passou para o mico apos descer")
	m.no_barco = false

	await _limpar(b["cena"] as Node)
	return true


func test_ocupado_fica_no_lugar_5s() -> bool:
	var b: Dictionary = _montar_base(Vector3.ZERO, Vector3(2.0, 0.05, 0.0))
	var j: _Jogador = b["menino"]
	var m: _Companheiro = b["mico"]
	var d: _Dupla = b["dupla"]
	await _avancar(12)

	# Ocupa o mico numa pose e afasta o menino por 5 s (300 quadros)
	m.estado = _Companheiro.Estado.SENTADO
	d.ocupar(&"mico", true)
	var pos_mico_fixa: Vector3 = m.global_position
	Input.action_press(&"mover_frente")
	await _avancar(120)
	Input.action_release(&"mover_frente")
	await _avancar(180)
	ver(m.global_position.distance_to(pos_mico_fixa) < 0.1, "mico ocupado fica no sitio 5s (desloc=%.2f)" % m.global_position.distance_to(pos_mico_fixa))
	ver(m.estado == _Companheiro.Estado.SENTADO, "mico ocupado mantem a pose")

	# Troca para o mico, ocupa o menino e assobia: menino nao sai do lugar
	d.ocupar(&"mico", false)
	ver(d.trocar(), "troca para o mico")
	await _esperar_voo(d)
	d.ocupar(&"menino", true)
	var pos_menino_fixa: Vector3 = j.global_position
	d.assobiar()
	await _avancar(300)
	ver(j.global_position.distance_to(pos_menino_fixa) < 0.1, "menino ocupado fica no sitio 5s mesmo com assobio")

	await _limpar(b["cena"] as Node)
	return true


func test_assobio_traz_o_outro() -> bool:
	var b: Dictionary = _montar_base(Vector3.ZERO, Vector3(8.0, 0.05, 0.0))
	var j: _Jogador = b["menino"]
	var m: _Companheiro = b["mico"]
	var d: _Dupla = b["dupla"]
	await _avancar(5)

	# Troca para o mico e afasta-se, depois assobia para chamar o menino
	ver(d.controlar(&"mico"), "vai para o mico")
	await _esperar_voo(d)
	d.assobiar()
	ver(_ev_assobiou.size() == 1 and _ev_assobiou[0] == &"menino", "emitiu assobiou(&menino)")
	var k: int = 0
	while not _ev_chegou.has(&"menino") and k < 240:
		await physics_frame
		k += 1
	ver(_ev_chegou.has(&"menino"), "menino veio ao assobio e emitiu chegou(&menino)")
	ver(j.global_position.distance_to(m.global_position) < 2.6, "menino chegou perto do mico")

	# Volta ao menino, anda para longe com mico ocupado, desocupa e assobia pelo mico
	ver(d.controlar(&"menino"), "volta ao menino")
	await _esperar_voo(d)
	d.ocupar(&"mico", true)
	Input.action_press(&"mover_frente")
	await _avancar(70)
	Input.action_release(&"mover_frente")
	d.ocupar(&"mico", false)
	d.assobiar()
	ver(_ev_assobiou.has(&"mico"), "emitiu assobiou(&mico)")
	k = 0
	while not _ev_chegou.has(&"mico") and k < 240:
		await physics_frame
		k += 1
	ver(_ev_chegou.has(&"mico"), "mico veio ao assobio e emitiu chegou(&mico)")

	await _limpar(b["cena"] as Node)
	return true


func test_mico_escala_parede_3m_e_nao_escala_comum() -> bool:
	var b: Dictionary = _montar_base(Vector3(6.0, 0.0, 0.0), Vector3(0.0, 0.05, 1.5))
	var m: _Companheiro = b["mico"]
	var cam: _Camera = b["cam"]
	var d: _Dupla = b["dupla"]
	var cena: Node3D = b["cena"]
	# Parede comum de 3 m a esquerda (x = -3.0) e parede escalavel de 3 m com topo amplo a frente (z = -1.5)
	_criar_caixa(cena, Vector3(-2.4, 1.5, 1.5), Vector3(0.6, 3.0, 4.0))
	_criar_caixa(cena, Vector3(0.0, 1.5, -2.5), Vector3(4.0, 3.0, 4.0), &"escalavel")
	await _avancar(10)

	ver(d.controlar(&"mico"), "passa para o mico")
	await _esperar_voo(d)
	cam._guinada = 0.0
	cam.teletransportar()

	# Tenta escalar parede comum (para a esquerda)
	Input.action_press(&"mover_esquerda")
	await _avancar(50)
	Input.action_release(&"mover_esquerda")
	ver(m.global_position.y < 0.7, "nao escala parede comum (y=%.2f)" % m.global_position.y)

	# Escala parede escalavel de 3 m ate chegar ao topo sozinho
	m.global_position = Vector3(0.0, 0.05, 0.6)
	m.reset_physics_interpolation()
	await _avancar(5)
	Input.action_press(&"mover_frente")
	var k: int = 0
	while (m.global_position.y < 2.95 or not m.is_on_floor()) and k < 220:
		await physics_frame
		k += 1
	Input.action_release(&"mover_frente")
	await _avancar(15)
	ver(m.global_position.y >= 2.95 and m.is_on_floor(), "mico escalou parede escalavel de 3m e subiu ao topo (y=%.2f, chao=%s)" % [m.global_position.y, str(m.is_on_floor())])

	await _limpar(cena)
	return true


func test_mico_nao_cai_na_agua() -> bool:
	var cena: Node3D = Node3D.new()
	root.add_child(cena)
	# Margem seca em y=1.0 (z de 0 a 8) e fundo sob agua em y=-2.0 (z < 0), nivel_agua = 0.0
	_criar_caixa(cena, Vector3(0.0, 0.5, 4.0), Vector3(20.0, 1.0, 8.0))
	_criar_caixa(cena, Vector3(0.0, -2.5, -10.0), Vector3(20.0, 1.0, 20.0))
	var j: _Jogador = _criar_jogador(cena, Vector3(3.0, 1.05, 4.0))
	j.nivel_agua = 0.0
	var cam: _Camera = _Camera.new()
	cam.alvo = j
	cena.add_child(cam)
	var m: _Companheiro = _criar_mico(cena, j, Vector3(0.0, 1.05, 2.0))
	m.camera = cam.camera
	var d: _Dupla = _Dupla.new()
	cena.add_child(d)
	d.preparar(j, m, cam)
	d.ativa = true
	await _avancar(12)

	ver(d.controlar(&"mico"), "passa para o mico junto da agua")
	await _esperar_voo(d)
	cam._guinada = 0.0
	cam.teletransportar()

	# Anda direto para a agua (-Z)
	Input.action_press(&"mover_frente")
	await _avancar(75)
	Input.action_release(&"mover_frente")
	await _avancar(15)
	ver(m.global_position.y >= 0.9, "mico volta a ultima posicao seca ao entrar na agua (y=%.2f)" % m.global_position.y)
	ver(m.is_on_floor(), "mico fica assente no chao seco sem atravessar")

	await _limpar(cena)
	return true


func test_40_trocas_seguidas_com_teclas_premidas() -> bool:
	var b: Dictionary = _montar_base()
	var j: _Jogador = b["menino"]
	var m: _Companheiro = b["mico"]
	var d: _Dupla = b["dupla"]
	await _avancar(10)

	# Mantem saltar e agir premidas durante 40 trocas seguidas
	Input.action_press(&"saltar")
	Input.action_press(&"agir")
	await _avancar(3)  # o salto so comeca no passo seguinte
	var k_pouso: int = 0
	while (not j.is_on_floor() or j.estado == _Jogador.Estado.PULANDO) and k_pouso < 140:
		await physics_frame
		k_pouso += 1
	await _avancar(5)
	ver(j.is_on_floor(), "menino pousou mesmo com saltar mantido")

	var trocas_ok: int = 0
	var saltos_indevidos: int = 0
	for _i: int in 40:
		if not d.trocar():
			break
		await _esperar_voo(d, 100)
		await _avancar(2)
		if d.atual() == &"menino" and j.estado == _Jogador.Estado.PULANDO:
			saltos_indevidos += 1
		if d.atual() == &"mico" and m.estado == _Companheiro.Estado.PULANDO:
			saltos_indevidos += 1
		trocas_ok += 1

	Input.action_release(&"saltar")
	Input.action_release(&"agir")
	ver(trocas_ok == 40, "completou 40 trocas seguidas (%d)" % trocas_ok)
	ver(saltos_indevidos == 0, "sem saltos acidentais com tecla ja premida (%d)" % saltos_indevidos)
	ver(not d._voando and d.atual() == &"menino", "estado limpo apos 40 trocas")

	await _limpar(b["cena"] as Node)
	return true


func test_desligar_a_meio_do_voo() -> bool:
	var b: Dictionary = _montar_base(Vector3.ZERO, Vector3(12.0, 0.05, 0.0))
	var j: _Jogador = b["menino"]
	var m: _Companheiro = b["mico"]
	var cam: _Camera = b["cam"]
	var d: _Dupla = b["dupla"]
	await _avancar(10)

	ver(d.trocar(), "inicia voo longo para o mico")
	await _avancar(12)
	ver(d._voando, "esta a meio do voo")
	d.ativa = false
	await _avancar(5)

	ver(not d._voando, "voo cancelado ao desligar ativa")
	ver(d.atual() == &"menino", "controlo devolvido ao menino")
	ver(j.is_physics_processing(), "menino voltou a responder")
	ver(m.is_physics_processing(), "mico voltou ao seguimento")
	ver(cam.is_physics_processing() and cam.alvo == j, "camara devolvida ao menino")

	await _limpar(b["cena"] as Node)
	return true
