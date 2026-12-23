import bpy, sys, math, numpy as np
from mathutils import Vector
a = sys.argv[sys.argv.index("--") + 1:]; Z = np.load(a[0]); bpy.ops.wm.read_factory_settings(use_empty=True)
m = bpy.data.meshes.new("m"); m.from_pydata(Z["v"].tolist(), [], Z["f"].tolist()); m.uv_layers.new().data.foreach_set("uv", Z["uv"].astype("f").ravel()); m.polygons.foreach_set("use_smooth", [True] * len(m.polygons)); o = bpy.data.objects.new("o", m); s = bpy.context.scene; s.collection.objects.link(o)
t = bpy.data.materials.new("t"); t.use_nodes = True; n = t.node_tree.nodes.new("ShaderNodeTexImage"); n.image = bpy.data.images.load(a[1]); t.node_tree.nodes.active = n; m.materials.append(t)
s.render.engine = "BLENDER_WORKBENCH"; s.display.shading.light = "STUDIO"; s.display.shading.color_type = "TEXTURE"; s.view_settings.view_transform = "Standard"; s.render.resolution_x, s.render.resolution_y = 400, 600; H = Z["v"][:, 2].max()
cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); s.collection.objects.link(cam); s.camera = cam; cam.data.type = "ORTHO"; f = float(a[3]) if len(a) > 3 else .33
for i, (g, z, e) in enumerate([(0, .5, 1.08), (40, .5, 1.08), (90, .5, 1.08), (180, .5, 1.08), (0, 1 - f / 2, f * 1.6), (40, 1 - f / 2, f * 1.6), (90, 1 - f / 2, f * 1.6), (145, 1 - f / 2, f * 1.6)]):
    r = math.radians(g); cam.location = Vector((math.sin(r) * 5, -math.cos(r) * 5, z * H)); cam.rotation_euler = (math.pi / 2, 0, r); cam.data.ortho_scale = e * H; s.render.filepath = f"{a[2]}_{i}.png"; bpy.ops.render.render(write_still=True)
