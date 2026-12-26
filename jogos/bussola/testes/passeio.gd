extends SceneTree
## Passeio automatico para filmar: godot --path . --write-movie x.avi --fixed-fps 30 --script res://testes/passeio.gd
## Cada passo: segundos, teclas, camera (0 = do jogo; 1 = de frente, perto), giro da camera por segundo
const PASSOS := [[2.4, [], 1, 0.3], [2.6, ["mover_direita"], 1, 0.0], [2.2, ["mover_direita", "correr"], 1, 0.0], [0.25, ["mover_direita", "correr", "saltar"], 1, 0.0], [1.6, ["mover_direita", "correr"], 1, 0.0], [2.6, ["mover_frente", "correr"], 0, 0.0], [0.3, ["mover_frente", "correr", "saltar"], 0, 0.0], [1.5, ["mover_frente", "correr"], 0, 0.0], [5.5, ["mover_tras", "correr"], 0, 0.0], [3.0, ["mover_tras"], 1, 0.0]]
var j: Node3D
var perto := Camera3D.new()
var alvo := Vector3.ZERO
var volta := 0.6
func _initialize() -> void:
	j = load("res://mundo/jogo.tscn").instantiate(); root.add_child(j); perto.fov = 40; j.add_child(perto)
	for i in 12: await physics_frame
	for p: Array in PASSOS:
		for a: String in p[1]: Input.action_press(a)
		var t := 0.0; alvo = Vector3.ZERO
		while t < p[0]:
			await process_frame
			var d := 1.0 / 30.0; t += d; j.camera._guinada += p[3] * d if p[2] == 0 else 0.0; volta += p[3] * d if p[2] == 1 else 0.0
			var m: Vector3 = j.menino.global_position.lerp(j.mico.global_position, .3) + Vector3(0, .62, 0)
			alvo = m if alvo == Vector3.ZERO else alvo.lerp(m, .4)
			var f: float = j.menino.angulo_frente + volta; var c := alvo + Vector3(-sin(f) * 4.2, .5, -cos(f) * 4.2); c.y = maxf(c.y, maxf(j.praia.altura(c.x, c.z), 0.0) + .5)
			perto.global_position = c if t < .05 else perto.global_position.lerp(c, .3); perto.look_at(alvo)
			(perto if p[2] == 1 else j.camera.camera).current = true
		for a: String in p[1]: Input.action_release(a)
	quit()
