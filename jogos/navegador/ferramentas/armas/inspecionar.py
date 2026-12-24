"""Inspeciona todos os modelos baixados em _downloads/armas/ para planejar o pipeline."""
import os
import bpy
from mathutils import Vector

RAIZ = r"E:\Jogos\_agentes\antigravity\_downloads\armas"
ALVOS = ("068", "069", "070", "071", "072", "073", "074", "075", "095", "096", "098", "100", "101")

itens = sorted(os.listdir(RAIZ))
print("CONTEUDO _downloads/armas:", itens)

for nome in itens:
    p = os.path.join(RAIZ, nome)
    if not os.path.isdir(p):
        continue
    if not any(nome.startswith(a) for a in ALVOS):
        continue
    arqs = os.listdir(p)
    glbs = [a for a in arqs if a.lower().endswith((".glb", ".gltf"))]
    print(f"\n=== {nome} | arqs={arqs} ===")
    for g in glbs:
        fp = os.path.join(p, g)
        tam = os.path.getsize(fp) / (1024 * 1024)
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=fp)
        bpy.context.view_layer.update()
        meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
        tris = 0
        mn = Vector((1e9, 1e9, 1e9))
        mx = Vector((-1e9, -1e9, -1e9))
        for o in meshes:
            me = o.data
            me.calc_loop_triangles()
            tris += len(me.loop_triangles)
            for c in o.bound_box:
                w = o.matrix_world @ Vector(c)
                mn.x = min(mn.x, w.x); mn.y = min(mn.y, w.y); mn.z = min(mn.z, w.z)
                mx.x = max(mx.x, w.x); mx.y = max(mx.y, w.y); mx.z = max(mx.z, w.z)
        dim = mx - mn if meshes else Vector((0, 0, 0))
        imgs = [(im.name, tuple(im.size)) for im in bpy.data.images if im.size[0] > 0]
        mats = [m.name for m in bpy.data.materials]
        print(f"  {g}: {tam:.2f} MB | meshes={len(meshes)} | tris={tris} | dim=({dim.x:.3f}, {dim.y:.3f}, {dim.z:.3f}) | min=({mn.x:.2f},{mn.y:.2f},{mn.z:.2f}) max=({mx.x:.2f},{mx.y:.2f},{mx.z:.2f})")
        print(f"  objs={[ (o.name, len(o.data.loop_triangles)) for o in meshes[:15] ]}")
        print(f"  mats={mats[:10]} | imgs={imgs[:10]}")
