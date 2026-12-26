extends SceneTree
## Nado do peixe: direcoes, arranco, superficie, corrente e parede.
var falhas := 0
var contas := 0


func ver(certo: bool, texto: String) -> void:
	contas += 1
	if not certo: falhas += 1; print("FALHA ", texto)


func anda(acoes: Array, k: int) -> void:
	for a: StringName in acoes: Input.action_press(a)
	for q in k: await physics_frame
	for a: StringName in acoes: Input.action_release(a)


func _initialize() -> void:
	var m := Node3D.new(); root.add_child(m); var p := Nado.new(); m.add_child(p); p.position = Vector3(0, -6, 0); await physics_frame
	var c := CameraOrbital.new(); c.alvo = p; c.deslocamento_alvo = Vector3(0, .3, 0); c.inclinacao_padrao_graus = -12.0; m.add_child(c); p.camera = c; await physics_frame
	await anda([&"mover_frente"], 90); ver(p.position.z < -4.0 and absf(p.position.x) < .2 and absf(p.position.y + 6.0) < .4, "em frente: %s" % p.position); ver(p.velocity.length() < p.ritmo + .1, "ritmo normal")
	var y := p.position.y; await anda([&"saltar"], 60); ver(p.position.y > y + 1.5, "sobe"); y = p.position.y; await anda([&"descer"], 60); ver(p.position.y < y - 1.0, "desce")
	Input.action_press(&"mover_frente"); await physics_frame; Input.action_press(&"correr"); var maior := 0.0
	for q in 40: await physics_frame; maior = maxf(maior, p.velocity.length())
	Input.action_release(&"correr"); ver(maior > 7.5, "arranco %.1f" % maior); for q in 60: await physics_frame
	Input.action_release(&"mover_frente"); ver(p.velocity.length() < 5.2, "arranco acaba: %.1f" % p.velocity.length()); for q in 150: await physics_frame
	ver(p.velocity.length() < .05, "para com calma: %.3f" % p.velocity.length())
	p.position = Vector3(0, -2, 0); await anda([&"saltar"], 200); ver(p.position.y < p.superficie + .12, "fica dentro de agua: %.2f" % p.position.y); ver(p.is_inside_tree() and p.position.is_finite(), "numeros finitos")
	p.position = Vector3(0, -6, 0); p.velocity = Vector3.ZERO; p.correntes = [{"centro": Vector3(0, -6, 0), "meia": Vector3(3, 3, 3), "direcao": Vector3.RIGHT, "forca": 2.0}]
	for q in 90: await physics_frame
	ver(p.position.x > 1.0 and p.position.x < 4.0, "corrente leva e larga: %.2f" % p.position.x); p.correntes = []
	var parede := StaticBody3D.new(); var f := CollisionShape3D.new(); var b := BoxShape3D.new(); b.size = Vector3(20, 20, 1); f.shape = b; parede.add_child(f); m.add_child(parede); parede.position = Vector3(0, -6, -4); p.position = Vector3(0, -6, 0); p.velocity = Vector3.ZERO; c._guinada = .5
	await anda([&"mover_frente"], 150); ver(p.position.z > -3.3, "nao atravessa"); ver(p.position.x < -1.5, "escorrega na pedra: %.2f" % p.position.x)
	print("TESTES NADO %d, falhas %d" % [contas, falhas]); quit(1 if falhas else 0)
