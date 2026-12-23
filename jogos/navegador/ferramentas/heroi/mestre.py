"""Rig mestre para ver e posar no Blender: sem cana, com controles na cara, IK nas maos e nos pes e a fisica gravada nos clipes.
blender -b h2.blend --python mestre.py -- idade prefixo saida.blend. O jogo nao usa este ficheiro: usa o GLB de `monta.py`.
Nomes: `def_` mexe a pele, `seg_` leva o controle atras da expressao, `aux_` so mede. Os tres ficam escondidos."""
import bpy, sys, json, math, re, time, numpy as np
from pathlib import Path
from mathutils import Vector, Matrix, Quaternion
AQUI = Path(__file__).parent; sys.path.insert(0, str(AQUI)); from dados import IDADES
a = sys.argv[sys.argv.index("--") + 1:]; IDADE = int(a[0]); PRE = a[1]; I = IDADES[IDADE]; M = json.load(open(PRE + "_mapa.json")); T0 = time.time(); A = np.array; sc = bpy.context.scene
arm = bpy.data.objects["Heroi"]; O = bpy.data.objects; FPS = 30; sc.render.fps = FPS; ABRE, FECHA, ZB = .24, .925, -91
px = lambda x: x * M["ex"] + M["x0"]; pz = lambda y: M["z0"] - y * M["ez"]; o_ = I["olhos"]; CX, CZ = px((o_[0][0] + o_[1][0]) / 2), pz(o_[0][1]); U, UZ = I["oh"][0] * M["ex"] / 52, I["oh"][1] * M["ez"] / 42
suave = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, "f8") - a) / (b - a), 0, 1)); gau = lambda X, Z, x, z, sx, sz: np.exp(-((X - x) / sx) ** 2 - ((Z - z) / sz) ** 2)
face = lambda q: (q - [CX, 0, CZ]) / [U, U, UZ]; mundo = lambda x, y, z: A([x * U + CX, y, z * UZ + CZ])
def pontos(o, k=None): d = o.data.shape_keys.key_blocks[k].data if k else o.data.vertices; q = np.empty(len(d) * 3, "f"); d.foreach_get("co", q); return q.reshape(-1, 3).astype("f8")
malhas = [o for o in O if o.type == "MESH"]
for o in malhas:
    for m in o.modifiers: m.show_viewport = False
# ------------------------------------------------ clipes: junta o braco solto ao resto do corpo e guarda em memoria
DIREITO = re.compile(r"^(ombroD|bracoD|antebracoD|maoD|dedos\d[abc]D|polegar[abc]D)$"); velhos = [b.name for b in arm.data.bones if not b.name.startswith("cana")]
fitas = {t.name: t.strips[0].action for t in arm.animation_data.nla_tracks}; CLIPES = {}
def amostra(ac, nomes):
    ad = arm.animation_data; ad.action = ac
    if ac.slots and ad.action_slot is None: ad.action_slot = ac.slots[0]
    f0, f1 = map(int, ac.frame_range); r = {n: [] for n in nomes}; an = []
    for f in range(f0, f1 + 1):
        sc.frame_set(f); an.append(arm.pose.bones["anca"].location.copy())
        for n in nomes: r[n].append(arm.pose.bones[n].rotation_quaternion.copy())
    return r, an
ad = arm.animation_data
for t in ad.nla_tracks: t.mute = True
for n, ac in fitas.items():
    if n.endswith("_livre") or n in ("lancar", "esperar", "puxar"): continue
    r, an = amostra(ac, velhos)
    if n + "_livre" in fitas: r.update(amostra(fitas[n + "_livre"], [q for q in velhos if DIREITO.match(q)])[0])
    CLIPES[n] = (r, an)
ad.action = None
for t in list(ad.nla_tracks): ad.nla_tracks.remove(t)
for ac in list(bpy.data.actions): bpy.data.actions.remove(ac)
print("clipes", {n: len(q[1]) for n, q in CLIPES.items()}, round(time.time() - T0, 1), "s", flush=True)
for b in arm.pose.bones: b.rotation_mode = "QUATERNION"; b.rotation_quaternion = (1, 0, 0, 0); b.location = (0, 0, 0)
for o in [o for o in malhas if o.name.startswith("Cana")]: bpy.data.objects.remove(o)
malhas = [o for o in O if o.type == "MESH"]; ro = O["Rosto"]; VR = pontos(ro); NR = face(VR); DR = {k.name: (pontos(ro, k.name) - VR) for k in ro.data.shape_keys.key_blocks[1:]}
# ------------------------------------------------ ossos novos
CARA = {}  # nome: (x, z) na cara
for s, g in (("E", 1), ("D", -1)):
    for i, u in enumerate((.1, .5, .9)): CARA[f"sobrancelha{i + 1}{s}"] = (g * (50 + 104 * u), 94 + 9 * math.sin(math.pi * u * .8) - 40 * u ** 2.2)
    CARA.update({f"labioCima{s}": (g * 27, ZB + 9), f"labioBaixo{s}": (g * 27, ZB - 11), f"canto{s}": (g * 52, ZB + 3), f"bochecha{s}": (g * 100, -56), f"narina{s}": (g * 15, -51)})
CARA.update(labioCimaC=(0, ZB + 10), labioBaixoC=(0, ZB - 13), nariz=(0, -42), queixo=(0, -142))
frente = NR[:, 1] < np.quantile(NR[:, 1], .8)
def altura(x, z): d = (NR[frente, 0] - x) ** 2 + (NR[frente, 2] - z) ** 2; k = 1 / (d + 9) ** 2; return float((k @ VR[frente, 1]) / k.sum())
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode="EDIT"); eb = arm.data.edit_bones
for n in ("cana3", "cana2", "cana1", "cana0"): eb.remove(eb[n])
def osso(n, h, t, pai): e = eb.new(n); e.head, e.tail = Vector(h), Vector(t); e.roll = 0; e.use_deform = n.startswith("def_"); e.parent = eb[pai] if pai else None; return e
for n, (x, z) in CARA.items():
    y = altura(x, z); h, t = mundo(x, y + 6 * U, z), mundo(x, y - 17 * U, z); osso("seg_" + n, h, t, "cabeca"); osso(n, h, t, "seg_" + n); osso("def_" + n, h, t, "cabeca")
for s in "ED":
    c = A(eb["olho" + s].head); r = eb["olho" + s].length * 1.22
    for n, g in (("palpebraCima", 38), ("palpebraBaixo", -34)): t = c + A([0, -math.cos(math.radians(g)), math.sin(math.radians(g))]) * r; osso(n + s, c, t, "cabeca")
    osso("def_palpebraBaixo" + s, c, eb["palpebraBaixo" + s].tail, "cabeca")
m = (eb["olhoE"].head + eb["olhoD"].head) / 2; dist = 330 * U; osso("olhar", m + Vector((0, -dist, 0)), m + Vector((0, -dist - 50 * U, 0)), "cabeca")
for s in "ED": h = eb["olho" + s].head + Vector((0, -dist, 0)); osso("olhar" + s, h, h + Vector((0, -26 * U, 0)), "olhar")
H = I["alto"]
for s in "ED":
    for ctl, q in (("maoIK", "mao"), ("peIK", "pe")): e = osso(ctl + s, eb[q + s].head, eb[q + s].tail, "raiz"); e.roll = eb[q + s].roll
    for ctl, b1, b2, d0 in (("polo_cotovelo", "braco", "antebraco", (0, 1, 0)), ("polo_joelho", "coxa", "perna", (0, -1, 0))):
        h = eb[b2 + s].head + Vector(d0) * .30 * H; osso(ctl + s, h, h + Vector(d0) * .035 * H, "raiz")
    for n, b in (("aux_ombro", "braco"), ("aux_cotovelo", "antebraco")): h = eb[b + s].head; osso(n + s, h, h + Vector((0, .03, 0)), "peito")
bpy.ops.object.mode_set(mode="OBJECT"); P = arm.pose.bones; B = arm.data.bones
for b in P: b.rotation_mode = "QUATERNION"
# ------------------------------------------------ propriedades e drivers (so expressoes simples: funcionam sem autorizar scripts)
PROPS = ["sorriso", "triste", "redonda", "sobe", "brava", "riso", "arregala"]
for n in PROPS + ["ik_bracos", "ik_pernas"]: arm[n] = 0.0; arm.id_properties_ui(n).update(min=0, max=1, soft_min=0, soft_max=1, description=n)
def driver(alvo, caminho, expr, vars_, ind=-1):
    d = alvo.driver_add(caminho, ind).driver if ind >= 0 else alvo.driver_add(caminho).driver; d.type = "SCRIPTED"
    for n, q in vars_.items():
        v = d.variables.new(); v.name = n
        if isinstance(q, str): v.targets[0].id = arm; v.targets[0].data_path = f'["{q}"]'
        else: v.type = "TRANSFORMS"; t = v.targets[0]; t.id = arm; t.bone_target, t.transform_type = q; t.transform_space = "LOCAL_SPACE"; t.rotation_mode = "XYZ"
    d.expression = expr; assert len(expr) < 256, (len(expr), expr)
def sx(n): return 1 if B[n].matrix_local.col[0][0] > 0 else -1  # sentido do eixo X local: rodar para baixo e sempre positivo
JAW = ("mandibula", "ROT_X"); ABRIR = f"clamp({sx('mandibula')}*j/{ABRE},0,1.1)"
def expressao(k):
    if k == "abrir": return ABRIR, {"j": JAW}
    if k.startswith("pisca"):
        s = k[-1]; p = f"max(clamp({sx('palpebraCima' + s)}*p/{FECHA},0,1),.45*clamp({sx('olho' + s)}*o/.42,0,1))"; v = {"p": ("palpebraCima" + s, "ROT_X"), "o": ("olho" + s, "ROT_X")}
        return (f"1-abs(2*{p}-1)" if k[5] == "1" else f"clamp(2*{p}-1,0,1)"), v
    if k in PROPS: return "v", {"v": k}
for o in malhas:
    if not o.data.shape_keys: continue
    for kb in o.data.shape_keys.key_blocks[1:]:
        kb.value = 0; kb.slider_max = 1.7; e = expressao(kb.name)
        if e: driver(kb, "value", *e)
for s, g in (("E", 1), ("D", -1)):  # ombros: a mesma conta de `heroi.js`
    v0 = B["antebraco" + s].head_local - B["braco" + s].head_local; L = v0.length
    for nome, alvo in (("Lado", (g, 0, 0)), ("Frente", (g * .25, -1, 0)), ("Cima", (g * .34, 0, 1))):
        t = Vector(alvo).normalized(); ab = min(1.5, v0.angle(t)); som = "+".join(f"{t[i] / L:.4f}*({v0[i]:.4f}+{'abc'[i]}-{'def'[i]})" for i in range(3) if abs(t[i]) > 1e-6)
        vs = {q: (f"aux_{'cotovelo' if q in 'abc' else 'ombro'}{s}", "LOC_" + "XYZ"["abcdef".index(q) % 3]) for q in "abcdef" if abs(t["abcdef".index(q) % 3]) > 1e-6}
        for o in malhas:
            if o.data.shape_keys and f"ombro{nome}{s}" in o.data.shape_keys.key_blocks: driver(o.data.shape_keys.key_blocks[f"ombro{nome}{s}"], "value", f"smoothstep(0,1,1-acos(clamp({som},-1,1))/{ab:.4f})", vs)
# ------------------------------------------------ pesos da cara
X, Y, Z = NR.T; dz = lambda k: DR[k][:, 2] / UZ; baixo = suave(-(Z + dz("abrir")), -(ZB - 8), -(ZB - 26)); cimaO = {s: suave(-(dz("pisca2" + s)), 5, 16) for s in "ED"}
W = {}
for n, (x, z) in CARA.items():
    if n.startswith("labioCima"): w = gau(X, Z, x, z, 19, 15) * (1 - baixo)
    elif n.startswith("labioBaixo"): w = gau(X, Z, x, z, 19, 16) * baixo
    elif n.startswith("canto"): w = gau(X, Z, x, z, 17, 18)
    elif n.startswith("bochecha"): w = gau(X, Z, x, z, 36, 26) * .9
    elif n.startswith("narina"): w = gau(X, Z, x, z, 9, 9) * .7
    elif n == "nariz": w = gau(X, Z, x, z, 17, 17) * .9
    elif n == "queixo": w = gau(X, Z, x, z, 46, 24) * .9
    else: w = gau(X, Z, x, z, 30, 17) * .6
    W[n] = w
for s, g in (("E", 1), ("D", -1)): W["palpebraBaixo" + s] = gau(X, Z, g * 96, -36, 40, 15) * (1 - cimaO[s]) * .95
som = sum(W.values()); f = np.minimum(1, .97 / np.maximum(som, 1e-9))
def grava(o, W, base="cabeca"):
    """Os ossos da cara tiram o peso deles ao que ja la estava."""
    tot = np.clip(sum(W.values()), 0, 1); nm = {g.index: g for g in o.vertex_groups}
    for v in o.data.vertices:
        if tot[v.index] > .002:
            for g, p in [(g.group, g.weight) for g in v.groups]: nm[g].add([v.index], p * (1 - tot[v.index]), "REPLACE")
    for n, w in W.items():
        g = o.vertex_groups.new(name="def_" + n)
        for i in np.nonzero(w > .002)[0]: g.add([int(i)], float(w[i]), "REPLACE")
W = {n: w * f for n, w in W.items()}; grava(ro, W)
bo = O["Boca"]; vb = pontos(bo); ab = pontos(bo, "abrir"); q = np.c_[VR, VR + DR["abrir"]]; perto = [int(((q - np.r_[vb[i], ab[i]]) ** 2).sum(1).argmin()) for i in range(60)]; anel = A([1, .9, .45, .15, 0, 0]); grava(bo, {n: (w[perto][None] * anel[:, None]).ravel() for n, w in W.items() if w[perto].max() > .01})
for s in "ED":
    so = O["Sobrancelha_" + s]; u = np.repeat(np.linspace(0, 1, 27) ** 1.5, 10); h = {f"sobrancelha{i + 1}{s}": np.clip(1 - np.abs(u - c) / .4, 0, 1) for i, c in enumerate((.1, .5, .9))}; t = sum(h.values()); grava(so, {n: w / t for n, w in h.items()})
# ------------------------------------------------ os controles andam com a pele quando ha uma expressao
for n in CARA:
    if n.startswith("sobr"): so = O["Sobrancelha_" + n[-1]]; w = np.clip(1 - np.abs(np.repeat(np.linspace(0, 1, 27) ** 1.5, 10) - (.1, .5, .9)[int(n[11]) - 1]) / .1, 0, 1); v0 = pontos(so); desl = {k.name: pontos(so, k.name) - v0 for k in so.data.shape_keys.key_blocks[1:]}
    else: w = W[n] ** 3; desl = DR
    R = B["seg_" + n].matrix_local.to_3x3().inverted(); w = w / w.sum(); par = {k: R @ Vector(w @ d) for k, d in desl.items() if k in PROPS or k == "abrir"}
    for c in range(3):
        t, v = [], {}
        for i, (k, d) in enumerate(par.items()):
            if abs(d[c]) < .25 * U: continue
            if k == "abrir": t.append(f"{d[c]:.5f}*{ABRIR}"); v["j"] = JAW
            else: v["v" + str(i)] = k; t.append(f"{d[c]:.5f}*v{i}")
        if t: driver(P["seg_" + n], "location", "+".join(t), v, c)
# ------------------------------------------------ restricoes
def liga(dono, tipo, alvo, **k):
    c = P[dono].constraints.new(tipo)
    if alvo: c.target = arm; c.subtarget = alvo
    for n, v in k.items(): setattr(c, n, v)
    return c
for n in list(CARA) + ["palpebraBaixoE", "palpebraBaixoD"]: liga("def_" + n, "COPY_TRANSFORMS", n, owner_space="LOCAL", target_space="LOCAL")
def limite(n, a, b): s = sx(n); a, b = sorted((s * a, s * b)); liga(n, "LIMIT_ROTATION", None, use_limit_x=True, min_x=a, max_x=b, owner_space="LOCAL")
limite("mandibula", 0, ABRE * 1.1)
for s in "ED":
    limite("palpebraCima" + s, 0, FECHA); limite("palpebraBaixo" + s, -.40, .12); liga("olho" + s, "DAMPED_TRACK", "olhar" + s, track_axis="TRACK_Y"); liga("giro" + s, "DAMPED_TRACK", "antebraco" + s, track_axis="TRACK_Y")
    liga("aux_ombro" + s, "COPY_LOCATION", "braco" + s); liga("aux_cotovelo" + s, "COPY_LOCATION", "antebraco" + s); P["giro" + s].rotation_quaternion = (1, 0, 0, 0)
    for osso2, ctl, polo, fim, prop in (("antebraco", "maoIK", "polo_cotovelo", "mao", "ik_bracos"), ("perna", "peIK", "polo_joelho", "pe", "ik_pernas")):
        k = liga(osso2 + s, "IK", ctl + s, chain_count=2, use_stretch=False); k.pole_target = arm; k.pole_subtarget = polo + s; k.name = "IK"; r = liga(fim + s, "COPY_ROTATION", ctl + s)
        for c in (k, r): driver(c, "influence", "v", {"v": prop})
arm["ik_bracos"] = arm["ik_pernas"] = 1.0; arm.update_tag(); vl = bpy.context.view_layer
for s in "ED":  # angulo do polo: o que deixa o membro exatamente na pose de repouso
    for o2, o1 in (("antebraco", "braco"), ("perna", "coxa")):
        k = P[o2 + s].constraints["IK"]; alvo = B[o1 + s].matrix_local.to_quaternion()
        def erro(g): k.pole_angle = g; vl.update(); return P[o1 + s].matrix.to_quaternion().rotation_difference(alvo).angle
        m = min((erro(math.radians(g)), math.radians(g)) for g in range(-180, 180, 20)); passo = math.radians(10)
        for _ in range(12): m = min([m] + [(erro(m[1] + d), m[1] + d) for d in (-passo, passo)]); passo /= 2
        k.pole_angle = (m[1] + math.pi) % (2 * math.pi) - math.pi; print("polo", o1 + s, "erro em graus", round(math.degrees(m[0]), 2))
# ------------------------------------------------ fisica: a mesma conta de `molas.js`, gravada quadro a quadro
RB = {b.name: b.matrix_local.copy() for b in B}; PAI = {b.name: b.parent.name if b.parent else None for b in B}; ORD = [b.name for b in B]; ORD.sort(key=lambda n: len(B[n].parent_recursive)); REL = {n: (RB[PAI[n]].inverted() @ RB[n]) if PAI[n] else RB[n] for n in ORD}
MOLA = [n for n in ORD if n.startswith("mola_")]; GR = dict(cabelo=(26, 210, 14, .055, .4), aba=(7, 900, 32, 0, 1), orelha=(5, 1500, 34, 0, 1), roupa=(12, 480, 21, 0, 1)); grupo = lambda n: next((GR[k] for k in ("cabelo", "aba", "orelha") if n.startswith("mola_" + k)), GR["roupa"])
def corpo_mundo(q, an, raiz):
    r = {}
    for n in ORD:
        if n in CARA or n.startswith(("def_", "seg_", "aux_", "olhar", "maoIK", "peIK", "polo")): continue
        b = q[n].to_matrix().to_4x4() if n in q else Matrix()
        if n == "anca": b = Matrix.Translation(an) @ b
        if n == "raiz": b = Matrix.Translation(raiz) @ b
        r[n] = (r[PAI[n]] if PAI[n] else Matrix()) @ REL[n] @ b
    return r
def fisica(poses, desloca, voltas=1):
    """Devolve a rotacao de cada mola por quadro. `desloca` = por onde o corpo anda no mundo."""
    N = len(poses); sai = {n: [None] * N for n in MOLA}; dt = 1 / 120; ey = A([0, 1.0, 0])
    for n in MOLA:
        gl, rig, amo, vento, ine = grupo(n); lim = math.radians(gl); T = .08; est = None; fase = (sum(map(ord, n)) * 31 % 97) / 97; raj = 0; ciclo = desloca[-1] - desloca[0]
        for vol in range(voltas):
            for f in range(N):
                m = poses[f][PAI[n]] @ REL[n]; pv = A(m.translation) + desloca[f] + ciclo * vol; bq = m.to_quaternion()
                if est is None: est = [A(bq @ Vector(ey)) * T, np.zeros(3), pv, bq]; sai[n][f] = Quaternion(); continue
                ca, ve, p0, b0 = est; q = Quaternion()
                for j in range(4):
                    d = (pv - p0) / 4; ori = b0.slerp(bq, (j + 1) / 4)
                    if vento: raj += dt * (5 + fase); ve = ve - d * vento * rig * T * (1 + .45 * math.sin(raj * 2.3 + fase * 4) * math.sin(raj + fase)) / (1 + np.linalg.norm(d) / dt * .12); d = d * ine
                    ve = ve * (1 - amo * dt) + d * amo + (A(ori @ Vector(ey)) * T - ca) * rig * dt; ve[2] -= .55 * dt; pt = ori.inverted() @ Vector(ca + ve * dt - d); pt.normalize()
                    if pt.y < math.cos(lim * .7):
                        la = math.hypot(pt.x, pt.z); fx = lim * .3; ex = math.atan2(la, pt.y) - (lim - fx); li = lim - fx / (1 + ex / fx); k = math.sin(li) / max(la, 1e-9); pt = Vector((pt.x * k, math.cos(li), pt.z * k))
                    q = Vector((0, 1, 0)).rotation_difference(pt); nv = A(ori @ pt) * T; ve = (nv - ca + d) / dt; ca = nv
                est = [ca, ve, pv, bq]; sai[n][f] = q
    return sai
# ------------------------------------------------ montagem dos movimentos
QI = Quaternion(); QX = lambda n, g: Quaternion((1, 0, 0), sx(n) * g)
def grava_acao(nome, quadros, desloca, voltas=1, ik=None):
    """quadros: lista de {q: rotacoes, an: anca, raiz, face: valores}."""
    mats = [corpo_mundo(k["q"], k["an"], k["raiz"]) for k in quadros]; ms = fisica(mats, desloca, voltas); ac = bpy.data.actions.new(nome); ac.use_fake_user = True; ad.action = ac; N = len(quadros)
    def poe(cam, i, val):
        val = A(val, "f4"); fc = ac.fcurve_ensure_for_datablock(arm, cam, index=i)
        if np.ptp(val) < 1e-6: val = val[:1]
        fc.keyframe_points.add(len(val)); co = np.empty(len(val) * 2, "f4"); co[::2] = np.arange(1, len(val) + 1); co[1::2] = val; fc.keyframe_points.foreach_set("co", co); fc.keyframe_points.foreach_set("interpolation", [1] * len(val)); fc.update()
    def rot(n, qs):
        q = A([list(x) for x in qs])
        for i in range(1, len(q)):
            if q[i] @ q[i - 1] < 0: q[i] = -q[i]
        for i in range(4): poe(f'pose.bones["{n}"].rotation_quaternion', i, q[:, i])
    def loc(n, l):
        for i in range(3): poe(f'pose.bones["{n}"].location', i, [x[i] for x in l])
    for n in velhos:
        if n.startswith(("olho", "giro", "mola_", "mandibula", "lingua", "dentes")): continue
        rot(n, [k["q"][n] for k in quadros])
    loc("anca", [k["an"] for k in quadros]); loc("raiz", [k["raiz"] for k in quadros])
    for n in MOLA: rot(n, [ms[n][f] @ quadros[f]["face"].get("+" + n, QI) for f in range(N)])
    for s in "ED":  # maos, pes e polos acompanham o corpo, para se poder passar a puxar por eles em qualquer quadro
        for ctl, q in (("maoIK", "mao"), ("peIK", "pe")):
            bs = [REL[ctl + s].inverted() @ m["raiz"].inverted() @ m[q + s] for m in mats]
            if ik: bs = [Matrix() if ctl == "peIK" else b for b in bs]
            loc(ctl + s, [b.translation for b in bs]); rot(ctl + s, [b.to_quaternion() for b in bs])
        for ctl, b1, b2 in (("polo_cotovelo", "braco", "antebraco"), ("polo_joelho", "coxa", "perna")):
            l = [REL[ctl + s].inverted() @ m["raiz"].inverted() @ (m[b2 + s].translation + m[b1 + s].to_3x3() @ (RB[b1 + s].to_3x3().inverted() @ (RB[ctl + s].translation - RB[b2 + s].translation))) for m in mats]; loc(ctl + s, l)
    chaves = {k for q in quadros for k in q["face"] if k[0] != "+"} | set(PROPS) | {"mandibula", "palpebraCimaE", "palpebraCimaD"}
    for k in chaves:
        vs = [q["face"].get(k) for q in quadros]
        if k in PROPS: poe(f'["{k}"]', 0, [v or 0 for v in vs])
        elif k in ("mandibula", "linguaA", "linguaB") or k.startswith("palpebra"): rot(k, [QX(k, v or 0) for v in vs])
        else: R = B[k].matrix_local.to_3x3().inverted(); loc(k, [R @ Vector(((v or (0, 0, 0))[0] * U, (v or (0, 0, 0))[1] * U, (v or (0, 0, 0))[2] * UZ)) for v in vs])
    for p in ("ik_bracos", "ik_pernas"): poe(f'["{p}"]', 0, [1.0 if ik and p == "ik_pernas" else 0.0])
    ac.use_frame_range = True; ac.frame_start, ac.frame_end = 1, N; print("acao", nome, N, "quadros", round(time.time() - T0, 1), "s", flush=True)
HUMOR = {"acenar": dict(sorriso=1, abrir=.62, sobe=.14, riso=.25), "saltar": dict(sorriso=1, abrir=.7, sobe=.2), "correr": dict(sorriso=.8, abrir=.22, brava=.15), "bracos": dict(sorriso=1, abrir=.5, sobe=.4, riso=.4), "dedos": dict(sorriso=.6, sobe=.3), "pes": dict(sorriso=.5, abrir=.1, sobe=.3), "aterrar": dict(sorriso=.7, abrir=.15), "travar": dict(sorriso=.2, abrir=.3, redonda=.5), "festejar": dict(sorriso=1, abrir=.85, sobe=.22, riso=.45), "espreguicar": dict(abrir=.6, redonda=.8), "mostrar": dict(sorriso=1, abrir=.55, riso=.3)}
VEL = dict(andar=1.3, correr=3.2) if IDADE > 1 else dict(andar=.65, correr=1.6); ALTO = .51 * H
def pisca(t, a=1.4, c=2.9): u = (t - a) % c; return u / .07 if u < .07 else max(0, 1 - (u - .07) / .13)
def quadros_de(nome, reps=1):
    r, an = CLIPES[nome]; n = len(an); ciclo = nome in ("parado", "andar", "correr"); m = (n - 1) * reps if ciclo else n; h = HUMOR.get(nome, dict(sorriso=.4)); l = []
    for i in range(m):
        f = i % (n - 1) if ciclo else i; s = np.clip((f / (n - 1) - .10) / .86, 0, 1); z = 4 * ALTO * s * (1 - s) if nome == "saltar" else 0; p = pisca(i / FPS) * FECHA if nome != "festejar" else 0
        fc = {k: v for k, v in h.items() if k != "abrir"}; fc.update(mandibula=h.get("abrir", 0) * ABRE, linguaB=-.35 * h.get("abrir", 0), palpebraCimaE=p, palpebraCimaD=p); l.append(dict(q={k: q[f] for k, q in r.items()}, an=an[f], raiz=Vector(RB["raiz"].to_3x3().inverted() @ Vector((0, 0, z))), face=fc, v=VEL.get(nome, 0)))
    return l
def caminho(l):
    p = np.zeros(3); r = []
    for k in l: r.append(p.copy()); p = p + A([0, -k["v"] / FPS, 0])
    return A(r)
def pulso(t, a, b, e=.18): return float(suave(t, a, a + e) * (1 - suave(t, b - e, b)))
def rosto(t):
    """Cada parte da cara de sua vez, 16 s."""
    f = {}; w = lambda a, b, e=.18: pulso(t, a, b, e); o = lambda a, b, hz=1: w(a, b) * math.sin(2 * math.pi * hz * (t - a)); mais = lambda k, v: f.__setitem__(k, tuple(A(f.get(k, (0, 0, 0))) + v))
    mais("olhar", A([170, 0, 0]) * (w(.3, .9) - w(.9, 1.5)) + A([0, 0, 120]) * w(1.5, 2.1) - A([0, 0, 130]) * w(2.1, 2.7))                                  # olhos: lado, lado, cima, baixo
    mais("olharE", A([-70, 0, 0]) * w(2.8, 3.4)); mais("olharD", A([70, 0, 0]) * w(2.8, 3.4))                                                                          # vesgo: um olho de cada vez
    f["palpebraCimaE"] = FECHA * max(w(3.5, 3.8, .08), w(4.0, 4.6, .1)); f["palpebraCimaD"] = FECHA * max(w(3.5, 3.8, .08), w(4.7, 5.3, .1))
    for s in "ED": f["palpebraBaixo" + s] = -.34 * w(5.3, 5.9)
    for i in (1, 2, 3):
        mais(f"sobrancelha{i}E", A([0, 0, 22]) * w(5.9 + i * .1, 6.7 + i * .1)); mais(f"sobrancelha{i}D", A([0, 0, 22]) * w(6.5 + i * .1, 7.3 + i * .1))
        for s, g in (("E", 1), ("D", -1)): mais(f"sobrancelha{i}{s}", A([-g * 4, 0, -11 + i * 4]) * w(7.4, 8.1))
    for s in "ED": mais("narina" + s, A([(3 if s == "E" else -3), 0, 1.5]) * abs(o(8.1, 8.8, 1.5)))
    mais("nariz", A([5, 0, 0]) * o(8.1, 8.8, 1.5))
    f["mandibula"] = ABRE * max(w(8.8, 9.6), .85 * w(9.6, 11.2), .30 * abs(o(13.0, 14.2, 2.4)), .7 * w(14.4, 15.6)); f["linguaA"] = -.30 * w(9.7, 11.1); f["linguaB"] = -.55 * abs(o(9.8, 11.0, 1.2))
    mais("cantoE", A([9, 0, 13]) * w(11.3, 12.0)); mais("cantoD", A([-9, 0, 13]) * w(11.8, 12.5)); mais("bochechaE", A([0, -7, 8]) * w(11.3, 12.0)); mais("bochechaD", A([0, -7, 8]) * w(11.8, 12.5))
    for n in ("labioCimaC", "labioCimaE", "labioCimaD"): mais(n, A([0, -3, 7]) * w(12.5, 13.0))
    for n in ("labioBaixoC", "labioBaixoE", "labioBaixoD"): mais(n, A([0, -5, -7]) * w(12.7, 13.2))
    f["redonda"] = .9 * w(13.4, 13.9); f["sorriso"] = .3 + .7 * w(14.2, 15.8); f["riso"] = .6 * w(14.4, 15.7); f["sobe"] = .4 * w(14.4, 15.7)
    for s, g in (("E", 1), ("D", -1)): f["+mola_orelha" + s] = Quaternion((0, 0, 1), .22 * o(15.6, 16.6, 2)) @ Quaternion((1, 0, 0), .16 * o(15.6, 16.6, 2))
    return f
def cola(partes, mist=8):
    r = []
    for p in partes:
        if r:
            for i in range(min(mist, len(p))):
                k = (i + 1) / (mist + 1); k = k * k * (3 - 2 * k); u, d = r[-1] if i == 0 else ant, p[i]
                if i == 0: ant = u
                ks = set(ant["face"]) | set(d["face"]); fc = {}
                for c in ks:
                    x, y = ant["face"].get(c), d["face"].get(c); z = x if x is not None else y
                    if isinstance(z, Quaternion): fc[c] = (x or QI).slerp(y or QI, k)
                    elif isinstance(z, tuple): fc[c] = tuple(A(x or (0, 0, 0)) * (1 - k) + A(y or (0, 0, 0)) * k)
                    else: fc[c] = (x or 0) * (1 - k) + (y or 0) * k
                p[i] = dict(q={n: ant["q"][n].slerp(d["q"][n], k) for n in d["q"]}, an=ant["an"].lerp(d["an"], k), raiz=ant["raiz"].lerp(d["raiz"], k), v=ant["v"] * (1 - k) + d["v"] * k, face=fc)
        r += p
    return r
def com_rosto():
    n = len(CLIPES["parado"][1]) - 1; N = int(16.8 * FPS); l = quadros_de("parado", N // n + 1)[:N]
    for i, k in enumerate(l): k["face"] = rosto(i / FPS)
    return l
def agachar():
    l = quadros_de("parado", 4)[:90]; R = RB["anca"].to_3x3().inverted()
    for i, k in enumerate(l): w = pulso(i / FPS, .3, 2.7, .7); k["an"] = k["an"] + R @ Vector((.03 * H * math.sin(i / FPS * 4) * w, 0, -.085 * H * w))
    return l
for n, reps in (("parado", 1), ("andar", 1), ("correr", 1)): q = quadros_de(n, reps); d = caminho(q + [q[0]])[:-1]; grava_acao(n, q, d + 0, 3)
for n in ("saltar", "acenar", "bracos", "dedos", "pes", "festejar", "travar"): q = cola([quadros_de("parado")[:10], quadros_de(n)] + ([quadros_de("aterrar")] if n == "saltar" else []) + [quadros_de("parado")[:12]]); grava_acao(n, q, caminho(q), 1)
q = com_rosto(); grava_acao("rosto", q, caminho(q)); q = agachar(); grava_acao("agachar", q, caminho(q), ik=True)
def repete(n, seg): c = len(CLIPES[n][1]) - 1; return quadros_de(n, max(1, round(seg * FPS / c)))
q = cola([quadros_de("acenar"), repete("andar", 2.4), repete("correr", 2.4), quadros_de("travar"), quadros_de("saltar"), quadros_de("aterrar"), quadros_de("bracos"), quadros_de("dedos"), quadros_de("pes"), com_rosto(), quadros_de("festejar")]); grava_acao("tudo", q, caminho(q))
# ------------------------------------------------ aspeto: colecoes, cores e formas dos controles
for c in list(arm.data.collections): arm.data.collections.remove(c)
COLS = {n: arm.data.collections.new(n) for n in ("Rosto", "Corpo", "Dedos", "Molas", "Controles", "Interno")}; CORES = dict(Rosto="THEME09", Corpo="THEME01", Dedos="THEME02", Molas="THEME03", Controles="THEME04")
def onde(n):
    if n.startswith(("def_", "seg_", "aux_", "giro")): return "Interno"
    if n.startswith("mola_"): return "Molas"
    if n.startswith(("dedos", "polegar")): return "Dedos"
    if n.startswith(("maoIK", "peIK", "polo", "olhar", "raiz")): return "Controles"
    if n in CARA or n.startswith(("palpebra", "olho", "mandibula", "dentes", "lingua")): return "Rosto"
    return "Corpo"
CORES.update(Rosto="CUSTOM", Corpo="CUSTOM", Dedos="CUSTOM", Molas="CUSTOM", Controles="CUSTOM"); RGB = dict(Rosto=(1, .83, .15), Corpo=(.93, .90, .84), Dedos=(1, .50, .15), Molas=(.15, .85, .72), Controles=(.25, .60, 1))
for b in B:
    c = onde(b.name); COLS[c].assign(b)
    if c != "Interno": b.color.palette = "CUSTOM"; b.color.custom.normal = RGB[c]; b.color.custom.select = (1, 1, 1); b.color.custom.active = (1, .3, .3)
COLS["Interno"].is_visible = False; cw = bpy.data.collections.new("Formas dos controles"); sc.collection.children.link(cw); cw.hide_viewport = cw.hide_render = True
def forma(n, aneis):
    vs, es = [], []
    for l in aneis: k = len(vs); vs += l; es += [(k + i, k + (i + 1) % len(l)) for i in range(len(l))]
    m = bpy.data.meshes.new(n); m.from_pydata(vs, es, []); o = bpy.data.objects.new(n, m); cw.objects.link(o); return o
cir = lambda e: [tuple(np.roll((math.cos(t), math.sin(t), 0), e)) for t in np.arange(32) * math.pi / 16]
bola, roda = forma("ctl_bola", [cir(0), cir(1), cir(2)]), forma("ctl_roda", [cir(2)])
import bmesh; bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1); m = bpy.data.meshes.new("ctl_ponto"); bm.to_mesh(m); bm.free(); ponto = bpy.data.objects.new("ctl_ponto", m); cw.objects.link(ponto)
for n in CARA: P[n].custom_shape = ponto; P[n].use_custom_shape_bone_size = False; P[n].custom_shape_scale_xyz = (4.6 * U,) * 3; P[n].custom_shape_translation = (0, 14 * U, 0)
for n in ("cabeca", "mandibula", "olhoE", "olhoD", "dentesCima", "dentesBaixo", "linguaA", "linguaB"): B[n].display_type = "STICK"
for n, o, r in [("raiz", roda, .24 * H), ("olhar", roda, 130 * U), ("olharE", bola, 20 * U), ("olharD", bola, 20 * U)] + [(c + s, bola, t * H) for s in "ED" for c, t in (("maoIK", .055), ("peIK", .07), ("polo_cotovelo", .016), ("polo_joelho", .016))]:
    P[n].custom_shape = o; P[n].use_custom_shape_bone_size = False; P[n].custom_shape_scale_xyz = (r, r, r)
arm.data.display_type = "OCTAHEDRAL"; arm.show_in_front = True
COR = dict(cabelo=(.035, .028, .025, 1), cabelo_curto=(.075, .058, .05, 1), corpo=(.72, .52, .40, 1), mao=(.72, .52, .40, 1), punho=(.66, .47, .36, 1), olho=(.93, .91, .88, 1), boca=(.22, .05, .06, 1), dentes=(.92, .88, .80, 1), lingua=(.78, .28, .26, 1), sobrancelha=(.08, .06, .05, 1), pestana=(.05, .035, .03, 1), chapeu=(.60, .44, .34, 1), fita=(.45, .31, .24, 1))
for m in bpy.data.materials: m.diffuse_color = COR.get(m.name.split(".")[0], m.diffuse_color); m.roughness = .7
for n, c in (("iris", (.22, .09, .04, 1)), ("pupila", (.02, .012, .01, 1))): m = bpy.data.materials.new(n); m.diffuse_color = c
for s in "ED":
    o = O["Olho_" + s]; o.data.materials.append(bpy.data.materials["iris"]); o.data.materials.append(bpy.data.materials["pupila"]); q = pontos(o); c = A(RB["olho" + s].translation); r = B["olho" + s].length
    for f in o.data.polygons: g = (A(f.center) - c) / r; h = math.hypot(g[0], g[2]) / 2; f.material_index = 0 if g[1] > 0 or h > .30 else 1 if h > .15 else 2
for o in malhas:
    o.hide_select = True
    for m in o.modifiers: m.show_viewport = True
sc.frame_start, sc.frame_end = 1, int(bpy.data.actions["tudo"].frame_end); ad.action = bpy.data.actions["tudo"]; sc.frame_set(1)
print("ossos", len(B), {k: len(c.bones) for k, c in COLS.items()}); bpy.ops.wm.save_as_mainfile(filepath=a[2], compress=True); print("MESTRE", IDADE, round(time.time() - T0, 1), "s")
