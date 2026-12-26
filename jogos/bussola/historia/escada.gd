extends Node3D
## Do alto da escada: os dois ouvem o capitao da guarda contar a mamae o que se diz do papai.
## A sala traz os lugares e as cameras prontos; aqui ha so atores, falas e cortes.
signal acabou
const LONGE := Vector3(-70, 2.3, 154)
const AGACHADO := {&"coluna": Vector3(0, 1, .3), &"coxaE": Vector3(.3, -.55, 1), &"canelaE": Vector3(.05, -1, -.55), &"coxaD": Vector3(-.3, -.55, 1), &"canelaD": Vector3(-.05, -1, -.55), &"peE": Vector3(.1, -.35, 1), &"peD": Vector3(-.1, -.35, 1), &"bracoE": Vector3(.2, -.45, 1), &"antebracoE": Vector3(-.05, .3, 1), &"bracoD": Vector3(-.2, -.45, 1), &"antebracoD": Vector3(.05, .3, 1)}
var tela: Legenda
var cena: PackedScene
var capitao_glb := "capitao"
var sala: Node3D
var pulou := false
var _toca := false
var _pressao := 0.0
var _a := {}
var _plano: Tween


func _process(dt: float) -> void:
	if not _toca: return
	var aperta := Input.is_key_pressed(KEY_ESCAPE) or Input.is_joy_button_pressed(0, JOY_BUTTON_START)
	_pressao = _pressao + dt if aperta else 0.0
	if _pressao > .6: pulou = true


func _t(t: float) -> void:
	var foi := 0.0
	while foi < t and not pulou: await get_tree().process_frame; foi += get_process_delta_time()


func _fala(nome: String, texto: String, t := 2.8) -> void:
	if pulou: return
	var quem: Ator = _a.get(nome)
	if quem and quem.corpo.cara: quem.corpo.cara.falar(texto, t)
	if nome in ["Mamãe", "Capitão"]: quem.toca(&"conversar")
	tela.diz(nome, texto); await _t(t); tela.diz("", "")
	if nome in ["Mamãe", "Capitão"]: quem.toca(&"parado")
	await _t(.2)


func _ponto(n: String) -> Node3D: return sala.get_node(n)


## Corta para uma camera da sala e aproxima-a devagar, para o plano respirar
func _olha(n: String, perto := .16) -> void:
	var c: Camera3D = _ponto(n); c.current = true
	if not c.has_meta(&"base"): c.set_meta(&"base", c.position)
	var de: Vector3 = c.get_meta(&"base"); c.position = de
	if _plano: _plano.kill()
	_plano = c.create_tween(); _plano.tween_property(c, "position", de - c.transform.basis.z * perto, 7.0).set_trans(Tween.TRANS_SINE)


func _ator(nome: String, glb: String, palpebra: Color, passo: float, onde: String, para: String) -> Ator:
	var a := Ator.criar(glb, palpebra, passo); sala.add_child(a); _a[nome] = a
	var p := _ponto(onde).position; var q := _ponto(para).position; q.y = p.y; a.de_pe(p, q); return a


func tocar() -> void:
	sala = cena.instantiate(); sala.position = LONGE; add_child(sala)
	if sala.has_method("preparar"): sala.preparar()
	var menino := _ator("Você", "menino", Color(.87, .55, .40), .65, "menino", "visita"); var mico := _ator("Mico", "mico", Color(.42, .28, .27), .21, "mico", "visita")
	_ator("Mamãe", "mae", Color(.90, .62, .48), .58, "mae", "visita"); _ator("Capitão", capitao_glb, Color(.70, .47, .35), .7, "visita", "mae")
	menino.posar(AGACHADO); mico.posar(AGACHADO); menino.assenta(); mico.assenta(); pulou = false; _pressao = 0.0; _toca = true; tela.pular.text = "Segure Esc para pular"
	_olha("cam_ombro", .3); tela.escurece(0.0, .9); await _t(1.4)
	await _fala("Mamãe", "Capitão? A esta hora?", 2.4); _olha("cam_visita"); await _fala("Capitão", "Desculpe, senhora. É sobre o seu marido.", 3.2)
	await _fala("Capitão", "Dizem que ele ajudou um rei inimigo.", 3.2); _olha("cam_mae"); await _fala("Mamãe", "Isso é mentira! Ele nunca faria isso.", 3.0)
	_olha("cam_visita"); await _fala("Capitão", "Eu acredito. Mas há um boato pior.", 3.0); await _fala("Capitão", "Estão pagando para quem o encontrar.", 3.0)
	_olha("cam_rostos"); await _fala("Você", "O papai não fez nada errado...", 2.8); await _fala("Mico", "Shhh! Olha ali: o livro de brasões!", 2.8)
	_olha("cam_mae"); await _fala("Mamãe", "Por favor, me ajude a achar meu marido.", 3.0); _olha("cam_visita"); await _fala("Capitão", "Vou fazer tudo o que puder.", 2.6)
	_olha("cam_livro"); mico.position = _ponto("livro").position + Vector3(0, 0, .35); mico.solta(.01); mico.toca(&"acenar"); await _fala("Mico", "Peguei! Vamos, rápido!", 2.4)
	_toca = false; tela.pular.text = ""; tela.diz("", ""); await tela.escurece(1.0, .5).finished
	if sala.has_method("largar"): sala.largar()
	sala.queue_free(); acabou.emit()
