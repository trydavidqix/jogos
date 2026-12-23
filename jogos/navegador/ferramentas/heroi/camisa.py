"""Camisa de manga curta para a idade 2: tronco, gola, mangas e bracos de fora, com pespontos e botoes. Usada por explorador.py e treinador.py."""
from roupa_base import *
from mathutils.kdtree import KDTree
import roupa_base; CINTO = getattr(roupa_base, 'CINTO', True)  # sem cinto nao ha pregas apertadas na cintura
#        -z    meia-larg frente costas  yc
PERF = getattr(roupa_base, 'PERF', None) or [(-.758, .0640, .0600, .0600, .010), (-.746, .0730, .0670, .0650, .008), (-.736, .0880, .0760, .0720, .004), (-.718, .1000, .0880, .0800, .000), (-.685, .1060, .0970, .0860, -.003), (-.635, .1080, .1030, .0890, -.006),
        (-.570, .1100, .1050, .0910, -.006), (-.535, .1080, .1020, .0890, -.006), (-.500, .1140, .1060, .0940, -.006), (-.450, .1240, .1120, .1010, -.005), (-.405, .1320, .1180, .1080, -.004)]
C = 80; CV = .690; BARRA = .405; ZL = np.r_[np.full(9, np.nan), np.linspace(.655, BARRA, 25)[1:]]; R = len(ZL)
def anel(z, tira=0.):
    """Pontos do contorno do tronco, um por coluna, com a altura de cada coluna em `z`."""
    a, bf, bb, yc = curva(PERF, np.clip(-z, -.758, -.405)).T; t = np.linspace(0, 2 * np.pi, C, False); k = .92; b = np.where(np.cos(t) > 0, bf, bb)
    return np.c_[CX + (a - tira) * np.sign(np.sin(t)) * np.abs(np.sin(t)) ** k, yc - (b - tira) * np.sign(np.cos(t)) * np.abs(np.cos(t)) ** k, z]
TH = np.linspace(0, 2 * np.pi, C, False); TD = np.minimum(TH, 2 * np.pi - TH); topo = .752 - (.752 - CV) * np.exp(-(TD / .50) ** 2) - .004 * np.sin(TD)
G = np.zeros((R, C, 3))
for r in range(R):
    z = topo + (.655 - topo) * r / 8 if r < 9 else np.full(C, ZL[r]); p = anel(z); no = uni(np.c_[p[:, 0] - CX, p[:, 1] + .003, np.zeros(C)])
    calmo = 1 - .75 * np.exp(-(TD / .35) ** 2)  # a carcela fica lisa
    rug = CINTO * .0034 * gau(z, .566, .016) * np.sin(TH * 13 + 1.3 * np.sin(TH * 3)) + CINTO * .0040 * gau(z, .500, .018) * np.sin(TH * 11 + 1.7 * np.sin(TH * 2 + 1)) + .0024 * suave(-z, -.48, -.41) * np.sin(TH * 7 + .8) + .0020 * gau(z, .62, .035) * np.sin(TH * 6 + (z - .62) * 90)
    G[r] = p + no * (rug * calmo)[:, None]
def pesos_tronco(V):
    W = tronco(V[:, 2]); lado = V[:, 0] > CX; om = suave(np.abs(V[:, 0] - CX), .045, .100) * suave(V[:, 2], .655, .715) * (1 - suave(V[:, 2], .752, .76)) * .55; ba = suave(-V[:, 2], -.475, -.405) * .25 * suave(np.abs(V[:, 0] - CX), .0, .11)
    W = {k: q * (1 - om) * (1 - ba) for k, q in W.items()}; W["ombroE"], W["ombroD"] = om * lado, om * ~lado; W["coxaE"], W["coxaD"] = ba * lado, ba * ~lado; return W
V = G.reshape(-1, 3); meio = lambda v: np.c_[np.full(len(v), CX), np.full(len(v), -.003), v[:, 2]]
larg = np.linalg.norm(np.roll(G, -1, 1) - G, axis=2); COL = np.concatenate([np.zeros((R, 1)), np.cumsum(larg, 1)], 1); LIN = np.concatenate([np.zeros((1, C)), np.cumsum(np.linalg.norm(np.diff(G, axis=0), axis=2), 0)], 0)
NG = uni(np.cross(np.roll(G, -1, 1) - np.roll(G, 1, 1), np.gradient(G, axis=0))); NG = NG * np.sign((NG * (G - meio(V).reshape(G.shape))).sum(-1, keepdims=True))
dob = [G[-1] - NG[-1] * .0015 + [0, 0, -.0018], G[-1] - NG[-1] * .0040 + [0, 0, -.0005], G[-1] - NG[-1] * .0055 + [0, 0, .022]]  # bainha virada para dentro
vc = np.concatenate([V] + dob); uvc = np.c_[np.r_[COL[:, :-1].ravel(), np.tile(COL[-1, :-1], 3)], np.r_[-LIN.ravel(), np.tile(-LIN[-1], 3)]]; fc = [q for q in grelha(R + 3, C)]
# a costura do uv fica atras? nao: a coluna 0 e a frente, tapada pela carcela
def corpo(mat): peca("Camisa", mat, vc, fc, pesos_tronco(vc), uvc, meio(vc))
def S(c, r, h=0.):
    """Ponto da camisa na coluna c e linha r (fracionarias), a altura h do pano; devolve (ponto, normal)."""
    c, r, h = np.broadcast_arrays(np.asarray(c, "f8"), np.asarray(r, "f8"), np.asarray(h, "f8")); r = np.clip(r, 0, R - 1.0001); i = r.astype(int); v = (r - i)[..., None]; cf = np.floor(c).astype(int); u = (c - cf)[..., None]; j, k = cf % C, (cf + 1) % C
    m = lambda T: (T[i, j] * (1 - u) + T[i, k] * u) * (1 - v) + (T[i + 1, j] * (1 - u) + T[i + 1, k] * u) * v; n = uni(m(NG)); return m(G) + n * h[..., None], n
def desce(c, m):
    """Linha onde a coluna c ja desceu m metros desde a gola."""
    c, m = np.broadcast_arrays(np.asarray(c, "f8"), np.asarray(m, "f8")); o = np.zeros(c.shape)
    for k in np.ndindex(c.shape): i = int(math.floor(c[k])); u = c[k] - i; o[k] = np.interp(m[k], LIN[:, i % C] * (1 - u) + LIN[:, (i + 1) % C] * u, np.arange(R))
    return o
def onde(x, z):
    """Coluna e linha da frente com aquele x (a partir do meio) e altura; mais o tamanho de cada passo em metros."""
    r = np.interp(-z, -G[:, 0, 2], np.arange(R)); i = int(round(r)); xs = np.r_[G[i, -16:, 0], G[i, :16, 0]] - CX; c = np.interp(x, xs, np.arange(-16, 16)); j = int(round(c)) % C; return c, r, larg[i, j], np.linalg.norm(G[min(i + 1, R - 1), j] - G[i - 1, j]) / 2
LINHA = []  # pesponto: tracos curtos e chatos
def pesponto(P, N, passo=.0078, traco=.0050, w=.0013):
    P, N = np.asarray(P), np.asarray(N); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = max(1, int(s[-1] / passo)); a = (np.arange(n) + .5) * s[-1] / n; f = lambda t, T: np.stack([np.interp(t, s, T[:, k]) for k in range(3)], 1)
    p, q, no = f(a - traco / 2, P), f(a + traco / 2, P), uni(f(a, N)); l = np.cross(uni(q - p), no) * w / 2; no = no * .0006; LINHA.append((np.stack([p - l + no, q - l + no, q + l + no, p + l + no], 1).reshape(-1, 3), [tuple(4 * i + k for k in (0, 1, 2, 3)) for i in range(n)], np.repeat(f(a, P) - uni(f(a, N)) * .01, 4, 0)))
def folha(nome, mat, c0, r0, wc, wr, w, h, esp, sobe=0., nx=9, ny=8, bico=0.):
    """Retalho cosido por cima da camisa: w x h metros, centro (c0, r0); a borda desce ate ao pano."""
    U, Y = np.meshgrid(np.r_[-1, np.linspace(-1, 1, nx), 1], np.r_[-1, np.linspace(-1, 1, ny), 1]); H = np.full(U.shape, esp + sobe); H[0] = H[-1] = sobe; H[:, 0] = H[:, -1] = sobe; mio = (1 - np.abs(U) ** 4) * (1 - np.abs(Y) ** 4); H = H + mio * esp * .9
    yy = Y * h / 2 + bico * (1 - np.abs(U)) * (Y > 0) * np.abs(Y); p, _ = S(c0 + U * w / 2 / wc, r0 + yy / wr, H); v = p.reshape(-1, 3); peca(nome, mat, v, grelha(ny + 2, nx + 2, False), pesos_tronco(v), np.c_[(U * w / 2).ravel() + c0 * .011, -yy.ravel()], meio(v))
    e = .0038; k = np.linspace(-1, 1, 24); a, b = 1 - e / (w / 2), 1 - e / (h / 2)
    for q in (np.c_[k * a, np.full(24, b)], np.c_[k * a, np.full(24, -b)], np.c_[np.full(24, a), k * b], np.c_[np.full(24, -a), k * b]): y_ = q[:, 1] * h / 2 + bico * (1 - np.abs(q[:, 0])) * (q[:, 1] > 0) * np.abs(q[:, 1]); pesponto(*S(c0 + q[:, 0] * w / 2 / wc, r0 + y_ / wr, esp * 1.35 + sobe))
BOT = []
def botao(c, r, h, raio=.0066):
    p, n = S(c, r, h); a = np.arange(14) * 2 * np.pi / 14; t1 = uni(np.cross(n, [0, 0, 1.0])); t2 = np.cross(n, t1); pf = [(0., 1.), (.30, 1.03), (.46, .92), (.44, .74), (.28, .60), (.26, .02)]
    v = np.concatenate([p + n * (k * raio) + raio * q * (np.outer(np.cos(a), t1) + np.outer(np.sin(a), t2)) for k, q in pf]); BOT.append((v, grelha(len(pf), 14), np.tile(p - n * .01, (len(v), 1))))
    for s in (-1, 1): k = np.linspace(-.42, .42, 4)[:, None] * raio; q = p + n * (.30 * raio) + t1 * s * .20 * raio + t2 * k; LINHA.append((np.concatenate([q - t1 * .0006, q + t1 * .0006]), [(i, i + 1, i + 5, i + 4) for i in range(3)], np.tile(p - n * .01, (8, 1))))
def gola(mat, a=.035, b=.019):
    """Pe curto que dobra e folha assente nos ombros, com bicos a frente (a: largura atras; a + b: nos bicos). Mais o peito a mostra na abertura."""
    NC = 97; g0 = .0018 / larg[0, 0]; cg = np.linspace(g0, C - g0, NC); fr = np.exp(-(np.minimum(cg, C - cg) / C * 2 * np.pi / .55) ** 2); lado = np.where(cg < C / 2, 1, -1); comp = a + b * fr; B, NB = S(cg, 0.); lin = [B + NB * -.0005, B + NB * .0006 + [0, 0, .007], B + NB * .0022 + [0, 0, .0115], B + NB * .0052 + [0, 0, .0120]]; ks = [.10, .28, .46, .64, .82, 1.0]
    def folha_gola(k, h): d = comp * k; c = cg + lado * fr * d * .42 / .0085; return S(c, desce(c, d), h)[0]
    lin += [folha_gola(k, .0082 - .0022 * k) for k in ks] + [folha_gola(1.0, .0040), folha_gola(.8, .0036)]; v = np.concatenate(lin); W = pesos_tronco(v); pg = np.repeat([.35, .35, .32, .28, .22, .15, .08, .03, 0, 0, 0, 0], NC); W = {k: q * (1 - pg) for k, q in W.items()}; W["pescoco"] = pg
    al = np.r_[-.006, 0, .006, .010, np.array(ks) * .035 + .010, .047, .055]; peca("GolaCamisa", mat, v, grelha(len(lin), NC, False), W, np.c_[np.tile(cg * .0075, len(lin)), np.repeat(-al, NC)], meio(v))
    pb = folha_gola(.86, .0066); _, nb = S(cg, desce(cg, comp * .86)); pesponto(pb, nb)
    for i in (1, -2): pesponto(np.stack([folha_gola(k, .0084 - .0022 * k)[i] for k in np.linspace(.1, .86, 12)]), np.tile(NB[i], (12, 1)))
    # peito a mostra na abertura da gola
    zz = [(.756, .020), (.752, .012)] + [(z, .0065) for z in np.linspace(.745, .625, 9)]; v = np.concatenate([anel(np.full(C, z), t) for z, t in zz]); W = tronco(v[:, 2]); peca("Peito", "pele", v, grelha(len(zz), C), W, None, meio(v))

def bainha(l, mat, FIM, em, volta, E, N, th, peso, up, fr_):
    """Manga solta, sem dobra: barra virada para dentro e pesponto."""
    pr = [(-.004, .0508), (.0005, .0514), (.0012, .0504), (.0002, .0492), (-.020, .0478)]; v = np.concatenate([volta(FIM + a, np.full(N, r)) for a, r in pr]); x_ = np.repeat([FIM + a for a, _ in pr], N); f = grelha(len(pr), N); k = f[0]; no = np.cross(v[k[1]] - v[k[0]], v[k[2]] - v[k[0]]); f = f if no @ (v[k[0]] - em(FIM - .002, E)) > 0 else [q[::-1] for q in f]
    peca("Dobra_" + l, mat, v, f, peso(x_), np.c_[np.tile(th / 6.2832 * .33, len(pr)), -x_]); a2 = np.linspace(0, 2 * np.pi, 121); p = em(FIM - .011, E) + .0510 * (np.outer(np.cos(a2), uni(em(FIM - .011, up))) + np.outer(np.sin(a2), uni(em(FIM - .011, fr_)))); pesponto(p, p - em(FIM - .011, E))
def eixo_braco(l, sg):
    """Linha do ombro ao pulso com o cotovelo arredondado: `volta(x, r)` da o anel de raio r a x metros do ombro."""
    O, Co, P = J("braco" + l), J("antebraco" + l), J("mao" + l); la, lb = np.linalg.norm(Co - O), np.linalg.norm(P - Co); d1, d2 = uni(Co - O), uni(P - Co); q = .030
    E, s = trocos(A([O + d1 * x for x in np.linspace(0, la - q, 14)] + [(1 - t) ** 2 * (Co - d1 * q) + 2 * t * (1 - t) * Co + t * t * (Co + d2 * q) for t in np.linspace(.1, .9, 9)] + [Co + d2 * x for x in np.linspace(q, lb + .012, 16)]), .0055); L = la + lb; T = uni(np.gradient(E, axis=0)); N = 36; r0 = .0455; th = np.arange(N) * 2 * np.pi / N
    up = np.zeros_like(E); up[0] = uni(A([sg, 0, .8]) - T[0] * (A([sg, 0, .8]) @ T[0]))
    for i in range(1, len(E)): up[i] = uni(up[i - 1] - T[i] * (up[i - 1] @ T[i]))
    fr_ = np.cross(up, T) * sg; fr_ *= np.sign(fr_[0] @ A([0, -1, 0])); em = lambda x, T_: np.array([np.interp(x, s, T_[:, k]) for k in range(3)]); volta = lambda x, r: em(x, E) + np.asarray(r).reshape(-1, 1) * (np.outer(np.cos(th), uni(em(x, up))) + np.outer(np.sin(th), uni(em(x, fr_))))
    peso = lambda x: (lambda w1, w2: {"giro" + l: (1 - w1) * (1 - w2), "braco" + l: w1 * (1 - w2), "antebraco" + l: w2})(suave(x, .015, la * .85), suave(x, la - .036, la + .036))
    return la, lb, d1, d2, E, s, L, T, N, r0, th, up, fr_, em, volta, peso
def manga(l, sg, mat, fim, dobra):
    la, lb, d1, d2, E, s, L, T, N, r0, th, up, fr_, em, volta, peso = eixo_braco(l, sg)
    FIM = la * fim; lin, mm, ss = [], [], []
    for ph in np.radians([78, 62, 46, 31, 15]): c = E[0] - T[0] * r0 * math.sin(ph); lin.append(c + r0 * math.cos(ph) * (np.outer(np.cos(th), up[0]) + np.outer(np.sin(th), fr_[0]))); ss.append(0.)
    for x in np.linspace(0, FIM, 15): rug = .0011 * gau(x, .050, .03) * np.sin(x * 230 + 2.4 * np.sin(th + 1)) + .0016 * np.sin(3 * th + x * 60) * suave(x, .02, .06); lin.append(volta(x, np.interp(x, [0, .05, FIM], [r0, .0475, .0510]) + rug)); ss.append(x)
    ns = len(lin); v = np.concatenate(lin); x_ = np.repeat(ss, N); peca("Manga_" + l, mat, v, grelha(ns, N), peso(x_), np.c_[np.tile(th / 6.2832 * .31, ns), -x_ + np.where(x_ == 0, .02, 0)], np.tile(E[0], (len(v), 1)) + np.outer(x_, d1))
    if dobra:
        pr = [(-.021, .0505), (-.021, .0532), (-.018, .0545), (-.004, .0552), (.0015, .0545), (.0030, .0525), (.0010, .0505), (-.012, .0490), (-.030, .0470)]; v = np.concatenate([volta(FIM + a, np.full(N, r)) for a, r in pr]); x_ = np.repeat([FIM + a for a, _ in pr], N); ac = np.r_[0, np.cumsum(np.hypot(*np.diff(A(pr), axis=0).T))]; f = grelha(len(pr), N); k = f[2 * N]; no = np.cross(v[k[1]] - v[k[0]], v[k[2]] - v[k[0]]); f = f if no @ (v[k[0]] - em(FIM - .018, E)) > 0 else [q_[::-1] for q_ in f]
        peca("Dobra_" + l, mat, v, f, peso(x_), np.c_[np.tile(th / 6.2832 * .33, len(pr)), -np.repeat(ac, N)]); a2 = np.linspace(0, 2 * np.pi, 121)
        p = em(FIM - .0165, E) + .0549 * (np.outer(np.cos(a2), uni(em(FIM - .0165, up))) + np.outer(np.sin(a2), uni(em(FIM - .0165, fr_)))); pesponto(p, p - em(FIM - .0165, E))
    bainha(l, mat, FIM, em, volta, E, N, th, peso, up, fr_) if not dobra else None
    # braco: roliço, com a dobra do cotovelo, e encosta a pele da mao no pulso
    mo = bpy.data.objects["Mao_" + l]; bv = BVHTree.FromPolygons([tuple(x.co) for x in mo.data.vertices], [tuple(q_.vertices) for q_ in mo.data.polygons]); xs = np.r_[np.linspace(FIM - .045, L - .030, 20), np.linspace(L - .026, L + .010, 10)]; lin = []; toca = 0
    for x in xs:
        c = em(x, E); r = np.interp(x, [0, la * .8, la, la + lb * .32, L - .02, L + .01], [.040, .0385, .0365, .0385, .0320, .0300]) * (1 + .03 * np.cos(2 * th)); dr = volta(x, np.ones(N)) - c; h = [bv.ray_cast(Vector(c + y * .09), Vector(-y)) for y in dr]; k = A([(A(a[0]) - c) @ y if a[0] else np.nan for a, y in zip(h, dr)]); ok = ~np.isnan(k) & (np.nan_to_num(k) > .012) & (np.nan_to_num(k) < .055); toca += ok.sum()
        w = float(suave(x, L - .050, L - .016)); ang = np.r_[th - 2 * np.pi, th, th + 2 * np.pi]; o3 = np.tile(ok, 3); k = np.interp(th, ang[o3], np.tile(k, 3)[o3]) if ok.sum() > 6 else r; s_ = float(suave(x, L - .008, L + .010)); q_ = r * (1 - w) + k * w; r = np.maximum(q_, k) + .0007 - .0040 * s_ if ok.sum() > 6 else r; lin.append(r)
    lin = A(lin)
    for _ in range(3): m_ = lin.copy(); m_[1:-1] = .5 * lin[1:-1] + .25 * (lin[:-2] + lin[2:]); m_ = .6 * m_ + .2 * (np.roll(m_, 1, 1) + np.roll(m_, -1, 1)); lin = np.where((xs < L - .010)[:, None], np.maximum(m_, lin), m_)
    RB = lin.copy(); lin = [volta(x, r) for x, r in zip(xs, lin)]; v = np.concatenate(lin); x_ = np.repeat(xs, N); print("braco", l, "toca na mao", int(toca), "raio pulso", np.round(np.linalg.norm(lin[-4] - em(xs[-4], E), axis=1).min(), 4), np.round(np.linalg.norm(lin[-4] - em(xs[-4], E), axis=1).max(), 4)); W = {k: np.array(q_) for k, q_ in peso(x_).items()}; W["mao" + l] = np.zeros(len(v)); kd = KDTree(len(mo.data.vertices)); [kd.insert(q_.co, q_.index) for q_ in mo.data.vertices]; kd.balance()
    for i in np.nonzero(x_ > L - .050)[0]:  # no pulso a pele dobra como a da mao
        t = float(suave(x_[i], L - .050, L - .026)); g = {mo.vertex_groups[q_.group].name: q_.weight for q_ in mo.data.vertices[kd.find(Vector(v[i]))[1]].groups}; tt = g.get("mao" + l, 0) / max(1e-6, g.get("mao" + l, 0) + g.get("antebraco" + l, 0))
        for k in W: W[k][i] *= 1 - t
        W["mao" + l][i] += t * tt; W["antebraco" + l][i] += t * (1 - tt)
    peca("Braco_" + l, "pele", v, grelha(len(xs), N), W, None, np.concatenate([np.tile(em(x, E), (N, 1)) for x in xs]))
    pesponto(*[A(k) for k in zip(*[(lambda c, y: (c + y * .0463, y))(em(.004, E) , y) for y in [math.cos(a) * up[0] + math.sin(a) * fr_[0] for a in np.linspace(-1.9, 1.9, 80)]])])
    return dict(em=em, volta=volta, E=E, N=N, th=th, peso=peso, L=L, xs=xs, raios=RB)
def mangas(mat, fim=.84, dobra=True): return {l: manga(l, sg, mat, fim, dobra) for l, sg in (("E", 1), ("D", -1))}
def segue(nome, mat, v, f, fora, n, src):
    """Cada grupo de n pontos (um traco, um botao) move-se inteiro com o sitio do pano onde esta cosido; senao estica quando o braco sobe."""
    T = [(o, BVHTree.FromPolygons([tuple(x.co) for x in o.data.vertices], [tuple(q.vertices) for q in o.data.polygons])) for o in src]; W = {}
    for i in range(0, len(v), n):
        c = Vector(v[i:i + n].mean(0)); o, h = min(((o, t.find_nearest(c)) for o, t in T), key=lambda x: x[1][3]); k = min(o.data.polygons[h[2]].vertices, key=lambda a: (o.data.vertices[a].co - c).length)
        for g in o.data.vertices[k].groups: W.setdefault(o.vertex_groups[g.group].name, np.zeros(len(v)))[i:i + n] = g.weight
    return peca(nome, mat, v, f, W, None, fora)
def vira(a, b, m):
    """Cada traco virado para fora."""
    for q in range(len(b)):  # cada traco virado para fora
        i = b[q]; no = np.cross(a[i[1]] - a[i[0]], a[i[2]] - a[i[0]])
        if no @ (a[i[0]] - m[i[0]]) < 0: b[q] = i[::-1]

