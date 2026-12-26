extends RefCounted
## Coordenadas locais da sala. Em exploração, sobe junto à parede da porta.
var sala:Node3D
var cam:Camera3D
var mira:=Vector3.ZERO
var obstrucao:=0.

func montar(s:Node3D) -> void:
	sala=s
	cam=s.camera

func olhar(de:Vector3,para:Vector3,fov:float,k:=1.) -> void:
	cam.position=cam.position.lerp(de,k)
	mira=mira.lerp(para,k)
	cam.fov=lerpf(cam.fov,fov,k)
	cam.look_at(sala.to_global(mira))
	if k>=1.: cam.reset_physics_interpolation()

func seguir(b:Jogador,dt:float) -> void:
	var p:=sala.to_local(b.global_position)
	var distancia:=maxf(.086,minf(6.584-p.z,3.92))
	var alto:=1.-smoothstep(.3,3.3,distancia)
	var lado:=smoothstep(.3,1.8,distancia)
	var olho:=Vector3(clampf(p.x*(1.-.094*lado),-4.78,4.78),2.29+.998*alto+p.y*.41,p.z+distancia)
	var alvo:=Vector3(p.x*.988,.741+p.y*.592,p.z-.41*lado)
	# Deixa livre a linha entre a lente e o rosto, mesmo atrás de um cliente.
	var rosto:=b.global_position+Vector3.UP*.985
	var raio:=PhysicsRayQueryParameters3D.create(rosto,sala.to_global(olho),1,[b.get_rid()])
	var hit:=sala.get_world_3d().direct_space_state.intersect_ray(raio)
	var limite:=0.
	if not hit.is_empty():
		limite=1.-clampf((rosto.distance_to(hit.position)-.28)/rosto.distance_to(raio.to),.06,1.)
	obstrucao=maxf(limite,move_toward(obstrucao,0.,dt*1.31))
	olho.y=minf(3.72,olho.y+obstrucao*2.7)
	olho.z-=distancia*obstrucao*.934
	# A rotação continua olhando para a frente mesmo no último passo junto à porta.
	olho.x=lerpf(olho.x,p.x,obstrucao)
	olhar(olho,alvo,61.,1. if dt<=0 else 1.-exp(-dt*17.))
	cam.position.z=maxf(cam.position.z,p.z+.05)
	cam.position.z=minf(cam.position.z,6.59)
	mira.z=minf(mira.z,cam.position.z-.074)
	cam.look_at(sala.to_global(mira))

func cozinhar(gesto:int,t:float,transicao:=0.) -> void:
	var p:=Vector3(3.16,.91,-5.57)
	var posicoes:=[Vector3(.103,.872,.643),Vector3(-.146,.771,.503),Vector3(-.096,.824,.593),Vector3(.047,.646,.688)]
	var alvos:=[Vector3(.077,.092,.119),Vector3(-.031,.109,.064),Vector3(.028,.115,.076),Vector3(.0,.074,.028)]
	var proximo:=mini(gesto+1,3)
	var delta:Vector3=posicoes[gesto].lerp(posicoes[proximo],transicao)
	var foco:Vector3=alvos[gesto].lerp(alvos[proximo],transicao)
	var k:=smoothstep(.84,2.1,t)
	olhar(p+Vector3(-.038,.866,2.334).lerp(delta,k),p+Vector3(0,.2,.885).lerp(foco,k),lerpf(52.,42.,k))

func aniversario(t:float,sopro:float) -> void:
	# Uma aproximação, pausa para soprar e abertura para as pétalas.
	var aberto:=1.-smoothstep(.4,6.86,t)+smoothstep(.36,4.98,sopro)
	var giro:=sin(t*.29)*.46
	var de:=Vector3(1.745+giro*.31,1.974,1.849).lerp(Vector3(-.85+1.48*sin(t*.21),2.26,5.485),aberto)
	var foco:=Vector3(.016,1.249,-.264).lerp(Vector3(.0,1.29,-.079),aberto)
	# O olhar passeia até os amigos e retorna à família antes de sair da cena.
	var visita:=smoothstep(5.3,10.6,sopro)*(1.-smoothstep(12.3,18.3,sopro))
	de=de.lerp(Vector3(-1.617,1.858,2.233),visita)
	foco=foco.lerp(Vector3(-3.136,1.046,-.359),visita)
	olhar(de,foco,lerpf(33.,49.,aberto)-visita*11.)
