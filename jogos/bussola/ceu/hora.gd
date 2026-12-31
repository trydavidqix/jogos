extends Node
## O relógio pertence à instância do Porto. Os materiais diurnos ficam intactos.
var atual:=0.
var _porto:Node3D
var _transicao:Tween
var _sol:DirectionalLight3D
var _mundo:WorldEnvironment
var _lampada:OmniLight3D
var _originais:Dictionary={}
var _materiais:Dictionary={}
var _dia:Environment
var _ambiente:Environment
var _luz_quarto:ShaderMaterial
var _mar:ShaderMaterial
var _fachadas:Array[ShaderMaterial]=[]
var _reflexos:Array[OmniLight3D]=[]

func hora(porto, h:float, tempo:=0.0) -> void:
	if not is_finite(h): return
	if not get_parent(): porto.add_child(self)
	if _transicao: _transicao.kill()
	if porto!=_porto and _porto: _restaurar()
	_porto=porto
	var fim:=clampf(h,0.,2.)
	if fim==atual:
		if fim==0. and _dia: _restaurar()
		return
	if not _dia: _preparar(porto.vila)
	if tempo<=0.:
		_aplicar(fim)
		return
	_transicao=create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	_transicao.tween_method(_aplicar,atual,fim,tempo)
	_transicao.tween_callback(_aplicar.bind(fim))

func _guardar(o:Object,campos:Array) -> void:
	var props:Dictionary={}
	for k in campos: props[k]=o.get(k)
	_originais[o]=props

func _pintar(objeto:GeometryInstance3D,shader:Shader) -> ShaderMaterial:
	var m:=ShaderMaterial.new()
	m.shader=shader
	if objeto.name!=&"Mar": m.set_shader_parameter("tintas",preload("res://mundo/vila/pintura/atlas.gd").obter())
	_materiais[objeto]=objeto.material_override
	objeto.material_override=m
	return m

func _preparar(v) -> void:
	_sol=v.find_children("*","DirectionalLight3D",false,false)[0]
	_mundo=v.find_children("*","WorldEnvironment",false,false)[0]
	_lampada=v.quarto.find_children("*","OmniLight3D",false,false)[0]
	_guardar(_sol,["transform","light_energy","light_color","shadow_enabled","shadow_opacity"])
	_guardar(_lampada,["position","light_color","light_energy","omni_range"])
	_dia=_mundo.environment
	_ambiente=_dia.duplicate()
	_ambiente.sky=_dia.sky.duplicate()
	var ceu:=ShaderMaterial.new()
	ceu.shader=preload("horizonte.gdshader")
	_ambiente.sky.sky_material=ceu
	_mundo.environment=_ambiente
	_luz_quarto=_pintar(v.quarto.get_node("Sotao"),preload("lampiao.gdshader"))
	var agua:ShaderMaterial=v.get_node("Mar").material_override
	_mar=_pintar(v.get_node("Mar"),preload("mare.gdshader"))
	for k in ["lado","relevo","amarra","giro_amarra","mar_alto"]:
		if agua.get_shader_parameter(k)!=null: _mar.set_shader_parameter(k,agua.get_shader_parameter(k))
	# Luz local alcança também os corpos que passam em frente aos lampiões.
	for ponto:Vector3 in [Vector3(-.72,3.682,1.08),Vector3(-5.82,5.41,-.95)]:
		var fonte:=OmniLight3D.new()
		fonte.omni_range=6.4
		fonte.omni_attenuation=.66
		fonte.position=ponto
		fonte.light_color=Color("ffba6c")
		fonte.light_energy=0.
		v.add_child(fonte)
		_reflexos.append(fonte)
	for onde:Node in [v,v.exterior]:
		for casa in onde.get_children():
			if casa.name in ["Forja","Casa","Taverna","Balcao","Cantaria","Mercado","Farol","Casario"]:
				var tinta:=_pintar(casa,preload("janelas.gdshader"))
				tinta.set_shader_parameter("casario",casa.name=="Casario")
				tinta.set_shader_parameter("lampada",v.CASA+Vector3(-2.04,2.184,.562))
				tinta.set_shader_parameter("banho",casa.name in ["Taverna","Balcao","Cantaria","Casa","Mercado"])
				_fachadas.append(tinta)

func _aplicar(h:float) -> void:
	if h<=0.:
		_restaurar()
		return
	atual=h
	_avisar(h)
	var tarde:=smoothstep(0.,1.,h)
	var noite:=smoothstep(1.,2.,h)
	var luz:=smoothstep(.53,1.22,h)
	var sol_dia:Transform3D=_originais[_sol].transform
	_sol.basis=sol_dia.basis.slerp(Basis.from_euler(Vector3(-.24,3.02,0)),tarde).slerp(Basis.from_euler(Vector3(-.42,-3.097,0)),noite)
	_sol.light_color=Color(_originais[_sol].light_color).lerp(Color("ffc58d"),tarde).lerp(Color("81b6e0"),noite)
	_sol.light_energy=lerpf(lerpf(_originais[_sol].light_energy,1.02,tarde),.216,noite)
	_sol.shadow_opacity=_originais[_sol].shadow_opacity*(1.-smoothstep(1.46,2.,h))
	_sol.shadow_enabled=h<2.
	_ambiente.ambient_light_color=_dia.ambient_light_color.lerp(Color("be9ca1"),tarde).lerp(Color("77a9c1"),noite)
	_ambiente.ambient_light_energy=lerpf(lerpf(_dia.ambient_light_energy,.414,tarde),.199,noite)
	_ambiente.fog_light_color=_dia.fog_light_color.lerp(Color("e39e71"),tarde).lerp(Color("284e60"),noite)
	_ambiente.fog_depth_begin=lerpf(_dia.fog_depth_begin,12.,tarde)
	_ambiente.fog_depth_end=lerpf(_dia.fog_depth_end,186.,tarde)
	_ambiente.adjustment_saturation=lerpf(_dia.adjustment_saturation,1.01,tarde)
	_ambiente.glow_intensity=lerpf(_dia.glow_intensity,.558,luz)
	_ambiente.volumetric_fog_albedo=_dia.volumetric_fog_albedo.lerp(Color("ffb28e"),tarde).lerp(Color("386789"),noite)
	_ambiente.sky.sky_material.set_shader_parameter("hora",h)
	_mar.set_shader_parameter("hora",h)
	_luz_quarto.set_shader_parameter("hora",h)
	_lampada.light_energy=lerpf(_originais[_lampada].light_energy,1.173,luz)
	_lampada.light_color=Color(_originais[_lampada].light_color).lerp(Color("ffab54"),luz)
	_lampada.position=Vector3(_originais[_lampada].position).lerp(Vector3(-3.06,1.712,1.633),luz)
	_lampada.omni_range=lerpf(_originais[_lampada].omni_range,3.28,luz)
	for m in _fachadas: m.set_shader_parameter("luz",luz)
	for fonte in _reflexos:
		fonte.light_energy=luz*(.415 if fonte.position.x>-4. else .295)

## Os bichos e o vento seguem a mesma hora
func _avisar(h:float) -> void:
	if is_instance_valid(_porto) and "ambiente" in _porto and _porto.ambiente: _porto.ambiente.hora(h)

func _restaurar() -> void:
	atual=0.
	_avisar(0.)
	if not _dia: return
	if is_instance_valid(_mundo): _mundo.environment=_dia
	for o in _originais:
		if is_instance_valid(o):
			for k in _originais[o]: o.set(k,_originais[o][k])
	for o in _materiais:
		if is_instance_valid(o): o.material_override=_materiais[o]
	_originais.clear()
	_materiais.clear()
	for fonte in _reflexos:
		if is_instance_valid(fonte):
			fonte.get_parent().remove_child(fonte)
			fonte.queue_free()
	_reflexos.clear()
	_fachadas.clear()
	_dia=null
	_ambiente=null
	_mar=null
	_luz_quarto=null

func _exit_tree() -> void:
	if _transicao: _transicao.kill()
	if is_instance_valid(_porto) and _porto.is_inside_tree() and not _porto.is_queued_for_deletion():
		_restaurar()
