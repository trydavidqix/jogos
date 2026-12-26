class_name SalaNoite
extends Node3D
## Coordenadas locais. A porta da rua fica em -Z. A abertura do sótão fica em +Z.
const ALTO := 2.70
const ENTRADA := -1.32
const VELA := Vector3(.10,1.128,.14)
const FOGO := Vector3(-2.87,.42,.12)
var _piso := StaticBody3D.new()
var _folha := Node3D.new()
var _luzes: Array[OmniLight3D] = []
var _chama: MeshInstance3D
var _mar: MeshInstance3D
var _ambiente := Environment.new()
var _angulo := 0.
var _alvo := 0.
var _duracao := 0.
var _decorrido := 0.
var _tempo := 0.
var _ativa := true

func _ready():
	_piso.name = "Colisoes"
	_folha.name = "PortaAzul"
	add_child(_piso)
	add_child(_folha)
	_marca("menino",Vector3(2.29,ALTO,1.27),.82)
	_marca("mico",Vector3(1.28,ALTO,1.25),.55)
	_marca("quarto",Vector3(2.37,ALTO,2.14),PI)
	_marca("mae",Vector3(-.093,0,-1.48),1.27)
	_marca("visita",Vector3(-1.35,0,-1.795),-1.99)
	_marca("livro",Vector3(2.896,1.055,-.94),-PI*.5)
	preload("madeira.gd").new().construir(self,_folha)
	preload("moveis.gd").new().construir(self,$livro)
	_chama = get_node("Pavio")
	_mar = get_node("Horizonte")
	_caixa(Vector3(3.022,1.024,-.94),Vector3(.494,.062,1.72))
	_caixa(Vector3(0,-.10,0),Vector3(6.56,.20,5.))
	_caixa(Vector3(1.90,ALTO-.09,1.70),Vector3(1.80,.18,1.60))
	for x in [.957,2.843]:
		_caixa(Vector3(x,ALTO+.62,1.7),Vector3(.09,1.24,1.76))
	_caixa(Vector3(1.9,ALTO+.62,.90),Vector3(1.9,1.24,.105))
	_caixa(Vector3(1.9,ALTO+.62,2.53),Vector3(2.,1.24,.075))
	_luz()
	_camera("cam_ombro",Vector3(2.61,4.145,2.34),Vector3(-.71,1.09,-1.31),44.)
	_camera("cam_mae",Vector3(-1.638,1.47,-1.033),Vector3(-.156,1.32,-1.422),33.)
	_camera("cam_visita",Vector3(-.74,1.42,-.236),Vector3(-1.39,1.29,-1.78),36.)
	# O centro acompanha os rostos, com margem até em viewport quadrado.
	var meio: Vector3 = ($menino.position+$mico.position)*.5+Vector3.UP*.74
	_camera("cam_rostos",meio+Vector3(-.15,-.09,-1.855),meio,44.)
	_camera("cam_livro",Vector3(1.944,1.37,-.43),Vector3(2.90,1.24,-.97),39.)
	_ligar(_ativa)

func _marca(id: String, p: Vector3, rumo: float):
	var m := Marker3D.new()
	m.name = id
	m.position = p
	m.rotation.y = rumo
	add_child(m)

func _caixa(p: Vector3, lado: Vector3):
	var forma := BoxShape3D.new()
	forma.size = lado
	var caixa := CollisionShape3D.new()
	caixa.shape = forma
	caixa.position = p
	_piso.add_child(caixa)

func _camera(id: String, p: Vector3, alvo: Vector3, lente: float):
	var c := Camera3D.new()
	c.name = id
	c.fov = lente
	c.near = .028
	c.far = 90.
	c.environment = _ambiente
	c.transform = Transform3D(Basis.IDENTITY,p).looking_at(alvo)
	add_child(c)

func _luz():
	_ambiente.background_mode = Environment.BG_COLOR
	_ambiente.background_color = Color("173853")
	_ambiente.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	_ambiente.ambient_light_color = Color("93b5cb")
	_ambiente.ambient_light_energy = .245
	_ambiente.glow_enabled = true
	_ambiente.glow_intensity = .55
	_ambiente.ssao_enabled = true
	_ambiente.ssao_radius = .38
	_ambiente.ssao_intensity = 1.4
	_fonte("Vela",VELA,"ffbc76",1.02,3.8,true)
	_fonte("Brasas",FOGO+Vector3(.78,.89,-.58),"ffad74",.62,4.35,false)
	_fonte("Luar",Vector3(.32,1.92,-2.19),"86c6ff",1.17,4.,true)
	_fonte("Reflexo",Vector3(1.31,4.02,.06),"adccff",.83,3.05,false)

func _fonte(id: String, p: Vector3, cor: Color, energia: float, alcance: float, sombra: bool):
	var luz := OmniLight3D.new()
	luz.name = id
	luz.position = p
	luz.light_color = cor
	luz.light_energy = energia
	luz.omni_range = alcance
	luz.shadow_enabled = sombra
	luz.shadow_bias = .048
	luz.shadow_normal_bias = 1.5
	add_child(luz)
	_luzes.append(luz)

func preparar():
	_ligar(true)

func largar():
	_ligar(false)

func _ligar(ativar: bool):
	_ativa = ativar
	visible = ativar
	set_process(ativar)
	_piso.collision_layer = 1 if ativar else 0
	_piso.collision_mask = 1 if ativar else 0
	for luz in _luzes: luz.visible = ativar
	if not ativar:
		for n in get_children():
			if n is Camera3D and n.current: n.clear_current(false)

func porta(aberta: bool, tempo: float):
	_angulo = _folha.rotation.y
	_alvo = -1.54 if aberta else 0.
	_duracao = maxf(0.,tempo)
	_decorrido = 0.
	if tempo<=0.: _folha.rotation.y = _alvo

func _process(dt: float):
	_tempo += dt
	if _decorrido<_duracao:
		_decorrido = minf(_decorrido+dt,_duracao)
		_folha.rotation.y = lerpf(_angulo,_alvo,smoothstep(0.,_duracao,_decorrido))
	var osc := .045*sin(_tempo*5.7)+.031*sin(_tempo*8.6+.84)
	_luzes[0].light_energy = 1.02+osc
	_luzes[1].light_energy = .62+.045*sin(_tempo*4.9)-osc
	_chama.scale = Vector3(1.-osc,1.+osc,1.)
	_chama.rotation.z = osc*1.7
	_mar.position.y = .016*sin(_tempo*1.3)
