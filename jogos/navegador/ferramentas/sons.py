# Sons das armas, dos movimentos novos e dos veículos, feitos por síntese: originais, sem gravações.
# Uso: python ferramentas/sons.py   (precisa de numpy e do ffmpeg no PATH)
import pathlib, subprocess
import numpy as np

R = 44100
saida = pathlib.Path(__file__).resolve().parent.parent / 'public' / 'audio'
rng = np.random.default_rng(7)

def tempo(s): return np.arange(int(R * s)) / R
def ruido(t): return rng.standard_normal(len(t))
def env(t, ataque, queda): return np.minimum(1, t / ataque) * np.exp(-np.maximum(0, t - ataque) / queda)
def tom(t, f0, f1=None, curva=1.0):
    f = np.full(len(t), float(f0)) if f1 is None else f0 * (f1 / f0) ** ((t / t[-1]) ** curva)
    return np.sin(2 * np.pi * np.cumsum(f) / R)
def banda(x, baixo, alto):
    # Filtro suave na frequência, sem cortes bruscos.
    f = np.fft.rfftfreq(len(x), 1 / R)
    g = 1 / (1 + (baixo / np.maximum(f, 1)) ** 4) / (1 + (f / alto) ** 4)
    y = np.fft.irfft(np.fft.rfft(x) * g, len(x))
    return y / (np.abs(y).max() + 1e-9)
def sopro(s, baixo, alto, pico=.4, larg=.18):
    t = tempo(s)
    return banda(ruido(t), baixo, alto) * np.exp(-((t / s - pico) / larg) ** 2)
def metal(t, base, queda): return sum(tom(t, base * k) * np.exp(-t / (queda / k ** .5)) / k for k in (1, 2.76, 5.4, 8.9))
def bolha(s, f): t = tempo(s); return tom(t, f, f * 2.1) * env(t, .006, s / 4)
def junta(s, *partes):
    y = np.zeros(int(R * s))
    for onde, x, v in partes:
        i = int(R * onde); n = min(len(x), len(y) - i); y[i:i + n] += x[:n] * v
    return y

def baque(s, f0, f1, queda): t = tempo(s); return tom(t, f0, f1, .5) * env(t, .003, queda)
def estalo(s, baixo, alto, queda): t = tempo(s); return banda(ruido(t), baixo, alto) * env(t, .001, queda)

t4, t6 = tempo(.4), tempo(.6)
sons = {
    'weapon-swing': sopro(.26, 500, 3200),
    'weapon-heavy-swing': junta(.42, (0, sopro(.42, 180, 1500, .45, .2), 1), (.05, baque(.3, 130, 70, .1), .35)),
    'weapon-throw': junta(.36, (0, sopro(.36, 700, 4200, .25, .2), .8), (0, baque(.15, 420, 180, .04), .4)),
    'weapon-reel': junta(.4, *[(i * .035, estalo(.03, 1800, 6000, .005), .7) for i in range(11)]),
    'weapon-net': junta(.4, (0, sopro(.34, 300, 1800, .3, .2), .8), (.2, estalo(.15, 600, 2500, .03), .6)),
    'weapon-anchor': junta(.7, (0, baque(.5, 120, 42, .16), 1), (0, metal(tempo(.7), 310, .28), .25), (0, estalo(.3, 200, 1800, .05), .5)),
    'weapon-slingshot': junta(.25, (0, baque(.2, 520, 210, .04), .8), (0, estalo(.05, 1500, 6000, .008), .5)),
    'weapon-bubbles': junta(.45, *[(.05 * i, bolha(.12, 380 + 90 * ((i * 5) % 7)), .7) for i in range(7)]),
    'weapon-water': banda(ruido(t4), 700, 5200) * np.minimum(1, t4 / .03) * np.clip((.4 - t4) / .15, 0, 1),
    'weapon-puffer': junta(.7, (0, baque(.6, 170, 38, .17), 1), (0, estalo(.6, 120, 1500, .12), .8), (.12, bolha(.15, 420), .3)),
    'element-fire': junta(.6, (0, banda(ruido(t6), 160, 1600) * env(t6, .06, .16), 1), *[(.08 + .06 * i, estalo(.03, 2000, 7000, .004), .5) for i in range(6)]),
    'element-ice': junta(.6, *[(.03 * i, metal(tempo(.45), 1500 + 260 * ((i * 3) % 5), .1), .3) for i in range(6)], (0, estalo(.1, 3000, 9000, .02), .5)),
    'element-shock': junta(.4, *[(.028 * i, estalo(.05, 1200, 8000, .008), .9 - .06 * i) for i in range(11)], (0, np.sign(tom(tempo(.3), 120)) * env(tempo(.3), .004, .08), .22)),
    'element-poison': junta(.6, *[(.08 * i, bolha(.16, 170 + 45 * ((i * 3) % 4)), .8) for i in range(6)]),
    'movement-dash': junta(.34, (0, sopro(.34, 260, 2200, .28, .2), 1), (0, baque(.12, 150, 80, .04), .4)),
    'movement-slide': banda(ruido(t6), 350, 2400) * np.minimum(1, t6 / .04) * np.exp(-t6 / .24),
    'movement-roll': junta(.42, (0, sopro(.4, 200, 1200, .35, .22), .7), (.02, baque(.12, 140, 75, .04), .7), (.24, baque(.12, 120, 65, .04), .6)),
    'movement-climb': junta(.4, (0, estalo(.12, 400, 2400, .025), .8), (.17, estalo(.14, 300, 1900, .03), .9), (.17, baque(.12, 130, 80, .035), .5)),
    'movement-vault': junta(.32, (0, estalo(.08, 500, 2600, .015), .8), (.03, sopro(.28, 350, 2200, .4, .2), .7)),
    'vehicle-start': junta(.8, (0, sum(tom(tempo(.8), 48 * k, 105 * k, .7) / k for k in (1, 2, 3, 4)) * np.clip((.8 - tempo(.8)) / .3, 0, 1) * np.minimum(1, tempo(.8) / .05), .8), (0, estalo(.1, 500, 3000, .02), .5)),
    'vehicle-stop': sum(tom(tempo(.5), 95 * k, 38 * k, .8) / k for k in (1, 2, 3)) * np.clip((.5 - tempo(.5)) / .4, 0, 1) * np.minimum(1, tempo(.5) / .02),
}
for nome, x in sons.items():
    x = np.tanh(1.3 * x / np.abs(x).max())
    # Mesma força média para todos, sem passar do teto.
    x *= min(.12 / np.sqrt(np.mean(x ** 2)), .84 / np.abs(x).max())
    n = int(R * .012); x[-n:] *= np.linspace(1, 0, n); x[0] = 0
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(R), '-ac', '1', '-i', '-', '-b:a', '96k', str(saida / f'{nome}.mp3')],
                   input=(x * 32767).astype('<i2').tobytes(), check=True)
print(len(sons), 'sons')
