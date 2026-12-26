extends SceneTree
## Joga sozinho e fotografa: godot --path . --fixed-fps 60 --script res://testes/foto_jogo.gd -- pasta
const PASSOS := [["parado", 70, []], ["andar", 60, ["mover_frente"]], ["correr", 70, ["mover_frente", "correr"]], ["lado", 45, ["mover_direita", "correr"]], ["salto", 12, ["mover_direita", "correr", "saltar"]], ["volta", 80, ["mover_tras"]]]
func _initialize() -> void:
	var pasta: String = OS.get_cmdline_user_args()[0]; var j: Node3D = load("res://mundo/jogo.tscn").instantiate(); root.add_child(j)
	await process_frame
	var perto := Camera3D.new(); perto.fov = 38; j.add_child(perto)
	for p: Array in PASSOS:
		for a: String in p[2]: Input.action_press(a)
		for i: int in p[1]: await process_frame
		for v: int in 2:
			if v == 1:
				var m: Vector3 = j.menino.global_position.lerp(j.mico.global_position, .4); var f: float = j.menino.angulo_frente + .7
				perto.global_position = m + Vector3(-sin(f) * 3.4, 1.0, -cos(f) * 3.4); perto.global_position.y = maxf(perto.global_position.y, j.praia.altura(perto.global_position.x, perto.global_position.z) + .5); perto.look_at(m + Vector3(0, .6, 0)); perto.current = true
				await process_frame
			await process_frame; root.get_texture().get_image().save_jpg("%s/%s-%d.jpg" % [pasta, p[0], v], .9)
		j.camera.camera.current = true
		print(p[0], " estado ", j.menino.estado, " mico ", j.mico.estado, " dist %.1f" % j.menino.global_position.distance_to(j.mico.global_position), " y %.2f/%.2f" % [j.menino.global_position.y, j.mico.global_position.y])
		for a: String in p[2]: Input.action_release(a)
	quit()
