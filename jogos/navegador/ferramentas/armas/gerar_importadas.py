"""Processa os modelos baixados em _downloads/armas para o primeiro grupo de armas e iscas:
  - cana_1 (068), cana_2 (069)
  - arpao_1 (070), arpao_3 (072)
  - lanca_1 (073), lanca_2 (074), lanca_3 (075)
  - isca_minhoca (095), isca_colher (100), isca_peixinho (098), isca_articulada (101)

Convencao: pega em (0, 0, 0), arma aponta para +Z no Blender (= +Y no glTF/Three.js),
<= 5000 triangulos, texturas <= 1024 px, nos vazios 'ponta' (e 'linha' nas canas).
"""
import math
import os
import sys
from collections import deque
import numpy as np
import bpy
import bmesh
from mathutils import Vector, Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comum import (
    importar_glb,
    bbox_malhas,
    transformar_malhas,
    contar_tris,
    reduzir_malhas,
    estilizar_materiais,
    forcar_opaco,
    remover_manchas_vermelhas,
    fixar,
    juntar_malhas,
    vazio,
    criar_mat,
    revolucao,
    cilindro,
    tubo,
    toro_anel,
    exportar_glb,
    render_previa,
)


# ---------------------------------------------------------------- AUXILIARES GEOMETRICOS
def todos_vertices_np(objs):
    pts = []
    for o in objs:
        me = o.data
        n = len(me.vertices)
        if n == 0:
            continue
        arr = np.empty(n * 3, dtype=np.float64)
        me.vertices.foreach_get("co", arr)
        pts.append(arr.reshape((n, 3)))
    return np.vstack(pts) if pts else np.zeros((0, 3), dtype=np.float64)


def eixo_principal_pca(pts):
    """Retorna (centro, e0, e1, e2) ordenados do maior para o menor autovalor."""
    c = pts.mean(axis=0)
    q = pts - c
    cov = (q.T @ q) / max(1, len(q))
    vals, vecs = np.linalg.eigh(cov)
    ord_i = np.argsort(vals)[::-1]
    e0 = Vector(vecs[:, ord_i[0]]).normalized()
    e1 = Vector(vecs[:, ord_i[1]]).normalized()
    e2 = e0.cross(e1).normalized()
    e1 = e2.cross(e0).normalized()
    return Vector(c), e0, e1, e2


def rotacao_para_eixo_z(dir_tip, dir_side=None):
    """Matriz 4x4 que leva dir_tip -> +Z e, se informado, dir_side -> +X."""
    z_ax = dir_tip.normalized()
    if dir_side is None or abs(dir_side.normalized().dot(z_ax)) > 0.95:
        ref = Vector((1, 0, 0)) if abs(z_ax.x) < 0.8 else Vector((0, 1, 0))
        x_ax = ref.cross(z_ax).normalized()
    else:
        x_ax = (dir_side - z_ax * dir_side.dot(z_ax)).normalized()
    y_ax = z_ax.cross(x_ax).normalized()
    x_ax = y_ax.cross(z_ax).normalized()
    m3 = Matrix((
        (x_ax.x, x_ax.y, x_ax.z),
        (y_ax.x, y_ax.y, y_ax.z),
        (z_ax.x, z_ax.y, z_ax.z),
    ))
    return m3.to_4x4()


def spread_radial_pontas(pts, eixo, frac=0.28, pct=92):
    """Mede o raio percentil `pct` nas extremidades baixa e alta ao longo de `eixo`."""
    e = np.array([eixo.x, eixo.y, eixo.z], dtype=np.float64)
    proj = pts @ e
    pmin, pmax = float(proj.min()), float(proj.max())
    L = max(1e-6, pmax - pmin)
    m_lo = proj <= pmin + frac * L
    m_hi = proj >= pmax - frac * L

    def raio_p(mask):
        sub = pts[mask]
        if len(sub) < 4:
            return 0.0
        c_sub = sub.mean(axis=0)
        d = sub - c_sub
        d_perp = d - np.outer(d @ e, e)
        r = np.linalg.norm(d_perp, axis=1)
        return float(np.percentile(r, pct))

    return raio_p(m_lo), raio_p(m_hi)


def normalizar_arma(objs, altura, frac_pega=0.35, engrossar=1.0, centro_pega_xy="eixo", z_pega_manual=None):
    """Escala malhas ja alinhadas em +Z para altura exata e coloca a pega em (0, 0, 0)."""
    mn, mx = bbox_malhas(objs)
    h_atual = max(1e-6, mx.z - mn.z)
    esc = altura / h_atual
    m_esc = Matrix.Diagonal((esc * engrossar, esc * engrossar, esc, 1.0))
    transformar_malhas(objs, m_esc)

    mn, mx = bbox_malhas(objs)
    z_pega = z_pega_manual * esc if z_pega_manual is not None else (mn.z + frac_pega * (mx.z - mn.z))

    pts = todos_vertices_np(objs)
    if centro_pega_xy == "eixo" and len(pts) > 0:
        faixa = np.abs(pts[:, 2] - z_pega) <= altura * 0.08
        if faixa.sum() >= 6:
            cx = float(np.median(pts[faixa, 0]))
            cy = float(np.median(pts[faixa, 1]))
        else:
            cx = 0.5 * (mn.x + mx.x)
            cy = 0.5 * (mn.y + mx.y)
    else:
        cx = 0.5 * (mn.x + mx.x)
        cy = 0.5 * (mn.y + mx.y)

    transformar_malhas(objs, Matrix.Translation((-cx, -cy, -z_pega)))
    mn, mx = bbox_malhas(objs)

    pts = todos_vertices_np(objs)
    topo_mask = pts[:, 2] >= mx.z - altura * 0.04
    if topo_mask.sum() >= 3:
        tx = float(np.mean(pts[topo_mask, 0]))
        ty = float(np.mean(pts[topo_mask, 1]))
    else:
        tx, ty = 0.0, 0.0
    return mn.z, mx.z, (tx, ty)


def separar_ilhas_bmesh(bm):
    """Retorna lista de listas de BMVert (uma lista por componente conexo)."""
    visitado = set()
    ilhas = []
    for v in bm.verts:
        if v in visitado:
            continue
        comp = []
        fila = deque([v])
        visitado.add(v)
        while fila:
            cur = fila.popleft()
            comp.append(cur)
            for e in cur.link_edges:
                nb = e.other_vert(cur)
                if nb not in visitado:
                    visitado.add(nb)
                    fila.append(nb)
        ilhas.append(comp)
    return ilhas


def amostrar_cor_base_ilha(ob, bm, verts_ilha):
    """Amostra cor RGB media de uma ilha usando a textura Base Color do primeiro material."""
    img = None
    for m in ob.data.materials:
        if not m or not m.use_nodes:
            continue
        bsdf = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if bsdf and bsdf.inputs["Base Color"].is_linked:
            nd = bsdf.inputs["Base Color"].links[0].from_node
            if nd.type == "TEX_IMAGE" and nd.image and nd.image.size[0] > 0:
                img = nd.image
                break
    if img is None or not bm.loops.layers.uv:
        return (0.5, 0.5, 0.5)

    w, h = img.size
    if w <= 0 or h <= 0 or len(img.pixels) != w * h * 4:
        return (0.5, 0.5, 0.5)
    arr = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(arr)
    px = arr.reshape((h, w, 4))
    uv_layer = bm.loops.layers.uv.active

    amostras = []
    passo = max(1, len(verts_ilha) // 250)
    for v in verts_ilha[::passo]:
        for l in v.link_loops:
            uv = l[uv_layer].uv
            ix = int(uv.x * w) % w
            iy = int(uv.y * h) % h
            amostras.append(px[iy, ix, :3])
            break
    if not amostras:
        return (0.5, 0.5, 0.5)
    m_rgb = np.mean(np.array(amostras), axis=0)
    return (float(m_rgb[0]), float(m_rgb[1]), float(m_rgb[2]))


def orientar_secao_fina_x(objs):
    """Gira em torno de Z (0 ou 90 graus) para garantir dim_X <= dim_Y (fino em X, perfil em Y)."""
    mn, mx = bbox_malhas(objs)
    if (mx.x - mn.x) > (mx.y - mn.y):
        transformar_malhas(objs, Matrix.Rotation(math.pi / 2, 4, "Z"))


# ---------------------------------------------------------------- 1. CANA NIVEL 1 (068 BAMBOO ROD)
def gerar_cana_1():
    objs = importar_glb("068-bamboo-fishing-rod")
    c_handle = []
    for o in objs:
        if o.name.startswith(("Handle", "Coil")):
            mn_o, mx_o = bbox_malhas([o])
            c_handle.append(0.5 * (mn_o + mx_o))
    mn, mx = bbox_malhas(objs)
    mid_y = 0.5 * (mn.y + mx.y)
    hy = float(np.mean([c.y for c in c_handle])) if c_handle else mn.y
    dir_tip = Vector((0, 1, 0)) if hy < mid_y else Vector((0, -1, 0))
    transformar_malhas(objs, rotacao_para_eixo_z(dir_tip, Vector((1, 0, 0))))

    coils = [o for o in objs if o.name.startswith("Coil")]
    rods = [o for o in objs if o.name.startswith("Rod")]
    if coils and rods:
        mc = 0.5 * sum(bbox_malhas(coils), Vector((0, 0, 0)))
        mr = 0.5 * sum(bbox_malhas(rods), Vector((0, 0, 0)))
        ang_c = math.atan2(mc.y - mr.y, mc.x - mr.x)
        transformar_malhas(objs, Matrix.Rotation(-math.pi / 2 - ang_c, 4, "Z"))

    handles = [o for o in objs if o.name.startswith("Handle")]
    mn, mx = bbox_malhas(objs)
    if handles:
        mh0, mh1 = bbox_malhas(handles)
        z_pega = max(mn.z + 0.08 * (mx.z - mn.z), min(mn.z + 0.25 * (mx.z - mn.z), 0.5 * (mh0.z + mh1.z)))
    else:
        z_pega = mn.z + 0.14 * (mx.z - mn.z)

    for o in objs:
        if o.name.startswith("Cylinder") and contar_tris([o]) > 220:
            mod = o.modifiers.new("dec", "DECIMATE")
            mod.ratio = 0.35
            mod.use_collapse_triangulate = True
            if o.data.uv_layers:
                mod.delimit = {"UV"}
            fixar(o)

    reduzir_malhas(objs, alvo=3400, limite=4600)
    # 068 original e muito fino quando reduzido para 1,30 m -> engrossar 2.15x para boa leitura no jogo!
    z0, z1, (tx, ty) = normalizar_arma(objs, altura=1.30, engrossar=2.15, z_pega_manual=z_pega)
    forcar_opaco(objs)
    estilizar_materiais(sat=1.30, brilho=1.18, max_lado=1024, max_noncolor=512, ganho_cor=(1.04, 1.03, 0.92))

    juntar_malhas(objs, "cana_1")
    vazio("ponta", (tx, ty, z1))
    vazio("linha", (tx, ty - 0.014, z1 - 0.008))
    exportar_glb("cana_1", altura_esperada=1.30, nos_esperados=("ponta", "linha"))
    render_previa("cana_1")


# ---------------------------------------------------------------- 2. CANA NIVEL 2 (069 FISHING ROD)
def gerar_cana_2():
    objs = importar_glb("069-fishing-rod")
    ob = objs[0]

    # 1) Separar ilhas para achar o eixo EXATO da haste principal (ignorando molinete e isca solta!)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    ilhas = separar_ilhas_bmesh(bm)

    # Eixo da vara: do cabo (extremo do lado do molinete) aos passadores da ponta. O PCA do modelo
    # inteiro sai torto por causa da isca pendurada, por isso só serve para ordenar as ilhas.
    P = np.array([v.co[:] for v in bm.verts], dtype=np.float64)
    _, e0, _, _ = eixo_principal_pca(P)
    e = np.array(e0[:])
    dados = [(ilha, np.array([v.co[:] for v in ilha], dtype=np.float64)) for ilha in ilhas]
    t = (P - P.mean(axis=0)) @ e
    t0, t1 = t.min(), t.max()
    # O molinete e as peças grossas concentram os vértices do lado do cabo.
    grossas = [((q.mean(axis=0) - P.mean(axis=0)) @ e) for i, q in dados if len(i) > 90]
    if np.mean([g > 0.35 * t1 for g in grossas]) < np.mean([g < 0.8 * t0 for g in grossas]) and t1 < -t0:
        e, t0, t1 = -e, -t1, -t0
    pos = lambda q: (q - P.mean(axis=0)) @ e
    cabo = np.vstack([q for _, q in dados if pos(q).mean() > t1 - 0.05 * (t1 - t0)]).mean(axis=0)
    ponta = np.vstack([q for i, q in dados if len(i) > 200 and pos(q).mean() < t0 + 0.04 * (t1 - t0)]).mean(axis=0)
    eixo = ponta - cabo
    L = float(np.linalg.norm(eixo))
    eixo /= L
    lado = Vector(eixo).orthogonal()

    # Isca, anzol e fio pendurados: longe do eixo na metade da ponta.
    remover = []
    for ilha, q in dados:
        h = (q - cabo) @ eixo
        r = np.linalg.norm(q - cabo - np.outer(h, eixo), axis=1)
        if (h.mean() > 0.55 * L and r.max() > 0.035 * L) or (r.max() > 0.12 * L):
            remover.extend(ilha)
    print(f"  cana_2: L={L:.3f}, removidos {len(remover)} de {len(P)} vertices")
    rot_m = rotacao_para_eixo_z(Vector(eixo), lado)
    for v in bm.verts:
        v.co = rot_m @ v.co
    bmesh.ops.delete(bm, geom=remover, context="VERTS")

    bm.to_mesh(ob.data)
    bm.free()
    ob.data.update()

    # 4) Girar em Z para que o molinete (metade inferior, t < 0.45) aponte para -Y (como cana_1 e cana_3)
    pts = todos_vertices_np(objs)
    mn, mx = bbox_malhas(objs)
    bot = pts[pts[:, 2] < mn.z + 0.42 * (mx.z - mn.z)]
    if len(bot) > 10:
        cx_b, cy_b = float(np.median(bot[:, 0])), float(np.median(bot[:, 1]))
        off = bot[:, :2] - np.array([cx_b, cy_b])
        idx_max = int(np.argmax(np.linalg.norm(off, axis=1)))
        ang_r = math.atan2(off[idx_max, 1], off[idx_max, 0])
        transformar_malhas(objs, Matrix.Rotation(-math.pi / 2 - ang_r, 4, "Z"))

    reduzir_malhas(objs, alvo=3800, limite=4700)
    # Pega no punho, logo junto do molinete em baixo (frac_pega = 0.20)
    z0, z1, (tx, ty) = normalizar_arma(objs, altura=1.30, frac_pega=0.20, engrossar=1.35)
    forcar_opaco(objs)
    estilizar_materiais(sat=1.42, brilho=1.32, max_lado=1024, max_noncolor=512, ganho_cor=(0.96, 1.08, 1.14))

    juntar_malhas(objs, "cana_2")
    vazio("ponta", (tx, ty, z1))
    vazio("linha", (tx, ty - 0.012, z1 - 0.008))
    exportar_glb("cana_2", altura_esperada=1.30, nos_esperados=("ponta", "linha"))
    render_previa("cana_2")


# ---------------------------------------------------------------- 3. ARPAO NIVEL 1 (070 HARPOON)
def gerar_arpao_1():
    objs = importar_glb("070-harpoon")
    pts = todos_vertices_np(objs)
    _, e0, e1, _ = eixo_principal_pca(pts)
    r_lo, r_hi = spread_radial_pontas(pts, e0, frac=0.25)
    dir_tip = e0 if r_hi >= r_lo else -e0
    transformar_malhas(objs, rotacao_para_eixo_z(dir_tip, e1))

    mn, mx = bbox_malhas(objs)
    if (mx.y - mn.y) > (mx.x - mn.x):
        transformar_malhas(objs, Matrix.Rotation(math.pi / 2, 4, "Z"))

    z0, z1, (tx, ty) = normalizar_arma(objs, altura=1.20, frac_pega=0.33, engrossar=1.18)
    forcar_opaco(objs)
    # Tirar manchas vermelhas (pareciam sangue no 070!) -> aco limpo e brilhante
    remover_manchas_vermelhas(modo="metal")
    estilizar_materiais(sat=1.08, brilho=1.38, max_lado=1024, max_noncolor=512, ganho_cor=(0.96, 1.00, 1.06))

    CORDA = criar_mat("arpao1_corda", 0x26828E, rug=0.68, met=0.0)
    LATAO = criar_mat("arpao1_latao", 0xDFAA3B, rug=0.30, met=0.82)
    MADEIRA = criar_mat("arpao1_pomo", 0x9C6334, rug=0.52, met=0.0)

    extras = []
    perf_pega = [(-0.095, 0.014)]
    for i in range(10):
        za = -0.090 + i * 0.0185
        perf_pega.append((za, 0.019))
        perf_pega.append((za + 0.009, 0.0215))
        perf_pega.append((za + 0.017, 0.018))
    perf_pega.append((0.095, 0.014))
    extras.append(revolucao("arpao1_pega", perf_pega, CORDA, seg=14, eixo="Z"))
    for za, ra in ((-0.102, 0.022), (0.102, 0.022), (z1 - 0.24, 0.021)):
        extras.append(revolucao(
            f"arpao1_anel_{za:.2f}",
            [(za - 0.010, ra * 0.85), (za - 0.004, ra), (za + 0.004, ra), (za + 0.010, ra * 0.85)],
            LATAO, seg=14, eixo="Z",
        ))
    extras.append(revolucao(
        "arpao1_base",
        [(z0 + 0.002, 0.012), (z0 + 0.018, 0.023), (z0 + 0.040, 0.020), (z0 + 0.055, 0.015)],
        MADEIRA, seg=14, eixo="Z",
    ))

    juntar_malhas(objs + extras, "arpao_1")
    vazio("ponta", (tx, ty, z1))
    exportar_glb("arpao_1", altura_esperada=1.20, nos_esperados=("ponta",))
    render_previa("arpao_1")


# ---------------------------------------------------------------- 4. ARPAO NIVEL 3 (072 HARPOON RIFLE)
def gerar_arpao_3():
    objs = importar_glb("072-harpoon-rifle")
    ponta_objs = [o for o in objs if any(m and m.name == "Harpoon" for m in o.data.materials)]
    mn_all, mx_all = bbox_malhas(objs)
    mid_y = 0.5 * (mn_all.y + mx_all.y)
    if ponta_objs:
        mp0, mp1 = bbox_malhas(ponta_objs)
        py = 0.5 * (mp0.y + mp1.y)
        dir_tip = Vector((0, 1, 0)) if py >= mid_y else Vector((0, -1, 0))
    else:
        dir_tip = Vector((0, 1, 0))

    transformar_malhas(objs, rotacao_para_eixo_z(dir_tip, Vector((1, 0, 0))))

    pts = todos_vertices_np(objs)
    mn, mx = bbox_malhas(objs)
    tras = pts[pts[:, 2] < mn.z + 0.30 * (mx.z - mn.z)]
    frente = pts[pts[:, 2] > mn.z + 0.55 * (mx.z - mn.z)]
    if len(tras) > 10 and len(frente) > 10:
        if float(np.mean(tras[:, 1])) > float(np.mean(frente[:, 1])):
            transformar_malhas(objs, Matrix.Rotation(math.pi, 4, "Z"))

    reduzir_malhas(objs, alvo=4100, limite=4800)
    z0, z1, (tx, ty) = normalizar_arma(objs, altura=1.20, frac_pega=0.25, engrossar=1.0)
    forcar_opaco(objs)
    # Limpar manchas vermelhas da coronha de madeira e do cilindro azul (jogo infantil!)
    remover_manchas_vermelhas(modo="madeira")
    # Reduzir texturas para ficar bem abaixo de 4 MB (base 768 + non-color 512 + JPEG)
    estilizar_materiais(sat=1.22, brilho=1.20, max_lado=768, max_noncolor=512)

    juntar_malhas(objs, "arpao_3")
    vazio("ponta", (tx, ty, z1))
    exportar_glb("arpao_3", altura_esperada=1.20, nos_esperados=("ponta",), formato_img="JPEG", qualidade_img=85)
    render_previa("arpao_3")


# ---------------------------------------------------------------- 5. LANCA NIVEL 1 (073 STYLIZED SPEAR)
def gerar_lanca_1():
    objs = importar_glb("073-stylized-low-poly-spear")
    pts = todos_vertices_np(objs)
    _, e0, e1, _ = eixo_principal_pca(pts)
    r_lo, r_hi = spread_radial_pontas(pts, e0, frac=0.25)
    dir_tip = e0 if r_hi >= r_lo else -e0
    transformar_malhas(objs, rotacao_para_eixo_z(dir_tip, e1))

    mn, mx = bbox_malhas(objs)
    if (mx.y - mn.y) > (mx.x - mn.x):
        transformar_malhas(objs, Matrix.Rotation(math.pi / 2, 4, "Z"))

    z0, z1, (tx, ty) = normalizar_arma(objs, altura=1.20, frac_pega=0.38, engrossar=1.08)
    forcar_opaco(objs)
    estilizar_materiais(sat=1.24, brilho=1.18, max_lado=1024, max_noncolor=512)

    juntar_malhas(objs, "lanca_1")
    vazio("ponta", (tx, ty, z1))
    exportar_glb("lanca_1", altura_esperada=1.20, nos_esperados=("ponta",))
    render_previa("lanca_1")


# ---------------------------------------------------------------- 6. LANCA NIVEL 2 (074 STYLIZED SPEAR 2)
def gerar_lanca_2():
    objs = importar_glb("074-stylized-spear-2")
    blades = [o for o in objs if "blade" in o.name.lower()]
    mn_all, mx_all = bbox_malhas(objs)
    pts = todos_vertices_np(objs)
    _, e0, e1, _ = eixo_principal_pca(pts)
    if blades:
        mb0, mb1 = bbox_malhas(blades)
        cb = 0.5 * (mb0 + mb1)
        ca = 0.5 * (mn_all + mx_all)
        dir_tip = e0 if (cb - ca).dot(e0) >= 0 else -e0
    else:
        r_lo, r_hi = spread_radial_pontas(pts, e0, frac=0.25)
        dir_tip = e0 if r_hi >= r_lo else -e0
    transformar_malhas(objs, rotacao_para_eixo_z(dir_tip, e1))

    mn, mx = bbox_malhas(objs)
    if (mx.y - mn.y) > (mx.x - mn.x):
        transformar_malhas(objs, Matrix.Rotation(math.pi / 2, 4, "Z"))

    hands = [o for o in objs if "hand" in o.name.lower()]
    z_pega = None
    if hands:
        mh0, mh1 = bbox_malhas(hands)
        mn, mx = bbox_malhas(objs)
        zh = 0.5 * (mh0.z + mh1.z)
        if mn.z + 0.25 * (mx.z - mn.z) <= zh <= mn.z + 0.65 * (mx.z - mn.z):
            # Descer a pega ~5,5 cm (na escala final de 1,20 m) para a ponta ficar perto de +0,595 m (> 0,54 m)
            z_pega = zh - 0.055 * (mx.z - mn.z) / 1.20

    z0, z1, (tx, ty) = normalizar_arma(objs, altura=1.20, frac_pega=0.38, engrossar=1.32, z_pega_manual=z_pega)
    forcar_opaco(objs)
    estilizar_materiais(sat=1.30, brilho=1.26, max_lado=1024, max_noncolor=512)

    juntar_malhas(objs, "lanca_2")
    vazio("ponta", (tx, ty, z1))
    exportar_glb("lanca_2", altura_esperada=1.20, nos_esperados=("ponta",))
    render_previa("lanca_2")


# ---------------------------------------------------------------- 7. LANCA NIVEL 3 (075 FANTASY SPEAR)
def gerar_lanca_3():
    objs = importar_glb("075-stylized-fantasy-spear-hand-painted-3d-weapon")
    pts = todos_vertices_np(objs)
    _, e0, e1, _ = eixo_principal_pca(pts)
    r_lo, r_hi = spread_radial_pontas(pts, e0, frac=0.35)
    dir_tip = e0 if r_hi >= r_lo else -e0
    transformar_malhas(objs, rotacao_para_eixo_z(dir_tip, e1))

    mn, mx = bbox_malhas(objs)
    if (mx.y - mn.y) > (mx.x - mn.x):
        transformar_malhas(objs, Matrix.Rotation(math.pi / 2, 4, "Z"))

    reduzir_malhas(objs, alvo=4100, limite=4800)
    z0, z1, (tx, ty) = normalizar_arma(objs, altura=1.20, frac_pega=0.44, engrossar=1.0)
    forcar_opaco(objs)
    estilizar_materiais(sat=1.18, brilho=1.12, max_lado=1024, max_noncolor=512)

    juntar_malhas(objs, "lanca_3")
    vazio("ponta", (tx, ty, z1))
    exportar_glb("lanca_3", altura_esperada=1.20, nos_esperados=("ponta",))
    render_previa("lanca_3")


# ---------------------------------------------------------------- 8. ISCA MINHOCA (095 CARTOON WORM)
def gerar_isca_minhoca():
    objs = importar_glb("095-cartoon-worm")
    pts = todos_vertices_np(objs)
    _, e0, e1, _ = eixo_principal_pca(pts)

    ants = [o for o in objs if "ant" in o.name.lower()]
    mn_all, mx_all = bbox_malhas(objs)
    if ants:
        ma0, ma1 = bbox_malhas(ants)
        ca = 0.5 * (ma0 + ma1)
        cm = 0.5 * (mn_all + mx_all)
        dir_tip = e0 if (ca - cm).dot(e0) >= 0 else -e0
    else:
        dir_tip = e0
    transformar_malhas(objs, rotacao_para_eixo_z(dir_tip, e1))

    reduzir_malhas(objs, alvo=3400, limite=4600)
    z0, z1, (tx, ty) = normalizar_arma(objs, altura=0.116, frac_pega=0.0, engrossar=1.0)
    transformar_malhas(objs, Matrix.Translation((0.0, 0.0, 0.004)))
    forcar_opaco(objs)
    estilizar_materiais(sat=1.22, brilho=1.12, max_lado=1024, max_noncolor=512)

    OURO = criar_mat("isca_olhal", 0xF0BE3A, rug=0.26, met=0.86)
    olhal = toro_anel("minhoca_olhal", 0.0048, 0.0014, (0.0, 0.0, 0.0045), OURO, seg_u=12, seg_v=6, rot=(math.pi / 2, 0.0, 0.0))

    juntar_malhas(objs + [olhal], "isca_minhoca")
    mn, mx = bbox_malhas([bpy.data.objects["isca_minhoca"]])
    vazio("ponta", (0.0, 0.0, mx.z))
    exportar_glb("isca_minhoca", altura_esperada=0.12, nos_esperados=("ponta",))
    render_previa("isca_minhoca")


# ---------------------------------------------------------------- 9. ISCA COLHER (100 FISHING LURES - DOURADA OPACA)
def gerar_isca_colher():
    objs = importar_glb("100-fishing-lures")
    ob = objs[0]

    # Separar as 3 colheres ao longo de X e isolar 1 colher completa
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    ilhas = separar_ilhas_bmesh(bm)
    xs = [v.co.x for v in bm.verts]
    x_min, x_max = min(xs), max(xs)
    larg_x = max(1e-6, x_max - x_min)

    buckets = [[], [], []]
    for ilha in ilhas:
        cx = sum(v.co.x for v in ilha) / len(ilha)
        bi = min(2, max(0, int((cx - x_min) / larg_x * 3.0)))
        buckets[bi].extend(ilha)

    # Pegar a colher com relevo martelado e anzol (bucket 1 teve geometria limpa com relevo + gancho)
    escolhido = 1 if buckets[1] else 0
    manter = set(buckets[escolhido])
    apagar = [v for v in bm.verts if v not in manter]
    bmesh.ops.delete(bm, geom=apagar, context="VERTS")
    bm.to_mesh(ob.data)
    bm.free()

    pts = todos_vertices_np(objs)
    _, e0, e1, _ = eixo_principal_pca(pts)
    r_lo, r_hi = spread_radial_pontas(pts, e0, frac=0.25)
    dir_tip = e0 if r_hi >= r_lo else -e0
    transformar_malhas(objs, rotacao_para_eixo_z(dir_tip, e1))

    mn, mx = bbox_malhas(objs)
    if (mx.y - mn.y) > (mx.x - mn.x):
        transformar_malhas(objs, Matrix.Rotation(math.pi / 2, 4, "Z"))

    reduzir_malhas(objs, alvo=3000, limite=4500)
    z0, z1, (tx, ty) = normalizar_arma(objs, altura=0.12, frac_pega=0.0, engrossar=1.0)

    # Corrigir transparencia/espelho total do material do 100:
    # Desligar Alpha/Transmission/Metallic-espelho e pintar como metal dourado vivo opaco com anzol vermelho!
    forcar_opaco(objs)
    for m in ob.data.materials:
        if not m or not m.use_nodes:
            continue
        nt = m.node_tree
        bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if not bsdf:
            continue
        # Desligar mapas de metallic/roughness que deixavam a colher virar espelho invisivel do fundo
        for k in ("Metallic", "Roughness"):
            for lk in list(bsdf.inputs[k].links):
                nt.links.remove(lk)
        bsdf.inputs["Metallic"].default_value = 0.62
        bsdf.inputs["Roughness"].default_value = 0.28
        if "Coat Weight" in bsdf.inputs:
            bsdf.inputs["Coat Weight"].default_value = 0.35

        # Realcar o Base Color: manter o anzol/penacho vermelho vivo e transformar o metal cinza em ouro vivo!
        if bsdf.inputs["Base Color"].is_linked:
            nd = bsdf.inputs["Base Color"].links[0].from_node
            if nd.type == "TEX_IMAGE" and nd.image and nd.image.size[0] > 0:
                img = nd.image
                w, h = img.size
                arr = np.empty(w * h * 4, dtype=np.float32)
                img.pixels.foreach_get(arr)
                px = arr.reshape((-1, 4))
                r, g, b = px[:, 0], px[:, 1], px[:, 2]
                eh_verm = (r > g * 1.35) & (r > b * 1.35) & (r > 0.20)
                lum = np.clip(0.30 * r + 0.50 * g + 0.20 * b, 0.18, 1.0)
                # Metal dourado brilhante mantendo o sombreado martelado original
                gold_r = np.clip(lum * 1.12, 0.45, 0.98)
                gold_g = np.clip(lum * 0.84, 0.32, 0.78)
                gold_b = np.clip(lum * 0.24, 0.08, 0.26)
                px[:, 0] = np.where(eh_verm, np.clip(r * 1.25, 0.0, 1.0), gold_r)
                px[:, 1] = np.where(eh_verm, g * 0.72, gold_g)
                px[:, 2] = np.where(eh_verm, b * 0.65, gold_b)
                px[:, 3] = 1.0
                img.pixels.foreach_set(px.ravel())
                img.pack()
        else:
            bsdf.inputs["Base Color"].default_value = (0.95, 0.72, 0.16, 1.0)

    estilizar_materiais(sat=1.08, brilho=1.05, max_lado=1024, max_noncolor=512)

    juntar_malhas(objs, "isca_colher")
    vazio("ponta", (tx, ty, z1))
    exportar_glb("isca_colher", altura_esperada=0.12, nos_esperados=("ponta",))
    render_previa("isca_colher")


# ---------------------------------------------------------------- 10. ISCA PEIXINHO (098 CHUBBY 38 #3)
def gerar_isca_peixinho():
    objs = importar_glb("098-fishing-lure-chubby-38-3")

    # 1) Inspecionar e identificar o corpo principal do peixinho (maior volume) e remover o fio de pesca!
    def vol_obj(o):
        mn, mx = bbox_malhas([o])
        d = mx - mn
        return d.x * d.y * d.z, mn, mx

    vols = [(o, *vol_obj(o)) for o in objs]
    for o, vol, mn_o, mx_o in vols:
        dd = mx_o - mn_o
        mats_o = [m.name for m in o.data.materials if m]
        print(f"  isca_peixinho obj {o.name}: tris={contar_tris([o])} dim=({dd.x:.3f},{dd.y:.3f},{dd.z:.3f}) mats={mats_o}")

    corpo_obj, _, c_mn, c_mx = max(vols, key=lambda x: x[1])
    c_cen = 0.5 * (c_mn + c_mx)
    c_len = max((c_mx - c_mn).x, (c_mx - c_mn).y, (c_mx - c_mn).z, 1e-4)

    # Remover objetos de linha de pesca (compridos/finos ou distantes do corpo)
    manter_objs = []
    for o, vol, mn_o, mx_o in vols:
        d = sorted([(mx_o - mn_o).x, (mx_o - mn_o).y, (mx_o - mn_o).z])
        raz = d[2] / max(1e-6, d[1])
        dist_c = (0.5 * (mn_o + mx_o) - c_cen).length
        eh_fio_obj = (o is not corpo_obj) and (
            any(m and m.name.startswith('Material__73') for m in o.data.materials) or
            raz > 6.5
            or dist_c > c_len * 0.72
            or (contar_tris([o]) <= 120 and d[0] < c_len * 0.025 and d[2] > c_len * 0.08)
        )
        if eh_fio_obj:
            print(f"  isca_peixinho: removido objeto de linha {o.name} (raz={raz:.1f}, dist={dist_c:.3f})")
            bpy.data.objects.remove(o, do_unlink=True)
            continue
        manter_objs.append(o)

    objs = manter_objs

    # 2) Alinhar peixinho verticalmente (+Z = cabeca no topo) usando o corpo principal
    mn, mx = bbox_malhas(objs)
    transformar_malhas(objs, Matrix.Translation(-0.5 * (mn + mx)))

    pts_corpo = todos_vertices_np([corpo_obj])
    _, e0, e1, _ = eixo_principal_pca(pts_corpo)
    r_lo, r_hi = spread_radial_pontas(pts_corpo, e0, frac=0.30)
    dir_tip = e0 if r_hi >= r_lo else -e0
    transformar_malhas(objs, rotacao_para_eixo_z(dir_tip, e1))
    orientar_secao_fina_x(objs)

    # 3) Depois de alinhado, apagar qualquer pedaco de fio/arame solto flutuando acima da boca!
    c_mn_z, c_mx_z = bbox_malhas([corpo_obj])
    L_c = max(1e-5, c_mx_z.z - c_mn_z.z)
    finais = []
    for o in objs:
        bm = bmesh.new()
        bm.from_mesh(o.data)
        ilhas = separar_ilhas_bmesh(bm)
        apagar = []
        for ilha in ilhas:
            p = np.array([[v.co.x, v.co.y, v.co.z] for v in ilha], dtype=np.float64)
            z_lo, z_hi = float(p[:, 2].min()), float(p[:, 2].max())
            dd = np.sort(p.max(axis=0) - p.min(axis=0))
            # Qualquer fiapo acima da boca/barbela ou cilindro finissimo solto
            acima_boca = (z_lo > c_mx_z.z + L_c * 0.02) or (z_hi > c_mx_z.z + L_c * 0.14 and len(ilha) < 600)
            fio_fino = (dd[2] / max(1e-6, dd[1]) > 5.5 and dd[1] < L_c * 0.03 and len(ilha) < 400)
            if o is not corpo_obj and (acima_boca or fio_fino):
                apagar.extend(ilha)
        if apagar:
            print(f"  isca_peixinho: removidos {len(apagar)} verts de fio acima da boca em {o.name}")
            bmesh.ops.delete(bm, geom=apagar, context="VERTS")
            bm.to_mesh(o.data)
        bm.free()
        if len(o.data.polygons) > 0:
            finais.append(o)
        else:
            bpy.data.objects.remove(o, do_unlink=True)
    objs = finais

    reduzir_malhas(objs, alvo=3400, limite=4600)
    z0, z1, (tx, ty) = normalizar_arma(objs, altura=0.12, frac_pega=0.0, engrossar=1.0)

    # 4) Trocar QUALQUER material transparente/vidro por um Principled NOVO, opaco, laranja claro!
    MAT_LARANJA_CLARO = criar_mat("peixinho_laranja_opaco", 0xFFAE52, rug=0.30, met=0.04, coat=0.35)

    def eh_material_transparente(m):
        if not m:
            return False
        if not m.use_nodes or not m.node_tree:
            return False
        nt = m.node_tree
        for nd in nt.nodes:
            if nd.type in ("BSDF_GLASS", "BSDF_TRANSPARENT", "BSDF_REFRACTION"):
                return True
        bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if not bsdf:
            return False
        # Pele pintada: o alfa da textura e tratado pixel a pixel mais abaixo, sem perder a pintura.
        if bsdf.inputs["Base Color"].is_linked and bsdf.inputs["Base Color"].links[0].from_node.type == "TEX_IMAGE":
            return False
        if "Alpha" in bsdf.inputs and (bsdf.inputs["Alpha"].is_linked or bsdf.inputs["Alpha"].default_value < 0.96):
            return True
        for k in ("Transmission Weight", "Transmission"):
            if k in bsdf.inputs and (bsdf.inputs[k].is_linked or bsdf.inputs[k].default_value > 0.04):
                return True
        # Plastico/vidro liso sem textura de cor (nao-metalico e muito liso/claro)
        if not bsdf.inputs["Base Color"].is_linked and bsdf.inputs["Metallic"].default_value < 0.45 and bsdf.inputs["Roughness"].default_value < 0.25:
            return True
        return False

    # Tambem pintar pixels transparentes ou cinza-vidro na textura principal do corpo (caso seja 1 material so!)
    for o in objs:
        for i_slot, m in enumerate(o.data.materials):
            if eh_material_transparente(m):
                print(f"  isca_peixinho: trocado material transparente '{m.name}' em {o.name} por laranja claro opaco")
                o.data.materials[i_slot] = MAT_LARANJA_CLARO

    # Se a parte de tras do corpo ainda estiver num material com textura Base Color + alfa/vidro (sem ser gancho),
    # garantir que todos os pixels transparentes virem laranja claro e que nada fique transmissivo
    for m in list(bpy.data.materials):
        if m is MAT_LARANJA_CLARO or not m.use_nodes:
            continue
        bsdf = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if not bsdf:
            continue
        if bsdf.inputs["Base Color"].is_linked:
            nd = bsdf.inputs["Base Color"].links[0].from_node
            if nd.type == "TEX_IMAGE" and nd.image and nd.image.size[0] > 0:
                img = nd.image
                w, h = img.size
                if len(img.pixels) == w * h * 4:
                    arr = np.empty(w * h * 4, dtype=np.float32)
                    img.pixels.foreach_get(arr)
                    px = arr.reshape((-1, 4))
                    transp = px[:, 3] < 0.95
                    if transp.any():
                        px[transp, 0] = 1.0
                        px[transp, 1] = 0.68
                        px[transp, 2] = 0.32
                        px[:, 3] = 1.0
                        img.pixels.foreach_set(px.ravel())
                        img.pack()

    forcar_opaco(objs, cor_se_transparente=0xFFAE52, max_metal=0.55, min_rug=0.26)
    # A cauda e cromada: refletia o fundo e parecia vidro. Fica prateada e fosca.
    for o in objs:
        for m in o.data.materials:
            b = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None) if m and m.use_nodes else None
            if b and b.inputs["Base Color"].is_linked:
                for nome, valor in (("Metallic", 0.0), ("Roughness", 0.38)):
                    for lk in list(b.inputs[nome].links):
                        m.node_tree.links.remove(lk)
                    b.inputs[nome].default_value = valor
    estilizar_materiais(sat=1.22, brilho=1.15, max_lado=1024, max_noncolor=512)

    juntar_malhas(objs, "isca_peixinho")
    vazio("ponta", (tx, ty, z1))
    exportar_glb("isca_peixinho", altura_esperada=0.12, nos_esperados=("ponta",))
    render_previa("isca_peixinho")


# ---------------------------------------------------------------- 11. ISCA ARTICULADA (101 CORTADA EM 3 + CLIPE "nadar")
def _fatiar_malha(ob_origem, nome, z_min, z_max, mat_corte_idx):
    """Copia a malha, corta em [z_min, z_max] com tampas fechadas e retorna novo objeto."""
    bm = bmesh.new()
    bm.from_mesh(ob_origem.data)

    def cortar(z_plano, limpar_fora):
        res = bmesh.ops.bisect_plane(
            bm,
            geom=list(bm.verts) + list(bm.edges) + list(bm.faces),
            dist=1e-5,
            plane_co=(0.0, 0.0, z_plano),
            plane_no=(0.0, 0.0, 1.0),
            use_snap_center=False,
            clear_outer=limpar_fora,
            clear_inner=not limpar_fora,
        )
        bordas_corte = [g for g in res["geom_cut"] if isinstance(g, bmesh.types.BMEdge) and g.is_valid]
        if bordas_corte:
            try:
                filled = bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=bordas_corte)
                for g in filled.get("geom", []):
                    if isinstance(g, bmesh.types.BMFace) and g.is_valid:
                        g.material_index = mat_corte_idx
            except Exception:
                pass
        for f in bm.faces:
            if f.is_valid and all(abs(v.co.z - z_plano) < 2e-4 for v in f.verts):
                f.material_index = mat_corte_idx

    if z_min is not None:
        cortar(z_min, limpar_fora=False)
    if z_max is not None:
        cortar(z_max, limpar_fora=True)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    for mt in ob_origem.data.materials:
        me.materials.append(mt)
    if not me.uv_layers:
        me.uv_layers.new(name="UVMap")
    ob = bpy.data.objects.new(nome, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def _criar_anzol_estilizado(nome, pos_engate, mat_ouro, mat_aco, direcao_y=-1.0):
    """Cria um olhal dourado + garateia compacta e solida diretamente presa ao corpo."""
    x0, y0, z0 = pos_engate
    partes = []
    # Pino curto entrando dentro do corpo (para nunca parecer solto!)
    partes.append(cilindro(f"{nome}_pino", 0.0014, 0.0014, 0.006, (x0, y0 - direcao_y * 0.001, z0), mat_ouro, eixo="Y", seg=8))
    partes.append(toro_anel(f"{nome}_arg", 0.0028, 0.0009, (x0, y0 + direcao_y * 0.0032, z0), mat_ouro, seg_u=10, seg_v=5))
    # Haste e dois ganchos compactos estilizados
    y_h = y0 + direcao_y * 0.0065
    partes.append(cilindro(f"{nome}_haste", 0.0010, 0.0010, 0.007, (x0, y_h + direcao_y * 0.002, z0), mat_aco, eixo="Y", seg=8))
    for sg in (-1, 1):
        partes.append(tubo(
            f"{nome}_g{sg}",
            [
                (x0, y_h + direcao_y * 0.004, z0),
                (x0 + sg * 0.0042, y_h + direcao_y * 0.0085, z0 - 0.002),
                (x0 + sg * 0.0055, y_h + direcao_y * 0.0050, z0 - 0.0045),
            ],
            0.0009, mat_aco, seg=5,
        ))
    return juntar_malhas(partes, nome)


def gerar_isca_articulada():
    """Isola o corpo solido de 1 peixinho verde-tigre do 101 (sem garateias soltas que
    estragavam a decimacao/UV), corta em 3 partes com tampas + rotulas cilindricas douradas
    fechando as juntas, prende olhais e anzois direto no corpo e anima o clipe 'nadar' sem salto.
    """
    objs = importar_glb("101-fishing-lures-2")
    ob = objs[0]

    # 1) Isolar o peixinho do topo (bucket 2 = verde-tigre) e separar o CORPO SOLIDO dos anzois soltos!
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    ilhas = separar_ilhas_bmesh(bm)
    zs = [v.co.z for v in bm.verts]
    z_min, z_max = min(zs), max(zs)
    h_z = max(1e-6, z_max - z_min)

    buckets = [[], [], []]
    for ilha in ilhas:
        cz = sum(v.co.z for v in ilha) / len(ilha)
        bi = min(2, max(0, int((cz - z_min) / h_z * 3.0)))
        buckets[bi].append(ilha)

    ilhas_topo = buckets[2] if buckets[2] else buckets[0]

    # Achar a ilha de maior volume = corpo principal do peixe (sem as garateias finas que gastam 18 mil tris!)
    def vol_ilha(vs):
        p = np.array([[v.co.x, v.co.y, v.co.z] for v in vs], dtype=np.float64)
        mn_i, mx_i = p.min(axis=0), p.max(axis=0)
        d = mx_i - mn_i
        return float(d[0] * d[1] * d[2]), mn_i, mx_i

    corpo_ilha, c_vol, c_mn, c_mx = max(((il, *vol_ilha(il)) for il in ilhas_topo), key=lambda x: x[1])
    c_len = float(np.max(c_mx - c_mn))

    # Manter o corpo + olhos/barbela que fiquem encostados no corpo; descartar garateias/argolas soltas
    manter = set(corpo_ilha)
    for il in ilhas_topo:
        if il is corpo_ilha:
            continue
        vol_i, mn_i, mx_i = vol_ilha(il)
        cen_i = 0.5 * (mn_i + mx_i)
        # Ilhas coladas dentro do envoltorio do corpo (olhos, barbela)
        dentro = np.all(cen_i >= c_mn - c_len * 0.04) and np.all(cen_i <= c_mx + c_len * 0.04)
        # Descartar ganchos muito densos ou soltos fora da silhueta do corpo
        if dentro and len(il) < 1200:
            manter.update(il)

    apagar = [v for v in bm.verts if v not in manter]
    print(f"  isca_articulada: mantidos {len(manter)} verts do corpo (descartados {len(apagar)} de outros peixes/anzois)")
    bmesh.ops.delete(bm, geom=apagar, context="VERTS")
    bm.to_mesh(ob.data)
    bm.free()

    # 2) Alinhar eixo longo para +Z (cabeca/nariz em z = 0, cauda em z = 0.12) e fino em X
    pts = todos_vertices_np(objs)
    _, e0, e1, _ = eixo_principal_pca(pts)
    r_lo, r_hi = spread_radial_pontas(pts, e0, frac=0.28)
    dir_tip = e0 if r_lo >= r_hi else -e0
    transformar_malhas(objs, rotacao_para_eixo_z(dir_tip, e1))
    orientar_secao_fina_x(objs)

    # 3) Decimar levemente (o corpo ja e limpo!) preservando costuras de UV (delimit={'UV'}) -> zero triangulos rasgados!
    reduzir_malhas(objs, alvo=2400, limite=2900)
    z0, z1, (tx, ty) = normalizar_arma(objs, altura=0.12, frac_pega=0.0, engrossar=1.0, centro_pega_xy="eixo")
    forcar_opaco(objs, max_metal=0.35, min_rug=0.30)
    estilizar_materiais(sat=1.22, brilho=1.18, max_lado=1024, max_noncolor=512)

    # Recalcular perfis exatos do corpo nas juntas (fatia bem estreita +-2.5 mm, centro geometrico exato!)
    pts_full = todos_vertices_np([ob])

    def secao_em(z_alvo):
        m = np.abs(pts_full[:, 2] - z_alvo) <= 0.0028
        if m.sum() < 6:
            m = np.abs(pts_full[:, 2] - z_alvo) <= 0.006
        sub = pts_full[m] if m.sum() >= 6 else pts_full
        x_min_s, x_max_s = float(sub[:, 0].min()), float(sub[:, 0].max())
        y_min_s, y_max_s = float(sub[:, 1].min()), float(sub[:, 1].max())
        xc = 0.5 * (x_min_s + x_max_s)
        yc = 0.5 * (y_min_s + y_max_s)
        rx = max(0.0025, 0.5 * (x_max_s - x_min_s))
        ry = max(0.0040, 0.5 * (y_max_s - y_min_s))
        return xc, yc, y_min_s, y_max_s, rx, ry

    z_c1, z_c2 = 0.044, 0.082
    x_j1, y_j1, y1_lo, y1_hi, rx1, ry1 = secao_em(z_c1)
    x_j2, y_j2, y2_lo, y2_hi, rx2, ry2 = secao_em(z_c2)
    x_head, y_head, yh_lo, yh_hi, _, _ = secao_em(0.025)
    x_tail, y_tail, yt_lo, yt_hi, _, _ = secao_em(0.112)
    x_nose, y_nose, _, _, _, _ = secao_em(0.003)

    # Materiais das tampas internas, pinos dourados escondidos nas juntas e anzois
    MAT_CORTE = criar_mat("isca_junta_int", 0x16383E, rug=0.55, met=0.15)
    MAT_EIXO = criar_mat("isca_eixo_latao", 0xF2BD3A, rug=0.24, met=0.85)
    MAT_ACO = criar_mat("isca_anzol_aco", 0xD8E4EE, rug=0.22, met=0.88)
    ob.data.materials.append(MAT_CORTE)
    idx_corte = len(ob.data.materials) - 1

    # 4) Cortar em 3 segmentos bem justos (folga 0.5 mm fechada por pino interno escondido no miolo!)
    gap = 0.00025
    p1 = _fatiar_malha(ob, "parte_cabeca", None, z_c1 - gap, idx_corte)
    p2 = _fatiar_malha(ob, "parte_meio", z_c1 + gap, z_c2 - gap, idx_corte)
    p3 = _fatiar_malha(ob, "parte_cauda", z_c2 + gap, None, idx_corte)
    bpy.data.objects.remove(ob, do_unlink=True)

    # Pinos cilindricos compactos 100% ESCONDIDOS dentro da elipse do corpo (sem discos externos!):
    # r = 0.48 * rx e comprimento = 0.85 * min(ry, rx * 1.4) -> (0.48)^2 + (0.425)^2 = 0.41 < 1.0 (nunca vaza!)
    r_pin1 = rx1 * 0.48
    h_pin1 = min(ry1 * 0.85, rx1 * 1.35)
    rotula1 = cilindro("rot1_corpo", r_pin1, r_pin1, h_pin1, (x_j1, y_j1, z_c1), MAT_EIXO, eixo="Y", seg=12)

    r_pin2 = rx2 * 0.48
    h_pin2 = min(ry2 * 0.85, rx2 * 1.35)
    rotula2 = cilindro("rot2_corpo", r_pin2, r_pin2, h_pin2, (x_j2, y_j2, z_c2), MAT_EIXO, eixo="Y", seg=12)

    # Ferragens firmemente presas ao corpo (olhal de nariz + garateia na barriga da cabeca + gancho na cauda)
    olhal_nariz = toro_anel("olhal_nariz", 0.0032, 0.0010, (x_nose, y_nose, 0.0015), MAT_EIXO, seg_u=12, seg_v=5, rot=(0.0, math.pi / 2, 0.0))
    anzol_barriga = _criar_anzol_estilizado("anzol_barriga", (x_head, yh_lo + 0.001, 0.026), MAT_EIXO, MAT_ACO, direcao_y=-1.0)
    anzol_cauda = _criar_anzol_estilizado("anzol_cauda", (x_tail, yt_lo + 0.001, 0.108), MAT_EIXO, MAT_ACO, direcao_y=-1.0)

    # 5) Grupos de vertices rigidos (100% por segmento) antes de juntar
    def marcar_grupo(obj, nome_g):
        vg = obj.vertex_groups.new(name=nome_g)
        vg.add(list(range(len(obj.data.vertices))), 1.0, "REPLACE")

    for o_cab in (p1, olhal_nariz, anzol_barriga):
        marcar_grupo(o_cab, "eixo_cabeca")
    for o_meio in (p2, rotula1):
        marcar_grupo(o_meio, "eixo_meio")
    for o_cau in (p3, rotula2, anzol_cauda):
        marcar_grupo(o_cau, "eixo_cauda")

    malha = juntar_malhas([p1, olhal_nariz, anzol_barriga, p2, rotula1, p3, rotula2, anzol_cauda], "isca_articulada")

    if contar_tris([malha]) > 4700:
        reduzir_malhas([malha], alvo=3800, limite=4600)

    # 6) Armacao com 3 ossos rigidos exatamente no eixo geometrico do corpo
    sc = bpy.context.scene
    arm_data = bpy.data.armatures.new("isca_eixos")
    arm = bpy.data.objects.new("isca_eixos", arm_data)
    sc.collection.objects.link(arm)
    bpy.ops.object.select_all(action="DESELECT")
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")

    b0 = arm_data.edit_bones.new("eixo_cabeca")
    b0.head = (x_j1, y_j1, 0.000)
    b0.tail = (x_j1, y_j1, z_c1)
    b0.roll = 0.0

    b1 = arm_data.edit_bones.new("eixo_meio")
    b1.head = (x_j1, y_j1, z_c1)
    b1.tail = (x_j2, y_j2, z_c2)
    b1.parent = b0
    b1.use_connect = True
    b1.roll = 0.0

    b2 = arm_data.edit_bones.new("eixo_cauda")
    b2.head = (x_j2, y_j2, z_c2)
    b2.tail = (x_j2, y_j2, z1)
    b2.parent = b1
    b2.use_connect = True
    b2.roll = 0.0

    bpy.ops.object.mode_set(mode="OBJECT")

    malha.parent = arm
    mod = malha.modifiers.new("armacao", "ARMATURE")
    mod.object = arm

    # 7) Clipe "nadar" em ziguezague periodico (2.0 s, 24 fps, frames 0..48) sem salto
    sc.render.fps = 24
    sc.frame_start = 0
    sc.frame_end = 48

    bpy.ops.object.select_all(action="DESELECT")
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="POSE")
    pb0 = arm.pose.bones["eixo_cabeca"]
    pb1 = arm.pose.bones["eixo_meio"]
    pb2 = arm.pose.bones["eixo_cauda"]
    for pb in (pb0, pb1, pb2):
        pb.rotation_mode = "XYZ"

    N_FRAMES = 48
    for f in range(0, N_FRAMES + 1, 2):
        t = f / float(N_FRAMES)
        ang0 = math.radians(9.0) * math.sin(2.0 * math.pi * t)
        ang1 = math.radians(20.0) * math.sin(2.0 * math.pi * t - 1.25)
        ang2 = math.radians(28.0) * math.sin(2.0 * math.pi * t - 2.45)
        pb0.rotation_euler = (0.0, 0.0, ang0)
        pb1.rotation_euler = (0.0, 0.0, ang1)
        pb2.rotation_euler = (0.0, 0.0, ang2)
        pb0.keyframe_insert(data_path="rotation_euler", frame=f)
        pb1.keyframe_insert(data_path="rotation_euler", frame=f)
        pb2.keyframe_insert(data_path="rotation_euler", frame=f)

    bpy.ops.object.mode_set(mode="OBJECT")
    if arm.animation_data and arm.animation_data.action:
        arm.animation_data.action.name = "nadar"

    sc.frame_set(0)
    bpy.context.view_layer.update()

    vazio("ponta", (0.0, y_j2, z1))

    exportar_glb("isca_articulada", altura_esperada=0.12, nos_esperados=("ponta",), animar=True, clipe="nadar")
    render_previa("isca_articulada", animar_frame=12)


MAPA_IMPORTADAS = {
    "cana_1": gerar_cana_1,
    "cana_2": gerar_cana_2,
    "arpao_1": gerar_arpao_1,
    "arpao_3": gerar_arpao_3,
    "lanca_1": gerar_lanca_1,
    "lanca_2": gerar_lanca_2,
    "lanca_3": gerar_lanca_3,
    "isca_minhoca": gerar_isca_minhoca,
    "isca_colher": gerar_isca_colher,
    "isca_peixinho": gerar_isca_peixinho,
    "isca_articulada": gerar_isca_articulada,
}

if __name__ == "__main__":
    for fn in MAPA_IMPORTADAS.values():
        fn()
