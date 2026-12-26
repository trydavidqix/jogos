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
