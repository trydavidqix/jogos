class_name Molas
extends SkeletonModifier3D

const _Vento := preload("res://barco/vento.gd")

@export_group("Cadeias")
@export var prefixos: PackedStringArray = PackedStringArray(["cauda", "cabelo", "lenco"])
@export var comprimento_ponta_padrao: float = 0.18

@export_group("Fisica")
@export var rigidez: float = 85.0
@export var amortecimento: float = 10.0
@export var gravidade: float = 9.8
@export var sensibilidade_vento: float = 0.65
@export var turbulencia_vento: float = 0.25
@export_range(5.0, 85.0, 1.0) var angulo_max_graus: float = 65.0
@export var passo_max_simulacao: float = 1.0 / 120.0
@export var distancia_teletransporte: float = 2.0

@export_group("Vento")
@export var vento: Node
@export var vento_padrao: Vector3 = Vector3.ZERO

var _ossos: PackedInt32Array = PackedInt32Array()
var _pais: PackedInt32Array = PackedInt32Array()
var _eixos: Array[Vector3] = []
var _comprimentos: PackedFloat32Array = PackedFloat32Array()
var _pontas_w: Array[Vector3] = []
var _velocidades_w: Array[Vector3] = []
var _bases_locais: Array[Transform3D] = []
var _ultimas_rots: Array[Quaternion] = []
var _tem_base: PackedByteArray = PackedByteArray()
var _inicializado: bool = false
var _ultima_pos_esqueleto: Vector3 = Vector3.ZERO
var _tempo: float = 0.0


func _ready() -> void:
	reconstruir()


func reconstruir() -> void:
	_ossos.clear()
	_pais.clear()
	_eixos.clear()
	_comprimentos.clear()
	_pontas_w.clear()
	_velocidades_w.clear()
	_bases_locais.clear()
	_ultimas_rots.clear()
	_tem_base.clear()
	_inicializado = false

	var esqueleto: Skeleton3D = get_skeleton()
	if esqueleto == null:
		return

	var candidatos: Array[int] = []
	for i: int in esqueleto.get_bone_count():
		if _combina_prefixo(esqueleto.get_bone_name(i)):
			candidatos.append(i)

	# Ordena por profundidade para sempre simular pai antes do filho
	var profundidades: Dictionary = {}
	for idx: int in candidatos:
		profundidades[idx] = _profundidade_osso(esqueleto, idx)
	candidatos.sort_custom(func(a: int, b: int) -> bool:
		var da: int = profundidades[a]
		var db: int = profundidades[b]
		return da < db if da != db else a < b
	)

	for idx: int in candidatos:
		var filhos: PackedInt32Array = esqueleto.get_bone_children(idx)
		var eixo := Vector3.UP
		var comp: float = maxf(comprimento_ponta_padrao, 0.05)
		if not filhos.is_empty():
			var origem_filho: Vector3 = esqueleto.get_bone_rest(filhos[0]).origin
			if origem_filho.length() > 0.01:
				comp = origem_filho.length()
				eixo = origem_filho.normalized()
		_ossos.append(idx)
		_pais.append(esqueleto.get_bone_parent(idx))
		_eixos.append(eixo)
		_comprimentos.append(comp)
		_pontas_w.append(Vector3.ZERO)
		_velocidades_w.append(Vector3.ZERO)
		_bases_locais.append(esqueleto.get_bone_pose(idx))
		_ultimas_rots.append(Quaternion.IDENTITY)
		_tem_base.append(0)

	reiniciar()


func reiniciar() -> void:
	var esqueleto: Skeleton3D = get_skeleton()
	if esqueleto == null:
		_inicializado = false
		return
	var tf_esq: Transform3D = esqueleto.global_transform
	_ultima_pos_esqueleto = tf_esq.origin
	for k: int in _ossos.size():
		var idx: int = _ossos[k]
		if _tem_base[k] != 0:
			esqueleto.set_bone_pose(idx, _bases_locais[k])
		else:
			_bases_locais[k] = esqueleto.get_bone_pose(idx)
			_tem_base[k] = 1
		var world_tf: Transform3D = tf_esq * esqueleto.get_bone_global_pose(idx)
		_pontas_w[k] = world_tf * (_eixos[k] * _comprimentos[k])
		_velocidades_w[k] = Vector3.ZERO
		_ultimas_rots[k] = esqueleto.get_bone_pose_rotation(idx)
	_inicializado = true


func quantidade_ossos() -> int:
	return _ossos.size()


func _process_modification_with_delta(delta: float) -> void:
	var esqueleto: Skeleton3D = get_skeleton()
	if esqueleto == null:
		return
	if _ossos.is_empty():
		reconstruir()
		if _ossos.is_empty():
			return

	var tf_esq: Transform3D = esqueleto.global_transform
	if not _inicializado or _ultima_pos_esqueleto.distance_to(tf_esq.origin) > distancia_teletransporte:
		reiniciar()
		return
	_ultima_pos_esqueleto = tf_esq.origin

	var dt_total: float = clampf(delta, 0.0, 0.05)
	if dt_total <= 0.0:
		return

	var passo_alvo: float = clampf(passo_max_simulacao, 1.0 / 240.0, 1.0 / 60.0)
	var subpassos: int = maxi(1, ceili(dt_total / passo_alvo))
	var sub_dt: float = dt_total / float(subpassos)
	var fator_amort: float = exp(-maxf(amortecimento, 0.0) * sub_dt)
	var cos_max: float = cos(deg_to_rad(clampf(angulo_max_graus, 5.0, 85.0)))
	var ang_max: float = deg_to_rad(clampf(angulo_max_graus, 5.0, 85.0))
	var vento_base: Vector3 = _obter_vento()
	var inv_esq: Transform3D = tf_esq.affine_inverse()

	# Captura a pose local animada sem acumular rotacoes de quadros anteriores sem animacao
	for k: int in _ossos.size():
		var idx: int = _ossos[k]
		var rot_agora: Quaternion = esqueleto.get_bone_pose_rotation(idx)
		if _tem_base[k] == 0 or not rot_agora.is_equal_approx(_ultimas_rots[k]):
			_bases_locais[k] = esqueleto.get_bone_pose(idx)
			_tem_base[k] = 1

	for _s: int in subpassos:
		_tempo += sub_dt
		for k: int in _ossos.size():
			var idx: int = _ossos[k]
			var idx_pai: int = _pais[k]
			var pose_pai_esq: Transform3D = esqueleto.get_bone_global_pose(idx_pai) if idx_pai != -1 else Transform3D.IDENTITY
			var pose_alvo_esq: Transform3D = pose_pai_esq * _bases_locais[k]
			var world_tf: Transform3D = tf_esq * pose_alvo_esq
			var raiz_w: Vector3 = world_tf.origin
			var comp: float = _comprimentos[k]
			var alvo_ponta_w: Vector3 = world_tf * (_eixos[k] * comp)
			var dir_alvo: Vector3 = (alvo_ponta_w - raiz_w).normalized()

			var ponta_w: Vector3 = _pontas_w[k]
			var vel_w: Vector3 = _velocidades_w[k]

			var vento_local: Vector3 = vento_base
			if vento_base.length_squared() > 0.0001 and turbulencia_vento > 0.0:
				vento_local *= 1.0 + sin(_tempo * 5.2 + float(k) * 1.1) * turbulencia_vento

			var acel_w: Vector3 = (alvo_ponta_w - ponta_w) * rigidez + Vector3.DOWN * gravidade + vento_local * sensibilidade_vento
			vel_w = (vel_w + acel_w * sub_dt) * fator_amort
			ponta_w += vel_w * sub_dt

			var dir_atual: Vector3 = ponta_w - raiz_w
			if dir_atual.length_squared() < 1e-8:
				dir_atual = dir_alvo
			else:
				dir_atual = dir_atual.normalized()

			# Limita angulo maximo para estabilidade e evitar penetrar o corpo
			if dir_alvo.dot(dir_atual) < cos_max:
				var eixo_rot: Vector3 = dir_alvo.cross(dir_atual)
				if eixo_rot.length_squared() < 1e-8:
					eixo_rot = dir_alvo.cross(Vector3.UP)
					if eixo_rot.length_squared() < 1e-8:
						eixo_rot = Vector3.RIGHT
				dir_atual = dir_alvo.rotated(eixo_rot.normalized(), ang_max).normalized()

			ponta_w = raiz_w + dir_atual * comp
			vel_w -= dir_atual * vel_w.dot(dir_atual)
			_pontas_w[k] = ponta_w
			_velocidades_w[k] = vel_w

			var q_delta := Quaternion(dir_alvo, dir_atual)
			var nova_basis_w: Basis = (Basis(q_delta) * world_tf.basis).orthonormalized()
			var nova_pose_esq: Transform3D = inv_esq * Transform3D(nova_basis_w, raiz_w)
			esqueleto.set_bone_global_pose(idx, nova_pose_esq)

	for k: int in _ossos.size():
		_ultimas_rots[k] = esqueleto.get_bone_pose_rotation(_ossos[k])


func _combina_prefixo(nome: String) -> bool:
	var min_nome: String = nome.to_lower()
	for pref: String in prefixos:
		if not pref.is_empty() and min_nome.begins_with(pref.to_lower()):
			return true
	return false


func _profundidade_osso(esqueleto: Skeleton3D, idx: int) -> int:
	var prof: int = 0
	var atual: int = esqueleto.get_bone_parent(idx)
	while atual != -1 and prof < 64:
		prof += 1
		atual = esqueleto.get_bone_parent(atual)
	return prof


func _obter_vento() -> Vector3:
	if vento is _Vento:
		return (vento as _Vento).vetor()
	if get_tree() != null:
		var v := get_tree().get_first_node_in_group(&"vento") as _Vento
		if v != null:
			return v.vetor()
	return vento_padrao
