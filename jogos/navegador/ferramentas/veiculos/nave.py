"""Nave-estrela (Veículo 3, refinada no nível do Kart 6): voo cooperativo no Mar de Âmbar.
Pintura automotiva marfim/cobalto/coral, cabine acolchoada com costura PBR, painel duplo
com mostradores acesos, emblema estrela dourada na proa e asas, para-brisa com moldura
metálica, turbinas com palhetas, difusores abertos, condutos de cobre e asas com pods laser.
1 unidade = 1 metro. Frente no Blender = -Y (glTF -> +Z).
Uso: blender -b --factory-startup --python-exit-code 1 --python jogos/navegador/ferramentas/veiculos/nave.py -- saida.glb [prefixo_previas]
Nós: casco, leme_l, leme_r, turbina_esq, turbina_dir, torre_base, torre_cano, giro_estrela, ancora_piloto, ancora_copiloto."""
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
def texturas_painel():
    W, H = 512, 512
    u = np.broadcast_to(np.linspace(0, 1, W, endpoint=False)[None, :], (H, W))
    v = np.broadcast_to(np.linspace(0, 1, H)[:, None], (H, W))
    lu = np.clip(np.minimum((u * 4) % 1.0, 1.0 - (u * 4) % 1.0) / .015, .74, 1.0)
    lv = np.clip(np.minimum((v * 5) % 1.0, 1.0 - (v * 5) % 1.0) / .015, .76, 1.0)
    rebite = np.exp(-((((u * 4) % 1.0 - .05) ** 2 + ((v * 5) % 1.0 - .05) ** 2) / .00025)) * .12
    h = .65 * (lu * lv) + rebite
    lin = np.array(linear(0xF6F1E3), dtype=np.float32)[None, None, :] * (lu * lv)[..., None]
    srgb = np.where(lin <= .0031308, lin * 12.92, 1.055 * (np.maximum(lin, 1e-6) ** (1 / 2.4)) - .055)
    alb = np.empty((H, W, 4), dtype=np.float32); alb[..., :3] = srgb; alb[..., 3] = 1.0
    return img_de_array("nave_p_alb", alb, "sRGB"), img_de_array("nave_p_nrm", normal_de_altura(h, 1.6), "Non-Color")


def texturas_banco():
    W, H = 256, 256
    u = np.broadcast_to(np.linspace(0, 1, W, endpoint=False)[None, :], (H, W))
    v = np.broadcast_to(np.linspace(0, 1, H)[:, None], (H, W))
    rng = np.random.default_rng(29)
    grao = rng.normal(0, .05, (H, W))
    faixas = np.abs(np.sin(v * math.pi * 6.0)) ** .45
    cost = 1.0 - .55 * np.exp(-(((u - .5) % .25 - .125) / .008) ** 2)
    altura = grao + .35 * faixas * cost
    alb = np.zeros((H, W, 4), dtype=np.float32)
    base = np.array([.055, .078, .14])
    alb[..., :3] = base[None, None, :] * (.84 + .22 * faixas)[..., None]
    ponto = (np.abs(np.sin(v * math.pi * 6.0)) < .06) & (np.sin(u * math.pi * 48.0) > 0)
    alb[ponto, :3] = [.82, .64, .22]
    alb[..., 3] = 1.0
    rug = np.zeros((H, W, 4), dtype=np.float32)
    rug[..., 0] = rug[..., 1] = rug[..., 2] = .60 + .18 * (1 - faixas) + grao * .2
    rug[..., 3] = 1.0
    return img_de_array("n_ban_a", alb, "sRGB"), img_de_array("n_ban_n", normal_de_altura(altura, 1.8), "Non-Color"), img_de_array("n_ban_r", rug, "Non-Color")


def textura_mostrador():
    W, H = 256, 256
    x = np.broadcast_to(np.linspace(-1, 1, W)[None, :], (H, W))
    y = np.broadcast_to(np.linspace(-1, 1, H)[:, None], (H, W))
    r = np.hypot(x, y); ang = np.arctan2(y, x)
    alb = np.full((H, W, 4), [.03, .06, .11, 1.0], dtype=np.float32)
    alb[(r < .82) & (r > .20), :3] = [.06, .18, .30]
    alb[(r < .78) & (r > .64) & (ang > -.5) & (ang < .4), :3] = [.92, .45, .12]
    for k in range(9):
        a = -2.3 + k * .58
        da = np.abs(np.arctan2(np.sin(ang - a), np.cos(ang - a)))
        alb[(r < .78) & (r > .58) & (da < .04), :3] = [.75, .98, 1.0]
    alb[(r < .68) & (np.abs(np.arctan2(np.sin(ang - .55), np.cos(ang - .55))) < .05), :3] = [1.0, .82, .22]
    return img_de_array("n_dial_a", alb, "sRGB")


IMG_PA, IMG_PN = texturas_painel()
IMG_BA, IMG_BN, IMG_BR = texturas_banco()
IMG_DIAL = textura_mostrador()


def mat(nome, hexa, rug=.28, met=.1, coat=.5, emite=None, forca=2.5, alb=None, nrm=None, rug_img=None, uv_scale=1.0, alpha=1.0):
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
    if alpha < 1.0:
        b.inputs["Alpha"].default_value = alpha
        m.blend_method = "BLEND"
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


BRANCO = mat("fuselagem_marfim", 0xF6F1E3, .20, .14, .82, alb=IMG_PA, nrm=IMG_PN)
AZUL = mat("azul_cosmo", 0x1652C8, .18, .22, .85)
CORAL = mat("coral_estelar", 0xE23628, .20, .12, .78)
OURO = mat("ouro_estelar", 0xF5BE24, .18, .92, .5)
COBRE = mat("cobre_conduto", 0xC86A34, .22, .88, .2)
CRO = mat("cromo_nave", 0xE4ECF5, .12, .96)
MOT = mat("motor_gunmetal", 0x222833, .34, .75)
BRE = mat("interior_escape", 0x05070B, .90)
BANCO = mat("assento_costurado", 0x1D2842, .60, alb=IMG_BA, nrm=IMG_BN, rug_img=IMG_BR, uv_scale=3.0)
DIAL = mat("painel_nave", 0xFFFFFF, .15, 0.0, .8, alb=IMG_DIAL, emite=0x7AE4FF, forca=.65)
TURQ_LUZ = mat("propulsor_ciano", 0x72F4FF, .12, 0.0, .6, emite=0x3CE5FF, forca=4.5)
AMBAR_LUZ = mat("nucleo_ambar", 0xFFE680, .12, 0.0, .6, emite=0xFFB624, forca=4.0)
VISOR = mat("visor_cristal", 0x9BE7FF, .06, 0.0, .95, emite=0x165578, forca=.30, alpha=.74)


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
            v = ob.data.vertices[l.vertex_index].co; uv.data[l.index].uv = (v.x * .4 + .5, v.y * .4 + .5)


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


def tubo(nome, pts, raio, m, seg=10, fechado=False):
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


def esfera(nome, r, loc, m, escala=(1, 1, 1), u=14, v=10):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=r)
    for vt in bm.verts: vt.co.x *= escala[0]; vt.co.y *= escala[1]; vt.co.z *= escala[2]
    ob = novo(nome, bm, m, loc); suavizar(ob); return ob


def estrela(nome, r_ext, esp, loc, m, rot=(0, 0, 0)):
    bm = bmesh.new()
    top = bm.verts.new((0, 0, esp * .6)); bot = bm.verts.new((0, 0, -esp * .4))
    anel = []
    for k in range(10):
        a = k * math.pi / 5.0 + math.pi / 2.0
        r = r_ext if k % 2 == 0 else r_ext * .44
        anel.append(bm.verts.new((math.cos(a) * r, math.sin(a) * r, 0)))
    for k in range(10):
        kn = (k + 1) % 10
        bm.faces.new((top, anel[k], anel[kn])); bm.faces.new((bot, anel[kn], anel[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = novo(nome, bm, m, loc); ob.rotation_euler = rot; return ob


def revolucao(nome, perfil, m, seg=24, eixo="Y", fechado=True):
    bm = bmesh.new(); th = np.linspace(0, 2 * math.pi, seg, endpoint=False)
    aneis = [[(math.cos(a) * max(1e-4, r), ax, math.sin(a) * max(1e-4, r)) for a in th] for ax, r in perfil]
    verts = [[bm.verts.new(p) for p in anel] for anel in aneis]
    for r in range(len(aneis) - 1):
        for c in range(seg):
            cn = (c + 1) % seg
            bm.faces.new((verts[r][c], verts[r][cn], verts[r + 1][cn], verts[r + 1][c]))
    if fechado: bm.faces.new(verts[0][::-1]); bm.faces.new(verts[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = novo(nome, bm, m); suavizar(ob); return ob


# ---------------------------------------------------------------- 1. FUSELAGEM + PAINEL + ASAS DETALHADAS
def criar_casco():
    partes = []
    ts = np.linspace(0, 1, 28)
    bm = bmesh.new(); uv = bm.loops.layers.uv.new("UVMap")
    aneis = []; NU = 20
    for t in ts:
        yy = -1.96 + 3.34 * t; s = math.sin(t * math.pi)
        rx = .15 + .54 * (s ** .68); rz = .13 + .36 * (s ** .72)
        zc = .05 + .08 * s
        raw_f = (t - .26) / .52
        u_f = math.sin(max(0.0, min(1.0, raw_f)) * math.pi)
        fenda = u_f * u_f * (3.0 - 2.0 * u_f) if .26 <= t <= .78 else 0.0
        span = math.pi * (1.0 - .28 * fenda)
        row = []
        for a in np.linspace(-span, span, NU):
            row.append(bm.verts.new((math.sin(a) * rx, yy, zc - math.cos(a) * rz * (.70 if math.cos(a) > 0 else 1.0))))
        aneis.append(row)

    for r in range(len(ts) - 1):
        t0 = ts[r]
        for c in range(NU - 1):
            f = bm.faces.new((aneis[r][c], aneis[r][c + 1], aneis[r + 1][c + 1], aneis[r + 1][c]))
            f.material_index = 2 if t0 < .13 else (1 if (c <= 2 or c >= NU - 4) else 0)
            for loop in f.loops: loop[uv].uv = (loop.vert.co.x * .4 + .5, loop.vert.co.y * .32 + .5)
    for r in range(len(ts) - 1):
        if abs(aneis[r][0].co.x - aneis[r][-1].co.x) > .08:
            ft = bm.faces.new((aneis[r][-1], aneis[r][0], aneis[r + 1][0], aneis[r + 1][-1]))
            ft.material_index = 3 if .24 < ts[r] < .75 else 0
            for loop in ft.loops: loop[uv].uv = (loop.vert.co.x * .4 + .5, loop.vert.co.y * .32 + .5)
    bm.faces.new(aneis[0][::-1]).material_index = 2; bm.faces.new(aneis[-1]).material_index = 3
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    corpo = novo("casco_corpo", bm, [BRANCO, AZUL, CORAL, MOT]); suavizar(corpo); partes.append(corpo)

    # Emblema estrelado elevado no capô dianteiro + farol âmbar encastoado + friso central cromado
    partes.append(cilindro("badge_base", .17, .17, .035, (0, -1.36, .435), BRANCO, "Z", 18, rot=(.22, 0, 0)))
    partes.append(cilindro("badge_aro", .188, .188, .026, (0, -1.36, .430), OURO, "Z", 18, rot=(.22, 0, 0)))
    partes.append(estrela("badge_estrela", .125, .036, (0, -1.36, .456), OURO, rot=(.22, 0, 0)))
    partes.append(cilindro("bico_aro", .135, .165, .12, (0, -1.90, .05), OURO, "Y", 18))
    partes.append(esfera("bico_luz", .125, (0, -1.98, .05), AMBAR_LUZ, (1, 1.35, 1)))
    partes.append(tubo("friso_proa", [(0, -1.84, .21), (0, -1.52, .35)], .016, CRO, seg=8))

    # Moldura dourada do cockpit + para-brisa cristal encaixado sobre moldura cromada limpa
    partes.append(tubo("aro_cockpit", [
        (.36, -.96, .44), (.46, -.45, .45), (.44, .45, .46), (0, .68, .47),
        (-.44, .45, .46), (-.46, -.45, .45), (-.36, -.96, .44), (0, -1.10, .43),
    ], .032, OURO, seg=10, fechado=True))
    bm_v = bmesh.new(); vs = []
    for y_o, z_o, sc_x in ((-1.08, .435, .39), (-.78, .66, .36)):
        vs.append([bm_v.verts.new((math.sin(a) * sc_x, y_o, z_o + .065 * math.cos(a))) for a in np.linspace(-1.22, 1.22, 11)])
    for c in range(10): bm_v.faces.new((vs[0][c], vs[0][c + 1], vs[1][c + 1], vs[1][c]))
    bmesh.ops.recalc_face_normals(bm_v, faces=bm_v.faces)
    vis = novo("visor_frente", bm_v, VISOR)
    s_v = vis.modifiers.new("esp", "SOLIDIFY"); s_v.thickness = .012
    fixar(vis); suavizar(vis); partes.append(vis)
    partes.append(tubo("visor_base_aro", [(math.sin(a) * .39, -1.08, .44 + .065 * math.cos(a)) for a in np.linspace(-1.22, 1.22, 9)], .015, CRO, seg=8))
    partes.append(tubo("visor_aro", [(math.sin(a) * .36, -.78, .66 + .065 * math.cos(a)) for a in np.linspace(-1.22, 1.22, 9)], .014, CRO, seg=8))

    # Painéis com mostradores acesos + bancos costurados estilo Kart 6 + apoios de cabeça + manetes
    for py, pz, esc in ((-.56, .20, .92), (.18, .28, 1.0)):
        partes.append(bloco(f"banco_{py}", (.44 * esc, .40 * esc, .10), (0, py, pz), BANCO, .038, 2))
        partes.append(bloco(f"encosto_{py}", (.42 * esc, .10, .32), (0, py + .19, pz + .16), BANCO, .032, 2, rot=(-.16, 0, 0)))
        partes.append(bloco(f"enc_topo_{py}", (.24, .09, .14), (0, py + .22, pz + .36), CORAL, .028, 2, rot=(-.12, 0, 0)))
        for gx in (-.09, .09):
            partes.append(cilindro(f"ilhós_{py}_{gx}", .022, .022, .025, (gx, py + .20, pz + .19), OURO, "Y", 10))
    # Console de instrumentos duplo (piloto com 2 mostradores; copiloto com radar!)
    partes.append(bloco("console_p1", (.34, .18, .22), (0, -.84, .34), MOT, .020, 1, rot=(.35, 0, 0)))
    for dx in (-.09, .09):
        c_d = cilindro(f"dial_p1_{dx}", .058, .058, .022, (dx, -.76, .43), DIAL, "Y", 16, rot=(.42, 0, 0))
        uv_d = c_d.data.uv_layers.new(name="UVMap")
        for l in c_d.data.loops:
            vt = c_d.data.vertices[l.vertex_index].co; uv_d.data[l.index].uv = (vt.x / .12 + .5, vt.z / .12 + .5)
        partes.append(c_d)
        partes.append(cilindro(f"dial_aro_{dx}", .062, .062, .016, (dx, -.77, .428), OURO, "Y", 16, rot=(.42, 0, 0)))
    partes.append(tubo("manche_p1", [(0, -.82, .25), (0, -.76, .48)], .018, CRO, seg=8))
    partes.append(tubo("guidao_p1", [(-.14, -.76, .48), (0, -.79, .49), (.14, -.76, .48)], .017, CORAL, seg=8))

    # Asas delta esculpidas em camadas + borda de ataque metálica + canhões laser nas pontas + winglets + estrela
    for sg in (-1, 1):
        bm_w = bmesh.new(); uv_w = bm_w.loops.layers.uv.new("UVMap")
        pts = [
            (sg * .34, -.28, .05), (sg * .34, .90, .09), (sg * 1.62, 1.08, .15), (sg * 1.50, .30, .11),
            (sg * .34, -.28, -.05), (sg * .34, .90, -.03), (sg * 1.62, 1.08, .06), (sg * 1.50, .30, .02),
        ]
        vs_w = [bm_w.verts.new(p) for p in pts]
        for fvs in ((0, 1, 2, 3), (4, 7, 6, 5), (0, 3, 7, 4), (3, 2, 6, 7), (2, 1, 5, 6), (1, 0, 4, 5)):
            fw = bm_w.faces.new([vs_w[k] for k in fvs])
            fw.material_index = 1 if fvs in ((2, 1, 5, 6), (3, 2, 6, 7)) else 0
            for l in fw.loops: l[uv_w].uv = (abs(l.vert.co.x) * .5, l.vert.co.y * .4 + .5)
        bmesh.ops.recalc_face_normals(bm_w, faces=bm_w.faces)
        asa = novo(f"asa_{sg}", bm_w, [BRANCO, AZUL]); biselar(asa, .016, 1); partes.append(asa)
        # Borda de ataque dourada, pod laser na ponta e estrela azul/ouro na asa
        partes.append(tubo(f"borda_asa_{sg}", [(sg * .46, -.25, .04), (sg * 1.50, .30, .07)], .028, OURO, seg=8))
        partes.append(cilindro(f"pod_asa_{sg}", .072, .055, .64, (sg * 1.62, .56, .14), AZUL, "Y", 14, bisel=.010))
        partes.append(esfera(f"luz_ponta_{sg}", .052, (sg * 1.62, .22, .14), TURQ_LUZ, (1, 1.4, 1)))
        partes.append(bloco(f"winglet_{sg}", (.055, .56, .42), (sg * 1.60, .74, .34), CORAL, .014, 1, rot=(-.24, sg * .30, 0)))
        partes.append(estrela(f"estrela_asa_{sg}", .15, .022, (sg * 1.02, .62, .125), OURO, rot=(0, 0, sg * -.2)))
        # Cauda em V esculpida + condutos de cobre ligando o casco às turbinas
        partes.append(bloco(f"lemao_v_{sg}", (.055, .50, .40), (sg * .62, 1.18, .40), CORAL, .014, 1, rot=(-.28, sg * -.34, 0)))
        partes.append(tubo(f"conduto_cobre_{sg}", [(sg * .24, .82, .26), (sg * .46, .95, .24), (sg * .55, 1.10, .14)], .026, COBRE, seg=8))

    # Reator traseiro detalhado + anel dourado + escapamento ventral
    partes.append(cilindro("nucleo_traseiro", .24, .18, .38, (0, 1.24, .12), MOT, "Y", 18, bisel=.010))
    for i in range(6):
        a = i * math.pi / 3.0
        partes.append(bloco(f"aleta_r_{i}", (.025, .24, .10), (math.cos(a) * .21, 1.20, .12 + math.sin(a) * .21), CRO, .005, 1, rot=(0, a, 0)))
    aro_r = [(math.cos(a) * .40, 1.32, .12 + math.sin(a) * .33) for a in [i * 2 * math.pi / 24 for i in range(24)]]
    partes.append(tubo("anel_reator", aro_r, .026, OURO, seg=10, fechado=True))
    return partes


def criar_aileron(nome, sg):
    piv = vazio(nome, (sg * 1.00, 1.02, .10))
    fl = bloco(f"{nome}_malha", (.90, .24, .05), (0, .12, 0), CORAL, .008, 1)
    fl.parent = piv
    return piv


def criar_turbina(nome, loc):
    piv = vazio(nome, loc)
    # Bocal com boca oca profunda e aro em anel vazado (sem tampa fechando a saída!)
    perf = [(-.46, .10), (-.24, .19), (.14, .18), (.36, .235), (.36, .19), (.08, .155), (.08, .01)]
    corpo = revolucao(f"{nome}_bocal", perf, MOT, seg=24, eixo="Y", fechado=True)
    capa = cilindro(f"{nome}_capa", .195, .185, .36, (0, -.04, 0), AZUL, "Y", 22, bisel=.010)
    aro_pts = [(math.cos(a) * .225, .355, math.sin(a) * .225) for a in np.linspace(0, math.pi * 2, 24, endpoint=False)]
    aro = tubo(f"{nome}_aro", aro_pts, .034, OURO, seg=8, fechado=True)
    breu = cilindro(f"{nome}_fundo", .15, .15, .02, (0, .16, 0), BRE, "Y", 18)
    nucleo = esfera(f"{nome}_brilho", .092, (0, .24, 0), TURQ_LUZ, (1, 1.25, 1))
    # 6 palhetas radiais no difusor
    palhetas = [bloco(f"{nome}_pal_{k}", (.015, .12, .28), (0, .25, 0), CRO, .004, 1, rot=(0, k * math.pi / 3, 0)) for k in range(3)]
    j = juntar([corpo, capa, aro, breu, nucleo, *palhetas], f"{nome}_mesh")
    j.parent = piv
    return piv


def criar_torre_e_giro():
    t_base = vazio("torre_base", (0, .68, .52))
    cup = juntar([
        cilindro("torre_anel", .16, .18, .09, (0, 0, -.02), OURO, "Z", 18),
        esfera("torre_domo", .14, (0, 0, .05), AZUL, (1, 1, .75)),
        cilindro("torre_crista", .05, .03, .06, (0, 0, .14), CRO, "Z", 12),
    ], "torre_base_mesh")
    cup.parent = t_base

    t_cano = vazio("torre_cano", (0, 0, .06), pai=t_base, rot=(math.radians(-6), 0, 0))
    canos = []
    for sg in (-1, 1):
        canos.append(cilindro(f"cano_e_{sg}", .028, .036, .46, (sg * .068, -.21, .02), OURO, "Y", 14))
        canos.append(cilindro(f"cinta_c_{sg}", .040, .040, .05, (sg * .068, -.32, .02), CRO, "Y", 14))
        canos.append(esfera(f"cano_p_{sg}", .034, (sg * .068, -.45, .02), TURQ_LUZ, (1, 1.3, 1)))
    m_cano = juntar(canos, "torre_cano_mesh")
    m_cano.parent = t_cano

    giro = vazio("giro_estrela", (0, 1.05, .54))
    gp = [esfera("giro_centro", .075, (0, 0, 0), AMBAR_LUZ), estrela("giro_est", .22, .05, (0, 0, 0), OURO, rot=(math.pi / 2, 0, 0))]
    gm = juntar(gp, "giro_estrela_mesh")
    gm.parent = giro
    return t_base, giro


# ---------------------------------------------------------------- MONTAGEM FINAL
casco = juntar(criar_casco(), "casco")
criar_aileron("leme_l", 1)
criar_aileron("leme_r", -1)
criar_turbina("turbina_esq", (.55, 1.18, .09))
criar_turbina("turbina_dir", (-.55, 1.18, .09))
criar_torre_e_giro()

vazio("ancora_piloto", (0, -.56, .28))
vazio("ancora_copiloto", (0, .18, .36))


def tris():
    dg = bpy.context.evaluated_depsgraph_get(); n = 0
    for o in sc.objects:
        if o.type == "MESH":
            me = o.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); n += len(me.loop_triangles)
            o.evaluated_get(dg).to_mesh_clear()
    return n


print("NAVE triangulos", tris())
bpy.ops.export_scene.gltf(
    filepath=SAIDA, export_format="GLB", export_apply=True, export_yup=True,
    export_cameras=False, export_lights=False, export_image_format="AUTO",
)
print("NAVE exportada", SAIDA)

if PREVIA:
    sc.render.engine = "BLENDER_EEVEE"; sc.render.resolution_x, sc.render.resolution_y = 960, 640
    sc.view_settings.view_transform = "AgX"
    w = bpy.data.worlds.new("espaco"); w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (.16, .30, .52, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 1.25; sc.world = w
    luz = bpy.data.objects.new("sol", bpy.data.lights.new("sol", "SUN")); luz.data.energy = 4.2
    luz.rotation_euler = (math.radians(48), 0, math.radians(-35)); sc.collection.objects.link(luz)
    alvo = vazio("alvo", (0, -.15, .18)); cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.lens = 40; sc.collection.objects.link(cam); sc.camera = cam
    t = cam.constraints.new("TRACK_TO"); t.target, t.track_axis, t.up_axis = alvo, "TRACK_NEGATIVE_Z", "UP_Y"
    for nome, pos in (("frente", (-2.6, -3.7, 1.4)), ("tras", (2.5, 3.8, 1.5)), ("lado", (4.5, -.1, .75)), ("cima", (.01, -.15, 5.2))):
        cam.location = pos; sc.render.filepath = f"{PREVIA}_{nome}.png"; bpy.ops.render.render(write_still=True)
    print("NAVE previas", PREVIA)
