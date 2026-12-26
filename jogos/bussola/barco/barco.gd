class_name Barco
extends CharacterBody3D

const _Entradas := preload("res://jogador/entradas.gd")
const _Jogador := preload("res://jogador/jogador.gd")
const _Vento := preload("res://barco/vento.gd")

enum PosicaoVela {
	RECOLHIDA = 0,
	MEIA = 1,
	CHEIA = 2,
}

signal mudou_vela(posicao: int)
signal embarcou(ocupante: Node3D)
signal desembarcou(ocupante: Node3D)

@export_group("Vela e Vento")
@export var velocidade_maxima: float = 10.5
@export var velocidade_re: float = 2.8
@export var fator_meia_vela: float = 0.58
@export_range(0.15, 0.8, 0.05) var fator_contra_vento: float = 0.35
@export var forca_vento_referencia: float = 8.0
@export var aceleracao_vela: float = 3.6
@export var arrasto_agua: float = 1.1
@export var tempo_repetir_vela: float = 0.45

@export_group("Leme e Inclinacao")
@export var velocidade_leme: float = 4.5
@export var velocidade_giro_max: float = 1.35
@export var inclinacao_curva_graus: float = 10.0
@export var arfagem_max_graus: float = 20.0
@export var adernamento_max_graus: float = 24.0
@export var suavizacao_inclinacao: float = 6.0

@export_group("Flutuacao e Praia")
@export var comprimento_flutuacao: float = 2.8
@export var largura_flutuacao: float = 1.4
@export var deslocamento_flutuacao: float = 0.0
@export var empuxo: float = 7.0
@export var velocidade_vertical_max: float = 5.0
@export var amortecimento_vertical: float = 8.0
@export var arrasto_praia: float = 8.5
@export var altura_max_encalhe: float = 0.35

@export_group("Embarque e Referencias")
@export var distancia_embarque: float = 3.2
@export var altura_assento: float = 0.35
@export var distancia_desembarque: float = 1.6
@export var deslocamento_alvo_camera: Vector3 = Vector3(0.0, 1.5, 0.0)
@export var controle_direto: bool = false
@export var vento: Node
@export var jogador_padrao: Node3D

var altura_mar: Callable = _altura_mar_padrao
var posicao_vela: int = PosicaoVela.RECOLHIDA
var leme: float = 0.0
var velocidade_plana: float = 0.0
var encalhado: bool = false
var piloto: Node3D = null
## Na historia ninguem salta para a agua por engano: `agir` serve para outras coisas
var preso_a_bordo: bool = false
## Com o mapa aberto o barco segue sozinho o rumo que levava
var maos_ocupadas: bool = false
var alvo_camera: Node3D
var casco: Node3D

var _tempo: float = 0.0
var _guinada: float = 0.0
var _arfagem: float = 0.0
var _adernamento: float = 0.0
var _frente_antes: bool = false
var _tras_antes: bool = false
var _agir_antes: bool = false
var _timer_segura_frente: float = 0.0
var _timer_segura_tras: float = 0.0

var _piloto_processo: bool = true
var _piloto_camada: int = 1
var _piloto_mascara: int = 1


func _ready() -> void:
	_Entradas.garantir_acoes()
	rotation_order = EULER_ORDER_YXZ
	floor_max_angle = deg_to_rad(50.0)
	_guinada = rotation.y

	casco = get_node_or_null("Casco") as Node3D
	if casco == null:
		casco = Node3D.new()
		casco.name = "Casco"
		add_child(casco)

	alvo_camera = get_node_or_null("AlvoCamera") as Node3D
	if alvo_camera == null:
		alvo_camera = Node3D.new()
		alvo_camera.name = "AlvoCamera"
		alvo_camera.position = deslocamento_alvo_camera
		add_child(alvo_camera)


func ocupado() -> bool:
	return piloto != null


func subir_vela() -> void:
	definir_vela(posicao_vela + 1)


func descer_vela() -> void:
	definir_vela(posicao_vela - 1)


func definir_vela(nova_pos: int) -> void:
	var limitada: int = clampi(nova_pos, PosicaoVela.RECOLHIDA, PosicaoVela.CHEIA)
	if limitada == posicao_vela:
		return
	posicao_vela = limitada
	mudou_vela.emit(posicao_vela)


func embarcar(candidato: Node3D) -> bool:
	if candidato == null or piloto != null:
		return false
	piloto = candidato
	_piloto_processo = piloto.is_physics_processing()
	piloto.set_physics_process(false)
	if piloto is PhysicsBody3D:
		var pb := piloto as PhysicsBody3D
		_piloto_camada = pb.collision_layer
		_piloto_mascara = pb.collision_mask
		pb.collision_layer = 0
		pb.collision_mask = 0
	if piloto is CharacterBody3D:
		(piloto as CharacterBody3D).velocity = Vector3.ZERO
	piloto.set_meta(&"no_barco", true)
	_posicionar_piloto()
	piloto.reset_physics_interpolation()
	embarcou.emit(piloto)
	return true


func desembarcar() -> void:
	if piloto == null:
		return
	var ocupante: Node3D = piloto
	piloto = null
	ocupante.set_meta(&"no_barco", false)
	if ocupante is PhysicsBody3D:
		var pb := ocupante as PhysicsBody3D
		pb.collision_layer = _piloto_camada
		pb.collision_mask = _piloto_mascara
	ocupante.global_position = _ponto_desembarque()
	if ocupante is CharacterBody3D:
		(ocupante as CharacterBody3D).velocity = Vector3.ZERO
	ocupante.set_physics_process(_piloto_processo)
	ocupante.reset_physics_interpolation()
	desembarcou.emit(ocupante)


func direcao_frente() -> Vector3:
	return Vector3(-sin(_guinada), 0.0, -cos(_guinada))


func _physics_process(delta: float) -> void:
	_tempo += delta
	_processar_embarque()

	var ativo: bool = piloto != null or controle_direto
	var entrada: Vector2 = Vector2.ZERO
	var re_ativa: bool = false
	if ativo and not maos_ocupadas:
		entrada = Input.get_vector(
			&"mover_esquerda", &"mover_direita", &"mover_frente", &"mover_tras"
		)
		re_ativa = _processar_entrada_vela(delta, entrada)

	# Leme suave
	var alvo_leme: float = entrada.x if ativo else 0.0
	leme = move_toward(leme, alvo_leme, velocidade_leme * delta)

	var vel_h := Vector3(velocity.x, 0.0, velocity.z)
	var fator_giro: float = lerpf(0.45, 1.0, clampf(vel_h.length() / maxf(velocidade_maxima * 0.5, 0.1), 0.0, 1.0))
	_guinada -= leme * velocidade_giro_max * fator_giro * delta

	var frente: Vector3 = direcao_frente()
	var direita := Vector3(-frente.z, 0.0, frente.x)

	# 4 pontos de flutuacao na funcao altura_mar
	var meio_c: float = comprimento_flutuacao * 0.5
	var meia_l: float = largura_flutuacao * 0.5
	var h_pe: float = _amostrar_mar(global_position + frente * meio_c - direita * meia_l)
	var h_pd: float = _amostrar_mar(global_position + frente * meio_c + direita * meia_l)
	var h_re: float = _amostrar_mar(global_position - frente * meio_c - direita * meia_l)
	var h_rd: float = _amostrar_mar(global_position - frente * meio_c + direita * meia_l)
	var h_media: float = (h_pe + h_pd + h_re + h_rd) * 0.25

	# Velocidade alvo por vela e vento (contra-vento anda devagar, mas anda sempre)
	var vel_desejada: Vector3 = Vector3.ZERO
	if re_ativa:
		vel_desejada = -frente * velocidade_re
	elif posicao_vela > PosicaoVela.RECOLHIDA:
		var vel_vela: float = _calcular_velocidade_vela(frente)
		vel_desejada = frente * vel_vela

	# Encalhe suave na praia sem prender
	var taxa_h: float = aceleracao_vela if vel_desejada.length_squared() > 0.01 else arrasto_agua
	if encalhado:
		var normal_chao: Vector3 = get_floor_normal()
		var dir_agua := Vector3(normal_chao.x, 0.0, normal_chao.z)
		var subindo_praia: bool = false
		if dir_agua.length_squared() > 0.001:
			subindo_praia = vel_desejada.dot(dir_agua.normalized()) < -0.1
		elif not re_ativa and global_position.y > h_media + altura_max_encalhe:
			subindo_praia = true

		if subindo_praia:
			var sobre: float = maxf(global_position.y - h_media, 0.0)
			var fator_praia: float = clampf(1.0 - sobre / maxf(altura_max_encalhe, 0.05), 0.0, 1.0)
			vel_desejada *= fator_praia
			taxa_h = arrasto_praia
		elif re_ativa or vel_desejada.length_squared() > 0.01:
			# Empurrao leve de volta para a agua ao dar re ou apontar para o mar
			if dir_agua.length_squared() > 0.001:
				vel_desejada += dir_agua.normalized() * 1.2

	# Mantem inercia com alinhamento progressivo a proa
	vel_h = vel_h.move_toward(vel_desejada, taxa_h * delta)
	velocity.x = vel_h.x
	velocity.z = vel_h.z

	# Empuxo vertical nos 4 pontos
	var alvo_y: float = h_media + deslocamento_flutuacao
	if encalhado and global_position.y > alvo_y + 0.05:
		velocity.y = minf(velocity.y, -1.5)
	else:
		var vel_y_alvo: float = clampf((alvo_y - global_position.y) * empuxo, -velocidade_vertical_max, velocidade_vertical_max)
		velocity.y = lerpf(velocity.y, vel_y_alvo, 1.0 - exp(-amortecimento_vertical * delta))

	move_and_slide()

	encalhado = is_on_floor() and global_position.y >= h_media - 0.15
	velocidade_plana = Vector2(velocity.x, velocity.z).length()

	# Inclinacao com ondas + curva, sempre limitada para nunca virar
	var h_proa: float = (h_pe + h_pd) * 0.5
	var h_popa: float = (h_re + h_rd) * 0.5
	var h_esq: float = (h_pe + h_re) * 0.5
	var h_dir: float = (h_pd + h_rd) * 0.5
	var arfagem_alvo: float = atan2(h_proa - h_popa, maxf(comprimento_flutuacao, 0.1))
	var fator_vel: float = clampf(velocidade_plana / maxf(velocidade_maxima, 0.1), 0.2, 1.0)
	var curva_rad: float = -leme * fator_vel * deg_to_rad(inclinacao_curva_graus)
	var adernamento_alvo: float = atan2(h_dir - h_esq, maxf(largura_flutuacao, 0.1)) + curva_rad

	var max_arf: float = deg_to_rad(arfagem_max_graus)
	var max_ader: float = deg_to_rad(adernamento_max_graus)
	var t_inc: float = 1.0 - exp(-suavizacao_inclinacao * delta)
	_arfagem = lerpf(_arfagem, clampf(arfagem_alvo, -max_arf, max_arf), t_inc)
	_adernamento = lerpf(_adernamento, clampf(adernamento_alvo, -max_ader, max_ader), t_inc)
	rotation = Vector3(_arfagem, _guinada, _adernamento)

	if piloto != null:
		_posicionar_piloto()


func _processar_entrada_vela(delta: float, entrada: Vector2) -> bool:
	var frente_agora: bool = entrada.y < -0.5
	var tras_agora: bool = entrada.y > 0.5

	if frente_agora and not _frente_antes:
		subir_vela()
		_timer_segura_frente = 0.0
	elif frente_agora:
		_timer_segura_frente += delta
		if _timer_segura_frente >= tempo_repetir_vela:
			_timer_segura_frente = 0.0
			subir_vela()
	else:
		_timer_segura_frente = 0.0

	if tras_agora and not _tras_antes:
		descer_vela()
		_timer_segura_tras = 0.0
	elif tras_agora:
		_timer_segura_tras += delta
		if _timer_segura_tras >= tempo_repetir_vela and posicao_vela > PosicaoVela.RECOLHIDA:
			_timer_segura_tras = 0.0
			descer_vela()
	else:
		_timer_segura_tras = 0.0

	_frente_antes = frente_agora
	_tras_antes = tras_agora
	return tras_agora and posicao_vela == PosicaoVela.RECOLHIDA


func _calcular_velocidade_vela(frente: Vector3) -> float:
	var mult_vela: float = fator_meia_vela if posicao_vela == PosicaoVela.MEIA else 1.0
	var dir_vento := Vector3.RIGHT
	var forca_vento: float = forca_vento_referencia

	var v: _Vento = _obter_vento()
	if v != null:
		dir_vento = v.direcao_plana()
		forca_vento = v.forca_atual()

	var alinhamento: float = frente.dot(dir_vento)
	var t_alinhamento: float = clampf((alinhamento + 1.0) * 0.5, 0.0, 1.0)
	var mult_direcao: float = lerpf(fator_contra_vento, 1.0, pow(t_alinhamento, 0.65))
	var mult_forca: float = clampf(forca_vento / maxf(forca_vento_referencia, 0.1), 0.4, 1.3)
	return velocidade_maxima * mult_vela * mult_direcao * mult_forca


func _obter_vento() -> _Vento:
	if vento is _Vento:
		return vento as _Vento
	if get_tree() != null:
		return get_tree().get_first_node_in_group(&"vento") as _Vento
	return null


func _amostrar_mar(pos: Vector3) -> float:
	if altura_mar.is_valid():
		return float(altura_mar.call(pos, _tempo))
	return 0.0


func _altura_mar_padrao(pos: Vector3, tempo: float) -> float:
	return sin(pos.x * 0.25 + tempo * 1.4) * 0.12 + cos(pos.z * 0.2 + tempo * 1.1) * 0.1


func _processar_embarque() -> void:
	var agir_segurado: bool = Input.is_action_pressed(&"agir")
	var agiu_agora: bool = not _agir_antes and (agir_segurado or Input.is_action_just_pressed(&"agir"))
	_agir_antes = agir_segurado
	if not agiu_agora or preso_a_bordo:
		return
	if piloto != null:
		desembarcar()
		return
	var candidato: Node3D = _encontrar_jogador_proximo()
	if candidato != null and candidato.global_position.distance_to(global_position) <= distancia_embarque:
		embarcar(candidato)


func _encontrar_jogador_proximo() -> Node3D:
	if jogador_padrao != null:
		return jogador_padrao
	if get_tree() != null:
		var do_grupo := get_tree().get_first_node_in_group(&"jogador") as Node3D
		if do_grupo != null:
			return do_grupo
	var pai: Node = get_parent()
	if pai != null:
		for filho: Node in pai.get_children():
			if filho is _Jogador:
				return filho as Node3D
	return null


func _posicionar_piloto() -> void:
	if piloto == null:
		return
	piloto.global_position = to_global(Vector3(0.0, altura_assento, 0.2))
	if piloto is _Jogador:
		var j := piloto as _Jogador
		j.angulo_frente = _guinada
		if j.corpo != null:
			j.corpo.rotation.y = _guinada


func _ponto_desembarque() -> Vector3:
	var frente: Vector3 = direcao_frente()
	var direita := Vector3(-frente.z, 0.0, frente.x)
	var candidatos: Array[Vector3] = [
		global_position + direita * distancia_desembarque + Vector3.UP * 0.4,
		global_position - direita * distancia_desembarque + Vector3.UP * 0.4,
		global_position - frente * distancia_desembarque + Vector3.UP * 0.4,
		global_position + Vector3.UP * 1.2,
	]
	var espaco: PhysicsDirectSpaceState3D = get_world_3d().direct_space_state
	for cand: Vector3 in candidatos:
		var rq := PhysicsRayQueryParameters3D.create(global_position + Vector3.UP * 0.8, cand)
		rq.exclude = [get_rid()]
		rq.collision_mask = collision_mask
		if espaco.intersect_ray(rq).is_empty():
			return cand
	return candidatos[3]
