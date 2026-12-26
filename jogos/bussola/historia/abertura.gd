extends Node3D
## Abertura: o menino acorda no aniversario, a familia entra com o bolo e o papai leva-o a taverna.
signal cena_acabou
signal chegou_taverna
signal festa_feita
signal tem_peixe  ## o menino acabou de pescar o peixe da vovo
const Pesca := preload("res://pesca/pesca.gd")
const Festa := preload("res://festa/festa.gd")
const BOCHECHA := Vector3(-.07, .125, .075)  ## da base da cabeca ate a face virada para o mico
const PELE := Color(0.80, 0.50, 0.34)
var porto: Node3D
var vila: Node3D
var tela := Legenda.new()
var cam := Camera3D.new()
var palco := Node3D.new()
var menino: Ator
var mico: Ator
var pai: Ator
var mae: Ator
var bolo := Node3D.new()
var em_cena := true
var pulou := false
var _solto := false  ## a tecla tem de ser largada antes, para um toque nao saltar duas cenas
var _rota: Array[Vector2] = []
var _guia: Morador
var pesca: Node3D
var festa: Node3D
var volta: Node3D  ## a mamae busca o menino: casa, quarto e forja
var mar: Node3D  ## a travessia ate ao farol
var ilha: Node3D  ## o barco abandonado e o farol
var peixe: Node3D  ## o medalhao e o fundo do mar
var porto_novo: Node3D  ## a cidade portuaria
var ferraria: Node3D
var preparativos: Node3D
var baleia: Node3D
const Baleia := preload("res://historia/baleia.gd")
const Preparativos := preload("res://historia/preparativos.gd")
const Chegada := preload("res://historia/chegada.gd")
const Ferraria := preload("res://historia/ferraria.gd")
var manha: Node3D  ## acordar, pescar e comer no barco
var noite: Node3D  ## a escada, o livro, a fuga e o barco
var bagunca: Node3D
var oficina := preload("res://oficina_pai/oficina.gd").new()
var relogio := preload("res://ceu/hora.gd").new()
var _peixe := &"pescada"
var _olhos: Tween


func _ready() -> void:
	porto = preload("res://mundo/porto.tscn").instantiate(); add_child(porto); vila = porto.vila; add_child(tela)
	oficina.name = "Oficina"; porto.add_child(oficina); oficina.ligar(porto); porto.add_child(relogio)
	tela.preto.color.a = 1.0; tela.abertura = 0.0; tela.pular.text = "Esc para pular"
	palco.position = vila.origem_quarto; palco.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF; add_child(palco)
	menino = Ator.criar("menino", Color(.87, .55, .40), .65); mico = Ator.criar("mico", Color(.42, .28, .27), .21); pai = Ator.criar("pai", PELE, .751); mae = Ator.criar("mae", Color(.90, .62, .48), .58)
	for a: Ator in [menino, mico, pai, mae]: palco.add_child(a)
	palco.add_child(cam); cam.near = 0.04; cam.fov = 60
	bolo.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF; preload("res://historia/bolo.gd").new().montar(bolo); pai.add_child(bolo); bolo.position = Vector3(0, 1.02, -.52)
	var pecas := preload("res://historia/bagunca.gd").new(); pecas.montar(vila.quarto); bagunca = pecas.tudo
	vila.mudar(true); vila.process_mode = Node.PROCESS_MODE_DISABLED; vila.menino.visible = false; vila.mico.visible = false
	cam.current = true; _roteiro()


func _process(_delta: float) -> void:
	if em_cena:
		var aperta := Input.is_key_pressed(KEY_ESCAPE) or Input.is_joy_button_pressed(0, JOY_BUTTON_START)
		if aperta and _solto: pulou = true
		_solto = not aperta
		if not Input.get_connected_joypads().is_empty(): tela.pular.text = "Esc ou Options para pular" if Entradas.rotulo("X") != "X" else "Esc ou Start para pular"
	else:
		if _guia != null: _guiar()
		if pesca != null and (festa == null or festa.modo == "fora"):  # em casa e na oficina nao ha pesca nem caderno
			var ligada: bool = not vila.dentro and oficina.modo == &"fora"
			pesca.process_mode = Node.PROCESS_MODE_INHERIT if ligada else Node.PROCESS_MODE_DISABLED; pesca.painel.visible = ligada


## Espera t segundos; volta logo se a cena foi saltada
func _t(t: float) -> void:
	var passou := 0.0
	while passou < t and not pulou:
		await get_tree().process_frame
		passou += get_process_delta_time()


func _fala(nome: String, texto: String, t := 2.6) -> void:
	if pulou: return
	var quem: Ator = menino if nome == "Você" else (mico if nome == "Mico" else null)
	if quem and quem.corpo.cara: quem.corpo.cara.falar(texto,t)
	tela.diz(nome, texto); await _t(t); tela.diz("", "")
	await _t(0.18)


func _corta(onde: Vector3, para: Vector3, fov := 50.0) -> void:
	cam.position = onde; cam.look_at(palco.to_global(para)); cam.fov = fov


## Movimento lento da camera, a olhar sempre para o mesmo sitio
func _desliza(de: Vector3, ate: Vector3, para: Vector3, t: float) -> void:
	var w := create_tween(); w.tween_method(func(k: float) -> void: if not pulou: cam.position = de.lerp(ate, k); cam.look_at(palco.to_global(para)), 0.0, 1.0, t).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)


func _pisca(ate: float, t: float) -> void:
	if pulou: return
	if _olhos: _olhos.kill()
	_olhos = create_tween(); _olhos.tween_property(tela, "abertura", ate, t).set_trans(Tween.TRANS_SINE); await _t(t)


const ESPARRAMADO := {&"bracoE": Vector3(1, .5, -.1), &"antebracoE": Vector3(.7, .9, -.1), &"bracoD": Vector3(-1, -.25, -.05), &"antebracoD": Vector3(-1, .15, -.05), &"coxaE": Vector3(.55, -1, .1), &"canelaE": Vector3(.2, -1, -.12), &"coxaD": Vector3(-.35, -1, .45), &"canelaD": Vector3(-.4, -1, -.45)}
const MICO_TORTO := {&"coluna": Vector3(.1, 1, 0), &"bracoE": Vector3(1, .6, 0), &"bracoD": Vector3(-1, .3, 0), &"antebracoD": Vector3(-.6, 1, 0), &"coxaE": Vector3(.9, -.8, .1), &"canelaE": Vector3(.3, -1, -.2), &"coxaD": Vector3(-.1, -1, .12), &"canelaD": Vector3(0, -1, -.42), &"peD": Vector3(0, -1, -.12)}
const LEVA_BOLO := {&"bracoE": Vector3(.28, -1, .28), &"antebracoE": Vector3(-.22, .12, 1), &"maoE": Vector3(-.3, .1, 1), &"bracoD": Vector3(-.28, -1, .28), &"antebracoD": Vector3(.22, .12, 1), &"maoD": Vector3(.3, .1, 1)}
const SENTADO := {&"coluna": Vector3(0, 1, .06), &"coxaE": Vector3(.25, -.12, 1), &"canelaE": Vector3(.05, -.18, 1), &"coxaD": Vector3(-.25, -.12, 1), &"canelaD": Vector3(-.05, -.18, 1), &"bracoE": Vector3(.55, -1, .1), &"antebracoE": Vector3(.2, -1, .5), &"bracoD": Vector3(-.55, -1, .1), &"antebracoD": Vector3(-.2, -1, .5)}
const VIVA := {&"coluna": Vector3(0, 1, .02), &"coxaE": Vector3(.25, -.12, 1), &"canelaE": Vector3(.05, -.18, 1), &"coxaD": Vector3(-.25, -.12, 1), &"canelaD": Vector3(-.05, -.18, 1), &"bracoE": Vector3(.6, 1, .1), &"antebracoE": Vector3(.1, 1, .1), &"bracoD": Vector3(-.6, 1, .1), &"antebracoD": Vector3(-.1, 1, .1)}
const BEIJO := {&"coluna": Vector3(0, 1, .55), &"peito": Vector3(0, 1, .75), &"bracoE": Vector3(.2, -.5, 1), &"antebracoE": Vector3(-.1, 0, 1), &"bracoD": Vector3(-.2, -.5, 1), &"antebracoD": Vector3(.1, 0, 1)}


func _dormem() -> void:
	menino.deitar(Vector3(2.62, 1.08, 2.0), .08); menino.posar(ESPARRAMADO); menino.dormir(true); menino.toca(&"parado", .5)
	mico.deitar(Vector3(2.9, 1.2, 3.2), 1.25); mico.posar(MICO_TORTO); mico.dormir(true); mico.toca(&"parado", .6)


## Onde um osso fica ja com a pose aplicada (o esqueleto so a mostra durante a modificacao)
func _osso(a: Ator, nome: StringName) -> Vector3:
	await a.pose.modification_processed
	var e := a.corpo.esqueleto; return palco.to_local(e.to_global(e.get_bone_global_pose(e.find_bone(nome)).origin))


## Encosta a sola do mico na bochecha do menino, seja qual for a pose
func _pe_na_cara() -> void:
	await get_tree().process_frame
	var cara: Vector3 = await _osso(menino, &"cabeca"); var pe: Vector3 = await _osso(mico, &"bicoD")
	mico.position += cara + BOCHECHA - pe


func _roteiro() -> void:
	_dormem(); pai.posar(LEVA_BOLO); pai.de_pe(Vector3(-.15, 0, -3.1), Vector3(-.15, 0, 0)); mae.de_pe(Vector3(.95, 0, -3.5), Vector3(.95, 0, 0))
	await _pe_na_cara()
	# 1. Pelos olhos do menino, ainda com sono
	menino.visible = false; mico.visible = false; pai.visible = false; mae.visible = false; _corta(Vector3(2.93, 1.28, 3.2), Vector3(1.4, 1.75, -2.5), 72)
	tela.escurece(0.0, .6); await _t(1.0); await _pisca(.22, 1.1); await _t(.35); await _pisca(.02, .5); await _t(.4); await _pisca(.5, .9)
	_fala("", "( nhéééc... a porta abre devagarinho )", 2.6); await _t(1.2); await _pisca(.0, .35); await _pisca(.62, .5); await _t(.9); await _pisca(0, .45)
	# 2. Por tras dos pais: a grande bagunca
	menino.visible = true; mico.visible = true; pai.visible = true; mae.visible = true; _desliza(Vector3(.35, 2.15, -4.1), Vector3(.45, 2.0, -3.1), Vector3(1.6, .9, 2.2), 5.5); cam.fov = 58; tela.abertura = 1.0
	pai.anda(Vector3(.1, 0, -.9), .55); mae.anda(Vector3(1.35, 0, -1.2), .55)
	await _t(1.0); await _fala("Mamãe", "Shhh... eles ainda estão dormindo.", 2.8); await _t(.5)
	# 3. De perto: o pe do mico na cara
	_desliza(Vector3(2.35, 2.55, 2.0), Vector3(2.5, 2.25, 2.35), Vector3(2.74, 1.12, 2.98), 5.5); cam.fov = 48; await _t(.8)
	await _fala("Papai", "Olha só essa bagunça!", 2.3); await _fala("Mamãe", "Hoje pode. É aniversário dele!", 2.5)
	# 4. Acordar
	pai.de_pe(Vector3(1.1, 0, .9), Vector3(2.9, 0, 2.6)); mae.de_pe(Vector3(.75, 0, 1.95), Vector3(2.9, 0, 2.7)); pai.toca(&"parado"); mae.toca(&"parado")
	_corta(Vector3(3.1, 1.52, 3.05), Vector3(1.05, 1.28, 1.5), 60); menino.visible = false; mico.visible = false
	await _fala("Papai", "Feliz aniversário, filhão!", 2.6)
	menino.dormir(false); mico.dormir(false); menino.visible = true; mico.visible = true
	menino.transform = Transform3D(Basis(Vector3.UP, .95), Vector3(3.0, .58, 2.95)); menino.posar(SENTADO); mico.transform = Transform3D(Basis(Vector3.UP, .85), Vector3(2.5, 1.04, 1.55)); mico.solta(.01); mico.toca(&"acenar")
	_desliza(Vector3(.35, 1.75, .9), Vector3(.6, 1.65, 1.15), Vector3(2.8, 1.25, 2.35), 5.0); cam.fov = 48; pai.visible = false; mae.visible = false
	await _fala("Mico", "Bolo?! Cadê o bolo?", 2.3); menino.posar(VIVA); await _fala("Você", "Oba! Bolo!", 2.0); mico.toca(&"parado")
	# 5. Beijos e o combinado do dia
	pai.visible = true; mae.visible = true; menino.posar(SENTADO); mae.de_pe(Vector3(1.98, 0, 2.62), Vector3(3.0, 0, 2.95)); mae.posar(BEIJO, .7); _desliza(Vector3(.2, 2.0, 3.75), Vector3(.45, 1.9, 3.6), Vector3(2.2, 1.15, 2.2), 6.0); cam.fov = 52
	await _fala("Mamãe", "Parabéns, meu amor. Muitos beijos!", 2.8); mae.solta(.6)
	await _fala("Papai", "Agora a gente precisa trabalhar.", 2.6); await _fala("Mamãe", "Hoje você fica com a vovó, na taverna.", 2.9)
	mico.toca(&"acenar"); await _fala("Mico", "Comida da vovó? Eu vou!", 2.4)
	tela.diz("", ""); tela.escurece(1.0, .5); await get_tree().create_timer(.55).timeout; _joga()


## Passa o controle ao jogador, no quarto
func _joga() -> void:
	em_cena = false; palco.queue_free()
	if _olhos: _olhos.kill()
	tela.diz("", ""); tela.abertura = 1.0; tela.pular.text = ""
	vila.process_mode = Node.PROCESS_MODE_INHERIT; vila.menino.visible = true; vila.mico.visible = true
	vila.menino.position = vila.origem_quarto + Vector3(1.1, .05, 1.0); vila.mico.position = vila.origem_quarto + Vector3(.3, .05, .6)
	for c: CharacterBody3D in [vila.menino, vila.mico]: c.velocity = Vector3.ZERO; c.reset_physics_interpolation()
	vila._interior(); vila.vista_quarto.reset_physics_interpolation(); vila.vista_quarto.current = true
	# a mamae ja foi trabalhar; o papai espera a porta
	for m: Morador in porto.moradores.duplicate():
		if m.name == &"Mae": porto.moradores.erase(m); m.visible = false; m.process_mode = Node.PROCESS_MODE_DISABLED
		if m.name == &"Pai": _guia = m
	_rota.assign([Vector2(-8.6, -11.4), Vector2(-7, -9.6), Vector2(-7, .8), Vector2(-3.4, 3.2), Vector2(-.9, 3.0)])
	_guia.position = Vector3(-8.9, vila.altura(-8.9, -12.0) + .05, -12.0); _guia.pontos_passeio.clear(); _guia.pausa_min = 0.0; _guia.pausa_max = 0.0; _guia.velocidade_andar = 2.1; _guia.distancia_acenar = 3.0; _guia.reset_physics_interpolation()
	# os avos esperam a porta da taverna
	_espera(&"AvoCozinheira", [Vector2(.1, 1.8)]); _espera(&"AvoPescador", [Vector2(1.7, 4.2)])
	tela.objetivo("Vá com o papai até a taverna da vovó"); tela.escurece(0.0, .7); cena_acabou.emit()


func _espera(nome: StringName, pontos: Array[Vector2], ja := true) -> void:
	var m: Morador = porto.get_node(NodePath(nome)); m.pontos_passeio.clear()
	for q: Vector2 in pontos: m.pontos_passeio.append(Vector3(q.x, vila.altura(q.x, q.y), q.y))
	if ja: m.position = m.pontos_passeio[0] + Vector3(0, .05, 0); m.reset_physics_interpolation()


## O papai vai a frente e espera se o menino ficar para tras
func _guiar() -> void:
	if vila.dentro or _rota.is_empty(): return
	var p := Vector2(_guia.position.x, _guia.position.z); var perto: float = _guia.position.distance_to(vila.menino.position)
	if p.distance_to(_rota[0]) < .6: _rota.pop_front()
	if _rota.is_empty():
		_guia.pontos_passeio.clear(); _chegada(); return
	_guia.pontos_passeio.clear()
	if perto < 6.0: _guia.pontos_passeio.append(Vector3(_rota[0].x, vila.altura(_rota[0].x, _rota[0].y), _rota[0].y))


func _chegada() -> void:
	while vila.menino.position.distance_to(_guia.position) > 4.5: await get_tree().physics_frame
	tela.objetivo("")
	await _dito("Papai", "Pronto, filho. Obedece a vovó!"); await _dito("Vovó", "Feliz aniversário, meu netinho!"); await _dito("Vovó", "Vovó fez uma comida que você gosta!"); await _dito("Vovô", "Mas falta o peixe. Vamos pescar?")
	# o papai segue para a forja
	_guia.pontos_passeio.assign([Vector3(8.0, vila.altura(8, 2.2), 2.2), Vector3(10.6, vila.altura(10.6, 1.6), 1.6), Vector3(10.55, vila.altura(10.55, -1), -1)]); _guia.pausa_min = 1.5; _guia.pausa_max = 4.0; _guia.velocidade_andar = 1.25; _guia = null
	_espera(&"AvoPescador", [Vector2(-3.5, 3.6), Vector2(-9.9, 4.2), Vector2(-10, 9), Vector2(-10.3, 13), Vector2(-9.8, 16.3)], false)
	pesca = Pesca.new(); pesca.name = "Pesca"; porto.add_child(pesca); pesca.objetivo(1); pesca.efeito.connect(_pescando); pesca.terminou.connect(_pescou); pesca.pescou.connect(func(id: StringName, _cm: float) -> void: _peixe = id)
	tela.objetivo("Encontre o vovô no píer para pescar"); chegou_taverna.emit()


func _pescando(fase: StringName) -> void:
	if fase == &"chegada": tela.objetivo("")


func _pescou(quantos: int) -> void:
	if volta != null: volta.objetivo(); return
	if quantos < 1 and festa == null: tela.objetivo("Pesque com o vovô no píer"); return
	if festa != null:
		if not festa.pronto: festa.peixe_da_vez = _peixe
		if festa.porto != null: tela.objetivo("Espere a mamãe na porta da taverna" if festa.apagou else "Leve o peixe para a vovó, na taverna")
		return
	festa = Festa.new(); festa.name = "Festa"; festa.peixe_da_vez = _peixe; porto.add_child(festa); festa.efeito.connect(_na_taverna); festa.festa_acabou.connect(_depois_da_festa)
	await _dito("Vovô", "Que peixão! A vovó vai adorar.")
	festa.porto = porto; tela.objetivo("Leve o peixe para a vovó, na taverna"); tem_peixe.emit()


## A porta da taverna abre-se para dentro e para fora; la dentro a pesca descansa
func _na_taverna(nome: StringName) -> void:
	if nome == &"porta":
		var fora: bool = festa.modo == "fora"
		pesca.process_mode = Node.PROCESS_MODE_INHERIT if fora else Node.PROCESS_MODE_DISABLED; pesca.painel.visible = fora
		if not festa.apagou: tela.objetivo("Leve o peixe para a vovó, na taverna" if fora else "Cozinhe com a vovó no fogão")
		elif fora and volta == null:
			volta = preload("res://historia/volta.gd").new(); volta.name = "Volta"; volta.historia = self; add_child(volta); volta.hora_de_dormir.connect(_anoitece)
		elif volta != null: volta.objetivo() if fora else tela.objetivo("")
	elif nome == &"panela" or nome == &"parabens": tela.objetivo("")


## A noite so comeca quando todas as pecas dela estao no jogo
func _anoitece() -> void:
	noite = preload("res://historia/noite.gd").new(); noite.name = "Noite"; noite.historia = self; add_child(noite)
	mar = preload("res://historia/mar.gd").new(); mar.name = "Travessia"; mar.historia = self; add_child(mar)
	if noite.completa() and mar.completa(): noite.partiu.connect(_zarpa); mar.chegou.connect(_avista, CONNECT_ONE_SHOT); noite.anoitecer()
	else: noite.queue_free(); noite = null; mar.queue_free(); mar = null


func _zarpa() -> void:
	noite.dupla.process_mode = Node.PROCESS_MODE_DISABLED; noite.convite.hide(); mar.comecar(); tela.escurece(0.0, 1.4)


## Do barco para a ilha; quando adormecem, fecha o capitulo com calma
func _avista() -> void:
	await get_tree().create_timer(4.5).timeout
	ilha = preload("res://historia/farol.gd").new(); ilha.name = "IlhaDoFarol"; ilha.historia = self; ilha.mar = mar; add_child(ilha)
	ilha.dormiram.connect(_amanhece); ilha.comecar()


## A ilha descansa e o barco acorda em mar aberto
func _amanhece() -> void:
	ilha.dupla.process_mode = Node.PROCESS_MODE_DISABLED; ilha.convite.hide(); ilha.set_physics_process(false); if ilha._braco: ilha._braco.peso = 0.0
	manha = preload("res://historia/manha.gd").new(); manha.name = "Manha"; manha.historia = self; manha.mar = mar; add_child(manha)
	manha.comeram.connect(_mergulha); manha.comecar()


## Depois de comer, o medalhao brilha: a primeira transformacao
func _mergulha() -> void:
	peixe = preload("res://historia/transforma.gd").new(); peixe.name = "Transforma"; peixe.historia = self; peixe.mar = mar; peixe.manha = manha; add_child(peixe)
	peixe.voltou.connect(_segue_viagem); peixe.comecar()


## De volta ao rumo: a agulha leva a uma cidade portuaria
func _segue_viagem() -> void:
	await tela.escurece(1.0, 1.6).finished
	if not Chegada.completa(): _continua(); return
	peixe.set_physics_process(false); peixe.set_process(false); peixe.convite.hide(); peixe._claro.hide()
	porto_novo = Chegada.new(); porto_novo.name = "Chegada"; porto_novo.historia = self; porto_novo.mar = mar; porto_novo.manha = manha; add_child(porto_novo)
	porto_novo.achou_ferraria.connect(_na_ferraria); porto_novo.comecar()


func _na_ferraria() -> void:
	if not Ferraria.completa(): await tela.escurece(1.0, 1.6).finished; _continua(); return
	ferraria = Ferraria.new(); ferraria.name = "Ferraria"; ferraria.historia = self; ferraria.mar = mar; ferraria.chegada = porto_novo; add_child(ferraria)
	ferraria.olhou_o_mar.connect(_prepara); ferraria.comecar()


func _prepara() -> void:
	await tela.escurece(1.0, 1.2).finished
	if not Preparativos.completa(): _continua(); return
	preparativos = Preparativos.new(); preparativos.name = "Preparativos"; preparativos.historia = self; preparativos.mar = mar; preparativos.chegada = porto_novo; add_child(preparativos)
	ferraria.convite.hide(); preparativos.zarpou.connect(_mar_alto); preparativos.comecar()


func _mar_alto() -> void:
	await tela.escurece(1.0, 1.6).finished
	if not Baleia.completa(): _continua(); return
	baleia = Baleia.new(); baleia.name = "Baleia"; baleia.historia = self; baleia.mar = mar; add_child(baleia)
	baleia.zarpou.connect(func() -> void: await tela.escurece(1.0, 1.6).finished; _continua()); baleia.comeca_de(preparativos)


func _continua() -> void: tela.diz("", "( Continua... )")


func _depois_da_festa() -> void:
	# o papai ja nao esta na vila quando anoitece
	for m: Morador in porto.moradores.duplicate():
		if m.name == &"Pai": porto.moradores.erase(m); festa.palco.origens.erase(m); m.visible = false; m.process_mode = Node.PROCESS_MODE_DISABLED
	tela.objetivo("Espere a mamãe na porta da taverna"); festa_feita.emit()


func _dito(nome: String, texto: String) -> void:
	tela.diz(nome, texto); await get_tree().create_timer(2.8).timeout; tela.diz("", ""); await get_tree().create_timer(.2).timeout
