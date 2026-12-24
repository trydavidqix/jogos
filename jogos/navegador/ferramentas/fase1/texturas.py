# Texturas da fase 1: folhagem montada, samambaia, hera e musgo desenhados por nós; o resto é CC0 do Poly Haven.
# python texturas.py <pasta _downloads/fase1> <pasta public/fase1>
import sys, math, random, os
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFilter
B, S = sys.argv[1:]; os.makedirs(S + '/tex', exist_ok=True); R = random.Random(7)
ler = lambda n: Image.open(f'{B}/cartoes/{n}.png').convert('RGBA')

def sangrar(im):
    """Cor por baixo do recorte, para as bordas não ficarem escuras ao longe."""
    a = np.asarray(im).astype(np.float32); al = a[..., 3:] / 255; cor = a[..., :3] * al; w = al.copy(); c = cor.copy()
    for r in (2, 6, 18, 60):
        f = lambda x: np.stack([cv2.GaussianBlur(np.ascontiguousarray(x[..., i]), (0, 0), r) for i in range(x.shape[2])], -1)
        bc, bw = f(cor), f(al); falta = np.clip(1 - w, 0, 1); k = np.where(bw > 1e-3, 1, 0) * falta
        c += bc / np.maximum(bw, 1e-3) * k; w += k
    return Image.fromarray(np.concatenate([np.clip(c / np.maximum(w, 1e-3), 0, 255), a[..., 3:]], -1).astype(np.uint8), 'RGBA')
def tinta(im, m, sat=1.0):
    a = np.asarray(im).astype(np.float32); g = a[..., :3].mean(-1, keepdims=True); a[..., :3] = np.clip((g + (a[..., :3] - g) * sat) * np.array(m), 0, 255); return Image.fromarray(a.astype(np.uint8), 'RGBA')

def leque(fontes, n, lado, abre, tam):
    """Ramo cheio: raminhos a sair de uma haste que vem de baixo."""
    o = Image.new('RGBA', (lado * 2, lado * 2))
    itens = []
    for i in range(n):
        t = (i + .5) / n; itens.append((t, (-1 if i % 2 else 1) * (abre * (1 - t * .75) + R.uniform(-12, 12))))
    R.shuffle(itens)
    for t, g in itens:
        f = R.choice(fontes); k = int(lado * 2 * tam * R.uniform(.8, 1.15) * (1.05 - .35 * t)); f = f.resize((k, k), Image.LANCZOS)
        if R.random() < .5: f = f.transpose(Image.FLIP_LEFT_RIGHT)
        c = Image.new('RGBA', (k * 2, k * 2)); c.paste(f, (k // 2, 0)); br = R.uniform(.72, 1.12); c = tinta(c, (br, br, br)).rotate(g, Image.BICUBIC)
        x = lado + math.sin(t * 3) * lado * .06; y = lado * 2 * (1 - .02 - t * .62); q = Image.new('RGBA', o.size); q.paste(c, (int(x - k), int(y - k))); o = Image.alpha_composite(o, q)
    return o.resize((lado, lado), Image.LANCZOS)
largo = [tinta(ler(f'shrub_04_{i}'), (.86, 1.02, .62), 1.35) for i in (1, 2)]
claro = [tinta(ler(f'shrub_01_{i}'), (.95, .95, .8)) for i in (1, 2)]
copa = Image.new('RGBA', (1536, 512))
for i, (f, n, ab, t) in enumerate(((largo, 15, 70, .36), (claro, 13, 75, .38), ([tinta(ler(f'fir_sapling_{k}'), (.82, .95, .8), 1.15) for k in (0, 1, 2)], 9, 62, .55))): copa.paste(leque(f, n, 512, ab, t), (i * 512, 0))
sangrar(copa).save(S + '/tex/copa.webp', quality=88)

# samambaia: uma folha comprida com folíolos recortados
W, H = 768, 2048; im = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(im); N = 34
for lado in (-1, 1):
    for i in range(N):
        t = (i + .4) / N; y = H * (.97 - t * .955); comp = W * .47 * (math.sin(min(1, t * 2.6 + .28) * math.pi / 2) * (1 - t) ** .72 + .03); q = -.42 - .25 * t; larg = H / N * .60 * (1 - t * .45)
        g = R.uniform(.82, 1.08); base = (int((58 + 40 * t) * g), int((104 + 34 * t) * g), int((40 + 10 * t) * g), 255); m = 11
        for k in range(m):
            u = k / m; cx = W / 2 + lado * comp * u * math.cos(q); cy = y + comp * u * math.sin(q) + comp * .16 * u * u; l = larg * (1 - u) ** .6 + 2; w = comp / m * .78
            for s in (-1, 1):
                a = math.atan2(s, lado * .75); ex, ey = cx + math.cos(a) * l, cy + math.sin(a) * l * .92; nx, ny = -math.sin(a) * w * .5, math.cos(a) * w * .5; f = 1 if s < 0 else .84; c = tuple(int(v * f) for v in base[:3]) + (255,)
                d.polygon([(cx - nx, cy - ny), ((cx + ex) / 2 - nx * 1.25, (cy + ey) / 2 - ny * 1.25), (ex, ey), ((cx + ex) / 2 + nx * 1.25, (cy + ey) / 2 + ny * 1.25), (cx + nx, cy + ny)], fill=c)
        fx, fy = W / 2 + lado * comp * math.cos(q), y + comp * math.sin(q) + comp * .16
        d.line([(W / 2, y), ((W / 2 + fx) / 2, (y + fy) / 2 - comp * .035), (fx, fy)], fill=(112, 142, 66, 255), width=4)
d.polygon([(W / 2 - 8, H), (W / 2 + 8, H), (W / 2 + 2, H * .02), (W / 2 - 2, H * .02)], fill=(120, 128, 62, 255))
sangrar(im.resize((384, 1024), Image.LANCZOS)).save(S + '/tex/samambaia.webp', quality=88)

# hera: ramo pendurado; as folhas são de um coração simples
W, H = 512, 1536; im = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(im); pts = [(W / 2 + math.sin(i * .23) * 40 + math.sin(i * .61) * 16, i * H / 60) for i in range(61)]; d.line(pts, fill=(74, 62, 34, 255), width=7)
for i in range(150):
    x, y = pts[min(60, int(60 * R.random() ** .85))]; r = R.uniform(24, 46) * (1.05 - .4 * y / H); a = R.choice((-1, 1)) * R.uniform(.5, 1.7) + math.pi / 2; g = R.uniform(.62, 1.12); c = (int(82 * g), int(116 * g), int(40 * g), 255); cx, cy = x + math.cos(a) * r * 1.1, y + abs(math.sin(a)) * r * .9 + 6
    p = []
    for k in range(28):
        u = k / 28 * 2 * math.pi; q = r * (.62 + .30 * abs(math.cos(u * 1.5)) + .16 * math.cos(u)); p.append((cx + math.cos(u + a) * q, cy + math.sin(u + a) * q))
    d.polygon(p, fill=c); d.line([(cx - math.cos(a) * r * .5, cy - math.sin(a) * r * .5), (cx + math.cos(a) * r * .8, cy + math.sin(a) * r * .8)], fill=tuple(int(v * 1.25) for v in c[:3]) + (255,), width=3)
sangrar(im.resize((341, 1024), Image.LANCZOS)).save(S + '/tex/hera.webp', quality=88)

# folha solta para as trepadeiras da aldeia
im = Image.new('RGBA', (512, 512)); d = ImageDraw.Draw(im); p = []
for k in range(80): u = k / 80 * 2 * math.pi; q = 235 * (.60 + .26 * abs(math.cos(u * 1.5)) + .12 * math.cos(u)); p.append((256 + math.sin(u) * q, 262 - math.cos(u) * q))
d.polygon(p, fill=(98, 134, 48, 255))
for a in (-.75, -.35, 0, .35, .75): d.line([(256, 470), (256 + math.sin(a) * 260, 470 - math.cos(a) * 330)], fill=(134, 164, 78, 255), width=5)
m = im.split()[3]; g = Image.fromarray((np.linspace(1.12, .8, 512)[:, None] * np.ones((1, 512)) * 128).astype(np.uint8)); a = np.asarray(im).astype(np.float32); a[..., :3] *= np.asarray(g)[..., None] / 128; im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA'); im.putalpha(m)
sangrar(im).resize((256, 256), Image.LANCZOS).save(S + '/tex/folha.webp', quality=88)

# musgo: milhares de pontinhas, repetição sem emenda
L = 1024; alt = np.zeros((L, L), np.float32); rng = np.random.default_rng(3)
tufo = sum((lambda q: (q - q.mean()) / q.std() * p)(cv2.GaussianBlur(np.pad(rng.random((L, L)).astype(np.float32), 200, mode='wrap'), (0, 0), s)[200:-200, 200:-200]) for s, p in ((55, .35), (26, .5), (11, .45), (5, .25))); tufo = (tufo - tufo.min()) / (tufo.max() - tufo.min())
brilho = np.zeros_like(alt); ang = rng.uniform(0, 2 * np.pi, 90000); px = rng.integers(0, L, 90000); py = rng.integers(0, L, 90000); al = rng.uniform(.2, 1, 90000)
for k in range(9):
    X = (px + np.cos(ang) * k).astype(int) % L; Y = (py + np.sin(ang) * k).astype(int) % L; h = al * (.45 + .55 * k / 8)
    np.maximum.at(alt, (Y, X), h); np.maximum.at(alt, (Y, (X + 1) % L), h * .9)
bl = lambda x, r: cv2.GaussianBlur(np.pad(x.astype(np.float32), 64, mode='wrap'), (0, 0), r)[64:-64, 64:-64]
alt = bl(alt, .7); h = alt * .55 + tufo * .6; h = (h - h.min()) / (h.max() - h.min())
esc, meio, luz = np.array([26, 34, 10.]), np.array([78, 92, 26.]), np.array([146, 152, 52.]); k = h[..., None]; cor = np.where(k < .5, esc + (meio - esc) * k * 2, meio + (luz - meio) * (k - .5) * 2)
Image.fromarray(np.clip(cor, 0, 255).astype(np.uint8)).save(S + '/tex/musgo_cor.webp', quality=84)
def normal(h, f):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * f; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * f; n = np.stack([-dx, dy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); return Image.fromarray(((n * .5 + .5) * 255).astype(np.uint8))
normal(alt * .6 + tufo * 2, 3.2).save(S + '/tex/musgo_nor.webp', quality=86)

for n, f in {'cedro': 'japanese_cedar_bark', 'casca': 'bark_brown_02', 'folhas': 'forest_leaves_03', 'lama': 'mud_forest', 'trilha': 'stony_dirt_path', 'rocha': 'mossy_rock', 'seixos': 'river_small_rocks', 'palha': 'thatch_roof_angled', 'tabua': 'wood_planks_dirt'}.items():
    for s, q in (('cor', 82), ('nor', 84)): Image.open(f'{B}/ph/_tex/{f}_{s}.jpg').convert('RGB').resize((1024, 1024), Image.LANCZOS).save(f'{S}/tex/{n}_{s}.webp', quality=q)
print('ok')

# parede trançada das cabanas: galhos finos cruzados em camadas, 2 m de lado, sem emenda
R = random.Random(21); L = 1024; G = L * 2; cor = Image.new('RGB', (G, G), (26, 17, 11)); alt = Image.new('L', (G, G), 0); dc, da = ImageDraw.Draw(cor), ImageDraw.Draw(alt); N = 1500
for i in range(N):
    k = i / N; a = R.choice((R.gauss(0, .16), R.gauss(.62, .22), R.gauss(-.62, .22), R.gauss(1.45, .14))); c = R.uniform(240, 760); w = R.uniform(7, 19) * (1 - .25 * k); x, y = R.uniform(0, G), R.uniform(0, G); cv = R.uniform(-.55, .55); g = (.34 + .66 * k) * R.uniform(.72, 1.18); b = R.choice(((150, 98, 58), (128, 84, 52), (172, 120, 74), (112, 78, 56)))
    p = []
    for j in range(13): t = j / 12 - .5; aa = a + cv * t; p.append((x + math.cos(aa) * c * t, y + math.sin(aa) * c * t + math.sin(t * 9 + i) * 5))
    for ox in (-G, 0, G):
        for oy in (-G, 0, G):
            q = [(u + ox, v + oy) for u, v in p]
            if max(u for u, _ in q) < -30 or min(u for u, _ in q) > G + 30 or max(v for _, v in q) < -30 or min(v for _, v in q) > G + 30: continue
            dc.line([(u, v + w * .45) for u, v in q], fill=(14, 9, 6), width=int(w * 1.5), joint='curve')
            for f, m, h in ((1, .52, .45), (.70, .82, .8), (.34, 1.12, 1)): dc.line([(u, v - w * (1 - f) * .22) for u, v in q], fill=tuple(int(min(255, z * g * m)) for z in b), width=max(1, int(w * f)), joint='curve'); da.line(q, fill=int(255 * (.25 + .75 * k) * h), width=max(1, int(w * f)), joint='curve')
cor.resize((L, L), Image.LANCZOS).save(S + '/tex/trama_cor.webp', quality=84)
normal(bl(np.asarray(alt.resize((L, L), Image.LANCZOS)).astype(np.float32) / 255, .8), 3.4).save(S + '/tex/trama_nor.webp', quality=86)
print('trama')
