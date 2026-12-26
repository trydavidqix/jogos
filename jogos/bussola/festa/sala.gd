extends Node3D
## Interior afastado da malha física da vila. A água é o mesmo mar.
var dia := Node3D.new()
var noite := Node3D.new()
var fogo:MeshInstance3D
var madeira:ShaderMaterial
var emissao:=StandardMaterial3D.new()
var sol := DirectionalLight3D.new()
var ambiente := Environment.new()
var camera := Camera3D.new()
var relogio := 0.
var acesa := false
var fogo_luz:OmniLight3D
var contato:=PlaneMesh.new()
var labaredas: MeshInstance3D
var velas: OmniLight3D
var acucar := Vector3(0,.775,.22)
var confete
var sopro:MeshInstance3D

func _ready() -> void:
	dia.name="Dia"
	noite.name="Aniversario"
	add_child(dia)
	add_child(noite)
	emissao.vertex_color_use_as_albedo=true
	emissao.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	emissao.emission_enabled=true
	emissao.emission=Color("f79425")
	emissao.emission_energy_multiplier=1.28
	contato.size=Vector2.ONE
	var pigmento:=ShaderMaterial.new()
	pigmento.shader=preload("contato.gdshader")
	contato.material=pigmento
	preload("carpintaria.gd").new().montar(self)
	preload("enfeites.gd").new().montar(self)
	sol.shadow_enabled=true
	sol.directional_shadow_mode=DirectionalLight3D.SHADOW_ORTHOGONAL
	sol.directional_shadow_max_distance=24.
	sol.shadow_blur=1.4
	add_child(sol)
	ambiente.background_mode=Environment.BG_SKY
	ambiente.sky=Sky.new()
	var ceu:=ShaderMaterial.new()
	ceu.shader=preload("res://arte/shaders/ceu.gdshader")
	ambiente.sky.sky_material=ceu
	ambiente.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	ambiente.tonemap_mode=Environment.TONE_MAPPER_LINEAR
	ambiente.glow_enabled=true
	ambiente.glow_intensity=.39
	ambiente.glow_hdr_threshold=1.1
	ambiente.fog_enabled=true
	ambiente.fog_mode=Environment.FOG_MODE_DEPTH
	ambiente.fog_depth_begin=16.
	ambiente.fog_depth_end=80.
	ambiente.fog_density=.85
	ambiente.fog_sky_affect=0.
	camera.environment=ambiente
	camera.near=.04
	camera.far=96.
	add_child(camera)
	festa(false)

func festa(ligada:bool) -> void:
	acesa=ligada
	labaredas.show()
	velas.show()
	confete.hide()
	dia.visible=not ligada
	noite.visible=ligada
	dia.process_mode=PROCESS_MODE_DISABLED if ligada else PROCESS_MODE_INHERIT
	noite.process_mode=PROCESS_MODE_INHERIT if ligada else PROCESS_MODE_DISABLED
	madeira.set_shader_parameter("tarde",float(ligada))
	sol.rotation_degrees=Vector3(-16 if ligada else -24,-115,0)
	sol.light_color=Color("ffb473" if ligada else "ffe1ae")
	sol.light_energy=1.32
	ambiente.ambient_light_color=Color("d9b8bb" if ligada else "e1d6d5")
	ambiente.ambient_light_energy=.81 if ligada else .88
	ambiente.fog_light_color=Color("ffb97a" if ligada else "9cdaf8")
	var ceu:=ambiente.sky.sky_material as ShaderMaterial
	ceu.set_shader_parameter("alto",Color("78578a" if ligada else "2489d1"))
	ceu.set_shader_parameter("baixo",Color("ffb960" if ligada else "b6ebff"))

func sombra(grupo:Node3D,p:Vector3,w:float,d:float) -> MeshInstance3D:
	var mancha:=MeshInstance3D.new()
	mancha.mesh=contato
	mancha.position=p+Vector3.UP*.004
	mancha.scale=Vector3(w,1.,d)
	mancha.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	grupo.add_child(mancha)
	return mancha

func bloco(p:Vector3,tamanho:Vector3,grupo:Node3D=self) -> void:
	var corpo:=StaticBody3D.new()
	var caixa:=BoxShape3D.new()
	caixa.size=tamanho
	var s:=CollisionShape3D.new()
	s.shape=caixa
	corpo.add_child(s)
	corpo.position=p
	grupo.add_child(corpo)

func lume(p:Vector3,tom:Color,forca:float,raio:float,pai:Node3D=self) -> OmniLight3D:
	var l:=OmniLight3D.new()
	l.position=p
	l.light_color=tom
	l.light_energy=forca
	l.omni_range=raio
	l.omni_attenuation=1.07
	pai.add_child(l)
	if not fogo_luz: fogo_luz=l
	return l

func _process(dt:float) -> void:
	relogio+=dt
	var onda:=sin(relogio*10.4)*.078+sin(relogio*17.65)*.065
	fogo_luz.light_energy=1.71+onda*2.35
	fogo.scale.y=1.+onda
	fogo.position.y=-.19*onda


	labaredas.scale.y=1.+onda*.22
	labaredas.position.y=-(acucar.y+.45)*onda*.22
	velas.light_energy=1.+onda*1.72

func soprar(t:float) -> void:
	labaredas.hide()
	velas.hide()
	confete.visible=t<7.5
	if not confete.visible: return
	var m:MultiMesh=confete.multimesh
	for i in m.instance_count:
		var a:=i*2.39
		var u:=maxf(0.,t-float(i%9)*.082)
		var k:float=1.-exp(-u*2.38)
		var r:=k*(.64+.46*(i%6))
		var h:=.51+k*(1.68+.338*(i%5))-u*(.625+.211*sin(a))
		var p:=Vector3(sin(a)*r+.16*sin(a+u*2.),h,cos(a)*r*.69)
		var tam:=maxf(.001,k*(1.-smoothstep(4.5,7.4,t))*smoothstep(-.74,-.45,h))
		m.set_instance_transform(i,Transform3D(Basis(Vector3(1,.5,.5).normalized(),a+u*3.).scaled(Vector3.ONE*tam),acucar+p))


func vento(t:float) -> void:
	sopro.visible=t>.19 and t<.69
	if not sopro.visible: return
	var k:=smoothstep(.19,.69,t)
	sopro.position=Vector3(0,1.348-.064*k,-.297+.318*k)
	sopro.scale=Vector3.ONE*maxf(.001,sin(k*PI))
