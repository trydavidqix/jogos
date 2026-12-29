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
	_esconder_pular_duplicado()
	_escalar_textos(get_tree().root)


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


func _esconder_pular_duplicado() -> void:
	var dica := _achar_dica(get_tree().root)
	if dica == null or not dica.visible:
		return
	_esconder_pular_cena(get_tree().root, dica)


func _achar_dica(no: Node) -> Label:
	if no is Label and no.name == "DicaPular":
		return no as Label
	for filho: Node in no.get_children():
		var achado := _achar_dica(filho)
		if achado != null:
			return achado
	return null


func _esconder_pular_cena(no: Node, dica: Label) -> void:
	if no is Label and no != dica:
		var rotulo := no as Label
		if rotulo.text == "Segure para pular" or rotulo.text.ends_with("para pular"):
			rotulo.visible = false
	for filho: Node in no.get_children():
		_esconder_pular_cena(filho, dica)


func _escalar_textos(no: Node) -> void:
	if no is Label:
		_escalar_rotulo(no as Label)
	elif no is RichTextLabel:
		_escalar_rico(no as RichTextLabel)
	for filho: Node in no.get_children():
		_escalar_textos(filho)


func _escalar_rotulo(rotulo: Label) -> void:
	var atual := rotulo.get_theme_font_size(&"font_size")
	if atual <= 0:
		atual = 16
	if not rotulo.has_meta(&"fonte_base"):
		rotulo.set_meta(&"fonte_base", atual)
	var base := int(rotulo.get_meta(&"fonte_base"))
	var novo := tamanho_fonte(base, rotulo)
	if novo != atual:
		rotulo.add_theme_font_size_override(&"font_size", novo)


func _escalar_rico(rico: RichTextLabel) -> void:
	var atual := rico.get_theme_font_size(&"normal_font_size")
	if atual <= 0:
		atual = 16
	if not rico.has_meta(&"fonte_base"):
		rico.set_meta(&"fonte_base", atual)
	var base := int(rico.get_meta(&"fonte_base"))
	var novo := tamanho_fonte(base, rico)
	if novo != atual:
		rico.add_theme_font_size_override(&"normal_font_size", novo)


static func tamanho_fonte(base: int, no: Node) -> int:
	var pontos := pontos_da_fonte(base, no)
	if pontos >= 17.0:
		return base
	return maxi(base, int(ceil(float(base) * 17.0 / maxf(pontos, 0.1))))


static func pontos_da_fonte(base: int, no: Node) -> float:
	var vp := no.get_viewport()
	if vp == null:
		return float(base)
	var vista := vp.get_visible_rect().size
	var janela := Vector2(DisplayServer.window_get_size())
	var escala := maxf(DisplayServer.screen_get_scale(), 1.0)
	# Foto em SubViewport no tamanho do aparelho: 2 px por ponto no iPad, 3 no iPhone.
	if vista.x >= 2400.0 or vista.y >= 1800.0:
		var fator := 3.0 if vista.x / maxf(vista.y, 1.0) > 1.8 else 2.0
		return float(base) / fator
	var stretch := 1.0
	if vista.y > 1.0 and janela.y > 1.0:
		stretch = janela.y / vista.y
	return float(base) * stretch / escala
