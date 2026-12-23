"""Cavas do colete (idade 3): redesenha na pintura a linha entre colete e manga, com bainha e costura.
O desenho de origem nao mostra a axila, e a pintura deixava ali uma borda aos dentes que se via com o braco levantado.
uso, em jogos/navegador, depois de monta.py: python ferramentas/heroi/cava.py pasta_com_heroi3_cor_e_parte.webp   (le de la, grava em public/heroi)"""
import json, os, struct, sys, cv2, numpy as np
from PIL import Image
from scipy.spatial import cKDTree
ARTE = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/heroi")); DE = sys.argv[1]; MANGA, COLETE = 3, 7
# linha da cava: peso do braco em cada direcao a volta do ombro (0 cima, 90 frente, 180 baixo, 270 costas). Costas e cimo seguem a costura que o desenho ja tinha.
GRAUS = [0, 30, 60, 90, 120, 150, 180, 210, 235, 250, 270, 290, 310, 330]
LINHA = {"E": [.17, .27, .47, .60, .60, .53, .44, .34, .26, .235, .25, .215, .19, .165], "D": [.21, .26, .43, .58, .60, .53, .44, .37, .31, .29, .345, .32, .335, .28]}

b = open(f"{ARTE}/heroi3.glb", "rb").read(); n = struct.unpack("<I", b[12:16])[0]; j = json.loads(b[20:20 + n]); o0 = 20 + n + 8
def ler(i):
    a = j["accessors"][i]; bv = j["bufferViews"][a["bufferView"]]; t = {5126: "<f4", 5123: "<u2", 5125: "<u4", 5121: "u1"}[a["componentType"]]; k = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}[a["type"]]
    r = np.frombuffer(b, t, a["count"] * k, o0 + bv.get("byteOffset", 0) + a.get("byteOffset", 0)).reshape(-1, k).astype("f8"); return r / np.iinfo(np.dtype(t)).max if a.get("normalized") else r
m = next(x for x in j["meshes"] if x["name"] == "Corpo_")["primitives"][0]; at = m["attributes"]; pele = j["skins"][0]; nomes = [j["nodes"][q]["name"] for q in pele["joints"]]; inv = ler(pele["inverseBindMatrices"]).reshape(-1, 4, 4).transpose(0, 2, 1)
P, U, JT, WT, F = ler(at["POSITION"]), ler(at["TEXCOORD_0"]), ler(at["JOINTS_0"]).astype(int), ler(at["WEIGHTS_0"]), ler(m["indices"]).astype(int).reshape(-1, 3)
# pontos repetidos nas costuras do mapa contam como um so, para alisar os pesos sem saltos
_, um, de = np.unique(P.round(6), axis=0, return_index=True, return_inverse=True); de = de.ravel(); ar = de[np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]])]; ar = np.concatenate([ar, ar[:, ::-1]]); gr = np.maximum(np.bincount(ar[:, 0], minlength=len(um)), 1)
cor = np.asarray(Image.open(f"{DE}/heroi3_cor.webp").convert("RGB")).astype("f4"); T = cor.shape[0]
pt = np.asarray(Image.open(f"{DE}/heroi3_parte.webp").convert("L")); pt = np.round(cv2.resize(pt, (T, T), interpolation=cv2.INTER_NEAREST) / 32.).astype("u1")
nova, nopt = cor.copy(), pt.copy(); passa = lambda x, a, b_: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b_ - a), 0, 1))
for l, s in (("E", 1), ("D", -1)):
    O = np.linalg.inv(inv[nomes.index("braco" + l)])[:3, 3]; w = sum((WT * (JT == nomes.index(q + l))).sum(1) for q in ("giro", "braco", "antebraco"))
    x = w[um].copy()
    for _ in range(60): x += .6 * (np.bincount(ar[:, 0], x[ar[:, 1]], len(um)) / gr - x)
    liso = x[de]; a = np.radians(75) * s; R = np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]]); Q = P * (1 - w[:, None]) + w[:, None] * ((P - O) @ R.T + O)  # braco aberto: as duas faces da axila afastam-se
    # cada ponto do mapa de cor: sitio no corpo e peso
    f = F[(np.linalg.norm(P - O, axis=1)[F] < .21).all(1) & (P[F][:, :, 0] * s > .055).all(1)]; ys, xs, tri, bc = [], [], [], []
    for i, t in enumerate(f):
        u = U[t] * T - .5; x0, y0 = np.floor(u.min(0)).astype(int); x1, y1 = np.ceil(u.max(0)).astype(int); gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); e1, e2 = u[1] - u[0], u[2] - u[0]; d = e1[0] * e2[1] - e1[1] * e2[0]
        if abs(d) < 1e-9 or np.ptp(u, axis=0).max() > 60 + 9000 * np.ptp(P[t], axis=0).max(): continue  # atravessa o mapa: pintaria outras zonas
        px, py = gx.ravel() - u[0, 0], gy.ravel() - u[0, 1]; v1 = (px * e2[1] - py * e2[0]) / d; v2 = (py * e1[0] - px * e1[1]) / d; k = (v1 >= -.02) & (v2 >= -.02) & (v1 + v2 <= 1.02); ys.append(gy.ravel()[k]); xs.append(gx.ravel()[k]); tri.append(np.full(k.sum(), i)); bc.append(np.c_[1 - v1 - v2, v1, v2][k])
    ys, xs, tri, bc = np.concatenate(ys) % T, np.concatenate(xs) % T, np.concatenate(tri), np.concatenate(bc); _, k = np.unique(ys * T + xs, return_index=True); ys, xs, tri, bc = ys[k], xs[k], tri[k], bc[k]
    q = np.einsum("nk,nkd->nd", bc, Q[f[tri]]); pe = np.einsum("nk,nk->n", bc, liso[f[tri]]); era = pt[ys, xs]; k = np.isin(era, (MANGA, COLETE)) | ((era == 2) & (q[:, 1] < O[1]));  # 2 = cabelo: lascas escuras perdidas no lado do colete
    ys, xs, q, pe, era = ys[k], xs[k], q[k], pe[k], era[k]
    tab = np.convolve(np.tile(np.interp(np.arange(360), GRAUS + [360], LINHA[l] + LINHA[l][:1]), 3), np.hanning(45) / np.hanning(45).sum(), "same")[360:720]
    limite = lambda q_: np.interp(np.degrees(np.arctan2(q_[:, 2] - O[2], q_[:, 1] - O[1])) % 360, np.arange(361), np.r_[tab, tab[0]])
    lim = limite(q); quer = np.where(pe > lim, MANGA, COLETE)
    def beira(classe):
        """Pontos onde a classe muda, vistos no corpo e nao no mapa (que tem costuras)."""
        kd = cKDTree(q[::3]); _, vz = kd.query(q[::2], 7, distance_upper_bound=.004, workers=2); c = np.append(classe[::3], 0)[vz]; return q[::2][((c == MANGA).any(1)) & ((c == COLETE).any(1))]
    # a borda nova e a linha exata onde o peso passa pelo limite, dentro de cada triangulo
    fv = liso - limite(Q); h = fv[f]; h = np.where(h == 0, 1e-9, h); cruza = []
    for a_, b_ in ((0, 1), (1, 2), (2, 0)): k = h[:, a_] * h[:, b_] < 0; u_ = np.where(k, h[:, a_] / np.where(k, h[:, a_] - h[:, b_], 1), np.nan)[:, None]; cruza.append(Q[f[:, a_]] * (1 - u_) + Q[f[:, b_]] * u_)
    cruza = np.stack(cruza, 1); k = np.isfinite(cruza[:, :, 0]).sum(1) == 2; seg = np.stack([c[np.isfinite(c[:, 0])] for c in cruza[k]]); linha = np.concatenate([seg[:, 0] * (1 - u_) + seg[:, 1] * u_ for u_ in np.linspace(0, 1, 12)])
    dv, dn = cKDTree(beira(era)).query(q, workers=2)[0], cKDTree(linha).query(q, workers=2)[0]
    # cor de cada tecido, tirada de perto e longe da borda antiga; so o que muda de tecido (ou estava sujo pela borda) e pintado
    orig = cor[ys, xs]; cheia = np.zeros_like(orig)
    for c in (MANGA, COLETE):
        k = np.nonzero((era == c) & (dv > .009))[0]; lu = orig[k].mean(1); me = np.median(orig[k], 0); k = k[(np.abs(orig[k] - me).max(1) < 60) & (lu > np.percentile(lu, 30))][::7]; alvo = quer == c; d, viz = cKDTree(q[k]).query(q[alvo], 160, workers=2); p = np.exp(-(d / (d[:, -1:] * .6)) ** 2); cheia[alvo] = (orig[k][viz] * p[..., None]).sum(1) / p.sum(1)[:, None]
    sujo = np.maximum(quer != era, 1 - passa(dv, .005, .010)); falta = (cheia - orig).mean(1); axila = passa(O[1] - q[:, 1], -.02, .02)
    sujo = np.maximum(sujo, (np.abs(orig - cheia).max(1) > 60) & (dn < .02) & (pe < .9)); sujo = np.maximum(sujo, .85 * axila * passa(falta, 8, 26) * (quer == MANGA) * (pe < .97))  # sombra antiga pintada na axila
    fim = orig + (cheia - orig) * sujo[:, None]
    # bainha: aresta clara, sombra do colete sobre a manga e dois pespontos
    col = quer == COLETE; g = lambda c, r: np.exp(-((dn - c) / r) ** 2); pesp = g(.0072, .0008) * col
    fim *= (1 - .30 * np.exp(-dn / .0035) * ~col - .16 * np.exp(-dn / .0009) * col - .22 * pesp + .05 * g(.0042, .0018) * col)[:, None]
    nova[ys, xs] = np.clip(fim, 0, 255); nopt[ys, xs] = quer
    print("cava", l, "pontos", len(ys), "mudaram de tecido", int((quer != era).sum()), "borda antes/depois", len(beira(era)), len(linha))
    # margem a volta das ilhas do mapa, para a borda delas nao misturar a cor antiga
    dentro = np.zeros((T, T), "u1"); dentro[ys, xs] = 1; ocup = np.zeros((T, T), "u1"); [cv2.fillConvexPoly(ocup, np.round(U[t] * T - .5).astype("i4"), 1) for t in F[(P[F][:, :, 1] > O[1] - .4).all(1)]]
    fora = (cv2.dilate(dentro, np.ones((9, 9), "u1")) > 0) & (ocup == 0) & (dentro == 0); fy, fx = np.nonzero(fora); _, i = cKDTree(np.c_[ys, xs]).query(np.c_[fy, fx]); nova[fy, fx] = nova[ys[i], xs[i]]; nopt[fy, fx] = nopt[ys[i], xs[i]]
Image.fromarray(nova.round().astype("u1")).save(f"{ARTE}/heroi3_cor.webp", quality=93, method=6); Image.fromarray((nopt * 32).astype("u1")).convert("RGB").save(f"{ARTE}/heroi3_parte.webp", lossless=True)
print("ok", os.path.getsize(f"{ARTE}/heroi3_cor.webp") // 1024, os.path.getsize(f"{ARTE}/heroi3_parte.webp") // 1024, "KB")
