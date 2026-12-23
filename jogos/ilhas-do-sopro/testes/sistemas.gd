extends SceneTree

var jogo: Node
var som: Node
var caminho := "user://teste_sistemas_%d_%d.json" % [OS.get_process_id(), Time.get_ticks_usec()]
var passaram := 0
var falhas := 0
var resolucoes := 0
var notas: Array[int] = []


class SinoFalso extends Node3D:
	var indice: int
	var historico: Array[int]

	func soar(certo: bool) -> void:
		historico.append(indice if certo else -1 - indice)


func conferir(condicao: bool, caso: String) -> void:
	if condicao:
		passaram += 1
	else:
		falhas += 1
		printerr("FALHA em ", caso)


func _initialize() -> void:
	await process_frame
	create_timer(20.0, true, false, true).timeout.connect(_tempo_esgotado)
	jogo = root.get_node("Jogo")
	som = root.get_node("Som")
	if not jogo or not som:
		quit(1)
		return
	jogo.caminho = caminho
	for teste: Callable in [_arquivo, _estado, _audio, _sementes, _puzzle, _demonstracao]:
		jogo.gravar_ativo = false
		jogo.reiniciar()
		if await teste.call() != true:
			conferir(false, "execução interrompida de " + str(teste.get_method()))
	jogo.gravar_ativo = false
	for arquivo: String in [caminho, caminho + ".tmp"]:
		if FileAccess.file_exists(arquivo):
			conferir(DirAccess.remove_absolute(arquivo) == OK, "limpeza do teste")
	print("Sistemas: %d passaram, %d falharam" % [passaram, falhas])
	quit(1 if falhas > 0 else 0)


func _tempo_esgotado() -> void:
	printerr("FALHA por tempo esgotado nos testes de sistemas")
	quit(1)


func _escrever(texto: String) -> void:
	var arquivo := FileAccess.open(caminho, FileAccess.WRITE)
	arquivo.store_string(texto)
	arquivo.close()


func _arquivo() -> bool:
	conferir(not jogo.carregar(), "arquivo ausente")
	jogo.gravar()
	conferir(not FileAccess.file_exists(caminho), "gravação desativada")
	jogo.gravar_ativo = true
	jogo.apanhar(23)
	jogo.ferir()
	jogo.acender("terraco")
	jogo.dar_cata_vento()
	jogo.definir_ponto(Vector3(-3.25, 7, 0.125))
	jogo.final_feito = true
	jogo.gravar()
	var primeira := FileAccess.get_file_as_string(caminho)
	conferir(not primeira.is_empty() and not FileAccess.file_exists(caminho + ".tmp"), "rename")
	jogo.apanhar(42)
	jogo.gravar()
	jogo.acender("baia")
	conferir(FileAccess.get_file_as_string(caminho) == primeira, "limite de gravação")
	# Espera pela gravacao em si: com o PC ocupado um tempo fixo falha.
	for i: int in 40:
		await create_timer(0.1, true, false, true).timeout
		if FileAccess.get_file_as_string(caminho) != primeira:
			break
	jogo.gravar_ativo = false
	jogo.reiniciar()
	conferir(jogo.carregar(), "leitura da gravação agrupada")
	conferir(jogo.vida == 3 and jogo.sementes == {23: true, 42: true}, "vida e chaves int")
	conferir(jogo.farois == {"terraco": true, "baia": true}, "faróis lidos")
	conferir(jogo.cata_vento and jogo.final_feito, "ferramenta e final lidos")
	conferir(jogo.tem_ponto and jogo.ponto == Vector3(-3.25, 7, 0.125), "ponto lido")

	for lixo: String in ["{quebrado", "[]", "null", "{}"]:
		_escrever(lixo)
		conferir(not jogo.carregar(), "arquivo inválido " + lixo)
	var validos: Dictionary = JSON.parse_string(primeira)
	for erro: Array in [
		["versao", 2], ["versao", "1"], ["vida", "3"], ["vida", 1.5], ["vida", 5],
		["sementes", {}], ["sementes", [2, "3"]], ["sementes", [-1]], ["farois", true],
		["farois", [23]], ["farois", ["mar"]], ["cata_vento", 1], ["final_feito", null],
		["tem_ponto", "true"], ["ponto", [0, 0]], ["ponto", [0, [], 0]],
	]:
		var dados := validos.duplicate()
		dados[erro[0]] = erro[1]
		_escrever(JSON.stringify(dados))
		conferir(not jogo.carregar(), "rejeitar " + str(erro))
	conferir(jogo.sementes.has(42) and jogo.farois.has("baia"), "sem leitura parcial")
	return true


func _estado() -> bool:
	conferir(jogo.vida == 4 and not jogo.tem_ponto and not jogo.final_feito, "reinício")
	conferir(jogo.apanhar(0) and not jogo.apanhar(0) and jogo.sementes.size() == 1, "repetida")
	var eventos: Array[String] = []
	var dialogo := func(nome: String, texto: String) -> void: eventos.append(nome + texto)
	var farol := func(id: String) -> void: eventos.append(id)
	var ferramenta := func() -> void: eventos.append("cata_vento")
	jogo.fala.connect(dialogo)
	jogo.farol_aceso.connect(farol)
	jogo.ferramenta_obtida.connect(ferramenta)
	jogo.dizer("Lumi", "Oi!")
	jogo.dar_cata_vento()
	jogo.dar_cata_vento()
	var vidas: Array[int] = []
	var registrar := func(vida: int) -> void: vidas.append(vida)
	jogo.vida_mudou.connect(registrar)
	for i: int in 3:
		conferir(not jogo.ferir() and jogo.vida == 3 - i, "ferimento %d" % i)
	conferir(jogo.ferir(5) and jogo.vida == 0, "vida zerada")
	conferir(not jogo.ferir() and jogo.vida == 0, "zero só uma vez")
	jogo.curar()
	jogo.curar(8)
	conferir(vidas == [3, 2, 1, 0, 1, 4], "sinal de vida e cura limitada")
	jogo.vida_mudou.disconnect(registrar)
	conferir(not jogo.acender("desconhecido"), "farol inexistente")
	for id: String in ["baia", "terraco", "agulhas"]:
		conferir(not jogo.todos_acesos() and jogo.acender(id), "acender " + id)
		conferir(not jogo.acender(id), "não reacender " + id)
	conferir(jogo.todos_acesos(), "três faróis")
	conferir(eventos == ["LumiOi!", "cata_vento", "baia", "terraco", "agulhas"], "sinais únicos")
	jogo.fala.disconnect(dialogo)
	jogo.farol_aceso.disconnect(farol)
	jogo.ferramenta_obtida.disconnect(ferramenta)
	return true


func _leitor(clip: AudioStream, espacial: bool) -> Node:
	for leitor: Node in som.get_children():
		if (leitor is AudioStreamPlayer3D) == espacial and leitor.stream == clip:
			return leitor
	return null


func _audio() -> bool:
	var total := som.get_child_count()
	for nome: String in [
		"salto", "girar", "semente", "sino", "farol", "ferir", "poof",
		"flor", "planar", "ferramenta", "passo", "fala", "final",
	]:
		som.tocar(nome)
		som.tocar_em(nome, Vector3.ONE, 1.25)
		var clip := load("res://sons/%s.wav" % nome) as AudioStreamWAV
		var local := _leitor(clip, true)
		conferir(clip != null and clip.loop_mode == AudioStreamWAV.LOOP_DISABLED, nome)
		conferir(_leitor(clip, false) != null, "som global " + nome)
		conferir(local != null and local.global_position == Vector3.ONE and local.pitch_scale == 1.25,
				"som espacial " + nome)
	conferir(som.get_child_count() == total, "grupo fixo de leitores")
	som.musica(true)
	var faixa := load("res://sons/musica.wav") as AudioStreamWAV
	var trilha := _leitor(faixa, false)
	conferir(trilha != null and trilha.playing, "início da música")
	conferir(faixa.loop_mode == AudioStreamWAV.LOOP_FORWARD, "loop da música")
	conferir(faixa.loop_begin == 0 and faixa.loop_end == 48 * 22050, "loop completo")
	som.musica(false)
	conferir(not trilha.playing, "parada da música")
	return true


func _sementes() -> bool:
	var heroi := Node3D.new()
	root.add_child(heroi)
	var grupo: MultiMeshInstance3D = load("res://scripts/sementes.gd").new()
	grupo.malha = SphereMesh.new()
	grupo.posicoes = PackedVector3Array([Vector3.ZERO, Vector3(1, .7, 0), Vector3(1.11, .7, 0)])
	grupo.position.x = 4
	grupo.heroi = heroi
	heroi.position.x = 4
	jogo.apanhar(0)
	root.add_child(grupo)
	conferir(grupo.total() == 3 and grupo.multimesh.visible_instance_count == 2, "ocultar salvas")
	# process_frame vem antes de _process. Garanta um quadro inteiro após o timer anterior.
	await process_frame
	await process_frame
	conferir(jogo.sementes == {0: true, 1: true}, "altura e raio da coleta")
	conferir(grupo.multimesh.visible_instance_count == 1, "compactar instâncias")
	heroi.position.x += 1
	await process_frame
	conferir(grupo.multimesh.visible_instance_count == 0, "última semente")
	var semente := load("res://sons/semente.wav") as AudioStreamWAV
	var tons: Array[float] = []
	for leitor: Node in som.get_children():
		if leitor is AudioStreamPlayer and leitor.stream == semente:
			tons.append(leitor.pitch_scale)
	conferir(tons.has(1.0) and tons.has(1.125), "tom crescente na sequência")
	heroi.position.x += 20
	jogo.reiniciar()
	conferir(grupo.multimesh.visible_instance_count == 3, "repor sementes")
	grupo.free()
	heroi.free()
	return true


func _criar_puzzle() -> Node3D:
	notas.clear()
	resolucoes = 0
	var puzzle: Node3D = load("res://scripts/puzzle_sinos.gd").new()
	var sinos: Array[Node3D] = []
	for i: int in [3, 1, 0, 2]:
		var sino := SinoFalso.new()
		sino.indice = i
		sino.historico = notas
		puzzle.add_child(sino)
		sinos.append(sino)
	puzzle.registar(sinos)
	puzzle.resolvido.connect(func() -> void: resolucoes += 1)
	root.add_child(puzzle)
	return puzzle


func _puzzle() -> bool:
	var puzzle := _criar_puzzle()
	for i: int in [0, 2, 1, 3, 0, 2, 1, 3]:
		puzzle.bater(i)
	conferir(jogo.cata_vento and resolucoes == 1 and notas == [0, 2, 1, 3], "resolver uma vez")
	puzzle.free()
	puzzle = _criar_puzzle()
	puzzle.mostrar_melodia()
	for i: int in [0, 2, 1, 3]:
		puzzle.bater(i)
	conferir(resolucoes == 0 and notas.is_empty(), "já resolvido")
	jogo.reiniciar()
	puzzle.bater(0)
	puzzle.bater(1)
	conferir(notas == [0, -2] and not jogo.cata_vento, "erro sem pista")
	puzzle.bater(2)
	conferir(notas == [0, -2, -3, 0], "pista no segundo erro")
	for i: int in [0, 2, 0, 2, 1, 3]:
		puzzle.bater(i)
	conferir(resolucoes == 1 and jogo.cata_vento, "reaproveitar primeira nota")
	puzzle.free()
	return true


func _demonstracao() -> bool:
	var puzzle := _criar_puzzle()
	puzzle.mostrar_melodia()
	puzzle.mostrar_melodia()
	for i: int in [0, 2, 1, 3]:
		puzzle.bater(i)
	conferir(notas == [0] and resolucoes == 0, "bloqueio durante a melodia")
	await create_timer(.76).timeout
	conferir(notas == [0, 2], "intervalo entre notas")
	await create_timer(1.82).timeout
	conferir(notas == [0, 2, 1, 3] and not jogo.cata_vento, "demonstração completa")
	puzzle.bater(0)
	conferir(notas.size() == 5, "retomar batidas")
	puzzle.free()
	return true
