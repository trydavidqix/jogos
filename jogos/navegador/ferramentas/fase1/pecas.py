# Peças CC0 do Poly Haven → GLB leve da fase 1. Uso: blender -b --factory-startup --python pecas.py -- plantas|pedras|cartoes <pasta ph> <pasta saida>
import bpy, sys, math
from mathutils import Vector
qual, PH, SAIDA = sys.argv[sys.argv.index('--') + 1:]
# peça: {objeto: (nome novo, triângulos)}
PLANTAS = {
  'fern_02': {'fern_02_a': ('lingua1', 700), 'fern_02_c': ('lingua2', 1100)},
  'celandine_01': {'celandine_01_a_LOD0': ('ficaria1', 600), 'celandine_01_c_LOD0': ('ficaria2', 1100)},
  'shrub_sorrel_01': {'shrub_sorrel_01_a': ('trevo1', 353), 'shrub_sorrel_01_b': ('trevo2', 414), 'shrub_sorrel_01_c': ('trevo3', 284), 'shrub_sorrel_01_d': ('trevoflor', 700)},
  'weed_plant_02': {'weed_plant_02_a_LOD0': ('mato1', 800), 'weed_plant_02_c_LOD0': ('mato2', 600)},
  'dandelion_01': {'dandelion_01_c_LOD0': ('dente1', 700), 'dandelion_01_a_LOD0': ('dente2', 1600)},
  'grass_medium_01': {'grass_medium_01_mid_b_LOD0': ('relva1', 520), 'grass_medium_01_large_b_LOD0': ('relva2', 900)},
  'grass_medium_02': {'grass_medium_02_a': ('capim1', 420), 'grass_medium_02_b': ('capim2', 640), 'grass_medium_02_e': ('capim3', 800)},
  'flower_empodium': {'flower_empodium_a_LOD0': ('lirio1', 758), 'flower_empodium_b_LOD0': ('lirio2', 758), 'flower_empodium_d_LOD0': ('lirio3', 360)},
  'periwinkle_plant': {'periwinkle_plant_03_LOD0': ('vinca1', 1500), 'periwinkle_plant_05_LOD0': ('vinca2', 1000)},
  'nettle_plant': {'nettle_plant_tall_a_LOD0': ('urtiga1', 1500), 'nettle_plant_medium_a_LOD0': ('urtiga2', 1200)},
}
PEDRAS = {
  'rock_moss_set_01': {f'rock_moss_set_01_rock0{i}': (f'rocha{i}', 1500) for i in (1, 2, 4, 5, 6)},
  'rock_moss_set_02': {f'rock_moss_set_02_rock{i:02}': (f'laje{i}', 1100) for i in (7, 8, 10, 11, 13)},
  'dead_tree_trunk_02': {'dead_tree_trunk_02': ('tronco', 3200)},
  'tree_stump_01': {'tree_stump_01': ('toco', 2600)},
  'wooden_lantern_01': {'*': ('lanterna', 2600)},
  'wicker_basket_01': {'*': ('cesto', 2600)},
  'wicker_basket_02': {'wicker_basket_02_base': ('cestoAlto', 2400)},
  'wine_barrel_01': {'*': ('barril', 2600)},
  'planter_pot_clay': {'*': ('vaso', 900)},
}
tri = lambda o: sum(len(p.vertices) - 2 for p in o.data.polygons)

def importar(n):
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f'{PH}/{n}/{n}.gltf')
    return [o for o in bpy.data.objects if o not in antes and o.type == 'MESH']

def so(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o

def preparar(lista, lado, so_cor):
    for n, pecas in lista.items():
        novos = importar(n)
        if '*' in pecas:
            bpy.ops.object.select_all(action='DESELECT')
            for o in novos: o.select_set(True)
            bpy.context.view_layer.objects.active = novos[0]; bpy.ops.object.join(); novos = [novos[0]]; pecas = {novos[0].name: pecas['*']}
        for o in novos:
            if o.name not in pecas: bpy.data.objects.remove(o); continue
            nome, alvo = pecas[o.name]; so(o); o.parent = None
            bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
            t = tri(o)
            if t > alvo:
                m = o.modifiers.new('d', 'DECIMATE'); m.ratio = alvo / t; bpy.ops.object.modifier_apply(modifier='d')
            # base em z = 0, centrada
            v = [p.co for p in o.data.vertices]; z = min(p.z for p in v)
            cx, cy = (sum(getattr(p, e) for p in v) / len(v) for e in 'xy')
            if qual == 'plantas': # o pé da planta, não o centro da copa
                pe = [p for p in v if p.z < z + .12 * (max(q.z for q in v) - z)]; cx, cy = (sum(getattr(p, e) for p in pe) / len(pe) for e in 'xy')
            o.data.transform(__import__('mathutils').Matrix.Translation((-cx, -cy, -z))); o.location = (0, 0, 0)
            o.name = o.data.name = nome; print('PECA', nome, t, '->', tri(o), [round(d, 2) for d in o.dimensions])
    for m in bpy.data.materials:
        if not m.node_tree: continue
        p = next((x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'), None)
        if p and so_cor:
            for e in ('Metallic', 'Roughness', 'Normal'):
                for l in list(p.inputs[e].links): m.node_tree.links.remove(l)
            p.inputs['Metallic'].default_value = 0; p.inputs['Roughness'].default_value = .75
    for i in bpy.data.images:
        if i.size[0] > lado: i.scale(lado, lado)

def cartoes():
    """Ramos vistos de lado, só cor e recorte, para as copas das árvores."""
    S = bpy.context.scene; S.render.engine = 'BLENDER_EEVEE'; S.render.film_transparent = True; S.view_settings.view_transform = 'Standard'
    S.eevee.taa_render_samples = 32; S.render.resolution_x = S.render.resolution_y = 1024; S.render.image_settings.color_mode = 'RGBA'
    c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); S.collection.objects.link(co); S.camera = co; c.type = 'ORTHO'; c.clip_end = 300
    for n in ('shrub_04', 'shrub_01', 'fir_sapling'):
        novos = importar(n); so(novos[0]); 
        for o in novos:
            mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw; so(o); bpy.ops.object.transform_apply()
        if n != 'fir_sapling':
            bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.object.mode_set(mode='OBJECT')
            # separar por posição: cada pé tem um intervalo próprio em x
            o = novos[0]; xs = sorted((min(o.data.vertices[i].co.x for i in p.vertices), max(o.data.vertices[i].co.x for i in p.vertices)) for p in o.data.polygons)
            print('XS', len(xs), len(novos)); f, ini, fim = [], xs[0][0], xs[0][1]
            for a, b in xs[1:]:
                if a > fim + .002: f.append((ini, fim)); ini = a
                fim = max(fim, b)
            f.append((ini, fim)); print('FAIXAS', n, [(round(a, 2), round(b, 2)) for a, b in f])
            f.sort(key=lambda q: q[0] - q[1]); f = f[:3]
        else: f = [None] * 3
        for m in bpy.data.materials:
            if not m.node_tree: continue
            t = m.node_tree; p = next((x for x in t.nodes if x.type == 'BSDF_PRINCIPLED'), None)
            if not p or not p.inputs['Base Color'].links: continue
            cor = p.inputs['Base Color'].links[0].from_socket; alfa = p.inputs['Alpha'].links[0].from_socket if p.inputs['Alpha'].links else None
            e = t.nodes.new('ShaderNodeEmission'); t.links.new(cor, e.inputs[0]); s = e.outputs[0]
            if alfa:
                tr = t.nodes.new('ShaderNodeBsdfTransparent'); x = t.nodes.new('ShaderNodeMixShader'); t.links.new(alfa, x.inputs[0]); t.links.new(tr.outputs[0], x.inputs[1]); t.links.new(s, x.inputs[2]); s = x.outputs[0]
            t.links.new(s, next(x for x in t.nodes if x.type == 'OUTPUT_MATERIAL').inputs[0])
        for i in range(3):
            if i >= len(f): break
            for o in novos: o.hide_render = f[i] is None and o is not novos[min(i, len(novos) - 1)]
            o = novos[i] if f[i] is None else novos[0]
            P = [o.matrix_world @ v.co for v in o.data.vertices]
            if f[i]: P = [p for p in P if f[i][0] - 1e-4 <= p.x <= f[i][1] + 1e-4]
            a = Vector([min(p[k] for p in P) for k in range(3)]); b = Vector([max(p[k] for p in P) for k in range(3)]); m = (a + b) / 2
            lado = max(b.x - a.x, b.z - a.z) * 1.02; c.ortho_scale = lado
            co.location = (m.x, a.y - 5, a.z + lado / 2 - .01 * lado); co.rotation_euler = (math.pi / 2, 0, 0)
            S.render.filepath = f'{SAIDA}/{n}_{i}.png'; bpy.ops.render.render(write_still=True)
        for o in novos: bpy.data.objects.remove(o)

bpy.ops.wm.read_factory_settings(use_empty=True)
if qual == 'cartoes': cartoes()
else:
    preparar(PLANTAS if qual == 'plantas' else PEDRAS, 512 if qual == 'plantas' else 1024, qual == 'plantas')
    bpy.ops.export_scene.gltf(filepath=f'{SAIDA}/{qual}.glb', export_format='GLB', export_image_format='WEBP', export_image_quality=86, export_yup=True, export_animations=False)
