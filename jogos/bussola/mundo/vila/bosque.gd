extends RefCounted
# O atlas de flores também contém a máscara das folhas das árvores.
var atlas:=ImageTexture.create_from_image(preload("petalas.res"))
var palha:=ImageTexture.create_from_image(preload("palha.res"))
var fibra:=ImageTexture.create_from_image(preload("fibra.res"))
var casca:=ImageTexture.create_from_image(preload("casca.res"))

func copa(palma:bool,moita:=false) -> ShaderMaterial:
	var mat:=ShaderMaterial.new()
	mat.shader=preload("copa.gdshader")
	mat.set_shader_parameter("mapa",palha if palma else atlas)
	mat.set_shader_parameter("palma",palma)
	mat.set_shader_parameter("moita",moita)
	return mat

func arvore(original:ArrayMesh,palma:bool) -> ArrayMesh:
	var m:=original.duplicate() as ArrayMesh
	var madeira:=ShaderMaterial.new()
	madeira.shader=preload("fibra.gdshader")
	madeira.set_shader_parameter("mapa",fibra if palma else casca)
	m.surface_set_material(0,madeira)
	m.surface_set_material(1,copa(palma))
	return m

func palmeiras(e,poses:Array[Transform3D]) -> void:
	var altas:Array[Transform3D]=[]
	var deitadas:Array[Transform3D]=[]
	for i in poses.size():
		var pe:=poses[i].origin
		if i%3==0 or i in [3,4] or is_equal_approx(pe.x,30.): altas.append(poses[i])
		else: deitadas.append(poses[i])
		if pe.x>28. and pe.x<36. and pe.z> -25.:
			# As palmeiras do promontório nascem sob o talude. Vestir o encontro
			# do tronco com a rocha onde a malha do terreno intercepta a árvore.
			for j in 3:
				var x:=pe.x+(j-1)*.71
				var z:=pe.z+.1+.23*sin(j*1.93)
				var h:float=e.vla.relevo(x,z)
				e.moita(Vector3(x,h-.16,z),.87+.31*sin(x),.65+.21*cos(z))
	e.lote(e.vla,"Coqueiros",arvore(preload("coqueiro_curvo.res"),true),deitadas,125)
	e.lote(e.vla,"CoqueirosAltos",arvore(preload("coqueiro.res"),true),altas,125)

func mangue(e,poses:Array[Transform3D]) -> void:
	var m:=preload("primavera.res").duplicate() as ArrayMesh
	var cor_flor:=ShaderMaterial.new()
	cor_flor.shader=preload("primavera.gdshader")
	cor_flor.set_shader_parameter("petalas",atlas)
	m.surface_set_material(0,cor_flor)
	e.lote(e.vla,"Hibiscos",m,poses,60,false)

# Os tufos longínquos precisam só da silhueta das lâminas. Nos canteiros
# ao alcance do jogador o modelo do pacote tem os dois vincos e espessura.
func tufo(prateleira:=false) -> ArrayMesh:
	var s:=SurfaceTool.new()
	s.begin(Mesh.PRIMITIVE_TRIANGLES)
	var r:=RandomNumberGenerator.new()
	r.seed=31511
	var n:=14 if prateleira else 18
	for i in n:
		var ang:=2.399*i
		var d:=Vector3(cos(ang),0.,sin(ang))
		var u:=d.cross(Vector3.UP)
		var a:=d*r.randf_range(.017,.106 if prateleira else .202)
		var raio:=r.randf_range(.014,.042 if prateleira else .067)
		var b:=a+d*r.randf_range(.083,.194)+Vector3.UP*r.randf_range(.21,.56)
		var k:=r.randf_range(.61,1.08)
		var ponta:=Color("cbe666").srgb_to_linear()*k
		var pe:=Color("304a22").srgb_to_linear()
		pe.a=0.
		ponta.a=.93
		s.set_normal((Vector3.UP+d*.38).normalized())
		for lado:float in [-1.,1.]:
			s.set_color(pe)
			s.set_uv(Vector2(lado,0))
			s.add_vertex(a+u*lado*raio)
		s.set_color(ponta)
		s.set_uv(Vector2(0,1))
		s.add_vertex(b)
	var m:=ShaderMaterial.new()
	m.shader=preload("folhas_vila.gdshader")
	s.set_material(m)
	return s.commit()

func campo(e,poses:Array[Transform3D]) -> void:
	# Mesma diagonal dos dois triângulos da grade de solo.gd. Evita raízes
	# suspensas onde o relevo analítico faz uma curva entre vértices.
	var r:=RandomNumberGenerator.new()
	r.seed=7624
	var alturas:=PackedFloat32Array()
	if e.vla.solido.get_child_count()>0:
		var f:=e.vla.solido.get_child(0) as CollisionShape3D
		if f.shape is HeightMapShape3D: alturas=f.shape.map_data
	var grupos:=[[],[],[],[]]
	var base:Array[Transform3D]=[]
	for t in poses:
		var x:=t.origin.x
		var z:=t.origin.z
		if not alturas.is_empty(): t.origin.y=nivel(alturas,x,z)-.101
		if t.origin.y<1.53: continue
		base.append(t)
		var setor:=clampi(floori((x+33.)/16.),0,3)
		if alturas.is_empty(): continue
		for j in 2:
			var u:=x+r.randf_range(-.24,.24)
			var v:=z+r.randf_range(-.24,.24)
			if (u>-22.35 and u<-4.73 and v>-24.26 and v<-9.4) or (absf(u)<18.3 and v>-10.15): continue
			var h:=nivel(alturas,u,v)
			if absf(h-t.origin.y-.1)>.14: continue
			var k:=r.randf_range(.68,1.47)*(.87+.25*cos(u*.97+v*.51))
			grupos[setor].append(Transform3D(Basis(Vector3.UP,r.randf()*TAU).scaled(Vector3.ONE*k),Vector3(u,h-.083,v)))
	# A longa vista conserva a massa do campo, o detalhe desaparece por faixa.
	var mato:=tufo()
	e.lote(e.vla,"Relva",mato,base,92,false)
	for i in grupos.size():
		var grupo:Array[Transform3D]=[]
		grupo.assign(grupos[i])
		e.lote(e.vla,"Campo%d"%i,mato,grupo,51,false)

func nivel(a:PackedFloat32Array,x:float,z:float) -> float:
	var i:=(floori(z)+130)*221+floori(x)+110
	var u:=x-floorf(x)
	var v:=z-floorf(z)
	if u+v<=1.: return a[i]*(1.-u-v)+a[i+1]*u+a[i+221]*v
	return a[i+222]*(u+v-1.)+a[i+221]*(1.-u)+a[i+1]*(1.-v)
