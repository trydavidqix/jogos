extends MultiMeshInstance3D
## As posicoes ficam no ficheiro: um MultiMesh gravado em modo headless perde-as.

@export var malha: Mesh
@export var dados: PackedFloat32Array


func _ready() -> void:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = malha
	mm.instance_count = dados.size() / 12
	mm.buffer = dados
	multimesh = mm
