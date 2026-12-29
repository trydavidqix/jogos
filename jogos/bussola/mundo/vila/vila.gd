extends "res://mundo/vila/solo.gd"
## Cena autônoma: os pontos e a geometria estão em coordenadas locais.
const PONTOS := {
	"nasce_menino": Vector2(-7,3.8), "porta_casa":Vector2(PORTA,-13.68),
	"porta_quarto":Vector2(PORTA,-14.5), "forja":Vector2(10.55,-1),
	"taverna":Vector2(0,-.55), "pier":Vector2(-10,16.3), "barco":Vector2(-8.88,10.85)
}
var menino: Jogador
var mico: Companheiro
var camera: CameraOrbital
var quarto: Node3D
var dentro := false
var trancada := false  ## a porta do quarto espera pelo fim da conversa
var exterior := Node3D.new()
var origem_quarto := Vector3(-12,ALTO+3.45,-16.92)
var vista_quarto: Camera3D

func _ready() -> void:
	_acaso.seed = semente
	_r.seed = semente
	_r.frequency = .018
	_d.seed = semente+3
	_d.frequency = .012
	var primeiro:=get_child_count()
	_luz()
	# A fachada do porto olha para o sul. Mesmo sol da praia, girado com a costa.
	var sol:=get_child(primeiro) as DirectionalLight3D
	sol.rotation_degrees=Vector3(-37,-57,0)
	sol.light_energy=.94
	sol.light_color=Color("fff0cd")
	sol.shadow_blur=.98
	sol.shadow_bias=.046
	sol.shadow_normal_bias=.85
	sol.directional_shadow_blend_splits=true
	var ar:Environment=get_child(primeiro+1).environment
	ar.sky.sky_material.shader=preload("res://ceu/horizonte.gdshader")
	ar.ambient_light_color=Color("a1b9c9")
	ar.ambient_light_energy=.50
	ar.fog_light_color=Color("a8c9c4")
	ar.fog_depth_begin=6.0
	ar.fog_depth_end=185.0
	ar.fog_density=.93
	ar.fog_depth_curve=1.36
	ar.glow_intensity=.39
	ar.glow_bloom=.04
	ar.adjustment_enabled=true
	ar.adjustment_saturation=1.15
	ar.adjustment_contrast=1.034
	if RenderingServer.get_current_rendering_method()=="forward_plus":
		ar.ssao_enabled=true
		ar.ssao_radius=.72
		ar.ssao_intensity=2.3
		ar.ssao_power=1.54
		ar.ssao_light_affect=.46
		ar.volumetric_fog_enabled=true
		ar.volumetric_fog_density=.0012
		ar.volumetric_fog_length=65
		ar.volumetric_fog_albedo=Color("bbd9cc")
		ar.volumetric_fog_sky_affect=.0
	bases()
	_mar()
	var agua:ShaderMaterial=$Mar.material_override
	var alturas:Texture2D=agua.get_shader_parameter("relevo")
	agua.shader=preload("enseada.gdshader")
	agua.set_shader_parameter("relevo",alturas)
	agua.set_shader_parameter("lado",float(LADO))
	sol.directional_shadow_mode=DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	sol.directional_shadow_max_distance=78
	for id:String in PONTOS:
		var p:Vector2=PONTOS[id]
		var marca := Marker3D.new()
		marca.name = id
		marca.position = Vector3(p.x,altura(p.x,p.y),p.y)
		add_child(marca)
	add_child(exterior)
	construir()
	agua.set_shader_parameter("amarra",Vector2($BarcoAvo.position.x,$BarcoAvo.position.z))
	quarto = preload("quarto.tscn").instantiate()
	quarto.position = origem_quarto
	quarto.visible = false
	add_child(quarto)
	quarto.process_mode = Node.PROCESS_MODE_DISABLED
	dupla()
	vista_quarto=Camera3D.new()
	vista_quarto.fov=65
	vista_quarto.near=.04
	add_child(vista_quarto)

func dupla() -> void:
	menino = Jogador.new()
	menino.name = "Menino"
	menino.add_child(JOGO._capsula(.24,1.2))
	menino.add_to_group(&"jogador")
	menino.nivel_agua=-.05
	menino.profundidade_nado=.72
	menino.altura_peito=.8
	menino.velocidade_andar=2.6
	menino.velocidade_correr=5.6
	menino.velocidade_planar_horizontal=6
	menino.velocidade_salto=8.2
	menino.gravidade=22
	menino.floor_snap_length=.22
	JOGO.veste(menino,"res://personagens/menino.glb",Color(.87,.55,.40),.65,1.39)
	menino.position=$nasce_menino.position+Vector3.UP*.04
	add_child(menino)
	mico=Companheiro.new()
	mico.name="Mico"
	mico.add_child(JOGO._capsula(.16,.6))
	mico.jogador=menino
	mico.encaixe_costas=JOGO._encaixe(menino.get_node("Corpo"),&"peito",Vector3(0,.63,.19))
	mico.altura_quadril=.22
	mico.velocidade_andar=2.6
	mico.velocidade_correr=6.4
	mico.velocidade_passear=1.1
	mico.distancia_lado=.9
	mico.distancia_atras=.5
	mico.velocidade_salto=7.6
	mico.gravidade=22
	JOGO.veste(mico,"res://personagens/mico.glb",Color(.42,.28,.27),.21,.45)
	mico.position=menino.position+Vector3(1,.1,.4)
	add_child(mico)
	camera=CameraOrbital.new()
	camera.alvo=menino
	camera.deslocamento_alvo=Vector3(0,1.05,0)
	camera.distancia_base=3.9
	camera.distancia_min=1.8
	add_child(camera)
	mico.camera=camera.camera

var porta:Node3D
func construir() -> void:
	for i in 4:
		var barco=preload("barco_avo.tscn").instantiate()
		barco.name="BarcoAvo" if not i else "Veleiro%d" % i
		barco.simples=i!=0
		barco.fase=i*2.1
		barco.position=[Vector3(-5.85,0,10.85),Vector3(10,0,6.83),Vector3(15,0,6.79),Vector3(-11.97,0,44)][i]
		barco.rotation.y=[-.135,.19,2.9,.51][i]
		barco.scale=Vector3.ONE*[1.0,.514,.693,1.21][i]
		add_child(barco)
		# Aproximação convexa do casco na linha de amarração, independente do balanço.
		var pts:=PackedVector3Array()
		for secao in 7:
			for h in [0.0,.95]:
				var v:=preload("estaleiro.gd").casco(secao/6.0,h)
				for lado in [-1,1]:
					pts.append(barco.transform*Vector3(v.x,v.y,lado*v.z))
		convexo(pts)
	preload("encosta.gd").new().montar(self)
	preload("mercado.gd").new().montar(self)
	preload("cais.gd").new().construir(self)
	preload("forja.gd").new().construir(self,Vector3(11,CAIS,0))
	const Kit:=preload("res://mundo/kit/vila_kit.gd")
	Kit.taverna(self,Vector3(0,CAIS,0))
	# Luz rebatida na madeira atrás do balcão.
	var reflexo:=OmniLight3D.new()
	reflexo.position=Vector3(-.57,CAIS+2.1,-2.62)
	reflexo.light_color=Color("ffcc8f")
	reflexo.light_energy=.78
	reflexo.omni_range=4.62
	reflexo.omni_attenuation=.66
	add_child(reflexo)
	Kit.casa(exterior,CASA)
	porta=Kit.porta(exterior,CASA)

func _physics_process(_dt:float) -> void:
	var p := menino.position
	if dentro:
		if p.z < origem_quarto.z-3.68 and absf(p.x-origem_quarto.x)<.85:
			if trancada: menino.position.z = origem_quarto.z-3.6
			else: mudar(false)
	elif absf(p.x-PORTA)<.7 and p.z < -14.25 and p.z > -15.3 and absf(p.y-ALTO-.36)<1.9:
		mudar(true)

func mudar(entrar:bool) -> void:
	dentro=entrar
	exterior.visible=not entrar
	quarto.visible=entrar
	quarto.process_mode=Node.PROCESS_MODE_INHERIT if entrar else Node.PROCESS_MODE_DISABLED
	solido.process_mode=Node.PROCESS_MODE_DISABLED if entrar else Node.PROCESS_MODE_INHERIT
	menino.position = origem_quarto+Vector3(0,.04,-1.7) if entrar else Vector3(PORTA,ALTO+.4,-13.53)
	menino.angulo_frente=PI
	menino.corpo.rotation.y=PI
	mico.position = menino.position+Vector3(.58,.1,.32)
	for corpo:CharacterBody3D in [menino,mico]:
		corpo.velocity=Vector3.ZERO
		corpo.reset_physics_interpolation()
	if entrar:
		_interior()
		vista_quarto.reset_physics_interpolation()
		vista_quarto.current=true
		mico.camera=vista_quarto
	else:
		camera._guinada=0
		camera._tempo_sem_mexer=0
		camera._inclinacao=-.16
		camera.teletransportar()
		camera.camera.current=true
		mico.camera=camera.camera

func _interior() -> void:
	var p := menino.position-origem_quarto
	var alvo := Vector3(p.x*.83,.89+p.y*.39,p.z)
	var olho := Vector3(p.x*.56,2.857, maxf(-4.04,p.z-camera.distancia_base))
	olho.y+=maxf(0,2.65-(p.z-olho.z))*.51
	olho.y=minf(olho.y,4.41-.75*absf(olho.x))
	vista_quarto.position=origem_quarto+olho
	# Ao entrar, deixa a janela inteira no campo de visão. Junto à saída,
	# inclina para baixo para não cortar os pés nem entrar nas vigas.
	var janela:=smoothstep(1.0,2.32,p.z-olho.z)*(1.0-smoothstep(-1.67,1.74,p.z))
	vista_quarto.look_at(origem_quarto+alvo+Vector3(0,0,.4+1.394*janela))

func _process(_dt:float) -> void:
	var perto:=menino.position.distance_to($porta_casa.position)<2.06
	porta.rotation.y=move_toward(porta.rotation.y,PI*.5 if perto else 0.0,5*_dt)
	if dentro: _interior()
