"""Vagonete-foguete (Veículo 4, refinado no nível do Kart 6): estilo Donkey Kong Country + It Takes Two.
Rodas ferroviárias com 5 raios vazados e flange chanfrado, suspensão por molas helicoidais,
caçamba em tábuas chanfradas com cantoneiras e rebites dourados, bancos costurados PBR,
velocímetro aceso no console, estrela dourada na proa e barris-foguete com asas e bocais ocos.
1 unidade = 1 metro. Frente no Blender = -Y (glTF -> +Z). Base das rodas em z = 0.
Uso: blender -b --factory-startup --python-exit-code 1 --python jogos/navegador/ferramentas/veiculos/vagonete.py -- saida.glb [prefixo_previas]
Nós: carroceria, roda_fe, roda_fd, roda_te, roda_td, foguete_esq, foguete_dir, alavanca, canhao_base, canhao_cano, ancora_piloto, ancora_copiloto."""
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


def normal_de_altura(h, forca=2.2):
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


def texturas_madeira_barril():
    W, H = 256, 256
    u = np.broadcast_to(np.linspace(0, 1, W, endpoint=False)[None, :], (H, W))
    v = np.broadcast_to(np.linspace(0, 1, H)[:, None], (H, W))
    faixa = (u * 7.0) % 1.0; id_t = np.floor(u * 7.0)
    veio = np.sin(u * 42.0 + id_t * 1.9 + .4 * np.sin(v * math.pi * 4.0 + id_t)) * .5 + .5
    fresta = np.clip(np.minimum(faixa, 1.0 - faixa) / .045, 0.0, 1.0)
    no_m = np.exp(-(((u * 7.0 % 1.0 - .5) * 3.0) ** 2 + ((v * 3.0 % 1.0 - .5) * 2.5) ** 2) * 18.0) * .16
    tom = (.74 + .26 * veio - no_m) * (.28 + .72 * fresta) * (.88 + .12 * np.sin(id_t * 2.1))
    lin = np.array(linear(0x9E5928), dtype=np.float32)[None, None, :] * tom[..., None]
    srgb = np.where(lin <= .0031308, lin * 12.92, 1.055 * (np.maximum(lin, 1e-6) ** (1 / 2.4)) - .055)
    alb = np.empty((H, W, 4), dtype=np.float32); alb[..., :3] = srgb; alb[..., 3] = 1.0
    rug = np.empty((H, W, 4), dtype=np.float32)
    rv = .44 + .32 * (1 - fresta) + .10 * (1 - veio); rug[..., 0] = rug[..., 1] = rug[..., 2] = rv; rug[..., 3] = 1.0
    return img_de_array("vag_mad_a", alb, "sRGB"), img_de_array("vag_mad_n", normal_de_altura(.25 * veio + .75 * fresta, 2.4), "Non-Color"), img_de_array("vag_mad_r", rug, "Non-Color")


def texturas_banco():
    W, H = 256, 256
    u = np.broadcast_to(np.linspace(0, 1, W, endpoint=False)[None, :], (H, W))
    v = np.broadcast_to(np.linspace(0, 1, H)[:, None], (H, W))
    rng = np.random.default_rng(43); grao = rng.normal(0, .05, (H, W))
    faixas = np.abs(np.sin(v * math.pi * 6.0)) ** .45
    cost = 1.0 - .55 * np.exp(-(((u - .5) % .25 - .125) / .008) ** 2)
    altura = grao + .35 * faixas * cost
    alb = np.zeros((H, W, 4), dtype=np.float32)
    base = np.array(linear(0x4E2E19), dtype=np.float32)
    alb[..., :3] = base[None, None, :] * (.84 + .22 * faixas)[..., None]
    ponto = (np.abs(np.sin(v * math.pi * 6.0)) < .06) & (np.sin(u * math.pi * 48.0) > 0)
    alb[ponto, :3] = [.78, .55, .20]
    alb[..., 3] = 1.0
    rug = np.zeros((H, W, 4), dtype=np.float32); rv = .62 + .18 * (1 - faixas) + grao * .2
    rug[..., 0] = rug[..., 1] = rug[..., 2] = rv; rug[..., 3] = 1.0
    return img_de_array("v_ban_a", alb, "sRGB"), img_de_array("v_ban_n", normal_de_altura(altura, 1.8), "Non-Color"), img_de_array("v_ban_r", rug, "Non-Color")


def textura_mostrador():
    W, H = 256, 256
    x = np.broadcast_to(np.linspace(-1, 1, W)[None, :], (H, W))
    y = np.broadcast_to(np.linspace(-1, 1, H)[:, None], (H, W))
    r = np.hypot(x, y); ang = np.arctan2(y, x)
    alb = np.full((H, W, 4), [.06, .05, .04, 1.0], dtype=np.float32)
    alb[(r < .82) & (r > .18), :3] = [.95, .90, .74]
    alb[(r < .78) & (r > .64) & (ang > -.5) & (ang < .4), :3] = [.88, .18, .12]
    for k in range(9):
        a = -2.3 + k * .58
        da = np.abs(np.arctan2(np.sin(ang - a), np.cos(ang - a)))
        alb[(r < .78) & (r > .58) & (da < .04), :3] = [.12, .10, .08]
    alb[(r < .68) & (np.abs(np.arctan2(np.sin(ang - .55), np.cos(ang - .55))) < .05), :3] = [.85, .15, .10]
    return img_de_array("v_dial_a", alb, "sRGB")


IMG_MA, IMG_MN, IMG_MR = texturas_madeira_barril()
IMG_BA, IMG_BN, IMG_BR = texturas_banco()
IMG_DIAL = textura_mostrador()


def mat(nome, hexa, rug=.35, met=0.0, coat=0.0, emite=None, forca=2.5, alb=None, nrm=None, rug_img=None, uv_scale=1.0):
    m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*linear(hexa), 1)
    b.inputs["Roughness"].default_value = rug; b.inputs["Metallic"].default_value = met
    if coat > 0: b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = .07
    if emite is not None: b.inputs["Emission Color"].default_value = (*linear(emite), 1); b.inputs["Emission Strength"].default_value = forca
    coord = None
    if uv_scale != 1.0 and (alb or nrm or rug_img):
        tc = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (uv_scale, uv_scale, 1.0)
        nt.links.new(tc.outputs["UV"], mp.inputs["Vector"]); coord = mp.outputs["Vector"]
    for img, port in ((alb, "Base Color"), (rug_img, "Roughness")):
        if img is not None:
            t = nt.nodes.new("ShaderNodeTexImage"); t.image = img
            if coord: nt.links.new(coord, t.inputs["Vector"])
            nt.links.new(t.outputs["Color"], b.inputs[port])
    if nrm is not None:
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = nrm
        if coord: nt.links.new(coord, t.inputs["Vector"])
        nm = nt.nodes.new("ShaderNodeNormalMap"); nt.links.new(t.outputs["Color"], nm.inputs["Color"])
        nt.links.new(nm.outputs["Normal"], b.inputs["Normal"])
    return m


MAD = mat("madeira_mina", 0x9E5928, .48, 0.0, coat=.15, alb=IMG_MA, nrm=IMG_MN, rug_img=IMG_MR, uv_scale=1.5)
FERRO = mat("ferro_forjado", 0x28303B, .34, .82, .1)
ACO = mat("aco_polido", 0xCBD5E0, .14, .95)
BRE = mat("bocal_fundo", 0x06070A, .92)
CORAL = mat("tinta_vermelha", 0xE23828, .22, .08, .75)
OURO = mat("latao_mina", 0xF2B824, .18, .92, .45)
AZUL_M = mat("mola_azul", 0x1D6CE0, .24, .45, .5)
TURQ = mat("canhao_turquesa", 0x19948A, .22, .14, .65)
BANCO = mat("couro_costurado", 0x4E2E19, .60, alb=IMG_BA, nrm=IMG_BN, rug_img=IMG_BR, uv_scale=3.0)
DIAL = mat("manometro_dial", 0xFFFFFF, .15, 0.0, .8, alb=IMG_DIAL, emite=0xFFE5A4, forca=.4)
FOGO = mat("fogo_barril", 0xFF9C2A, .12, 0.0, .5, emite=0xFF5D1A, forca=4.5)
LAN = mat("lanterna_mina", 0xFFF2B5, .08, 0.0, .9, emite=0xFFC845, forca=3.5)


def novo(nome, bm, m, loc=(0, 0, 0)):
    me = bpy.data.meshes.new(nome); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(nome, me); sc.collection.objects.link(ob); ob.location = loc
    for mt in (m if isinstance(m, (list, tuple)) else [m]): me.materials.append(mt)
    return ob


def suavizar(ob):
    ob.data.polygons.foreach_set("use_smooth", [True] * len(ob.data.polygons))


def biselar(ob, larg=.012, seg=1, ang=35):
    b = ob.modifiers.new("bisel", "BEVEL"); b.width, b.segments, b.limit_method = larg, seg, "ANGLE"
    b.angle_limit = math.radians(ang)
    n = ob.modifiers.new("normais", "WEIGHTED_NORMAL"); n.keep_sharp = True; suavizar(ob)


def fixar(ob):
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); velho = ob.data; ob.modifiers.clear(); ob.data = me
    bpy.data.meshes.remove(velho); return ob


def garantir_uv(ob):
    if not ob.data.uv_layers:
        uv = ob.data.uv_layers.new(name="UVMap"); uv.active = uv.active_render = True
        for l in ob.data.loops:
            v = ob.data.vertices[l.vertex_index].co; uv.data[l.index].uv = (v.x * .5 + .5, v.y * .5 + .5)


def juntar(partes, nome):
    for o in partes:
        if o.modifiers: fixar(o)
        garantir_uv(o)
    bpy.ops.object.select_all(action="DESELECT")
    for o in partes: o.select_set(True)
    bpy.context.view_layer.objects.active = partes[0]; bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active; ob.name = ob.data.name = nome
    if ob.data.uv_layers:
        ob.data.uv_layers.active = ob.data.uv_layers[0]; ob.data.uv_layers[0].active_render = True
    return ob


def vazio(nome, loc, pai=None, rot=(0, 0, 0)):
    e = bpy.data.objects.new(nome, None); e.empty_display_type = "PLAIN_AXES"; e.empty_display_size = .08
    sc.collection.objects.link(e); e.location = loc; e.rotation_euler = rot
    if pai: e.parent = pai
    return e


def tubo(nome, pts, raio, m, seg=8, fechado=False):
    cu = bpy.data.curves.new(nome, "CURVE"); cu.dimensions = "3D"
    cu.bevel_depth = raio; cu.bevel_resolution = 1 if seg > 6 else 0; cu.use_fill_caps = not fechado
    sp = cu.splines.new("POLY"); sp.points.add(len(pts) - 1)
    for p, c in zip(sp.points, pts): p.co = (c[0], c[1], c[2], 1)
    sp.use_cyclic_u = fechado
    tmp = bpy.data.objects.new(nome, cu); sc.collection.objects.link(tmp)
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg))
    bpy.data.objects.remove(tmp); bpy.data.curves.remove(cu)
    ob = bpy.data.objects.new(nome, me); sc.collection.objects.link(ob); me.materials.append(m); suavizar(ob)
    return ob


def cilindro(nome, r1, r2, compr, loc, m, eixo="Z", seg=16, bisel=0.0, rot=None):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r1, radius2=r2, depth=compr)
    if eixo == "X": bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, "Y"))
    elif eixo == "Y": bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, "X"))
    ob = novo(nome, bm, m, loc)
    if rot: ob.rotation_euler = rot
    if bisel: biselar(ob, bisel, 1)
    else: suavizar(ob)
    return ob


def bloco(nome, dim, loc, m, bisel=.014, seg=1, rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co.x *= dim[0]; v.co.y *= dim[1]; v.co.z *= dim[2]
    ob = novo(nome, bm, m, loc); ob.rotation_euler = rot
    if bisel > 0: biselar(ob, bisel, seg)
    else: suavizar(ob)
    return ob


def esfera(nome, r, loc, m, escala=(1, 1, 1), u=12, v=8):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=r)
    for vt in bm.verts: vt.co.x *= escala[0]; vt.co.y *= escala[1]; vt.co.z *= escala[2]
    ob = novo(nome, bm, m, loc); suavizar(ob); return ob


def mola(nome, r_heli, alt, voltas, r_fio, loc, m):
    pts = [(math.cos(t * math.pi * 2 * voltas) * r_heli, math.sin(t * math.pi * 2 * voltas) * r_heli, t * alt) for t in np.linspace(0, 1, voltas * 10 + 1)]
    ob = tubo(nome, pts, r_fio, m, seg=6); ob.location = loc; return ob


def estrela(nome, r_ext, esp, loc, m, rot=(0, 0, 0)):
    bm = bmesh.new()
    top = bm.verts.new((0, 0, esp * .6)); bot = bm.verts.new((0, 0, -esp * .4))
    anel = [bm.verts.new((math.cos(k * math.pi / 5 + math.pi / 2) * (r_ext if k % 2 == 0 else r_ext * .44),
                          math.sin(k * math.pi / 5 + math.pi / 2) * (r_ext if k % 2 == 0 else r_ext * .44), 0)) for k in range(10)]
    for k in range(10):
        kn = (k + 1) % 10; bm.faces.new((top, anel[k], anel[kn])); bm.faces.new((bot, anel[kn], anel[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = novo(nome, bm, m, loc); ob.rotation_euler = rot; return ob


def revolucao(nome, perfil, m, seg=24, eixo="Y", fechado=True):
    bm = bmesh.new(); th = np.linspace(0, 2 * math.pi, seg, endpoint=False)
    aneis = [[(math.cos(a) * max(1e-4, r), ax, math.sin(a) * max(1e-4, r)) for a in th] for ax, r in perfil]
    verts = [[bm.verts.new(p) for p in anel] for anel in aneis]
    for r in range(len(aneis) - 1):
        for c in range(seg):
            cn = (c + 1) % seg; bm.faces.new((verts[r][c], verts[r][cn], verts[r + 1][cn], verts[r + 1][c]))
    if fechado: bm.faces.new(verts[0][::-1]); bm.faces.new(verts[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = novo(nome, bm, m); suavizar(ob); return ob


# ---------------------------------------------------------------- 1. CAÇAMBA + CHASSI + MOLAS + PARA-CHOQUE
def criar_carroceria():
    partes = []
    bm = bmesh.new(); uv = bm.loops.layers.uv.new("UVMap")
    y_f, y_t = -1.02, .94; x_bf, x_bt = .42, .45; x_tf, x_tt = .56, .58; z_b, z_t, esp = .26, .78, .07
    pts = [
        (-x_bf, y_f, z_b), (x_bf, y_f, z_b), (x_bt, y_t, z_b), (-x_bt, y_t, z_b),
        (-x_tf, y_f - .08, z_t), (x_tf, y_f - .08, z_t), (x_tt, y_t + .06, z_t), (-x_tt, y_t + .06, z_t),
        (-x_bf + esp, y_f + esp, z_b + .06), (x_bf - esp, y_f + esp, z_b + .06), (x_bt - esp, y_t - esp, z_b + .06), (-x_bt + esp, y_t - esp, z_b + .06),
        (-x_tf + esp, y_f - .01, z_t), (x_tf - esp, y_f - .01, z_t), (x_tt - esp, y_t - .01, z_t), (-x_tt + esp, y_t - .01, z_t),
    ]
    vs = [bm.verts.new(p) for p in pts]
    for a, b, c, d, mi in (
        (0, 1, 5, 4, 0), (1, 2, 6, 5, 0), (2, 3, 7, 6, 0), (3, 0, 4, 7, 0), (3, 2, 1, 0, 1),
        (4, 5, 13, 12, 2), (5, 6, 14, 13, 2), (6, 7, 15, 14, 2), (7, 4, 12, 15, 2),
        (12, 13, 9, 8, 0), (13, 14, 10, 9, 0), (14, 15, 11, 10, 0), (15, 12, 8, 11, 0), (8, 9, 10, 11, 0),
    ):
        f = bm.faces.new((vs[a], vs[b], vs[c], vs[d])); f.material_index = mi
        for loop in f.loops:
            v = loop.vert.co; loop[uv].uv = ((v.x + v.y) * .45 + .5, v.z * .8 + .2)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    cac = novo("cacamba", bm, [MAD, FERRO, CORAL]); biselar(cac, .012, 1); partes.append(cac)

    # Tiras metálicas, cantoneiras nos 4 vértices, corrimão lateral e rebites dourados
    for yy in (-.86, -.04, .82):
        for sg in (-1, 1):
            w_m = .53
            partes.append(bloco(f"cinta_{sg}_{yy}", (.032, .078, .50), (sg * w_m, yy, .52), FERRO, .006, 1, rot=(0, sg * .24, 0)))
            partes.append(esfera(f"reb_t_{sg}_{yy}", .022, (sg * (w_m + .065), yy, .70), OURO))
            partes.append(esfera(f"reb_b_{sg}_{yy}", .022, (sg * (w_m - .055), yy, .32), OURO))
    for sg in (-1, 1):
        partes.append(tubo(f"corrimao_{sg}", [(sg * .55, -.78, .78), (sg * .61, -.66, .84), (sg * .61, .34, .84), (sg * .55, .44, .78)], .018, ACO, seg=8))

    # Chassi de ferro, eixos de aço e 4 molas helicoidais azuis de suspensão estilo Kart 6!
    partes.append(bloco("chassi_base", (.82, 1.86, .10), (0, -.04, .22), FERRO, .014, 1))
    for ey in (-.56, .48):
        partes.append(cilindro(f"eixo_{ey}", .048, .048, 1.06, (0, ey, .20), ACO, "X", 16))
        for sg in (-1, 1):
            partes.append(mola(f"mola_{sg}_{ey}", .048, .12, 4, .012, (sg * .34, ey, .17), AZUL_M))
            partes.append(bloco(f"freio_{sg}_{ey}", (.06, .14, .11), (sg * .42, ey, .22), CORAL, .008, 1))

    # Para-choque V reforçado + placa frontal estrela dourada livre + farol de mina + alça traseira
    partes.append(tubo("quebra_mato", [(-.42, -.92, .22), (0, -1.30, .17), (.42, -.92, .22)], .046, OURO, seg=10))
    partes.append(tubo("quebra_mato_2", [(-.40, -.95, .35), (0, -1.20, .30), (.40, -.95, .35)], .028, FERRO, seg=8))
    partes.append(cilindro("badge_base", .12, .12, .025, (0, -1.07, .48), FERRO, "Y", 16, rot=(-.24, 0, 0)))
    partes.append(estrela("badge_est", .10, .028, (0, -1.09, .485), OURO, rot=(math.pi / 2 - .24, 0, 0)))
    partes.append(cilindro("farol_corpo", .092, .11, .16, (0, -1.16, .66), OURO, "Y", 18, bisel=.010))
    partes.append(cilindro("farol_aro", .112, .112, .035, (0, -1.23, .66), ACO, "Y", 18))
    partes.append(esfera("farol_vidro", .086, (0, -1.24, .66), LAN, (1, .60, 1)))
    partes.append(tubo("alca_tras", [(-.36, .95, .28), (-.28, 1.10, .26), (.28, 1.10, .26), (.36, .95, .28)], .024, CORAL, seg=8))

    # Bancos costurados PBR + apoio de cabeça + console com manômetro aceso!
    for py, pz in ((-.36, .34), (.38, .42)):
        partes.append(bloco(f"banco_{py}", (.44, .38, .10), (0, py, pz), BANCO, .035, 2))
        partes.append(bloco(f"encosto_{py}", (.42, .09, .28), (0, py + .18, pz + .14), BANCO, .030, 2, rot=(-.14, 0, 0)))
        for gx in (-.09, .09):
            partes.append(cilindro(f"ilhos_{py}_{gx}", .022, .022, .024, (gx, py + .19, pz + .18), OURO, "Y", 10))
    partes.append(bloco("console_v", (.24, .14, .18), (0, -.84, .54), FERRO, .016, 1, rot=(.3, 0, 0)))
    c_dial = cilindro("dial_v", .062, .062, .022, (0, -.78, .61), DIAL, "Y", 16, rot=(.42, 0, 0))
    uv_d = c_dial.data.uv_layers.new(name="UVMap")
    for l in c_dial.data.loops:
        vt = c_dial.data.vertices[l.vertex_index].co; uv_d.data[l.index].uv = (vt.x / .13 + .5, vt.z / .13 + .5)
    partes.append(c_dial)
    partes.append(cilindro("dial_aro", .066, .066, .018, (0, -.79, .608), OURO, "Y", 16, rot=(.42, 0, 0)))
    return partes


def criar_roda(nome, loc, lado):
    piv = vazio(nome, loc)
    # Roda ferroviária em 32 segmentos com flange interna, cubo vazado em 5 raios e calota de latão!
    r_pneu, fl = .20, .245
    perf = [(-.055 * lado, .15), (-.055 * lado, fl), (-.032 * lado, fl), (-.028 * lado, r_pneu), (.052 * lado, r_pneu), (.052 * lado, .14), (.028 * lado, .14), (.028 * lado, .165)]
    bm = bmesh.new(); th = np.linspace(0, 2 * math.pi, 32, endpoint=False)
    aneis = [[(ax, math.cos(a) * r, math.sin(a) * r) for a in th] for ax, r in perf]
    verts = [[bm.verts.new(p) for p in anel] for anel in aneis]
    for r in range(len(aneis) - 1):
        for c in range(32):
            cn = (c + 1) % 32; bm.faces.new((verts[r][c], verts[r][cn], verts[r + 1][cn], verts[r + 1][c]))
    bm.faces.new(verts[0][::-1]); bm.faces.new(verts[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    aro = novo(f"{nome}_aro", bm, ACO); suavizar(aro)
    disco_f = cilindro(f"{nome}_miolo", .148, .148, .022, (-.015 * lado, 0, 0), FERRO, "X", 24)
    partes = [aro, disco_f, cilindro(f"{nome}_cubo", .068, .052, .095, (.032 * lado, 0, 0), OURO, "X", 16)]
    for i in range(5):
        a = i * 2 * math.pi / 5.0
        partes.append(bloco(f"{nome}_raio_{i}", (.042, .036, .145), (.026 * lado, math.cos(a) * .085, math.sin(a) * .085), ACO, .006, 1, rot=(a, 0, 0)))
    j = juntar(partes, f"{nome}_mesh"); j.parent = piv
    return piv


def criar_foguete_barril(nome, loc, rot, lado):
    piv = vazio(nome, loc, rot=rot)
    # Barril de madeira com aros de ferro, suporte em L, asas vermelhas/ouro estilo DKC e bocal oco!
    perf = [(-.38, .13), (-.24, .21), (0.0, .24), (.24, .21), (.35, .14), (.49, .21), (.49, .165), (.32, .125), (.32, .01)]
    barril = revolucao(f"{nome}_corpo", perf, [MAD, FERRO, BRE], seg=22, eixo="Y", fechado=True)
    for f in barril.data.polygons:
        c = f.center
        if c.y > .33 and math.hypot(c.x, c.z) < .135: f.material_index = 2
        elif abs(c.y) > .33: f.material_index = 1
        else: f.material_index = 0
    partes = [
        barril,
        cilindro(f"{nome}_aro1", .23, .23, .042, (0, -.20, 0), FERRO, "Y", 22),
        cilindro(f"{nome}_aro2", .23, .23, .042, (0, .20, 0), FERRO, "Y", 22),
        bloco(f"{nome}_suporte", (.18, .22, .08), (0, -.04, -.21), FERRO, .008, 1),
        bloco(f"{nome}_asa_top", (.032, .24, .18), (0, .22, .26), CORAL, .008, 1, rot=(-.28, 0, 0)),
        bloco(f"{nome}_asa_lat", (.18, .24, .032), (.26 * lado, .22, 0), CORAL, .008, 1, rot=(0, 0, -.25 * lado)),
        esfera(f"{nome}_chama", .09, (0, .37, 0), FOGO, (1, 1.15, 1)),
    ]
    j = juntar(partes, f"{nome}_mesh"); j.parent = piv
    return piv


def criar_alavanca():
    piv = vazio("alavanca", (0, -.72, .45))
    p = juntar([
        tubo("haste", [(0, 0, 0), (0, -.04, .28)], .018, ACO, seg=8),
        tubo("barra_t", [(-.14, -.04, .28), (.14, -.04, .28)], .018, OURO, seg=8),
        esfera("punho_l", .030, (-.15, -.04, .28), CORAL),
        esfera("punho_r", .030, (.15, -.04, .28), CORAL),
    ], "alavanca_mesh")
    p.parent = piv
    return piv


def criar_canhao():
    base = vazio("canhao_base", (-.52, .18, .78))
    sup = juntar([
        cilindro("c_ped", .062, .072, .12, (0, 0, -.04), OURO, "Z", 14),
        bloco("c_garfo", (.14, .06, .10), (0, 0, .04), OURO, .008, 1),
    ], "canhao_suporte")
    sup.parent = base
    piv_c = vazio("canhao_cano", (0, 0, .09), pai=base, rot=(math.radians(-6), 0, 0))
    cano = revolucao("c_tubo", [(.16, .048), (.10, .072), (-.06, .070), (-.26, .056), (-.33, .078), (-.33, .050), (-.12, .036)], TURQ, seg=20, eixo="Y", fechado=True)
    boca = cilindro("c_boca", .080, .080, .042, (0, -.32, 0), OURO, "Y", 20)
    cinta = cilindro("c_cinta", .076, .076, .032, (0, -.08, 0), OURO, "Y", 20)
    tanque = cilindro("c_tanque", .036, .036, .13, (-.072, .03, .03), FOGO, "Y", 14)
    j = juntar([cano, boca, cinta, tanque], "canhao_cano_mesh"); j.parent = piv_c
    return base


# ---------------------------------------------------------------- MONTAGEM FINAL
casco = juntar(criar_carroceria(), "carroceria")
criar_roda("roda_fe", (.54, -.56, .20), 1)
criar_roda("roda_fd", (-.54, -.56, .20), -1)
criar_roda("roda_te", (.54, .48, .20), 1)
criar_roda("roda_td", (-.54, .48, .20), -1)
criar_foguete_barril("foguete_esq", (.60, .92, .64), (math.radians(-8), 0, math.radians(-10)), 1)
criar_foguete_barril("foguete_dir", (-.60, .92, .64), (math.radians(-8), 0, math.radians(10)), -1)
criar_alavanca()
criar_canhao()

vazio("ancora_piloto", (0, -.36, .42))
vazio("ancora_copiloto", (0, .38, .50))


def tris():
    dg = bpy.context.evaluated_depsgraph_get(); n = 0
    for o in sc.objects:
        if o.type == "MESH":
            me = o.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); n += len(me.loop_triangles)
            o.evaluated_get(dg).to_mesh_clear()
    return n


print("VAGONETE triangulos", tris())
bpy.ops.export_scene.gltf(
    filepath=SAIDA, export_format="GLB", export_apply=True, export_yup=True,
    export_cameras=False, export_lights=False, export_image_format="AUTO",
)
print("VAGONETE exportado", SAIDA)

if PREVIA:
    sc.render.engine = "BLENDER_EEVEE"; sc.render.resolution_x, sc.render.resolution_y = 960, 640
    sc.view_settings.view_transform = "AgX"
    w = bpy.data.worlds.new("selva"); w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (.48, .76, .88, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 1.25; sc.world = w
    chao = bpy.data.objects.new("chao", bpy.data.meshes.new("chao"))
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=10); bm.to_mesh(chao.data); bm.free()
    chao.data.materials.append(mat("trilho_chao", 0x3D6D42, .85)); sc.collection.objects.link(chao)
    luz = bpy.data.objects.new("sol", bpy.data.lights.new("sol", "SUN")); luz.data.energy = 4.2
    luz.rotation_euler = (math.radians(46), 0, math.radians(-38)); sc.collection.objects.link(luz)
    alvo = vazio("alvo", (0, -.05, .52)); cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.lens = 42; sc.collection.objects.link(cam); sc.camera = cam
    t = cam.constraints.new("TRACK_TO"); t.target, t.track_axis, t.up_axis = alvo, "TRACK_NEGATIVE_Z", "UP_Y"
    for nome, pos in (("frente", (-2.4, -3.4, 1.5)), ("tras", (2.4, 3.6, 1.6)), ("lado", (4.0, -.05, .85)), ("cima", (.01, -.05, 4.4))):
        cam.location = pos; sc.render.filepath = f"{PREVIA}_{nome}.png"; bpy.ops.render.render(write_still=True)
    print("VAGONETE previas", PREVIA)
