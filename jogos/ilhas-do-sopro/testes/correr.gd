extends SceneTree
## Um robo joga a aventura toda com os mesmos comandos do toque, sem teletransporte.
## godot --headless --fixed-fps 60 --path . --script res://testes/correr.gd

var mundo: Node3D
var h: CharacterBody3D
var jogo: Node
var falhas := 0
var total := 0
var falas: Array[String] = []
var quedas := 0


func _initialize() -> void:
	_correr()


func ok(cond: bool, nome: String) -> void:
	total += 1
	if not cond:
		falhas += 1
	print(("  ok  " if cond else "FALHOU: ") + nome + ("" if cond else "  heroi em %s" % h.global_position))


func passo(n := 1) -> void:
	for i in n:
		await physics_frame


func eixo_para(p: Vector3) -> Vector2:
	var d := p - h.global_position
	return Vector2(d.x, d.z).normalized()


func plano(p: Vector3) -> float:
	return Vector2(p.x - h.global_position.x, p.z - h.global_position.z).length()


func ir(p: Vector3, perto := 0.7, limite := 25.0) -> bool:
	var preso := 0
	var antes := h.global_position
	for i in int(limite * 60):
		if plano(p) < perto:
			h.toque_eixo = Vector2.ZERO
			h.toque_salto = false
			h.toque_girar = false
			return true
		h.toque_eixo = eixo_para(p)
		h.toque_girar = false
		for r in mundo.get_children():
			if String(r.name).begins_with("Resmungo") and r.visible and r.global_position.distance_to(h.global_position) < 1.9:
				h.toque_girar = i % 4 < 2
		if i % 20 == 0:
			preso = preso + 1 if antes.distance_to(h.global_position) < 0.4 else 0
			antes = h.global_position
		h.toque_salto = preso > 0 and i % 20 < 14
		await passo()
	h.toque_eixo = Vector2.ZERO
	return false


## Corre para p, salta quando chega a "borda" metros do destino e plana se puder.
func saltar(p: Vector3, distancia: float, planar := false) -> bool:
	for i in 360:
		if h.is_on_floor() and plano(p) < 1.6:
			break
		h.toque_eixo = eixo_para(p) if plano(p) > 0.4 else Vector2.ZERO
		if h.is_on_floor():
			h.toque_salto = plano(p) < distancia
		elif not planar:
			h.toque_salto = h.velocity.y > 0.0
		await passo()
	h.toque_eixo = Vector2.ZERO
	h.toque_salto = false
	await passo(3)
	return plano(p) < 2.2 and h.is_on_floor()


func girar() -> void:
	h.toque_girar = true
	await passo(4)
	h.toque_girar = false
	await passo(40)


func jangada(perto: Vector3) -> Node3D:
	var melhor: Node3D
	for j in mundo.get_children():
		if String(j.name).begins_with("Jangada") and (melhor == null or j.global_position.distance_to(perto) < melhor.global_position.distance_to(perto)):
			melhor = j
	return melhor


func _correr() -> void:
	jogo = root.get_node("Jogo")
	jogo.gravar_ativo = false
	jogo.reiniciar()
	jogo.fala.connect(func(_n: String, t: String) -> void: falas.append(t))
	mundo = load("res://cenas/mundo.scn").instantiate()
	root.add_child(mundo)
	h = mundo.get_node("Heroi")
	await passo(40)
	ok(h.is_on_floor() and h.global_position.y > 2.5, "nasce em chao firme")

	await ir(Vector3(3.2, 3, 106))
	await passo(5)
	ok(falas.any(func(t: String) -> bool: return "faróis" in t), "Dona Brisa conta a historia")
	h.ir_para(Vector3(0, 0.5, 158))
	h._seguro = Vector3(0, 3.1, 114)
	await passo(90)
	ok(h.global_position.distance_to(Vector3(0, 3.1, 114)) < 1.5, "cair na agua devolve ao chao seguro")

	for p: Vector3 in [Vector3(0, 0, 106), Vector3(16, 0, 74), Vector3(-6, 0, 44), Vector3(0, 0, 14)]:
		ok(await ir(p, 1.2), "caminho sul ate (%d, %d)" % [p.x, p.z])
	ok(jogo.sementes.size() >= 6, "apanhou sementes no caminho (%d)" % jogo.sementes.size())
	await ir(Vector3(4.6, 0, 9.5))
	await girar()
	ok(not jogo.final_feito and falas.any(func(t: String) -> bool: return "Faltam" in t), "Grande Farol pede os outros tres")

	# Baia dos Ecos
	for p: Vector3 in [Vector3(-5, 0, 13), Vector3(-32, 0, 24), Vector3(-62, 0, 14), Vector3(-69.5, 0, 14)]:
		ok(await ir(p, 1.0), "caminho oeste ate (%d, %d)" % [p.x, p.z])
	ok(await saltar(Vector3(-75.5, 0, 14), 5.0), "salta para a 1a jangada")
	var j := jangada(Vector3(-82, 9.9, 14))
	for i in 600:
		if j.global_position.x > -80.8:
			break
		await passo()
	ok(await saltar(j.global_position, 4.6), "salta para a jangada que anda")
	for i in 600:
		if j.global_position.x < -86.0:
			break
		await passo()
	ok(await saltar(Vector3(-90.6, 0, 14), 4.5), "salta para a jangada da flor")
	h.toque_eixo = eixo_para(Vector3(-92, 0, 14))
	await passo(15)
	h.toque_eixo = Vector2.ZERO
	await passo(160)
	ok(h.global_position.x < -102.0 and h.global_position.y > 10.0, "a flor lanca ate a outra margem")
	j = jangada(Vector3(-109, 10.5, 14))
	for i in 600:
		if j.global_position.y < 10.7:
			break
		await passo()
	ok(await saltar(j.global_position, 4.4), "salta para o elevador")
	for i in 600:
		if j.global_position.y > 11.2:
			break
		await passo()
	ok(await saltar(Vector3(-113.8, 0, 14), 4.6), "salta para a ultima jangada")
	ok(await saltar(Vector3(-120.5, 0, 14), 6.4), "chega a ilha do farol")
	await ir(Vector3(-126.5, 0, 12.5), 0.6)
	await girar()
	ok(jogo.farois.has("baia"), "acende o farol da baia")
	ok(mundo.guia().distance_to(Vector3(-125, 9, 20.5)) < 0.1, "Lumi mostra a flor de regresso")
	await ir(Vector3(-125, 0, 20.5), 0.5, 6)
	await passo(280)
	ok(h.global_position.x > -70 and h.global_position.y > 8, "voa de regresso")

	# Terraco dos Sinos
	for p: Vector3 in [Vector3(-62, 0, 14), Vector3(-32, 0, 24), Vector3(0, 0, 12), Vector3(42, 0, 14), Vector3(82, 0, -5)]:
		ok(await ir(p, 1.2, 30), "caminho leste ate (%d, %d)" % [p.x, p.z])
	await passo(200)
	h.ir_para(Vector3(83.8, 15.05, -14.35))
	await passo(10)
	await girar()
	var pz := mundo.get_node("Puzzle")
	ok(pz._passo + pz._erros == 1, "um giro entre dois sinos toca so um")
	for i: int in [1, 0, 2, 1, 3]:
		await ir(mundo.get_node("Sinos").get_child(i).global_position + Vector3(0, 0, 1.4), 0.35)
		await girar()
	ok(jogo.cata_vento, "melodia certa da o cata-vento (depois de um erro)")
	await ir(Vector3(93.5, 0, -14.6), 0.6)
	await girar()
	ok(jogo.farois.has("terraco"), "acende o farol do terraco")

	# Agulhas, a planar
	for p: Vector3 in [Vector3(80, 0, -7), Vector3(42, 0, 14), Vector3(3, 0, 12), Vector3(10, 0, -36), Vector3(0, 0, -78), Vector3(-1, 0, -85)]:
		ok(await ir(p, 1.2, 30), "caminho norte ate (%d, %d)" % [p.x, p.z])
	for a: Array in [[Vector3(-6, 0, -102), 15.0], [Vector3(9, 0, -117), 19.5], [Vector3(-4, 0, -131), 17.0], [Vector3(2.5, 0, -142), 10.0]]:
		ok(await saltar(a[0], a[1], true), "plana ate (%d, %d)" % [a[0].x, a[0].z])
	await ir(Vector3(4, 0, -145.6), 0.7)
	await girar()
	ok(jogo.farois.has("agulhas"), "acende o farol das agulhas")
	await ir(Vector3(9.5, 0, -143), 0.5, 6)
	await passo(300)
	ok(h.global_position.z > -86 and h.global_position.y > 13, "voa de regresso ao penhasco")

	for p: Vector3 in [Vector3(0, 0, -78), Vector3(10, 0, -36), Vector3(5, 0, 8)]:
		ok(await ir(p, 1.2, 30), "volta ao centro (%d, %d)" % [p.x, p.z])
	await girar()
	ok(jogo.final_feito, "acende o Grande Farol e acaba a aventura")

	# Parede: planar contra uma encosta ingreme nao pode dar altura
	h.ir_para(Vector3(-6, 10, -95.6))
	await passo(12)  # deixa passar a tolerancia de salto
	var topo := 0.0
	h.toque_eixo = Vector2(0, -1)
	h.toque_salto = true
	for i in 90:
		await passo()
		topo = maxf(topo, h.global_position.y)
	h.toque_eixo = Vector2.ZERO
	h.toque_salto = false
	ok(topo < 10.2, "planar contra a parede nao sobe (%.1f m)" % topo)

	# Combate e vida
	var r: Node3D = mundo.get_node("Resmungo")
	jogo.curar(4)
	h.ir_para(r.global_position + Vector3(0.6, 0.2, 0))
	await passo(20)
	ok(jogo.vida < 4, "Resmungo tira uma folha")
	h.ir_para(r.global_position + Vector3(1.2, 0.2, 0))
	await girar()
	ok(not r.visible, "giro desfaz o Resmungo")
	# Toque: os botoes do ecra chegam ao heroi
	var hud := mundo.get_node("Hud")
	for b: String in ["salto", "girar"]:
		var e := InputEventScreenTouch.new()
		e.index = 1
		e.position = hud._botao(b)
		e.pressed = true
		hud._input(e)
		ok(h.get("toque_" + b), "botao de toque: " + b)
		e.pressed = false
		hud._input(e)
	hud.dedos = {0: "andar", 1: "salto"}
	h.toque_eixo = Vector2.ONE
	hud.notification(Node.NOTIFICATION_APPLICATION_PAUSED)
	ok(hud.dedos.is_empty() and h.toque_eixo == Vector2.ZERO, "sair da app solta os dedos")
	h.ir_para(Vector3(0, 12.1, 14))
	await passo(90)  # os toques acima ainda provocam um salto
	ok(h.is_on_floor(), "parado antes do toque curto")
	h.toque_salto = true
	h.toque_salto = false
	await passo(3)
	ok(h.velocity.y > 1.0, "toque mais curto que um quadro salta")
	var apanhadas := "%d/%d" % [jogo.sementes.size(), mundo.get_node("Sementes").total()]
	await _reabrir()
	print("TESTES: %d, falhas: %d, sementes %s" % [total, falhas, apanhadas])
	quit(1 if falhas else 0)


## Fecha e reabre a app em cada fase da aventura, com ficheiro de teste.
func _reabrir() -> void:
	mundo.free()
	jogo.caminho = "user://teste_robo.json"
	for fase: Array in [[[], false, false], [[], true, false], [["baia"], false, false], [["baia"], true, false], [["terraco"], true, false],
			[["baia", "terraco"], true, false], [["baia", "terraco", "agulhas"], true, false], [["baia", "terraco", "agulhas"], true, true]]:
		jogo.gravar_ativo = true
		jogo.reiniciar()
		for id: String in fase[0]:
			jogo.acender(id)
		if fase[1]:
			jogo.dar_cata_vento()
		jogo.final_feito = fase[2]
		jogo.apanhar(3)
		jogo.definir_ponto(Vector3(86, 15.2, -8))
		jogo.notification(Node.NOTIFICATION_APPLICATION_PAUSED)
		jogo.gravar_ativo = false
		jogo.reiniciar()
		jogo.gravar_ativo = true
		mundo = load("res://cenas/mundo.scn").instantiate()
		root.add_child(mundo)
		h = mundo.get_node("Heroi")
		await passo(20)
		var certo: bool = jogo.farois.size() == fase[0].size() and jogo.cata_vento == fase[1] and jogo.final_feito == fase[2] and jogo.sementes.has(3)
		for f: Node in [mundo.get_node("FarolBaia"), mundo.get_node("FarolTerraco"), mundo.get_node("FarolAgulhas")]:
			certo = certo and f.aceso == (f.id in fase[0])
		certo = certo and mundo.get_node("FarolGrande").aceso == fase[2] and (mundo.get_node("FarolTerraco").trancado == "") == fase[1]
		ok(certo and h.is_on_floor() and h.global_position.distance_to(Vector3(86, 15, -8)) < 1.0, "reabre em %s" % [fase])
		jogo.gravar_ativo = false
		mundo.free()
	DirAccess.remove_absolute("user://teste_robo.json")
