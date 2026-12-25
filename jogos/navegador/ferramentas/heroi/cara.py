"""Cara com volume: pele limpa, palpebras sobre globos, labios, boca por dentro, dentes, lingua, sobrancelhas e as formas de expressao.
Unidades da cara: origem a meio dos olhos; X para a esquerda do menino, Z para cima, Y para tras; 1 = um pixel do desenho dos 7 anos.
Assim as mesmas medidas servem as quatro idades, que partilham a cabeca."""
import math, numpy as np
A = np.array
OX, RO = 96, 72                     # afastamento e raio dos globos
FURO_O, FURO_B = (66, 58), (74, 33)  # elipses onde a pele original sai
IRIS, QUADRO = 18, 64               # quanto a iris olha para dentro; meia largura do quadro pintado em `rosto.js`
ZB = -91                            # altura da boca
ABRE = .24                          # abertura do queixo em radianos; o mesmo valor em `rosto.js`
FORMAS = ["abrir", "sorriso", "triste", "redonda", "sobe", "brava", "riso", "arregala", "pisca1E", "pisca2E", "pisca1D", "pisca2D"]
suave = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, "f8") - a) / (b - a), 0, 1))
gau = lambda X, Z, x, z, sx, sz: np.exp(-((X - x) / sx) ** 2 - ((Z - z) / sz) ** 2)


def base(X, Z):
    X, Z = np.asarray(X) / 200, np.asarray(Z) / 200
    return np.stack([X ** (2 * i) * Z ** j for i in range(4) for j in range(6) if 2 * i + j <= 7], -1)


def pele(n, nor, PV, lisa=None):
    """Superficie lisa e simetrica da cara, ajustada so a pele boa (sem olhos, nariz, boca, pestanas)."""
    X, Y, Z = n.T; k = (PV == 1) & (nor[:, 1] < -.3) & (np.abs(X) < 188) & (Z > -160) & (Z < 135)
    for s in (-1, 1): k &= ((X - s * OX) / 78) ** 2 + (Z / 70) ** 2 > 1
    k &= (X / 34) ** 2 + ((Z + 46) / 26) ** 2 > 1; k &= (X / 62) ** 2 + ((Z - ZB) / 24) ** 2 > 1; k &= ~((np.abs(np.abs(X) - 102) < 62) & (np.abs(Z - 85) < 22))
    k &= Y < np.median(Y[k]) + 90; i = np.nonzero(k)[0]; B = base(X[i], Z[i]); w = np.ones(len(i)); R = np.eye(B.shape[1]) * 1e-3
    for _ in range(12):
        c = np.linalg.solve((B * w[:, None]).T @ B + R, (B * w[:, None]).T @ Y[i]); e = np.abs(Y[i] - B @ c); w = 1 / (1 + (e / 4) ** 2)
    print("cara: pontos", len(i), "desvio mediano", round(float(np.median(e)), 2))
    liso = lambda X, Z: base(X, Z) @ c
    if lisa:  # a mesma superficie da cabeca, lida numa grelha de 3 em 3
        O, raio, _ = lisa; gx, gz = np.arange(0, 214, 3.0), np.arange(-184, 160, 3.0); X_, Z_ = np.meshgrid(gx, gz); a, b = np.full(X_.size, -420.0), np.full(X_.size, O[1])
        for _ in range(18): m = (a + b) / 2; den = raio(np.c_[X_.ravel(), m, Z_.ravel()]); b = np.where(den, m, b); a = np.where(den, a, m)
        G = ((a + b) / 2).reshape(X_.shape)
        def liso(X, Z):
            X, Z = np.broadcast_arrays(np.abs(np.asarray(X, "f8")), np.asarray(Z, "f8")); i, j = np.clip((Z + 184) / 3, 0, len(gz) - 1.001), np.clip(X / 3, 0, len(gx) - 1.001); i0, j0 = i.astype(int), j.astype(int); p, q = i - i0, j - j0
            return (G[i0, j0] * (1 - q) + G[i0, j0 + 1] * q) * (1 - p) + (G[i0 + 1, j0] * (1 - q) + G[i0 + 1, j0 + 1] * q) * p
    def f(X, Z):
        X, Z = np.asarray(X, "f8"), np.asarray(Z, "f8"); y = liso(X, Z)
        bola = (X / 25) ** 2 + ((Z + 46) / np.where(Z > -46, 21, 19)) ** 2; y = y - 24 * np.exp(-bola ** 1.7) - 4 * gau(X, Z, 0, -16, 15, 30)                                   # nariz
        y = y - sum(6 * gau(X, Z, s * 23, -52, 9, 9) for s in (-1, 1)) - sum(9 * gau(X, Z, s * 100, -86, 46, 36) for s in (-1, 1))  # asas e bochechas
        return y - 6 * gau(X, Z, 0, -140, 40, 20)            # orbitas e queixo
    return f


def campo(X, Y, Z, f, p):
    """Quanto a pele em volta anda com cada expressao."""
    g = lambda k: p.get(k, 0); d = np.zeros((len(X), 3)); ax, s = np.abs(X), np.sign(X); fr = 1 - suave(Y - f(np.clip(X, -190, 190), np.clip(Z, -165, 130)), 12, 95)
    desce = suave(-(Z - ZB), -12, 12) * (1 - .30 * suave(-Z, 125, 168)) * (1 - suave(-Z, 166, 212)) * (1 - suave(ax, 55, 165)) * fr
    d[:, 2] -= 32 * g("abrir") * desce; d[:, 1] += 6 * g("abrir") * desce
    boch = gau(ax, Z, 84, -62, 32, 26) * fr; canto = gau(ax, Z, 68, ZB, 22, 20) * fr
    d[:, 2] += g("sorriso") * (10 * boch + 9 * canto); d[:, 1] -= g("sorriso") * 7 * boch; d[:, 0] += s * g("sorriso") * 9 * canto
    d[:, 2] -= g("triste") * (15 * canto - 5 * gau(X, Z, 0, ZB - 26, 34, 14) * fr); d[:, 0] -= s * g("redonda") * 11 * canto; d[:, 1] -= g("redonda") * 5 * gau(X, Z, 0, ZB, 50, 30) * fr
    d[:, 2] += g("riso") * 8 * gau(ax, Z, 97, -52, 40, 22) * fr; d[:, 1] -= g("riso") * 4 * gau(ax, Z, 97, -52, 40, 22) * fr
    testa = gau(ax, Z, 100, 84, 55, 20) * fr; d[:, 2] += testa * (9 * g("sobe") - 5 * g("brava")) + 7 * g("triste") * gau(ax, Z, 52, 88, 26, 18) * fr; return d


def labio(c, cima, p):
    """Borda da boca: c = cos do angulo (-1..1). Devolve X, Z."""
    g = lambda k: p.get(k, 0); r = g("redonda"); q = c * c; s = np.clip(1 - np.abs(c) ** 2.6, 0, 1) ** .62; o = np.sqrt(np.clip(1 - q, 0, 1))  # `redonda` passa do sorriso fechado a um O: elipse, cantos ao nivel do meio
    larg = 50 + 12 * g("sorriso") - 27 * r - 2 * g("abrir"); z = ZB + (q * 8 - (1 - q) * 7) * (1 - r) - 2 * r + q * (9 * g("sorriso") - 26 * g("triste")) + (1 - q) * (14 * g("triste") - 3 * g("sorriso"))
    return c * larg, np.where(cima, z + s * (.3 + 6 * g("abrir")) + o * 14 * r, z - s * (.3 + 44 * g("abrir")) - o * 17 * r)


def palpebra(c, cima, lado, p):
    """Borda da palpebra em relacao ao centro do olho."""
    e = "E" if lado > 0 else "D"; g = lambda k: p.get(k, 0); pis = max(g("pisca1" + e) * .5, g("pisca2" + e)); fora = c * lado; q = 1 - c * c
    s = np.clip(1 - np.abs(c) ** 2.5, 0, 1); zu = 43 * s ** .58 + 7 * g("arregala") * s - g("riso") * 5 * s - g("brava") * s * (9 - 7 * fora) - g("triste") * s * (3 + 6 * fora); zl = -38 * s ** .64 - 4 * g("arregala") * s + g("riso") * 17 * q; zc = -17 * q
    return c * 52, 2 * fora + np.where(cima, zu + (zc - zu) * pis, zl + (zc + 1.5 - zl) * pis)


def contorno(F, fica, zona):
    """Maior volta fechada de arestas livres dentro de `zona`."""
    T = F[fica]; e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); m = int(F.max()) + 1; dir_ = e[:, 0].astype("i8") * m + e[:, 1]; inv = e[:, 1].astype("i8") * m + e[:, 0]
    so = e[~np.isin(dir_, inv)]; so = so[zona[so].all(1)]; prox = {}
    for a, b in so: prox.setdefault(int(a), []).append(int(b))
    maus = [a for a, l in prox.items() if len(l) > 1]; melhor = []; vistos = set()
    for a in prox:
        if a in vistos: continue
        l, x = [], a
        while x in prox and x not in vistos: vistos.add(x); l.append(x); x = prox[x][0]
        if x == a and len(l) > len(melhor): melhor = l
    return melhor, maus


def sobrancelha(u):
    """Linha do meio da sobrancelha: u = 0 junto ao nariz, 1 na ponta."""
    return 50 + 104 * u, 94 + 9 * np.sin(np.pi * u * .8) - 40 * u ** 2.2


def us0(F, m): u = np.zeros(m, bool); u[F.ravel()] = True; return u


def placa(n, F, livre, passos=1500):
    """Muda `n` nos pontos `livre` para o minimo de |L x|^2 (gradiente conjugado)."""
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); e = np.unique(np.sort(e, 1), axis=0); e = np.concatenate([e, e[:, ::-1]])
    lin = livre.copy(); lin[e[livre[e[:, 1]], 0]] = True; lin = np.nonzero(lin)[0]; onde = np.full(len(n), -1); onde[lin] = np.arange(len(lin)); liv = np.nonzero(livre)[0]; ps = np.full(len(n), -1); ps[liv] = np.arange(len(liv))
    e = e[onde[e[:, 0]] >= 0]; a, b = onde[e[:, 0]], e[:, 1]; w = (1 / np.bincount(a, minlength=len(lin)))[a]; ml, mv = len(lin), len(liv); nl = ps[b] >= 0; an, bn, wn = a[nl], ps[b[nl]], w[nl][:, None]; pl = ps[lin]; dl = pl >= 0
    soma = lambda i, x, k: np.stack([np.bincount(i, x[:, j], k) for j in range(3)], 1)
    def Lx(x): r = soma(an, wn * x[bn], ml); r[dl] -= x[pl[dl]]; return r
    def Lt(y): r = soma(bn, wn * y[an], mv); r[pl[dl]] -= y[dl]; return r
    rh = -soma(a[~nl], w[~nl][:, None] * n[b[~nl]], ml); rh[~dl] += n[lin[~dl]]; x = n[liv].copy(); r = Lt(rh - Lx(x)); p = r.copy(); q2 = (r * r).sum(0); q0 = q2.max()
    for it in range(passos):
        q = Lt(Lx(p)); al = q2 / np.maximum((p * q).sum(0), 1e-30); x += al * p; r -= al * q; novo = (r * r).sum(0)
        if novo.max() < 1e-9 * q0: break
        p = r + novo / np.maximum(q2, 1e-30) * p; q2 = novo
    print("cara: placa", mv, "pontos,", it, "passos, muda ate", round(float(np.linalg.norm(x - n[liv], axis=1).max()), 1)); n[liv] = x


def tubo(P, R, n=8, achata=1):
    """Fio ao longo de P (m,3) com raio R; devolve pontos e faces."""
    t = np.gradient(P, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); y = np.cross(t, [0, 0, 1.0]); y /= np.maximum(np.linalg.norm(y, axis=1, keepdims=True), 1e-6); z = np.cross(y, t); a = np.arange(n) * 2 * np.pi / n
    return (P[:, None] + R[:, None, None] * (np.cos(a)[None, :, None] * y[:, None] * achata + np.sin(a)[None, :, None] * z[:, None])).reshape(-1, 3)


def grelha(m, n, volta=True): return [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m - 1) for j in range(n if volta else n - 1)]


def fazer(v, F, uv, PV, cx, cz, U, Uz, bico=False, lisa=None):
    """Devolve malha nova do corpo, deslocamentos das formas e as pecas soltas (nome, material, osso, pontos, faces, uv, formas)."""
    n = np.c_[(v[:, 0] - cx) / U, v[:, 1] / U, (v[:, 2] - cz) / Uz]; mundo = lambda q: np.c_[q[:, 0] * U + cx, q[:, 1] * U, q[:, 2] * Uz + cz]; vec = lambda d: d * [U, U, Uz]
    def normais(n, F):
        t = np.cross(n[F[:, 1]] - n[F[:, 0]], n[F[:, 2]] - n[F[:, 0]]); r = np.zeros_like(n)
        for k in range(3): np.add.at(r, F[:, k], t)
        return r / np.maximum(np.linalg.norm(r, axis=1, keepdims=True), 1e-9)
    nor = normais(n, F); f0 = pele(n, nor, PV, lisa); X, Y, Z = n.T
    # o olho acompanha a curva da cara (como nos desenhos animados): nem buraco a volta, nem chapado de lado; a iris anda por cima dele
    gu, gw = np.meshgrid(np.linspace(-56, 56, 15), np.linspace(-46, 46, 13)); gu, gw = gu.ravel(), gw.ravel(); QB = lambda u, w: np.stack([np.ones_like(u), u, w, u * u, u * w, w * w], -1); qc = np.linalg.lstsq(QB(gu, gw), f0(OX + gu, gw), rcond=None)[0]; print("cara: olho na curva, desvio", round(float(np.abs(QB(gu, gw) @ qc - f0(OX + gu, gw)).max()), 1))
    def tela(x, z, s):
        u = np.asarray(x, "f8") * s - OX; z = np.asarray(z, "f8"); r = np.hypot(u, z); return QB(u, z) @ qc + 5 - 13 * (1 - (r / 60) ** 2) + .02 * np.maximum(r - 72, 0) ** 2
    yc = float(tela(OX, 0.0, 1)) + RO
    def casca(x, z, s, r): return tela(x, z, s) - (r - RO)
    def f(X, Z):
        """A pele passa por cima dos globos."""
        X, Z = np.asarray(X, "f8"), np.asarray(Z, "f8"); y = f0(X, Z); r = np.hypot(np.abs(X) - OX, Z); g = np.where(r < 110, casca(np.abs(X), Z, 1, RO + 3.5), 1e4); h = np.clip(.5 + (g - y) / 16, 0, 1); return g * (1 - h) + y * h - 5 * h * (1 - h)
    fy = f(np.clip(X, -192, 192), np.clip(Z, -175, 140))
    rr = ((np.abs(X) / 194) ** 2.7 + (np.abs(Z + 16) / 160) ** 2.7) ** (1 / 2.7); m = (PV == 1) * (1 - suave(rr, .62, .86)) * np.where(rr < .8, 1, 1 - suave(np.abs(Y - fy), 12, 34)) * np.where(rr < .8, 1, suave(-nor[:, 1], 0, .35)) * (np.abs(Y - fy) < 48); n[:, 1] = Y + (fy - Y) * m
    perto = (PV == 1) & (np.abs(Y - fy) < 48) & (rr < 1); furos = [("O", s, s * (OX - 6), 0, *FURO_O) for s in (1, -1)] + [("B", 0, 0, ZB, *FURO_B)]
    # a pele do meio da cara sai toda; entra uma malha regular, com aneis a volta dos olhos e da boca
    fica = ~(perto & (rr < .87))[F].any(1)
    lab = np.arange(len(v)); T = F[fica]; e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    for _ in range(400):
        a_ = lab.copy(); np.minimum.at(lab, e[:, 0], lab[e[:, 1]]); np.minimum.at(lab, e[:, 1], lab[e[:, 0]]); lab = lab[lab]
        if (a_ == lab).all(): break
    cont = np.bincount(lab[T[:, 0]], minlength=len(v)); fica &= ~(perto & (cont[lab] < 400))[F].any(1); todos = np.ones(len(v), bool)
    for _ in range(40):
        l, maus = contorno(F, fica, todos & (rr < (1.7 if lisa is None else 1.1)) & (np.arange(len(v)) < len(v) - (lisa[2] if lisa else 0)) & (Y < np.median(fy[perto]) + 260))
        orelha = fica & np.isin(F, l).all(1)  # triangulos so com pontos do contorno: dentes que dobram ao alisar
        if not maus and not orelha.any(): break
        fica &= ~(np.isin(F, maus).any(1) | orelha)
    print("cara: volta", len(l), "maus", len(maus)); l = A(l); assert len(l) > 40, len(l); pel = PV[l] == 1
    # faixa entre a cara nova e o resto: alisa so a pele, para nao ficarem picos nem dobras
    T = F[fica]; e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); e = e[np.argsort(e[:, 0], kind="stable")]; q0, i0 = np.unique(e[:, 0], return_index=True); gr = np.diff(np.r_[i0, len(e)])[:, None]
    w = (PV == 1) * (1 - suave(rr, 1.0, 1.35)) * (1 - suave(Y, yc + 40, yc + 130)) * (1 - suave(np.abs(X), 200, 225)); w = w[q0][:, None]
    na = np.isin(q0, l)[:, None]
    for i in range(30):
        n[q0] += (.6, -.63)[i % 2] * w * ~na * (np.add.reduceat(n[e[:, 1]], i0, axis=0) / gr - n[q0])
        if i < 8: q = .6 * n[l] + .2 * (np.roll(n[l], 1, 0) + np.roll(n[l], -1, 0)); n[l[pel]] = q[pel]
    resto = n[l, 1] - f(n[l, 0], n[l, 2]); resto = np.clip(resto, -45, 45)
    def fr(x, z):
        """Pele nova: acaba exatamente na altura da antiga."""
        d = np.sqrt((x[:, None] - n[l, 0][None]) ** 2 + (z[:, None] - n[l, 2][None]) ** 2); k = 1 / (d + 1) ** 3; return f(x, z) + (k @ resto) / k.sum(1) * (1 - suave(d.min(1), 0, 62)) * (1 - suave(RO + 22 - np.hypot(np.abs(x) - OX, z), 0, 14) * .75)
    from mathutils.geometry import delaunay_2d_cdt; from mathutils import Vector
    pts = [n[l][:, [0, 2]]]; NV = {"O": 52, "B": 60}
    for tipo, s, x0, z0, a, b in furos:
        for i, r in enumerate((1, 1.13, 1.28, 1.46)): t = -np.arange(NV[tipo]) * 2 * np.pi / NV[tipo] + (i % 2) * np.pi / NV[tipo] + .001; pts.append(np.c_[x0 + a * r * np.cos(t), z0 + b * r * np.sin(t)])
    ex_ = lambda q, k=1.0: np.min([np.hypot((q[:, 0] - x0) / a, (q[:, 1] - z0) / b) for _, _, x0, z0, a, b in furos], 0) >= k
    def poligono(q, P):
        d = np.zeros(len(q), bool); P2 = np.roll(P, -1, 0)
        for (x1, z1), (x2, z2) in zip(P, P2): c = (z1 > q[:, 1]) != (z2 > q[:, 1]); d ^= c & (q[:, 0] < (x2 - x1) * (q[:, 1] - z1) / (z2 - z1 if z2 != z1 else 1e-9) + x1)
        return d
    gx, gz = np.meshgrid(np.arange(-38, 39, 3.8), np.arange(-74, -14, 3.5)); gx = gx + (np.arange(len(gx)) % 2)[:, None] * 1.9; pts.append(np.c_[gx.ravel(), gz.ravel()]); gx, gz = np.meshgrid(np.arange(-180, 181, 8.5), np.arange(-180, 150, 7.4)); gx = gx + (np.arange(len(gx)) % 2)[:, None] * 4.25; pts.append(np.c_[gx.ravel(), gz.ravel()]); L0 = len(l); borda = pts[0]; bons = [borda]; ini = {}
    for i, q in enumerate(pts[1:]):
        anel = i % 4 if i < 12 else 9
        if anel == 0: ini[i // 4] = sum(map(len, bons)); bons.append(q); continue
        ja = np.concatenate(bons); ok = poligono(q, borda) & ex_(q, 1.06); d = np.sqrt(((q[:, None] - ja[None]) ** 2).sum(-1)).min(1); bons.append(q[ok & (d > (2.6 if i == 12 else 5.2))])
    P = np.concatenate(bons); lig = [(i, (i + 1) % L0) for i in range(L0)]
    for i, (tipo, *_r) in enumerate(furos): lig += [(ini[i] + j, ini[i] + (j + 1) % NV[tipo]) for j in range(NV[tipo])]
    vo_, _, fo_, ov, _, _ = delaunay_2d_cdt([Vector(q) for q in P], lig, [], 0, 1e-5); vo_ = A([tuple(q) for q in vo_]); fo_ = A([q for q in fo_ if len(q) == 3]); de = A([q[0] if q else -1 for q in ov]); cruza = np.nonzero(de < 0)[0]; de[cruza] = len(P) + np.arange(len(cruza)); P = np.concatenate([P, vo_[cruza]]); print("cara: cruzamentos no contorno", len(cruza), [tuple(np.round(q)) for q in vo_[cruza][:6]])
    c_ = vo_[fo_].mean(1); fo_ = de[fo_[poligono(c_, borda) & ex_(c_, .999)]]; ar = (P[fo_[:, 1]] - P[fo_[:, 0]]); br = (P[fo_[:, 2]] - P[fo_[:, 0]]); vira = ar[:, 0] * br[:, 1] - ar[:, 1] * br[:, 0] < 0; fo_[vira] = fo_[vira][:, ::-1]
    n0_ = len(v); Pn = P[L0:]; idn = np.r_[l, np.arange(n0_, n0_ + len(Pn))]; velho = np.nonzero(perto)[0]; pv_ = v.copy(); viz_ = velho[np.concatenate([((Pn[i:i + 400, None] - np.c_[X, Z][velho][None]) ** 2).sum(-1).argmin(1) for i in range(0, len(Pn), 400)])]
    uvs = uv.reshape(-1, 3, 2); uvv = np.zeros((len(v), 2)); uvv[F.ravel()] = uvs.reshape(-1, 2); FN = idn[fo_]; ori = np.r_[np.arange(n0_), viz_]; uvn = uvv[ori[FN]]; larga = np.ptp(uvn, axis=1).max(1) > .03; uvn[larga] = uvn[larga][:, :1]
    Tq = F[fica]; Tq = Tq[(rr[Tq] < 1.1).all(1) & (PV[Tq] == 1).all(1) & (Y[Tq] < yc + 40).all(1)]; q = np.cross(n[Tq[:, 1]] - n[Tq[:, 0]], n[Tq[:, 2]] - n[Tq[:, 0]]); print("cara: viradas na faixa", int((q[:, 1] > 0).sum()), "de", len(Tq))
    print("cara: contorno", L0, "malha nova", len(Pn), "pontos", len(FN), "faces")
    n = np.concatenate([n, np.c_[Pn[:, 0], fr(Pn[:, 0], Pn[:, 1]), Pn[:, 1]]]); F = np.concatenate([F[fica], FN]); uv = np.concatenate([uvs[fica], uvn]).reshape(-1, 2); PV = np.r_[PV, np.ones(len(Pn), PV.dtype)]; v = n; fica = np.ones(len(F), bool)
    rr = ((np.abs(n[:, 0]) / 194) ** 2.7 + (np.abs(n[:, 2] + 16) / 160) ** 2.7) ** (1 / 2.7); perto = (np.arange(len(n)) >= n0_) | (PV == 1) & (np.abs(n[:, 1] - f(np.clip(n[:, 0], -192, 192), np.clip(n[:, 2], -175, 140))) < 48) & (rr < 1); us_ = np.zeros(len(n), bool); us_[F.ravel()] = True; perto &= us_
    # costura: alisa por igual pele nova e antiga, longe dos furos
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); e = np.unique(np.sort(e, 1), axis=0); e = np.concatenate([e, e[:, ::-1]]); e = e[np.argsort(e[:, 0], kind="stable")]; q0, i0 = np.unique(e[:, 0], return_index=True); gr = np.diff(np.r_[i0, len(e)])[:, None]
    lg = np.min([np.hypot((n[:, 0] - x0) / a, (n[:, 2] - z0) / b) for _, _, x0, z0, a, b in furos], 0); w = (PV == 1) * suave(rr, .60, .80) * (1 - suave(rr, 1.12, 1.4)) * suave(lg, 1.0, 1.4) * (1 - suave(n[:, 1], yc + 60, yc + 140)); w = w[q0][:, None]
    for i_ in range(90): n[q0] += (.6, -.63)[i_ % 2] * w * (np.add.reduceat(n[e[:, 1]], i0, axis=0) / gr - n[q0])
    # faixa entre a cara nova e os lados da cabeca: superficie mais lisa possivel que encosta as duas (placa fina), sem degrau na maca do rosto
    ax_ = np.abs(n[:, 0]); yf_ = yc - RO; livre = us0(F, len(n)) & (PV == 1) & (rr > .66) & (lg > 1.5) & (n[:, 1] < yf_ + 215) & (ax_ < 214) & (n[:, 2] < 118) & (n[:, 2] > -150) & (ax_ > 60)
    if lisa is None: placa(n, F, livre)
    if bico:  # crista debaixo do queixo, defeito da forma original
        w = (PV == 1) * (1 - suave(np.abs(n[:, 0]), 60, 95)) * suave(-n[:, 2], 128, 150) * (1 - suave(-n[:, 2], 215, 245)) * (1 - suave(n[:, 1], yc + 20, yc + 90)); w = w[q0][:, None]
        for i_ in range(70): n[q0] += .6 * w * (np.add.reduceat(n[e[:, 1]], i0, axis=0) / gr - n[q0])
    kc = np.nonzero(perto | (np.arange(len(n)) >= n0_))[0]
    def alt(x, z):
        """Altura real da pele acabada."""
        d = (x[:, None] - n[kc, 0][None]) ** 2 + (z[:, None] - n[kc, 2][None]) ** 2; k = 1 / (d + 4) ** 2.5; return (k @ n[kc, 1]) / k.sum(1)
    voltas = []
    for i, (tipo, s, *_r) in enumerate(furos): voltas.append((tipo, s, np.arange(NV[tipo]) + ini[i] - L0 + n0_, -np.arange(NV[tipo]) * 2 * np.pi / NV[tipo] + .001))
    yb = float(f(0, ZB))
    AN_O, AN_B = (.22, .42, .60, .76, .90, 1.0), (.25, .48, .66, .80, .91, 1.0)
    def remendo(volta, p):
        """Pontos dos aneis novos de um furo, para a expressao p."""
        tipo, s, l, th = volta; q0 = n[l]; q = q0 + campo(*q0.T, f, p); c, cima = np.cos(th), np.sin(th) >= 0; r = []
        if tipo == "O":
            bx, bz = palpebra(c, cima, s, p); bx = bx + s * OX
            for t in AN_O:
                x, z = q[:, 0] + (bx - q[:, 0]) * t, q[:, 2] + (bz - q[:, 2]) * t; w = suave(t, .1, .92); y = (f(x, z) + (q[:, 1] - q0[:, 1]) * (1 - t)) * (1 - w) + casca(x, z, s, RO + 5.5) * w; r.append(np.c_[x, np.minimum(y, casca(x, z, s, RO + 4.2)), z])
            r += [np.c_[bx, casca(bx, bz, s, RO + 2.5), bz + np.where(cima, .8, -.8)], np.c_[bx, casca(bx, bz, s, RO - 4), bz + np.where(cima, 3, -3)]]
        else:
            bx, bz = labio(c, cima, p); nx, nz = labio(c, cima, {}); q4 = 1 - np.abs(c) ** 4; ab = p.get("abrir", 0); re = p.get("redonda", 0)
            for t in AN_B:
                x, z = q[:, 0] + (bx - q[:, 0]) * t, q[:, 2] + (bz - q[:, 2]) * t; z0 = q0[:, 2] + (nz - q0[:, 2]) * t
                y = f(x, z0) + np.where(cima, 0, 6 * ab) * 1 - q4 * (np.where(cima, 2.5, 5.0) * math.exp(-((t - .80) / .17) ** 2) - 2.6 * math.exp(-((t - .42) / .14) ** 2)) + 2.0 * suave(t, .9, 1) + 4 * (1 - q4) * suave(t, .5, 1) - re * 9 * suave(t, 0, .8)
                r.append(np.c_[x, y, z])
        return r
    def dentro(th, p):
        """Boca por dentro: segue a borda e fecha atras."""
        c, cima = np.cos(th), np.sin(th) >= 0; sn = np.abs(np.sin(th)); borda = remendo(voltas[2], p)[-1]; ab = p.get("abrir", 0); q = 36 * ab; up = np.where(cima, 1, -1); r = [borda]
        for (a, h, y, k) in ((None, 3, 11, 0), (50, 25, 20, .9), (48, 26, 46, .85), (28, 14, 60, .7), (.5, .5, 64, .6)):
            if a is None: r.append(np.c_[borda[:, 0] * .99, borda[:, 1] + y, borda[:, 2] + up * h * sn]); continue
            r.append(np.c_[c * a, yb + y + 8 * c * c * (a > 40), ZB + up * h * sn - np.where(cima & (a > 1), 0, q * k)])
        return np.concatenate(r)
    # ---- formas de expressao: diferenca entre a pose cheia e o repouso
    poses = {k: {k: 1} for k in FORMAS}; viz = perto | ((np.abs(n[:, 0]) < 200) & (n[:, 2] < 130) & (n[:, 2] > -215) & np.isin(PV, (1, 2)))
    novos, faces, fuv, dono = [], [], [], []; i0 = len(v); uvv = np.zeros((len(v), 2)); uvv[F[fica].ravel()] = uv.reshape(-1, 3, 2)[fica].reshape(-1, 2)
    for vo in voltas:
        r = remendo(vo, {}); L = len(vo[2]); ids = [vo[2]] + [np.arange(i0 + i * L, i0 + (i + 1) * L) for i in range(len(r))]; novos += r; i0 += L * len(r); dono += [np.tile(vo[2], len(r))]
        for a_, b_ in zip(ids, ids[1:]):  # `contorno` anda com a pele a esquerda: a face nova usa a aresta ao contrario
            j = np.roll(np.arange(L), -1); faces += [np.c_[a_[j], a_, b_], np.c_[a_[j], b_, b_[j]]]
    dono = np.concatenate(dono); nv = np.concatenate([n] + novos); F2 = np.concatenate([F[fica]] + faces); orig = np.r_[np.arange(len(v)), dono]; nf = sum(len(q) for q in faces)
    uv2 = np.concatenate([uv.reshape(-1, 3, 2)[fica], uvv[orig[F2[-nf:]]]]); PV2 = PV[orig]; MO = {}
    for k, p in poses.items():
        d = np.zeros_like(nv); d[:len(v)][viz] = campo(*n[viz].T, f, p); a_ = np.concatenate([q for vo in voltas for q in remendo(vo, p)]); d[len(v):] = a_ - nv[len(v):]; d[np.abs(d).max(1) < .05] = 0; MO[k] = vec(d)
    # ---- pecas soltas
    pecas = []
    def peca(nome, mat, osso, fn, fs, uv_=None):
        q = fn({}); pecas.append((nome, mat, osso, mundo(q), fs, uv_, {k: vec(fn(p) - q) for k, p in poses.items() if np.abs(fn(p) - q).max() > .05}))
    thb = voltas[2][3]; peca("Boca", "boca", "cabeca", lambda p: dentro(thb, p), grelha(6, len(thb)))
    def dentes(z1, z2, x, y0, ac, re, cai=0):
        NU = 57; u = np.linspace(-1, 1, NU); sulco = np.minimum(1, np.abs(np.sin(u * np.pi * 3)) * 2.6); ponta = z2 - z1; perfil = ((0, z1), (-1.8, z1 * .7 + z2 * .3), (-2.0, z2 * .75 + z1 * .25), (-.6, z2 * .96 + z1 * .04), (1.5, z2), (4, z2), (6, z1))
        return lambda p: np.concatenate([np.c_[x * u, yb + y0 + e + 20 * u * u + (1 - sulco) * .5, ZB + z - cai * u ** 4 - ac * p.get("abrir", 0) + re * p.get("redonda", 0) + 13 * (x * u / 52) ** 2 - 5 + p.get("sorriso", 0) * (9 * (x * u / 54) ** 2 - 2) - p.get("triste", 0) * (34 * (x * u / 45) ** 2 - 12) - (1 - sulco) * ponta * .05 * (abs(z - z2) < abs(ponta) * .1)] for e, z in perfil])
    peca("Dentes_cima", "dentes", "dentesCima", dentes(26, 5, 45, 15, 13, 24), grelha(7, 57, False)); peca("Dentes_baixo", "dentes", "dentesBaixo", dentes(-21, -8, 24, 22, 0, -16, 9), grelha(7, 57, False))
    a1, a2 = np.meshgrid(np.linspace(0, np.pi, 11), np.arange(18) * 2 * np.pi / 18, indexing="ij"); esf = np.stack([np.sin(a1) * np.cos(a2), -np.cos(a1), np.sin(a1) * np.sin(a2)], -1).reshape(-1, 3)
    peca("Lingua", "lingua", "linguaA", lambda p: esf * [23, 18, 7] + [0, yb + 47, ZB - 15] - np.c_[esf[:, 0] * 0, esf[:, 0] * 0, (np.abs(esf[:, 0]) < .2) * (esf[:, 2] > 0) * 1.5], grelha(11, 18))
    for s, e in ((1, "E"), (-1, "D")):
        def sobr(p, s=s):
            u = np.linspace(0, 1, 27) ** 1.5; g_ = lambda k: p.get(k, 0); x, z = sobrancelha(u); x = x - 7 * g_("brava") * (1 - u); z = z + 15 * g_("sobe") * (1 - .25 * u) + g_("brava") * (-15 * (1 - u) ** 1.3 + 5 * u) - g_("triste") * (9 * u - 15 * (1 - u))
            return tubo(np.c_[s * x, alt(s * x, z) - 2.4, z], 15 * np.clip(1 - np.clip(1 - u / .07, 0, 1) ** 2.6, .0025, 1) ** .5 * (1 - .95 * u ** 2.3), 10, .42)
        peca("Sobrancelha_" + e, "sobrancelha", "cabeca", sobr, grelha(27, 10), [(1.2 * abs((j / 10 * 2) % 2 - 1) + .22 * u_, u_) for u_ in np.linspace(0, 1, 27) for j in range(10)])
        def pest(p, s=s):
            c = np.linspace(-1, 1, 25); x, z = palpebra(c, np.ones(25, bool), s, p); fora = c * s; x = x + s * OX; return tubo(np.c_[x, casca(x, z, s, RO + 5.6), z + .6], (.8 + 2.0 * suave(fora, -1, -.4) + 2.4 * suave(fora, -.8, .55)) * (1 - .93 * suave(fora, .72, 1)), 8)
        peca("Pestana_" + e, "pestana", "cabeca", pest, grelha(25, 8))
        b1, b2 = np.meshgrid(np.linspace(0, 1, 17), np.arange(41) * 2 * np.pi / 40, indexing="ij"); u, w = (b1 * 59 * np.cos(b2)).ravel(), (b1 * 52 * np.sin(b2)).ravel()
        pecas.append(("Olho_" + e, "olho", "cabeca", mundo(np.c_[s * OX + u, casca(s * OX + u, w, s, RO), w]), grelha(17, 41, False), np.c_[.5 + (u + s * IRIS) / (2 * QUADRO), .5 + w / (2 * QUADRO)], {}))
    # faces sempre para fora
    for i, (nome, mat, osso, q, fs, uv_, mo) in enumerate(pecas):
        fa = A(fs); no_ = np.cross(q[fa[:, 1]] - q[fa[:, 0]], q[fa[:, 2]] - q[fa[:, 0]]) + np.cross(q[fa[:, 2]] - q[fa[:, 0]], q[fa[:, 3]] - q[fa[:, 0]]); vol = (no_ * q[fa].mean(1)).sum()
        if nome.startswith(("Sobr", "Pest")): li = q.reshape(-1, 10 if nome[0] == "S" else 8, 3).mean(1).repeat(10 if nome[0] == "S" else 8, 0); vol = (no_ * (q[fa].mean(1) - li[fa].mean(1))).sum()
        if nome[:4] == "Olho": vol = -no_[:, 1].sum()
        if vol < 0: pecas[i] = (nome, mat, osso, q, [f_[::-1] for f_ in fs], uv_, mo); print("cara: virou", nome)
    # folga: o globo nunca pode furar a pele fora das palpebras
    for s in (1, -1): r_ = np.hypot(n[:, 0] - s * OX, n[:, 2]); k = perto & (r_ < RO) & (np.hypot((n[:, 0] - s * OX) / FURO_O[0], n[:, 2] / FURO_O[1]) >= 1); print("cara: folga do globo", round(float((casca(n[k, 0], n[k, 2], s, RO) - n[k, 1]).min()), 1) if k.any() else "-")
    olhos = {e: mundo(A([[s * OX, yc, 0]]))[0] for s, e in ((1, "E"), (-1, "D"))}
    # queixo: o osso roda ABRE radianos quando `abrir` = 1 e leva os dentes de baixo e a lingua 34 pixeis: a pele desce 44, por isso os dentes aparecem
    eixo = yb + 18 + 34 * Uz / (U * math.tan(ABRE)); pq = lambda x, y, z: mundo(A([[x, y, z]]))[0]
    ossos = [("mandibula", pq(0, eixo, -85), pq(0, float(f0(0, -140)), -150), "cabeca"), ("dentesCima", pq(0, yb + 50, ZB + 16), pq(0, yb + 12, ZB + 14), "cabeca"), ("dentesBaixo", pq(0, yb + 50, ZB - 20), pq(0, yb + 16, ZB - 19), "mandibula"),
             ("linguaA", pq(0, yb + 65, ZB - 15), pq(0, yb + 47, ZB - 14), "mandibula"), ("linguaB", pq(0, yb + 47, ZB - 14), pq(0, yb + 29, ZB - 15), "linguaA")]
    us = np.zeros(len(nv), bool); us[F2.ravel()] = True; no = np.cumsum(us) - 1; F2 = no[F2]; nv, PV2, MO = nv[us], PV2[us], {k: d[us] for k, d in MO.items()}
    return dict(v=mundo(nv), F=F2, uv=uv2, PV=PV2, formas=MO, pecas=pecas, olhos=olhos, raio=RO * U, ossos=ossos)
