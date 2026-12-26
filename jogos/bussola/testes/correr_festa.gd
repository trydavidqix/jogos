extends SceneTree
var n:=0
var falhas:=0
var jogo
var b:Jogador
var pratos:=0
var velas:=0
var finais:=0
var efeitos:Array[StringName]=[]
var enquadrado:=true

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
		enquadrado=enquadrado and absf(c.position.x)<5.22 and absf(c.position.z)<6.67 and c.position.y<3.96
		enquadrado=enquadrado and not c.is_position_behind(b.global_position+Vector3.UP)
		var r:=PhysicsRayQueryParameters3D.create(b.global_position+Vector3.UP,c.global_position,1,[b.get_rid()])
		enquadrado=enquadrado and b.get_world_3d().direct_space_state.intersect_ray(r).is_empty()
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
	jogo=preload("res://festa/festa.tscn").instantiate()
	root.add_child(jogo)
	b=jogo.palco.menino
	jogo.prato_pronto.connect(func(): pratos+=1)
	jogo.velas_apagadas.connect(func(): velas+=1)
	jogo.festa_acabou.connect(func(): finais+=1)
	jogo.efeito.connect(func(id): efeitos.append(id))
	await quadros(24)
	confere(jogo.modo=="sala" and jogo.sala.camera.current and b.is_on_floor(),"entrada na sala")
	confere(jogo.palco.povo.size()==6,"seis figurantes")
	for f in jogo.palco.povo: confere(f.triangulos>0 and f.triangulos<=6000,"orçamento %d"%f.id)
	# Caminha da porta até a avó, sem teletransporte.
	await andar(&"mover_frente",151)
	await andar(&"mover_direita",56)
	confere(jogo.pista()=="cozinhar","chegada ao fogão %s"%local())
	confere(enquadrado,"câmera entre a porta e o fogão")
	await apertar()
	confere(jogo.modo=="cozinha","cozinhar pela entrada agir")
	await quadros(139)
	Input.action_press("agir")
	await quadros(155)
	confere(jogo.gesto==1 and jogo.movimento<0.,"segurar não conta duas vezes")
	Input.action_release("agir")
	await quadros(5)
	await controle()
	await quadros(167)
	confere(jogo.gesto==2,"comando mexe o açaí")
	await tocar(jogo.convite.acao.get_center())
	await quadros(113)
	confere(jogo.modo=="prato" and pratos==1 and jogo.pronto,"toque na farinha, sinal de prato")
	for id in ["panela","mexer","farinha","prato"]: confere(efeitos.count(id)==1,id)
	if falhas==0: await aniversario()
	jogo.sair()
	await quadros(8)
	confere(jogo.modo=="fora" and jogo.palco.porto.vila.camera.camera.current,"saiu para o porto")
	confere(b.is_physics_processing() and jogo.palco.mico.is_physics_processing(),"dupla livre")
	for m in jogo.palco.porto.moradores: confere(m.is_physics_processing(),"voltou "+m.name)
	await apertar()
	confere(jogo.modo=="sala" and not jogo.sala.acesa,"reentrou pela porta")
	await interromper()
	await integrado()
	print("TESTES FESTA %d, falhas %d"%[n,falhas])
	quit(1 if falhas else 0)

func aniversario() -> void:
	await quadros(95)
	await apertar()
	confere(jogo.modo=="velas" and jogo.sala.acesa and jogo.sala.labaredas.is_visible_in_tree(),"festa ao entardecer")
	await apertar()
	await quadros(506)
	confere(velas==0 and jogo.pista()=="velas","aguarda o sopro sem prazo")
	await apertar()
	await quadros(99)
	confere(velas==1 and jogo.sala.confete.visible and not jogo.sala.labaredas.visible,"pétalas e velas")
	await apertar()
	await quadros(1280)
	confere(finais==1 and velas==1 and pratos==1,"sinais únicos na festa inteira")
	confere(jogo.modo=="sala" and b.is_physics_processing(),"controle devolvido")
	await andar(&"mover_tras",71)
	confere(jogo.pista()=="sair","chegou à saída %s"%local())
	confere(enquadrado,"câmera na volta até a porta")
	await apertar()
	confere(jogo.modo=="fora","saiu com agir")

func interromper() -> void:
	for i in jogo.prato.TIPOS.size():
		jogo.cozinhar(jogo.prato.TIPOS[i])
		await quadros(2)
		confere(jogo.prato.especie==i and jogo.prato.peixe.mesh.get_surface_count()==1,"espécie %d"%i)
		await tecla_voltar()
		confere(jogo.modo=="sala" and b.is_physics_processing(),"cancelou cozinha")
	jogo.comemorar()
	await quadros(173)
	var v:=velas
	var f:=finais
	await tecla_voltar()
	confere(velas==v+1 and finais==f+1,"pulou antes de soprar")
	confere(b.is_physics_processing() and jogo.modo=="sala","saltar não prende")
	jogo.festa(false)
	jogo.comemorar()
	await quadros(443)
	await controle()
	await quadros(161)
	confere(velas==v+2 and jogo.modo=="palmas","sopro com comando")
	await tocar(jogo.convite.pular.get_center())
	confere(finais==f+2 and velas==v+2,"toque para pular após o sopro")
	var p:=local()
	await andar(&"mover_esquerda",20)
	confere(local().distance_to(p)>.48 and jogo.modo=="sala","anda depois de saltar")
	jogo.sair()
	jogo.sair()
	confere(finais==f+2,"saída idempotente")


# Componente em Porto, sem criar um segundo porto nem depender da demonstração.
func integrado() -> void:
	var porto:Node3D=jogo.palco.porto
	jogo.set_physics_process(false)
	var comp:=preload("res://festa/festa.gd").new()
	porto.add_child(comp)
	var origem:Vector3=porto.get_node("Mae").global_position
	comp.entrar(porto)
	comp.entrar(porto)
	comp.festa(true)
	await quadros(6)
	confere(comp.sala.noite.visible and not comp.sala.dia.visible,"duas arrumações")
	comp.festa(false)
	await quadros(4)
	confere(comp.sala.dia.visible and not comp.sala.noite.visible,"desfaz decoração")
	var entradas:=get_first_node_in_group("entradas") as Entradas
	entradas.forcar_toque=true
	comp.cozinhar(&"dourada")
	await quadros(135)
	var botao:=entradas.get_node("ControlesToque/BotaoAgir") as Control
	await tocar(botao.get_global_rect().get_center())
	confere(comp.movimento>=0. and not Input.is_action_pressed("agir"),"botão nativo de toque")
	entradas.forcar_toque=false
	comp.sair()
	confere(porto.get_node("Mae").global_position.is_equal_approx(origem),"posição da família restaurada")
	confere(b.is_physics_processing() and comp.modo=="fora" and porto.vila.camera.camera.current,"sair durante a cozinha")
	comp.entrar(porto)
	comp.comemorar()
	await quadros(3)
	comp.sair()
	confere(b.is_physics_processing() and comp.modo=="fora" and porto.vila.camera.camera.current,"sair durante a festa")
	comp.queue_free()
	await quadros(6)
