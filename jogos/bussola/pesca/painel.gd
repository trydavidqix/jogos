extends Control
## Caderno de campo. Uma única tomada ortográfica dá as cinco ilustrações e silhuetas.
const Lance := preload("lance.gd")
const NOITE := Color("123347")
const AZUL := Color("17475b")
const VERDE := Color("096a68")
const OURO := Color("ffd16a")
const PAPEL := Color("fff3d4")
const CORAL := Color("b74723")
var jogo
var atlas: SubViewport
var fonte: Font
var forte: Font
var escala := 1.
var tempo := 0.
var botao := Rect2()
var voltar := Rect2()
var pesca := Rect2()
var _dedo := -1

func montar(dono) -> void:
	jogo = dono
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	fonte = ThemeDB.fallback_font
	var titulo := FontVariation.new()
	titulo.base_font = fonte
	titulo.variation_embolden = .64
	forte = titulo
	atlas = SubViewport.new()
	atlas.size = Vector2i(640,5*384)
	atlas.transparent_bg = true
	atlas.own_world_3d = true
	atlas.msaa_3d = Viewport.MSAA_2X
	atlas.render_target_update_mode = SubViewport.UPDATE_ONCE
	add_child(atlas)
	var cam := Camera3D.new()
	cam.projection = Camera3D.PROJECTION_ORTHOGONAL
	cam.size = 3.3
	cam.position = Vector3(0,0,2)
	atlas.add_child(cam)
	var ambiente := Environment.new()
	ambiente.background_mode = Environment.BG_COLOR
	ambiente.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	ambiente.ambient_light_color = Color(.96,.95,1.)
	ambiente.ambient_light_energy = .66
	cam.environment = ambiente
	var sol := DirectionalLight3D.new()
	sol.rotation = Vector3(-.64,-.3,0)
	sol.light_energy = .94
	atlas.add_child(sol)
	for i in 5:
		var b := MeshInstance3D.new()
		b.mesh = jogo.palco.cardume.peixes[i]
		b.position.y = (2-i)*.66
		if i==4:
			b.scale = Vector3.ONE*.747
			b.position.y -= .044
		atlas.add_child(b)

func _process(dt: float) -> void:
	tempo += dt
	queue_redraw()

func _input(e: InputEvent) -> void:
	var toque := e is InputEventScreenTouch
	if not toque and not (e is InputEventMouseButton and e.button_index==MOUSE_BUTTON_LEFT and e.device!=InputEvent.DEVICE_ID_EMULATION): return
	if not e.pressed:
		if toque and e.index==_dedo:
			_dedo = -1
			jogo.toque = false
		return
	var p:Vector2 = e.position/escala
	if voltar.has_point(p):
		jogo.sair()
	elif botao.has_point(p):
		jogo.alternar()
	elif jogo.aberto: pass
	elif toque and pesca.has_point(p):
		_dedo = e.index
		jogo.toque = true
	else: return
	get_viewport().set_input_as_handled()

func caixa(r: Rect2, fundo: Color, raio: int, linha:=Color.TRANSPARENT, esp:=0) -> void:
	var s:=StyleBoxFlat.new()
	s.bg_color = fundo
	s.set_corner_radius_all(raio)
	s.set_border_width_all(esp)
	s.border_color=linha
	draw_style_box(s,r)

func texto(p: Vector2, frase: String, tam: int, cor: Color, negrito:=false) -> void:
	var f := forte if negrito else fonte
	var w := f.get_string_size(frase,HORIZONTAL_ALIGNMENT_LEFT,-1,tam).x
	draw_string(f,p+Vector2(-w*.5,tam*.34),frase,HORIZONTAL_ALIGNMENT_LEFT,-1,tam,cor)

func peixe(i:int, p:Vector2, largura:float, visivel:bool) -> void:
	var tam := Vector2(largura,largura*.6)
	draw_texture_rect_region(atlas.get_texture(),Rect2(p-tam*.5,tam),Rect2(0,384*i,640,384),Color.WHITE if visivel else Color("000000"))

func estrela(p:Vector2,r:float,cor:Color) -> void:
	var pontos:=PackedVector2Array()
	for i in 8: pontos.append(p+Vector2.from_angle(PI*i*.25)*r*(.36 if i%2 else 1.))
	draw_colored_polygon(pontos,cor)

func _draw() -> void:
	if not jogo or not jogo.menino: return
	escala = minf(size.x/1536.,size.y/864.)
	if escala<=0: return
	var tela := size/escala
	draw_set_transform(Vector2.ZERO,0,Vector2.ONE*escala)
	voltar = Rect2()
	botao = Rect2()
	pesca = Rect2()
	var f:StringName = jogo.lance.fase
	if jogo.aberto:
		_livro(tela)
		return
	botao = Rect2(tela.x-174,26,144,62)
	caixa(botao,NOITE,29,PAPEL,2)
	var livro := botao.position+Vector2(22,18)
	for i in 2:
		caixa(Rect2(livro+Vector2(17*i,0),Vector2(15,24)),PAPEL,3)
		draw_line(livro+Vector2(4+17*i,8),livro+Vector2(11+17*i,8),VERDE,2.)
	texto(livro+Vector2(77,13),"%d / 5"%jogo.caderno.recordes.size(),23,PAPEL,true)
	if not jogo.entradas.controles_toque_visiveis():
		_tecla(botao.end-Vector2(5,1),Entradas.rotulo("Y") if jogo.controle else "C",16)
	if f != &"livre":
		voltar = Rect2(26,26,141,56)
		caixa(voltar,NOITE,27,PAPEL,2)
		texto(voltar.get_center(),"‹  Sair" if not jogo.controle else Entradas.rotulo("B")+"   Sair",23,PAPEL)
	if f==&"mostra" or f==&"cesto":
		if f==&"mostra" and jogo.lance.tempo>.74: _fala("Que beleza de peixe!",tela)
		_cartao(tela)
		return
	var fala := ""
	var comando := ""
	var l = jogo.lance
	var perigo := false
	match f:
		&"livre":
			if jogo.perto():
				comando = "Pescar"
				fala = "Vem pescar comigo?"
			elif not jogo.menino.get_parent().dentro and tempo<8.0 and jogo.quantos==0:
				fala = "Estou no píer. Vamos pescar?"
		&"chegada": fala = "Aqui, bem na pontinha!"
		&"pronto": comando = "Segure"
		&"carrega": comando = "Solte para lançar"
		&"espera":
			if l.tempo < 1.67: fala = "De olho na boia…"
		&"morde":
			comando = "Fisgue!"
			var p: Vector2 = jogo.palco.camera.unproject_position(jogo.palco.mar)/escala
			p.y -= 74.+7.*sin(tempo*8)
			draw_circle(p,31.,CORAL)
			draw_arc(p,30.,0,TAU,48,PAPEL,3.,true)
			texto(p,"!",42,PAPEL,true)
		&"luta":
			perigo = l.tensao>.675 and l.total>0 and l.fugas<3
			comando = "Solte um pouco" if perigo else "Segure e puxe"
		&"voltou": fala = "Lá vem outro!"
	if fala!="": _fala(fala,tela)
	if comando!="": _acao(comando,tela,perigo)

func _tecla(p:Vector2, letra:String, r:float) -> void:
	draw_circle(p,r,OURO,true,-1,true)
	texto(p,letra,int(r*1.23),NOITE,true)

func _acao(dica:String,tela:Vector2,perigo:bool) -> void:
	var p := Vector2(tela.x*.5,tela.y-81.)
	var w := forte.get_string_size(dica,HORIZONTAL_ALIGNMENT_LEFT,-1,28).x+118.
	pesca = Rect2(p-Vector2(w*.5,37),Vector2(w,74))
	caixa(pesca,CORAL if perigo else NOITE,37,OURO if perigo else PAPEL,3)
	var b := Vector2(pesca.position.x+40,p.y)
	if jogo.entradas.controles_toque_visiveis():
		draw_circle(b,22,OURO)
		draw_arc(b,12,0,TAU,32,NOITE,3,true)
	else: _tecla(b,Entradas.rotulo("X") if jogo.controle else "F",24)
	texto(p+Vector2(23,0),dica,28,PAPEL,true)

func _fala(fala:String,tela:Vector2) -> void:
	var avo:Node3D = jogo.palco.elenco[1]
	var cam := get_viewport().get_camera_3d()
	var alvo := avo.global_position+Vector3.UP*1.78
	var x := tela.x*.5
	var y := 81.
	if not cam.is_position_behind(alvo):
		var p := cam.unproject_position(alvo)/escala
		x = clampf(p.x,360.,tela.x-365.)
		y = clampf(p.y-55.,90.,tela.y*.46)
	if jogo.lance.fase == &"mostra": x = tela.x*.507; y = 123.
	var w := fonte.get_string_size(fala,HORIZONTAL_ALIGNMENT_LEFT,-1,24).x+66
	var r := Rect2(x-w*.5,y-30.,w,60.)
	caixa(Rect2(r.position+Vector2(-2,1),r.size+Vector2(4,4)),Color("#10253880"),28)
	caixa(r,PAPEL,28)
	draw_colored_polygon(PackedVector2Array([Vector2(x-12,y+27),Vector2(x+10,y+27),Vector2(x-6,y+43)]),PAPEL)
	texto(r.get_center(),fala,24,NOITE)

func _cartao(tela:Vector2) -> void:
	var l = jogo.lance
	var p := Vector2(tela.x-236.,tela.y-244.)
	var w := Rect2(p-Vector2(183,139),Vector2(366,278))
	caixa(w.grow(5),NOITE,26)
	caixa(w,PAPEL,22)
	caixa(w.grow(-8),Color.TRANSPARENT,16,Color("d9a968"),2)
	peixe(l.tipo,p-Vector2(0,38),259,true)
	caixa(Rect2(p-Vector2(70,167),Vector2(140,54)),VERDE,25,OURO,3)
	texto(p-Vector2(0,141),"%d cm" % int(l.tamanho),26,PAPEL,true)
	texto(p+Vector2(0,64),Lance.NOMES[l.tipo],29,NOITE,true)
	texto(p+Vector2(0,103),"No caderno" if jogo.gravou else "Só nesta partida",21,VERDE)
	for i in [-1,1]: estrela(p+Vector2(135*i,-94),12,Color("db932f"))

func _livro(tela:Vector2) -> void:
	draw_rect(Rect2(Vector2.ZERO,tela),Color("0c2338bd"))
	var p := tela*.5
	var r := Rect2(p-Vector2(589,338),Vector2(1178,676))
	caixa(r.grow(12),NOITE,36)
	caixa(r.grow(7),OURO,32)
	caixa(r,PAPEL,27)
	caixa(Rect2(r.position,Vector2(r.size.x,109)),AZUL,26)
	draw_rect(Rect2(r.position+Vector2(0,78),Vector2(r.size.x,34)),AZUL)
	texto(p-Vector2(0,283),"Caderno de pesca",43,PAPEL,true)
	texto(p+Vector2(-485,-281),"%d / 5"%jogo.caderno.recordes.size(),28,OURO,true)
	voltar = Rect2(p+Vector2(485,-318),Vector2(73,73))
	draw_circle(voltar.get_center(),29,NOITE)
	texto(voltar.get_center(),Entradas.rotulo("B") if jogo.controle else "×",37,PAPEL)
	for i in 5:
		var b := p+Vector2((i-1)*365,-91) if i<3 else p+Vector2((i-3.5)*365,169)
		var visto:bool = jogo.caderno.recordes.has(Lance.TIPOS[i])
		caixa(Rect2(b-Vector2(170,116),Vector2(340,232)),Color("fffcf0") if visto else Color("eadab7"),20)
		peixe(i,b-Vector2(0,34),264,visto)
		if visto:
			texto(b+Vector2(0,53),Lance.NOMES[i],24,AZUL,true)
			texto(b+Vector2(0,87),"%d cm" % jogo.caderno.recordes[Lance.TIPOS[i]],22,VERDE)
		else:
			estrela(b+Vector2(0,72),10,Color("ba9562"))
	for i in [-1,1]:
		var meio := p+Vector2(i*460,169)
		for j in 3: draw_arc(meio+Vector2(0,j*15),34,.68,PI-.68,24,Color("cead77"),3,true)
