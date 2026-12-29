extends SceneTree
## Ilha do farol de ponta a ponta, a pe e com teclas de verdade.
var falhas := 0
var contas := 0
var p: Node
var n: Node3D
var pasta := ""
var para_na_fala := false


func ver(certo: bool, texto: String) -> void:
	contas += 1
	if not certo: falhas += 1; print("FALHA ", texto)


func quadros(k: int) -> void:
	for q in k: await physics_frame


func espera(fim: Callable, texto: String, limite := 2400) -> bool:
	var k := 0
	while not fim.call() and k < limite: await physics_frame; k += 1
	ver(k < limite, "%s (%.1f s)" % [texto, k / 60.0]); await quadros(4); return k < limite


func toca(acao: StringName, k := 4) -> void:
	Input.action_press(acao); await quadros(k); Input.action_release(acao); await quadros(4)


func foto(nome: String) -> void:
	if pasta == "" or DisplayServer.get_name() == "headless": return
	await RenderingServer.frame_post_draw; root.get_texture().get_image().save_jpg("%s/%s.jpg" % [pasta, nome], .92)


## Anda em linha reta ate ao ponto; salta quando pedido ou quando fica preso
func vai(para: Vector3, texto: String, perto := .5, salta := false, limite := 1800) -> bool:
	var costas := 0; var k := 0; var preso := 0; var saltos := 0; var ate := 0; var desvio := 0.0; var antes: Vector3 = n._quem().global_position
	while k < limite and not (para_na_fala and n._falando):
		var q: Vector3 = n._quem().global_position; var d := Vector2(para.x - q.x, para.z - q.z)
		if d.length() < perto and absf(q.y - para.y) < .9 and n._quem().is_on_floor(): break
		p.vila.camera._guinada = atan2(-d.x, -d.y) + (desvio if k < ate else 0.0); p.vila.camera._tempo_sem_mexer = 0.0
		if d.length() > perto * .5: Input.action_press(&"mover_frente")
		else: Input.action_release(&"mover_frente")
		preso = preso + 1 if q.distance_to(antes) < .012 else 0; antes = q
		if preso == 14: ate = k + 40 + 12 * saltos; desvio = 1.2 if desvio <= 0.0 else -1.2
		if (salta and k == 6) or preso > 14: Input.action_press(&"saltar"); preso = 0; saltos += 1
		elif k % 24 == 23: Input.action_release(&"saltar")
		await physics_frame; k += 1
		if k > 30 and d.length() > 1.2 and preso == 0:
			var c: Node3D = n._corpo(n._quem()); if c.global_basis.z.dot(Vector3(d.x, 0, d.y).normalized()) > .7: costas += 1
	if costas > 20: ver(false, "%s: andou de costas %d quadros" % [texto, costas])
	Input.action_release(&"mover_frente"); Input.action_release(&"saltar"); await quadros(6)
	ver(k < limite, "%s: ficou em %s, falta chegar a %s" % [texto, n._quem().global_position, para])
	if saltos > 2: print("nota: %s pediu %d saltos" % [texto, saltos])
	return k < limite


func _initialize() -> void:
	for a: String in OS.get_cmdline_user_args(): if "/" in a: pasta = a
	p = load("res://historia/abertura.tscn").instantiate(); root.add_child(p); await process_frame; p.pulou = true
	while p.em_cena: await process_frame
	await quadros(20); p.relogio.hora(p.porto, 2.0, 0.0); if p.vila.dentro: p.vila.mudar(false)
	var m: Node3D = load("res://historia/mar.gd").new(); m.historia = p; p.add_child(m); await quadros(2); m.comecar(); await quadros(20)
	m.barco.position = Vector3(-36, 0, 385); await quadros(20)
	n = load("res://historia/farol.gd").new(); n.historia = p; n.mar = m; p.add_child(n); await quadros(2)
	var visto := [0, 0, 0, 0]; n.achou_marca.connect(func() -> void: visto[0] += 1); n.entrou_farol.connect(func() -> void: visto[1] += 1); n.achou_medalhao.connect(func() -> void: visto[2] += 1); n.dormiram.connect(func() -> void: visto[3] += 1)
	n.comecar(); await quadros(170); await foto("01-navio"); await espera(func() -> bool: return n.modo == "navio" and not n._falando, "chega a ilha")
	await quadros(70); await foto("02-doca"); var v: Node3D = p.vila
	await vai(n._ilha(Vector3(5.5, 1.2, 9.2)), "fim do atracadouro"); await vai(n._ilha(Vector3(1.0, 1.0, 10.0)), "passagem para a praia"); await foto("03-praia")
	var sobe: Vector3 = n._marca(n.navio, "subir"); await vai(Vector3(sobe.x, sobe.y + .6, sobe.z + .5), "pe da escada de corda", .7)
	var i := 0
	for volta_n in 4:
		for c: String in ["manchas", "arca", "brasao"]:
			if n.vistas.has(c): continue
			var alvo: Vector3 = n._marca(n.navio, c)
			if c == "arca": alvo += Vector3(-1.1, -.4, -.2)
			if c == "brasao":
				await vai(Vector3(sobe.x, sobe.y + .6, sobe.z + .8), "desce do navio", .8); alvo = Vector3(alvo.x + .2, n._ilha(Vector3(0, 1.0, 0)).y, alvo.z + 1.4)
			else: await vai(Vector3(sobe.x, sobe.y + .6, sobe.z + .6), "pe da escada", .8)
			await vai(alvo, "ate " + c, .8 if c == "brasao" else 1.0); var veio: String = n.pista(); ver(veio != "", "convite junto a " + c); await foto("04-junto-" + c)
			await toca(&"agir"); await quadros(80); await foto("05-" + veio)
			if veio == "arca": await quadros(200); await foto("06-marca")
			if n.vistas.size() == 3: await quadros(330); await foto("08-rasto")
			await espera(func() -> bool: return not n._falando, "conversa " + veio)
	ver(visto[0] == 1, "achou a marca uma vez"); ver(not (n.navio.find_child("Armas", true, false) as Node3D).visible, "armas guardadas")
	ver(n.modo == "rasto", "rasto a vista"); await vai(Vector3(sobe.x, sobe.y + .6, sobe.z + .8), "sai do navio", .9)
	await vai(Vector3(sobe.x, sobe.y + .6, sobe.z + 2.0), "contorna a quina do casco", .5)
	await vai(n._ilha(Vector3(1.0, 1.0, 10.0)), "volta pela praia"); var alt := ["09-caminho", "10-subida"]
	for q: Vector3 in n.Obra.CAMINHO_PONTOS.slice(0, 7): await vai(n._ilha(q), "caminho %s" % q, .7); i += 1; if i in [3, 6]: await foto(alt[i / 3 - 1])
	await vai(n._marca(n.ilha, "porta") + Vector3(0, -.6, -.9), "porta do farol", .8); ver(n.pista() == "porta", "convite da porta"); await foto("11-porta"); await toca(&"agir")
	await espera(func() -> bool: return n.modo == "torre" and not n._falando, "entra"); ver(visto[1] == 1, "entrou uma vez"); await quadros(30); await foto("12-dentro")
	var t: Node3D = n.torre; await vai(n._marca(t, "olhar_cima") + Vector3(0, -1.5, 0), "meio da sala", .8); await toca(&"agir"); await quadros(130); await foto("13-cima"); await quadros(180); await foto("14-brilho"); await espera(func() -> bool: return n.modo == "sobe" and not n._falando, "viu o brilho")
	await toca(&"trocar"); await espera(func() -> bool: return n.dupla.atual() == &"mico" and not n.dupla._voando, "vira mico"); await quadros(10)
	var degraus: Array = n.degraus(); ver(degraus.size() > 8, "degraus %d" % degraus.size()); var bem := true
	for d: Vector3 in degraus: bem = bem and await vai(d, "degrau %.1f" % (d.y - t.position.y), .45, false, 420); if not bem: break
	await foto("15-escada")
	for nome: String in ["viga1", "corda", "viga2", "viga3", "viga4", "pouso"]: if bem: bem = await vai(t.global_position + Vector3(1.45, 7.0, -.3) if nome == "corda" else (n._marca(t, nome) if nome != "viga2" else t.global_position + Vector3(1.45, 9.0, -1.75)), nome, .5, nome != "corda", 700); await foto("16-" + nome)
	if bem:
		# cair devolve ao ultimo apoio
		var onde: Vector3 = n.apoio; v.mico.global_position = t.global_position + Vector3(0, 5, 1.5); await quadros(10); await espera(func() -> bool: return not n._falando, "devolve"); ver(v.mico.global_position.distance_to(onde) < .6, "volta ao apoio")
	else: n._poe(v.mico, n._marca(t, "pouso") + Vector3.UP * .1); await quadros(20)
	ver(n.pista() == "nicho", "convite do nicho"); await toca(&"agir"); await quadros(100); await foto("17-nicho"); await quadros(280); await foto("18-medalhao"); await quadros(260); await foto("19-perto"); await espera(func() -> bool: return n.modo == "sai" and not n._falando, "guarda o medalhao"); ver(visto[2] == 1, "achou uma vez")
	ver(n.dupla.atual() == &"menino", "volta ao menino"); await vai(n._marca(t, "saida") + Vector3(0, .1, -.9), "porta por dentro", .8); await toca(&"agir"); await espera(func() -> bool: return n.modo == "barco" and not n._falando, "sai"); await quadros(30); await foto("20-fora")
	var volta: Array = n.Obra.CAMINHO_PONTOS.slice(0, 7); volta.reverse()
	for q: Vector3 in volta: await vai(n._ilha(q), "desce %s" % q, .8)
	await vai(n._ilha(Vector3(5.5, 1.2, 12.6)), "barco do vovo", .8); ver(n.pista() == "dormir", "convite de dormir"); await toca(&"agir"); await quadros(330); await foto("21-dormem"); await quadros(310); await foto("21b-fecham"); await quadros(340); await foto("22-ceu"); await espera(func() -> bool: return visto[3] == 1, "adormecem")
	print("TESTES ILHA %d, falhas %d" % [contas, falhas]); quit(1 if falhas else 0)
