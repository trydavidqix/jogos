extends SceneTree
## --headless --fixed-fps 60 --script res://testes/correr_vila.gd
var feitos := 0
var falhas := 0
var vila
var acoes := [&"mover_direita",&"mover_esquerda",&"mover_tras",&"mover_frente"]

func ver(ok:bool, caso:String) -> void:
	feitos+=1
	if not ok:
		falhas+=1
		printerr("FALHOU ",caso)

func _initialize() -> void:
	await process_frame
	var terminou:Variant=await roteiro()
	ver(terminou==true,"roteiro incompleto")
	print("TESTES VILA %d, falhas %d" % [feitos,falhas])
	quit(1 if falhas>0 else 0)

func solo(p:Vector3, de:float) -> Dictionary:
	var q:=PhysicsRayQueryParameters3D.create(p+Vector3.UP*de,p+Vector3.DOWN*20,1)
	q.exclude=[vila.menino.get_rid(),vila.mico.get_rid()]
	return vila.get_world_3d().direct_space_state.intersect_ray(q)

func roteiro() -> bool:
	vila=load("res://mundo/vila/vila.tscn").instantiate()
	root.add_child(vila)
	for k in 12: await physics_frame
	for n in ["nasce_menino","forja","taverna","pier","barco","porta_casa","porta_quarto"]:
		var m:=vila.get_node_or_null(n) as Marker3D
		ver(m!=null,n)
		if m==null: return false
		var chao:=solo(m.position,.3)
		ver(not chao.is_empty() and absf(chao.position.y-m.position.y)<.06,n+" no piso "+str(chao.get("position")))
	var rng:=RandomNumberGenerator.new()
	rng.seed=417
	var quedas:Array[CharacterBody3D]=[]
	for i in 200:
		var x:=rng.randf_range(-32,33)
		var z:=rng.randf_range(-29,24)
		var p:=Vector3(x,vila.altura(x,z),z)
		var hit:=solo(p,8.0)
		ver(not hit.is_empty() and hit.position.y>=p.y-1.0,"base %d %s" % [i,p])
		var corpo:=CharacterBody3D.new()
		corpo.collision_layer=0
		corpo.collision_mask=1
		corpo.add_child(vila.JOGO._capsula(.24,1.2))
		corpo.position=p+Vector3.UP*9
		root.add_child(corpo)
		quedas.append(corpo)
	for k in 130:
		for corpo in quedas:
			if not corpo.is_on_floor():
				corpo.velocity=Vector3.DOWN*10
				corpo.move_and_slide()
		await physics_frame
	for c in quedas:
		var q:=c.position
		ver(c.is_on_floor() and q.y>vila.relevo(q.x,q.z)-.61,"queda %s" % q)
		c.queue_free()
	for p in [Vector2(10.55,3.8),"forja",Vector2(10.55,3.42),Vector2(0,3.42),"taverna",Vector2(0,3.3),Vector2(-2.87,2.4),Vector2(-2.76,-1.13),Vector2(-2.8,3.3),Vector2(-10,3.3),"pier",Vector2(-10,11),"barco",Vector2(-10,10),Vector2(-10,2.6),Vector2(-7,2.6),Vector2(-7,-11.55),Vector2(-10.45,-11.55),"porta_casa","entrar","janela","sair",Vector2(-10.45,-11.3),Vector2(-7,-11.3),Vector2(-7,1),Vector2(-7,3),Vector2(2,3),Vector2(2,8.52),Vector2(2,3)]:
		if not await andar(p): return false
	return true

func andar(destino:Variant) -> bool:
	var p:Vector2
	var transicao:=false
	if destino is Vector2: p=destino
	elif destino=="entrar":
		p=Vector2(-10.45,-15.0)
		transicao=true
	elif destino=="sair":
		p=Vector2(-12,-21.2)
		transicao=true
	elif destino=="janela": p=Vector2(-12,-13.7)
	else:
		var a:Vector3=vila.get_node(destino).position
		p=Vector2(a.x,a.z)
	var chegou:=false
	for k in 640:
		var pos:Vector3=vila.menino.position
		var d:=p-Vector2(pos.x,pos.z)
		if (not transicao and d.length()<.16) or (transicao and vila.dentro==(destino=="entrar")):
			chegou=true
			break
		var cam:=root.get_camera_3d()
		var z:=cam.global_basis.z
		var frente:=Vector2(z.x,z.z).normalized()
		var v:=d.normalized()
		var x:=v.dot(Vector2(frente.y,-frente.x))
		var y:=v.dot(frente)
		var forcas:=[x,-x,y,-y]
		for i in 4:
			if forcas[i]>.001: Input.action_press(acoes[i],forcas[i])
			else: Input.action_release(acoes[i])
		await physics_frame
	for acao in acoes: Input.action_release(acao)
	for k in 12: await physics_frame
	ver(chegou,"%s perto de %s" % [destino,vila.menino.position])
	if chegou: print(destino," ",vila.menino.position)
	return chegou
