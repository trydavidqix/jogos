extends Node3D
## Uma oficina, duas composições. Origem no centro do piso, a porta fica a sul.
const BANCA=Vector3(2.18,0,-2.62)
const PEGADA=Vector3(-3.06,0,.49)
const BARRIL=Vector3(-3.06,0,1.95)
const PORTA=Vector3(3.21,0,3.54)
const ALTURA=.496
var ordem:=Node3D.new()
var avesso:=Node3D.new()
var camera:=Camera3D.new()
var sol:=DirectionalLight3D.new()
var agua:=ShaderMaterial.new()
var pintura:=ShaderMaterial.new()
var contato:=PlaneMesh.new()
var ambiente:=Environment.new()
var fogo:Node3D
var brasa:OmniLight3D
var reflexo:OmniLight3D
var fria:=false
var pistas:Array[Node3D]=[]
var relogio:=0.
var brilho_alto:=0.  # sobe o brilho quando há uma peça por baixo

func _ready() -> void:
	ordem.name="EmOrdem"
	avesso.name="Revirada"
	add_child(ordem)
	add_child(avesso)
	contato.size=Vector2.ONE
	var pigmento:=ShaderMaterial.new()
	pigmento.shader=preload("res://festa/contato.gdshader")
	contato.material=pigmento
	pintura.shader=preload("cal.gdshader")
	preload("estrutura.gd").new().montar(self)
	preload("ferragens.gd").new().montar(self)
	sol.shadow_enabled=true
	sol.directional_shadow_mode=DirectionalLight3D.SHADOW_ORTHOGONAL
	sol.directional_shadow_max_distance=18.
	sol.shadow_blur=1.5
	sol.rotation_degrees=Vector3(-24,-103,0)
	add_child(sol)
	reflexo=OmniLight3D.new()
	reflexo.position=Vector3(-3.95,1.94,.56)
	reflexo.omni_range=6.9
	add_child(reflexo)
	ambiente.background_mode=Environment.BG_SKY
	ambiente.sky=Sky.new()
	var ceu:=ShaderMaterial.new()
	ceu.shader=preload("res://arte/shaders/ceu.gdshader")
	ambiente.sky.sky_material=ceu
	ambiente.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	ambiente.glow_enabled=true
	ambiente.glow_intensity=.39
	ambiente.glow_hdr_threshold=1.06
	ambiente.fog_enabled=true
	ambiente.fog_mode=Environment.FOG_MODE_DEPTH
	ambiente.fog_depth_begin=12.
	ambiente.fog_depth_end=77.
	ambiente.fog_density=.88
	ambiente.fog_sky_affect=0.
	camera.environment=ambiente
	camera.near=.04
	camera.far=96.
	add_child(camera)
	revirada(false)

func revirada(ligada:bool) -> void:
	fria=ligada
	fogo.visible=not ligada
	brasa.visible=not ligada
	ordem.visible=not ligada
	avesso.visible=ligada
	ordem.process_mode=PROCESS_MODE_DISABLED if ligada else PROCESS_MODE_INHERIT
	avesso.process_mode=PROCESS_MODE_INHERIT if ligada else PROCESS_MODE_DISABLED
	pintura.set_shader_parameter("fria",float(ligada))
	agua.set_shader_parameter("fria",float(ligada))
	sol.light_color=Color("acd9ff" if ligada else "ffe1ae")
	sol.light_energy=1.22 if ligada else 1.415
	reflexo.light_color=Color("b8d7ff" if ligada else "ffedae")
	reflexo.light_energy=.96 if ligada else .679
	ambiente.ambient_light_color=Color("a7bce4" if ligada else "e5d7d4")
	ambiente.ambient_light_energy=.81 if ligada else .902
	ambiente.fog_light_color=Color("92b7ed" if ligada else "a0ddff")
	var ceu:=ambiente.sky.sky_material as ShaderMaterial
	ceu.set_shader_parameter("alto",Color("4976ac" if ligada else "2489d1"))
	ceu.set_shader_parameter("baixo",Color("f6bc89" if ligada else "b6ebff"))

func juntar(peca:MeshInstance3D) -> void:
	peca.material_override=pintura

func sombra(grupo:Node3D,p:Vector3,w:float,d:float) -> MeshInstance3D:
	var mancha:=MeshInstance3D.new()
	mancha.mesh=contato
	mancha.position=p+Vector3.UP*.009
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

func _process(dt:float) -> void:
	if not fria: return
	relogio+=dt
	for i in pistas.size():
		var a:=relogio*2.85+i*2.4
		var objeto:=pistas[i]
		objeto.rotation.y=a*.45
		objeto.position.y=(ALTURA if i==0 else .0)+.101+brilho_alto+.035*sin(a)
		objeto.scale=Vector3.ONE*(.864+.18*cos(a))
