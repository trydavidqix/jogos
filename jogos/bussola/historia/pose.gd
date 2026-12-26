class_name PoseAlvo
extends SkeletonModifier3D
## Pose por cima da animacao: aponta cada osso para uma direcao no espaco do personagem.
## +Z = frente, +Y = cima, +X = esquerda dele. Ordem: do tronco para as pontas.
const ORDEM: Array[StringName] = [&"coluna", &"peito", &"pescoco", &"bracoE", &"antebracoE", &"maoE", &"bracoD", &"antebracoD", &"maoD", &"coxaE", &"canelaE", &"peE", &"coxaD", &"canelaD", &"peD"]
const FILHO := {&"coluna": &"peito", &"peito": &"pescoco", &"pescoco": &"cabeca", &"bracoE": &"antebracoE", &"antebracoE": &"maoE", &"maoE": &"dedosE", &"bracoD": &"antebracoD", &"antebracoD": &"maoD", &"maoD": &"dedosD", &"coxaE": &"canelaE", &"canelaE": &"peE", &"peE": &"bicoE", &"coxaD": &"canelaD", &"canelaD": &"peD", &"peD": &"bicoD"}
var alvo := {}          ## osso -> Vector3
var peso := 0.0         ## 0 = so a animacao
var cabeca := Vector3.ZERO  ## rotacao extra da cabeca, em radianos


func _process_modification_with_delta(_delta: float) -> void:
	var e := get_skeleton()
	if e == null or peso <= 0.0: return
	for osso: StringName in ORDEM:
		if not alvo.has(osso): continue
		var i := e.find_bone(osso); var f := e.find_bone(FILHO[osso])
		if i < 0 or f < 0: continue
		var g := e.get_bone_global_pose(i); var de := (e.get_bone_global_pose(f).origin - g.origin).normalized(); var para: Vector3 = alvo[osso].normalized()
		var eixo := de.cross(para)
		if eixo.length() < 0.0001: continue
		g.basis = Basis(eixo.normalized(), de.angle_to(para) * peso) * g.basis
		e.set_bone_global_pose(i, g)
	if cabeca != Vector3.ZERO:
		var c := e.find_bone(&"cabeca"); var h := e.get_bone_global_pose(c); h.basis = Basis.from_euler(cabeca * peso) * h.basis; e.set_bone_global_pose(c, h)
