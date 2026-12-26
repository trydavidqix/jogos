extends Node3D
## Porto jogavel: a vila com a familia, cada um no seu lugar.
const JOGO := preload("res://mundo/jogo.gd")
## nome: [modelo, raio, altura, palpebra, passada andar e correr, velocidade, pontos (x, z)]
const FAMILIA := {
	"Pai": ["pai", 0.30, 1.72, Color(0.80, 0.50, 0.34), Vector2(0.751, 1.889), 1.25, [Vector2(10.55, -1.0), Vector2(10.6, 1.6), Vector2(8.0, 2.2)]],
	"Mae": ["mae", 0.28, 1.6, Color(0.90, 0.62, 0.48), Vector2(0.58, 2.066), 1.0, [Vector2(-12.2, 3.6), Vector2(-9.4, 3.0), Vector2(-6.6, 1.8)]],
	"AvoCozinheira": ["avo-cozinheira", 0.32, 1.47, Color(0.82, 0.48, 0.30), Vector2(0.511, 1.82), 0.8, [Vector2(0.0, -0.55), Vector2(-0.4, 2.4), Vector2(2.6, 2.6)]],
	"AvoPescador": ["avo-pescador", 0.28, 1.66, Color(0.86, 0.54, 0.36), Vector2(0.734, 1.844), 0.95, [Vector2(-10.0, 9.0), Vector2(-10.3, 13.0), Vector2(-9.8, 16.3)]],
}
var vila: Node3D
var moradores: Array[Morador] = []
var ambiente: AmbientePorto  ## bichos, folhas ao vento e vaga-lumes; ceu/hora.gd diz-lhe a hora


func _ready() -> void:
	vila = preload("res://mundo/vila/vila.tscn").instantiate(); add_child(vila)
	for nome: String in FAMILIA:
		var f: Array = FAMILIA[nome]; var m := Morador.new(); m.name = nome
		m.add_child(JOGO._capsula(f[1], f[2])); m.velocidade_andar = f[5]
		for q: Vector2 in f[6]: m.pontos_passeio.append(Vector3(q.x, vila.altura(q.x, q.y), q.y))
		JOGO.veste(m, "res://personagens/%s.glb" % f[0], f[3], f[4].x, f[4].y)
		m.position = m.pontos_passeio[0] + Vector3(0, 0.1, 0); add_child(m); moradores.append(m)
		vila.camera.braco.add_excluded_object(m.get_rid())  # gente nao empurra a camera para dentro da cabeca do menino
	vila.camera.braco.add_excluded_object(vila.mico.get_rid())
	ambiente = AmbientePorto.new(); ambiente.name = "Ambiente"; add_child(ambiente)
	for i in 4: await get_tree().physics_frame  # precisa das colisoes prontas para nao por bichos dentro das casas
	if is_inside_tree(): ambiente.preparar(vila.menino, vila.altura, AABB(Vector3(-28, -5, -28), Vector3(56, 40, 56)), 0.0)


## Dentro de casa a rua fica sem colisao: a familia espera la fora, parada e escondida
func _physics_process(_dt: float) -> void:
	if ambiente: ambiente.dentro(vila.dentro)
	for m: Morador in moradores:
		m.visible = not vila.dentro
		m.process_mode = Node.PROCESS_MODE_DISABLED if vila.dentro else Node.PROCESS_MODE_INHERIT
