extends SceneTree
## godot --headless --path jogos/bussola --script res://testes/correr_animador.gd

const _Entradas := preload("res://jogador/entradas.gd")
const _Jogador := preload("res://jogador/jogador.gd")
const _Companheiro := preload("res://companheiro/companheiro.gd")
const _Vento := preload("res://barco/vento.gd")
const _Animador := preload("res://personagens/animador.gd")
const _Molas := preload("res://personagens/molas.gd")
const _Olhar := preload("res://personagens/olhar.gd")

var feitos: int = 0
var falhas: int = 0


func _initialize() -> void:
	_Entradas.garantir_acoes()
	await _correr()
	print("TESTES ANIMADOR %d, falhas %d" % [feitos, falhas])
	quit(1 if falhas > 0 else 0)


func ver(cond: bool, nome: String) -> void:
	feitos += 1
	if not cond:
		falhas += 1
		printerr("FALHOU: ", nome)


func _correr() -> void:
	await process_frame
	var lista: Array[String] = [
		"test_animador_estados_e_reservas",
		"test_animador_fase_passada_inclinacao_elastico",
		"test_molas_balanco_estabilidade_e_teletransporte",
		"test_olhar_limites_e_piscar",
	]
	for nome: String in lista:
		_soltar_tudo()
		var ok: Variant = await call(nome)
		_soltar_tudo()
		if ok != true:
			falhas += 1
			printerr("FALHOU: %s (nao concluiu)" % nome)


func _avancar_fisica(quadros: int) -> void:
	for _i: int in quadros:
		await physics_frame


func _avancar_quadros(quadros: int) -> void:
	for _i: int in quadros:
		await process_frame


func _soltar_tudo() -> void:
	for acao: StringName in [
		&"mover_esquerda", &"mover_direita", &"mover_frente", &"mover_tras",
		&"saltar", &"correr", &"agir",
	]:
		if InputMap.has_action(acao):
			Input.action_release(acao)


func _criar_reprodutor(clipes: Dictionary) -> AnimationPlayer:
	var ap := AnimationPlayer.new()
	var lib := AnimationLibrary.new()
	for nome_str: String in clipes.keys():
		var dur: float = clipes[nome_str]
		var anim := Animation.new()
		anim.length = dur
		if nome_str in ["parado", "andar", "correr", "cair", "planar", "nadar", "escalar", "sentar", "costas"]:
			anim.loop_mode = Animation.LOOP_LINEAR
		lib.add_animation(StringName(nome_str), anim)
	ap.add_animation_library(&"", lib)
	return ap


func _criar_chao(pai: Node3D) -> void:
	var corpo := StaticBody3D.new()
	corpo.position = Vector3(0.0, -0.5, 0.0)
	var forma := CollisionShape3D.new()
	var caixa := BoxShape3D.new()
	caixa.size = Vector3(60.0, 1.0, 60.0)
	forma.shape = caixa
	corpo.add_child(forma)
	pai.add_child(corpo)


func _criar_jogador_com_animador(pai: Node3D, clipes: Dictionary) -> Array:
	var j := _Jogador.new()
	var forma := CollisionShape3D.new()
	var capsula := CapsuleShape3D.new()
	capsula.radius = 0.35
	capsula.height = 1.8
	forma.shape = capsula
	forma.position = Vector3(0.0, 0.9, 0.0)
	j.add_child(forma)

	var corpo := Node3D.new()
	corpo.name = "Corpo"
	var modelo := Node3D.new()
	modelo.name = "ModeloGLB"
	var ap: AnimationPlayer = _criar_reprodutor(clipes)
	modelo.add_child(ap)
	corpo.add_child(modelo)
	j.add_child(corpo)

	var anim := _Animador.new()
	j.add_child(anim)
	j.position = Vector3(0.0, 0.05, 0.0)
	pai.add_child(j)
	j.reset_physics_interpolation()
	return [j, anim, ap, corpo]


func _criar_esqueleto_cauda() -> Skeleton3D:
	var esq := Skeleton3D.new()
	var raiz: int = esq.add_bone("raiz")
	var c1: int = esq.add_bone("cauda_1")
	var c2: int = esq.add_bone("cauda_2")
	var c3: int = esq.add_bone("cauda_3")
	esq.set_bone_parent(c1, raiz)
	esq.set_bone_parent(c2, c1)
	esq.set_bone_parent(c3, c2)
	esq.set_bone_rest(raiz, Transform3D.IDENTITY)
	esq.set_bone_rest(c1, Transform3D(Basis.IDENTITY, Vector3(0.0, 0.25, 0.0)))
	esq.set_bone_rest(c2, Transform3D(Basis.IDENTITY, Vector3(0.0, 0.25, 0.0)))
	esq.set_bone_rest(c3, Transform3D(Basis.IDENTITY, Vector3(0.0, 0.25, 0.0)))
	esq.reset_bone_poses()
	return esq


func _criar_esqueleto_cabeca(com_piscar: bool) -> Array:
	var esq := Skeleton3D.new()
	var tronco: int = esq.add_bone("tronco")
	var pescoco: int = esq.add_bone("pescoco")
	var cabeca: int = esq.add_bone("cabeca")
	esq.set_bone_parent(pescoco, tronco)
	esq.set_bone_parent(cabeca, pescoco)
	esq.set_bone_rest(tronco, Transform3D(Basis.IDENTITY, Vector3(0.0, 1.0, 0.0)))
	esq.set_bone_rest(pescoco, Transform3D(Basis.IDENTITY, Vector3(0.0, 0.25, 0.0)))
	esq.set_bone_rest(cabeca, Transform3D(Basis.IDENTITY, Vector3(0.0, 0.2, 0.0)))
	esq.reset_bone_poses()

	var mi := MeshInstance3D.new()
	var malha := ArrayMesh.new()
	var verts := PackedVector3Array([
		Vector3(0.0, 0.0, 0.0),
		Vector3(0.1, 0.0, 0.0),
		Vector3(0.0, 0.1, 0.0),
	])
	var arr: Array = []
	arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX] = verts
	if com_piscar:
		var alvo_verts := PackedVector3Array([
			Vector3(0.0, 0.0, 0.0),
			Vector3(0.1, 0.0, 0.0),
			Vector3(0.0, 0.05, 0.0),
		])
		var alvo_arr: Array = []
		alvo_arr.resize(Mesh.ARRAY_MAX)
		alvo_arr[Mesh.ARRAY_VERTEX] = alvo_verts
		malha.add_blend_shape(&"piscar")
		var formas: Array[Array] = [alvo_arr]
		malha.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr, formas)
	else:
		malha.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
	mi.mesh = malha
	esq.add_child(mi)
	return [esq, mi]


func _limpar(cena: Node) -> void:
	cena.queue_free()
	await process_frame


func test_animador_estados_e_reservas() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)
	_criar_chao(cena)

	# GLB com apenas alguns clipes para provar a tabela de reservas
	var pack: Array = _criar_jogador_com_animador(cena, {
		"parado": 1.0,
		"andar": 0.8,
		"correr": 0.6,
		"cair": 0.5,
	})
	var j: _Jogador = pack[0]
	var anim: _Animador = pack[1]
	var ap: AnimationPlayer = pack[2]
	await _avancar_fisica(8)
	await _avancar_quadros(2)

	ver(anim.reprodutor == ap, "encontra AnimationPlayer dentro do modelo")
	ver(anim.clipe_atual == &"parado", "toca parado em repouso")
	ver(anim.resolver_clipe(&"planar") == &"cair", "reserva de planar cai para cair")
	ver(anim.resolver_clipe(&"nadar") == &"andar", "reserva de nadar cai para andar")
	ver(anim.resolver_clipe(&"escalar") == &"andar", "reserva de escalar cai para andar")
	ver(anim.resolver_clipe(&"saltar") == &"cair", "reserva de saltar cai para cair")
	ver(anim.resolver_clipe(&"acenar") == &"parado", "reserva de acenar cai para parado")
	ver(anim.resolver_clipe(&"costas") == &"parado", "reserva de costas cai para parado")

	# Testa tambem Companheiro com sentar e costas
	var m := _Companheiro.new()
	var fm := CollisionShape3D.new()
	var cm := CapsuleShape3D.new()
	cm.radius = 0.24
	cm.height = 0.7
	fm.shape = cm
	fm.position = Vector3(0.0, 0.35, 0.0)
	m.add_child(fm)
	var cm_corpo := Node3D.new()
	cm_corpo.name = "Corpo"
	var ap_m: AnimationPlayer = _criar_reprodutor({
		"parado": 1.0,
		"andar": 0.8,
		"sentar": 1.0,
		"costas": 0.8,
	})
	cm_corpo.add_child(ap_m)
	m.add_child(cm_corpo)
	var anim_m := _Animador.new()
	m.add_child(anim_m)
	m.jogador = j
	m.position = Vector3(1.4, 0.05, 1.1)
	cena.add_child(m)

	m.no_barco = true
	await _avancar_fisica(5)
	await _avancar_quadros(2)
	ver(anim_m.clipe_atual == &"costas", "companheiro toca clipe costas quando sobe")

	m.no_barco = false
	m.tempo_passear = 0.1
	m.tempo_sentar = 0.25
	await _avancar_fisica(30)
	await _avancar_quadros(2)
	ver(anim_m.clipe_atual == &"sentar", "companheiro toca clipe sentar")

	await _limpar(cena)
	return true


func test_animador_fase_passada_inclinacao_elastico() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)
	_criar_chao(cena)

	var pack: Array = _criar_jogador_com_animador(cena, {
		"parado": 1.0,
		"andar": 1.0,
		"correr": 0.6,
		"saltar": 0.4,
		"cair": 0.5,
		"pousar": 0.35,
	})
	var j: _Jogador = pack[0]
	var anim: _Animador = pack[1]
	var ap: AnimationPlayer = pack[2]
	var corpo: Node3D = pack[3]
	anim.passada_andar = 2.0
	anim.passada_correr = 3.0
	await _avancar_fisica(8)

	# Anda e confere velocidade do clipe, inclinacao ao acelerar e fase
	Input.action_press(&"mover_frente")
	var max_acel_x: float = 0.0
	for _i: int in 22:
		await physics_frame
		max_acel_x = maxf(max_acel_x, absf(corpo.rotation.x))
	await _avancar_quadros(2)
	ver(anim.clipe_atual == &"andar", "toca andar ao caminhar")
	ver(max_acel_x > 0.015, "inclina o corpo ao acelerar (pitch=%.3f)" % max_acel_x)
	var esperado_vel: float = clampf((j.velocidade_plana / anim.passada_andar) * 1.0, anim.velocidade_clipe_min, anim.velocidade_clipe_max)
	ver(absf(ap.speed_scale - esperado_vel) < 0.25, "velocidade do clipe acompanha passada (%.2f vs %.2f)" % [ap.speed_scale, esperado_vel])

	# Avanca para fase no meio do ciclo e troca para correr mantendo a fase
	ap.seek(0.55, true)
	await _avancar_quadros(1)
	Input.action_press(&"correr")
	await _avancar_fisica(2)
	await _avancar_quadros(1)
	ver(anim.clipe_atual == &"correr", "troca para clipe correr")
	ver(anim.fase_locomocao > 0.35 and anim.fase_locomocao < 0.85, "andar e correr partilham fase continua (fase=%.2f)" % anim.fase_locomocao)

	# Curva inclina o corpo em Z
	Input.action_release(&"mover_frente")
	Input.action_press(&"mover_direita")
	var max_curva: float = 0.0
	for _i: int in 14:
		await physics_frame
		max_curva = maxf(max_curva, absf(corpo.rotation.z))
	ver(max_curva > 0.02, "inclina o corpo na curva (roll=%.3f)" % max_curva)
	Input.action_release(&"mover_direita")
	Input.action_release(&"correr")
	await _avancar_fisica(25)

	# Salto estica e pouso encolhe
	Input.action_press(&"saltar")
	var max_sy: float = 1.0
	for i: int in 10:
		if i == 3:
			Input.action_release(&"saltar")
		await physics_frame
		max_sy = maxf(max_sy, corpo.scale.y)
	ver(max_sy > 1.03, "estica no salto (sy=%.3f)" % max_sy)

	var min_sy: float = 1.0
	var tocou_pousar: bool = false
	for _i: int in 55:
		await physics_frame
		min_sy = minf(min_sy, corpo.scale.y)
		if anim.clipe_atual == &"pousar":
			tocou_pousar = true
	ver(min_sy < 0.97, "encolhe no pouso (sy=%.3f)" % min_sy)
	ver(tocou_pousar, "toca clipe pousar ao aterrissar")

	# Desligar elastico mantem escala unitaria
	anim.ativar_elastico = false
	await _avancar_quadros(2)
	Input.action_press(&"saltar")
	await _avancar_fisica(5)
	Input.action_release(&"saltar")
	ver(corpo.scale.is_equal_approx(Vector3.ONE), "desligar elastico mantem escala 1")

	await _limpar(cena)
	return true


func test_molas_balanco_estabilidade_e_teletransporte() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)
	var v := _Vento.new()
	v.definir(Vector3.RIGHT, 12.0)
	cena.add_child(v)

	var esq: Skeleton3D = _criar_esqueleto_cauda()
	var molas := _Molas.new()
	molas.vento = v
	esq.add_child(molas)
	cena.add_child(esq)
	await _avancar_quadros(3)

	ver(molas.quantidade_ossos() == 3, "encontra 3 ossos da cauda por prefixo")

	# Testa estabilidade de 30 Hz a 240 Hz com movimento brusco + vento
	for fps: float in [30.0, 60.0, 240.0]:
		var dt: float = 1.0 / fps
		var passos: int = int(fps * 0.5)
		var estavel: bool = true
		var desviou: bool = false
		for i: int in passos:
			esq.global_position.x = sin(float(i) * dt * 8.0) * 0.6
			molas._process_modification_with_delta(dt)
			var pose: Transform3D = esq.get_bone_global_pose(3)
			if not pose.is_finite():
				estavel = false
				break
			var ang: float = pose.basis.get_rotation_quaternion().get_angle()
			if ang > 0.05:
				desviou = true
			if ang > deg_to_rad(molas.angulo_max_graus * 3.0 + 10.0):
				estavel = false
				break
		ver(estavel, "molas estaveis a %d FPS" % int(fps))
		ver(desviou, "cauda balanca com movimento e vento a %d FPS" % int(fps))

	# Teletransporte volta ao zero sem chicote
	v.definir(Vector3.RIGHT, 0.0)
	molas.gravidade = 0.0
	esq.reset_bone_poses()
	esq.global_position = Vector3(50.0, 0.0, 0.0)
	molas._process_modification_with_delta(1.0 / 60.0)
	var pose_tele: Transform3D = esq.get_bone_global_pose(3)
	var ang_tele: float = pose_tele.basis.get_rotation_quaternion().get_angle()
	ver(ang_tele < 0.02, "teletransporte zera balanco das molas (ang=%.4f)" % ang_tele)

	await _limpar(cena)
	return true


func test_olhar_limites_e_piscar() -> bool:
	var cena := Node3D.new()
	root.add_child(cena)

	var par: Array = _criar_esqueleto_cabeca(true)
	var esq: Skeleton3D = par[0]
	var mi: MeshInstance3D = par[1]
	var olhar := _Olhar.new()
	olhar.limite_guinada_graus = 50.0
	olhar.limite_inclinacao_graus = 30.0
	olhar.intervalo_piscar_min = 0.08
	olhar.intervalo_piscar_max = 0.2
	olhar.duracao_piscar = 0.08
	esq.add_child(olhar)
	cena.add_child(esq)
	await _avancar_quadros(2)

	ver(olhar.tem_piscar(), "encontra forma de expressao piscar")

	# Alvo a esquerda: pescoco e cabeca viram suavemente sem acumular rotacao
	olhar.definir_alvo(Vector3(-3.0, 1.45, -3.0))
	for _i: int in 35:
		olhar._process_modification_with_delta(1.0 / 60.0)
	var rot_p: float = esq.get_bone_global_pose(1).basis.get_rotation_quaternion().get_angle()
	var rot_c: float = esq.get_bone_global_pose(2).basis.get_rotation_quaternion().get_angle()
	ver(rot_p > 0.08 and rot_c > rot_p, "pescoco e cabeca viram para o alvo (p=%.2f, c=%.2f)" % [rot_p, rot_c])

	# Alvo extremo atras e acima: respeita limites de angulo
	olhar.definir_alvo(Vector3(6.0, 10.0, 6.0))
	for _i: int in 50:
		olhar._process_modification_with_delta(1.0 / 60.0)
	ver(absf(olhar.guinada_atual) <= deg_to_rad(50.0) + 0.01, "respeita limite de guinada (%.2f)" % rad_to_deg(olhar.guinada_atual))
	ver(absf(olhar.inclinacao_atual) <= deg_to_rad(30.0) + 0.01, "respeita limite de inclinacao (%.2f)" % rad_to_deg(olhar.inclinacao_atual))
	var ang_cabeca_final: float = esq.get_bone_global_pose(2).basis.get_rotation_quaternion().get_angle()
	ver(ang_cabeca_final <= deg_to_rad(70.0), "pose real da cabeca nao gira demais (%.2f)" % rad_to_deg(ang_cabeca_final))

	# Piscar irregular
	var idx_p: int = mi.find_blend_shape_by_name(&"piscar")
	var viu_fechar: bool = false
	var piscadas: int = 0
	var estava_fechado: bool = false
	for _i: int in 90:
		olhar._process_modification_with_delta(1.0 / 60.0)
		var w: float = mi.get_blend_shape_value(idx_p)
		if w > 0.5:
			viu_fechar = true
			if not estava_fechado:
				piscadas += 1
				estava_fechado = true
		elif w < 0.05:
			estava_fechado = false
	ver(viu_fechar and piscadas >= 2, "pisca olhos repetidamente (%d piscadas)" % piscadas)

	# Sem forma de expressao piscar -> sem erro
	var par2: Array = _criar_esqueleto_cabeca(false)
	var esq2: Skeleton3D = par2[0]
	var olhar2 := _Olhar.new()
	esq2.add_child(olhar2)
	var casa2 := Node3D.new()
	cena.add_child(casa2)
	casa2.add_child(esq2)
	await _avancar_quadros(2)
	olhar2._process_modification_with_delta(1.0 / 60.0)
	ver(not olhar2.tem_piscar(), "funciona sem erro quando forma piscar nao existe")

	await _limpar(cena)
	return true
