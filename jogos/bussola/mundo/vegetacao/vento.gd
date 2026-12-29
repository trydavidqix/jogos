extends Node
## Fonte visual única. Se houver vento de navegação, ele fornece rumo e intensidade.
## Instalar antes do primeiro load dos shaders que incluem vento.gdshaderinc.
@export var direcao := Vector2(0.94, -0.34)
@export_range(0.0, 2.0) var forca := 1.0
@export_range(0.0, 2.0) var rajadas := 1.0
@export_range(0.0, 2.0) var turbulencia := 1.0
@export_range(0.0, 20.0) var velocidade := 6.4 # m/s
var tempo := 0.0
var distancia := 0.0
var _fonte: Node

func _enter_tree() -> void:
	name = "VentoVegetacao"
	for chave: StringName in [&"brisa", &"rajada"]:
		if not Engine.has_meta(chave) and not ProjectSettings.has_setting("shader_globals/" + chave):
			Engine.set_meta(chave, true)
			RenderingServer.global_shader_parameter_add(chave, RenderingServer.GLOBAL_VAR_TYPE_VEC4, Vector4.ZERO)
	_publicar(0.0)

func _process(delta: float) -> void:
	_publicar(delta)

func _publicar(delta: float) -> void:
	if not is_instance_valid(_fonte):
		_fonte = get_tree().get_first_node_in_group(&"vento")
	var rumo := direcao.normalized()
	var ganho := forca
	if _fonte is Vento:
		var v: Vector3 = _fonte.direcao_plana()
		rumo = Vector2(v.x, v.z)
		ganho *= clampf(_fonte.forca_atual() / 8.0, 0.0, 2.0)
	if rumo.is_zero_approx():
		ganho = 0.0
	tempo += delta
	distancia += velocidade * delta
	RenderingServer.global_shader_parameter_set(&"brisa", Vector4(rumo.x, rumo.y, ganho, tempo))
	RenderingServer.global_shader_parameter_set(&"rajada", Vector4(distancia, rajadas, turbulencia, velocidade))


## Um vento e um rasto de passos por jogo, antes do primeiro shader da vegetacao.
static func instalar(pai: Node) -> void:
	if pai.is_inside_tree() and pai.get_tree().get_first_node_in_group(&"vento_vegetacao"): return
	var v: Node = load("res://mundo/vegetacao/vento.gd").new(); v.add_to_group(&"vento_vegetacao"); pai.add_child(v)
	pai.add_child(load("res://mundo/vegetacao/passos.gd").new())
