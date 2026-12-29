extends SceneTree
# Parede a z=0. Distância medida com as cápsulas da vila, depois de move_and_slide.
const JOGO = preload("res://mundo/jogo.gd")
const PASSO = 1.0 / 60.0
const LIMITE = .020
var n := 0
var erros := 0
var parede: StaticBody3D

func ver(ok: bool, msg: String):
	n += 1
	if not ok:
		erros += 1
		print("FALHA ", msg)

func _initialize():
	iniciar.call_deferred()

func iniciar():
	parede = StaticBody3D.new()
	parede.add_to_group("escalavel")
	var col := CollisionShape3D.new()
	var caixa := BoxShape3D.new()
	caixa.size = Vector3(80, 100, 2)
	col.shape = caixa
	parede.position = Vector3(0, 0, -1)
	parede.add_child(col)
	root.add_child(parede)
	for pequeno in [true, false]:
		await ensaiar(pequeno)
	print("TESTES ESCALAR ", n, ", falhas ", erros)
	quit(1 if erros else 0)

func ensaiar(pequeno: bool):
	var id := "mico" if pequeno else "menino"
	var p: CharacterBody3D = Companheiro.new() if pequeno else Jogador.new()
	p.add_child(JOGO._capsula(.16 if pequeno else .24, .60 if pequeno else 1.2))
	JOGO.veste(p, "res://personagens/"+id+".glb", Color.BROWN, .5, 1.)
	p.position.z = .49
	root.add_child(p)
	p.set_physics_process(false)
	var a: Animador = p.get_node("Animador")
	a.set_process(false)
	var ap := a.reprodutor
	ap.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
	var s: Skeleton3D = a.corpo.esqueleto
	s.modifier_callback_mode_process = Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_MANUAL
	var pele := Pele.new(a.corpo, s)
	originais(id,ap)
	for i in 20:
		await physics_frame
		p.velocity = Vector3.FORWARD * (1.4 if pequeno else 1.5)
		p.move_and_slide()
	var dist := p.position.z
	print(id, " distância medida ", dist)
	ver(absf(dist - (.16 if pequeno else .24)) < .003, "parede")
	if pequeno:
		for estado in [Companheiro.Estado.PARADO, Companheiro.Estado.ANDANDO, Companheiro.Estado.SENTADO]:
			p.set("estado",estado)
			p.set("velocidade_plana",.5 if estado == Companheiro.Estado.ANDANDO else 0.)
			a._process(PASSO)
			ver(a.clipe_logico == {0:"parado",1:"andar"}.get(estado,"sentar"),"sem metadados "+str(estado)+" "+a.clipe_logico)
		p.set_meta("escalada","parede")
		p.set_meta("escalada_vel",Vector2.UP * -4.2)
	else:
		p.set("estado", Jogador.Estado.ESCALANDO)
		p.velocity = Vector3.UP * 3.2
	a._process(PASSO)
	ver(a.clipe_logico == "escalar",id+" subir")
	var ciclo := ap.get_animation("escalar")
	for nome in (["escalar","escalar_parado","subir_borda"] if pequeno else ["escalar"]):
		ver(ap.has_animation(nome),id+" "+nome)
		if not ap.has_animation(nome): continue
		var cl := ap.get_animation(nome)
		if nome=="subir_borda":
			ver(is_equal_approx(cl.length,.28) and cl.loop_mode==Animation.LOOP_NONE, "duração borda")
		else:
			var laco := cl.loop_mode == Animation.LOOP_LINEAR
			for i in cl.get_track_count():
				var fim := cl.track_get_key_count(i)-1
				var v: Variant = cl.track_get_key_value(i,0)
				var u: Variant = cl.track_get_key_value(i,fim)
				if v is Quaternion: laco = laco and absf(v.dot(u)) > .99999
				elif v is Vector3: laco = laco and v.distance_to(u) < .0001
			ver(laco, id+" laco "+nome)
	var perto := Vector4.ONE*INF
	var fundo := Vector4.ONE*(-INF)
	ap.play("escalar",0)
	for i in 40:
		ap.seek(ciclo.length*i/40.,true)
		var apoios := pele.frente(s,p)
		for j in 4:
			perto[j] = minf(perto[j],apoios[j].z)
			fundo[j] = maxf(fundo[j],apoios[j].z)
	print(id, " intervalo da pele em mm, mãos E/D e pés E/D ", perto*1000., " a ",fundo*1000.)
	for j in 4:
		ver(absf(perto[j])<=LIMITE,id+" apoio real "+str(j))
	for dir: Vector2 in [Vector2(0,1), Vector2(0,-1), Vector2(1,0), Vector2(-1,0),Vector2(.6,.8), Vector2.ZERO]:
		medir_ciclo(p,a,pele,dir*(4.2 if pequeno else 3.2),id)
	if pequeno:
		pouso(a,p,pele)
		await controle_real(p,a,pele)
	p.queue_free()
	await process_frame

func originais(id: String, ap: AnimationPlayer):
	# A troca da biblioteca só pode acontecer na instância. A outra continua
	# vendo o mesmo arquivo e as mesmas trilhas dos outros 22 clipes.
	var arquivo := "res://personagens/"+id+".glb"
	var modelo: Node = load(arquivo).instantiate()
	var fonte: AnimationPlayer = modelo.find_children("*","AnimationPlayer",true,false).front()
	var total := 0
	for nome in fonte.get_animation_list():
		if nome=="escalar": continue
		ver(ap.has_animation(nome) and ap.get_animation(nome)==fonte.get_animation(nome),id+" original "+nome)
		total += 1
	ver(total>=22 and not fonte.has_animation("subir_borda"),"biblioteca isolada")
	var base := ProjectSettings.globalize_path("res://")+"../prova/arteFinal/"+id+".glb"
	if FileAccess.file_exists(base):
		var antes := FileAccess.get_file_as_bytes(base)
		ver(not antes.is_empty() and antes==FileAccess.get_file_as_bytes(arquivo), id+" GLB byte a byte")
	print(id," clipes originais preservados além de escalar ",total)
	modelo.free()

func pouso(a: Animador, p: Companheiro, pele: Pele):
	var ap := a.reprodutor
	var s: Skeleton3D = a.corpo.esqueleto
	var pior := 0.
	var baixo := INF
	var altura := 0.
	var ancora := [Vector3.ZERO,Vector3.ZERO]
	var ponto := [-1,-1]
	p.set_meta("escalada","borda")
	p.position = Vector3(0,0,.16)
	a._process(PASSO)
	for j in 121:
		var t := j/120.
		p.position = Vector3(0,.65*smoothstep(0.,.65,t),.16-.42*smoothstep(.45,1.,t))
		ap.seek(t*.28,true)
		pele.frente(s,p)
		baixo = minf(baixo,-pele.profundidade(p,.61))
		if j<112: continue
		for k in [2,3]:
			var h := INF
			for i in pele.pontos[k].size():
				var v := pele.ponto(k,i)+p.position
				if v.y<h:
					h = v.y
					if j==112:
						ponto[k-2] = i
						ancora[k-2] = v
			altura = maxf(altura,absf(h-.61))
			pior = maxf(pior,ancora[k-2].distance_to(pele.ponto(k,ponto[k-2])+p.position))
	print("Borda densa, penetração %.2f mm, apoio no alto %.2f mm, deslize %.2f mm"%[-baixo*1000.,altura*1000.,pior*1000.])
	ver(baixo>=-.0005, "quina livre no arco inteiro")
	ver(pior<=LIMITE and altura<=LIMITE,"pés ficam no topo")

# O ensaio de integração também usa a cópia do controle quando estiver disponível.
func controle_real(p: Companheiro, a: Animador, pele: Pele):
	var fonte := ""
	for caminho in ["res://companheiro/controle_mico.gd","res://jogador/controle_mico.gd",ProjectSettings.globalize_path("res://")+"../escalada/controle_mico.gd"]:
		if FileAccess.file_exists(caminho):
			fonte = FileAccess.get_file_as_string(caminho)
			break
	if fonte.is_empty():
		print("Sem cópia de controle_mico.gd. Somente ensaio de metadados.")
		return
	var script := GDScript.new()
	script.source_code = fonte
	if script.reload() != OK:
		ver(false,"ler o controle do mico")
		return
	var c: Node = script.new()
	root.add_child(c)
	c.configurar(p,null)
	var ap := a.reprodutor
	var s: Skeleton3D = a.corpo.esqueleto
	p.position = Vector3(0,47.,.47)
	p.set_meta("escalada","")
	a._process(PASSO)
	await physics_frame
	ver(c._tentar_iniciar_escalada(Vector3.FORWARD,false),"parede escalável do controle")
	var topo := false
	var pior := 0.
	var pior_parede := 0.
	var inicio := 0.
	var contei := 0
	var palma := [[],[]]
	var ponta := [-1,-1]
	var arrasto := 0.
	for i in 94:
		await physics_frame
		if c.subindo_borda(): c._processar_subida_borda(PASSO)
		elif c.escalando: c._processar_escalada(PASSO,Vector2.UP,false,false)
		p.set_meta("escalada","borda" if c.subindo_borda() else ("parede" if c.escalando else ""))
		p.set_meta("escalada_vel",Vector2(0,c.velocidade_escalar) if c.escalando else Vector2.ZERO)
		if a.has_method("_physics_process"): a._physics_process(PASSO)
		a._process(PASSO)
		ap.advance(0.)
		var pontas := pele.frente(s,p)
		if c.subindo_borda():
			if not topo: inicio = p.position.y
			topo = true
			contei += 1
			ver(a.clipe_logico == "subir_borda", "subida da borda")
			var u: float = c._topo_t
			var baixo := pele.profundidade(p,50.)
			pior = maxf(pior,baixo)
			if u>=.17 and u<=.36:
				for k in 2:
					if palma[k].is_empty(): ponta[k] = pele.indices[k]
					var v := pele.ponto(k,ponta[k])+p.position
					for q: Vector3 in palma[k]: arrasto = maxf(arrasto,q.distance_to(v))
					palma[k].append(v)
					pior_parede = maxf(pior_parede,absf(v.z))

		elif c.escalando:
			var u := ap.current_animation_position/ap.current_animation_length
			for k in 4:
				if absf(wrapf(u+[0.,.5,.30,.80][k],-.5,.5))<=.065:
					pior_parede = maxf(pior_parede,absf(pontas[k].z))
		else: break
	print("Controle, borda a %.1f mm em %d poses, pé final %.3f, penetra %.2f mm, apoio %.2f mm"%[(50.-inicio)*1000,contei,p.position.y,pior*1000,pior_parede*1000])
	print("Apoio no remate %.2f mm de deslize"%[arrasto*1000.])
	ver(arrasto<=LIMITE,"palmas não escorregam na quina")
	ver(topo and contei==17 and p.position.y>=49.99 and p.position.z<-.20,"puxar para o topo")
	ver(pior<=.001 and pior_parede<=LIMITE,"alcance e passagem da quina")
	ver(a.clipe_logico not in ["subir_borda","escalar_parado","escalar"] and ap.speed_scale>0.,"soltar o controle")
	c.queue_free()

func medir_ciclo(p: CharacterBody3D, a: Animador, pele: Pele, v: Vector2, id: String):
	var mico := p is Companheiro
	var ap := a.reprodutor
	var s: Skeleton3D = a.corpo.esqueleto
	var andando := v.length()>.01
	var deslocamento := Vector3(v.x,v.y,0)
	var duracao := (.84 if mico else 1.12) / v.length() if andando else 2.8
	var dt := duracao/80.
	var ini := p.position
	if mico: p.set_meta("escalada_vel",v)
	p.velocity = deslocamento
	p.position = ini
	var rastros := [[],[],[],[]]
	var alvos := [-1,-1,-1,-1]
	var pior := 0.
	var maximo := 0.
	var minimo := INF
	var contagem := Vector4i.ZERO
	var sentido := signf(v.y if absf(v.y)>=absf(v.x) else v.x)
	var inicio := 0.
	var volta := 0.
	var tail := Vector3.ZERO
	var move := 0.
	for i in 101:
		p.position += deslocamento*dt
		a._process(dt)
		ap.advance(0.)
		var t := ap.current_animation_position/ap.current_animation_length
		if i == 0:
			inicio = t
			ver(a.clipe_logico == ("escalar" if andando else "escalar_parado"), id+" "+str(v)+" clipe")
		if i == 20 and andando: volta = wrapf(t-inicio,-.5,.5)
		var apoios := pele.frente(s,p)
		if mico:
			var ponta := s.get_bone_global_pose(s.find_bone("cauda10")).origin
			if i==0: tail = ponta
			move = maxf(move,tail.distance_to(ponta))
		for k in 4:
			minimo = minf(minimo,apoios[k].z)
			var u := wrapf(t+[0.,.5,.30,.80][k],-.5,.5)
			if andando and absf(u)>(.065 if mico else .10001):
				rastros[k].clear()
				continue
			contagem[k] += 1
			if rastros[k].is_empty(): alvos[k] = pele.indices[k]
			var alvo: Vector3 = pele.ponto(k,alvos[k])+p.position
			maximo = maxf(maximo,absf(alvo.z))
			for outro: Vector3 in rastros[k]:
				pior = maxf(pior,alvo.distance_to(outro))
			rastros[k].append(alvo)
	var r := id+" "+str(v)
	print("%s folga %.2f..%.2f mm, deslize %.2f mm"%[r,minimo*1000,maximo*1000,pior*1000])
	if andando: ver(absf(volta-.25*sentido)<.001,r+" cadência e sentido")
	if mico: ver(move>.015,r+" cauda")
	for k in 4: ver(contagem[k]>=9,r+" sem amostras "+str(k))
	ver(minimo>=-.0005 and maximo<=LIMITE,r+" distância")
	ver(pior<=LIMITE,r+" deslize")
	p.position = ini

# Reconstrói os vértices com as quatro influências da malha importada,
# incluindo polegares, dedos e bicos. Os centros dos ossos não são o contato.
class Pele:
	var pontos := [[],[],[],[]]
	var ossos := []
	func _init(modelo: Node, s: Skeleton3D):
		for mc: MeshInstance3D in modelo.find_children("*","MeshInstance3D",true,false):
			if mc.find_blend_shape_by_name("dobra_canelaE")<0 and (not OssosBussola.ual(s) or mc.find_blend_shape_by_name("piscar")>=0): continue
			var dados := mc.mesh.surface_get_arrays(0)
			var pos: PackedVector3Array = dados[0]
			var pesos: PackedFloat32Array = dados[Mesh.ARRAY_WEIGHTS]
			var ids: PackedInt32Array = dados[Mesh.ARRAY_BONES]
			var grupos := []
			for i in mc.skin.get_bind_count():
				var nome := String(mc.skin.get_bind_name(i))
				var k := -1
				for raiz in ["mao","dedos","indicador","medio","anelar","minimo","polegar","bico","pe"]:
					if nome.begins_with(raiz) and nome.right(1) in ["E","D"]:
						k = (2 if raiz in ["pe","bico"] else 0) + int(nome.ends_with("D"))
				if OssosBussola.ual(s):
					for l in ["E","D"]:
						for base in ["mao","pe","bico"]:
							if nome==OssosBussola.nome(s,base+l): k=(0 if base=="mao" else 2)+int(l=="D")
						for dedo in OssosBussola.DEDOS:
							for falange in [1,2,3]:
								if nome==OssosBussola.nome(s,dedo+str(falange)+l): k=int(l=="D")
				grupos.append(k)
				ossos.append([s.find_bone(nome),mc.skin.get_bind_pose(i)])
			for v in pos.size():
				var pesos_apoio := 0.
				var grupo := -1
				for j in 4:
					var k: int = grupos[ids[4*v+j]]
					if k<0 or pesos[4*v+j]<=0: continue
					grupo = k
					pesos_apoio += pesos[4*v+j]
				if grupo<0 or pesos_apoio<.5: continue
				var ponto := [pos[v]]
				for j in 4:
					if pesos[4*v+j]>0:
						ponto.append(ids[4*v+j])
						ponto.append(pesos[4*v+j])
				pontos[grupo].append(ponto)
	var indices := [0,0,0,0]
	var mat: Array[Transform3D] = []
	func ponto(grupo: int, j: int) -> Vector3:
		var vert: Array = pontos[grupo][j]
		var pos := Vector3.ZERO
		for i in range(1,vert.size(),2):
			pos += (mat[vert[i]] * vert[0]) * vert[i+1]
		return pos
	func profundidade(p: Node3D, altura: float) -> float:
		var invasao := 0.
		for k in 4:
			for j in pontos[k].size():
				var v := ponto(k,j)+p.position
				invasao = maxf(invasao,minf(-v.z,altura-v.y))
		return invasao
	func frente(s: Skeleton3D, p: Node3D) -> Array[Vector3]:
		mat.clear()
		var transformacao := p.global_transform.affine_inverse() * s.global_transform
		for o in ossos:
			mat.append(transformacao * s.get_bone_global_pose(o[0]) * o[1])
		var res: Array[Vector3] = []
		for k in 4:
			var melhor := Vector3(0,0,INF)
			for j in pontos[k].size():
				var pos := ponto(k,j)
				if pos.z < melhor.z:
					melhor = pos
					indices[k] = j
			res.append(melhor + p.global_position)
		return res
