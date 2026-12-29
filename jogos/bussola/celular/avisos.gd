extends Node
## No toque, troca tecla e botão de comando pelo nome do botão da tela.
## O jogo escolhe o texto assim: sem controle ligado fala em tecla; com controle,
## usa Entradas.rotulo() ou "analógico". O toque entra nessa escolha por aqui,
## sem mudar historia/.

const TROCAS := [
	["Esc ou Options para pular", "Segure para pular"],
	["Esc ou Start para pular", "Segure para pular"],
	["Esc para pular", "Segure para pular"],
	["W ou seta para cima", "alavanca para a frente"],
	["analógico para a frente", "alavanca para a frente"],
	["A e D no leme", "alavanca no leme"],
	["analógico no leme", "alavanca no leme"],
	["Aperte Q", "Aperte Trocar"],
	["Aperte LB", "Aperte Trocar"],
	["Aperte □", "Aperte Trocar"],
	["Espaço", "Pular"],
	["Shift", "Correr"],
]


func _ready() -> void:
	process_priority = 80
	_preparar_pesca_toque()


func _process(_delta: float) -> void:
	_preparar_pesca_toque()
	_varrer(get_tree().root)


func _preparar_pesca_toque() -> void:
	var entradas := get_tree().get_first_node_in_group(&"entradas")
	if entradas == null:
		return
	# O painel da pesca mostra o desenho de toque quando ControlesToque está visível.
	# A camada antiga fica invisível por dentro, para não duplicar a alavanca.
	entradas.set("forcar_toque", true)
	entradas.set_process_input(false)
	var antiga := entradas.get_node_or_null("ControlesToque") as CanvasItem
	if antiga != null:
		antiga.visible = true
		for filho: Node in antiga.get_children():
			if filho is CanvasItem:
				(filho as CanvasItem).visible = false


func _varrer(no: Node) -> void:
	if no is Label:
		var rotulo := no as Label
		var novo := _trocar(rotulo.text)
		if novo != rotulo.text:
			rotulo.text = novo
	elif no is RichTextLabel:
		var rico := no as RichTextLabel
		var novo_rico := _trocar(rico.text)
		if novo_rico != rico.text:
			rico.text = novo_rico
	if no.get("meio") is String:
		var meio: String = no.meio
		if meio in ["F", "E", "Q", "C", "X", "Y", "B", "A", "□", "△", "○", "✕"]:
			no.meio = "Agir"
			if no is CanvasItem:
				(no as CanvasItem).queue_redraw()
	if no.get("palavras") is Dictionary:
		pass
	for filho: Node in no.get_children():
		_varrer(filho)


func _trocar(texto: String) -> String:
	if texto.is_empty():
		return texto
	var parece_aviso := false
	for marca: String in ["Aperte", "Esc", "seta", "analógico", "leme", "Espaço", "Shift", "Options", "Start"]:
		if marca in texto:
			parece_aviso = true
			break
	if texto in ["Esc", "F", "Q", "C"]:
		parece_aviso = true
	if not parece_aviso:
		return texto
	var saida := texto
	for par: Array in TROCAS:
		saida = saida.replace(str(par[0]), str(par[1]))
	if saida in ["Esc", "F", "Q", "C"]:
		return {"Esc": "Voltar", "F": "Agir", "Q": "Trocar", "C": "Caderno"}[saida]
	return saida
