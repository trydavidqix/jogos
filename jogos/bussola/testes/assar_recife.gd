extends SceneTree
## Esculpe as pedras e os corais do recife e grava em mundo/recife/formas. Repetir so quando obra_recife.gd mudar.
const COMO := {
	"bordas": {aresta = 1.0, voltas = 5, lasca = .55, grao = .10, musgo = .8, bloco = .3},
	"arco": {aresta = .5, voltas = 4, lasca = .34, grao = .07, musgo = .8, bloco = .5},
	"pedras": {aresta = .42, voltas = 4, lasca = .30, grao = .07, musgo = .9, bloco = .55},
	"corais": {aresta = .24, voltas = 3, lasca = 0.0, grao = 0.0, musgo = 0.0},
}
func _initialize() -> void:
	await process_frame; var r: Node3D = load("res://mundo/recife/recife.gd").new(); r.set_meta(&"cru", true); root.add_child(r); await process_frame
	DirAccess.make_dir_recursive_absolute("res://mundo/recife/formas")
	for m: MeshInstance3D in r.find_children("*", "MeshInstance3D", true, false):
		var n := String(m.name).to_lower(); var tri := m.mesh.get_faces().size() / 3
		for k: String in COMO:
			if not n.contains(k.trim_suffix("s")): continue
			var t := Time.get_ticks_msec(); var e: ArrayMesh = load("res://mundo/recife/esculpe.gd").esculpe(m.mesh, COMO[k]); ResourceSaver.save(e, "res://mundo/recife/formas/%s.res" % n, ResourceSaver.FLAG_COMPRESS); print("ASSADA %s %d -> %d triangulos %d ms" % [n, tri, e.get_faces().size() / 3, Time.get_ticks_msec() - t]); break
		if not FileAccess.file_exists("res://mundo/recife/formas/%s.res" % n): print("fica ", n, " ", tri)
	quit()
