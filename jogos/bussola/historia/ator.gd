class_name Ator
extends Node3D
## Personagem de cena: sem fisica, so corpo, animacao, pose e olhos. Anda para -Z, como no jogo.
var corpo: ModeloPersonagem
var pose := PoseAlvo.new()
var anim: AnimationPlayer
var passada := 0.7


static func criar(glb: String, palpebra: Color, passo: float) -> Ator:
	var a := Ator.new(); a.corpo = ModeloPersonagem.new(); a.corpo.modelo = load("res://personagens/%s.glb" % glb); a.corpo.cor_palpebra = palpebra; a.passada = passo; a.name = glb
	a.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF; a.add_child(a.corpo); return a


func _ready() -> void:
	corpo.esqueleto.add_child(pose); anim = corpo.find_children("*", "AnimationPlayer", true, false)[0]; toca(&"parado")
	var e: Skeleton3D = corpo.esqueleto; passada = Animador.PASSOS[&"andar"] * e.get_bone_global_rest(OssosBussola.id(e,&"coxaE")).origin.y / Animador.PERNA_MOLDE
	if OssosBussola.ual(e): passada = Animador.PASSOS_UAL[&"andar"]


func toca(clipe: StringName, ritmo := 1.0, mistura := 0.3) -> void:
	anim.play(clipe, mistura, ritmo)


func dormir(sim: bool) -> void:
	corpo.set_process(not sim); corpo.material.set_shader_parameter(&"piscar", 1.0 if sim else 0.0)


## Deitado de costas: cabeca para +Z, barriga para cima; giro em volta da vertical
func deitar(onde: Vector3, giro := 0.0) -> void:
	transform = Transform3D(Basis(Vector3.UP, giro) * Basis(Vector3.RIGHT, Vector3.BACK, Vector3.DOWN), onde)


func de_pe(onde: Vector3, para: Vector3) -> void:
	var d := para - onde; transform = Transform3D(Basis(Vector3.UP, atan2(-d.x, -d.z)), onde)


func posar(p: Dictionary, tempo := 0.0) -> void:
	pose.alvo = p
	if tempo <= 0.0: pose.peso = 1.0
	else: create_tween().tween_property(pose, "peso", 1.0, tempo).set_trans(Tween.TRANS_SINE)


## Com as pernas dobradas o corpo desce ate os pes tocarem outra vez no chao
func assenta() -> void:
	var e: Skeleton3D = corpo.esqueleto; var o := func(n: StringName) -> Vector3: return e.get_bone_global_rest(OssosBussola.id(e,n)).origin
	var quadril: Vector3 = o.call(&"coxaE"); var joelho: Vector3 = o.call(&"canelaE"); var pe: Vector3 = o.call(&"peE")
	var alto: float = -((pose.alvo[&"coxaE"] as Vector3).normalized().y * quadril.distance_to(joelho) + (pose.alvo[&"canelaE"] as Vector3).normalized().y * joelho.distance_to(pe))
	corpo.position.y = -(quadril.y - pe.y - alto)


func solta(tempo := 0.4) -> void:
	create_tween().tween_property(pose, "peso", 0.0, tempo).set_trans(Tween.TRANS_SINE)


## Anda em linha reta ate ao ponto, com o passo certo para nao patinar
func anda(ate: Vector3, vel: float) -> Tween:
	var d := ate - position; var t := d.length() / vel; toca(&"andar", vel / passada * anim.get_animation(&"andar").length)
	var g := rotation.y; rotation.y = lerp_angle(g, atan2(-d.x, -d.z), 1.0)
	var w := create_tween(); w.tween_property(self, "position", ate, t); w.tween_callback(toca.bind(&"parado")); return w
