"""Conta texels usados por mais de um triangulo (UVs sobrepostas). uvs.py malha.npz..."""
import sys, numpy as np
from numba import njit
@njit
def conta(UV, T, n):
    for t in range(len(UV)):
        p = UV[t] * T - .5; d = (p[1, 0] - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (p[1, 1] - p[0, 1])
        if abs(d) < 1e-12: continue
        for y in range(max(int(p[:, 1].min()), 0), min(int(p[:, 1].max()) + 2, T)):
            for x in range(max(int(p[:, 0].min()), 0), min(int(p[:, 0].max()) + 2, T)):
                b1 = ((x - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (y - p[0, 1])) / d; b2 = ((p[1, 0] - p[0, 0]) * (y - p[0, 1]) - (x - p[0, 0]) * (p[1, 1] - p[0, 1])) / d
                if min(1 - b1 - b2, b1, b2) > .001: n[y, x] += 1
for f in sys.argv[1:]:
    n = np.zeros((2048, 2048), "i4"); conta(np.load(f)["uv"].astype("f8"), 2048, n); print(f[-6:], "sobrepostos %.2f%%" % (100 * (n > 1).sum() / (n > 0).sum()), "ocupacao %.0f%%" % (100 * (n > 0).mean()))
