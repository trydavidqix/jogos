"""Pecas comuns as roupas da idade 2 (circo.py, explorador.py): malha com pesos, tubos, calca, bota e exportacao. Corre dentro do Blender, com h2.blend aberto."""
import bpy, json, math, os, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
ARTE = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/heroi/roupas")); A = np.array; sc = bpy.context.scene; arm = bpy.data.objects["Heroi"]; CX = .003
J = lambda n, t=False: A(arm.data.bones[n].tail_local if t else arm.data.bones[n].head_local, "f8")
suave = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, "f8") - a) / (b - a), 0, 1)); uni = lambda q: q / np.maximum(np.linalg.norm(q, axis=-1, keepdims=True), 1e-9)
gau = lambda x, c, s: np.exp(-((x - c) / s) ** 2)
def curva(tab, t):
    """Catmull-Rom por linhas de `tab`; a 1a coluna e o parametro."""
    tab = A(tab, "f8"); x = tab[:, 0]; y = tab[:, 1:]; m = np.gradient(y, x, axis=0); i = np.clip(np.searchsorted(x, t) - 1, 0, len(x) - 2); h = (x[i + 1] - x[i]); u = ((t - x[i]) / h)[:, None]; h = h[:, None]
    return (2 * u ** 3 - 3 * u ** 2 + 1) * y[i] + (u ** 3 - 2 * u ** 2 + u) * h * m[i] + (-2 * u ** 3 + 3 * u ** 2) * y[i + 1] + (u ** 3 - u ** 2) * h * m[i + 1]
def grelha(m, n, volta=True): return [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m - 1) for j in range(n if volta else n - 1)]
TUDO = []
def peca(nome, mat, v, f, w, uv=None, fora=None):
    """w: {osso: pesos}. `fora`: pontos do meio, para virar as faces para fora."""
    v = np.asarray(v, "f8"); f = [tuple(int(i) for i in q) for q in f]
    if fora is not None:
        c = A([v[list(q)].mean(0) for q in f]); m = A([fora[list(q)].mean(0) for q in f]); no = A([np.cross(v[q[1]] - v[q[0]], v[q[2]] - v[q[0]]) + (np.cross(v[q[2]] - v[q[0]], v[q[3]] - v[q[0]]) if len(q) > 3 else 0) for q in f])
        if ((c - m) * no).sum() < 0: f = [q[::-1] for q in f]
    me = bpy.data.meshes.new(nome); me.from_pydata(v.tolist(), [], f); me.materials.append(bpy.data.materials.get(mat) or bpy.data.materials.new(mat)); me.polygons.foreach_set("use_smooth", [True] * len(f)); lay = me.uv_layers.new(name="UVMap")
    if uv is not None: uv = np.asarray(uv); lp = np.zeros(len(me.loops), int); me.loops.foreach_get("vertex_index", lp); lay.data.foreach_set("uv", uv[lp].astype("f").ravel())
    o = bpy.data.objects.new(nome, me); sc.collection.objects.link(o); T = sum(np.broadcast_to(np.asarray(q, "f8"), len(v)) for q in w.values())
    for n, q in w.items():
        q = np.broadcast_to(np.asarray(q, "f8"), len(v)) / T; g = o.vertex_groups.new(name=n)
        for i in np.nonzero(q > .002)[0]: g.add([int(i)], float(q[i]), "REPLACE")
    o.modifiers.new("esq", "ARMATURE").object = arm; o.parent = arm; TUDO.append(o); return o
def tubo(P, R, n=8, nor=None, achata=1.):
    P = np.asarray(P, "f8"); R = np.broadcast_to(np.asarray(R, "f8"), len(P)); t = uni(np.gradient(P, axis=0)); a = np.arange(n) * 2 * np.pi / n
    if nor is None: y = np.zeros_like(P); y[0] = uni(np.cross(t[0], [.3, .2, 1.0])); [y.__setitem__(i, uni(y[i - 1] - t[i] * (y[i - 1] @ t[i]))) for i in range(1, len(P))]; z = np.cross(t, y)
    else: z = uni(nor - t * (nor * t).sum(1)[:, None]); y = np.cross(t, z)
    return (P[:, None] + R[:, None, None] * (np.cos(a)[None, :, None] * y[:, None] + achata * np.sin(a)[None, :, None] * z[:, None])).reshape(-1, 3), grelha(len(P), n), np.repeat(P, n, 0)
def junta(l):
    v, f, m, k = [], [], [], 0
    for a, b, c in l: v.append(a); m.append(c); f += [tuple(i + k for i in q) for q in b]; k += len(a)
    return np.concatenate(v), f, np.concatenate(m)
# ---- pesos do tronco: dependem so da altura
def tronco(z):
    u1, u2 = suave(z, .47, .60), suave(z, .56, .69); return {"anca": 1 - u1, "tronco": u1 - np.minimum(u1, u2), "peito": np.minimum(u1, u2)}
def trocos(P, passo):
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = np.arange(0, s[-1] + passo * .5, passo); return np.stack([np.interp(t, s, P[:, k]) for k in range(3)], 1), t
def cos_calca():
    N = 40; th = np.arange(N) * 2 * np.pi / N; zs = [.520, .515, .50, .47, .44, .415, .398, .388, .384]; a = [.096, .100, .103, .106, .106, .100, .082, .050, .004]; b = [.082, .086, .088, .090, .088, .080, .062, .036, .004]; v = np.concatenate([np.c_[CX + p * np.sin(th), -.006 - q * np.cos(th), np.full(N, z)] for z, p, q in zip(zs, a, b)])
    peca("Cos", "calca", v, grelha(len(zs), N), {"anca": suave(-v[:, 2], -.53, -.46) + .001, "tronco": 1 - suave(-v[:, 2], -.53, -.46)}, np.c_[np.tile(th / 6.2832 * .6, len(zs)), np.repeat(zs, N)], np.tile([CX, -.006, .46], (len(v), 1)))
def perna(l, sg, boca=.0640, vinco=1.):
    N = 40; th = np.arange(N) * 2 * np.pi / N
    H, Kn, T_ = J("coxa" + l), J("perna" + l), J("pe" + l); d1, d2 = uni(Kn - H), uni(T_ - Kn); lh = np.linalg.norm(Kn - H); q = .03; E, s = trocos(A([H + d1 * x for x in np.linspace(0, lh - q, 12)] + [(1 - t) ** 2 * (Kn - d1 * q) + 2 * t * (1 - t) * Kn + t * t * (Kn + d2 * q) for t in np.linspace(.1, .9, 8)] + [Kn + d2 * x for x in np.linspace(q, np.linalg.norm(T_ - Kn) + .028, 16)]), .007); L = s[-1]
    T = uni(np.gradient(E, axis=0)); u = uni(A([0, -1.0, 0]) - T * T[:, 1:2] * -1); w_ = np.cross(T, u); rs = np.interp(s, [0, lh * .5, lh, lh + .07, L], [.064, .060, .0535, .0545, boca]); lin, mm, ss = [], [], []
    for ph in np.radians([75, 55, 35, 17]): c = E[0] - T[0] * .064 * math.sin(ph); lin.append(c + .064 * math.cos(ph) * (np.outer(np.cos(th), u[0]) + np.outer(np.sin(th), w_[0]))); mm.append(np.tile(E[0], (N, 1))); ss.append(np.zeros(N))
    for i in range(len(E)):
        x = s[i]; rug = .0030 * gau(x, lh, .036) * np.sin((x - lh) * 300 + 1.2 * np.sin(th + 1)) + .0034 * gau(x, L - .040, .030) * np.sin((x - L) * 330 + 1.5 * np.sin(th * 1 + sg)) + .002 * np.sin(2 * th + x * 20)
        lin.append(E[i] + (rs[i] + rug * vinco)[:, None] * (np.outer(np.cos(th), u[i]) + np.outer(np.sin(th), w_[i]))); mm.append(np.tile(E[i], (N, 1))); ss.append(np.full(N, x))
    for a_, r_ in ((.0015, boca - .0005), (.0012, boca - .0025), (-.006, boca - .0040), (-.03, boca - .0090)): lin.append(E[-1] + T[-1] * a_ + r_ * (np.outer(np.cos(th), u[-1]) + np.outer(np.sin(th), w_[-1]))); mm.append(None); ss.append(np.full(N, L))
    v, ss = np.concatenate(lin), np.concatenate(ss); fs = grelha(len(lin), N); m0 = 8 * N; no = np.cross(v[fs[m0][1]] - v[fs[m0][0]], v[fs[m0][2]] - v[fs[m0][0]]); fs = fs if no @ (v[fs[m0][0]] - mm[8][0]) > 0 else [q[::-1] for q in fs]; w2 = suave(ss, lh - .038, lh + .038)
    peca("Perna_" + l, "calca", v, fs, {"coxa" + l: 1 - w2, "perna" + l: w2}, np.c_[np.tile(th / 6.2832 * .36, len(lin)), ss])
def bota(l, sg):
    fo = J("pe" + l); alv = J("ponta" + l); gi = -sg * math.radians(6); ce = A([alv[0] - sg * .006, 0, 0]); ca, sa = math.cos(gi), math.sin(gi); mundo = lambda p: np.c_[ce[0] + p[:, 0] * ca - (p[:, 1] + .03) * sa, -.03 + p[:, 0] * sa + (p[:, 1] + .03) * ca, p[:, 2]]
    M = 56; t = np.arange(M) * 2 * np.pi / M
    def contorno(toe, heel, w, z, sola=0.):
        c = np.cos(t); y = (toe + heel) / 2 - (heel - toe) / 2 * np.sign(c) * np.abs(c) ** .92; k = (heel - y) / (heel - toe); lar = np.interp(k, [0, .12, .35, .68, .86, 1], [.86, .90, .84, 1.04, 1.0, .9]); x = np.sign(np.sin(t)) * np.abs(np.sin(t)) ** .80 * w * lar + sg * -.004 * suave(k, .6, 1); return np.c_[x, y, np.full(M, z)]
    PB = [(0, .016, -.1500, .0720, .0500), (.10, .024, -.1530, .0745, .0535), (.20, .034, -.1525, .0750, .0545), (.30, .045, -.1460, .0740, .0535), (.40, .056, -.1320, .0725, .0510), (.50, .065, -.1100, .0715, .0480), (.60, .074, -.0820, .0700, .0455), (.70, .083, -.0520, .0650, .0415), (.80, .098, -.0310, .0580, .0375), (.92, .120, -.0240, .0520, .0350), (1.0, .132, -.0220, .0500, .0350)]
    tb = np.linspace(0, 1, 34); K = curva(PB, tb); lin = [contorno(q[1], q[2], q[3], q[0]) for q in K] + [contorno(-.0215, .0490, .0340, .1350), contorno(-.0200, .0475, .0325, .1355), contorno(-.0190, .0465, .0315, .1330), contorno(-.0190, .0465, .0315, .110)]
    v = mundo(np.concatenate(lin)); pesos = lambda p: (lambda r: {"pe" + l: 1 - r, "ponta" + l: r})(suave(-p[:, 1], .044, .082) * suave(-p[:, 2], -.085, -.05)); fs = grelha(len(lin), M); mei = mundo(np.concatenate([np.c_[np.zeros(M), np.clip(q[:, 1], -.10, .03), np.full(M, .05)] for q in lin])); no = np.cross(v[fs[10 * M][1]] - v[fs[10 * M][0]], v[fs[10 * M][2]] - v[fs[10 * M][0]]); fs = fs if no @ (v[fs[10 * M][0]] - mei[fs[10 * M][0]]) > 0 else [q[::-1] for q in fs]
    peca("Bota_" + l, "couro", v, fs, pesos(v), np.c_[np.tile(t / 6.2832 * .5, len(lin)), np.repeat(np.linspace(0, .18, len(lin)), M)]); bv = BVHTree.FromPolygons(v.tolist(), fs)
    # sola com vira e salto
    PS = [(-.1470, .0700, .0480, .0010), (-.1510, .0745, .0520, .0), (-.1550, .0780, .0560, .0025), (-.1565, .0792, .0572, .0065), (-.1565, .0792, .0572, .0135), (-.1555, .0785, .0562, .0170), (-.1520, .0755, .0530, .0185), (-.1440, .0690, .0470, .0185)]; lin = [contorno(*q) for q in PS]; v = mundo(np.concatenate(lin)); f2 = grelha(len(PS), M); f2 += [tuple(range(M))[::-1]]; c0 = v.mean(0); no = np.cross(v[f2[3 * M][1]] - v[f2[3 * M][0]], v[f2[3 * M][2]] - v[f2[3 * M][0]]); f2 = f2 if no @ (v[f2[3 * M][0]] - c0) > 0 else [q[::-1] for q in f2]; peca("Sola_" + l, "sola", v, f2, pesos(v), np.c_[np.tile(t / 6.2832 * .5, len(PS)), np.repeat(np.linspace(0, .04, len(PS)), M)])
    pega = lambda x, y, d=(0, -.45, 1.), o=.0: (lambda q, k: (lambda h: (A(h[0]) + A(h[1]) * o, A(h[1])) if h[0] else (None, None))(bv.ray_cast(Vector(q + k * .12), Vector(-k))))(mundo(A([[x, y, .05]]))[0], uni(mundo(A([d], "f8") * [1, 1, 1])[0] - mundo(np.zeros((1, 3)))[0]))
    fios = []
    for y0, amp in ((-.108, .012), (.036, -.004)):  # costura da biqueira e do calcanhar
        ps = []
        for a in np.linspace(-1.45, 1.45, 41):
            h = pega(0, y0 - amp * math.cos(a) * (1 if y0 < 0 else 0) + (.0 if y0 < 0 else 0), (math.sin(a), 0, math.cos(a)), .0009) if y0 < 0 else (None, None)
            if h[0] is not None and h[0][2] > .021: ps.append(h[0])
        if len(ps) > 6: fios.append(tubo(A(ps), .0015, 6))
    if fios: a, b_, _ = junta(fios); peca("Costura_" + l, "couro", a, b_, pesos(a))
    cad = []; ys = [(-.088, .017), (-.076, .0185), (-.065, .0195), (-.0555, .020)]; ds = (0, -.9, 1.)
    for i, (y, lx) in enumerate(ys):
        for sinal in (1, -1):
            y2 = ys[min(i + 1, 3)][0]; ps = []
            for u_ in np.linspace(-1, 1, 11): h = pega(u_ * lx * sinal, y + (y2 - y) * (u_ + 1) / 2, ds, .0018 + .0012 * (sinal > 0) * math.exp(-(u_ / .3) ** 2)); ps += [h[0]] if h[0] is not None else []
            if len(ps) > 4: cad.append(tubo(A(ps), .0024, 5))
    a, b_ = pega(0, -.052, ds, .004)
    if a is not None:
        dx = uni(mundo(A([[1., 0, 0]]))[0] - mundo(np.zeros((1, 3)))[0]); nn = b_; bx = uni(np.cross(nn, dx)); bx = bx if bx[2] > 0 else -bx
        for sinal in (1, -1):
            u_ = np.linspace(0, 1, 22); ang = (u_ - .5) * 2 * 2.55; rr = .0155; cx_, cy_ = rr * .95 + rr * .95 * -np.cos(ang * .62 * 2 / 2.0), rr * .55 * np.sin(ang); laco = a + np.outer(sinal * (rr * 1.05 - rr * 1.05 * np.cos(np.pi * 2 * u_)), dx) + np.outer(rr * .62 * np.sin(np.pi * 2 * u_) - .004 * np.sin(np.pi * u_), bx) + np.outer(.002 + .003 * np.sin(np.pi * u_), nn); cad.append(tubo(laco, .0023, 5))
            u_ = np.linspace(0, 1, 12); pta = a + np.outer(sinal * .017 * u_ ** .8, dx) - np.outer(.021 * u_ ** 1.3, bx) + np.outer(.0025 + .002 * np.sin(np.pi * u_), nn); cad.append(tubo(pta, .0021, 5))
        cad.append(tubo(A([a + nn * .003 - dx * .005, a + nn * .0045 - dx * .002, a + nn * .0045 + dx * .002, a + nn * .003 + dx * .005]), A([.002, .0046, .0046, .002]), 9))
    if cad: a, b_, m = junta(cad); peca("Cadarco_" + l, "cadarco", a, b_, pesos(a), None, m)
def exportar(nome):
    tot = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in TUDO}; print("ROUPA triangulos", sum(tot.values()), tot)
    for o in TUDO:
        for g in o.data.vertices: assert g.groups, o.name
    bpy.ops.object.select_all(action="DESELECT"); arm.animation_data_clear()
    for b in arm.pose.bones: b.matrix_basis.identity()
    for o in TUDO + [arm]: o.select_set(True)
    bpy.context.view_layer.objects.active = arm; bpy.ops.export_scene.gltf(filepath=ARTE + f"/{nome}.glb", export_format="GLB", use_selection=True, export_animations=False, export_yup=True, export_def_bones=False); print("ROUPA ok", os.path.getsize(ARTE + f"/{nome}.glb") // 1000, "KB")
