extends Node3D
## O peixe do menino: malha, pintura e o bater da cauda, comandados pelo nado.
const MEDIDA := .95  ## comprimento em metros
var tinta := ShaderMaterial.new()
var nado: Nado


func _ready() -> void:
	nado = get_parent().get_parent() as Nado
	var g: Node3D = load("res://peixe/peixe.glb").instantiate(); add_child(g); var m := g.find_children("*", "MeshInstance3D", true, false)[0] as MeshInstance3D
	var c := m.mesh.get_aabb(); scale = Vector3.ONE * MEDIDA / c.size.z; m.position = -c.get_center()
	tinta.shader = preload("res://peixe/peixe.gdshader"); tinta.set_shader_parameter("lado", load("res://peixe/lado.png")); tinta.set_shader_parameter("minimo", c.position); tinta.set_shader_parameter("maximo", c.end)
	m.material_override = tinta; m.extra_cull_margin = .4


func _process(_dt: float) -> void:
	if nado == null: return
	tinta.set_shader_parameter("fase", nado.fase); tinta.set_shader_parameter("forca", nado.esforco); tinta.set_shader_parameter("curva", -nado.rola)
