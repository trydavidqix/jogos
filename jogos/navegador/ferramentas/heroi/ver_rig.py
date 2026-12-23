"""Poses de esforco para ver deformacoes. blender -b h2.blend --python ver_rig.py -- idade prefixo saida.png"""
import bpy, sys, math, numpy as np
from mathutils import Vector, Quaternion
from pathlib import Path
a = sys.argv[sys.argv.index("--") + 1:]; IDADE = int(a[0]); sc = bpy.context.scene; arm = bpy.data.objects["Heroi"]; corpo = bpy.data.objects["Corpo"]; H = corpo.dimensions.z
sc.render.engine = "BLENDER_WORKBENCH"; sh = sc.display.shading; sh.light = "STUDIO"; sh.color_type = "SINGLE"; sh.single_color = (.75, .62, .52); sc.view_settings.view_transform = "Standard"; sh.show_cavity = True; sc.render.resolution_x, sc.render.resolution_y = 320, 400; sc.render.film_transparent = False
cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 60
def ve(alvo, ang, d, cima=.1): r = math.radians(ang); cam.location = Vector(alvo) + Vector((math.sin(r) * d, -math.cos(r) * d, d * cima)); cam.rotation_euler = (Vector(alvo) - cam.location).to_track_quat("-Z", "Y").to_euler()
arm.animation_data_clear()
REP = {b.name: b.bone.matrix_local.to_3x3() for b in arm.pose.bones}; import json; G = json.loads(arm["rig"])
def poe(d, fecho=0):
    for b in arm.pose.bones: b.rotation_mode = "QUATERNION"; b.rotation_quaternion = (1, 0, 0, 0)
    for k, v in d.items(): q = Quaternion((0, 0, 1), math.radians(v[2])) @ Quaternion((0, 1, 0), math.radians(v[1])) @ Quaternion((1, 0, 0), math.radians(v[0])); m_ = REP[k]; arm.pose.bones[k].rotation_quaternion = (m_.inverted() @ q.to_matrix() @ m_).to_quaternion()
    for n, q in G["D"].items(): arm.pose.bones[n].rotation_quaternion = Quaternion(q)
    for n, q in G["E"].items(): arm.pose.bones[n].rotation_quaternion = Quaternion(G["S"][n]).slerp(Quaternion(q), fecho)
    bpy.context.view_layer.update()
pos = lambda n: arm.matrix_world @ arm.pose.bones[n].head
c = (0, 0, H * .5); agacha = dict(coxaE=(-80, 0, 0), pernaE=(110, 0, 0), coxaD=(-80, 0, 0), pernaD=(110, 0, 0)); cots = dict(antebracoE=(-100, 0, 0), bracoE=(0, 20, 0))
alto = dict(bracoE=(0, -140, 0), bracoD=(0, 140, 0), ombroE=(0, -15, 0), ombroD=(0, 15, 0)); tesoura = dict(coxaE=(-70, 0, 0), pernaE=(85, 0, 0), coxaD=(35, 0, 0), pernaD=(35, 0, 0)); d1 = 2.9 * H; torce = dict(tronco=(25, 0, 20), peito=(10, 0, 25), cabeca=(0, 0, 40))
L = [({}, 0, c, 25, d1), (alto, 0, c, 10, d1), (alto, 0, c, 190, d1), (dict(bracoE=(0, -95, 0), bracoD=(0, 95, 0)), 0, c, 10, d1), (dict(bracoE=(-100, 0, 0), bracoD=(-100, 0, 0)), 0, c, 50, d1), (cots, 1, c, 45, d1),
     (agacha, 0, c, 70, d1), (tesoura, 0, c, 75, d1), (tesoura, 0, c, 250, d1), (torce, 0, c, 20, d1), (dict(bracoE=(0, -95, 0)), 0, "bracoE", 5, 1.1 * H), (torce, 0, "peito", 20, 1.2 * H), (alto, 0, "peito", 30, 1.2 * H), (agacha, 0, "coxaE", 50, 1.2 * H), (tesoura, 0, "coxaD", 235, 1.2 * H), ({}, 0, "peito", 200, 1.2 * H), (dict(bracoE=(-100, 0, 0), bracoD=(-100, 0, 0)), 0, "peito", 200, 1.2 * H), (dict(antebracoE=(-115, 0, 0), bracoE=(0, -30, 0)), 1, "antebracoE", 70, 1.0 * H)]
ims = []; tmp = Path(a[2]).with_suffix(""); 
for i, (d, f, al, an, di) in enumerate(L):
    poe(d, f); ve(pos(al) if isinstance(al, str) else al, an, di); sc.render.filepath = f"{tmp}_{i}.png"; bpy.ops.render.render(write_still=True); q = bpy.data.images.load(f"{tmp}_{i}.png"); ims.append(np.array(q.pixels[:], "f4").reshape(400, 320, 4)); Path(f"{tmp}_{i}.png").unlink()
f = np.concatenate([np.concatenate(ims[r:r + 6], 1) for r in (12, 6, 0)], 0); o = bpy.data.images.new("f", f.shape[1], f.shape[0]); o.pixels.foreach_set(f.ravel()); o.filepath_raw = a[2]; o.file_format = "JPEG" if a[2].endswith("jpg") else "PNG"; o.save()
