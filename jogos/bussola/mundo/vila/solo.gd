extends "res://mundo/praia.gd"
## Eixo +Z aponta para o mar. Alturas em metros. A malha do fundo continua sob as pontes.
const CAIS := 1.62
const ALTO := 6.30
const CASA := Vector3(-12, ALTO, -14)
const PORTA := -10.45
const DEQUE := 1.08
const JOGO := preload("res://mundo/jogo.gd")

func relevo(x:float,z:float) -> float:
	var d := -z + 1.8 + 22.0*smoothstep(12,27,-x) + 2.5*sin(x*.14)
	var y := -6.0+6.6*smoothstep(-32,0,d)+1.2*smoothstep(0,14,d)
	var ru := _r.get_noise_2d(x*2,z*2)
	y += (4.0+ru*3.1)*smoothstep(8,21,-z)
	y += (7.0+ru*5.0)*smoothstep(21,36,-z+ru*6.0)
	y += (8.0+ru*7.0)*smoothstep(43,74,-z+ru*12)
	y += (12+ru*5)*smoothstep(20,37,-x)*smoothstep(2,26,d)
	var morro := Vector2((x-26)*.96,z+32).length()+ru*4
	y=lerpf(y,13+ru*2,smoothstep(0,9,21-morro))
	y = lerpf(y, 13.0, smoothstep(0,7,15-morro))
	y = lerpf(y,1.48,smoothstep(0,4,minf(minf(23+x,24-x),minf(4-z,z+14))))
	y = lerpf(y,6.21,smoothstep(0,4,minf(minf(x+26,-x-4),minf(-z-3,z+29))))
	if x >= -18 and x <= 18 and z >= -10 and z <= 5: y = minf(y,1.48)
	# O canal sob os arcos chega até a escada. Praia protegida a oeste.
	var canal := smoothstep(-21,-14,x)*smoothstep(1.0,4.0,z)
	y=lerpf(y,minf(y,-3.63-.23*(z-4)+ru*1.44),canal)
	y-=smoothstep(24,62,x)*smoothstep(8,28,z+65)*15.0
	y-=smoothstep(25,57,-z)*(8+smoothstep(6,43,x)*15.0)
	y=lerpf(y,16.55,smoothstep(0,6,14-morro))
	y=lerpf(y,7.4,smoothstep(0,5,minf(minf(17+x,33-x),minf(-z-10,z+24)))*smoothstep(8,21,x))
	var praia := Vector2((x-4)*.68,z-22.72).length()+ru*1.26
	y=maxf(y,.72-.26*maxf(0,praia-4.73)-.028*pow(praia,2))
	return y

func altura(x:float,z:float) -> float:
	if x>=-11.45 and x<=-8.55 and z>=5 and z<=19.6:
		return maxf(DEQUE, CAIS-(z-5)*.54/1.35)
	if absf(x-2)<=1.4 and z>=5 and z<=9:
		return CAIS-(z-5)*.54
	if z<=-13.58 and z>=-20.20 and x>=-16.25 and x<=-7.70: return _piso_casa(x,z)
	if z<=-13.48 and z>-13.58 and ((x>=-16.25 and x<=-11.55) or (x>=-9.15 and x<=-7.70)): return _piso_casa(x,z)
	if x>=-11.40 and x<=-9.20 and z<=-13.20 and z>=-13.58: return ALTO+.36
	if x>=-22 and x<=-5 and z<=-10 and z>=-24:
		if absf(x-PORTA)<1.02 and z<=-12.8:
			return ALTO+clampf((-z-12.8)*.45,0,.36)
		return ALTO
	if absf(x+7)<=1.7 and z>=-10 and z<=0:
		return CAIS-z*(ALTO-CAIS)/10.0
	if x>=-18 and x<=18 and z>=-9 and z<=5:
		return CAIS
	return relevo(x,z)

## Plinto, degrau do canto e o baixo junto a porta, na altura da malha.
func _piso_casa(x:float,z:float) -> float:
	if x<=-15.40 and z<=-13.70 and z>=-14.28: return 7.05
	if absf(x+11.5)<.28 and absf(z+13.5)<.28: return 6.40
	return ALTO+.36

func _relevo() -> ImageTexture:
	var im := Image.create(256,256,false,Image.FORMAT_RH)
	for j in 256:
		for i in 256:
			im.set_pixel(i,j,Color(relevo(((i+.5)/256-.5)*LADO,((j+.5)/256-.5)*LADO),0,0))
	return ImageTexture.create_from_image(im)

func terreno() -> void:
	# Uma grade física, com a mesma amostragem da paisagem. Nenhuma colisão de telhas.
	var a := PackedFloat32Array()
	var s := SurfaceTool.new()
	s.begin(Mesh.PRIMITIVE_TRIANGLES)
	for z in range(-130,91):
		for x in range(-110,111):
			var y := relevo(x,z)
			a.append(y)
			s.set_normal(Vector3(relevo(x-.5,z)-relevo(x+.5,z),1,relevo(x,z-.5)-relevo(x,z+.5)).normalized())
			s.set_color(Color(1.-smoothstep(1.9,3.1,y+_r.get_noise_2d(x*9,z*9)*.8),0,0))
			s.add_vertex(Vector3(x,y,z))
	for j in 220:
		for i in 220:
			var k := j*221+i
			for t:int in [0,1,221,1,222,221]: s.add_index(k+t)
	var m := MeshInstance3D.new()
	m.mesh = s.commit()
	m.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	m.material_override = preload("pintor.gd").pintar(preload("res://mundo/aldeia/chao.gdshader"))
	add_child(m)
	var mapa := HeightMapShape3D.new()
	mapa.map_width = 221
	mapa.map_depth = 221
	mapa.map_data = a
	var f := CollisionShape3D.new()
	f.shape = mapa
	f.position.z = -20
	solido.add_child(f)

var solido := StaticBody3D.new()

## Um mapa so, para o piso seguir o plinto sem uma pilha de caixas.
func _mapa_do_piso() -> void:
	var passo := .25
	var larg := 37
	var fundo := 29
	var mapa := HeightMapShape3D.new()
	mapa.map_width = larg
	mapa.map_depth = fundo
	var dados := PackedFloat32Array()
	dados.resize(larg*fundo)
	var origem := Vector3(-11.975, 0, -16.84)
	for j in fundo:
		for i in larg:
			var x := origem.x + (float(i) - float(larg-1)*.5) * passo
			var z := origem.z + (float(j) - float(fundo-1)*.5) * passo
			dados[j*larg+i] = _piso_casa(x, z)
	mapa.map_data = dados
	var f := CollisionShape3D.new()
	f.shape = mapa
	f.position = origem
	f.scale = Vector3(passo, 1, passo)
	solido.add_child(f)

func caixa(p:Vector3,tam:Vector3) -> void:
	var f := CollisionShape3D.new()
	var b := BoxShape3D.new()
	b.size = tam
	f.shape = b
	f.position = p
	solido.add_child(f)

func rampa(x:float,l:float,z:float,y:float,fim_z:float,fim_y:float) -> void:
	var pts := PackedVector3Array()
	for i in [-.5,.5]:
		for d in [0.0,-absf(fim_y-y)-.45]:
			pts.append(Vector3(x+l*i,y+d,z))
			pts.append(Vector3(x+l*i,fim_y+d,fim_z))
	convexo(pts)

func convexo(pts:PackedVector3Array) -> void:
	var f := CollisionShape3D.new()
	var b := ConvexPolygonShape3D.new()
	b.points=pts
	f.shape=b
	solido.add_child(f)

func bases() -> void:
	solido.name="Volumes"
	add_child(solido)
	terreno()
	caixa(Vector3(0,CAIS-1.6,-2), Vector3(36,3.2,14))
	caixa(Vector3(-13.5,ALTO-2.7,-17), Vector3(17,5.4,14))
	rampa(-7,3.4,0,CAIS,-10,ALTO)
	rampa(PORTA,2.04,-12.8,ALTO,-13.6,ALTO+.36)
	_mapa_do_piso()
	caixa(Vector3(-15.62,ALTO+1.6,-14.05),Vector3(1.05,3.2,.36))
	rampa(2,2.8,5,CAIS,9,-.54)
	rampa(-10,2.9,5,CAIS,6.35,DEQUE)
	caixa(Vector3(-10,DEQUE-.14,12.975),Vector3(2.90,.28,13.25))
	# Fachada da casa e corredor da porta (1,44 x 2,10), no plano da malha visível.
	caixa(Vector3(-15.02,ALTO+1.6,-16.96),Vector3(.24,3.2,6.28))
	caixa(Vector3(-7.98,ALTO+1.6,-16.955),Vector3(.24,3.2,6.27))
	caixa(Vector3(-13.155,ALTO+1.6,-13.93),Vector3(3.97,3.2,.22))
	caixa(Vector3(-8.795,ALTO+1.6,-13.93),Vector3(1.87,3.2,.22))
	caixa(Vector3(-11.5,ALTO+1.6,-20.09),Vector3(7.28,3.2,.22))
	for z in [-13.9,-17,-19.7]: caixa(Vector3(-16,ALTO+1.7,z),Vector3(.3,3.4,.3))
	caixa(Vector3(-11.5,ALTO+3.1,-16.9),Vector3(7.23,.27,6.1))
	caixa(Vector3(PORTA,ALTO+2.72,-13.93),Vector3(1.47,.52,.21))
	# A galeria da taverna e o vão central da forja são transitáveis.
	caixa(Vector3(-4.42,CAIS+2.9,-3),Vector3(.25,5.8,6))
	caixa(Vector3(4.55,CAIS+2.9,-3),Vector3(.25,5.8,6))
	for x in [-4.25,-1.92,1.92,4.25]: caixa(Vector3(x,CAIS+1.4,0),Vector3(.46,2.8,.46))
	caixa(Vector3(0,CAIS+2.9,-5.95),Vector3(9,5.8,.2))
	caixa(Vector3(0,CAIS+4.41,-3),Vector3(8.99,2.94,6))
	caixa(Vector3(0,CAIS+2.917,.551),Vector3(9,.284,1.29))
	caixa(Vector3(11,CAIS+3.012,-2),Vector3(9.4,.257,4.52))
	caixa(Vector3(0,CAIS+2.98,-3),Vector3(9,.22,6))
	caixa(Vector3(0,CAIS+.51,-1.73),Vector3(3.6,1.02,.68))
	caixa(Vector3(11,CAIS+1.6,-4.75),Vector3(9.4,3.2,2.5))
	for x in [6.45,12.65]:
		caixa(Vector3(x,CAIS+1.6,-.1),Vector3(.42,3.2,.42))
		caixa(Vector3(x,CAIS+.31,-.1),Vector3(.753,.62,.753))
	caixa(Vector3(14.25,CAIS+1.6,-1.8),Vector3(2.9,3.2,3.6))
	caixa(Vector3(6.202,CAIS+1.7,-3.44),Vector3(1.09,3.4,1.19))
	caixa(Vector3(6.39,CAIS+1.6,-1.8),Vector3(.18,3.2,3.6))
	caixa(Vector3(9.15,CAIS+.41,-.86),Vector3(.8,.82,.72))
	caixa(Vector3(8.18,CAIS+1,-2.62),Vector3(2.55,2,1.76))
	caixa(Vector3(11.72,CAIS+.385,-1.52),Vector3(.96,.77,.96))
	caixa(Vector3(10.03,CAIS+.7,-2.72),Vector3(1.71,1.4,.86))
	caixa(Vector3(3.84,CAIS+.53,1.08),Vector3(1.54,1.06,1.24))
	for i in [-1,1]:
		caixa(Vector3(i*3.383,CAIS+.42,-3.1),Vector3(1.39,.84,1.18))
		caixa(Vector3(i*1.204,CAIS+.35,-.67),Vector3(.49,.70,.49))
		caixa(Vector3(i*3.174,CAIS+.265,-1.908),Vector3(.456,.53,.456))
	for x in [-3.2,0,3.2]: caixa(Vector3(x,CAIS+1.4,-5.43),Vector3(2,2.8,.81))
	caixa(Vector3(6.6,CAIS+.5,.4),Vector3(.74,1,.25))
	caixa(Vector3(-12.907,CAIS+.601,1.928),Vector3(3.147,1.2,2.071))
	caixa(Vector3(-9.895,CAIS+.577,.994),Vector3(2.943,1.15,2.154))
	caixa(Vector3(-16.45,CAIS+.756,3.53),Vector3(1.68,1.52,2.49))
	caixa(Vector3(5,CAIS+.44,.75),Vector3(1.879,.85,.45))
	caixa(Vector3(-11.025,1.4,8.52),Vector3(.58,.623,.649))
	for x in [-11.36,-8.63]:
		for i in 6: caixa(Vector3(x,1.001,5.09+i*2.849),Vector3(.227,1.033,.239))
	# Limite exterior além da baía.
	for i in [-1,1]:
		caixa(Vector3(99*i,20,-20),Vector3(2,120,218))
		caixa(Vector3(0,20,99*i-20),Vector3(200,120,2))
