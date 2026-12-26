extends "res://mundo/vila/oficina.gd"
## As duas pistas da forja: a bussola quebrada (agulha presa num so rumo) e o mapa com a faca e o brasao.

func bussola() -> Node3D:
	var n := Node3D.new(); n.name = "BussolaQuebrada"
	local(O, Basis(Y, .35) * Basis(Z, .1)); torno(Y * .012, [0, .15, .03, .165, .075, .16, .1, .15], "b06219", 22); tubo(Y * .106, Y * .112, .138, "ffe6a6", 22)
	for i in 24:
		if i in [3, 4]: continue  # aro amassado
		var a := TAU * i / 24; var b := TAU * (i + 1) / 24; tubo(Vector3(sin(a) * .148, .115, cos(a) * .148), Vector3(sin(b) * .148, .115, cos(b) * .148), .012, "f0a935", 5)
		if i % 3 == 0: tubo(Vector3(sin(a) * .105, .116, cos(a) * .105), Vector3(sin(a) * .13, .116, cos(a) * .13), .0045, P, 4)
	for i in 8:
		local(Y * .115, Basis(Y, i * PI / 4)); face([Vector3(-.022, 0, 0), Vector3(0, 0, .098 if i % 2 == 0 else .062), Vector3(.022, 0, 0)], ANIL, Y); volta()
	# agulha torta e presa por um pino
	viga(Vector3(-.045, .124, -.085), Vector3(0, .128, 0), .017, "f4efe6", .008); viga(Vector3(0, .128, 0), Vector3(.05, .124, .1), .02, "d4261d", .009); bola(Y * .13, Vector3.ONE * .017, OURO); viga(Vector3(.03, .11, .045), Vector3(.042, .16, .062), .011, FERRO)
	# vidro rachado
	for q: Array in [[.02, -.02, .125, -.05], [.02, -.02, -.06, .115], [.02, -.02, .05, -.125], [.075, -.034, .1, .06], [-.02, .05, -.12, .03]]: tubo(Vector3(q[0], .134, q[1]), Vector3(q[2], .13, q[3]), .003, "f7fdff", 4)
	volta()
	# tampa solta ao lado e cacos
	local(Vector3(-.27, .012, .1), Basis(Y, .7) * Basis(X, .12)); tubo(O, Y * .02, .15, OURO, 22); tubo(Y * .02, Y * .024, .125, "b06927", 22); volta()
	for i in 5: local(Vector3(.2 + .05 * sin(i * 3), .006, .1 + .05 * i * cos(i * 2.0)), i * 1.1); dupla([Vector3(-.02, 0, 0), Vector3(.016, .004, .008), Vector3(0, 0, .028)], "dff4ff"); volta()
	juntar(n, "Peca"); return n


func mapa() -> Node3D:
	var n := Node3D.new(); n.name = "MapaDoBrasao"
	local(Y * .012, -.12); caixa(O, Vector3(.84, .012, .54), "ffe8ac")
	for i in 2: tubo(Vector3(-.42 + .84 * i, .012, -.27), Vector3(-.42 + .84 * i, .012, .27), .022, "e6c585", 8)
	for s in [-1, 1]: viga(Vector3(-.37, .008, .235 * s), Vector3(.37, .008, .235 * s), .006, "b48249")
	# ilhas; a grande e o reino do brasao
	for k in 3:
		var b: Vector3 = [Vector3(-.17, .009, .01), Vector3(.12, .009, -.13), Vector3(.05, .009, .15)][k]; var t: float = [.15, .07, .055][k]; var borda := []
		for j in 18: var a := TAU * j / 18; borda.append(b + Vector3(sin(a), 0, cos(a) * .85) * t * (1.0 + .2 * sin(a * 3 + k) + .1 * sin(a * 7)))
		for j in 18: face([b, borda[j], borda[(j + 1) % 18]], "c9793f" if k == 0 else "699576", Y); tubo(borda[j], borda[(j + 1) % 18], .005, "5c3a26", 4)
	for i in 9: var p := Vector3(-.02 + .028 * i, .012, .07 * sin(i * .8) - .01); tubo(p, p + Vector3(.014, 0, .008), .004, "ac3623", 4)
	# castelinho do reino
	for x in [-.045, 0, .045]: caixa(Vector3(-.2 + x, .022, .055), Vector3(.032, .026, .07 if x == 0 else .05), "6b4a3a")
	# brasao: escudo vermelho, torre negra e sol nascente
	local(Vector3(.275, .012, .06)); _escudo(.108, OURO, 0.0); _escudo(.094, "a3201f", .003)
	for i in 7: var a := PI * i / 6; face([Vector3(cos(a - .13) * .03, .005, -.022 - sin(a - .13) * .03), Vector3(cos(a) * .062, .005, -.022 - sin(a) * .055), Vector3(cos(a + .13) * .03, .005, -.022 - sin(a + .13) * .03)], "ffc23d", Y)
	caixa(Vector3(0, .008, .022), Vector3(.04, .006, .085), "1d1a24"); caixa(Vector3(0, .008, -.028), Vector3(.062, .006, .02), "1d1a24")
	for x in [-.024, 0, .024]: caixa(Vector3(x, .008, -.043), Vector3(.014, .006, .014), "1d1a24")
	volta(); volta()
	# faca cravada no reino
	local(Vector3(-.15, .012, -.03), Basis(Z, .26) * Basis(X, -.2)); viga(Vector3(0, -.01, 0), Vector3(0, .17, 0), .034, "c9d3de", .009); viga(Vector3(-.055, .176, 0), Vector3(.055, .176, 0), .02, OURO, .024, .004); tubo(Y * .18, Y * .285, .015, ESC, 8, .017)
	for i in 4: tubo(Y * (.195 + i * .024), Y * (.202 + i * .024), .019, "8f3b2c", 8)
	bola(Y * .3, Vector3.ONE * .024, OURO); volta()
	juntar(n, "Peca"); return n


func _escudo(t: float, c: String, y: float) -> void:
	face([Vector3(-.8 * t, y, -t), Vector3(.8 * t, y, -t), Vector3(.8 * t, y, .1 * t), Vector3(.52 * t, y, .7 * t), Vector3(0, y, 1.15 * t), Vector3(-.52 * t, y, .7 * t), Vector3(-.8 * t, y, .1 * t)], c, Y)
