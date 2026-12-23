extends Node

const NOMES := [
	"salto", "girar", "semente", "sino", "farol", "ferir", "poof",
	"flor", "planar", "ferramenta", "passo", "fala", "final",
]
const VOZES := 8

var _sons: Dictionary[String, AudioStream] = {}
var _globais: Array[AudioStreamPlayer] = []
var _locais: Array[AudioStreamPlayer3D] = []
var _global := 0
var _local := 0
var _trilha := AudioStreamPlayer.new()


func _ready() -> void:
	for nome: String in NOMES:
		_sons[nome] = load("res://sons/%s.wav" % nome)
	for i: int in VOZES:
		var leitor := AudioStreamPlayer.new()
		leitor.volume_db = -6.0
		add_child(leitor)
		_globais.append(leitor)
		var espacial := AudioStreamPlayer3D.new()
		espacial.unit_size = 8.0
		espacial.volume_db = -6.0
		espacial.max_db = -6.0
		add_child(espacial)
		_locais.append(espacial)

	var faixa := load("res://sons/musica.wav") as AudioStreamWAV
	faixa.loop_begin = 0
	faixa.loop_end = roundi(faixa.get_length() * faixa.mix_rate)
	faixa.loop_mode = AudioStreamWAV.LOOP_FORWARD
	_trilha.stream = faixa
	_trilha.volume_db = -10.0
	add_child(_trilha)


func tocar(nome: String, tom := 1.0) -> void:
	if not _sons.has(nome):
		push_warning("Som desconhecido: " + nome)
		return
	var leitor := _globais[_global]
	_global = (_global + 1) % VOZES
	leitor.stream = _sons[nome]
	leitor.pitch_scale = tom
	leitor.play()


func tocar_em(nome: String, pos: Vector3, tom := 1.0) -> void:
	if not _sons.has(nome):
		push_warning("Som desconhecido: " + nome)
		return
	var leitor := _locais[_local]
	_local = (_local + 1) % VOZES
	leitor.global_position = pos
	leitor.stream = _sons[nome]
	leitor.pitch_scale = tom
	leitor.play()


func musica(ligada: bool) -> void:
	if ligada and not _trilha.playing:
		_trilha.play()
	elif not ligada:
		_trilha.stop()
