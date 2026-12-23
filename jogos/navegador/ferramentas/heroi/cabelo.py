"""Cabelo curto: tira a cabeleira da forma original, fecha o cranio, modela orelhas, lados rapados e cachos em cima, puxados para a esquerda do menino.
Mesmas unidades de cara.py: origem a meio dos olhos; X para a esquerda do menino, Z para cima, Y para tras; 1 = um pixel do desenho dos 7 anos."""
import math, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import delaunay_2d_cdt
A = np.array
suave = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, "f8") - a) / (b - a), 0, 1))
uni = lambda q: q / np.maximum(np.linalg.norm(q, axis=-1, keepdims=True), 1e-9)
C0 = A([0, 45, 20.0]); EIXOS = A([186, 226, 246.0])  # meio e semieixos do cranio
# ate onde fica a pele original: para cada altura, o y maximo
CORTE = A([(-400, 999), (-206, 999), (-205, 78), (-165, 78), (-150, 74), (-120, 64), (-95, 40), (-70, -10), (-45, -62), (0, -80), (62, -98), (63, -999)], "f8")
# linha do cabelo, do meio da testa a nuca (metade esquerda; a direita e o espelho)
LINHA = A([(0, -160, 186), (50, -156, 184), (98, -138, 172), (134, -116, 146), (156, -102, 108), (170, -88, 68), (180, -72, 30), (184, -64, 0), (184, -56, -20), (184, -38, -24), (186, -20, -4), (188, 2, 24), (188, 34, 34), (186, 64, 20), (180, 84, -22), (166, 106, -70), (136, 140, -112), (92, 162, -132), (44, 172, -138), (0, 175, -139)], "f8")


def _arestas(F): e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); return e


def _maior(F, n, ini):
    """Faces ligadas a face `ini`."""
    q = np.zeros(n, bool); q[F[ini]] = True; k = 0
    while q.sum() != k: k = q.sum(); q[F[q[F].any(1)].ravel()] = True
    return q[F].any(1)


def _voltas(F, zona):
    """Voltas de arestas livres dentro de `zona` e pontos onde duas voltas se tocam."""
    e = _arestas(F).astype("i8"); m = int(F.max()) + 1; so = e[~np.isin(e[:, 0] * m + e[:, 1], e[:, 1] * m + e[:, 0])]; so = so[zona[so].all(1)]; p = {}
    for a, b in so: p.setdefault(int(a), []).append(int(b))
    maus = [a for a, l in p.items() if len(l) > 1]; r, vistos = [], set()
    for a in p:
        l, x = [], a
        while x in p and x not in vistos: vistos.add(x); l.append(x); x = p[x][0]
        if len(l) > 2 and x == a: r.append(l)
    return sorted(r, key=len, reverse=True), maus


def cabeca(v, F, uv, PV, c, u):
    """Devolve a malha com o cranio liso no lugar do cabelo, mais o recuo da cabeca desta idade em Y."""
    n = (v - c) / u; PV = PV.copy(); uv = uv.reshape(-1, 3, 2); k = (PV == 1) & (np.abs(n[:, 0]) < 140) & (n[:, 2] > -140) & (n[:, 2] < -20) & (n[:, 1] < 0); dy = float(np.median(n[k, 1])) + 146.5; C = C0 + [0, dy, 0]
    PV[(PV == 2) & (n[:, 2] < -140) & (n[:, 1] < 70 + dy) & (np.abs(n[:, 0]) < 130)] = 1  # sombras do pescoco pintadas como cabelo
    cab = np.isin(PV, (1, 2)) & (n[:, 2] > -262) & (np.abs(n[:, 0]) < 330); sai = cab & ((n[:, 1] - dy > np.interp(n[:, 2], CORTE[:, 0], CORTE[:, 1])) | (PV == 2) | (np.abs(n[:, 0]) > 196)); e = _arestas(F)
    for _ in range(2): q = np.zeros(len(v), bool); q[e[:, 0]] |= sai[e[:, 1]]; q[e[:, 1]] |= sai[e[:, 0]]; sai |= q & cab
    fica = ~sai[F].any(1)
    ax = uni(A([0, .72, .70])); R = np.stack([A([1.0, 0, 0]), ax, np.cross([1.0, 0, 0], ax)]); plano = lambda q: (lambda d: d[:, [0, 2]] / (1.0001 + d[:, 1:2]))(uni(q - C) @ R.T)
    area = lambda P, T: (P[T[:, 1], 0] - P[T[:, 0], 0]) * (P[T[:, 2], 1] - P[T[:, 0], 1]) - (P[T[:, 1], 1] - P[T[:, 0], 1]) * (P[T[:, 2], 0] - P[T[:, 0], 0])
    P = plano(n); s0 = np.sign(np.median(area(P, F[fica & cab[F].all(1)])))
    for vez in range(60):  # a volta tem de ser simples, sem dobras vistas do meio da cabeca
        idx = np.nonzero(fica)[0]; fica[idx[~_maior(F[idx], len(v), n[F[idx]][:, :, 2].mean(1).argmin())]] = False; l, maus = _voltas(F[fica], n[:, 2] > -262)
        if maus: fica &= ~(np.isin(F, maus).any(1) & cab[F].any(1)); continue
        l = l[0]; bl = np.zeros(len(v), bool); bl[l] = True
        mau = fica & cab[F].all(1) & (bl[F].all(1) | (vez < 6) & bl[F].any(1) & (area(P, F) * s0 <= 0) & (n[F][:, :, 2].min(1) > -120))
        if not mau.any(): break
        fica &= ~mau
    l = A(l); print("cabelo: volta", len(l), "tocam", len(maus), "recuo", round(dy, 1))
    F1 = F[fica]
    for _ in range(12): q = .5 * n[l] + .25 * (np.roll(n[l], 1, 0) + np.roll(n[l], -1, 0)); m = PV[l] == 1; n[l[m]] = q[m]
    # pontos novos espalhados por igual no cranio
    N = 3800; i = np.arange(N) + .5; ph = np.arccos(1 - 2 * i / N); th = math.pi * (1 + 5 ** .5) * i; D = np.c_[np.cos(th) * np.sin(ph), np.sin(th) * np.sin(ph), np.cos(ph)]; E = C + D * (1 / (np.abs(D / EIXOS) ** 2.25).sum(1) ** (1 / 2.25))[:, None]; pl = plano(n[l]); pe = plano(E)
    den = np.zeros(N, bool)
    for (x1, z1), (x2, z2) in zip(pl, np.roll(pl, -1, 0)): cr = (z1 > pe[:, 1]) != (z2 > pe[:, 1]); den ^= cr & (pe[:, 0] < (x2 - x1) * (pe[:, 1] - z1) / (z2 - z1 if z2 != z1 else 1e-12) + x1)
    dist = np.arccos(np.clip(D @ uni(n[l] - C).T, -1, 1)).min(1) * 225; ok = den & (dist > 7); E, dist = E[ok], dist[ok]; L = len(l); pts = np.concatenate([pl, plano(E)])
    vo, _, fo, ov, _, _ = delaunay_2d_cdt([Vector(q) for q in pts], [(i, (i + 1) % L) for i in range(L)], [], 1, 1e-7); de = A([q[0] if q else -1 for q in ov]); fo = A([q for q in fo if len(q) == 3]); fo = de[fo]; print("cabelo: cranio", len(E), "pontos", len(fo), "faces, cruzamentos", int((de < 0).sum())); fo = fo[(fo >= 0).all(1)]
    fo = np.where((area(pts, fo) * s0 < 0)[:, None], fo[:, ::-1], fo); n0 = len(v); idn = np.r_[l, n0 + np.arange(len(E))]; FN = idn[fo]
    n = np.concatenate([n, E]); PV = np.r_[PV, np.ones(len(E), PV.dtype)]; F2 = np.concatenate([F1, FN])
    # superficie mais lisa que encosta a pele original e, longe dela, segue o cranio
    liv = np.arange(n0, len(n)); ps = np.full(len(n), -1); ps[liv] = np.arange(len(liv)); e = np.unique(np.concatenate([_arestas(F2), _arestas(F2)[:, ::-1]]), axis=0); lin = np.r_[liv, l[PV[l] == 1]]; onde = np.full(len(n), -1); onde[lin] = np.arange(len(lin))
    e = e[onde[e[:, 0]] >= 0]; gg = np.bincount(onde[e[:, 0]], minlength=len(lin)); a_, b_ = onde[e[:, 0]], e[:, 1]; w = 1 / gg[a_]; ml, mv = len(lin), len(liv); nl, da, pa = ps[b_] >= 0, a_, ps[b_]; pl_ = ps[lin]; dl = pl_ >= 0
    soma = lambda i, x, k: np.stack([np.bincount(i, x[:, j], k) for j in range(3)], 1); an, bn, wn = da[nl], pa[nl], w[nl][:, None]
    def Lx(x): r = soma(an, wn * x[bn], ml); r[dl] -= x[pl_[dl]]; return r
    def Lt(y): r = soma(bn, wn * y[an], mv); r[pl_[dl]] -= y[dl]; return r
    rh = -soma(da[~nl], w[~nl][:, None] * n[b_[~nl]], ml); rh[~dl] += n[lin[~dl]]
    pw = (.02 * suave(dist, 25, 90) * suave(E[:, 2], -90, 10) + 1e-6)[:, None]; Ax = lambda x: Lt(Lx(x)) + pw * x; x = E.copy(); r = Lt(rh) + pw * E - Ax(x); p = r.copy(); rr = (r * r).sum(0); r0 = rr.max()
    for it in range(4000):  # gradiente conjugado
        q = Ax(p); al = rr / np.maximum((p * q).sum(0), 1e-30); x += al * p; r -= al * q; rn = (r * r).sum(0)
        if rn.max() < 1e-10 * r0: break
        p = r + rn / np.maximum(rr, 1e-30) * p; rr = rn
    n[liv] = x; print("cabelo: alisado em", it, "passos")
    bom = np.nonzero((PV[F] == 1).all(1) & (np.abs(n[F][:, :, 0] - 105) < 30).all(1) & (np.abs(n[F][:, :, 2] + 75) < 25).all(1) & (n[F][:, :, 1] < 0).all(1))[0]; ub = np.median(uv[bom].reshape(-1, 2), 0); ub = uv[bom][np.abs(uv[bom].mean(1) - ub).sum(1).argmin()].mean(0)
    uv2 = np.concatenate([uv[fica], np.broadcast_to(ub, (len(FN), 3, 2))])
    bv = BVHTree.FromPolygons([tuple(q) for q in n], [tuple(int(i) for i in f) for f in F2[(n[F2][:, :, 2] > -262).all(1) & np.isin(PV[F2], (1,)).all(1)]])
    def sup(d):
        """Ponto do cranio e normal na direcao d, vistos do meio da cabeca."""
        r, nn = [], []
        for q in np.atleast_2d(uni(np.asarray(d, "f8"))): h = bv.ray_cast(Vector(C + q * 400), Vector(-q)); r.append(tuple(h[0]) if h[0] else tuple(C + q * 200)); nn.append(tuple(h[1]) if h[0] else tuple(q))
        return A(r), A(nn)
    n, F2, PV, uv2, LISA = lisa(n, F2, PV, uv2, ub, C, dy)
    for sg in (1, -1): vo, fo = orelha(sg, dy); F2 = np.concatenate([F2, fo + len(n)]); n = np.concatenate([n, vo]); PV = np.r_[PV, np.ones(len(vo), PV.dtype)]; uv2 = np.concatenate([uv2, np.broadcast_to(ub, (len(fo), 3, 2))])
    us = np.zeros(len(n), bool); us[F2.ravel()] = True; no = np.cumsum(us) - 1; return n[us] * u + c, no[F2], uv2.reshape(-1, 2), PV[us], dict(sup=sup, C=C, dy=dy, c=c, u=u, lisa=LISA)


def _base(d, g=9):
    """Polinomios na esfera, simetricos em X, ate ao grau g."""
    x, y, z = d.T; return np.stack([x ** a * y ** b * z ** c_ for a in range(0, g + 1, 2) for b in range(g + 1) for c_ in range(g + 1) if a + b + c_ in (g - 1, g)], 1)


def lisa(n, F, PV, uv, ub, C, dy):
    """Troca a pele da cabeca por uma superficie lisa ajustada a forma original (sem nariz, olhos, boca nem orelhas) e um pescoco proprio."""
    import bmesh
    O = C + [0, 0, -38]; us = np.zeros(len(n), bool); us[F.ravel()] = True; X, Y, Z = n[:, 0], n[:, 1] - dy, n[:, 2]; ax_ = np.abs(X); cab = us & (PV == 1) & (Z > -215) & (ax_ < 330)
    bom = cab & (Z > -172) & ~((Z < -128) & (Y > -40)) & (ax_ < 189); fr = Y < 0
    bom &= ~(fr & (((ax_ - 96) / 92) ** 2 + (Z / 82) ** 2 < 1)) & ~(fr & ((X / 48) ** 2 + ((Z + 44) / 36) ** 2 < 1)) & ~(fr & ((X / 80) ** 2 + ((Z + 91) / 30) ** 2 < 1)) & ~((ax_ > 150) & (Y > -45) & (Y < 75) & (Z < 30) & (Z > -120))
    i = np.nonzero(bom)[0]; d = n[i] - O; r = np.linalg.norm(d, axis=1); d = d / r[:, None]
    # por baixo, onde estava o pescoco, a cabeca fecha arredondada
    rng = np.random.default_rng(3); e = uni(rng.normal(size=(9000, 3))); e = e[e[:, 2] < -.80]; re = np.minimum(128 / -e[:, 2], 175); dd = np.concatenate([d, e]); rr = np.r_[r, re]; w = np.r_[np.ones(len(r)), np.full(len(e), .15)]
    q = np.round(dd * 14).astype(int); _, inv, qt = np.unique(q, axis=0, return_inverse=True, return_counts=True); w = w / qt[inv.ravel()]  # cada zona pesa por igual
    B = _base(dd); w0 = w.copy(); R = np.eye(B.shape[1]) * 2e-4
    for _ in range(10): k = np.linalg.solve((B * w[:, None]).T @ B + R, (B * w[:, None]).T @ rr); er = rr - B @ k; w = w0 / (1 + (er / 5) ** 2)
    raio = lambda q: _base(uni(q)) @ k
    # queixo mais estreito e redondo do que a forma original, como no desenho; so a frente, para nao mexer nas orelhas nem na nuca
    LZ, LK = [-230, -170, -150, -120, -91, -50, 0], [.80, .80, .83, .885, .925, .965, 1.0]
    def dentro(p):
        kx = 1 - (1 - np.interp(p[:, 2], LZ, LK)) * (1 - suave(p[:, 1] - dy, -70, 40)); q = p * np.c_[1 / kx, np.ones(len(p)), np.ones(len(p))] - O; return np.linalg.norm(q, axis=1) < raio(q)
    alto = Z[i] > 60; print("cabeca lisa: erro mediano", round(float(np.median(np.abs(er[:len(r)]))), 2), "p95", round(float(np.quantile(np.abs(er[:len(r)]), .95)), 1), "debaixo do cabelo sai ate", round(float(-er[:len(r)][alto].min()), 1))
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1); E = uni(A([tuple(q.co) for q in bm.verts], "f8")); FE = A([[q.index for q in f.verts] for f in bm.faces]); bm.free()
    a_, b_ = np.zeros(len(E)), np.full(len(E), 420.0)
    for _ in range(20): m_ = (a_ + b_) / 2; d_ = dentro(O + E * m_[:, None]); a_ = np.where(d_, m_, a_); b_ = np.where(d_, b_, m_)
    rE = (a_ + b_) / 2; P = O + E * rE[:, None]; vol = (np.cross(P[FE[:, 1]] - P[FE[:, 0]], P[FE[:, 2]] - P[FE[:, 0]]) * E[FE[:, 0]]).sum(1); FE = FE if np.median(vol) > 0 else FE[:, ::-1]
    esconde = (P[:, 2] > 60) & (P[:, 1] - dy > 40); FE = FE[~esconde[FE].all(1)]  # tapado pelo cabelo
    # pescoco
    m = us & (PV == 1) & (Z < -190) & (Z > -262) & (ax_ < 120); my = float(np.median(Y[m])) + dy; rx, ry = float(np.quantile(ax_[m], .90)) - 3, 0; ry = rx * .92; my = max(my, dy + 8); NA, zs = 40, np.linspace(-118, -285, 14); an = np.arange(NA) * 2 * np.pi / NA
    T = np.concatenate([np.c_[rx * (1 + .42 * suave(-z, 205, 275)) * np.cos(an), my + 4 + ry * (1 + .42 * suave(-z, 205, 275)) * np.sin(an), np.full(NA, z)] for z in zs]); FT = A([q for a in range(len(zs) - 1) for b in range(NA) for q in ((a * NA + b, (a + 1) * NA + b, (a + 1) * NA + (b + 1) % NA), (a * NA + b, (a + 1) * NA + (b + 1) % NA, a * NA + (b + 1) % NA))]); print("pescoco", round(float(rx), 1), round(float(ry), 1))
    fica = ~cab[F].any(1); n0 = len(n); F2 = np.concatenate([F[fica], FE + n0, FT + n0 + len(P)])
    return np.concatenate([n, P, T]), F2, np.r_[PV, np.ones(len(P) + len(T), PV.dtype)], np.concatenate([uv[fica], np.broadcast_to(ub, (len(FE) + len(FT), 3, 2))]), (O, dentro, 2 * 1729)


def orelha(sg, dy):
    """Orelha inteira num disco denso: helice, anti-helice, concha, trago e lobulo. A frente da base entra no cranio."""
    o = A([sg * 193, 14 + dy, -46]); up = uni(A([sg * .16, .24, 1])); fora = uni(A([sg * .80, .60, 0]) - up * (A([sg * .80, .60, 0]) @ up)); nf = np.cross(fora, up) * sg; m = 72; t = np.arange(m) * 2 * np.pi / m
    ct, st = np.cos(t), np.sin(t); rx = 39 + 7 * np.exp(-((np.angle(np.exp(1j * (t - .85)))) / .75) ** 2) - 11 * suave(-st, .15, 1); rz = 57 + 5 * suave(st, 0, 1)
    ang = lambda c, l: np.exp(-(np.abs(np.angle(np.exp(1j * (t - c)))) / l) ** 4); g2 = lambda x, z, cx, cz, sx, sz: np.exp(-((x - cx) / sx) ** 2 - ((z - cz) / sz) ** 2)
    vira = ang(.55, 1.75); anti = ang(.10, 1.25); r = []
    def alt(q):
        """Relevo do pavilhao: q = distancia ao meio (0..1)."""
        x, z = q * ct, q * st; h = 7.5 * vira * np.exp(-((q - .90) / .085) ** 2) - 4.0 * vira * np.exp(-((q - .73) / .085) ** 2) + 4.5 * anti * np.exp(-((q - .53) / .11) ** 2)
        h = h - 15 * g2(x, z, -.16, -.10, .34, .36) - 4 * g2(x, z, .12, .46, .20, .13) + 8 * g2(x, z, -.66, -.16, .15, .19) + 4 * g2(x, z, -.16, -.56, .20, .13) + 3 * g2(x, z, -.34, .20, .26, .08) + 3.5 * g2(x, z, -.12, -.84, .32, .18)
        return h
    pt = lambda q, h: o + np.outer(rx * ct * q - 3 * (1 - q), fora) + np.outer(rz * st * q - 4 * (1 - q), up) + np.outer(h, nf)
    for q in (.07, .15, .23, .31, .38, .45, .52, .58, .64, .70, .76, .81, .86, .905, .945, .975): r.append(pt(q, alt(q)))
    b = alt(.975)
    for q, k, h in ((.995, .8, -1.5), (1.0, .45, -4), (.985, .15, -7), (.94, 0, -10), (.86, 0, -14), (.74, 0, -20), (.60, 0, -30), (.48, 0, -44)): r.append(pt(q, b * k + h))
    r = np.concatenate([[pt(0.0, alt(0.0))[0]]] + r); k = len(r) // m; f = [(0, 1 + j, 1 + (j + 1) % m) for j in range(m)]
    for i in range(k - 1):
        for j in range(m): p, q, s, w = 1 + i * m + j, 1 + i * m + (j + 1) % m, 1 + (i + 1) * m + (j + 1) % m, 1 + (i + 1) * m + j; f += [(p, w, s), (p, s, q)]
    f = A(f); return r, f if sg > 0 else f[:, ::-1]


def _tubo(P, R, lados, nn):
    """Mecha redonda e fechada ao longo de P, sem torcer: a secao acompanha a curva."""
    t = uni(np.gradient(P, axis=0)); y = np.zeros_like(P); y[0] = uni(np.cross(t[0], nn[0]) + 1e-6)
    for i in range(1, len(P)): y[i] = uni(y[i - 1] - t[i] * (y[i - 1] @ t[i]))
    z = np.cross(y, t); a = np.arange(lados) * 2 * np.pi / lados
    v = (P[:, None] + R[:, None, None] * (np.cos(a)[None, :, None] * y[:, None] + np.sin(a)[None, :, None] * z[:, None])).reshape(-1, 3); m = len(P); f = []; uv = []; d = 1 / lados
    for i in range(m - 1):
        for j in range(lados): p, q, s, w = i * lados + j, i * lados + (j + 1) % lados, (i + 1) * lados + (j + 1) % lados, (i + 1) * lados + j; f += [(p, q, s), (p, s, w)]; x, y = j * d, i / m; uv += [[(x, y), (x + d, y), (x + d, y + 1 / m)], [(x, y), (x + d, y + 1 / m), (x, y + 1 / m)]]
    v = np.concatenate([v, [P[0] - t[0] * R[0] * .5, P[-1] + t[-1] * R[-1] * .5]]); f += [(m * lados, (j + 1) % lados, j) for j in range(lados)] + [(m * lados + 1, (m - 1) * lados + j, (m - 1) * lados + (j + 1) % lados) for j in range(lados)]; return v, A(f)[:, ::-1], np.concatenate([A(uv), np.zeros((2 * lados, 3, 2))])[:, ::-1]


def fios(K, chapeu=False):
    """Cabelo: [(nome, material, pontos, faces, balanco 0..1, uv por canto)]. Debaixo do chapeu so ficam os cachos que espreitam."""
    sup, C, dy = K["sup"], K["C"], K["dy"]; rng = np.random.default_rng(7); LD = 9; H = LINHA + [0, dy, 0]; H = np.concatenate([H, (H * [-1, 1, 1])[-2:0:-1]]); NA, NR = 120, 24
    ax = uni(A([0, .25, .97])); d = uni(H - C); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.concatenate([d, d[:1]]), axis=0), axis=1))]; g = np.linspace(0, s[-1], NA, endpoint=False); dd = np.concatenate([d, d[:1]]); rim = np.stack([np.interp(g, s, dd[:, i]) for i in range(3)], 1)
    for _ in range(2): rim = .5 * rim + .25 * (np.roll(rim, 1, 0) + np.roll(rim, -1, 0))
    rim = uni(rim); om = np.arccos(np.clip(rim @ ax, -1, 1))[:, None]; P, B = [], []
    for k in np.r_[1, .992, .975, .945, np.linspace(.90, .03, NR - 4)]:
        q = (np.sin((1 - k) * om) * ax + np.sin(k * om) * rim) / np.sin(om); p, nn = sup(q); alto = suave(p[:, 2], 95, 190); esp = (3.5 + 5 * suave(1 - k, 0, .12) + 13 * alto * suave(1 - k, .03, .2)) * suave(1 - k, -.004, .02) - 2.5 * (k > .999)
        ang = np.arange(NA); esp = esp + suave(1 - k, .02, .1) * (1 - alto) * 1.1 * np.sin(ang * 2.4 + 9 * k + 2 * np.sin(ang * .7)); P.append(p + uni(q) * esp[:, None])
    v = np.concatenate(P + [[P[-1].mean(0)]]); f = []; uv = []
    for i in range(len(P) - 1):
        for j in range(NA): a, b, c_, e = i * NA + j, i * NA + (j + 1) % NA, (i + 1) * NA + (j + 1) % NA, (i + 1) * NA + j; f += [(a, b, c_), (a, c_, e)]; x, y = j / NA * 6, i / 8; uv += [[(x, y), (x + 6 / NA, y), (x + 6 / NA, y + .125)], [(x, y), (x + 6 / NA, y + .125), (x, y + .125)]]
    f += [((len(P) - 1) * NA + j, (len(P) - 1) * NA + (j + 1) % NA, len(v) - 1) for j in range(NA)]; uv += [[(0, 0)] * 3] * NA; pecas = [("Cabelo_curto", "cabelo_curto", v, A(f), np.zeros(len(v)), A(uv, "f8"))]
    # cachos: raizes espalhadas em cima, corrente para a esquerda do menino e para a frente
    raizes = []; cand = uni(rng.normal(size=(9000, 3)) * [1, 1, .8] + [0, .05, .9]); cp, _ = sup(cand); cp = cp - [0, dy, 0]
    lim = 118 + 44 * suave(cp[:, 1], -40, 190) + 12 * suave(-cp[:, 0], 0, 150); bom = (cp[:, 2] > lim) & (cp[:, 1] > -132 + .0012 * cp[:, 0] ** 2) & (cp[:, 2] > 176 - .0011 * cp[:, 0] ** 2 - 60 * suave(cp[:, 1], -130, -60)); cp = cp[bom]
    for q in cp:
        if all(np.linalg.norm(q - r) > 35 for r in raizes): raizes.append(q)
    vs, fs, bs, us, n0 = [], [], [], [], 0; raizes = sorted(raizes, key=lambda q: -q[1])
    def mecha(r, larg, comp, voltas, fase, mao, cai=0., flui=None, sobe=12):
        nonlocal n0
        m = 16; p = A(r, "f8") + [0, dy, 0]; S = np.linspace(0, 1, m); base, nor, dirs = [], [], []
        for i in range(m):
            q, nn = sup(p - C); q, nn = q[0], uni(q[0] - C); x, y = q[0], q[1] - dy; w = flui if flui is not None else A([.95, -.30 + .80 * float(suave(y, -40, 170)), .25 * float(suave(-y, 60, 130))]); w = A(w, "f8") + A([0, 0, -1]) * cai * S[i]; w = uni(w - nn * (w @ nn)); base.append(q); nor.append(nn); dirs.append(w); p = q + w * comp / (m - 1)
        base, nor, dirs = A(base), A(nor), A(dirs); lad = np.cross(nor, dirs); ang = fase + mao * voltas * 2 * np.pi * S; rh = larg * (.55 + .45 * S)
        P = base + nor * (sobe + 16 * np.sin(np.pi * np.clip(S * .8 + .1, 0, 1)) + rh * .75 * np.sin(ang))[:, None] + lad * (rh * np.cos(ang))[:, None]; Rr = larg * np.minimum(np.sin(np.pi * (.12 + .5 * np.minimum(S / .45, 1))) ** .8, np.sqrt(np.clip(1.02 - np.clip((S - .5) / .5, 0, 1) ** 1.9, 0, 1)) * .98)
        v_, f_, u_ = _tubo(P, Rr, LD, nor); vs.append(v_); fs.append(f_ + n0); us.append(u_); bs.append(np.r_[np.repeat(suave(S, .1, 1), LD), 0, 1]); n0 += len(v_)
    if not chapeu:
        for i, r in enumerate(raizes): fr = float(suave(-r[1], 20, 130)); mecha(r, 13.5 + 7 * rng.random() + 2 * fr, 72 + 28 * rng.random() + 14 * fr, .95 + .5 * rng.random(), rng.random() * 6.28, 1 if i % 3 else -1)
        for r, w, cp_, fl in (((98, -120, 176), 14, 74, (.75, -.2, -.6)), ((122, -104, 150), 13, 70, (.45, -.1, -.9)), ((64, -136, 192), 14, 70, (.95, -.15, -.35)), ((140, -78, 134), 12, 56, (.2, .1, -1))): mecha(r, w, cp_, 1.2, .6 + r[0] * .03, 1, .3, fl, 8)
    else:
        for r, w, cp_, fl in (((70, -160, 150), 13, 66, (.8, -.2, -.6)), ((104, -142, 142), 13, 70, (.55, -.1, -.8)), ((134, -116, 128), 12, 62, (.3, .1, -1)), ((32, -170, 154), 12, 52, (.9, -.2, -.4)), ((-104, -142, 142), 11, 44, (.3, -.1, -.8))): mecha(r, w, cp_, 1.2, .6 + r[0] * .03, 1, .3, fl, -1)
    pecas.append(("Cabelo", "cabelo", np.concatenate(vs), np.concatenate(fs), np.concatenate(bs), np.concatenate(us))); print("cabelo: cachos", len(vs), "triangulos", sum(len(q[3]) for q in pecas))
    return pecas
