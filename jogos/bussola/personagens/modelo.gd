class_name ModeloPersonagem
extends Node3D
## Corpo visual: põe o material do jogo no GLB e pisca os olhos. Fica como filho "Corpo" de um personagem.
const SOMBREADO := preload("res://arte/shaders/personagem.gdshader")
@export var modelo: PackedScene
@export var cor_palpebra := Color(0.9, 0.6, 0.45)
@export var altura := 0.0
const Rosto = preload("res://personagens/cara.gd")
var cara: Rosto
var material: ShaderMaterial
var esqueleto: Skeleton3D
var _falta := 2.0


func _ready() -> void:
	var m: Node3D = modelo.instantiate()
	m.rotation.y = PI  # os modelos olham para +Z; o jogo anda para -Z
	add_child(m)
	esqueleto = m.find_children("*", "Skeleton3D", true, false)[0]
	for n: Node in m.find_children("*", "MeshInstance3D", true, false):
		var malha := n as MeshInstance3D
		var base := malha.get_active_material(0) as BaseMaterial3D
		var novo := ShaderMaterial.new()
		var pintado:=OssosBussola.ual(esqueleto) or malha.find_blend_shape_by_name(&"piscar")>=0 or malha.find_blend_shape_by_name(&"dobra_canelaE")>=0
		novo.shader = preload("res://personagens/pintura.gdshader") if pintado else SOMBREADO
		novo.set_shader_parameter(&"mapa", base.albedo_texture)
		novo.set_shader_parameter(&"palpebra", cor_palpebra)
		malha.material_override = novo
		if material == null or not String(malha.name).begins_with("acessorio"):
			material = novo  # so o corpo pisca
		if malha.find_blend_shape_by_name(&"Flexao_E")>=0:
			preload("res://personagens/flexao_ual.gd").ligar(esqueleto,malha)
		if malha.find_blend_shape_by_name(&"dobra_canelaE")>=0:
			var dobras:=preload("res://personagens/dobras.gd").new()
			esqueleto.add_child(dobras)
			dobras.ligar(malha,m.find_children("*","AnimationPlayer",true,false).front())
		if malha.find_blend_shape_by_name(&"piscar")>=0:
			cara=preload("res://personagens/cara.gd").new(malha)
			add_child(cara)
	if cara:
		for malha: MeshInstance3D in m.find_children("*","MeshInstance3D",true,false):
			malha.lod_bias=.66
			malha.material_override.set_shader_parameter(&"macio",.29)
			malha.material_override.set_shader_parameter(&"borda",.14)
	for n: Node in m.find_children("*", "AnimationPlayer", true, false):
		var ap := n as AnimationPlayer
		for nome: StringName in ap.get_animation_list():
			ap.get_animation(nome).loop_mode = Animation.LOOP_NONE if (OssosBussola.ual(esqueleto) and nome in [&"rolar",&"salto_duplo",&"transpor",&"sentar"]) or nome in [&"saltar", &"pousar", &"acordar", &"pegar", &"comer"] else Animation.LOOP_LINEAR


func _process(delta: float) -> void:
	if cara: return
	_falta -= delta
	if _falta < -0.16:
		_falta = randf_range(1.6, 5.0) if randf() > 0.15 else 0.12
	material.set_shader_parameter(&"piscar", clampf(1.3 - absf(_falta + 0.08) / 0.055, 0.0, 1.0) if _falta < 0.0 else 0.0)

## Apoio da bandeja no espaço das palmas depois da pose e do ajuste dos pés.
func levar_bandeja(objeto: Node3D) -> void:
	var e := OssosBussola.id(esqueleto,"maoE")
	var d := OssosBussola.id(esqueleto,"maoD")
	var pe := OssosBussola.palma(esqueleto,"E",.172,.0225)
	var pd := OssosBussola.palma(esqueleto,"D",.172,.0225)
	var seguir := func():
		var a := esqueleto.get_bone_global_pose(e)*pe
		var b := esqueleto.get_bone_global_pose(d)*pd
		objeto.global_position = esqueleto.to_global((a+b)*.5)
	seguir.call()
	esqueleto.skeleton_updated.connect(seguir)
	var soltar := func():
		if is_instance_valid(esqueleto) and esqueleto.skeleton_updated.is_connected(seguir):
			esqueleto.skeleton_updated.disconnect(seguir)
	objeto.tree_exiting.connect(soltar,CONNECT_ONE_SHOT)
