# Prepara as casas das ilhas: tira o chão do modelo, roda a frente para -z do jogo, põe em metros e junta por material.
#   blender -b --python prepara.py -- <pasta de saída> forte valdora ...
# Origem: _downloads/modelos/cenarios (fora do Git). Autores em CREDITOS.md.
import bpy, sys, math, glob, mathutils
V, M = mathutils.Vector, mathutils.Matrix
RAIZ = 'E:/Jogos/_downloads/modelos/cenarios/'
# fora: malhas que saem; giro em graus à volta de z; base: z do modelo que fica em y = 0; corta: apaga o que está acima deste z
CASAS = {
  'forte': dict(de='055', fora=['pPlane128'], giro=0, escala=1.08, base=2.32),
  'valdora': dict(de='casa-neko', fora=[], giro=180, escala=.0235, base=-1),
  'floresta': dict(de='051', fora=['Circle.007'], giro=180, escala=7.2, base=.06),
  'forja': dict(de='loja', fora=['Plane001'], giro=0, escala=3.7, base=-170.80),
  'geada': dict(de='045', fora=['FogTop', 'pPlane7'], giro=-90, escala=4.7, base=1.80),
  'celeste': dict(de='033', fora=[], giro=180, escala=.092, base=38),
  'ecos': dict(de='casa-egipcia', fora=[], giro=180, escala=.041, base=9, corta=208),
}
a = sys.argv[sys.argv.index('--') + 1:]
for nome in a[1:]:
    c = CASAS[nome]; bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=glob.glob(RAIZ + c['de'] + '*/**/*.glb', recursive=True)[0])
    grupos = {}
    for o in [o for o in bpy.data.objects if o.type == 'MESH']:
        if any(o.name.startswith(f) for f in c['fora']): continue
        me = o.data.copy(); me.transform(o.matrix_world)
        if o.matrix_world.determinant() < 0: me.flip_normals()
        n = bpy.data.objects.new('p', me); bpy.context.scene.collection.objects.link(n)
        grupos.setdefault(me.materials[0].name if me.materials and me.materials[0] else '-', []).append(n)
    novos = [n for g in grupos.values() for n in g]
    for o in [o for o in bpy.data.objects if o not in novos]: bpy.data.objects.remove(o)
    lo, hi = [1e9] * 3, [-1e9] * 3
    for o in novos:
        for v in o.data.vertices:
            for i in range(3): lo[i] = min(lo[i], v.co[i]); hi[i] = max(hi[i], v.co[i])
    meio = V(((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, c['base']))
    T = M.Translation((2.5, -2.5, 0)) @ M.Rotation(math.radians(c['giro']), 4, 'Z') @ M.Scale(c['escala'], 4) @ M.Translation(-meio)
    tris = 0
    for mat, g in grupos.items():
        for o in g:
            for u in list(o.data.uv_layers)[1:]: o.data.uv_layers.remove(u)
            if o.data.uv_layers: o.data.uv_layers[0].name = 'UVMap'
            for q in list(o.data.color_attributes): o.data.color_attributes.remove(q)
        bpy.ops.object.select_all(action='DESELECT')
        for o in g: o.select_set(True)
        bpy.context.view_layer.objects.active = g[0]
        if len(g) > 1: bpy.ops.object.join()
        o = g[0]; o.name = o.data.name = nome + '-' + mat
        if 'corta' in c:
            import bmesh
            b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.z > c['corta']], context='VERTS'); b.to_mesh(o.data); b.free()
        o.data.transform(T); tris += sum(len(p.vertices) - 2 for p in o.data.polygons)
    for i in bpy.data.images:
        if i.size[0] > 1024 or i.size[1] > 1024: k = 1024 / max(i.size); i.scale(max(1, int(i.size[0] * k)), max(1, int(i.size[1] * k)))
    bpy.ops.export_scene.gltf(filepath=a[0] + '/' + nome + '.glb', export_format='GLB', export_image_format='WEBP', export_image_quality=80, export_animations=False, export_yup=True)
    print('FEITO', nome, 'tris', tris, 'materiais', len(grupos), 'lado', [round((hi[i] - lo[i]) * c['escala'], 1) for i in range(3)])
