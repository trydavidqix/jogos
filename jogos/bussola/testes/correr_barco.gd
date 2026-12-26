extends SceneTree
## godot --headless --path jogos/bussola --script res://testes/correr_barco.gd

const _Entradas := preload("res://jogador/entradas.gd")
const _Jogador := preload("res://jogador/jogador.gd")
const _Camera := preload("res://jogador/camera.gd")
const _Vento := preload("res://barco/vento.gd")
const _Barco := preload("res://barco/barco.gd")

var feitos: int = 0
var falhas: int = 0
var _embarques: int = 0
var _desembarques: int = 0


func _initialize() -> void:
	_Entradas.garantir_acoes()
	await _correr()
	print("TESTES BARCO %d, falhas %d" % [feitos, falhas])
	quit(1 if falhas > 0 else 0)


func ver(cond: bool, nome: String) -> void:
	feitos += 1
	if not cond:
		falhas += 1
		printerr("FALHOU: ", nome)


func _correr() -> void:
	await process_frame
	var lista: Array[String] = [
		"test_velas_e_inercia",
		"test_vento_favor_e_contra_vento",
		"test_leme_e_inclinacao_curva",
		"test_flutuacao_ondas_e_nao_vira",
		"test_encalha_praia_sem_prender",
		"test_entrar_sair_e_alvo_camera",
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


func _criar_barco(pai: Node3D, pos: Vector3, v: _Vento) -> _Barco:
	var b := _Barco.new()
	var forma := CollisionShape3D.new()
	var caixa := BoxShape3D.new()
	caixa.size = Vector3(1.6, 0.8, 3.0)
	forma.shape = caixa
	forma.position = Vector3(0.0, 0.1, 0.0)
	b.add_child(forma)
	b.vento = v
	b.controle_direto = true
	b.altura_mar = func(_p: Vector3, _t: float) -> float: return 0.0
	b.position = pos
	pai.add_child(b)
	b.reset_physics_interpolation()
	return b


func _criar_jogador(pai: Node3D, pos: Vector3) -> _Jogador:
	var j := _Jogador.new()
	var forma := CollisionShape3D.new()
	var capsula := CapsuleShape3D.new()
	capsula.radius = 0.35
	capsula.height = 1.8
	forma.shape = capsula
	forma.position = Vector3(0.0, 0.9, 0.0)
	j.add_child(forma)
	j.position = pos
	pai.add_child(j)
	j.reset_physics_interpolation()
	return j


func _limpar(cena: Node) -> void:
	cena.queue_free()
	await process_frame


func _ao_embarcar(_o: Node3D) -> void:
	_embarques += 1


func _ao_desembarcar(_o: Node3D) -> void:
	_desembarques += 1


func test_velas_e_inercia() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)
	var v := _Vento.new()
	v.definir(Vector3.FORWARD, 8.0)
	cena.add_child(v)
	var b: _Barco = _criar_barco(cena, Vector3.ZERO, v)
	await _avancar(5)
	ver(b.posicao_vela == _Barco.PosicaoVela.RECOLHIDA, "comeca com vela recolhida")

	# Sobe para meia vela
	Input.action_press(&"mover_frente")
	await _avancar(2)
	Input.action_release(&"mover_frente")
	ver(b.posicao_vela == _Barco.PosicaoVela.MEIA, "sobe para meia vela")
	await _avancar(75)
	var vel_meia: float = b.velocidade_plana
	ver(vel_meia > 3.5, "meia vela move o barco (%.2f)" % vel_meia)

	# Sobe para vela cheia
	Input.action_press(&"mover_frente")
	await _avancar(2)
	Input.action_release(&"mover_frente")
	ver(b.posicao_vela == _Barco.PosicaoVela.CHEIA, "sobe para vela cheia")
	await _avancar(75)
	var vel_cheia: float = b.velocidade_plana
	ver(vel_cheia > vel_meia + 2.0, "vela cheia mais rapida que meia (%.2f vs %.2f)" % [vel_cheia, vel_meia])

	# Recolhe a vela -> inercia mantem deslizando antes de parar
	b.definir_vela(_Barco.PosicaoVela.RECOLHIDA)
	await _avancar(12)
	ver(b.velocidade_plana > vel_cheia * 0.6, "inercia mantem movimento ao baixar vela (%.2f)" % b.velocidade_plana)

	await _limpar(cena)
	return true


func test_vento_favor_e_contra_vento() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)
	var v := _Vento.new()
	v.definir(Vector3.FORWARD, 8.0)
	cena.add_child(v)

	# A favor do vento (-Z)
	var b_favor: _Barco = _criar_barco(cena, Vector3.ZERO, v)
	b_favor.definir_vela(_Barco.PosicaoVela.CHEIA)
	await _avancar(140)
	var vel_favor: float = b_favor.velocidade_plana

	# Contra-vento (+Z enquanto proa aponta -Z): anda devagar, mas anda sempre
	v.definir(Vector3.BACK, 8.0)
	var b_contra: _Barco = _criar_barco(cena, Vector3(10.0, 0.0, 0.0), v)
	b_contra.definir_vela(_Barco.PosicaoVela.CHEIA)
	await _avancar(110)
	var vel_contra: float = b_contra.velocidade_plana

	ver(vel_contra > 2.0, "contra-vento ainda anda (%.2f)" % vel_contra)
	ver(vel_contra < vel_favor * 0.6, "contra-vento e mais devagar que a favor (%.2f vs %.2f)" % [vel_contra, vel_favor])
	ver(b_contra.global_position.z < -2.0, "contra-vento avanca na direcao da proa (z=%.2f)" % b_contra.global_position.z)

	await _limpar(cena)
	return true


func test_leme_e_inclinacao_curva() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)
	var v := _Vento.new()
	v.definir(Vector3.FORWARD, 8.0)
	cena.add_child(v)
	var b: _Barco = _criar_barco(cena, Vector3.ZERO, v)
	b.definir_vela(_Barco.PosicaoVela.CHEIA)
	await _avancar(40)

	var guinada_antes: float = b.rotation.y
	Input.action_press(&"mover_direita")
	await _avancar(45)
	Input.action_release(&"mover_direita")
	ver(b.rotation.y < guinada_antes - 0.3, "leme vira o barco para a direita (%.2f)" % b.rotation.y)
	ver(absf(b.rotation.z) > 0.05, "barco inclina na curva (roll=%.2f)" % b.rotation.z)

	await _limpar(cena)
	return true


func test_flutuacao_ondas_e_nao_vira() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)
	var v := _Vento.new()
	v.definir(Vector3.FORWARD, 8.0)
	cena.add_child(v)
	var b: _Barco = _criar_barco(cena, Vector3(0.0, 2.0, 0.0), v)
	# Onda exagerada de 3 m para testar estabilidade e limite de inclinacao
	b.altura_mar = func(pos: Vector3, tempo: float) -> float:
		return sin(pos.z * 0.8 + tempo * 3.0) * 1.5 + cos(pos.x * 0.9 + tempo * 2.5) * 1.2

	var max_arf: float = 0.0
	var max_ader: float = 0.0
	var min_up_y: float = 1.0
	for _i: int in 120:
		await physics_frame
		max_arf = maxf(max_arf, absf(b.rotation.x))
		max_ader = maxf(max_ader, absf(b.rotation.z))
		min_up_y = minf(min_up_y, b.global_basis.y.y)

	ver(max_arf > 0.08 and max_ader > 0.08, "acompanha inclinacao das ondas (%.2f, %.2f)" % [max_arf, max_ader])
	ver(min_up_y > 0.75, "nunca vira mesmo em ondas grandes (up.y=%.2f)" % min_up_y)

	await _limpar(cena)
	return true


func test_encalha_praia_sem_prender() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)
	var v := _Vento.new()
	v.definir(Vector3.FORWARD, 8.0)
	cena.add_child(v)

	# Rampa de praia subindo suavemente em -Z (linha d'agua em z=-5)
	var praia := StaticBody3D.new()
	var forma := CollisionShape3D.new()
	var caixa := BoxShape3D.new()
	caixa.size = Vector3(20.0, 1.0, 20.0)
	forma.shape = caixa
	praia.add_child(forma)
	praia.position = Vector3(0.0, -0.5, -5.0)
	praia.rotation.x = deg_to_rad(10.0)
	cena.add_child(praia)

	var b: _Barco = _criar_barco(cena, Vector3(0.0, 0.0, 1.0), v)
	b.definir_vela(_Barco.PosicaoVela.CHEIA)
	await _avancar(170)
	var z_encalhe: float = b.global_position.z
	ver(b.encalhado, "encalha suavemente na praia (y=%.2f, z=%.2f)" % [b.global_position.y, z_encalhe])
	ver(b.velocidade_plana < 1.5, "desacelera no encalhe (vel=%.2f)" % b.velocidade_plana)

	# Recolhe vela e da re para desencalhar sem ficar preso
	b.definir_vela(_Barco.PosicaoVela.RECOLHIDA)
	Input.action_press(&"mover_tras")
	await _avancar(90)
	Input.action_release(&"mover_tras")
	ver(b.global_position.z > z_encalhe + 1.5, "desencalha com re sem ficar preso (%.2f -> %.2f)" % [z_encalhe, b.global_position.z])

	await _limpar(cena)
	return true


func test_entrar_sair_e_alvo_camera() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)
	var v := _Vento.new()
	v.definir(Vector3.FORWARD, 8.0)
	cena.add_child(v)
	var chao := StaticBody3D.new()
	var fc := CollisionShape3D.new()
	var cb := BoxShape3D.new()
	cb.size = Vector3(20.0, 1.0, 20.0)
	fc.shape = cb
	chao.add_child(fc)
	chao.position = Vector3(0.0, -0.5, 5.0)
	cena.add_child(chao)

	var b: _Barco = _criar_barco(cena, Vector3(0.0, 0.0, 0.0), v)
	b.controle_direto = false
	var j: _Jogador = _criar_jogador(cena, Vector3(1.8, 0.05, 0.0))
	var cam := _Camera.new()
	cam.alvo = b.alvo_camera
	cena.add_child(cam)

	_embarques = 0
	_desembarques = 0
	b.embarcou.connect(_ao_embarcar)
	b.desembarcou.connect(_ao_desembarcar)
	await _avancar(8)

	ver(b.alvo_camera != null, "expoe alvo_camera para a camera")
	ver(not b.ocupado(), "comeca vazio")

	Input.action_press(&"agir")
	await _avancar(3)
	Input.action_release(&"agir")
	await _avancar(2)
	ver(b.ocupado() and _embarques == 1, "entra no barco com agir")
	ver(bool(j.get_meta(&"no_barco", false)), "marca jogador no_barco")

	Input.action_press(&"agir")
	await _avancar(3)
	Input.action_release(&"agir")
	await _avancar(2)
	ver(not b.ocupado() and _desembarques == 1, "sai do barco com agir")
	ver(not bool(j.get_meta(&"no_barco", false)), "limpa marca no_barco ao sair")

	await _limpar(cena)
	return true
