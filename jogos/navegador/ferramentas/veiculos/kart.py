"""Kart 1 (v5): dois lugares lado a lado, fiel ao estilo Standard Kart de Mario Kart com acabamento
PBR realista (mapas procedurais de cor, normal e rugosidade embutidos no GLB).
Capô contínuo em rampa com pintura automotiva, para-choque envolvente sem fendas, pods laterais
chanfrados, suspensão dianteira com discos/pinças e molas helicoidais, painel com velocímetro,
motor detalhado com aletas e dois escapes megafone com miolo perfurado e anel dourado.
Tudo original (emblema estrela dourada do jogo). 1 unidade = 1 metro. Frente no Blender = -Y (glTF -> +Z).
Uso: blender -b --factory-startup --python-exit-code 1 --python jogos/navegador/ferramentas/veiculos/kart.py -- saida.glb [prefixo_previas]"""
import math
import sys
import numpy as np
import bpy
import bmesh
from mathutils import Vector, Matrix

args = sys.argv[sys.argv.index("--") + 1:]
SAIDA = args[0]
PREVIA = args[1] if len(args) > 1 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene


def linear(h):
    f = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
    return tuple(f(((h >> s) & 255) / 255) for s in (16, 8, 0))


def img_de_array(nome, arr, colorspace="sRGB"):
    """Cria bpy.data.Image empacotada a partir de array RGBA float32 (H, W, 4)."""
    H, W, _ = arr.shape
    img = bpy.data.images.new(nome, width=W, height=H, alpha=False)
    img.colorspace_settings.name = colorspace
    img.pixels.foreach_set(np.clip(arr, 0.0, 1.0).astype(np.float32).ravel())
    img.pack()
    return img


def normal_de_altura(h, forca=2.2):
    """Converte mapa de altura 2D (H, W) em mapa normal tangente RGBA (Non-Color)."""
    gx = np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)
    gy = np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)
    nx, ny, nz = -gx * forca, -gy * forca, np.ones_like(h)
    inv = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    H, W = h.shape
    out = np.empty((H, W, 4), dtype=np.float32)
    out[..., 0] = (nx * inv) * .5 + .5
    out[..., 1] = (ny * inv) * .5 + .5
    out[..., 2] = (nz * inv) * .5 + .5
    out[..., 3] = 1.0
    return out


# ---------------------------------------------------------------- TEXTURAS PBR PROCEDURAIS
def texturas_pneu():
    W, H = 256, 256
    u = np.broadcast_to(np.linspace(0, 1, W, endpoint=False)[None, :], (H, W))
    v = np.broadcast_to(np.linspace(0, 1, H)[:, None], (H, W))
    sim = np.abs(v - .5)
    banda = (sim <= .28)

    # Altura dos blocos da banda de rodagem (chevron direcional + canais + ranhura no ombro)
    fase = (u * 16.0 - sim * 3.6) % 1.0
    diag = np.clip((fase - .18) / .08, 0, 1) * np.clip((.92 - fase) / .08, 0, 1)
    canal1 = np.clip((np.abs(sim - .11) - .012) / .012, 0, 1)
    canal2 = np.clip((np.abs(sim - .23) - .010) / .010, 0, 1)
    meio = 1.0 - .25 * np.exp(-((sim) / .025) ** 2)
    altura_t = np.where(banda, diag * canal1 * canal2 * meio, .65)
    # Nervuras finas na lateral do pneu
    costela = np.exp(-((sim - .38) / .010) ** 2) * .25
    altura = altura_t + costela

    # Albedo (borracha grafite escura com sulcos ainda mais profundos e leve anel lateral)
    alb = np.zeros((H, W, 4), dtype=np.float32)
    tom = .065 + .055 * altura_t + .035 * costela
    alb[..., 0] = tom * .96
    alb[..., 1] = tom * .98
    alb[..., 2] = tom * 1.05
    alb[..., 3] = 1.0
    ombro = (np.abs(sim - .34) < .009)
    alb[ombro, :3] = [.22, .23, .26]

    # Roughness: borracha fosca nos sulcos, levemente acetinada nos blocos externos
    rug = np.zeros((H, W, 4), dtype=np.float32)
    rv = .88 - .18 * altura_t
    rug[..., 0] = rug[..., 1] = rug[..., 2] = rv
    rug[..., 3] = 1.0

    return (
        img_de_array("pneu_alb", alb, "sRGB"),
        img_de_array("pneu_nrm", normal_de_altura(altura, 3.0), "Non-Color"),
        img_de_array("pneu_rug", rug, "Non-Color"),
    )


def texturas_banco():
    W, H = 256, 256
    u = np.broadcast_to(np.linspace(0, 1, W, endpoint=False)[None, :], (H, W))
    v = np.broadcast_to(np.linspace(0, 1, H)[:, None], (H, W))
    rng = np.random.default_rng(17)
    grao = rng.normal(0, .06, (H, W))
    # Costuras acolchoadas horizontais + costura dupla central
    faixas = np.abs(np.sin(v * math.pi * 6.0)) ** .45
    costura_v = 1.0 - .55 * np.exp(-(((u - .5) % .25 - .125) / .008) ** 2)
    altura = grao + .35 * faixas * costura_v

    alb = np.zeros((H, W, 4), dtype=np.float32)
    base = np.array([.042, .058, .105])
    fator = .84 + .22 * faixas
    alb[..., :3] = base[None, None, :] * fator[..., None]
    # Fio sutil azul claro nas costuras
    ponto = (np.abs(np.sin(v * math.pi * 6.0)) < .06) & ((np.sin(u * math.pi * 48.0)) > 0)
    alb[ponto, :3] = [.12, .16, .26]
    alb[..., 3] = 1.0

    rug = np.zeros((H, W, 4), dtype=np.float32)
    rv = .62 + .18 * (1 - faixas) + grao * .2
    rug[..., 0] = rug[..., 1] = rug[..., 2] = rv
    rug[..., 3] = 1.0
    return (
        img_de_array("banco_alb", alb, "sRGB"),
        img_de_array("banco_nrm", normal_de_altura(altura, 1.8), "Non-Color"),
        img_de_array("banco_rug", rug, "Non-Color"),
    )


def textura_capo():
    """Pintura automotiva contínua do capô: vermelho central, filetes azuis/escuros e bordas brancas limpas."""
    W, H = 512, 512
    u = np.broadcast_to(np.linspace(-1, 1, W)[None, :], (H, W))
    v = np.broadcast_to(np.linspace(0, 1, H)[:, None], (H, W))
    au = np.abs(u)

    verm = np.array(linear(0xDF1B16), dtype=np.float32)
    bran = np.array(linear(0xF5F6FA), dtype=np.float32)
    azul = np.array(linear(0x144EC8), dtype=np.float32)
    esc = np.array([.04, .05, .07], dtype=np.float32)

    # Fronteira suave: bordas brancas nos lados (|u| > 0.72), filete fino azul entre o vermelho e o branco
    borda_w = np.clip((au - .72) / .018, 0, 1)
    filete = np.exp(-((au - .712) / .008) ** 2)
    # Brilho sutil metálico/gradiente no vermelho e friso dianteiro em v próximo de 0
    frente_b = np.clip((.06 - v) / .025, 0, 1)

    rgb = verm[None, None, :] * (1 - .08 * v[..., None])
    rgb = rgb * (1 - borda_w[..., None]) + bran[None, None, :] * borda_w[..., None]
    rgb = rgb * (1 - frente_b[..., None]) + bran[None, None, :] * frente_b[..., None]
    rgb = rgb * (1 - filete[..., None] * .85) + azul[None, None, :] * (filete[..., None] * .85)
    # Sombra suave da junção perto da borda traseira junto ao painel
    sombra_painel = np.clip((v - .95) / .05, 0, 1) * .35
    rgb = rgb * (1 - sombra_painel[..., None]) + esc[None, None, :] * sombra_painel[..., None]

    # Converter linear -> sRGB para gravar em imagem sRGB
    srgb = np.where(rgb <= .0031308, rgb * 12.92, 1.055 * (np.maximum(rgb, 1e-6) ** (1 / 2.4)) - .055)
    out = np.empty((H, W, 4), dtype=np.float32)
    out[..., :3] = srgb
    out[..., 3] = 1.0
    return img_de_array("capo_alb", out, "sRGB")


def textura_carbono():
    """Textura de fibra de carbono / borracha antiderrapante para o assoalho."""
    W, H = 128, 128
    u = np.broadcast_to(np.arange(W)[None, :], (H, W))
    v = np.broadcast_to(np.arange(H)[:, None], (H, W))
    trama = (((u // 4) + (v // 4)) % 2 == 0).astype(np.float32)
    onde = np.sin((u + v) * math.pi / 4.0) * .15 + trama * .45
    alb = np.zeros((H, W, 4), dtype=np.float32)
    c = .028 + .020 * trama
    alb[..., 0] = alb[..., 1] = alb[..., 2] = c
    alb[..., 3] = 1.0
    return img_de_array("carb_alb", alb, "sRGB"), img_de_array("carb_nrm", normal_de_altura(onde, 1.4), "Non-Color")


def textura_mostrador():
    """Mostrador de velocímetro/conta-giros esportivo para o painel."""
    W, H = 256, 256
    x = np.broadcast_to(np.linspace(-1, 1, W)[None, :], (H, W))
    y = np.broadcast_to(np.linspace(-1, 1, H)[:, None], (H, W))
    r = np.hypot(x, y)
    ang = np.arctan2(y, x)  # rad
    alb = np.full((H, W, 4), [.04, .05, .07, 1.0], dtype=np.float32)
    # Fundo claro do mostrador no anel interno
    anel = (r < .82) & (r > .20)
    alb[anel, :3] = [.09, .11, .16]
    # Faixa vermelha (redline) à direita
    redline = (r < .78) & (r > .64) & (ang > -.5) & (ang < .4)
    alb[redline, :3] = [.90, .14, .10]
    # Marcadores brancos radiais
    for k in range(9):
        a = -2.3 + k * .58
        da = np.abs(np.arctan2(np.sin(ang - a), np.cos(ang - a)))
        tick = (r < .78) & (r > .58) & (da < .04)
        alb[tick, :3] = [.95, .96, .98]
    # Ponteiro laranja-vermelho
    ponteiro = (r < .68) & (np.abs(np.arctan2(np.sin(ang - .55), np.cos(ang - .55))) < .05)
    alb[ponteiro, :3] = [1.0, .35, .12]
    alb[r < .16, :3] = [.75, .78, .82]
    return img_de_array("dial_alb", alb, "sRGB")


IMG_PNEU_A, IMG_PNEU_N, IMG_PNEU_R = texturas_pneu()
IMG_BAN_A, IMG_BAN_N, IMG_BAN_R = texturas_banco()
IMG_CAPO = textura_capo()
IMG_CARB_A, IMG_CARB_N = textura_carbono()
IMG_DIAL = textura_mostrador()


def mat(nome, hexa, rug=.35, met=0.0, coat=0.0, emite=None, forca=2.0, alb=None, nrm=None, rug_img=None, uv_scale=1.0):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*linear(hexa), 1)
    b.inputs["Roughness"].default_value = rug
    b.inputs["Metallic"].default_value = met
    if coat > 0:
        b.inputs["Coat Weight"].default_value = coat
        b.inputs["Coat Roughness"].default_value = .06
    if emite is not None:
        b.inputs["Emission Color"].default_value = (*linear(emite), 1)
        b.inputs["Emission Strength"].default_value = forca

    coord = None
    if uv_scale != 1.0 and (alb or nrm or rug_img):
        tc = nt.nodes.new("ShaderNodeTexCoord")
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (uv_scale, uv_scale, 1.0)
        nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
        coord = mp.outputs["Vector"]

    if alb is not None:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = alb
        if coord:
            nt.links.new(coord, t.inputs["Vector"])
        nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
    if rug_img is not None:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = rug_img
        if coord:
            nt.links.new(coord, t.inputs["Vector"])
        nt.links.new(t.outputs["Color"], b.inputs["Roughness"])
    if nrm is not None:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = nrm
        if coord:
            nt.links.new(coord, t.inputs["Vector"])
        nm = nt.nodes.new("ShaderNodeNormalMap")
        nm.inputs["Strength"].default_value = 1.0
        nt.links.new(t.outputs["Color"], nm.inputs["Color"])
        nt.links.new(nm.outputs["Normal"], b.inputs["Normal"])
    return m


VERM = mat("pintura_vermelha", 0xDF1B16, .18, .08, coat=.85)
CAPO_MAT = mat("pintura_capo", 0xDF1B16, .18, .08, coat=.85, alb=IMG_CAPO)
BRAN = mat("pintura_branca", 0xF5F6FA, .20, .02, coat=.70)
AZUL = mat("pintura_azul", 0x1650CE, .22, .08, coat=.70)
OURO = mat("amarelo_ouro", 0xF5BE14, .22, .25, coat=.60)
BAN = mat("banco_vinil", 0x1B253B, .62, alb=IMG_BAN_A, nrm=IMG_BAN_N, rug_img=IMG_BAN_R, uv_scale=3.0)
CHAO = mat("chassi_carbono", 0x161A20, .55, .10, alb=IMG_CARB_A, nrm=IMG_CARB_N, uv_scale=8.0)
PLAST = mat("plastico_escuro", 0x171A21, .48, .05)
PNE = mat("pneu", 0x1A1C22, .78, alb=IMG_PNEU_A, nrm=IMG_PNEU_N, rug_img=IMG_PNEU_R)
CRO = mat("cromo", 0xE6ECF2, .11, .96)
ALU = mat("aluminio", 0xB8C1CC, .28, .88)
DISCO = mat("disco_freio", 0x9BA4B0, .24, .92)
MOT = mat("motor_gunmetal", 0x252A33, .34, .72)
ESC = mat("escape_titanio", 0x20242C, .28, .75)
BRE = mat("breu", 0x050608, .92)
FAR = mat("farol_lente", 0xFFF9DC, .06, 0.0, coat=.9, emite=0xFFEC9E, forca=2.8)
LAN = mat("lanterna_rubi", 0xE01818, .14, 0.0, coat=.7, emite=0xFF2424, forca=2.0)
DIAL = mat("painel_dial", 0xFFFFFF, .15, 0.0, coat=.8, alb=IMG_DIAL, emite=0xFFE5B4, forca=.35)


def suave(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def novo(nome, bm, m, loc=(0, 0, 0)):
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(nome, me)
    sc.collection.objects.link(ob)
    ob.location = loc
    for mt in (m if isinstance(m, (list, tuple)) else [m]):
        me.materials.append(mt)
    return ob


def suavizar(ob):
    ob.data.polygons.foreach_set("use_smooth", [True] * len(ob.data.polygons))


def biselar(ob, larg=.012, seg=1, ang=35):
    b = ob.modifiers.new("bisel", "BEVEL")
    b.width, b.segments, b.limit_method = larg, seg, "ANGLE"
    b.angle_limit = math.radians(ang)
    n = ob.modifiers.new("normais", "WEIGHTED_NORMAL")
    n.keep_sharp = True
    suavizar(ob)


def fixar(ob):
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    velho = ob.data
    ob.modifiers.clear()
    ob.data = me
    bpy.data.meshes.remove(velho)
    return ob


def juntar(partes, nome):
    for o in partes:
        if o.modifiers:
            fixar(o)
    if any(o.data.uv_layers for o in partes):
        for o in partes:
            if not o.data.uv_layers:
                o.data.uv_layers.new(name="UVMap")
            o.data.uv_layers[0].name = "UVMap"
    bpy.ops.object.select_all(action="DESELECT")
    for o in partes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = partes[0]
    bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = ob.data.name = nome
    if ob.data.uv_layers:
        ob.data.uv_layers.active = ob.data.uv_layers[0]
        ob.data.uv_layers[0].active_render = True
    return ob


def vazio(nome, loc, pai=None, rot=(0, 0, 0)):
    e = bpy.data.objects.new(nome, None)
    e.empty_display_type = "PLAIN_AXES"
    e.empty_display_size = .08
    sc.collection.objects.link(e)
    e.location = loc
    e.rotation_euler = rot
    if pai:
        e.parent = pai
    return e


def grelha_fechada(bm, aneis):
    R, N = len(aneis), len(aneis[0])
    verts = [[bm.verts.new(p) for p in anel] for anel in aneis]
    for r in range(R - 1):
        for c in range(N):
            cn = (c + 1) % N
            bm.faces.new((verts[r][c], verts[r][cn], verts[r + 1][cn], verts[r + 1][c]))
    return verts


def tubo(nome, pts, raio, m, seg=8, fechado=False):
    cu = bpy.data.curves.new(nome, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = raio
    cu.bevel_resolution = 0 if seg <= 6 else 1
    cu.use_fill_caps = not fechado
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for p, c in zip(sp.points, pts):
        p.co = (c[0], c[1], c[2], 1)
    sp.use_cyclic_u = fechado
    tmp = bpy.data.objects.new(nome, cu)
    sc.collection.objects.link(tmp)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg))
    bpy.data.objects.remove(tmp)
    bpy.data.curves.remove(cu)
    ob = bpy.data.objects.new(nome, me)
    sc.collection.objects.link(ob)
    me.materials.append(m)
    suavizar(ob)
    return ob


def cilindro(nome, r1, r2, compr, loc, m, eixo="Z", seg=14, bisel=0.0, rot=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r1, radius2=r2, depth=compr)
    if eixo == "X":
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, "Y"))
    elif eixo == "Y":
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, "X"))
    ob = novo(nome, bm, m, loc)
    if rot:
        ob.rotation_euler = rot
    if bisel:
        biselar(ob, bisel, 1)
    else:
        suavizar(ob)
    return ob


def bloco(nome, dim, loc, m, bisel=.018, seg=1, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co.x *= dim[0]; v.co.y *= dim[1]; v.co.z *= dim[2]
    ob = novo(nome, bm, m, loc)
    ob.rotation_euler = rot
    if bisel > 0:
        biselar(ob, bisel, seg)
    else:
        suavizar(ob)
    return ob


def esfera(nome, r, loc, m, escala=(1, 1, 1), u=12, v=8):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=r)
    for vt in bm.verts:
        vt.co.x *= escala[0]; vt.co.y *= escala[1]; vt.co.z *= escala[2]
    ob = novo(nome, bm, m, loc)
    suavizar(ob)
    return ob


def revolucao(nome, perfil, m, seg=20, eixo="X", fechado=False):
    bm = bmesh.new()
    th = np.linspace(0, 2 * math.pi, seg, endpoint=False)
    aneis = []
    for ax, r in perfil:
        r = max(1e-4, r)
        if eixo == "X":
            aneis.append([(ax, math.cos(a) * r, math.sin(a) * r) for a in th])
        else:
            aneis.append([(math.cos(a) * r, math.sin(a) * r, ax) for a in th])
    verts = grelha_fechada(bm, aneis)
    if fechado:
        for c in range(seg):
            cn = (c + 1) % seg
            bm.faces.new((verts[-1][c], verts[-1][cn], verts[0][cn], verts[0][c]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = novo(nome, bm, m)
    suavizar(ob)
    return ob


# ---------------------------------------------------------------- 1. RODAS REALISTAS (PNEU NORMAL + DISCO ESTRELA CONTÍNUO + FREIO)
def roda(nome, R, larg, lado, pinça=True):
    """Pneu largo com mapa normal de ranhuras + aro esportivo contínuo de 5 raios + cubo/freio."""
    partes = []
    hw = larg * .5
    rb = R * .57
    perf_pneu = [
        (-hw * .82, rb), (-hw * .97, rb + (R - rb) * .42), (-hw, R * .88),
        (-hw * .90, R * .98), (-hw * .32, R), (-hw * .25, R * .97),
        (-hw * .18, R), (hw * .18, R), (hw * .25, R * .97),
        (hw * .32, R), (hw * .90, R * .98), (hw, R * .88),
        (hw * .97, rb + (R - rb) * .42), (hw * .82, rb),
    ]
    seg = 24
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    th = np.linspace(0, 2 * math.pi, seg, endpoint=False)
    verts = [[bm.verts.new((ax, math.cos(a) * r, math.sin(a) * r)) for a in th] for ax, r in perf_pneu]
    vs = [ax for ax, _ in perf_pneu]
    vmin, vmax = min(vs), max(vs)
    for r_i in range(len(perf_pneu) - 1):
        v0 = (perf_pneu[r_i][0] - vmin) / (vmax - vmin)
        v1 = (perf_pneu[r_i + 1][0] - vmin) / (vmax - vmin)
        for c_i in range(seg):
            cn = (c_i + 1) % seg
            u0, u1 = c_i / seg, (c_i + 1) / seg
            f = bm.faces.new((verts[r_i][c_i], verts[r_i][cn], verts[r_i + 1][cn], verts[r_i + 1][c_i]))
            for loop, uv in zip(f.loops, ((u0, v0), (u1, v0), (u1, v1), (u0, v1))):
                loop[uv_layer].uv = uv
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    pneu = novo(nome + "_pneu", bm, PNE)
    suavizar(pneu)
    partes.append(pneu)

    # Aro externo dourado + tambor interno escuro profundo
    r_aro = R * .60
    x_out = lado * (hw * .88)
    x_mid = lado * (hw * .46)
    x_in = -lado * (hw * .74)
    perf_aro = [
        (x_out, r_aro * .84), (x_out + lado * .014, r_aro * .94),
        (x_out - lado * .016, r_aro * 1.015), (x_mid, r_aro * .97), (x_mid, r_aro * .83),
    ]
    partes.append(revolucao(nome + "_aro", perf_aro, OURO, seg=22, eixo="X", fechado=True))
    perf_tambor = [
        (x_mid, r_aro * .85), (x_in, r_aro * .95), (x_in, r_aro * .28),
        (x_mid - lado * .20, r_aro * .28), (x_mid - lado * .12, r_aro * .83),
    ]
    partes.append(revolucao(nome + "_tambor", perf_tambor, MOT, seg=16, eixo="X", fechado=True))

    # Disco de freio ventilado atrás dos raios
    partes.append(cilindro(nome + "_freio", r_aro * .72, r_aro * .72, .022, (lado * hw * .18, 0, 0), DISCO, "X", 18))

    # 5 raios largos e curvos (unidos em estrela limpa, mais largos na base e côncavos)
    for i in range(5):
        a = i * 2 * math.pi / 5
        ca, sa = math.cos(a), math.sin(a)
        bm_r = bmesh.new()
        bmesh.ops.create_cube(bm_r, size=1)
        w0, w1 = r_aro * .30, r_aro * .21
        for v in bm_r.verts:
            t_along = v.co.y + .5
            ww = w0 + (w1 - w0) * t_along
            v.co.x *= .050 - .012 * t_along
            v.co.y = t_along * (r_aro * .68)
            v.co.z *= ww
        ob_r = novo(f"{nome}_r{i}", bm_r, OURO)
        ob_r.location = (lado * hw * .56, ca * r_aro * .18, sa * r_aro * .18)
        ob_r.rotation_euler = (a, -lado * .26, 0)
        biselar(ob_r, .008, 1)
        partes.append(ob_r)

    # Cubo cromado central + porca vermelha + 5 porcas sextavadas
    partes.append(cilindro(nome + "_miolo", r_aro * .34, r_aro * .27, .075, (lado * hw * .62, 0, 0), CRO, "X", 14, bisel=.006))
    partes.append(cilindro(nome + "_porca", r_aro * .14, r_aro * .11, .048, (lado * (hw * .66 + .024), 0, 0), VERM, "X", 6))
    for i in range(5):
        a = (i + .5) * 2 * math.pi / 5
        partes.append(cilindro(f"{nome}_p{i}", r_aro * .038, r_aro * .038, .035,
                               (lado * (hw * .64 + .014), math.cos(a) * r_aro * .22, math.sin(a) * r_aro * .22), CRO, "X", 6))
    return juntar(partes, nome)


# ---------------------------------------------------------------- 2. CAPÔ CONTÍNUO EM RAMPA + PAINEL + EMBLEMA
def criar_capo():
    """Capô único contínuo com UV (pintura automotiva vermelho/filete azul/branco) + painel com velocímetro."""
    partes = []
    NV, NU = 12, 16

    def perfil_capo(v, u):
        sv = suave(v)
        y = -1.10 + .74 * v
        half_w = .25 + .18 * sv
        x = u * half_w
        z_base = .26 + .45 * (.16 * v + .84 * sv)
        arco = .052 * (1 - u * u) * (.40 + .60 * math.sin(v * math.pi))
        # Bordas dobram suavemente para baixo abraçando a carenagem
        borda = -.075 * (max(0.0, abs(u) - .74) / .26) ** 1.4
        z = z_base + arco + borda
        return x, y, z

    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    us = np.linspace(-1, 1, NU)
    vs = np.linspace(0, 1, NV)
    topo, fundo = [], []
    thick = .040
    for v in vs:
        rt, rb = [], []
        for u in us:
            x, y, z = perfil_capo(v, u)
            rt.append(bm.verts.new((x, y, z)))
            rb.append(bm.verts.new((x * .95, y + .01, z - thick)))
        topo.append(rt)
        fundo.append(rb)

    def quad_uv(vs_q, u0, u1, v0, v1, uv_const=None):
        f = bm.faces.new(vs_q)
        uvs = ((u0, v0), (u1, v0), (u1, v1), (u0, v1)) if uv_const is None else (uv_const,) * 4
        for loop, uv in zip(f.loops, uvs):
            loop[uv_layer].uv = uv

    for r in range(NV - 1):
        v0, v1 = vs[r], vs[r + 1]
        for c in range(NU - 1):
            u0, u1 = us[c] * .5 + .5, us[c + 1] * .5 + .5
            quad_uv((topo[r][c], topo[r][c + 1], topo[r + 1][c + 1], topo[r + 1][c]), u0, u1, v0, v1)
            quad_uv((fundo[r][c], fundo[r + 1][c], fundo[r + 1][c + 1], fundo[r][c + 1]), 0, 0, 0, 0, (.95, .98))
    for c in range(NU - 1):
        u0, u1 = us[c] * .5 + .5, us[c + 1] * .5 + .5
        quad_uv((topo[0][c], fundo[0][c], fundo[0][c + 1], topo[0][c + 1]), u0, u1, 0, 0)
        quad_uv((topo[-1][c + 1], fundo[-1][c + 1], fundo[-1][c], topo[-1][c]), u0, u1, .98, .98)
    for r in range(NV - 1):
        v0, v1 = vs[r], vs[r + 1]
        quad_uv((topo[r + 1][0], fundo[r + 1][0], fundo[r][0], topo[r][0]), 0, 0, v1, v0)
        quad_uv((topo[r][-1], fundo[r][-1], fundo[r + 1][-1], topo[r + 1][-1]), 1, 1, v0, v1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    capo = novo("capo_liso", bm, CAPO_MAT)
    suavizar(capo)
    partes.append(capo)

    # Carenagem interna escura sob o painel + mostrador do velocímetro para o piloto!
    partes.append(bloco("console_base", (.74, .10, .14), (0, -.37, .64), PLAST, .025, 1, rot=(.22, 0, 0)))
    for sg in (-1, 1):
        partes.append(tubo(f"suporte_painel_{sg}", [(sg * .27, -.42, .62), (sg * .27, -.56, .20)], .016, PLAST, seg=6))

    # Mostrador redondo iluminado (velocímetro) em frente ao piloto
    dial_aro = cilindro("dial_aro", .052, .056, .025, (.22, -.34, .69), CRO, "Y", 16, rot=(-.42, 0, 0))
    partes.append(dial_aro)
    bm_d = bmesh.new()
    bmesh.ops.create_circle(bm_d, cap_ends=True, radius=.046, segments=16)
    uv_d = bm_d.loops.layers.uv.new("UVMap")
    for f in bm_d.faces:
        for loop in f.loops:
            loop[uv_d].uv = (loop.vert.co.x / .092 + .5, loop.vert.co.y / .092 + .5)
    bmesh.ops.rotate(bm_d, verts=bm_d.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, "X"))
    dial_face = novo("dial_face", bm_d, DIAL, (.22, -.328, .695))
    dial_face.rotation_euler = (-.42, 0, 0)
    partes.append(dial_face)

    # Emblema rente à inclinação real do capô (disco esmaltado + aro cromado + estrela dourada)
    v_em = .44
    ex, ey, ez = perfil_capo(v_em, 0.0)
    _, y1, z1 = perfil_capo(v_em + .02, 0.0)
    _, y0, z0 = perfil_capo(v_em - .02, 0.0)
    incl_capo = math.atan2(z1 - z0, y1 - y0)
    emb = [
        cilindro("emb_disco", .135, .128, .016, (0, 0, .006), BRAN, "Z", 22),
        cilindro("emb_aro", .118, .118, .019, (0, 0, .007), VERM, "Z", 22),
        cilindro("emb_miolo", .105, .105, .022, (0, 0, .008), BRAN, "Z", 22),
    ]
    bm_st = bmesh.new()
    pts_st = []
    for i in range(10):
        ang = math.pi / 2 + i * math.pi / 5
        rr = .088 if i % 2 == 0 else .040
        pts_st.append(bm_st.verts.new((math.cos(ang) * rr, math.sin(ang) * rr, 0)))
    bm_st.faces.new(pts_st)
    st = novo("emb_estrela", bm_st, OURO, (0, 0, .020))
    sol = st.modifiers.new("esp", "SOLIDIFY")
    sol.thickness = .010
    emb.append(st)
    badge = juntar(emb, "emblema")
    badge.location = (ex, ey, ez + .004)
    badge.rotation_euler = (incl_capo, 0, 0)
    partes.append(badge)
    return partes


# ---------------------------------------------------------------- 3. PARA-CHOQUE ENVOLVENTE + FARÓIS
def criar_parachoque():
    """Para-choque em ferradura integrado ao capô: branco em cima, azul embaixo, grade e faróis embutidos."""
    partes = []
    N = 22
    ts = np.linspace(-math.pi * .52, math.pi * .52, N)

    def arco_xy(t):
        st, ct = math.sin(t), math.cos(t)
        x = .40 * np.sign(st) * (abs(st) ** .86)
        y = -.76 - .39 * (max(0.0, ct) ** .86)
        return x, y

    def varrer_banda(nome, perf, m):
        bm = bmesh.new()
        aneis = []
        pts = [arco_xy(t) for t in ts]
        for i, (px, py) in enumerate(pts):
            p_ant = pts[max(0, i - 1)]
            p_dep = pts[min(N - 1, i + 1)]
            tx, ty = p_dep[0] - p_ant[0], p_dep[1] - p_ant[1]
            L = math.hypot(tx, ty) or 1.0
            nx, ny = ty / L, -tx / L
            aneis.append([(px + nx * dr, py + ny * dr, zz) for dr, zz in perf])
        verts = grelha_fechada(bm, aneis)
        bm.faces.new(verts[0][::-1])
        bm.faces.new(verts[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        ob = novo(nome, bm, m)
        suavizar(ob)
        return ob

    perf_branco = [(-.06, .232), (.058, .232), (.064, .268), (.038, .310), (-.045, .310), (-.07, .268)]
    partes.append(varrer_banda("parachoque_branco", perf_branco, BRAN))

    perf_azul = [(-.065, .152), (.072, .152), (.076, .188), (.060, .232), (-.06, .232), (-.075, .188)]
    partes.append(varrer_banda("parachoque_azul", perf_azul, AZUL))

    # Grade frontal com aletas e rebites cromados
    partes.append(bloco("grade_frontal", (.28, .05, .055), (0, -1.14, .21), PLAST, .010, 1))
    for x in (-.17, .17):
        partes.append(cilindro(f"rebite_{x}", .015, .015, .025, (x, -1.16, .268), CRO, "Y", 10))

    # Faróis estilo MK8D: cápsula embutida branca/escura com aro cromado e lente convexa
    for sg in (-1, 1):
        hx, hy, hz = sg * .27, -.98, .348
        partes.append(cilindro(f"farol_corpo_{sg}", .050, .062, .11, (hx, hy, hz), PLAST, "Y", 16, bisel=.007, rot=(0, 0, sg * .14)))
        partes.append(cilindro(f"farol_aro_{sg}", .063, .063, .020, (hx - sg * .006, hy - .046, hz), CRO, "Y", 16, rot=(0, 0, sg * .14)))
        partes.append(esfera(f"farol_lente_{sg}", .053, (hx - sg * .008, hy - .052, hz), FAR, (1, .45, 1)))
    return partes


# ---------------------------------------------------------------- 4. PODS LATERAIS AERODINÂMICOS
def criar_pods():
    """Pods laterais chanfrados e afilados para a frente (estilo MK8: tampa vermelha + faixa branca + saia azul)."""
    partes = []
    for sg in (-1, 1):
        # 5 estações de Y do bico frontal inclinado até perto do pneu traseiro
        est = [
            (-.35, .64, .18, .35),
            (-.28, .92, .17, .40),
            (.02, 1.00, .17, .42),
            (.22, 1.00, .17, .42),
            (.29, .86, .18, .40),
        ]
        cx0 = sg * .545
        bm = bmesh.new()
        verts = []
        for yy, es, z0, z1 in est:
            # Perfil chanfrado mais largo na base e levemente inclinado para dentro no topo
            w_in = .105 * es
            w_out = .125 * es
            zm = (z0 + z1) * .5
            anel = [
                (cx0 - sg * w_in * .7, yy, z0),
                (cx0 + sg * w_out * .85, yy, z0),
                (cx0 + sg * w_out, yy, min(.255, z0 + .05)),
                (cx0 + sg * w_out, yy, .255),
                (cx0 + sg * w_out * .97, yy, .338),
                (cx0 + sg * w_out * .88, yy, z1 - .035),
                (cx0 + sg * w_out * .65, yy, z1),
                (cx0 - sg * w_in * .65, yy, z1),
                (cx0 - sg * w_in, yy, z1 - .035),
                (cx0 - sg * w_in, yy, .255),
                (cx0 - sg * w_in, yy, z0 + .035),
            ]
            verts.append([bm.verts.new(p) for p in anel])

        R, N = len(verts), len(verts[0])
        for r in range(R - 1):
            for c in range(N):
                cn = (c + 1) % N
                f = bm.faces.new((verts[r][c], verts[r][cn], verts[r + 1][cn], verts[r + 1][c]))
                zm = sum(v.co.z for v in f.verts) / 4.0
                f.material_index = 2 if zm > .338 else (1 if zm > .255 else 0)
        f_fr = bm.faces.new(verts[0][::-1]); f_fr.material_index = 3
        f_tr = bm.faces.new(verts[-1]); f_tr.material_index = 2
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        pod = novo(f"pod_{sg}", bm, [AZUL, BRAN, VERM, PLAST])
        suavizar(pod)
        partes.append(pod)
        # Friso cromado e parafusos nos pods
        for py in (-.20, .18):
            partes.append(cilindro(f"pod_par_{sg}_{py}", .010, .010, .015, (cx0 + sg * .12, py, .395), CRO, "X", 8))
    return partes


# ---------------------------------------------------------------- 5. CHASSI TUBULAR + SUSPENSÃO + PINÇAS
def mola_helicoidal(nome, p0, p1, raio_mola, raio_fio, voltas, m):
    v0, v1 = Vector(p0), Vector(p1)
    d = v1 - v0
    comp = d.length
    eixo = d.normalized()
    ref = Vector((0, 1, 0)) if abs(eixo.y) < .9 else Vector((1, 0, 0))
    t1 = eixo.cross(ref).normalized()
    t2 = eixo.cross(t1).normalized()
    pts = []
    N = voltas * 7
    for i in range(N + 1):
        t = i / N
        a = t * voltas * 2 * math.pi
        p = v0 + eixo * (t * comp) + (t1 * math.cos(a) + t2 * math.sin(a)) * raio_mola
        pts.append((p.x, p.y, p.z))
    return tubo(nome, pts, raio_fio, m, seg=5)


def criar_chassi_e_suspensao():
    partes = []
    partes.append(bloco("assoalho", (.90, 1.46, .055), (0, .02, .165), CHAO, .018, 1))
    for px in (.14, .27):
        partes.append(bloco(f"pedal_{px}", (.065, .025, .10), (px, -.56, .25), ALU, .005, 1, rot=(.45, 0, 0)))

    for sg in (-1, 1):
        partes.append(tubo(f"trilho_{sg}", [
            (sg * .34, -.92, .21), (sg * .45, -.62, .21),
            (sg * .45, .34, .21), (sg * .38, .66, .25),
        ], .024, VERM, seg=8))

    partes.append(tubo("parachoque_tras", [
        (-.44, .68, .25), (-.40, .95, .26), (-.22, .99, .26),
        (.22, .99, .26), (.40, .95, .26), (.44, .68, .25),
    ], .023, VERM, seg=8))

    partes.append(cilindro("eixo_f", .026, .026, 1.24, (0, -.75, .255), ALU, "X", 12))
    partes.append(cilindro("eixo_t", .034, .034, 1.42, (0, .75, .365), ALU, "X", 12))
    # Coroa e pinhão no eixo traseiro
    partes.append(cilindro("coroa_t", .12, .12, .030, (-.18, .75, .365), ALU, "X", 16))

    for sg in (-1, 1):
        # Bandejas A superiores e inferiores + barra de direção
        partes.append(tubo(f"braco_sup_{sg}", [(sg * .29, -.66, .34), (sg * .55, -.75, .30), (sg * .29, -.84, .34)], .016, CRO, seg=6))
        partes.append(tubo(f"braco_inf_{sg}", [(sg * .29, -.66, .22), (sg * .55, -.75, .22), (sg * .29, -.84, .22)], .016, CRO, seg=6))
        partes.append(tubo(f"barra_dir_{sg}", [(sg * .22, -.64, .26), (sg * .54, -.67, .26)], .011, ALU, seg=6))
        # Amortecedor + mola azul + colarinhos prata
        p_baixo = (sg * .48, -.75, .26)
        p_alto = (sg * .31, -.73, .51)
        partes.append(tubo(f"pistao_{sg}", [p_baixo, p_alto], .014, CRO, seg=6))
        partes.append(mola_helicoidal(f"mola_{sg}", (sg * .45, -.745, .30), (sg * .33, -.733, .48), .035, .010, 4, AZUL))
    return partes


# ---------------------------------------------------------------- 6. BANCO CONCHA DUPLO COM COSTURAS
def criar_banco():
    partes = []
    NU, NV = 16, 12
    us = np.linspace(-1, 1, NU)
    esp = [
        (0.00, -.26, .24, .44, .03),
        (0.15, -.14, .21, .45, .05),
        (0.32, .05, .21, .45, .07),
        (0.46, .18, .25, .44, .11),
        (0.62, .25, .38, .43, .12),
        (0.80, .30, .54, .42, .09),
        (0.94, .34, .69, .39, .05),
        (1.00, .37, .76, .35, .02),
    ]
    ts_e = np.array([p[0] for p in esp])
    vs = np.linspace(0, 1, NV)
    ys = np.interp(vs, ts_e, [p[1] for p in esp])
    zs = np.interp(vs, ts_e, [p[2] for p in esp])
    ws = np.interp(vs, ts_e, [p[3] for p in esp])
    bs = np.interp(vs, ts_e, [p[4] for p in esp])

    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    frente, costas = [], []
    thick = .065
    for v, cy, cz, hw, borda in zip(vs, ys, zs, ws, bs):
        dy_n, dz_n = (.0, -1.0) if v < .42 else (.96, -.26)
        rf, rc = [], []
        for u in us:
            x = u * hw
            aba = borda * (abs(u) ** 2.6) + .024 * math.exp(-(u * 4.5) ** 2) * (1 - .5 * v)
            curva_y = -aba * (.65 if v >= .42 else 0.0)
            curva_z = aba * (1.0 if v < .42 else .35)
            rf.append(bm.verts.new((x, cy + curva_y, cz + curva_z)))
            rc.append(bm.verts.new((x * .97, cy + curva_y + dy_n * thick, cz + curva_z + dz_n * thick)))
        frente.append(rf)
        costas.append(rc)

    def quad_uv(vs_q, u0, u1, v0, v1):
        f = bm.faces.new(vs_q)
        for loop, uv in zip(f.loops, ((u0, v0), (u1, v0), (u1, v1), (u0, v1))):
            loop[uv_layer].uv = uv

    for r in range(NV - 1):
        v0, v1 = vs[r], vs[r + 1]
        for c in range(NU - 1):
            u0, u1 = us[c] * .5 + .5, us[c + 1] * .5 + .5
            quad_uv((frente[r][c], frente[r][c + 1], frente[r + 1][c + 1], frente[r + 1][c]), u0, u1, v0, v1)
            quad_uv((costas[r][c], costas[r + 1][c], costas[r + 1][c + 1], costas[r][c + 1]), u0, u1, v0, v1)
    for c in range(NU - 1):
        quad_uv((frente[0][c], costas[0][c], costas[0][c + 1], frente[0][c + 1]), 0, 1, 0, 0)
        quad_uv((frente[-1][c + 1], costas[-1][c + 1], costas[-1][c], frente[-1][c]), 1, 0, 1, 1)
    for r in range(NV - 1):
        quad_uv((frente[r + 1][0], costas[r + 1][0], costas[r][0], frente[r][0]), 0, 0, 1, 0)
        quad_uv((frente[r][-1], costas[r][-1], costas[r + 1][-1], frente[r + 1][-1]), 1, 1, 0, 1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    concha = novo("banco_concha", bm, BAN)
    suavizar(concha)
    partes.append(concha)

    # 4 ilhós metálicos dourados no encosto
    for bx in (-.28, -.13, .13, .28):
        partes.append(cilindro(f"botao_{bx}", .022, .022, .018, (bx, .25, .53), OURO, "Y", 10, rot=(-.26, 0, 0)))
        partes.append(cilindro(f"botao_f_{bx}", .011, .011, .022, (bx, .25, .53), PLAST, "Y", 8, rot=(-.26, 0, 0)))
    return partes


# ---------------------------------------------------------------- 7. MOTOR DETALHADO + ESCAPES MEGAFONE
def criar_motor_e_escapes():
    partes = []
    partes.append(bloco("bloco_motor", (.62, .46, .36), (0, .61, .41), MOT, .035, 1))
    partes.append(bloco("tampa_motor", (.46, .34, .065), (0, .59, .62), ALU, .018, 1))
    # Pilha densa de 7 aletas metálicas finas no bloco
    for i in range(7):
        z_f = .31 + i * .038
        partes.append(bloco(f"aleta_{i}", (.50, .035, .012), (0, .855, z_f), ALU, 0.0, 1))
    # Cabeçotes em V com tampa vermelha anodizada (como motor preparado de kart!)
    for sg in (-1, 1):
        partes.append(bloco(f"cabecote_{sg}", (.17, .23, .13), (sg * .20, .56, .65), MOT, .018, 1, rot=(0, sg * .32, 0)))
        partes.append(bloco(f"tampa_v_{sg}", (.14, .19, .040), (sg * .215, .56, .725), VERM, .010, 1, rot=(0, sg * .32, 0)))
        partes.append(tubo(f"cabo_vela_{sg}", [(sg * .08, .50, .70), (sg * .16, .48, .77), (sg * .21, .56, .75)], .010, VERM, seg=5))
    # Filtro de ar cônico esportivo inclinado para cima/frente
    partes.append(cilindro("filtro_base", .10, .135, .09, (0, .53, .71), MOT, "Z", 16))
    partes.append(cilindro("filtro_topo", .136, .095, .032, (0, .53, .765), CRO, "Z", 16))

    # Lanternas rubi arredondadas com aro cromado
    for sg in (-1, 1):
        partes.append(bloco(f"lanterna_aro_{sg}", (.15, .055, .068), (sg * .21, .85, .43), CRO, .012, 1))
        partes.append(bloco(f"lanterna_{sg}", (.12, .045, .044), (sg * .21, .865, .43), LAN, .006, 1))

    bocas = {}
    for sg, sufixo in ((1, "E"), (-1, "D")):
        p_sai = Vector((sg * .22, .56, .48))
        p_cot = Vector((sg * .30, .74, .54))
        dir_e = Vector((sg * .12, .77, .63)).normalized()
        partes.append(tubo(f"coletor_{sufixo}", [tuple(p_sai), (sg * .28, .66, .50), tuple(p_cot)], .048, CRO, seg=10))

        perf_es = [
            (0.0, .064), (.06, .074), (.08, .082), (.22, .100), (.24, .105), (.26, .102),
            (.38, .126), (.43, .134), (.45, .130), (.45, .102), (.22, .050),
        ]
        cano = revolucao(f"escape_{sufixo}", perf_es, ESC, seg=22, eixo="Z", fechado=True)
        rot_q = Vector((0, 0, 1)).rotation_difference(dir_e)
        cano.rotation_mode = "QUATERNION"
        cano.rotation_quaternion = rot_q
        cano.location = p_cot
        partes.append(cano)

        anel = revolucao(f"anel_escape_{sufixo}", [(.42, .130), (.445, .139), (.495, .142), (.505, .126), (.495, .108), (.435, .102)], OURO, seg=22, eixo="Z", fechado=True)
        anel.rotation_mode = "QUATERNION"
        anel.rotation_quaternion = rot_q
        anel.location = p_cot
        partes.append(anel)

        col = revolucao(f"colar_escape_{sufixo}", [(-.01, .062), (.07, .082), (.085, .076), (.01, .056)], CRO, seg=16, eixo="Z", fechado=True)
        col.rotation_mode = "QUATERNION"
        col.rotation_quaternion = rot_q
        col.location = p_cot
        partes.append(col)

        # Miolo interno detalhado (fundo preto + tubo interno metálico)
        boca_in = cilindro(f"furo_escape_{sufixo}", .098, .098, .04, p_cot + dir_e * .45, BRE, "Z", 16)
        boca_in.rotation_mode = "QUATERNION"
        boca_in.rotation_quaternion = rot_q
        partes.append(boca_in)
        miolo_m = cilindro(f"miolo_escape_{sufixo}", .048, .042, .09, p_cot + dir_e * .43, MOT, "Z", 12)
        miolo_m.rotation_mode = "QUATERNION"
        miolo_m.rotation_quaternion = rot_q
        partes.append(miolo_m)

        bocas[sufixo] = (p_cot + dir_e * .50, dir_e)
    return partes, bocas


# ---------------------------------------------------------------- MONTAGEM
C = []
C.extend(criar_parachoque())
C.extend(criar_capo())
C.extend(criar_pods())
C.extend(criar_chassi_e_suspensao())
C.extend(criar_banco())
pm, bocas = criar_motor_e_escapes()
C.extend(pm)

C.append(tubo("alca_copiloto", [(-.35, -.38, .69), (-.33, -.32, .76), (-.11, -.32, .76), (-.09, -.38, .69)], .017, CRO, seg=8))
C.append(cilindro("base_turbo", .040, .046, .028, (-.22, -.36, .70), MOT, "Z", 12))
C.append(cilindro("botao_turbo", .028, .026, .022, (-.22, -.36, .72), VERM, "Z", 12))
C.append(tubo("coluna_volante", [(.22, -.41, .66), (.22, -.36, .74)], .026, CRO, seg=8))

carroceria = juntar(C, "carroceria")

# ---------------------------------------------------------------- VOLANTE
vb = vazio("volante_base", (.22, -.35, .75), rot=(.72, 0, 0))
aro_pts = [(math.cos(a) * .135, 0, math.sin(a) * .135) for a in [i * 2 * math.pi / 20 for i in range(20)]]
vp = [
    tubo("aro_volante", aro_pts, .022, PLAST, seg=8, fechado=True),
    bloco("marca_volante", (.028, .045, .045), (0, 0, .135), OURO, .008, 1),
    cilindro("miolo_volante", .040, .034, .042, (0, -.005, 0), VERM, "Y", 12),
    bloco("raio_horiz", (.24, .016, .024), (0, 0, 0), ALU, .004, 1),
    bloco("raio_baixo", (.026, .016, .125), (0, 0, -.062), ALU, .004, 1),
]
volante = juntar(vp, "volante")
volante.parent = vb

# ---------------------------------------------------------------- 4 RODAS + PINÇAS NOS PIVÔS DIANTEIROS
rt_r, rt_l = .365, .35
rf_r, rf_l = .255, .22
for lado, sufixo in ((1, "E"), (-1, "D")):
    r = roda(f"roda_T{sufixo}", rt_r, rt_l, lado)
    r.location = (lado * .74, .75, rt_r)
    pivo = vazio(f"pivo_F{sufixo}", (lado * .65, -.75, rf_r))
    # Manga de eixo alumínio + pinça de freio vermelha que giram com o pivô!
    manga = bloco(f"manga_{sufixo}", (.045, .075, .13), (-lado * .08, 0, 0), ALU, .008, 1)
    pinca = bloco(f"pinca_{sufixo}", (.032, .058, .075), (-lado * .06, -.05, .05), VERM, .006, 1)
    kp = juntar([manga, pinca], f"conjunto_pivo_{sufixo}")
    kp.parent = pivo
    r2 = roda(f"roda_F{sufixo}", rf_r, rf_l, lado)
    r2.parent = pivo
    r2.location = (0, 0, 0)

# ---------------------------------------------------------------- ÂNCORAS E CHAMAS
vazio("ancora_piloto", (.22, -.02, .275))
vazio("ancora_copiloto", (-.22, -.02, .275))
for sufixo, (pos_boca, dir_e) in bocas.items():
    y_ax = dir_e.normalized()
    x_ax = y_ax.cross(Vector((0, 0, 1))).normalized()
    z_ax = x_ax.cross(y_ax).normalized()
    m3 = Matrix((x_ax, y_ax, z_ax)).transposed()
    vazio(f"chama_{sufixo}", tuple(pos_boca), rot=m3.to_euler())


def tris():
    dg = bpy.context.evaluated_depsgraph_get()
    n = 0
    for o in sc.objects:
        if o.type == "MESH":
            me = o.evaluated_get(dg).to_mesh()
            me.calc_loop_triangles()
            n += len(me.loop_triangles)
            o.evaluated_get(dg).to_mesh_clear()
    return n


print("KART triangulos", tris())
bpy.ops.export_scene.gltf(
    filepath=SAIDA, export_format="GLB", export_apply=True, export_yup=True,
    export_cameras=False, export_lights=False, export_image_format="AUTO",
)
print("KART exportado", SAIDA)

# ---------------------------------------------------------------- PRÉVIAS
if PREVIA:
    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x, sc.render.resolution_y = 960, 640
    sc.view_settings.view_transform = "AgX"
    w = bpy.data.worlds.new("ceu")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (.55, .78, .92, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 1.25
    sc.world = w
    chao = bpy.data.objects.new("chao", bpy.data.meshes.new("chao"))
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=10)
    bm.to_mesh(chao.data)
    bm.free()
    chao.data.materials.append(mat("asfalto", 0x3D434F, .85))
    sc.collection.objects.link(chao)
    luz = bpy.data.objects.new("sol", bpy.data.lights.new("sol", "SUN"))
    luz.data.energy = 4.2
    luz.rotation_euler = (math.radians(45), 0, math.radians(-38))
    sc.collection.objects.link(luz)
    alvo = vazio("alvo", (0, -.05, .48))
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.lens = 48
    sc.collection.objects.link(cam)
    sc.camera = cam
    t = cam.constraints.new("TRACK_TO")
    t.target, t.track_axis, t.up_axis = alvo, "TRACK_NEGATIVE_Z", "UP_Y"
    for nome, pos in (("frente", (-2.5, -3.0, 1.38)), ("tras", (2.3, 3.1, 1.48)), ("lado", (4.1, -.05, .70)), ("cima", (.01, -.8, 4.6))):
        cam.location = pos
        sc.render.filepath = f"{PREVIA}_{nome}.png"
        bpy.ops.render.render(write_still=True)
    print("KART previas", PREVIA)
