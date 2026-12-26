class_name Companheiro
extends CharacterBody3D

const _Jogador := preload("res://jogador/jogador.gd")

enum Estado {
	PARADO,
	ANDANDO,
	CORRENDO,
	PULANDO,
	PASSEANDO,
	SENTADO,
	NAS_COSTAS,
}

signal subiu
signal desceu
signal mudou_estado(novo: Estado)

@export_group("Referencias")
@export var jogador: Node3D
@export var encaixe_costas: Node3D
@export var altura_quadril: float = 0.0 ## com o encaixe preso a um osso, e o quadril que fica no encaixe
@export var camera: Camera3D
@export var no_barco: bool = false

@export_group("Seguimento")
@export var distancia_lado: float = 1.4
@export var distancia_atras: float = 1.1
@export var distancia_parar: float = 0.6
@export var distancia_correr: float = 3.2
@export var margem_camera: float = 1.3
@export var margem_caminho: float = 1.1

@export_group("Movimento e Salto")
@export var velocidade_andar: float = 5.4
@export var velocidade_correr: float = 10.2
@export var velocidade_passear: float = 2.4
@export var aceleracao_chao: float = 26.0
@export var travagem_chao: float = 32.0
@export var aceleracao_ar: float = 14.0
@export var velocidade_giro: float = 12.0
@export var gravidade: float = 26.0
@export var velocidade_salto: float = 9.4
@export var altura_degrau: float = 0.35
@export var altura_salto_obstaculo: float = 1.25

@export_group("Ociosidade e Resgate")
@export var tempo_passear: float = 2.5
@export var tempo_sentar: float = 7.0
@export var raio_passeio: float = 2.2
@export var distancia_reaparecer: float = 24.0
@export var tempo_preso_reaparecer: float = 2.5

@export_group("Colisao")
@export_flags_3d_physics var camada_companheiro: int = 16
@export_flags_3d_physics var mascara_mundo: int = 1

var estado: Estado = Estado.PARADO
var velocidade_plana: float = 0.0
var olhar_para: Vector3 = Vector3.ZERO
var angulo_frente: float = 0.0
var corpo: Node3D

var _lado_preferido: float = 1.0
var _tempo_jogador_parado: float = 0.0
var _tempo_costas: float = 0.0
var _tempo_preso: float = 0.0
var _cooldown_salto: float = 0.0
var _timer_degrau: float = 0.0
var _pos_passeio: Vector3 = Vector3.ZERO
var _tem_pos_passeio: bool = false
var _indice_passeio: int = 0
var _pausa_passeio: float = 0.0
var _pos_anterior_jogador: Vector3 = Vector3.ZERO
var _vel_estimada_jogador: Vector3 = Vector3.ZERO


func _ready() -> void:
	collision_layer = camada_companheiro
	collision_mask = mascara_mundo
	if jogador is PhysicsBody3D:
		add_collision_exception_with(jogador)
	corpo = get_node_or_null("Corpo") as Node3D
	if corpo == null:
		corpo = Node3D.new()
		corpo.name = "Corpo"
		add_child(corpo)
	angulo_frente = corpo.rotation.y
	if jogador != null:
		_pos_anterior_jogador = jogador.global_position
		olhar_para = _cabeca_jogador()


func _physics_process(delta: float) -> void:
	if jogador == null:
		return

	_cooldown_salto = maxf(_cooldown_salto - delta, 0.0)
	_timer_degrau = maxf(_timer_degrau - delta, 0.0)
	if delta > 0.0:
		_vel_estimada_jogador = (jogador.global_position - _pos_anterior_jogador) / delta
	_pos_anterior_jogador = jogador.global_position

	if _jogador_pede_colo():
		if estado != Estado.NAS_COSTAS:
			_subir_nas_costas()
		_atualizar_nas_costas(delta)
		return
	elif estado == Estado.NAS_COSTAS:
		if _pode_descer():
			_descer_das_costas()
		else:
			_atualizar_nas_costas(delta)
			return

	# Reaparece fora da camera se ficar longe demais
	var dist_jogador: float = global_position.distance_to(jogador.global_position)
	if dist_jogador > distancia_reaparecer:
		_reaparecer_fora_da_camera()
		return

	var vel_j: float = _velocidade_jogador()
	var jogador_parado: bool = vel_j < 0.25 and dist_jogador <= distancia_correr
	if jogador_parado:
		_tempo_jogador_parado += delta
	else:
		_tempo_jogador_parado = 0.0
		_tem_pos_passeio = false
		_pausa_passeio = 0.0

	var alvo_seguir: Vector3 = _calcular_alvo_seguir()
	var dist_alvo: float = _dist_plana(global_position, alvo_seguir)
	var alvo_mov: Vector3 = alvo_seguir
	var vel_alvo: float = 0.0
	var passeando: bool = false
	var sentado: bool = false

	if _tempo_jogador_parado >= tempo_sentar and dist_jogador <= raio_passeio + 1.5:
		sentado = true
		_tem_pos_passeio = false
	elif _tempo_jogador_parado >= tempo_passear and dist_jogador <= distancia_correr:
		passeando = true
		alvo_mov = _atualizar_alvo_passeio(delta)
		if _dist_plana(global_position, alvo_mov) > 0.35 and _pausa_passeio <= 0.0:
			vel_alvo = velocidade_passear
	else:
		if dist_alvo > distancia_correr or vel_j > 6.5:
			vel_alvo = velocidade_correr
		elif dist_alvo > distancia_parar:
			vel_alvo = velocidade_andar

	var para_alvo := Vector3(alvo_mov.x - global_position.x, 0.0, alvo_mov.z - global_position.z)
	var dir_h: Vector3 = para_alvo.normalized() if para_alvo.length_squared() > 0.001 else Vector3.ZERO
	var no_chao: bool = is_on_floor()

	var vel_h := Vector3(velocity.x, 0.0, velocity.z)
	if vel_alvo > 0.01 and dir_h != Vector3.ZERO:
		var taxa: float = aceleracao_chao if no_chao else aceleracao_ar
		vel_h = vel_h.move_toward(dir_h * vel_alvo, taxa * delta)
		_virar_para(dir_h, delta)
		olhar_para = alvo_mov + Vector3.UP * 0.8 if passeando else _cabeca_jogador()
	else:
		var taxa_parar: float = travagem_chao if no_chao else aceleracao_ar * 0.5
		vel_h = vel_h.move_toward(Vector3.ZERO, taxa_parar * delta)
		var para_menino := Vector3(
			jogador.global_position.x - global_position.x,
			0.0,
			jogador.global_position.z - global_position.z
		)
		_virar_para(para_menino, delta)
		olhar_para = _cabeca_jogador()

	velocity.x = vel_h.x
	velocity.z = vel_h.z

	if not no_chao:
		velocity.y = maxf(velocity.y - gravidade * delta, -26.0)
	else:
		velocity.y = 0.0

	if (no_chao or _timer_degrau > 0.0) and vel_alvo > 0.01 and dir_h != Vector3.ZERO:
		_tratar_degraus_e_desniveis(delta, vel_h, dir_h, alvo_mov)

	var pos_antes: Vector3 = global_position
	move_and_slide()

	# Deteccao de preso
	if vel_alvo > 0.5 and dist_alvo > distancia_parar + 0.5 and not passeando:
		var avancou: float = _dist_plana(pos_antes, global_position)
		if avancou < 0.35 * delta:
			_tempo_preso += delta
		else:
			_tempo_preso = maxf(_tempo_preso - delta * 2.0, 0.0)
		if _tempo_preso >= tempo_preso_reaparecer:
			_reaparecer_fora_da_camera()
			return
	else:
		_tempo_preso = 0.0

	velocidade_plana = Vector2(velocity.x, velocity.z).length()
	if corpo != null:
		corpo.rotation.y = angulo_frente

	if not is_on_floor() and _timer_degrau <= 0.0:
		_definir_estado(Estado.PULANDO)
	elif sentado:
		_definir_estado(Estado.SENTADO)
	elif passeando and velocidade_plana > 0.2:
		_definir_estado(Estado.PASSEANDO)
	elif velocidade_plana > velocidade_andar * 1.15:
		_definir_estado(Estado.CORRENDO)
	elif velocidade_plana > 0.2:
		_definir_estado(Estado.ANDANDO)
	else:
		_definir_estado(Estado.PARADO)


func _subir_nas_costas() -> void:
	collision_layer = 0
	collision_mask = 0
	velocity = Vector3.ZERO
	velocidade_plana = 0.0
	_tempo_preso = 0.0
	_tempo_costas = 0.0
	_definir_estado(Estado.NAS_COSTAS)
	subiu.emit()


func _atualizar_nas_costas(delta: float) -> void:
	var destino: Vector3 = _posicao_encaixe()
	var dist: float = global_position.distance_to(destino)
	_tempo_costas += delta
	if _tempo_costas > 0.35 or dist < 0.05 or dist > 6.0:
		global_position = destino
	else:
		global_position = global_position.lerp(destino, 1.0 - exp(-18.0 * delta))
	angulo_frente = _angulo_jogador()
	if corpo != null:
		if encaixe_costas != null and encaixe_costas.get_parent() is BoneAttachment3D:
			corpo.global_basis = _base_nas_costas()
		else:
			corpo.rotation.y = angulo_frente
	olhar_para = global_position + _frente_jogador() * 4.0
	velocidade_plana = 0.0


func _descer_das_costas() -> void:
	if corpo != null:
		corpo.rotation = Vector3(0.0, angulo_frente, 0.0)
	collision_layer = camada_companheiro
	collision_mask = mascara_mundo
	if jogador is PhysicsBody3D:
		add_collision_exception_with(jogador)
	var alvo_chao: Vector3 = _calcular_alvo_seguir()
	var chao: Dictionary = _sondar_chao(alvo_chao)
	if not chao.is_empty():
		var pos_chao: Vector3 = chao["position"]
		global_position = pos_chao + Vector3.UP * 0.05
	else:
		global_position = jogador.global_position + Vector3(distancia_lado * 0.7, 0.15, 0.0)
	velocity = Vector3.ZERO
	_tempo_jogador_parado = 0.0
	reset_physics_interpolation()
	_definir_estado(Estado.PARADO)
	desceu.emit()


func _jogador_pede_colo() -> bool:
	if no_barco or bool(jogador.get_meta(&"no_barco", false)):
		return true
	if jogador is _Jogador:
		var est: int = (jogador as _Jogador).estado
		return (
			est == _Jogador.Estado.NADANDO
			or est == _Jogador.Estado.ESCALANDO
			or est == _Jogador.Estado.PLANANDO
		)
	return false


func _pode_descer() -> bool:
	if jogador is CharacterBody3D:
		return (jogador as CharacterBody3D).is_on_floor()
	return true


## Acompanha as costas, mas sem deitar por completo
func _base_nas_costas() -> Basis:
	var direito := Basis(Vector3.UP, _angulo_jogador())
	return direito.slerp(encaixe_costas.global_basis.orthonormalized(), 0.6)


func _posicao_encaixe() -> Vector3:
	if encaixe_costas != null:
		if encaixe_costas.get_parent() is BoneAttachment3D:
			return encaixe_costas.global_position - _base_nas_costas().y * altura_quadril
		return encaixe_costas.global_position
	return jogador.global_position + Vector3(0.0, 1.15, 0.0) - _frente_jogador() * 0.22


func _calcular_alvo_seguir() -> Vector3:
	var pos_j: Vector3 = jogador.global_position
	var frente_j: Vector3 = _frente_jogador()
	var direita_j := Vector3(-frente_j.z, 0.0, frente_j.x)

	var cand_dir: Vector3 = pos_j + direita_j * distancia_lado - frente_j * distancia_atras
	var cand_esq: Vector3 = pos_j - direita_j * distancia_lado - frente_j * distancia_atras

	var cam: Camera3D = _obter_camera()
	var escolhido: Vector3 = cand_dir if _lado_preferido >= 0.0 else cand_esq
	if cam != null:
		var folga_dir: float = _folga_camera(cand_dir, cam, pos_j)
		var folga_esq: float = _folga_camera(cand_esq, cam, pos_j)
		if folga_dir > folga_esq + 0.2:
			_lado_preferido = 1.0
		elif folga_esq > folga_dir + 0.2:
			_lado_preferido = -1.0
		escolhido = cand_dir if _lado_preferido >= 0.0 else cand_esq
		escolhido = _afastar_linha_camera(escolhido, cam, pos_j)

	# Desvia se estiver na frente do caminho do menino
	var vel_j: float = _velocidade_jogador()
	if vel_j > 0.5:
		var dir_mov: Vector3 = _direcao_movimento_jogador()
		var lat := Vector3(-dir_mov.z, 0.0, dir_mov.x)
		var rel: Vector3 = global_position - pos_j
		if rel.dot(dir_mov) > 0.1 and absf(rel.dot(lat)) < margem_caminho:
			var sinal_lat: float = 1.0 if rel.dot(lat) >= 0.0 else -1.0
			escolhido += lat * (sinal_lat * margem_caminho)

	return escolhido


func _folga_camera(ponto: Vector3, cam: Camera3D, pos_j: Vector3) -> float:
	var a := Vector2(cam.global_position.x, cam.global_position.z)
	var b := Vector2(pos_j.x, pos_j.z)
	var p := Vector2(ponto.x, ponto.z)
	var dist_seg: float = _dist_ponto_segmento(p, a, b)
	# Penaliza ficar entre a camera e o menino
	var dist_cam_p: float = p.distance_to(a)
	var dist_cam_j: float = b.distance_to(a)
	var penalidade: float = 1.5 if dist_cam_p < dist_cam_j - 0.2 else 0.0
	return dist_seg - penalidade


func _afastar_linha_camera(ponto: Vector3, cam: Camera3D, pos_j: Vector3) -> Vector3:
	var a := Vector2(cam.global_position.x, cam.global_position.z)
	var b := Vector2(pos_j.x, pos_j.z)
	var p := Vector2(ponto.x, ponto.z)
	var dist_seg: float = _dist_ponto_segmento(p, a, b)
	if dist_seg >= margem_camera:
		return ponto
	var ab: Vector2 = b - a
	if ab.length_squared() < 0.001:
		return ponto
	var perp := Vector2(-ab.y, ab.x).normalized()
	var lado: float = 1.0 if (p - a).dot(perp) >= 0.0 else -1.0
	var empurrao: Vector2 = perp * (lado * (margem_camera - dist_seg + 0.2))
	return Vector3(ponto.x + empurrao.x, ponto.y, ponto.z + empurrao.y)


func _atualizar_alvo_passeio(delta: float) -> Vector3:
	if _pausa_passeio > 0.0:
		_pausa_passeio = maxf(_pausa_passeio - delta, 0.0)
	var chegou: bool = _tem_pos_passeio and _dist_plana(global_position, _pos_passeio) <= 0.4
	if not _tem_pos_passeio or (chegou and _pausa_passeio <= 0.0):
		_indice_passeio += 1
		var ang: float = float(_indice_passeio) * 2.1
		var desloc := Vector3(cos(ang), 0.0, sin(ang)) * raio_passeio
		var cand: Vector3 = jogador.global_position + desloc
		var cam: Camera3D = _obter_camera()
		if cam != null:
			cand = _afastar_linha_camera(cand, cam, jogador.global_position)
		var chao: Dictionary = _sondar_chao(cand)
		if not chao.is_empty():
			var p: Vector3 = chao["position"]
			_pos_passeio = p
		else:
			_pos_passeio = _calcular_alvo_seguir()
		_pausa_passeio = 0.6 if _tem_pos_passeio else 0.0
		_tem_pos_passeio = true
	return _pos_passeio


func _tratar_degraus_e_desniveis(delta: float, vel_h: Vector3, dir_h: Vector3, alvo: Vector3) -> void:
	var passo_h: Vector3 = dir_h * maxf(vel_h.length() * delta, 0.05)
	var col := KinematicCollision3D.new()
	if test_move(global_transform, passo_h, col):
		if col.get_normal().y < cos(floor_max_angle) - 0.01:
			var impacto: Vector3 = col.get_position()
			var topo_ref := Vector3(impacto.x, global_position.y, impacto.z) + dir_h * 0.08
			var espaco: PhysicsDirectSpaceState3D = get_world_3d().direct_space_state
			var rq := PhysicsRayQueryParameters3D.create(
				topo_ref + Vector3.UP * (altura_salto_obstaculo + 0.2),
				topo_ref - Vector3.UP * 0.1
			)
			rq.exclude = [get_rid()]
			rq.collision_mask = mascara_mundo
			rq.hit_from_inside = true
			var hit: Dictionary = espaco.intersect_ray(rq)
			if not hit.is_empty():
				var norm: Vector3 = hit["normal"]
				var pos_t: Vector3 = hit["position"]
				var ganho_y: float = pos_t.y - global_position.y
				if norm.y >= cos(floor_max_angle) - 0.01 and ganho_y > 0.01:
					if ganho_y <= altura_degrau + 0.01:
						var subida := Vector3.UP * (ganho_y + 0.01)
						if not test_move(global_transform, subida) and not test_move(global_transform.translated(subida), passo_h):
							global_position.y += subida.y
							velocity.y = maxf(velocity.y, 0.0)
							_timer_degrau = 0.1
							return
					elif ganho_y <= altura_salto_obstaculo and _cooldown_salto <= 0.0:
						velocity.y = velocidade_salto
						_cooldown_salto = 0.35
						return

	# Salta vao/desnivel a frente se o destino estiver do outro lado
	if is_on_floor() and _cooldown_salto <= 0.0 and _dist_plana(global_position, alvo) > 0.9:
		var frente_chao: Dictionary = _sondar_chao(global_position + dir_h * 0.6)
		if frente_chao.is_empty() and alvo.y >= global_position.y - 1.5:
			velocity.y = velocidade_salto
			_cooldown_salto = 0.4


func _reaparecer_fora_da_camera() -> void:
	var pos_j: Vector3 = jogador.global_position
	var cam: Camera3D = _obter_camera()
	var escolhido: Vector3 = pos_j - _frente_jogador() * 2.0 + Vector3.UP * 0.1
	var achou: bool = false

	if cam != null:
		var cam_tras := Vector3(cam.global_basis.z.x, 0.0, cam.global_basis.z.z)
		if cam_tras.length_squared() < 0.001:
			cam_tras = -_frente_jogador()
		else:
			cam_tras = cam_tras.normalized()

		var candidatos: Array[Vector3] = []
		for dist: float in [2.0, 3.5, 1.2]:
			for ang_deg: float in [0.0, 35.0, -35.0, 70.0, -70.0]:
				var dir_c: Vector3 = cam_tras.rotated(Vector3.UP, deg_to_rad(ang_deg))
				candidatos.append(cam.global_position + dir_c * dist)
		for ang_deg: float in [135.0, -135.0, 180.0]:
			var dir_j: Vector3 = (-cam_tras).rotated(Vector3.UP, deg_to_rad(ang_deg))
			candidatos.append(pos_j + dir_j * 3.5)

		for cand: Vector3 in candidatos:
			var chao: Dictionary = _sondar_chao(Vector3(cand.x, pos_j.y, cand.z))
			if chao.is_empty():
				continue
			var pos_chao: Vector3 = chao["position"] + Vector3.UP * 0.05
			if _fora_da_camera(pos_chao, cam):
				escolhido = pos_chao
				achou = true
				break

	if not achou:
		var chao_fb: Dictionary = _sondar_chao(pos_j - _frente_jogador() * 2.0)
		if not chao_fb.is_empty():
			var p: Vector3 = chao_fb["position"]
			escolhido = p + Vector3.UP * 0.05

	global_position = escolhido
	velocity = Vector3.ZERO
	_tempo_preso = 0.0
	reset_physics_interpolation()
	_definir_estado(Estado.PARADO)


func _fora_da_camera(ponto: Vector3, cam: Camera3D) -> bool:
	var atras: bool = (ponto - cam.global_position).dot(-cam.global_basis.z) < -0.15
	return atras or not cam.is_position_in_frustum(ponto)


func _sondar_chao(pos: Vector3) -> Dictionary:
	var espaco: PhysicsDirectSpaceState3D = get_world_3d().direct_space_state
	var rq := PhysicsRayQueryParameters3D.create(
		pos + Vector3.UP * 2.5,
		pos - Vector3.UP * 2.5
	)
	var exclusoes: Array[RID] = [get_rid()]
	if jogador is PhysicsBody3D:
		exclusoes.append((jogador as PhysicsBody3D).get_rid())
	rq.exclude = exclusoes
	rq.collision_mask = mascara_mundo
	return espaco.intersect_ray(rq)


func _obter_camera() -> Camera3D:
	if camera != null:
		return camera
	if get_viewport() != null:
		return get_viewport().get_camera_3d()
	return null


func _frente_jogador() -> Vector3:
	if jogador is _Jogador:
		return (jogador as _Jogador).direcao_frente()
	var f := Vector3(-jogador.global_basis.z.x, 0.0, -jogador.global_basis.z.z)
	return f.normalized() if f.length_squared() > 0.001 else Vector3.FORWARD


func _angulo_jogador() -> float:
	if jogador is _Jogador:
		return (jogador as _Jogador).angulo_frente
	return jogador.global_rotation.y


func _velocidade_jogador() -> float:
	if jogador is _Jogador:
		return (jogador as _Jogador).velocidade_plana
	if jogador is CharacterBody3D:
		var v: Vector3 = (jogador as CharacterBody3D).velocity
		return Vector2(v.x, v.z).length()
	return Vector2(_vel_estimada_jogador.x, _vel_estimada_jogador.z).length()


func _direcao_movimento_jogador() -> Vector3:
	if jogador is CharacterBody3D:
		var v: Vector3 = (jogador as CharacterBody3D).velocity
		var plano := Vector3(v.x, 0.0, v.z)
		if plano.length_squared() > 0.01:
			return plano.normalized()
	return _frente_jogador()


func _cabeca_jogador() -> Vector3:
	return jogador.global_position + Vector3.UP * 1.4


func _virar_para(direcao: Vector3, delta: float) -> void:
	var plana := Vector2(direcao.x, direcao.z)
	if plana.length_squared() < 0.0001:
		return
	var alvo: float = atan2(-direcao.x, -direcao.z)
	angulo_frente = lerp_angle(angulo_frente, alvo, 1.0 - exp(-velocidade_giro * delta))


func _definir_estado(novo: Estado) -> void:
	if estado == novo:
		return
	estado = novo
	mudou_estado.emit(novo)


static func _dist_plana(a: Vector3, b: Vector3) -> float:
	return Vector2(a.x - b.x, a.z - b.z).length()


static func _dist_ponto_segmento(p: Vector2, a: Vector2, b: Vector2) -> float:
	var ab: Vector2 = b - a
	var len_sq: float = ab.length_squared()
	if len_sq < 0.0001:
		return p.distance_to(a)
	var t: float = clampf((p - a).dot(ab) / len_sq, 0.0, 1.0)
	return p.distance_to(a + ab * t)
