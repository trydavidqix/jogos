"""Prova de que o Blender trabalha na nuvem: parede esculpida, telhado curvo, GLB e foto em Cycles.
uso: blender -b --factory-startup --python casa_teste.py -- pasta"""
import bpy, math, os, sys, time
from mathutils import noise, Vector
P = sys.argv[sys.argv.index("--") + 1]; os.makedirs(P, exist_ok=True); t0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(nome, cor):
    m = bpy.data.materials.new(nome); m.diffuse_color = (*cor, 1); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"); b.inputs["Base Color"].default_value = (*cor, 1); b.inputs["Roughness"].default_value = .9; return m

def bloco(nome, onde, tam, cor, voxel=.05, amassa=.05, base=0.):
    bpy.ops.mesh.primitive_cube_add(size=1, location=onde); o = bpy.context.object; o.name = nome; o.scale = tam; bpy.ops.object.transform_apply(location=False, rotation=False)
    b = o.modifiers.new("b", "BEVEL"); b.width = min(tam) * .22; b.segments = 3; r = o.modifiers.new("r", "REMESH"); r.mode = "VOXEL"; r.voxel_size = voxel
    for m in ("b", "r"): bpy.ops.object.modifier_apply(modifier=m)
    for v in o.data.vertices:
        w = Vector(onde) + v.co; v.co += v.normal * noise.noise(w * 1.3) * amassa; k = 1 + base * max(0, .5 - v.co.z / tam[2]) ** 2; v.co.x *= k; v.co.y *= k
    bpy.ops.object.shade_smooth(); d = o.modifiers.new("d", "DECIMATE"); d.ratio = .25; bpy.ops.object.modifier_apply(modifier="d"); o.data.materials.append(cor); return o

cal, barro, pau, pedra = mat("cal", (.80, .66, .42)), mat("barro", (.55, .16, .06)), mat("pau", (.20, .08, .04)), mat("pedra", (.38, .33, .28))
bloco("parede", (0, 0, 1.4), (6, 4.6, 2.8), cal, .07, .07, .25)
for s in (-1, 1):
    for i in range(15):
        x = (i - 7) * .48
        for k in range(8):
            t = (k + .5) / 8; y = s * 3.1 * (1 - t); z = 2.2 + 2.6 * (.3 * t + .7 * t ** 1.55) + .25 * abs(x / 3.6) ** 2.2
            bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=.25, depth=.52, location=(x, y, z)); o = bpy.context.object
            inc = math.atan2(2.6 * (.3 + 1.085 * t ** .55), 3.1); o.rotation_euler = (s * (math.pi / 2 - inc), 0, 0); o.data.materials.append(barro); bpy.ops.object.shade_smooth_by_angle()
bloco("porta", (-1, -2.42, 1.0), (1.2, .22, 2.0), pau, .04, .03); bloco("verga", (-1, -2.45, 2.15), (1.9, .4, .3), pau, .04, .04)
for i in range(9): bloco(f"pedra{i}", (-3 + i * .75, -2.5, .2), (.7, .4, .5), pedra, .05, .06)
for o in bpy.data.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=f"{P}/casa.glb", export_apply=True)
print("NUVEM objetos", len(bpy.data.objects), "triangulos", sum(len(p.vertices) - 2 for o in bpy.data.objects for p in o.data.polygons), "forma s", round(time.time() - t0, 1), "nucleos", os.cpu_count())
bpy.ops.mesh.primitive_plane_add(size=60); bpy.context.object.data.materials.append(mat("chao", (.18, .28, .06)))
s = bpy.data.objects.new("sol", bpy.data.lights.new("sol", "SUN")); s.data.energy = 4; s.data.angle = .02; s.rotation_euler = (.8, .1, -.7); bpy.context.collection.objects.link(s)
c = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); c.location = (6, -11, 3.6); c.rotation_euler = (Vector((0, 0, 1.9)) - c.location).to_track_quat("-Z", "Y").to_euler(); bpy.context.collection.objects.link(c)
sc = bpy.context.scene; sc.camera = c; w = bpy.data.worlds.new("w"); sc.world = w; w.color = (.45, .62, .8); w.use_nodes = True
b = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND"); b.inputs[0].default_value = (.45, .62, .8, 1)
sc.render.engine = "CYCLES"; sc.cycles.samples = 48; sc.cycles.use_denoising = False; sc.render.resolution_x, sc.render.resolution_y = 1280, 720; sc.view_settings.view_transform = "Standard"
sc.render.filepath = os.path.abspath(f"{P}/casa.png"); t1 = time.time(); bpy.ops.render.render(write_still=True); print("NUVEM foto s", round(time.time() - t1, 1))
