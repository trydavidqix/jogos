extends SkeletonModifier3D
## As âncoras vivem no mundo. A correção é feita depois da mistura, em metros.
const Mistura=preload("mistura.gd")
var motor:Mistura
var pernas:Array[Dictionary]=[]
var baixo:=0.
var ultima:=Vector3.INF
var espaco:=Transform3D.IDENTITY

func ligar(m):
	motor=m
	var s:=get_skeleton()
	for l in ["E","D"]:
		var ponta:=s.find_bone("bico"+l)
		var r:=s.get_bone_global_rest(ponta)
		pernas.append({a=s.find_bone("coxa"+l),b=s.find_bone("canela"+l),c=s.find_bone("pe"+l),
			d=ponta,sola=r.affine_inverse()*(r.origin-Vector3.UP*r.origin.y),
			ativo=false,p=Vector3.ZERO,n=Vector3.UP,delta=Vector3.ZERO,giro=Quaternion.IDENTITY,
			peso=0.,lado=1. if l=="E" else -1.})
	if motor.pequena:
		for l in ["E","D"]:
			var mao:=s.find_bone("mao"+l)
			var ponta:=s.find_bone("dedos"+l)
			var r:=s.get_bone_global_rest(ponta)
			var ponto:=s.get_bone_global_rest(mao).origin+Basis(Vector3.RIGHT,.56)*Vector3(0.,-.05,.008)
			pernas.append({a=s.find_bone("braco"+l),b=s.find_bone("antebraco"+l),c=mao,d=ponta,
				sola=r.affine_inverse()*ponto,ativo=false,p=Vector3.ZERO,n=Vector3.UP,
				delta=Vector3.ZERO,giro=Quaternion.IDENTITY,lado=1. if l=="E" else -1.,mao=true})

func _process_modification_with_delta(dt:float):
	if not is_instance_valid(motor.corpo) or dt<=0.:return
	var s:=get_skeleton()
	espaco=s.global_transform
	espaco.origin+=motor.anterior-motor.corpo.global_position
	if not motor.ativo or ultima.distance_to(espaco.origin)>.48:
		for p in pernas:
			p.ativo=false
			p.delta=Vector3.ZERO
			p.giro=Quaternion.IDENTITY
			p.erase("angulos")
		baixo=0.
	ultima=espaco.origin
	if not motor.ativo:return
	if motor.pequena and motor.peso_chao>.99 and motor.corpo.is_on_floor():
		# A cápsula pequena pode atravessar o piso durante um quadro na
		# descida. Referenciar a bacia ao plano real antes de resolver as
		# patas evita que os quatro membros absorvam essa penetração.
		var origem:=espaco.origin
		var raio:=PhysicsRayQueryParameters3D.create(origem+Vector3.UP*.10,origem-Vector3.UP*.10,
			motor.corpo.collision_mask,[motor.corpo.get_rid()])
		var piso:=s.get_world_3d().direct_space_state.intersect_ray(raio)
		if piso and piso.normal.y>.65:
			var h:=s.get_bone_global_pose(motor.quadril)
			h.origin.y+=clampf(piso.position.y-origem.y,-.015,.09)
			s.set_bone_global_pose(motor.quadril,h)
	if not motor.pequena and motor.atual in ["transpor","sair"]:
		var t:float=maxf(motor.corpo._topo_t,motor.corpo._saida_t)
		var w:=smoothstep(.02,.19,t)*(1.-smoothstep(.50,.73,t))
		if w>0.:
			_apoiar_maos(s,espaco.affine_inverse()*motor.corpo._quina,w)
		return
	var descer:=0.
	var ajuste:=0.
	var minimo:=-.035
	for i in pernas.size():
		var p:=pernas[i]
		var fase_apoio:=.5*i
		if motor.pequena:
			var galope:float=[-.04,.04,.46,.54][i]
			fase_apoio=galope if i>=2 else lerpf(fase_apoio,galope,motor.patas)
		var f:=fposmod(motor.fase+.5-fase_apoio,1.)-.5
		var fixo:=motor.velocidade<.03
		var firmar:=motor.peso_chao>.99 and (fixo or absf(f)<=motor.janela*.5)
		var ate:=-motor.janela*.5-f
		var preparar:=.22 if motor.pequena and (i>=2 or motor.patas>.98) else .12
		var chegada:=motor.peso_chao>.99 and not fixo and ate>0. and ate<preparar
		if i>=2 and motor.patas<.98:
			chegada=motor.peso_chao>.99 and motor.patas>.02 and (chegada or absf(f)<=motor.janela*.5)
			firmar=false
		var atual:=espaco*s.get_bone_global_pose(p.d)*Vector3(p.sola)
		if (firmar and not p.ativo) or chegada:
			var ponto:=atual
			if not motor.pequena and not fixo:
				# A sola filtrada ainda pode estar sob o quadril no arranque.
				# Projetar onde vai tocar, incluindo o avanço no quadro atual.
				var local:=espaco.affine_inverse()*ponto
				var centro_z:=.016-f*motor.passada
				local.z=clampf(local.z,centro_z-.034,centro_z+.034)
				# Na descida o calcanhar chega mais perto da bacia. Evita
				# esticar a canela de uma vez procurando chão à frente.
				var normal:=motor.corpo.get_floor_normal()
				var descida:=smoothstep(.015,.22,normal.dot(espaco.basis.z.normalized()))
				local.z-=descida*.064*smoothstep(0.,.16,centro_z)
				ponto=espaco*local
			if motor.pequena and (motor.patas>.98 or i>=2) and not fixo:
				# O centro da passada passa sob a cintura correspondente. Em
				# especial na troca de dois para quatro apoios, a mão ainda
				# está atrás do ombro e não serve de previsão do contato.
				var raiz:=s.get_bone_global_pose(p.a).origin
				var pulso:=s.get_bone_global_pose(p.c)
				var base:=s.get_bone_global_rest(p.c).basis.orthonormalized()
				if i>=2:base=Basis(Vector3.RIGHT,-.56)*base
				var desvio:=base*(pulso.affine_inverse()*(espaco.affine_inverse()*atual))
				var avanco:=minf(-f,motor.janela*.34)
				ponto=espaco*(raiz+desvio+Vector3(0.,0.,motor.passada*avanco))
				ponto.y=espaco.origin.y
			var q:=PhysicsRayQueryParameters3D.create(ponto+Vector3.UP*.24,ponto-Vector3.UP*.38,
				motor.corpo.collision_mask,[motor.corpo.get_rid()])
			var hit:=s.get_world_3d().direct_space_state.intersect_ray(q)
			if i>=2 and hit:
				var altura:float=(espaco*s.get_bone_global_pose(p.a).origin).y-hit.position.y
				p.proximidade=1.-smoothstep(.249,.336,altura)
				if altura>.264:
					chegada=p.proximidade>0.
					firmar=false
					if not chegada:hit.clear()
			if not hit.is_empty() and hit.normal.y>.65:
				p.n=hit.normal
				p.p=hit.position
				p.base=Basis(Quaternion(Vector3.UP,p.n))*espaco.basis.orthonormalized()*s.get_bone_global_rest(p.c).basis.orthonormalized()
				if i>=2:p.base=Basis(espaco.basis.x.normalized(),-.56)*p.base
				p.ativo=firmar
			else:
				firmar=false
				chegada=false
		if not firmar or atual.distance_to(p.p)>.32:p.ativo=false
		if p.ativo or chegada:
			var w:=1.-smoothstep(0.,preparar,ate) if chegada else 1.
			if chegada and i>=2:w*=motor.patas*p.get("proximidade",1.)
			p.delta=espaco.basis.inverse()*(p.p-atual)*w
			var apoio:Basis=p.base
			if motor.pequena and motor.patas>.98 and not fixo:
				# No galope, roda sobre a ponta apoiada. O calcanhar sobe
				# antes da saída, aliviando a rotação brusca da coxa.
				var rolagem:=smoothstep(1.7,5.6,motor.velocidade)
				var angulo:=lerpf(-.18,.39,smoothstep(-motor.janela*.50,motor.janela*.50,f))
				if i>=2:angulo*=.55
				apoio=Basis(espaco.basis.x.normalized(),angulo*rolagem)*apoio
			var r:Quaternion=(espaco.basis.inverse()*apoio*s.get_bone_global_pose(p.c).basis.inverse()).orthonormalized().get_rotation_quaternion()
			p.giro=Quaternion.IDENTITY.slerp(r,w)
			var a:=s.get_bone_global_pose(p.a).origin
			var b:=s.get_bone_global_pose(p.b).origin
			var c:=s.get_bone_global_pose(p.c).origin
			var centro:=espaco.affine_inverse()*atual
			var alvo:Vector3=centro+p.delta+p.giro*(c-centro)
			var falta:=a.distance_to(alvo)-a.distance_to(b)-b.distance_to(c)+.004
			descer=maxf(descer,falta*1.15)
			if p.ativo and not motor.pequena:
				var alcance_pleno:=a.distance_to(b)+b.distance_to(c)-.002
				var lateral:=Vector2(a.x-alvo.x,a.z-alvo.z).length_squared()
				minimo=maxf(minimo,a.y-alvo.y-sqrt(maxf(0.,alcance_pleno*alcance_pleno-lateral)))
			# Evita a singularidade de uma perna reta. Limita a velocidade do
			# joelho transferindo a diferença de alcance à bacia, sem soltar o pé.
			if p.has("flexao") and not fixo and not motor.pequena:
				var l1:=a.distance_to(b)
				var l2:=b.distance_to(c)
				var flex:=acos(clampf((a.distance_squared_to(alvo)-l1*l1-l2*l2)/(2.*l1*l2),-1.,1.))
				var limite:=dt*17.
				var ideal:=clampf(flex,p.flexao-limite,p.flexao+limite)
				var alcance:=l1*l1+l2*l2+2.*l1*l2*cos(ideal)
				var plano:=Vector2(a.x-alvo.x,a.z-alvo.z)
				var y:=sqrt(maxf(.001,alcance-plano.length_squared()))
				if not is_equal_approx(ideal,flex):
					ajuste=clampf(a.y-alvo.y-y,-.035,.135)*w
		else:
			var k:=1.-exp(-dt*29.)
			p.delta=p.delta.lerp(Vector3.ZERO,k)
			p.giro=p.giro.slerp(Quaternion.IDENTITY,k)
	baixo=lerpf(baixo,minf(.068 if motor.pequena else .135,descer),1.-exp(-dt*(70. if descer>baixo else 20.)))
	if ajuste!=0.:baixo=ajuste
	# A anca precisa estar ao alcance das duas solas, mesmo no primeiro
	# quadro da subida. Conservar o retorno amortecido ao liberar o apoio.
	if not motor.pequena:baixo=maxf(baixo,minf(.135,minimo))
	if absf(baixo)>.00001:
		var h:=s.get_bone_global_pose(motor.quadril)
		h.origin.y-=baixo
		s.set_bone_global_pose(motor.quadril,h)
	for p in pernas:
		if p.ativo or p.delta.length_squared()>.0000001 or p.giro.w<.99999:
			_resolver(s,p,dt)
		if motor.pequena or motor.peso_chao>.99:
			# Dissipa a correção ao tirar a pata, preservando o apoio firme.
			var limite:=24. if motor.pequena else 18.
			var ossos:=[p.a,p.b,p.c]
			var novas:=[]
			for i in 3:
				var q:=s.get_bone_pose_rotation(ossos[i])
				if not p.ativo and p.has("angulos"):
					var ultima_rot:Quaternion=p.angulos[i]
					var taxa:=14. if i==2 and p.has("mao") else limite
					var fator:=minf(1.,dt*taxa/maxf(.001,ultima_rot.angle_to(q)))
					q=ultima_rot.slerp(q,fator)
					s.set_bone_pose_rotation(ossos[i],q)
				novas.append(q)
			p.angulos=novas
		else:
			p.erase("angulos")
		var joelho:=s.get_bone_global_pose(p.b).origin
		p.flexao=(joelho-s.get_bone_global_pose(p.a).origin).angle_to(s.get_bone_global_pose(p.c).origin-joelho)

func _resolver(s:Skeleton3D,p:Dictionary,dt:float):
	var a:=s.get_bone_global_pose(p.a)
	var b:=s.get_bone_global_pose(p.b)
	var c:=s.get_bone_global_pose(p.c)
	var sola:=s.get_bone_global_pose(p.d)*Vector3(p.sola)
	var dedo:=c.affine_inverse()*sola
	var palma:=b.affine_inverse()*c.origin
	var tornozelo:Vector3=sola+p.delta+p.giro*(c.origin-sola)+Vector3.UP*baixo
	var dir:=a.origin.direction_to(tornozelo)
	var l1:=a.origin.distance_to(b.origin)
	var l2:=b.origin.distance_to(c.origin)
	var d:=clampf(a.origin.distance_to(tornozelo),absf(l1-l2)+.001,l1+l2-.001)
	if motor.pequena and p.ativo and p.has("flexao"):
		# Ao trocar de apoio no galope, evite esticar o cotovelo de uma
		# vez. A folga é de até 4% do membro, repartida pelos segmentos.
		var flex:=acos(clampf((d*d-l1*l1-l2*l2)/(2.*l1*l2),-1.,1.))
		var desejada:=clampf(flex,p.flexao-dt*23.,p.flexao+dt*23.)
		var alcance:=sqrt(maxf(0.,l1*l1+l2*l2+2.*l1*l2*cos(desejada)))
		var folga:=.04*(l1+l2)
		d+=clampf(alcance-d,-folga,folga)
	var x:=(l1*l1-l2*l2+d*d)/(2.*d)
	var polo:=Vector3(.18*p.lado,0.,1.).slide(dir).normalized()
	if p.has("mao"):polo=Vector3(.32*p.lado,.04,-1.).slide(dir).normalized()
	var j:=a.origin+x*dir+polo*sqrt(maxf(0.,l1*l1-x*x))
	var alvo:=a.origin+dir*d
	var ajuste:=(tornozelo-alvo).limit_length(.024)
	j+=ajuste*.5
	alvo+=ajuste
	a.basis=Basis(Quaternion(a.origin.direction_to(b.origin),a.origin.direction_to(j)))*a.basis
	b.basis=Basis(Quaternion(b.origin.direction_to(c.origin),j.direction_to(alvo)))*b.basis
	b.origin=j
	c.origin=alvo
	c.basis=Basis(p.giro)*c.basis
	if p.has("mao") and p.ativo and p.has("angulos"):
		# Limitar os três giros locais antes de fechar a cadeia. A palma
		# continua no pivô. O ombro alinha a cadeia inteira com esse ponto.
		var ombro:=s.get_bone_global_pose(s.get_bone_parent(p.a)).basis
		var r0:=_limitar(p.angulos[0],ombro.inverse()*a.basis,dt*19.)
		var r1:=_limitar(p.angulos[1],a.basis.inverse()*b.basis,dt*19.)
		var r2:=_limitar(p.angulos[2],b.basis.inverse()*c.basis,dt*14.)
		var braco:=s.get_bone_rest(p.b).origin
		var eixo:Vector3=espaco.affine_inverse()*p.p-a.origin
		var completo:=ombro*r0*(braco+r1*(palma+r2*dedo))
		# Se a distância exceder a folga, dobrar o cotovelo em torno
		# da própria articulação antes de repartir o pequeno resíduo.
		var alcance:=eixo.length()
		if absf(alcance-completo.length())>.007:
			var distal:=r1*(palma+r2*dedo)
			var alvo_flex:=acos(clampf((eixo.length_squared()-braco.length_squared()-distal.length_squared())/(2.*braco.length()*distal.length()),-1.,1.))
			var eixo_flex:=braco.cross(distal).normalized()
			if not eixo_flex.is_zero_approx():
				r1=Basis(eixo_flex,clampf(alvo_flex-braco.angle_to(distal),-dt*9.,dt*9.))*r1
				completo=ombro*r0*(braco+r1*(palma+r2*dedo))
		var alinhar:=Basis(Quaternion(completo.normalized(),eixo.normalized()))
		a.basis=alinhar*ombro*r0
		b.basis=a.basis*r1
		c.basis=b.basis*r2
		var diferenca:=eixo-alinhar*completo
		b.origin=a.origin+a.basis*braco+diferenca*.5
		c.origin=a.origin+eixo-c.basis*dedo
	s.set_bone_global_pose(p.a,a)
	s.set_bone_global_pose(p.b,b)
	s.set_bone_global_pose(p.c,c)

func _limitar(anterior:Quaternion,destino:Basis,maximo:float)->Basis:
	var q:=destino.orthonormalized().get_rotation_quaternion()
	return Basis(anterior.slerp(q,minf(1.,maximo/maxf(.001,anterior.angle_to(q)))))

func _apoiar_maos(s:Skeleton3D,quina:Vector3,peso:float):
	for l in ["E","D"]:
		var sinal:=1. if l=="E" else -1.
		var ia:=s.find_bone("braco"+l)
		var ib:=s.find_bone("antebraco"+l)
		var ic:=s.find_bone("mao"+l)
		var a:=s.get_bone_global_pose(ia)
		var b:=s.get_bone_global_pose(ib)
		var c:=s.get_bone_global_pose(ic)
		var alvo:=quina+Vector3(.165*sinal,.027,-.045)
		var dir:=a.origin.direction_to(alvo)
		var l1:=a.origin.distance_to(b.origin)
		var l2:=b.origin.distance_to(c.origin)
		var d:=clampf(a.origin.distance_to(alvo),.055,l1+l2-.001)
		var x:=(l1*l1-l2*l2+d*d)/(2.*d)
		var cotovelo:=a.origin+dir*x+Vector3(sinal,-.7,-1.).slide(dir).normalized()*sqrt(maxf(0.,l1*l1-x*x))
		var rot:=Quaternion(a.origin.direction_to(b.origin),a.origin.direction_to(cotovelo))
		a.basis=Basis(Quaternion.IDENTITY.slerp(rot,peso))*a.basis
		s.set_bone_global_pose(ia,a)
		b=s.get_bone_global_pose(ib)
		c=s.get_bone_global_pose(ic)
		rot=Quaternion(b.origin.direction_to(c.origin),b.origin.direction_to(alvo))
		b.basis=Basis(Quaternion.IDENTITY.slerp(rot,peso))*b.basis
		s.set_bone_global_pose(ib,b)
		c=s.get_bone_global_pose(ic)
		c.basis=c.basis.orthonormalized().slerp(Basis(Vector3.RIGHT,-1.55)*s.get_bone_global_rest(ic).basis.orthonormalized(),peso)
		s.set_bone_global_pose(ic,c)
