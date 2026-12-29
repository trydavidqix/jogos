extends SceneTree
# So o mico. O menino tem esqueleto proprio desde 27/12 e e medido, com limites mais apertados, em correr_ual.gd.
# Pontos locais solidários à sola, amostrados depois de todos os modificadores.
const OSSOS="raiz quadril coluna peito ombroD bracoD antebracoD maoD dedosD anelar1D anelar2D indicador1D indicador2D medio1D medio2D minimo1D minimo2D polegar1D polegar2D ombroE bracoE antebracoE maoE dedosE anelar1E anelar2E indicador1E indicador2E medio1E medio2E minimo1E minimo2E polegar1E polegar2E pescoco cabeca coxaD canelaD peD bicoD coxaE canelaE peE bicoE"
const CLIPES="acenar acordar andar boiar cair comer conversar correr costas dancar escalar levar nadar nao parado pegar planar pousar saltar sentado sentar sim trotar"
const CARAS="neutro feliz rir surpreso assustado triste zangado sono piscar A O E I U MBP FV L"
const ESFORCO=["sentado","pegar","pousar","saltar","nadar","acordar","acenar","escalar","levar","correr"]
var n:=0
var erros:=0
func ver(ok:bool,msg:String):
	n+=1
	if not ok:
		erros+=1
		print("FALHA ",msg)

func _initialize():
	iniciar.call_deferred()

func iniciar():
	for id in ["mico"]:
		var corpo:=CharacterBody3D.new()
		root.add_child(corpo)
		var m:=ModeloPersonagem.new()
		m.name="Corpo"
		m.modelo=load("res://personagens/"+id+".glb")
		corpo.add_child(m)
		if FileAccess.file_exists(OS.get_environment("BUSSOLA_PROVA")+"/"+id+".bin"): preload("res://testes/identidade.gd").new().avaliar(id,m,ver)
		else: print("NAO MEDIDO identidade do ",id,": falta a malha aprovada em BUSSOLA_PROVA")
		var s:=m.esqueleto
		for osso in OSSOS.split(" "): ver(s.find_bone(osso)>=0,osso)
		if id=="mico":
			for i in 10: ver(s.find_bone("cauda"+str(i+1))>=0,"cauda")
		ver(s.get_bone_count()<=80,id+" ossos")
		var anim:=Animador.new()
		corpo.add_child(anim)
		anim.set_process(false)
		var ap:=anim.reprodutor
		ap.callback_mode_process=AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
		for c in CLIPES.split(" "): ver(ap.has_animation(c),id+" "+c)
		var tris:=0
		var superf:=0
		var baixos:=0
		var face:MeshInstance3D
		var dobras:MeshInstance3D
		for malha:MeshInstance3D in m.find_children("*","MeshInstance3D",true,false):
			if malha.find_blend_shape_by_name("piscar")>=0: face=malha
			if malha.find_blend_shape_by_name("dobra_canelaE")>=0: dobras=malha
			for i in malha.mesh.get_surface_count():
				var interno:Dictionary=malha.mesh.get("_surfaces")[i]
				var lods:Array=interno.get("lods",[])
				if lods.size()>0: baixos+=1
				print(malha.name," LODs ",lods.size()/2)
				var dados:=malha.mesh.surface_get_arrays(i)
				superf+=1
				tris+=dados[Mesh.ARRAY_INDEX].size()/3
				var w:PackedFloat32Array=dados[Mesh.ARRAY_WEIGHTS]
				var ok:bool=w.size()==4*dados[0].size()
				for j in range(0,w.size(),4):
					if absf(w[j]+w[j+1]+w[j+2]+w[j+3]-1.)>.0001: ok=false
				ver(ok,id+" pesos")
				var lado_certo:=true
				var ossos:PackedInt32Array=dados[Mesh.ARRAY_BONES]
				var verts:PackedVector3Array=dados[0]
				for v in verts.size():
					var ponto:=verts[v]
					if absf(ponto.x)<.09 and id=="menino" or absf(ponto.x)<.050 and id=="mico": continue
					for j in 4:
						if w[4*v+j]<.33: continue
						var osso:=String(malha.skin.get_bind_name(ossos[4*v+j]))
						if osso.ends_with("E" if ponto.x<0 else "D"): lado_certo=false
				ver(lado_certo,id+" pesos do outro lado")
		print(id," ",tris," tri, ",superf," superficies")
		ver(baixos>0,id+" LOD de distância")
		ver(tris<= (70000 if id=="menino" else 60000) and superf<=4 and tris>0,id+" orcamento")
		ver(face!=null and m.get("cara")!=null,id+" precisa de cara e palpebras moveis")
		if face and m.get("cara")!=null:
			for nome in CARAS.split(" "):
				m.cara.expressao(nome,0.)
				if nome=="neutro": continue
				var k:=face.find_blend_shape_by_name(nome)
				ver(k>=0 and face.get_blend_shape_value(k)>.99,id+" "+nome)
				if k>=0:
					var f:PackedVector3Array=face.mesh.surface_get_blend_shape_arrays(0)[k][0]
					var base:PackedVector3Array=face.mesh.surface_get_arrays(0)[0]
					var dif:=0
					for j in f.size():
						if (f[j]-base[j]).length()>.0002: dif+=1
					ver(dif>8,id+" geometria "+nome)
			m.cara.expressao(&"neutro",0.)
			m.cara.falar("Oi, vamos!",1.)
			var mudou:=false
			for i in 12:
				m.cara._atualizar(.1)
				if face.get_blend_shape_value(face.find_blend_shape_by_name("O"))>.2:mudou=true
			ver(mudou and face.get_blend_shape_value(face.find_blend_shape_by_name("O"))<.001,id+" termina a fala")
			m.cara.olhar(Vector2.LEFT)
			m.cara._atualizar(.25)
			ver(face.get_blend_shape_value(face.find_blend_shape_by_name("direita"))>.9,id+" olhar")
		ver(dobras!=null,id+" apoios de volume nas dobras")
		if dobras:
			var base:PackedVector3Array=dobras.mesh.surface_get_arrays(0)[0]
			var formas:=dobras.mesh.surface_get_blend_shape_arrays(0)
			for lado in ["E","D"]:
				for parte in ["braco","antebraco","coxa","canela"]:
					var osso:String=parte+lado
					var k:=dobras.find_blend_shape_by_name("dobra_"+osso)
					ver(k>=0,id+" dobra "+osso)
					if k<0: continue
					var vv:PackedVector3Array=formas[k][0]
					var maior:=0.
					for j in vv.size():maior=maxf(maior,base[j].distance_to(vv[j]))
					ver(maior>.00045 and maior<.007,id+" volume "+osso+" em mm "+str(1000*maior))
			ap.play("sentado",0.)
			ap.seek(ap.current_animation_length*.46,true)
			await process_frame
			await process_frame
			ver(dobras.get_blend_shape_value(dobras.find_blend_shape_by_name("dobra_canelaD"))>.18,id+" joelho em flexão")
		for c in ESFORCO:
			ap.play(c)
			ap.seek(ap.current_animation_length*.46,true)
			var ok:=true
			for i in s.get_bone_count():
				var p:=s.get_bone_global_pose(i)
				if not p.is_finite() or p.basis.determinant()<.01: ok=false
			ver(ok,id+" pose "+c)
			# Testemunhas anatômicas de interpenetração profunda. Não substituem
			# a inspeção dos contornos nas imagens de cada pose.
			for letra in ["E","D"]:
				var a:=s.get_bone_global_pose(s.find_bone("mao"+letra)).origin
				var cab:=s.get_bone_global_pose(s.find_bone("cabeca"))
				var rest:=s.get_bone_global_rest(s.find_bone("cabeca"))
				var q:=rest*cab.affine_inverse()*a
				var centro:=Vector3(0,1.076,-.023) if id=="menino" else Vector3(0,.50,-.012)
				ver(q.distance_to(centro)>(.061 if id=="menino" else .042),id+" mão dentro da cabeça "+c)
			for osso in ["canela","pe","mao"]:
				var e:=s.get_bone_global_pose(s.find_bone(osso+"E")).origin
				var d:=s.get_bone_global_pose(s.find_bone(osso+"D")).origin
				var folga:float={"canela":.070,"pe":.06,"mao":.038}[osso]
				ver(e.distance_to(d)>folga*(.50 if id=="mico" else 1.),id+" colisão "+osso+" "+c)
		for c in ["andar","correr"]:
			await medir(id,corpo,s,anim,c)
		# Na vila, 2,6 m/s já seleciona trote. Exercitar também a corrida plena.
		await medir(id,corpo,s,anim,"trotar",2.6)
		await medir(id,corpo,s,anim,"correr",5.6 if id=="menino" else 6.4)
		corpo.queue_free()
		await process_frame
	print("TESTES PRINCIPAIS ",n,", falhas ",erros)
	quit(1 if erros else 0)

func medir(id:String,corpo:CharacterBody3D,s:Skeleton3D,anim:Animador,c:String,ritmo:=0.):
	var ap:=anim.reprodutor
	var vel:float=(1.1 if id=="menino" else .70) if c=="andar" else (5.0 if id=="menino" else 3.1)
	if ritmo>0.:vel=ritmo
	corpo.velocity=Vector3.FORWARD*vel
	anim._atualizar_reproducao(c,vel)
	ap.play(c,0.,1.)
	ap.seek(0,true)
	var dur:=ap.current_animation_length
	var amostras:=[[],[]]
	var superficie:=[[],[]]
	var contato:=[[],[]]
	var reais:=[[],[]]
	var pico_real:=0.
	var mc:MeshInstance3D=corpo.find_children("*","MeshInstance3D",true,false)[0]
	var dados:=mc.mesh.surface_get_arrays(0)
	for k in 2:
		var b:=s.find_bone(["bicoE","bicoD"][k])
		var ponto:=s.get_bone_global_rest(b).origin
		ponto.y=0.
		var melhor:=INF
		var v:=-1
		var pts:PackedVector3Array=dados[0]
		for i in pts.size():
			var d:=ponto.distance_to(pts[i])
			if d<melhor: v=i;melhor=d
		for i in 4:
			var j:int=4*v+i
			var w:float=dados[Mesh.ARRAY_WEIGHTS][j]
			if w<=0.:continue
			var ix:int=dados[Mesh.ARRAY_BONES][j]
			var bone:=s.find_bone(mc.skin.get_bind_name(ix))
			if bone<0: bone=mc.skin.get_bind_bone(ix)
			contato[k].append([bone,mc.skin.get_bind_pose(ix)*pts[v],w])
	var ps:=[0,0]
	var pior:=0.
	var baixo:=INF
	var alto:=-INF
	var apoios:=0
	for k in 2:
		var b:=s.find_bone(["bicoE","bicoD"][k])
		ps[k]=b
	var ultimos:=[Transform3D.IDENTITY,Transform3D.IDENTITY]
	var vezes:=[0]
	var observar:=func():
		vezes[0]+=1
		for k in 2:
			ultimos[k]=s.get_bone_global_pose(ps[k])
			var p:=Vector3.ZERO
			for cota:Array in contato[k]:
				p+=(s.get_bone_global_pose(cota[0])*cota[1])*cota[2]
			reais[k]=s.global_transform*p
	s.skeleton_updated.connect(observar)
	s.modifier_callback_mode_process=Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_MANUAL
	for j in 961:
		var dt:=dur/(240.*ap.speed_scale)
		corpo.position+=corpo.velocity*dt
		ap.advance(dt)
		s.advance(dt)
		await process_frame
		for k in 2:
			var fase:=ap.current_animation_position/dur
			var inicio:float=[.10,.60][k] if c=="andar" else [.05,.60][k]
			if c=="trotar": inicio=[.04,.54][k]
			var janela:=.38 if c=="andar" else (.10 if id=="mico" else .13)
			if c=="trotar":janela=.14
			var ativo:=fase>=inicio and fase<=inicio+janela
			if not ativo:
				amostras[k].clear()
				superficie[k].clear()
				continue
			var b:int=ps[k]
			var r:=s.get_bone_global_rest(b)
			var p:=s.global_transform*Transform3D(ultimos[k])*(r.affine_inverse()*(r.origin-Vector3.UP*r.origin.y))
			if j<240: continue
			if amostras[k].is_empty(): apoios+=1
			baixo=minf(baixo,p.y)
			alto=maxf(alto,p.y)
			var xz:=Vector2(p.x,p.z)
			for q:Vector2 in amostras[k]: pior=maxf(pior,q.distance_to(xz))
			amostras[k].append(xz)
			var sapato:=Vector2(reais[k].x,reais[k].z)
			for q:Vector2 in superficie[k]:pico_real=maxf(pico_real,q.distance_to(sapato))
			superficie[k].append(sapato)
	s.skeleton_updated.disconnect(observar)
	ver(vezes[0]>=960,"modificadores avaliados "+str(vezes[0]))
	print("%s %s %.2f m/s: %.3f cm (%s apoios) altura %.1f..%.1f mm"%[id,c,vel,pior*100.,apoios,baixo*1000.,alto*1000.])
	print("  vertice real da sola %.3f cm"%(pico_real*100.))
	ver(pico_real<.015,id+" superficie material "+c)
	ver(apoios>=6 and pior<.015,id+" sola "+c)
	await process_frame
