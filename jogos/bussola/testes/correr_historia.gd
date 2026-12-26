extends SceneTree
## Testa a historia inteira so com entradas simuladas (teclado/acoes ou controle),
## sem teletransportar o menino nem emitir sinais do jogo.
## Uso:
##   sh ferramentas/godot.sh --headless --fixed-fps 60 --path _bussola_jogada --script res://testes/correr_historia.gd -- CASO

const ACOES_MOV: Array[StringName] = [&"mover_direita", &"mover_esquerda", &"mover_tras", &"mover_frente"]
const SAVE_PADRAO := "user://pesca.cfg"

var p: Node
var falhas := 0
var contas := 0
var avisos: Array[String] = []
var usar_controle := false
var caso := "pular_esc"


func ver(ok: bool, msg: String) -> void:
	contas += 1
	if not ok:
		falhas += 1
		print("FALHA [%s]: %s" % [caso, msg])


func nota(msg: String) -> void:
	avisos.append(msg)
	print("INFO [%s]: %s" % [caso, msg])


func limpar_save() -> void:
	# so apaga numa pasta de gravacao separada: APPDATA=<pasta> TESTE_ISOLADO=1
	if OS.has_environment("TESTE_ISOLADO") and FileAccess.file_exists(SAVE_PADRAO):
		DirAccess.remove_absolute(ProjectSettings.globalize_path(SAVE_PADRAO))


func enviar_tecla(codigo: Key, pressionada: bool) -> void:
	var ev := InputEventKey.new()
	ev.keycode = codigo
	ev.physical_keycode = codigo
	ev.pressed = pressionada
	Input.parse_input_event(ev)


func enviar_botao_joy(botao: JoyButton, pressionado: bool, dev := 0) -> void:
	var ev := InputEventJoypadButton.new()
	ev.device = dev
	ev.button_index = botao
	ev.pressed = pressionado
	Input.parse_input_event(ev)


func enviar_eixo_joy(eixo: JoyAxis, valor: float, dev := 0) -> void:
	var ev := InputEventJoypadMotion.new()
	ev.device = dev
	ev.axis = eixo
	ev.axis_value = clampf(valor, -1.0, 1.0)
	Input.parse_input_event(ev)


func soltar_tudo() -> void:
	for a: StringName in ACOES_MOV:
		Input.action_release(a)
	Input.action_release(&"correr")
	Input.action_release(&"saltar")
	Input.action_release(&"agir")
	enviar_tecla(KEY_ESCAPE, false)
	enviar_tecla(KEY_C, false)
	enviar_eixo_joy(JOY_AXIS_LEFT_X, 0.0)
	enviar_eixo_joy(JOY_AXIS_LEFT_Y, 0.0)
	enviar_botao_joy(JOY_BUTTON_START, false)
	enviar_botao_joy(JOY_BUTTON_A, false)
	enviar_botao_joy(JOY_BUTTON_B, false)
	enviar_botao_joy(JOY_BUTTON_X, false)
	enviar_botao_joy(JOY_BUTTON_Y, false)


func empurrar_para(alvo: Vector2) -> void:
	var m: Node3D = p.vila.menino
	var cam := root.get_camera_3d()
	if cam == null:
		return
	var d := (alvo - Vector2(m.position.x, m.position.z))
	if d.length_squared() < 0.0001:
		parar_mov()
		return
	d = d.normalized()
	var z := cam.global_basis.z
	var f := Vector2(z.x, z.z)
	if f.length_squared() < 0.0001:
		f = Vector2(0, 1)
	else:
		f = f.normalized()
	# f aponta para tras da camera (+Z local); direita = (f.y, -f.x)
	var x := d.dot(Vector2(f.y, -f.x))
	var y := d.dot(f)
	if usar_controle:
		var v := Vector2(x, y)
		if v.length() > 1.0:
			v = v.normalized()
		enviar_eixo_joy(JOY_AXIS_LEFT_X, v.x)
		enviar_eixo_joy(JOY_AXIS_LEFT_Y, v.y)
	else:
		var vals := [x, -x, y, -y]
		for i in 4:
			if vals[i] > 0.001:
				Input.action_press(ACOES_MOV[i], vals[i])
			else:
				Input.action_release(ACOES_MOV[i])


func parar_mov() -> void:
	if usar_controle:
		enviar_eixo_joy(JOY_AXIS_LEFT_X, 0.0)
		enviar_eixo_joy(JOY_AXIS_LEFT_Y, 0.0)
	else:
		for a: StringName in ACOES_MOV:
			Input.action_release(a)


func apertar_agir() -> void:
	if usar_controle:
		enviar_botao_joy(JOY_BUTTON_X, true)
	else:
		Input.action_press(&"agir")


func soltar_agir() -> void:
	if usar_controle:
		enviar_botao_joy(JOY_BUTTON_X, false)
	else:
		Input.action_release(&"agir")


func quadros_fisica(q: int) -> void:
	for i in q:
		await physics_frame


func quadros_proc(q: int) -> void:
	for i in q:
		await process_frame


## Anda por uma lista de pontos (x, z). Retorna true se chegou ao ultimo ponto.
func andar_rota(pontos: Array[Vector2], etiqueta: String, tolerancia := 0.55, limite := 1500, correr := false, saltar := false, parar_se: Callable = Callable()) -> bool:
	var fila := pontos.duplicate()
	var m: CharacterBody3D = p.vila.menino
	var k := 0
	var ultimo_progresso := m.position
	var quadros_parado := 0
	if correr:
		if usar_controle:
			enviar_botao_joy(JOY_BUTTON_B, true)
		else:
			Input.action_press(&"correr")
	while not fila.is_empty() and k < limite:
		if parar_se.is_valid() and parar_se.call():
			break
		var pos2 := Vector2(m.position.x, m.position.z)
		if pos2.distance_to(fila[0]) < tolerancia:
			fila.pop_front()
			if fila.is_empty():
				break
		empurrar_para(fila[0])
		if saltar:
			var pulo_on := (k % 36) < 8
			if usar_controle:
				enviar_botao_joy(JOY_BUTTON_A, pulo_on)
			else:
				if pulo_on:
					Input.action_press(&"saltar")
				else:
					Input.action_release(&"saltar")
		await physics_frame
		k += 1
		if k % 60 == 0:
			if m.position.distance_to(ultimo_progresso) < 0.15:
				quadros_parado += 60
				if quadros_parado >= 240:
					nota("POSSIVELMENTE PRESO em '%s' na pos %s indo para %s (estado=%d)" % [etapa_str(etiqueta), str(m.position), str(fila[0]), m.estado])
					break
			else:
				quadros_parado = 0
				ultimo_progresso = m.position
	parar_mov()
	if correr:
		if usar_controle:
			enviar_botao_joy(JOY_BUTTON_B, false)
		else:
			Input.action_release(&"correr")
	if saltar:
		if usar_controle:
			enviar_botao_joy(JOY_BUTTON_A, false)
		else:
			Input.action_release(&"saltar")
	var ok: bool = fila.is_empty() or (parar_se.is_valid() and parar_se.call())
	if not ok:
		nota("NAO CONCLUIU rota '%s' em %d quadros; pos=%s alvo=%s" % [etiqueta, k, str(m.position), str(fila[0] if not fila.is_empty() else Vector2.ZERO)])
	return ok


func etapa_str(s: String) -> String:
	return s


## Fase 1: cena inicial (inteira ou pulando com Esc / Start)
func executar_cena(pular: bool) -> void:
	await quadros_proc(30)
	ver(p.em_cena and not p.vila.menino.visible and p.vila.dentro, "comeca em cena dentro do quarto")
	ver("Esc" in p.tela.pular.text, "aviso de pular aparece: " + p.tela.pular.text)
	if pular:
		# Espera um pouco para a cena estar rodando (inclusive apos _desliza comecar se quisermos, mas 0.5s ja e valido)
		if usar_controle:
			enviar_botao_joy(JOY_BUTTON_START, true)
		else:
			enviar_tecla(KEY_ESCAPE, true)
		var segurou := 0
		while p.em_cena and segurou < 4:  # um toque curto tem de bastar
			await process_frame
			segurou += 1
		if usar_controle:
			enviar_botao_joy(JOY_BUTTON_START, false)
		else:
			enviar_tecla(KEY_ESCAPE, false)
		ver(p.pulou, "cena reconheceu pular pela entrada (%s) em %d quadros" % ["START" if usar_controle else "ESC", segurou])
	var k := 0
	var limite := 360 if pular else 60 * 60
	while p.em_cena and k < limite:
		await process_frame
		k += 1
	ver(not p.em_cena, "cena terminou (%s, %.1fs)" % ["pulada" if pular else "inteira", k / 60.0])
	if not pular:
		ver(k > 25 * 60, "cena inteira teve duracao real (%.1fs)" % [k / 60.0])
	await quadros_fisica(75)
	ver(p.tela.abertura > 0.999 and not p.tela.olhos.visible and p.tela.preto.color.a < 0.02, "olhos abertos e tela limpa (%.2f, %.2f)" % [p.tela.abertura, p.tela.preto.color.a])
	ver(p.vila.menino.visible and p.vila.dentro, "menino visivel no quarto")
	ver("taverna" in p.tela.alvo.text, "objetivo inicial aponta taverna: " + p.tela.alvo.text)
	ver(p.tela.pular.text == "", "texto de pular sumiu")


## Fase 2: sair do quarto andando pelas entradas
func sair_do_quarto(correr := false, saltar := false) -> void:
	var o: Vector3 = p.vila.origem_quarto
	var rota: Array[Vector2] = [Vector2(o.x, o.z + 0.6), Vector2(o.x, o.z - 2.6), Vector2(o.x, o.z - 4.3)]
	var saiu := await andar_rota(rota, "sair_quarto", 0.35, 1200, correr, saltar, func() -> bool: return not p.vila.dentro)
	ver(not p.vila.dentro, "saiu do quarto (pos=%s, ok=%s)" % [str(p.vila.menino.position), str(saiu)])
	await quadros_fisica(20)
	ver(p._guia != null and p._guia.visible, "papai espera fora da casa")


## Fase 3: seguir o papai ate a taverna
func seguir_papai_taverna(correr := false, saltar := false, parar_10s := false, desvio_errado := false) -> void:
	var m: CharacterBody3D = p.vila.menino
	var pai: Morador = p._guia
	ver(pai != null, "guia (papai) presente antes de seguir")
	if pai == null:
		return

	if desvio_errado:
		# Vai para oeste (direcao oposta a escada) por ~3s e volta
		var rota_errada: Array[Vector2] = [Vector2(-18.0, -12.0), Vector2(-18.0, -17.0)]
		await andar_rota(rota_errada, "direcao_errada_casa", 0.8, 360, correr, saltar)
		nota("apos desvio errado fora de casa: menino=%s papai=%s dist=%.1f" % [str(m.position), str(pai.position), m.position.distance_to(pai.position)])
		# Volta para perto do papai
		await andar_rota([Vector2(-12.0, -11.5), Vector2(pai.position.x, pai.position.z)], "voltar_ao_papai", 2.2, 600, correr, saltar)

	var ja_parou := false
	var k := 0
	var ultimo_pos := m.position
	var preso := 0
	if correr:
		if usar_controle:
			enviar_botao_joy(JOY_BUTTON_B, true)
		else:
			Input.action_press(&"correr")

	while p._guia != null and k < 60 * 55:
		if parar_10s and not ja_parou and m.position.z > -8.0:
			ja_parou = true
			parar_mov()
			if correr:
				if usar_controle:
					enviar_botao_joy(JOY_BUTTON_B, false)
				else:
					Input.action_release(&"correr")
			var dist_antes := m.position.distance_to(pai.position)
			await quadros_fisica(600)  # 10 segundos a 60Hz
			var dist_depois := m.position.distance_to(pai.position)
			nota("parado 10s no caminho: dist_antes=%.2f dist_depois=%.2f menino=%s papai=%s" % [dist_antes, dist_depois, str(m.position), str(pai.position)])
			ver(dist_depois < 8.5, "papai esperou durante 10s parado (dist=%.2f)" % dist_depois)
			if correr:
				if usar_controle:
					enviar_botao_joy(JOY_BUTTON_B, true)
				else:
					Input.action_press(&"correr")

		var alvo_pai := Vector2(pai.position.x, pai.position.z)
		var dist_2d := Vector2(m.position.x, m.position.z).distance_to(alvo_pai)
		if dist_2d > 2.2:
			empurrar_para(alvo_pai)
		else:
			parar_mov()

		if saltar:
			var pulo_on := (k % 36) < 8
			if usar_controle:
				enviar_botao_joy(JOY_BUTTON_A, pulo_on)
			else:
				if pulo_on:
					Input.action_press(&"saltar")
				else:
					Input.action_release(&"saltar")

		await physics_frame
		k += 1

		if k % 120 == 0 and dist_2d > 2.5:
			if m.position.distance_to(ultimo_pos) < 0.2:
				preso += 120
				if preso >= 360:
					nota("PRESO seguindo papai: menino=%s papai=%s" % [str(m.position), str(pai.position)])
					break
			else:
				preso = 0
				ultimo_pos = m.position

	parar_mov()
	if correr:
		if usar_controle:
			enviar_botao_joy(JOY_BUTTON_B, false)
		else:
			Input.action_release(&"correr")
	if saltar:
		if usar_controle:
			enviar_botao_joy(JOY_BUTTON_A, false)
		else:
			Input.action_release(&"saltar")

	ver(p._guia == null, "chegou a taverna e terminou dialogo (%.1fs, pos=%s)" % [k / 60.0, str(m.position)])
	ver(p.pesca != null, "pesca foi ativada apos chegar na taverna")
	ver("píer" in p.tela.alvo.text or "pier" in p.tela.alvo.text, "objetivo pede ir ao pier: " + p.tela.alvo.text)


## Fase 4: caminhar da taverna ate o pier
func ir_ate_pier(correr := false, saltar := false, desvio_errado := false) -> void:
	if desvio_errado:
		# Vai para a forja (leste) e depois volta
		await andar_rota([Vector2(6.0, 2.5), Vector2(10.0, 1.5), Vector2(2.0, 3.2)], "desvio_forja", 0.9, 900, correr, saltar)
		nota("apos desvio na praca (forja): pos=%s" % str(p.vila.menino.position))

	var rota_pier: Array[Vector2] = [
		Vector2(-3.5, 3.6),
		Vector2(-7.2, 3.8),
		Vector2(-9.9, 4.2),
		Vector2(-9.9, 6.8),
		Vector2(-9.8, 12.0),
		Vector2(-9.8, 16.0),
	]
	var chegou := await andar_rota(rota_pier, "ir_ao_pier", 0.55, 1800, correr, saltar, func() -> bool: return p.pesca != null and p.pesca.perto())
	# Se estava pulando, espera pousar no chao para perto() ser verdadeiro
	if saltar:
		await quadros_fisica(40)
	ver(p.pesca != null and p.pesca.perto(), "chegou perto do pier (pos=%s, chao=%s, ok=%s)" % [str(p.vila.menino.position), str(p.vila.menino.is_on_floor()), str(chegou)])


func esperar_fase_pesca(fase: StringName, limite := 900) -> bool:
	var l = p.pesca.lance
	for i in limite:
		if l.fase == fase:
			return true
		await physics_frame
	ver(false, "esperava fase pesca '%s', ficou em '%s' (t=%.2f, prog=%.2f, tensao=%.2f)" % [str(fase), str(l.fase), l.tempo, l.progresso, l.tensao])
	return false


## Pescar um peixe completo usando apenas entradas (agir)
func pescar_um_peixe(com_caderno := false, sair_meio := false, deixar_escapar := false) -> void:
	var l = p.pesca.lance
	# Inicia pesca
	apertar_agir()
	await quadros_fisica(4)
	soltar_agir()
	if not await esperar_fase_pesca(&"pronto", 900):
		return
	ver(p.tela.alvo.text == "", "objetivo limpa ao entrar na pesca (atual='%s')" % p.tela.alvo.text)

	# Carrega e lanca
	apertar_agir()
	if not await esperar_fase_pesca(&"carrega", 120):
		soltar_agir()
		return
	await quadros_fisica(45)
	soltar_agir()
	if not await esperar_fase_pesca(&"espera", 180):
		return

	if sair_meio:
		await quadros_fisica(30)
		if usar_controle:
			enviar_botao_joy(JOY_BUTTON_B, true)
			await quadros_fisica(3)
			enviar_botao_joy(JOY_BUTTON_B, false)
		else:
			enviar_tecla(KEY_ESCAPE, true)
			await quadros_fisica(3)
			enviar_tecla(KEY_ESCAPE, false)
		await quadros_fisica(10)
		ver(l.fase == &"livre", "saiu da pesca a meio com Esc/B (fase=%s)" % str(l.fase))
		ver("Pesque" in p.tela.alvo.text, "objetivo volta a pedir pescar apos sair sem peixe: " + p.tela.alvo.text)
		ver(p.vila.menino.is_physics_processing(), "menino recuperou fisica apos sair da pesca")
		ver(root.get_camera_3d() == p.vila.camera.camera, "camera orbital restaurada apos sair da pesca")
		ver(p.pesca.palco.elenco[1].is_physics_processing() and p.pesca.palco.elenco[2].is_physics_processing(), "avo e mico voltaram a fisica")
		return

	if not await esperar_fase_pesca(&"morde", 400):
		return

	if com_caderno:
		var t_antes: float = l.tempo
		if usar_controle:
			enviar_botao_joy(JOY_BUTTON_Y, true)
			await quadros_fisica(3)
			enviar_botao_joy(JOY_BUTTON_Y, false)
		else:
			enviar_tecla(KEY_C, true)
			await quadros_fisica(3)
			enviar_tecla(KEY_C, false)
		await quadros_fisica(120)
		ver(p.pesca.aberto, "caderno abriu durante a pesca")
		ver(l.fase == &"morde" and l.tempo <= t_antes + 0.05, "caderno congelou a mordida (t_antes=%.2f t_depois=%.2f)" % [t_antes, l.tempo])
		# Tenta agir com caderno aberto: nao deve fisgar
		apertar_agir()
		await quadros_fisica(4)
		soltar_agir()
		ver(l.fase == &"morde", "agir com caderno aberto nao fisga")
		# Testa fechar caderno com C/Y
		if usar_controle:
			enviar_botao_joy(JOY_BUTTON_Y, true)
			await quadros_fisica(3)
			enviar_botao_joy(JOY_BUTTON_Y, false)
		else:
			enviar_tecla(KEY_C, true)
			await quadros_fisica(3)
			enviar_tecla(KEY_C, false)
		await quadros_fisica(4)
		ver(not p.pesca.aberto, "caderno fechou durante a pesca")

	if deixar_escapar:
		# Espera ate 420 quadros (7s) sem fisgar para ver se escapa
		var escapou := false
		for i in 420:
			if l.fase == &"voltou":
				escapou = true
				break
			await physics_frame
		nota("deixar escapar na mordida (total=%d): escapou=%s fase=%s tempo=%.2f" % [l.total, str(escapou), str(l.fase), l.tempo])
		if l.total == 0:
			ver(not escapou and l.fase == &"morde", "na 1a pesca (total=0), peixe nao foge na mordida")
		else:
			ver(escapou, "com total>0, peixe escapou ao nao fisgar")
			if not await esperar_fase_pesca(&"morde", 400):
				return
			# Agora fisga e segura demais para ver se estoura por tensao!
			apertar_agir()
			if not await esperar_fase_pesca(&"luta", 60):
				soltar_agir()
				return
			var estourou := false
			for i in 540:
				if l.fase == &"voltou":
					estourou = true
					break
				if l.fase == &"salto":
					break
				await physics_frame
			soltar_agir()
			nota("puxando sem soltar na luta (total=%d, fugas=%d): estourou=%s fase=%s tensao=%.2f" % [l.total, l.fugas, str(estourou), str(l.fase), l.tensao])
			if estourou:
				if not await esperar_fase_pesca(&"morde", 400):
					return
			elif l.fase == &"salto":
				if await esperar_fase_pesca(&"livre", 600):
					return

	# Fisga e recolhe controlando a tensao
	apertar_agir()
	if not await esperar_fase_pesca(&"luta", 90):
		soltar_agir()
		return
	var aliviando := false
	for i in 900:
		if l.fase != &"luta":
			break
		if l.tensao > 0.68:
			aliviando = true
		elif l.tensao < 0.22:
			aliviando = false
		if aliviando:
			soltar_agir()
		else:
			apertar_agir()
		await physics_frame
	soltar_agir()
	if not await esperar_fase_pesca(&"salto", 60):
		return
	if not await esperar_fase_pesca(&"mostra", 180):
		return
	if not await esperar_fase_pesca(&"livre", 500):
		return
	# Espera a fala do vovo (~3.2s) terminar e atualizar o objetivo
	for i in 240:
		if "Leve" in p.tela.alvo.text:
			break
		await process_frame
	ver("Leve" in p.tela.alvo.text and "vovó" in p.tela.alvo.text, "objetivo final certo: " + p.tela.alvo.text)
	ver(p.vila.menino.is_physics_processing(), "menino pode andar apos pescar")
	ver(root.get_camera_3d() == p.vila.camera.camera, "camera orbital voltou apos pescar")


## Caso especial: cair na agua perto do pier e tentar voltar
func testar_agua_pier() -> void:
	var m: CharacterBody3D = p.vila.menino
	var mico: Companheiro = p.vila.mico
	# Anda para fora da borda direita (leste, +X) do pier em z~10 para cair na agua
	await andar_rota([Vector2(-9.8, 10.0), Vector2(-6.5, 10.0)], "cair_na_agua", 0.5, 420, false, false, func() -> bool: return m.estado == Jogador.Estado.NADANDO)
	await quadros_fisica(40)
	ver(m.estado == Jogador.Estado.NADANDO, "entrou em estado NADANDO perto do pier (pos=%s, estado=%d)" % [str(m.position), m.estado])
	ver(mico.estado == Companheiro.Estado.NAS_COSTAS, "mico subiu nas costas ao nadar (estado=%d)" % mico.estado)

	# Tentativa 1: tentar voltar direto para o pier (x=-10, z=10) nadando e saltando
	await andar_rota([Vector2(-10.0, 10.0)], "voltar_direto_pier", 0.5, 300, false, true, func() -> bool: return m.estado != Jogador.Estado.NADANDO and m.position.y > 0.8)
	var subiu_direto: bool = m.estado != Jogador.Estado.NADANDO and m.position.y > 0.8
	nota("tentativa voltar direto ao pier: subiu=%s pos=%s estado=%d" % [str(subiu_direto), str(m.position), m.estado])

	await quadros_fisica(60)
	ver(m.is_on_floor() and m.position.y > 0.9, "subiu ao pier pela beira (pos=%s)" % str(m.position))
	ver(mico.estado != Companheiro.Estado.NAS_COSTAS, "mico desceu das costas no pier")
	# segunda queda: agora sai pela escada do cais
	await andar_rota([Vector2(-6.5, 10.0)], "cair_de_novo", 0.5, 420, false, false, func() -> bool: return m.estado == Jogador.Estado.NADANDO)
	if true:
		# Tentativa 2: nadar ate a escada/rampa submersa do cais (x=2, z=9 -> x=2, z=4.2) e voltar ao pier
		var saiu_rampa := await andar_rota([Vector2(-4.0, 10.0), Vector2(2.0, 9.5), Vector2(2.0, 7.0), Vector2(2.0, 4.0)], "voltar_pela_rampa_cais", 0.7, 1200, false, false, func() -> bool: return m.position.z < 4.5 and m.position.y > 1.2)
		nota("tentativa voltar pela rampa do cais (x=2): saiu=%s pos=%s estado=%d" % [str(saiu_rampa), str(m.position), m.estado])
		ver(saiu_rampa and m.estado != Jogador.Estado.NADANDO, "conseguiu voltar da agua pela rampa do cais (pos=%s)" % str(m.position))
		await quadros_fisica(30)
		ver(mico.estado != Companheiro.Estado.NAS_COSTAS, "mico desceu das costas em terra (estado=%d)" % mico.estado)
		await ir_ate_pier()


func _initialize() -> void:
	call_deferred("_rodar")


func _rodar() -> void:
	var args := OS.get_cmdline_user_args()
	if args.size() > 0:
		caso = args[0]
	usar_controle = (caso == "controle")
	limpar_save()
	Entradas.garantir_acoes()

	p = load("res://historia/abertura.tscn").instantiate()
	root.add_child(p)
	var sinais := [0, 0, 0]
	p.cena_acabou.connect(func() -> void: sinais[0] += 1)
	p.chegou_taverna.connect(func() -> void: sinais[1] += 1)
	p.tem_peixe.connect(func() -> void: sinais[2] += 1)

	match caso:
		"inteira":
			await executar_cena(false)
			await sair_do_quarto()
			await seguir_papai_taverna()
			await ir_ate_pier()
			await pescar_um_peixe()
		"pular_esc":
			await executar_cena(true)
			await sair_do_quarto()
			await seguir_papai_taverna()
			await ir_ate_pier()
			await pescar_um_peixe()
		"parado_10s":
			await executar_cena(true)
			await sair_do_quarto()
			await seguir_papai_taverna(false, false, true, false)
			await ir_ate_pier()
			await pescar_um_peixe()
		"direcao_errada":
			await executar_cena(true)
			await sair_do_quarto()
			await seguir_papai_taverna(false, false, false, true)
			await ir_ate_pier(false, false, true)
			await pescar_um_peixe()
		"correr":
			await executar_cena(true)
			await sair_do_quarto(true, false)
			await seguir_papai_taverna(true, false)
			await ir_ate_pier(true, false)
			await pescar_um_peixe()
		"saltar":
			await executar_cena(true)
			await sair_do_quarto(false, true)
			await seguir_papai_taverna(false, true)
			await ir_ate_pier(false, true)
			await pescar_um_peixe()
		"agua_pier":
			await executar_cena(true)
			await sair_do_quarto()
			await seguir_papai_taverna()
			await ir_ate_pier()
			await testar_agua_pier()
			await pescar_um_peixe()
		"sair_pesca":
			await executar_cena(true)
			await sair_do_quarto()
			await seguir_papai_taverna()
			await ir_ate_pier()
			await pescar_um_peixe(false, true, false)
			# Volta a pescar e pega o peixe
			await quadros_fisica(20)
			await pescar_um_peixe()
			# Testa tambem regressao: entrar de novo e sair sem pegar depois de ja ter o peixe
			await quadros_fisica(20)
			apertar_agir()
			await quadros_fisica(4)
			soltar_agir()
			if await esperar_fase_pesca(&"pronto", 900):
				enviar_tecla(KEY_ESCAPE, true)
				await quadros_fisica(3)
				enviar_tecla(KEY_ESCAPE, false)
				await quadros_fisica(10)
				nota("objetivo apos entrar e sair da pesca DEPOIS de ja ter peixe: '%s'" % p.tela.alvo.text)
				ver("Leve" in p.tela.alvo.text, "objetivo nao deveria regredir depois de ja ter peixe (ficou '%s')" % p.tela.alvo.text)
		"escapar_peixe":
			await executar_cena(true)
			await sair_do_quarto()
			await seguir_papai_taverna()
			await ir_ate_pier()
			# 1a pesca (total=0): testa nao fisgar (protecao inicial) e depois pega o 1o peixe
			await pescar_um_peixe(false, false, true)
			# 2a pesca (total=1): agora o peixe PODE escapar de verdade na mordida e por tensao
			await quadros_fisica(20)
			await pescar_um_peixe(false, false, true)
		"caderno_pesca":
			await executar_cena(true)
			await sair_do_quarto()
			await seguir_papai_taverna()
			await ir_ate_pier()
			await pescar_um_peixe(true, false, false)
		"controle":
			await executar_cena(true)
			await sair_do_quarto()
			await seguir_papai_taverna()
			await ir_ate_pier()
			await pescar_um_peixe(true, false, false)
		_:
			ver(false, "caso desconhecido: " + caso)

	ver(sinais[0] == 1, "cena_acabou emitido 1 vez (%d)" % sinais[0])
	ver(sinais[1] == 1, "chegou_taverna emitido 1 vez (%d)" % sinais[1])
	ver(sinais[2] >= 1, "tem_peixe emitido (%d)" % sinais[2])

	soltar_tudo()
	limpar_save()
	print("CASO %s: %d verificacoes, %d falhas" % [caso, contas, falhas])
	quit(1 if falhas else 0)
