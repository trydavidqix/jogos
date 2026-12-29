class_name ForjaMestre
extends Node3D
## Interior da ferraria da cidade: porta a +Z, fornalha ao fundo, e um caminho de caixotes e vigas ate a janela alta.
const Objetos := preload("res://mundo/kit/objetos.gd")
const Ferros := preload("ferros_cidade.gd")
const L := 5.0          ## meia largura
const F := 4.2          ## meio fundo
const H := 4.7          ## altura das paredes
const CUME := 6.7
const VIGA_Y := 3.2     ## topo das vigas onde o mico anda
const JANELA := Vector3(-2.0, 3.95, 4.2)
const CAIXOTES := [[Vector3(4.05, .42, 2.35), Vector3(1.25, .84, 1.2)], [Vector3(4.1, .8, 1.15), Vector3(1.15, 1.6, 1.1)], [Vector3(4.15, 1.2, .05), Vector3(1.05, 2.4, 1.05)]]
const MARCAS := {"entrada": Vector3(1.3, .02, 2.9), "saida": Vector3(1.3, .02, 3.55), "mestre": Vector3(.35, .02, -.9), "aprendiz": Vector3(2.7, .02, -1.75), "menino": Vector3(.75, .02, 1.05), "mico": Vector3(1.5, .02, 1.35),
	"caixote0": Vector3(4.05, .84, 2.35), "caixote1": Vector3(4.1, 1.6, 1.15), "caixote2": Vector3(4.15, 2.4, .05), "viga0": Vector3(3.2, VIGA_Y, -.55), "viga1": Vector3(-2.0, VIGA_Y, -.55), "espreita": Vector3(-2.0, VIGA_Y, 3.45)}
const PEDRA := ["9a8577", "a8937f", "8a7568", "b29c86", "7d6b61"]
const TABUA := ["7a4a2c", "865233", "6e4128", "925c39"]
var o: Object = Ferros.new()
var _corpo := StaticBody3D.new()


func _ready() -> void:
	_corpo.collision_layer = 1; _corpo.collision_mask = 0; add_child(_corpo)
	_casa(); _vigas(); _oficio(); _luzes()
	for k: String in MARCAS: var m := Marker3D.new(); m.name = k; m.position = MARCAS[k]; add_child(m)


func _bloco(p: Vector3, t: Vector3) -> void:
	var c := CollisionShape3D.new(); var b := BoxShape3D.new(); b.size = t; c.shape = b; c.position = p; _corpo.add_child(c)


## Parede de reboco entre dois pontos do chao, com vaos [x0, x1, y0, y1] medidos ao longo dela
func _parede(p: Vector3, giro: float, larg: float, vaos: Array) -> void:
	o.local(p, giro); var xs := [-larg * .5, larg * .5]; var ys := [0.0, H]
	for v: Array in vaos: xs.append_array([v[0], v[1]]); ys.append_array([v[2], v[3]])
	xs.sort(); ys.sort(); var base := Transform3D(Basis(Vector3.UP, giro), p)
	for i in xs.size() - 1:
		for j in ys.size() - 1:
			var a := Vector2(xs[i], ys[j]); var b := Vector2(xs[i + 1], ys[j + 1]); var m := (a + b) * .5
			if b.x - a.x < .01 or b.y - a.y < .01: continue
			if vaos.any(func(v: Array) -> bool: return m.x > v[0] and m.x < v[1] and m.y > v[2] and m.y < v[3]): continue
			o.camada = 0; o.caixa(Vector3(m.x, m.y, -.15), Vector3(b.x - a.x, b.y - a.y, .3), "efd2a4"); o.camada = -1
			var c := CollisionShape3D.new(); var f := BoxShape3D.new(); f.size = Vector3(b.x - a.x, b.y - a.y, .3); c.shape = f; c.transform = base * Transform3D(Basis.IDENTITY, Vector3(m.x, m.y, -.15)); _corpo.add_child(c)
	var x := -larg * .5
	while x < larg * .5 - .05:  # barra de pedra e esteios
		var w := minf(o.rng.randf_range(.42, .78), larg * .5 - x); var livre := not vaos.any(func(v: Array) -> bool: return v[2] < .3 and x + w > v[0] and x < v[1])
		o.camada = 8
		if livre: for k in 3: o.caixa(Vector3(x + w * .5, .13 + k * .27, .03 + .012 * sin(x * 9 + k)), Vector3(w - .02, .255, .1), o.sorte(PEDRA), .022)
		x += w; o.camada = -1
	for u in 5:
		var q := lerpf(-larg * .5 + .12, larg * .5 - .12, u / 4.0)
		if not vaos.any(func(v: Array) -> bool: return q + .12 > v[0] and q - .12 < v[1]): o.caixa(Vector3(q, H * .5 + .4, .06), Vector3(.2, H - .8, .16), o.ESC, .02)
	if vaos.is_empty(): o.caixa(Vector3(0, .87, .07), Vector3(larg, .08, .12), o.P, .01)
	o.caixa(Vector3(0, H - .1, .07), Vector3(larg, .22, .2), o.ESC, .02); o.volta()


## Fecha o vão entre o contrapiso e a base das paredes, por onde o céu aparecia nas juntas das lajes.
func _soleira() -> void:
	for s: float in [-1.0, 1.0]:
		o.caixa(Vector3(0, -.09, s * (F + .15)), Vector3(L * 2 + .56, .22, .26), "4a3a34")
		o.caixa(Vector3(s * (L + .15), -.09, 0), Vector3(.26, .22, F * 2 + .56), "4a3a34")


func _casa() -> void:
	o.camada = 8
	for i in 13:  # lajes
		var x := -L
		while x < L - .02:
			var w := minf(o.rng.randf_range(.55, 1.05), L - x); o.caixa(Vector3(x + w * .5, -.06, -F + (i + .5) * F * 2 / 13), Vector3(w - .02, .12, F * 2 / 13 - .02), o.sorte(PEDRA), .016); x += w
	o.camada = -1; o.caixa(Vector3(0, -.14, 0), Vector3(L * 2, .1, F * 2), "4a3a34"); _soleira(); _bloco(Vector3(0, -.25, 0), Vector3(L * 2 + 1, .5, F * 2 + 1))
	# frente: porta e duas janelas, a de baixo para a rua e a alta por onde o mico espreita
	_parede(Vector3(0, 0, F), PI, L * 2, [[-2.15, -.45, 0.0, 2.45], [2.35, 3.65, 1.1, 2.3], [1.45, 2.55, 3.4, 4.5]])
	_parede(Vector3(0, 0, -F), 0.0, L * 2, []); _parede(Vector3(-L, 0, 0), PI * .5, F * 2, []); _parede(Vector3(L, 0, 0), -PI * .5, F * 2, [])
	for s: float in [-1.0, 1.0]:  # empenas e telhado de duas aguas, cume ao longo de Z
		o.camada = 0; o.dupla([Vector3(-L, H, s * (F + .1)), Vector3(L, H, s * (F + .1)), Vector3(0, CUME, s * (F + .1))], "e6c698"); o.camada = -1
		for i in 9: var u := (i + .5) / 9.0; var a := Vector3(s * L * u, lerpf(CUME, H, u), 0); o.local(a, Basis(Vector3.BACK, -s * atan2(CUME - H, L))); o.caixa(Vector3.ZERO, Vector3(L / 8.6 * 1.08, .07, F * 2 + .3), o.sorte(TABUA), .01); o.volta()
		for z: float in [-3.4, -1.7, 0.0, 1.7, 3.4]: o.viga(Vector3(0, CUME - .16, z), Vector3(s * L, H - .16, z), .17, o.ESC, .2, .015)
	o.caixa(Vector3(0, CUME - .2, 0), Vector3(.24, .26, F * 2), o.P, .02); _bloco(Vector3(0, CUME + .3, 0), Vector3(L * 2, .4, F * 2))
	# porta aberta para dentro, aro e parapeitos
	for x: float in [.37, 2.23]: o.caixa(Vector3(x, 1.24, F - .05), Vector3(.16, 2.48, .42), o.ESC, .02)
	o.caixa(Vector3(1.3, 2.54, F - .05), Vector3(2.1, .2, .46), o.ESC, .02); o.local(Vector3(2.24, 0, F - .3), PI + .16)
	for k in 5: o.caixa(Vector3(-.17 - k * .33, 1.2, 0), Vector3(.32, 2.36, .07), o.sorte(TABUA), .012)
	for y: float in [.4, 1.95]: o.caixa(Vector3(-.8, y, .05), Vector3(1.6, .1, .03), o.FERRO, .008)
	o.volta()
	for v: Array in [[-3.0, 1.1, 2.3, 1.3], [-2.0, 3.4, 4.5, 1.1]]:
		o.caixa(Vector3(v[0], v[1] - .04, F - .16), Vector3(v[3] + .3, .1, .5), o.MEL, .015); o.caixa(Vector3(v[0], v[2] + .07, F - .1), Vector3(v[3] + .3, .15, .4), o.ESC, .015)
		for s: float in [-.5, .5]: o.caixa(Vector3(v[0] + s * (v[3] + .12), (v[1] + v[2]) * .5, F - .1), Vector3(.13, v[2] - v[1] + .1, .36), o.ESC, .015)
	o.caixa(Vector3(-3.0, 1.7, F + .1), Vector3(.05, 1.2, .06), o.P); o.caixa(Vector3(-3.0, 1.75, F + .1), Vector3(1.3, .05, .06), o.P)
	_bloco(Vector3(1.3, 1.3, F + .1), Vector3(2.0, 2.6, .3)); _bloco(Vector3(-2.5, 2.6, F + .1), Vector3(3.0, 4.4, .3)); o.juntar(self, "Casa")


func _topo(a: Vector3, b: Vector3, larg: float) -> void:
	var c := (a + b) * .5; var d := b - a; var t := Vector3(absf(d.x) if absf(d.x) > .1 else larg, .3, absf(d.z) if absf(d.z) > .1 else larg)
	o.caixa(c - Vector3.UP * .17, Vector3(t.x, .26, t.z), o.P, .02); o.caixa(c - Vector3.UP * .02, Vector3(t.x - .03, .04, t.z - .03), "c48a55", .008); _bloco(c - Vector3.UP * .15, t)


func _vigas() -> void:
	_topo(Vector3(-L, VIGA_Y, -.55), Vector3(L, VIGA_Y, -.55), .46); _topo(Vector3(-2.0, VIGA_Y - .002, -.3), Vector3(-2.0, VIGA_Y - .002, F - .3), .5)
	_topo(Vector3(-L, VIGA_Y, 2.35), Vector3(L, VIGA_Y, 2.35), .26)
	for x: float in [-L + .3, L - .3]: for z: float in [-.55, 2.35]: var s := signf(x); o.viga(Vector3(x, 2.3, z), Vector3(x - s * .75, VIGA_Y - .28, z), .14, o.MEL, .14, .012)
	for x: float in [.9, -3.9]: o.caixa(Vector3(x, (VIGA_Y + CUME) * .5 - .3, -.55), Vector3(.16, CUME - VIGA_Y - .9, .16), o.ESC, .012)
	for i in 4: o.corrente(Vector3(-.4 + i * .42, VIGA_Y - .26, -.55), 4 + (i * 3) % 5, .07)
	for i in 3: o.argola(Vector3(2.0 + i * .5, VIGA_Y - .5, 2.35), .16 + .03 * i, .022, "b87a3c")
	# O topo das três pilhas coincide com os marcadores de salto do mico.
	for i in CAIXOTES.size():
		var c: Vector3 = CAIXOTES[i][0]
		var total: Vector3 = CAIXOTES[i][1]
		var h := total.y / (i + 1)
		for j in i + 1:
			Objetos.peca(self, "caixote", Vector3(c.x, j * h, c.z), h, PI * (j % 2))
		var tam := Objetos.malha("caixote").get_aabb().size * Objetos.escala("caixote", h)
		_bloco(c, Vector3(tam.x, total.y, tam.z))
	o.juntar(self, "Vigas")


## Assenta cada utensílio pelo ponto mais baixo depois de deitá-lo.
func _assentar(inicio: int, tampo: float) -> void:
	var pontos: PackedVector3Array = o.v
	var baixo := INF
	for i in range(inicio, pontos.size()):
		baixo = minf(baixo, pontos[i].y)
	for i in range(inicio, pontos.size()):
		pontos[i].y += tampo - baixo


func _bancada() -> void:
	const ALTURA := .75
	Objetos.solido(self, "bancada", Vector3(2.7, 0, -3.08), ALTURA)
	# Plano das tábuas, 10,66 mm abaixo dos rebites no modelo de origem.
	var tampo := .88399 * Objetos.escala("bancada", ALTURA)
	var inicio: int = o.v.size()
	o.tenaz(Vector3(2.24, 0, -2.92), 1.70, true)
	_assentar(inicio, tampo)
	inicio = o.v.size()
	o.martelo(Vector3(3.39, 0, -2.99), -1.32, .75, true)
	_assentar(inicio, tampo)
	o.vaso(Vector3(3.36, tampo, -3.24), .4)
	inicio = o.v.size()
	o.local(Vector3(2.4, 0, -3.28), Basis(Vector3.BACK, -.038) * Basis(Vector3.UP, PI * .5) * Basis(Vector3.RIGHT, -PI * .5))
	o.lamina(Vector3.ZERO, .08)
	o.volta()
	_assentar(inicio, tampo)


func _oficio() -> void:
	var forja: Object = load("res://mundo/vila/forja.gd").new(); forja.local(Vector3.ZERO); forja.fornalha(self); _bloco(Vector3(-2.82, 1.4, -2.9), Vector3(2.7, 2.8, 2.2))
	Objetos.solido(self, "bigorna", Vector3(-.95, 0, -.55), .71, -.133)
	o.fole()
	_bloco(Vector3(-.6, .9, -2.6), Vector3(1.3, 1.8, 1.0))
	_bancada()
	Objetos.solido(self, "rebolo", Vector3(4.11, 0, -3.04), .88, -.16)
	for i in 4:
		var pos := Vector3(-4.3 + (i % 2) * .15, 0, .6 + i * .82)
		Objetos.solido(self, "barril", pos, .66 + .04 * (i % 3), .61 * i)
	# painel de ferramentas ao fundo
	for h: float in [1.75, 2.45]: o.caixa(Vector3(2.75, h, -F + .1), Vector3(3.2, .13, .1), o.ESC, .015)
	for i in 8:
		var x := 1.4 + i * .39; o.tubo(Vector3(x, 2.45, -F + .12), Vector3(x, 2.45, -F + .3), .02, o.OURO)
		if i % 3 == 1: o.tenaz(Vector3(x, 1.86, -F + .25), .04)
		else: o.martelo(Vector3(x, 1.92, -F + .25), .05 * sin(i * 3.0), .92)
	for i in 5: o.tubo(Vector3(-4.8 + i * .13, .0, -.75 - i * .08), Vector3(-4.86 + i * .1, 1.9 + .2 * sin(i * 2.0), -.9), .024, o.FERRO)
	o.lampiao(Vector3(.05, 2.5, -F + .1)); o.cesto(Vector3(.75, 0, -3.5), .34, .5)
	for i in 30: var d := Vector3(cos(i * 2.4), 0, sin(i * 2.4)) * sqrt(i / 30.0) * .28; o.bola(Vector3(.75, .53, -3.5) + d, Vector3(.08, .07, .09), o.sorte(["231f2d", "342d3b", "474453"]), 5)
	o.juntar(self, "Oficio")


## Uma so luz com sombra: o sol que entra pela janela alta e marca o caminho
func _luzes() -> void:
	var sol := SpotLight3D.new(); sol.name = "SolDaJanela"; sol.position = JANELA + Vector3(-1.6, 3.0, 4.4); add_child(sol); sol.look_at_from_position(sol.position, JANELA + Vector3(.35, -.65, -.9)); sol.light_color = Color("ffe2b0"); sol.light_energy = 22.0; sol.spot_range = 17.0; sol.spot_angle = 22.0; sol.shadow_enabled = true; sol.shadow_bias = .05
	for q: Array in [[Vector3(1.3, 2.0, 3.3), "ffe9c8", 1.5, 6.5], [Vector3(-3.0, 1.9, 3.2), "eaf2ff", .8, 4.5], [Vector3(-2.6, 1.7, -1.2), "ff8a3c", 2.1, 6.5], [Vector3(.6, 4.4, -1.2), "ffcf96", 1.1, 8.0]]:
		var l := OmniLight3D.new(); l.position = q[0]; l.light_color = Color(q[1]); l.light_energy = q[2]; l.omni_range = q[3]; add_child(l)
	var claro := StandardMaterial3D.new(); claro.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; claro.albedo_color = Color("d9ecf2")
	for q: Array in [[Vector3(1.3, 1.3, F + .7), Vector2(3.0, 3.0)], [Vector3(-2.6, 2.7, F + .7), Vector2(3.4, 4.6)]]:
		var m := MeshInstance3D.new(); var p := QuadMesh.new(); p.size = q[1]; m.mesh = p; m.material_override = claro; m.position = q[0]; m.rotation.y = PI; m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(m)
