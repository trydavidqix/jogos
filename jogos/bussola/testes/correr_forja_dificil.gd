extends SceneTree
## Casos dificeis do trecho da oficina do pai e da noite (forja -> pistas -> regresso -> dormir).
## Uso (da raiz do repositorio):
##   sh ferramentas/godot.sh --headless --fixed-fps 60 --path _bussola_forja --script res://testes/correr_forja_dificil.gd -- CASO
## Casos:
##   esc_porta, sair_logo, carregar_falas, mapa_depois_bussola, sair_uma_pista,
##   casa_sem_pistas, parado_20s, correr_regresso, agua_noite, controle

const ACOES: Array[StringName] = [&"mover_direita", &"mover_esquerda", &"mover_tras", &"mover_frente"]
const PORTA_LOCAL_SALA: Vector3 = Vector3(3.21, 0.0, 3.54)

var falhas: int = 0
var contas: int = 0
var caso: String = "esc_porta"
var usar_controle: bool = false

var p: Node
var vila: Node3D
var tela: Legenda
var m: Jogador
var mico: Companheiro
var v: Node3D
var mae: Morador
var oficina: Node3D
var relogio: Node
var dormiu_sinal: Array[int] = [0]


func ver(certo: bool, texto: String) -> void:
	contas += 1
	if not certo:
		falhas += 1
		print("FALHA [%s] %s" % [caso, texto])


func info(texto: String) -> void:
	print("INFO [%s] %s" % [caso, texto])


func enviar_tecla(codigo: Key, pressionada: bool) -> void:
	var ev: InputEventKey = InputEventKey.new()
	ev.keycode = codigo
	ev.physical_keycode = codigo
	ev.pressed = pressionada
	Input.parse_input_event(ev)


func enviar_joy_btn(botao: JoyButton, pressionado: bool) -> void:
	var ev: InputEventJoypadButton = InputEventJoypadButton.new()
	ev.device = 0
	ev.button_index = botao
	ev.pressed = pressionado
	Input.parse_input_event(ev)


func enviar_joy_eixo(eixo: JoyAxis, valor: float) -> void:
	var ev: InputEventJoypadMotion = InputEventJoypadMotion.new()
	ev.device = 0
	ev.axis = eixo
	ev.axis_value = clampf(valor, -1.0, 1.0)
	Input.parse_input_event(ev)


func larga_mov() -> void:
	if usar_controle:
		enviar_joy_eixo(JOY_AXIS_LEFT_X, 0.0)
		enviar_joy_eixo(JOY_AXIS_LEFT_Y, 0.0)
	else:
		for a: StringName in ACOES:
			Input.action_release(a)


func larga_tudo() -> void:
	larga_mov()
	Input.action_release(&"agir")
	Input.action_release(&"correr")
	Input.action_release(&"saltar")
	enviar_tecla(KEY_ESCAPE, false)
	enviar_joy_btn(JOY_BUTTON_A, false)
	enviar_joy_btn(JOY_BUTTON_B, false)
	enviar_joy_btn(JOY_BUTTON_X, false)
	enviar_joy_btn(JOY_BUTTON_Y, false)
	enviar_joy_btn(JOY_BUTTON_START, false)


func segurar_agir(ativo: bool) -> void:
	if usar_controle:
		enviar_joy_btn(JOY_BUTTON_X, ativo)
	else:
		if ativo:
			Input.action_press(&"agir")
		else:
			Input.action_release(&"agir")


func segurar_correr(ativo: bool) -> void:
	if usar_controle:
		enviar_joy_btn(JOY_BUTTON_B, ativo)
	else:
		if ativo:
			Input.action_press(&"correr")
		else:
			Input.action_release(&"correr")


func segurar_saltar(ativo: bool) -> void:
	if usar_controle:
		enviar_joy_btn(JOY_BUTTON_A, ativo)
	else:
		if ativo:
			Input.action_press(&"saltar")
		else:
			Input.action_release(&"saltar")


func apertar_voltar() -> void:
	if usar_controle:
		enviar_joy_btn(JOY_BUTTON_B, true)
		await quadros(4)
		enviar_joy_btn(JOY_BUTTON_B, false)
		await quadros(4)
	else:
		enviar_tecla(KEY_ESCAPE, true)
		await quadros(4)
		enviar_tecla(KEY_ESCAPE, false)
		await quadros(4)


func quadros(n: int) -> void:
	for q: int in n:
		await physics_frame


func aperta() -> void:
	segurar_agir(true)
	await quadros(4)
	segurar_agir(false)
	await quadros(4)


func empurra(alvo: Vector2) -> void:
	var cam: Camera3D = root.get_camera_3d()
	if cam == null:
		return
	var pos: Vector3 = m.global_position
	var delta2: Vector2 = alvo - Vector2(pos.x, pos.z)
	if delta2.length_squared() < 0.0001:
		larga_mov()
		return
	var d: Vector2 = delta2.normalized()
	var z3: Vector3 = cam.global_basis.z
	var f2: Vector2 = Vector2(z3.x, z3.z)
	var f: Vector2 = f2.normalized() if f2.length_squared() > 0.0001 else Vector2(0.0, 1.0)
	var x: float = d.dot(Vector2(f.y, -f.x))
	var y: float = d.dot(f)
	if usar_controle:
		var stick: Vector2 = Vector2(x, y)
		if stick.length() > 1.0:
			stick = stick.normalized()
		enviar_joy_eixo(JOY_AXIS_LEFT_X, stick.x)
		enviar_joy_eixo(JOY_AXIS_LEFT_Y, stick.y)
	else:
		var vals: Array[float] = [x, -x, y, -y]
		for i: int in 4:
			if vals[i] > 0.001:
				Input.action_press(ACOES[i], vals[i])
			else:
				Input.action_release(ACOES[i])


func ate(alvo: Vector2, perto: float, limite: int, fim: Callable = Callable(), correr: bool = false, saltar: bool = false) -> bool:
	var k: int = 0
	var pos_ref: Vector3 = m.global_position
	var preso: int = 0
	if correr:
		segurar_correr(true)
	while k < limite:
		if fim.is_valid() and bool(fim.call()):
			break
		var pos: Vector3 = m.global_position
		if Vector2(pos.x, pos.z).distance_to(alvo) <= perto:
			break
		empurra(alvo)
		if saltar:
			segurar_saltar((k % 34) < 6)
		await physics_frame
		k += 1
		if k % 60 == 0:
			if m.global_position.distance_to(pos_ref) < 0.12:
				preso += 60
				if preso >= 180:
					info("possivel bloqueio indo para %s; pos=%s estado=%d" % [str(alvo), str(m.global_position), m.estado])
					break
			else:
				preso = 0
				pos_ref = m.global_position
	larga_mov()
	if correr:
		segurar_correr(false)
	if saltar:
		segurar_saltar(false)
	var pos_fim: Vector3 = m.global_position
	var ok: bool = Vector2(pos_fim.x, pos_fim.z).distance_to(alvo) <= perto
	if fim.is_valid() and bool(fim.call()):
		ok = true
	return ok


func andar_rota(pontos: Array[Vector2], perto: float, limite_por_ponto: int, fim: Callable = Callable(), correr: bool = false, saltar: bool = false) -> bool:
	for pt: Vector2 in pontos:
		if fim.is_valid() and bool(fim.call()):
			return true
		var ok: bool = await ate(pt, perto, limite_por_ponto, fim, correr, saltar)
		if fim.is_valid() and bool(fim.call()):
			return true
		if not ok:
			info("nao alcancou ponto %s; pos=%s" % [str(pt), str(m.global_position)])
			return false
	return true


func segue_mae(fim: Callable, limite: int, correr: bool = false) -> bool:
	var k: int = 0
	if correr:
		segurar_correr(true)
	while not bool(fim.call()) and k < limite:
		var mp: Vector3 = mae.global_position
		var alvo: Vector2 = Vector2(mp.x, mp.z)
		var pos: Vector3 = m.global_position
		if Vector2(pos.x, pos.z).distance_to(alvo) > 2.2:
			empurra(alvo)
		else:
			larga_mov()
		await physics_frame
		k += 1
	larga_mov()
	if correr:
		segurar_correr(false)
	return bool(fim.call())


## Atalho identico ao 'forja' de testes/correr_volta.gd: deixa pronto diante da forja com a chave
func preparar_forja() -> bool:
	p = load("res://historia/abertura.tscn").instantiate()
	root.add_child(p)
	await process_frame
	vila = p.vila
	tela = p.tela
	m = vila.menino
	mico = vila.mico
	oficina = p.oficina
	relogio = p.relogio
	p.pulou = true
	var k: int = 0
	while bool(p.em_cena) and k < 300:
		await process_frame
		k += 1
	await quadros(60)
	vila.mudar(false)
	m.position = Vector3(-0.9, 1.7, 4.6)
	var guia: Morador = p._guia
	guia.position = Vector3(-0.9, 1.7, 3.0)
	p._chegada()
	await quadros(760)
	var pesca_no: Node3D = p.pesca
	pesca_no.terminou.emit(1)
	await quadros(200)
	var f: Node3D = p.festa
	f.entrar(p.porto)
	f.pronto = true
	f.comemorar()
	f._concluir()
	await quadros(10)
	f.sair()
	await quadros(5)
	v = p.volta
	if v == null:
		ver(false, "volta nao foi criada")
		return false
	mae = v.mae
	v.hora_de_dormir.connect(func() -> void: dormiu_sinal[0] += 1)
	# Mesmo atalho 'forja' de testes/correr_volta.gd
	v._hora(1.0)
	v._falando = false
	v.modo = "caminho"
	var rota_forja: Array = v.FORJA
	v._leva(rota_forja)
	v._rota.assign([rota_forja[-1]])
	mae.position = Vector3(11.0, 1.7, 2.4)
	m.position = Vector3(9.6, 1.7, 2.6)
	vila.camera.teletransportar()
	k = 0
	while (String(v.modo) != "forja" or bool(v._falando) or not bool(oficina.com_chave)) and k < 800:
		await physics_frame
		k += 1
	ver(String(v.modo) == "forja" and bool(oficina.com_chave) and "Abra" in tela.alvo.text, "chegou a forja com chave: " + tela.alvo.text)
	ver(float(relogio.atual) > 0.95, "entardeceu antes da forja (%.2f)" % float(relogio.atual))
	return String(v.modo) == "forja" and bool(oficina.com_chave)


func ir_porta_oficina() -> bool:
	var ok: bool = await ate(Vector2(14.03, 2.0), 0.45, 700, func() -> bool: return bool(oficina._pode_abrir))
	await quadros(5)
	ver(bool(oficina._pode_abrir), "chegou a porta da forja podendo abrir/entrar (ok=%s pos=%s)" % [str(ok), str(m.position)])
	return bool(oficina._pode_abrir)


func abrir_e_entrar_oficina(esperar_falas: bool = true) -> bool:
	if not await ir_porta_oficina():
		return false
	var ja_aberta: bool = oficina.aberta
	await aperta()
	var k: int = 0
	var lim: int = 120 if ja_aberta else 420
	while StringName(oficina.modo) != &"sala" and k < lim:
		await physics_frame
		k += 1
	ver(StringName(oficina.modo) == &"sala", "entrou na oficina (modo=%s aberta_antes=%s)" % [String(oficina.modo), str(ja_aberta)])
	if esperar_falas:
		await esperar_fala_acabar(800)
	return StringName(oficina.modo) == &"sala"


func esperar_fala_acabar(limite: int = 900) -> void:
	var k: int = 0
	while bool(v._falando) and k < limite:
		await physics_frame
		k += 1
	ver(not bool(v._falando), "fala terminou em %d quadros" % k)


func sair_oficina_pela_porta() -> bool:
	var sala: Node3D = oficina.sala
	var p1: Vector3 = sala.to_global(Vector3(1.8, 0.0, 1.5))
	var p2: Vector3 = sala.to_global(Vector3(3.0, 0.0, 2.4))
	var perto_porta: Callable = func() -> bool:
		var pl: Vector3 = sala.to_local(m.global_position)
		return pl.z > 1.95 and absf(pl.x - PORTA_LOCAL_SALA.x) < 0.95
	await andar_rota([Vector2(p1.x, p1.z), Vector2(p2.x, p2.z)], 0.5, 500, perto_porta)
	await quadros(5)
	await aperta()
	await quadros(15)
	var saiu_ok: bool = StringName(oficina.modo) == &"fora"
	ver(saiu_ok, "saiu da oficina pela porta (modo=%s pos=%s)" % [String(oficina.modo), str(m.position)])
	return saiu_ok


func pegar_pista(id: StringName) -> bool:
	var sala: Node3D = oficina.sala
	var alvo_node: Node3D = oficina.get_node(NodePath(id))
	var alvo: Vector3 = alvo_node.global_position
	var centro: Vector3 = sala.to_global(Vector3(0.2, 0.0, 0.5))
	var perto_pista: Callable = func() -> bool: return StringName(oficina._proxima()) == id
	if not bool(perto_pista.call()):
		await ate(Vector2(centro.x, centro.z), 0.9, 300, perto_pista)
		await ate(Vector2(alvo.x, alvo.z), 1.5, 500, perto_pista)
	await quadros(4)
	ver(StringName(oficina._proxima()) == id, "perto da pista %s (prox=%s pos_local=%s)" % [String(id), String(oficina._proxima()), str(sala.to_local(m.global_position))])
	if StringName(oficina._proxima()) != id:
		return false
	await aperta()
	await quadros(20)
	ver(StringName(oficina.modo) == &"olhar", "entrou em modo olhar na pista %s (modo=%s)" % [String(id), String(oficina.modo)])
	await esperar_fala_acabar(1100)
	var feitas: Dictionary = oficina.feitas
	ver(feitas.has(id) and not alvo_node.visible, "pista %s recolhida e oculta" % String(id))
	return feitas.has(id)


func voltar_para_casa_e_dormir(correr: bool = false) -> void:
	if StringName(oficina.modo) != &"fora":
		await sair_oficina_pela_porta()
	await quadros(20)
	ver(String(v.modo) == "noite" and int(v.pistas) == 2, "pronto para regressar de noite (modo=%s pistas=%d)" % [String(v.modo), int(v.pistas)])
	ver(float(relogio.atual) > 1.9, "ja e noite (%.2f)" % float(relogio.atual))
	if correr:
		var porta_x: float = vila.PORTA
		var rota_reg: Array[Vector2] = [
			Vector2(9.4, 2.4),
			Vector2(3.0, 3.4),
			Vector2(-3.4, 3.2),
			Vector2(-7.0, 0.8),
			Vector2(-7.0, -9.6),
			Vector2(-8.6, -11.4),
			Vector2(porta_x, -12.6),
		]
		ver(await andar_rota(rota_reg, 0.7, 500, Callable(), true, false), "correu a frente da mamae no regresso")
		info("chegou a porta de casa correndo no regresso: menino=%s mae=%s dist=%.2f" % [str(m.position), str(mae.position), m.position.distance_to(mae.position)])
	else:
		var mp: Vector3 = mae.global_position
		if m.global_position.distance_to(mp) > 4.0:
			await ate(Vector2(mp.x, mp.z), 2.5, 800)
		ver(await segue_mae(func() -> bool: return Array(v._rota).is_empty(), 60 * 45), "voltou para casa com a mamae (pos=%s mae=%s)" % [str(m.position), str(mae.position)])
	var porta_x2: float = vila.PORTA
	await ate(Vector2(porta_x2, -12.6), 0.45, 600, func() -> bool: return bool(vila.dentro), correr, false)
	await ate(Vector2(porta_x2, -15.6), 0.35, 600, func() -> bool: return bool(vila.dentro), correr, false)
	ver(bool(vila.dentro), "entrou em casa para dormir (pos=%s)" % str(m.position))
	var k: int = 0
	while dormiu_sinal[0] == 0 and k < 600:
		await physics_frame
		k += 1
	ver(String(v.modo) == "fim" and dormiu_sinal[0] == 1, "chegou ao fim / hora de dormir (modo=%s sinal=%d)" % [String(v.modo), dormiu_sinal[0]])


# ---------------------------------------------------------------------------
# CASOS DE TESTE
# ---------------------------------------------------------------------------

## 1) Apertar Esc enquanto a porta abre
func caso_esc_porta() -> void:
	if not await ir_porta_oficina():
		return
	var pos_mae_antes: Vector3 = mae.position
	await aperta()
	await quadros(45)
	ver(StringName(oficina.modo) == &"porta", "porta esta a abrir antes do Esc (modo=%s)" % String(oficina.modo))
	await apertar_voltar()
	await quadros(10)
	ver(StringName(oficina.modo) == &"fora", "Esc cancelou a abertura da porta (modo=%s)" % String(oficina.modo))
	ver(m.is_physics_processing(), "menino voltou a mexer apos Esc na porta")
	ver(root.get_camera_3d() == vila.camera.camera, "camera orbital restaurada apos Esc na porta")
	info("apos Esc na porta: aberta=%s mae_antes=%s mae_depois=%s objetivo='%s'" % [str(oficina.aberta), str(pos_mae_antes), str(mae.position), tela.alvo.text])
	# Agora abre de verdade, pega as 2 pistas e conclui
	await abrir_e_entrar_oficina(true)
	await pegar_pista(&"achado_mico")
	await pegar_pista(&"achado_menino")
	await voltar_para_casa_e_dormir()


## 2) Sair logo ao entrar
func caso_sair_logo() -> void:
	await abrir_e_entrar_oficina(true)
	ver("0 de 2" in tela.alvo.text, "objetivo inicial de busca: " + tela.alvo.text)
	await sair_oficina_pela_porta()
	ver(int(v.pistas) == 0 and "faltam" in tela.alvo.text, "fora lembra que faltam pistas: " + tela.alvo.text)
	ver(mae.visible, "mamae visivel fora da oficina")
	info("apos sair logo sem pistas: relogio=%.2f" % float(relogio.atual))
	# Entra de novo, pega as 2 pistas e conclui
	await abrir_e_entrar_oficina(false)
	ver("0 de 2" in tela.alvo.text, "voltou para a busca 0 de 2: " + tela.alvo.text)
	await pegar_pista(&"achado_mico")
	await pegar_pista(&"achado_menino")
	await voltar_para_casa_e_dormir()


## 3) Carregar no botao durante todas as falas
func caso_carregar_falas() -> void:
	await abrir_e_entrar_oficina(false)
	ver(bool(v._falando), "entrou na oficina com fala inicial ativa")
	# Segura agir sem largar durante toda a fala inicial, andando perto da bancada
	segurar_agir(true)
	var alvo_m: Vector3 = oficina.get_node("achado_menino").global_position
	var k: int = 0
	while bool(v._falando) and k < 800:
		if Vector2(m.global_position.x, m.global_position.z).distance_to(Vector2(alvo_m.x, alvo_m.z)) > 1.4:
			empurra(Vector2(alvo_m.x, alvo_m.z))
		else:
			larga_mov()
		await physics_frame
		k += 1
	larga_mov()
	await quadros(15)
	ver(StringName(oficina.modo) == &"sala" and int(v.pistas) == 0, "segurar agir nas falas iniciais nao trava nem dispara pista (modo=%s pistas=%d)" % [String(oficina.modo), int(v.pistas)])
	segurar_agir(false)
	await quadros(6)
	# Pega a 1a pista e segura agir durante todas as falas de _achou
	var perto1: bool = await ate(Vector2(alvo_m.x, alvo_m.z), 1.5, 400, func() -> bool: return StringName(oficina._proxima()) == &"achado_menino")
	ver(perto1 and StringName(oficina._proxima()) == &"achado_menino", "pronto para 1a pista")
	segurar_agir(true)
	await quadros(20)
	ver(StringName(oficina.modo) == &"olhar", "abriu 1a pista mantendo agir carregado")
	await esperar_fala_acabar(1000)
	ver(int(v.pistas) == 1 and StringName(oficina.modo) == &"sala", "1a pista concluida mesmo segurando agir (pistas=%d modo=%s)" % [int(v.pistas), String(oficina.modo)])
	segurar_agir(false)
	await quadros(6)
	# Pega a 2a pista e segura agir durante todas as falas finais
	var alvo_c: Vector3 = oficina.get_node("achado_mico").global_position
	var centro: Vector3 = oficina.sala.to_global(Vector3(0.2, 0.0, 0.5))
	await ate(Vector2(centro.x, centro.z), 0.9, 300)
	await ate(Vector2(alvo_c.x, alvo_c.z), 1.5, 500, func() -> bool: return StringName(oficina._proxima()) == &"achado_mico")
	segurar_agir(true)
	await quadros(20)
	ver(StringName(oficina.modo) == &"olhar", "abriu 2a pista mantendo agir carregado")
	await esperar_fala_acabar(1200)
	segurar_agir(false)
	await quadros(6)
	ver(int(v.pistas) == 2 and String(v.modo) == "noite", "2a pista e modo noite concluidos segurando agir (pistas=%d modo=%s)" % [int(v.pistas), String(v.modo)])
	await voltar_para_casa_e_dormir()


## 4) Achar primeiro o mapa e depois a bussola
func caso_mapa_depois_bussola() -> void:
	await abrir_e_entrar_oficina(true)
	ver(await pegar_pista(&"achado_menino"), "achou primeiro o mapa")
	ver(int(v.pistas) == 1 and "1 de 2" in tela.alvo.text, "objetivo mostra 1 de 2 apos o mapa: " + tela.alvo.text)
	ver(await pegar_pista(&"achado_mico"), "achou depois a bussola")
	ver(int(v.pistas) == 2 and String(v.modo) == "noite", "concluiu as duas pistas na ordem mapa -> bussola")
	await voltar_para_casa_e_dormir()


## 5) Sair da oficina so com uma pista e voltar
func caso_sair_uma_pista() -> void:
	await abrir_e_entrar_oficina(true)
	ver(await pegar_pista(&"achado_menino"), "achou 1a pista (mapa)")
	ver(int(v.pistas) == 1 and "1 de 2" in tela.alvo.text, "1 de 2 antes de sair: " + tela.alvo.text)
	await sair_oficina_pela_porta()
	ver(int(v.pistas) == 1 and String(v.modo) == "busca" and "faltam" in tela.alvo.text, "fora lembra que faltam pistas com 1 achada: " + tela.alvo.text)
	await quadros(15)
	await abrir_e_entrar_oficina(false)
	ver(int(v.pistas) == 1 and "1 de 2" in tela.alvo.text, "voltou para oficina mantendo 1 de 2: " + tela.alvo.text)
	var mapa_node: Node3D = oficina.get_node("achado_menino")
	ver(not mapa_node.visible, "pista ja achada continua oculta ao voltar")
	ver(await pegar_pista(&"achado_mico"), "achou a 2a pista apos voltar")
	await voltar_para_casa_e_dormir()


## 6) Ir para casa sem achar as pistas
func caso_casa_sem_pistas() -> void:
	await abrir_e_entrar_oficina(true)
	await sair_oficina_pela_porta()
	var porta_x: float = vila.PORTA
	var rota_casa: Array[Vector2] = [
		Vector2(9.4, 2.4),
		Vector2(3.0, 3.4),
		Vector2(-3.4, 3.2),
		Vector2(-7.0, 0.8),
		Vector2(-7.0, -9.6),
		Vector2(-8.6, -11.4),
		Vector2(porta_x, -12.6),
	]
	ver(await andar_rota(rota_casa, 0.7, 500, Callable(), true, false), "foi ate a porta de casa sem achar pistas")
	await ate(Vector2(porta_x, -15.6), 0.35, 600, func() -> bool: return bool(vila.dentro), true, false)
	ver(bool(vila.dentro), "entrou em casa sem pistas")
	var na_sala: Node3D = v._na_sala
	ver(String(v.modo) == "busca" and not na_sala.visible and dormiu_sinal[0] == 0, "entrar em casa sem pistas nao dispara boa noite (modo=%s)" % String(v.modo))
	ver("faltam" in tela.alvo.text, "em casa ainda lembra de voltar a forja: " + tela.alvo.text)
	# Sai de casa e volta para a forja
	var o: Vector3 = vila.origem_quarto
	await ate(Vector2(o.x, o.z - 2.4), 0.35, 600)
	await ate(Vector2(o.x, o.z - 4.4), 0.25, 600, func() -> bool: return not bool(vila.dentro))
	ver(not bool(vila.dentro), "saiu de casa para voltar a forja")
	var rota_volta_forja: Array[Vector2] = [
		Vector2(-8.6, -11.4),
		Vector2(-7.0, -9.6),
		Vector2(-7.0, 0.8),
		Vector2(-3.4, 3.2),
		Vector2(3.0, 3.4),
		Vector2(9.4, 2.4),
		Vector2(14.03, 2.0),
	]
	ver(await andar_rota(rota_volta_forja, 0.75, 500, func() -> bool: return bool(oficina._pode_abrir), true, false), "voltou de casa ate a forja")
	await abrir_e_entrar_oficina(false)
	await pegar_pista(&"achado_mico")
	await pegar_pista(&"achado_menino")
	await voltar_para_casa_e_dormir()


## 7) Ficar parado 20 segundos na oficina
func caso_parado_20s() -> void:
	await abrir_e_entrar_oficina(true)
	var pos_ini: Vector3 = m.global_position
	await quadros(1200)  # 20 segundos a 60 Hz
	var na_forja: Node3D = v._na_forja
	ver(StringName(oficina.modo) == &"sala" and String(v.modo) == "busca", "apos 20s parado, oficina continua ativa e em busca")
	ver(m.is_physics_processing() and na_forja.visible, "menino e mamae normais apos 20s parado (desloc=%.2f)" % m.global_position.distance_to(pos_ini))
	await pegar_pista(&"achado_mico")
	await pegar_pista(&"achado_menino")
	await voltar_para_casa_e_dormir()


## 8) Correr a frente da mamae no regresso
func caso_correr_regresso() -> void:
	await abrir_e_entrar_oficina(true)
	await pegar_pista(&"achado_mico")
	await pegar_pista(&"achado_menino")
	await voltar_para_casa_e_dormir(true)


## 9) Cair na agua de noite
func caso_agua_noite() -> void:
	await abrir_e_entrar_oficina(true)
	await pegar_pista(&"achado_mico")
	await pegar_pista(&"achado_menino")
	await sair_oficina_pela_porta()
	await quadros(20)
	ver(float(relogio.atual) > 1.9, "saiu para a noite (%.2f)" % float(relogio.atual))
	# Anda ate a borda do cais (x=5.0, z=4.2 -> 7.8) e cai na agua de noite
	await andar_rota([Vector2(9.4, 3.2), Vector2(5.0, 4.2), Vector2(5.0, 7.8)], 0.55, 500, func() -> bool: return m.estado == Jogador.Estado.NADANDO)
	await quadros(30)
	ver(m.estado == Jogador.Estado.NADANDO, "caiu na agua de noite (pos=%s estado=%d)" % [str(m.position), m.estado])
	ver(mico.estado == Companheiro.Estado.NAS_COSTAS, "mico subiu nas costas ao nadar de noite (estado=%d)" % mico.estado)
	# Volta pela escada submersa do cais em x=2, z=9.5 -> 4.0
	await andar_rota([Vector2(2.0, 9.5), Vector2(2.0, 7.0), Vector2(2.0, 4.0)], 0.7, 700, func() -> bool: return m.position.z < 4.5 and m.position.y > 1.2)
	await quadros(30)
	ver(m.estado != Jogador.Estado.NADANDO and m.position.y > 1.2, "saiu da agua de noite pela escada do cais (pos=%s)" % str(m.position))
	ver(mico.estado != Companheiro.Estado.NAS_COSTAS, "mico desceu das costas em terra de noite (estado=%d)" % mico.estado)
	await voltar_para_casa_e_dormir()


## 10) Tudo com controle (InputEventJoypadMotion + InputEventJoypadButton)
func caso_controle() -> void:
	usar_controle = true
	await abrir_e_entrar_oficina(true)
	# Testa se apertar B (correr no controle) dentro da oficina expulsa da sala
	enviar_joy_btn(JOY_BUTTON_B, true)
	await quadros(6)
	enviar_joy_btn(JOY_BUTTON_B, false)
	await quadros(10)
	var ficou_sala: bool = StringName(oficina.modo) == &"sala"
	ver(ficou_sala, "apertar B (correr no controle) dentro da oficina nao deve expulsar da sala (modo=%s)" % String(oficina.modo))
	if not ficou_sala:
		# Reentra na oficina com controle para provar que da para seguir a historia
		await abrir_e_entrar_oficina(false)
	await pegar_pista(&"achado_mico")
	await pegar_pista(&"achado_menino")
	await sair_oficina_pela_porta()
	# Testa pulo (A) no regresso e segue com analogico + B (correr)
	segurar_saltar(true)
	await quadros(6)
	segurar_saltar(false)
	await voltar_para_casa_e_dormir(false)


func _initialize() -> void:
	call_deferred("_rodar")


func _rodar() -> void:
	var args: PackedStringArray = OS.get_cmdline_user_args()
	if args.size() > 0:
		caso = args[0]
	Entradas.garantir_acoes()
	if not await preparar_forja():
		print("CASO %s: %d testes, %d falhas" % [caso, contas, falhas])
		quit(1)
		return

	match caso:
		"esc_porta":
			await caso_esc_porta()
		"sair_logo":
			await caso_sair_logo()
		"carregar_falas":
			await caso_carregar_falas()
		"mapa_depois_bussola":
			await caso_mapa_depois_bussola()
		"sair_uma_pista":
			await caso_sair_uma_pista()
		"casa_sem_pistas":
			await caso_casa_sem_pistas()
		"parado_20s":
			await caso_parado_20s()
		"correr_regresso":
			await caso_correr_regresso()
		"agua_noite":
			await caso_agua_noite()
		"controle":
			await caso_controle()
		_:
			ver(false, "caso desconhecido: " + caso)

	larga_tudo()
	print("CASO %s: %d testes, %d falhas" % [caso, contas, falhas])
	quit(1 if falhas > 0 else 0)
