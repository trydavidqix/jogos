extends SceneTree
# Uma rampa e uma soleira. O apoio testado é o pivô de sola no modificador.
# O deslocamento da superfície deformada em terreno plano é testado em correr_principais.
var feitos:=0
var falhas:=0

func _initialize():
	iniciar.call_deferred()

func ver(ok:bool,msg:String):
	feitos+=1
	if not ok:
		falhas+=1
		print("FALHA ",msg)

func iniciar():
	for id:String in ["menino","mico"]:
		for tipo:String in ["rampa","degrau","alto"]:
			await exercitar(id,tipo)
	print("TESTES APOIOS ",feitos,", falhas ",falhas)
	quit(1 if falhas else 0)

func exercitar(id:String,tipo:String):
	var rampa:=tipo=="rampa"
	var palco:=Node3D.new()
	root.add_child(palco)
	var piso:=StaticBody3D.new()
	palco.add_child(piso)
	var passo:=.088 if id=="menino" else .040
	if tipo=="alto":passo=.17 if id=="menino" else .082
	var ang:=.108 if id=="menino" else .074
	var limite:=.65 if id=="menino" else .39
	for j in (1 if rampa else 2):
		var caixa:=BoxShape3D.new()
		caixa.size=Vector3(4.,.20,20.)
		var suporte:=CollisionShape3D.new()
		suporte.shape=caixa
		suporte.position=Vector3(0,-.10+(passo if j else 0.),(10. if not j else -10.)-limite)
		if rampa:
			suporte.rotation.x=ang
			suporte.position=suporte.basis*Vector3(0,-.1,0)
		piso.add_child(suporte)
	var corpo:=CharacterBody3D.new()
	palco.add_child(corpo)
	var m:=ModeloPersonagem.new()
	m.name="Corpo"
	m.modelo=load("res://personagens/"+id+".glb")
	corpo.add_child(m)
	var anim:=Animador.new()
	corpo.add_child(anim)
	anim.set_process(false)
	var ap:=anim.reprodutor
	var s:=m.esqueleto
	var v:=1.1 if id=="menino" else .7
	anim._atualizar_reproducao("andar",v)
	ap.callback_mode_process=AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
	ap.play("andar",0.)
	ap.seek(0.,true)
	s.modifier_callback_mode_process=Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_MANUAL
	var delta:=ap.current_animation_length/(ap.speed_scale*120.)
	var sola:=[Vector3.ZERO,Vector3.ZERO]
	var apoio:=s.get_node("Apoio")
	s.skeleton_updated.connect(func():
		for k in 2:
			var p:Dictionary=apoio.pernas[k]
			sola[k]=s.global_transform*s.get_bone_global_pose(p.d)*p.sola)
	await physics_frame
	var n:=0
	var cima:=0
	var erro:=0.
	var deriva:=0.
	var trava:=[Vector3.INF,Vector3.INF]
	for j in 372:
		corpo.position.z-=delta*v
		var d:=-corpo.position.z
		corpo.position.y=d*tan(ang) if rampa else passo*smoothstep(limite-.15,limite+.15,d)
		ap.advance(delta)
		s.advance(delta)
		await process_frame
		for k in 2:
			var p:Dictionary=apoio.pernas[k]
			if not p.ativo or j<3:
				trava[k]=Vector3.INF
				continue
			var fase:=fposmod(ap.current_animation_position/ap.current_animation_length-[.10,.60][k],1.)
			if fase>.38:continue
			var pt:Vector3=sola[k]
			if not trava[k].is_finite():
				trava[k]=pt
				n+=1
				if -pt.z>limite:cima+=1
			deriva=maxf(deriva,pt.distance_to(trava[k]))
			var alvo:float=-pt.z*tan(ang) if rampa else (passo if -pt.z>=limite else 0.)
			if absf(pt.y-alvo)>.007 and j%5==0:print("apoio ",j," k ",k," fase ",fase," pivô ",pt," base ",corpo.position," chão ",alvo," apoio ",p.p)
			erro=maxf(erro,absf(pt.y-alvo))
	print("%s %s %d apoios, deriva %.2f mm, erro vertical %.2f mm"%[id,tipo,n,deriva*1000.,erro*1000.])
	ver(n>=5 and cima>0 and cima<n,id+" passou pelos dois lados")
	ver(deriva<.015,id+" deriva em "+tipo)
	ver(erro<.015,id+" toca o chão em "+tipo)
	palco.queue_free()
	await process_frame
