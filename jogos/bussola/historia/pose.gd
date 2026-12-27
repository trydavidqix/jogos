class_name PoseAlvo
extends SkeletonModifier3D
## Pose por cima da animacao: aponta cada osso para uma direcao no espaco do personagem.
## +Z = frente, +Y = cima, +X = esquerda dele. Ordem: do tronco para as pontas.
const ORDEM: Array[StringName] = [&"coluna", &"peito", &"pescoco", &"bracoE", &"antebracoE", &"maoE", &"bracoD", &"antebracoD", &"maoD", &"coxaE", &"canelaE", &"peE", &"coxaD", &"canelaD", &"peD"]
const FILHO := {&"coluna": &"peito", &"peito": &"pescoco", &"pescoco": &"cabeca", &"bracoE": &"antebracoE", &"antebracoE": &"maoE", &"maoE": &"dedosE", &"bracoD": &"antebracoD", &"antebracoD": &"maoD", &"maoD": &"dedosD", &"coxaE": &"canelaE", &"canelaE": &"peE", &"peE": &"bicoE", &"coxaD": &"canelaD", &"canelaD": &"peD", &"peD": &"bicoD"}
var alvo := {}          ## osso -> Vector3
var objeto := ""
var disco: Node3D
var raio := .068
func segurar(peca: Node3D,tamanho: float) -> void:
	disco = peca
	raio = tamanho
	objeto = "medalhao"

var peso := 0.0         ## 0 = so a animacao
var cabeca := Vector3.ZERO  ## rotacao extra da cabeca, em radianos


func _process_modification_with_delta(_delta: float) -> void:
	var e := get_skeleton()
	if e == null or peso <= 0.0: return
	if OssosBussola.ual(e):
		for lado: String in ["E","D"]:
			var braco := "braco"+lado
			if not alvo.has(braco): continue
			var dir: Vector3 = alvo[braco].normalized()
			var sinal := 1. if lado=="E" else -1.
			var i := OssosBussola.id(e,"ombro"+lado)
			var g := e.get_bone_global_pose(i)
			var elevacao := smoothstep(-.7,1.,dir.y)
			var sobe := Basis(Vector3.BACK,sinal*.49*elevacao*peso)
			var avanca := Basis(Vector3.UP,-sinal*.21*maxf(0.,dir.z)*peso)
			g.basis = avanca*sobe*g.basis
			e.set_bone_global_pose(i,g)
	for osso: StringName in ORDEM:
		if not alvo.has(osso): continue
		var i := OssosBussola.id(e,osso); var f := OssosBussola.id(e,FILHO[osso])
		if i < 0 or f < 0: continue
		var g := e.get_bone_global_pose(i); var de := (e.get_bone_global_pose(f).origin - g.origin).normalized(); var para: Vector3 = alvo[osso].normalized()
		var eixo := de.cross(para)
		if eixo.length() < 0.0001: continue
		g.basis = Basis(eixo.normalized(), de.angle_to(para) * peso) * g.basis
		e.set_bone_global_pose(i, g)
	if OssosBussola.ual(e):
		for l: String in ["E","D"]:
			var sinal := 1. if l=="E" else -1.
			var ante := "antebraco"+l
			if alvo.has(ante):
				var i := OssosBussola.id(e,"mao"+l)
				var g := e.get_bone_global_pose(i)
				var direcao: Vector3 = alvo.get("mao"+l,alvo[ante]).normalized()
				var radial := Vector3.UP
				if absf(direcao.y)>.78:
					radial = Vector3.BACK if direcao.y<0. else Vector3.FORWARD
				# Apoiar o objeto com as mãos em concha.
				if direcao.z>.5 and direcao.y>.36: radial += Vector3.RIGHT*.63*sinal
				var x := direcao*sinal
				var z := radial.slide(x).normalized()
				var base := Basis(x,z.cross(x),z)*e.get_bone_global_rest(i).basis
				g.basis = g.basis.orthonormalized().slerp(base.orthonormalized(),peso)
				e.set_bone_global_pose(i,g)
			if alvo.has("canela"+l):
				var i := OssosBussola.id(e,"pe"+l)
				var g := e.get_bone_global_pose(i)
				var perna:Vector3 = alvo["canela"+l]
				var angulo := clampf(atan2(perna.z,-perna.y),0.,1.24) if perna.z>.45 else 0.
				var base := Basis(Vector3.RIGHT,-angulo)*e.get_bone_global_rest(i).basis
				g.basis = g.basis.orthonormalized().slerp(base.orthonormalized(),peso)
				e.set_bone_global_pose(i,g)
		if objeto=="lanterna" or objeto=="placa":
			var placa := objeto=="placa"
			var base := Basis(Vector3.UP,PI*.5)*Basis(Vector3.RIGHT,PI if placa else 0.)
			var f := minf(1.,peso*1.25)
			OssosBussola.orientar(e,"D",base,f)
			if placa:
				OssosBussola.fechar(e,"D",Vector3(36,52,16),[Vector3(20,-19,20),Vector3(17,7,30),Vector3(0,22,6)],f)
			else:
				OssosBussola.fechar(e,"D",Vector3(64,78,49),[Vector3(23,-12,28),Vector3(23,18,30),Vector3(6,22,12)],f)
		elif objeto=="medalhao" and is_instance_valid(disco) and disco.visible:
			var a := e.get_bone_global_pose(OssosBussola.id(e,"maoE")).origin
			var b := e.get_bone_global_pose(OssosBussola.id(e,"maoD")).origin
			var lateral := b.direction_to(a)
			var cima := Vector3.UP.slide(lateral).normalized()
			var normal := lateral.cross(cima)
			var centro := (a+b)*.5+normal*.065+cima*.006
			disco.global_transform = e.global_transform*Transform3D(Basis(lateral,cima,normal).scaled(Vector3.ONE*raio),centro)
			for l: String in ["E","D"]:
				var h := 1. if l=="E" else -1.
				var direcao := normal.rotated(cima,clampf((raio+.032-a.distance_to(b)*.5)/.064,-.6,.6)*h)
				OssosBussola.orientar(e,l,Basis(direcao*h,cima.cross(direcao)*h,cima))
				OssosBussola.fechar(e,l,Vector3(40,47,19),[Vector3(28,-18,32),Vector3(18,1,25),Vector3(5,16,5)])
	if cabeca != Vector3.ZERO:
		var c := OssosBussola.id(e,&"cabeca"); var h := e.get_bone_global_pose(c); h.basis = Basis.from_euler(cabeca * peso) * h.basis; e.set_bone_global_pose(c, h)
