# Corrido por parte2.py (usa PEGA, DIR, CIMA, ECAN, IDADE).
cn = {"madeira": [], "fio": [], "metal": [], "cortica": []}
def noc(t, lado=0.0, alto=0.0): return (PEGA + DIR * t + CIMA * alto + np.cross(DIR, CIMA) * lado)
def vara(perfil, m, n=14): cn[m].append(torno(perfil, noc(0), DIR, n, 1))
def enrola(t, r, voltas, m="fio", g=0.0022):
    p_ = [noc(t + k / 12 * g * 1.9, r * math.cos(k / 12 * 6.283), r * math.sin(k / 12 * 6.283)) for k in range(voltas * 12 + 1)]
    cn[m].append(tubo(p_, [g] * len(p_), [g] * len(p_), [CIMA] * len(p_), 6))
def argola(t, r, alto):
    p_ = [noc(t, r * math.cos(a), alto + r * math.sin(a)) for a in np.linspace(0, 6.283, 15)]; cn["metal"].append(tubo(p_, [0.0013] * 15, [0.0013] * 15, [DIR] * 15, 5)); enrola(t - 0.006, max(0.003, 0.0085 * (1 - t / ECAN)) + 0.0012, 3, "fio", 0.0016)
if IDADE == 1:  # graveto torto com um no de linha
    pts_ = [noc(t, 0.006 * math.sin(t * 17), 0.007 * math.sin(t * 11)) for t in np.linspace(-0.085, ECAN, 20)]
    rs_ = [(0.0120 - 0.0125 * max(0, k / 19) * 0.62) * (1 + 0.10 * math.sin(k * 2.3)) for k in range(20)]
    cn["madeira"].append(tubo(pts_, rs_, rs_, [CIMA] * 20, 10))
    for t, l_, c_ in ((0.17, 0.040, 1), (0.30, 0.030, -1)): cn["madeira"].append(tubo([noc(t), noc(t + l_ * 0.6, c_ * l_ * 0.6), noc(t + l_, c_ * l_, 0.01)], [0.0052, 0.0042, 0.0026], [0.0052, 0.0042, 0.0026], [CIMA] * 3, 8))
elif IDADE == 2:  # bambu com nos
    pf = [(-0.105, 0.0002), (-0.105, 0.0110)]
    for k in range(9):
        a_ = -0.105 + (ECAN + 0.105) * k / 9; b_ = -0.105 + (ECAN + 0.105) * (k + 1) / 9; r_ = 0.0125 - 0.0092 * k / 9; q_ = 0.0125 - 0.0092 * (k + 1) / 9
        pf += [(a_ + 0.004, r_), ((a_ + b_) / 2, (r_ + q_) / 2 * 0.95), (b_ - 0.004, q_), (b_ - 0.001, q_ * 1.20), (b_ + 0.001, q_ * 1.20)]
    vara(pf + [(ECAN + 0.002, 0.0002)], "madeira"); enrola(0.085, 0.0128, 7); enrola(-0.075, 0.0132, 6); enrola(ECAN - 0.05, 0.0046, 4, "fio", 0.0016)
else:
    vara([(-0.130, 0.0002), (-0.130, 0.0105), (-0.122, 0.0135), (-0.05, 0.0125), (0.0, 0.0115), (0.05, 0.0130), (0.095, 0.0118), (0.100, 0.0070), (0.100, 0.0002)], "cortica", 18)
    haste = "madeira" if IDADE == 3 else "carbono"; cn.setdefault("carbono", [])
    vara([(0.095 + (ECAN - 0.095) * k / 36, 0.0075 - 0.0053 * (k / 36) ** 0.8) for k in range(37)] + [(ECAN + 0.002, 0.0002)], haste)
    for f_, r_ in ((0.32, 0.0100), (0.52, 0.0078), (0.70, 0.0062), (0.86, 0.0050)): argola(ECAN * f_, r_, -(r_ + 0.0050))
    enrola(0.104, 0.0085, 8)
    # carretel por baixo do punho
    ct = 0.066; alt = -0.052
    cn["metal"].append(tubo([noc(ct + 0.030, 0, -0.010), noc(ct + 0.008, 0, -0.030), noc(ct, 0, alt)], [0.0060, 0.0050, 0.0080], [0.0040, 0.0045, 0.0080], [np.cross(DIR, CIMA)] * 3, 10))
    cn["metal"].append(torno([(-0.018, 0.0002), (-0.018, 0.0165), (-0.010, 0.0200), (0.0, 0.0205), (0.004, 0.0160), (0.004, 0.0002)], noc(ct, 0, alt), DIR, 24, 1))
    cn["fio"].append(torno([(0.004, 0.0135), (0.020, 0.0145)], noc(ct, 0, alt), DIR, 24, 1)); cn["metal"].append(torno([(0.020, 0.0145), (0.021, 0.0185), (0.026, 0.0180), (0.030, 0.0060), (0.030, 0.0002)], noc(ct, 0, alt), DIR, 24, 1))
    lx = np.cross(DIR, CIMA); m0 = noc(ct - 0.008, 0, alt)
    cn["metal"].append(tubo([m0, m0 - lx * 0.030, m0 - lx * 0.034 + CIMA * -0.026, m0 - lx * 0.038 + CIMA * -0.030], [0.0032] * 4, [0.0032] * 4, [DIR] * 4, 8)); cn["madeira"].append(torno([(0, 0.0002), (0, 0.0055), (0.008, 0.0075), (0.016, 0.0055), (0.016, 0.0002)], m0 - lx * 0.038 + CIMA * -0.030, -lx, 14, 1))