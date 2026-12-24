"""Gera as pinturas do mapa, sem imagens de entrada. Python 3, numpy e Pillow.
Execute python src/visual/pintar.py na pasta do jogo.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

PASTA = Path(__file__).resolve().parents[2] / "public/mapa/materiais"
N = 1024
Y, X = np.indices((N, N), dtype=np.float32) / N
TAU = np.pi * 2


def cor(hexadecimal):
    return np.array(list(bytes.fromhex(hexadecimal)), dtype=np.float32) / 255


def mistura(a, b, peso):
    t = np.clip(peso, 0, 1)[..., None]
    return a + (b - a) * t


def manchas(nx, ny, seed):
    # Interpolação suave em grade periódica, inclusive nos quatro cantos.
    tabela = np.random.default_rng(seed).random((ny, nx), dtype=np.float32)
    u, v = X * nx, Y * ny
    i, j = u.astype(int), v.astype(int)
    a, b = u % 1, v % 1
    a, b = a*a*(3-2*a), b*b*(3-2*b)

    def linha(k):
        return tabela[k, i]*(1-a) + tabela[k, (i+1) % nx]*a

    return linha(j)*(1-b) + linha((j+1) % ny)*b


def salvar(nome, tinta, altura=None, relevo=1):
    def jpg(im, tipo):
        pixels = np.rint(255*np.clip(im, 0, 1)).astype('uint8')
        Image.fromarray(pixels).save(PASTA / f"{nome}_{tipo}.jpg", quality=92, subsampling=0)

    jpg(tinta, 'cor')
    if altura is None:
        return
    # Derivadas centradas em pixels, com Y invertido na imagem (normal OpenGL).
    dx, dy = [(np.roll(altura, 1, k) - np.roll(altura, -1, k))*relevo for k in (1, 0)]
    normal = np.stack([dx, -dy, np.ones_like(dx)], -1)
    jpg(.5 + .5*normal/np.linalg.norm(normal, axis=-1, keepdims=True), 'normal')
    jpg(np.stack([.78+.22*altura, .94-.17*altura, np.zeros_like(dx)], -1), 'arm')


def cascalho(tinta, quantidade, tamanho, seed):
    rng = np.random.default_rng(seed)
    altura = np.zeros_like(X)
    usados = []
    for _ in range(quantidade):
        raio = rng.uniform(.32, 1)*tamanho
        margem = int(raio*1.6)+2
        # A pedra inteira e sua sombra cabem no retalho. Testar a distância
        # também através da costura, sem recortar o disco pela célula vizinha.
        for _ in range(60):
            x, y = rng.integers(margem, N-margem, 2)
            if all(min(abs(x-i), N-abs(x-i))**2 + min(abs(y-j), N-abs(y-j))**2
                   > (raio+r+4)**2 for i, j, r in usados):
                break
        else:
            continue
        usados.append((x, y, raio))
        area = np.s_[y-margem:y+margem, x-margem:x+margem]
        u, v = (X[area]*N-x)/raio, (Y[area]*N-y)/raio
        v = (v + u*rng.uniform(-.25, .25))*rng.uniform(1, 1.43)
        d = np.hypot(u, v) + .043*np.cos(5*np.arctan2(v, u)+x)
        h = np.sqrt(np.clip(1-d*d, 0, 1))
        sombra = np.clip(1.38-np.hypot(u-.15, v-.18), 0, 1)
        brilho = .23+.49*h-.32*u-.39*v
        pedra = mistura(cor("94644c"), cor("ffe3aa"), brilho)
        base = mistura(tinta[area], cor("834128"), sombra*.79)
        tinta[area] = mistura(base, pedra, (1-d)*raio)
        altura[area] = h*.61
    return altura


def solo():
    luz = manchas(6, 8, 3)*.65 + manchas(19, 32, 4)*.35
    tinta = mistura(cor("b86b3e"), cor("f8c679"), luz)
    h = cascalho(tinta, 36, 27, 21)
    salvar("terra", tinta, .41*luz+h, .86)
    curva = TAU*(7*Y+.31*np.sin(TAU*X)+.22*manchas(5, 6, 6))
    tinta = mistura(cor("e9ab60"), cor("fff1b1"), .21+.57*luz+.14*np.sin(curva))
    tinta = mistura(tinta, cor("fff9d6"), np.clip(np.cos(curva), 0, 1)**14*.25)
    cascalho(tinta, 80, 9, 15)
    salvar("areia", tinta)


def relva():
    rng = np.random.default_rng(42)
    im = Image.new("RGB", (N, N), "#43953e")
    pincel = ImageDraw.Draw(im)
    manchas_cor = manchas(6, 6, 2)
    for _ in range(4900):
        x, y = rng.integers(N, size=2)
        a = rng.normal(-1.5, .61)
        dx, dy = np.cos(a), np.sin(a)
        tom = manchas_cor[y, x]*.58 + rng.random()*.42
        rgb = mistura(cor("267c43"), cor("afd945"), tom)
        # Repetir a pincelada que ultrapassa uma borda do ladrilho.
        for i in [x, x+N if x < 82 else x-N]:
            for j in [y, y+N if y < 82 else y-N]:
                if -82 < i < N+82 and -82 < j < N+82:
                    pontos = [(i+dx*u-dy*v, j+dy*u+dx*v)
                              for u, v in [(0, 0), (24, 11), (63, 5), (32, -9)]]
                    pincel.polygon(pontos, tuple((rgb*255).astype(int)))
    tinta = np.asarray(im.filter(ImageFilter.GaussianBlur(1.4)), dtype=np.float32)/255
    salvar("relva", tinta, tinta[..., 1], .75)


def pedra(nome, nx, ny, seed):
    # Cada célula tem uma face achatada e uma borda chanfrada.
    rng = np.random.default_rng(seed)
    centros = rng.uniform(.12, .88, (ny, nx, 3)).astype(np.float32)
    u = X*nx + .15*(manchas(8, 9, seed)-.5)
    v = Y*ny + .21*np.sin(TAU*X)+.12*manchas(12, 8, seed+1)
    proxima = np.full_like(X, 10)
    segunda = proxima.copy()
    tom = np.zeros_like(X)
    for x in (-1, 0, 1):
        for y in (-1, 0, 1):
            i, j = np.floor(u)+x, np.floor(v)+y
            a, b, cor_face = centros[j.astype(int) % ny, i.astype(int) % nx].transpose(2, 0, 1)
            d = np.hypot(u-i-a, v-j-b)
            tom = np.where(d < proxima, cor_face, tom)
            segunda = np.minimum(segunda, np.maximum(proxima, d))
            proxima = np.minimum(proxima, d)
    borda = segunda-proxima
    h = np.clip(borda*4.85, 0, 1)**.68
    luz = np.roll(h, -5, 0)-np.roll(h, 5, 0)+np.roll(h, -3, 1)-np.roll(h, 3, 1)
    tinta = mistura(cor("455679"), cor("a6b4c5"), .29+.46*tom+.2*manchas(12, 15, seed+3)+.58*luz)
    tinta = mistura(tinta, cor("e5e6d8"), luz*.69)
    salvar(nome, mistura(cor("364663"), tinta, .34+1.39*h), h*(.76+.24*tom), 3)


def fibras():
    # A ponte já tem tábuas individuais. Os veios não inventam juntas no meio delas.
    curva = Y+.04*manchas(4, 8, 11)+.018*manchas(4, 23, 12)
    for x, y in [(.21, .22), (.79, .69), (.42, .88)]:
        u, v = X-x, Y-y
        curva += .058*np.exp(-((u*8)**2+(v*17)**2))
    t = (curva*19) % 1
    h = np.sin(TAU*t)*.13+.48+.36*manchas(4, 31, 33)
    tinta = mistura(cor("9e4e28"), cor("f4b864"), h)
    tinta = mistura(tinta, cor("622837"), np.clip((.09-t)*18, 0, 1)*.52)
    salvar("madeira", tinta, h, 1.4)
    t = (X*9 + .66*manchas(8, 4, 11)+.28*manchas(14, 6, 12)) % 1
    h = np.minimum(1, np.minimum(t, 1-t)*7)
    f = .26+.44*manchas(23, 5, 7)+.13*np.cos(19*t)
    tinta = mistura(cor("72322c"), cor("dc8546"), f)
    tinta = mistura(tinta, cor("ffc173"), np.exp(-((t-.18)*16)**2)*.49)
    salvar("casca", mistura(cor("542438"), tinta, h), h*.73+.27*f, 1.8)


if __name__ == "__main__":
    solo()
    relva()
    pedra("rocha", 4, 5, 17)
    pedra("fenda", 5, 9, 24)
    fibras()
