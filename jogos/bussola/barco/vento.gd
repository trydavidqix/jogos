class_name Vento
extends Node

@export var direcao: Vector3 = Vector3(1.0, 0.0, 0.0)
@export_range(0.0, 30.0, 0.1) var forca: float = 8.0
@export var rajada_amplitude: float = 0.0
@export var rajada_frequencia: float = 0.35

var _tempo: float = 0.0


func _enter_tree() -> void:
	add_to_group(&"vento")


func _physics_process(delta: float) -> void:
	_tempo += delta


func definir(nova_direcao: Vector3, nova_forca: float) -> void:
	var plana := Vector3(nova_direcao.x, 0.0, nova_direcao.z)
	if plana.length_squared() > 0.0001:
		direcao = plana.normalized()
	forca = maxf(nova_forca, 0.0)


func direcao_plana() -> Vector3:
	var plana := Vector3(direcao.x, 0.0, direcao.z)
	if plana.length_squared() < 0.0001:
		return Vector3.RIGHT
	return plana.normalized()


func forca_atual() -> float:
	if rajada_amplitude <= 0.0:
		return maxf(forca, 0.0)
	var variacao: float = sin(_tempo * rajada_frequencia * TAU) * rajada_amplitude
	return maxf(forca + variacao, 0.0)


func vetor() -> Vector3:
	return direcao_plana() * forca_atual()
