extends SceneTree
## Casos dificeis do trecho da volta (pos-festa: encontro, casa, quarto, forja).
## Uso (da raiz do repositorio):
##   sh ferramentas/godot.sh --headless --fixed-fps 60 --path _bussola_volta --script res://testes/correr_volta_dificil.gd -- CASO
## Casos:
##   taverna_caminho, correr_frente, pescar_caminho, agua_caminho,
##   segurar_arrumar, arrumar_falas, sair_tres_montes, longe_forja,
##   casa_forja, controle

const SAVE_PESCA: String = "user://pesca.cfg"
const ACOES: Array[StringName] = [&"mover_direita", &"mover_esquerda", &"mover_tras", &"mover_frente"]

var falhas: int = 0
var contas: int = 0
var caso: String = "taverna_caminho"
var usar_controle: bool = false

var p: Node
var vila: Node3D
var tela: Legenda
var m: Jogador
var mico: Companheiro
var v: Node3D
var mae: Morador


func ver(certo: bool, texto: String) -> void:
	contas += 1
	if not certo:
		falhas += 1
		print("FALHA [%s] %s" % [caso, texto])


func info(texto: String) -> void:
	print("INFO [%s] %s" % [caso, texto])


func limpar_save() -> void:
	if OS.has_environment("TESTE_ISOLADO") and FileAccess.file_exists(SAVE_PESCA):
		DirAccess.remove_absolute(ProjectSettings.globalize_path(SAVE_PESCA))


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
	enviar_tecla(KEY_C, false)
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
	var pos: Vector3 = m.position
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
	if correr:
		segurar_correr(true)
	while k < limite:
		if fim.is_valid() and bool(fim.call()):
			break
		var pos: Vector3 = m.position
		if Vector2(pos.x, pos.z).distance_to(alvo) <= perto:
			break
		empurra(alvo)
		if saltar:
			segurar_saltar((k % 34) < 6)
		await physics_frame
		k += 1
	larga_mov()
	if correr:
		segurar_correr(false)
	if saltar:
		segurar_saltar(false)
	var pos_fim: Vector3 = m.position
	var chegou: bool = Vector2(pos_fim.x, pos_fim.z).distance_to(alvo) <= perto
	if fim.is_valid() and bool(fim.call()):
		chegou = true
	return chegou


func andar_rota(pontos: Array[Vector2], perto: float, limite_por_ponto: int, fim: Callable = Callable(), correr: bool = false, saltar: bool = false) -> bool:
	for pt: Vector2 in pontos:
		if fim.is_valid() and bool(fim.call()):
			return true
		var ok: bool = await ate(pt, perto, limite_por_ponto, fim, correr, saltar)
		if fim.is_valid() and bool(fim.call()):
			return true
		if not ok:
			info("nao alcancou ponto %s; pos=%s" % [str(pt), str(m.position)])
			return false
	return true


func segue_mae(fim: Callable, limite: int, correr: bool = false) -> bool:
	var k: int = 0
	if correr:
		segurar_correr(true)
	while not bool(fim.call()) and k < limite:
		var mp: Vector3 = mae.position
		var alvo: Vector2 = Vector2(mp.x, mp.z)
		var pos: Vector3 = m.position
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


## Atalho identico ao correr_volta.gd ate o momento em que o menino sai da festa e a volta comeca
func preparar_volta() -> bool:
	p = load("res://historia/abertura.tscn").instantiate()
	root.add_child(p)
	await process_frame
	vila = p.vila
	tela = p.tela
	m = vila.menino
	mico = vila.mico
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
		ver(false, "volta nao foi criada ao sair da festa")
		return false
	mae = v.mae
	var modo_ini: String = v.modo
	ver(modo_ini == "encontro" and mae.visible, "volta iniciou em encontro com a mamae visivel")
	return true


func esperar_encontro_terminar() -> bool:
	var k: int = 0
	while String(v.modo) == "encontro" and k < 1800:
		await physics_frame
		k += 1
	var modo_atual: String = v.modo
	var txt: String = tela.alvo.text
	ver(modo_atual == "casa" and "casa" in txt, "encontro terminou e objetivo pede voltar para casa: " + txt)
	return modo_atual == "casa"


func entrar_em_casa() -> bool:
	var porta_x: float = vila.PORTA
	await ate(Vector2(porta_x, -12.6), 0.45, 700)
	await ate(Vector2(porta_x, -15.6), 0.35, 700, func() -> bool: return bool(vila.dentro))
	var dentro: bool = vila.dentro
	ver(dentro, "entrou em casa pela porta (pos=%s)" % str(m.position))
	return dentro


func sair_do_quarto() -> bool:
	var o: Vector3 = vila.origem_quarto
	await ate(Vector2(o.x, o.z - 2.4), 0.35, 700)
	await ate(Vector2(o.x, o.z - 4.4), 0.25, 700, func() -> bool: return not bool(vila.dentro))
	await quadros(15)
	var fora: bool = not bool(vila.dentro)
	ver(fora, "saiu do quarto pela porta (pos=%s)" % str(m.position))
	return fora


func esperar_falas_quarto() -> void:
	var k: int = 0
	while bool(v._falando) and k < 600:
		await physics_frame
		k += 1
	ver(not bool(v._falando), "falas iniciais do quarto terminaram em %d quadros" % k)


func arrumar_montes(indices: Array[int]) -> void:
	var o: Vector3 = vila.origem_quarto
	var montes: Array = v.montes
	for idx: int in indices:
		var monte: Node3D = montes[idx]
		var mp: Vector3 = monte.position
		var alvo: Vector2 = Vector2(o.x + mp.x, o.z + mp.z)
		var chegou: bool = await ate(alvo, 0.85, 700)
		var pista_txt: String = v.pista()
		ver(chegou and pista_txt == "arrumar", "chegou ao monte %d com convite 'arrumar' (chegou=%s pista='%s')" % [idx, str(chegou), pista_txt])
		var antes: int = v.arrumados
		await aperta()
		await quadros(25)
		var depois: int = v.arrumados
		ver(depois == antes + 1, "monte %d arrumado (%d -> %d)" % [idx, antes, depois])


func concluir_quarto_e_ir_forja(ordem: Array[int] = [2, 4, 3, 1, 0]) -> void:
	if int(v.arrumados) < 5:
		await arrumar_montes(ordem)
	var arr: int = v.arrumados
	var modo_q: String = v.modo
	ver(arr == 5 and modo_q == "conversa", "todos os 5 montes arrumados e conversa iniciada (arr=%d modo=%s)" % [arr, modo_q])
	var k: int = 0
	while String(v.modo) == "conversa" and k < 1500:
		await physics_frame
		k += 1
	var modo_c: String = v.modo
	var txt_c: String = tela.alvo.text
	ver(modo_c == "caminho" and "forja" in txt_c, "conversa acabou e objetivo pede ir a forja: " + txt_c)
	await sair_do_quarto()
	await ir_ate_forja_com_mae()


func ir_ate_forja_com_mae() -> void:
	var chegou_sinal: Array[int] = [0]
	v.chegou_forja.connect(func() -> void: chegou_sinal[0] += 1)
	var foi: bool = await segue_mae(func() -> bool: return String(v.modo) == "forja", 60 * 50)
	ver(foi and String(v.modo) == "forja", "chegaram a forja (modo=%s menino=%s mae=%s)" % [String(v.modo), str(m.position), str(mae.position)])
	var k: int = 0
	while chegou_sinal[0] == 0 and k < 500:
		await physics_frame
		k += 1
	ver(chegou_sinal[0] == 1, "chegou_forja emitido uma vez (%d)" % chegou_sinal[0])


func esperar_fase_pesca(l: RefCounted, fase: StringName, limite: int = 700) -> bool:
	for i: int in limite:
		var atual: StringName = l.fase
		if atual == fase:
			return true
		await physics_frame
	ver(false, "pesca: esperava fase '%s', ficou '%s'" % [String(fase), String(l.fase)])
	return false


func pescar_um_peixe() -> bool:
	var pesca_no: Node3D = p.pesca
	var l: RefCounted = pesca_no.lance
	await aperta()
	if not await esperar_fase_pesca(l, &"pronto", 900):
		return false
	segurar_agir(true)
	if not await esperar_fase_pesca(l, &"carrega", 120):
		segurar_agir(false)
		return false
	await quadros(45)
	segurar_agir(false)
	if not await esperar_fase_pesca(l, &"espera", 180):
		return false
	if not await esperar_fase_pesca(l, &"morde", 400):
		return false
	segurar_agir(true)
	if not await esperar_fase_pesca(l, &"luta", 90):
		segurar_agir(false)
		return false
	var aliviando: bool = false
	for i: int in 900:
		if StringName(l.fase) != &"luta":
			break
		var tensao: float = l.tensao
		if tensao > 0.68:
			aliviando = true
		elif tensao < 0.22:
			aliviando = false
		segurar_agir(not aliviando)
		await physics_frame
	segurar_agir(false)
	if not await esperar_fase_pesca(l, &"salto", 60):
		return false
	if not await esperar_fase_pesca(l, &"mostra", 180):
		return false
	if not await esperar_fase_pesca(l, &"livre", 500):
		return false
	return true


# ---------------------------------------------------------------------------
# CASOS DE TESTE
# ---------------------------------------------------------------------------

## 1) Entrar na taverna durante a caminhada para casa
func caso_taverna_caminho() -> void:
	if not await esperar_encontro_terminar():
		return
	var f: Node3D = p.festa
	# Anda um pouco com a mamae e depois volta para a porta da taverna
	await segue_mae(func() -> bool: return m.position.x < -2.2, 240)
	await ate(Vector2(0.0, 1.2), 0.55, 600, func() -> bool: return String(f.pista()) == "entrar")
	var pista_f: String = f.pista()
	info("na porta da taverna durante modo='casa': pista='%s' festa.porto=%s" % [pista_f, str(f.porto != null)])
	if pista_f == "entrar":
		await aperta()
		await quadros(15)
		var modo_f: String = f.modo
		ver(modo_f == "sala", "entrou na taverna durante caminhada para casa (modo=%s)" % modo_f)
		var sala_f: Node3D = f.sala
		var acesa: bool = sala_f.acesa
		info("dentro da taverna durante volta: sala.acesa=%s mae.process_mode=%d objetivo='%s'" % [str(acesa), mae.process_mode, tela.alvo.text])
		# Sai da taverna pela porta (ou Esc)
		enviar_tecla(KEY_ESCAPE, true)
		await quadros(4)
		enviar_tecla(KEY_ESCAPE, false)
		await quadros(15)
		ver(String(f.modo) == "fora", "saiu da taverna de volta a vila (modo=%s)" % String(f.modo))
	var txt_pos: String = tela.alvo.text
	ver(String(v.modo) == "casa" and "casa" in txt_pos, "objetivo preservado apos taverna: " + txt_pos)
	# Reencontra a mamae e conclui a historia
	var mp: Vector3 = mae.position
	await ate(Vector2(mp.x, mp.z), 2.5, 900)
	ver(await segue_mae(func() -> bool: return Array(v._rota).is_empty(), 60 * 40), "chegou a porta de casa apos desvio na taverna")
	await entrar_em_casa()
	await esperar_falas_quarto()
	await concluir_quarto_e_ir_forja()


## 2) Correr a frente da mamae ate casa
func caso_correr_frente() -> void:
	if not await esperar_encontro_terminar():
		return
	var porta_x: float = vila.PORTA
	var rota_casa: Array[Vector2] = [
		Vector2(-3.4, 3.2),
		Vector2(-7.0, 0.8),
		Vector2(-7.0, -9.6),
		Vector2(-8.6, -11.4),
		Vector2(porta_x, -12.6),
	]
	ver(await andar_rota(rota_casa, 0.65, 600, Callable(), true, false), "correu a frente da mamae ate a porta de casa")
	var dist_mae: float = m.position.distance_to(mae.position)
	info("chegou a casa correndo na frente: menino=%s mae=%s dist=%.2f" % [str(m.position), str(mae.position), dist_mae])
	# Entra em casa mesmo com a mamae longe atras
	await ate(Vector2(porta_x, -15.6), 0.35, 600, func() -> bool: return bool(vila.dentro), true, false)
	var na_sala: Node3D = v._na_sala
	for q: int in 240:  # ele chegou primeiro: a mamae ainda vem a caminho
		if v.modo != "espera": break
		await physics_frame
	ver(bool(vila.dentro) and String(v.modo) == "quarto" and na_sala.visible, "entrou no quarto correndo a frente da mamae (modo=%s)" % String(v.modo))
	await esperar_falas_quarto()
	await concluir_quarto_e_ir_forja()


## 3) Ir pescar em vez de ir para casa
func caso_pescar_caminho() -> void:
	limpar_save()
	if not await esperar_encontro_terminar():
		return
	var pesca_no: Node3D = p.pesca
	var rota_pier: Array[Vector2] = [
		Vector2(-3.5, 3.6),
		Vector2(-7.2, 3.8),
		Vector2(-9.9, 4.2),
		Vector2(-9.9, 6.8),
		Vector2(-9.8, 12.0),
		Vector2(-9.8, 16.0),
	]
	await andar_rota(rota_pier, 0.55, 700, func() -> bool: return bool(pesca_no.perto()))
	ver(bool(pesca_no.perto()), "chegou ao pier em vez de ir para casa (pos=%s)" % str(m.position))
	if bool(pesca_no.perto()):
		ver(await pescar_um_peixe(), "pescou um peixe durante a caminhada para casa")
		await quadros(15)
		var txt_pos: String = tela.alvo.text
		ver(String(v.modo) == "casa" and "casa" in txt_pos, "objetivo voltou para casa apos pescar: " + txt_pos)
	# Volta do pier para a praca, reencontra a mamae e segue a historia
	var volta_pier: Array[Vector2] = [
		Vector2(-9.8, 12.0),
		Vector2(-9.9, 6.8),
		Vector2(-9.9, 4.2),
		Vector2(-7.0, 3.6),
	]
	await andar_rota(volta_pier, 0.65, 700)
	var mp: Vector3 = mae.position
	await ate(Vector2(mp.x, mp.z), 2.5, 900)
	ver(await segue_mae(func() -> bool: return Array(v._rota).is_empty(), 60 * 40), "chegou a casa depois de pescar")
	await entrar_em_casa()
	await esperar_falas_quarto()
	await concluir_quarto_e_ir_forja()
	limpar_save()


## 4) Cair na agua durante o caminho
func caso_agua_caminho() -> void:
	if not await esperar_encontro_terminar():
		return
	# Sai do cais para a agua perto da praca
	await andar_rota([Vector2(-3.5, 4.2), Vector2(-3.5, 7.8)], 0.5, 500, func() -> bool: return m.estado == Jogador.Estado.NADANDO)
	await quadros(30)
	ver(m.estado == Jogador.Estado.NADANDO, "caiu na agua durante o caminho (pos=%s estado=%d)" % [str(m.position), m.estado])
	ver(mico.estado == Companheiro.Estado.NAS_COSTAS, "mico subiu nas costas ao nadar (estado=%d)" % mico.estado)
	# Tenta subir direto no paredao do cais (z=4.2) para registrar o comportamento
	await ate(Vector2(-3.5, 4.2), 0.5, 240, func() -> bool: return m.estado != Jogador.Estado.NADANDO and m.position.y > 1.2, false, true)
	var subiu_direto: bool = m.estado != Jogador.Estado.NADANDO and m.position.y > 1.2
	info("tentativa subir direto no cais: subiu=%s pos=%s estado=%d" % [str(subiu_direto), str(m.position), m.estado])
	if not subiu_direto:
		# Nada ate a rampa submersa do cais em x=2, z=9 -> z=4
		var rota_escada: Array[Vector2] = [Vector2(2.0, 9.5), Vector2(2.0, 7.0), Vector2(2.0, 4.0)]
		await andar_rota(rota_escada, 0.7, 700, func() -> bool: return m.position.z < 4.5 and m.position.y > 1.2)
	await quadros(30)
	ver(m.estado != Jogador.Estado.NADANDO and m.position.y > 1.2, "voltou para o cais apos cair na agua (pos=%s estado=%d)" % [str(m.position), m.estado])
	ver(mico.estado != Companheiro.Estado.NAS_COSTAS, "mico desceu das costas em terra (estado=%d)" % mico.estado)
	# Volta ate a mamae e segue a historia
	var mp: Vector3 = mae.position
	await ate(Vector2(mp.x, mp.z), 2.5, 900)
	ver(await segue_mae(func() -> bool: return Array(v._rota).is_empty(), 60 * 40), "chegou a casa apos sair da agua")
	await entrar_em_casa()
	await esperar_falas_quarto()
	await concluir_quarto_e_ir_forja()


## 5) Arrumar com o botao carregado sem largar
func caso_segurar_arrumar() -> void:
	if not await esperar_encontro_terminar():
		return
	ver(await segue_mae(func() -> bool: return Array(v._rota).is_empty(), 60 * 40), "chegou a porta de casa")
	await entrar_em_casa()
	await esperar_falas_quarto()
	var o: Vector3 = vila.origem_quarto
	var montes: Array = v.montes
	var m2: Node3D = montes[2]
	var m3: Node3D = montes[3]
	# Vai ao monte 2, aperta agir e NAO larga
	await ate(Vector2(o.x + m2.position.x, o.z + m2.position.z), 0.85, 700)
	segurar_agir(true)
	await quadros(20)
	ver(int(v.arrumados) == 1, "primeiro monte arrumou ao apertar agir (arr=%d)" % int(v.arrumados))
	# Mantendo agir carregado sem largar, vai ao monte 3
	await ate(Vector2(o.x + m3.position.x, o.z + m3.position.z), 0.85, 700)
	await quadros(30)
	var arr_seg: int = v.arrumados
	info("no monte 3 mantendo agir carregado sem largar: arrumados=%d pista='%s'" % [arr_seg, String(v.pista())])
	ver(arr_seg == 1, "nao dispara segundo monte sem largar o botao (arr=%d)" % arr_seg)
	segurar_agir(false)
	await quadros(8)
	# Agora larga e aperta normalmente para arrumar os 4 restantes
	await concluir_quarto_e_ir_forja([3, 4, 1, 0])


## 6) Arrumar durante as falas
func caso_arrumar_falas() -> void:
	if not await esperar_encontro_terminar():
		return
	ver(await segue_mae(func() -> bool: return Array(v._rota).is_empty(), 60 * 40), "chegou a porta de casa")
	await entrar_em_casa()
	await quadros(10)
	ver(bool(v._falando), "entrou no quarto com a mamae falando")
	var o: Vector3 = vila.origem_quarto
	var montes: Array = v.montes
	var m2: Node3D = montes[2]
	# Anda ate o monte 2 e tenta arrumar enquanto a mamae ainda fala
	await ate(Vector2(o.x + m2.position.x, o.z + m2.position.z), 0.85, 220)
	if bool(v._falando):
		ver(String(v.pista()) == "", "sem convite 'arrumar' durante as falas da mamae")
		await aperta()
		await aperta()
		ver(int(v.arrumados) == 0, "nao arruma durante as falas da mamae (arr=%d)" % int(v.arrumados))
	else:
		info("falas acabaram antes de chegar ao monte 2")
	await esperar_falas_quarto()
	# Agora arruma os 5 montes (incluindo arrumar o 3o logo durante a fala do mico apos o 2o!)
	await concluir_quarto_e_ir_forja([2, 4, 3, 1, 0])


## 7) Sair do quarto com 3 montes arrumados e voltar
func caso_sair_tres_montes() -> void:
	if not await esperar_encontro_terminar():
		return
	ver(await segue_mae(func() -> bool: return Array(v._rota).is_empty(), 60 * 40), "chegou a porta de casa")
	await entrar_em_casa()
	await esperar_falas_quarto()
	await arrumar_montes([2, 4, 3])
	await quadros(70)
	ver(int(v.arrumados) == 3 and "3 de 5" in tela.alvo.text, "3 montes arrumados antes de sair: " + tela.alvo.text)
	await sair_do_quarto()
	var na_sala: Node3D = v._na_sala
	ver("falta" in tela.alvo.text, "objetivo fora de casa lembra o quarto: " + tela.alvo.text)
	ver(not mae.visible and not na_sala.visible, "mamae fica no quarto (escondida fora)")
	# Anda um pouco fora e volta entrando andando pela porta
	var porta_x: float = vila.PORTA
	await ate(Vector2(porta_x, -11.8), 0.45, 400)
	await entrar_em_casa()
	await quadros(15)
	ver(String(v.modo) == "quarto" and int(v.arrumados) == 3 and "3 de 5" in tela.alvo.text, "voltou ao quarto mantendo 3 de 5: " + tela.alvo.text)
	ver(na_sala.visible, "mamae reaparece no quarto ao voltar")
	var montes: Array = v.montes
	for idx_f: int in [2, 4, 3]:
		var mf: Node3D = montes[idx_f]
		ver(not mf.visible, "monte %d ja arrumado continua oculto" % idx_f)
	# Arruma os 2 que faltam e vai para a forja
	await concluir_quarto_e_ir_forja([1, 0])


## 8) Ficar longe da mamae a caminho da forja
func caso_longe_forja() -> void:
	if not await esperar_encontro_terminar():
		return
	ver(await segue_mae(func() -> bool: return Array(v._rota).is_empty(), 60 * 40), "chegou a porta de casa")
	await entrar_em_casa()
	await esperar_falas_quarto()
	await arrumar_montes([2, 4, 3, 1, 0])
	var k: int = 0
	while String(v.modo) == "conversa" and k < 1500:
		await physics_frame
		k += 1
	ver(String(v.modo) == "caminho", "entrou em modo 'caminho' para a forja")
	await sair_do_quarto()
	# Afasta-se da mamae para oeste (longe da escada) e fica 6 segundos parado longe
	await andar_rota([Vector2(-16.5, -12.2), Vector2(-17.5, -16.0)], 0.7, 600)
	var dist_ini: float = m.position.distance_to(mae.position)
	await quadros(360)
	var dist_fim: float = m.position.distance_to(mae.position)
	info("longe da mamae a caminho da forja: dist_ini=%.2f dist_fim=%.2f mae=%s" % [dist_ini, dist_fim, str(mae.position)])
	ver(String(v.modo) == "caminho" and dist_ini > 6.5, "mamae esperou enquanto o menino ficou longe (dist=%.2f)" % dist_fim)
	# Volta ate a mamae e segue ate a forja
	var mp: Vector3 = mae.position
	await andar_rota([Vector2(-13.0, -12.0), Vector2(mp.x, mp.z)], 2.2, 800)
	await ir_ate_forja_com_mae()


## 9) Voltar a entrar em casa a caminho da forja
func caso_casa_forja() -> void:
	if not await esperar_encontro_terminar():
		return
	ver(await segue_mae(func() -> bool: return Array(v._rota).is_empty(), 60 * 40), "chegou a porta de casa")
	await entrar_em_casa()
	await esperar_falas_quarto()
	await arrumar_montes([2, 4, 3, 1, 0])
	var k: int = 0
	while String(v.modo) == "conversa" and k < 1500:
		await physics_frame
		k += 1
	await sair_do_quarto()
	# Anda um pouco com a mamae no caminho da forja
	await segue_mae(func() -> bool: return m.position.z > -10.5, 240)
	# Da meia-volta e entra novamente em casa
	var porta_x: float = vila.PORTA
	await andar_rota([Vector2(-8.0, -11.5), Vector2(porta_x, -12.6)], 0.55, 700)
	await entrar_em_casa()
	await quadros(20)
	var na_sala: Node3D = v._na_sala
	ver(bool(vila.dentro) and String(v.modo) == "caminho", "voltou a entrar em casa mantendo modo='caminho'")
	ver(not mae.visible and not na_sala.visible, "mamae nao aparece dentro do quarto em modo='caminho'")
	ver("forja" in tela.alvo.text, "objetivo continua apontando a forja dentro de casa: " + tela.alvo.text)
	# Sai de casa de novo, passa pelo topo da escada para reencontrar a mamae e chega a forja
	await sair_do_quarto()
	ver(mae.visible, "mamae voltou a ficar visivel fora de casa")
	var mp: Vector3 = mae.position
	await andar_rota([Vector2(-8.6, -11.4), Vector2(mp.x, mp.z)], 2.2, 900)
	await ir_ate_forja_com_mae()


## 10) Jogar tudo com controle (InputEventJoypadMotion + InputEventJoypadButton)
func caso_controle() -> void:
	usar_controle = true
	if not await esperar_encontro_terminar():
		return
	# Segue a mamae usando analogico esquerdo e testa um pulo (A) e corrida (B)
	segurar_saltar(true)
	await quadros(6)
	segurar_saltar(false)
	ver(await segue_mae(func() -> bool: return Array(v._rota).is_empty(), 60 * 40, true), "chegou a casa com controle (analogico + B)")
	await entrar_em_casa()
	await esperar_falas_quarto()
	await concluir_quarto_e_ir_forja([2, 4, 3, 1, 0])


func _initialize() -> void:
	call_deferred("_rodar")


func _rodar() -> void:
	var args: PackedStringArray = OS.get_cmdline_user_args()
	if args.size() > 0:
		caso = args[0]
	limpar_save()
	Entradas.garantir_acoes()
	if not await preparar_volta():
		print("CASO %s: %d testes, %d falhas" % [caso, contas, falhas])
		quit(1)
		return

	match caso:
		"taverna_caminho":
			await caso_taverna_caminho()
		"correr_frente":
			await caso_correr_frente()
		"pescar_caminho":
			await caso_pescar_caminho()
		"agua_caminho":
			await caso_agua_caminho()
		"segurar_arrumar":
			await caso_segurar_arrumar()
		"arrumar_falas":
			await caso_arrumar_falas()
		"sair_tres_montes":
			await caso_sair_tres_montes()
		"longe_forja":
			await caso_longe_forja()
		"casa_forja":
			await caso_casa_forja()
		"controle":
			await caso_controle()
		_:
			ver(false, "caso desconhecido: " + caso)

	larga_tudo()
	limpar_save()
	print("CASO %s: %d testes, %d falhas" % [caso, contas, falhas])
	quit(1 if falhas > 0 else 0)
