extends SceneTree
## Joga do acordar até o fim da oficina só com toques simulados, sem teclado.
##   godot --headless --fixed-fps 60 --path jogos/bussola --script res://testes/correr_toque.gd -- toque

const SEMENTE := 7
const VOLTAS := 6

var semente := SEMENTE
var voltas := VOLTAS

var falhas := 0
var contas := 0
var p: Node
var toque: Node
var volta_n := 0
var _passo_aviso := 0


func ver(ok: bool, msg: String) -> void:
	contas += 1
	if not ok:
		falhas += 1
		print("FALHA [toque %d]: %s" % [volta_n, msg])


func nota(msg: String) -> void:
	print("INFO [toque %d]: %s" % [volta_n, msg])


func quadros(n: int) -> void:
	for i in n:
		await physics_frame


func _toque_no() -> Node:
	var celular := root.get_node_or_null("Celular")
	if celular == null:
		return null
	return celular.get_node_or_null("Toque")


func _enviar_toque(idx: int, pos: Vector2, pressionado: bool) -> void:
	var e := InputEventScreenTouch.new()
	e.index = idx
	e.position = pos
	e.pressed = pressionado
	root.push_input(e, true)


func _enviar_arrasto(idx: int, pos: Vector2, relativo: Vector2) -> void:
	var e := InputEventScreenDrag.new()
	e.index = idx
	e.position = pos
	e.relative = relativo
	root.push_input(e, true)


func _centro(nome: String) -> Vector2:
	if toque == null or not toque.has_method("retangulo_botao"):
		return Vector2.ZERO
	var r: Rect2 = toque.retangulo_botao(nome)
	return r.get_center()


func apertar_botao(nome: String, segura := 4) -> void:
	await esperar(func() -> bool: return toque.botao_visivel(nome), "botao " + nome, 180)
	await process_frame
	var c := _centro(nome)
	_enviar_toque(2, c, true)
	await quadros(segura)
	_enviar_toque(2, c, false)
	await quadros(3)


func segurar_botao(nome: String, ligado: bool) -> void:
	var c := _centro(nome)
	_enviar_toque(2, c, ligado)


func _alavanca_origem() -> Vector2:
	if toque != null and toque.has_method("centro_alavanca"):
		return toque.centro_alavanca()
	return Vector2(140, 560)


var _dedo_anda := false
var _ponto_anda := Vector2.ZERO


func soltar_alavanca() -> void:
	if _dedo_anda:
		_enviar_toque(0, _ponto_anda, false)
		_dedo_anda = false
	await quadros(2)


func segurar_alavanca(stick: Vector2) -> void:
	var origem := _alavanca_origem()
	var dest := origem + stick.limit_length(1.0) * 78.0
	if not _dedo_anda:
		_enviar_toque(0, origem, true)
		_dedo_anda = true
		_ponto_anda = origem
	_enviar_arrasto(0, dest, dest - _ponto_anda)
	_ponto_anda = dest


func empurrar_para(alvo: Vector2) -> void:
	var m: Node3D = _quem()
	var cam := root.get_camera_3d()
	if m == null or cam == null:
		return
	var d := alvo - Vector2(m.global_position.x, m.global_position.z)
	if d.length_squared() < 0.0001:
		return
	d = d.normalized()
	var z := cam.global_basis.z
	var f := Vector2(z.x, z.z)
	if f.length_squared() < 0.0001:
		f = Vector2(0, 1)
	else:
		f = f.normalized()
	var x := d.dot(Vector2(f.y, -f.x))
	var y := d.dot(f)
	var origem := _alavanca_origem()
	var dest := origem + Vector2(x, y) * 78.0
	if not _dedo_anda:
		_enviar_toque(0, origem, true)
		_dedo_anda = true
		_ponto_anda = origem
	_enviar_arrasto(0, dest, dest - _ponto_anda)
	_ponto_anda = dest


func _quem() -> Node3D:
	if p != null and p.festa != null and str(p.festa.modo) != "fora" and p.festa.palco != null:
		return p.festa.palco.menino
	if p != null and p.oficina != null and p.oficina.modo in [&"sala", &"olhar"]:
		return p.vila.menino
	if p != null:
		return p.vila.menino
	return null


func andar_rota(pontos: Array[Vector2], etiqueta: String, tolerancia := 0.55, limite := 1800, parar_se: Callable = Callable()) -> bool:
	var fila := pontos.duplicate()
	var k := 0
	var ultimo := Vector3.ZERO
	var parado := 0
	while not fila.is_empty() and k < limite:
		if parar_se.is_valid() and parar_se.call():
			await soltar_alavanca()
			return true
		var m := _quem()
		if m == null:
			break
		if k == 0:
			ultimo = m.global_position
		var pos2 := Vector2(m.global_position.x, m.global_position.z)
		if pos2.distance_to(fila[0]) < tolerancia:
			fila.pop_front()
			if fila.is_empty():
				break
			continue
		empurrar_para(fila[0])
		await physics_frame
		k += 1
		_passo_aviso += 1
		if _passo_aviso % 45 == 0:
			conferir_avisos(etiqueta)
		if k % 60 == 0:
			if m.global_position.distance_to(ultimo) < 0.12:
				parado += 60
				if parado >= 300:
					nota("preso em %s pos=%s alvo=%s dentro=%s" % [etiqueta, str(m.global_position), str(fila[0]), str(p.vila.dentro)])
					break
			else:
				parado = 0
				ultimo = m.global_position
	await soltar_alavanca()
	if parar_se.is_valid() and parar_se.call():
		return true
	var ok := fila.is_empty()
	if not ok:
		nota("rota %s nao concluiu em %d quadros pos=%s" % [etiqueta, k, str(_quem().global_position if _quem() else Vector3.ZERO)])
	return ok


func esperar(cond: Callable, etiqueta: String, limite := 900) -> bool:
	for i in limite:
		if cond.call():
			return true
		await physics_frame
	ver(false, "espera %s esgotou" % etiqueta)
	return false


func _abertura_parada_nao_repete_procura() -> void:
	# A abertura fica parada; a camada de toque continua a correr.
	var modo := p.process_mode
	p.process_mode = Node.PROCESS_MODE_DISABLED
	await process_frame
	await process_frame
	var buscas := int(toque.get("buscas_pular_cena"))
	await quadros(60)
	var depois := int(toque.get("buscas_pular_cena"))
	ver(depois == buscas, "abertura parada: 60 quadros nao repetem a procura (%d -> %d)" % [buscas, depois])
	p.process_mode = modo
	await process_frame
	conferir_avisos("abertura")


func pular_abertura() -> void:
	await quadros(20)
	ver(p.em_cena, "comeca na abertura")
	var botao := _centro("PularCena")
	ver(botao != Vector2.ZERO, "botao Pular da abertura existe")
	_enviar_toque(1, botao, true)
	var k := 0
	while p.em_cena and k < 240:
		await process_frame
		k += 1
	_enviar_toque(1, botao, false)
	ver(not p.em_cena, "abertura pulada so com toque (%d quadros)" % k)
	await quadros(75)
	ver(p.vila.menino.visible, "menino acordou")
	ver(toque.botao_visivel("Pular") and toque.botao_visivel("Correr"), "Pular e Correr aparecem ao acordar")
	ver(not toque.botao_visivel("Agir"), "Agir some enquanto a cena nao o le")
	ver(not toque.botao_visivel("Trocar"), "Trocar some enquanto a dupla nao esta ativa")


func sair_do_quarto() -> void:
	var o: Vector3 = p.vila.origem_quarto
	var rota: Array[Vector2] = [Vector2(o.x, o.z + 0.6), Vector2(o.x, o.z - 2.6), Vector2(o.x, o.z - 4.3)]
	await andar_rota(rota, "sair_quarto", 0.4, 1400, func() -> bool: return not p.vila.dentro)
	ver(not p.vila.dentro, "saiu do quarto com a alavanca")
	await quadros(20)


func seguir_papai() -> void:
	var m: CharacterBody3D = p.vila.menino
	var k := 0
	while p._guia != null and k < 60 * 55:
		var pai: Node3D = p._guia
		var dist := Vector2(m.position.x, m.position.z).distance_to(Vector2(pai.position.x, pai.position.z))
		if dist > 2.2:
			empurrar_para(Vector2(pai.position.x, pai.position.z))
		else:
			await soltar_alavanca()
		await physics_frame
		k += 1
	await soltar_alavanca()
	ver(p._guia == null, "seguiu o papai ate a taverna")
	await esperar(func() -> bool: return p.pesca != null, "pesca nasce", 1200)
	ver(p.pesca != null, "pesca ativa depois da taverna")


func ir_ao_pier() -> void:
	var rota: Array[Vector2] = [
		Vector2(-3.5, 3.6), Vector2(-7.2, 3.8), Vector2(-9.9, 4.2),
		Vector2(-9.9, 6.8), Vector2(-9.8, 12.0), Vector2(-9.8, 16.0),
	]
	await andar_rota(rota, "pier", 0.6, 2000)
	await quadros(10)
	ver(p.pesca != null and p.pesca.perto(), "chegou no pier")
	await esperar(func() -> bool: return toque.botao_visivel("Agir"), "Agir no pier", 120)
	ver(toque.botao_visivel("Agir"), "Agir aparece quando a pesca le a acao")
	ver(toque.botao_visivel("Caderno"), "Caderno aparece no pier")


func pescar() -> void:
	var l = p.pesca.lance
	await apertar_botao("Agir")
	if p.pesca == null:
		ver(false, "pesca ausente")
		return
	if not await esperar(func() -> bool: return l.fase == &"pronto", "pesca pronto", 900):
		return
	ver(toque.botao_visivel("Voltar"), "Voltar aparece na pesca")
	conferir_avisos("pesca pronta")
	segurar_botao("Agir", true)
	if not await esperar(func() -> bool: return l.fase == &"carrega", "carrega", 120):
		segurar_botao("Agir", false)
		return
	await quadros(45)
	segurar_botao("Agir", false)
	await quadros(3)
	if not await esperar(func() -> bool: return l.fase == &"espera" or l.fase == &"morde", "espera", 180):
		return
	if not await esperar(func() -> bool: return l.fase == &"morde", "morde", 400):
		return
	segurar_botao("Agir", true)
	if not await esperar(func() -> bool: return l.fase == &"luta", "luta", 90):
		segurar_botao("Agir", false)
		return
	var aliviando := false
	for i in 900:
		if l.fase != &"luta":
			break
		if l.tensao > 0.68:
			aliviando = true
		elif l.tensao < 0.22:
			aliviando = false
		segurar_botao("Agir", not aliviando)
		await physics_frame
	segurar_botao("Agir", false)
	await quadros(2)
	await esperar(func() -> bool: return l.fase == &"livre", "pesca livre", 800)
	await esperar(func() -> bool: return "Leve" in p.tela.alvo.text, "levar peixe", 300)
	ver("Leve" in p.tela.alvo.text, "objetivo pede levar o peixe: " + p.tela.alvo.text)


func festa() -> void:
	await andar_rota([Vector2(-3.5, 3.6), Vector2(0.0, 0.4)], "porta_taverna", 0.7, 1600)
	await esperar(func() -> bool: return p.festa != null and p.festa.pista() == "entrar", "convite entrar", 400)
	ver(toque.botao_visivel("Agir"), "Agir aparece na porta da taverna")
	await apertar_botao("Agir")
	await esperar(func() -> bool: return p.festa != null and p.festa.modo == "sala", "entrou na taverna", 200)
	if p.festa == null:
		return
	ver(p.festa.modo == "sala", "entrou na taverna com Agir")
	conferir_avisos("taverna sala")
	for i in 280:
		var local: Vector3 = p.festa.sala.to_local(p.festa.palco.menino.global_position)
		if local.z < -2.7 or p.festa.pista() == "cozinhar":
			break
		segurar_alavanca(Vector2(0, -1))
		await physics_frame
	await soltar_alavanca()
	for i in 140:
		if p.festa.pista() == "cozinhar":
			break
		segurar_alavanca(Vector2(1, 0))
		await physics_frame
	await soltar_alavanca()
	await esperar(func() -> bool: return p.festa.pista() == "cozinhar", "fogao", 200)
	await apertar_botao("Agir", 6)
	await esperar(func() -> bool: return p.festa.modo == "cozinha", "cozinha", 180)
	for g in 3:
		await esperar(func() -> bool: return p.festa.pista() != "", "gesto", 240)
		await quadros(130)
		await apertar_botao("Agir", 6)
		await quadros(20)
	await esperar(func() -> bool: return p.festa.modo == "prato", "prato", 200)
	await quadros(100)
	await apertar_botao("Agir")
	await esperar(func() -> bool: return p.festa.modo == "velas", "velas", 200)
	await quadros(430)
	await apertar_botao("Agir")
	await esperar(func() -> bool: return p.festa.apagou, "soprou", 200)
	await quadros(200)
	await esperar(func() -> bool: return p.festa.modo == "sala", "festa acabou", 1400)
	var porta: Vector3 = p.festa.sala.to_global(Vector3(0.0, 0.0, 5.2))
	for i in 240:
		if p.festa.pista() == "sair":
			break
		empurrar_para(Vector2(porta.x, porta.z))
		await physics_frame
	await soltar_alavanca()
	await apertar_botao("Agir")
	await esperar(func() -> bool: return p.festa.modo == "fora", "saiu da taverna", 200)
	ver(p.festa.modo == "fora", "saiu da taverna")


func oficina_ate_o_fim() -> void:
	await esperar(func() -> bool: return p.volta != null, "mamae", 400)
	if p.volta == null:
		return
	var v: Node = p.volta
	await esperar(func() -> bool: return v.modo == "casa" or v.modo == "encontro", "encontro", 200)
	await esperar(func() -> bool: return v.modo == "casa", "vamos para casa", 1600)
	await andar_rota([Vector2(-3.4, 3.2), Vector2(-7, .8), Vector2(-7, -9.6)], "casa", 0.55, 2400)
	await _entrar_em_casa("porta_casa")
	await esperar(func() -> bool: return p.vila.dentro, "entrou em casa", 400)
	ver(p.vila.dentro, "voltou para casa")
	conferir_avisos("casa")
	await esperar(func() -> bool: return v.modo == "quarto" and not v._falando, "hora de arrumar", 800)
	var o: Vector3 = p.vila.origem_quarto
	for i in [2, 4, 3, 1, 0]:
		var c := Vector2(o.x + v.montes[i].position.x, o.z + v.montes[i].position.z)
		await andar_rota([c], "monte%d" % i, 0.95, 800)
		await esperar(func() -> bool: return v.pista() == "arrumar", "arrumar", 120)
		ver(toque.botao_visivel("Agir"), "Agir aparece para arrumar")
		await apertar_botao("Agir")
		await quadros(50)
	ver(v.arrumados == 5, "arrumou o quarto (%d)" % v.arrumados)
	await esperar(func() -> bool: return v.modo == "caminho", "ir a forja", 1600)
	await esperar(func() -> bool: return not p.vila.trancada and not v._falando, "porta livre", 400)
	for i in 900:
		if not p.vila.dentro:
			break
		empurrar_para(Vector2(o.x, o.z - 4.6))
		await physics_frame
	await soltar_alavanca()
	await esperar(func() -> bool: return not p.vila.dentro, "saiu de casa", 300)
	await andar_rota([Vector2(-3.4, 3.2), Vector2(3.0, 3.4), Vector2(9.4, 2.4), Vector2(12.4, 3.35), Vector2(14.03, 2.0)], "forja", 0.85, 2800, func() -> bool: return v.modo == "forja" or v.modo == "busca" or p.oficina._pode_abrir)
	await esperar(func() -> bool: return v.modo == "forja" or v.modo == "busca", "chegou forja", 800)
	await esperar(func() -> bool: return p.oficina.com_chave, "chave", 800)
	await andar_rota([Vector2(14.03, 2.0)], "porta_forja", 0.5, 900)
	await esperar(func() -> bool: return toque.botao_visivel("Agir"), "Agir na porta", 180)
	await apertar_botao("Agir")
	await esperar(func() -> bool: return p.oficina.modo == &"sala", "dentro da oficina", 500)
	ver(p.oficina.modo == &"sala", "entrou na oficina")
	conferir_avisos("oficina sala")
	await esperar(func() -> bool: return v.modo == "busca" and not v._falando, "busca", 900)
	for id: StringName in [&"achado_mico", &"achado_menino"]:
		var marca: Vector3 = p.oficina.get_node(NodePath(id)).global_position
		var frente: Vector3 = marca + Vector3(0.0, 0.0, 1.15 if id == &"achado_menino" else -1.05)
		await process_frame
		await process_frame
		await andar_rota([Vector2(frente.x, frente.z), Vector2(marca.x, marca.z)], str(id), 1.45, 1100, func() -> bool: return p.oficina._proxima() == id)
		await esperar(func() -> bool: return p.oficina._proxima() == id, "perto " + str(id), 240)
		await apertar_botao("Agir")
		await esperar(func() -> bool: return p.oficina.feitas.has(id), "pista " + str(id), 700)
	ver(v.pistas == 2, "as duas pistas da oficina")
	await esperar(func() -> bool: return v.modo == "noite", "noite", 800)
	if p.oficina.modo != &"fora":
		await apertar_botao("Voltar")
		await quadros(20)
	ver(p.oficina.modo == &"fora", "saiu da oficina com toque")
	conferir_avisos("oficina")
	await andar_rota([Vector2(9.4, 2.4), Vector2(3.0, 3.4), Vector2(-3.4, 3.2), Vector2(-7, .8), Vector2(-7, -9.6)], "regresso", 0.55, 2800, func() -> bool: return p.vila.dentro)
	await _entrar_em_casa("porta_regresso")
	await soltar_alavanca()
	await esperar(func() -> bool: return p.vila.dentro and (v.modo == "fim" or v.modo == "noite"), "fim da oficina", 1600)
	await esperar(func() -> bool: return v.modo == "fim", "boa noite", 800)
	ver(p.vila.dentro and v.modo == "fim", "fim da oficina, em casa")


const PROIBIDO := ["Aperte Q", "Aperte LB", "W ou seta", "Esc para pular", "Esc ou Start", "Esc ou Options", "Espaço", "Shift"]


func _entrar_em_casa(etiqueta: String) -> void:
	# A porta fica em PORTA (-10,45), nao no centro do quarto (-12).
	# A rota antiga apontava para dentro da casa e prendia na ombreira.
	var porta: float = p.vila.PORTA
	# (-9, -12.6) e o ponto em que a mamae espera. O jogador entra pela porta.
	await andar_rota([
		Vector2(-8.6, -11.4), Vector2(porta, -12.6), Vector2(porta, -14.4),
	], etiqueta, 0.55, 1800, func() -> bool: return p.vila.dentro)
	for i in 900:
		if p.vila.dentro:
			break
		empurrar_para(Vector2(porta, -15.6))
		await physics_frame
		if i % 45 == 0:
			conferir_avisos(etiqueta)
	await soltar_alavanca()


func _textos(no: Node, acc: Array[String]) -> void:
	if no is Label and (no as Label).visible and (no as Label).text != "":
		acc.append((no as Label).text)
	elif no is RichTextLabel and (no as RichTextLabel).text != "":
		acc.append((no as RichTextLabel).text)
	if no.get("meio") is String:
		acc.append("meio=" + str(no.meio))
	for f: Node in no.get_children():
		_textos(f, acc)


func conferir_avisos(onde: String) -> void:
	var acc: Array[String] = []
	_textos(root, acc)
	for t: String in acc:
		for pivo: String in PROIBIDO:
			if pivo in t:
				ver(false, "%s ainda mostra tecla '%s' em '%s'" % [onde, pivo, t])
		if t.begins_with("meio=") and t.substr(5) in ["F", "Q", "C", "Esc"]:
			ver(false, "%s convite ainda usa %s" % [onde, t])
	var pular := 0
	for t: String in acc:
		if t == "Segure para pular":
			pular += 1
	if onde == "abertura":
		ver(pular == 1, "abertura mostra um so Segure para pular (%d)" % pular)


func uma_volta() -> void:
	p = load("res://historia/abertura.tscn").instantiate()
	root.add_child(p)
	await process_frame
	await process_frame
	toque = _toque_no()
	ver(toque != null, "camada de toque ligada")
	if toque == null:
		return
	conferir_avisos("abertura")
	await _abertura_parada_nao_repete_procura()
	await pular_abertura()
	conferir_avisos("quarto")
	await sair_do_quarto()
	conferir_avisos("vila")
	await seguir_papai()
	conferir_avisos("taverna fora")
	await ir_ao_pier()
	conferir_avisos("pier")
	await pescar()
	conferir_avisos("pesca")
	await festa()
	conferir_avisos("taverna")
	conferir_avisos("depois da festa")
	await oficina_ate_o_fim()
	conferir_avisos("fim")
	await soltar_alavanca()
	p.queue_free()
	await quadros(8)


func _initialize() -> void:
	call_deferred("_rodar")


func _rodar() -> void:
	var args := OS.get_cmdline_user_args()
	ver(args.has("toque"), "o teste corre em modo toque")
	for a: String in args:
		if a.begins_with("semente="):
			semente = int(a.substr(8))
		elif a.begins_with("voltas="):
			voltas = int(a.substr(7))
	seed(semente)
	print("SEMENTE %d" % semente)
	for n in voltas:
		volta_n = n + 1
		print("VOLTA %d/%d" % [volta_n, voltas])
		var antes := falhas
		await uma_volta()
		if falhas > antes:
			nota("volta interrompida pelas falhas")
			break
	print("TESTES toque %d, falhas %d" % [contas, falhas])
	quit(1 if falhas else 0)
