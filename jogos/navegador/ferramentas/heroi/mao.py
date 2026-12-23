"""Mao de desenho animado: palma, quatro dedos e polegar, com tres ossos em cada um.

Tudo em medidas da mao (1 = do pulso a ponta do dedo medio). x = para os dedos, y = para o polegar, z = para fora da palma."""
import math, numpy as np
A = np.array
# base, direcao no plano da palma (graus), comprimento, raio na base e na ponta
DEDOS = [((.500, .238, .000), 9, .420, .076, .062), ((.530, .080, .010), 2.5, .465, .078, .064), ((.520, -.080, .008), -4, .430, .076, .062), ((.462, -.228, -.004), -13, .345, .068, .056)]
FALANGES = (.42, .32, .26)
POLEGAR = [A(p) for p in ((.150, .130, .055), (.300, .300, .085), (.440, .400, .098), (.565, .465, .092))]; RPOL = (.108, .090, .083, .068)


def cadeias():
    r = []
    for b, g, c, r0, r1 in DEDOS:
        d = A([math.cos(math.radians(g)), math.sin(math.radians(g)), .0]); t = np.r_[0, np.cumsum(FALANGES)]
        r.append(([A(b) + d * c * k + A([0, 0, .035]) * k * k for k in t], [r0 + (r1 - r0) * k for k in t]))
    return r + [(POLEGAR, list(RPOL))]


def _capsula(p, a, b, ra, rb):
    ab = b - a; t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1); return np.linalg.norm(p - a - t[:, None] * ab, axis=1) - (ra + (rb - ra) * t)
def _elipse(p, c, r): q = (p - A(c)) / A(r); k = np.linalg.norm(q, axis=1); return (k - 1) * k / np.maximum(np.linalg.norm(q / A(r), axis=1), 1e-9)
def _une(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)


def campo(p, pulso):
    """Distancia a superficie. pulso = (raio y, raio z)."""
    # palma: caixa redonda, mais grossa do lado do polegar
    m = A([.31, -.005, -.004]); q = np.abs(p - m) - A([.150, .165 + 0, .004]); caixa = np.linalg.norm(np.maximum(q * [1, 1, .92], 0), axis=1) + np.minimum(q.max(1), 0) - .140
    caixa = _une(caixa, _elipse(p, (.46, .0, -.012), (.13, .285, .118)), .07)        # nos dos dedos
    caixa = _une(caixa, _elipse(p, (.31, -.01, -.050), (.30, .25, .135)), .10)       # costas da mao
    d = _une(caixa, _elipse(p, (.20, .13, .055), (.20, .130, .120)), .14)            # almofada do polegar
    d = _une(d, _elipse(p, (.24, -.16, .030), (.20, .100, .110)), .14)               # almofada do lado do minimo
    ey, ez = pulso; x = np.clip(p[:, 0], -.30, .12); br = (np.sqrt((p[:, 1] / ey) ** 2 + (p[:, 2] / ez) ** 2) - 1) * min(ey, ez); br = np.maximum(br, np.maximum(p[:, 0] - .16, -.30 - p[:, 0])); d = _une(d, br, .13)
    d = -_une(-d, _elipse(p, (.38, -.03, .235), (.17, .15, .105)), .10)              # cova da palma
    tudo = d
    for i, (pts, rs) in enumerate(cadeias()):
        f = np.min([_capsula(p, pts[k], pts[k + 1], rs[k], rs[k + 1]) for k in range(3)], 0)
        if i == 4: f = _une(f, _elipse(p, POLEGAR[1] * .5 + POLEGAR[0] * .5, (.13, .12, .10)), .05)
        tudo = np.minimum(tudo, _une(d, f, .080 if i == 4 else .034))
    return tudo


def malha(pulso, passo=.021):
    """Superficie por 'surface nets': quadrilateros regulares, sem buracos."""
    lo, hi = A([-.34, -.40, -.26]), A([1.10, .60, .30]); n = np.ceil((hi - lo) / passo).astype(int); g = np.stack(np.meshgrid(*[lo[k] + np.arange(n[k]) * passo for k in range(3)], indexing="ij"), -1)
    F = campo(g.reshape(-1, 3), pulso).reshape(n); dentro = F < 0; can = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]; m = n - 1
    c = np.stack([dentro[i:i + m[0], j:j + m[1], k:k + m[2]] for i, j, k in can], -1); ativo = c.any(-1) & ~c.all(-1); idx = -np.ones(m, int); idx[ativo] = np.arange(ativo.sum()); v = lo + (np.argwhere(ativo) + .5) * passo
    faces = []
    for e in range(3):
        a, b = [k for k in range(3) if k != e]; s0 = [slice(1, m[k]) for k in range(3)]; s0[e] = slice(0, m[e]); s1 = list(s0); s1[e] = slice(1, m[e] + 1); f0, f1 = dentro[tuple(s0)], dentro[tuple(s1)]
        for sinal in (True, False):
            q = np.argwhere((f0 != f1) & (f0 == sinal)); q[:, a] += 1; q[:, b] += 1; l = []
            for da, db in ((-1, -1), (0, -1), (0, 0), (-1, 0)): r = q.copy(); r[:, a] += da; r[:, b] += db; l.append(idx[tuple(r.T)])
            l = np.stack(l, 1); faces.append(l if sinal == (e != 1) else l[:, ::-1])
    f = np.concatenate(faces); assert (f >= 0).all(); viz = np.concatenate([f[:, [k, (k + 1) % 4]] for k in range(4)]); viz = np.concatenate([viz, viz[:, ::-1]]); gr = np.bincount(viz[:, 0], minlength=len(v))[:, None]
    def puxa(v):
        h = 1e-3; d = campo(v, pulso); G = np.stack([(campo(v + np.eye(3)[k] * h, pulso) - campo(v - np.eye(3)[k] * h, pulso)) / (2 * h) for k in range(3)], 1); return v - G * (d / np.maximum((G ** 2).sum(1), .2))[:, None]
    for _ in range(6):  # espalha os pontos por igual sem sair da superficie
        s = np.zeros_like(v); np.add.at(s, viz[:, 0], v[viz[:, 1]]); v = puxa(v + .5 * (s / gr - v))
    return v, f, viz, gr


suave = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def pesos(v, viz, gr):
    """Colunas: mao, depois 3 falanges por dedo (4 dedos e polegar)."""
    C = cadeias(); d = np.stack([np.min([_capsula(v, p[k], p[k + 1], r[k], r[k + 1]) for k in range(3)], 0) for p, r in C], 1); dono = d.argmin(1); w = np.zeros((len(v), 16)); w[:, 0] = 1
    for i, (p, r) in enumerate(C):
        m = dono == i; o = v[m]
        if i == 4: e0 = (p[1] - p[0]) / np.linalg.norm(p[1] - p[0]); a0 = suave((o - p[0]) @ e0, -.02, .16) * suave(-d[m, 4], -.07, -.005)
        else: e0 = (p[1] - p[0]) / np.linalg.norm(p[1] - p[0]); a0 = suave((o - p[0]) @ e0, -.075, .050)
        a = [a0]
        for k in (1, 2): u = p[k + 1] - p[k]; u = u / np.linalg.norm(u) + (p[k] - p[k - 1]) / np.linalg.norm(p[k] - p[k - 1]); u /= np.linalg.norm(u); a.append(np.minimum(a[-1], suave((o - p[k]) @ u, -.62 * r[k], .62 * r[k])))
        c = np.zeros((m.sum(), 16)); c[:, 0] = 1 - a[0]; c[:, 1 + 3 * i] = a[0] - a[1]; c[:, 2 + 3 * i] = a[1] - a[2]; c[:, 3 + 3 * i] = a[2]; w[m] = c
    for _ in range(3): s = np.zeros_like(w); np.add.at(s, viz[:, 0], w[viz[:, 1]]); w = .5 * w + .5 * s / gr
    w = np.maximum(w - np.sort(w, 1)[:, -5][:, None], 0); return w / w.sum(1, keepdims=True)


def agarra(rv, xc=.455):
    """Angulos (graus) de cada falange para os dedos tocarem numa vara de raio rv atravessada na palma. Devolve angulos e altura da vara."""
    zc = .118 + rv; r = []
    for p, ra in cadeias()[:4]:
        o = A([p[0][0], p[0][2]]); ang = 0; l = []
        for k in range(3):
            L = np.linalg.norm(p[k + 1] - p[k]); lim = (88, 100, 75)[k]; raio = (ra[k] + ra[k + 1]) / 2; alvo = rv + raio * .93; melhor = lim
            for g in np.arange(0, lim, .5):
                u = A([math.cos(math.radians(ang + g)), math.sin(math.radians(ang + g))]); t = np.clip((A([xc, zc]) - o) @ u, 0, L)
                if np.linalg.norm(A([xc, zc]) - o - u * t) <= alvo: melhor = g; break
            ang += melhor; l.append(melhor); o = o + L * A([math.cos(math.radians(ang)), math.sin(math.radians(ang))])
        r.append(l)
    return r, (xc, 0, zc)


# ---- poses: graus por falange. Dedos: (dobra x3, abre). Polegar: por osso (fecha para a palma, atravessa para os dedos).
ABERTA = dict(dedos=[(2, 4, 3, 3), (0, 3, 3, 1), (1, 4, 3, -1), (3, 6, 4, -4)], polegar=[(0, -4), (0, -2), (0, 0)])
SOLTA = dict(dedos=[(16, 22, 12, 0), (20, 26, 14, 0), (24, 29, 15, 0), (28, 32, 16, 0)], polegar=[(16, 6), (4, 10), (2, 12)])
PUNHO = dict(dedos=[(78, 98, 62, -3), (80, 100, 62, -1), (80, 100, 62, 1), (78, 98, 60, 5)], polegar=[(74, 4), (48, 12), (42, 10)])


def pega(rv):
    d, c = agarra(rv); return dict(dedos=[(*l, 0) for l in d], polegar=[(66, 2), (38, 10), (34, 10)]), c


def mistura(a, b, u): return dict(dedos=[tuple(np.add(np.multiply(p, 1 - u), np.multiply(q, u))) for p, q in zip(a["dedos"], b["dedos"])], polegar=[tuple(np.add(np.multiply(p, 1 - u), np.multiply(q, u))) for p, q in zip(a["polegar"], b["polegar"])])
def fecho(q): return mistura(ABERTA, SOLTA, q / .35) if q < .35 else mistura(SOLTA, PUNHO, (q - .35) / .65)


def eixos(forma):
    """Rotacoes (lista de (eixo, graus), da primeira a aplicar para a ultima) por osso, nos eixos da mao em repouso."""
    r = []; z = A([0, 0, 1.0])
    for (p, _), a in zip(cadeias(), forma["dedos"]):
        u = p[1] - p[0]; u = u * [1, 1, 0]; u /= np.linalg.norm(u); e = np.cross(u, z); r += [[(z, a[3]), (e, a[0])], [(e, a[1])], [(e, a[2])]]
    u = POLEGAR[2] - POLEGAR[0]; u /= np.linalg.norm(u)
    for f, t in forma["polegar"]: r.append([(z, -t), (A([1.0, 0, 0]), f)])
    return r
