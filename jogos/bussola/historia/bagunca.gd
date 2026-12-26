extends "res://mundo/vila/sotao.gd"
## A bagunca do quarto no dia do aniversario: fica no chao ate alguem arrumar. Tudo rasteiro, sem colisao.
const MONTES: Array[Vector3] = [Vector3(0, 0, 2.2), Vector3(-1.45, 0, 0), Vector3(.6, 0, -.7), Vector3(2.3, 0, -2.0), Vector3(-2.5, 0, -2.2)]
var tudo := Node3D.new()
var _pecas: Array[Array] = []  # [primeiro indice, monte] de cada peca no chao


## Cada peca comeca num local() da raiz: fica no monte mais perto, para se arrumar monte a monte
func local(p: Vector3, g: Variant = 0.0) -> void:
	if pilha.is_empty():
		var m := 0
		for i in MONTES.size():
			if p.distance_squared_to(MONTES[i]) < p.distance_squared_to(MONTES[m]): m = i
		_pecas.append([ix.size(), m])
	super(p, g)


## Um no por monte, com o centro no meio do monte, todos dentro de "Bagunca"
func _separar(pai: Node3D) -> void:
	tudo.name = "Bagunca"; pai.add_child(tudo)
	var pv := v.duplicate(); var pn := ns.duplicate(); var pc := col.duplicate(); var pi := ix.duplicate()
	for m in MONTES.size():
		v.clear(); ns.clear(); col.clear(); ix.clear(); var novo := {}
		for k in _pecas.size():
			if _pecas[k][1] != m: continue
			var fim: int = _pecas[k + 1][0] if k + 1 < _pecas.size() else pi.size()
			for j in range(_pecas[k][0], fim):
				var a := pi[j]
				if not novo.has(a): novo[a] = v.size(); v.append(pv[a] - MONTES[m]); ns.append(pn[a]); col.append(pc[a])
				ix.append(novo[a])
		juntar(tudo, "Monte%d" % m).position = MONTES[m]


func meia(p: Vector3, g: float, c: String) -> void:
	local(p, g); viga(Vector3(0, .035, 0), Vector3(0, .035, .2), .085, c, .05, .02); viga(Vector3(0, .035, .19), Vector3(.13, .035, .23), .08, c, .05, .02); caixa(Vector3(0, .037, .02), Vector3(.095, .058, .04), PANO, .01); volta()


func roupa(p: Vector3, g: float, c: String, c2: String) -> void:
	local(p, g); enchimento(Vector3(0, .05, 0), Vector3(.27, .055, .34), c); enchimento(Vector3(.3, .045, .16), Vector3(.2, .045, .1), c2); enchimento(Vector3(-.3, .05, .1), Vector3(.19, .045, .1), c2); volta()


func livro(p: Vector3, g: float, c: String, h := .07) -> void:
	local(p, g); caixa(Y * h * .5, Vector3(.3, h, .4), c, .008); caixa(Vector3(.012, h * .5, 0), Vector3(.3, h * .66, .37), PANO); volta()


func montar(pai: Node3D) -> void:
	roupa(Vector3(-.75, 0, 1.15), .5, "b43c28", "d8563a"); roupa(Vector3(.55, .02, -1.0), -.8, AZ, "3f74b5"); roupa(Vector3(2.7, 0, -1.6), 1.3, "e0a13c", "c98427"); roupa(Vector3(-3.0, 0, -1.9), .2, "5b8f5a", "78ad6d")
	meia(Vector3(-.35, .03, -.35), .4, "d8413a"); meia(Vector3(1.0, .03, .35), 2.1, "e7a545"); meia(Vector3(-1.5, 0, -1.3), 1.2, AZ); meia(Vector3(2.2, 0, .85), -.7, "5b8f5a"); meia(Vector3(-.2, 0, 2.7), 2.8, "d8413a")
	livro(Vector3(-1.75, 0, -.35), .5, "8f3b2c"); livro(Vector3(-1.72, .07, -.33), .9, "2f6b63"); livro(Vector3(-1.78, .14, -.36), .25, "c78a34"); livro(Vector3(.1, 0, 1.7), -.6, "2f6b63"); livro(Vector3(-2.1, 0, .85), 1.7, "8f3b2c")
	# livro aberto, papeis com desenhos e lapis
	local(Vector3(-.25, 0, 2.05), .7); caixa(Vector3(-.15, .025, 0), Vector3(.29, .04, .38), PANO, .006); caixa(Vector3(.15, .025, 0), Vector3(.29, .04, .38), "fff9ea", .006); caixa(Vector3(0, .008, 0), Vector3(.64, .012, .42), "b43c28"); volta()
	for i in 9:
		var p := Vector3(rng.randf_range(-2.2, 2.4), .012 + i * .003, rng.randf_range(-2.6, 2.6)); local(p, rng.randf_range(0, TAU)); caixa(O, Vector3(.24, .006, .32), "fff6df"); caixa(Vector3(.0, .005, .02), Vector3(.12, .004, .1), [AZ, "e7a545", "d8413a"][i % 3]); caixa(Vector3(.03, .005, -.08), Vector3(.14, .004, .025), ESC); volta()
	for i in 6: local(Vector3(-.9 + i * .23, .02, -1.55 + .13 * sin(i * 5)), i * 1.3); tubo(X * -.09, X * .08, .013, ["d8413a", AZ, "e7a545", "5b8f5a"][i % 4], 6); tubo(X * .08, X * .11, .012, MEL, 6, .002); volta()
	# espada de pau, bola, blocos e barquinho virado
	local(Vector3(.75, .03, 2.75), -.5); viga(O, Vector3(0, 0, .72), .055, MEL, .025, .008); viga(Vector3(-.13, 0, .02), Vector3(.13, 0, .02), .05, AZ, .04, .008); tubo(Vector3(0, 0, -.02), Vector3(0, 0, -.17), .022, P, 8); volta()
	bola(Vector3(-1.0, .16, 2.85), Vector3.ONE * .16, "d8413a", 14); argola(Vector3(-1.0, .16, 2.85), .15, .018, PANO, 20)
	for i in 8: local(Vector3([2.0, 2.18, 2.09, 2.4, 1.85, -2.6, -2.45, -2.3][i], [.07, .07, .21, .07, .07, .07, .07, .07][i], [-2.4, -2.45, -2.42, -2.1, -2.05, -2.7, -2.95, -2.72][i]), i * .7); caixa(O, Vector3.ONE * .135, ["d8413a", AZ, "e7a545", "5b8f5a", PANO][i % 5], .012); volta()
	local(Vector3(-.6, .1, -2.35), Basis(Y, .9) * Basis(Z, 1.9)); viga(Vector3(0, 0, -.2), Vector3(0, .04, .22), .15, "c9632f", .1, .03); tubo(O, Vector3(0, .33, 0), .012, P, 6); volta()
	_separar(pai)
