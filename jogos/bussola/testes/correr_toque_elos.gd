extends SceneTree
## Falha com ficheiro e linha quando a camada de toque perde um nome de fora.
##   godot --headless --path jogos/bussola --script res://testes/correr_toque_elos.gd

var falhas := 0
var contas := 0


func ver(ok: bool, msg: String) -> void:
	contas += 1
	if not ok:
		falhas += 1
		print("FALHA elos: ", msg)


func _initialize() -> void:
	call_deferred("_rodar")


func _tem(caminho: String, trecho: String) -> bool:
	if not FileAccess.file_exists(caminho):
		return false
	return trecho in FileAccess.get_file_as_string(caminho)


func _linha_bate(caminho: String, linha: int, trecho: String) -> bool:
	if not FileAccess.file_exists(caminho):
		return false
	var linhas := FileAccess.get_file_as_string(caminho).split("\n")
	if linha < 1 or linha > linhas.size():
		return false
	return trecho in linhas[linha - 1]


func _elo(caminho: String, linha: int, trecho: String, papel: String) -> void:
	var ok := _linha_bate(caminho, linha, trecho)
	ver(ok, "%s sumiu: %s linha %d (procurava '%s')" % [papel, caminho, linha, trecho])


func _rodar() -> void:
	# Botões da camada
	_elo("res://celular/toque.gd", 55, "Pular", "botao Pular")
	_elo("res://celular/toque.gd", 55, "Correr", "botao Correr")
	_elo("res://celular/toque.gd", 55, "Agir", "botao Agir")
	_elo("res://celular/toque.gd", 55, "Trocar", "botao Trocar")
	_elo("res://celular/toque.gd", 55, "Voltar", "botao Voltar")
	_elo("res://celular/toque.gd", 55, "Caderno", "botao Caderno")
	_elo("res://celular/toque.gd", 55, "PularCena", "botao PularCena")
	_elo("res://celular/toque.gd", 58, "DicaPular", "no DicaPular")
	_elo("res://celular/toque.gd", 50, "Alavanca", "no Alavanca")
	_elo("res://celular/toque.gd", 783, "saltar", "mapa do botao Pular")
	_elo("res://celular/toque.gd", 783, "correr", "mapa do botao Correr")
	_elo("res://celular/toque.gd", 783, "agir", "mapa do botao Agir")
	_elo("res://celular/toque.gd", 783, "trocar", "mapa do botao Trocar")

	# Ações e teclas de fora
	_elo("res://jogador/entradas.gd", 39, "mover_esquerda", "acao mover_esquerda")
	_elo("res://jogador/entradas.gd", 43, "mover_direita", "acao mover_direita")
	_elo("res://jogador/entradas.gd", 47, "mover_frente", "acao mover_frente")
	_elo("res://jogador/entradas.gd", 51, "mover_tras", "acao mover_tras")
	_elo("res://jogador/entradas.gd", 55, "saltar", "acao saltar")
	_elo("res://jogador/entradas.gd", 58, "correr", "acao correr")
	_elo("res://jogador/entradas.gd", 61, "agir", "acao agir")
	_elo("res://dupla/dupla.gd", 65, "trocar", "acao trocar")
	_elo("res://pesca/pesca.gd", 112, "KEY_C", "tecla do caderno")
	_elo("res://jogador/entradas.gd", 38, "garantir_acoes", "Entradas.garantir_acoes")

	# Sinais de fora
	_elo("res://historia/abertura.gd", 3, "cena_acabou", "sinal cena_acabou")
	_elo("res://historia/abertura.gd", 4, "chegou_taverna", "sinal chegou_taverna")
	_elo("res://historia/abertura.gd", 5, "festa_feita", "sinal festa_feita")
	_elo("res://historia/abertura.gd", 6, "tem_peixe", "sinal tem_peixe")
	_elo("res://jogador/jogador.gd", 17, "saltou", "sinal saltou")
	_elo("res://jogador/jogador.gd", 18, "pousou", "sinal pousou")
	_elo("res://jogador/jogador.gd", 19, "mudou_estado", "sinal mudou_estado")
	_elo("res://jogador/entradas.gd", 4, "camera_arrastada", "sinal camera_arrastada")

	# Nós, grupos e campos de fora
	_elo("res://project.godot", 13, "Celular", "autoload Celular")
	_elo("res://jogador/entradas.gd", 113, "entradas", "grupo entradas")
	_elo("res://mundo/vila/vila.gd", 93, "jogador", "grupo jogador")
	_elo("res://jogador/entradas.gd", 143, "ControlesToque", "no ControlesToque")
	_elo("res://jogador/entradas.gd", 6, "forcar_toque", "campo forcar_toque")
	_elo("res://jogador/entradas.gd", 15, "_arrasto_camera", "campo _arrasto_camera")
	_elo("res://historia/abertura.gd", 21, "em_cena", "campo em_cena")
	_elo("res://historia/abertura.gd", 22, "pulou", "campo pulou")
	_elo("res://historia/abertura.gd", 12, "vila", "campo vila")
	_elo("res://historia/abertura.gd", 27, "festa", "campo festa")
	_elo("res://jogador/jogador.gd", 13, "NADANDO", "estado NADANDO")
	_elo("res://jogador/jogador.gd", 14, "ESCALANDO", "estado ESCALANDO")
	_elo("res://dupla/dupla.gd", 12, "ativa", "campo Dupla.ativa")
	_elo("res://dupla/dupla.gd", 135, "trocar", "metodo Dupla.trocar")
	_elo("res://pesca/pesca.gd", 11, "lance", "campo pesca.lance")
	_elo("res://pesca/pesca.gd", 17, "aberto", "campo pesca.aberto")
	_elo("res://pesca/pesca.gd", 27, "painel", "campo pesca.painel")
	_elo("res://pesca/pesca.gd", 61, "perto", "metodo pesca.perto")
	_elo("res://pesca/pesca.gd", 66, "comecar", "metodo pesca.comecar")
	_elo("res://barco/barco.gd", 60, "piloto", "campo barco.piloto")
	_elo("res://barco/barco.gd", 62, "preso_a_bordo", "campo barco.preso_a_bordo")
	_elo("res://barco/barco.gd", 123, "embarcar", "metodo barco.embarcar")
	_elo("res://festa/festa.gd", 159, "pista", "metodo pista")

	# A camada ainda aponta para estes nomes
	ver(_tem("res://celular/toque.gd", "jogador/entradas.gd"), "toque.gd deixou de ler jogador/entradas.gd")
	ver(_tem("res://celular/toque.gd", "&\"entradas\""), "toque.gd deixou de procurar o grupo entradas")
	ver(_tem("res://celular/toque.gd", "&\"jogador\""), "toque.gd deixou de procurar o grupo jogador")
	ver(_tem("res://celular/toque.gd", "ControlesToque"), "toque.gd deixou de procurar ControlesToque")
	ver(_tem("res://celular/avisos.gd", "forcar_toque"), "avisos.gd deixou de ligar forcar_toque")
	ver(_tem("res://celular/toque.gd", "_arrasto_camera"), "toque.gd deixou de escrever _arrasto_camera")
	ver(FileAccess.file_exists("res://celular/LEIA-ME.md"), "falta celular/LEIA-ME.md")

	print("TESTES toque_elos %d, falhas %d" % [contas, falhas])
	quit(1 if falhas else 0)
