"""Roupa de palhaco (7 anos): macacao de cetim aos losangos, gola vermelha grande, botoes, elasticos com folho, peruca de cachos as cores e sapatos. Na raiz: blender -b _downloads/gr/saida/h2.blend --python-exit-code 1 --python jogos/navegador/ferramentas/heroi/palhaco.py
Saidas em public/heroi/roupas: palhaco.glb e palhaco.json. O uv do cetim conta losangos (4 por ladrilho); src/heroi/roupas/palhaco.js desenha-os.
Correr de novo sempre que monta.py mudar o corpo, as maos ou a cabeca da idade 2."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import roupa_base; roupa_base.CINTO = False
roupa_base.PERF = [(-.758, .0640, .0600, .0600, .010), (-.746, .0730, .0670, .0650, .008), (-.736, .0880, .0760, .0720, .004), (-.718, .1000, .0880, .0800, .000), (-.685, .1070, .0990, .0880, -.003), (-.635, .1110, .1070, .0930, -.006),
                   (-.570, .1160, .1130, .0980, -.006), (-.535, .1180, .1140, .1000, -.006), (-.500, .1205, .1070, .1000, -.006), (-.450, .1225, .0930, .0960, -.005), (-.405, .1160, .0740, .0840, -.004)]
from camisa import *
ALT = .080  # altura de um losango
def fecha(o, periodo):
    """Uv sem borrao na costura: nas faces que dao a volta soma um periodo aos cantos que recomecaram."""
    d = o.data.uv_layers[0].data
    for p in o.data.polygons:
        u = [d[i].uv[0] for i in p.loop_indices]; m = max(u)
        for i, x in zip(p.loop_indices, u):
            if m - x > periodo / 2: d[i].uv[0] = x + periodo
    return o
# ================================================= tronco do macacao, fechado entre as pernas
fundo = []
for z, k in ((.394, .93), (.385, .80), (.379, .58), (.376, .30), (.375, .02)): c = A([CX, -.004, 0]); q = (G[-1] - c) * [k, k, 0] + c; q[:, 2] = z; fundo.append(q)
G2 = np.concatenate([G, A(fundo)]); R2_ = len(G2); v = G2.reshape(-1, 3); ug = np.tile(np.arange(C) / C * 3, R2_)
W = tronco(v[:, 2]); lado = v[:, 0] > CX; om = suave(np.abs(v[:, 0] - CX), .045, .100) * suave(v[:, 2], .655, .715) * (1 - suave(v[:, 2], .752, .76)) * .55; ba = suave(-v[:, 2], -.500, -.400) * .55 * suave(np.abs(v[:, 0] - CX), .005, .085)
W = {k: q * (1 - om) * (1 - ba) for k, q in W.items()}; W["ombroE"], W["ombroD"] = om * lado, om * ~lado; W["coxaE"], W["coxaD"] = ba * lado, ba * ~lado
corpo_ = fecha(peca("Tronco", "cetim", v, grelha(R2_, C), W, np.c_[ug, v[:, 2] / ALT / 4], np.c_[np.full(len(v), CX), np.full(len(v), -.003), np.maximum(v[:, 2], .42)]), 3)
zz = [(.756, .020), (.752, .012)] + [(z, .0065) for z in np.linspace(.745, .625, 9)]; v = np.concatenate([anel(np.full(C, z), t) for z, t in zz]); peca("Peito", "pele", v, grelha(len(zz), C), tronco(v[:, 2]), None, meio(v))
# ================================================= mangas bufantes com elastico e folho
SRC = [corpo_]
for l, sg in (("E", 1), ("D", -1)):
    la, lb, d1, d2, E, s, L, T, N0, r0, th0, up, fr_, em, volta0, peso = eixo_braco(l, sg); N = 48; th = np.arange(N) * 2 * np.pi / N
    volta = lambda x, r: em(x, E) + np.asarray(r).reshape(-1, 1) * (np.outer(np.cos(th), uni(em(x, up))) + np.outer(np.sin(th), uni(em(x, fr_)))); lin, ss = [], []
    for ph in np.radians([78, 62, 46, 31, 15]): c = E[0] - T[0] * .047 * math.sin(ph); lin.append(c + .047 * math.cos(ph) * (np.outer(np.cos(th), up[0]) + np.outer(np.sin(th), fr_[0]))); ss.append(-.047 * math.sin(ph))
    EL = L - .024; FI = L + .006
    for x in np.r_[np.linspace(0, EL - .045, 24), np.linspace(EL - .040, EL - .008, 8), EL - .004, EL, EL + .004, np.linspace(EL + .008, FI, 7)]:
        r = curva([(0, .0470), (.030, .0530), (la * .7, .0630), (la + .010, .0670), (EL - .060, .0730), (EL - .032, .0670), (EL - .014, .0460), (EL - .003, .0372), (EL + .003, .0372), (EL + .014, .0445), (FI, .0530)], A([x]))[0, 0]
        r = r + .0022 * gau(x, .022, .018) * np.sin(9 * th + 1) + .0030 * gau(x, EL - .030, .022) * np.sin(11 * th + .7 * np.sin(2 * th)) + .0012 * gau(x, EL, .006) * np.sin(22 * th) + .0065 * suave(x, EL + .004, FI) * np.sin(9 * th + .6 * np.sin(2 * th)) + .0030 * gau(x, la, .030) * np.sin((x - la) * 240 + 1.6 * np.sin(th)) + .0022 * np.sin(2 * th + x * 45) * suave(x, .03, .08) * (1 - suave(x, EL - .04, EL - .01))
        lin.append(volta(x, r)); ss.append(x)
    ult = lin[-1]; c = em(FI, E); lin += [c + (ult - c) * .975 + uni(d2) * .0008, c + (ult - c) * .95 - uni(d2) * .002, volta(EL + .006, np.full(N, .0355)), volta(EL - .010, np.full(N, .0350))]; ss += [FI, FI, EL + .006, EL - .010]
    v = np.concatenate(lin); x_ = np.repeat(ss, N); W = peso(np.maximum(x_, 0)); k = .55 * suave(x_, EL - .004, FI); W["antebraco" + l] = W["antebraco" + l] * (1 - k); W["mao" + l] = k
    mm = np.concatenate([np.tile(em(max(x, 0), E), (N, 1)) for x in ss]); f = grelha(len(lin), N); q = f[14 * N]; no = np.cross(v[q[1]] - v[q[0]], v[q[2]] - v[q[0]]); f = f if no @ (v[q[0]] - mm[q[0]]) > 0 else [t[::-1] for t in f]
    SRC.append(fecha(peca("Manga_" + l, "cetim", v, f, W, np.c_[np.tile(th / 6.283185 * 2, len(lin)), -x_ / ALT / 4 + .1]), 2))
# ================================================= pernas largas, elastico no tornozelo e folho por cima do sapato
for l, sg in (("E", 1), ("D", -1)):
    N = 52; th = np.arange(N) * 2 * np.pi / N; H, Kn, T_ = J("coxa" + l), J("perna" + l), J("pe" + l); d1, d2 = uni(Kn - H), uni(T_ - Kn); lh = np.linalg.norm(Kn - H); q = .03
    E, s = trocos(A([H + d1 * x for x in np.linspace(0, lh - q, 12)] + [(1 - t) ** 2 * (Kn - d1 * q) + 2 * t * (1 - t) * Kn + t * t * (Kn + d2 * q) for t in np.linspace(.1, .9, 8)] + [Kn + d2 * x for x in np.linspace(q, np.linalg.norm(T_ - Kn) + .004, 16)]), .0066); L = s[-1]
    T = uni(np.gradient(E, axis=0)); u = uni(A([0, -1.0, 0]) + T * T[:, 1:2]); w_ = np.cross(T, u); EL = L - .036; em = lambda x, Q: A([np.interp(x, s, Q[:, k]) for k in range(3)]); volta = lambda x, r: em(x, E) + np.asarray(r).reshape(-1, 1) * (np.outer(np.cos(th), uni(em(x, u))) + np.outer(np.sin(th), uni(em(x, w_)))); lin, ss = [], []
    for ph in np.radians([75, 55, 35, 17]): c = E[0] - T[0] * .062 * math.sin(ph); lin.append(c + .062 * math.cos(ph) * (np.outer(np.cos(th), u[0]) + np.outer(np.sin(th), w_[0]))); ss.append(-.062 * math.sin(ph))
    for x in np.r_[np.linspace(0, EL - .050, 24), np.linspace(EL - .044, EL - .008, 8), EL - .004, EL, EL + .004, np.linspace(EL + .009, L, 7)]:
        r = curva([(0, .0635), (lh * .5, .0670), (lh, .0680), (lh + .050, .0730), (EL - .050, .0760), (EL - .028, .0715), (EL - .012, .0600), (EL - .003, .0535), (EL + .003, .0535), (EL + .014, .0610), (L, .0715)], A([x]))[0, 0]
        r = r + .0032 * gau(x, EL - .030, .022) * np.sin(12 * th + .8 * np.sin(2 * th)) + .0014 * gau(x, EL, .006) * np.sin(24 * th) + .0070 * suave(x, EL + .004, L) * np.sin(10 * th + .7 * np.sin(2 * th + sg)) + .0032 * gau(x, lh, .036) * np.sin((x - lh) * 230 + 1.4 * np.sin(th + 1)) + .0024 * np.sin(2 * th + x * 32) * suave(x, .03, .08) * (1 - suave(x, EL - .04, EL - .01))
        p = volta(x, r); d = (p[:, 0] - CX) * sg; falta = np.maximum(.0025 - d, 0) * suave(x, .02, .07); p[:, 0] += sg * falta; lin.append(p); ss.append(x)
    ult = lin[-1]; c = em(L, E); lin += [c + (ult - c) * .98 + d2 * .0008, c + (ult - c) * .955 - d2 * .002, volta(EL + .006, np.full(N, .0515)), volta(EL - .012, np.full(N, .0505))]; ss += [L, L, EL + .006, EL - .012]
    v = np.concatenate(lin); x_ = np.repeat(ss, N); w2 = suave(x_, lh - .038, lh + .038); mm = np.concatenate([np.tile(em(max(x, 0), E), (N, 1)) for x in ss]); f = grelha(len(lin), N); q = f[14 * N]; no = np.cross(v[q[1]] - v[q[0]], v[q[2]] - v[q[0]]); f = f if no @ (v[q[0]] - mm[q[0]]) > 0 else [t[::-1] for t in f]
    fecha(peca("Perna_" + l, "cetim", v, f, {"coxa" + l: 1 - w2, "perna" + l: w2}, np.c_[np.tile(th / 6.283185 * 2, len(lin)), -x_ / ALT / 4 + .37]), 2)
    # sapatos: a bota comum com biqueira grande e redonda
    bota(l, sg); a, b = J("perna" + l), J("pe" + l); alv = J("ponta" + l)
    for n in ("Bota_", "Sola_", "Costura_", "Cadarco_"):
        o = bpy.data.objects.get(n + l)
        if not o: continue
        for x in o.data.vertices:
            p = A(x.co)
            if n in ("Bota_", "Costura_"): t = (p[2] - a[2]) / (b[2] - a[2]); c = a + (b - a) * t; q = (p - c) * [1, 1, 0]; k = float(suave(p[2], .080, .098)); m = np.linalg.norm(q); p = c + q * (1 - k + k * min(1, .0470 / max(m, 1e-6))) + [0, 0, p[2] - c[2]]
            k = float(suave(-p[1], .050, .120)); x.co = [alv[0] + (p[0] - alv[0]) * (1 + .16 * k), p[1] - .020 * k, p[2] * (1 + .16 * k)]
    for n, mat in (("Bota_", "vermelho"), ("Costura_", "vermelho"), ("Cadarco_", "amarelo")):
        if n + l in bpy.data.objects: bpy.data.objects[n + l].data.materials[0] = bpy.data.materials.get(mat) or bpy.data.materials.new(mat)
# ================================================= gola grande: cai do decote e pousa nos ombros
VV, FF, k0 = [], [], 0
for o in SRC: VV += [tuple(q.co) for q in o.data.vertices]; FF += [tuple(i + k0 for i in p.vertices) for p in o.data.polygons]; k0 = len(VV)
bv = BVHTree.FromPolygons(VV, FF); O = A([CX, .002, .672]); NC = 145; g0 = .10; cg = np.linspace(g0, C - g0, NC); B, NB = S(cg, 0.); D = B - O; tz = np.unwrap(np.arctan2(D[:, 0], -D[:, 1])); tz = np.where(np.arange(NC) < NC / 2, np.mod(tz, 2 * np.pi), tz); tz = np.unwrap(tz); p0 = np.arctan2(np.hypot(D[:, 0], D[:, 1]), D[:, 2]); td = np.minimum(cg, C - cg) / C * 2 * np.pi; ld = np.where(cg < C / 2, 1, -1)
passo = np.linspace(0, 1.75, 60); RR = np.zeros((len(passo), NC)); DIR = np.zeros((len(passo), NC, 3))
for i, a in enumerate(passo):
    ph = p0 + a; t = tz + ld * .16 * np.exp(-(td / .55) ** 2) * suave(a, 0, .7); DIR[i] = np.c_[np.sin(ph) * np.sin(t), -np.sin(ph) * np.cos(t), np.cos(ph)]
    for j in range(NC): h = bv.ray_cast(Vector(O + DIR[i, j] * .30), Vector(-DIR[i, j])); RR[i, j] = np.linalg.norm(A(h[0]) - O) if h[0] else np.nan
RR[0] = np.linalg.norm(D, axis=1); RR = np.where(np.isnan(RR), np.nanmedian(RR), RR); alto = RR.copy()
for _ in range(30): RR[1:-1] = .4 * RR[1:-1] + .3 * (RR[:-2] + RR[2:]); RR[1:, 1:-1] = .5 * RR[1:, 1:-1] + .25 * (RR[1:, :-2] + RR[1:, 2:]); RR[1:] = np.maximum(RR[1:], alto[1:])
P = O + DIR * RR[..., None]; ac = np.concatenate([np.zeros((1, NC)), np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2), 0)]); NO = uni(np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0))); NO *= np.sign((NO * DIR).sum(-1, keepdims=True)); NO = uni(NO + DIR)
comp = np.interp(td, [0, .10, .25, .45, .75, 1.2, 1.7, 2.3, 3.2], [.046, .060, .084, .102, .108, .100, .092, .092, .096]) + .0035 * np.sin(td * 7.5)
def pt(k, h):
    d = comp * k; q = np.zeros((NC, 3))
    for j in range(NC): q[j] = [np.interp(d[j], ac[:, j], (P[:, j] + NO[:, j] * h[j])[:, m]) for m in range(3)]
    return q
onda = lambda k: .0055 + .0075 * k ** 1.5 + .0085 * k ** 2 * np.sin(td * 7.5 + .5 * ld) + .0022 * k * np.sin(td * 17 + 1)
ks = np.r_[0, .06, np.linspace(.14, 1, 12)]; lin = [B - NB * .002 + [0, 0, .001], B + NB * .002 + [0, 0, .004]] + [pt(k, onda(k)) for k in ks[1:]]; lin += [pt(1.008, onda(1.) - .0012), pt(1.0, onda(1.) - .0026), pt(.90, onda(.90) - .0026), pt(.6, onda(.6) - .0026)]; v = np.concatenate(lin); K2 = np.r_[0, ks, 1.0, 1.0, .9, .6]
kd = KDTree(len(VV)); [kd.insert(q, i) for i, q in enumerate(VV)]; kd.balance(); nomes = sorted({g.name for o in SRC for g in o.vertex_groups} | {"pescoco"}); ix = {n: i for i, n in enumerate(nomes)}; PV = np.zeros((len(VV), len(nomes))); b0 = 0
for o in SRC:
    gn = [g.name for g in o.vertex_groups]
    for q in o.data.vertices:
        for g in q.groups: PV[b0 + q.index, ix[gn[g.group]]] = g.weight
    b0 += len(o.data.vertices)
WG = A([np.mean([PV[i] for _, i, _ in kd.find_n(Vector(q), 6)], 0) for q in v]).reshape(len(lin), NC, -1)
for _ in range(14): WG[1:-1] = .5 * WG[1:-1] + .25 * (WG[:-2] + WG[2:]); WG[:, 1:-1] = .5 * WG[:, 1:-1] + .25 * (WG[:, :-2] + WG[:, 2:])
for i in (ix[f"coxa{l}"] for l in "ED" if f"coxa{l}" in ix): WG[..., i] = 0
WG = WG.reshape(len(v), -1); WG = np.where(WG >= np.sort(WG, 1)[:, -4:-3], WG, 0); WG /= WG.sum(1, keepdims=True)
peca("GolaPalhaco", "vermelho", v, grelha(len(lin), NC, False), {n: WG[:, i] for n, i in ix.items() if WG[:, i].max() > .002}, np.c_[np.tile(cg * .0085, len(lin)), np.repeat(K2 * .1, NC)], np.repeat(O[None], len(v), 0))
# ================================================= tres botoes grandes
def botao_g(nome, mat, z, raio=.0150):
    r = float(np.interp(-z, -G[:, 0, 2], np.arange(R))); p, n = S(0., r, .0022); a = np.arange(28) * 2 * np.pi / 28; t1 = uni(np.cross(n, [0, 0, 1.0])); t2 = np.cross(n, t1); pf = [(0., .97), (.10, 1.02), (.24, 1.02), (.33, .95), (.34, .84), (.27, .74), (.22, .62), (.22, .02)]
    v = np.concatenate([p + n * (k * raio) + raio * q * (np.outer(np.cos(a), t1) + np.outer(np.sin(a), t2)) for k, q in pf]); peca(nome, mat, v, grelha(len(pf), 28), pesos_tronco(np.tile(p, (len(v), 1))), None, np.tile(p - n * .01, (len(v), 1)))
    for i in (1, -1):
        for j in (1, -1):
            e = np.linspace(0, 1, 7)[:, None]; q = p + n * raio * (.22 + .10 * np.sin(np.pi * e)) + raio * .24 * (t1 * i * (1 - 2 * e) + t2 * j * (1 - 2 * e)); 
            if i > 0: LINHA.append(tubo(q, .0011, 5))
botao_g("Botao1", "botaoverde", .596); botao_g("Botao2", "botaolaranja", .538); botao_g("Botao3", "botaoverde", .480)
a, b, m = junta(LINHA); peca("LinhaBotao", "linha", a, b, pesos_tronco(a), None, m)
# ================================================= peruca: base com a cor de cada faixa e cachos soltos
rnd = np.random.default_rng(8); QC = A([CX, .036, .945]); RX, RY, RZ = .158, .180, .170; FAIXAS = [.32, .62, .98, 1.40, 1.98]  # vermelho, amarelo, verde, azul, roxo, azul
def cor_(p): p = np.atleast_2d(p); a = np.arctan2(np.abs(p[:, 0] - CX), p[:, 2] - .945 + 1.1 * np.maximum(p[:, 1] - .06, 0)); a = np.maximum(a, 2.2 * suave(-p[:, 2], -.915, -.855) * (p[:, 1] > .06)); i = np.searchsorted(FAIXAS, a); return np.where(i == 5, 3, i)
def borda(az):
    """Altura da linha do cabelo por azimute (0 = testa)."""
    return np.interp(np.abs(az), [0, .45, .80, 1.05, 1.30, 1.55, 2.0, 3.15], [1.030, 1.022, .995, .945, .885, .842, .818, .812])
def elip(az, z, f=0.):
    h = np.clip((z - QC[2]) / (RZ + f), -1, 1); c = np.sqrt(1 - h * h) * np.where(z < QC[2], .985, 1); return np.stack([QC[0] + (RX + f) * c * np.sin(az), QC[1] - (RY + f) * c * np.cos(az), np.broadcast_to(z, np.shape(c))], -1)
NA, NR = 72, 26; az = np.arange(NA) * 2 * np.pi / NA; az_ = (az + np.pi) % (2 * np.pi) - np.pi; lin = []; zb = borda(az_)
for i in range(NR): t = i / (NR - 1); lin.append(elip(az, zb + (QC[2] + RZ + .024 - .0004 - zb) * np.sin(t * np.pi / 2), .024 * suave(t, 0, .22) + .001) + 0)
v = np.concatenate(lin); lob = .006 * np.sin(v[:, 0] * 95) * np.sin(v[:, 2] * 90 + 1) * np.sin(v[:, 1] * 85) * np.repeat(suave(np.linspace(0, 1, NR), .05, .3), NA); v = v + uni(v - QC) * lob[:, None]
f = grelha(NR, NA); mf = A([v[list(q)].mean(0) for q in f]); cf = cor_(mf); o = peca("PerucaBase", "peruca", v, f, {"cabeca": 1}, None, np.tile(QC, (len(v), 1)))
for p in o.data.polygons:
    k = cor_(A(p.center))[0]
    for q, i in enumerate(p.loop_indices): o.data.uv_layers[0].data[i].uv = ((k + .3 + .4 * (q in (1, 2))) / 6, .02 + .05 * (q > 1))
MB = [b.name for b in arm.data.bones if b.name.startswith("mola_cabelo")]; MD = uni(A([(J(b) + J(b, True)) / 2 for b in MB]) - QC)
pts = []; n = 196; ga = np.pi * (3 - 5 ** .5)
for i in range(n):
    h = 1 - 2 * (i + .5) / n; a = (i * ga + np.pi) % (2 * np.pi) - np.pi; z = QC[2] + (RZ + .018) * h
    if z > borda(a) + .006 : pts.append((a, z))
# a linha da testa e das temporas leva cachos proprios, bem encostados
pts = [p for p in pts if p[1] > borda(p[0]) + .034] + [(a, float(borda(a)) + .014) for a in np.linspace(-np.pi, np.pi, 26, endpoint=False)]; NP = len(pts); pts += [(l * a, z) for l in (-1, 1) for a, z in ((1.22, .885), (1.42, .858))]; print("cachos", len(pts)); CA = {}  # os ultimos tapam as orelhas
for i, (a, z) in enumerate(pts):
    p = elip(np.float64(a), np.float64(z), .014 if i < NP else .034); n_ = uni((p - QC) / A([RX, RY, RZ]) ** 2); frente = math.exp(-(a / .75) ** 2) * float(suave(-z, -1.08, -1.0)); M = 20; t = np.linspace(0, 1, M) ** .92; cp = rnd.uniform(.066, .088) * (1 - .22 * frente); x = uni(rnd.normal(size=3)); x = uni(x - n_ * (x @ n_)); d = uni(n_ + x * .38 + A([0, 0, .55 * frente]) + A([0, .35 * frente, 0]))
    eixo = p + np.outer(t * cp * (1 if i < NP else .55), d) + np.outer(t ** 2 * cp * (.55 if i < NP else .95) * (1 - frente), A([0, 0, -1.0])); tg = uni(np.gradient(eixo, axis=0)); e1 = uni(np.cross(tg, x)); e2 = np.cross(tg, e1); vo = rnd.uniform(1.25, 1.6) * (1 if a > 0 else -1); fa = rnd.uniform(0, 6.28); rh = .0225 * suave(t, 0, .25) * (1 - .30 * t); g = fa + vo * 2 * np.pi * t
    c = eixo + (rh * np.cos(g))[:, None] * e1 + (rh * np.sin(g))[:, None] * e2; rt = .0172 * np.minimum(1, .60 + 2 * t) * np.sqrt(1 - .995 * np.clip((t - .55) / .45, 0, 1) ** 2.6); q, f, m = tubo(c, rt * rnd.uniform(.92, 1.1), 6); k = cor_(p + d * .02)[0]
    ub = (k + .10 + .80 * (np.abs(np.tile(np.arange(6), M) - 3) / 3)) / 6; vb = .06 + .92 * np.repeat(t, 6); di = uni((q - QC)); w = np.exp(((di @ MD.T) - 1) * 9); w /= w.sum(1, keepdims=True); so = .62 * np.repeat(t, 6) ** 1.2; b_ = w.mean(0); ord_ = np.argsort(-b_)[:3]; w = b_[ord_] / b_[ord_].sum(); CA.setdefault("v", []).append(q); CA.setdefault("f", []).append((f, m)); CA.setdefault("uv", []).append(np.c_[ub, vb]); z_ = np.zeros((len(q), len(MB))); z_[:, ord_] = so[:, None] * w; CA.setdefault("w", []).append(np.c_[1 - so, z_])
v, f, m = junta([(q, a[0], a[1]) for q, a in zip(CA["v"], CA["f"])]); w = np.concatenate(CA["w"]); peca("Cachos", "peruca", v, f, {n: w[:, i] for i, n in enumerate(["cabeca"] + MB)}, np.concatenate(CA["uv"]), m)
json.dump({}, open(ARTE + "/palhaco.json", "w"))
exportar("palhaco")
