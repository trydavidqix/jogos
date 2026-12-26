extends "palco.gd"
## A mesma pesca, a bordo do barco do avo: so o menino pesca e o mico olha.
## +Z continua a ser a agua. `origem` fica atras do menino, ao nivel do conves.
var banco := .35  ## altura do banco do mico acima do conves


func ligar(dono: Node3D, jogador: Jogador, lugar: Marker3D) -> void:
	origem = lugar.global_position; vila = jogador.get_parent(); com_avo = false
	elenco = [jogador, jogador, vila.mico]
	if camera: return
	lugar_cesto = Vector3(.42, .01, 2.42); descanso = Vector3(.95, .74, 2.35)
	_ninguem = Gesto.new(); dono.tree_exiting.connect(_ninguem.free)
	camera = Camera3D.new(); dono.add_child(camera); camera.near = .035; camera.fov = 46
	cesto = origem + lugar_cesto
	var o := Oficina.new(); o.cesto(cesto, .2, .27); o.juntar(dono, "Sambura")
	captura.name = "NoCesto"; captura.visible = false; dono.add_child(captura)
	var m := Gesto.new(); m.active = false; elenco[0].corpo.esqueleto.add_child(m); poses.append(m)
	var v := Vara.new(); dono.add_child(v); v.montar(false); v.visible = false; varas.append(v)
	dono.add_child(cardume); cardume.montar(); cardume.visible = false; peixe = cardume.peixe


func chao_mico() -> float: return origem.y + banco


func iniciar() -> void:
	tempo = 0.0; pronto = false; vigor = 0.0
	for i: int in [0, 2]:
		var b: CharacterBody3D = elenco[i]
		b.set_physics_process(false); b.velocity = Vector3.ZERO; b.velocidade_plana = 0.0
		b.global_transform = Transform3D(Basis.IDENTITY, origem + ALVOS[i] + (Vector3.UP * banco if i == 2 else Vector3.ZERO)); b.reset_physics_interpolation()
		b.angulo_frente = PI; b.corpo.rotation = Vector3(0, PI, 0)
	elenco[0].estado = Jogador.Estado.PARADO; elenco[2].estado = Companheiro.Estado.SENTADO


## A bordo ninguem anda: abre logo o plano
func chegar(_dt: float) -> bool:
	olhar = origem + Vector3(-.1, .75, 4.0); camera.global_position = origem + Vector3(-4.4, 2.1, 4.6); camera.look_at(olhar); camera.current = true; camera.reset_physics_interpolation()
	cronometro = 0.0; poses[0].influence = 0.0; poses[0].active = true; cardume.visible = true
	return true


func _enquadrar(dt: float, l: Lance) -> void:
	var olho := Vector3(-4.9, 1.9, 4.7); var alvo := Vector3(-.2, .45, 5.1 + l.carga * .7); var zoom := 47.0
	if l.fase == &"lanca": olho = Vector3(-5.6, 2.2, 4.6); alvo = Vector3(-.2, .9, 5.2); zoom = 54.0
	elif l.fase in [&"pronto", &"carrega"]: olho = Vector3(-4.1, 1.75, 4.9); alvo = Vector3(-.2, .95, 3.9); zoom = 50.0
	elif l.fase == &"salto": olho = Vector3(-3.0, 1.35, 5.4); alvo = Vector3(-.24, 1.0, 3.5)
	elif l.fase in [&"mostra", &"cesto"]: olho = Vector3(-.75, 1.25, 5.3); alvo = Vector3(-.16, .85, 2.75); zoom = 40.0
	var k := 1.0 - exp(-dt * 5.8)
	camera.global_position = camera.global_position.lerp(origem + olho, k); olhar = olhar.lerp(origem + alvo, k); camera.look_at(olhar); camera.fov = lerpf(camera.fov, zoom, k)


func encerrar() -> void:
	for b in [elenco[0], elenco[2]]: b.angulo_frente = b.corpo.rotation.y
	if pronto: elenco[2].global_position.y = chao_mico()
	poses[0].active = false; varas[0].visible = false; peixe.visible = false; cardume.visible = false; captura.visible = false
