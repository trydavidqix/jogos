extends RefCounted
## Camada ornamental. Todas as raízes usam o nível da laje ou da prateleira de pedra.
const X := Vector3.RIGHT
const Y := Vector3.UP
const Z := Vector3.BACK
var r:=RandomNumberGenerator.new()
var floridas:Array[Transform3D]=[]
var tufos:Array[Transform3D]=[]
var flores:Array[Transform3D]=[]
var frestas:Array[Transform3D]=[]
var samambaias:Array[Transform3D]=[]
var cor_erva:=ShaderMaterial.new()
var cor_flor:=ShaderMaterial.new()

func pose(p:Vector3,k:float) -> Transform3D:
	return Transform3D(Basis(Y,r.randf()*TAU).scaled(Vector3.ONE*k),p)

func montar(e, arbustos:Array[Transform3D], plantas:Array[Transform3D]) -> void:
	r.seed=2713
	cor_erva.shader=preload("folhas_vila.gdshader")
	cor_flor.shader=preload("primavera.gdshader")
	cor_flor.set_shader_parameter("petalas",ImageTexture.create_from_image(preload("petalas.res")))
	var primavera:=preload("primavera.res").duplicate() as ArrayMesh
	var flor:=preload("flores.res").duplicate() as ArrayMesh
	var capim:=preload("capim.res").duplicate() as ArrayMesh
	primavera.surface_set_material(0,cor_flor)
	flor.surface_set_material(0,cor_flor)
	capim.surface_set_material(0,cor_erva)
	# A buganvília nasce nas juntas do paredão, se esparrama sobre o corrimão.
	for t in arbustos:
		if t.origin.z < -9.75:
			t.origin.y-=.19
			t.basis=t.basis.scaled(Vector3(.98,1.02,.58))
		else:
			t.origin.x=-8.95
			t.origin.y=1.62+ceilf(-t.origin.z*2.6)*.18-.05
			t.basis=t.basis.rotated(Y,3.8*t.origin.z).scaled(Vector3(.78,.93,.92))
		floridas.append(t)
	for t in plantas:
		if t.origin.x>-6: continue
		t.origin.y=6.278 if t.origin.z<-10 else 1.599
		samambaias.append(t)
	escadaria(e)
	passeio()
	trepadeiras(e)
	e.lote(e.vla,"Primaveras",primavera,floridas,66)
	e.lote(e.vla,"Bromelias",samambaia(),samambaias,48)
	e.lote(e.vla,"Canteiros",capim,tufos,38)
	e.lote(e.vla,"Margaridas",flor,flores,32,false)
	e.lote(e.vla,"Frestas",capinzal(),frestas,36,false)

func escadaria(e) -> void:
	var a:=Vector3(-5.20,1.55,0.)
	var b:=Vector3(-4.55,1.55,0.)
	for i in 26:
		var z:=-(i+1)/2.6
		var h:=1.62+.18*(i+1)
		var c:=Vector3(-5.205,h-.01,z)
		var d:=Vector3(-4.56,h-.01,z)
		e.face([a,b,d,c],"495326",Y)
		a=c
		b=d
		for j in 3:
			var u:=r.randf()
			var p:=Vector3(r.randf_range(-5.13,-4.75),h-.258+.18*u,z+(1-u)/2.6)
			tufos.append(pose(p,r.randf_range(.62,1.19)))
			if j==0 and i%3!=0:
				samambaias.append(pose(p,r.randf_range(.59,1.01)))
			if j==1 and i%5 in [0,1]:
				flores.append(pose(p+Y*.037,r.randf_range(.47,.81)))
			if i in [3,10,11,16,23] and j==2:
				floridas.append(pose(p,r.randf_range(.74,1.06)))
		for lado in [-1,1]:
			for j in 3:
				var p:=Vector3(-7+lado*r.randf_range(1.47,1.58),h-.016,z+r.randf_range(.04,.36))
				frestas.append(pose(p,r.randf_range(.32,.93)))
			if i%4==1:
				var p:=Vector3(-7+lado*1.72,h+.162,z+.157)
				tufos.append(pose(p,.66))
	e.juntar(e.vla,"TerraDoCanteiro",55,false)

func passeio() -> void:
	# Plantas baixas entre juntas e musgo alto junto a fundações. Manter a faixa de passagem livre.
	for m in [[-5.22,-4.50,0.,.97],[-8.75,-8.25,0.,.77],[-4.67,-4.04,.28,.59],[-2.25,-1.62,.28,.42],[1.68,2.24,.28,.40],[5.73,6.53,.39,.69],[12.27,13.07,.31,.52],[15.44,16.17,.08,.56],[-17.77,-15.99,4.59,.48]]:
		for i in 15:
			var p:=Vector3(r.randf_range(m[0],m[1]),1.602,m[2]+r.randf_range(.0,.13))
			frestas.append(pose(p,r.randf_range(.45,1.3)))
			if i%5==1: tufos.append(pose(p,m[3]*r.randf_range(.64,1.3)))
			if i==1: flores.append(pose(p,m[3]*.71))
	for j in 2:
		var alto:=j==1
		var d:=14./22 if alto else 13.65/28.
		for i in (27 if alto else 66):
			var x:=r.randf_range(-21.8,-5.24) if alto else r.randf_range(-17.72,17.87)
			var z:=-10.-d*r.randi_range(0,4) if alto else 4.65-d*r.randi_range(0,8)
			var k:=r.randf_range(.13,.41) if z<4.2 else r.randf_range(.29,.61)
			if not alto and absf(x)<9. and z<4: k*=.56
			for n in r.randi_range(2,7):
				var p:=Vector3(x+n*.058,6.279 if alto else 1.608,z)
				frestas.append(pose(p,k*r.randf_range(.58,1.36)))
	# Ilhas de verde nas juntas mais próximas do mar. Não encobrir os degraus,
	# as passagens para o píer ou o balcão da taverna.
	for j in 35:
		var x:=r.randf_range(-17.72,17.42)
		if absf(x-2.)<1.88 or absf(x+10.)<1.97: continue
		var k:=r.randf_range(.27,.93)
		for i in r.randi_range(2,7):
			var b:=Vector3(x+i*.053,1.606,4.65+r.randf_range(-.019,.032))
			frestas.append(pose(b,k*r.randf_range(.44,1.18)))
			if i==0: tufos.append(pose(b,k*.72))
	for j in 46:
		var x:=r.randf_range(-17.63,-9.41)
		var b:=Vector3(x,1.598,-9.50+r.randf_range(-.15,.42))
		tufos.append(pose(b,r.randf_range(.72,1.41)))
		if j%4==0: samambaias.append(pose(b,r.randf_range(.74,1.43)))
	for i in 81:
		var x:=r.randf_range(-19.3,-8.9)
		var p:=Vector3(x,6.246,-10.07-r.randf()*.23)
		tufos.append(pose(p,r.randf_range(.54,1.13)))
		if i%6==1: flores.append(pose(p,r.randf_range(.62,.95)))

func trepadeiras(e) -> void:
	# A hera desce por gravidade das beiradas, com alguns cachos mais longos nos cantos.
	for v in [[Vector3(-4.57,7.29,-.16),-Z,1.12,-X],[Vector3(-4.44,4.57,1.322),X,1.34,Z],[Vector3(3.21,4.57,1.321),X,1.26,Z],[Vector3(-14.97,6.35,-9.821),X,5.91,Z]]:
		var eixo:Vector3=v[1]
		var normal:Vector3=v[3]
		var largura:float=v[2]
		for i in ceili(largura*5.5):
			var t:=clampf(i*.184+r.randf_range(-.072,.072),.03,largura-.03)
			var a:Vector3=v[0]+eixo*t+normal*r.randf_range(-.03,.026)
			var h:=r.randf_range(.18,.64)*(.63+.78*absf(sin(i*.65)))
			if i%5==1: h*=1.57
			var k:=r.randf_range(.245,.535)
			var ramo:=pose(a-Y*.083+Y*k*.12,k)
			ramo.basis=ramo.basis.rotated(eixo,r.randf_range(-.37,.47)).scaled(Vector3(1.06,1.18,.92))
			if i%6!=2: floridas.append(ramo)
			if i%3==0: samambaias.append(pose(a-Y*.04,k*1.29))
			var fase:=r.randf()*TAU
			var segmentos:=ceili(h/.071)
			for j in segmentos:
				var b:=a-Y*.071+eixo*(.034*sin(fase+j*.79))+normal*(.012*cos(fase+j*.45))
				e.tubo(a,b,.006,"536123",4)
				var lado:=1 if j%2==0 else -1
				var escala:=r.randf_range(.71,1.28)*(1.-.41*j/segmentos)
				var dir:=eixo*lado*r.randf_range(.066,.138)+normal*r.randf_range(.03,.095)-Y*r.randf_range(.06,.14)
				var f:=a+dir*escala
				var c:=Color("2a5736").lerp(Color("a2bc48"),r.randf()).srgb_to_linear()
				c.a=.21
				var meio:=a.lerp(f,.49)+normal*(.018*escala)
				var u:=dir.cross(normal).normalized()*.061*escala
				var traz:=a.lerp(f,.14)
				# Duas metades dobradas e pontas finas, com a nervura projetada para o sol.
				for s in [-1.,1.]:
					var base:Vector3=traz+u*s*.75
					var volta:Vector3=a.lerp(f,.405)+u*s
					e.face([a,base,meio],c,normal)
					e.face([base,volta,meio],c,normal)
					e.face([meio,volta,f],c,normal)
				a=b
	e.juntar(e.vla,"Hera",42).material_override=cor_erva

func folha(s:SurfaceTool,a:Vector3,d:Vector3,h:float,largura:float,verde:Color,ponta:Color) -> void:
	var lateral:=d.cross(Y).normalized()
	var lado:=lateral*largura
	var meio:=a+d*.34+Y*(h*.72+d.length()*.18)
	var b:=a+d+Y*h
	for i in [0,1,2,2,1,3,2,3,4]:
		var f:float=[0.,0.,.57,.57,1.][i]
		var c:=verde.lerp(ponta,f)
		c.a=f*f
		s.set_normal((Y+d*1.46+lateral*(.21 if i%2 else -.21)).normalized())
		s.set_color(c)
		s.set_uv(Vector2([-1.,1.,-1.,1.,0.][i],f))
		s.add_vertex([a-lado*.63,a+lado*.63,meio-lado,meio+lado,b][i])

func capinzal() -> ArrayMesh:
	var s:=SurfaceTool.new()
	s.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 22:
		var a:=i*2.399
		var d:=X*cos(a)+Z*sin(a)
		var k:=r.randf_range(.4,1.16)
		folha(s,d*r.randf_range(.0,.087),d*k*.085,r.randf_range(.113,.292),r.randf_range(.007,.017),Color("384722").srgb_to_linear(),Color("bcd85d").srgb_to_linear()*k)
	s.set_material(cor_erva)
	return s.commit()

func samambaia() -> ArrayMesh:
	var s:=SurfaceTool.new()
	s.begin(Mesh.PRIMITIVE_TRIANGLES)
	for j in 9:
		var d:=X*cos(j*2.4)+Z*sin(j*2.4)
		var f:=d.cross(Y)
		var h:=r.randf_range(.16,.49)
		var l:=r.randf_range(.25,.51)
		var base:=Color("2d5429").srgb_to_linear()
		var tom:=Color("93bc3d").srgb_to_linear()*r.randf_range(.72,1.15)
		folha(s,Vector3.ZERO,d*l,h,.017,base,tom)
		for i in 6:
			var u:=.16+i*.128
			var a:=(d*l*.34+Y*(h*.72+l*.18))
			var p:=a*(u/.57) if u<.57 else a.lerp(d*l+Y*h,(u-.57)/.43)
			for lado in [-1,1]:
				folha(s,p,(f*lado*.108+d*.083)*(1.-u*.62),.041,.025,base.lerp(tom,u*.66),tom)
	s.set_material(cor_erva)
	return s.commit()
