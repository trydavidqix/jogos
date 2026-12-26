extends SceneTree
## godot --headless --path jogos/bussola --script res://testes/correr_morador.gd

const _Morador := preload("res://personagens/morador.gd")
const _Animador := preload("res://personagens/animador.gd")

var feitos: int = 0
var falhas: int = 0
var _cont_acenou: int = 0


func _initialize() -> void:
	await _correr()
	print("TESTES MORADOR %d, falhas %d" % [feitos, falhas])
	quit(1 if falhas > 0 else 0)


func ver(cond: bool, nome: String) -> void:
	feitos += 1
	if not cond:
		falhas += 1
		printerr("FALHOU: ", nome)


func _correr() -> void:
	await process_frame
	var lista: Array[String] = [
		"test_passeia_entre_pontos",
		"test_para_vira_acena_uma_vez_e_retoma",
		"test_nao_atravessa_parede_e_preso_muda_ponto",
		"test_animador_escolhe_clipes_morador",
	]
	for nome: String in lista:
		var ok: Variant = await call(nome)
		if ok != true:
			falhas += 1
			printerr("FALHOU: %s (nao concluiu)" % nome)


func _avancar_fisica(quadros: int) -> void:
	for _i: int in quadros:
		await physics_frame


func _avancar_quadros(quadros: int) -> void:
	for _i: int in quadros:
		await process_frame


func _criar_caixa(pai: Node3D, pos: Vector3, tam: Vector3) -> StaticBody3D:
	var corpo := StaticBody3D.new()
	corpo.position = pos
	var forma := CollisionShape3D.new()
	var caixa := BoxShape3D.new()
	caixa.size = tam
	forma.shape = caixa
	corpo.add_child(forma)
	pai.add_child(corpo)
	return corpo


func _criar_morador(pai: Node3D, pos: Vector3, com_animador: bool = false) -> Array:
	var m := _Morador.new()
	var forma := CollisionShape3D.new()
	var capsula := CapsuleShape3D.new()
	capsula.radius = 0.28
	capsula.height = 1.6
	forma.shape = capsula
	forma.position = Vector3(0.0, 0.8, 0.0)
	m.add_child(forma)

	var corpo := Node3D.new()
	corpo.name = "Corpo"
	m.add_child(corpo)

	var anim: _Animador = null
	if com_animador:
		var ap := AnimationPlayer.new()
		var lib := AnimationLibrary.new()
		for nome_str: String in ["parado", "andar", "acenar", "sentar"]:
			var clipe := Animation.new()
			clipe.length = 0.8
			clipe.loop_mode = Animation.LOOP_LINEAR
			lib.add_animation(StringName(nome_str), clipe)
		ap.add_animation_library(&"", lib)
		corpo.add_child(ap)
		anim = _Animador.new()
		m.add_child(anim)

	m.position = pos
	pai.add_child(m)
	m.reset_physics_interpolation()
	return [m, anim]


func _limpar(cena: Node) -> void:
	cena.queue_free()
	await process_frame


func _ao_acenar() -> void:
	_cont_acenou += 1


func test_passeia_entre_pontos() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)
	_criar_caixa(cena, Vector3(0.0, -0.5, 0.0), Vector3(40.0, 1.0, 40.0))

	var m: _Morador = _criar_morador(cena, Vector3(0.0, 0.1, 0.0))[0]
	var pontos: Array[Vector3] = [Vector3(0.0, 0.0, -2.2), Vector3(2.2, 0.0, -2.2)]
	m.pontos_passeio = pontos
	m.velocidade_andar = 2.6
	m.pausa_min = 0.12
	m.pausa_max = 0.18

	var viu_passeando: bool = false
	var viu_pausa: bool = false
	for _i: int in 80:
		await physics_frame
		if m.estado == _Morador.Estado.PASSEANDO:
			viu_passeando = true
		if viu_passeando and m.estado == _Morador.Estado.PARADO:
			viu_pausa = true
	ver(m.is_on_floor(), "gravidade pousa morador no chao")
	ver(viu_passeando and m.global_position.z < -1.7, "passeia ate o primeiro ponto (z=%.2f)" % m.global_position.z)
	ver(viu_pausa, "faz pausa ao chegar no ponto")

	var chegou_ponto2: bool = false
	for _i: int in 80:
		await physics_frame
		if m.global_position.x > 1.6:
			chegou_ponto2 = true
			break
	ver(chegou_ponto2, "continua passeando para o segundo ponto (x=%.2f)" % m.global_position.x)
	ver(is_equal_approx(m.corpo.rotation.y, m.angulo_frente), "no Corpo acompanha angulo_frente")

	# Sem pontos fica parado; sentado fica SENTADO
	var m_fixo: _Morador = _criar_morador(cena, Vector3(-4.0, 0.05, 0.0))[0]
	await _avancar_fisica(12)
	ver(m_fixo.estado == _Morador.Estado.PARADO and m_fixo.velocidade_plana < 0.05, "sem pontos fica parado no lugar")
	m_fixo.sentado = true
	await _avancar_fisica(4)
	ver(m_fixo.estado == _Morador.Estado.SENTADO, "sentado=true entra em estado SENTADO")

	await _limpar(cena)
	return true


func test_para_vira_acena_uma_vez_e_retoma() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)
	_criar_caixa(cena, Vector3(0.0, -0.5, 0.0), Vector3(40.0, 1.0, 40.0))

	var m: _Morador = _criar_morador(cena, Vector3(0.0, 0.05, 0.0))[0]
	var pontos: Array[Vector3] = [Vector3(0.0, 0.0, -6.0), Vector3(0.0, 0.0, 2.0)]
	m.pontos_passeio = pontos
	m.velocidade_andar = 2.2
	m.pausa_min = 0.1
	m.pausa_max = 0.1
	m.distancia_olhar = 6.0
	m.distancia_acenar = 3.5
	m.duracao_aceno = 0.35
	m.descanso_aceno = 0.45
	_cont_acenou = 0
	m.acenou.connect(_ao_acenar)

	await _avancar_fisica(15)
	ver(m.estado == _Morador.Estado.PASSEANDO, "comeca passeando")

	# Jogador entra na distancia de olhar a direita (+X): para e vira devagar para ele
	var jogador := Node3D.new()
	jogador.add_to_group(&"jogador")
	jogador.position = Vector3(4.6, 0.0, m.global_position.z)
	cena.add_child(jogador)
	await _avancar_fisica(35)
	ver(m.estado == _Morador.Estado.OLHANDO, "para para olhar quando jogador chega perto")
	ver(m.velocidade_plana < 0.1, "zera velocidade ao olhar")
	ver(m.angulo_frente < -0.7, "vira corpo para o jogador a direita (ang=%.2f)" % m.angulo_frente)
	ver(m.olhar_para.distance_to(jogador.global_position + Vector3.UP * m.altura_olhar) < 0.15, "expoe olhar_para no jogador")

	# Jogador entra na distancia de acenar: acena uma vez
	jogador.position = Vector3(2.2, 0.0, m.global_position.z)
	await _avancar_fisica(8)
	ver(m.estado == _Morador.Estado.ACENANDO and _cont_acenou == 1, "acena quando jogador chega perto")

	# Apos terminar o aceno, retoma o passeio e nao acena de novo mesmo com jogador por perto
	await _avancar_fisica(32)
	ver(m.estado == _Morador.Estado.PASSEANDO, "retoma o passeio apos acenar")
	ver(_cont_acenou == 1, "acena uma so vez durante a mesma visita")

	# Jogador afasta e volta cedo demais (antes do descanso): nao acena ainda
	jogador.position = Vector3(16.0, 0.0, 0.0)
	await _avancar_fisica(8)
	jogador.position = m.global_position + Vector3(2.0, 0.0, 0.0)
	await _avancar_fisica(8)
	ver(_cont_acenou == 1, "nao acena de novo antes do tempo de descanso")

	# Jogador afasta, cumpre descanso e volta: acena novamente
	jogador.position = Vector3(16.0, 0.0, 0.0)
	await _avancar_fisica(38)
	jogador.position = m.global_position + Vector3(2.0, 0.0, 0.0)
	await _avancar_fisica(6)
	ver(_cont_acenou == 2 and m.estado == _Morador.Estado.ACENANDO, "volta a acenar depois de afastar e descansar")

	await _limpar(cena)
	return true


func test_nao_atravessa_parede_e_preso_muda_ponto() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)
	_criar_caixa(cena, Vector3(0.0, -0.5, 0.0), Vector3(40.0, 1.0, 40.0))
	_criar_caixa(cena, Vector3(0.0, 1.5, -1.5), Vector3(10.0, 3.0, 0.6))

	var m: _Morador = _criar_morador(cena, Vector3(0.0, 0.05, 0.0))[0]
	var pontos: Array[Vector3] = [Vector3(0.0, 0.0, -4.0), Vector3(0.0, 0.0, 3.0)]
	m.pontos_passeio = pontos
	m.velocidade_andar = 2.5
	m.tempo_preso = 0.4
	m.pausa_min = 0.1
	m.pausa_max = 0.1

	await _avancar_fisica(30)
	ver(m.global_position.z > -1.25, "nao atravessa parede (z=%.2f)" % m.global_position.z)

	await _avancar_fisica(75)
	ver(m.global_position.z > 0.5, "preso muda para o ponto seguinte (z=%.2f)" % m.global_position.z)

	await _limpar(cena)
	return true


func test_animador_escolhe_clipes_morador() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)
	_criar_caixa(cena, Vector3(0.0, -0.5, 0.0), Vector3(40.0, 1.0, 40.0))

	var par: Array = _criar_morador(cena, Vector3(0.0, 0.05, 0.0), true)
	var m: _Morador = par[0]
	var anim: _Animador = par[1]
	m.distancia_olhar = 6.0
	m.distancia_acenar = 3.0
	m.duracao_aceno = 0.5

	await _avancar_fisica(6)
	await _avancar_quadros(2)
	ver(anim.clipe_atual == &"parado", "PARADO escolhe clipe parado")

	m.sentado = true
	await _avancar_fisica(3)
	await _avancar_quadros(2)
	ver(anim.clipe_atual == &"sentar", "SENTADO escolhe clipe sentar")

	m.sentado = false
	var pontos: Array[Vector3] = [Vector3(0.0, 0.0, -8.0), Vector3(0.0, 0.0, 0.0)]
	m.pontos_passeio = pontos
	await _avancar_fisica(8)
	await _avancar_quadros(2)
	ver(anim.clipe_atual == &"andar", "PASSEANDO escolhe clipe andar")

	var jogador := Node3D.new()
	jogador.add_to_group(&"jogador")
	jogador.position = Vector3(4.5, 0.0, m.global_position.z)
	cena.add_child(jogador)
	await _avancar_fisica(6)
	await _avancar_quadros(2)
	ver(m.estado == _Morador.Estado.OLHANDO and anim.clipe_atual == &"parado", "OLHANDO escolhe clipe parado")

	jogador.position = Vector3(2.0, 0.0, m.global_position.z)
	await _avancar_fisica(4)
	await _avancar_quadros(2)
	ver(m.estado == _Morador.Estado.ACENANDO and anim.clipe_atual == &"acenar", "ACENANDO escolhe clipe acenar")

	await _limpar(cena)
	return true
