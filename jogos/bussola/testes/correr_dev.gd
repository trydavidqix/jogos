extends SceneTree
## godot --headless --path jogos/bussola --script res://testes/correr_dev.gd
## Com janela e "-- <pasta>" grava uma foto de cada lugar e do mapa.
var maus := 0
var pasta := ""

func _initialize() -> void: ir.call_deferred()

func ver(ok: bool, o: String) -> void: if not ok: maus += 1; print("FALHA ", o)

func quadros(n: int) -> void: for i in n: await physics_frame

func foto(n: String) -> void:
	if pasta == "" or DisplayServer.get_name() == "headless": return
	await process_frame; await RenderingServer.frame_post_draw; root.get_texture().get_image().save_jpg("%s/%s.jpg" % [pasta, n], .85)

func tecla(k: Key) -> void:
	var e := InputEventKey.new(); e.keycode = k; e.physical_keycode = k; e.pressed = true; root.push_input(e); await process_frame

func ir() -> void:
	if not OS.get_cmdline_user_args().is_empty(): pasta = OS.get_cmdline_user_args()[0]
	var d: Node3D = load("res://mundo/dev.tscn").instantiate(); root.add_child(d); await quadros(30); var m: CharacterBody3D = d.vila.menino
	var falta := ["redeiro", "feirante", "marujo", "moradora", "mestre", "aprendiz", "soldado"].filter(func(q: String) -> bool: return not ResourceLoader.exists("res://personagens/%s.glb" % q)); ver(falta.is_empty(), "modelos que ainda nao existem: " + ", ".join(falta))
	for i in d.LUGARES.size():
		await d.ir(i); await quadros(4); var l: Array = d.LUGARES[i]; var q: Node3D = d._quem(); var a: Vector3 = q.global_position; await quadros(70)
		ver(d.zona == l[1], l[0] + ": zona"); ver(q.global_position.distance_to(a) < 1.2, "%s: caiu de %s para %s" % [l[0], a, m.global_position]); ver(q != m or d.vila.dentro or m.is_on_floor(), l[0] + ": sem chao"); await foto("lugar%d" % (i + 1))
		if l[1] != &"quarto": d.abre(); await process_frame; ver(paused, "mapa nao para o jogo"); await foto("mapa%d" % (i + 1)); d.fecha()
	await d.ir(4); await quadros(20); var antes := m.global_position; await tecla(KEY_M); ver(d.aberto, "M abre")
	d._clica(d.mapa.unproject_position(antes + Vector3(0, 0, 14))); await quadros(40); ver(not d.aberto and not paused, "clique fecha"); ver(absf(m.global_position.z - antes.z - 14.0) < 1.5, "clique leva: %s -> %s" % [antes, m.global_position])
	await tecla(KEY_V); ver(d.voando, "V liga"); var y := m.global_position.y; await quadros(20); ver(is_equal_approx(m.global_position.y, y), "voar segura a altura"); await tecla(KEY_V); await tecla(KEY_N); ver(d.hora == 1, "N muda a hora")
	print("TESTES dev falhas ", maus); quit(1 if maus else 0)
