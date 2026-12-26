class_name Legenda
extends CanvasLayer
## Falas em baixo, objetivo em cima, palpebras e escurecer. Uma frase de cada vez.
const CORES := {"Mamãe": "ff9db0", "Papai": "ffc36b", "Vovó": "e3b8ff", "Vovô": "9fd8ff", "Mico": "ffa53d", "Você": "ffffff", "Capitão": "b9c7d9"}
## Nome que aparece na tela; no codigo a chave continua "Mico"
const NOMES := {"Mico": "Caju"}
var caixa := PanelContainer.new()
var quem := Label.new()
var fala := Label.new()
var alvo := Label.new()
var pular := Label.new()
var preto := ColorRect.new()
var olhos := ColorRect.new()
var abertura := 1.0: set = _abrir


func _texto(l: Label, tam: int, cor: Color) -> void:
	l.add_theme_font_size_override(&"font_size", tam); l.add_theme_color_override(&"font_color", cor); l.add_theme_color_override(&"font_outline_color", Color(0.07, 0.1, 0.18)); l.add_theme_constant_override(&"outline_size", tam / 4)


func _ready() -> void:
	layer = 20
	olhos.material = ShaderMaterial.new(); (olhos.material as ShaderMaterial).shader = preload("res://historia/palpebras.gdshader"); preto.color = Color(0.02, 0.02, 0.05, 0.0)
	for r: ColorRect in [olhos, preto]: r.set_anchors_preset(Control.PRESET_FULL_RECT); r.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(r)
	var e := StyleBoxFlat.new(); e.bg_color = Color(0.07, 0.12, 0.2, 0.78); e.set_corner_radius_all(18); e.set_content_margin_all(18); e.content_margin_left = 34; e.content_margin_right = 34
	caixa.add_theme_stylebox_override(&"panel", e); caixa.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM); caixa.offset_top = -190; caixa.offset_bottom = -60; caixa.grow_horizontal = Control.GROW_DIRECTION_BOTH; caixa.grow_vertical = Control.GROW_DIRECTION_BEGIN
	var v := VBoxContainer.new(); v.add_child(quem); v.add_child(fala); caixa.add_child(v); add_child(caixa); caixa.hide()
	_texto(quem, 26, Color.WHITE); _texto(fala, 38, Color("fff6e0")); _texto(alvo, 32, Color("ffe9a8")); _texto(pular, 20, Color(1, 1, 1, 0.75)); fala.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	alvo.position = Vector2(48, 36); add_child(alvo); pular.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT); pular.offset_left = -360; pular.offset_top = -44; add_child(pular); _abrir(1.0)


func diz(nome: String, texto: String) -> void:
	quem.text = NOMES.get(nome, nome); quem.visible = nome != ""; quem.add_theme_color_override(&"font_color", Color(CORES.get(nome, "ffffff"))); fala.text = texto; caixa.visible = texto != ""


func objetivo(texto: String) -> void:
	alvo.text = "➤  " + texto if texto != "" else ""


func _abrir(v: float) -> void:
	abertura = v; olhos.visible = v < 0.999
	if olhos.material: (olhos.material as ShaderMaterial).set_shader_parameter(&"aberto", v)


func escurece(ate: float, tempo: float) -> Tween:
	var t := create_tween(); t.tween_property(preto, "color:a", ate, tempo); return t
