extends SkeletonModifier3D
## Correção depois do clipe. O ponto fixo é um ponto da sola no espaço do bico,
## não o pivô do tornozelo. As duas pernas têm ciclos e apoios independentes.
const JANELAS := {
	"andar":[.10,.60,.38], "levar":[.10,.60,.38],
	"trotar":[.04,.54,.14], "correr":[.05,.60,.13]
}
var anim: Animador
var pequeno:=false
var pernas:Array[Dictionary]=[]
var anterior:=""
var rumo:=0.
var giro:=0.
var atraso:=0.
var desce_quadril:=0.
var olhar:=0.
var alvo_olhar:=0.
var intervalo:=2.7
var rng:=RandomNumberGenerator.new()
var deslocamento:=Vector3.ZERO
var indices:Dictionary={}

func ligar(a:Animador) -> void:
	anim=a
	var s:=get_skeleton()
	pequeno=s.find_bone("cauda1")>=0
	rng.seed=401 if pequeno else 149
	rumo=anim._obter_angulo()
	for b in s.get_bone_count(): indices[s.get_bone_name(b)]=b
	for lado:String in ["E","D"]:
		var ponta:int=indices["bico"+lado]
		var r:=s.get_bone_global_rest(ponta)
		var ponto:=r.affine_inverse()*(r.origin-Vector3.UP*r.origin.y)
		pernas.append({"a":indices["coxa"+lado],"b":indices["canela"+lado],
			"c":indices["pe"+lado],"d":ponta,"sola":ponto,"ativo":false,
			"p":Vector3.ZERO,"n":Vector3.UP,"peso":0.0})
	deslocamento=anim.personagem.global_position

func girar(s:Skeleton3D,nome:StringName,eixo:Vector3,angulo:float):
	if absf(angulo)<.0001:return
	var i:int=indices[nome]
	var g:=s.get_bone_global_pose(i)
	g.basis=Basis(eixo,angulo)*g.basis
	s.set_bone_global_pose(i,g)

func _process_modification_with_delta(dt:float):
	if not is_instance_valid(anim) or not anim.reprodutor or dt<=0.:return
	var s:=get_skeleton()
	var ap:=anim.reprodutor
	var nome:=ap.current_animation
	if nome!=anterior or anim.personagem.global_position.distance_squared_to(deslocamento)>.36:
		for perna in pernas:
			perna.ativo=false
			perna.peso=0.
		if nome not in JANELAS: desce_quadril=0.
		anterior=nome
	deslocamento=anim.personagem.global_position
	if not nome in JANELAS and nome!="parado":
		rumo=anim._obter_angulo()
		giro=0.
		atraso=0.
		return
	var face:=anim._obter_angulo()
	var taxa:=clampf(angle_difference(rumo,face)/dt,-7.,7.)
	rumo=face
	giro=lerpf(giro,taxa,1.-exp(-dt*17.))
	atraso=lerpf(atraso,giro,1.-exp(-dt*6.))
	# Resposta imediata no olhar, punhos e cauda terminam o movimento depois.
	if nome=="parado":
		intervalo-=dt
		if intervalo<0.:
			intervalo=rng.randf_range(1.0,3.8)
			alvo_olhar=rng.randf_range(-.26,.26) if pequeno else rng.randf_range(-.14,.14)
	else: alvo_olhar=0.
	olhar=lerpf(olhar,alvo_olhar,1.-exp(-dt*5.))
	girar(s,"peito",Vector3.UP,giro*.012)
	girar(s,"cabeca",Vector3.UP,(giro-atraso)*.032+olhar)
	for lado:String in ["E","D"]: girar(s,"braco"+lado,Vector3.FORWARD,-atraso*.009)
	if pequeno:
		for j in 8: girar(s,"cauda"+str(j+1),Vector3.UP,-atraso*.008)
	if nome=="parado":return
	var fase:=ap.current_animation_position/ap.current_animation_length
	var ciclos:Array=JANELAS[nome]
	# Quando a cápsula sobe antes do pé que ficou no degrau de baixo, distribui
	# o desnível no quadril antes de resolver os dois joelhos. Ao transferir a
	# carga, a bacia volta gradualmente à altura prevista pelo clipe.
	var baixa:=0.
	for k in 2:
		var t:=fposmod(fase-ciclos[k]+.3,1.)-.3
		var p:=pernas[k]
		if p.ativo and t>=0. and t<=circulo_fim(nome,ciclos[2]):
			var h:float=deslocamento.y-p.p.y
			baixa=maxf(baixa,h-(.009 if pequeno else .019))
	baixa=minf(baixa,.052 if pequeno else .128)
	desce_quadril=lerpf(desce_quadril,baixa,1.-exp(-dt*(58. if baixa>desce_quadril else 19.)))
	if desce_quadril>.00001:
		var quadril:int=indices["quadril"]
		var pose:=s.get_bone_global_pose(quadril)
		pose.origin+=s.global_basis.inverse()*Vector3.DOWN*desce_quadril
		s.set_bone_global_pose(quadril,pose)
	for k in 2:
		var fim:float=circulo_fim(nome,ciclos[2])
		var t:=fposmod(fase-ciclos[k]+.3,1.)-.3
		contato(s,pernas[k],t,fim)

func circulo_fim(nome:String,duracao:float)->float:
	return .10 if pequeno and nome=="correr" else duracao

func contato(s:Skeleton3D,p:Dictionary,t:float,fim:float):
	var folga:=.038
	if t< -folga or t>fim+.072:
		p.ativo=false
		return
	var origem:Vector3=s.global_transform*s.get_bone_global_pose(p.d)*p.sola
	var peso:=smoothstep(-folga,0.,t)*(1.-smoothstep(fim,fim+.072,t))
	if not p.ativo or t<0.:
		p.ativo=t>=0.
		var q:=PhysicsRayQueryParameters3D.create(origem+Vector3.UP*.18,origem-Vector3.UP*.26,1)
		if anim.personagem is CollisionObject3D:q.exclude=[anim.personagem.get_rid()]
		var hit:=s.get_world_3d().direct_space_state.intersect_ray(q)
		p.p=Vector3(origem.x,anim.personagem.global_position.y,origem.z)
		p.n=Vector3.UP
		if hit and hit.normal.y>.65:
			p.p=hit.position
			p.n=hit.normal
	var inv:=s.global_transform.affine_inverse()
	var alvo:Vector3=inv*(p.p-origem+s.global_position)
	var a:=s.get_bone_global_pose(p.a)
	var b:=s.get_bone_global_pose(p.b)
	var c:=s.get_bone_global_pose(p.c)
	var d:=s.get_bone_global_pose(p.d)
	# Deixa o calcanhar rodar, mas encaixa o plano da sola na inclinação da rampa.
	var up:Vector3=(inv.basis*p.n).normalized()
	var inclina:=Basis(Quaternion(Vector3.UP,up))
	var base:Vector3=d*p.sola
	var tornozelo:=base+alvo+inclina*(c.origin-base)
	var dir:=a.origin.direction_to(tornozelo)
	var l1:=a.origin.distance_to(b.origin)
	var l2:=b.origin.distance_to(c.origin)
	var dist:=clampf(a.origin.distance_to(tornozelo),absf(l1-l2)+.0001,l1+l2-.0001)
	var proj:=(l1*l1-l2*l2+dist*dist)/(2.*dist)
	var dobra:=(b.origin-a.origin).slide(dir)
	if dobra.length_squared()<.000001: dobra=Vector3.BACK.slide(dir)
	var joelho:=a.origin+dir*proj+dobra.normalized()*sqrt(maxf(0.,l1*l1-proj*proj))
	var correcao:=tornozelo-(a.origin+dir*dist)
	# Distribui a extensão residual entre os segmentos para não soltar o apoio.
	correcao=correcao.limit_length(.024 if pequeno else .048)
	joelho+=correcao*.5
	tornozelo=a.origin+dir*dist+correcao
	var da:=Quaternion(a.origin.direction_to(b.origin),a.origin.direction_to(joelho))
	var db:=Quaternion(b.origin.direction_to(c.origin),joelho.direction_to(tornozelo))
	a.basis=Basis(Quaternion.IDENTITY.slerp(da,peso))*a.basis
	b.basis=Basis(Quaternion.IDENTITY.slerp(db,peso))*b.basis
	b.origin=b.origin.lerp(joelho,peso)
	c.origin=c.origin.lerp(tornozelo,peso)
	c.basis=Basis.IDENTITY.slerp(inclina,peso)*c.basis
	s.set_bone_global_pose(p.a,a)
	s.set_bone_global_pose(p.b,b)
	s.set_bone_global_pose(p.c,c)
