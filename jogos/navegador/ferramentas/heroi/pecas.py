import math, numpy as np
def tubo(pts, larg, esp, normais, seg=8):
    """Tubo achatado e afilado. Devolve vertices, faces e uv (V ao longo do fio)."""
    vs, fs, uv = [], [], []
    n = len(pts); comp = 0
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]); t = t / (np.linalg.norm(t) + 1e-9)
        nn = normais[i] - t * normais[i].dot(t); nn /= np.linalg.norm(nn) + 1e-9
        b = np.cross(t, nn)
        if i: comp += np.linalg.norm(p - pts[i - 1])
        for k in range(seg + 1):
            a = 2 * math.pi * k / seg
            vs.append(p + b * math.cos(a) * larg[i] + nn * math.sin(a) * esp[i]); uv.append((k / seg * 0.35, comp * 5))
    for i in range(n - 1):
        for k in range(seg):
            a = i * (seg + 1) + k; fs.append((a, a + 1, a + seg + 2, a + seg + 1))
    return vs, fs, uv
def torno(perfil, centro, eixo, n=28, uvs=3):
    """Peca torneada: perfil = [(avanco no eixo, raio)]."""
    e = np.array(eixo, float); e /= np.linalg.norm(e); a = np.cross(e, [0.3, 0.9, 0.31]); a /= np.linalg.norm(a); b = np.cross(e, a)
    vs, fs, uv = [], [], []
    for i, (t, r) in enumerate(perfil):
        for k in range(n + 1):
            f = 2 * math.pi * k / n; vs.append(np.array(centro) + e * t + (a * math.cos(f) + b * math.sin(f)) * r); uv.append((k / n * uvs, (t + r) * 9))
    for i in range(len(perfil) - 1):
        for k in range(n): q = i * (n + 1) + k; fs.append((q, q + 1, q + n + 2, q + n + 1))
    return vs, fs, uv
