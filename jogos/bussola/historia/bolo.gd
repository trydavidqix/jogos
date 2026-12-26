extends "res://mundo/vila/oficina.gd"
## Bolinho de aniversario com sete velas, na mesma pintura da vila.
func montar(pai: Node3D) -> void:
	torno(O, [0, .2, .012, .2, .02, 0], "ffe6bf", 24)
	tubo(Y * .012, Y * .1, .15, "b9713a", 24); tubo(Y * .1, Y * .125, .154, "fff0d8", 24); tubo(Y * .125, Y * .19, .148, "b9713a", 24); tubo(Y * .19, Y * .215, .155, "fff0d8", 24)
	for i in 14: bola(Vector3(cos(i * TAU / 14) * .15, .185 - .012 * float(i % 2), sin(i * TAU / 14) * .15), Vector3(.024, .034, .018), "fff0d8", 6)
	for i in 7:
		var p := Vector3(cos(i * TAU / 7) * .09, .215, sin(i * TAU / 7) * .09)
		tubo(p, p + Y * .075, .009, ["25518c", "d8413a", "e7a545"][i % 3], 6); bola(p + Y * .098, Vector3(.012, .024, .012), "ffd84a", 6)
	for i in 6: bola(Vector3(cos(i * TAU / 6 + .4) * .045, .222, sin(i * TAU / 6 + .4) * .045), Vector3.ONE * .018, "6a2a5c", 6)
	juntar(pai, "Bolo")
	var luz := OmniLight3D.new(); luz.light_color = Color("ffb35c"); luz.light_energy = .8; luz.omni_range = 1.6; luz.position = Vector3(0, .42, 0); pai.add_child(luz)
