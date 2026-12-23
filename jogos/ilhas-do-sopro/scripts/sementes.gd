extends MultiMeshInstance3D

@export var posicoes: PackedVector3Array
@export var malha: Mesh
var heroi: Node3D

const RAIO := 1.1
const ALTURA := Vector3(0, 0.7, 0)
const TONS := [1.0, 1.125, 1.25, 1.5, 1.666667, 2.0]

var _ativas := PackedInt32Array()
var _tempo := 0.0
var _sequencia := 0
var _prazo := 0.0
var _coletando := false


func total() -> int:
	return posicoes.size()


func _ready() -> void:
	multimesh = MultiMesh.new()
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	multimesh.mesh = malha
	multimesh.instance_count = total()
	Jogo.mudou.connect(_sincronizar)
	_sincronizar()


func _sincronizar() -> void:
	if _coletando:
		return
	_ativas.clear()
	for i: int in total():
		if not Jogo.sementes.has(i):
			_ativas.append(i)
	multimesh.visible_instance_count = _ativas.size()
	if Jogo.sementes.is_empty():
		_prazo = 0.0
	_animar()


func _process(delta: float) -> void:
	_tempo += delta
	if is_instance_valid(heroi) and heroi.is_inside_tree():
		_coletar(to_local(heroi.global_position + ALTURA))
	_animar()


func _coletar(centro: Vector3) -> void:
	# Durante a coleta, o próprio laço compacta a lista em vez de reconstruí-la a cada sinal.
	_coletando = true
	for slot: int in range(_ativas.size() - 1, -1, -1):
		var indice := _ativas[slot]
		if centro.distance_squared_to(posicoes[indice]) >= RAIO * RAIO:
			continue
		if Jogo.apanhar(indice):
			_ativas.remove_at(slot)
			_sequencia = mini(_sequencia + 1, TONS.size() - 1) if _tempo < _prazo else 0
			_prazo = _tempo + 1.25
			Som.tocar("semente", TONS[_sequencia])
	_coletando = false
	if multimesh.visible_instance_count != _ativas.size():
		multimesh.visible_instance_count = _ativas.size()


func _animar() -> void:
	var giro := Basis(Vector3.UP, _tempo * 2.2)
	var subida := Vector3.UP * (0.09 * sin(_tempo * 3.0))
	for slot: int in _ativas.size():
		var p := posicoes[_ativas[slot]]
		multimesh.set_instance_transform(slot, Transform3D(giro, p + subida))
