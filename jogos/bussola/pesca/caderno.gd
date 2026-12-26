extends RefCounted
const Lance := preload("lance.gd")
var arquivo := "user://pesca.cfg"
var total := 0
var recordes := {}

func ler() -> void:
	total = 0
	recordes.clear()
	var dados := ConfigFile.new()
	if dados.load(arquivo) != OK: return
	for i in Lance.TIPOS.size():
		var id: StringName = Lance.TIPOS[i]
		var cm: Variant = dados.get_value("maiores", id, 0.0)
		if typeof(cm) in [TYPE_FLOAT, TYPE_INT] and cm >= Lance.DADOS[i][0] and cm <= Lance.DADOS[i][1]:
			recordes[id] = float(cm)
	var n: Variant = dados.get_value("pesca","total",0)
	total = maxi(recordes.size(), n if typeof(n) == TYPE_INT and n < 100000000 else 0)

func guardar(id: StringName, cm: float) -> bool:
	total += 1
	recordes[id] = maxf(cm, recordes.get(id, 0.0))
	var dados := ConfigFile.new()
	dados.set_value("pesca", "total", total)
	for peixe in recordes: dados.set_value("maiores", peixe, recordes[peixe])
	return dados.save(arquivo) == OK
