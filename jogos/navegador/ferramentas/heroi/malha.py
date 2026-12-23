"""Blender: limpa a forma gerada, reduz e abre em UV. blender -b --python malha.py -- idade forma.glb saida.npz"""
import bpy, sys, numpy as np
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent)); from dados import IDADES, CABECA
a = sys.argv[sys.argv.index("--") + 1:]; I = IDADES[int(a[0])]
import bmesh
from mathutils import Matrix, Vector
def co(m): v = np.empty(len(m.vertices) * 3, "f"); m.vertices.foreach_get("co", v); return v.reshape(-1, 3)
def traz(f):
    """Le a forma e fica so com a peca maior."""
    antes = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f); o = next(o for o in set(bpy.data.objects) - antes if o.type == "MESH"); o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix()
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); vis, grupos = set(), []
    for v in b.verts:
        if v in vis: continue
        f, g = [v], []; vis.add(v)
        while f:
            u = f.pop(); g.append(u)
            for e in u.link_edges:
                w = e.other_vert(u)
                if w not in vis: vis.add(w); f.append(w)
        grupos.append(g)
    grupos.sort(key=len, reverse=True); print("PECAS", [len(g) for g in grupos[:5]]); bmesh.ops.delete(b, geom=[v for g in grupos[1:] for v in g], context="VERTS"); b.to_mesh(o.data); b.free(); return o
def corta(o, z, cima):
    b = bmesh.new(); b.from_mesh(o.data); r = bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=(0, 0, z), plane_no=(0, 0, 1), clear_outer=cima, clear_inner=not cima); bmesh.ops.holes_fill(b, edges=[e for e in b.edges if e.is_boundary], sides=0); b.to_mesh(o.data); b.free()
def fundo(v, x, z, r): k = np.hypot(v[:, 0] - x, v[:, 2] - z) < r; return (v[k, 1].min() + v[k, 1].max()) / 2
bpy.ops.wm.read_factory_settings(use_empty=True); o = traz(a[1])
if len(a) > 4:  # cabeca da referencia: mesma conta que funde.py faz nos desenhos
    K = CABECA[int(a[0])]; B = IDADES[2]; ck, cb = [list(map(float, q.split(","))) for q in a[5:7]]; h = traz(a[4]); vk, vb = co(o.data), co(h.data); lk, hk, lb, hb = vk.min(0), vk.max(0), vb.min(0), vb.max(0); ek, eb = (hk - lk)[2] / (ck[3] - ck[1]), (hb - lb)[2] / (cb[3] - cb[1]); fx, gx = (hk - lk)[0] / (ck[2] - ck[0]), (hb - lb)[0] / (cb[2] - cb[0])
    zk, zb = hk[2] - (K["queixo"] - ck[1]) * ek, hb[2] - (B["queixo"] - cb[1]) * eb; xk, xb = lk[0] + (K["xk"] - ck[0]) * fx, lb[0] + (K["xb"] - cb[0]) * gx; dk, db = fundo(vk, xk, zk - .02 * (hk - lk)[2], .02), fundo(vb, xb, zb - .02 * (hb - lb)[2], .02)
    corta(o, zk - 5 * ek, True); corta(h, zb - 13 * eb, False); S = [K["s"][0] * fx / gx, (K["s"][0] + K["s"][1]) / 2 * ek / eb, K["s"][1] * ek / eb]; print("CABECA", np.round(S, 3).tolist())
    h.data.transform(Matrix.Translation((xk, dk, zk)) @ Matrix.Diagonal((*S, 1)) @ Matrix.Translation((-xb, -db, -zb))); bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); h.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.join()
bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
v = co(o.data); lo, hi = v.min(0), v.max(0); s = I["alto"] / (hi[2] - lo[2]); v = (v - [(lo[0] + hi[0]) / 2, np.median(v[:, 1]), lo[2]]) * s; o.data.vertices.foreach_set("co", v.astype("f").ravel()); o.data.update()
def mod(t, **k):
    m = o.modifiers.new(t, t)
    for x, y in k.items(): setattr(m, x, y)
    bpy.ops.object.modifier_apply(modifier=m.name)
mod("REMESH", mode="VOXEL", voxel_size=I["alto"] / 440, use_smooth_shade=True)  # casca unica e fechada
b = bmesh.new(); b.from_mesh(o.data); vis = set(); gr = []
for v0 in b.verts:
    if v0 in vis: continue
    f, g = [v0], []; vis.add(v0)
    while f:
        u = f.pop(); g.append(u)
        for e in u.link_edges:
            w = e.other_vert(u)
            if w not in vis: vis.add(w); f.append(w)
    gr.append(g)
gr.sort(key=len, reverse=True); bmesh.ops.delete(b, geom=[q for g in gr[1:] for q in g], context="VERTS"); b.to_mesh(o.data); b.free()
mod("LAPLACIANSMOOTH", iterations=3, lambda_factor=0.35)
# as sobrancelhas e a boca sao desenhadas: tira o relevo delas (caixa do desenho -> modelo)
if len(a) > 3:
    x0, y0, x1, y1 = map(float, a[3].split(",")); v = co(o.data); lo, hi = v.min(0), v.max(0); X = lambda p: (p - x0) / (x1 - x0) * (hi[0] - lo[0]) + lo[0]; Zz = lambda p: (y1 - p) / (y1 - y0) * (hi[2] - lo[2]) + lo[2]; e = (hi[2] - lo[2]) / (y1 - y0); w = np.zeros(len(v)); n = np.empty(len(v) * 3, "f"); o.data.vertices.foreach_get("normal", n); fr = n.reshape(-1, 3)[:, 1] < -.05
    el = lambda c, rx, ry: np.clip(1.6 - 1.6 * (((v[:, 0] - X(c[0])) / (rx * e)) ** 2 + ((v[:, 2] - Zz(c[1])) / (ry * e)) ** 2), 0, 1)
    for c in I["sobr"]: w = np.maximum(w, el(c, I["oh"][0] * 1.45, I["oh"][1] * 1.12))
    if len(a) > 4:  # emenda do pescoco
        nq = Zz(I["queixo"] + 8); w0 = np.clip(1.5 - np.abs(v[:, 2] - nq) / (.013 * I["alto"]), 0, 1) * (np.abs(v[:, 0] - X(K["xk"])) < .15 * I["alto"]); print("emenda", int((w0 > .1).sum()))
    b = I["boca"]; w = np.maximum(w, el(b, b[2] * 1.5, b[2] * .62)); w *= fr & (v[:, 1] < np.median(v[fr & (w > .5), 1]) + .05)
    if len(a) > 4: w = np.maximum(w, w0)
    g = o.vertex_groups.new(name="liso")
    for q in np.unique(np.round(w[w > .02], 1)): g.add(np.nonzero(np.round(w, 1) == q)[0].tolist(), float(q), "REPLACE")
    m = o.modifiers.new("s", "SMOOTH"); m.factor = .6; m.iterations = 260; m.vertex_group = "liso"; bpy.ops.object.modifier_apply(modifier="s"); print("ALISADO", int((w > .02).sum()))
alta = co(o.data).copy(); na = np.empty(len(o.data.vertices) * 3, "f"); o.data.vertices.foreach_get("normal", na)
mod("DECIMATE", ratio=48000 / len(o.data.polygons)); o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.uv.smart_project(angle_limit=1.2, island_margin=0.002, area_weight=0.4)
# dobras sobre si proprias pintavam a manga com a cor do colete: separa-as em ilhas novas
for ang in (.7, .5, .3, .2):
    bpy.context.tool_settings.use_uv_select_sync = True; bpy.ops.mesh.select_all(action="DESELECT"); bpy.ops.uv.select_overlap(); q = bmesh.from_edit_mesh(o.data); k = sum(f.select for f in q.faces); print("SOBREPOSTAS", k)
    if not k: break
    bpy.ops.uv.smart_project(angle_limit=ang, island_margin=0.002)
    bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, margin=0.0015, margin_method="FRACTION", shape_method="CONCAVE")
bpy.ops.object.mode_set(mode="OBJECT")
m = o.data; f = np.empty(len(m.polygons) * 3, "i"); m.polygons.foreach_get("vertices", f); u = np.empty(len(m.loops) * 2, "f"); m.uv_layers.active.data.foreach_get("uv", u); n = np.empty(len(m.vertices) * 3, "f"); m.vertices.foreach_get("normal", n)
np.savez(a[2], v=co(m), f=f.reshape(-1, 3), uv=u.reshape(-1, 3, 2), n=n.reshape(-1, 3), alta=alta, na=na.reshape(-1, 3)); print("MALHA", len(m.vertices), len(m.polygons))
