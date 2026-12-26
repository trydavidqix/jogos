extends Node3D
## Sombra logo sob a superfície, duas marolas e um leque de pingos.
const Oficina := preload("res://mundo/vila/oficina.gd")
const Peixes := preload("peixes.gd")
var peixes: Array[Mesh] = []
var sombras: Array[MeshInstance3D] = []
var marolas: Array[MeshInstance3D] = []
var gotas: MeshInstance3D
var agora := 0.0
var halo: OmniLight3D
var peixe := MeshInstance3D.new()

func montar() -> void:
	for i in 5: peixes.append(Peixes.new().criar(i))
	add_child(peixe)
	peixe.visible = false
	halo = OmniLight3D.new()
	halo.light_color = Color("59fff9")
	halo.omni_range = .72
	halo.light_energy = .84
	halo.visible = false
	peixe.add_child(halo)
	var o := Oficina.new()
	for i in 3:
		var sombra := MeshInstance3D.new()
		sombra.mesh = peixes[i]
		var material: ShaderMaterial = peixes[i].surface_get_material(0).duplicate()
		material.set_shader_parameter("sombra", true)
		material.set_shader_parameter("nadar",.78)
		sombra.material_override = material
		sombra.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		sombra.scale = Vector3(.78,.089,.86)
		add_child(sombra)
		sombras.append(sombra)
	for i in 40:
		if i%13 in [0,1]: continue
		var a := i*TAU/40.
		var b := (i+1)*TAU/40.
		var u := Vector3(cos(a),0,sin(a))
		var v := Vector3(cos(b),0,sin(b))
		o.face([u,v,v*.972,u*.97],"c5fff9",Vector3.UP)
	var anel := o.malha()
	for i in 2:
		var onda := MeshInstance3D.new()
		onda.mesh = anel
		onda.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(onda)
		marolas.append(onda)
	for i in 18:
		var raio := .14+.23*sin(i*1.7)
		var b := Vector3(cos(i*2.4)*raio,.13+.14*sin(i*.86),sin(i*2.4)*raio)
		o.bola(b,Vector3(.013,.029,.013),"d9fffd",5)
	gotas = o.juntar(self,"Pingos",0.,false)

func mexer(dt: float, l, p, a: Vector3) -> void:
	agora += dt
	var ronda:bool = l.fase in [&"espera",&"voltou",&"morde"]
	var ataque:bool = l.fase in [&"morde",&"luta",&"salto"]
	for i in 3:
		var s := sombras[i]
		s.visible = ronda or (i==0 and l.fase==&"luta")
		if not s.visible: continue
		var t := agora*(1.55+i*.24)+i*TAU/3.
		var r := .62+.36*i
		if i==0: r = .11 if ataque else .94-.57*smoothstep(0,1.8,l.tempo)
		s.rotation.y = t-PI*.5
		s.position = p.agua(a+Vector3(cos(t),0,-sin(t))*r)-Vector3.UP*(.046+i*.021)
		s.material_override.set_shader_parameter("relogio",agora+i)
	for i in 2:
		var t := fposmod(agora*(2.1 if ataque else .79)+i*.5,1.)
		var onda := marolas[i]
		onda.visible = ronda or (ataque and (l.fase!=&"salto" or l.tempo<.36))
		onda.position = a+Vector3.UP*.021
		onda.scale = Vector3.ONE*(.098+t*(.56 if ataque else .29))
		onda.rotation.y = agora+i
	var u := fposmod(l.tempo,.67)/.67
	gotas.visible = (l.fase==&"espera" and l.tempo<.44) or (ataque and (l.fase!=&"salto" or l.tempo<.61))
	gotas.position = a + Vector3.UP*(.38*sin(PI*u)-.21)
	gotas.scale = Vector3(.4+u,1.-u*.4,.4+u)
	if peixe.visible:
		peixe.mesh = peixes[l.tipo]
		peixe.scale = Vector3.ONE*(l.tamanho*.01)
		peixe.mesh.surface_get_material(0).set_shader_parameter("relogio",agora)
		peixe.mesh.surface_get_material(0).set_shader_parameter("nadar",.65 if l.fase==&"salto" else .13)
		halo.visible = l.tipo==4
