extends Node3D
## Praia de teste do estilo: chão, mar, erva, árvores e céu. Serve para acertar o visual antes do mapa a sério.

const LADO := 220
const PASSO := 1.0
@export var ervas := 90000
@export var semente := 7

var _r := FastNoiseLite.new()
var _d := FastNoiseLite.new()
var _acaso := RandomNumberGenerator.new()

static func _mat(nome: String, p := {}) -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = load("res://arte/shaders/%s.gdshader" % nome)
	for k: String in p: m.set_shader_parameter(k, p[k])
	return m

## Altura do chão. O mar fica a sul (+z), as colinas e o paredão a norte.
func altura(x: float, z: float) -> float:
	var costa := 18.0 + 14.0 * sin(x * 0.028) + _r.get_noise_2d(x, 0.0) * 9.0
	var d := costa - z # metros para dentro de terra
	var y := -7.0 + 7.35 * smoothstep(-46.0, 0.0, d) + 1.9 * smoothstep(0.0, 24.0, d)
	y += smoothstep(14.0, 70.0, d) * (3.2 + 4.2 * _r.get_noise_2d(x * 1.2, z * 1.2))
	var mesa := smoothstep(0.02, 0.13, _d.get_noise_2d(x, z)) * smoothstep(34.0, 60.0, d)
	y += mesa * (9.0 + 1.5 * _r.get_noise_2d(x * 4.0, z * 4.0))
	var ponta := smoothstep(0.0, 1.0, 1.0 - Vector2(x - 58.0, (z - 24.0) * 1.1).length() / 25.0)
	y += smoothstep(0.22, 0.48, ponta) * 14.0
	return y

func normal(x: float, z: float) -> Vector3:
	return Vector3(altura(x - 0.6, z) - altura(x + 0.6, z), 1.2, altura(x, z - 0.6) - altura(x, z + 0.6)).normalized()

func _ready() -> void:
	_acaso.seed = semente
	_r.seed = semente; _r.frequency = 0.018
	_d.seed = semente + 3; _d.frequency = 0.012
	_luz(); _chao(); _mar(); _montanhas(); _erva(); _arvores(); _pedras()

func _luz() -> void:
	var sol := DirectionalLight3D.new()
	sol.rotation_degrees = Vector3(-38, 142, 0); sol.light_color = Color(1.0, 0.94, 0.80); sol.light_energy = 1.25
	sol.shadow_enabled = true; sol.directional_shadow_max_distance = 110.0; sol.shadow_blur = 1.4
	add_child(sol)
	var e := Environment.new(); var ceu := Sky.new()
	ceu.sky_material = _mat("ceu"); ceu.radiance_size = Sky.RADIANCE_SIZE_128
	e.background_mode = Environment.BG_SKY; e.sky = ceu
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e.ambient_light_color = Color(0.60, 0.70, 0.90); e.ambient_light_energy = 0.68
	e.tonemap_mode = Environment.TONE_MAPPER_LINEAR
	e.fog_enabled = true; e.fog_mode = Environment.FOG_MODE_DEPTH; e.fog_light_color = Color(0.68, 0.86, 0.95)
	e.fog_depth_begin = 45.0; e.fog_depth_end = 520.0; e.fog_depth_curve = 0.9; e.fog_density = 0.85; e.fog_sky_affect = 0.0
	e.glow_enabled = true; e.glow_intensity = 0.35; e.glow_bloom = 0.04; e.glow_hdr_threshold = 1.0
	var w := WorldEnvironment.new(); w.environment = e; add_child(w)

func _chao() -> void:
	var n := int(LADO / PASSO) + 1; var v := PackedVector3Array(); var ns := PackedVector3Array(); var ix := PackedInt32Array()
	for j in n:
		for i in n:
			var x := i * PASSO - LADO * 0.5; var z := j * PASSO - LADO * 0.62
			v.append(Vector3(x, altura(x, z), z)); ns.append(normal(x, z))
	for j in n - 1:
		for i in n - 1:
			var a := j * n + i
			ix.append_array([a, a + 1, a + n, a + 1, a + n + 1, a + n])
	var ar := []; ar.resize(Mesh.ARRAY_MAX); ar[Mesh.ARRAY_VERTEX] = v; ar[Mesh.ARRAY_NORMAL] = ns; ar[Mesh.ARRAY_INDEX] = ix
	var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, ar)
	var o := MeshInstance3D.new(); o.name = "Chao"; o.mesh = m; o.material_override = _mat("chao"); add_child(o); o.create_trimesh_collision()

func _relevo() -> ImageTexture:
	var n := 256; var im := Image.create(n, n, false, Image.FORMAT_RH)
	for j in n:
		for i in n: im.set_pixel(i, j, Color(altura(((i + 0.5) / n - 0.5) * LADO, ((j + 0.5) / n - 0.5) * LADO), 0, 0))
	return ImageTexture.create_from_image(im)

func _mar() -> void:
	var p := PlaneMesh.new(); p.size = Vector2(1600, 1600); p.subdivide_width = 200; p.subdivide_depth = 200
	var o := MeshInstance3D.new(); o.name = "Mar"; o.mesh = p; o.material_override = _mat("mar", {"relevo": _relevo(), "lado": float(LADO)}); o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(o)

func _montanhas() -> void:
	var m := _mat("chao")
	for q: Array in [[-150, -230, 120, 74], [30, -300, 170, 120], [190, -210, 110, 62], [-330, -60, 90, 40], [330, 120, 70, 34]]:
		var s := SurfaceTool.new(); s.begin(Mesh.PRIMITIVE_TRIANGLES)
		var na := 96; var nr := 34
		for r in nr + 1:
			for a in na:
				var k := float(r) / nr; var an := TAU * a / na; var dx := cos(an); var dz := sin(an)
				var f := 1.0 + 0.55 * _r.get_noise_3d(dx * 60 + q[0], dz * 60, k * 30.0)
				var y: float = q[3] * (1.0 - smoothstep(0.10, 1.0, k + 0.16 * _r.get_noise_3d(dx * 70 * k, dz * 70 * k, q[0]))) * (0.80 + 0.75 * absf(_d.get_noise_3d(dx * 150 * k + q[0], dz * 150 * k, q[1]))) - k * 6.0
				s.set_smooth_group(0); s.add_vertex(Vector3(q[0] + dx * q[2] * k * f, y, q[1] + dz * q[2] * k * f))
		for r in nr:
			for a in na:
				var i := r * na + a; var j := r * na + (a + 1) % na
				for t: int in [i, j, i + na, j, j + na, i + na]: s.add_index(t)
		s.generate_normals()
		var o := MeshInstance3D.new(); o.mesh = s.commit(); o.material_override = m; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(o)

func _erva() -> void:
	var s := SurfaceTool.new(); s.begin(Mesh.PRIMITIVE_TRIANGLES)
	for f in 3:
		var g := Basis(Vector3.UP, f * 2.1); var o := g * Vector3(0.0, 0.0, 0.09)
		for t: Array in [[-.032, 0, 1], [.032, 0, 1], [-.024, .24, .5], [.032, 0, 1], [.024, .24, .5], [-.024, .24, .5], [-.024, .24, .5], [.024, .24, .5], [.02, .5, 0]]:
			s.set_normal(Vector3.UP); s.set_uv(Vector2(0.5, t[2])); s.add_vertex(o + g * Vector3(t[0], t[1], t[1] * t[1] * 0.5))
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = s.commit()
	var l: Array[Transform3D] = []
	for i in ervas:
		var x := _acaso.randf_range(-70, 70); var z := _acaso.randf_range(-85, 30); var y := altura(x, z)
		if y < 1.75 or normal(x, z).y < 0.80: continue
		var k := _acaso.randf_range(0.75, 1.35) * smoothstep(1.7, 2.6, y + 0.35)
		l.append(Transform3D(Basis(Vector3.UP, _acaso.randf() * TAU).scaled(Vector3(k, k, k)), Vector3(x, y - 0.02, z)))
	mm.instance_count = l.size()
	for i in l.size(): mm.set_instance_transform(i, l[i])
	var o := MultiMeshInstance3D.new(); o.name = "Erva"; o.multimesh = mm; o.material_override = _mat("erva"); o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(o)

func _tubo(s: SurfaceTool, pts: PackedVector3Array, r0: float, r1: float, cor: Color) -> void:
	var L := 9
	for i in pts.size() - 1:
		for a in L:
			for q: Array in [[i, a], [i + 1, a], [i, a + 1], [i, a + 1], [i + 1, a], [i + 1, a + 1]]:
				var an: float = TAU * q[1] / L; var d := Vector3(cos(an), 0, sin(an)); var k: float = float(q[0]) / (pts.size() - 1)
				s.set_normal(d); s.set_color(cor); s.set_uv(Vector2(q[1], q[0])); s.add_vertex(pts[q[0]] + d * lerpf(r0, r1, k))

func _arvore() -> ArrayMesh:
	var t := SurfaceTool.new(); t.begin(Mesh.PRIMITIVE_TRIANGLES)
	var topo := Vector3(_acaso.randf_range(-.5, .5), 3.6, _acaso.randf_range(-.5, .5)); var p := PackedVector3Array()
	for i in 7: var k := i / 6.0; p.append(topo * k + Vector3(sin(k * 3.0) * 0.25, 0, 0))
	_tubo(t, p, 0.30, 0.14, Color(0.46, 0.33, 0.24))
	var m := t.commit(); m.surface_set_material(0, _mat("casca"))
	var f := SurfaceTool.new(); f.begin(Mesh.PRIMITIVE_TRIANGLES)
	for b in 7:
		var c := topo + Vector3(_acaso.randf_range(-1.5, 1.5), _acaso.randf_range(-.2, 1.7), _acaso.randf_range(-1.5, 1.5)); var raio := _acaso.randf_range(0.85, 1.35)
		for i in 260:
			var d := Vector3(_acaso.randfn(), _acaso.randfn(), _acaso.randfn()).normalized(); var pos := c + d * raio * _acaso.randf_range(.8, 1.0)
			var u := d.cross(Vector3(_acaso.randfn(), _acaso.randfn(), _acaso.randfn())).normalized(); var w := d.cross(u); var tam := _acaso.randf_range(.20, .33)
			var no := (d * 0.55 + (pos - topo - Vector3(0, .5, 0)).normalized()).normalized(); var cor := Color(clampf((pos.y - topo.y + 1.2) / 3.6, 0, 1), _acaso.randf(), 0)
			for q: Vector2 in [Vector2(0, 0), Vector2(1, 0), Vector2(0, 1), Vector2(1, 0), Vector2(1, 1), Vector2(0, 1)]:
				f.set_normal(no); f.set_color(cor); f.set_uv(q); f.add_vertex(pos + (u * (q.x * 2 - 1) + w * (q.y * 2 - 1)) * tam + d * 0.1)
	f.commit(m); m.surface_set_material(1, _mat("folhas")); return m

func _palmeira() -> ArrayMesh:
	var t := SurfaceTool.new(); t.begin(Mesh.PRIMITIVE_TRIANGLES)
	var p := PackedVector3Array(); for i in 11: var k := i / 10.0; p.append(Vector3(k * k * 2.0, k * 6.2, 0))
	_tubo(t, p, 0.24, 0.13, Color(0.63, 0.50, 0.36)); var c := p[10]
	var m := t.commit()
	m.surface_set_material(0, _mat("casca", {"cor": Color(.66, .53, .38), "risco": Vector2(.4, 2.6)}))
	var f := SurfaceTool.new()
	f.begin(Mesh.PRIMITIVE_TRIANGLES)
	for k in 13:
		var an := TAU * k / 13.0 + _acaso.randf() * .3
		var d := Vector3(cos(an), 0, sin(an))
		var lado := Vector3(-d.z, 0, d.x)
		var sob := _acaso.randf_range(.4, 1.5)
		var comp := _acaso.randf_range(2.7, 3.5)
		var tom := Color(_acaso.randf(), 0, 0)
		var ponto := func(a: float, s: float) -> Array:
			var q := c + d * comp * a + Vector3.UP * (sob * a * 2.0 - 3.3 * a * a)
			return [q + lado * s * .72 + Vector3.DOWN * .26 * absf(s), (Vector3.UP + lado * s * .45 + d * a * .4).normalized(), Vector2(a, s)]
		for i in 10:
			var a := i / 10.0
			var b := (i + 1) / 10.0
			for s: float in [-1.0, 0.0]:
				for q: Array in [ponto.call(a, s), ponto.call(b, s), ponto.call(a, s + 1), ponto.call(a, s + 1), ponto.call(b, s), ponto.call(b, s + 1)]:
					f.set_normal(q[1]); f.set_uv(q[2]); f.set_color(tom); f.add_vertex(q[0])
	f.commit(m)
	m.surface_set_material(1, _mat("palma"))
	return m

func _espalha(m: ArrayMesh, quantos: int, ok: Callable, esc: Vector2, solido := 0.0) -> void: # solido: raio do tronco; negativo = a propria forma
	var feitos := 0
	for i in 900:
		if feitos >= quantos: return
		var x := _acaso.randf_range(-85, 85); var z := _acaso.randf_range(-95, 45); var y := altura(x, z)
		if not ok.call(x, y, z): continue
		var o := MeshInstance3D.new(); o.mesh = m; o.position = Vector3(x, y - .1, z); o.rotation.y = _acaso.randf() * TAU; o.scale = Vector3.ONE * _acaso.randf_range(esc.x, esc.y); add_child(o); feitos += 1
		if solido < 0.0: o.create_convex_collision(true, true)
		elif solido > 0.0:
			var c := CylinderShape3D.new(); c.radius = solido; c.height = 5.0; var f := CollisionShape3D.new(); f.shape = c; f.position.y = 2.5; var b := StaticBody3D.new(); b.add_child(f); o.add_child(b)

func _arvores() -> void:
	for i in 4: _espalha(_arvore(), 9, func(x, y, z): return y > 2.9 and normal(x, z).y > .9 and Vector2(x + 6, z - 2).length() > 17, Vector2(.9, 1.7), .32)
	for i in 3: _espalha(_palmeira(), 5, func(x, y, z): return y > 1.0 and y < 2.2 and normal(x, z).y > .9 and absf(x + 3) > 6, Vector2(.85, 1.2), .22)

func _pedras() -> void:
	for i in 5:
		var s := SphereMesh.new(); s.radial_segments = 20; s.rings = 12; var st := SurfaceTool.new(); st.create_from(s, 0); var ar := st.commit().surface_get_arrays(0)
		var v: PackedVector3Array = ar[Mesh.ARRAY_VERTEX]
		for k in v.size(): var p := v[k] * 2.0; v[k] = p * (1.0 + .5 * _d.get_noise_3d(p.x * 45 + i * 90, p.y * 45, p.z * 45)) * Vector3(1.0, .75, 1.15)
		ar[Mesh.ARRAY_VERTEX] = v; ar[Mesh.ARRAY_TANGENT] = null; var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, ar)
		st = SurfaceTool.new(); st.create_from(m, 0); st.generate_normals(); m = st.commit(); m.surface_set_material(0, _mat("chao", {"erva": Color(.5, .52, .34), "areia": Color(.62, .57, .5)}))
		_espalha(m, 7, func(_x, y, _z): return y > -1.2 and y < 6.0, Vector2(.35, 1.7), -1.0)
