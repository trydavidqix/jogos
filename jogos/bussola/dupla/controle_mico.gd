extends Node
## Conduz o mico (Companheiro) quando controlado pelo jogador.
## Escreve estado, velocidade_plana, angulo_frente e corpo para o Animador ler.

@export_group("Movimento")
@export var velocidade_andar: float = 5.8
@export var velocidade_correr: float = 10.6
@export var aceleracao_chao: float = 36.0
@export var travagem_chao: float = 42.0
@export var aceleracao_ar: float = 18.0
@export var velocidade_giro: float = 20.0
@export var altura_degrau: float = 0.35

@export_group("Salto e Gravidade")
@export var gravidade: float = 26.0
@export var velocidade_salto: float = 11.4
@export var corte_salto: float = 0.45
@export var tempo_borda: float = 0.14
@export var tempo_pedido_salto: float = 0.14
@export var velocidade_queda_maxima: float = 28.0

@export_group("Escalada e Agua")
@export var velocidade_escalar: float = 4.2
@export var distancia_parede: float = 0.52
@export var altura_peito: float = 0.36
@export var nivel_agua: float = -1000.0
@export var profundidade_peito: float = 0.35

var mico: Companheiro
var camera: CameraOrbital
var escalando: bool = false

var _ativo: bool = false
var _timer_borda: float = 0.0
var _timer_pedido_salto: float = 0.0
var _timer_degrau: float = 0.0
var _cooldown_escalar: float = 0.0
var _cortou_salto: bool = false
var _saltar_antes: bool = false
var _agir_antes: bool = false
var _normal_parede: Vector3 = Vector3.BACK
var _topo_t: float = -1.0
var _topo_de: Vector3 = Vector3.ZERO
var _topo_para: Vector3 = Vector3.ZERO
var _ultima_pos_seca: Vector3 = Vector3.ZERO
var _tem_pos_seca: bool = false
var _nado:=false
var _saindo:=false
var _planar:=0.


func _ready() -> void:
	set_physics_process(false)


func configurar(companheiro: Companheiro, cam: CameraOrbital, menino_ref: Jogador = null) -> void:
	mico = companheiro
	camera = cam
	if mico != null:
		gravidade = mico.gravidade
		velocidade_andar = maxf(mico.velocidade_andar, 3.0)
		velocidade_correr = maxf(mico.velocidade_correr, velocidade_andar * 1.65)
		velocidade_salto = maxf(mico.velocidade_salto * 1.15, 9.2)
		if menino_ref != null:
			# Mais agil que o menino: vira mais depressa e salta um pouco mais
			velocidade_salto = maxf(velocidade_salto, menino_ref.velocidade_salto * 1.12)
			velocidade_giro = maxf(menino_ref.velocidade_giro * 1.65, 18.0)
			nivel_agua = menino_ref.nivel_agua
		if mico.is_inside_tree():
			_ultima_pos_seca = mico.global_position
			_tem_pos_seca = true


func ativar(sim: bool) -> void:
	_ativo = sim and mico != null
	set_physics_process(_ativo)
	_timer_borda = 0.0
	_timer_pedido_salto = 0.0
	_timer_degrau = 0.0
	_cooldown_escalar = 0.0
	_cortou_salto = false
	escalando = false
	_topo_t = -1.0
	_nado=false
	_saindo=false
	_planar=0.
	if mico:
		mico.set_meta("controle_ativo",_ativo)
		mico.set_meta("meio",&"")
		mico.set_meta("nivel_nado",nivel_agua)
	if mico != null: mico.set_meta("escalada", "")
	# Evita salto ou acao acidental se a tecla ja estava premida ao trocar
	_saltar_antes = Input.is_action_pressed(&"saltar")
	_agir_antes = Input.is_action_pressed(&"agir")
	if _ativo and mico != null:
		mico.collision_layer = mico.camada_companheiro
		mico.collision_mask = mico.mascara_mundo
		if mico.is_on_floor() and nivel_agua - mico.global_position.y < profundidade_peito * 0.5 and _chao_firme():
			_ultima_pos_seca = mico.global_position
			_tem_pos_seca = true


## O Animador le isto para mostrar as maos na parede e a subida da borda
func _contar_ao_corpo() -> void:
	var modo := "borda" if _topo_t >= 0.0 else ("parede" if escalando else "")
	var meio:=&""
	if _saindo and _topo_t>=0.:
		meio=&"sair"
		mico.set_meta("saida_agua",_topo_t)
		modo=""
	elif _nado:
		meio=&"nadar"
	elif _planar>=.12 and modo=="" and not mico.is_on_floor():meio=&"planar"
	mico.set_meta("meio",meio)
	mico.set_meta("escalada", modo)
	if modo != "parede": mico.set_meta("escalada_vel", Vector2.ZERO); return
	var direita := Vector3.UP.cross(_normal_parede).normalized()
	mico.set_meta("escalada_vel", Vector2(mico.velocity.dot(direita), mico.velocity.dot(_normal_parede.cross(direita))))


func esta_no_ar() -> bool:
	if mico == null:
		return false
	if _topo_t >= 0.0 or escalando:
		return true
	return not mico.is_on_floor() or mico.estado == Companheiro.Estado.PULANDO


func subindo_borda() -> bool:
	return _topo_t >= 0.0


func _physics_process(delta: float) -> void:
	if not _ativo or mico == null or not is_instance_valid(mico):
		return

	var entrada: Vector2 = Input.get_vector(
		&"mover_esquerda", &"mover_direita", &"mover_frente", &"mover_tras"
	)
	var saltar_segurado: bool = Input.is_action_pressed(&"saltar")
	var saltou_agora: bool = not _saltar_antes and (saltar_segurado or Input.is_action_just_pressed(&"saltar"))
	_saltar_antes = saltar_segurado

	var agir_segurado: bool = Input.is_action_pressed(&"agir")
	var agiu_agora: bool = not _agir_antes and (agir_segurado or Input.is_action_just_pressed(&"agir"))
	_agir_antes = agir_segurado

	var correndo_btn: bool = Input.is_action_pressed(&"correr")

	_timer_degrau = maxf(_timer_degrau - delta, 0.0)
	_cooldown_escalar = maxf(_cooldown_escalar - delta, 0.0)
	if saltou_agora:
		_timer_pedido_salto = tempo_pedido_salto
	else:
		_timer_pedido_salto = maxf(_timer_pedido_salto - delta, 0.0)

	var dir_mundo: Vector3 = _entrada_para_mundo(entrada)
	if mico.is_on_floor() and mico.velocidade_plana<.15 and entrada.length() < .12 and entrada.length()>.01:
		_virar_para(dir_mundo,delta)
		dir_mundo=Vector3.ZERO

	if _topo_t >= 0.0:
		_processar_subida_borda(delta)
		if _topo_t<0.:_saindo=false
	elif _nado:
		_nadar(delta,dir_mundo,correndo_btn,saltou_agora)
	elif escalando:
		_processar_escalada(delta, entrada, saltou_agora, agiu_agora)
	else:
		_processar_terra_e_ar(delta, dir_mundo, correndo_btn, saltar_segurado, agiu_agora)

	_verificar_agua()

	_contar_ao_corpo()
	if not escalando:
		mico.velocidade_plana = Vector2(mico.velocity.x, mico.velocity.z).length()
	if mico.corpo != null:
		mico.corpo.rotation.y = mico.angulo_frente
	mico.olhar_para = mico.global_position + _frente() * 3.0 + Vector3.UP * 0.45


func _processar_terra_e_ar(
	delta: float,
	dir_mundo: Vector3,
	correndo_btn: bool,
	saltar_segurado: bool,
	agiu_agora: bool
) -> void:
	if _tentar_iniciar_escalada(dir_mundo, agiu_agora):
		return

	var no_chao_antes: bool = mico.is_on_floor()
	if no_chao_antes:
		_timer_borda = tempo_borda
		_cortou_salto = false
		if nivel_agua - mico.global_position.y < profundidade_peito * 0.5 and _chao_firme():
			_ultima_pos_seca = mico.global_position
			_tem_pos_seca = true
	else:
		_timer_borda = maxf(_timer_borda - delta, 0.0)

	var vel_h: Vector3 = Vector3(mico.velocity.x, 0.0, mico.velocity.z)
	mico.set_meta("freia",no_chao_antes and dir_mundo.is_zero_approx())
	mico.set_meta("inverte",no_chao_antes and vel_h.normalized().dot(dir_mundo)<-.62)
	_planar=_planar+delta if not no_chao_antes and mico.velocity.y<-.5 and saltar_segurado else 0.
	var vel_alvo: float = velocidade_correr if correndo_btn else velocidade_andar
	var taxa: float = aceleracao_chao if no_chao_antes else aceleracao_ar

	if dir_mundo.length_squared() > 0.001:
		var alvo_h: Vector3 = dir_mundo * vel_alvo
		if no_chao_antes and vel_h.dot(dir_mundo) < 0.0:
			taxa = travagem_chao
		vel_h = vel_h.move_toward(alvo_h, taxa * delta)
		_virar_para(dir_mundo, delta)
	elif no_chao_antes:
		vel_h = vel_h.move_toward(Vector3.ZERO, travagem_chao * delta)

	mico.velocity.x = vel_h.x
	mico.velocity.z = vel_h.z

	if _timer_pedido_salto > 0.0 and _timer_borda > 0.0:
		_desviar_quina(dir_mundo)
		mico.velocity.y = velocidade_salto
		_timer_pedido_salto = 0.0
		_timer_borda = 0.0
		_timer_degrau = 0.0
		_cortou_salto = false
		mico._definir_estado(Companheiro.Estado.PULANDO)
	else:
		if mico.velocity.y > 0.0 and not saltar_segurado and not _cortou_salto and mico.estado == Companheiro.Estado.PULANDO:
			mico.velocity.y *= corte_salto
			_cortou_salto = true
		if not no_chao_antes:
			if _planar>=.12:
				mico.velocity.y=move_toward(mico.velocity.y,-2.25,gravidade*1.5*delta)
			else:mico.velocity.y = maxf(mico.velocity.y - gravidade * delta, -velocidade_queda_maxima)

	if (no_chao_antes or _timer_degrau > 0.0) and mico.velocity.y <= 0.1 and vel_h.length() > 0.1:
		_tentar_subir_degrau(delta, vel_h)

	mico.move_and_slide()

	var no_chao_depois: bool = mico.is_on_floor()
	if no_chao_depois:
		if nivel_agua - mico.global_position.y < profundidade_peito * 0.5 and _chao_firme():
			_ultima_pos_seca = mico.global_position
			_tem_pos_seca = true
		var vel_plano: float = Vector2(mico.velocity.x, mico.velocity.z).length()
		if vel_plano < 0.15:
			mico._definir_estado(Companheiro.Estado.PARADO)
		elif correndo_btn and vel_plano > velocidade_andar * 0.9:
			mico._definir_estado(Companheiro.Estado.CORRENDO)
		else:
			mico._definir_estado(Companheiro.Estado.ANDANDO)
	elif _timer_degrau <= 0.0:
		mico._definir_estado(Companheiro.Estado.PULANDO)


func _desviar_quina(entrada:Vector3) -> void:
	# Uma quina sobre a cabeça não deve consumir o salto se a cápsula
	# passa logo ao lado. Testa o trajeto inteiro, inclusive o recuo.
	var t:=mico.global_transform
	var alto:=Vector3.UP*.38
	var choque:=KinematicCollision3D.new()
	if not mico.test_move(t,alto,choque) or choque.get_normal().y>-.65:return
	var frente:=entrada.normalized() if not entrada.is_zero_approx() else _frente()
	var lado:=frente.cross(Vector3.UP)
	for d:float in [.06,.12,.18,.24]:
		for rumo:Vector3 in [-frente,lado,-lado,frente]:
			var passo:=rumo*d
			if mico.test_move(t,passo) or mico.test_move(t.translated(passo),alto):continue
			mico.move_and_collide(passo)
			return

func _tentar_iniciar_escalada(dir_mundo: Vector3, agiu_agora: bool) -> bool:
	if _cooldown_escalar > 0.0:
		return false
	var dir_sonda: Vector3 = dir_mundo.normalized() if dir_mundo.length_squared() > 0.01 else _frente()
	var hit: Dictionary = _sondar_parede(dir_sonda, distancia_parede, altura_peito)
	if hit.is_empty():
		return false
	var col: Object = hit["collider"]
	if not (col is Node and (col as Node).is_in_group(&"escalavel")):
		return false
	var normal: Vector3 = hit["normal"]
	if absf(normal.y) >= 0.5:
		return false
	var empurrando: bool = dir_mundo.length() > 0.2 and dir_mundo.normalized().dot(-normal) > 0.35
	if not empurrando and not agiu_agora:
		return false

	_normal_parede = normal.normalized()
	escalando = true
	mico.velocity = Vector3.ZERO
	mico.velocidade_plana = 0.0
	mico._definir_estado(Companheiro.Estado.PARADO)
	return true


func _processar_escalada(
	delta: float,
	entrada: Vector2,
	saltou_agora: bool,
	agiu_agora: bool
) -> void:
	if saltou_agora:
		# Salto para largar a parede para tras
		escalando = false
		_cooldown_escalar = 0.28
		mico.velocity = _normal_parede * 4.8 + Vector3.UP * (velocidade_salto * 0.8)
		mico._definir_estado(Companheiro.Estado.PULANDO)
		_timer_pedido_salto=0.
		_timer_borda=0.
		mico.move_and_slide()
		return

	if agiu_agora or (mico.is_on_floor() and entrada.y > 0.25):
		escalando = false
		_cooldown_escalar = 0.25
		mico.velocity = Vector3.ZERO
		mico._definir_estado(Companheiro.Estado.PARADO if mico.is_on_floor() else Companheiro.Estado.PULANDO)
		return

	var hit_peito: Dictionary = _sondar_parede(-_normal_parede, distancia_parede + 0.30, altura_peito)
	var hit_topo: Dictionary = _sondar_parede(-_normal_parede, distancia_parede + 0.30, altura_peito + 0.28)

	# Chegou a borda superior enquanto sobe: sobe sozinho para o topo
	if -entrada.y > 0.1 and (hit_topo.is_empty() or hit_peito.is_empty()):
		if _iniciar_subida_borda():
			return

	if hit_peito.is_empty():
		escalando = false
		_cooldown_escalar = 0.25
		if -entrada.y > 0.1:
			mico.velocity = -_normal_parede * 2.5 + Vector3.UP * (velocidade_salto * 0.55)
		mico._definir_estado(Companheiro.Estado.PULANDO)
		return

	var col: Object = hit_peito["collider"]
	var normal: Vector3 = hit_peito["normal"]
	if not (col is Node and (col as Node).is_in_group(&"escalavel")) or absf(normal.y) >= 0.65:
		escalando = false
		_cooldown_escalar = 0.25
		mico._definir_estado(Companheiro.Estado.PULANDO)
		return

	_normal_parede = normal.normalized()
	var cima: Vector3 = (Vector3.UP - _normal_parede * Vector3.UP.dot(_normal_parede)).normalized()
	var direita: Vector3 = cima.cross(_normal_parede).normalized()
	var mov: Vector3 = direita * entrada.x + cima * (-entrada.y)
	if mov.length() > 1.0:
		mov = mov.normalized()

	mico.velocity = mov * velocidade_escalar - _normal_parede * 1.4
	_virar_para(-_normal_parede, delta)
	mico.move_and_slide()

	var vel_esc: float = mov.length() * velocidade_escalar
	mico.velocidade_plana = vel_esc
	mico._definir_estado(Companheiro.Estado.ANDANDO if vel_esc > 0.2 else Companheiro.Estado.PARADO)


func _iniciar_subida_borda() -> bool:
	var espaco: PhysicsDirectSpaceState3D = mico.get_world_3d().direct_space_state
	for avanco: float in [0.42, 0.62, 0.82]:
		var alvo_xz: Vector3 = mico.global_position - _normal_parede * avanco
		var rq: PhysicsRayQueryParameters3D = PhysicsRayQueryParameters3D.create(
			Vector3(alvo_xz.x, mico.global_position.y + 1.15, alvo_xz.z),
			Vector3(alvo_xz.x, mico.global_position.y - 0.35, alvo_xz.z)
		)
		rq.exclude = [mico.get_rid()]
		rq.collision_mask = mico.mascara_mundo
		var hit: Dictionary = espaco.intersect_ray(rq)
		if hit.is_empty():
			continue
		var norm: Vector3 = hit["normal"]
		if norm.y < cos(mico.floor_max_angle) - 0.01:
			continue
		var pos_topo: Vector3 = (hit["position"] as Vector3) + Vector3.UP * 0.04
		if _nado and (pos_topo.y<nivel_agua+.04 or pos_topo.y<=mico.global_position.y):continue
		var base_teste: Transform3D = mico.global_transform.translated(_normal_parede * 0.02)
		var subida: Vector3 = Vector3.UP * maxf(pos_topo.y - mico.global_position.y, 0.0)
		var desloc_h: Vector3 = Vector3(pos_topo.x - base_teste.origin.x, 0.0, pos_topo.z - base_teste.origin.z)
		if mico.test_move(base_teste, subida):
			continue
		if mico.test_move(base_teste.translated(subida), desloc_h):
			continue
		escalando = false
		_cooldown_escalar = 0.3
		_topo_t = 0.0
		_topo_de = mico.global_position
		_topo_para = pos_topo
		mico.velocity = Vector3.ZERO
		mico._definir_estado(Companheiro.Estado.ANDANDO)
		return true
	return false


func _processar_subida_borda(delta: float) -> void:
	_topo_t = minf(_topo_t + delta / 0.28, 1.0)
	var sobe: float = smoothstep(0.0, 0.65, _topo_t)
	var anda: float = smoothstep(0.45, 1.0, _topo_t)
	mico.global_position = Vector3(
		lerpf(_topo_de.x, _topo_para.x, anda),
		lerpf(_topo_de.y, _topo_para.y, sobe),
		lerpf(_topo_de.z, _topo_para.z, anda)
	)
	mico.velocity = Vector3.ZERO
	mico.velocidade_plana = 2.0
	if _topo_t >= 1.0:
		_topo_t = -1.0
		mico.velocity = Vector3(0.0, -0.5, 0.0)
		mico.move_and_slide()
		if mico.is_on_floor() and _chao_firme():
			_ultima_pos_seca = mico.global_position
			_tem_pos_seca = true
		mico._definir_estado(Companheiro.Estado.PARADO)


## Chao por baixo a toda a volta: a beira do cais nao serve para voltar, ele escorregava de novo.
func _chao_firme() -> bool:
	var espaco: PhysicsDirectSpaceState3D = mico.get_world_3d().direct_space_state
	for lado: Vector3 in [Vector3(0.3, 0, 0), Vector3(-0.3, 0, 0), Vector3(0, 0, 0.3), Vector3(0, 0, -0.3)]:
		var de: Vector3 = mico.global_position + lado + Vector3.UP * 0.4
		var rq: PhysicsRayQueryParameters3D = PhysicsRayQueryParameters3D.create(de, de + Vector3.DOWN * 0.8, mico.mascara_mundo, [mico.get_rid()])
		if espaco.intersect_ray(rq).is_empty():
			return false
	return true


func _verificar_agua() -> void:
	if _nado or _saindo:return
	if nivel_agua - mico.global_position.y < profundidade_peito:
		return
	# A queda acidental conserva o resgate da dupla. Agir ao mergulhar
	# confirma o nado, sem acrescentar ações nem estados à API pública.
	if Input.is_action_pressed("agir"):
		_nado=true
		_planar=0.
		escalando=false
		mico.velocity.y*=.18
		mico.set_meta("nivel_nado",nivel_agua)
		mico._definir_estado(Companheiro.Estado.ANDANDO)
		return
	if not _tem_pos_seca:
		return
	escalando = false
	_topo_t = -1.0
	mico.global_position = _ultima_pos_seca + Vector3.UP * 0.05
	mico.velocity = Vector3.ZERO
	mico.velocidade_plana = 0.0
	mico.reset_physics_interpolation()
	mico._definir_estado(Companheiro.Estado.PARADO)


func _nadar(dt:float,dir:Vector3,rapido:bool,saltar:bool):
	if dir.length_squared()>.001:_virar_para(dir,dt)
	var h:=mico.velocity.slide(Vector3.UP).move_toward(dir*(6. if rapido else 3.8),13.*dt)
	var alvo:=nivel_agua-profundidade_peito
	mico.velocity=h+Vector3.UP*lerpf(mico.velocity.y,clampf((alvo-mico.global_position.y)*7.,-3.,3.),1.-exp(-dt*10.))
	mico.move_and_slide()
	if mico.is_on_floor() and mico.global_position.y>alvo+.05:
		_nado=false
		return
	if dir.length_squared()>.04 or saltar:
		_normal_parede=-_frente()
		if _iniciar_subida_borda():
			_nado=false
			_saindo=true
			_timer_pedido_salto=0.
			return
	if saltar:
		_nado=false
		mico.velocity.y=velocidade_salto*.82
		mico._definir_estado(Companheiro.Estado.PULANDO)
		mico.move_and_slide()


func _tentar_subir_degrau(delta: float, vel_h: Vector3) -> void:
	var dir_h: Vector3 = vel_h.normalized()
	var passo_h: Vector3 = dir_h * maxf(vel_h.length() * delta, 0.04)
	var col_frente: KinematicCollision3D = KinematicCollision3D.new()
	if not mico.test_move(mico.global_transform, passo_h, col_frente):
		return
	if col_frente.get_normal().y >= cos(mico.floor_max_angle) - 0.01:
		return

	var impacto: Vector3 = col_frente.get_position()
	var ponto_topo: Vector3 = Vector3(impacto.x, mico.global_position.y, impacto.z) + dir_h * 0.05
	var espaco: PhysicsDirectSpaceState3D = mico.get_world_3d().direct_space_state
	var rq: PhysicsRayQueryParameters3D = PhysicsRayQueryParameters3D.create(
		ponto_topo + Vector3.UP * (altura_degrau + 0.05),
		ponto_topo - Vector3.UP * 0.05
	)
	rq.exclude = [mico.get_rid()]
	rq.collision_mask = mico.mascara_mundo
	rq.hit_from_inside = true
	var hit: Dictionary = espaco.intersect_ray(rq)
	if hit.is_empty():
		return
	var norm_topo: Vector3 = hit["normal"]
	if norm_topo.y < cos(mico.floor_max_angle) - 0.01:
		return
	var pos_topo: Vector3 = hit["position"]
	var ganho_y: float = pos_topo.y - mico.global_position.y
	if ganho_y <= 0.01 or ganho_y > altura_degrau + 0.01:
		return

	var subida: Vector3 = Vector3.UP * (ganho_y + 0.01)
	if mico.test_move(mico.global_transform, subida):
		return
	if mico.test_move(mico.global_transform.translated(subida), passo_h):
		return

	mico.global_position.y += subida.y
	mico.velocity.y = maxf(mico.velocity.y, 0.0)
	_timer_degrau = 0.1


func _sondar_parede(direcao: Vector3, distancia: float, altura: float) -> Dictionary:
	var espaco: PhysicsDirectSpaceState3D = mico.get_world_3d().direct_space_state
	var origem: Vector3 = mico.global_position + Vector3.UP * altura
	var rq: PhysicsRayQueryParameters3D = PhysicsRayQueryParameters3D.create(origem, origem + direcao * distancia)
	rq.exclude = [mico.get_rid()]
	rq.collision_mask = mico.mascara_mundo
	return espaco.intersect_ray(rq)


func _entrada_para_mundo(entrada: Vector2) -> Vector3:
	if entrada.length_squared() < 0.0001:
		return Vector3.ZERO
	var cam: Node3D = camera.camera if camera != null and camera.camera != null else null
	if cam == null and mico.get_viewport() != null:
		cam = mico.get_viewport().get_camera_3d()

	var frente: Vector3 = Vector3.FORWARD
	var direita: Vector3 = Vector3.RIGHT
	if cam != null:
		var f: Vector3 = Vector3(-cam.global_basis.z.x, 0.0, -cam.global_basis.z.z)
		var d: Vector3 = Vector3(cam.global_basis.x.x, 0.0, cam.global_basis.x.z)
		if f.length_squared() > 0.001 and d.length_squared() > 0.001:
			frente = f.normalized()
			direita = d.normalized()

	var dir: Vector3 = direita * entrada.x - frente * entrada.y
	if dir.length() > 1.0:
		dir = dir.normalized()
	return dir


func _frente() -> Vector3:
	return Vector3(-sin(mico.angulo_frente), 0.0, -cos(mico.angulo_frente))


func _virar_para(direcao: Vector3, delta: float) -> void:
	var plana: Vector2 = Vector2(direcao.x, direcao.z)
	if plana.length_squared() < 0.0001:
		return
	var alvo: float = atan2(-direcao.x, -direcao.z)
	mico.angulo_frente = lerp_angle(mico.angulo_frente, alvo, 1.0 - exp(-velocidade_giro * delta))
