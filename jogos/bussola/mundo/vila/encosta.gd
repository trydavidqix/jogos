extends "res://mundo/vila/pintor.gd"

var vla

const MATA:=["245a37","387444","438840","729833","567235"]

const Kit:=preload("res://mundo/kit/kit.gd")
const Casario:=preload("res://mundo/cidade/casario_kit.gd")
const Prado:=preload("res://mundo/vegetacao/prado.gd")
var arvoredo:=preload("res://mundo/vegetacao/arvoredo.gd").new()
var penedos:={}  ## rochas do kit no lugar das lajes, mesma posicao e mesma colisao

func montar(cena) -> void:
	vla=cena
	preload("res://mundo/vegetacao/vento.gd").instalar(cena)
	rng.seed=417
	var topo:=Vector3(24,vla.relevo(24,-28),-28)
	preload("res://mundo/kit/vila_kit.gd").farol(cena,topo)
	vla.caixa(topo+Y*4,Vector3(3.02,8,3.02))
	var n_casa:=0
	for q:Array in [[-18,-20,.4,.87],[-6.3,-22,-.44,.74],[-1.3,-19,.23,.99],[5,-15,-.38,.833],[10.9,-18,.32,.72],[16.4,-12,.22,.924],[21,-8,-.39,.718],[-14,-28,.15,.861],[-24,-14,1.3,.892],[1.5,-28,-.43,.93],[9,-27,.13,.915],[13.3,-29,-.26,.804]]:
		var y:float=vla.altura(q[0],q[1])
		var pos:=Vector3(q[0],y,q[1])
		n_casa+=1
		var tipo_casa:int=[1,3,2,5,3][n_casa%5]
		var corpo:Vector2=Casario.CORPO[tipo_casa]
		var e_casa:float=q[3]*4.9/corpo.x
		var casa_nova:=Kit.peca("casa_%d"%tipo_casa,false,-1,Casario.tom(n_casa))
		cena.add_child(casa_nova)
		casa_nova.transform=Transform3D(Basis(Y,q[2]+PI).scaled(Vector3.ONE*e_casa),pos-Y*.05)
		local(pos,q[2])
		caixa(-Y*.62,Vector3(corpo.x*e_casa*.98,1.3,corpo.y*e_casa*.98),"9c8271",.05)
		volta()
		_caixa_da_parede(casa_nova,pos)
		vla.solido.get_child(-1).rotation.y=casa_nova.rotation.y
	juntar(cena,"AlicercesCasario",120)
	pedreiras()
	jardim()
	vegetacao()
	relva()
	costa()
	preload("seixos.gd").new().montar(self)
	preload("serras.gd").new().montar(self)
	if not relva_pedra.is_empty():
		lote(vla,"CampinasDePedra",bosque.tufo(true),relva_pedra,83,false)

var relva_pedra:Array[Transform3D]=[]
const MINERAL:=["9d9981","858978","828880","95937f","737970","898778"]
func estrato(baixo:Array,alto:Array,cores_face:Array,grau:float,estante:bool) -> void:
	var ultima:=baixo
	# A primeira parte do paredão é a mais comprida. Talhar dois veios quase horizontais.
	var niveis:=[.23,.31,.34,.72,.81,.85,1.] if grau==.62 and estante else ([.57,.79,1.] if estante else [1.])
	for k:float in niveis:
		var linha:=[]
		for i in 8:
			var v0:Vector3=baixo[i]
			var v1:Vector3=alto[i]
			var q:Vector3=v0.lerp(v1,k)
			if k<1.:
				var fase:=sin(v0.x*1.63+v0.z*.82+q.y*.37)
				q.y+=.21*fase
				var friso:=1.16 if k in [.31,.81,.57] else (.93 if k in [.34,.85,.79] else 1.074)
				q*=Vector3(friso+.074*fase,1.,friso+.087*cos(q.y+i))
			linha.append(q)
		for i in 8:
			var j:=(i+1)%8
			var guia:=Vector3(cos((i+.5)*PI/4),0,sin((i+.5)*PI/4))
			var brilho:=1.0
			if k in [.34,.85,.79]: brilho=1.27
			elif k in [.31,.81,.57]: brilho=.69
			var tom:=variar(cores_face[i],brilho)
			face([ultima[i],ultima[j],linha[i]],tom,guia)
			face([linha[i],ultima[j],linha[j]],variar(tom,1.03),guia)
			if k in [.34,.85,.79] and (i+int(linha[i].y*6))%3!=1:
				var raiz:Vector3=origem*(ultima[i].lerp(linha[i],.44))
				if raiz.y>1.3:
					relva_pedra.append(Transform3D(Basis(Y,raiz.y).scaled(Vector3.ONE*1.39),raiz-Y*.045))
		ultima=linha

func pedra(p:Vector3,l:float,h:float,verde:=false,escarpa:=false) -> void:
	local(p,rng.randf()*TAU)
	var d:=Vector3(rng.randf_range(-.24,.24),0,rng.randf_range(-.28,.28))
	var a:=[]
	var pts:=PackedVector3Array()
	for k in [0.0,.62,.86,1.0]:
		var b:=[]
		for i in 8:
			var u:=i*PI/4
			var r:float=l*(1.09-.29*k*k-(.19 if k==1 else 0.0))*rng.randf_range(.85,1.16)
			b.append(Vector3(r*cos(u),h*k+rng.randf_range(-.049,.049)*l,r*sin(u)) + d*k*l)
		if k!=.86 and absf(p.x)<50 and absf(p.z)<47:
			for vertice in b: pts.append(origem*vertice)
		if not a.is_empty():
			# O contorno de colisão e o número de sorteios originais ficam intactos.
			var tintas_rocha:=[]
			for i in 8: tintas_rocha.append(sorte(MINERAL))
		a=b
	if not pts.is_empty(): vla.convexo(pts)
	sorte(MATA if verde else MINERAL)
	var qual:=1+int(absf(p.x*7.3+p.z*3.1))%5
	var chave:="%d%d"%[qual,0 if absf(p.x)<30 and p.z>-32 else 1]
	var medida:Vector3=(Kit.ler("rocha_grande_%d"%qual)[0] as Mesh).get_aabb().size
	if not penedos.has(chave): penedos[chave]=[] as Array[Transform3D]
	penedos[chave].append(Transform3D(origem.basis*Basis.from_scale(Vector3(l*2.35/medida.x,h*1.03/medida.y,l*2.35/medida.z)),origem.origin))
	if verde:
		for i in 8:
			var raiz:Vector3=origem*(a[i]*.81+a[(i+4)%8]*.19)
			relva_pedra.append(Transform3D(Basis(Y,raiz.x*7.4),raiz-Y*.053))
	camada=-1
	volta()

func pedreiras() -> void:
	# Uma muralha de rocha enquadra a torre e desce para a ponta do porto.
	for i in 71:
		var x:=rng.randf_range(-46,47)
		var z:=rng.randf_range(-38,-26) if x<16 else rng.randf_range(-29,-18)
		var h:float=vla.relevo(x,z)
		if h<1.6 or x>13: continue
		pedra(Vector3(x,h-9,z),rng.randf_range(1.51,3.183),rng.randf_range(8.62,10.01),true)
	for i in 48:
		var x:=rng.randf_range(-36,-21)
		var z:=rng.randf_range(-16,9)
		var h:float=vla.relevo(x,z)
		pedra(Vector3(x,h-4,z),rng.randf_range(1,3),rng.randf_range(4,6),true)
	for i in 25:
		var x:=rng.randf_range(-22,-18)
		var z:=rng.randf_range(-7,13)
		pedra(Vector3(x,vla.relevo(x,z)-1.2,z),rng.randf_range(.63,1.17),rng.randf_range(1.2,2))
	for i in 23:
		var p:=Vector3(rng.randf_range(1,12),-2.0,rng.randf_range(20,29))
		pedra(p,rng.randf_range(.61,1.857),rng.randf_range(2.01,2.92))
	for i in 4:
		var p:Vector3=[Vector3(-34,-3,58),Vector3(18,-3,71),Vector3(87,-5,-19),Vector3(-87,-3,2)][i]
		for k in 15:
			var a:=rng.randf_range(-15,15)
			pedra(p+Vector3(a,0,rng.randf_range(-5,5)),rng.randf_range(2.85,7),rng.randf_range(5.1,14.2)-absf(a)*.35,true)
	for i in 7: pedra(Vector3(.46+sin(i)*.46,-1.34,6.007+i*.253),.416,1.56)

func jardim() -> void:
	var arbustos:Array[Transform3D]=[]
	# A distribuição antiga partilha a semente com as colisões da costa.
	# Cada um dos 6 cachos tinha 14 pontas com 3 coordenadas e uma cor.
	for i in 6*14:
		for eixo in 3: rng.randf()
		rng.randi_range(0,3)
	for i in 72:
		var x:=rng.randf_range(-19,-8.77)
		var y:=rng.randf_range(1.9,6.38)
		if sin(.927*x+.381*y)<-.26: continue
		var b:=Vector3(x,y,-9.798)
		arbustos.append(Transform3D(Basis(Y,rng.randf()*.3).scaled(Vector3.ONE*rng.randf_range(.76,1.48)),b))
	for i in 24:
		var z:=-.372-i*.387
		if i%7 in [1,2,3]: continue
		var b:=Vector3(-9+rng.randf_range(-.42,.09),1.713-.468*z+rng.randf_range(-.3,.12),z)
		arbustos.append(Transform3D(Basis(Y,i*.3).scaled(Vector3.ONE*rng.randf_range(.66,1.35)),b))
	var plantas:Array[Transform3D]=[]
	for i in 21:
		rng.randf()
		rng.randf()
		rng.randi_range(0,4)
		rng.randi_range(0,4)
	for i in 132:
		var b:=Vector3(rng.randf_range(-17.72,-9),1.52,rng.randf_range(-9.8,-2.1))
		if i<34:
			if i%7 in [2,3]: continue
			b=Vector3(-5.056,1.44+.143*i,-.308*i)
		if i>104: b=Vector3(rng.randf_range(-20,-14),6.254,-10.65)
		plantas.append(Transform3D(Basis(Y,rng.randf()*6).scaled(Vector3.ONE*rng.randf_range(.38,.786 if i<34 else 1.24)),b))
	preload("jardim.gd").new().montar(self,arbustos,plantas)

var bosque:=preload("bosque.gd").new()

func vegetacao() -> void:
	var palmas:Array[Transform3D]=[]
	for p:Vector3 in [Vector3(-17,1.57,-1),Vector3(-5.55,6.23,-14.88),Vector3(-21.57,6.242,-17.44),Vector3(17,1.582,-3),Vector3(5.47,1.355,-7.3),Vector3(-17.65,1.42,-7)]:
		var k:=rng.randf_range(.91,1.21) if p.x<-14 else rng.randf_range(1.14,1.46)
		if p.x>8: k=.882
		var giro:=rng.randf()*6
		if p.x>-6 and p.x<0: giro=.24
		if p.x<-14: giro=3.54
		palmas.append(Transform3D(Basis(Y,giro).scaled(Vector3.ONE*k),p))
		vla.caixa(p+Y*2,Vector3(.47,4,.47))
	for i in 26:
		var x:=rng.randf_range(-37,37)
		var z:=rng.randf_range(-45,-21)
		if Vector2(x-26,z+32).length()<6 or (x<0 and z>-28) or vla.relevo(x,z)<.7: continue
		if x>13 and x<34 and z>-36: continue
		var k:=rng.randf_range(.644,1.30)
		palmas.append(Transform3D(Basis(Y,rng.randf()*6).scaled(Vector3.ONE*k),Vector3(x,vla.relevo(x,z)-.13,z)))
	for p in [Vector3(-19.32,1.17,10.64),Vector3(17,1.22,-8.3),Vector3(14.75,12.24,-20.4),Vector3(30,11.31,-22.68),Vector3(34.85,10.64,-23.7),Vector3(41.47,8.678,-26.44),Vector3(46.225,6.178,-28.77)]:
		palmas.append(Transform3D(Basis(Y,-.068).scaled(Vector3.ONE*(1.12 if p.x<0 else .67)),p))
	# Palmeira no promontório ocidental e touceiras ao pé da encosta.
	palmas.append(Transform3D(Basis(Y,2.3).scaled(Vector3.ONE*1.52),Vector3(-19.1,6.14,-11.72)))
	for j in 17:
		var x:=rng.randf_range(-32.8,-7.3)
		var z:=rng.randf_range(-41.0,-29.3)
		if vla.relevo(x,z)>3.6: palmas.append(Transform3D(Basis(Y,j).scaled(Vector3.ONE*.866),Vector3(x,vla.relevo(x,z)-.1,z)))
	for i in palmas.size(): _arvore(2,i,palmas[i],.86)
	var matas:Array[Transform3D]=[]
	for i in 39:
		var x:=rng.randf_range(-39,38)
		var z:=rng.randf_range(-49,-24)
		if x>15 or (x<0 and z>-29): continue
		if i%6==0:
			x=rng.randf_range(-30,-22)
			z=rng.randf_range(-16,7)
		var k:=rng.randf_range(.641,1.19)
		matas.append(Transform3D(Basis(Y,rng.randf()*TAU).scaled(Vector3.ONE*k),Vector3(x,vla.relevo(x,z)-.18,z)))
	for k in 24:
		var x:=rng.randf_range(-32.8,28.5)
		var z:=rng.randf_range(-39,-25)
		var y:float=vla.relevo(x,z)
		if x<14 and y>2:
			matas.append(Transform3D(Basis(Y,k*.83).scaled(Vector3.ONE*rng.randf_range(.52,.9)),Vector3(x,y-.8,z)))
	for i in matas.size(): _arvore(i%2,i,matas[i],.95)

func _arvore(especie:int,i:int,t:Transform3D,k:float) -> void:
	arvoredo.arvore(vla,especie,(i/2)%2,t.origin,t.basis.get_scale().x*k,t.basis.get_euler().y,vla.altura,false)

func relva() -> void:
	# Quatro lâminas antigas, dois sorteios por lâmina.
	for i in 8: rng.randf()
	var tufos:Array[Transform3D]=[]
	for i in 26005:
		var x:=rng.randf_range(-32.8,31.2)
		var z:=rng.randf_range(-39,12)
		if z>-10 and absf(x)<18: continue
		if x>-22 and x<-5 and z>=-24 and z<-9: continue
		var h:float=vla.relevo(x,z)
		if h<1.84 or vla.normal(x,z).y<.784: continue
		var k:=rng.randf_range(.55,1.44)
		tufos.append(Transform3D(Basis(Y,k*22).scaled(Vector3.ONE*k),Vector3(x,h-.061,z)))
	bosque.campo(self,tufos)

func costa() -> void:
	# Maciços de folhagem nos cabeços; volumes de fundo em camadas.
	for i in 95:
		var x:=rng.randf_range(-41.0,41.0)
		var z:=rng.randf_range(-40,-23)
		var y:float=vla.relevo(x,z)
		if y<2 or x>13 or (x<-4 and z>-27): continue
		var r:=rng.randf_range(1.448,3.722)
		for j in 3:
			moita(Vector3(x+sin(i*j)*1.69,y+.6+.64*j,z+cos(i+j)),r,.79*r)
	for i in 38:
		var a:=i/37.0
		var r:=rng.randf_range(1.47,2.95)
		var p:=Vector3(17+24*a,0,-13-a*16)
		p.y=vla.relevo(p.x,p.z)
		if p.y<1.6: continue
		var h:=minf(7.5,p.y+.41)
		pedra(Vector3(p.x,-2,p.z),r,h+2,true)
		moita(Vector3(p.x,h+.073,p.z),r,r*.481)
	for i in 25:
		var x:=rng.randf_range(-3.73,3)
		var z:=rng.randf_range(17.3,18.75)
		if x<-.39: z+=1.46
		var r:=rng.randf_range(.325,1.12)
		pedra(Vector3(x,-1.35,z),r,1.612+rng.randf_range(0,.61))
	for i in 18:
		var x:=rng.randf_range(-18.2,-14.5)
		pedra(Vector3(x,-1.03,rng.randf_range(5.68,13.21)),1.71,rng.randf_range(2,3.7),true)
	var flores:Array[Transform3D]=[]
	for i in 38:
		var b:=Vector3(rng.randf_range(-14.76,-12.49),rng.randf_range(1.54,3.456),rng.randf_range(8.5,12.41))
		moita(b,.887,.751,true)
		flores.append(Transform3D(Basis(Y,2.4*i).scaled(Vector3.ONE*(.93+.26*sin(i*3.1))),b+Vector3(.32,.33,.32)))
		# Preservar os 14 sorteios de cor e 42 coordenadas por cacho antigo.
		for j in 3*14:
			for eixo in 3: rng.randf()
			rng.randi_range(0,3)
	bosque.mangue(self,flores)
	falesia()
	lote(vla,"Mangue",folhagem(122,true),tufos_costa,57,false)
	lote(vla,"Capoeira",folhagem(73,false),tufos_morro,149,false)
	# Siluetas de gaivotas sobre o canal.
	for i in 5:
		var p:=Vector3(19+2.1*i,13.2+1.525*sin(i*.88),-10+i*.886)
		for j in [-1,1]:
			var meio:=p+Vector3(.51*j,.244,0)
			dupla([p-Z*.1,p+Z*.129,meio+Z*.1,meio-Z*.067],PANO)
			dupla([meio-Z*.067,meio+Z*.1,meio+Vector3(.626*j,.06,0)],PANO)
		bola(p,Vector3(.138,.111,.276),PANO)
	juntar(vla,"Costoes",140,false)
	for chave:String in penedos: Casario.lote(vla,"Penedos_"+chave,Kit.ler("rocha_grande_"+chave[0])[int(chave[1])],penedos[chave],true,Casario.tom(0))

# Quatro tufos diferentes por copa, com folhas orientadas para fora.
# A silhueta e o vento vêm do mesmo material da mata da praia.
var tufos_costa:Array[Transform3D]=[]
var tufos_morro:Array[Transform3D]=[]

func moita(p:Vector3,raio:float,alto:float,proxima:=false) -> void:
	var pose:=Transform3D(Basis(Y,p.x*.81+p.z).scaled(Vector3(raio,alto,raio)),p)
	if proxima: tufos_costa.append(pose)
	else: tufos_morro.append(pose)

func folhagem(n:int,perto:bool) -> ArrayMesh:
	var s:=SurfaceTool.new()
	s.begin(Mesh.PRIMITIVE_TRIANGLES)
	var fonte:=RandomNumberGenerator.new()
	fonte.seed=4711
	for ramo in 4:
		var meio:=Vector3(.442*cos(ramo*TAU/3),-.07,.42*sin(ramo*TAU/3)) if ramo!=3 else Vector3(.041,.35,.035)
		for j in n:
			var a:=j*2.39996+ramo
			var h:=1.0-2.0*(j+.5)/n
			var r:=sqrt(1-h*h)
			var d:=Vector3(r*cos(a),h,r*sin(a))
			var p:=meio+d*fonte.randf_range(.368,.544)
			var u:=d.cross(Vector3(.11,1,.05)).normalized()
			var w:=d.cross(u)
			var normal:=(d*.54+p+Y*.331).normalized()
			var cor_f:=Color(clampf(.39+p.y*.55+.08*sin(ramo*3.1),0,1),fonte.randf(),0)
			var l:=fonte.randf_range(.163,.269) if perto else fonte.randf_range(.211,.298)
			for uv:Vector2 in [Vector2(0,0),Vector2(1,0),Vector2(0,1),Vector2(1,0),Vector2(1,1),Vector2(0,1)]:
				s.set_normal(normal)
				s.set_color(cor_f)
				s.set_uv(uv)
				s.add_vertex(p+(u*(2*uv.x-1)+w*(2*uv.y-1))*l)
	var m:=s.commit()
	m.surface_set_material(0,bosque.copa(false,true))
	return m

func falesia() -> void:
	# Ombros escalonados e contrafortes fendidos de basalto cor de ardósia.
	for i in 35:
		var x:=13.5+1.79*i
		var z:=-17.4-.31*(x-13.5)+sin(i*1.41)*1.773
		var h:=14.55-2.44*smoothstep(26,31,x)-2.87*smoothstep(37,42,x)-7.32*smoothstep(44,67,x)
		h+=rng.randf_range(-.84,.77)
		var largura:=rng.randf_range(1.63,2.52)
		var b:=Vector3(x,-3,z)
		pedra(b,largura,3+h,true,true)
		var tom:=sorte(["656e6b","858a79","7f8578","888571"])
		for lado in [-1,1]:
			var pe:=Vector3(x+lado*.66,-.3,z+largura)
			var alto:=Vector3(x+lado*.497,h-rng.randf_range(.56,2.19),z+largura*.76)
			var dobra:=pe.lerp(alto,rng.randf_range(.47,.67))+Z*.56+X*.373*sin(i*.735)
			var pontos:=[pe-X*.718,pe+Z*.66,pe+X*.578,dobra-X*.52,dobra+Z*.42,dobra+X*.424,alto-X*.35,alto+Z*.141,alto+X*.47]
			for k in 9:
				var angulo:float=1.44*i+lado*.376+k*1.38
				pontos[k]+=Vector3(.39*cos(angulo),.68*sin(angulo),.35*sin(angulo*.74))
			camada=8
			for j in [0,3]:
				for k in 2:
					var f:int=j+k
					var p0:Vector3=pontos[f]
					var p1:Vector3=pontos[f+1]
					var p2:Vector3=pontos[f+4]
					var p3:Vector3=pontos[f+3]
					var t:float=.36+.14*sin(x*.553+j)
					var a:=p0.lerp(p3,t)+Z*.18
					var b0:=p1.lerp(p2,t)+Z*.18
					var vinco:=Vector3(.097,.181,-.163)
					var mineral:String=tom if k==0 else "989581"
					face([p0,p1,b0,a],mineral,Z)
					face([a,b0,b0+vinco,a+vinco],"aca78d",Y+Z)
					face([a+vinco,b0+vinco,p2,p3],variar(mineral,.88),Z)
			camada=-1
			moita(Vector3(alto.x,h-.464,z+.423),largura+.181,.968)
		if i%3!=0:
			var nivel:=h*rng.randf_range(.49,.72)
			var topo:=Vector3(x+.22,nivel,z+largura*1.38)
			pedra(topo-Y*(nivel+2),1.97,nivel+2,true,true)
			for k in 3:
				moita(topo+Vector3((k-1)*.897,.083*k-.16,.053),1.42,.746)
		if i%2==0:
			var base:=Vector3(x,h*.368,z+largura+.048)
			moita(base,2.4,1.079)
			moita(base-X*.944-Y*.32,1.817,.953)
	for i in 31:
		var x:=13+.62*i
		var z:=-18.3-.31*(x-13.5)
		var h:=14.55-2.44*smoothstep(26,31,x)
		moita(Vector3(x,h+.063+.51*sin(i*.603),z),1.888,.98)
	for i in 5:
		var p:=Vector3(22.8+1.89*i,6.19-i*.48,-11.5)
		pedra(p-Y*8,2.24,8,true,true)
		moita(p,2.987,1.794)
	for i in 23:
		var x:=rng.randf_range(-28,12)
		var z:=rng.randf_range(-39,-30)
		var base:float=vla.relevo(x,z)
		if base<3: continue
		moita(Vector3(x,base+2.693,z),3.88,2.656)

## Caixa no tamanho da parede visível, na faixa em que o menino bate.
func _caixa_da_parede(casa:Node3D,pos:Vector3) -> void:
	var lod:=casa.get_node("LOD0") as MeshInstance3D
	var mn:=Vector3(INF,INF,INF)
	var mx:=Vector3(-INF,-INF,-INF)
	var achou:=false
	if lod and lod.mesh:
		for s in lod.mesh.get_surface_count():
			var arr:Array=lod.mesh.surface_get_arrays(s)
			for v:Vector3 in arr[Mesh.ARRAY_VERTEX]:
				if v.y<0.15 or v.y>1.7: continue
				mn=mn.min(v)
				mx=mx.max(v)
				achou=true
	if not achou:
		vla.caixa(pos+Y,Vector3(4,4,4))
		return
	var e:float=casa.scale.x
	var meio:=(mn+mx)*0.5
	var giro:=casa.global_transform.basis.orthonormalized()
	var centro:Vector3=casa.global_position+giro*Vector3(meio.x*e,0,meio.z*e)
	vla.caixa(Vector3(centro.x,pos.y+1.0,centro.z),Vector3((mx.x-mn.x)*e,4,(mx.z-mn.z)*e))

