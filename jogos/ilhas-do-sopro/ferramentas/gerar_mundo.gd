extends SceneTree
## Gera cenas/mundo.scn. Mudar o mapa aqui e em scripts/terreno.gd, depois correr de novo.
## godot --headless --path . --script res://ferramentas/gerar_mundo.gd

const T := preload("res://scripts/terreno.gd")
const PASSO := 2.0
const BLOCO := 20
const N := 160

var raiz: Node3D
var alturas := PackedFloat32Array()
var rng := RandomNumberGenerator.new()
var malhas: Dictionary = {}
var tinta: StandardMaterial3D
var folhagem: StandardMaterial3D
var sementes := PackedVector3Array()


func _initialize() -> void:
	rng.seed = 21
	raiz = Node3D.new()
	raiz.name = "Mundo"
	raiz.set_script(load("res://scripts/mundo.gd"))
	tinta = StandardMaterial3D.new()
	tinta.vertex_color_use_as_albedo = true
	tinta.roughness = 0.85
	folhagem = tinta.duplicate()
	folhagem.distance_fade_mode = BaseMaterial3D.DISTANCE_FADE_PIXEL_DITHER
	folhagem.distance_fade_min_distance = 3.0
	folhagem.distance_fade_max_distance = 8.0
	alturas.resize((N + 1) * (N + 1))
	for z in N + 1:
		for x in N + 1:
			alturas[z * (N + 1) + x] = T.altura(x * PASSO - T.METADE, z * PASSO - T.METADE)
	_ambiente()
	_terreno()
	_agua()
	_vegetacao()
	_construcoes()
	_baia()
	_terraco()
	# Voos de regresso: sem eles a baia e as agulhas seriam becos sem saida.
	_flor(Vector3(-125, 9, 20.5), Vector3(-62, 9.3, 14), 3.0)
	_flor(Vector3(9.5, 7, -143), Vector3(0, 15.3, -76), 3.2)
	_sementes()
	_resmungos()
	_atores()
	var cena := PackedScene.new()
	var erro := cena.pack(raiz)
	if erro == OK:
		erro = ResourceSaver.save(cena, "res://cenas/mundo.scn", ResourceSaver.FLAG_COMPRESS)
	print("MUNDO %s, sementes %d, nos %d" % [error_string(erro), sementes.size(), raiz.get_child_count()])
	raiz.free()
	quit(0 if erro == OK else 1)


func _add(no: Node, nome: String, pai: Node = null) -> Node:
	no.name = nome
	(pai if pai else raiz).add_child(no, true)
	no.owner = raiz
	return no


func _y(x: float, z: float) -> float:
	return T.altura(x, z)


func _malha(nome: String, mat: Material = null) -> Mesh:
	if not malhas.has(nome):
		var c: Node = load("res://arte/%s.glb" % nome).instantiate()
		var m: Mesh = (c.find_children("*", "MeshInstance3D", true, false)[0] as MeshInstance3D).mesh.duplicate()
		m.surface_set_material(0, mat if mat else tinta)
		malhas[nome] = m
		c.free()
	return malhas[nome]


func _ambiente() -> void:
	var sol := DirectionalLight3D.new()
	sol.rotation_degrees = Vector3(-52, 38, 0)
	sol.light_color = Color(1.0, 0.95, 0.84)
	sol.light_energy = 0.95
	sol.shadow_enabled = true
	sol.shadow_blur = 1.4
	sol.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	sol.directional_shadow_max_distance = 48.0
	_add(sol, "Sol")
	var ceu := ProceduralSkyMaterial.new()
	ceu.sky_top_color = Color("4a9fe0")
	ceu.sky_horizon_color = Color("d6f0ee")
	ceu.ground_horizon_color = Color("d6f0ee")
	ceu.ground_bottom_color = Color("7fbfc4")
	var e := Environment.new()
	e.background_mode = Environment.BG_SKY
	e.sky = Sky.new()
	e.sky.sky_material = ceu
	e.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	e.ambient_light_energy = 0.42
	e.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	e.glow_enabled = true
	e.glow_intensity = 0.5
	e.fog_enabled = true
	e.fog_light_color = Color("bfe6ea")
	e.fog_density = 0.0035
	e.fog_sky_affect = 0.0
	e.adjustment_enabled = true
	e.adjustment_saturation = 1.12
	var w := WorldEnvironment.new()
	w.environment = e
	_add(w, "Ambiente")


func _cor(p: Vector3, inclinacao: float) -> Color:
	var r := T.ruido(p.x, p.z, 2.5)
	var relva := Color("4f9e3e").lerp(Color("84bd47"), clampf(r + 0.5, 0, 1))
	if p.x < -45:
		relva = relva.lerp(Color("1f8a5c"), smoothstep(-45, -60, p.x))
	if p.x > 55:
		relva = relva.lerp(Color("cf9440"), smoothstep(55, 72, p.x))
	if p.z < -45:
		relva = relva.lerp(Color("5fa38c"), smoothstep(-45, -65, p.z))
	var c := relva
	var d := T.caminho(Vector2(p.x, p.z)).x + r * 0.9
	c = Color("dcb878").lerp(c, smoothstep(1.0, 3.3, d))
	c = c.lerp(Color("6f5f86").lerp(Color("a48c9f"), clampf(r + 0.5, 0, 1)), smoothstep(0.80, 0.68, inclinacao))
	c = Color("ead09a").lerp(c, smoothstep(0.9, 2.0, p.y + r * 0.5))
	return c


func _terreno() -> void:
	var pai := _add(Node3D.new(), "Terreno")
	for bz in N / BLOCO:
		for bx in N / BLOCO:
			var maximo := -99.0
			for z in BLOCO + 1:
				for x in BLOCO + 1:
					maximo = maxf(maximo, alturas[(bz * BLOCO + z) * (N + 1) + bx * BLOCO + x])
			if maximo < -5.5:
				continue
			var st := SurfaceTool.new()
			st.begin(Mesh.PRIMITIVE_TRIANGLES)
			for z in BLOCO + 1:
				for x in BLOCO + 1:
					var gx := bx * BLOCO + x
					var gz := bz * BLOCO + z
					var p := Vector3(gx * PASSO - T.METADE, alturas[gz * (N + 1) + gx], gz * PASSO - T.METADE)
					var n := Vector3(_y(p.x - 0.8, p.z) - _y(p.x + 0.8, p.z), 1.6, _y(p.x, p.z - 0.8) - _y(p.x, p.z + 0.8)).normalized()
					st.set_normal(n)
					st.set_color(_cor(p, n.y).srgb_to_linear())
					st.add_vertex(p)
			for z in BLOCO:
				for x in BLOCO:
					var i := z * (BLOCO + 1) + x
					for k: int in [i, i + 1, i + BLOCO + 1, i + 1, i + BLOCO + 2, i + BLOCO + 1]:
						st.add_index(k)
			st.set_material(tinta)
			var malha := st.commit()
			var corpo := _add(StaticBody3D.new(), "B%d_%d" % [bx, bz], pai)
			var mi := MeshInstance3D.new()
			mi.mesh = malha
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			_add(mi, "Malha", corpo)
			var cs := CollisionShape3D.new()
			cs.shape = malha.create_trimesh_shape()
			_add(cs, "Forma", corpo)


func _agua() -> void:
	var img := Image.create_empty(N, N, false, Image.FORMAT_R8)
	for z in N:
		for x in N:
			var a := alturas[z * (N + 1) + x]
			img.set_pixel(x, z, Color(clampf((a + 6.0) / 6.4, 0, 1), 0, 0))
	var mat := ShaderMaterial.new()
	mat.shader = load("res://scripts/agua.gdshader")
	mat.set_shader_parameter("profundidade", ImageTexture.create_from_image(img))
	var pm := PlaneMesh.new()
	pm.size = Vector2(900, 900)
	pm.material = mat
	var mi := MeshInstance3D.new()
	mi.mesh = pm
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_add(mi, "Agua")


func _espalhar(nome: String, lista: Array[Transform3D], alcance: float, sombra: bool, pai: Node) -> void:
	var blocos: Dictionary = {}
	for t in lista:
		var k := Vector2i(floori(t.origin.x / 64.0), floori(t.origin.z / 64.0))
		if not blocos.has(k):
			blocos[k] = []
		blocos[k].append(t)
	for k: Vector2i in blocos:
		var centro := Vector3(k.x * 64 + 32, 0, k.y * 64 + 32)
		var dados := PackedFloat32Array()
		for t: Transform3D in blocos[k]:
			var b := t.basis
			var o := t.origin - centro
			dados.append_array([b.x.x, b.y.x, b.z.x, o.x, b.x.y, b.y.y, b.z.y, o.y, b.x.z, b.y.z, b.z.z, o.z])
		var mi := MultiMeshInstance3D.new()
		mi.set_script(load("res://scripts/folhagem.gd"))
		mi.set("malha", _malha(nome, folhagem))
		mi.set("dados", dados)
		mi.position = centro
		mi.visibility_range_end = alcance
		if not sombra:
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		_add(mi, "%s_%d_%d" % [nome, k.x, k.y], pai)


func _pose(x: float, z: float, esc: float, fundo := 0.05) -> Transform3D:
	return Transform3D(Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3.ONE * esc), Vector3(x, _y(x, z) - fundo, z))


func _vegetacao() -> void:
	var pai := _add(Node3D.new(), "Vegetacao")
	var troncos := _add(StaticBody3D.new(), "Troncos", pai)
	var listas: Dictionary = {}
	for n: String in ["arvore_nuvem", "arvore_verde", "pinheiro", "folhao", "pedra", "capim", "florzinha"]:
		listas[n] = [] as Array[Transform3D]
	var postas: Array[Vector2] = []
	for i in 5200:
		var p := Vector2(rng.randf_range(-75, 112), rng.randf_range(-92, 132))
		var y := _y(p.x, p.y)
		if y < 1.8 or not T.livre(p, 4.5):
			continue
		if absf(_y(p.x + 1, p.y) - _y(p.x - 1, p.y)) + absf(_y(p.x, p.y + 1) - _y(p.x, p.y - 1)) > 1.8:
			continue
		if T.ruido(p.x + 90, p.y, 2.2) < -0.12 or postas.any(func(q: Vector2) -> bool: return q.distance_squared_to(p) < 11.0):
			continue
		postas.append(p)
		var tipo := "arvore_nuvem"
		if p.x > 52:
			tipo = "pinheiro"
		elif p.x < -32:
			tipo = "folhao" if rng.randf() < 0.55 else "arvore_verde"
		elif p.y < -30:
			tipo = "pinheiro" if rng.randf() < 0.4 else "arvore_verde"
		elif rng.randf() < 0.4:
			tipo = "arvore_verde"
		if rng.randf() < 0.13:
			tipo = "pedra"
		listas[tipo].append(_pose(p.x, p.y, rng.randf_range(0.8, 1.3)))
		var cs := CollisionShape3D.new()
		var c := CylinderShape3D.new()
		c.radius = 0.85 if tipo == "pedra" else 0.3
		c.height = 2.0
		cs.shape = c
		cs.position = Vector3(p.x, y + 0.4, p.y)
		_add(cs, "T", troncos)
	for i in 15000:
		var p := Vector2(rng.randf_range(-75, 112), rng.randf_range(-92, 132))
		if _y(p.x, p.y) > 1.7 and T.caminho(p).x > 2.6 and T.ruido(p.x, p.y, 3.0) > -0.15:
			listas["capim" if rng.randf() < 0.86 else "florzinha"].append(_pose(p.x, p.y, rng.randf_range(0.8, 1.6), 0.0))
	for n: String in listas:
		var miudo := n in ["capim", "florzinha"]
		_espalhar(n, listas[n], 68.0 if miudo else 130.0, not miudo, pai)
	print("ARVORES %d, CAPIM %d" % [postas.size(), listas["capim"].size()])


func _solido(nome: String, pos: Vector3, rot: float, esc: float, raio: float, alto: float) -> void:
	var c := _add(StaticBody3D.new(), nome) as StaticBody3D
	c.position = pos
	c.rotation.y = rot
	var mi := MeshInstance3D.new()
	mi.mesh = _malha(nome.rstrip("0123456789"))
	mi.scale = Vector3.ONE * esc
	_add(mi, "Malha", c)
	var cs := CollisionShape3D.new()
	var f := CylinderShape3D.new()
	f.radius = raio
	f.height = alto
	cs.shape = f
	cs.position.y = alto * 0.5
	_add(cs, "Forma", c)


func _construcoes() -> void:
	for a: Array in [[Vector3(-9, 3, 100), 2.7], [Vector3(9, 3, 99), -2.7], [Vector3(-11, 3, 111), 1.9]]:
		_solido("casa_concha", a[0], a[1], 1.0, 1.85, 3.5)
	for f: Array in [["FarolBaia", "baia", Vector3(-130, 9, 11), 1.0], ["FarolTerraco", "terraco", Vector3(95, 15, -18), 1.0],
			["FarolAgulhas", "agulhas", Vector3(5, 7, -149), 1.0], ["FarolGrande", "grande", Vector3(0, 12, 5), 1.7]]:
		var no := _add(Node3D.new(), f[0]) as Node3D
		no.set_script(load("res://scripts/farol.gd"))
		no.set("id", f[1])
		no.position = f[2]
		no.scale = Vector3.ONE * f[3]
		var c := _add(StaticBody3D.new(), "Corpo", no)
		var cs := CollisionShape3D.new()
		var cil := CylinderShape3D.new()
		cil.radius = 2.2
		cil.height = 8.0
		cs.shape = cil
		cs.position.y = 4.0
		_add(cs, "Forma", c)


func _jangada(pos: Vector3, curso := Vector3.ZERO, periodo := 5.0) -> void:
	var j := _add(AnimatableBody3D.new(), "Jangada") as AnimatableBody3D
	j.set_script(load("res://scripts/jangada.gd"))
	j.set("curso", curso)
	j.set("periodo", periodo)
	j.position = pos
	var mi := MeshInstance3D.new()
	mi.mesh = _malha("jangada")
	_add(mi, "Malha", j)
	var cs := CollisionShape3D.new()
	var b := BoxShape3D.new()
	b.size = Vector3(3.0, 0.4, 4.1)
	cs.shape = b
	cs.position.y = -0.18
	_add(cs, "Forma", j)


func _flor(pos: Vector3, destino: Vector3, tempo: float) -> void:
	var a := _add(Area3D.new(), "Flor") as Area3D
	a.set_script(load("res://scripts/flor.gd"))
	a.set("destino", destino)
	a.set("tempo", tempo)
	a.position = pos
	var mi := MeshInstance3D.new()
	mi.mesh = _malha("flor_sopro")
	_add(mi, "Vista", a)
	var cs := CollisionShape3D.new()
	var s := CylinderShape3D.new()
	s.radius = 0.65
	s.height = 1.0
	cs.shape = s
	cs.position.y = 0.5
	_add(cs, "Forma", a)


func _baia() -> void:
	_jangada(Vector3(-75.5, 9.3, 14))
	_jangada(Vector3(-80.5, 9.9, 14), Vector3(-6, 0, 0), 6.0)
	_jangada(Vector3(-91.5, 10.4, 14))
	_flor(Vector3(-92.0, 10.42, 14), Vector3(-104.5, 11.7, 14), 1.5)
	_jangada(Vector3(-104.5, 11.4, 14))
	_jangada(Vector3(-109.0, 10.2, 14), Vector3(0, 1.8, 0), 5.0)
	_jangada(Vector3(-113.8, 10.4, 14))
	for i in 7:
		var t := (i + 1) / 8.0
		sementes.append(Vector3(lerpf(-92, -104.5, t), lerpf(10.9, 12.2, t) + 21.0 * 1.5 * 1.5 * 0.5 * t * (1 - t), 14))
	for x: float in [-75.5, -83.5, -108.9, -113.8]:
		sementes.append(Vector3(x, 12.6 if x < -100 else 11.3, 14))


func _terraco() -> void:
	var pz := _add(Node3D.new(), "Puzzle") as Node3D
	pz.set_script(load("res://scripts/puzzle_sinos.gd"))
	pz.position = Vector3(84, 15, -14)
	var g := _add(Node3D.new(), "Sinos")
	for i in 4:
		var s := _add(Node3D.new(), "Sino%d" % i, g) as Node3D
		s.set_script(load("res://scripts/sino.gd"))
		s.set("indice", i)
		s.position = Vector3(77.5 + i * 4.2, 15, -15 + absf(i - 1.5) * 1.3)
		for x: float in [-0.75, 0.75]:
			var c := StaticBody3D.new()
			c.position.x = x
			_add(c, "Poste", s)
			var cs := CollisionShape3D.new()
			var cil := CylinderShape3D.new()
			cil.radius = 0.16
			cil.height = 2.2
			cs.shape = cil
			cs.position.y = 1.1
			_add(cs, "Forma", c)
	var a := _add(Area3D.new(), "Escuta") as Area3D
	a.position = Vector3(82, 16, -5)
	var cs := CollisionShape3D.new()
	var b := BoxShape3D.new()
	b.size = Vector3(12, 4, 6)
	cs.shape = b
	_add(cs, "Forma", a)


func _sementes() -> void:
	for c: Array in T.CAMINHOS:
		for i in c.size() - 1:
			var a := Vector2(c[i].x, c[i].z)
			var b := Vector2(c[i + 1].x, c[i + 1].z)
			for k in 4:
				var p := a.lerp(b, (k + 0.8) / 4.6)
				if p.distance_to(Vector2(0, 10)) > 9.0:
					sementes.append(Vector3(p.x, _y(p.x, p.y) + 0.75, p.y))
	for l in T.LARGOS:
		if l.z < 5.0:
			for i in 3:
				var q := Vector2(l.x, l.y) + Vector2.from_angle(i * TAU / 3) * 1.8
				sementes.append(Vector3(q.x, l.w + 0.75, q.y))
	var tentativas := 0
	var alvo := sementes.size() + 36
	while sementes.size() < alvo and tentativas < 4000:
		tentativas += 1
		var p := Vector2(rng.randf_range(-70, 105), rng.randf_range(-88, 128))
		var y := _y(p.x, p.y)
		if y < 1.5 or not T.livre(p, 9.0) or absf(_y(p.x + 1, p.y) - _y(p.x - 1, p.y)) > 0.9 or absf(_y(p.x, p.y + 1) - _y(p.x, p.y - 1)) > 0.9:
			continue
		var perto := false
		for s in sementes:
			if Vector2(s.x, s.z).distance_to(p) < 11.0:
				perto = true
				break
		if not perto:
			sementes.append(Vector3(p.x, y + 0.75, p.y))
	var mi := MultiMeshInstance3D.new()
	mi.set_script(load("res://scripts/sementes.gd"))
	mi.set("posicoes", sementes)
	var m := _malha("semente")
	var mat: StandardMaterial3D = tinta.duplicate()
	mat.emission_enabled = true
	mat.emission = Color("ffb52e")
	mat.emission_energy_multiplier = 0.25
	m.surface_set_material(0, mat)
	mi.set("malha", m)
	_add(mi, "Sementes")


func _resmungos() -> void:
	for p: Vector2 in [Vector2(14, 66), Vector2(-3, 48), Vector2(-20, 24), Vector2(-46, 19), Vector2(30, 16), Vector2(58, 6), Vector2(64, -3), Vector2(8, -22), Vector2(8, -46), Vector2(3, -62), Vector2(30, 60), Vector2(-30, 60)]:
		var r := _add(CharacterBody3D.new(), "Resmungo") as CharacterBody3D
		r.set_script(load("res://scripts/resmungo.gd"))
		r.position = Vector3(p.x, _y(p.x, p.y) + 0.3, p.y)
		var cs := CollisionShape3D.new()
		var s := SphereShape3D.new()
		s.radius = 0.42
		cs.shape = s
		cs.position.y = 0.42
		_add(cs, "Forma", r)


func _atores() -> void:
	var b := _add(Node3D.new(), "DonaBrisa") as Node3D
	b.position = Vector3(4.5, 3, 104)
	b.rotation.y = PI * 0.85
	var h := _add(CharacterBody3D.new(), "Heroi") as CharacterBody3D
	h.set_script(load("res://scripts/heroi.gd"))
	h.position = Vector3(0, 3.1, 114)
	h.collision_layer = 2
	h.collision_mask = 1
	var cs := CollisionShape3D.new()
	var c := CapsuleShape3D.new()
	c.radius = 0.28
	c.height = 1.25
	cs.shape = c
	cs.position.y = 0.63
	_add(cs, "Forma", h)
	for a: Area3D in raiz.find_children("*", "Area3D", true, false):
		a.collision_mask = 2
	var l := _add(Node3D.new(), "Lumi")
	l.set_script(load("res://scripts/lumi.gd"))
	var cam := _add(Camera3D.new(), "Camera") as Camera3D
	cam.set_script(load("res://scripts/camera.gd"))
	cam.fov = 50.0
	cam.far = 420.0
	cam.current = true
	cam.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	l.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	var hud := _add(CanvasLayer.new(), "Hud")
	hud.set_script(load("res://scripts/hud.gd"))
