class_name Olhar
extends SkeletonModifier3D

@export_group("Ossos e Limites")
@export var osso_pescoco: StringName = &"pescoco"
@export var osso_cabeca: StringName = &"cabeca"
@export_range(0.0, 1.0, 0.05) var peso_pescoco: float = 0.35
@export_range(0.0, 1.0, 0.05) var peso_cabeca: float = 0.65
@export var limite_guinada_graus: float = 65.0
@export var limite_inclinacao_graus: float = 35.0
@export var suavizacao: float = 8.0
@export var eixo_frente_cabeca: Vector3 = Vector3.FORWARD

@export_group("Alvo")
@export var ativo: bool = true
@export var ponto_alvo: Vector3 = Vector3.ZERO
@export var usar_ponto_alvo: bool = false
@export var no_alvo: Node3D
@export var origem_olhar: Node

@export_group("Piscar")
@export var forma_piscar: StringName = &"piscar"
@export var malha_rosto: MeshInstance3D
@export var intervalo_piscar_min: float = 2.0
@export var intervalo_piscar_max: float = 5.5
@export var duracao_piscar: float = 0.14

var guinada_atual: float = 0.0
var inclinacao_atual: float = 0.0
var valor_piscar: float = 0.0

var _idx_pescoco: int = -1
var _idx_cabeca: int = -1
var _base_pescoco: Transform3D = Transform3D.IDENTITY
var _base_cabeca: Transform3D = Transform3D.IDENTITY
var _ultima_rot_pescoco: Quaternion = Quaternion.IDENTITY
var _ultima_rot_cabeca: Quaternion = Quaternion.IDENTITY
var _tem_base_pescoco: bool = false
var _tem_base_cabeca: bool = false
var _malha_resolvida: MeshInstance3D = null
var _idx_piscar: int = -1
var _tempo_ate_piscar: float = 0.0
var _tempo_piscando: float = -1.0
var _rng := RandomNumberGenerator.new()


func _ready() -> void:
	_rng.randomize()
	_tempo_ate_piscar = _sortear_intervalo()
	vincular()


func vincular() -> void:
	var esqueleto: Skeleton3D = get_skeleton()
	_idx_pescoco = -1
	_idx_cabeca = -1
	_tem_base_pescoco = false
	_tem_base_cabeca = false
	if esqueleto != null:
		_idx_pescoco = _encontrar_osso(esqueleto, osso_pescoco, [&"pescoco", &"neck"])
		_idx_cabeca = _encontrar_osso(esqueleto, osso_cabeca, [&"cabeca", &"head"])

	if origem_olhar == null:
		origem_olhar = _buscar_origem_olhar()

	_vincular_piscar(esqueleto)


func definir_alvo(ponto: Vector3) -> void:
	ponto_alvo = ponto
	usar_ponto_alvo = true


func limpar_alvo() -> void:
	usar_ponto_alvo = false
	no_alvo = null


func tem_piscar() -> bool:
	return _malha_resolvida != null and _idx_piscar != -1


func _process_modification_with_delta(delta: float) -> void:
	var dt: float = clampf(delta, 0.0, 0.1)
	if dt <= 0.0:
		return

	_atualizar_piscar(dt)

	var esqueleto: Skeleton3D = get_skeleton()
	if esqueleto == null:
		return
	if _idx_cabeca == -1 and _idx_pescoco == -1:
		vincular()
		if _idx_cabeca == -1 and _idx_pescoco == -1:
			return

	var guinada_alvo: float = 0.0
	var inclinacao_alvo: float = 0.0

	var idx_ref: int = _idx_pescoco if _idx_pescoco != -1 else _idx_cabeca
	var idx_pai: int = esqueleto.get_bone_parent(idx_ref)
	var ref_esq: Transform3D = esqueleto.get_bone_global_pose(idx_pai) if idx_pai != -1 else Transform3D.IDENTITY
	var ref_w: Transform3D = esqueleto.global_transform * ref_esq

	var tem_alvo: bool = false
	var alvo_w: Vector3 = Vector3.ZERO
	if ativo:
		if usar_ponto_alvo:
			alvo_w = ponto_alvo
			tem_alvo = true
		elif no_alvo != null:
			alvo_w = no_alvo.global_position
			tem_alvo = true
		elif origem_olhar != null and "olhar_para" in origem_olhar:
			var p: Vector3 = origem_olhar.get(&"olhar_para")
			alvo_w = p
			tem_alvo = true

	if tem_alvo:
		var idx_origem: int = _idx_cabeca if _idx_cabeca != -1 else _idx_pescoco
		var pos_origem_w: Vector3 = (esqueleto.global_transform * esqueleto.get_bone_global_pose(idx_origem)).origin
		var dir_w: Vector3 = alvo_w - pos_origem_w
		if dir_w.length_squared() > 0.0001:
			var dir_local: Vector3 = (ref_w.basis.inverse() * dir_w).normalized()
			var frente_ref: Vector3 = eixo_frente_cabeca.normalized() if eixo_frente_cabeca.length_squared() > 0.001 else Vector3.FORWARD
			var sinal_z: float = -1.0 if frente_ref.z < 0.0 else 1.0
			var z_frente: float = dir_local.z * sinal_z
			var x_lat: float = dir_local.x * sinal_z
			guinada_alvo = atan2(x_lat, z_frente)
			var horiz: float = Vector2(dir_local.x, dir_local.z).length()
			inclinacao_alvo = atan2(dir_local.y, maxf(horiz, 0.0001))

			var lim_g: float = deg_to_rad(limite_guinada_graus)
			var lim_i: float = deg_to_rad(limite_inclinacao_graus)
			guinada_alvo = clampf(guinada_alvo, -lim_g, lim_g)
			inclinacao_alvo = clampf(inclinacao_alvo, -lim_i, lim_i)

	var t: float = 1.0 - exp(-suavizacao * dt)
	guinada_atual = lerpf(guinada_atual, guinada_alvo, t)
	inclinacao_atual = lerpf(inclinacao_atual, inclinacao_alvo, t)

	var w_p: float = peso_pescoco if _idx_pescoco != -1 else 0.0
	var w_c: float = peso_cabeca if _idx_cabeca != -1 else 0.0
	var soma: float = w_p + w_c
	if soma <= 0.0001:
		return
	w_p /= soma
	w_c /= soma

	var ref_b: Basis = ref_esq.basis.orthonormalized()
	var ref_inv: Basis = ref_b.inverse()
	if _idx_pescoco != -1 and w_p > 0.0:
		var rot_p: Quaternion = esqueleto.get_bone_pose_rotation(_idx_pescoco)
		if not _tem_base_pescoco or not rot_p.is_equal_approx(_ultima_rot_pescoco):
			_base_pescoco = esqueleto.get_bone_pose(_idx_pescoco)
			_tem_base_pescoco = true
		else:
			esqueleto.set_bone_pose(_idx_pescoco, _base_pescoco)
		_aplicar_rotacao_osso(esqueleto, _idx_pescoco, ref_b, ref_inv, inclinacao_atual * w_p, guinada_atual * w_p)
		_ultima_rot_pescoco = esqueleto.get_bone_pose_rotation(_idx_pescoco)
	if _idx_cabeca != -1 and w_c > 0.0:
		var rot_c: Quaternion = esqueleto.get_bone_pose_rotation(_idx_cabeca)
		if not _tem_base_cabeca or not rot_c.is_equal_approx(_ultima_rot_cabeca):
			_base_cabeca = esqueleto.get_bone_pose(_idx_cabeca)
			_tem_base_cabeca = true
		else:
			esqueleto.set_bone_pose(_idx_cabeca, _base_cabeca)
		_aplicar_rotacao_osso(esqueleto, _idx_cabeca, ref_b, ref_inv, inclinacao_atual * w_c, guinada_atual * w_c)
		_ultima_rot_cabeca = esqueleto.get_bone_pose_rotation(_idx_cabeca)


func _aplicar_rotacao_osso(
	esqueleto: Skeleton3D,
	idx: int,
	ref_b: Basis,
	ref_inv: Basis,
	inc: float,
	gui: float
) -> void:
	var pose: Transform3D = esqueleto.get_bone_global_pose(idx)
	var delta_local: Basis = Basis.from_euler(Vector3(inc, gui, 0.0), EULER_ORDER_YXZ)
	var rot_esq: Basis = ref_b * delta_local * ref_inv
	esqueleto.set_bone_global_pose(idx, Transform3D((rot_esq * pose.basis).orthonormalized(), pose.origin))


func _atualizar_piscar(delta: float) -> void:
	if not tem_piscar():
		return
	if _tempo_piscando >= 0.0:
		_tempo_piscando += delta
		var dur: float = maxf(duracao_piscar, 0.02)
		if _tempo_piscando >= dur:
			_tempo_piscando = -1.0
			valor_piscar = 0.0
			_tempo_ate_piscar = _sortear_intervalo()
		else:
			valor_piscar = sin((_tempo_piscando / dur) * PI)
		_malha_resolvida.set_blend_shape_value(_idx_piscar, valor_piscar)
	else:
		_tempo_ate_piscar -= delta
		if _tempo_ate_piscar <= 0.0:
			_tempo_piscando = 0.0


func _sortear_intervalo() -> float:
	var lo: float = maxf(intervalo_piscar_min, 0.02)
	var hi: float = maxf(intervalo_piscar_max, lo)
	return _rng.randf_range(lo, hi)


func _vincular_piscar(esqueleto: Skeleton3D) -> void:
	_malha_resolvida = null
	_idx_piscar = -1
	if malha_rosto != null:
		var idx: int = malha_rosto.find_blend_shape_by_name(forma_piscar)
		if idx != -1:
			_malha_resolvida = malha_rosto
			_idx_piscar = idx
		return
	if esqueleto == null:
		return
	var raiz: Node = esqueleto.get_parent() if esqueleto.get_parent() != null else esqueleto
	for no: Node in raiz.find_children("", "MeshInstance3D", true, false):
		var mi := no as MeshInstance3D
		if mi == null:
			continue
		var idx: int = mi.find_blend_shape_by_name(forma_piscar)
		if idx != -1:
			_malha_resolvida = mi
			_idx_piscar = idx
			return


func _encontrar_osso(esqueleto: Skeleton3D, nome: StringName, alternativas: Array) -> int:
	if nome != &"":
		var idx: int = esqueleto.find_bone(String(nome))
		if idx != -1:
			return idx
	var alvo_min: String = String(nome).to_lower()
	for i: int in esqueleto.get_bone_count():
		var n: String = esqueleto.get_bone_name(i).to_lower()
		if n == alvo_min:
			return i
	for item: Variant in alternativas:
		var alt: String = String(item).to_lower()
		for i: int in esqueleto.get_bone_count():
			if esqueleto.get_bone_name(i).to_lower() == alt:
				return i
	return -1


func _buscar_origem_olhar() -> Node:
	var atual: Node = get_parent()
	for _i: int in 6:
		if atual == null:
			return null
		if "olhar_para" in atual:
			return atual
		atual = atual.get_parent()
	return null
