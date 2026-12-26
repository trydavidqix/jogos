extends SkeletonModifier3D
## Mantém a seção da manga, do ombro, da calça e dos joelhos durante a dobra.
## Usa a rotação relativa ao descanso e mantém o clipe original intacto.
var animacao:AnimationPlayer
var indices:={}
var pequeno:=false
var mistura:=Vector4.ZERO
var pontos:Array[Dictionary]=[]
var malha:MeshInstance3D

func ligar(m:MeshInstance3D,clipes:AnimationPlayer):
	malha=m
	var s:=get_skeleton()
	animacao=clipes
	pequeno=s.find_bone("cauda1")>=0
	for j in s.get_bone_count():indices[s.get_bone_name(j)]=j
	for i in m.get_blend_shape_count():
		var nome:=String(m.mesh.get_blend_shape_name(i))
		if not nome.begins_with("dobra_"):continue
		var osso:=s.find_bone(nome.trim_prefix("dobra_"))
		var repouso:=s.get_bone_rest(osso).basis.get_rotation_quaternion()
		pontos.append({"osso":osso,"forma":i,"repouso":repouso,"valor":0.0})

func _process_modification_with_delta(_dt:float):
	var s:=get_skeleton()
	for p in pontos:
		var rot:=s.get_bone_pose_rotation(p.osso)
		var d:=rot.angle_to(p.repouso)
		var alvo:=smoothstep(.15,1.95,d)
		if absf(alvo-p.valor)>.002:
			malha.set_blend_shape_value(p.forma,alvo)
			p.valor=alvo
	if animacao:separar(s,_dt)
	if not pequeno and s.get_bone_count()==44:_folga(s)

# Abertura da manga e apoio das mãos em poses com muita flexão.
# O valor vem do gesto. Misturar em segundos evita um salto na troca de clipe.
func separar(s:Skeleton3D,dt:float):
	var gesto:=animacao.assigned_animation
	var alvo:=Vector4.ZERO
	if pequeno:
		if gesto in [&"saltar",&"acordar",&"acenar",&"levar"]:
			alvo.w=1.
		if gesto==&"acenar":alvo.x=.22
	else:
		match gesto:
			&"sentado",&"sentar":
				var dobra:=smoothstep(.72,1.31,s.get_bone_pose_rotation(indices["coxaE"]).angle_to(s.get_bone_rest(indices["coxaE"]).basis.get_rotation_quaternion()))
				alvo=Vector4(.24,.32,.201,0.)*dobra
			&"acenar":alvo.x=.18
			&"pousar":
				var cotovelo:=s.get_bone_global_pose(indices["antebracoE"]).origin
				var joelho:=s.get_bone_global_pose(indices["canelaE"]).origin
				alvo.x=.55*(1.-smoothstep(.10,.23,cotovelo.distance_to(joelho)))
	mistura=mistura.lerp(alvo,1.-exp(-dt*38.)) if animacao.is_playing() else alvo
	if mistura.length_squared()<.000001:return
	for lado in ["E","D"]:
		var sinal:=1. if lado=="E" else -1.
		var abrir:=mistura.x if lado=="E" else mistura.y
		if abrir<.0001:continue
		var i:int=indices["braco"+lado]
		var t:=s.get_bone_global_pose(i)
		t.basis=Basis(Vector3.BACK,sinal*abrir)*t.basis
		s.set_bone_global_pose(i,t)
		if mistura.z>.0001:
			i=indices["antebraco"+lado]
			t=s.get_bone_global_pose(i)
			t.basis=Basis(Vector3.UP,-sinal*mistura.z)*Basis(Vector3.LEFT,mistura.z)*t.basis
			s.set_bone_global_pose(i,t)
	if pequeno and mistura.w>.0001:afastar_cauda(s,mistura.w)

# Curva da cauda passa por trás das patas e respeita o piso. Preserva
# o comprimento de cada segmento e a rotação do clipe ao redor dele.
func afastar_cauda(s:Skeleton3D,peso:float):
	var originais:Array[Transform3D]=[]
	for i in 10:originais.append(s.get_bone_global_pose(indices["cauda"+str(i+1)]))
	var inicio:=originais[0].origin
	var quadril:=s.get_bone_global_pose(indices["quadril"]).origin
	var limite:=quadril.z-.185
	# A raiz descansa no sacro. Quando o quadril gira para trás o primeiro
	# segmento acompanha a base das costas antes de descrever a curva.
	var enruga:=1.-smoothstep(-.04,.002,inicio.y-quadril.y)
	var alto:=smoothstep(.10,.18,quadril.y)
	var centro:=Vector3(quadril.x,quadril.y+clampf(inicio.x-quadril.x,-.012,.013)-.005,quadril.z-.126)
	inicio=inicio.lerp(centro,enruga*peso*alto)
	var ultimo:=Vector3.ZERO
	for i in 9:
		var proximo:=originais[i+1].origin
		var v:=proximo-originais[i].origin
		var desvio:=proximo
		desvio.z=minf(desvio.z,limite)
		desvio.y=maxf(.045,desvio.y)
		var dir:=inicio.direction_to(desvio)
		# Quando o mico se ergue do chão, a ponta não pode dobrar para dentro.
		if i>0:
			var curva:=ultimo.angle_to(dir)
			if curva>1.18:dir=ultimo.slerp(dir,1.18/curva)
		var passo:=v.normalized().slerp(dir,peso)
		ultimo=passo
		var t:=originais[i]
		t.origin=inicio
		t.basis=Basis(Quaternion(v.normalized(),passo))*t.basis
		s.set_bone_global_pose(indices["cauda"+str(i+1)],t)
		inicio+=passo*v.length()

# Folga para a largura real das mangas. Mede as posições depois da mistura,
# inclusive quando o jogador pausou o AnimationPlayer para amostrar uma ação.
func _folga(s:Skeleton3D):
	var eixo:=(s.get_bone_global_pose(indices.peito).basis*s.get_bone_global_rest(indices.peito).basis.inverse()).orthonormalized()
	var pelve:=(s.get_bone_global_pose(indices.quadril).basis*s.get_bone_global_rest(indices.quadril).basis.inverse()).orthonormalized()
	var quadril:=s.get_bone_global_pose(indices.quadril).origin
	var peito:=s.get_bone_global_pose(indices.peito).origin
	var topo:=s.get_bone_global_pose(indices.cabeca).origin
	var cabeca:=topo+eixo*Vector3(0.,.115,-.024)
	var pescoco:=topo+eixo*Vector3(0.,.035,-.012)
	var nado:=smoothstep(.45,.87,absf(eixo.y.z))
	for l in ["E","D"]:
		var lado:=1. if l=="E" else -1.
		var i:int=indices["coxa"+l]
		var j:int=indices["canela"+l]
		var coxa:=s.get_bone_global_pose(i)
		var k:=s.get_bone_global_pose(j)
		var joelho:=k.origin
		var pe:int=indices["pe"+l]
		var apoio:=s.get_bone_global_pose(pe)
		var bota:=apoio.origin
		var fora:=pelve.x*lado
		var espaco:=(joelho-quadril).dot(fora)
		# Quando a coxa sobe junto ao peito, a direção livre é para fora
		# e para a frente. Impede a dobra extrema de passar pelo cós.
		var junto:=smoothstep(.04,.115,(joelho-coxa.origin).dot(pelve.y))*smoothstep(.25,.13,(joelho-coxa.origin).dot(pelve.z))
		var torax:=smoothstep(.24,.125,joelho.distance_to(peito))
		var evitar:=maxf(junto,torax)*smoothstep(.23,.35,quadril.y)
		if evitar>.001:
			var aberto:=(fora*.55+pelve.z*.79+pelve.y*.17).normalized()
			var rot:=Quaternion(coxa.origin.direction_to(joelho),aberto)
			coxa.basis=Basis(Quaternion.IDENTITY.slerp(rot,evitar*.91))*coxa.basis
			s.set_bone_global_pose(i,coxa)
			k=s.get_bone_global_pose(j)
			joelho=k.origin
			espaco=(joelho-quadril).dot(fora)
			bota=s.get_bone_global_pose(indices["pe"+l]).origin
		var alta:=smoothstep(-.116,.01,(joelho-coxa.origin).dot(pelve.y))
		# Evita que as duas barras se misturem no recolhimento das pernas.
		if alta>0. and espaco<.076:
			var alvo:=joelho+fora*(.076-espaco)*alta
			var giro:=Basis(Quaternion(coxa.origin.direction_to(joelho),coxa.origin.direction_to(alvo)))
			coxa.basis=giro*coxa.basis
			s.set_bone_global_pose(i,coxa)
			k=s.get_bone_global_pose(j)
			joelho=k.origin
			bota=s.get_bone_global_pose(indices["pe"+l]).origin
		var alcance:=coxa.origin.distance_to(bota)
		if alcance<.197:
			# Em flexão máxima sobra a espessura da bota entre canela e quadril.
			var dir:=joelho.direction_to(bota)
			var suporte:=coxa.origin.direction_to(joelho)
			var polo:=dir.slide(suporte)
			if polo.length()<.05:polo=-pelve.z.slide(suporte)
			var giro:=Quaternion(dir,(-suporte*.679+polo.normalized()*.734).normalized())
			k.basis=Basis(Quaternion.IDENTITY.slerp(giro,1.-smoothstep(.134,.197,alcance)))*k.basis
			s.set_bone_global_pose(j,k)
		# Em apoio, girar só o polo do joelho. O tornozelo e a sola
		# ficam onde o clipe os apoiou, inclusive ao sentar no chão.
		var alvo_pe:=s.get_bone_global_pose(pe)
		var chao:=(1.-smoothstep(.127,.177,apoio.origin.y))*smoothstep(.08,.15,quadril.y)
		if chao>0. and alvo_pe.origin.distance_squared_to(apoio.origin)>.00000001:
			var alvo:=alvo_pe.origin.lerp(apoio.origin,chao)
			var eixo_pe:=coxa.origin.direction_to(alvo)
			var a:=coxa.origin.distance_to(joelho)
			var b:=joelho.distance_to(alvo_pe.origin)
			var d:=clampf(coxa.origin.distance_to(alvo),absf(a-b)+.0001,a+b-.0001)
			var u:=(a*a-b*b+d*d)/(2.*d)
			var polo:=(joelho-coxa.origin).slide(eixo_pe).normalized()
			var dobra:=coxa.origin+eixo_pe*u+polo*sqrt(maxf(0.,a*a-u*u))
			coxa.basis=Basis(Quaternion(coxa.origin.direction_to(joelho),coxa.origin.direction_to(dobra)))*coxa.basis
			k.basis=Basis(Quaternion(joelho.direction_to(alvo_pe.origin),dobra.direction_to(alvo)))*k.basis
			k.origin=dobra
			joelho=dobra
			s.set_bone_global_pose(i,coxa)
			s.set_bone_global_pose(j,k)
			s.set_bone_global_pose(pe,alvo_pe.interpolate_with(apoio,chao))
		var palma:int=indices["dedos"+l]
		var descanso:=s.get_bone_rest(palma).basis.get_rotation_quaternion()
		var q:=s.get_bone_pose_rotation(palma)
		var flexao:=descanso.angle_to(q)
		if flexao>.17:
			s.set_bone_pose_rotation(palma,descanso.slerp(q,.17/flexao))
		var art:int=indices["antebraco"+l]
		var flex:=s.get_bone_pose_rotation(art)
		var init:=s.get_bone_rest(art).basis.get_rotation_quaternion()
		var diferenca:=init.angle_to(flex)
		if diferenca>2.42:
			s.set_bone_pose_rotation(art,init.slerp(flex,2.42/diferenca))
		# Limitar apenas a flexão do pulso, mantendo a torção que orienta a palma.
		var punho:int=indices["mao"+l]
		var mao:=s.get_bone_global_pose(punho)
		var direcao_mao:=mao.origin.direction_to(s.get_bone_global_pose(palma).origin)
		var direcao_braco:=s.get_bone_global_pose(art).origin.direction_to(mao.origin)
		var angulo_mao:=direcao_mao.angle_to(direcao_braco)
		if angulo_mao>1.33:
			var correcao_mao:=Quaternion(direcao_mao,direcao_braco)
			mao.basis=Basis(Quaternion.IDENTITY.slerp(correcao_mao,1.-1.33/angulo_mao))*mao.basis
			s.set_bone_global_pose(punho,mao)
		var braco:int=indices["braco"+l]
		var ombro:=s.get_bone_global_pose(braco)
		var x:=eixo.x*lado
		# Na cambalhota o cotovelo quase tangencia o joelho por cima.
		# Deslocá-lo pela normal à coxa evita puxar o braço para fora.
		var pos_cotovelo:=s.get_bone_global_pose(art).origin
		var prox:=Geometry3D.get_closest_point_to_segment(pos_cotovelo,coxa.origin,joelho)
		var dif:=pos_cotovelo-prox
		if dif.length()<.151 and dif.length()>.001:
			var objetivo:=prox+dif.normalized()*.151
			var abrir:=Quaternion(ombro.origin.direction_to(pos_cotovelo),ombro.origin.direction_to(objetivo))
			ombro.basis=Basis(abrir)*ombro.basis
			s.set_bone_global_pose(braco,ombro)
		var contato:=[Vector4(cabeca.x,cabeca.y,cabeca.z,.146),Vector4(pescoco.x,pescoco.y,pescoco.z,.099),
			Vector4(peito.x,peito.y,peito.z,.101),Vector4(quadril.x,quadril.y,quadril.z,.112)]
		for t in [0.,.33,.67,1.]:
			var p:=coxa.origin.lerp(joelho,t)
			contato.append(Vector4(p.x,p.y,p.z,.088))
		for tentativa in 3:
			var cotovelo:=s.get_bone_global_pose(indices["antebraco"+l]).origin
			var pulso:=s.get_bone_global_pose(indices["mao"+l]).origin
			var ponta:=s.get_bone_global_pose(palma).origin
			var medio:=s.get_bone_global_pose(indices["medio2"+l]).origin
			var ponta_dedo:=s.get_bone_global_pose(indices["anelar2"+l]).origin
			var indice:=s.get_bone_global_pose(indices["indicador2"+l]).origin
			var minimo:=s.get_bone_global_pose(indices["minimo2"+l]).origin
			var polegar:=s.get_bone_global_pose(indices["polegar2"+l]).origin
			var pontos:=[cotovelo,cotovelo.lerp(pulso,.5),pulso,pulso.lerp(ponta,.5),ponta,medio,ponta_dedo,indice,minimo,polegar]
			var maior:=0.
			var correcao:=Quaternion.IDENTITY
			for r in 10:
				var p:Vector3=pontos[r]
				var raio:float=[.051,.055,.057,.044,.051,.056,.055,.042,.043,.049][r]
				var falta:=0.
				for obstaculo:Vector4 in contato:
					var v:=p-Vector3(obstaculo.x,obstaculo.y,obstaculo.z)
					var limite:=raio+obstaculo.w
					var d:=v.length()
					if d>=limite:continue
					var dx:=v.dot(x)
					var largura:=sqrt(maxf(0.,limite*limite-v.length_squared()+dx*dx))
					falta=maxf(falta,(largura-dx)*smoothstep(0.,.012,limite-d))
				if nado>.0 and r>=2 and (p-peito).dot(eixo.y)>.147:
					falta=maxf(falta,nado*(.088-(p-peito).dot(x)))
				if falta<.0002:continue
				var direcao:=p-ombro.origin
				var giro:=Quaternion(direcao.normalized(),(direcao+x*falta).normalized())
				var angulo:=giro.get_angle()
				if angulo>maior:
					maior=angulo
					correcao=giro
			if maior<.002:break
			ombro.basis=Basis(Quaternion.IDENTITY.slerp(correcao,minf(1.,.52/maior)))*ombro.basis
			s.set_bone_global_pose(braco,ombro)

