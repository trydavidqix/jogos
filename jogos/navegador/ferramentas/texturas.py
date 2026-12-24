"""Texturas repetiveis e iris, feitas por calculo. python ferramentas/texturas.py"""
from pathlib import Path
import numpy as np
from PIL import Image
S = Path(__file__).resolve().parent.parent / "public" / "heroi" / "tecidos"
rng = np.random.default_rng(5)

def ruido(n, oit=5, base=4, ax=1.0, ay=1.0):
    """Ruido que repete sem costura, por filtragem em frequencia."""
    f = np.fft.fft2(rng.standard_normal((n, n)))
    ky, kx = np.meshgrid(np.fft.fftfreq(n) * n, np.fft.fftfreq(n) * n, indexing="ij")
    k = np.hypot(kx * ax, ky * ay)
    r = np.real(np.fft.ifft2(f * np.exp(-(k / base) ** 2)))
    return (r - r.mean()) / r.std()

def normal(h, forca):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * forca
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * forca
    v = np.dstack([-dx, dy, np.ones_like(h)])
    v /= np.linalg.norm(v, axis=2, keepdims=True)
    return v * 0.5 + 0.5

def grava(nome, a):
    Image.fromarray((np.clip(a, 0, 1) * 255).astype("uint8")).save(S / f"{nome}.webp", quality=92, method=6)

N = 512
y, x = np.mgrid[0:N, 0:N] / N
# malha de camisola: colunas de pontos em V
c, l = 32, 40
u, v = (x * c) % 1 - 0.5, (y * l + np.abs((x * c) % 1 - 0.5) * 1.1) % 1 - 0.5
h = np.sqrt(np.clip(1 - (np.abs(np.abs(u) - 0.25) * 3.6) ** 2, 0, 1)) * np.sqrt(np.clip(1 - (v * 1.9) ** 2, 0, 1))
h = h + ruido(N, base=90) * 0.07
grava("malha_n", normal(h, 1.5)); grava("malha_c", np.dstack([0.84 + 0.13 * np.clip(h, 0, 1) + ruido(N, base=5) * 0.012] * 3))
# ganga: sarja diagonal com fios claros
d = np.sin((x * 64 + y * 64) * 2 * np.pi) * 0.5 + 0.5
fio = np.sin(x * 128 * 2 * np.pi) * 0.15
h = d + fio + ruido(N, base=70) * 0.12
grava("ganga_n", normal(h, 0.7)); grava("ganga_c", np.dstack([np.clip(0.74 + 0.2 * d + ruido(N, base=120, ax=0.1) * 0.05 + ruido(N, base=6) * 0.035, 0, 1)] * 3))
# cabelo: riscas ao longo do comprimento (V)
r = ruido(N, base=70, ay=30) * 0.6 + ruido(N, base=160, ay=60) * 0.4
grava("cabelo_n", normal(r, 0.55)); grava("cabelo_c", np.dstack([np.clip(0.76 + r * 0.13, 0, 1)] * 3))
# pele: poros muito suaves
p = ruido(N, base=60) * 0.5 + ruido(N, base=130) * 0.5
grava("pele_n", normal(p, 0.16))
# iris: cinzenta para ser tingida; branco do olho e pupila ficam na geometria/shader
M = 1024
yy, xx = (np.mgrid[0:M, 0:M] + 0.5) / M * 2 - 1
rr, an = np.hypot(xx, yy), np.arctan2(yy, xx)
fib = sum(np.sin(an * k + rng.uniform(0, 6) + np.sin(rr * 9 + k) * 0.8) / (i + 2) for i, k in enumerate((23, 41, 67, 97, 131)))
val = 0.62 + fib * 0.17 + 0.5 * np.exp(-((rr - 0.5) / 0.11) ** 2)
val *= 0.75 + 0.55 * np.clip(-(-yy), -1, 1) * 0.6 + 0.12
val *= 1 - 0.72 * np.clip((rr - 0.8) / 0.18, 0, 1)
val *= np.clip((rr - 0.4) / 0.05, 0.015, 1)
grava("iris", np.dstack([val] * 3))
print("TEXTURAS", sorted((f.name, f.stat().st_size // 1024) for f in S.glob("*.webp")))
# ---- boneco artesanal
# linho: trama simples com fios irregulares
c = 48
fx = 0.5 + 0.5 * np.cos((x * c + ruido(N, base=5) * 0.05) * 2 * np.pi); fy = 0.5 + 0.5 * np.cos((y * c + ruido(N, base=5) * 0.05) * 2 * np.pi)
cheq = np.sign(np.sin(x * c * np.pi) * np.sin(y * c * np.pi))
h = np.where(cheq > 0, (1 - fx) * (0.55 + 0.45 * np.abs(np.sin(y * c * np.pi))), (1 - fy) * (0.55 + 0.45 * np.abs(np.sin(x * c * np.pi))))
h = h + ruido(N, base=100, ax=0.1) * 0.05 + ruido(N, base=100, ay=0.1) * 0.05
grava("linho_n", normal(h, 1.0)); grava("linho_c", np.dstack([0.86 + 0.11 * h + ruido(N, base=9, ax=0.2) * 0.012 + ruido(N, base=9, ay=0.2) * 0.012] * 3))
# feltro: fibras curtas em todas as direcoes
h = sum(np.abs(ruido(N, base=110, ax=a, ay=b)) for a, b in ((0.12, 1), (1, 0.12), (0.4, 0.8), (0.8, 0.4))) / 3 + ruido(N, base=22) * 0.10
grava("feltro_n", normal(h, 0.55)); grava("feltro_c", np.dstack([np.clip(0.80 + 0.075 * h + ruido(N, base=12) * 0.018, 0, 1)] * 3))
# madeira torneada
ve = np.sin((y * 14 + ruido(N, base=3) * 0.35 + ruido(N, base=60, ax=0.05) * 0.10) * 2 * np.pi)
v2 = ruido(N, base=120, ax=0.04)
m = 0.80 + ve * 0.055 + v2 * 0.035
grava("madeira_c", np.dstack([m, m * 0.97, m * 0.93])); grava("madeira_n", normal(ve * 0.25 + v2 * 0.35, 0.35))
# couro: celulas pequenas
pts = rng.random((900, 2)); d1 = np.full((N, N), 9.0); d2 = d1.copy()
for px, py in pts:
    dx = np.abs(x - px); dy = np.abs(y - py); q = np.hypot(np.minimum(dx, 1 - dx), np.minimum(dy, 1 - dy))
    d2 = np.where(q < d1, d1, np.minimum(d2, q)); d1 = np.minimum(d1, q)
h = np.clip((d2 - d1) * 70, 0, 1)
grava("couro_n", normal(h + ruido(N, base=30) * 0.12, 0.6)); grava("couro_c", np.dstack([0.78 + 0.16 * h + ruido(N, base=5) * 0.035] * 3))
grava("cortica_c", np.dstack([0.75 + 0.16 * np.clip(ruido(N, base=26), -2, 1) * 0.6 - 0.35 * (ruido(N, base=34) > 1.9)] * 3))
# tranca grossa: pontos em V grandes e altos
c, l = 10, 12
u = (x * c) % 1 - 0.5; lado = np.abs(u); v = (y * l + lado * 1.25) % 1 - 0.5
h = np.sqrt(np.clip(1 - ((lado - 0.25) * 4.0) ** 2, 0, 1)) * np.sqrt(np.clip(1 - (v * 1.95) ** 2, 0, 1))
fios = 0.5 + 0.5 * np.sin((lado * 26 + v * 9) * np.pi)
h = h + h * fios * 0.10 + ruido(N, base=120) * 0.02
grava("trico_n", normal(h, 3.2)); grava("trico_c", np.dstack([0.60 + 0.34 * np.clip(h, 0, 1)] * 3))
# la torcida: tres cabos em espiral, com fibras finas
q = (x * 3 + y * 2) % 1
h = np.sqrt(np.clip(1 - (q * 2 - 1) ** 2, 0, 1)); fib = np.sin((q * 5 + x * 3 + ruido(N, base=8) * 0.08) * 2 * np.pi)
h2 = h + fib * 0.10 * h + ruido(N, base=90) * 0.03
grava("la_n", normal(h2, 1.6)); grava("la_c", np.dstack([np.clip(0.50 + 0.42 * h + fib * 0.05, 0, 1)] * 3))
print("BONECO ok")
# estampa do calcao: ondas de cor e bolas, desenho proprio
q = (x + y * 0.8 + 0.07 * np.sin(y * 2 * np.pi) * 0 + 0.05 * np.sin((x * 2 + y * 1) * 2 * np.pi)); q = (x * 1 + y * 1 + 0.06 * np.sin((x * 2 - y) * 2 * np.pi)) % 1
cs = np.array([[0.10, 0.17, 0.36], [0.95, 0.80, 0.16], [0.13, 0.50, 0.26], [0.10, 0.17, 0.36], [0.13, 0.50, 0.26], [0.95, 0.80, 0.16]])
im = cs[np.minimum((q * 6).astype(int), 5)]
for cx, cy, r in ((0.22, 0.25, 0.115), (0.72, 0.42, 0.10), (0.42, 0.78, 0.11), (0.92, 0.88, 0.085)):
    dx = (x - cx + 0.5) % 1 - 0.5; dy = (y - cy + 0.5) % 1 - 0.5; d = np.hypot(dx, dy); a = np.arctan2(dy, dx)
    bola = np.ones((N, N, 3)) * 0.95
    esc = d < r * 0.34 * (0.86 + 0.14 * np.cos(a * 5)); bd = (np.abs((a / (2 * np.pi) * 5) % 1 - 0.5) < 0.17 + (d / r - 0.75) * 0.5) & (d > r * 0.74)
    ln = (np.abs((a / (2 * np.pi) * 5 + 0.5) % 1 - 0.5) < 0.028) & (d > r * 0.3)
    bola[esc | bd | ln] = 0.10; im = np.where((d < r)[..., None], bola, im)
grava("calcao_c", im)
print("BONECO ok")
