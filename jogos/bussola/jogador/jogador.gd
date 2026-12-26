class_name Jogador
extends CharacterBody3D

const _Entradas := preload("res://jogador/entradas.gd")

enum Estado {
	PARADO,
	ANDANDO,
	CORRENDO,
	PULANDO,
	CAINDO,
	PLANANDO,
	NADANDO,
	ESCALANDO,
}

signal saltou
signal pousou(forca: float)
signal mudou_estado(novo: Estado)

@export_group("Movimento")
@export var velocidade_andar: float = 5.5
@export var velocidade_correr: float = 9.0
@export var aceleracao_chao: float = 28.0
@export var travagem_chao: float = 34.0
@export var aceleracao_ar: float = 12.0
@export var velocidade_giro: float = 12.0
@export var altura_degrau: float = 0.35

@export_group("Salto e Gravidade")
@export var gravidade: float = 26.0
@export var velocidade_salto: float = 10.5
@export var corte_salto: float = 0.45
@export var tempo_borda: float = 0.14
@export var tempo_pedido_salto: float = 0.15
@export var velocidade_queda_maxima: float = 28.0

@export_group("Planar")
@export var velocidade_planar_queda: float = 2.4
@export var velocidade_planar_horizontal: float = 7.0
@export var aceleracao_planar: float = 8.0
@export var atraso_planar: float = 0.12
@export var gasto_folego_planar: float = 6.0

@export_group("Nadar")
@export var nivel_agua: float = -1000.0
const ALTURA_MARGEM := 2.4  ## ate onde se sobe da agua, acima do nivel
@export var profundidade_nado: float = 0.9
@export var velocidade_nadar: float = 4.2
@export var velocidade_nadar_rapido: float = 6.0
@export var aceleracao_agua: float = 10.0
@export var empuxo_agua: float = 6.0
@export var velocidade_subida_agua: float = 4.5
@export var amortecimento_agua: float = 8.0
@export var gasto_folego_nadar: float = 12.0

@export_group("Escalar e Folego")
@export var velocidade_escalar: float = 3.2
@export var folego_maximo: float = 100.0
@export var gasto_folego_escalar: float = 18.0
@export var gasto_folego_segurar: float = 4.0
@export var recuperacao_folego: float = 28.0
@export var distancia_parede: float = 0.6
@export var altura_peito: float = 1.0

@export_group("Referencias")
@export var referencia_camera: Node3D

var estado: Estado = Estado.PARADO
var velocidade_plana: float = 0.0
var folego: float = 100.0
var angulo_frente: float = 0.0
var corpo: Node3D

var _timer_borda: float = 0.0
var _timer_pedido_salto: float = 0.0
var _timer_degrau: float = 0.0
var _timer_planar: float = 0.0
var _cooldown_escalar: float = 0.0
var _empurra_borda: float = 0.0  ## ha quanto tempo nada contra uma margem
var _saida_t: float = -1.0  ## a subir da agua para a margem, de 0 a 1
var _saida_de: Vector3
var _saida_para: Vector3
var _topo_t := -1.
var _topo_de:Vector3
var _topo_para:Vector3
var _quina:Vector3
var _cortou_salto: bool = false
var _esgotado: bool = false
var _normal_parede: Vector3 = Vector3.BACK
var _saltar_antes: bool = false
var _agir_antes: bool = false


func _ready() -> void:
	_Entradas.garantir_acoes()
	folego = folego_maximo
	corpo = get_node_or_null("Corpo") as Node3D
	if corpo == null:
		corpo = Node3D.new()
		corpo.name = "Corpo"
		add_child(corpo)
	angulo_frente = corpo.rotation.y


func direcao_frente() -> Vector3:
	return Vector3(-sin(angulo_frente), 0.0, -cos(angulo_frente))


func _physics_process(delta: float) -> void:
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
	# Um toque leve no analógico orienta os pés sem deslocar a cápsula.
	if is_on_floor() and estado==Estado.PARADO and entrada.length() < .16 and entrada.length() > .01:
		_virar_para(dir_mundo,delta)
		dir_mundo=Vector3.ZERO

	if _topo_t>=0.:
		_transpor(delta)
	elif _saida_t >= 0.0:
		_subir_margem(delta)
	elif estado == Estado.ESCALANDO:
		_processar_escalada(delta, entrada, saltou_agora, agiu_agora)
	elif estado == Estado.NADANDO:
		_processar_nado(delta, dir_mundo, correndo_btn, saltou_agora, agiu_agora)
	else:
		_processar_terra_e_ar(delta, dir_mundo, correndo_btn, saltar_segurado, agiu_agora)

	velocidade_plana = Vector2(velocity.x, velocity.z).length()
	if corpo != null:
		corpo.rotation.y = angulo_frente


var _destino_chao:=Vector3.ZERO
var _diferenca_chao:=0.

func _curva_chao(v:Vector3, destino:Vector3, passo:float)->Vector3:
	# Curva S simétrica. A área e o tempo até o alvo continuam os mesmos
	# da rampa linear. A derivada inicial é 68% da taxa, sem quadro morto.
	var d:=v.distance_to(destino)
	if d<=passo:
		_diferenca_chao=0.
		return destino
	if destino.distance_squared_to(_destino_chao)>.0025 or d>_diferenca_chao:
		_destino_chao=destino
		_diferenca_chao=d
	var x:=d/_diferenca_chao
	var t:=x
	for i in 3:
		t-=(t-.32*sin(TAU*t)/TAU-x)/(1.-.32*cos(TAU*t))
	t=maxf(0.,t-passo/_diferenca_chao)
	return v.move_toward(destino,d-_diferenca_chao*(t-.32*sin(TAU*t)/TAU))

func _processar_terra_e_ar(
	delta: float,
	dir_mundo: Vector3,
	correndo_btn: bool,
	saltar_segurado: bool,
	agiu_agora: bool
) -> void:
	var profundidade: float = nivel_agua - global_position.y
	if profundidade >= profundidade_nado:
		velocity.y *= 0.25
		_definir_estado(Estado.NADANDO)
		return

	if _tentar_iniciar_escalada(dir_mundo, agiu_agora):
		return

	var no_chao_antes: bool = is_on_floor()
	var vel_y_antes: float = velocity.y

	if no_chao_antes:
		_timer_borda = tempo_borda
		_timer_planar = 0.0
		_cortou_salto = false
		_recuperar_folego(delta)
	else:
		_timer_borda = maxf(_timer_borda - delta, 0.0)

	if not no_chao_antes and _timer_degrau <= 0.0 and saltar_segurado and velocity.y < -0.5:
		_timer_planar += delta
	else:
		_timer_planar = 0.0

	var quer_planar: bool = (
		_timer_planar >= atraso_planar
		and folego > 0.0
		and not _esgotado
	)

	# Movimento horizontal
	var vel_h := Vector3(velocity.x, 0.0, velocity.z)
	var inversao:=no_chao_antes and vel_h.length()>2.1 and vel_h.normalized().dot(dir_mundo)<-.62
	set_meta(&"inverte",inversao)
	set_meta(&"freia",no_chao_antes and dir_mundo.is_zero_approx())
	var vel_alvo: float = velocidade_correr if correndo_btn else velocidade_andar
	var taxa: float = aceleracao_chao
	if quer_planar:
		vel_alvo = velocidade_planar_horizontal
		taxa = aceleracao_planar
	elif not no_chao_antes:
		taxa = aceleracao_ar

	if dir_mundo.length_squared() > 0.001:
		var alvo_h: Vector3 = dir_mundo * vel_alvo
		if no_chao_antes and vel_h.dot(dir_mundo) < 0.0:
			taxa = travagem_chao
		if no_chao_antes:
			vel_h = _curva_chao(vel_h, alvo_h, taxa * delta)
		else:
			_diferenca_chao=0.
			vel_h = vel_h.move_toward(alvo_h, taxa * delta)
		if inversao:
			var rumo:=atan2(-dir_mundo.x,-dir_mundo.z)
			var arco:=absf(angle_difference(angulo_frente,rumo))/PI
			angulo_frente=rotate_toward(angulo_frente,rumo,velocidade_giro*delta*(1.-.24*cos(TAU*arco)))
		else:
			_virar_para(dir_mundo, delta)
	elif no_chao_antes:
		vel_h = _curva_chao(vel_h, Vector3.ZERO, travagem_chao * delta)

	velocity.x = vel_h.x
	velocity.z = vel_h.z

	# Salto com tempo de borda e pedido antecipado
	if _timer_pedido_salto > 0.0 and _timer_borda > 0.0:
		velocity.y = velocidade_salto
		_timer_pedido_salto = 0.0
		_timer_borda = 0.0
		_timer_degrau = 0.0
		_cortou_salto = false
		_definir_estado(Estado.PULANDO)
		saltou.emit()
	else:
		# Corte de salto variavel ao soltar cedo
		if velocity.y > 0.0 and not saltar_segurado and not _cortou_salto and estado == Estado.PULANDO:
			var trecho:=1.-clampf(velocity.y/velocidade_salto,0.,1.)
			velocity.y *= lerpf(corte_salto,1.,smoothstep(.16,.88,trecho))
			_cortou_salto = true

		if quer_planar:
			velocity.y = move_toward(velocity.y, -velocidade_planar_queda, gravidade * 1.5 * delta)
			folego = maxf(folego - gasto_folego_planar * delta, 0.0)
			if folego <= 0.0:
				_esgotado = true
		elif not no_chao_antes:
			velocity.y = maxf(velocity.y - gravidade * delta, -velocidade_queda_maxima)

	if (no_chao_antes or _timer_degrau > 0.0) and velocity.y <= 0.1 and vel_h.length() > 0.1:
		_tentar_subir_degrau(delta, vel_h)

	move_and_slide()

	var no_chao_depois: bool = is_on_floor()
	if no_chao_depois:
		var estava_no_ar: bool = (
			estado == Estado.PULANDO or estado == Estado.CAINDO or estado == Estado.PLANANDO
		)
		if estava_no_ar and _timer_degrau <= 0.0:
			pousou.emit(absf(vel_y_antes))
		var vel_plano: float = Vector2(velocity.x, velocity.z).length()
		if vel_plano < 0.15:
			_definir_estado(Estado.PARADO)
		elif correndo_btn and vel_plano > velocidade_andar * 0.9:
			_definir_estado(Estado.CORRENDO)
		else:
			_definir_estado(Estado.ANDANDO)
	elif _timer_degrau <= 0.0:
		if quer_planar and folego > 0.0:
			_definir_estado(Estado.PLANANDO)
		elif velocity.y > 0.0:
			_definir_estado(Estado.PULANDO)
		else:
			_definir_estado(Estado.CAINDO)


func _processar_nado(
	delta: float,
	dir_mundo: Vector3,
	correndo_btn: bool,
	saltou_agora: bool,
	agiu_agora: bool
) -> void:
	if _tentar_iniciar_escalada(dir_mundo, agiu_agora):
		return
	if _tentar_sair_da_agua(delta, dir_mundo, saltou_agora):
		return

	var profundidade: float = nivel_agua - global_position.y
	if profundidade < profundidade_nado - 0.15:
		_definir_estado(Estado.PARADO if is_on_floor() else Estado.CAINDO)
		return

	var rapido: bool = correndo_btn and dir_mundo.length_squared() > 0.01 and folego > 0.0 and not _esgotado
	var vel_alvo: float = velocidade_nadar_rapido if rapido else velocidade_nadar
	if rapido:
		folego = maxf(folego - gasto_folego_nadar * delta, 0.0)
		if folego <= 0.0:
			_esgotado = true
	elif dir_mundo.length_squared() < 0.01:
		_recuperar_folego(delta * 0.5)

	var vel_h := Vector3(velocity.x, 0.0, velocity.z)
	var alvo_h: Vector3 = dir_mundo * vel_alvo
	vel_h = vel_h.move_toward(alvo_h, aceleracao_agua * delta)
	velocity.x = vel_h.x
	velocity.z = vel_h.z
	if dir_mundo.length_squared() > 0.001:
		_virar_para(dir_mundo, delta)

	# Empuxo mantem o peito junto a superficie sem afundar
	var alvo_y: float = nivel_agua - profundidade_nado
	var vel_y_alvo: float = clampf((alvo_y - global_position.y) * empuxo_agua, -velocidade_subida_agua, velocidade_subida_agua)
	velocity.y = lerpf(velocity.y, vel_y_alvo, 1.0 - exp(-amortecimento_agua * delta))

	if saltou_agora and is_on_floor():
		velocity.y = velocidade_salto * 0.75
		_definir_estado(Estado.PULANDO)
		saltou.emit()

	# Escadas e rampas que entram na agua: sobe degrau a degrau
	if dir_mundo.length() > 0.2 and _timer_degrau <= 0.0:
		_tentar_subir_degrau(delta, vel_h if vel_h.length() > 0.3 else dir_mundo)
	move_and_slide()


## Cais, pier e pedras: quem nada contra a margem (ou salta junto dela) sobe sozinho. Ninguem fica preso na agua.
func _tentar_sair_da_agua(delta: float, dir_mundo: Vector3, saltou_agora: bool) -> bool:
	if dir_mundo.length() < 0.2 and not saltou_agora:
		_empurra_borda = 0.0
		return false
	var dir: Vector3 = dir_mundo.normalized() if dir_mundo.length() >= 0.2 else direcao_frente()
	_empurra_borda += delta
	if _empurra_borda < 0.25 and not saltou_agora:
		return false
	var espaco: PhysicsDirectSpaceState3D = get_world_3d().direct_space_state
	for longe: float in [0.55, 0.85, 1.2]:
		var p: Vector3 = global_position + dir * longe
		var rq := PhysicsRayQueryParameters3D.create(Vector3(p.x, nivel_agua + ALTURA_MARGEM, p.z), Vector3(p.x, nivel_agua + 0.05, p.z), collision_mask, [get_rid()])
		var hit: Dictionary = espaco.intersect_ray(rq)
		if hit.is_empty() or (hit["normal"] as Vector3).y < cos(floor_max_angle):
			continue
		var topo: Vector3 = hit["position"] + Vector3.UP * 0.04
		# Nade até a distância de alcance da mão antes de se içar no cais.
		var origem:=Vector3(global_position.x,topo.y-.12,global_position.z)
		var face:=espaco.intersect_ray(PhysicsRayQueryParameters3D.create(origem,origem+dir*longe,collision_mask,[get_rid()]))
		if face and origem.distance_to(face.position)>.39 and not saltou_agora:continue
		var subida := Vector3.UP * (topo.y - global_position.y)
		if test_move(global_transform, subida) or test_move(global_transform.translated(subida), dir * longe):
			continue
		_empurra_borda = 0.0
		_saida_t = 0.0
		_saida_de = global_position
		_saida_para = topo
		_quina=Vector3(face.position.x,topo.y-.035,face.position.z) if face else topo
		velocity = Vector3.ZERO
		_definir_estado(Estado.PULANDO)
		saltou.emit()
		return true
	return false


func _subir_margem(delta: float) -> void:
	_saida_t = minf(_saida_t + delta / 0.55, 1.0)
	var sobe: float = smoothstep(0.0, 0.7, _saida_t)
	var anda: float = smoothstep(0.55, 1.0, _saida_t)
	global_position = Vector3(lerpf(_saida_de.x, _saida_para.x, anda), lerpf(_saida_de.y, _saida_para.y, sobe), lerpf(_saida_de.z, _saida_para.z, anda))
	if _saida_t >= 1.0:
		_saida_t = -1.0
		_definir_estado(Estado.CAINDO)


func _tentar_iniciar_escalada(dir_mundo: Vector3, agiu_agora: bool) -> bool:
	if folego <= 0.0 or _esgotado or _cooldown_escalar > 0.0:
		return false
	var dir_sonda: Vector3 = dir_mundo.normalized() if dir_mundo.length_squared() > 0.01 else direcao_frente()
	var hit: Dictionary = _sondar_parede(dir_sonda, distancia_parede)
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
	velocity = Vector3.ZERO
	_definir_estado(Estado.ESCALANDO)
	return true


func _processar_escalada(
	delta: float,
	entrada: Vector2,
	saltou_agora: bool,
	agiu_agora: bool
) -> void:
	var hit: Dictionary = _sondar_parede(-_normal_parede, distancia_parede + 0.25)
	if hit.is_empty():
		_cooldown_escalar = 0.25
		if -entrada.y > 0.1:
			if _buscar_topo():return
			velocity = -_normal_parede * 2.5 + Vector3.UP * (velocidade_salto * 0.6)
			_definir_estado(Estado.PULANDO)
		else:
			_definir_estado(Estado.CAINDO)
		return

	var col: Object = hit["collider"]
	var normal: Vector3 = hit["normal"]
	if not (col is Node and (col as Node).is_in_group(&"escalavel")) or absf(normal.y) >= 0.65:
		_cooldown_escalar = 0.25
		_definir_estado(Estado.CAINDO)
		return
	_normal_parede = normal.normalized()

	if saltou_agora:
		velocity = _normal_parede * 4.5 + Vector3.UP * (velocidade_salto * 0.8)
		_timer_pedido_salto=0.
		_timer_borda=0.
		_cortou_salto=false
		_cooldown_escalar = 0.25
		_definir_estado(Estado.PULANDO)
		saltou.emit()
		move_and_slide()
		return

	if agiu_agora or (is_on_floor() and entrada.y > 0.25):
		_cooldown_escalar = 0.25
		_definir_estado(Estado.PARADO if is_on_floor() else Estado.CAINDO)
		return

	var cima: Vector3 = (Vector3.UP - _normal_parede * Vector3.UP.dot(_normal_parede)).normalized()
	var direita: Vector3 = cima.cross(_normal_parede).normalized()
	var mov: Vector3 = direita * entrada.x + cima * (-entrada.y)
	if mov.length() > 1.0:
		mov = mov.normalized()

	velocity = mov * velocidade_escalar - _normal_parede * 1.5
	_virar_para(-_normal_parede, delta)

	var taxa_gasto: float = gasto_folego_escalar if entrada.length() > 0.1 else gasto_folego_segurar
	folego = maxf(folego - taxa_gasto * delta, 0.0)
	if folego <= 0.0:
		_esgotado = true
		_cooldown_escalar = 0.5
		velocity = _normal_parede * 2.0 + Vector3.DOWN * 1.0
		_definir_estado(Estado.CAINDO)
		return

	move_and_slide()


func _buscar_topo()->bool:
	var frente:=(-_normal_parede).slide(Vector3.UP).normalized()
	var alvo:=global_position+frente*.56
	var raio:=PhysicsRayQueryParameters3D.create(alvo+Vector3.UP*(altura_peito+.38),alvo,collision_mask,[get_rid()])
	var hit:=get_world_3d().direct_space_state.intersect_ray(raio)
	if hit.is_empty() or hit.normal.y<cos(floor_max_angle):return false
	var subida:Vector3=Vector3.UP*(hit.position.y-global_position.y+.035)
	var livre:=global_transform.translated(-frente*.015)
	if test_move(livre,subida) or test_move(livre.translated(subida),frente*.575):return false
	_topo_de=global_position
	_topo_para=global_position+subida+frente*.56
	_quina=global_position+subida+frente*.24-Vector3.UP*.035
	_topo_t=0.
	velocity=Vector3.ZERO
	return true

func _transpor(dt:float):
	_topo_t=minf(1.,_topo_t+dt/.5)
	var sobe:=smoothstep(0.,.68,_topo_t)
	var anda:=smoothstep(.52,1.,_topo_t)
	global_position=_topo_de.lerp(_topo_para,anda)
	global_position.y=lerpf(_topo_de.y,_topo_para.y,sobe)
	if _topo_t>=1.:
		_topo_t=-1.
		_cooldown_escalar=.2
		velocity=Vector3.DOWN
		move_and_slide()
		_definir_estado(Estado.PARADO if is_on_floor() else Estado.CAINDO)

func _tentar_subir_degrau(delta: float, vel_h: Vector3) -> void:
	var dir_h: Vector3 = vel_h.normalized()
	var passo_h: Vector3 = dir_h * maxf(vel_h.length() * delta, 0.04)
	var col_frente := KinematicCollision3D.new()
	if not test_move(global_transform, passo_h, col_frente):
		return
	if col_frente.get_normal().y >= cos(floor_max_angle) - 0.01:
		return

	# Sonda o topo logo adiante do ponto de impacto para evitar o canto arredondado da capsula
	var impacto: Vector3 = col_frente.get_position()
	var ponto_topo := Vector3(impacto.x, global_position.y, impacto.z) + dir_h * 0.05
	var espaco: PhysicsDirectSpaceState3D = get_world_3d().direct_space_state
	var rq := PhysicsRayQueryParameters3D.create(
		ponto_topo + Vector3.UP * (altura_degrau + 0.05),
		ponto_topo - Vector3.UP * 0.05
	)
	rq.exclude = [get_rid()]
	rq.collision_mask = collision_mask
	rq.hit_from_inside = true
	var hit: Dictionary = espaco.intersect_ray(rq)
	if hit.is_empty():
		return

	var norm_topo: Vector3 = hit["normal"]
	if norm_topo.y < cos(floor_max_angle) - 0.01:
		return
	var pos_topo: Vector3 = hit["position"]
	var ganho_y: float = pos_topo.y - global_position.y
	if ganho_y <= 0.01 or ganho_y > altura_degrau + 0.01:
		return

	var subida := Vector3.UP * (ganho_y + 0.01)
	if test_move(global_transform, subida):
		return
	if test_move(global_transform.translated(subida), passo_h):
		return

	global_position.y += subida.y
	velocity.y = maxf(velocity.y, 0.0)
	_timer_degrau = 0.1


func _sondar_parede(direcao: Vector3, distancia: float) -> Dictionary:
	var espaco: PhysicsDirectSpaceState3D = get_world_3d().direct_space_state
	var origem: Vector3 = global_position + Vector3.UP * altura_peito
	var rq := PhysicsRayQueryParameters3D.create(origem, origem + direcao * distancia)
	rq.exclude = [get_rid()]
	rq.collision_mask = collision_mask
	return espaco.intersect_ray(rq)


func _entrada_para_mundo(entrada: Vector2) -> Vector3:
	if entrada.length_squared() < 0.0001:
		return Vector3.ZERO
	var cam: Node3D = referencia_camera
	if cam == null and get_viewport() != null:
		cam = get_viewport().get_camera_3d()

	var frente := Vector3.FORWARD
	var direita := Vector3.RIGHT
	if cam != null:
		var f := Vector3(-cam.global_basis.z.x, 0.0, -cam.global_basis.z.z)
		var d := Vector3(cam.global_basis.x.x, 0.0, cam.global_basis.x.z)
		if f.length_squared() > 0.001 and d.length_squared() > 0.001:
			frente = f.normalized()
			direita = d.normalized()

	var dir: Vector3 = direita * entrada.x - frente * entrada.y
	if dir.length() > 1.0:
		dir = dir.normalized()
	return dir


func _virar_para(direcao: Vector3, delta: float) -> void:
	var plana := Vector2(direcao.x, direcao.z)
	if plana.length_squared() < 0.0001:
		return
	var alvo: float = atan2(-direcao.x, -direcao.z)
	angulo_frente = lerp_angle(angulo_frente, alvo, 1.0 - exp(-velocidade_giro * delta))


func _recuperar_folego(delta: float) -> void:
	folego = minf(folego + recuperacao_folego * delta, folego_maximo)
	if _esgotado and folego >= folego_maximo * 0.2:
		_esgotado = false


func _definir_estado(novo: Estado) -> void:
	if estado == novo:
		return
	estado = novo
	mudou_estado.emit(novo)
