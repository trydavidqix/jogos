extends SceneTree

## Testes headless de navegacao: carta, bussola, lanterna e rumo.
## Executa com: godot --headless --script res://navegar/correr_navegar.gd
## Falha imediatamente com quit(1) se qualquer script nao compilar (can_instantiate() falso).

static var CAMINHOS_SCRIPTS: PackedStringArray = PackedStringArray([
	"res://navegar/carta.gd",
	"res://navegar/bussola_mao.gd",
	"res://navegar/lanterna.gd",
	"res://navegar/rumo.gd",
])

var _CartaScript: Script = null
var _BussolaScript: Script = null
var _LanternaScript: Script = null
var _RumoScript: Script = null

var _falhas: Array[String] = []
var _passou: int = 0


func _initialize() -> void:
	call_deferred("_rodar_tudo")


func _rodar_tudo() -> void:
	await process_frame

	# 0. Gate obrigatorio: falha imediatamente se algum script nao compilar/instanciar
	for caminho: String in CAMINHOS_SCRIPTS:
		var s: Script = ResourceLoader.load(caminho) as Script
		if s == null or not s.can_instantiate():
			printerr("FALHA CRITICA: script nao compila ou can_instantiate() == false: " + caminho)
			quit(1)
			return
		_passou += 1

	_CartaScript = ResourceLoader.load("res://navegar/carta.gd") as Script
	_BussolaScript = ResourceLoader.load("res://navegar/bussola_mao.gd") as Script
	_LanternaScript = ResourceLoader.load("res://navegar/lanterna.gd") as Script
	_RumoScript = ResourceLoader.load("res://navegar/rumo.gd") as Script

	await _teste_abrir_fechar_20_vezes()
	await _teste_marcas_guardadas()
	await _teste_agulha_16_rumos()
	await _teste_mostrador_sem_faces_proximas()
	await _teste_lanterna_estavel_ondas()
	await _teste_lanterna_visivel_8_angulos()
	await _teste_nomes_sem_sobreposicao()
	await _teste_teclas_ja_premidas_nao_contam()
	await _teste_carregar_depressa_em_tudo()

	_soltar_todas_acoes()

	print("=== Resumo navegar: %d verificacoes OK, %d falhas ===" % [_passou, _falhas.size()])
	for msg: String in _falhas:
		printerr("FALHA: " + msg)

	quit(0 if _falhas.is_empty() else 1)


func _verificar(cond: bool, msg: String) -> void:
	if cond:
		_passou += 1
	else:
		_falhas.append(msg)
		printerr("  [X] " + msg)


func _ilhas_exemplo() -> Array:
	return [
		{"pos": Vector2(-135.0, 82.0), "raio": 28.0, "tipo": &"vila", "nome": "Vila do Porto"},
		{"pos": Vector2(-78.0, -76.0), "raio": 22.0, "tipo": &"farol", "nome": "Ilha do Farol"},
		{"pos": Vector2(-14.0, -32.0), "raio": 12.0, "tipo": &"recife", "nome": "Recifes do Norte"},
		{"pos": Vector2(128.0, -112.0), "raio": 36.0, "tipo": &"destino", "nome": "Reino da Torre"},
		{"pos": Vector2(92.0, 58.0), "raio": 16.0, "tipo": &"rocha", "nome": "Pedras Negras"},
		{"pos": Vector2(18.0, 96.0), "raio": 24.0, "tipo": &"ilha", "nome": "Ilha Verde"},
	]


func _contar_nos(no: Node) -> int:
	var total: int = 1
	for f: Node in no.get_children():
		total += _contar_nos(f)
	return total


func _soltar_todas_acoes() -> void:
	var acoes: Array[StringName] = [&"mapa", &"lanterna", &"agir"]
	for ac: StringName in acoes:
		if InputMap.has_action(ac):
			Input.action_release(ac)


# ==============================================================================
# 1. Abrir e fechar a carta 20 vezes seguidas
# ==============================================================================

func _teste_abrir_fechar_20_vezes() -> void:
	print("[1/9] Teste: abrir e fechar carta 20 vezes")
	var carta: Node = _CartaScript.new() as Node
	carta.set(&"ilhas", _ilhas_exemplo())
	root.add_child(carta)
	await process_frame

	var nos_inicio: int = _contar_nos(carta)
	var abriu_n: Array[int] = [0]
	var fechou_n: Array[int] = [0]
	carta.connect(&"abriu", func() -> void: abriu_n[0] += 1)
	carta.connect(&"fechou", func() -> void: fechou_n[0] += 1)

	for i: int in 20:
		carta.call(&"abrir")
		carta.call(&"abrir")
		carta.call(&"passo", 0.12 if i % 2 == 0 else 0.30)
		carta.call(&"fechar")
		carta.call(&"fechar")
		carta.call(&"passo", 0.10 if i % 2 == 0 else 0.50)

	for _k: int in 12:
		carta.call(&"passo", 0.1)

	_verificar(abriu_n[0] == 20, "Carta deveria emitir abriu 20 vezes, emitiu %d" % abriu_n[0])
	_verificar(fechou_n[0] == 20, "Carta deveria emitir fechou 20 vezes, emitiu %d" % fechou_n[0])
	_verificar(not bool(carta.get(&"aberta")), "Carta deveria terminar fechada")
	_verificar(float(carta.call(&"progresso_abertura")) <= 0.001, "Progresso da carta deveria zerar ao fechar")
	_verificar(_contar_nos(carta) == nos_inicio, "Abrir/fechar 20 vezes nao deve criar nos extras")

	carta.queue_free()
	await process_frame


# ==============================================================================
# 2. Marcas a carvao (ate 5) e persistencia via estado() / repor(d)
# ==============================================================================

func _teste_marcas_guardadas() -> void:
	print("[2/9] Teste: marcas a carvao e estado()/repor()")
	var carta: Node = _CartaScript.new() as Node
	carta.set(&"ilhas", _ilhas_exemplo())
	root.add_child(carta)
	await process_frame

	carta.call(&"abrir")
	for _k: int in 12:
		carta.call(&"passo", 0.05)

	var pontos: Array[Vector2] = [
		Vector2(-100.0, 40.0),
		Vector2(-20.0, -30.0),
		Vector2(45.0, -60.0),
		Vector2(80.0, 20.0),
		Vector2(120.0, -90.0),
	]
	for p: Vector2 in pontos:
		_verificar(bool(carta.call(&"marcar", p)), "Deveria marcar ponto %s" % str(p))

	var m1: Array = carta.get(&"marcas") as Array
	_verificar(m1.size() == 5, "Deveria ter exatamente 5 marcas")
	_verificar(not bool(carta.call(&"marcar", Vector2(0.0, 0.0))), "Nao deve permitir 6a marca")
	_verificar((carta.get(&"marcas") as Array).size() == 5, "Contagem deve continuar em 5")

	_verificar(bool(carta.call(&"apagar_marca_proxima", Vector2(-20.0, -30.0), 15.0)), "Deveria apagar marca proxima")
	_verificar((carta.get(&"marcas") as Array).size() == 4, "Deveria restar 4 marcas apos apagar 1")

	carta.call(&"definir_zoom", 2)
	var salvo: Dictionary = carta.call(&"estado") as Dictionary

	var carta2: Node = _CartaScript.new() as Node
	carta2.set(&"ilhas", _ilhas_exemplo())
	root.add_child(carta2)
	await process_frame
	carta2.call(&"repor", salvo)

	var m_ori: Array = carta.get(&"marcas") as Array
	var m_res: Array = carta2.get(&"marcas") as Array
	_verificar(m_res.size() == 4, "Carta restaurada deve ter 4 marcas, tem %d" % m_res.size())
	_verificar(int(carta2.get(&"nivel_zoom")) == 2, "Zoom restaurado deveria ser 2")
	for i: int in mini(m_ori.size(), m_res.size()):
		var p_a: Vector2 = m_ori[i] as Vector2
		var p_b: Vector2 = m_res[i] as Vector2
		_verificar(p_a.distance_to(p_b) < 0.01, "Marca %d divergiu" % i)

	carta.queue_free()
	carta2.queue_free()
	await process_frame


# ==============================================================================
# 3. Agulha da bussola em 16 rumos com erro < 6 graus apos 3 s
# ==============================================================================

func _teste_agulha_16_rumos() -> void:
	print("[3/9] Teste: bussola em 16 rumos (erro < 6 graus apos 3 s)")
	var barco: Node3D = Node3D.new()
	barco.name = "BarcoTeste"
	root.add_child(barco)

	var bussola: Node3D = _BussolaScript.new() as Node3D
	bussola.set(&"mostrar_na_camera", false)
	var dest: Vector3 = Vector3(140.0, 0.0, -210.0)
	root.add_child(bussola)
	await process_frame

	bussola.call(&"configurar", barco, null, dest)

	var maior_erro: float = 0.0
	var min_rumo: float = 2.0
	var max_rumo: float = -1.0

	for i: int in 16:
		var guinada: float = TAU * float(i) / 16.0
		barco.rotation = Vector3(sin(guinada) * 0.08, guinada, cos(guinada) * 0.10)
		for _s: int in 180:
			bussola.call(&"passo", 1.0 / 60.0)
		var erro_graus: float = float(bussola.call(&"erro_agulha_graus"))
		maior_erro = maxf(maior_erro, erro_graus)
		_verificar(erro_graus < 6.0, "Rumo %d/16: erro da agulha %.2f graus (>= 6)" % [i, erro_graus])

		var r: float = float(bussola.call(&"rumo_certo"))
		_verificar(r >= 0.0 and r <= 1.0, "rumo_certo fora de [0,1]: %.3f" % r)
		min_rumo = minf(min_rumo, r)
		max_rumo = maxf(max_rumo, r)

	_verificar(max_rumo > 0.95, "rumo_certo maximo deveria passar de 0.95 (foi %.3f)" % max_rumo)
	_verificar(min_rumo < 0.05, "rumo_certo minimo deveria cair abaixo de 0.05 (foi %.3f)" % min_rumo)
	print("  Maior erro nos 16 rumos apos 3 s: %.2f graus" % maior_erro)

	bussola.queue_free()
	barco.queue_free()
	await process_frame


# ==============================================================================
# 4. Mostrador da bussola sem faces a menos de 3 mm entre camadas
# ==============================================================================

func _teste_mostrador_sem_faces_proximas() -> void:
	print("[4/9] Teste: mostrador da bussola sem faces a menos de 3 mm")
	var bussola: Node3D = _BussolaScript.new() as Node3D
	bussola.set(&"mostrar_na_camera", false)
	root.add_child(bussola)
	await process_frame

	var sep_mm: float = float(bussola.call(&"menor_separacao_camadas_mm"))
	print("  Menor separacao entre camadas do mostrador: %.2f mm" % sep_mm)
	_verificar(sep_mm >= 3.0, "Camadas do mostrador tem faces a menos de 3 mm (%.2f mm)" % sep_mm)

	# Verifica tambem que o topo da agulha esta pelo menos 3 mm abaixo das rachaduras do vidro
	var suporte: Node3D = bussola.get_node_or_null("CorpoBussola") as Node3D
	var agulha_no: Node3D = suporte.get_node_or_null("Agulha") as Node3D if suporte != null else null
	var ponteiro: MeshInstance3D = agulha_no.get_node_or_null("Ponteiro") as MeshInstance3D if agulha_no != null else null
	var rachas: MeshInstance3D = suporte.get_node_or_null("RachadurasVidro") as MeshInstance3D if suporte != null else null
	if ponteiro != null and rachas != null and ponteiro.mesh != null and rachas.mesh != null:
		var topo_ag: float = agulha_no.position.y + ponteiro.mesh.get_aabb().end.y
		var base_rachas: float = rachas.mesh.get_aabb().position.y
		var folga_vidro_mm: float = (base_rachas - topo_ag) * 1000.0
		_verificar(folga_vidro_mm >= 3.0, "Folga entre topo da agulha e rachas do vidro menor que 3 mm (%.2f mm)" % folga_vidro_mm)

	bussola.queue_free()
	await process_frame


# ==============================================================================
# 5. Lanterna estavel nas ondas (ate 40 graus sem explodir com passos de 0,05 s)
# ==============================================================================

func _teste_lanterna_estavel_ondas() -> void:
	print("[5/9] Teste: lanterna estavel nas ondas (dt = 0,05 s, <= 40 graus)")
	var barco: Node3D = Node3D.new()
	barco.name = "BarcoOndas"
	root.add_child(barco)

	var lanterna: Node3D = _LanternaScript.new() as Node3D
	lanterna.position = Vector3(0.76, 1.92, 0.72)
	lanterna.set(&"barco", barco)
	barco.add_child(lanterna)
	await process_frame

	var dt: float = 0.05
	var max_ang_graus: float = 0.0
	var tudo_finito: bool = true

	for k: int in 200:
		var t: float = float(k) * dt
		barco.position = Vector3(
			sin(t * 2.1) * 1.4,
			sin(t * 3.4) * 0.95 + cos(t * 5.2) * 0.35,
			-t * 4.5 + cos(t * 2.7) * 0.8
		)
		barco.rotation = Vector3(
			deg_to_rad(20.0) * sin(t * 3.1),
			sin(t * 1.3) * 0.6,
			deg_to_rad(24.0) * cos(t * 2.8)
		)
		lanterna.call(&"passo", dt)

		var ang: Vector2 = lanterna.call(&"angulo_balanco") as Vector2
		if not is_finite(ang.x) or not is_finite(ang.y):
			tudo_finito = false
			break
		var mag_graus: float = rad_to_deg(ang.length())
		max_ang_graus = maxf(max_ang_graus, mag_graus)

	_verificar(tudo_finito, "Lanterna gerou NaN/Inf durante ondas fortes")
	_verificar(max_ang_graus <= 40.5, "Balanco da lanterna passou de 40 graus: %.2f" % max_ang_graus)
	_verificar(max_ang_graus >= 4.0, "Lanterna nao balancou com as ondas (max %.2f graus)" % max_ang_graus)
	print("  Balanco maximo da lanterna nas ondas: %.2f graus" % max_ang_graus)

	var apagou_rajada: Array[bool] = [false]
	lanterna.connect(&"apagou", func(por_rajada: bool) -> void: apagou_rajada[0] = por_rajada)
	lanterna.call(&"aplicar_rajada", 18.0)
	_verificar(not bool(lanterna.get(&"acesa")) and apagou_rajada[0], "Rajada forte deveria apagar a lanterna")
	lanterna.call(&"acender")
	_verificar(bool(lanterna.get(&"acesa")), "Jogador deveria conseguir reacender a lanterna sem castigo")

	barco.queue_free()
	await process_frame


# ==============================================================================
# 6. Lanterna dentro do ecra em 8 angulos de camera ao redor do barco
# ==============================================================================

func _teste_lanterna_visivel_8_angulos() -> void:
	print("[6/9] Teste: lanterna dentro do ecra em 8 angulos de camera")
	var vp: SubViewport = SubViewport.new()
	vp.size = Vector2i(1920, 1080)
	vp.own_world_3d = true
	root.add_child(vp)

	var barco: Node3D = Node3D.new()
	barco.name = "Barco8Angulos"
	var caravela_marcador: Node3D = Node3D.new()
	caravela_marcador.name = "Caravela"
	barco.add_child(caravela_marcador)
	vp.add_child(barco)

	var cam: Camera3D = Camera3D.new()
	cam.fov = 58.0
	vp.add_child(cam)
	cam.make_current()

	var rumo: Node = _RumoScript.new() as Node
	vp.add_child(rumo)
	await process_frame
	rumo.call(&"preparar", barco, cam, Vector3(120.0, 0.0, -120.0))

	var lanterna: Node3D = rumo.get(&"lanterna") as Node3D
	var ret_tela: Rect2 = Rect2(Vector2(20.0, 20.0), Vector2(1880.0, 1040.0))

	for i: int in 8:
		var ang: float = TAU * float(i) / 8.0
		cam.position = Vector3(cos(ang) * 5.2, 2.35, sin(ang) * 5.2)
		cam.look_at(Vector3(0.3, 1.35, 0.0), Vector3.UP)
		await process_frame

		var pos_l: Vector3 = lanterna.call(&"posicao_corpo_global") as Vector3
		var atras: bool = cam.is_position_behind(pos_l)
		var p_tela: Vector2 = cam.unproject_position(pos_l)
		_verificar(not atras and ret_tela.has_point(p_tela), "Angulo %d/8: lanterna fora do ecra (%s)" % [i, str(p_tela)])

	vp.queue_free()
	await process_frame


# ==============================================================================
# 7. Nomes da carta sem sobreposicao e ilhas >= 46 px em 1080p
# ==============================================================================

func _teste_nomes_sem_sobreposicao() -> void:
	print("[7/9] Teste: nomes da carta sem sobreposicao e ilhas >= 46 px")
	var vp: SubViewport = SubViewport.new()
	vp.size = Vector2i(1920, 1080)
	root.add_child(vp)

	var carta: Node = _CartaScript.new() as Node
	carta.set(&"ilhas", _ilhas_exemplo())
	vp.add_child(carta)
	await process_frame

	carta.call(&"abrir")
	for _k: int in 14:
		carta.call(&"passo", 0.05)
	carta.call(&"marcar", Vector2(-38.0, -18.0))
	carta.call(&"marcar", Vector2(68.0, -76.0))
	await process_frame

	var menor_r: float = float(carta.call(&"menor_raio_ilha_px"))
	_verificar(menor_r >= 46.0, "Menor raio desenhado de ilha em 1080p deveria ser >= 46 px (foi %.1f px)" % menor_r)

	var rects: Array = carta.call(&"retangulos_nomes") as Array
	_verificar(rects.size() == 6, "Esperados 6 retangulos de nomes, encontrados %d" % rects.size())

	var sobreposicoes: int = 0
	for i: int in rects.size():
		var ri: Rect2 = rects[i] as Rect2
		for j: int in range(i + 1, rects.size()):
			var rj: Rect2 = rects[j] as Rect2
			if ri.intersects(rj):
				sobreposicoes += 1
				printerr("  Sobreposicao entre nome %d (%s) e nome %d (%s)" % [i, str(ri), j, str(rj)])
	_verificar(sobreposicoes == 0, "Nomes da carta se sobrepoem (%d pares)" % sobreposicoes)

	vp.queue_free()
	await process_frame


# ==============================================================================
# 8. Teclas ja premidas nao contam (e direcional baixo so vale no barco)
# ==============================================================================

func _teste_teclas_ja_premidas_nao_contam() -> void:
	print("[8/9] Teste: teclas ja premidas nao contam")
	_RumoScript.call(&"garantir_acoes")
	_soltar_todas_acoes()

	Input.action_press(&"mapa")
	Input.action_press(&"lanterna")
	Input.action_press(&"agir")

	var barco: Node3D = Node3D.new()
	var cam: Camera3D = Camera3D.new()
	root.add_child(barco)
	root.add_child(cam)

	var rumo: Node = _RumoScript.new() as Node
	root.add_child(rumo)
	await process_frame
	rumo.call(&"preparar", barco, cam, Vector3(80.0, 0.0, -160.0))

	var carta: Node = rumo.get(&"carta") as Node
	var lanterna: Node = rumo.get(&"lanterna") as Node

	for _i: int in 6:
		rumo.call(&"passo", 0.016)
		carta.call(&"passo", 0.016)
		lanterna.call(&"passo", 0.016)

	_verificar(not bool(carta.get(&"aberta")), "Tecla `mapa` ja premida antes de preparar nao deve abrir a carta")
	_verificar(bool(lanterna.get(&"acesa")), "Tecla `lanterna` ja premida antes de preparar nao deve apagar a lanterna")

	Input.action_release(&"mapa")
	rumo.call(&"passo", 0.016)
	Input.action_press(&"mapa")
	rumo.call(&"passo", 0.016)
	for _k: int in 14:
		carta.call(&"passo", 0.05)

	_verificar(bool(carta.get(&"aberta")), "Novo toque em `mapa` deve abrir a carta")
	_verificar((carta.get(&"marcas") as Array).size() == 0, "Tecla `agir` ja premida ao abrir a carta nao deve marcar")

	Input.action_release(&"agir")
	carta.call(&"passo", 0.016)
	Input.action_press(&"agir")
	carta.call(&"passo", 0.016)
	_verificar((carta.get(&"marcas") as Array).size() == 1, "Novo toque em `agir` deve colocar 1 cruz")

	_soltar_todas_acoes()
	rumo.call(&"passo", 0.016)
	barco.set_meta(&"no_barco", false)
	var ev_dpad_on: InputEventJoypadButton = InputEventJoypadButton.new()
	ev_dpad_on.button_index = JOY_BUTTON_DPAD_DOWN
	ev_dpad_on.pressed = true
	rumo.call(&"_input", ev_dpad_on)
	Input.action_press(&"lanterna")
	rumo.call(&"passo", 0.016)
	_verificar(bool(lanterna.get(&"acesa")), "Direcional para baixo fora do barco nao deve mexer na lanterna")

	var ev_dpad_off: InputEventJoypadButton = InputEventJoypadButton.new()
	ev_dpad_off.button_index = JOY_BUTTON_DPAD_DOWN
	ev_dpad_off.pressed = false
	rumo.call(&"_input", ev_dpad_off)
	Input.action_release(&"lanterna")
	rumo.call(&"passo", 0.016)

	barco.set_meta(&"no_barco", true)
	rumo.call(&"_input", ev_dpad_on)
	Input.action_press(&"lanterna")
	rumo.call(&"passo", 0.016)
	_verificar(not bool(lanterna.get(&"acesa")), "Direcional para baixo no barco deve alternar a lanterna")
	rumo.call(&"_input", ev_dpad_off)

	_soltar_todas_acoes()
	rumo.queue_free()
	cam.queue_free()
	barco.queue_free()
	await process_frame


# ==============================================================================
# 9. Carregar depressa em tudo (estresse de botoes, sem vazar nos nem repetir dicas)
# ==============================================================================

func _teste_carregar_depressa_em_tudo() -> void:
	print("[9/9] Teste: carregar depressa em tudo")
	_soltar_todas_acoes()

	var barco: Node3D = Node3D.new()
	var cam: Camera3D = Camera3D.new()
	root.add_child(barco)
	root.add_child(cam)

	var rumo: Node = _RumoScript.new() as Node
	root.add_child(rumo)
	await process_frame

	var dicas_recebidas: Array[String] = []
	rumo.connect(&"dica", func(txt: String) -> void: dicas_recebidas.append(txt))

	rumo.call(&"preparar", barco, cam, Vector3(0.0, 0.0, -180.0))
	var carta: Node = rumo.get(&"carta") as Node
	var bussola: Node = rumo.get(&"bussola") as Node
	var lanterna: Node = rumo.get(&"lanterna") as Node
	carta.set(&"ilhas", _ilhas_exemplo())

	var nos_rumo_ini: int = _contar_nos(rumo)
	var nos_barco_ini: int = _contar_nos(barco)

	for i: int in 120:
		if i % 3 == 0:
			Input.action_press(&"mapa")
		else:
			Input.action_release(&"mapa")

		if i % 4 == 0:
			Input.action_press(&"lanterna")
		else:
			Input.action_release(&"lanterna")

		if i % 2 == 0:
			carta.call(&"definir_cursor_mundo", Vector2(float((i * 37) % 200) - 100.0, float((i * 53) % 180) - 90.0))
			Input.action_press(&"agir")
		else:
			Input.action_release(&"agir")

		if i % 7 == 0:
			carta.call(&"ciclo_zoom")
		if i % 19 == 0:
			lanterna.call(&"aplicar_rajada", 16.0)

		barco.rotation.y = float(i) * 0.15
		rumo.call(&"passo", 0.05)
		carta.call(&"passo", 0.05)
		bussola.call(&"passo", 0.05)
		lanterna.call(&"passo", 0.05)

	_soltar_todas_acoes()

	_verificar((carta.get(&"marcas") as Array).size() <= 5, "Marcas nao podem passar de 5 no estresse")
	_verificar(_contar_nos(rumo) == nos_rumo_ini, "Estresse nao deve vazar nos em rumo")
	_verificar(_contar_nos(barco) == nos_barco_ini, "Estresse nao deve vazar nos no barco")
	_verificar(is_finite(float(bussola.call(&"angulo_agulha"))), "Agulha deve permanecer finita apos estresse")
	_verificar(is_finite((lanterna.call(&"angulo_balanco") as Vector2).length()), "Balanco da lanterna deve permanecer finito")

	var vistas: Dictionary = {}
	var repetiu: bool = false
	for txt: String in dicas_recebidas:
		if vistas.has(txt):
			repetiu = true
		vistas[txt] = true
	_verificar(not repetiu, "Cada dica deve ser emitida no maximo uma vez")
	_verificar(dicas_recebidas.size() >= 2, "Deveria emitir dicas curtas durante a navegacao")

	rumo.queue_free()
	cam.queue_free()
	barco.queue_free()
	await process_frame
