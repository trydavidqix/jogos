extends SceneTree

var n := 0
var falhas := 0
var peixes := 0
var finais: Array[int] = []
const ARQUIVO := "user://prova_pesca_%d.cfg"
var jogo
var l

func _initialize() -> void:
	call_deferred("_rodar")

func confere(ok: bool, texto:String) -> void:
	n += 1
	if not ok:
		falhas += 1
		print("FALHOU ", texto)

func quadros(q: int) -> void:
	for i in q: await physics_frame

func esperar(fase: StringName, limite:=600) -> bool:
	for i in limite:
		if l.fase == fase: return true
		await physics_frame
	confere(false, "esperava %s, ficou %s em %s" % [fase,l.fase,jogo.menino.position])
	return false

func apertar(acao:=&"agir") -> void:
	Input.action_press(acao)
	await quadros(3)

func soltar(acao:=&"agir") -> void:
	Input.action_release(acao)
	await quadros(3)

func _rodar() -> void:
	jogo = preload("res://pesca/pesca.tscn").instantiate()
	jogo.arquivo = ARQUIVO % OS.get_process_id()
	root.add_child(jogo)
	jogo.pescou.connect(func(id, cm):
		confere(id in l.TIPOS and cm > 0, "peixe medido")
		peixes += 1)
	jogo.terminou.connect(func(q): finais.append(q))
	l = jogo.lance
	l.rng.seed = 925
	await quadros(20)
	# Vai da praça ao píer sem mudar a posição do jogador.
	await apertar(&"mover_frente")
	for i in 145:
		if i == 52: Input.action_press(&"mover_esquerda")
		if jogo.perto(): break
		await physics_frame
	Input.action_release(&"mover_esquerda")
	await soltar(&"mover_frente")
	confere(jogo.perto(), "chegou andando ao píer " + str(jogo.menino.position))
	if jogo.perto():
		await jogar()
		if not falhas: await outros_controles()
	cem_pescarias()
	Input.action_release(&"agir")
	if FileAccess.file_exists(jogo.arquivo): DirAccess.remove_absolute(ProjectSettings.globalize_path(jogo.arquivo))
	print("TESTES PESCA %d, falhas %d" % [n,falhas])
	quit(1 if falhas else 0)

func jogar() -> void:
	await apertar()
	if not await esperar(&"carrega"): return
	await quadros(79)
	confere(l.carga > .98, "recuou")
	await soltar()
	if not await esperar(&"espera"): return
	if not await esperar(&"morde"): return
	await quadros(430)
	confere(l.fase == &"morde", "a primeira espera")
	await apertar()
	if not await esperar(&"luta"): return
	await soltar()
	await quadros(445)
	confere(l.fase == &"luta", "primeira sem pressão")
	await apertar()
	if not await esperar(&"salto"): return
	if not await esperar(&"mostra"): return
	await soltar()
	if not await esperar(&"cesto"): return
	await quadros(56)
	var rumo:Vector3 = -jogo.menino.corpo.global_basis.z
	confere(rumo.dot((jogo.palco.cesto-jogo.menino.global_position).normalized())>.86, "virou para o cesto")
	if not await esperar(&"livre"): return
	confere(peixes == 1 and finais == [1], "sinais únicos")
	confere(jogo.palco.captura.visible and jogo.palco.captura.mesh != null, "peixe no cesto")
	var outro = jogo.Caderno.new()
	outro.arquivo = jogo.arquivo
	outro.ler()
	confere(outro.total == 1 and outro.recordes == jogo.caderno.recordes, "gravou")
	await quadros(12)
	await apertar()
	if not await esperar(&"carrega"): return
	await soltar()
	if not await esperar(&"voltou"): return
	if not await esperar(&"morde",130): return
	await apertar()
	confere(l.fase == &"luta","outra chance")
	var tecla := InputEventKey.new()
	tecla.keycode = KEY_ESCAPE
	tecla.pressed = true
	Input.parse_input_event(tecla)
	await quadros(4)
	await soltar()
	confere(l.fase == &"livre" and finais == [1,0] and peixes == 1, "sair sem duplicar")
	confere(jogo.menino.is_physics_processing(), "movimento ativo")
	confere(jogo.palco.elenco[1].is_physics_processing() and jogo.palco.elenco[2].is_physics_processing(), "todos voltam ao passeio")

func enviar(e: InputEvent, carregar: bool) -> void:
	e.pressed = carregar
	if e is InputEventScreenTouch: root.push_input(e,true)
	else: Input.parse_input_event(e)
	await quadros(3)

func outros_controles() -> void:
	var botao := InputEventJoypadButton.new()
	botao.button_index = JOY_BUTTON_Y
	await enviar(botao,true)
	await enviar(botao,false)
	confere(jogo.aberto, "caderno pelo controle")
	await enviar(botao,true)
	await enviar(botao,false)
	confere(not jogo.aberto, "fecha caderno pelo controle")
	jogo.objetivo(2)
	botao.button_index = JOY_BUTTON_X
	await enviar(botao,true)
	if not await esperar(&"carrega"): return
	await quadros(15)
	await enviar(botao,false)
	if not await esperar(&"morde"): return
	var t:float = l.tempo
	var c:=InputEventKey.new()
	c.keycode=KEY_C
	await enviar(c,true)
	await enviar(c,false)
	await quadros(250)
	confere(jogo.aberto and l.fase==&"morde" and l.tempo <= t+.05,"caderno congela mordida")
	await enviar(c,true)
	await enviar(c,false)
	var rato:=InputEventMouseButton.new()
	rato.position = Vector2(640,350)
	rato.button_index=MOUSE_BUTTON_LEFT
	await enviar(rato,true)
	confere(l.fase == &"luta","fisgou com o mouse")
	await enviar(rato,false)
	await quadros(4)
	await recolher()
	if not await esperar(&"pronto",450): return
	confere(peixes==2 and finais==[1,0],"continua até a meta")
	jogo.entradas.forcar_toque=true
	await quadros(4)
	var dedo:=InputEventScreenTouch.new()
	dedo.index=0
	dedo.position = jogo.entradas._btn_agir.get_global_rect().get_center()
	await enviar(dedo,true)
	confere(l.fase==&"carrega","segura no toque Agir")
	await enviar(dedo,false)
	jogo.entradas.forcar_toque=false
	if not await esperar(&"morde"): return
	await apertar()
	await recolher()
	if not await esperar(&"livre",450): return
	confere(finais==[1,0,2] and peixes==3,"meta e contagem da sessão")
	confere(jogo.caderno.total==3,"total do caderno é cumulativo")
	var p:Vector3 = jogo.menino.position
	await apertar(&"mover_tras")
	await quadros(25)
	await soltar(&"mover_tras")
	confere(jogo.menino.position.distance_to(p)>.5, "retomou controle")

func recolher() -> void:
	var aliviando:=false
	for i in 560:
		if l.fase!=&"luta": break
		if l.tensao>.68: aliviando=true
		if l.tensao<.22: aliviando=false
		if aliviando: Input.action_release(&"agir")
		else: Input.action_press(&"agir")
		await physics_frame
	Input.action_release(&"agir")
	confere(l.fase==&"salto","recolheu sem romper")

func cem_pescarias() -> void:
	var especies := {}
	var passou := true
	for i in 100:
		var r = jogo.Lance.new()
		r.rng.seed = i
		r.total = 0 if i<30 else i
		r.preparar()
		r.passo(.016,true,true)
		for j in i: r.passo(.016,true,false)
		r.passo(.016,false,false)
		var puxar := true
		for j in 1450:
			if r.tensao>.69 and r.total: puxar=false
			if r.tensao<.23: puxar=true
			r.passo(1./60.,puxar,r.fase==&"morde")
			if r.fase==&"guardado": break
		especies[r.tipo]=true
		passou = passou and r.fase==&"guardado" and r.fugas==0
	confere(passou and especies.size()==5,"100 partidas, 5 espécies")
	var r = jogo.Lance.new()
	r.total=40
	r.preparar()
	r.passo(.02,true,true)
	r.passo(.02,false,false)
	for i in 480:
		r.passo(1./60.,true,r.fase==&"morde")
		if r.fase==&"voltou": break
	confere(r.fase==&"voltou","soltar também é importante depois da primeira")
