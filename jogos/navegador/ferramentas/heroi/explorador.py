"""Roupa de explorador (7 anos): camisa safari de manga curta, cinto e chapeu camuflados, calca e botas. Na raiz: blender -b _downloads/gr/saida/h2.blend --python-exit-code 1 --python jogos/navegador/ferramentas/heroi/explorador.py
Saidas em public/heroi/roupas: explorador.glb e explorador.json (medida do chapeu, para src/heroi/roupas/explorador.js esconder o cabelo tapado).
Correr de novo sempre que monta.py mudar o corpo ou a cabeca da idade 2."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from camisa import *

corpo("tela")
# carcela com botoes
m = np.linspace(.001, LIN[-1, 0] - .001, 40); rr = np.interp(m, LIN[:, 0], np.arange(R)); us = np.array([-1, -1, -.6, 0, .6, 1, 1]); hs = np.array([0, .0020, .0026, .0027, .0026, .0020, 0]); w0 = np.array([larg[int(r), 0] for r in rr]); U = us[None] * .0125 / w0[:, None]
p, _ = S(U, rr[:, None], hs[None]); v = p.reshape(-1, 3); peca("Carcela", "tela", v, grelha(len(m), 7, False), pesos_tronco(v), np.c_[np.tile(us * .0125, len(m)), np.repeat(-m, 7)], meio(v))
for s in (-1, 1): pesponto(*S(s * .0092 / w0, rr, .0028))
# cinto camuflado
rc = lambda z: np.interp(-z, -G[:, 20, 2], np.arange(R)); zs = np.r_[.5535, .5535, np.linspace(.551, .519, 5), .5165, .5165]; hs = np.r_[0, .0042, np.full(5, .0050), .0042, 0]; cc = np.arange(C); p, _ = S(np.tile(cc, (len(zs), 1)), np.array([rc(z) for z in zs])[:, None], hs[:, None]); v = p.reshape(-1, 3)
peca("Cinto", "camo_escuro", v, grelha(len(zs), C), pesos_tronco(v), np.c_[np.tile(COL[15, :-1], len(zs)), np.repeat(zs, C)], meio(v)); ci = np.linspace(0, C, 400)
for z in (.5490, .5210): pesponto(*S(ci, rc(z), .0054))
pesponto(*S(np.full(12, 2.4), np.linspace(rc(.5505), rc(.5195), 12), .0054))
for z in (.673, .630, .585, .488, .440): botao(0, np.interp(-z, -G[:, 0, 2], np.arange(R)), .0024)
# bolsos com pala
for sg, l in ((1, "E"), (-1, "D")):
    for n, x, z, w, h in (("cima", .0545, .6010, .0500, .0460), ("baixo", .0640, .4530, .0540, .0480)):
        c, r, wc, wr = onde(sg * x, z); folha(f"Bolso_{n}_{l}", "tela", c, r, wc, wr, w, h, .0026); c2, r2, wc2, wr2 = onde(sg * x, z + h / 2 - .0045); folha(f"Pala_{n}_{l}", "tela", c2, r2, wc2, wr2, w + .0045, .0190, .0022, .0034, 9, 5, .0035); botao(c2, r2 + .0040 / wr2, .0078, .0058)
# costura da pala das costas e da barra
pesponto(*S(np.linspace(C / 2 - 15, C / 2 + 15, 120), rc(.690), .0004)); pesponto(*S(ci, R - 1 - .010 / .0104, .0004))
gola("tela")
mangas("tela")
cos_calca()
for l, sg in (("E", 1), ("D", -1)): 
    perna(l, sg, .0610, .5); bota(l, sg); a, b = J("perna" + l), J("pe" + l)  # o cano da bota fica dentro da calca
    for n in ("Bota_" + l, "Costura_" + l):
        for x in bpy.data.objects[n].data.vertices:
            p = A(x.co); t = (p[2] - a[2]) / (b[2] - a[2]); c = a + (b - a) * t; d = (p - c) * [1, 1, 0]; k = float(suave(p[2], .088, .104)); m = np.linalg.norm(d); x.co = c + d * (1 - k + k * min(1, .0500 / max(m, 1e-6))) + [0, 0, p[2] - c[2]]

# ================================================= chapeu de aba larga: sobe a frente e dos lados, cai atras
N = 80; th = np.arange(N) * 2 * np.pi / N; ce = A([CX, .047, 1.013]); inc = math.radians(-4); eu, ev = A([0, math.sin(-inc), math.cos(inc)]), A([0, math.cos(inc), -math.sin(-inc)]); rx, ry, H = .1640, .1780, .152; ABA = (.030, .058, .062)
cs, sn = np.cos(th), np.sin(th); sobe = ABA[0] * np.maximum(cs, 0) ** 1.5 + ABA[1] * np.abs(sn) ** 3 - ABA[2] * np.maximum(-cs, 0) ** 1.3  # quanto a borda da aba sobe em cada direcao
PC = [(.02, H, 0), (.25, H - .001, 0), (.50, H - .005, 0), (.70, H - .013, 0), (.84, H - .026, 0), (.92, H - .044, 0), (.955, H - .066, 0), (.965, .040, 0), (.975, .018, 0), (1.0, .005, 0)] + [(1.0 + .50 * t, .004, t ** 1.7) for t in np.linspace(.1, 1, 9)] + [(1.508, .0025, 1.01), (1.503, .0005, 1.0)] + [(1.0 + .50 * t, .0005, t ** 1.7) for t in (.85, .6, .35, .12)] + [(.95, .000, 0), (.93, .03, 0)]
def chapeu(perf, extra=0.):
    l = []
    for r, h, k in perf:
        amassa = .010 * suave(h, .07, H) * np.cos(2 * th) * r - .012 * suave(h, .10, H) * gau(r * sn, 0, .30) * (r < .9) + .0022 * np.sin(th * 5 + h * 40) * (.03 < h < H - .01); onda = .0035 * k * np.sin(th * 4 + .7); rr = r * (1 - .10 * k * np.abs(sn) ** 3) + extra
        l.append(ce + np.outer(h + k * sobe + amassa + onda, eu) + np.outer(rr * rx * sn, [1.0, 0, 0]) + np.outer(-rr * ry * cs, ev))
    return np.concatenate(l)
def lados(perf, m0, extra=0.):
    v = chapeu(perf, extra); f = grelha(len(perf), N); q = f[m0 * N]; no = np.cross(v[q[1]] - v[q[0]], v[q[2]] - v[q[0]]); return v, f if no @ (v[q[0]] - ce) > 0 else [k[::-1] for k in f]
v, f = lados(PC, 7); ac = np.r_[0, np.cumsum([math.hypot((q[0] - p[0]) * rx, q[1] - p[1]) for p, q in zip(PC, PC[1:])])] * .85; peca("Chapeu", "camo", v, f, {"cabeca": 1}, np.c_[np.outer(ac, sn).ravel(), np.outer(ac, cs).ravel()])
FT = [(.968, .034, 0), (.985, .034, 0), (.992, .030, 0), (1.004, .012, 0), (1.008, .007, 0), (.99, .006, 0)]; v, f = lados(FT, 2); peca("Banda", "camo_escuro", v, f, {"cabeca": 1}, np.c_[np.tile(th / 6.2832, len(FT)), np.repeat(np.linspace(0, .034, len(FT)), N)])
fecha = lambda q: np.concatenate([q, q[:1]]); NCH = []
def roda(r, h, k, extra=0., para=None): p = fecha(chapeu([(r, h, k)], extra)); n = np.tile(eu, (len(p), 1)) if para is None else uni(p - ce); i = len(LINHA); pesponto(p, n, .0100, .0062, .0015); NCH.append(i)
for t in (.30, .55, .80, .95): roda(1.0 + .50 * t, .0044, t ** 1.7)
for h_, r_ in ((.0310, .990), (.0110, 1.006)): roda(r_, h_, 0, .003, 1)
ch = [LINHA[i] for i in NCH]; co = [x for i, x in enumerate(LINHA) if i not in NCH]
a, b, m = junta(ch); peca("PespontoChapeu", "linha", a, b, {"cabeca": 1})
# ---- os pespontos do corpo seguem os pesos da peca mais proxima
a, b, m = junta(co); src = [o for o in TUDO if o.data.materials[0].name.split(".")[0] in ("tela", "camo_escuro") and o.name != "Banda"]
vira(a, b, m)
segue("Pesponto", "linha", a, b, None, 4, src); a, b, m = junta(BOT); segue("Botoes", "botao", a, b, m, 84, src)
json.dump(dict(chapeu=dict(c=[ce[0], ce[2], -ce[1]], n=[eu[0], eu[2], -eu[1]], f=[ev[0], ev[2], -ev[1]], rx=rx, ry=ry, aba=ABA)), open(ARTE + "/explorador.json", "w"), separators=(",", ":"))
exportar("explorador")
