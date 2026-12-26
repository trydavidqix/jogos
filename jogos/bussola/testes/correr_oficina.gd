extends SceneTree
var n:=0
var falhas:=0
var jogo
var b:Jogador
var entradas:=0
var saidas:=0
var aberturas:=0
var efeitos:Array[StringName]=[]
var enquadrado:=true
var bloqueio:=""

func _initialize() -> void:
	call_deferred("_rodar")

func confere(ok:bool,descricao:String) -> void:
	n+=1
	if not ok:
		falhas+=1
		print("FALHOU ",descricao)

func quadros(k:int) -> void:
	for i in k: await physics_frame

func local() -> Vector3:
	return jogo.sala.to_local(b.global_position)

func andar(acao:StringName,quadros_max:int) -> void:
	Input.action_press(acao)
	for i in quadros_max:
		await physics_frame
		var c:Camera3D=jogo.sala.camera
		var r:=PhysicsRayQueryParameters3D.create(b.global_position+Vector3.UP,c.global_position,1,[b.get_rid(),jogo.dupla.mico.get_rid()])
		var livre:=b.get_world_3d().direct_space_state.intersect_ray(r).is_empty()
		var dentro:=absf(c.position.x)<4.4 and absf(c.position.z)<3.47 and c.position.y<3.
		if not livre or not dentro or c.is_position_behind(r.from):
			if enquadrado: bloqueio="%s lente %s, menino %s"%[acao,c.position,local()]
			enquadrado=false
	Input.action_release(acao)
	await quadros(12)

func apertar() -> void:
	Input.action_press("agir")
	await quadros(4)
	Input.action_release("agir")
	await quadros(3)

func tecla_voltar() -> void:
	var e:=InputEventKey.new()
	e.keycode=KEY_ESCAPE
	e.pressed=true
	root.push_input(e,true)
	await quadros(3)
	e.pressed=false
	root.push_input(e,true)
	await quadros(3)

func controle() -> void:
	for p in [true,false]:
		var j:=InputEventJoypadButton.new()
		j.button_index=JOY_BUTTON_X
		j.pressed=p
		Input.parse_input_event(j)
		await quadros(4)

func tocar(pos:Vector2) -> void:
	for p in [true,false]:
		var e:=InputEventScreenTouch.new()
		e.index=0
		e.position=pos
		e.pressed=p
		root.push_input(e,true)
		await quadros(3)

func _rodar() -> void:
	jogo=preload("res://oficina_pai/oficina.tscn").instantiate()
	root.add_child(jogo)
	b=jogo.dupla.menino
	jogo.entrou.connect(func(): entradas+=1)
	jogo.saiu.connect(func(): saidas+=1)
	jogo.porta_aberta.connect(func(): aberturas+=1)
	jogo.efeito.connect(func(id): efeitos.append(id))
	await quadros(20)
	confere(jogo.modo=="fora" and jogo.gesto.acao=="Abrir","entrada disponível na rua")
	await apertar()
	await quadros(53)
	confere(jogo.modo=="porta" and jogo.porta.chave.rotation.z<-.01,"a chave gira")
	await tecla_voltar()
	confere(not jogo.aberta and saidas==1 and aberturas==0 and livre(),"interromper a chave")
	await controle()
	await quadros(127)
	confere(jogo.porta.folha.rotation.y>.2 and jogo.porta.lingueta.position.x>-.98,"o ferrolho recolhe e a porta abre")
	await quadros(158)
	confere(entradas==1 and aberturas==1 and jogo.modo=="sala" and jogo.sala.camera.current,"entrou uma vez")
	confere(jogo.sala.ordem.visible and not jogo.sala.avesso.visible and jogo.sala.brasa.visible and jogo.sala.fogo.visible,"fornalha e sala em ordem")
	confere(jogo.dupla.pai.global_position.distance_to(b.global_position)<6. and not jogo.dupla.pai.is_physics_processing(),"ferreiro no interior")
	confere(efeitos.count(&"ferrolho")==1 and efeitos.count(&"dobradica")==1,"sons só por eventos")
	jogo.revirada(true)
	await quadros(12)
	confere(jogo.sala.avesso.visible and not jogo.sala.ordem.visible and not jogo.sala.brasa.visible and not jogo.sala.fogo.visible,"forja fria")
	confere(jogo.dupla.pai.global_position.distance_to(b.global_position)>50.,"pai fora da oficina")
	for id in jogo.MARCAS:
		var marca:Marker3D=jogo.get_node(NodePath(id))
		var p:=marca.global_position
		confere(marca.is_visible_in_tree() and livre_para_pista(p),"60 cm livres em "+id)
		var piso:=PhysicsRayQueryParameters3D.create(p+Vector3.UP*.1,p-Vector3.UP*.11,1)
		var contato:=b.get_world_3d().direct_space_state.intersect_ray(piso)
		confere(not contato.is_empty() and p.distance_to(contato.position)<.02,"apoio de "+id)
	jogo.aproximar(&"incorreta")
	confere(jogo.modo=="sala","ignora marcador inexistente")
	# Da entrada à bancada e de lá ao barril, só com ações do jogador.
	await andar(&"mover_frente",59)
	confere(jogo._proxima()==&"achado_menino","chega à bancada %s"%local())
	await apertar()
	await quadros(89)
	confere(foco(&"achado_menino"),"bancada centralizada")
	await controle()
	await quadros(82)
	confere(jogo.modo=="sala" and jogo.lente.perto==0. and b.is_physics_processing(),"devolve o controle e a câmera")
	await andar(&"mover_tras",44)
	await andar(&"mover_esquerda",117)
	confere(jogo._proxima()==&"achado_mico","chega atrás do barril %s"%local())
	await tocar(jogo.gesto.area.get_center())
	await quadros(94)
	confere(foco(&"achado_mico"),"foco no chão por toque")
	await tecla_voltar()
	await quadros(87)
	confere(jogo.modo=="sala" and jogo.lente.perto==0.,"afasta com Esc")
	await andar(&"mover_direita",132)
	await andar(&"mover_tras",53)
	confere(enquadrado,"câmera com caminho livre "+bloqueio)
	confere(jogo.gesto.acao=="Sair","chega à porta pelo lado de dentro %s"%local())
	await apertar()
	confere(saidas==2 and livre(),"saída da oficina")
	await apertar()
	await quadros(15)
	confere(entradas==2 and aberturas==1,"reentrada sem repetir a chave")
	jogo.aproximar(&"achado_menino")
	await quadros(24)
	jogo.sair()
	jogo.sair()
	await quadros(10)
	confere(livre() and saidas==3,"sair no meio do foco devolve a dupla")
	jogo.entrar(jogo.porto)
	await quadros(15)
	jogo.revirada(false)
	await quadros(3)
	confere(jogo.sala.fogo.visible and not jogo.get_node("achado_mico").visible,"a ordem volta")
	testar_lente()
	jogo.sair()
	await quadros(5)
	confere(entradas==3 and saidas==4 and livre(),"ciclo sem duplicar sinais")
	await relogio()
	print("TESTES OFICINA %d, falhas %d"%[n,falhas])
	quit(1 if falhas else 0)

func testar_lente() -> void:
	# Sondagem geométrica separada do percurso. Descarta amostras dentro de móveis.
	var cilindro:=CylinderShape3D.new()
	cilindro.radius=.238
	cilindro.height=1.19
	var q:=PhysicsShapeQueryParameters3D.new()
	q.shape=cilindro
	q.exclude=[b.get_rid(),jogo.dupla.mico.get_rid()]
	var mundo:=b.get_world_3d().direct_space_state
	var pos:=b.global_position
	var c:Camera3D=jogo.sala.camera
	var pontos:=0
	var falhou:=0
	var exemplo:=""
	for x in 45:
		for z in 37:
			var p:Vector3=jogo.sala.to_global(Vector3((x-22)*.1917,.013,(z-18)*.182))
			q.transform=Transform3D(Basis.IDENTITY,p+Vector3.UP*.603)
			if not mundo.intersect_shape(q,1).is_empty(): continue
			b.global_position=p
			jogo.lente.seguir(b,0.,false)
			pontos+=1
			var r:=PhysicsRayQueryParameters3D.create(p+Vector3.UP*.919,c.global_position,1,q.exclude)
			var mirou:=c.is_position_in_frustum(p+Vector3.UP*1.202) and c.is_position_in_frustum(p+Vector3.UP*.307)
			if absf(c.position.x)>4.4 or absf(c.position.z)>3.448 or not mundo.intersect_ray(r).is_empty() or not mirou:
				falhou+=1
				if exemplo.is_empty(): exemplo="%s => %s, no quadro %s"%[local(),c.position,mirou]
	b.global_position=pos
	print("Câmera: ",pontos," pontos válidos")
	confere(pontos>240 and falhou==0,"câmera nos cantos, %d casos: %s"%[falhou,exemplo])

func foco(id:StringName) -> bool:
	var ponto:Vector3=jogo.get_node(NodePath(id)).global_position
	var c:Camera3D=jogo.sala.camera
	var raio:=PhysicsRayQueryParameters3D.create(ponto+Vector3.UP*.08,c.global_position,1)
	return b.get_world_3d().direct_space_state.intersect_ray(raio).is_empty() and jogo.marca_atual==id and jogo.lente.perto==1. and not c.is_position_behind(ponto) and c.global_basis.z.dot((c.global_position-ponto).normalized())>.992

func livre_para_pista(p:Vector3) -> bool:
	var q:=PhysicsShapeQueryParameters3D.new()
	var cilindro:=CylinderShape3D.new()
	cilindro.radius=.6
	cilindro.height=.601
	q.shape=cilindro
	q.transform=Transform3D(Basis.IDENTITY,p+Vector3.UP*.326)
	return b.get_world_3d().direct_space_state.intersect_shape(q).is_empty()

func livre() -> bool:
	return jogo.modo=="fora" and b.is_physics_processing() and jogo.dupla.mico.is_physics_processing() and jogo.dupla.pai.is_physics_processing() and jogo.porto.vila.camera.camera.current and jogo.porto.vila.camera.is_physics_processing() and jogo.dupla.sol.visible

func relogio() -> void:
	var tempo:=preload("res://ceu/hora.gd").new()
	var p:Node3D=jogo.porto
	var v:Node3D=p.vila
	var ceu:WorldEnvironment=v.find_children("*","WorldEnvironment",false,false)[0]
	var ambiente:=ceu.environment
	var sol:DirectionalLight3D=jogo.dupla.sol
	var luz:OmniLight3D=v.quarto.find_children("*","OmniLight3D",false,false)[0]
	var dia:=[sol.transform,sol.light_energy,sol.light_color,sol.shadow_enabled,sol.shadow_opacity,luz.light_color,luz.light_energy,luz.omni_range,luz.position]
	var materiais:Dictionary={}
	for m:Node in v.find_children("*","GeometryInstance3D",true,false): materiais[m]=m.material_override
	tempo.hora(p,1.,.51)
	await quadros(14)
	confere(tempo.atual>0. and tempo.atual<1.,"passagem gradual")
	await quadros(27)
	confere(tempo.atual==1. and ceu.environment!=ambiente and sol.shadow_enabled,"entardecer")
	tempo.hora(p,2.)
	var luzes:=v.find_children("*","Light3D",true,false)
	confere(tempo.atual==2. and not sol.shadow_enabled and luzes.size()<=6 and luzes.all(func(l):return not l.shadow_enabled),"luar sem sombras, %d luzes"%luzes.size())
	confere(luz.light_energy>dia[6] and v.quarto.get_node("Sotao").material_override!=materiais[v.quarto.get_node("Sotao")],"candeeiro e janela")
	tempo.hora(p,1.,.65)
	await quadros(11)
	tempo.hora(p,0.,.245)
	await quadros(31)
	confere(tempo.atual==0. and ceu.environment==ambiente and dia==[sol.transform,sol.light_energy,sol.light_color,sol.shadow_enabled,sol.shadow_opacity,luz.light_color,luz.light_energy,luz.omni_range,luz.position],"estado exato do dia")
	confere(materiais.keys().all(func(m):return materiais[m]==m.material_override),"mesmos materiais, inclusive mar e janelas")
	tempo.hora(p,2.,4.)
	tempo.hora(p,0.)
	confere(ceu.environment==ambiente and tempo.atual==0.,"interrupção antes do primeiro quadro")
