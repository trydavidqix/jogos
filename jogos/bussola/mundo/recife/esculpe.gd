extends RefCounted
## Alisa e esculpe uma malha de faces grandes: junta os pontos, divide as arestas, amacia e lasca a pedra.
## Corre uma vez (ferramenta testes/assar_recife.gd) e o resultado fica gravado em formas/*.res.


## o: aresta (m), voltas (de amaciar), lasca (m), grao (m), musgo (0 a 1), prende (borda aberta fica no sitio)
static func esculpe(origem: Mesh, o: Dictionary) -> ArrayMesh:
	var v := PackedVector3Array(); var cor: Array[Color] = []; var peso := PackedFloat32Array(); var f := PackedInt32Array(); var mapa := {}; var tipos := PackedFloat32Array()
	for s in origem.get_surface_count():
		var a := origem.surface_get_arrays(s); var vs: PackedVector3Array = a[Mesh.ARRAY_VERTEX]; var cs: PackedColorArray = a[Mesh.ARRAY_COLOR]; var ix := PackedInt32Array(); if a[Mesh.ARRAY_INDEX] != null: ix = a[Mesh.ARRAY_INDEX]
		if ix.is_empty(): ix.resize(vs.size()); for i in ix.size(): ix[i] = i
		var de := PackedInt32Array(); de.resize(vs.size())
		for i in vs.size():
			var ch := Vector3i((vs[i] * 500.0).round()); var c := cs[i] if not cs.is_empty() else Color.WHITE
			if not mapa.has(ch): mapa[ch] = v.size(); v.append(vs[i]); cor.append(Color(0, 0, 0, 0)); peso.append(0.0); tipos.append(c.a)
			var q: int = mapa[ch]; de[i] = q; cor[q] += c; peso[q] += 1.0
		for t in range(0, ix.size(), 3):
			var x := de[ix[t]]; var y := de[ix[t + 1]]; var z := de[ix[t + 2]]
			if x != y and y != z and x != z: f.append(x); f.append(y); f.append(z)
	for i in v.size(): var c := cor[i] / peso[i]; c.a = tipos[i]; cor[i] = c
	var lim: float = o.aresta * 1.35
	for passo in 6:
		var meio := {}; var novo := PackedInt32Array(); var mudou := false
		for t in range(0, f.size(), 3):
			var p := [f[t], f[t + 1], f[t + 2]]; var m := [-1, -1, -1]; var k := 0
			for e in 3:
				var a: int = p[e]; var b: int = p[(e + 1) % 3]
				if v[a].distance_to(v[b]) <= lim: continue
				var ch := Vector2i(mini(a, b), maxi(a, b))
				if not meio.has(ch): meio[ch] = v.size(); v.append((v[a] + v[b]) * .5); var c := (cor[a] + cor[b]) * .5; c.a = tipos[a]; cor.append(c); tipos.append(tipos[a])
				m[e] = meio[ch]; k += 1
			if k == 0: novo.append_array(PackedInt32Array(p)); continue
			mudou = true
			if k == 3: novo.append_array(PackedInt32Array([p[0], m[0], m[2], m[0], p[1], m[1], m[2], m[1], p[2], m[0], m[1], m[2]]))
			elif k == 1:
				for e in 3: if m[e] >= 0: novo.append_array(PackedInt32Array([p[e], m[e], p[(e + 2) % 3], m[e], p[(e + 1) % 3], p[(e + 2) % 3]]))
			else:
				for e in 3:
					if m[e] < 0: var a: int = p[e]; var b: int = p[(e + 1) % 3]; var c: int = p[(e + 2) % 3]; var mb: int = m[(e + 1) % 3]; var mc: int = m[(e + 2) % 3]; novo.append_array(PackedInt32Array([a, b, mb, a, mb, mc, mc, mb, c]))
		f = novo
		if not mudou: break
	# vizinhos, com as bordas abertas marcadas
	var conta := {}
	for t in range(0, f.size(), 3):
		for e in 3: var a := f[t + e]; var b := f[t + (e + 1) % 3]; var ch := Vector2i(mini(a, b), maxi(a, b)); conta[ch] = conta.get(ch, 0) + 1
	var presa := PackedByteArray(); presa.resize(v.size())
	for ch: Vector2i in conta: if conta[ch] == 1: presa[ch.x] = 1; presa[ch.y] = 1
	for volta in int(o.voltas) * 2:
		var soma := PackedVector3Array(); soma.resize(v.size()); var n := PackedFloat32Array(); n.resize(v.size())
		for ch: Vector2i in conta: soma[ch.x] += v[ch.y]; soma[ch.y] += v[ch.x]; n[ch.x] += 1.0; n[ch.y] += 1.0
		for i in v.size(): if n[i] > 0.0 and not (presa[i] and o.get("prende", true)): v[i] = v[i].lerp(soma[i] / n[i], .55 if volta % 2 == 0 else -.5)
	var nn := _normais(v, f)
	if float(o.lasca) > 0.0:
		var pedra := FastNoiseLite.new(); pedra.seed = 41; pedra.noise_type = FastNoiseLite.TYPE_CELLULAR; pedra.cellular_return_type = FastNoiseLite.RETURN_DISTANCE; pedra.frequency = float(o.get("bloco", .42)); pedra.fractal_type = FastNoiseLite.FRACTAL_NONE; pedra.domain_warp_enabled = true; pedra.domain_warp_amplitude = 1.1; pedra.domain_warp_frequency = .3
		var fino := FastNoiseLite.new(); fino.seed = 7; fino.frequency = 1.1; fino.fractal_octaves = 3
		var limo := FastNoiseLite.new(); limo.seed = 19; limo.frequency = .22; limo.fractal_octaves = 3; var verde := Color("5d7a3f").srgb_to_linear(); var rosa := Color("8a5f74").srgb_to_linear()
		for i in v.size():
			var q := v[i] * Vector3(1, 1.5, 1); var h := clampf(pedra.get_noise_3dv(q) * .5 + .5, 0.0, 1.0); var g := fino.get_noise_3dv(v[i])
			if not presa[i]: v[i] -= nn[i] * (float(o.lasca) * (.62 - h) * 1.6 - float(o.grao) * g)
			var l := limo.get_noise_3dv(v[i]); var c := cor[i] * (.8 + .34 * h); var k := smoothstep(.35, .9, nn[i].y) * smoothstep(-.12, .3, l) * float(o.musgo); c = c.lerp(verde * (.85 + .5 * l), k * .85); c = c.lerp(rosa, smoothstep(.22, .5, -l) * float(o.musgo) * .5); c.a = tipos[i]; cor[i] = c
		nn = _normais(v, f)
	var a := []; a.resize(Mesh.ARRAY_MAX); var cc := PackedColorArray(cor); var uv := PackedVector2Array(); uv.resize(v.size())
	a[Mesh.ARRAY_VERTEX] = v; a[Mesh.ARRAY_NORMAL] = nn; a[Mesh.ARRAY_COLOR] = cc; a[Mesh.ARRAY_TEX_UV] = uv; a[Mesh.ARRAY_INDEX] = f
	var r := ArrayMesh.new(); r.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); return r


static func _normais(v: PackedVector3Array, f: PackedInt32Array) -> PackedVector3Array:
	var n := PackedVector3Array(); n.resize(v.size())
	for t in range(0, f.size(), 3): var k := (v[f[t + 2]] - v[f[t]]).cross(v[f[t + 1]] - v[f[t]]); n[f[t]] += k; n[f[t + 1]] += k; n[f[t + 2]] += k
	for i in n.size(): n[i] = n[i].normalized()
	return n
