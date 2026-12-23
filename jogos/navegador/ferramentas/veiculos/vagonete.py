"""Vagonete-foguete (Veículo 4): carrinho de mina com barris-foguete duplos e lançador lateral
para o Mar de Âmbar (inspirado em Donkey Kong Country: Tropical Freeze + It Takes Two).
1 unidade = 1 metro. Frente no Blender = -Y (glTF -> +Z). Base das rodas nos trilhos em z = 0.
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


def texturas_madeira_barril():
    W, H = 256, 256
    u = np.broadcast_to(np.linspace(0, 1, W, endpoint=False)[None, :], (H, W))
    v = np.broadcast_to(np.linspace(0, 1, H)[:, None], (H, W))
    faixa = (u * 8.0) % 1.0
    id_t = np.floor(u * 8.0)
    veio = np.sin(u * 42.0 + id_t * 1.9 + .4 * np.sin(v * math.pi * 4.0 + id_t)) * .5 + .5
    fresta = np.clip(np.minimum(faixa, 1.0 - faixa) / .042, 0.0, 1.0)
    tom = (.74 + .26 * veio) * (.30 + .70 * fresta) * (.88 + .12 * np.sin(id_t * 2.1))
    base = np.array(linear(0x9C5928), dtype=np.float32)
    lin = base[None, None, :] * tom[..., None]
    srgb = np.where(lin <= .0031308, lin * 12.92, 1.055 * (np.maximum(lin, 1e-6) ** (1 / 2.4)) - .055)
    alb = np.empty((H, W, 4), dtype=np.float32)
    alb[..., :3] = srgb
    alb[..., 3] = 1.0
    nrm = normal_de_altura(.25 * veio + .75 * fresta, 2.2)
    return img_de_array("barril_alb", alb, "sRGB"), img_de_array("barril_nrm", nrm, "Non-Color")


IMG_MAD_A, IMG_MAD_N = texturas_madeira_barril()


def mat(nome, hexa, rug=.35, met=0.0, coat=0.0, emite=None, forca=2.5, alb=None, nrm=None):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*linear(hexa), 1)
    b.inputs["Roughness"].default_value = rug
    b.inputs["Metallic"].default_value = met
    if coat > 0:
        b.inputs["Coat Weight"].default_value = coat
        b.inputs["Coat Roughness"].default_value = .07
    if emite is not None:
        b.inputs["Emission Color"].default_value = (*linear(emite), 1)
        b.inputs["Emission Strength"].default_value = forca
    if alb is not None:
        t = m.node_tree.nodes.new("ShaderNodeTexImage")
        t.image = alb
        m.node_tree.links.new(t.outputs["Color"], b.inputs["Base Color"])
    if nrm is not None:
        t = m.node_tree.nodes.new("ShaderNodeTexImage")
        t.image = nrm
        nm = m.node_tree.nodes.new("ShaderNodeNormalMap")
        m.node_tree.links.new(t.outputs["Color"], nm.inputs["Color"])
        m.node_tree.links.new(nm.outputs["Normal"], b.inputs["Normal"])
    return m


MAD = mat("madeira_mina", 0x9C5928, .48, 0.0, coat=.15, alb=IMG_MAD_A, nrm=IMG_MAD_N)
FERRO = mat("ferro_rebitado", 0x3A434F, .36, .82, .1)
ACO = mat("aco_polido", 0xB8C3CF, .18, .94)
CORAL = mat("tinta_vermelha", 0xE23D2B, .26, .08, .65)
OURO = mat("latao_mina", 0xEBB32A, .20, .90, .4)
TURQ = mat("canhao_turquesa", 0x1A948A, .24, .12, .6)
COURO = mat("couro_assento", 0x452A18, .62)
FOGO = mat("fogo_barril", 0xFF9C2A, .12, 0.0, .5, emite=0xFF5D1A, forca=4.5)
LAN = mat("lanterna_mina", 0xFFF0AD, .10, 0.0, .8, emite=0xFFC845, forca=3.2)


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


def garantir_uv(ob):
    if not ob.data.uv_layers:
        uv = ob.data.uv_layers.new(name="UVMap")
        uv.active = uv.active_render = True
        for l in ob.data.loops:
            v = ob.data.vertices[l.vertex_index].co
            uv.data[l.index].uv = (v.x * .5 + .5, v.y * .5 + .5)


def juntar(partes, nome):
    for o in partes:
        if o.modifiers:
            fixar(o)
        garantir_uv(o)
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
    cu.bevel_resolution = 1 if seg > 6 else 0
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


def bloco(nome, dim, loc, m, bisel=.014, seg=1, rot=(0, 0, 0)):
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


def revolucao(nome, perfil, m, seg=20, eixo="Y", fechado=True):
    bm = bmesh.new()
    th = np.linspace(0, 2 * math.pi, seg, endpoint=False)
    aneis = []
    for ax, r in perfil:
        r = max(1e-4, r)
        if eixo == "Y":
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
        bm.faces.new(verts[0][::-1])
        bm.faces.new(verts[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = novo(nome, bm, m)
    suavizar(ob)
    return ob


# ---------------------------------------------------------------- 1. CAÇAMBA DE MINA + CHASSI + PARA-CHOQUE
def criar_carroceria():
    partes = []
    # Caçamba trapezoidal aberta em cima (alargando para cima) em madeira com aro de ferro e listra coral
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    y_f, y_t = -1.02, .94
    x_bf, x_bt = .42, .45
    x_tf, x_tt = .56, .58
    z_b, z_t, esp = .24, .78, .07
    # Pontos externos (base 0..3, topo 4..7) e internos (piso 8..11, topo_in 12..15)
    pts = [
        (-x_bf, y_f, z_b), (x_bf, y_f, z_b), (x_bt, y_t, z_b), (-x_bt, y_t, z_b),
        (-x_tf, y_f - .08, z_t), (x_tf, y_f - .08, z_t), (x_tt, y_t + .06, z_t), (-x_tt, y_t + .06, z_t),
        (-x_bf + esp, y_f + esp, z_b + .06), (x_bf - esp, y_f + esp, z_b + .06), (x_bt - esp, y_t - esp, z_b + .06), (-x_bt + esp, y_t - esp, z_b + .06),
        (-x_tf + esp, y_f - .01, z_t), (x_tf - esp, y_f - .01, z_t), (x_tt - esp, y_t - .01, z_t), (-x_tt + esp, y_t - .01, z_t),
    ]
    vs = [bm.verts.new(p) for p in pts]
    for a, b, c, d, mi in (
        (0, 1, 5, 4, 0), (1, 2, 6, 5, 0), (2, 3, 7, 6, 0), (3, 0, 4, 7, 0),
        (3, 2, 1, 0, 1),
        (4, 5, 13, 12, 2), (5, 6, 14, 13, 2), (6, 7, 15, 14, 2), (7, 4, 12, 15, 2),
        (12, 13, 9, 8, 0), (13, 14, 10, 9, 0), (14, 15, 11, 10, 0), (15, 12, 8, 11, 0),
        (8, 9, 10, 11, 0),
    ):
        f = bm.faces.new((vs[a], vs[b], vs[c], vs[d]))
        f.material_index = mi
        for loop in f.loops:
            v = loop.vert.co
            loop[uv].uv = ((v.x + v.y) * .45 + .5, v.z * .8 + .2)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    cac = novo("cacamba", bm, [MAD, FERRO, CORAL])
    biselar(cac, .012, 1)
    partes.append(cac)

    # Tiras metálicas de reforço lateral inclinadas para fora (sem atravessar paredes nem rodas)
    for yy in (-.88, -.04, .82):
        for sg in (-1, 1):
            w_m = .53
            partes.append(bloco(f"cinta_{sg}_{yy}", (.032, .075, .50), (sg * w_m, yy, .51), FERRO, .006, 1, rot=(0, sg * .24, 0)))
            partes.append(esfera(f"rebite_t_{sg}_{yy}", .022, (sg * (w_m + .065), yy, .70), OURO))
            partes.append(esfera(f"rebite_b_{sg}_{yy}", .022, (sg * (w_m - .055), yy, .32), OURO))

    # Chassi de ferro inferior + 2 eixos largos entre as rodas
    partes.append(bloco("chassi_base", (.84, 1.88, .12), (0, -.04, .21), FERRO, .014, 1))
    for ey in (-.56, .48):
        partes.append(cilindro(f"eixo_{ey}", .052, .052, 1.06, (0, ey, .20), ACO, "X", 14))

    # Para-choque dianteiro em "V" ancorado no chassi + farol de mina dourado
    partes.append(tubo("quebra_mato", [(-.42, -.92, .22), (0, -1.30, .17), (.42, -.92, .22)], .046, OURO, seg=8))
    partes.append(tubo("quebra_mato_topo", [(-.40, -.95, .38), (0, -1.20, .33), (.40, -.95, .38)], .026, FERRO, seg=8))
    partes.append(cilindro("farol_corpo", .085, .10, .14, (0, -1.16, .64), OURO, "Y", 14))
    partes.append(esfera("farol_vidro", .082, (0, -1.23, .64), LAN, (1, .65, 1)))

    # Bancos acolchoados (piloto na frente y=-0.38, copiloto um degrau acima atrás y=+0.36!)
    partes.append(bloco("banco_p1", (.44, .38, .10), (0, -.36, .34), COURO, .035, 2))
    partes.append(bloco("encosto_p1", (.42, .09, .26), (0, -.18, .47), COURO, .03, 2, rot=(-.14, 0, 0)))
    partes.append(bloco("banco_p2", (.44, .38, .10), (0, .38, .42), COURO, .035, 2))
    partes.append(bloco("encosto_p2", (.42, .09, .28), (0, .57, .56), COURO, .03, 2, rot=(-.14, 0, 0)))
    return partes


def criar_roda(nome, loc, lado):
    piv = vazio(nome, loc)
    # Roda de aço com flange interna encaixando no trilho (raio base 0.20 m -> centro em z=0.20)
    r_pneu, fl = .20, .24
    perf = [
        (-.055 * lado, .12), (-.055 * lado, fl), (-.032 * lado, fl), (-.028 * lado, r_pneu),
        (.052 * lado, r_pneu), (.052 * lado, .10),
    ]
    bm = bmesh.new()
    th = np.linspace(0, 2 * math.pi, 28, endpoint=False)
    aneis = [[(ax, math.cos(a) * r, math.sin(a) * r) for a in th] for ax, r in perf]
    verts = [[bm.verts.new(p) for p in anel] for anel in aneis]
    for r in range(len(aneis) - 1):
        for c in range(28):
            cn = (c + 1) % 28
            bm.faces.new((verts[r][c], verts[r][cn], verts[r + 1][cn], verts[r + 1][c]))
    bm.faces.new(verts[0][::-1]); bm.faces.new(verts[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    disco = novo(f"{nome}_aro", bm, ACO)
    suavizar(disco)
    calota = cilindro(f"{nome}_cubo", .075, .055, .06, (.055 * lado, 0, 0), OURO, "X", 12)
    j = juntar([disco, calota], f"{nome}_mesh")
    j.parent = piv
    return piv


def criar_foguete_barril(nome, loc, rot):
    piv = vazio(nome, loc, rot=rot)
    # Barril abaulado de madeira com aros de ferro e bocal cônico soltando chama
    perf = [
        (-.36, .14), (-.24, .21), (0.0, .235), (.24, .21), (.36, .14),
        (.48, .20), (.48, .15), (.34, .11),
    ]
    barril = revolucao(f"{nome}_corpo", perf, [MAD, FERRO], seg=18, eixo="Y", fechado=True)
    for f in barril.data.polygons:
        c = f.center.y
        f.material_index = 1 if abs(c) > .34 else 0
    # Aros de ferro apertando o barril + cintas douradas + chama interna
    partes = [
        barril,
        cilindro(f"{nome}_aro1", .225, .225, .04, (0, -.20, 0), FERRO, "Y", 18),
        cilindro(f"{nome}_aro2", .225, .225, .04, (0, .20, 0), FERRO, "Y", 18),
        bloco(f"{nome}_suporte", (.16, .18, .08), (0, -.04, -.20), FERRO, .008, 1),
        esfera(f"{nome}_chama", .12, (0, .40, 0), FOGO, (1, 1.15, 1)),
    ]
    j = juntar(partes, f"{nome}_mesh")
    j.parent = piv
    return piv


def criar_alavanca():
    piv = vazio("alavanca", (0, -.74, .44))
    p = juntar([
        tubo("haste", [(0, 0, 0), (0, -.04, .30)], .018, FERRO, seg=8),
        tubo("barra_t", [(-.13, -.04, .30), (.13, -.04, .30)], .018, OURO, seg=8),
        esfera("punho_l", .028, (-.14, -.04, .30), CORAL),
        esfera("punho_r", .028, (.14, -.04, .30), CORAL),
    ], "alavanca_mesh")
    p.parent = piv
    return piv


def criar_canhao():
    base = vazio("canhao_base", (-.50, .18, .74))
    sup = juntar([
        cilindro("c_ped", .06, .07, .12, (0, 0, -.04), OURO, "Z", 12),
        bloco("c_garfo", (.14, .06, .10), (0, 0, .04), OURO, .008, 1),
    ], "canhao_suporte")
    sup.parent = base

    piv_c = vazio("canhao_cano", (0, 0, .09), pai=base, rot=(math.radians(-6), 0, 0))
    cano = revolucao("c_tubo", [(.14, .048), (.10, .070), (-.06, .068), (-.26, .054), (-.32, .074), (-.32, .048), (-.12, .036)], TURQ, seg=16, eixo="Y", fechado=True)
    boca = cilindro("c_boca", .076, .076, .04, (0, -.31, 0), OURO, "Y", 16)
    j = juntar([cano, boca], "canhao_cano_mesh")
    j.parent = piv_c
    return base


# ---------------------------------------------------------------- MONTAGEM FINAL
casco = juntar(criar_carroceria(), "carroceria")
criar_roda("roda_fe", (.54, -.56, .20), 1)
criar_roda("roda_fd", (-.54, -.56, .20), -1)
criar_roda("roda_te", (.54, .48, .20), 1)
criar_roda("roda_td", (-.54, .48, .20), -1)
criar_foguete_barril("foguete_esq", (.58, .92, .64), (math.radians(-8), 0, math.radians(-10)))
criar_foguete_barril("foguete_dir", (-.58, .92, .64), (math.radians(-8), 0, math.radians(10)))
criar_alavanca()
criar_canhao()

vazio("ancora_piloto", (0, -.36, .42))
vazio("ancora_copiloto", (0, .38, .50))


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


print("VAGONETE triangulos", tris())
bpy.ops.export_scene.gltf(
    filepath=SAIDA, export_format="GLB", export_apply=True, export_yup=True,
    export_cameras=False, export_lights=False, export_image_format="AUTO",
)
print("VAGONETE exportado", SAIDA)

if PREVIA:
    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x, sc.render.resolution_y = 960, 640
    sc.view_settings.view_transform = "AgX"
    w = bpy.data.worlds.new("selva")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (.48, .76, .88, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 1.25
    sc.world = w
    chao = bpy.data.objects.new("chao", bpy.data.meshes.new("chao"))
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=10); bm.to_mesh(chao.data); bm.free()
    chao.data.materials.append(mat("trilho_chao", 0x3D6D42, .85))
    sc.collection.objects.link(chao)
    luz = bpy.data.objects.new("sol", bpy.data.lights.new("sol", "SUN"))
    luz.data.energy = 4.2
    luz.rotation_euler = (math.radians(46), 0, math.radians(-38))
    sc.collection.objects.link(luz)
    alvo = vazio("alvo", (0, -.05, .52))
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.lens = 42
    sc.collection.objects.link(cam)
    sc.camera = cam
    t = cam.constraints.new("TRACK_TO")
    t.target, t.track_axis, t.up_axis = alvo, "TRACK_NEGATIVE_Z", "UP_Y"
    for nome, pos in (("frente", (-2.4, -3.4, 1.5)), ("tras", (2.4, 3.6, 1.6)), ("lado", (4.0, -.05, .85)), ("cima", (.01, -.05, 4.4))):
        cam.location = pos
        sc.render.filepath = f"{PREVIA}_{nome}.png"
        bpy.ops.render.render(write_still=True)
    print("VAGONETE previas", PREVIA)
