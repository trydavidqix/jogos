"""Roupa de treinador (7 anos): colete azul com fecho, gola e mangas brancas, losangos amarelos, luvas verdes sem dedos, bone vermelho e branco, jeans e tenis. Na raiz: blender -b _downloads/gr/saida/h2.blend --python-exit-code 1 --python jogos/navegador/ferramentas/heroi/treinador.py
Saidas em public/heroi/roupas: treinador.glb e treinador.json (medida do bone, para src/heroi/roupas/treinador.js esconder o cabelo tapado). O peixe do bone e desenho nosso.
Correr de novo sempre que monta.py mudar o corpo, as maos ou a cabeca da idade 2."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import roupa_base; roupa_base.CINTO = False
from camisa import *
import bmesh

corpo("azul")
def tira(nome, mat, us, hs, m0=.001, m1=.001, n=44):
    """Fita ao longo da frente: us = distancia ao meio (m), hs = altura."""
    m = np.linspace(m0, LIN[-1, 0] - m1, n); r = np.interp(m, LIN[:, 0], np.arange(R)); w = A([larg[min(R - 1, int(q)), 0] for q in r]); us, hs = A(us), A(hs); p, _ = S(us[None] / w[:, None], r[:, None], hs[None]); v = p.reshape(-1, 3); k = len(us); return peca(nome, mat, v, grelha(n, k, False), pesos_tronco(v), np.c_[np.tile(us, n), np.repeat(-m, k)], meio(v)), r, w
# ================================================= fecho: fita, dentes, abas do colete e cursor
tira("Fita", "ziper", [-.0085, -.0080, -.003, .003, .0080, .0085], [0, .0010, .0013, .0013, .0010, 0])
for s in (-1, 1):
    _, r, w = tira(f"Aba_{'DE'[s > 0]}", "azul", [s * x for x in (.0062, .0062, .0070, .0110, .0150, .0158, .0158)], [.0006, .0030, .0036, .0034, .0030, .0022, 0]); pesponto(*S(s * .0128 / w, r, .0034))
DEN = []; ms = np.arange(.006, LIN[-1, 0] - .004, .0046)
for i, m in enumerate(ms):
    r = np.interp(m, LIN[:, 0], np.arange(R)); w = larg[int(r), 0]; s = 1 if i % 2 else -1; q = []
    for h in (.0010, .0030):
        for a, b in ((-.0008, -.0013), (.0030, -.0010), (.0030, .0010), (-.0008, .0013)): q.append(S(s * a / w, r + b / .0100, h)[0])
    q = A(q); DEN.append((q, [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], np.tile(q[:4].mean(0), (8, 1))))
a, b, m = junta(DEN); peca("Dentes", "metal", a, b, pesos_tronco(a), None, m)
CUR = []; r0 = np.interp(.010, LIN[:, 0], np.arange(R)); w0 = larg[0, 0]
def chapa(y0, y1, l0, l1, h0, h1):
    y = np.linspace(y0, y1, 5); l = np.linspace(l0, l1, 5); q = []
    for k, hh in ((1, h0), (1, h1), (.6, h1 + .0008), (-.6, h1 + .0008), (-1, h1), (-1, h0)): q.append(S(k * l / w0, r0 + y / .0085, hh)[0])
    v = np.stack(q, 1).reshape(-1, 3); CUR.append((v, grelha(5, 6, False) + [(4, 3, 2, 1), (25, 26, 27, 28)], np.repeat(S(0 * y, r0 + y / .0085, h0)[0], 6, 0)))
chapa(-.004, .0065, .0052, .0036, .0010, .0052); chapa(.0040, .0210, .0020, .0032, .0056, .0070); a, b, m = junta(CUR); peca("Cursor", "metal", a, b, pesos_tronco(a), None, m)
# ================================================= losangos dos lados
def losango(sg, l):
    c0, r0, wc, wr = onde(sg * .0660, .4640); q = A([(-.003, .0460), (-.0290, .0025), (.0070, -.0460), (.0260, -.0010)]) * [sg, 1]; n = 11; g = np.r_[0, np.linspace(0, 1, n), 1]; U, Y = np.meshgrid(g, g); H = np.full(U.shape, .0024); H[0] = H[-1] = 0; H[:, 0] = H[:, -1] = 0; H += .0016 * (1 - np.abs(2 * U - 1) ** 4) * (1 - np.abs(2 * Y - 1) ** 4)
    onde_ = lambda u, y: (1 - u)[..., None] * (1 - y)[..., None] * q[0] + u[..., None] * (1 - y)[..., None] * q[1] + u[..., None] * y[..., None] * q[2] + (1 - u)[..., None] * y[..., None] * q[3]; D = onde_(U, Y); p, _ = S(c0 + D[..., 0] / wc, r0 - D[..., 1] / wr, H); v = p.reshape(-1, 3); peca("Losango_" + l, "amarelo", v, grelha(n + 2, n + 2, False), pesos_tronco(v), D.reshape(-1, 2), meio(v))
    k = np.linspace(.09, .91, 24); f = np.full(24, .09)
    for u, y in ((k, f), (1 - f, k), (k, 1 - f), (f, k)): d = onde_(u, y); pesponto(*S(c0 + d[:, 0] / wc, r0 - d[:, 1] / wr, .0034))
losango(1, "E"); losango(-1, "D")
pesponto(*S(np.linspace(0, C, 400), R - 1 - .010 / .0104, .0004))
gola("branco", .037, .027)
BR = mangas("branco", .90, False)

# ================================================= luvas: a propria mao, um pouco maior, cortada nos dedos e no pulso
for l, sg in (("E", 1), ("D", -1)):
    mo = bpy.data.objects["Mao_" + l]; d = BR[l]; P = J("mao" + l); eixo = uni(P - J("antebraco" + l)); bm = bmesh.new(); tmp = bpy.data.objects.new('tmp', mo.data.copy()); sc.collection.objects.link(tmp); [tmp.vertex_groups.new(name=g.name) for g in mo.vertex_groups]; tmp.modifiers.new('d', 'DECIMATE').ratio = .5; bpy.context.view_layer.update(); bm.from_mesh(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()); bpy.data.objects.remove(tmp); bm.normal_update(); dl = bm.verts.layers.deform.verify()
    dedos = [[J(f"{n}{p}{l}") for p in "abc"] + [J(f"{n}c{l}", True)] for n in ("dedos1", "dedos2", "dedos3", "dedos4", "polegar")]
    def perto(x, q):
        m = 9.
        for a, b in zip(q[:-1], q[1:]): t = min(1, max(0, (x - a) @ (b - a) / ((b - a) @ (b - a)))); m = min(m, np.linalg.norm(x - a - (b - a) * t))
        return m
    for i, q in enumerate(dedos):  # corta com um plano e tira so o que fica ligado a ponta do dedo
        a_, b_, c_ = q[:3]; no, co = (uni(c_ - a_), a_ + (b_ - a_) * 1.10) if i < 4 else (uni(q[3] - b_), b_ + (c_ - b_) * 1.0); fs = [f for f in bm.faces if perto(A(f.calc_center_median()), q) < .030]
        geo = list({e for f in fs for e in f.edges}) + list({v for f in fs for v in f.verts}) + fs; bmesh.ops.bisect_plane(bm, geom=geo, dist=1e-6, plane_co=Vector(co), plane_no=Vector(no))
        alem = lambda f: (lambda x: (x - co) @ no > 1e-6 and int(np.argmin([perto(x, z) for z in dedos])) == i)(A(f.calc_center_median())); pil = [min(bm.faces, key=lambda f: np.linalg.norm(A(f.calc_center_median()) - q[3]))]; tira_ = set(pil)
        while pil:
            for e in pil.pop().edges:
                for f in e.link_faces:
                    if f not in tira_ and alem(f): tira_.add(f); pil.append(f)
        bmesh.ops.delete(bm, geom=list(tira_), context="FACES")
    co = P - eixo * .010; bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-6, plane_co=Vector(co), plane_no=Vector(-eixo), clear_outer=True); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    # so a parte ligada a palma: restos soltos saem
    resto = set(bm.verts); maior = []
    while resto:
        pil = [resto.pop()]; g = [pil[0]]
        while pil:
            for e in pil.pop().link_edges:
                for w in e.verts:
                    if w in resto: resto.discard(w); pil.append(w); g.append(w)
        maior = max(maior, g, key=len)
    fica = set(maior); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v not in fica], context="VERTS"); bm.normal_update(); N0 = {v: v.normal.copy() for v in bm.verts}
    borda = [e for e in bm.edges if e.is_boundary]; pulso = lambda v: abs((A(v.co) - co) @ eixo) < 1e-4
    borda = [e for e in borda if not all(pulso(v) for v in e.verts)]
    for v in bm.verts: x = A(v.co) * 1000; v.co += N0[v] * (.0034 + .0006 * math.sin(x[0] * .16 + x[2] * .21) * math.sin(x[1] * .19 + 1))
    for alt in (.0011, -.0050):  # bainha: engrossa e volta a pele
        ant = {tuple(v.co): N0[v] for e in borda for v in e.verts}; r = bmesh.ops.extrude_edge_only(bm, edges=borda); novos = [g for g in r["geom"] if isinstance(g, bmesh.types.BMVert)]; borda = [g for g in r["geom"] if isinstance(g, bmesh.types.BMEdge)]
        for v in novos: N0[v] = ant[tuple(v.co)]
        for v in novos: v.co += N0[v] * alt + Vector(eixo) * (.0012 if alt > 0 else 0)
    bm.verts.index_update(); v = A([x.co[:] for x in bm.verts]); f = [[x.index for x in q.verts] for q in bm.faces]; W = {}; nomes = {g.index: g.name for g in mo.vertex_groups}
    for x in bm.verts:
        for g, w in sorted(x[dl].items(), key=lambda t: -t[1])[:4]: W.setdefault(nomes[g], np.zeros(len(v)))[x.index] = w
    y = uni(np.cross(eixo, [0, 1., 0])); z = np.cross(eixo, y); rel = v - P; peca("Luva_" + l, "verde", v, f, W, np.c_[rel @ z + rel @ y * .6, rel @ eixo + rel @ y * .3]); print("V luva", l, len(v), len(f)); bm.free()
    # punho da luva, em volta do pulso
    L_, xs, RB, N = d["L"], d["xs"], d["raios"], d["N"]; raio = lambda x: A([np.interp(x, xs, RB[:, j]) for j in range(N)]); pr = [(-.031, .0006), (-.0315, .0030), (-.0300, .0040), (-.0265, .0038), (-.0240, .0028), (-.0215, .0038), (-.0120, .0044), (-.0050, .0040), (-.0020, .0022), (-.0020, -.0010)]
    v = np.concatenate([d["volta"](L_ + a, raio(L_ + a) + h) for a, h in pr]); br = bpy.data.objects["Braco_" + l]; kd = KDTree(len(br.data.vertices)); [kd.insert(q.co, q.index) for q in br.data.vertices]; kd.balance(); W = {}
    for i, p in enumerate(v):
        for g in br.data.vertices[kd.find(Vector(p))[1]].groups: W.setdefault(br.vertex_groups[g.group].name, np.zeros(len(v)))[i] = g.weight
    peca("PunhoLuva_" + l, "verde", v, grelha(len(pr), N), W, np.c_[np.tile(d["th"] * .035, len(pr)), np.repeat([a for a, _ in pr], N)], np.concatenate([np.tile(d["em"](L_ + a, d["E"]), (N, 1)) for a, _ in pr]))
# ================================================= jeans e tenis
cos_calca()
for l, sg in (("E", 1), ("D", -1)):
    perna(l, sg, .0610, .8); bota(l, sg); a, b = J("perna" + l), J("pe" + l)
    for n in ("Bota_" + l, "Costura_" + l):
        for x in bpy.data.objects[n].data.vertices: p = A(x.co); t = (p[2] - a[2]) / (b[2] - a[2]); c = a + (b - a) * t; q = (p - c) * [1, 1, 0]; k = float(suave(p[2], .088, .104)); m = np.linalg.norm(q); x.co = c + q * (1 - k + k * min(1, .0500 / max(m, 1e-6))) + [0, 0, p[2] - c[2]]
    for n, mat in (("Bota_", "vermelho"), ("Costura_", "sola"), ("Cadarco_", "sola")): bpy.data.objects[n + l].data.materials[0] = bpy.data.materials.get(mat) or bpy.data.materials.new(mat)

# ================================================= bone: copa com frente branca, pala curva, botao e peixe
ce = A([CX, .045, 1.012]); inc = math.radians(-5); eu, ev = A([0, math.sin(-inc), math.cos(inc)]), A([0, math.cos(inc), -math.sin(-inc)]); rx, ry, H = .1620, .1750, .150; CORTE = .16
ph = np.r_[np.radians(np.linspace(2, 90, 24))]; RR, HH = np.sin(ph) ** .72, H * np.cos(ph) ** .92; RR, HH = np.r_[RR, .994, .980, .962], np.r_[HH, -.0030, -.0020, .030]
def copa(r, h, t, extra=0.):
    r, h, t = np.broadcast_arrays(np.asarray(r, "f8"), np.asarray(h, "f8"), np.asarray(t, "f8")); c = np.cos(t); desce_ = -.020 * np.maximum(-c, 0) ** 1.2 * (1 - suave(h, .0, .07)); return ce + (h + desce_ + extra * suave(h, .05, H))[..., None] * eu + ((r * rx + extra) * np.sin(t))[..., None] * A([1., 0, 0]) - ((r * ry + extra) * c)[..., None] * ev
def pano(nome, mat, frente, n):
    k = np.arccos(np.minimum(1, CORTE / RR)); l = [i for i in range(len(RR)) if not frente or RR[i] > CORTE]; T = np.stack([np.linspace(-k[i], k[i], n) if frente else np.linspace(k[i], 2 * np.pi - k[i], n) for i in l]); v = copa(RR[l][:, None], HH[l][:, None], T).reshape(-1, 3); ac = np.r_[0, np.cumsum(np.hypot(np.diff(RR) * rx, np.diff(HH)))][l]
    f = grelha(len(l), n, False); q = f[(len(l) // 2) * (n - 1) + n // 2]; no = np.cross(v[q[1]] - v[q[0]], v[q[2]] - v[q[0]]); return peca(nome, mat, v, f if no @ (v[q[0]] - ce) > 0 else [x[::-1] for x in f], {"cabeca": 1}, np.c_[(T * RR[l][:, None] * rx).ravel(), np.repeat(ac, n)])
pano("CopaFrente", "branco", True, 37); pano("CopaTras", "vermelho", False, 57)
NB = len(LINHA)
def costura(r, h, t, e=.0012): p = copa(r, h, t); pesponto(p + uni(p - ce) * e, uni(p - ce), .0085, .0055, .0013)
rs = np.linspace(CORTE + .01, .999, 60); hs = np.interp(rs, RR[:24], HH[:24])
for s in (-1, 1):
    k = np.arccos(CORTE / rs); costura(rs, hs, s * (k + .030 / np.maximum(rs, .3))); costura(rs, hs, s * (k - .030 / np.maximum(rs, .3)))
    r2 = np.linspace(.12, .999, 60); costura(r2, np.interp(r2, RR[:24], HH[:24]), np.pi + s * np.full(60, .80) + .0)
costura(np.full(160, 1.0), np.full(160, .010), np.linspace(1.42, 2 * np.pi - 1.42, 160)); 
for s in (-1, 1):  # ilhos
    for t in (2.0, 2.75): p = copa(.80, np.interp(.80, RR[:24], HH[:24]), s * t); n = uni(p - ce); x = uni(np.cross(n, [0, 0, 1.])); y = np.cross(n, x); a = np.linspace(0, 2 * np.pi, 15); v, f, m = tubo(p + n * .0006 + .0042 * (np.outer(np.cos(a), x) + np.outer(np.sin(a), y)), .0011, 6); peca("Ilho", "vermelho", v, f, {"cabeca": 1}, None, m)
# pala: sai da borda da frente, arqueada, com espessura
TM = 1.16; n = 45; t = np.linspace(-TM, TM, n); EXT = .100 * np.maximum(np.cos(t / TM * np.pi / 2), 0) ** .62
def pala(k, dh):
    b = copa(.992, -.0005, t); x = (b[:, 0] - CX) / rx; q = max(k, 0) ** 1.15; return b - np.outer(EXT * k, ev) + np.outer(dh - (.014 * k + .078 * q * x ** 2 + .008 * k * k) * (EXT / .100) ** .5, eu)
ks = np.linspace(-.05, 1, 11); lin = [pala(k, .0030) for k in ks] + [pala(1.022, .0022), pala(1.030, .0002), pala(1.022, -.0018)] + [pala(k, -.0026) for k in ks[::-1]]; v = np.concatenate(lin); f = grelha(len(lin), n, False); q = f[5 * (n - 1) + n // 2]; no = np.cross(v[q[1]] - v[q[0]], v[q[2]] - v[q[0]]); f = f if no @ eu > 0 else [x[::-1] for x in f]
peca("Pala", "vermelho", v, f, {"cabeca": 1}, np.c_[np.tile(t * rx, len(lin)), np.repeat(np.r_[ks, 1.03, 1.05, 1.07, 1.09 + ks] * .09, n)])
for k in (.35, .58, .80, .95): p = pala(k, .0032)[2:-2]; pesponto(p, np.tile(eu, (len(p), 1)), .0085, .0055, .0013)
a = np.arange(16) * 2 * np.pi / 16; v = np.concatenate([copa(0, H, 0) + eu * h + r * (np.outer(np.cos(a), [1., 0, 0]) + np.outer(np.sin(a), ev)) for r, h in ((.0105, -.004), (.0108, .0015), (.0092, .0045), (.0055, .0064), (.0004, .0070))]); peca("BotaoBone", "vermelho", v, grelha(5, 16), {"cabeca": 1}, None, np.tile(copa(0, H, 0) - eu * .01, (len(v), 1)))
# peixe na frente do bone
def naCopa(x, h, e): r = np.interp(-h, -HH[:24], RR[:24]); s = np.clip(x / (r * rx), -.95, .95); p = copa(r, h, np.arcsin(s)); n = uni((p - ce) * [1 / rx ** 2, 1 / ry ** 2, .6 / H ** 2]); return p + n * np.asarray(e)[..., None]
u = np.linspace(0, 1, 34); larg_ = np.interp(u, [0, .04, .12, .28, .45, .62, .74, .80, .88, 1.0], [.0006, .0060, .0115, .0165, .0160, .0100, .0048, .0045, .0110, .0185]); cx = (u - .5) * .082; cz = .056 + .0060 * np.sin(u * np.pi * 1.1 + .2); ys = np.r_[-1, np.linspace(-1, 1, 9), 1]; X = np.repeat(cx[:, None], 11, 1) - .0100 * suave(u, .86, 1)[:, None] * (1 - np.abs(ys)) ** 1.0; Z = cz[:, None] + larg_[:, None] * ys; E_ = np.full(X.shape, .0026); E_[:, 0] = E_[:, -1] = .0002; E_[0] = E_[-1] = .0002
v = naCopa(X, Z, E_).reshape(-1, 3); peca("Peixe", "verde", v, grelha(34, 11, False), {"cabeca": 1}, np.c_[X.ravel(), Z.ravel()], np.tile(ce, (len(v), 1)))
a = np.arange(14) * 2 * np.pi / 14; v = np.concatenate([naCopa(-.0290 + r * np.cos(a), .0625 + r * np.sin(a), np.full(14, e)) for r, e in ((.0027, .0026), (.0026, .0036), (.0002, .0040))]); peca("OlhoPeixe", "branco", v, grelha(3, 14), {"cabeca": 1}, None, np.tile(ce, (len(v), 1)))

# ================================================= pespontos: os do corpo seguem o pano; os do bone, a cabeca
co, ch = LINHA[:NB], LINHA[NB:]; a, b, m = junta(ch); peca("PespontoBone", "linha", a, b, {"cabeca": 1})
src = [o for o in TUDO if o.name.split("_")[0].split(".")[0] in ("Camisa", "Aba", "Losango", "GolaCamisa", "Manga", "Dobra")]; a, b, m = junta(co); vira(a, b, m); segue("Pesponto", "linha", a, b, None, 4, src)
json.dump(dict(chapeu=dict(c=[ce[0], ce[2], -ce[1]], n=[eu[0], eu[2], -eu[1]], f=[ev[0], ev[2], -ev[1]], rx=rx, ry=ry)), open(ARTE + "/treinador.json", "w"), separators=(",", ":"))
exportar("treinador")
