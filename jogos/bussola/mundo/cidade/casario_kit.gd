extends RefCounted
## Casas do Blender (mundo/kit) na rua, no cais e na encosta, com prado e arvores entre elas.
## As pecas do kit olham para -Z e tem o pivo no centro da base.
const Kit := preload("res://mundo/kit/kit.gd")
const Obra := preload("obra_cidade.gd")
const Pintor := preload("res://mundo/vila/pintor.gd")
const ESC := .85
## largura e fundo do corpo de cada casa, sem beiral (medidas da aldeia)
const CORPO := {1: Vector2(7.4, 5.6), 2: Vector2(8.6, 6.2), 3: Vector2(6.6, 5.2), 4: Vector2(7.6, 5.6), 5: Vector2(7.0, 5.4), 6: Vector2(9.4, 6.6)}
## u na rua, lado, casa, recuo da fachada (as de alpendre recuam mais)
const RUA := [
	[.12, -1., 2, .5], [.31, -1., 4, .15], [.50, -1., 1, 1.6], [.69, -1., 5, .15], [.87, -1., 2, .9],
	[.11, 1., 4, .15], [.29, 1., 5, .15], [.48, 1., 2, .9], [.66, 1., 3, .4], [.84, 1., 4, .15],
]
const CAIS := [[-12.2, -9., 2], [-21.8, -9.2, 6], [12.2, -9., 5], [21.8, -9.2, 6]]
const PRACA := [[34.6, -55.2, 4], [34.6, -63.6, 2], [34.6, -71.6, 5]]  ## lado leste da praca
var plantas: Array = []  ## [centro xz, raio] ocupado, para a erva e as arvores

func rua(pai: Node3D) -> void:
	for q: Array in RUA:
		var c: Vector3 = Obra.rua_centro(q[0]); var d: Vector3 = Obra.rua_direita(q[0])
		var p: Vector3 = c + d * (q[1] * Obra.rua_meia_largura(q[0])); p.y = Obra.altura_calcada(p.x, p.z)
		_casa(pai, p, -d * q[1], q[2], q[3])
	for q: Array in PRACA: _casa(pai, Vector3(q[0], Obra.Y_PRACA, q[1]), Vector3.LEFT, q[2], .1)
	for q: Array in CAIS: _casa(pai, Vector3(q[0], Obra.Y_CAIS, q[1]), Vector3.BACK, q[2], .1)

func _casa(pai: Node3D, frente: Vector3, para: Vector3, n: int, recuo: float) -> void:
	var nome := "casa_%d" % n; var meio: float = CORPO[n].y * ESC * .5 + recuo
	var b := Basis.looking_at(Vector3(para.x, 0, para.z).normalized()); var no := Kit.peca(nome, false)
	no.name = "Casa"; pai.add_child(no, true)
	no.transform = Transform3D(b.scaled(Vector3.ONE * ESC), frente - para.normalized() * meio - Vector3.UP * .06)
	var corpo := StaticBody3D.new(); corpo.name = "CasaCol"; corpo.collision_mask = 0; pai.add_child(corpo, true)
	corpo.transform = Transform3D(b, no.position)
	var f := ConcavePolygonShape3D.new(); var pts: PackedVector3Array = (Kit.ler(nome)[2] as Mesh).get_faces()
	for i in pts.size(): pts[i] *= ESC
	f.set_faces(pts); f.backface_collision = true
	var cs := CollisionShape3D.new(); cs.shape = f; corpo.add_child(cs)
	plantas.append([Vector2(no.position.x, no.position.z), CORPO[n].x * ESC * .56])

## Poucas casas soltas na encosta, cada uma num patamar, com prado a volta.
func encosta(pai: Node3D) -> void:
	var r := RandomNumberGenerator.new(); r.seed = 41
	var perto := {}; var longe := {}
	for zi in 6:
		var x := -47. + (zi % 2) * 5.5
		while x < 47.:
			var p := Vector2(x + r.randf_range(-1.6, 1.6), -23. - zi * 10.6 + r.randf_range(-1.8, 1.8)); x += r.randf_range(10.5, 13.5)
			if Obra.na_calcada(p.x, p.y, 8.2) or p.distance_to(Vector2(36, -72)) < 10.5: continue
			if p.x > -5. and p.x < 44. and p.y < -69.5: continue
			if p.y < -90. + 12. * pow(clampf(absf(p.x) / 46., 0., 1.), 1.8) + 6.5: continue
			if plantas.any(func(o: Array) -> bool: return p.distance_to(o[0]) < o[1] + 5.2): continue
			var y := minf(Obra.relevo_cidade(p.x, p.y - 2.), Obra.relevo_cidade(p.x, p.y + 2.))
			if y < 3.2: continue
			var n: int = [1, 3, 5, 2, 3, 4][r.randi() % 6]; var e := r.randf_range(.78, .95)
			# a frente olha para o mar, cada uma com o seu desvio
			var t := Transform3D(Basis(Vector3.UP, PI + r.randf_range(-.75, .75)).scaled(Vector3.ONE * e), Vector3(p.x, y - .15, p.y))
			var grupo: Dictionary = perto if Obra.na_calcada(p.x, p.y, 17.) else longe
			if not grupo.has(n): grupo[n] = [] as Array[Transform3D]
			grupo[n].append(t); plantas.append([p, CORPO[n].x * e * .56])
	for n: int in perto: lote(pai, "Encosta%dA" % n, Kit.ler("casa_%d" % n)[1], perto[n])
	for n: int in longe: lote(pai, "Encosta%dB" % n, Kit.ler("casa_%d" % n)[2], longe[n])

static func lote(pai: Node3D, nome: String, m: Mesh, poses: Array[Transform3D], sombra := true) -> void:
	if poses.is_empty(): return
	if not Kit.tinta: Kit.tinta = Pintor.pintar(Kit.Porto)
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = m; mm.instance_count = poses.size()
	for i in poses.size(): mm.set_instance_transform(i, poses[i])
	var o := MultiMeshInstance3D.new(); o.name = nome; o.multimesh = mm; o.material_override = Kit.tinta
	if not sombra: o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	pai.add_child(o)

## Muros de pedra seca e rochas da encosta
func pedras(pai: Node3D) -> void:
	var ms: Array[Transform3D] = []; var r := RandomNumberGenerator.new(); r.seed = 17
	for linha: Array in [[Vector2(-45, -27), Vector2(-28, -28.5), Vector2(-14, -26)], [Vector2(-43, -48), Vector2(-26, -49.5), Vector2(-12, -47)], [Vector2(24, -28), Vector2(35, -31), Vector2(46, -28)], [Vector2(29, -46), Vector2(46, -45)]]:
		for i in linha.size() - 1:
			var a: Vector2 = linha[i]; var b: Vector2 = linha[i + 1]; var n := roundi(a.distance_to(b) / 3.7)
			for k in n:
				var p := a.lerp(b, k / float(n)); var q := a.lerp(b, (k + 1.) / n); var m := (p + q) * .5
				if plantas.any(func(o: Array) -> bool: return m.distance_to(o[0]) < o[1] + 1.2): continue
				var u := Vector3(p.x, Obra.relevo_cidade(p.x, p.y), p.y); var w := Vector3(q.x, Obra.relevo_cidade(q.x, q.y), q.y); var d := (w - u).normalized()
				var f := d.cross(Vector3.UP).normalized(); ms.append(Transform3D(Basis(d, Vector3.UP, f.normalized()), (u + w) * .5 - Vector3.UP * .15))
	lote(pai, "MurosEncosta", Kit.ler("muro")[1], ms)
	for v in 5:
		var rs: Array[Transform3D] = []
		for k in 40:
			if rs.size() >= 5: break
			var p := Vector2(r.randf_range(-47, 47), r.randf_range(-86, -14))
			if Obra.na_calcada(p.x, p.y, 5.) or plantas.any(func(o: Array) -> bool: return p.distance_to(o[0]) < o[1] + 3.4): continue
			var e := r.randf_range(.5, 1.05); rs.append(Transform3D(Basis(Vector3.UP, r.randf() * TAU).scaled(Vector3.ONE * e), Vector3(p.x, Obra.relevo_cidade(p.x, p.y) - .5 * e, p.y))); plantas.append([p, 2.2 * e])
		lote(pai, "Rochas%d" % v, Kit.ler("rocha_grande_%d" % (v + 1))[0], rs)

## Rochedos altos e moles a frente da falesia da praca
func falesia(pai: Node3D) -> void:
	var r := RandomNumberGenerator.new(); r.seed = 3; var xs := {2: [] as Array[Transform3D], 4: [] as Array[Transform3D]}
	for fila in 3:
		var x := -3. + fila * 1.7
		while x < 44.:
			var e := r.randf_range(2.1, 2.9) - fila * .2; var v: int = [2, 4][r.randi() % 2]
			xs[v].append(Transform3D(Basis(Vector3.UP, r.randf() * TAU).scaled(Vector3(e, e * 1.15, e * .8)), Vector3(x, Obra.Y_PRACA - 1.2 + fila * 6.6, -80.4 - fila * 2.3 + r.randf_range(-.4, .4)))); x += r.randf_range(4.6, 6.4)
	for v: int in xs: lote(pai, "Falesia%d" % v, Kit.ler("rocha_grande_%d" % v)[0], xs[v])

## Arvores de copa larga, sem encobrir a rua
func arvores(pai: Node3D) -> void:
	var b: Object = load("res://mundo/vila/bosque.gd").new(); var m: ArrayMesh = b.arvore(preload("res://mundo/vila/arvore.res"), false)
	var r := RandomNumberGenerator.new(); r.seed = 23; var xs: Array[Transform3D] = []; var ps: Array[Vector2] = []
	for k in 400:
		if xs.size() >= 34: break
		var p := Vector2(r.randf_range(-49, 50), r.randf_range(-90, -13)); var y: float = Obra.relevo_cidade(p.x, p.y)
		if y < 3. or Obra.na_calcada(p.x, p.y, 3.6) or p.distance_to(Vector2(36, -72)) < 6.: continue
		if p.x > -4. and p.x < 44. and p.y < -73.: continue
		if plantas.any(func(o: Array) -> bool: return p.distance_to(o[0]) < o[1] + 1.6) or ps.any(func(o: Vector2) -> bool: return p.distance_to(o) < 6.): continue
		var e := r.randf_range(1., 1.7); ps.append(p); xs.append(Transform3D(Basis(Vector3.UP, r.randf() * TAU).scaled(Vector3.ONE * e), Vector3(p.x, y - .1, p.y)))
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = m; mm.instance_count = xs.size()
	for i in xs.size(): mm.set_instance_transform(i, xs[i])
	var o := MultiMeshInstance3D.new(); o.name = "ArvoresEncosta"; o.multimesh = mm; pai.add_child(o)

## Erva em blocos: some ao longe porque o chao tem a mesma cor
func erva(pai: Node3D, altura: Callable) -> void:
	var r := RandomNumberGenerator.new(); r.seed = 5; var tufo: Mesh = load("res://mundo/aldeia/aldeia.gd").tufo(r); var mat := Pintor.pintar(preload("res://mundo/aldeia/erva.gdshader")); const B := 9.
	var no := Node3D.new(); no.name = "Erva"; pai.add_child(no)
	for cx in 12:
		for cz in 10:
			var o := Vector2(-52 + cx * B, -98 + cz * B); var xs: Array[Transform3D] = []
			if Obra.na_calcada(o.x + 4.5, o.y + 4.5, -6.): continue
			var perto := plantas.filter(func(q: Array) -> bool: return q[0].distance_to(o + Vector2(4.5, 4.5)) < q[1] + 6.5)
			for k in 800:
				var p := o + Vector2(r.randf(), r.randf()) * B; var y: float = altura.call(p.x, p.y)
				if y < 2.7 or absf(altura.call(p.x + .5, p.y) - y) > .5 or absf(altura.call(p.x, p.y + .5) - y) > .5 or Obra.na_calcada(p.x, p.y, .35): continue
				if perto.any(func(q: Array) -> bool: return p.distance_to(q[0]) < q[1] * .95): continue
				xs.append(Transform3D(Basis(Vector3.UP, r.randf() * TAU).scaled(Vector3(1.2, r.randf_range(.6, 1.15), 1.2)), Vector3(p.x - o.x, y - .03, p.y - o.y)))
			if xs.is_empty(): continue
			var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = tufo; mm.instance_count = xs.size()
			for i in xs.size(): mm.set_instance_transform(i, xs[i])
			var mi := MultiMeshInstance3D.new(); mi.multimesh = mm; mi.position = Vector3(o.x, 0, o.y); mi.material_override = mat
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; mi.visibility_range_end = 66.; no.add_child(mi)
