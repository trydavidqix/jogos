"""Roupa do circo (7 anos), cada peca modelada a parte. Na raiz: blender -b _downloads/gr/saida/h2.blend --python-exit-code 1 --python jogos/navegador/ferramentas/heroi/circo.py
Saidas em public/heroi/roupas: circo.glb (pecas presas aos ossos) e circo.json (grelha unica do casaco, da gola a barra, para src/heroi/roupas/circo.js simular, e a medida da cartola).
Correr de novo sempre que monta.py mudar o corpo ou a cabeca da idade 2."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from roupa_base import *
# ================================================= casaco: uma grelha, da gola a barra
C = 61
#        s      z     meia-larg  frente  costas  yc
PERF = [(0.00, .7900, .0930, .0900, .0840, .010), (.06, .7760, .0815, .0790, .0750, .010), (.12, .7620, .0690, .0670, .0640, .010), (.17, .7515, .0640, .0620, .0600, .010), (.21, .7455, .0720, .0660, .0640, .008), (.26, .7360, .0880, .0760, .0720, .004), (.31, .7180, .1000, .0880, .0800, .000),
        (.37, .6850, .1060, .0980, .0860, -.003), (.45, .6350, .1090, .1040, .0890, -.006), (.55, .5700, .1140, .1080, .0920, -.006), (.65, .5000, .1270, .1140, .1010, -.005), (.76, .4250, .1470, .1240, .1160, -.003), (.88, .3450, .1690, .1370, .1320, -.001), (1.0, .2700, .1890, .1500, .1470, .000)]
R0 = np.r_[np.linspace(0, .17, 6), np.linspace(.17, .37, 9)[1:], np.linspace(.37, 1, 27)[1:]]; R = len(R0); K = curva(PERF, R0); z_, a_, bf, bb, yc = K.T
abre = np.interp(R0, [0, .12, .17, .25, .45, .65, 1.0], [.034, .020, .017, .014, .0115, .0125, .020])  # meia abertura da frente, em metros
G = np.zeros((R, C, 3))
for r in range(R):
    t = np.linspace(-np.pi, np.pi, 721); b = np.where(np.cos(t) > 0, bf[r], bb[r]); e = .92; x = a_[r] * np.sign(np.sin(t)) * np.abs(np.sin(t)) ** e; y = yc[r] - b * np.sign(np.cos(t)) * np.abs(np.cos(t)) ** e; t2 = np.mod(t, 2 * np.pi); o = np.argsort(t2[:-1]); x, y = x[:-1][o], y[:-1][o]; x, y = np.r_[x, x[0]], np.r_[y, y[0]]
    s = np.r_[0, np.cumsum(np.hypot(np.diff(x), np.diff(y)))]; g = abre[r]; u = np.linspace(g, s[-1] - g, C); X, Y = np.interp(u, s, x), np.interp(u, s, y); th = np.linspace(0, 2 * np.pi, C)
    dob = suave(R0[r], .50, 1) ; amp = .0125 * dob * np.sin(th * 7 + .9 * np.sin(th * 2) + .6) * (1 - .8 * np.exp(-(np.minimum(th, 2 * np.pi - th) / .5) ** 2)); rn = uni(np.c_[X, Y - yc[r]]); X, Y = X + rn[:, 0] * amp, Y + rn[:, 1] * amp
    frente = np.cos(th) * .5 + .5; zz = z_[r] - .012 * frente * gau(R0[r], .17, .10) + .010 * suave(R0[r], .8, 1) * np.cos(th * 2) * .4 - .006 * frente * (R0[r] < .01)
    G[r] = np.c_[CX + X, Y, np.broadcast_to(zz, C)]
V = G.reshape(-1, 3); W = tronco(V[:, 2]); om = suave(np.abs(V[:, 0] - CX), .045, .100) * suave(V[:, 2], .655, .715) * (1 - suave(V[:, 2], .752, .76)) * .55; lado = V[:, 0] > CX
gola = suave(-np.repeat(R0, C), -.17, 0) * .30; W = {k: q * (1 - om) * (1 - gola) for k, q in W.items()}; W["ombroE"] = om * lado * (1 - gola); W["ombroD"] = om * ~lado * (1 - gola); W["pescoco"] = gola
nomes = list(W); WM = np.stack([W[k] for k in nomes], 1); WM /= WM.sum(1, keepdims=True)
CASACO = (dict(C=C, R=R, s=R0.tolist(), ossos=nomes, pos=np.c_[V[:, 0], V[:, 2], -V[:, 1]].round(5).ravel().tolist(), peso=WM.round(4).ravel().tolist()))
fC = grelha(R, C, False)
# ================================================= mangas, punhos, ombreiras
OMB = {}
for l, sg in (("E", 1), ("D", -1)):
    O, Co, P = J("ombro" + l, True), J("antebraco" + l), J("mao" + l); O = J("braco" + l); la, lb = np.linalg.norm(Co - O), np.linalg.norm(P - Co); d1, d2 = uni(Co - O), uni(P - Co)
    # eixo com o cotovelo arredondado
    q = .030; bz = [O + d1 * x for x in np.linspace(0, la - q, 14)] + [(1 - t) ** 2 * (Co - d1 * q) + 2 * t * (1 - t) * Co + t * t * (Co + d2 * q) for t in np.linspace(.1, .9, 9)] + [Co + d2 * x for x in np.linspace(q, lb, 16)]
    E, s = trocos(A(bz), .0055); L = s[-1]; T = uni(np.gradient(E, axis=0)); N = 32; r0 = .0475
    up = np.zeros_like(E); up[0] = uni(A([sg, 0, .8]) - T[0] * (A([sg, 0, .8]) @ T[0]))
    for i in range(1, len(E)): up[i] = uni(up[i - 1] - T[i] * (up[i - 1] @ T[i]))
    fr = np.cross(up, T) * sg; fr *= np.sign(fr[0] @ A([0, -1, 0])); th = np.arange(N) * 2 * np.pi / N
    rs = np.interp(s, [0, la * .5, la, la + lb * .45, L], [r0, .0465, .0450, .0440, .0425])
    linhas, meio, ss = [], [], []
    for ph in np.radians([78, 62, 46, 31, 15]): c = E[0] - T[0] * r0 * math.sin(ph); linhas.append(c + r0 * math.cos(ph) * (np.outer(np.cos(th), up[0]) + np.outer(np.sin(th), fr[0]))); meio.append(np.tile(E[0], (N, 1))); ss.append(np.zeros(N))
    for i in range(len(E)):
        if s[i] > L - .040: break  # daqui para baixo manda o punho
        x = s[i]; dentro = -(np.cos(th) * (up[i] @ up[0]))  # lado de dentro do braco
        rug = .0030 * gau(x, la, .034) * np.sin((x - la) * 330 + 1.2 * np.sin(th)) * (.35 + .65 * suave(dentro, -.4, .8)) + .0022 * gau(x, la + lb * .60, .030) * np.sin((x - la) * 420 + 1.6 * np.cos(th + .7)) + .0016 * gau(x, .040, .03) * np.sin(x * 300 + 2 * np.sin(th + 1))
        linhas.append(E[i] + (rs[i] + rug)[:, None] * (np.outer(np.cos(th), up[i]) + np.outer(np.sin(th), fr[i]))); meio.append(np.tile(E[i], (N, 1))); ss.append(np.full(N, x))
    v, m, ss = np.concatenate(linhas), np.concatenate(meio), np.concatenate(ss); w2 = suave(ss, la - .036, la + .036); w1 = suave(ss, .015, la * .85)
    uv = np.c_[np.tile(th / (2 * np.pi) * .30, len(linhas)), ss + np.where(ss == 0, -.02, 0)]; SV, SF = v, grelha(len(linhas), N)
    peca("Manga_" + l, "casaco", v, SF, {"giro" + l: (1 - w1) * (1 - w2), "braco" + l: w1 * (1 - w2), "antebraco" + l: w2}, uv, m)
    # punho: canhao largo, com espessura e forro
    i0 = np.searchsorted(s, L - .062); base, k = E[i0], T[-1]; u_, f_ = up[-1], fr[-1]; perf = [(-.001, .0435), (.0, .0468), (.002, .0490), (.006, .0500), (.022, .0525), (.040, .0555), (.054, .0578), (.058, .0580), (.0605, .0566), (.0605, .0545), (.056, .0525), (.040, .0490), (.024, .0450), (.014, .036)]
    oval = lambda r: r * (1 + .06 * np.cos(2 * th))[:, None]; v = np.concatenate([base + k * a + oval(r) * (np.outer(np.cos(th), u_) + np.outer(np.sin(th), f_)) for a, r in perf]); mm = np.concatenate([np.tile(base + k * a, (N, 1)) for a, r in perf]); fs = grelha(len(perf), N)
    ac = np.r_[0, np.cumsum(np.hypot(*np.diff(A(perf), axis=0).T))]; uv = np.c_[np.tile(th / (2 * np.pi) * .34, len(perf)), np.repeat(ac, N)]; nf = 8 * N; c = v[list(fs[4 * N])].mean(0); no = np.cross(v[fs[4 * N][1]] - v[fs[4 * N][0]], v[fs[4 * N][2]] - v[fs[4 * N][0]]); fs = fs if no @ (c - base - k * .03) > 0 else [q[::-1] for q in fs]
    peca("Punho2_" + l, "preto", v, fs, {"antebraco" + l: 1}, uv)
    # ziguezague do punho e pesponto
    n = 30 * 8; t = np.arange(n + 1) * 2 * np.pi / n; h = .013 + .0032 * np.sign(np.sin(t * 15)) * np.abs(np.sin(t * 15)) ** .8; r = np.interp(h, [.006, .022, .040], [.0500, .0525, .0555]) + .0010; dirs = (1 + .06 * np.cos(2 * t))[:, None] * (np.outer(np.cos(t), u_) + np.outer(np.sin(t), f_)); p = base + np.outer(h, k) + r[:, None] * dirs
    peca("Zig_" + l, "ouro", *tubo(p, .0021, 6, uni(dirs), .6)[:2], {"antebraco" + l: 1})
    OMB[l] = (O, Co, d1, la, sg, SV, SF)
# superficie unida (casaco + manga) para assentar ombreira e renda
for l, (O, Co, d1, la, sg, SV, SF) in OMB.items():
    bv = BVHTree.FromPolygons(V.tolist() + SV.tolist(), [tuple(q) for q in fC] + [tuple(i + len(V) for i in q) for q in SF]); ini = A([CX + sg * .046, .003, .694]); cam, s = trocos(np.concatenate([[ini + (O - ini) * t for t in np.linspace(0, .85, 8)], [O + d1 * x for x in np.linspace(.012, .085, 8)]]), .002)
    for _ in range(12): cam[1:-1] = .5 * cam[1:-1] + .25 * (cam[:-2] + cam[2:])
    tg = uni(np.gradient(cam, axis=0)); lO = np.linalg.norm(O - ini)
    def ponto(sm, b):
        i = np.clip(sm / .002, 0, len(cam) - 1.001); k = i.astype(int); q = (i - k)[:, None]; c = cam[k] * (1 - q) + cam[k + 1] * q; t = uni(tg[k] * (1 - q) + tg[k + 1] * q); up = uni(A([0, 0, 1.0]) - t * t[:, 2:]); up = np.where((np.abs(t[:, 2:]) > .999), [[sg, 0, 0]], up); fr = np.tile([0, -1.0, 0], (len(t), 1)); d = np.cos(b)[:, None] * up + np.sin(b)[:, None] * fr; r = []
        for x, y in zip(c, d): h = bv.ray_cast(Vector(x + y * .16), Vector(-y)); r.append((A(h[0]) - x) @ y if h[0] else np.nan)
        return c, d, A(r)
    NA, meia = 72, .040; rho = np.r_[np.linspace(.002, 1, 12), np.linspace(1, 1.9, 9)[1:]]; ph = np.arange(NA) * 2 * np.pi / NA; RR, PP = np.meshgrid(rho, ph, indexing="ij")
    # disco arredondado: ao longo do ombro (sm) e a volta dele (b)
    se = (np.abs(np.cos(PP)) ** 3 + np.abs(np.sin(PP)) ** 3) ** (-1 / 3); R1 = np.minimum(RR, 1); ex = np.maximum(RR - 1, 0) / .9 * .034; sm = .060 + .039 * R1 * se * np.cos(PP); b = 1.02 * R1 * se * np.sin(PP); _, _, r_ = ponto(sm.ravel(), b.ravel()); r_ = np.where(np.isnan(r_), .06, r_).reshape(RR.shape); dn = np.stack([np.sign(np.cos(PP)) * np.abs(np.cos(PP)) ** 1.6, np.sign(np.sin(PP)) * np.abs(np.sin(PP)) ** 1.6]); dn /= np.linalg.norm(dn, axis=0); sm = sm + ex * dn[0]; b = b + ex * dn[1] / np.maximum(r_, .05); sm = np.clip(sm, .0005, .150)
    c, d, r = ponto(sm.ravel(), b.ravel()); r = r.reshape(RR.shape); print("ombreira", l, "sem toque", int(np.isnan(r).sum())); r = np.where(np.isnan(r), np.nanmedian(r), r); alto = r.copy()
    for _ in range(26): r[1:-1] = .4 * r[1:-1] + .15 * (r[:-2] + r[2:] + np.roll(r, 1, 1)[1:-1] + np.roll(r, -1, 1)[1:-1]); r = np.maximum(r, alto + .0012)
    n1 = 12; r[:n1] += .0046 + .0075 * suave(sm[:n1], lO - .01, lO + .02); r[n1 - 1] -= .0012; on = np.sin(PP * 13 + .4) * suave(RR, 1.0, 1.9); r[n1:] += .0085 + .0085 * suave(RR[n1:], 1, 1.9) + .0030 * on[n1:]
    pts = c + d * r.reshape(-1)[:, None]; sm_ = sm.ravel(); wg = suave(sm_, lO - .020, lO + .055) * .92; w = {"ombro" + l: (1 - wg) * suave(sm_, -.01, .03) * .8, "giro" + l: wg}; w["peito"] = 1 - w["ombro" + l] - wg
    i = slice(0, n1 * NA); fo = np.tile(O - [0, 0, .03], (len(pts), 1)); uv = np.c_[sm_, b.ravel() * .05]; peca("Ombreira_" + l, "preto", pts[i], grelha(n1, NA), {k: q[i] for k, q in w.items()}, uv[i], fo[i])
    # renda: so para fora e para os lados, nunca do lado do pescoco
    ang = np.degrees(np.arctan2(np.sin(ph), np.cos(ph))); js = [j for j in np.argsort(ang) if abs(ang[j]) <= 128]; n2 = len(rho) - n1 + 1; idx = A([[(n1 - 1 + k) * NA + j for j in js] for k in range(n2)]).ravel(); vr = pts[idx].copy(); lar = len(js); vr[:lar] -= d[idx][:lar] * .0004
    comp = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts[(n1 + 2) * NA + A(js)], axis=0), axis=1))]; uvr = np.c_[np.tile(comp / comp[-1], n2), np.repeat(np.linspace(1, 0, n2), lar)]; peca("Renda_" + l, "renda", vr, grelha(n2, lar, False), {k: q[idx] for k, q in w.items()}, uvr, fo[idx])
    e = [(n1 - 1) * NA + j for j in range(NA)] + [(n1 - 1) * NA]; no = d[e]; tv, tf, _ = tubo(pts[e] + no * .0004, .0021, 7); src = np.repeat(e, 7); peca("Vivo_" + l, "ouro", tv, tf, {k: q[src] for k, q in w.items()})
    # botao na ponta de dentro, a frente
    j = int(np.argmin(np.abs(ang - 128))); k0 = 9 * NA + j; cb, nb = pts[k0] + d[k0] * .0005, uni(d[k0]); t1 = uni(np.cross(nb, [0, 0, 1.0])); t2 = np.cross(nb, t1); pf = [(0, 1.0), (.25, 1.02), (.48, .93), (.62, .74), (.60, .60), (.52, .45), (.50, .02)]; a = np.arange(20) * 2 * np.pi / 20; vb = np.concatenate([cb + nb * (h * .0085) + .0088 * q * (np.outer(np.cos(a), t1) + np.outer(np.sin(a), t2)) for h, q in pf])
    peca("Botao_" + l, "ouro", vb, grelha(len(pf), 20), {k: np.full(len(vb), q[k0]) for k, q in w.items()}, None, np.tile(cb - nb * .01, (len(vb), 1)))
# ================================================= camiseta
zs = np.r_[.7500, .7535, .7545, .7520, .7480, np.linspace(.742, .48, 22)]; ra = np.r_[.0535, .0540, .0560, .0590, .0605, np.interp(np.linspace(.742, .48, 22), [.48, .56, .62, .685, .715, .735, .742], [.108, .100, .095, .092, .086, .072, .064])]; N = 56; th = np.arange(N) * 2 * np.pi / N; lin = []
for z, a in zip(zs, ra): b = a * (.94 if z > .74 else np.interp(z, [.48, .62, .70, .74], [.90, .97, .96, .94])); f = np.cos(th) * .5 + .5; lin.append(np.c_[CX + a * np.sin(th), .008 - (.012 * suave(-z, -.75, -.68)) - b * np.cos(th), z - .020 * f ** 2 * suave(z, .70, .745)])
v = np.concatenate(lin); k_ = np.clip((v[:, 1] + .02) / .05, 0, 1) * suave(-v[:, 2], -.735, -.70); v[:, 1] -= k_ * .030; v[:, 0] = CX + (v[:, 0] - CX) * (1 - .16 * suave(-v[:, 2], -.74, -.68)); peca("Camiseta", "malha", v, grelha(len(zs), N), tronco(v[:, 2]), np.c_[np.tile(th / 6.2832 * .6, len(zs)), np.repeat(zs, N)], np.tile([CX, 0, .62], (len(v), 1)))
# ================================================= calca
cos_calca()
for l, sg in (("E", 1), ("D", -1)): perna(l, sg); bota(l, sg)
# ================================================= cartola
N = 72; th = np.arange(N) * 2 * np.pi / N; ce = A([CX, .047, 1.022]); inc = math.radians(-7); eu, ev = A([0, math.sin(-inc), math.cos(inc)]), A([0, math.cos(inc), -math.sin(-inc)]); rx, ry = .1560, .1690; H = .165
PH = [(0.02, H - .004, 0), (.30, H - .001, 0), (.70, H, 0), (.90, H + .001, 0), (.965, H - .002, 0), (.990, H - .010, 0), (.988, H - .022, 0), (.965, H * .75, 0), (.945, H * .5, 0), (.950, H * .25, 0), (.985, H * .08, 0), (1.02, .006, 0), (1.10, .003, .1), (1.24, .004, .35), (1.40, .008, .72), (1.52, .012, 1), (1.555, .012, 1.06), (1.565, .008, 1.06), (1.555, .003, 1.06), (1.52, .001, 1), (1.38, -.003, .7), (1.20, -.008, .3), (1.05, -.010, .05), (.97, -.004, 0), (.94, .03, 0), (.93, .08, 0)]
def chapeu(perf):
    l = []
    for r, h, cu in perf: hh = h + cu * (.030 * np.abs(np.sin(th)) ** 2.4 - .010 * np.abs(np.cos(th)) ** 2); l.append(ce + np.outer(hh, eu) + np.outer(r * rx * np.sin(th), [1.0, 0, 0]) + np.outer(-r * ry * np.cos(th), ev))
    return np.concatenate(l)
def lados(perf, m0): v = chapeu(perf); f = grelha(len(perf), N); q = f[m0 * N]; no = np.cross(v[q[1]] - v[q[0]], v[q[2]] - v[q[0]]); return v, f if no @ (v[q[0]] - ce) > 0 else [k[::-1] for k in f]
fin = []
for a, b in zip(PH, PH[1:]): fin += [tuple(np.array(a) * (1 - t) + np.array(b) * t) for t in (0,)]
fin += [PH[-1]]; v, f = lados(fin, 7); ac = np.r_[0, np.cumsum([math.hypot((q[0] - p[0]) * rx, q[1] - p[1]) for p, q in zip(fin, fin[1:])])]; peca("Cartola", "feltro", v, f, {"cabeca": 1}, np.c_[np.tile(th / 6.2832 * 1.0, len(fin)), np.repeat(ac, N)])
FT = [(.980, .058, 0), (.995, .056, 0), (1.004, .050, 0), (1.024, .018, 0), (1.028, .012, 0), (1.016, .008, 0)]; FT = [(r * (.985 if h > .03 else 1.0) + .004, h, c) for r, h, c in FT]; v, f = lados(FT, 2); peca("Fita2", "cetim", v, f, {"cabeca": 1}, np.c_[np.tile(th / 6.2832, len(FT)), np.repeat(np.linspace(0, .06, len(FT)), N)])
json.dump(dict(casaco=CASACO, chapeu=dict(c=[ce[0], ce[2], -ce[1]], n=[eu[0], eu[2], -eu[1]], f=[ev[0], ev[2], -ev[1]], rx=rx, ry=ry)), open(ARTE + "/circo.json", "w"), separators=(",", ":"))
exportar("circo")
