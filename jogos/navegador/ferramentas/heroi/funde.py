"""Poe a cabeca do desenho de referencia (7 anos) no corpo das outras idades. funde.py idade pasta"""
import sys, cv2, numpy as np
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent)); from dados import IDADES, CABECA; from recorte import mascara, caixa
idade = int(sys.argv[1]); D = Path(sys.argv[2]); I = IDADES[idade]; K = CABECA[idade]; B = IDADES[2]
for nome in ("conceito.png", "costas/vista.png", "lado/vista.png"):
    corpo, cab = cv2.imread(str(D / K["corpo"] / nome)), cv2.imread(str(D / "b" / nome)); mk, mb = mascara(corpo), mascara(cab); ck, cb = caixa(mk), caixa(mb)
    rk = caixa(mascara(cv2.imread(str(D / K["corpo"] / "conceito.png")))); rb = caixa(mascara(cv2.imread(str(D / "b/conceito.png"))))
    yk = ck[1] + (K["queixo"] - rk[1]) / (rk[3] - rk[1]) * (ck[3] - ck[1]); yb = cb[1] + (B["queixo"] - rb[1]) / (rb[3] - rb[1]) * (cb[3] - cb[1]); e = (ck[3] - ck[1]) / (rk[3] - rk[1]) * (rb[3] - rb[1]) / (cb[3] - cb[1]); sx, sy = K["s"][0] * e, K["s"][1] * e
    if nome.startswith("conceito"): xb, xk = K["xb"], K["xk"]
    elif nome.startswith("costas"): xb, xk = cb[0] + cb[2] - K["xb"] - (cb[0] + cb[2] - rb[0] - rb[2]) / 1, ck[0] + ck[2] - K["xk"] - (ck[0] + ck[2] - rk[0] - rk[2]) / 1; xb, xk = cb[2] - (K["xb"] - rb[0]) * (cb[2] - cb[0]) / (rb[2] - rb[0]), ck[2] - (K["xk"] - rk[0]) * (ck[2] - ck[0]) / (rk[2] - rk[0])
    else: g = lambda m, y: np.nonzero(m[int(y) + 6:int(y) + 14].any(0))[0]; xb, xk = np.mean([g(mb, yb).min(), g(mb, yb).max()]), np.mean([g(mk, yk).min(), g(mk, yk).max()])
    h, w = corpo.shape[:2]; A = np.float32([[sx, 0, xk - xb * sx], [0, sy, yk - yb * sy]]); y = np.arange(h)[:, None]
    q = cv2.warpAffine(cab, A, (w, h), flags=cv2.INTER_AREA if sx < 1 else cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); mm = cv2.warpAffine((mb * 255).astype("u1"), A, (w, h), flags=cv2.INTER_LINEAR).astype("f4") / 255 * (y <= yk + 5 * sy)
    velha = cv2.dilate(mk, np.ones((9, 9), "u1")) * (y <= yk); bg = np.median(corpo[mk == 0], 0); mm = cv2.GaussianBlur(mm, (3, 3), 0)[..., None]; r = np.where(velha[..., None] > 0, bg, corpo) * (1 - mm) + q * mm
    f = D / I["nome"] / nome; f.parent.mkdir(parents=True, exist_ok=True); cv2.imwrite(str(f), r.clip(0, 255).astype("u1")); print(nome, "eixo", round(float(xb)), round(float(xk)), "queixo", round(float(yb)), round(float(yk)), "escala", round(float(sx), 3))
