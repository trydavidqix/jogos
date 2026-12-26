extends RefCounted
## Mistura local, sem substituir os Animation que as cenas usam diretamente.
## A fase 0 é o meio do apoio esquerdo, .5 é o do direito.
const MARCHAS := [&"passear",&"andar",&"apressar",&"trotar",&"correr",&"disparar"]
const MARCHAS_MICO := [&"andar",&"trotar",&"correr",&"disparar"]
const PARADAS := [&"olhar",&"mochila",&"espreguicar"]
const VELOCIDADES := [.70,1.12,1.65,2.60,4.10,5.60]
const PASSADAS := [.72,.90,1.08,1.72,2.30,2.76]
const APOIOS := [.40,.36,.33,.28,.20,.165]
const RITMOS_MICO := [.76,2.1,3.8,5.6]
const PASSADAS_MICO := [.42,.97,1.43,1.83]
const APOIOS_MICO := [.39,.16,.112,.085]
var patas:=0.
var atraso:=PackedFloat32Array()
var s: Skeleton3D
var corpo: CharacterBody3D
var ap: AnimationPlayer
var clipes := {}
var pistas := {}
var quadril: int
var frente: float
var curva := 0.
var inclinacao := 0.
var impulso_angular := Vector2.ZERO
var respiracao := 0.
var anterior := Vector3.ZERO
var velocidade := 0.
var fase := 0.
var peso_chao := 0.
var janela := 0.
var passada := 0.
var ativo := false
var pausa := 0.
var ocioso := 0
var manobra := ""
var tempo := 0.
var alvo: Array[Quaternion] = []
var meio: Array[Quaternion] = []
var pose: Array[Quaternion] = []
var pos: Vector3
var pos_meio: Vector3
var pos_final: Vector3
var atual := ""
var pequena := false
var passou := 0.
var voo := 0.
var impulso := &""
var pouso := &""
var desde_pouso := 0.
var ate_chao := INF
var referencia := 0.
var vela:Node3D
var folhas:AnimationPlayer
var abertura:=0.
var balanco:=0.
var molhado:=0.
var bracada:=0.

func _init(p:CharacterBody3D, esq:Skeleton3D, player:AnimationPlayer, biblioteca:PackedScene):
	corpo=p
	ap=player
	s=esq
	pequena=s.find_bone("cauda1")>=0
	atraso.resize(10)
	var cena:=biblioteca.instantiate()
	var fonte:AnimationPlayer=cena.find_children("*","AnimationPlayer",true,false)[0]
	for nome in fonte.get_animation_list():
		var a:=fonte.get_animation(nome)
		var rot:=PackedInt32Array()
		rot.resize(s.get_bone_count()+1)
		rot.fill(-1)
		for j in a.get_track_count():
			var i:=s.find_bone(a.track_get_path(j).get_subname(0))
			if i<0:continue
			if a.track_get_type(j)==Animation.TYPE_ROTATION_3D:rot[i]=j
			elif a.track_get_type(j)==Animation.TYPE_POSITION_3D and s.get_bone_name(i)==&"quadril":rot[-1]=j
		pistas[nome]=rot
		clipes[nome]=a
	cena.free()
	quadril=s.find_bone("quadril")
	if not pequena:_naturais()
	alvo.resize(s.get_bone_count())
	meio.resize(alvo.size())
	pose.resize(alvo.size())
	anterior=p.global_position
	frente=p.angulo_frente

## Tronco, cabeça e braços vêm da animação profissional (Universal Animation Library,
## CC0) já no nosso esqueleto. As pernas e o quadril continuam os que não escorregam.
## Clipe nosso: [clipe profissional, quanto dele em relação ao repouso, graus que o braço fecha].
## No ar vai só metade: inteiro, o braço sobe até à cara ou abre em cruz.
const NATURAIS := {&"base":[&"parado",1.,3.],&"passear":[&"andar",.72,6.],&"andar":[&"andar",1.,7.],&"apressar":[&"andar",1.,7.],&"trotar":[&"trotar",.9,13.],&"correr":[&"correr",1.,14.],&"disparar":[&"correr",1.,14.],
	&"salto_base":[&"saltar",.52,6.],&"saltoE":[&"saltar",.52,6.],&"saltoD":[&"saltar",.52,6.],&"queda":[&"cair",.55,6.],&"queda_longa":[&"cair",.82,4.],&"leve":[&"pousar",.6,6.],&"medio":[&"pousar",.6,6.]}
## Estes não dão a volta: começam e acabam onde o clipe começa e acaba.
const DE_UMA_VEZ := [&"salto_base",&"saltoE",&"saltoD",&"leve",&"medio"]
const DE_CIMA := ["coluna","peito","pescoco","cabeca","ombro","braco","antebraco","mao","dedos","polegar","indicador","medio","anelar","minimo"]

## Fase em que o pé esquerdo passa à frente do direito, para casar os dois ciclos.
func _fase_dos_pes(a:Animation)->float:
	var soma:=Vector2.ZERO
	for i in 32:
		var z:=0.
		for l in ["E","D"]:
			var t:=Transform3D.IDENTITY
			for nome in ["quadril","coxa"+l,"canela"+l,"pe"+l]:
				var b:=s.find_bone(nome)
				var r:=s.get_bone_rest(b)
				var j:=_pista(a,nome)
				if j>=0:r.basis=Basis(a.rotation_track_interpolate(j,i*a.length/32.))
				t=t*r
			z+=t.origin.z*(1. if l=="E" else -1.)
		soma+=Vector2.from_angle(TAU*i/32.)*z
	return fposmod(soma.angle()/TAU,1.)

func _pista(a:Animation,osso:String)->int:
	for j in a.get_track_count():
		if a.track_get_type(j)==Animation.TYPE_ROTATION_3D and a.track_get_path(j).get_subname(0)==osso:return j
	return -1

func _naturais():
	if not ap.has_animation(&"parado"):return
	var repouso:=ap.get_animation(&"parado")
	for nome:StringName in NATURAIS:
		var de:Array=NATURAIS[nome]
		if not clipes.has(nome) or not ap.has_animation(de[0]):continue
		var fonte:=ap.get_animation(de[0])
		var novo:Animation=clipes[nome].duplicate(true)
		var gira:=nome not in DE_UMA_VEZ
		var desvio:=0. if not nome in MARCHAS else _fase_dos_pes(fonte)-_fase_dos_pes(novo)
		for i in s.get_bone_count():
			var osso:=s.get_bone_name(i)
			if not DE_CIMA.any(func(c:String)->bool:return osso.begins_with(c)):continue
			# No ar e no pouso o tronco é o nosso; só os braços mudam.
			if de[0] in [&"saltar",&"cair",&"pousar"] and osso in ["coluna","peito","pescoco","cabeca"]:continue
			var j:=_pista(fonte,osso)
			var destino:int=pistas[nome][i]
			if j<0 or destino<0:continue
			var parada:=_pista(repouso,osso)
			while novo.track_get_key_count(destino)>0:novo.track_remove_key(destino,0)
			var fecha:=Quaternion.IDENTITY
			if osso.begins_with("braco"):
				var eixo:=(s.get_bone_global_rest(s.get_bone_parent(i)).basis.inverse()*Vector3.BACK).normalized()
				fecha=Quaternion(eixo,deg_to_rad(de[2])*(-1. if osso.ends_with("E") else 1.))
			var antes:=Quaternion.IDENTITY
			for k in 49:
				var q:=fonte.rotation_track_interpolate(j,(fposmod(k/48.+desvio,1.) if gira else k/48.)*fonte.length)
				if de[1]<1. and parada>=0:q=repouso.rotation_track_interpolate(parada,0.).slerp(q,de[1])
				q=(fecha*q).normalized()
				if k>0 and antes.dot(q)<0.:q=-q
				antes=q
				novo.rotation_track_insert_key(destino,k*novo.length/48.,q)
		clipes[nome]=novo

func _ler(id:StringName,f:float,peso:=1.):
	if peso<=0.:return
	var a:Animation=clipes[id]
	var r:PackedInt32Array=pistas[id]
	var t:=clampf(f,0.,1.)*a.length
	for i in alvo.size():
		var q:=a.rotation_track_interpolate(r[i],t) if r[i]>=0 else s.get_bone_rest(i).basis.get_rotation_quaternion()
		alvo[i]=q if peso>=1. else alvo[i].slerp(q,peso)
	var h:=a.position_track_interpolate(r[-1],t) if r[-1]>=0 else s.get_bone_rest(quadril).origin
	pos=h if peso>=1. else pos.lerp(h,peso)
	if peso>=.5:atual=id

func _inicio():
	for i in alvo.size():
		pose[i]=s.get_bone_pose_rotation(i)
		meio[i]=pose[i]
	pos_final=s.get_bone_pose_position(quadril)
	pos_meio=pos_final
	if not passou:
		pose.assign(alvo)
		meio.assign(alvo)
		pos_final=pos
		pos_meio=pos

func _aplicar(dt:float):
	if not ativo:_inicio()
	if not ativo:s.set_bone_pose_position(s.find_bone("raiz"),Vector3.ZERO)
	ativo=true
	passou+=dt
	# Dois filtros em cascata conservam a velocidade na troca de destino.
	var k:=1.-exp(-dt*59.)
	pos_meio=pos_meio.lerp(pos,k)
	pos_final=pos_final.lerp(pos_meio,k)
	s.set_bone_pose_position(quadril,pos_final)
	for i in pose.size():
		meio[i]=meio[i].slerp(alvo[i],k)
		var ang:=pose[i].angle_to(meio[i])
		pose[i]=pose[i].slerp(meio[i],minf(k,dt*18./maxf(.001,ang)))
		s.set_bone_pose_rotation(i,pose[i])
	if abertura>0.:_sustentar()

func _sustentar():
	if not vela:
		vela=preload("res://jogador/planador.glb").instantiate()
		s.add_child(vela)
		folhas=vela.find_children("*","AnimationPlayer",true,false)[0]
		folhas.play(folhas.get_animation_list()[0])
		folhas.speed_scale=0.
	vela.visible=true
	folhas.seek(abertura*folhas.current_animation_length,true)
	var mao_e:=s.get_bone_global_pose(s.find_bone("maoE")).origin
	var mao_d:=s.get_bone_global_pose(s.find_bone("maoD")).origin
	var eixo:=mao_d.direction_to(mao_e)
	var y:=Vector3.UP.slide(eixo).normalized()
	var base:=Basis(eixo,y,eixo.cross(y))
	var escala:=.55 if pequena else 1.
	vela.transform=Transform3D(base.scaled(Vector3.ONE*escala),(mao_e+mao_d)*.5-base.z*.09*escala)

func _planar(dt:float,giro:float):
	peso_chao=0.
	impulso=&""
	abertura=minf(1.,abertura+dt/.26)
	balanco=fposmod(balanco+dt/1.45,1.)
	curva=lerpf(curva,clampf(giro*.066,-.37,.37),1.-exp(-dt*6.))
	_ler(&"abrir",abertura)
	_ler(&"suspenso",balanco,smoothstep(.55,1.,abertura))
	var pai:=s.get_bone_rest(s.get_bone_parent(quadril)).basis.orthonormalized()
	var r:=Basis(Vector3.BACK,-curva+.046*sin(TAU*balanco))
	alvo[quadril]=(pai.transposed()*r*pai).get_rotation_quaternion()*alvo[quadril]

func _agua(dt:float,v:float):
	peso_chao=0.
	impulso=&""
	pouso=&""
	manobra=""
	molhado+=dt
	var rapido:=smoothstep(4.2,6.,v)
	var nado:=smoothstep(.18,1.9,v)
	bracada=fposmod(bracada+dt/lerpf(1.86,lerpf(1.12,.74,rapido),nado),1.)
	_ler(&"boiar",bracada)
	_ler(&"nadar",bracada,nado)
	_ler(&"rapido",bracada,rapido)
	# Os ciclos da biblioteca estão centrados na linha de água.
	pos.y+=clampf(corpo.get_meta("nivel_nado",0.)-anterior.y,.2,.6) if pequena else clampf(corpo.nivel_agua-anterior.y,.32,1.28)
	if molhado<.36:_ler(&"entrar",molhado/.36,1.-smoothstep(.12,.36,molhado))

func _passo(v:float,d:float,dt:float,giro:float):
	var i:=0
	var velocidades:=RITMOS_MICO if pequena else VELOCIDADES
	var passadas:=PASSADAS_MICO if pequena else PASSADAS
	var apoios:=APOIOS_MICO if pequena else APOIOS
	var marchas:=MARCHAS_MICO if pequena else MARCHAS
	while i<velocidades.size()-2 and v>velocidades[i+1]:i+=1
	var w:=smoothstep(velocidades[i],velocidades[i+1],v)
	var passo:=lerpf(passadas[i],passadas[i+1],w)
	passada=passo
	janela=lerpf(apoios[i],apoios[i+1],w)
	if pequena:patas=smoothstep(.76,2.1,v)
	if v>.03:
		if pequena and velocidade<=.03 and pausa>.10:
			# Ao sair de pé, empurra primeiro com o par traseiro. Não
			# reutilizar uma fase de recepção no meio da troca de postura.
			fase=.88
		elif not pequena and velocidade<=.03 and pausa>.10:
			# Retoma pelo pé que sustenta o corpo durante a respiração.
			# A rotação da raiz importada inverte X local do quadril.
			fase=.065 if s.get_bone_global_pose(quadril).origin.x>=0. else .565
		var delta:=d/passo
		fase=fposmod(fase+delta,1.)
		pausa=0.
		# Compensa a demora do filtro para o tornozelo chegar no instante do contato.
		var f:=fposmod(fase+2.*delta/(exp(dt*59.)-1.),1.)
		_ler(marchas[i],f)
		_ler(marchas[i+1],f,w)
		_ler(&"base",respiracao,1.-smoothstep(.0,.94 if pequena else .62,v))
	else:
		pausa+=dt
		var espera:=1.8 if ocioso==0 else 4.2
		var id:StringName=PARADAS[ocioso%3]
		var dur:float=clipes[id].length
		# Dupla desliga a IA do companheiro enquanto o jogador o controla.
		var livre:=corpo.is_physics_processing() or bool(corpo.get_meta("controle_ativo",false))
		respiracao=fposmod(respiracao+dt/clipes[&"base"].length,1.)
		_ler(&"base",respiracao)
		if pausa>=espera and livre:
			var gesto:=(pausa-espera)/dur
			_ler(id,gesto,smoothstep(0.,.14,gesto)*(1.-smoothstep(.84,1.,gesto)))
		if pausa>espera+dur:
			pausa=0.
			ocioso+=1
	var lado:="E" if giro>0. else "D"
	if manobra=="":
		if velocidade>2.1 and v<velocidade-.08 and corpo.get_meta(&"inverte",false):
			manobra="inverter"+lado
		elif velocidade>2.1 and v<velocidade-.08 and corpo.get_meta(&"freia",false):
			manobra="frear"+("E" if cos(fase*TAU)>0. else "D")
		elif v<.4 and absf(giro)>1.5 and (v<.05 or corpo.get_meta(&"freia",false)):
			manobra="virar"+lado
		if manobra!="": tempo=0.
	if manobra!="":
		tempo+=dt
		var f:float=tempo/clipes[manobra].length
		var w_gesto:=smoothstep(0.,.21,f)*(1.-smoothstep(.55,1.,f))
		if manobra.begins_with("frear") and v>velocidade+.01:manobra=""
		else:
			_ler(manobra,f,w_gesto)
			if f>=1.:manobra=""
	peso_chao=1.
	if manobra!="":peso_chao=0.

func _inclinar(dt:float,v:float,giro:float,anim:Node):
	var n:=corpo.get_floor_normal() if corpo.is_on_floor() else Vector3.UP
	var declive:=Vector3.FORWARD.rotated(Vector3.UP,frente).dot(-n)
	var fator:=smoothstep(.1,4.5,v)
	var rolar:=clampf(giro*.16,-1.,1.)*deg_to_rad(anim.inclinacao_curva_graus)*fator
	var arranque:=clampf((v-velocidade)/(dt*23.),-1.,1.)
	var pitch:=deg_to_rad(anim.inclinacao_aceleracao_graus)*arranque+declive*.53
	var k:=1.-exp(-dt*anim.suavizacao_inclinacao)
	if pequena:
		curva=lerpf(curva,rolar,k)
		inclinacao=lerpf(inclinacao,pitch,k)
	else:
		# Mola subamortecida, solução analítica para qualquer taxa de quadros.
		var destino:=Vector2(rolar,pitch)
		var erro:=Vector2(curva,inclinacao)-destino
		var a:float=anim.suavizacao_inclinacao*1.65
		var b:=a*1.32
		var seno:=sin(b*dt)/maxf(.001,b)
		var c:=cos(b*dt)
		var valor:=destino+exp(-a*dt)*(erro*c+(impulso_angular+a*erro)*seno)
		impulso_angular=exp(-a*dt)*(impulso_angular*c-(a*impulso_angular+(a*a+b*b)*erro)*seno)
		curva=valor.x
		inclinacao=valor.y
		pos.y-=.027*maxf(0.,arranque)*(1.-smoothstep(.4,3.8,v))
	if not anim.ativar_inclinacao:return
	# A raiz do GLB olha +Z. O corpo de colisão e a câmera ficam verticais.
	var pai:=s.get_bone_rest(s.get_bone_parent(quadril)).basis.orthonormalized()
	var r:=Basis(Vector3.RIGHT,inclinacao)*Basis(Vector3.BACK,-curva)
	alvo[quadril]=(pai.transposed()*r*pai).get_rotation_quaternion()*alvo[quadril]

func saltar():
	ate_chao=INF
	impulso=&"salto_base"
	if Vector2(corpo.velocity.x,corpo.velocity.z).length()>.8:
		impulso=&"saltoE" if cos(fase*TAU)>=0. else &"saltoD"
		if pequena and patas>.98:
			impulso=&"saltoE" if sin(fase*TAU)<0. else &"saltoD"
	voo=0.
	pouso=&""
	referencia=maxf(1.,corpo.velocity.y)

func pousar(forca:float):
	desde_pouso=0.
	voo=0.
	impulso=&""
	if forca<2.8:
		pouso=&""
		return
	pouso=&"leve" if forca<6. or (velocidade>.9 and forca<11.) else &"medio"
	if forca>=15.:pouso=&"rolar"
	# Prepara a primeira perna sem reiniciar a passada a cada aterrissagem.
	if velocidade>.9:fase=_receber()

func _receber()->float:
	if pequena and patas>.98:return .85
	return .42 if cos(fase*TAU)>0. else .92

func sondar():
	ate_chao=INF
	if corpo.is_on_floor() or corpo.velocity.y>=0.:return
	# Tempo até o contato, incluindo a gravidade na última parte do arco.
	var origem:=corpo.global_position
	var vy:float=-corpo.velocity.y
	var g:float=corpo.gravidade
	var q:=PhysicsRayQueryParameters3D.create(origem+Vector3.UP*.05,
		origem-Vector3.UP*(.20*vy+.02*g),corpo.collision_mask,[corpo.get_rid()])
	var hit:=corpo.get_world_3d().direct_space_state.intersect_ray(q)
	if hit and hit.normal.y>.65:
		ate_chao=(sqrt(vy*vy+2.*g*maxf(0.,origem.y-hit.position.y))-vy)/g

func _ar(dt:float):
	voo+=dt
	manobra=""
	pausa=0.
	pouso=&""
	peso_chao=0.
	var vy:=corpo.velocity.y
	var descida:=maxf(0.,-vy)
	if impulso!=&"":
		# A primeira pose coincide com o impulso físico. O corte do botão
		# encurta a trajetória sem pular diretamente para a pose do topo.
		var progresso:=minf(voo/.20,1.-maxf(vy,0.)/referencia+dt*2.7)
		_ler(impulso,progresso)
	_ler(&"queda",fposmod(voo/1.25,1.),smoothstep(0.,4.4,descida) if impulso!=&"" else 1.)
	_ler(&"queda_longa",fposmod(voo/.93,1.),smoothstep(8.7,14.,descida))
	if ate_chao<.185:
		var w:=1.-smoothstep(.028,.185,ate_chao)
		var corrente:=velocidade>.9 and descida<11.
		var b:=alvo.duplicate()
		if corrente:
			_ler(&"disparar" if velocidade>3.5 else &"trotar",_receber(),w)
		else:
			_ler(&"leve",0.,w)
		# Braços abertos até aterrissar, pernas procurando o próximo apoio.
		for i in alvo.size():
			var nome:=String(s.get_bone_name(i))
			if not nome.begins_with("coxa") and not nome.begins_with("canela") and not nome.begins_with("pe") and not nome.begins_with("bico"):
				alvo[i]=b[i].slerp(alvo[i],.44)

func _aterrissar(v:float,dt:float):
	if pouso==&"":return
	# A cápsula já tocou, mas o modelo interpolado ainda pode estar no ar.
	if desde_pouso<.05 and anterior.y-corpo.global_position.y>.016:
		peso_chao=0.
	desde_pouso+=dt
	var t:float=desde_pouso/clipes[pouso].length
	if t>=1.:
		pouso=&""
		return
	var w:=1.-smoothstep(.59,1.,t)
	if pouso==&"leve" and v>.8:
		# A corrida continua por baixo da compressão, inclusive o IK.
		_ler(pouso,t,w*.38)
		pos.y-=(.013 if pequena else .036)*sin(PI*t)
	else:
		_ler(pouso,t,w)
		if pouso==&"rolar" or v>.8:peso_chao=0.

func tocar(anim:Node,id:StringName,v:float,dt:float)->bool:
	var aqui:=corpo.get_global_transform_interpolated().origin
	var d:=Vector2(aqui.x-anterior.x,aqui.z-anterior.z).length()
	anterior=aqui
	var giro:=angle_difference(frente,corpo.angulo_frente)/dt
	frente=corpo.angulo_frente
	if d>.45 or not ativo:d=v*dt
	if id not in [&"nadar",&"boiar"]:molhado=0.
	if id in [&"nadar",&"boiar"]:
		_agua(dt,v)
	elif id==&"sair":
		peso_chao=0.
		impulso=&""
		_ler(&"sair",corpo.get_meta("saida_agua",0.) if pequena else corpo._saida_t)
	elif id==&"planar":
		_planar(dt,giro)
	elif id==&"transpor":
		peso_chao=0.
		_ler(&"transpor",corpo._topo_t)
	elif id in [&"andar",&"trotar",&"correr",&"parado"]:
		_passo(v,d,dt,giro)
		_inclinar(dt,v,giro,anim)
		_aterrissar(v,dt)
	elif id in [&"saltar",&"cair"]:
		_ar(dt)
	else:
		soltar()
		return false
	if id!=&"planar" and abertura>0.:
		abertura=maxf(0.,abertura-dt/.16)
		if id==&"cair":_ler(&"fechar",1.-abertura,abertura)
		if vela and abertura==0.:vela.visible=false
	if ap.is_playing():ap.pause()
	ap.speed_scale=1.
	if pequena:
		var seguidor:=clampf(giro,-8.,8.)
		for i in 10:
			var b:=s.find_bone("cauda"+str(i+1))
			atraso[i]=lerpf(atraso[i],seguidor,1.-exp(-dt*26.))
			seguidor=atraso[i]
			var eixo:=s.get_bone_global_rest(b).basis.inverse()*Vector3.UP
			alvo[b]=alvo[b]*Quaternion(eixo.normalized(),-.013*seguidor)
	_aplicar(dt)
	anim.fase_locomocao=fase
	anim.clipe_logico=id
	anim.clipe_atual=id
	anim._angulo_antes=frente
	anim._vel_plana_antes=v
	anim.corpo.rotation=Vector3(0.,anim.corpo.rotation.y,0.)
	anim.corpo.scale=anim._escala_base
	velocidade=v
	return true

func soltar():
	atraso.fill(0.)
	abertura=0.
	if vela:vela.visible=false
	ativo=false
	peso_chao=0.
	pausa=0.
	velocidade=0.
	curva=0.
	inclinacao=0.
	impulso_angular=Vector2.ZERO
	manobra=""
	voo=0.
	impulso=&""
	pouso=&""
