extends "res://mundo/vila/oficina.gd"
## Rede de pesca pendurada na varanda da taverna: e por ela que o mico sobe.
const CAMADA := 32  ## so o mico a tem na mascara: o menino passa ao lado, a rede nao o aguenta
const LARGA := 1.5
const ALTO := 3.92  ## do chao ate por cima do corrimao


func montar() -> Node3D:
	var n := Node3D.new(); n.name = "Rede"
	var ponto := func(i: float, j: float) -> Vector3:
		var u := i / 6.0; var v := j / 14.0
		var barriga := sin(PI * u) * .05 + .035 * sin(v * 9.0 + i)
		return Vector3((u - .5) * LARGA * (1.0 - .1 * sin(PI * v)) + .025 * sin(j * 2.3 + i), v * ALTO, barriga)
	# malha em losangos, com corda grossa a volta e boias de cortica
	for j in 28:
		for i in 12:
			var c := "d3b27a" if (i * 3 + j) % 4 else "b48c55"
			if (i + j) % 2: tubo(ponto.call(i * .5, j * .5), ponto.call(i * .5 + .5, j * .5 + .5), .008, c, 4)
			else: tubo(ponto.call(i * .5 + .5, j * .5), ponto.call(i * .5, j * .5 + .5), .008, c, 4)
	for j in 14:
		for i in [0, 6]: tubo(ponto.call(i, j), ponto.call(i, j + 1), .024, "b98a4e", 6)
		if j % 3 == 1: bola(ponto.call(0 if j % 2 else 6, j), Vector3(.06, .085, .06), "d0653a")
	for i in 6:
		for j in [0, 14]: tubo(ponto.call(i, j), ponto.call(i + 1, j), .026, "b98a4e", 6)
	# a parte de cima dobra por cima do corrimao, atada com dois nos
	for i in 7: tubo(ponto.call(i, 14), Vector3((i / 6.0 - .5) * LARGA, ALTO - .32, -.2), .013, "b98a4e", 5)
	for s in [-1, 1]: bola(Vector3(s * LARGA * .46, ALTO, -.03), Vector3(.07, .06, .07), "8a6232")
	juntar(n, "Malha")
	var corpo := StaticBody3D.new(); corpo.collision_layer = CAMADA; corpo.collision_mask = 0; corpo.add_to_group(&"escalavel")
	var f := CollisionShape3D.new(); var b := BoxShape3D.new(); b.size = Vector3(LARGA, ALTO, .1); f.shape = b; f.position = Vector3(0, ALTO * .5, -.05); corpo.add_child(f); n.add_child(corpo)
	return n
