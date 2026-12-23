"""Barco 1 (Veículo 2): veleiro/lancha de dupla para o Mar de Âmbar (inspirado em It Takes Two +
Zelda: Breath of the Wild). Dois postos bem visíveis: piloto no timão atrás à esquerda (+X),
copiloto à frente à direita (-X) com vela orientável e canhão d'água na proa.
Linha d'água em z = 0. 1 unidade = 1 metro. Frente no Blender = -Y (glTF -> +Z).
Uso: blender -b --factory-startup --python-exit-code 1 --python jogos/navegador/ferramentas/veiculos/barco.py -- saida.glb [prefixo_previas]
Nós: casco, timao_base, timao, leme, helice, retranca, flamula, canhao_base, canhao_cano,
ancora_piloto, ancora_copiloto."""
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
    H, W, _ = arr.shape
    img = bpy.data.images.new(nome, width=W, height=H, alpha=False)
    img.colorspace_settings.name = colorspace
    img.pixels.foreach_set(np.clip(arr, 0.0, 1.0).astype(np.float32).ravel())
    img.pack()
    return img


def normal_de_altura(h, forca=2.0):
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
def texturas_madeira():
    """Tábuas de madeira teca envernizada com calafeto escuro e veios naturais."""
    W, H = 256, 256
    u = np.broadcast_to(np.linspace(0, 1, W, endpoint=False)[None, :], (H, W))
    v = np.broadcast_to(np.linspace(0, 1, H)[:, None], (H, W))
    n_tabuas = 8.0
    faixa = (u * n_tabuas) % 1.0
    id_tabua = np.floor(u * n_tabuas)
    # Veio longitudinal ondulado por tábua
    veio = np.sin((u * 46.0 + id_tabua * 1.7 + .35 * np.sin(v * math.pi * 4.0 + id_tabua))) * .5 + .5
    fresta = np.clip(np.minimum(faixa, 1.0 - faixa) / .045, 0.0, 1.0)
    junta_v = ((v * 2.0 + id_tabua * .37) % 1.0)
    fresta *= np.clip(np.minimum(junta_v, 1.0 - junta_v) / .018, 0.25, 1.0)

    altura = .25 * veio + .75 * fresta
    tom = (.76 + .24 * veio) * (.32 + .68 * fresta) * (.90 + .10 * np.sin(id_tabua * 2.3))
    base = np.array(linear(0xB87338), dtype=np.float32)
    lin = base[None, None, :] * tom[..., None]
    srgb = np.where(lin <= .0031308, lin * 12.92, 1.055 * (np.maximum(lin, 1e-6) ** (1 / 2.4)) - .055)
    alb = np.empty((H, W, 4), dtype=np.float32)
    alb[..., :3] = srgb
    alb[..., 3] = 1.0

    rug = np.empty((H, W, 4), dtype=np.float32)
    rv = .42 + .35 * (1.0 - fresta) + .10 * (1.0 - veio)
    rug[..., 0] = rug[..., 1] = rug[..., 2] = rv
    rug[..., 3] = 1.0

    return (
        img_de_array("mad_alb", alb, "sRGB"),
        img_de_array("mad_nrm", normal_de_altura(altura, 2.2), "Non-Color"),
        img_de_array("mad_rug", rug, "Non-Color"),
    )


def texturas_vela():
    """Tecido de vela em lona creme com faixas turquesa/dourado e estrela-sol do Mar de Âmbar."""
    W, H = 512, 512
    u = np.broadcast_to(np.linspace(0, 1, W)[None, :], (H, W))
    v = np.broadcast_to(np.linspace(0, 1, H)[:, None], (H, W))
    trama = .5 * np.sin(u * 240.0) + .5 * np.sin(v * 240.0)
    painel = np.exp(-((np.abs(v - .25) * 4.0) % 1.0 - .5) ** 2 * 180.0) * .12

    creme = np.array(linear(0xFAF1DB), dtype=np.float32)
    turq = np.array(linear(0x188C84), dtype=np.float32)
    ouro = np.array(linear(0xF2B824), dtype=np.float32)
    coral = np.array(linear(0xE04632), dtype=np.float32)

    lin = np.broadcast_to(creme[None, None, :], (H, W, 3)).copy()
    # Duas faixas de corrida perto da base da vela
    f_turq = (v > .12) & (v < .20)
    f_ouro = (v > .215) & (v < .25)
    lin[f_turq] = turq
    lin[f_ouro] = ouro

    # Sol/estrela no meio da vela (em torno de u=0.36, v=0.45)
    dx, dy = u - .36, v - .45
    r = np.hypot(dx, dy)
    ang = np.arctan2(dy, dx)
    r_est = .068 + .038 * np.cos(ang * 5.0 - math.pi / 2.0)
    no_disco = (r < .135) & (r > .118)
    na_estrela = r < r_est
    lin[no_disco] = turq
    lin[na_estrela] = coral

    lin *= (.94 + .04 * trama[..., None] - .06 * (v > .92)[..., None])
    srgb = np.where(lin <= .0031308, lin * 12.92, 1.055 * (np.maximum(lin, 1e-6) ** (1 / 2.4)) - .055)
    alb = np.empty((H, W, 4), dtype=np.float32)
    alb[..., :3] = srgb
    alb[..., 3] = 1.0

    nrm = normal_de_altura(trama * .18 + painel, 1.5)
    return img_de_array("vela_alb", alb, "sRGB"), img_de_array("vela_nrm", nrm, "Non-Color")


def texturas_banco():
    W, H = 256, 256
    u = np.broadcast_to(np.linspace(0, 1, W, endpoint=False)[None, :], (H, W))
    v = np.broadcast_to(np.linspace(0, 1, H)[:, None], (H, W))
    rng = np.random.default_rng(71); grao = rng.normal(0, .05, (H, W))
    faixas = np.abs(np.sin(v * math.pi * 6.0)) ** .45
    cost = 1.0 - .55 * np.exp(-(((u - .5) % .25 - .125) / .008) ** 2)
    altura = grao + .35 * faixas * cost
    alb = np.zeros((H, W, 4), dtype=np.float32)
    base = np.array(linear(0x4E2B17), dtype=np.float32)
    alb[..., :3] = base[None, None, :] * (.84 + .22 * faixas)[..., None]
    ponto = (np.abs(np.sin(v * math.pi * 6.0)) < .06) & (np.sin(u * math.pi * 48.0) > 0)
    alb[ponto, :3] = [.82, .62, .24]
    alb[..., 3] = 1.0
    rug = np.zeros((H, W, 4), dtype=np.float32); rv = .62 + .18 * (1 - faixas) + grao * .2
    rug[..., 0] = rug[..., 1] = rug[..., 2] = rv; rug[..., 3] = 1.0
    return img_de_array("b_ban_a", alb, "sRGB"), img_de_array("b_ban_n", normal_de_altura(altura, 1.8), "Non-Color"), img_de_array("b_ban_r", rug, "Non-Color")


def textura_bussola():
    W, H = 256, 256
    x = np.broadcast_to(np.linspace(-1, 1, W)[None, :], (H, W))
    y = np.broadcast_to(np.linspace(-1, 1, H)[:, None], (H, W))
    r = np.hypot(x, y); ang = np.arctan2(y, x)
    alb = np.full((H, W, 4), [.05, .07, .09, 1.0], dtype=np.float32)
    alb[(r < .82) & (r > .14), :3] = [.96, .92, .78]
    for k in range(8):
        a = k * math.pi / 4.0
        da = np.abs(np.arctan2(np.sin(ang - a), np.cos(ang - a)))
        alb[(r < .76) & (r > .30) & (da < .05), :3] = [.12, .25, .36]
    agulha_n = (r < .68) & (np.abs(np.arctan2(np.sin(ang - math.pi / 2), np.cos(ang - math.pi / 2))) < .08)
    alb[agulha_n, :3] = [.88, .16, .12]
    return img_de_array("b_dial_a", alb, "sRGB")


IMG_MAD_A, IMG_MAD_N, IMG_MAD_R = texturas_madeira()
IMG_VELA_A, IMG_VELA_N = texturas_vela()
IMG_BAN_A, IMG_BAN_N, IMG_BAN_R = texturas_banco()
IMG_BUS = textura_bussola()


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
        b.inputs["Coat Roughness"].default_value = .07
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


MAD = mat("madeira_nautica", 0xB87338, .45, 0.0, coat=.25, alb=IMG_MAD_A, nrm=IMG_MAD_N, rug_img=IMG_MAD_R, uv_scale=2.0)
MAD_ESC = mat("madeira_escura", 0x6E4221, .50, 0.0, coat=.20)
FUNDO = mat("casco_fundo", 0x155770, .26, .05, coat=.65)
FAIXA = mat("casco_faixa", 0xF5EFE0, .28, 0.0, coat=.55)
CORAL = mat("amurada_coral", 0xE23A2B, .24, .05, coat=.70)
TURQ = mat("turquesa_nautico", 0x1B948B, .26, .08, coat=.65)
VELA_M = mat("lona_vela", 0xFAF1DB, .78, alb=IMG_VELA_A, nrm=IMG_VELA_N)
LATAO = mat("latao_polido", 0xE3B138, .20, .92)
CRO = mat("cromo", 0xDDE4EC, .14, .95)
CORDA = mat("corda_sisal", 0xC8A874, .88)
COR_BAN = mat("couro_banco", 0x4E2B17, .60, alb=IMG_BAN_A, nrm=IMG_BAN_N, rug_img=IMG_BAN_R, uv_scale=3.0)
LAN = mat("lanterna_ambar", 0xFFF2B8, .12, 0.0, coat=.8, emite=0xFFD06A, forca=2.5)
OURO = mat("ouro_emblema", 0xF7C21A, .26, .25, coat=.5)
BUS = mat("bussola_most", 0xFFFFFF, .14, 0.0, coat=.8, alb=IMG_BUS, emite=0xFFF0C2, forca=.35)
AGUA_LUZ = mat("tanque_agua", 0x62EDFF, .10, 0.0, coat=.8, emite=0x2ACCF0, forca=2.6)


def estrela(nome, r_ext, esp, loc, m, rot=(0, 0, 0)):
    bm = bmesh.new()
    top = bm.verts.new((0, 0, esp * .6)); bot = bm.verts.new((0, 0, -esp * .4))
    anel = [bm.verts.new((math.cos(k * math.pi / 5 + math.pi / 2) * (r_ext if k % 2 == 0 else r_ext * .44),
                          math.sin(k * math.pi / 5 + math.pi / 2) * (r_ext if k % 2 == 0 else r_ext * .44), 0)) for k in range(10)]
    for k in range(10):
        kn = (k + 1) % 10; bm.faces.new((top, anel[k], anel[kn])); bm.faces.new((bot, anel[kn], anel[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = novo(nome, bm, m, loc); ob.rotation_euler = rot; return ob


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


def bloco(nome, dim, loc, m, bisel=.015, seg=1, rot=(0, 0, 0)):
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


def revolucao(nome, perfil, m, seg=20, eixo="Z", fechado=False):
    bm = bmesh.new()
    th = np.linspace(0, 2 * math.pi, seg, endpoint=False)
    aneis = []
    for ax, r in perfil:
        r = max(1e-4, r)
        if eixo == "X":
            aneis.append([(ax, math.cos(a) * r, math.sin(a) * r) for a in th])
        elif eixo == "Y":
            aneis.append([(math.cos(a) * r, ax, math.sin(a) * r) for a in th])
        else:
            aneis.append([(math.cos(a) * r, math.sin(a) * r, ax) for a in th])
    R, N = len(aneis), len(aneis[0])
    verts = [[bm.verts.new(p) for p in anel] for anel in aneis]
    for r in range(R - 1):
        for c in range(N):
            cn = (c + 1) % N
            bm.faces.new((verts[r][c], verts[r][cn], verts[r + 1][cn], verts[r + 1][c]))
    if fechado:
        for c in range(seg):
            cn = (c + 1) % seg
            bm.faces.new((verts[-1][c], verts[-1][cn], verts[0][cn], verts[0][c]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = novo(nome, bm, m)
    suavizar(ob)
    return ob


# ---------------------------------------------------------------- 1. CASCO ESCULPIDO + CONVÉS + AMURADA
def largura_casco(t):
    """Meia-largura do casco de t=0 (proa -Y) até t=1 (popa +Y)."""
    if t < .55:
        return .84 * (math.sin((t / .55) * math.pi / 2.0) ** .78)
    return .84 * (1.0 - .14 * ((t - .55) / .45) ** 1.4)


def y_casco(t):
    return -1.78 + 3.42 * t  # comprimento total ~3.42 m (-1.78 proa .. +1.64 popa)


def criar_casco_e_conves():
    partes = []
    NT = 22
    ts = np.linspace(0, 1, NT)

    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    aneis = []
    # Cada seção t tem anel simétrico: piso esq -> amurada int esq -> borda esq -> costado -> quilha -> boreste -> piso dir
    for t in ts:
        yy = y_casco(t)
        w = max(.045, largura_casco(t))
        arrebite = .28 * max(0.0, 1.0 - t / .45) ** 1.8 + .04 * max(0.0, (t - .7) / .3)
        z_quilha = -.20 + .16 * max(0.0, 1.0 - t / .22) ** 1.6
        z_borda = .54 + arrebite
        z_conves = .24 + .12 * max(0.0, 1.0 - t / .30) ** 1.5
        w_in = max(.018, w - .11)
        pts = [
            (w_in * .72, yy, z_conves),
            (w_in, yy, z_borda - .04),
            (w_in * .94, yy, z_borda),
            (w * .98, yy, z_borda - .01),
            (w, yy, z_borda - .18),
            (w * .88, yy, .08),
            (w * .55, yy, -.10),
            (0.0, yy, z_quilha),
            (-w * .55, yy, -.10),
            (-w * .88, yy, .08),
            (-w, yy, z_borda - .18),
            (-w * .98, yy, z_borda - .01),
            (-w_in * .94, yy, z_borda),
            (-w_in, yy, z_borda - .04),
            (-w_in * .72, yy, z_conves),
        ]
        aneis.append(pts)

    verts = [[bm.verts.new(p) for p in anel] for anel in aneis]
    N = len(aneis[0])
    # u longitudinal = tabuas horizontais ao longo do costado; piso do conves usa (x, y)
    rib_u = [0.0, 0.28, 0.36, 0.44, 0.62, 0.85, 1.06, 1.25, 1.44, 1.65, 1.88, 2.06, 2.14, 2.22, 2.50]
    for r in range(NT - 1):
        t0, t1 = ts[r], ts[r + 1]
        for c in range(N):
            cn = (c + 1) % N
            f = bm.faces.new((verts[r][c], verts[r][cn], verts[r + 1][cn], verts[r + 1][c]))
            zm = sum(v.co.z for v in f.verts) / 4.0
            if c in (2, 3, 10, 11):
                f.material_index = 3
            elif c in (0, 1, 12, 13, 14):
                f.material_index = 2
            elif zm < .025:
                f.material_index = 0
            elif zm < .12:
                f.material_index = 1
            else:
                f.material_index = 2
            if c == 14:
                for loop in f.loops:
                    loop[uv].uv = (loop.vert.co.x * .6 + .5, loop.vert.co.y * .45 + .5)
            else:
                uc0, uc1 = rib_u[c], rib_u[c + 1]
                uvs = ((uc0, t0 * 1.5), (uc1, t0 * 1.5), (uc1, t1 * 1.5), (uc0, t1 * 1.5))
                for loop, uvp in zip(f.loops, uvs):
                    loop[uv].uv = uvp

    # Proa fechada e espelho de popa em quads limpos (sem n-gono côncavo)
    f_proa = bm.faces.new(verts[0][::-1]); f_proa.material_index = 3
    for loop in f_proa.loops:
        loop[uv].uv = (loop.vert.co.x * .6 + .5, loop.vert.co.z * .6 + .5)

    # Espelho de popa fechado como parede sólida da quilha até a amurada traseira (protege o poço!)
    bm_popa = bmesh.new()
    uv_po = bm_popa.loops.layers.uv.new("UVMap")
    yy_p = y_casco(1.0)
    w_p = largura_casco(1.0)
    z_bp = .54 + .04
    for x0, x1, z0, z1, mi in (
        (-w_p * .46, w_p * .46, -.10, .03, 0),
        (-w_p * .76, w_p * .76, .03, .13, 1),
        (-w_p * .92, w_p * .92, .13, z_bp - .04, 2),
        (-w_p * .90, w_p * .90, z_bp - .04, z_bp, 3),
    ):
        v0 = bm_popa.verts.new((x0, yy_p - .08, z0))
        v1 = bm_popa.verts.new((x1, yy_p - .08, z0))
        v2 = bm_popa.verts.new((x1, yy_p - .08, z1))
        v3 = bm_popa.verts.new((x0, yy_p - .08, z1))
        v4 = bm_popa.verts.new((x0, yy_p + .01, z0))
        v5 = bm_popa.verts.new((x1, yy_p + .01, z0))
        v6 = bm_popa.verts.new((x1, yy_p + .01, z1))
        v7 = bm_popa.verts.new((x0, yy_p + .01, z1))
        for vs in ((v0, v1, v2, v3), (v4, v7, v6, v5), (v0, v4, v5, v1), (v3, v2, v6, v7), (v0, v3, v7, v4), (v1, v5, v6, v2)):
            fp = bm_popa.faces.new(vs)
            fp.material_index = mi
            for loop in fp.loops:
                loop[uv_po].uv = (loop.vert.co.x * .55 + .5, loop.vert.co.z * .55 + .5)
    bmesh.ops.recalc_face_normals(bm_popa, faces=bm_popa.faces)
    popa_par = novo("espelho_popa", bm_popa, [FUNDO, FAIXA, MAD, CORAL])
    suavizar(popa_par)
    partes.append(popa_par)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    casco = novo("casco_corpo", bm, [FUNDO, FAIXA, MAD, CORAL])
    suavizar(casco)
    partes.append(casco)

    # Roda de proa curva em madeira escura + estrela do Mar de Âmbar + cunhos e rolo de corda na proa
    partes.append(tubo("roda_proa", [(0, -1.52, -.12), (0, -1.74, .06), (0, -1.79, .42), (0, -1.78, .80)], .036, MAD_ESC, seg=8))
    partes.append(estrela("estrela_proa_l", .095, .026, (.39, -1.35, .44), OURO, rot=(math.pi / 2, 0, 1.15)))
    partes.append(estrela("estrela_proa_r", .095, .026, (-.39, -1.35, .44), OURO, rot=(math.pi / 2, 0, -1.15)))

    # Castelo de proa (cobertura de madeira elevada na ponta da proa t = 0..0.30)
    bm_p = bmesh.new()
    uv_p = bm_p.loops.layers.uv.new("UVMap")
    tp = np.linspace(0.02, .30, 8)
    rows = []
    for t in tp:
        yy = y_casco(t)
        w = max(.03, largura_casco(t) * .90)
        ar = .28 * max(0.0, 1.0 - t / .45) ** 1.8
        z = .50 + ar
        rows.append([bm_p.verts.new((u * w, yy, z + .035 * (1 - u * u))) for u in np.linspace(-1, 1, 7)])
    for r in range(len(tp) - 1):
        for c in range(6):
            f = bm_p.faces.new((rows[r][c], rows[r][c + 1], rows[r + 1][c + 1], rows[r + 1][c]))
            for loop in f.loops:
                loop[uv_p].uv = (loop.vert.co.x * .7 + .5, loop.vert.co.y * .5 + .5)
    bmesh.ops.recalc_face_normals(bm_p, faces=bm_p.faces)
    proa_deck = novo("deck_proa", bm_p, MAD)
    suavizar(proa_deck)
    partes.append(proa_deck)

    # Gurupés, farol na proa, rolo de corda náutica no convés dianteiro e estrado no poço
    partes.append(tubo("gurupes", [(0, -1.55, .74), (0, -2.02, .85)], .042, MAD_ESC, seg=8))
    partes.append(cilindro("farol_base", .052, .060, .04, (0, -1.96, .89), LATAO, "Z", 14))
    partes.append(esfera("farol_vidro", .048, (0, -1.96, .95), LAN))
    partes.append(cilindro("farol_chapeu", .062, .022, .035, (0, -1.96, 1.00), LATAO, "Z", 14))
    for k in range(3):
        a_pts = [(math.cos(a) * (.09 + k * .028) + .16, math.sin(a) * (.09 + k * .028) - 1.12, .64) for a in np.linspace(0, math.pi * 2, 16, endpoint=False)]
        partes.append(tubo(f"rolo_corda_{k}", a_pts, .016, CORDA, seg=6, fechado=True))
    for dx in (-.20, 0.0, .20):
        partes.append(bloco(f"estrado_{dx}", (.09, 1.65, .028), (dx, .24, .265), MAD_ESC, .006, 1))

    # Bancos acolchoados costurados PBR + ilhós de latão (piloto e copiloto)
    partes.append(bloco("banco_piloto", (.46, .42, .12), (.26, .96, .40), COR_BAN, .04, 2))
    partes.append(bloco("encosto_piloto", (.44, .10, .34), (.26, 1.15, .56), COR_BAN, .035, 2, rot=(-.18, 0, 0)))
    partes.append(bloco("banco_copiloto", (.44, .40, .10), (-.24, -.42, .36), COR_BAN, .038, 2))
    for ix in (.18, .34):
        partes.append(cilindro(f"ilhos_p_{ix}", .022, .022, .024, (ix, 1.12, .56), LATAO, "Y", 10))
    for ix in (-.32, -.16):
        partes.append(cilindro(f"ilhos_c_{ix}", .020, .020, .022, (ix, -.40, .41), LATAO, "Z", 10))

    # Console do piloto com bitácula de bússola náutica iluminada + manete + cunhos de amarração
    partes.append(bloco("pedestal_timao", (.24, .22, .38), (.26, .54, .46), MAD_ESC, .025, 1))
    partes.append(cilindro("eixo_timao", .030, .030, .14, (.26, .59, .68), LATAO, "Y", 14, rot=(-.32, 0, 0)))
    partes.append(cilindro("bitacula_aro", .068, .068, .032, (.26, .54, .66), LATAO, "Z", 16))
    c_bus = cilindro("bussola_vidro", .058, .058, .020, (.26, .54, .675), BUS, "Z", 16)
    uv_b = c_bus.data.uv_layers.new(name="UVMap")
    for l in c_bus.data.loops:
        vt = c_bus.data.vertices[l.vertex_index].co; uv_b.data[l.index].uv = (vt.x / .12 + .5, vt.y / .12 + .5)
    partes.append(c_bus)
    partes.append(tubo("alavanca_gas", [(.42, .56, .52), (.42, .52, .68)], .014, CRO, seg=6))
    partes.append(esfera("manopla_gas", .032, (.42, .52, .69), CORAL))

    # Mastro central + vergas/cruzetas + cintas de latão + estrela dourada no espelho de popa
    partes.append(cilindro("mastro", .048, .030, 2.38, (0, -.16, 1.44), MAD_ESC, "Z", 14))
    partes.append(tubo("cruzeta", [(-.38, -.16, 1.72), (0, -.16, 1.76), (.38, -.16, 1.72)], .018, MAD_ESC, seg=8))
    for mz in (.55, 1.25, 1.76, 2.15, 2.60):
        partes.append(cilindro(f"cinta_m_{mz}", .052, .052, .045, (0, -.16, mz), LATAO, "Z", 14))
    partes.append(esfera("ponta_mastro", .048, (0, -.16, 2.66), LATAO))
    partes.append(estrela("popa_estrela", .125, .026, (-.36, 1.66, .34), OURO, rot=(math.pi / 2, 0, math.pi)))
    partes.append(tubo("alca_popa", [(-.48, 1.56, .60), (-.32, 1.68, .61), (.32, 1.68, .61), (.48, 1.56, .60)], .020, LATAO, seg=8))
    # Estai frontal e laterais + defensas coladas ao costado com cabo + cunhos
    partes.append(tubo("estai_proa", [(0, -1.70, .78), (0, -.16, 2.52)], .008, CORDA, seg=5))
    for sg in (-1, 1):
        partes.append(tubo(f"estai_lado_{sg}", [(sg * .72, -.08, .55), (0, -.16, 2.50)], .008, CORDA, seg=5))
        partes.append(bloco(f"cunho_{sg}", (.04, .16, .035), (sg * .76, 1.05, .60), LATAO, .008, 1))
        for dy in (-.45, .45):
            t_d = (dy + 1.78) / 3.42
            w_d = largura_casco(t_d)
            partes.append(esfera(f"defensa_{sg}_{dy}", .074, (sg * (w_d + .02), dy, .38), CORDA, (.68, 1.32, 1.1)))
            partes.append(tubo(f"cabo_def_{sg}_{dy}", [(sg * (w_d + .02), dy, .45), (sg * w_d * .98, dy, .56)], .009, CORDA, seg=5))

    # Suporte do leme/hélice em latão na popa + detalhe lateral
    partes.append(bloco("suporte_leme", (.08, .18, .34), (0, 1.66, .20), LATAO, .012, 1))
    for sg in (-1, 1):
        partes.append(cilindro(f"borda_det_{sg}", .024, .024, .03, (sg * .70, 1.48, .50), LATAO, "X", 10))
    return partes


# ---------------------------------------------------------------- 2. TIMÃO CLÁSSICO DE MADEIRA E LATÃO
def criar_timao():
    vb = vazio("timao_base", (.26, .63, .72), rot=(.55, 0, 0))
    aro = [(math.cos(a) * .17, 0, math.sin(a) * .17) for a in [i * 2 * math.pi / 20 for i in range(20)]]
    tp = [
        tubo("timao_aro", aro, .020, MAD_ESC, seg=8, fechado=True),
        cilindro("timao_cubo", .048, .044, .055, (0, 0, 0), LATAO, "Y", 14),
    ]
    for i in range(8):
        a = i * math.pi / 4.0
        ca, sa = math.cos(a), math.sin(a)
        tp.append(tubo(f"timao_raio_{i}", [(0, 0, 0), (ca * .235, 0, sa * .235)], .012, MAD, seg=6))
        tp.append(esfera(f"timao_pega_{i}", .017, (ca * .24, 0, sa * .24), LATAO, u=8, v=6))
    timao = juntar(tp, "timao")
    timao.parent = vb
    return vb


# ---------------------------------------------------------------- 3. VELA ORIENTÁVEL + RETRANCA
def criar_vela():
    """Retranca + vela triangular curva que gira ao redor do mastro para pegar vento!"""
    # Pivô no mastro (0, -0.16, 0.56). Com ângulo 0, a retranca aponta para trás (+Y no Blender -> -Z no Three.js).
    piv = vazio("retranca", (0, -.16, .56))
    vp = []
    # Retranca horizontal de madeira com ponteira de latão
    vp.append(tubo("pau_retranca", [(0, 0, 0), (0, 1.48, .06)], .030, MAD_ESC, seg=8))
    vp.append(cilindro("ponta_retranca", .034, .034, .06, (0, 1.48, .06), LATAO, "Y", 10))

    # Pano da vela triangular levemente abaulado (duas faces separadas por 14mm com UVs espelhadas limpas)
    NU, NV = 12, 12
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    verts, verts_b = [], []
    for r in range(NV):
        v = r / (NV - 1)  # 0 na retranca -> 1 no topo do mastro
        z = .04 + 1.92 * v
        comp_max = 1.42 * (1.0 - .84 * v)
        row, row_b = [], []
        for c in range(NU):
            u = c / (NU - 1)  # 0 no mastro -> 1 na valuma
            y = .04 + comp_max * u
            x = .15 * math.sin(u * math.pi) * math.sin((.22 + .78 * v) * math.pi * .88)
            row.append(bm.verts.new((x + .007, y, z)))
            row_b.append(bm.verts.new((x - .007, y, z)))
        verts.append(row)
        verts_b.append(row_b)

    for r in range(NV - 1):
        v0, v1 = r / (NV - 1), (r + 1) / (NV - 1)
        for c in range(NU - 1):
            u0, u1 = c / (NU - 1), (c + 1) / (NU - 1)
            f1 = bm.faces.new((verts[r][c], verts[r][c + 1], verts[r + 1][c + 1], verts[r + 1][c]))
            f2 = bm.faces.new((verts_b[r][c], verts_b[r + 1][c], verts_b[r + 1][c + 1], verts_b[r][c + 1]))
            for loop, uvp in zip(f1.loops, ((u0, v0), (u1, v0), (u1, v1), (u0, v1))):
                loop[uv].uv = uvp
            for loop, uvp in zip(f2.loops, ((u0, v0), (u0, v1), (u1, v1), (u1, v0))):
                loop[uv].uv = uvp
    borda_f = []
    for c in range(NU - 1):
        borda_f.append(bm.faces.new((verts[0][c], verts_b[0][c], verts_b[0][c + 1], verts[0][c + 1])))
        borda_f.append(bm.faces.new((verts[-1][c + 1], verts_b[-1][c + 1], verts_b[-1][c], verts[-1][c])))
    for r in range(NV - 1):
        borda_f.append(bm.faces.new((verts[r + 1][0], verts_b[r + 1][0], verts_b[r][0], verts[r][0])))
        borda_f.append(bm.faces.new((verts[r][-1], verts_b[r][-1], verts_b[r + 1][-1], verts[r + 1][-1])))
    for fb in borda_f:
        for loop in fb.loops:
            loop[uv].uv = (.02, .50)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    pano = novo("vela_pano", bm, VELA_M)
    suavizar(pano)
    vp.append(pano)

    conj = juntar(vp, "vela_malha")
    conj.parent = piv
    return piv


# ---------------------------------------------------------------- 4. FLÂMULA DO VENTO NO TOPO
def criar_flamula():
    """Bandeirola no topo do mastro que gira para apontar a direção do vento."""
    bm = bmesh.new()
    pts = [(0, 0, -.06), (0, 0, .06), (0, .42, .02), (0, .46, 0.0), (0, .42, -.02)]
    # Fita dupla simples ondulada ao longo de +Y
    rows = []
    for i in range(6):
        t = i / 5.0
        yy = .02 + .46 * t
        xx = .022 * math.sin(t * math.pi * 2.2)
        hh = .065 * (1.0 - .65 * t)
        rows.append((bm.verts.new((xx, yy, -hh)), bm.verts.new((xx, yy, hh))))
    for i in range(5):
        bm.faces.new((rows[i][0], rows[i + 1][0], rows[i + 1][1], rows[i][1]))
    sol = None
    fl = novo("flamula", bm, CORAL, (0, -.16, 2.58))
    s = fl.modifiers.new("esp", "SOLIDIFY")
    s.thickness = .008
    fixar(fl)
    suavizar(fl)
    return fl


# ---------------------------------------------------------------- 5. LEME + HÉLICE + CANHÃO D'ÁGUA
def criar_leme_e_helice():
    # Leme articulado na popa (pivô na borda dianteira do leme em y = +1.70)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co.x *= .038
        v.co.y = (v.co.y + .5) * .36  # 0..0.36 atrás do pivô
        v.co.z = v.co.z * .48 - .04
    leme = novo("leme", bm, MAD_ESC, (0, 1.70, .14))
    biselar(leme, .008, 1)

    # Hélice de 3 pás em latão na popa
    hp = [cilindro("helice_cubo", .042, .024, .12, (0, 0, 0), LATAO, "Y", 12)]
    for i in range(3):
        a = i * 2 * math.pi / 3.0
        pa = bloco(f"pa_{i}", (.058, .014, .13), (math.cos(a) * .085, 0, math.sin(a) * .085), LATAO, .005, 1, rot=(.45, a, 0))
        hp.append(pa)
    helice = juntar(hp, "helice")
    helice.location = (0, 1.66, -.02)
    return leme, helice


def criar_canhao():
    """Canhão d'água giratório na proa direita (-X) para o copiloto atirar nos alvos."""
    base = vazio("canhao_base", (-.22, -.88, .58))
    # Pedestal + suporte em U
    ped = [
        cilindro("canhao_ped", .065, .075, .14, (0, 0, -.06), LATAO, "Z", 14),
        bloco("canhao_garfo", (.16, .06, .12), (0, 0, .06), LATAO, .010, 1),
    ]
    base_mesh = juntar(ped, "canhao_suporte")
    base_mesh.parent = base

    # Cano giratório em Y local (-Y = aponta para frente, com leve elevação de 8 graus!)
    piv_c = vazio("canhao_cano", (0, 0, .11), pai=base, rot=(math.radians(-8), 0, 0))
    perf = [
        (.16, .052), (.14, .074), (.05, .086), (-.10, .074),
        (-.24, .058), (-.30, .072), (-.33, .080), (-.33, .056), (-.16, .040),
    ]
    cano = revolucao("canhao_corpo", perf, TURQ, seg=18, eixo="Y", fechado=True)
    boca = revolucao("canhao_boca", [(-.28, .070), (-.31, .082), (-.35, .086), (-.35, .058), (-.30, .052)], LATAO, seg=18, eixo="Y", fechado=True)
    # Alavanca + cintas de latão + luneta de mira + reservatório brilhante d'água
    alca = tubo("canhao_alca", [(-.06, .18, 0), (-.06, .24, .03), (.06, .24, .03), (.06, .18, 0)], .012, LATAO, seg=6)
    cinta1 = cilindro("canhao_c1", .088, .088, .028, (0, .02, 0), LATAO, "Y", 18)
    cinta2 = cilindro("canhao_c2", .076, .076, .024, (0, -.12, 0), LATAO, "Y", 18)
    mira = cilindro("canhao_mira", .022, .024, .18, (0, -.06, .105), LATAO, "Y", 12)
    tanque = cilindro("canhao_tanque", .048, .048, .13, (.065, .04, .085), AGUA_LUZ, "Y", 14, bisel=.010)
    cano_conj = juntar([cano, boca, alca, cinta1, cinta2, mira, tanque], "canhao_tubo")
    cano_conj.parent = piv_c
    return base, piv_c


# ---------------------------------------------------------------- MONTAGEM FINAL
casco = juntar(criar_casco_e_conves(), "casco")
criar_timao()
criar_vela()
criar_flamula()
criar_leme_e_helice()
criar_canhao()

vazio("ancora_piloto", (.26, .95, .46))
vazio("ancora_copiloto", (-.24, -.42, .41))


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


print("BARCO triangulos", tris())
bpy.ops.export_scene.gltf(
    filepath=SAIDA, export_format="GLB", export_apply=True, export_yup=True,
    export_cameras=False, export_lights=False, export_image_format="AUTO",
)
print("BARCO exportado", SAIDA)

# ---------------------------------------------------------------- PRÉVIAS
if PREVIA:
    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x, sc.render.resolution_y = 960, 640
    sc.view_settings.view_transform = "AgX"
    w = bpy.data.worlds.new("ceu")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (.55, .80, .94, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 1.25
    sc.world = w
    mar = bpy.data.objects.new("mar", bpy.data.meshes.new("mar"))
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=14)
    bm.to_mesh(mar.data)
    bm.free()
    mar.data.materials.append(mat("mar_azul", 0x1B7290, .18, .05, coat=.5))
    sc.collection.objects.link(mar)
    luz = bpy.data.objects.new("sol", bpy.data.lights.new("sol", "SUN"))
    luz.data.energy = 4.2
    luz.rotation_euler = (math.radians(46), 0, math.radians(-38))
    sc.collection.objects.link(luz)
    alvo = vazio("alvo", (0, -.05, 1.15))
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.lens = 40
    sc.collection.objects.link(cam)
    sc.camera = cam
    t = cam.constraints.new("TRACK_TO")
    t.target, t.track_axis, t.up_axis = alvo, "TRACK_NEGATIVE_Z", "UP_Y"
    for nome, pos in (("frente", (-3.8, -4.4, 2.2)), ("tras", (3.4, 4.7, 2.2)), ("lado", (6.0, -.05, 1.30)), ("cima", (.01, -.35, 6.8))):
        cam.location = pos
        sc.render.filepath = f"{PREVIA}_{nome}.png"
        bpy.ops.render.render(write_still=True)
    print("BARCO previas", PREVIA)
