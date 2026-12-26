extends Control
## Faixa de ação do Porto. O desenho é o mesmo no controle e na tela de toque.
var pedido:=false
var voltar:=false
var pelo_b:=false  # o B também corre: dentro da sala não serve para sair
var calado:=false  # enquanto alguém fala, some o botão mas não o escurecer
var area:Rect2
var acao:=""
var meio:="F"
var escuro:=0.
var fonte:=FontVariation.new()
const MAR:=Color("183645")
const PAPEL:=Color("fff0c8")
const MEL:=Color("ffc653")

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter=MOUSE_FILTER_IGNORE
	fonte.base_font=ThemeDB.fallback_font
	fonte.variation_embolden=.55

func _input(e:InputEvent) -> void:
	var antes:=meio
	if e is InputEventKey and e.pressed and not e.echo:
		meio="F"
		if e.keycode==KEY_ESCAPE:
			voltar=true
			pelo_b=false
	elif e is InputEventJoypadButton and e.pressed:
		meio=Entradas.rotulo("X")
		if e.button_index==JOY_BUTTON_B:
			voltar=true
			pelo_b=true
	elif e is InputEventJoypadMotion and absf(e.axis_value)>.4: meio=Entradas.rotulo("X")
	elif (e is InputEventScreenTouch or (e is InputEventMouseButton and e.button_index==MOUSE_BUTTON_LEFT)) and e.pressed and e.device!=InputEvent.DEVICE_ID_EMULATION:
		meio="●" if e is InputEventScreenTouch else "F"
		if area.has_point(e.position) and not acao.is_empty():
			pedido=true
			get_viewport().set_input_as_handled()
	if antes!=meio: queue_redraw()

func mostrar(nova:String,fundo:=0.) -> void:
	if acao==nova and escuro==fundo: return
	acao=nova
	escuro=fundo
	queue_redraw()

func _draw() -> void:
	area=Rect2()
	if escuro>0.: draw_rect(Rect2(Vector2.ZERO,size),Color(.061,.039,.084,escuro))
	if acao.is_empty() or calado: return
	var escala:=minf(size.x/1000.,size.y/650.)
	var a:=Vector2(size.x*.5,size.y*.894)
	draw_set_transform(a,0.,Vector2.ONE*escala)
	var r:=Rect2(-119,-27,238,54)
	area=Rect2(a+r.position*escala,r.size*escala)
	var s:=StyleBoxFlat.new()
	s.set_corner_radius_all(27)
	s.bg_color=MAR
	s.set_border_width_all(2)
	s.border_color=PAPEL
	s.shadow_size=4
	s.shadow_offset=Vector2(0,3)
	s.shadow_color=Color(0,0,0,.26)
	draw_style_box(s,r)
	draw_circle(Vector2(-90,0),21,MEL)
	if acao=="Abrir":
		draw_arc(Vector2(-96,-4),6,0,TAU,24,MAR,3,true)
		draw_line(Vector2(-92,0),Vector2(-78,10),MAR,3,true)
		draw_line(Vector2(-81,9),Vector2(-78,5),MAR,3,true)
	elif acao=="Olhar":
		draw_arc(Vector2(-92,-3),9,0,TAU,24,MAR,3,true)
		draw_line(Vector2(-86,4),Vector2(-79,11),MAR,4,true)
	else:
		draw_line(Vector2(-100,0),Vector2(-80,0),MAR,3,true)
		draw_polyline(PackedVector2Array([Vector2(-92,-9),Vector2(-101,0),Vector2(-92,9)]),MAR,3,true)
	draw_string(fonte,Vector2(-68,8),acao,HORIZONTAL_ALIGNMENT_CENTER,126,22,PAPEL)
	draw_string(fonte,Vector2(63,8),meio,HORIZONTAL_ALIGNMENT_CENTER,39,22,MEL)
