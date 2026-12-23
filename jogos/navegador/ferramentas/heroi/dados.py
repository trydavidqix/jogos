"""Marcas de cada idade nos desenhos (pixeis da vista de frente). Articulacoes: (afastamento do meio, y)."""
IDADES = {
 1: dict(nome="i1", alto=0.94, cx=525, pesc=730, queixo=715, olhos=[(400, 512), (645, 512)], oh=(55, 48), iris=[(420, 512), (624, 512), 45], sobr=[(395, 400), (648, 400)], boca=(524, 622, 62), nariz=(524, 565),
         ombro=(135, 778), cotovelo=(205, 850), pulso=(268, 918), no=(330, 1000), coxa=(88, 1090), joelho=(122, 1235), torno=(138, 1385), punho=0.9),
 2: dict(nome="b", alto=1.16, cx=512, pesc=530, queixo=515, olhos=[(414, 347), (608, 347)], oh=(52, 42), iris=[(433, 350), (590, 350), 38], sobr=[(408, 262), (612, 262)], boca=(512, 437, 50), nariz=(512, 393),
         ombro=(120, 608), cotovelo=(205, 725), pulso=(275, 832), no=(345, 920), coxa=(72, 945), joelho=(112, 1130), torno=(140, 1370), punho=1),
 3: dict(nome="i3", alto=1.33, cx=515, pesc=420, queixo=392, olhos=[(443, 264), (587, 264)], oh=(38, 33), iris=[(456, 266), (573, 266), 29], sobr=[(440, 205), (587, 205)], boca=(515, 337, 37), nariz=(515, 305),
         ombro=(118, 492), cotovelo=(190, 640), pulso=(265, 762), no=(322, 845), coxa=(65, 870), joelho=(102, 1090), torno=(142, 1375), punho=1),
 4: dict(nome="i4", alto=1.47, cx=443, pesc=405, queixo=372, olhos=[(386, 262), (498, 262)], oh=(31, 26), iris=[(396, 263), (491, 263), 23], sobr=[(383, 212), (502, 212)], boca=(443, 328, 35), nariz=(443, 298),
         ombro=(125, 497), cotovelo=(205, 690), pulso=(288, 852), no=(355, 940), coxa=(70, 950), joelho=(115, 1270), torno=(155, 1595), punho=1),
}
# Cabeca unica: a dos 7 anos serve as outras idades, para ser sempre o mesmo menino. s = escala (x, y), xb/xk = eixo da cabeca nos dois desenhos.
CABECA = {1: dict(corpo="i1", s=(1.309, 1.285), xb=503.5, xk=516, queixo=720), 3: dict(corpo="i3", s=(0.705, 0.738), xb=503.5, xk=510, queixo=397), 4: dict(corpo="i4", s=(0.605, 0.655), xb=503.5, xk=443, queixo=374)}
for _i, _k in CABECA.items():
    _d, _b, (_sx, _sy) = IDADES[_i], IDADES[2], _k["s"]; _p = lambda q: (_k["xk"] + (q[0] - _k["xb"]) * _sx, _k["queixo"] + (q[1] - _b["queixo"]) * _sy)
    _d.update(nome=f"c{_i}", queixo=_k["queixo"], olhos=[_p(q) for q in _b["olhos"]], oh=(_b["oh"][0] * _sx, _b["oh"][1] * _sy), iris=[_p(_b["iris"][0]), _p(_b["iris"][1]), _b["iris"][2] * (_sx + _sy) / 2], sobr=[tuple(map(int, _p(q))) for q in _b["sobr"]], boca=(*_p(_b["boca"][:2]), _b["boca"][2] * _sx), nariz=_p(_b["nariz"]))
