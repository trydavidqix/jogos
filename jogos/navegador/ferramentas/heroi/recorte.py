"""Separa o personagem do fundo liso do desenho."""
import cv2, numpy as np
def mascara(im):
    """Separa do fundo liso: ajusta uma superficie suave a borda e ve o que foge dela."""
    h, w = im.shape[:2]; yy, xx = np.mgrid[0:h, 0:w].astype("f4"); xx = xx / w - .5; yy = yy / h - .5; B = np.stack([np.ones_like(xx), xx, yy, xx * xx, yy * yy, xx * yy], -1); f = im.astype("f4"); bd = np.zeros((h, w), bool); bd[:, :14] = bd[:, -14:] = True; bd[:6] = True
    k = np.linalg.lstsq(B[bd], f[bd], rcond=None)[0]; d = np.abs(f - B @ k).max(-1); d = cv2.GaussianBlur(d, (3, 3), 0); a = (d > 9).astype("u1"); a = cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((5, 5), "u1")); a = cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((5, 5), "u1"))
    n, l, s, _ = cv2.connectedComponentsWithStats(a); a = np.isin(l, [i for i in range(1, n) if s[i, 4] > 4000]).astype("u1"); n, l, s, _ = cv2.connectedComponentsWithStats(1 - a)
    for i in range(1, n):
        if s[i, 4] < 700: a[l == i] = 1
    return a
def caixa(m): y, x = np.nonzero(m); return x.min(), y.min(), x.max(), y.max()
