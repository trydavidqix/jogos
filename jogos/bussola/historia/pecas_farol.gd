extends "res://mundo/vila/pintor.gd"
## Pecas pequenas das missoes do farol: medalhao, marca do ferreiro, rasto e lona do barco.
const BRONZE := "c98a3a"
const BRONZE_ESC := "7a4a22"
const BRONZE_LUZ := "f0c068"
const GOTA := "20252b"


## Marca pessoal do pai: martelo sobre uma onda. Deitada em XZ, um metro de lado.
func marca(tinta := "3a2a20") -> Node3D:
	var n := Node3D.new(); n.name = "Marca"
	viga(Vector3(0, 0, .26), Vector3(0, 0, -.2), .07, tinta); caixa(Vector3(0, 0, -.24), Vector3(.36, .07, .16), tinta)
	for k in 2:
		var z := .3 + k * .13; var antes := Vector3(-.4, 0, z)
		for i in range(1, 13): var p := Vector3(-.4 + .8 * i / 12.0, 0, z + .05 * sin(TAU * i / 6.0)); tubo(antes, p, .03, tinta, 5); antes = p
	juntar(n, "Peca", 0.0, false); return n


## Medalhao das Criaturas: disco de bronze com seis bichos a volta de uma pata. Virado para +Z, 1 de raio.
func medalhao() -> Node3D:
	var n := Node3D.new(); n.name = "Medalhao"; camada = 5
	local(O, Basis(X, PI * .5)); torno(O, [-.1, .86, -.04, .98, .03, 1.0, .1, .95, .11, .86, .05, .83], BRONZE, 40); tubo(Y * -.05, Y * .05, .92, BRONZE, 40); tubo(Y * .04, Y * .075, .42, BRONZE_ESC, 32); tubo(Y * .07, Y * .085, .37, BRONZE, 32); volta()
	for i in 24: var a := TAU * i / 24; bola(Vector3(sin(a) * .905, cos(a) * .905, .11), Vector3.ONE * .03, BRONZE_LUZ, 6)
	for i in 6: var a := TAU * (i + .5) / 6; tubo(Vector3(sin(a) * .46, cos(a) * .46, .06), Vector3(sin(a) * .82, cos(a) * .82, .06), .016, BRONZE_ESC, 5)
	# pata no meio
	bola(Vector3(0, -.07, .06), Vector3(.13, .1, .045), BRONZE_LUZ, 10)
	for i in 4: var a := -.75 + .5 * i; bola(Vector3(sin(a) * .2, -.02 + cos(a) * .19, .06), Vector3(.045, .06, .035), BRONZE_LUZ, 8)
	for i in 6:
		var a := TAU * i / 6; local(Vector3(sin(a) * .645, cos(a) * .645, .055), Basis(Z, -a)); _bicho(i); volta()
	# argola
	for i in 14: var a := TAU * i / 14; var b := TAU * (i + 1) / 14; tubo(Vector3(sin(a) * .13, 1.12 + cos(a) * .13, 0), Vector3(sin(b) * .13, 1.12 + cos(b) * .13, 0), .035, BRONZE_LUZ, 6)
	camada = -1; juntar(n, "Peca"); return n


func _bicho(i: int, c := BRONZE_LUZ) -> void:
	match i:
		0: # gaivota
			for s in [-1, 1]: viga(Vector3(0, 0, .01), Vector3(.08 * s, .06, .01), .035, c); viga(Vector3(.08 * s, .06, .01), Vector3(.16 * s, .0, .01), .028, c)
			bola(Vector3(0, -.01, .01), Vector3(.035, .07, .03), c, 8)
		1: # peixe
			bola(Vector3(.02, 0, .01), Vector3(.12, .06, .03), c, 10); face([Vector3(-.08, 0, .03), Vector3(-.17, .07, .03), Vector3(-.17, -.07, .03)], c, Z); bola(Vector3(.085, .015, .04), Vector3.ONE * .011, BRONZE_ESC, 6)
		2: # tartaruga
			bola(O, Vector3(.095, .085, .045), c, 10); bola(Vector3(0, .115, 0), Vector3(.032, .038, .03), c, 8)
			for s in [-1, 1]: for t in [-1, 1]: bola(Vector3(.09 * s, .06 * t, 0), Vector3(.04, .025, .02), c, 6)
		3: # caranguejo
			bola(O, Vector3(.09, .055, .035), c, 10)
			for s in [-1, 1]:
				bola(Vector3(.12 * s, .08, 0), Vector3(.04, .045, .025), c, 8); tubo(Vector3(.07 * s, .02, 0), Vector3(.12 * s, .06, 0), .013, c, 5)
				for k in 3: tubo(Vector3(.06 * s, -.02 * k, 0), Vector3(.14 * s, -.03 - .035 * k, 0), .01, c, 5)
		4: # macaco
			bola(Vector3(0, .02, 0), Vector3(.075, .07, .04), c, 10); bola(Vector3(0, -.015, .025), Vector3(.045, .035, .03), BRONZE, 8)
			for s in [-1, 1]: bola(Vector3(.085 * s, .025, 0), Vector3(.03, .035, .02), c, 8); bola(Vector3(.024 * s, .035, .038), Vector3.ONE * .01, BRONZE_ESC, 6)
		5: # golfinho
			var antes := Vector3(-.14, -.05, 0)
			for k in range(1, 9): var u := k / 8.0; var p := Vector3(-.14 + .28 * u, -.05 + .11 * sin(PI * u * .9), 0); tubo(antes, p, .018 + .03 * sin(PI * u), c, 7); antes = p
			face([Vector3(-.01, .08, .02), Vector3(-.05, .13, .02), Vector3(.05, .07, .02)], c, Z)


## Gotas de oleo escuro, discretas, de ponto em ponto. "chao" devolve a altura em cada sitio.
func rasto(pontos: Array, chao: Callable) -> Node3D:
	var n := Node3D.new(); n.name = "Rasto"
	for q in pontos.size() - 1:
		var a: Vector2 = pontos[q]; var b: Vector2 = pontos[q + 1]; var k := int(a.distance_to(b) / 1.15)
		for i in k:
			var m := a.lerp(b, (i + rng.randf_range(.1, .7)) / float(k)) + Vector2(rng.randf_range(-.22, .22), rng.randf_range(-.22, .22))
			for g in rng.randi_range(1, 3):
				var c := m + Vector2(rng.randf_range(-.16, .16), rng.randf_range(-.16, .16)) * g; var r := rng.randf_range(.03, .085); var borda := []
				var giro := rng.randf() * TAU
				for j in 18: var t := TAU * j / 18; var p := c + Vector2(sin(t), cos(t)) * r * (1.0 + .14 * sin(t * 2.0 + giro)); borda.append(Vector3(p.x, chao.call(p) + .022, p.y))
				var meio := Vector3(c.x, chao.call(c) + .026, c.y)
				for j in 18: face([meio, borda[j], borda[(j + 1) % 18]], GOTA, Y)
	juntar(n, "Peca", 0.0, false); return n


## Cama de pano na popa: colchao de vela dobrada, travesseiro enrolado e a lona por cima dos dois ate ao peito.
func cama(vazia := false) -> Node3D:
	var n := Node3D.new(); n.name = "Cama"; const NX := 26; const NZ := 20
	camada = 6
	caixa(Vector3(0, -.07, 0), Vector3(1.12, .12, 1.5), "b98f5e", .04); caixa(Vector3(0, .0, .02), Vector3(1.06, .06, 1.42), "d8bd8c", .03)
	tubo(Vector3(-.5, .1, .6), Vector3(.5, .1, .6), .085, "a8463a", 12)
	var ponto := func(i: int, j: int) -> Vector3:
		var x := (i / float(NX) - .5) * 1.24; var v := j / float(NZ); var z := lerpf(-.84, .2, v)
		var menino := .30 * exp(-pow(absf(x - .24) / .25, 3.0)) * smoothstep(-.86, -.66, z); var mico := .24 * exp(-pow(absf(x + .36) / .19, 3.0)) * smoothstep(-.3, -.12, z)
		var beira := smoothstep(.565, .62, absf(x)) * .16
		return Vector3(x, .055 + maxf(menino, mico) * (.12 if vazia else 1.0) - beira + .012 * sin(x * 9.0 + z * 6.0) + .01 * sin(z * 14.0 + x * 4.0), z)
	for i in NX: for j in NZ: face([ponto.call(i, j), ponto.call(i, j + 1), ponto.call(i + 1, j + 1), ponto.call(i + 1, j)], "3f6d92" if j >= NZ - 3 else "5b8bb0", Y)
	camada = -1; juntar(n, "Peca"); return n


## Caixote de ripas, assente no chao
func caixote(m: Vector3) -> Node3D:
	var n := Node3D.new(); n.name = "Caixote"
	for i in 3:
		var y := m.y * (i + .5) / 3.0; var h := m.y / 3.0 - .012
		for l: float in [-1.0, 1.0]: caixa(Vector3(0, y, l * m.z * .5), Vector3(m.x, h, .022), "a8713c" if i % 2 else "96602f", .006); caixa(Vector3(l * m.x * .5, y, 0), Vector3(.022, h, m.z), "9c6733", .006)
	for a: float in [-1.0, 1.0]: for c: float in [-1.0, 1.0]: caixa(Vector3(a * (m.x * .5 - .03), m.y * .5, c * (m.z * .5 - .03)), Vector3(.04, m.y, .04), "6d4324", .006)
	for i in 4: caixa(Vector3(0, m.y + .011, m.z * ((i + .5) / 4.0 - .5)), Vector3(m.x + .02, .022, m.z / 4.0 - .008), "b17a42", .006)
	juntar(n, "Peca"); return n
