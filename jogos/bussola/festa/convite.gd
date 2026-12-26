extends Control
## Faixa de ação, com o mesmo desenho no botão de toque.
const PAPEL:=Color("fff0c8")
const MAR:=Color("183645")
const SOL:=Color("ffbf4c")
const LINHA:=Color("9b502d")
const PALAVRAS:={"servir":"Vamos à mesa!", "panela":"Ponha o peixe aqui", "mexer":"Mexa o açaí", "farinha":"Espalhe a farinha", "velas":"Sopre as velas!", "entrar":"Entrar", "sair":"Sair", "cozinhar":"Cozinhar com a vovó", "mesa":"Fazer a festa", "pronto":"Que delícia!", "arrumar":"Arrumar"}
var acao:Rect2
var pular:Rect2
var festa
var palavras:=PALAVRAS.duplicate()
var fonte:=FontVariation.new()
var meio:="F"
var pedido:=false
var salto:=false

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter=MOUSE_FILTER_IGNORE
	fonte.base_font=ThemeDB.fallback_font
	fonte.variation_embolden=.55

func _input(e:InputEvent) -> void:
	if not festa: return
	if e is InputEventKey and e.pressed:
		meio="F"
		if e.keycode==KEY_ESCAPE and not e.echo: salto=true
	elif e is InputEventJoypadButton and e.pressed:
		meio=Entradas.rotulo("X")
		if e.button_index==JOY_BUTTON_B and festa.modo in ["velas","palmas","cozinha","prato"]: salto=true
	elif e is InputEventJoypadMotion and absf(e.axis_value)>.4: meio=Entradas.rotulo("X")
	elif (e is InputEventScreenTouch or (e is InputEventMouseButton and e.button_index==MOUSE_BUTTON_LEFT)) and e.pressed and e.device!=InputEvent.DEVICE_ID_EMULATION:
		meio="●" if e is InputEventScreenTouch else "F"
		if pular.has_point(e.position): salto=true
		elif acao.has_point(e.position): pedido=true
		else: return
		get_viewport().set_input_as_handled()

func _fundo(r:Rect2,tinta:Color,borda:Color) -> void:
	var s:=StyleBoxFlat.new()
	s.set_corner_radius_all(roundi(r.size.y*.5))
	s.bg_color=tinta
	s.set_border_width_all(3)
	s.border_color=borda
	s.shadow_size=6
	s.shadow_offset=Vector2(0,4)
	s.shadow_color=Color(0,0,0,.24)
	draw_style_box(s,r)

func _letra(texto:String,r:Rect2,tam:int,c:Color) -> void:
	draw_string(fonte,Vector2(r.position.x,r.get_center().y+tam*.355),texto,HORIZONTAL_ALIGNMENT_CENTER,r.size.x,tam,c)

func _desenho(id:String,p:Vector2) -> void:
	draw_circle(p,39.,SOL)
	draw_set_transform(p)
	match id:
		"panela","cozinhar","entrar":
			draw_colored_polygon(PackedVector2Array([Vector2(6,0),Vector2(23,-13),Vector2(23,13)]),MAR)
			draw_set_transform(p,0.,Vector2(1.33,.81))
			draw_circle(Vector2(-4,0),13,MAR)
			draw_circle(Vector2(-9,-3),2.7,PAPEL)
		"mexer":
			draw_arc(Vector2(0,3),19,.22,5.56,32,MAR,4,true)
			draw_line(Vector2(-3,6),Vector2(18,-21),LINHA,6,true)
			draw_circle(Vector2(-4,7),7,LINHA)
			draw_colored_polygon(PackedVector2Array([Vector2(19,1),Vector2(22,12),Vector2(9,8)]),MAR)
		"farinha":
			draw_line(Vector2(-18,-16),Vector2(14,-16),MAR,8)
			for i in 12: draw_circle(Vector2((i%4-1.5)*9,9*(i/4)-5),2.7,LINHA)
		"velas","mesa":
			for x in [-14,0,14]:
				draw_line(Vector2(x,-3),Vector2(x,21),MAR,7)
				draw_circle(Vector2(x,-13),5,Color("d25030"))
				draw_circle(Vector2(x,-11),3,PAPEL)
		_:
			draw_line(Vector2(-18,1),Vector2(-5,15),MAR,6,true)
			draw_line(Vector2(-6,15),Vector2(21,-16),MAR,6,true)
	draw_set_transform(Vector2.ZERO)

func _draw() -> void:
	acao=Rect2()
	pular=Rect2()
	if not festa: return
	var id:String=festa.pista()
	if festa.modo in ["velas","palmas","cozinha","prato"]:
		pular=Rect2(size.x-204,38,164,58)
		_fundo(pular,Color("142b38d9"),PAPEL)
		_letra(("Pular" if festa.em_festa() else "Voltar")+("  "+Entradas.rotulo("B") if meio==Entradas.rotulo("X") else ("  Esc" if meio=="F" else "")),pular,23,PAPEL)
	if id=="" and festa.modo=="sala":
		if festa.sala.acesa:
			if festa.tempo<1.6 or festa.tempo>6.2: return
		elif festa.tempo>6.: return
		var r:=Rect2(size.x*.5-184,46,368,58)
		_fundo(r,MAR,SOL)
		_letra("Saia pela porta atrás de você" if festa.sala.acesa else "A vovó está no fogão!",r,23,PAPEL)
		return
	if id=="": return
	var centro:=Vector2(size.x*.5,size.y-112)
	var tag:=Rect2(centro-Vector2(239,48),Vector2(478,96))
	_fundo(tag,MAR,PAPEL)
	_desenho(id,centro-Vector2(190,0))
	_letra(palavras[id],Rect2(centro-Vector2(149,48),Vector2(300,96)),28,PAPEL)
	if id!="pronto":
		acao=tag
		var botao:=Rect2(centro+Vector2(156,-31),Vector2(62,62))
		_fundo(botao,PAPEL,SOL)
		_letra(meio,botao,31,MAR)
	if id in ["panela","mexer","farinha","pronto"]:
		for i in 3:
			var p:=centro+Vector2((i-1)*35,-72)
			draw_circle(p,12,MAR)
			draw_circle(p,8,SOL if i<=festa.gesto else PAPEL)
