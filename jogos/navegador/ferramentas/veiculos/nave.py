"""Nave-estrela (Veículo 3): nave espacial cooperativa do Mar de Âmbar (inspirada em
Super Mario Galaxy + It Takes Two). Dois assentos em tandem: piloto na frente (y=-0.58)
e copiloto atrás comandando propulsores e torreão estelar giratório (y=+0.18).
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


def texturas_painel():
    """Pintura estelar em marfim/perolado com linhas de painel sutis e estrela no nariz."""
    W, H = 256, 256
    u = np.broadcast_to(np.linspace(0, 1, W, endpoint=False)[None, :], (H, W))
    v = np.broadcast_to(np.linspace(0, 1, H)[:, None], (H, W))
    linha_u = np.clip(np.minimum((u * 4) % 1.0, 1.0 - (u * 4) % 1.0) / .022, .65, 1.0)
    linha_v = np.clip(np.minimum((v * 5) % 1.0, 1.0 - (v * 5) % 1.0) / .020, .70, 1.0)
    cor = np.array(linear(0xF6F1E3), dtype=np.float32)[None, None, :] * (linha_u * linha_v)[..., None]
    srgb = np.where(cor <= .0031308, cor * 12.92, 1.055 * (np.maximum(cor, 1e-6) ** (1 / 2.4)) - .055)
    alb = np.empty((H, W, 4), dtype=np.float32)
    alb[..., :3] = srgb
    alb[..., 3] = 1.0
    return img_de_array("nave_painel_alb", alb, "sRGB")


IMG_PAINEL = texturas_painel()


def mat(nome, hexa, rug=.28, met=.1, coat=.5, emite=None, forca=2.5, alb=None, alpha=1.0):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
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
    if alb is not None:
        t = m.node_tree.nodes.new("ShaderNodeTexImage")
        t.image = alb
        m.node_tree.links.new(t.outputs["Color"], b.inputs["Base Color"])
    return m


BRANCO = mat("fuselagem_marfim", 0xF6F1E3, .22, .12, .75, alb=IMG_PAINEL)
AZUL = mat("azul_cosmo", 0x1D5EC4, .22, .25, .80)
CORAL = mat("coral_estelar", 0xE6422F, .24, .10, .72)
OURO = mat("ouro_estelar", 0xF5B922, .18, .90, .5)
ESC = mat("chassi_escuro", 0x262F3D, .42, .45, .1)
COURO = mat("assento_couro", 0x3C2618, .60, 0.0, 0.0)
TURQ_LUZ = mat("propulsor_ciano", 0x72F4FF, .12, 0.0, .6, emite=0x3CE5FF, forca=4.2)
AMBAR_LUZ = mat("nucleo_ambar", 0xFFE680, .12, 0.0, .6, emite=0xFFB624, forca=3.8)
VISOR = mat("visor_cristal", 0x9BE7FF, .08, 0.0, .9, emite=0x165578, forca=.35, alpha=.78)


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
            uv.data[l.index].uv = (v.x * .35 + .5, v.y * .35 + .5)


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


def tubo(nome, pts, raio, m, seg=10, fechado=False):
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


def esfera(nome, r, loc, m, escala=(1, 1, 1), u=14, v=10):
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


# ---------------------------------------------------------------- 1. FUSELAGEM + ASAS + COCKPIT DUPLO
def criar_casco():
    partes = []
    # Fuselagem esculpida aberta em cima na baía dos pilotos (-0.98..+0.48), bico em -Y (-1.92) até popa (+1.35)
    ts = np.linspace(0, 1, 22)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    aneis = []
    NU = 16
    th = np.linspace(-math.pi * .78, math.pi * .78, NU)  # arco de seção em U (fundo e costados altos) -> aberto no cockpit
    for t in ts:
        yy = -1.92 + 3.28 * t
        s = math.sin(t * math.pi)
        rx = .14 + .52 * (s ** .68)
        rz = .12 + .34 * (s ** .72)
        zc = .04 + .08 * math.sin(t * math.pi)
        # No meio onde ficam os bancos (t=0.25..0.78), abrir suavemente o topo para poço duplo; pontas fecham em ogiva
        fenda = max(0.0, math.sin(((t - .24) / .56) * math.pi)) if .24 <= t <= .80 else 0.0
        span = math.pi * (1.0 - .28 * fenda)
        angs = np.linspace(-span, span, NU)
        # 0 = topo esquerdo -> passa por baixo -> topo direito
        row = []
        for a in angs:
            # a=0 aponta para baixo (-Z) para manter seam limpo no topo aberto!
            px = math.sin(a) * rx
            pz = zc - math.cos(a) * rz * (.72 if math.cos(a) > 0 else 1.0)
            row.append(bm.verts.new((px, yy, pz)))
        aneis.append(row)

    for r in range(len(ts) - 1):
        t0, t1 = ts[r], ts[r + 1]
        for c in range(NU - 1):
            f = bm.faces.new((aneis[r][c], aneis[r][c + 1], aneis[r + 1][c + 1], aneis[r + 1][c]))
            f.material_index = 1 if (c <= 1 or c >= NU - 3) else (2 if t0 < .14 else 0)
            for loop in f.loops:
                loop[uv].uv = (loop.vert.co.x * .4 + .5, loop.vert.co.y * .32 + .5)
    # Fechar topo traseiro e bico
    for r in range(len(ts) - 1):
        if abs(aneis[r][0].co.x - aneis[r][-1].co.x) > .08:
            ft = bm.faces.new((aneis[r][-1], aneis[r][0], aneis[r + 1][0], aneis[r + 1][-1]))
            ft.material_index = 3 if .22 < ts[r] < .74 else 0
            for loop in ft.loops:
                loop[uv].uv = (loop.vert.co.x * .4 + .5, loop.vert.co.y * .32 + .5)
    bm.faces.new(aneis[0][::-1]).material_index = 2
    bm.faces.new(aneis[-1]).material_index = 3
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    corpo = novo("casco_corpo", bm, [BRANCO, AZUL, CORAL, ESC])
    suavizar(corpo)
    partes.append(corpo)

    # Farol cristal âmbar na ponta da proa (-Y)
    partes.append(cilindro("bico_aro", .13, .16, .12, (0, -1.86, .04), OURO, "Y", 16))
    partes.append(esfera("bico_luz", .12, (0, -1.94, .04), AMBAR_LUZ, (1, 1.35, 1)))

    # Borda dourada elevada ao redor do cockpit + para-brisa inclinado cobrindo a frente do poço
    partes.append(tubo("aro_cockpit", [
        (.36, -.96, .42), (.45, -.45, .44), (.43, .45, .45), (0, .66, .46),
        (-.43, .45, .45), (-.45, -.45, .44), (-.36, -.96, .42), (0, -1.14, .39),
    ], .032, OURO, seg=8, fechado=True))
    bm_v = bmesh.new()
    vs = []
    for y_o, z_o in ((-1.14, .36), (-.84, .60)):
        vs.append([bm_v.verts.new((math.sin(a) * .38, y_o, z_o + .06 * math.cos(a))) for a in np.linspace(-1.25, 1.25, 9)])
    for c in range(8):
        bm_v.faces.new((vs[0][c], vs[0][c + 1], vs[1][c + 1], vs[1][c]))
    bmesh.ops.recalc_face_normals(bm_v, faces=bm_v.faces)
    vis = novo("visor_frente", bm_v, VISOR)
    s_v = vis.modifiers.new("esp", "SOLIDIFY"); s_v.thickness = .012
    fixar(vis); suavizar(vis)
    partes.append(vis)

    # Bancos acolchoados (piloto y=-0.56, copiloto y=+0.16 ligeiramente mais alto!)
    partes.append(bloco("banco_p1", (.42, .38, .10), (0, -.56, .20), COURO, .035, 2))
    partes.append(bloco("encosto_p1", (.40, .09, .30), (0, -.38, .35), COURO, .03, 2, rot=(-.16, 0, 0)))
    partes.append(bloco("banco_p2", (.42, .38, .10), (0, .18, .28), COURO, .035, 2))
    partes.append(bloco("encosto_p2", (.40, .09, .32), (0, .37, .43), COURO, .03, 2, rot=(-.16, 0, 0)))
    partes.append(tubo("manche_p1", [(0, -.84, .22), (0, -.80, .44)], .018, ESC, seg=6))
    partes.append(tubo("guidao_p1", [(-.13, -.80, .44), (0, -.82, .45), (.13, -.80, .44)], .015, CORAL, seg=6))

    # Asas delta largas esquerda (+X) e direita (-X) com pontas curvas (winglets) e foguetes laterais
    for sg in (-1, 1):
        bm_w = bmesh.new()
        pts = [
            (sg * .34, -.20, .04), (sg * .34, .88, .08), (sg * 1.56, 1.06, .14), (sg * 1.48, .32, .10),
            (sg * .34, -.20, -.04), (sg * .34, .88, -.02), (sg * 1.56, 1.06, .06), (sg * 1.48, .32, .02),
        ]
        vs_w = [bm_w.verts.new(p) for p in pts]
        for fvs in ((0, 1, 2, 3), (4, 7, 6, 5), (0, 3, 7, 4), (3, 2, 6, 7), (2, 1, 5, 6), (1, 0, 4, 5)):
            fw = bm_w.faces.new([vs_w[k] for k in fvs])
            fw.material_index = 1 if fvs in ((2, 1, 5, 6), (3, 2, 6, 7)) else 0
        bmesh.ops.recalc_face_normals(bm_w, faces=bm_w.faces)
        asa = novo(f"asa_{sg}", bm_w, [BRANCO, AZUL])
        biselar(asa, .016, 1)
        partes.append(asa)
        # Winglet inclinado + pod coral na ponta
        partes.append(bloco(f"winglet_{sg}", (.06, .58, .38), (sg * 1.54, .70, .28), CORAL, .015, 1, rot=(-.2, sg * .32, 0)))
        partes.append(esfera(f"luz_ponta_{sg}", .055, (sg * 1.58, .42, .45), TURQ_LUZ, (1, 1.4, 1)))

    # Cauda em V dupla sobre as naceles (deixa giro_estrela livre no centro!) + anel dourado
    for sg in (-1, 1):
        partes.append(bloco(f"lemao_v_{sg}", (.05, .48, .36), (sg * .60, 1.18, .38), CORAL, .014, 1, rot=(-.28, sg * -.36, 0)))
    aro_r = [(math.cos(a) * .38, 1.28, .12 + math.sin(a) * .32) for a in [i * 2 * math.pi / 20 for i in range(20)]]
    partes.append(tubo("anel_reator", aro_r, .026, OURO, seg=8, fechado=True))
    return partes


def criar_aileron(nome, sg):
    piv = vazio(nome, (sg * .98, 1.00, .09))
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co.x *= .86
        v.co.y = (v.co.y + .5) * .24
        v.co.z *= .05
    fl = novo(f"{nome}_malha", bm, CORAL)
    biselar(fl, .008, 1)
    fl.parent = piv
    return piv


def criar_turbina(nome, loc):
    piv = vazio(nome, loc)
    corpo = revolucao(f"{nome}_bocal", [(-.42, .11), (-.18, .18), (.15, .17), (.32, .22), (.32, .16), (.12, .13)], [AZUL, OURO], seg=18, eixo="Y", fechado=True)
    # Aro dourado no bocal + núcleo luminoso ciano
    aro = cilindro(f"{nome}_aro", .22, .22, .05, (0, .31, 0), OURO, "Y", 18)
    nucleo = esfera(f"{nome}_brilho", .145, (0, .30, 0), TURQ_LUZ, (1, 1.45, 1))
    j = juntar([corpo, aro, nucleo], f"{nome}_mesh")
    j.parent = piv
    return piv


def criar_torre_e_giro():
    # Torreão dorsal atrás do copiloto (y=+0.66, z=+0.52)
    t_base = vazio("torre_base", (0, .66, .50))
    cup = juntar([
        cilindro("torre_anel", .15, .17, .09, (0, 0, -.02), OURO, "Z", 16),
        esfera("torre_domo", .135, (0, 0, .04), AZUL, (1, 1, .75)),
    ], "torre_base_mesh")
    cup.parent = t_base

    t_cano = vazio("torre_cano", (0, 0, .06), pai=t_base, rot=(math.radians(-6), 0, 0))
    canos = []
    for sg in (-1, 1):
        c = cilindro(f"cano_e_{sg}", .026, .034, .44, (sg * .065, -.20, .02), OURO, "Y", 12)
        ponta = esfera(f"cano_p_{sg}", .032, (sg * .065, -.43, .02), TURQ_LUZ, (1, 1.3, 1))
        canos.extend([c, ponta])
    m_cano = juntar(canos, "torre_cano_mesh")
    m_cano.parent = t_cano

    # Estrela giroscópica dourada na popa (y=1.02, z=0.52)
    giro = vazio("giro_estrela", (0, 1.02, .52))
    gp = [esfera("giro_centro", .07, (0, 0, 0), AMBAR_LUZ)]
    for i in range(5):
        a = i * 2 * math.pi / 5.0
        gp.append(cilindro(f"ponta_{i}", .032, .006, .16, (math.cos(a) * .10, 0, math.sin(a) * .10), OURO, "Z", 8, rot=(0, a + math.pi / 2, 0)))
    gm = juntar(gp, "giro_estrela_mesh")
    gm.parent = giro
    return t_base, giro


# ---------------------------------------------------------------- MONTAGEM FINAL
casco = juntar(criar_casco(), "casco")
criar_aileron("leme_l", 1)
criar_aileron("leme_r", -1)
criar_turbina("turbina_esq", (.54, 1.18, .08))
criar_turbina("turbina_dir", (-.54, 1.18, .08))
criar_torre_e_giro()

vazio("ancora_piloto", (0, -.56, .28))
vazio("ancora_copiloto", (0, .18, .36))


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


print("NAVE triangulos", tris())
bpy.ops.export_scene.gltf(
    filepath=SAIDA, export_format="GLB", export_apply=True, export_yup=True,
    export_cameras=False, export_lights=False, export_image_format="AUTO",
)
print("NAVE exportada", SAIDA)

if PREVIA:
    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x, sc.render.resolution_y = 960, 640
    sc.view_settings.view_transform = "AgX"
    w = bpy.data.worlds.new("espaco")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (.16, .30, .52, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 1.25
    sc.world = w
    luz = bpy.data.objects.new("sol", bpy.data.lights.new("sol", "SUN"))
    luz.data.energy = 4.2
    luz.rotation_euler = (math.radians(48), 0, math.radians(-35))
    sc.collection.objects.link(luz)
    alvo = vazio("alvo", (0, -.15, .15))
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.lens = 40
    sc.collection.objects.link(cam)
    sc.camera = cam
    t = cam.constraints.new("TRACK_TO")
    t.target, t.track_axis, t.up_axis = alvo, "TRACK_NEGATIVE_Z", "UP_Y"
    for nome, pos in (("frente", (-2.6, -3.7, 1.4)), ("tras", (2.5, 3.8, 1.5)), ("lado", (4.5, -.1, .75)), ("cima", (.01, -.15, 5.2))):
        cam.location = pos
        sc.render.filepath = f"{PREVIA}_{nome}.png"
        bpy.ops.render.render(write_still=True)
    print("NAVE previas", PREVIA)
