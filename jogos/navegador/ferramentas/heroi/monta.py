"""Blender: fecha a mao na cana, poe esqueleto, animacoes e exporta. blender -b --python monta.py -- idade prefixo"""
import bpy, bmesh, os, sys, math, json, struct, time, subprocess, numpy as np
from pathlib import Path
from mathutils import Vector, Matrix, Quaternion
AQUI = Path(__file__).parent; RAIZ = AQUI.parents[1]; sys.path.insert(0, str(AQUI)); from dados import IDADES; from pecas import tubo, torno
a = sys.argv[sys.argv.index("--") + 1:]; IDADE = int(a[0]); PRE = a[1]; I = IDADES[IDADE]; M = json.load(open(PRE + "_mapa.json")); Z = np.load(PRE + ".npz"); PV = np.load(PRE + "_pv.npy"); T0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; v = Z["v"].astype("f8").copy(); A = np.array
px = lambda x: x * M["ex"] + M["x0"]; pz = lambda y: M["z0"] - y * M["ez"]; H = I["alto"]
suave = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def fundo(x, z, r):
    k = np.hypot(v[:, 0] - x, v[:, 2] - z) < r; y = v[k, 1]; return (y.min() + y.max()) / 2 if len(y) else 0.0
def art(n, s, r=.02):
    dx, y = I[n]; x = px(I["cx"] + s * dx); z = pz(y); return A([x, fundo(x, z, r * H), z])
J = {n + l: art(n, s) for n in ("ombro", "cotovelo", "pulso", "no", "coxa", "joelho", "torno") for l, s in (("E", 1), ("D", -1))}
for l in "ED": J["ombro" + l][1] = J["cotovelo" + l][1] = (J["ombro" + l][1] + J["cotovelo" + l][1]) / 2
# ------------------------------------------------ maos: as da malha saem e entram maos modeladas, com ossos em todos os dedos
import mao
TORCE = 78; PEG = {}; PUN = {}; RVARA = {1: .0120, 2: .0122, 3: .0118, 4: .0118}[IDADE]; F = Z["f"]; E0 = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); E0 = np.concatenate([E0, E0[:, ::-1]]); some_ = np.zeros(len(F), bool); fica = np.ones(len(v), bool); perto = np.abs(v[:, 0]) > np.abs(J["pulsoE"][0]) * .7
for l, sg in (("D", -1), ("E", 1)):
    W, K = J["pulso" + l], J["no" + l]; f = K - W; f[1] = 0; f /= np.linalg.norm(f); d = v - W; s = d @ f; dy, lt = d[:, 1], d @ np.cross(f, [0, 1, 0]); zona = perto & (np.sign(v[:, 0]) == sg) & (np.abs(lt) < .1 * H) & (s > -.1 * H)
    # fim da manga: onde a pele passa a ser a maioria
    bs = np.arange(-.04, .06, .005) * H; fr = [(PV[k] == 1).mean() if (k := zona & (s >= b) & (s < b + .010 * H)).sum() > 8 else 0 for b in bs]; sb = bs[next(i for i, q in enumerate(fr) if q >= .5)] + .004 * H
    q = zona & (PV == 1) & (s > sb) & (s < sb + .022 * H); meia = lambda a: (np.quantile(a[q], .03) + np.quantile(a[q], .97)) / 2; O = W + f * sb + A([0, 1, 0]) * meia(dy) + np.cross(f, [0, 1, 0]) * meia(lt); S = (s[zona].max() - sb) * 1.06
    # em repouso a palma ja olha para a coxa: o antebraco nao precisa de torcer
    p0 = A([0, -1, 0.0]); t0 = np.cross(f, p0); t0 *= np.sign(t0[2]) or 1; tw = A(Quaternion(Vector(f), math.radians(TORCE * sg)).to_matrix()); pp, tt = tw @ p0, tw @ t0; lado = 1 if np.dot(np.cross(f, tt), pp) > 0 else -1
    ext = lambda e_: np.clip((np.quantile((v[q] - O) @ e_, .95) - np.quantile((v[q] - O) @ e_, .05)) / 2 / S, .13, .185); pul = (ext(tt), ext(pp)); mv, mf, viz, gr = mao.malha(pul); mundo = lambda x, O=O, S=S, f=f, tt=tt, pp=pp: O + S * (np.outer(np.atleast_2d(x)[:, 0], f) + np.outer(np.atleast_2d(x)[:, 1], tt) + np.outer(np.atleast_2d(x)[:, 2], pp))
    PG, c = mao.pega(RVARA / S); PEG[l] = dict(O=O, S=S, f=f, p=pp, t=tt, lado=lado, v=mundo(mv), f_=mf if lado > 0 else mf[:, ::-1], w=mao.pesos(mv, viz, gr), uv=mv[:, :2], C=[mundo(A(p_)) for p_, _ in mao.cadeias()], c=mundo(c)[0], pega=PG)
    J["pulso" + l], J["no" + l] = O, O + f * S * .5
    # corte limpo: so a peca ligada a mao sai; os pontos da borda encostam ao plano do corte
    cor_ = sb - .006 * H; alem = zona & (s > cor_); mm = alem & (PV == 1); ponta = np.nonzero(mm)[0][s[mm].argmax()]; pz_ = np.zeros(len(v), bool); pz_[ponta] = True; lig = alem[E0].all(1)
    while True:
        n0 = pz_.sum(); pz_[E0[lig][pz_[E0[lig][:, 0]], 1]] = True
        if pz_.sum() == n0: break
    toca = pz_[F].any(1) & ~pz_[F].all(1); borda = np.zeros(len(v), bool); borda[F[toca].ravel()] = True; borda &= pz_; v[borda] -= np.outer(s[borda] - cor_, f); fica &= ~(pz_ & ~borda); some_ |= pz_[F].all(1)
    # punho dobrado: segue o contorno real da manga
    cv = v[borda | (zona & (s > cor_ - .034 * H) & (s <= cor_) & (np.abs(lt) < .062 * H))]; ct_ = O - f * (sb - cor_); e1, e2 = tt, pp; an = np.arctan2((cv - ct_) @ e2, (cv - ct_) @ e1); ra = np.hypot((cv - ct_) @ e1, (cv - ct_) @ e2); NA = 40; th = np.arange(NA) * 2 * np.pi / NA; rm = np.array([np.max(np.where(np.abs((an - q_ + np.pi) % (2 * np.pi) - np.pi) < .22, ra, 0)) for q_ in th]); rm = np.where(rm > 0, rm, np.median(rm[rm > 0])); rm = np.minimum(rm, np.median(rm) * 1.3)
    for _ in range(3): rm = .5 * rm + .25 * (np.roll(rm, 1) + np.roll(rm, -1))
    rp = pul[0] * S * .97; h_ = .026 * H; g_ = .0055 * H; prf = [(-h_ * 1.05, 0, -g_ * .5), (-h_ * 1.02, 0, g_ * .5), (-h_ * .90, 0, g_ * 1.0), (-h_ * .5, 0, g_ * 1.25), (-h_ * .1, 0, g_ * 1.15), (h_ * .12, 0, g_ * .75), (h_ * .20, 0, 0), (h_ * .16, 0, -g_ * .8), (0, .45, 0), (-h_ * .25, .9, 0), (-h_ * .7, 1, 0)]
    PUN[l] = ([ct_ + f * a_ + (e1 * math.cos(q_) + e2 * math.sin(q_)) * ((rm[k_] + c_) * (1 - b_) + rp * b_) for a_, b_, c_ in prf for k_, q_ in enumerate(th)], [tuple(x if lado > 0 else x) for x in [(i_ * NA + k_, i_ * NA + (k_ + 1) % NA, (i_ + 1) * NA + (k_ + 1) % NA, (i_ + 1) * NA + k_) for i_ in range(len(prf) - 1) for k_ in range(NA)]])
    print("mao", l, "manga", round(sb, 3), "tamanho", round(S, 3), "pulso", np.round(pul, 3).tolist())
inteira = ~some_; fica = np.zeros(len(v), bool); fica[F[inteira].ravel()] = True; novo_ = np.cumsum(fica) - 1; F = novo_[F[inteira]]; v, PV = v[fica], PV[fica]; Z = dict(v=v, f=F, uv=Z["uv"][inteira])
e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]])
# ------------------------------------------------ cabelo: sai a cabeleira da forma original, entram cranio liso, orelhas, lados curtos e cachos
import cabelo as cabelo_
_o = I["olhos"]; v, F, uv_, PV, CRANIO = cabelo_.cabeca(v, F, Z["uv"], PV, A([px((_o[0][0] + _o[1][0]) / 2), 0, pz(_o[0][1])]), A([I["oh"][0] * M["ex"] / 52, I["oh"][0] * M["ex"] / 52, I["oh"][1] * M["ez"] / 42])); Z = dict(v=v, f=F, uv=uv_)
FIOS = [(n_, m_, p_ * CRANIO["u"] + CRANIO["c"], f_, b_, u_) for n_, m_, p_, f_, b_, u_ in cabelo_.fios(CRANIO, IDADE == 4)]
# ------------------------------------------------ chapeu: aperta o cabelo e modela a peca por fora
CHAPEU = None
if IDADE == 4:
    b_ = I["sobr"]; ob = A([px((b_[0][0] + b_[1][0]) / 2), 0, pz(b_[0][1])]); oh_ = I["oh"][1] * M["ez"]; vk = np.concatenate([v, FIOS[0][2]]); k = (np.abs(vk[:, 2] - ob[2] - oh_ * 1.2) < .02) & (np.abs(vk[:, 0] - ob[0]) < .3 * H); yy = vk[k, 1]; cy = (yy.min() + yy.max()) / 2; ry = (yy.max() - yy.min()) / 2 * 1.04; rx = (I["olhos"][1][0] - I["olhos"][0][0]) * M["ex"] * 1.16
    ce = A([ob[0], cy, ob[2] + oh_ * 1.35]); inc = math.radians(11); eu = A([0, math.sin(inc), math.cos(inc)]); ev = A([0, math.cos(inc), -math.sin(inc)]); alt = rx * 1.02
    def aperta(v, cabelo):
        """O que esta debaixo do chapeu encosta-se a cabeca."""
        d = v - ce; hh_ = d @ eu; dx_, dy_ = d[:, 0], d @ ev; r_ = np.hypot(dx_ / rx, dy_ / ry)
        al_ = np.clip(hh_ / (alt * .92), 0, None); lim_ = np.where(hh_ > 0, .955 * np.sqrt(np.clip(1 - np.minimum(al_, .97) ** 3.2, .02, 1)), .955 + np.clip(-hh_ / (.075 * H), 0, 1) ** 1.3 * .75); f_ = np.where(cabelo & (hh_ > -.075 * H) & (r_ > lim_), lim_ / np.maximum(r_, 1e-6), 1)
        nh = np.where(cabelo & (hh_ > 0), np.minimum(hh_, alt * .90), hh_); return np.where((cabelo & (hh_ > -.075 * H))[:, None], ce + np.outer(dx_ * f_, [1, 0, 0]) + np.outer(dy_ * f_, ev) + np.outer(nh, eu), v)
    v = aperta(v, PV == 1); FIOS = [(n_, m_, aperta(p_, np.ones(len(p_), bool)), *q_) for n_, m_, p_, *q_ in FIOS]
    perfil = [(0, 1.0), (.35, .995), (.62, .97), (.78, .915), (.86, .83), (.885, .74), (.90, .60), (.925, .42), (.955, .24), (.98, .10), (1.0, .02), (1.03, -.02), (1.10, -.06), (1.20, -.13), (1.30, -.21), (1.40, -.30), (1.49, -.39), (1.52, -.425), (1.52, -.45), (1.49, -.45), (1.39, -.35), (1.28, -.25), (1.17, -.165), (1.07, -.10), (.985, -.06), (.96, .02), (.93, .30)]
    n_ = 72; vs = [ce + eu * (h_ * rx * (1 + .012 * math.sin(3 * 6.283 * q / n_) * (r0 > 1.1))) + A([1, 0, 0]) * (r0 * rx * math.cos(6.283 * q / n_)) + ev * (r0 * ry * math.sin(6.283 * q / n_)) for r0, h_ in perfil for q in range(n_ + 1)]
    fs = [(i * (n_ + 1) + q, i * (n_ + 1) + q + 1, (i + 1) * (n_ + 1) + q + 1, (i + 1) * (n_ + 1) + q) for i in range(len(perfil) - 1) for q in range(n_)]; ac = np.r_[0, np.cumsum([math.hypot(perfil[i + 1][0] - perfil[i][0], perfil[i + 1][1] - perfil[i][1]) for i in range(len(perfil) - 1)])]; uv_ = [(q / n_ * 5, ac[i] * 1.1) for i in range(len(perfil)) for q in range(n_ + 1)]
    fr0, fr1 = 7.0, 10.2; fita = [(.905 + .012, .60 * .5 + .02), (.985 + .012, .06)]  # fita a volta da copa
    fv = [ce + eu * (h_ * rx) + A([1, 0, 0]) * (r0 * rx * math.cos(6.283 * q / n_)) + ev * (r0 * ry * math.sin(6.283 * q / n_)) for r0, h_ in ((.945, .27), (.972, .262), (1.014, .055), (1.0, .02)) for q in range(n_ + 1)]
    CHAPEU = [("Chapeu", "chapeu", vs, fs, uv_), ("Chapeu_fita", "fita", fv, [(i * (n_ + 1) + q, i * (n_ + 1) + q + 1, (i + 1) * (n_ + 1) + q + 1, (i + 1) * (n_ + 1) + q) for i in range(3) for q in range(n_)], [(q / n_ * 5, i * .08) for i in range(4) for q in range(n_ + 1)])]
# ------------------------------------------------ forma: tira os carocos dos sapatos sem lhes comer o volume
def _alisa(v, F, peso, n, a=.55, b=-.562):
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); e = np.unique(np.sort(e, 1), axis=0); e = np.concatenate([e, e[:, ::-1]]); e = e[np.argsort(e[:, 0], kind="stable")]; q0, i0 = np.unique(e[:, 0], return_index=True); gr = np.diff(np.r_[i0, len(e)])[:, None]
    p = peso.astype("f8").copy()
    for _ in range(6): p[q0] = .5 * p[q0] + .5 * np.add.reduceat(p[e[:, 1]], i0) / gr[:, 0]
    p = np.minimum(p, peso.max())[q0][:, None]; v = v.copy()
    for i in range(2 * n): v[q0] += (a, b)[i % 2] * p * (np.add.reduceat(v[e[:, 1]], i0, axis=0) / gr - v[q0])
    return v


v = _alisa(v, F, (np.isin(PV, (0, 5)) & (v[:, 2] < J["tornoE"][2] + .02 * H) & (v[:, 2] > .012 * H)) * 1.0, 160)
# ------------------------------------------------ cara: globos, palpebras, labios, boca por dentro e formas de expressao
import cara as cara_
_o = I["olhos"]; CARA = cara_.fazer(v, F, Z["uv"], PV, px((_o[0][0] + _o[1][0]) / 2), pz(_o[0][1]), I["oh"][0] * M["ex"] / 52, I["oh"][1] * M["ez"] / 42, False, CRANIO["lisa"]); v, F, PV = CARA["v"], CARA["F"], CARA["PV"]; Z = dict(v=v, f=F, uv=CARA["uv"]); e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]])
def _so_pele(uv, F, v, PV):
    """Faces de pele que atravessam pedacos do mapa de cor apanhavam riscos: passam a usar um so ponto de pele boa."""
    from mathutils.kdtree import KDTree
    lidas = []
    for t in ("parte", "cor"):
        im = bpy.data.images.load(os.path.join(ARTE_, f"heroi{IDADE}_{t}.webp")); w_, h_ = im.size; q = np.empty(w_ * h_ * im.channels, "f"); im.pixels.foreach_get(q); lidas.append(q.reshape(h_, w_, im.channels)); bpy.data.images.remove(im)
    def pele(u):  # linhas de baixo para cima, como no Blender
        r = []
        for q in lidas: r.append(q[np.clip((u[..., 1] * q.shape[0]).astype(int), 0, q.shape[0] - 1), np.clip((u[..., 0] * q.shape[1]).astype(int), 0, q.shape[1] - 1)])
        return (np.floor(r[0][..., 0] * 255 / 32 + .5) == 1) & (r[1][..., :3].max(-1) > .25)
    alvo = np.nonzero((PV[F] == 1).all(1) & (v[F][:, :, 2].mean(1) > cara_z0))[0]; T = uv[alvo]; K = 6
    b = A([(i / K, j / K, 1 - (i + j) / K) for i in range(K + 1) for j in range(K + 1 - i)]); am = pele(np.einsum("sk,nkd->nsd", b, T))
    boa = am.all(1) & (np.ptp(T, axis=1).max(1) < .03); ce = v[F[alvo]].mean(1); ib = np.nonzero(boa)[0]; kd = KDTree(len(ib))
    for i, j in enumerate(ib): kd.insert(ce[j], i)
    kd.balance(); uv = uv.copy()
    for j in np.nonzero(~boa)[0]: uv[alvo[j]] = T[ib[kd.find(ce[j])[1]]].mean(0)
    print("cara: faces com a cor corrigida", int((~boa).sum()), "de", len(alvo)); return uv


ARTE_ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/heroi"); cara_z0 = pz(_o[0][1]) - .75 * (H - pz(_o[0][1])); Z["uv"] = _so_pele(Z["uv"].reshape(-1, 3, 2), F, v, PV)
me = bpy.data.meshes.new("Corpo"); me.from_pydata(v.tolist(), [], F.tolist()); me.uv_layers.new(name="UVMap").data.foreach_set("uv", Z["uv"].astype("f").ravel()); me.polygons.foreach_set("use_smooth", [True] * len(F)); corpo = bpy.data.objects.new("Corpo", me); sc.collection.objects.link(corpo); me.materials.append(bpy.data.materials.new("corpo"))
# ------------------------------------------------ cana
PM = PEG["D"]; PEGA, DIR = PM["c"], PM["t"]; CIMA = PM["p"] - DIR * np.dot(PM["p"], DIR); CIMA /= np.linalg.norm(CIMA); ECAN = {1: .56, 2: .80, 3: .92, 4: 1.02}[IDADE]
exec(open(AQUI / "cana.py", encoding="utf8").read()); TODAS = [corpo]; TC = [-.13, ECAN * .30, ECAN * .58, ECAN * .80, ECAN]
ABAS = []
for nome_, mt_, vs_, fs_, uv_ in CHAPEU or []:
    m = bpy.data.meshes.new(nome_); m.from_pydata([tuple(q) for q in vs_], [], [f_[::-1] for f_ in fs_]); m.uv_layers.new(name="UVMap").data.foreach_set("uv", A([uv_[i] for f_ in fs_ for i in f_[::-1]], "f").ravel()); m.polygons.foreach_set("use_smooth", [True] * len(m.polygons)); m.materials.append(bpy.data.materials.new(mt_)); o = bpy.data.objects.new(nome_, m); sc.collection.objects.link(o); TODAS.append(o); ABAS.append((o, A(vs_)))
for l in "ED":
    g_ = PEG[l]; m = bpy.data.meshes.new("Mao_" + l); m.from_pydata(g_["v"].tolist(), [], g_["f_"].tolist()); m.uv_layers.new(name="UVMap").data.foreach_set("uv", (g_["uv"][g_["f_"].ravel()] * .5 + .3).astype("f").ravel()); m.polygons.foreach_set("use_smooth", [True] * len(m.polygons)); m.materials.append(bpy.data.materials.new("mao")); o = bpy.data.objects.new("Mao_" + l, m); sc.collection.objects.link(o); TODAS.append(o)
    for i, n in enumerate(["mao" + l] + [f"dedos{q}{k}{l}" for q in range(1, 5) for k in "abc"] + [f"polegar{k}{l}" for k in "abc"]):
        gr_ = o.vertex_groups.new(name=n)
        for j_ in np.nonzero(g_["w"][:, i] > .002)[0]: gr_.add([int(j_)], float(g_["w"][j_, i]), "REPLACE")
    dentro = suave(-g_["uv"][:, 0], -.03, .14); gm, ga = o.vertex_groups["mao" + l], o.vertex_groups.new(name="antebraco" + l)
    for j_ in np.nonzero(dentro > .002)[0]: ga.add([int(j_)], float(dentro[j_]), "REPLACE"); gm.add([int(j_)], float(1 - dentro[j_]), "REPLACE")
    vs, fs = PUN[l]; m = bpy.data.meshes.new("Punho_" + l); m.from_pydata([tuple(q) for q in vs], [], fs); bm_ = bmesh.new(); bm_.from_mesh(m); bmesh.ops.recalc_face_normals(bm_, faces=bm_.faces); bm_.faces.ensure_lookup_table(); fc = max(bm_.faces, key=lambda q: (q.calc_center_median() - Vector(g_["O"])).cross(Vector(g_["f"])).length)
    if fc.normal.dot(fc.calc_center_median() - Vector(g_["O"])) < 0: bmesh.ops.reverse_faces(bm_, faces=bm_.faces)
    bm_.to_mesh(m); bm_.free(); m.uv_layers.new(name="UVMap"); m.polygons.foreach_set("use_smooth", [True] * len(m.polygons)); m.materials.append(bpy.data.materials.new("punho")); o = bpy.data.objects.new("Punho_" + l, m); sc.collection.objects.link(o); TODAS.append(o); o.vertex_groups.new(name="antebraco" + l).add(list(range(len(vs))), 1, "REPLACE")
def gola():
    """Gola redonda por cima do recorte da pintura, que ficava serrilhado junto ao pescoco."""
    cx = px((I["olhos"][0][0] + I["olhos"][1][0]) / 2); esc = I["oh"][0] * M["ex"] / 52; roupa = (PV == 3) | ((PV == 7) & (IDADE == 3)); us_g = np.unique(F[roupa[F].all(1)]); q = v[us_g]; zt = np.quantile(q[:, 2], .995); q0 = q[:, 2] > zt - 70 * esc; q, us_g = q[q0], us_g[q0]; k0 = np.abs(q[:, 0] - cx) < 110 * esc; q, us_g = q[k0], us_g[k0]
    cy_ = (np.quantile(q[:, 1], .1) + np.quantile(q[:, 1], .9)) / 2; an = np.arctan2(q[:, 1] - cy_, q[:, 0] - cx); ra = np.hypot(q[:, 0] - cx, q[:, 1] - cy_); n_ = 96; t = np.arange(n_) * 2 * np.pi / n_; P = []
    for x in t: d = np.abs(np.angle(np.exp(1j * (an - x)))) < .16; i_ = np.nonzero(d)[0]; i_ = i_[np.argsort(ra[i_])[:max(3, len(i_) // 12)]] if len(i_) else i_; P.append((np.median(ra[i_]), np.median(q[i_, 2])) if len(i_) else (np.nan, np.nan))
    P = A(P); ok = ~np.isnan(P[:, 0]); P = np.stack([np.interp(t, t[ok], P[ok, c_], period=2 * np.pi) for c_ in (0, 1)], 1)
    for _ in range(40): P = .5 * P + .25 * (np.roll(P, 1, 0) + np.roll(P, -1, 0))
    m_ = 14; b_ = np.arange(m_) * 2 * np.pi / m_; dir_ = np.c_[np.cos(t), np.sin(t)]; canel = 1 + .07 * np.cos(t * 48)[:, None]; r1 = P[:, 0][:, None] + 14 * esc + 14 * esc * np.cos(b_)[None] * canel; z1 = P[:, 1][:, None] - 4 * esc + 14 * esc * np.sin(b_)[None] * canel
    vs = np.stack([cx + r1 * dir_[:, :1], cy_ + r1 * dir_[:, 1:], z1], -1).reshape(-1, 3); fs = cara_.grelha(n_ + 0, m_) + [((n_ - 1) * m_ + j, (n_ - 1) * m_ + (j + 1) % m_, (j + 1) % m_, j) for j in range(m_)]
    no = np.cross(vs[fs[3][1]] - vs[fs[3][0]], vs[fs[3][2]] - vs[fs[3][0]]); mi = A([cx + (P[0, 0] + 14 * esc) * dir_[0, 0], cy_, P[0, 1] - 4 * esc]); fs = fs if no @ (vs[fs[3][0]] - mi) > 0 else [f_[::-1] for f_ in fs]
    uvv = np.zeros((len(v), 2)); uvv[F.ravel()] = Z["uv"].reshape(-1, 2); so3 = PV[us_g] == 3; us_g, q = us_g[so3], q[so3]; alvo = us_g[np.argsort(np.abs(q[:, 2] - (zt - 45 * esc)) + np.abs(q[:, 0] - cx) + 3 * np.maximum(q[:, 1] - cy_, 0))[:1]]; print("gola: raio", (P[:, 0] / esc).min().round(1), (P[:, 0] / esc).max().round(1)); return ("Gola", "corpo", "peito", vs, fs, [tuple(uvv[alvo[0]])] * len(vs), {})
CARA["pecas"].append(gola())
for nome_, mt_, os_, vs_, fs_, uv_, mo_ in CARA["pecas"]:
    m = bpy.data.meshes.new(nome_); m.from_pydata(vs_.tolist(), [], [tuple(int(i) for i in f_) for f_ in fs_]); m.uv_layers.new(name="UVMap")
    if uv_ is not None: m.uv_layers[0].data.foreach_set("uv", A([uv_[i] for f_ in fs_ for i in f_], "f").ravel())
    m.polygons.foreach_set("use_smooth", [True] * len(m.polygons)); m.materials.append(bpy.data.materials.new(mt_)); o = bpy.data.objects.new(nome_, m); sc.collection.objects.link(o); TODAS.append(o); o.vertex_groups.new(name=os_).add(list(range(len(vs_))), 1, "REPLACE")
    if nome_ == "Lingua":  # a ponta tem osso proprio
        t_ = suave(-vs_[:, 1], *(-A(CARA["ossos"][4][1])[1] + A([-.006, .006]) * H / 1.16)); o.vertex_groups.clear(); gs_ = [o.vertex_groups.new(name=n) for n in ("linguaA", "linguaB")]
        for j_, q_ in enumerate(t_): gs_[0].add([j_], float(1 - q_), "REPLACE"); gs_[1].add([j_], float(q_), "REPLACE")
    if mo_:
        o.shape_key_add(name="Basis", from_mix=False)
        for k, d_ in mo_.items(): o.shape_key_add(name=k, from_mix=False).data.foreach_set("co", (vs_ + d_).astype("f").ravel())
for nome_, mt_, vs_, fs_, _, uv_ in FIOS:
    m = bpy.data.meshes.new(nome_); m.from_pydata(vs_.tolist(), [], fs_.tolist()); m.uv_layers.new(name="UVMap").data.foreach_set("uv", uv_.astype("f").ravel()); m.polygons.foreach_set("use_smooth", [True] * len(m.polygons)); m.materials.append(bpy.data.materials.new(mt_)); o = bpy.data.objects.new(nome_, m); sc.collection.objects.link(o); TODAS.append(o)
for k, l_ in cn.items():
    vs, fs = [], []
    for q in l_: n0 = sum(len(x) for x in vs); vs.append(A(q[0])); fs += [tuple(i + n0 for i in f_) for f_ in q[1]]
    if not vs: continue
    m = bpy.data.meshes.new("Cana_" + k); vv = np.concatenate(vs); m.from_pydata(vv.tolist(), [], fs); m.uv_layers.new(name="UVMap").data.foreach_set("uv", np.concatenate([[A(q[2][i]) for f_ in q[1] for i in f_] for q in l_]).astype("f").ravel()); m.polygons.foreach_set("use_smooth", [True] * len(m.polygons)); m.materials.append(bpy.data.materials.new(k)); o = bpy.data.objects.new("Cana_" + k, m); sc.collection.objects.link(o); TODAS.append(o)
    tc = (vv - PEGA) @ DIR
    for i in range(4):
        lo_ = suave(tc, TC[i] - .05, TC[i] + .05) if i else np.ones(len(tc)); hi_ = suave(tc, TC[i + 1] - .05, TC[i + 1] + .05) if i < 3 else np.zeros(len(tc)); w = lo_ * (1 - hi_); g = o.vertex_groups.new(name=f"cana{i}")
        for j in np.nonzero(w > .001)[0]: g.add([int(j)], float(w[j]), "REPLACE")
# ------------------------------------------------ esqueleto
arm = bpy.data.objects.new("Heroi", bpy.data.armatures.new("Esqueleto")); sc.collection.objects.link(arm); bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode="EDIT")
def osso(n, a, b, pai=None, deforma=True):
    e = arm.data.edit_bones.new(n); e.head, e.tail = Vector(a), Vector(b); e.roll = 0; e.use_deform = deforma
    if pai: e.parent = arm.data.edit_bones[pai]
cx = px(I["cx"]); hz = J["coxaE"][2] + .03 * H; nz = pz(I["pesc"]) + .005; ny = fundo(cx, nz, .03 * H); by = fundo(cx, (hz + nz) / 2, .03 * H); T = lambda t: (cx, by + (ny - by) * t, hz + (nz - .02 * H - hz) * t); qz = pz(I["queixo"])
osso("raiz", (0, 0, 0), (0, 0, .1), None, False); osso("anca", T(0), T(.25), "raiz"); osso("tronco", T(.25), T(.55), "anca"); osso("peito", T(.55), T(1), "tronco"); osso("pescoco", T(1), (cx, ny, qz + .012), "peito"); osso("cabeca", (cx, ny, qz + .012), (cx, ny, H), "pescoco")
for s in "ED": osso("olho" + s, CARA["olhos"][s], CARA["olhos"][s] - A([0, CARA["raio"], 0]), "cabeca", False)
for n_, a_, b_, pai_ in CARA["ossos"]: osso(n_, a_, b_, pai_, False)
for s in "ED":
    j = lambda n: J[n + s]; g = PEG[s]; osso("ombro" + s, T(.92) + A([(.03 if s == "E" else -.03) * H, 0, 0]), j("ombro"), "peito"); osso("braco" + s, j("ombro"), j("cotovelo"), "ombro" + s); osso("giro" + s, j("ombro"), j("ombro") + (j("cotovelo") - j("ombro")) * .5, "ombro" + s, False); osso("antebraco" + s, j("cotovelo"), j("pulso"), "braco" + s); osso("mao" + s, j("pulso"), j("no"), "antebraco" + s)
    osso("coxa" + s, j("coxa"), j("joelho"), "anca"); osso("perna" + s, j("joelho"), j("torno"), "coxa" + s); k = (np.sign(v[:, 0]) == (1 if s == "E" else -1)) & (v[:, 2] < .05 * H); y0 = v[k, 1].min(); y1 = v[k, 1].max(); xm = np.median(v[k, 0]); dd = A([xm, y0 + (y1 - y0) * .34, .03 * H]); osso("pe" + s, j("torno"), dd, "perna" + s); osso("ponta" + s, dd, (dd[0], y0, .03 * H), "pe" + s)
# dedos das duas maos
for s in "ED":
    for i, c in enumerate(PEG[s]["C"]):
        for k in range(3): n = lambda k: (f"dedos{i + 1}" if i < 4 else "polegar") + "abc"[k] + s; osso(n(k), c[k], c[k + 1], n(k - 1) if k else "mao" + s, False)
# molas: cabelo, aba do chapeu, colete e barra do calcao
MOLAS = {}; cb = FIOS[1][2]; bal = FIOS[1][4]; hc = CRANIO["C"] * CRANIO["u"] + CRANIO["c"]; hr = np.linalg.norm(cb - hc, axis=1); a0, a1 = np.quantile(hr, [.05, .97])
DS = dict(FD=(-.6, -.7, .5), F=(0, -.8, .7), FE=(.6, -.7, .5), T=(0, .1, 1), E=(.95, -.1, .3), D=(-.95, -.1, .3), NE=(.6, .75, .1), ND=(-.6, .75, .1), N=(0, .9, -.35))
if IDADE == 4: DS = {k: DS[k] for k in ("FD", "FE", "E", "D", "N")}
c = np.stack([((cb - hc) @ (A(d) / np.linalg.norm(d))) / hr for d in DS.values()], 1); c = np.exp(c * 9); c /= c.sum(1, keepdims=True); c = np.where(c < np.sort(c, 1)[:, [-3]], 0, c); c /= c.sum(1, keepdims=True)
for i, (n, d) in enumerate(DS.items()): d = A(d) / np.linalg.norm(d); osso("mola_cabelo" + n, hc + d * a0 * .7, hc + d * a1, "cabeca", False)
for (n_, *_), bl_ in zip(FIOS, (np.zeros(len(FIOS[0][2])), bal * .6)):
    o = bpy.data.objects[n_]; g = o.vertex_groups.new(name="cabeca"); [g.add([j], float(1 - q), "REPLACE") for j, q in enumerate(bl_)]
    for i, n in enumerate(DS if n_ == "Cabelo" else ()):
        g = o.vertex_groups.new(name="mola_cabelo" + n); [g.add([int(j)], float(bl_[j] * c[j, i]), "REPLACE") for j in np.nonzero(bl_ * c[:, i] > .001)[0]]
if IDADE == 4:
    for n, ang in dict(F=-90, E=0, T=90, D=180).items(): u_ = A([math.cos(math.radians(ang)), 0, 0]) * rx + ev * ry * math.sin(math.radians(ang)); osso("mola_aba" + n, ce + u_ * 1.0, ce + u_ * 1.52 - eu * rx * .42, "cabeca", False)
# orelhas: osso proprio, com mola
_c = A([px((_o[0][0] + _o[1][0]) / 2), 0, pz(_o[0][1])]); _u = A([I["oh"][0] * M["ex"] / 52, I["oh"][0] * M["ex"] / 52, I["oh"][1] * M["ez"] / 42]); _n = (v - _c) / _u
for n, sg in (("E", 1), ("D", -1)):
    p_ = (PV == 1) & (_n[:, 2] > -125) & (_n[:, 2] < 30); yo = float(np.median(_n[p_ & (_n[:, 0] * sg > 215), 1])); osso("mola_orelha" + n, _c + _u * [sg * 183, yo - 12, -48], _c + _u * [sg * 246, yo + 12, -38], "cabeca", False); MOLAS["mola_orelha" + n] = p_ * suave(_n[:, 0] * sg, 180, 216) * suave(_n[:, 1], yo - 62, yo - 30)
zc = J["coxaE"][2]
if IDADE > 2:
    zb = v[PV == 7][:, 2].min(); zt = nz - (nz - zb) * .35; lad = suave(v[:, 0] - cx, -.01, .03); desce = (PV == 7) * suave(-v[:, 2], -zt, -zb) * suave(-(v[:, 1] - by), -.02 * H, .03 * H) * .7
    for n, sg in (("E", 1), ("D", -1)): kf = np.nonzero((PV == 7) & (v[:, 1] < by))[0]; kf = kf[np.argsort(np.hypot(v[kf, 0] - cx - sg * .06 * H, v[kf, 2] - zb))[:60]]; yf = v[kf, 1].min(); osso("mola_colete" + n, (cx + sg * .06 * H, yf + .01, zt), (cx + sg * .06 * H, yf + .01, zb), "tronco", False); MOLAS["mola_colete" + n] = desce * (lad if sg > 0 else 1 - lad)
else:
    zb = v[PV == 4][:, 2].min()
    for n, sg in (("E", 1), ("D", -1)): jx, jy = J["coxa" + n][:2]; xm = np.median(v[(PV == 4) & (v[:, 2] < zb + .02 * H) & (np.sign(v[:, 0] - cx) == sg), 0]); zt = zb + (zc - zb) * .75; osso("mola_barra" + n, (jx, jy, zt), (xm, jy, zb), "coxa" + n, False); MOLAS["mola_barra" + n] = (PV == 4) * suave(-v[:, 2], -zt, -zb) * (np.sign(v[:, 0] - cx) == sg) * .55
for i in range(4): osso(f"cana{i}", noc(TC[i]), noc(TC[i + 1]), "maoD" if i == 0 else f"cana{i - 1}", False)
bpy.ops.object.mode_set(mode="OBJECT")
# ------------------------------------------------ pesos: calor + regras
bpy.ops.object.select_all(action="DESELECT"); corpo.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active = arm; bpy.ops.object.parent_set(type="ARMATURE_AUTO")
nomes = [b.name for b in arm.data.bones if b.use_deform]; ix = {n: i for i, n in enumerate(nomes)}; w = np.zeros((len(v), len(nomes))); gi = {g.index: ix[g.name] for g in corpo.vertex_groups if g.name in ix}
for q in me.vertices:
    for g in q.groups:
        if g.group in gi: w[q.index, gi[g.group]] = g.weight
vazio = w.sum(1) < 1e-4; print("sem peso", int(vazio.sum()), round(time.time() - T0, 1), "s", flush=True)
def seg(p, a, b): t = np.clip(((p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1); return np.linalg.norm(p - a - np.outer(t, b - a), axis=1)
if vazio.any():
    d = np.stack([seg(v[vazio], A(arm.data.bones[n].head_local), A(arm.data.bones[n].tail_local)) for n in nomes], 1); w[vazio] = (1 / (d + 1e-3)) ** 6
# o braco nao puxa o calcao, as pernas nem o que esta longe dele
for s, sg in (("E", 1), ("D", -1)):
    dm = seg(v, J["cotovelo" + s], J["pulso" + s]); lj = np.minimum(dm, seg(v, J["ombro" + s], J["cotovelo" + s])); solto = np.clip(np.isin(PV, (0, 4, 5)) | (PV == 1) & (v[:, 2] < J["coxaE"][2]), 0, 1) * suave(dm, .035 * H, .055 * H)
    for n in ("antebraco", "mao"): w[:, ix[n + s]] *= (1 - solto) * (1 - suave(dm, .075 * H, .10 * H)) * (v[:, 0] * sg > 0)
    for n in ("ombro", "braco"): w[:, ix[n + s]] *= 1 - solto
w[w.sum(1) < 1e-6, ix["anca"]] = 1; w /= w.sum(1, keepdims=True); z = v[:, 2]; so = lambda k, n, f: None
# cabeca rigida acima do queixo; cabelo e chapeu sempre com ela; nada da cabeca mexe com bracos
cab = suave(z, nz - .004 * H, qz + .006 * H); raio = np.hypot(v[:, 0] - cx, v[:, 1] - ny); cab = np.where((PV == 2) & (z > nz - .02 * H), 1, cab); cab = np.where((PV == 1) & (np.abs(v[:, 0] - cx) < .16 * H) & (z > nz - .03 * H), np.maximum(cab, suave(z, nz - .02 * H, qz)), cab); cab = np.where((PV == 3) | (PV == 6) & (z < qz) | (PV == 7) & (z < qz), 0, cab)
w *= (1 - cab)[:, None]; w[:, ix["cabeca"]] += cab; k = (PV == 3) | (PV == 7) & (z < qz) | (PV == 6); w[k, ix["peito"]] += w[k, ix["cabeca"]] + w[k, ix["pescoco"]] * .7; w[k, ix["cabeca"]] = 0; w[k, ix["pescoco"]] *= .3
# mao e pe rigidos; lados nao se misturam
for s, sg in (("E", 1), ("D", -1)):
    w[:, ix["antebraco" + s]] += w[:, ix["mao" + s]]; w[:, ix["mao" + s]] = 0  # a manga acaba no punho
    m = ((PV == 5) | (PV == 0)) & (z < J["torno" + s][2] - .01 * H) & (np.sign(v[:, 0]) == sg); b = A(arm.data.bones["ponta" + s].head_local)[1]; r = suave(v[:, 1], b + .02 * H, b - .02 * H); w[m] = 0; w[m, ix["pe" + s]] = 1 - r[m]; w[m, ix["ponta" + s]] = r[m]
    o_ = "D" if s == "E" else "E"
    for n in ("coxa", "perna", "pe", "ponta"): w[:, ix[n + s]] *= suave(v[:, 0] * sg, -.012 * H, .012 * H) if n == "coxa" else (v[:, 0] * sg > 0)
    for n in ("pe", "ponta"): c = (z > J["torno" + s][2] + .01 * H); w[c, ix["perna" + s]] += w[c, ix[n + s]]; w[c, ix[n + s]] = 0
for n, p_ in MOLAS.items(): ix[n] = w.shape[1]; w = np.c_[w * (1 - p_)[:, None], p_]
pano = ~np.isin(PV, (0, 2, 5)) & (v[:, 2] < nz) & (v[:, 2] > J["tornoE"][2] + .04 * H)  # roupa: passagens largas; cabeca, cabelo e pes: curtas
ee = np.concatenate([e, e[:, ::-1]]); ee = ee[np.argsort(ee[:, 0], kind="stable")]; dono, ini = np.unique(ee[:, 0], return_index=True); quantos = np.diff(np.r_[ini, len(ee)])[:, None]; w = w.astype("f4")
for it in range(40):
    m_ = np.add.reduceat(w[ee[:, 1]], ini, axis=0) / quantos; k_ = np.ones(len(dono), bool) if it < 3 else pano[dono]; w[dono[k_]] = .5 * w[dono[k_]] + .5 * m_[k_]
# coluna: a passagem anca > tronco > peito depende so da altura, por isso o peito nunca enruga ao torcer
esp = [ix[n] for n in ("anca", "tronco", "peito")]; S_ = w[:, esp].sum(1); u1, u2 = (suave(v[:, 2], T(k)[2] - .06 * H, T(k)[2] + .06 * H) for k in (.25, .58)); w[:, esp] = np.stack([S_ * (1 - u1), S_ * (u1 - np.minimum(u1, u2)), S_ * np.minimum(u1, u2)], 1)
# o ombro so levanta (`giro`); a torcao do braco entra aos poucos ate ao cotovelo
for s in "ED":
    O_, C_ = J["ombro" + s], J["cotovelo" + s]; t_ = suave(((v - O_) @ (C_ - O_)) / ((C_ - O_) @ (C_ - O_)), .10, .95); wb_ = w[:, ix["braco" + s]].copy(); w[:, ix["braco" + s]] = wb_ * t_; ix["giro" + s] = w.shape[1]; w = np.c_[w, wb_ * (1 - t_)]
w = np.maximum(w - np.sort(w, 1)[:, -5][:, None], 0); w /= w.sum(1, keepdims=True)  # 4 ossos por ponto, sem degraus
corpo.vertex_groups.clear()
for n, i in ix.items():
    g = corpo.vertex_groups.new(name=n); q = np.round(w[:, i], 3)
    for val in np.unique(q[q > .0005]): g.add(np.nonzero(q == val)[0].tolist(), float(val), "REPLACE")
for o, q in ABAS:
    d = q - ce; a_, b_ = d[:, 0] / rx, d @ ev / ry; ra = np.hypot(a_, b_); fo = suave(ra, 1.02, 1.5) * .9; an = np.stack([np.maximum(c, 0) ** 2 for c in (-b_, a_, b_, -a_)], 1); an /= np.maximum(an.sum(1, keepdims=True), 1e-6)
    for n, p_ in [("cabeca", 1 - fo), *[("mola_aba" + k, fo * an[:, i]) for i, k in enumerate("FETD")]]:
        gr_ = o.vertex_groups.new(name=n)
        for j in np.nonzero(p_ > .002)[0]: gr_.add([int(j)], float(p_[j]), "REPLACE")
# ombros: formas corretivas para o braco ao lado, a frente e em cima. A pele e alisada ja dobrada e o ajuste volta ao repouso
CORR, CORN = {}, {}
def _corrige():
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); e = np.unique(np.sort(e, 1), axis=0); e = np.concatenate([e, e[:, ::-1]]); e = e[np.argsort(e[:, 0], kind="stable")]; q0, i0 = np.unique(e[:, 0], return_index=True); gr = np.diff(np.r_[i0, len(e)])[:, None]
    for s, sg in (("E", 1), ("D", -1)):
        O, C, cl = J["ombro" + s], J["cotovelo" + s], A(arm.data.bones["ombro" + s].head_local); d0 = Vector((C - O).tolist()).normalized()
        reg = (1 - suave(np.linalg.norm(v - O, axis=1), .115 * H, .20 * H)) * ~np.isin(PV, (0, 2, 5)) * (1 - w[:, ix["cabeca"]]); la_ = (v[:, 0] - cx) * sg / abs(O[0] - cx); fr_ = 1 - suave(v[:, 1] - O[1], -.01 * H, .03 * H) * suave(O[2] - v[:, 2], .0, .05 * H) if IDADE == 1 else 0; reg *= suave(la_ - .5 * fr_, .30, .62); reg = reg[q0][:, None]  # nao chega a gola nem as alcas
        # o vinco que a roupa tem com o braco em baixo nao volta quando o braco abre: debaixo do ombro o detalhe sai
        ax_ = O - A([0, 0, .075 * H]); vinco = (1 - suave(np.linalg.norm(v - ax_, axis=1), .075 * H, .135 * H)) * suave(O[2] - v[:, 2], -.01 * H, .025 * H)
        if IDADE == 1: vinco = vinco * (1 - fr_ * (1 - suave(la_, .95, 1.2)))  # o botao da alca nao se alisa
        for nome, alvo, a_o in (("Lado", (sg, 0, .0), 6), ("Frente", (sg * .25, -1, .0), 3), ("Cima", (sg * .34, 0, 1), 12)):
            Ro = A(Quaternion((0, 1, 0), -sg * math.radians(a_o)).to_matrix()); Rb = Ro @ A(d0.rotation_difference(Vector((Ro.T @ A(alvo, "f8")).tolist()).normalized()).to_matrix()); On = cl + Ro @ (O - cl)
            M3 = np.zeros((len(v), 3, 3)); t = np.zeros((len(v), 3)); wo = w[:, ix["ombro" + s]]; wb = w[:, ix["giro" + s]] + w[:, ix["braco" + s]] + w[:, ix["antebraco" + s]]; wr = 1 - wo - wb
            M3 += wr[:, None, None] * np.eye(3) + wo[:, None, None] * Ro + wb[:, None, None] * Rb; t += wo[:, None] * (cl - Ro @ cl) + wb[:, None] * (On - Rb @ O)
            pos = np.einsum("nij,nj->ni", M3, v) + t
            def liso(x):
                x = x.copy()
                for _ in range(140): x[q0] += .6 * reg * (np.add.reduceat(x[e[:, 1]], i0, axis=0) / gr - x[q0])
                return x
            novo = liso(pos) + np.einsum("nij,nj->ni", M3, (v - liso(v)) * (1 - .92 * vinco * (nome != "Frente"))[:, None]); k = np.abs(novo - pos).max(1) > 1e-5 * H; r = np.zeros_like(v); Mt = np.swapaxes(M3[k], 1, 2)
            for volta in range(6):  # perto do vinco a inversa e quase singular: aproxima-se aos poucos
                r[k] += np.linalg.solve(Mt @ M3[k] + .03 * np.eye(3), np.einsum("nij,nj->ni", Mt, (novo - pos)[k] - np.einsum("nij,nj->ni", M3[k], r[k]))[..., None])[..., 0]
                if volta < 3: r[q0] += .5 * (reg > 0) * (np.add.reduceat(r[e[:, 1]], i0, axis=0) / gr - r[q0])
            m_ = np.linalg.norm(r, axis=1); r *= (np.minimum(m_, .065 * H) / np.maximum(m_, 1e-9))[:, None]; CORR["ombro" + nome + s] = r
            # luz: a normal certa da pele dobrada, trazida ao repouso (o jogo volta a roda-la com os ossos)
            fim = np.einsum("nij,nj->ni", M3, v + r) + t; nf = np.cross(fim[F[:, 1]] - fim[F[:, 0]], fim[F[:, 2]] - fim[F[:, 0]]); N = np.zeros_like(v)
            for c in range(3): np.add.at(N, F[:, c], nf)
            for _ in range(24): N[q0] += .6 * np.minimum(1, 2 * reg * vinco[q0][:, None]) * (np.add.reduceat(N[e[:, 1]], i0, axis=0) / gr - N[q0])
            N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12); k = np.zeros(len(v), bool); k[q0] = reg[:, 0] > 0; k |= (np.minimum(wb + wo, wr) > .01) & ~np.isin(PV, (0, 2, 5)) & (w[:, ix["cabeca"]] < .01)
            k = np.nonzero(k)[0]; Mt = np.swapaxes(M3[k], 1, 2); n_ = np.linalg.solve(Mt @ M3[k] + .02 * np.eye(3), np.einsum("nij,nj->ni", Mt, N[k])[..., None])[..., 0]; T_ = np.zeros_like(v); T_[k] = n_ / np.maximum(np.linalg.norm(n_, axis=1, keepdims=True), 1e-9); CORN["ombro" + nome + s] = T_
            print("corretiva", nome + s, "max mm", round(float(m_.max()) * 1000, 1))
_corrige()
# a cara mexe-se por formas: sai para uma malha so dela, para o resto do corpo nao pagar por isso
me.update(); nn = np.zeros(len(v) * 3, "f"); me.vertex_normals.foreach_get("vector", nn); nn = nn.reshape(-1, 3); mexe_ = np.zeros(len(v), bool)
for d_ in CARA["formas"].values(): mexe_ |= np.abs(d_).max(1) > 0
fr_ = mexe_[F].any(1); PES_ = {g.name: g.index for g in corpo.vertex_groups}; WV = [[(g.group, g.weight) for g in q.groups] for q in me.vertices]
def parte(nome_, quais):
    us = np.unique(F[quais]); de = np.zeros(len(v), int); de[us] = np.arange(len(us)); m = bpy.data.meshes.new(nome_); m.from_pydata(v[us].tolist(), [], de[F[quais]].tolist()); m.uv_layers.new(name="UVMap").data.foreach_set("uv", Z["uv"][quais].astype("f").ravel()); m.polygons.foreach_set("use_smooth", [True] * len(m.polygons)); m.materials.append(me.materials[0]); o = bpy.data.objects.new(nome_, m); sc.collection.objects.link(o)
    for g in corpo.vertex_groups: o.vertex_groups.new(name=g.name)
    for novo, velho in enumerate(us):
        for g, p_ in WV[velho]: o.vertex_groups[g].add([novo], p_, "REPLACE")
    m.normals_split_custom_set_from_vertices(nn[us].tolist()); return o, us
co_, uc_ = parte("Corpo_", ~fr_); co_.shape_key_add(name="Basis", from_mix=False)
for k, d_ in CORR.items(): co_.shape_key_add(name=k, from_mix=False).data.foreach_set("co", (v[uc_] + d_[uc_]).astype("f").ravel())
ro_, us_ = parte("Rosto", fr_); ro_.shape_key_add(name="Basis", from_mix=False)
for k, d_ in CARA["formas"].items(): ro_.shape_key_add(name=k, from_mix=False).data.foreach_set("co", (v[us_] + d_[us_]).astype("f").ravel())
bpy.data.objects.remove(corpo); corpo = co_; corpo.name = "Corpo"; TODAS = [None, corpo, ro_] + TODAS[1:]; print("cara: malha", len(us_), "pontos")
for o in TODAS[1:]: m = o.modifiers.new("esq", "ARMATURE"); m.object = arm; o.parent = arm
for b in arm.data.bones: b.use_deform = b.name != "raiz"
print("pesos", round(time.time() - T0, 1), "s", flush=True)
# ------------------------------------------------ correcoes do repouso e animacoes
COR = {b.name: Quaternion() for b in arm.data.bones}; COR[""] = Quaternion()
for s, sg in (("E", 1), ("D", -1)):
    d = J["cotovelo" + s] - J["ombro" + s]; al = math.degrees(math.atan2(abs(d[0]), -d[2])); D1 = Quaternion((0, 1, 0), math.radians(sg * (al - 41)))
    COR["braco" + s] = COR["antebraco" + s] = COR["mao" + s] = D1
    d = J["torno" + s] - J["coxa" + s]; al = math.degrees(math.atan2(abs(d[0]), -d[2])); COR["coxa" + s] = COR["perna" + s] = Quaternion((0, 1, 0), math.radians(sg * (al - 3)))
for i in range(4): COR[f"cana{i}"] = COR["maoD"]
for b in arm.data.bones:
    if b.name.startswith(("dedos", "polegar", "mola_")): COR[b.name] = COR[b.parent.name]
def curvar(lado, q=1, agarra=False):
    """Rotacao local de cada osso dos dedos. q: 0 aberta, .35 solta, 1 punho; ou 5 valores, um por dedo (indicador..minimo, polegar). A direita sem `q` agarra a cana."""
    g = PEG[lado]; r = {}
    if agarra: eixos_ = mao.eixos(g["pega"])
    elif np.ndim(q): l_ = [mao.eixos(mao.fecho(float(x))) for x in q]; eixos_ = [l_[i // 3][i] for i in range(15)]
    else: eixos_ = mao.eixos(mao.fecho(q))
    for i, rot in enumerate(eixos_):
        qt = Quaternion()
        for ax, gr_ in rot: qt = Quaternion(Vector(g["f"] * ax[0] + g["t"] * ax[1] + g["p"] * ax[2]), math.radians(gr_ * g["lado"])) @ qt
        n = (f"dedos{i // 3 + 1}" if i < 12 else "polegar") + "abc"[i % 3] + lado; m_ = arm.data.bones[n].matrix_local.to_3x3(); r[n] = (m_.inverted() @ qt.to_matrix() @ m_).to_quaternion()
    return r
arm["rig"] = json.dumps({"E": {n: list(q) for n, q in curvar("E", 1).items()}, "D": {n: list(q) for n, q in curvar("D", agarra=True).items()}, "S": {n: list(q) for n, q in curvar("E", .35).items()}})
FPS = 30; sc.render.fps = FPS
for b in arm.pose.bones: b.rotation_mode = "QUATERNION"
mods = [m_ for o in TODAS[1:] for m_ in o.modifiers if m_.type == "ARMATURE"]
for m_ in mods: m_.show_viewport = False
if not __import__("os").environ.get("SEM_ANIM"): exec(open(AQUI / "animacoes.py", encoding="utf8").read())
for m_ in mods: m_.show_viewport = True
print("apoio na cana: falta ao braco (mm)", {k: round(x * 1000, 1) for k, x in globals().get("FALTA", {}).items()})
import os; ARQ = Path(os.environ.get("HEROI_SAIDA") or RAIZ / "public/heroi") / f"heroi{IDADE}.glb"; bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=str(ARQ), export_format="GLB", export_yup=True, export_animations=True, export_animation_mode="NLA_TRACKS", export_materials="EXPORT", export_skins=True, export_def_bones=False, export_optimize_animation_size=True)
ex, ez = M["ex"], M["ez"]; pt = lambda q: [px(q[0]), pz(q[1])]; b = I["boca"]; ir = I["iris"]
cara = dict(olhos=[pt(c) for c in I["olhos"]], olho=[I["oh"][0] * ex, I["oh"][1] * ez], iris=[pt(ir[0]), pt(ir[1])], raio=ir[2] * ex, sobr=[pt(c) for c in I["sobr"]], boca=pt(b), bocaL=b[2] * ex, nariz=pt(I["nariz"]))
b = ARQ.read_bytes(); n = struct.unpack("<I", b[12:16])[0]; j = json.loads(b[20:20 + n]); bina = bytearray(b[28 + n:28 + n + j["buffers"][0]["byteLength"]])
def _le(k): q = j["accessors"][k]; bv = j["bufferViews"][q["bufferView"]]; return np.frombuffer(bytes(bina), "<f4", q["count"] * 3, bv.get("byteOffset", 0) + q.get("byteOffset", 0)).reshape(-1, 3)
def _poe(x):
    while len(bina) % 4: bina.append(0)
    j["bufferViews"].append({"buffer": 0, "byteOffset": len(bina), "byteLength": x.nbytes}); bina.extend(x.tobytes()); return len(j["bufferViews"]) - 1
from mathutils.kdtree import KDTree
_kd = KDTree(len(uc_)); [_kd.insert(v[q], int(q)) for q in uc_]; _kd.balance(); _ms = [m_ for m_ in j["meshes"] if "ombroLadoE" in m_.get("extras", {}).get("targetNames", [])]; assert len(_ms) == 1
for p_ in _ms[0]["primitives"]:
    pos_, nor_ = _le(p_["attributes"]["POSITION"]), _le(p_["attributes"]["NORMAL"]); quem = A([_kd.find((q[0], -q[2], q[1]))[1] for q in pos_])
    for nome, alvo in zip(_ms[0]["extras"]["targetNames"], p_["targets"]):
        T_ = CORN[nome][quem]; k = np.nonzero(np.abs(T_).sum(1) > 0)[0]; d_ = np.c_[T_[k, 0], T_[k, 2], -T_[k, 1]] - nor_[k]
        j["accessors"].append({"componentType": 5126, "count": len(pos_), "type": "VEC3", "sparse": {"count": len(k), "indices": {"bufferView": _poe(k.astype("<u4")), "componentType": 5125}, "values": {"bufferView": _poe(d_.astype("<f4"))}}}); alvo["NORMAL"] = len(j["accessors"]) - 1
while len(bina) % 4: bina.append(0)
j["buffers"][0]["byteLength"] = len(bina)
j["asset"]["extras"] = {"ponta": [0, arm.data.bones["cana3"].length, 0], "cara": cara, "raioOlho": CARA["raio"], "media": M["media"], "alto": H}; t = json.dumps(j, separators=(",", ":")).encode(); t += b" " * (-len(t) % 4)
ARQ.write_bytes(b[:8] + struct.pack("<I", 28 + len(t) + len(bina)) + struct.pack("<I", len(t)) + b[16:20] + t + struct.pack("<I", len(bina)) + b[24 + n:28 + n] + bytes(bina)); print("HEROI", IDADE, round(ARQ.stat().st_size / 1e6, 1), "MB", round(time.time() - T0, 1), "s")
for o in TODAS[1:]:  # senao o ficheiro abre com todas as expressoes ligadas
    for k_ in (o.data.shape_keys.key_blocks[1:] if o.data.shape_keys else ()): k_.value = 0
bpy.ops.wm.save_as_mainfile(filepath=PRE + ".blend")
