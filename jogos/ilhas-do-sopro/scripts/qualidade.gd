extends Node
## Ajusta a resolucao 3D para manter a fluidez. A interface fica sempre nitida.

const ESCALA_MIN := 0.6
const ESCALA_MAX := 1.0
const JANELA := 2.0

var fps_alvo := 60.0
var automatico := true
var _tempo := 0.0
var _quadros := 0
var _teto := ESCALA_MAX
var _estavel := 0.0


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	if OS.has_feature("mobile"):
		Engine.max_fps = int(fps_alvo)
	else:
		automatico = false


func _process(delta: float) -> void:
	if not automatico:
		return
	_tempo += delta
	_quadros += 1
	if _tempo < JANELA:
		return
	var fps := _quadros / _tempo
	_tempo = 0.0
	_quadros = 0
	var vp := get_viewport()
	var nova := minf(proxima_escala(vp.scaling_3d_scale, fps, fps_alvo), _teto)
	if nova < vp.scaling_3d_scale:
		_teto = nova  # nao volta logo ao nivel que falhou, para nao oscilar
		_estavel = 0.0
	else:
		_estavel += JANELA
		if _estavel >= 30.0:
			_teto = ESCALA_MAX
			_estavel = 0.0
	vp.scaling_3d_scale = nova


static func proxima_escala(atual: float, fps: float, alvo: float) -> float:
	if fps < alvo * 0.9:
		return maxf(ESCALA_MIN, atual - 0.1)
	if fps > alvo * 0.98:
		return minf(ESCALA_MAX, atual + 0.05)
	return atual
