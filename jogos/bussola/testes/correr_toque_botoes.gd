extends SceneTree
## Agir e Trocar aparecem quando a cena os le e somem quando nao.

var falhas := 0
var contas := 0


func ver(ok: bool, msg: String) -> void:
	contas += 1
	if not ok:
		falhas += 1
		print("FALHA botoes: ", msg)


func _initialize() -> void:
	call_deferred("_rodar")


func _rodar() -> void:
	var p: Node = load("res://historia/abertura.tscn").instantiate()
	root.add_child(p)
	await process_frame
	await process_frame
	var toque: Node = root.get_node("Celular").get_node("Toque")
	ver(toque.botao_visivel("PularCena"), "abertura mostra Pular")
	ver(not toque.botao_visivel("Agir"), "abertura nao mostra Agir")
	p.pulou = true
	var k := 0
	while p.em_cena and k < 400:
		await process_frame
		k += 1
	for i in 25:
		await process_frame
	ver(toque.botao_visivel("Pular") and toque.botao_visivel("Correr"), "no quarto: Pular e Correr")
	ver(not toque.botao_visivel("Agir"), "no quarto: Agir oculto")
	ver(not toque.botao_visivel("Trocar"), "no quarto: Trocar oculto")
	p.vila.mudar(false)
	for i in 20:
		await process_frame
	ver(not toque.botao_visivel("Agir"), "na vila: Agir oculto")
	print("TESTES toque_botoes %d, falhas %d" % [contas, falhas])
	quit(1 if falhas else 0)
