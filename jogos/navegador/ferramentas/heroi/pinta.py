"""Pinta a malha com as vistas de frente, lado e costas. python pinta.py idade malha.npz pasta_desenhos saida"""
import sys, json, numpy as np, cv2
from pathlib import Path
from numba import njit
from scipy.spatial import cKDTree
sys.path.insert(0, str(Path(__file__).parent)); from dados import IDADES; from recorte import mascara, caixa
idade = int(sys.argv[1]); I = IDADES[idade]; D = Path(sys.argv[3]) / I["nome"]; Z = np.load(sys.argv[2]); T = 2048
V, F, UV, N = Z["v"], Z["f"], Z["uv"], Z["n"]; lo, hi = V.min(0), V.max(0)
def le(f): return cv2.imread(str(f))
def alastra(im, m, k=5):
    """Cor de dentro prolongada para fora do contorno."""
    d = cv2.erode(m, np.ones((k, k), "u1")); _, l = cv2.distanceTransformWithLabels(1 - d, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.nonzero(d); t = np.zeros(l.max() + 1, "i"); t[l[ys, xs]] = np.arange(len(ys)); q = t[l]; return im[ys[q], xs[q]]
fundo_ = lambda im, m: m * (1 - ((im.astype('i').max(-1) - im.astype('i').min(-1) < 26) & (np.abs(np.arange(im.shape[1]) - (caixa(m)[0] + caixa(m)[2]) / 2) > (caixa(m)[2] - caixa(m)[0]) * .33)[None] & (np.arange(im.shape[0]) > (I['pesc'] / 1536 if idade != 4 else I['pesc'] / 1774) * im.shape[0])[:, None]).astype('u1'))
frente, costas, lado = le(D / "conceito.png"), le(D / "costas/vista.png"), le(D / "lado/vista.png")
mf, mc, ml = mascara(frente), mascara(costas), mascara(lado); xf = caixa(mf)
# --- cara lisa: tira olhos, sobrancelhas e boca (sao desenhados pelo jogo)
hsv = cv2.cvtColor(frente, cv2.COLOR_BGR2HSV).astype("i"); tir = np.zeros(mf.shape, "u1")
esc = lambda c, rx, ry: cv2.ellipse(np.zeros(mf.shape, "u1"), (int(c[0]), int(c[1])), (int(rx), int(ry)), 0, 0, 360, 1, -1)
for c in I["olhos"]: tir |= esc((c[0], c[1] - 3), I["oh"][0] * 1.42, I["oh"][1] * 1.42)
esc_ = (hsv[..., 2] < 120).astype("u1"); n, l, s, ce = cv2.connectedComponentsWithStats(esc_ * (1 - cv2.dilate(tir, np.ones((3, 3), "u1"))) * np.maximum(esc(I["sobr"][0], I["oh"][0] * 1.3, I["oh"][1] * .82), esc(I["sobr"][1], I["oh"][0] * 1.3, I["oh"][1] * .82)))
for c in I["sobr"]:
    k = l[c[1] - 6:c[1] + 7, c[0] - 8:c[0] + 9]; k = np.bincount(k[k > 0]).argmax() if (k > 0).any() else 0; print("sobrancelha", k, s[k].tolist() if k else None)
    if k: tir |= cv2.dilate((l == k).astype("u1"), np.ones((13, 13), "u1"))
b = I["boca"]; tir |= esc((b[0], b[1] + b[2] * .06), b[2] * 1.28, b[2] * .42)
cabelo = cv2.dilate(((hsv[..., 2] < 95) & (tir == 0)).astype("u1"), np.ones((5, 5), "u1")); r = 0.5; peq = cv2.resize(np.where(cabelo[..., None] > 0, 0, frente).astype("u1"), None, fx=r, fy=r, interpolation=cv2.INTER_AREA)
# preenche por difusao (Laplace) so com pele a volta
pele_ = frente.astype("f4"); val = ((tir == 0) & (cabelo == 0) & (mf > 0)).astype("f4"); acc = np.zeros_like(pele_); w = np.zeros(mf.shape, "f4")
for sg in (6, 14, 30, 60):
    g = cv2.GaussianBlur(val, (0, 0), sg); q = cv2.GaussianBlur(pele_ * val[..., None], (0, 0), sg) / np.maximum(g, 1e-6)[..., None]; a = np.clip(g * 3, 0, 1) * (1 - w); acc += q * a[..., None]; w += a
lisa = acc / np.maximum(w, 1e-6)[..., None]; mt = cv2.GaussianBlur(tir.astype("f4"), (0, 0), 9)[..., None]; mt = np.where((cabelo > 0)[..., None], 0, np.maximum(mt, tir[..., None])); frente_l = (frente * (1 - mt) + lisa * mt).astype("u1")
cv2.imwrite(sys.argv[4] + "_cara.png", frente_l)
# --- projecoes
def ajusta(m, a0, a1):
    x0, y0, x1, y1 = caixa(m); return lambda a, z: ((a - a0) / (a1 - a0) * (x1 - x0) + x0, y1 - (z - lo[2]) / (hi[2] - lo[2]) * (y1 - y0))
pf, pc, pl = ajusta(mf, lo[0], hi[0]), ajusta(mc, -hi[0], -lo[0]), ajusta(ml, lo[1], hi[1])
R = 768; esq = R / (hi[2] - lo[2]) * .96
A = Z["alta"]; NA = Z["na"]
def fundo(u, z, d):
    """Profundidade visivel (menor d) por pixel."""
    i = ((u - u.min()) * esq + 6).astype(int), ((z - lo[2]) * esq + 6).astype(int); g = np.full((R + 200, R + 200), 9.0, "f4"); np.minimum.at(g, i, d); return cv2.erode(g, np.ones((3, 3), "u1")), u.min()
def visivel(g, u, z, d): m, u0 = g; i = ((u - u0) * esq + 6).astype(int).clip(0, R + 199), ((z - lo[2]) * esq + 6).astype(int).clip(0, R + 199); return np.clip(1 - (d - m[i] - 0.012) / 0.01, 0, 1)
# --- texels
@njit
def raster(UV, T, idf, bar):
    for t in range(len(UV)):
        p = UV[t] * T - 0.5; x0 = max(int(p[:, 0].min()) - 1, 0); x1 = min(int(p[:, 0].max()) + 2, T - 1); y0 = max(int(p[:, 1].min()) - 1, 0); y1 = min(int(p[:, 1].max()) + 2, T - 1)
        d = (p[1, 0] - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (p[1, 1] - p[0, 1])
        if abs(d) < 1e-12: continue
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                b1 = ((x - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (y - p[0, 1])) / d; b2 = ((p[1, 0] - p[0, 0]) * (y - p[0, 1]) - (x - p[0, 0]) * (p[1, 1] - p[0, 1])) / d; b0 = 1 - b1 - b2
                m = min(b0, b1, b2)
                if m > -0.02 or (m > -0.6 and idf[y, x] < 0 and False): idf[y, x] = t; bar[y, x, 0] = b0; bar[y, x, 1] = b1; bar[y, x, 2] = b2
idf = np.full((T, T), -1, "i4"); bar = np.zeros((T, T, 3), "f4"); raster(UV.astype("f8"), T, idf, bar); ty, tx = np.nonzero(idf >= 0); fi = F[idf[ty, tx]]; bb = bar[ty, tx][..., None]
P = (V[fi] * bb).sum(1); Q = (N[fi] * bb).sum(1); Q /= np.linalg.norm(Q, axis=1, keepdims=True) + 1e-9; print("texels", len(P))
def alinha(im, m, proj, sinal):
    """Pequena deformacao suave do desenho para os seus contornos cairem nos vincos da malha."""
    import torch, torch.nn.functional as Fn
    u, w = proj(sinal * A[:, 0], A[:, 2]); h_, w_ = im.shape[:2]; e = 2; prof = np.full((h_ // e + 2, w_ // e + 2), 9.0, "f4"); i, j = (w / e).astype(int).clip(0, h_ // e), (u / e).astype(int).clip(0, w_ // e); d = A[:, 1] * (1 if sinal > 0 else -1); o = np.argsort(-d); prof[i[o], j[o]] = d[o]; nn = np.zeros((*prof.shape, 3), "f4"); nn[i[o], j[o]] = NA[o]
    vz = prof > 8; prof = cv2.medianBlur(prof, 3); nn = cv2.GaussianBlur(nn, (3, 3), 0); gd = np.hypot(cv2.Sobel(prof, cv2.CV_32F, 1, 0), cv2.Sobel(prof, cv2.CV_32F, 0, 1)); gn = sum(np.hypot(cv2.Sobel(nn[..., k], cv2.CV_32F, 1, 0), cv2.Sobel(nn[..., k], cv2.CV_32F, 0, 1)) for k in range(3)); bm = (gd > .06) | (gn > 2.6)
    lab = cv2.cvtColor(cv2.GaussianBlur(im, (5, 5), 0), cv2.COLOR_BGR2LAB); bi = np.zeros((h_, w_), "u1")
    for k in range(3): bi |= cv2.Canny(lab[..., k], 40 if k else 50, 90 if k else 110)
    bi &= cv2.erode(m, np.ones((3, 3), "u1")) * 255; bi |= cv2.morphologyEx(m, cv2.MORPH_GRADIENT, np.ones((3, 3), "u1")) * 255; bi = cv2.resize(bi, (w_ // e, h_ // e), interpolation=cv2.INTER_AREA) > 60; bm = bm[:h_ // e, :w_ // e]
    dt = lambda b: torch.tensor(np.minimum(cv2.distanceTransform((~b).astype("u1"), cv2.DIST_L2, 5), 14)[None, None]); Dm, Di = dt(bm), dt(bi); nv = lambda p: torch.stack([p[:, 0] / (w_ / e) * 2 - 1, p[:, 1] / (h_ / e) * 2 - 1], 1)[None, None]
    pm = torch.tensor(np.argwhere(bm)[:, ::-1].copy(), dtype=torch.float32); pi = torch.tensor(np.argwhere(bi)[:, ::-1].copy(), dtype=torch.float32); G = torch.zeros(1, 2, 30, 20, requires_grad=True); op = torch.optim.Adam([G], lr=.25); am = lambda q, p: Fn.grid_sample(q, nv(p), align_corners=False, mode="bicubic" if q is G else "bilinear", padding_mode="border")[0, :, 0].T
    for k in range(260):
        c = am(Di, pm + am(G, pm)).mean() + 1.4 * am(Dm, pi - am(G, pi)).mean(); su = ((G[..., 1:] - G[..., :-1]) ** 2).mean() + ((G[..., 1:, :] - G[..., :-1, :]) ** 2).mean(); ls = c + .10 * su + .004 * (G ** 2).mean(); op.zero_grad(); ls.backward(); op.step()
        if k in (0, 259): print("alinha", round(float(c), 3), "max", round(float(G.abs().max()) * e, 1), "px")
    g = cv2.resize(np.moveaxis(G.detach().numpy()[0], 0, -1), (w_, h_), interpolation=cv2.INTER_CUBIC) * e
    ym = caixa(m); q = ym[1] + (I['queixo'] - xf[1]) / (xf[3] - xf[1]) * (ym[3] - ym[1]); g *= np.clip((np.arange(h_) - q) / 40, 0, 1)[:, None, None]  # a cabeca ja esta certa: so ajusta o corpo
    def novo(a, z): x_, y_ = proj(a, z); a_, b_ = x_.astype(int).clip(0, w_ - 1), y_.astype(int).clip(0, h_ - 1); return x_ + g[b_, a_, 0], y_ + g[b_, a_, 1]
    return novo
def cor(im, m, xy):
    im = alastra(im, m, 7); n = len(xy[0]); L = 8192; k = -n % L; g = lambda a: np.pad(a.astype("f4"), (0, k)).reshape(-1, L)
    return cv2.remap(im, g(xy[0]), g(xy[1]), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).reshape(-1, 3)[:n].astype("f4")
x, y, z = P.T; vistas = []
gf, gc_ = fundo(A[:, 0], A[:, 2], A[:, 1]), fundo(A[:, 0], A[:, 2], -A[:, 1]); ge, gd = fundo(A[:, 1], A[:, 2], -A[:, 0]), fundo(A[:, 1], A[:, 2], A[:, 0])
lim = lambda c, e: np.clip((c - 0.12) / 0.88, 0, 1) ** e
wf = lim(-Q[:, 1], 1.5) * visivel(gf, x, z, y); wc = lim(Q[:, 1], 1.5) * visivel(gc_, x, z, -y); we = lim(Q[:, 0], 3) * visivel(ge, y, z, -x) * .5; wd = lim(-Q[:, 0], 3) * visivel(gd, y, z, x) * .5
qf, qc = alinha(frente, mf, pf, 1), alinha(costas, mc, pc, -1)
CF, CC, CL = cor(frente_l, fundo_(frente, mf), qf(x, z)), cor(costas, fundo_(costas, mc), qc(-x, z)), cor(lado, ml, pl(y, z))
# o lado so entra onde concorda com o que a frente e as costas dizem ali perto
# (vizinhanca medida pela superficie: o lado de dentro do braco herda do braco, nunca do colete que esta ao lado)
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import dijkstra
base = wf + wc; _, so, inv = np.unique(np.round(V, 5), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); VV = V[so]; FF = inv[F]; ab = np.concatenate([FF[:, [0, 1]], FF[:, [1, 2]], FF[:, [2, 0]]]); ab = np.unique(np.sort(ab, 1), axis=0); ab = ab[ab[:, 0] != ab[:, 1]]
gr = coo_matrix((np.linalg.norm(VV[ab[:, 0]] - VV[ab[:, 1]], axis=1) + 1e-7, (ab[:, 0], ab[:, 1])), (len(VV),) * 2).tocsr(); CB = (CF * wf[:, None] + CC * wc[:, None]) / np.maximum(base, 1e-6)[:, None]
canto = FF[idf[ty, tx], bar[ty, tx].argmax(1)]; forte = base > .3; ds = np.bincount(canto[forte], minlength=len(VV)); cv = np.stack([np.bincount(canto[forte], CB[forte, k], len(VV)) for k in range(3)], 1) / np.maximum(ds, 1)[:, None]
_, _, fonte = dijkstra(gr, directed=False, indices=np.nonzero(ds > 2)[0], min_only=True, return_predecessors=True); cv = np.where((fonte >= 0)[:, None], cv[np.maximum(fonte, 0)], cv.mean(0)); gm = gr + gr.T; gm.data[:] = 1; gm = gm.multiply(1 / np.maximum(gm.sum(1), 1)).tocsr()
for _ in range(4): cv = np.where((ds > 2)[:, None], cv, gm @ cv)
viz = (cv[FF[idf[ty, tx]]] * bb).sum(1)
conc = np.exp(-(np.linalg.norm(CL - viz, axis=1) / 45) ** 2); we *= conc; wd *= conc; wl = we + wd
# sapatos: a vista de lado manda nas laterais (de frente so se ve a biqueira)
zt = lo[2] + (xf[3] - I["torno"][1]) / (xf[3] - xf[1]) * (hi[2] - lo[2]); pe = np.clip((zt - z) / (.012 * I["alto"]), 0, 1); ql = lim(np.abs(Q[:, 0]), 1.2); wl = wl * (1 - pe) + ql * 1.4 * pe; wf *= 1 - pe * ql * .85; wc *= 1 - pe * ql * .85; base = wf + wc
W = base + wl; C = (CF * wf[:, None] + CC * wc[:, None] + CL * wl[:, None]) / np.maximum(W, 1e-6)[:, None]; fr = np.clip(W / 0.10, 0, 1)[:, None]; C = C * fr + viz * (1 - fr)
# atras das orelhas e cabelo, nao pele
zq = lo[2] + (xf[3] - I["queixo"]) / (xf[3] - xf[1]) * (hi[2] - lo[2]); pele = (C[:, 2] > C[:, 0] * 1.35) & (C[:, 2] > 110); cab = z > zq; esc2 = cab & (C.max(1) < 75)
or_ = cab & pele & (wf > .1); xo = np.quantile(np.abs(x[or_]), .995); yo = np.median(y[or_ & (np.abs(x) > xo * .93)]); print("orelha y", round(float(yo), 3))
tr = cab & pele & (y > yo + I["alto"] * .022) & (np.abs(x) < xo * .9); _, q = cKDTree(P[esc2][::5]).query(P[tr], workers=-1); C[tr] = C[esc2][::5][q]
# a franja sobressai da testa: ajusta uma superficie lisa a testa e o que passa dela e cabelo (as pontas, por baixo, ficavam cor de pele)
ez_ = (hi[2] - lo[2]) / (xf[3] - xf[1]); ex_ = (hi[0] - lo[0]) / (xf[2] - xf[0]); zo = lo[2] + (xf[3] - np.mean([c[1] for c in I["olhos"]])) * ez_; xc = lo[0] + (np.mean([c[0] for c in I["olhos"]]) - xf[0]) * ex_; dol = abs(I["olhos"][1][0] - I["olhos"][0][0]) * ex_
faixa = (z > zo - dol * .25) & (z < zo + dol * 1.5) & (np.abs(x - xc) < dol * 1.15) & (y < yo - dol * .35); X_, Z_ = (x - xc) / dol, (z - zo) / dol; M_ = np.stack([np.ones_like(X_), X_, Z_, X_ ** 2, Z_ ** 2, X_ * Z_, X_ ** 4], 1); aj = np.nonzero(faixa & pele & (wf > .45))[0][::7]
for _ in range(12): co_ = np.linalg.lstsq(M_[aj], y[aj], rcond=None)[0]; r_ = y[aj] - M_[aj] @ co_; aj = aj[(r_ > -.05 * dol) & (r_ < .12 * dol)] if _ > 2 else aj[r_ > np.quantile(r_, .06)]
ue, we_ = pf(x, z); sob = np.any([((ue - c[0]) / (I['oh'][0] * 1.7)) ** 2 + ((we_ - c[1]) / (I['oh'][1] * .95)) ** 2 < 1 for c in I['sobr']], 0); fora = faixa & pele & (z > zo + dol * .42) & (y - M_ @ co_ < np.where(sob, -.2, -.075) * dol); _, q = cKDTree(P[esc2][::5]).query(P[fora], workers=-1); C[fora] = C[esc2][::5][q]; print("franja", int(fora.sum()), "de", int(faixa.sum()), "ajuste", len(aj))
# cinzento do fundo que entrou pelas bordas e brilhos soltos no cabelo
zj = lo[2] + (xf[3] - I["joelho"][1]) / (xf[3] - xf[1]) * (hi[2] - lo[2]); mx, mn = C.max(1), C.min(1); mau = (z > zj) & (mx - mn < 24) & (mx > 105) | cab & (mx - mn < 30) & (mx > 88)
_, q = cKDTree(P[~mau][::3]).query(P[mau], workers=-1); C[mau] = np.where(cab[mau][:, None], C[~mau][::3][q], viz[mau]); print("limpos", int(mau.sum()))
print("cobertura", round(float((W > .1).mean()), 3), "IoU costas", round(float((mf & mc[:, ::-1]).sum() / (mf | mc[:, ::-1]).sum()), 3))
# --- partes: 1 pele 2 cabelo 3 casaco 4 calcas 5 tenis 6 detalhe 7 colete (0 = meias, solas, atacadores)
u, w_ = pf(x, z); dx = np.abs(u - I["cx"]); L = lambda c: cv2.cvtColor((np.asarray(c, "f4") / 255).reshape(1, -1, 3), cv2.COLOR_RGB2LAB)[0]; CLab = np.concatenate([L(k[:, ::-1]) for k in np.array_split(C, 60)]); qx = I["queixo"]; tudo = np.ones(len(x), bool)
maos = (dx > I["pulso"][0] * .86) & (w_ > I["cotovelo"][1]); cabeca = w_ < qx + 45; pern = {1: (1180, 1300), 2: (1080, 1275)}.get(idade, (0, 0)); pernas = (w_ > pern[0]) & (w_ < pern[1])
topo = (w_ > qx) & (w_ < I["coxa"][1] + 20)
REFS = [(1, (233, 166, 114), maos | cabeca | pernas), (1, (185, 112, 72), maos | cabeca | pernas), (1, (240, 150, 110), cabeca), (2, (45, 38, 36), cabeca), (2, (75, 66, 62), cabeca)]
REFS += {1: [(3, (242, 226, 202), topo), (3, (205, 180, 150), topo), (6, (28, 52, 92), topo & (dx < 150) & (w_ < 985)), (0, (165, 135, 95), topo & (dx < 150)), (4, (48, 88, 140), (w_ > 955) & (w_ < 1235)), (4, (100, 135, 175), (w_ > 1100) & (w_ < 1235)), (4, (25, 50, 85), (w_ > 985) & (w_ < 1235)), (0, (242, 234, 228), w_ > 1230), (5, (165, 38, 38), w_ > 1290), (5, (95, 20, 22), w_ > 1290), (0, (200, 180, 155), w_ > 1290)],
 2: [(3, (34, 46, 150), topo & (w_ < 925)), (3, (15, 22, 85), topo & (w_ < 925)), (4, (62, 128, 88), (w_ > 880) & (w_ < 1115)), (4, (245, 205, 45), (w_ > 880) & (w_ < 1115)), (4, (30, 70, 50), (w_ > 880) & (w_ < 1115)), (0, (242, 234, 228), w_ > 1230), (5, (55, 55, 62), w_ > 1285), (0, (200, 180, 155), w_ > 1285)],
 3: [(3, (215, 95, 25), topo & (w_ < 805)), (3, (140, 55, 12), topo & (w_ < 805)), (7, (208, 180, 138), topo & (w_ < 790) & (dx < 185)), (7, (140, 115, 80), topo & (w_ < 790) & (dx < 185)), (4, (65, 95, 140), (w_ > 780) & (w_ < 1325)), (4, (35, 50, 80), (w_ > 780) & (w_ < 1325)), (4, (155, 168, 188), (w_ > 1230) & (w_ < 1325)), (6, (92, 145, 75), (w_ > 990) & (w_ < 1140)), (5, (112, 66, 42), w_ > 1300), (5, (60, 35, 22), w_ > 1300), (0, (240, 222, 190), w_ > 1330)],
 4: [(3, (34, 46, 150), topo), (3, (15, 22, 85), topo), (7, (110, 118, 65), topo & (dx < 185) ), (7, (62, 70, 35), topo & (dx < 185)), (4, (190, 155, 105), (w_ > 845) & (w_ < 1560)), (4, (125, 98, 62), (w_ > 845) & (w_ < 1560)), (5, (62, 48, 42), w_ > 1510), (0, (170, 130, 85), w_ > 1530)]}[idade]
dist = np.stack([np.linalg.norm((CLab - L([r[1]])) * [.6, 1, 1], axis=1) + np.where(r[2], 0, 1e4) for r in REFS], 1); par = np.array([r[0] for r in REFS])[dist.argmin(1)]
am = np.arange(0, len(P), 5); ar = cKDTree(P[am]); _, viz9 = ar.query(P, k=11, workers=-1); votos = np.stack([(par[am][viz9] == k).sum(1) for k in range(8)], 1); par = votos.argmax(1); print("partes", np.bincount(par, minlength=8).tolist())
# zonas que nenhum desenho mostra bem: a peca vem pela superficie e a cor e a dessa peca ali perto (sem misturar pecas nem fundo)
forte = (W > .42) & ~(cab & (par == 1) & (Q[:, 2] < -.45)); nv = len(VV); cp = np.zeros((nv, 8)); np.add.at(cp, (canto[forte], par[forte]), 1); tem = cp.sum(1) > 3; _, _, fo = dijkstra(gr, directed=False, indices=np.nonzero(tem)[0], min_only=True, return_predecessors=True); fo = np.maximum(fo, 0); pvs = cp.argmax(1); pvs = np.where(tem, pvs, pvs[fo])
for _ in range(6):  # contornos mais lisos entre pecas
    uh = np.eye(8)[pvs]; pvs = np.where(tem, pvs, (gm @ uh + .34 * uh).argmax(1))
mesma = forte & (par == pvs[canto]); q = np.maximum(np.bincount(canto[mesma], minlength=nv), 0); cs = np.stack([np.bincount(canto[mesma], C[mesma, k], nv) for k in range(3)], 1) / np.maximum(q, 1)[:, None]; tq = q > 2; val_ = tq.astype("f8"); cs[~tq] = 0
suave = np.eye(8)[pvs]
for _ in range(4): suave = .5 * suave + .5 * (gm @ suave)
cp_ = np.zeros((8, nv, 3))
for k in range(8):  # difusao dentro de cada peca
    d_ = pvs == k
    if not d_.any() or not (d_ & tq).any(): continue
    md = np.median(cs[d_ & tq], 0); cs[d_ & ~tq] = md; sub = gm.multiply(d_[None, :]).tocsr(); som = np.asarray(sub.sum(1)).ravel()
    for _ in range(60): nn_ = (sub @ (cs * d_[:, None])) / np.maximum(som, 1e-9)[:, None]; m_ = d_ & ~tq & (som > 0); cs[m_] = nn_[m_]
    ck = np.where(d_[:, None], cs, md); perto = d_.copy()
    for _ in range(3):  # a cor sai um pouco para fora da peca, para o contorno poder passar a meio dos triangulos
        sm = np.asarray(gm @ perto.astype("f8")); nn_ = (gm @ (ck * perto[:, None])) / np.maximum(sm, 1e-9)[:, None]; novo = ~perto & (sm > 0); ck[novo] = nn_[novo]; perto |= novo
    cp_[k] = ck
tri = FF[idf[ty, tx]]; bt = bar[ty, tx].clip(0, 1); bt = bt / bt.sum(1, keepdims=True); pt_ = np.einsum("ij,ijk->ik", bt, suave[tri]).argmax(1); enche_ = np.einsum("ij,ijk->ik", bt, cp_[pt_[:, None], tri])
conf = np.clip((W - .16) / .34, 0, 1) * (1 - np.clip((np.linalg.norm(C - enche_, axis=1) - 70) / 60, 0, 1) * (W < .5)); conf = np.where(cab & (par == 1) & (Q[:, 2] < -.45), 0, conf); conf = np.where(cab & (z > zq + .02 * I["alto"]) & (Q[:, 2] > -.45), 1, conf)
# sombra do cabelo borratada na pele, a frente e atras da orelha
conf = np.where(cab & (np.abs(Q[:, 2]) < .5) & (pt_ == 1) & (np.linalg.norm(C - enche_, axis=1) > 32), 0, conf)[:, None]; C = C * conf + enche_ * (1 - conf); par = np.where(conf[:, 0] < .5, pt_, par); print("preenchidos", int((conf[:, 0] < .5).sum()))
MEDIA = {int(k): C[par == k].mean(0)[::-1].round(1).tolist() for k in range(1, 8) if (par == k).any()}
pt = np.zeros((T, T), "u1"); pt[ty, tx] = par
tex = np.zeros((T, T, 3), "f4"); tex[ty, tx] = C; cheio = (idf >= 0).astype("u1"); saida = alastra(tex, cheio, 1)
np.savez(sys.argv[4] + "_tex.npz", P=P.astype("f4"), Q=Q.astype("f4"), C=C.astype("f4"), ty=ty, tx=tx, cheio=cheio)
ptc = alastra(pt[..., None], cheio, 1)[..., 0]; cv2.imwrite(sys.argv[4] + "_parte.png", ptc[::-1] * 32); _, qv = cKDTree(P[::4]).query(V, workers=-1); np.save(sys.argv[4] + "_pv.npy", par[::4][qv])
cv2.imwrite(sys.argv[4] + "_cor.png", saida[::-1].clip(0, 255).astype("u1"))
fx, fz = lambda px: (px - xf[0]) / (xf[2] - xf[0]) * (hi[0] - lo[0]) + lo[0], lambda py: (xf[3] - py) / (xf[3] - xf[1]) * (hi[2] - lo[2]) + lo[2]
json.dump(dict(media=MEDIA, ex=(hi[0] - lo[0]) / (xf[2] - xf[0]), ez=(hi[2] - lo[2]) / (xf[3] - xf[1]), x0=float(fx(0)), z0=float(fz(0))), open(sys.argv[4] + "_mapa.json", "w"), default=float)
