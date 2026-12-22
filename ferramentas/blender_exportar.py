"""Otimiza os modelos de arte_origem e exporta GLB para o Godot, com malha de colisao.
Uso: blender -b --factory-startup --python-exit-code 1 --python ferramentas/blender_exportar.py -- jogos/base3d [modelo ...]"""
import json, sys
from pathlib import Path
import bpy, bmesh

RAIZ = Path(__file__).resolve().parent.parent
args = sys.argv[sys.argv.index("--") + 1:]
JOGO = Path(args[0]).resolve()
orcamentos = json.loads((RAIZ / "ferramentas/assets.json").read_text(encoding="utf-8"))["modelos"]

def tris(o):
    o.data.calc_loop_triangles()
    return len(o.data.loop_triangles)

for nome, limite in orcamentos.items():
    if args[1:] and nome not in args[1:]:
        continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(RAIZ / "arte_origem" / nome / f"{nome}.gltf"))
    malhas = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    if not malhas:
        raise RuntimeError(f"{nome}: sem malhas")
    bpy.ops.object.select_all(action="DESELECT")
    for o in malhas:
        o.select_set(True)
    ob = bpy.context.view_layer.objects.active = malhas[0]
    bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
    if len(malhas) > 1:
        bpy.ops.object.join()
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    ob.name = ob.data.name = nome
    antes = tris(ob)
    if antes > limite:
        m = ob.modifiers.new("LOD0", "DECIMATE")
        m.ratio = limite / antes
        bpy.ops.object.modifier_apply(modifier=m.name)
    # origem no centro da base, para pousar no chao
    vs = [v.co for v in ob.data.vertices]
    mn = [min(v[i] for v in vs) for i in range(3)]
    mx = [max(v[i] for v in vs) for i in range(3)]
    for v in ob.data.vertices:
        v.co.x -= (mn[0] + mx[0]) / 2
        v.co.y -= (mn[1] + mx[1]) / 2
        v.co.z -= mn[2]
    # colisao convexa simples; o sufixo -convcolonly e reconhecido pelo Godot
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    r = bmesh.ops.convex_hull(bm, input=bm.verts)
    fora = [g for g in r["geom_interior"] + r["geom_unused"] if isinstance(g, bmesh.types.BMVert)]
    bmesh.ops.delete(bm, geom=fora, context="VERTS")
    col_me = bpy.data.meshes.new(f"{nome}_col")
    bm.to_mesh(col_me)
    bm.free()
    col = bpy.data.objects.new(f"{nome}-convcolonly", col_me)
    bpy.context.scene.collection.objects.link(col)
    tc = tris(col)
    if tc > 200:
        bpy.context.view_layer.objects.active = col
        m = col.modifiers.new("d", "DECIMATE")
        m.ratio = 200 / tc
        bpy.ops.object.modifier_apply(modifier=m.name)
    for o in list(bpy.context.scene.objects):
        if o not in (ob, col):
            bpy.data.objects.remove(o)
    destino = JOGO / "arte/modelos" / f"{nome.lower()}.glb"
    bpy.ops.export_scene.gltf(filepath=str(destino), export_format="GLB", export_yup=True,
                              export_apply=True, export_tangents=True, export_animations=False)
    dim = [round(b - a, 2) for a, b in zip(mn, mx)]
    print(f"EXPORT {nome}: {antes} -> {tris(ob)} tris, colisao {tris(col)}, {dim} m, {destino.stat().st_size/1e6:.1f} MB")
