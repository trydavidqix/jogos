"""Gera as 9 pecas do terceiro e ultimo grupo de armas de pescador em Blender 5.3:
  - bolhas_1     (084 Bubble Gun, 0,55 m)
  - bolhas_2     (085 The Super Bubbler, sem bolhas soltas em volta, 0,68 m)
  - lanca_agua_1 (086 Water gun sketch, pistola, 0,52 m)
  - lanca_agua_2 (087 Water Gun, canhao, 0,78 m)
  - baiacu_1     (093 Pufferfish pequeno, 0,30 m)
  - baiacu_2     (094 Pufferfish grande, 0,46 m)
  - remo_1       (088 Boat Oar, golpe rapido, 1,25 m)
  - escudo_1     (090 Tower Shield estilizado, defesa, 0,78 m)
  - gancho_1     (092 Grappling Hook em aco fosco + latao, 0,55 m)

(As 4 iscas elementais fogo/gelo/raio/veneno reutilizam isca_articulada.glb por material, sem GLB novo.)
Convencao: pega em (0, 0, 0), arma em pe apontando para +Z no Blender (= +Y no glTF/Three.js),
metal fosco (Metallic <= 0.65, Roughness >= 0.28), <= 5000 tris, textura <= 1024 px, < 4 MB.
"""
import math
import os
import sys
import numpy as np
import bpy
import bmesh
from mathutils import Vector, Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comum import (
    limpar_cena,
    importar_glb,
    bbox_malhas,
    transformar_malhas,
    contar_tris,
    reduzir_malhas,
    estilizar_materiais,
    remover_manchas_vermelhas,
    juntar_malhas,
    vazio,
    criar_mat,
    revolucao,
    cilindro,
    bloco,
    tubo,
    toro_anel,
    exportar_glb,
    render_previa,
)
from gerar_autorais import tex_madeira_pintada
from gerar_importadas import (
    todos_vertices_np,
    eixo_principal_pca,
    rotacao_para_eixo_z,
    spread_radial_pontas,
    normalizar_arma,
    separar_ilhas_bmesh,
)
from gerar_grupo2 import (
    achar_subpasta,
    metal_fosco,
    podar_ilhas_soltas,
    alinhar_cabeca_larga_cima,
)


def manter_apenas_corpo_principal(objs, margem_bbox=0.14):
    """Remove objetos ou ilhas soltas flutuando fora da silhueta da arma (ex.: bolhas decorativas no 085)."""
    if not objs:
        return objs
    # Achar o objeto (ou ilha) de maior volume = corpo da arma
    melhor_vol = -1.0
    c_mn = c_mx = None
    for o in objs:
        bm = bmesh.new()
        bm.from_mesh(o.data)
        for il in separar_ilhas_bmesh(bm):
            p = np.array([[v.co.x, v.co.y, v.co.z] for v in il], dtype=np.float64)
            mn_i, mx_i = p.min(axis=0), p.max(axis=0)
            d = mx_i - mn_i
            vol = float(d[0] * d[1] * d[2])
            if vol > melhor_vol:
                melhor_vol = vol
                c_mn = Vector(mn_i)
                c_mx = Vector(mx_i)
        bm.free()

    if c_mn is None:
        return objs
    c_len = max((c_mx - c_mn).x, (c_mx - c_mn).y, (c_mx - c_mn).z, 1e-4)
    pad = Vector((c_len * margem_bbox, c_len * margem_bbox, c_len * margem_bbox))
    lim_mn = c_mn - pad
    lim_mx = c_mx + pad

    manter = []
    for o in objs:
        bm = bmesh.new()
        bm.from_mesh(o.data)
        ilhas = separar_ilhas_bmesh(bm)
        apagar = []
        for il in ilhas:
            p = np.array([[v.co.x, v.co.y, v.co.z] for v in il], dtype=np.float64)
            mn_i, mx_i = Vector(p.min(axis=0)), Vector(p.max(axis=0))
            # Mantem se a ilha toca ou sobrepoe a caixa expandida do corpo principal
            toca = (
                mx_i.x >= lim_mn.x and mn_i.x <= lim_mx.x
                and mx_i.y >= lim_mn.y and mn_i.y <= lim_mx.y
                and mx_i.z >= lim_mn.z and mn_i.z <= lim_mx.z
            )
            if not toca:
                apagar.extend(il)
        if apagar and len(apagar) < len(bm.verts):
            print(f"  manter_apenas_corpo_principal: podados {len(apagar)} verts flutuantes em {o.name}")
            bmesh.ops.delete(bm, geom=apagar, context="VERTS")
            bm.to_mesh(o.data)
        elif apagar and len(apagar) == len(bm.verts):
            bm.free()
            bpy.data.objects.remove(o, do_unlink=True)
            continue
        bm.free()
        if len(o.data.polygons) > 0:
            manter.append(o)
        else:
            bpy.data.objects.remove(o, do_unlink=True)
    return manter


def alinhar_arma_de_tiro(objs, ponta_mais_larga=False):
    """Alinha pistola/canhao com cano em +Z, largura fina em X e empunhadura voltada para -Y."""
    pts = todos_vertices_np(objs)
    _, e0, e1, _ = eixo_principal_pca(pts)
    r_lo, r_hi = spread_radial_pontas(pts, e0, frac=0.30)
    if ponta_mais_larga:
        dir_tip = e0 if r_hi >= r_lo else -e0
    else:
        dir_tip = e0 if r_lo >= r_hi else -e0
    transformar_malhas(objs, rotacao_para_eixo_z(dir_tip, e1))

    # Perfil vertical no plano YZ (fino em X, altura da arma em Y)
    mn, mx = bbox_malhas(objs)
    if (mx.x - mn.x) > (mx.y - mn.y):
        transformar_malhas(objs, Matrix.Rotation(math.pi / 2, 4, "Z"))

    # Empunhadura na metade traseira voltada para -Y (como arpao_2 e arpao_3)
    pts = todos_vertices_np(objs)
    mn, mx = bbox_malhas(objs)
    tras = pts[pts[:, 2] < mn.z + 0.40 * (mx.z - mn.z)]
    frente = pts[pts[:, 2] > mn.z + 0.55 * (mx.z - mn.z)]
    if len(tras) > 10 and len(frente) > 10:
        if float(np.mean(tras[:, 1])) > float(np.mean(frente[:, 1])):
            transformar_malhas(objs, Matrix.Rotation(math.pi, 4, "Z"))


# ---------------------------------------------------------------- FALLBACKS AUTORAIS
def _autoral_pistola(nome, altura, cor_corpo, cor_det, cor_tanque, canhao=False):
    limpar_cena()
    CORPO = criar_mat(f"{nome}_c", cor_corpo, rug=0.36, met=0.12)
    DET = criar_mat(f"{nome}_d", cor_det, rug=0.34, met=0.25)
    TANQ = criar_mat(f"{nome}_t", cor_tanque, rug=0.30, met=0.10, coat=0.35)
    PEGA = criar_mat(f"{nome}_p", 0x223847, rug=0.65, met=0.0)
    z0 = -altura * 0.24
    z1 = altura * 0.76
    r_cano = 0.045 if canhao else 0.032
    partes = [
        bloco("pega", (0.042, 0.11, 0.056), (0, -0.025, 0.0), PEGA, 0.010, 1, rot=(-0.25, 0, 0)),
        cilindro("corpo", r_cano * 1.15, r_cano, altura * 0.72, (0, 0.048, z0 + altura * 0.50), CORPO, "Z", 14),
        cilindro("bocal", r_cano * 0.85, r_cano * 1.35, altura * 0.14, (0, 0.048, z1 - altura * 0.07), DET, "Z", 14),
        cilindro("tanque", r_cano * 1.1, r_cano * 1.1, altura * 0.36, (0, 0.048 + r_cano * 1.5, z0 + altura * 0.38), TANQ, "Z", 14),
    ]
    juntar_malhas(partes, nome)
    vazio("ponta", (0, 0.048, z1))
    exportar_glb(nome, altura_esperada=altura, nos_esperados=("ponta",))
    render_previa(nome)


def _autoral_baiacu(nome, altura, cor_corpo):
    limpar_cena()
    PEIXE = criar_mat(f"{nome}_c", cor_corpo, rug=0.45, met=0.0)
    BARR = criar_mat(f"{nome}_b", 0xFFF2CC, rug=0.50, met=0.0)
    ESPIN = criar_mat(f"{nome}_e", 0xD98B2B, rug=0.45, met=0.0)
    r = altura * 0.42
    cz = altura * 0.50
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=12, radius=r)
    from comum import novo_obj, suavizar, projetar_uv_caixa
    ob_c = novo_obj("corpo", bm, PEIXE, (0, 0, cz))
    suavizar(ob_c); projetar_uv_caixa(ob_c)
    partes = [ob_c]
    for k in range(12):
        a = k * math.pi * 2 / 12
        partes.append(cilindro(f"esp_{k}", 0.015, 0.002, r * 0.42, (math.cos(a) * r * 1.05, math.sin(a) * r * 1.05, cz), ESPIN, "Z", 6, rot=(math.pi / 2, 0, a - math.pi / 2)))
    partes.append(cilindro("topo_e", 0.016, 0.002, altura * 0.16, (0, 0, altura - altura * 0.08), ESPIN, "Z", 6))
    partes.append(cilindro("base_e", 0.016, 0.016, 0.012, (0, 0, 0.006), BARR, "Z", 8))
    juntar_malhas(partes, nome)
    vazio("ponta", (0, 0, altura))
    exportar_glb(nome, altura_esperada=altura, nos_esperados=("ponta",))
    render_previa(nome)


# ---------------------------------------------------------------- 1. BOLHAS 1 (AUTORAL NO ESTILO DO BOLHAS_2, 0.55 m)
def gerar_bolhas_1():
    """Pistola de bolhas autoral limpa no mesmo estilo alegre do bolhas_2 (pega em 0,0,0, ponta em +Z/+Y)."""
    limpar_cena()
    CIANO = criar_mat("bolhas1_ciano", 0x45C2EA, rug=0.34, met=0.08, coat=0.25)
    ROSA = criar_mat("bolhas1_rosa", 0xF564B3, rug=0.30, met=0.05, coat=0.35)
    LILAS = criar_mat("bolhas1_lilas", 0x7A6CE8, rug=0.40, met=0.05)
    AMAR = criar_mat("bolhas1_amar", 0xFFD248, rug=0.32, met=0.10, coat=0.20)
    BRAN = criar_mat("bolhas1_bran", 0xEEF8FF, rug=0.34, met=0.05)

    # Convencao de arma de tiro igual a bolhas_2: cano em +Z, pega em (0,0,0) voltada para -Y
    # Altura total exata: z de -0.14 a +0.41 (0.55 m)
    partes = [
        # Punho anatomico centrado na origem (0, 0, 0)
        bloco("punho", (0.044, 0.135, 0.068), (0.0, -0.025, 0.0), LILAS, 0.014, 2, rot=(-0.28, 0.0, 0.0)),
        bloco("base_punho", (0.050, 0.046, 0.076), (0.0, -0.088, -0.022), CIANO, 0.010, 1, rot=(-0.28, 0.0, 0.0)),
        # Guarda-mato e gatilho amarelo
        bloco("guarda_frente", (0.024, 0.058, 0.016), (0.0, -0.010, 0.088), CIANO, 0.005, 1),
        bloco("guarda_baixo", (0.024, 0.016, 0.072), (0.0, -0.036, 0.054), CIANO, 0.005, 1),
        bloco("gatilho", (0.018, 0.040, 0.018), (0.0, -0.005, 0.058), AMAR, 0.005, 1, rot=(0.35, 0.0, 0.0)),
        # Corpo principal arredondado da pistola (de z=-0.14 ate z=+0.26)
        bloco("corpo", (0.084, 0.092, 0.360), (0.0, 0.058, 0.060), CIANO, 0.022, 2),
        cilindro("traseira", 0.038, 0.042, 0.048, (0.0, 0.058, -0.116), LILAS, "Z", 16),
        bloco("crista_topo", (0.032, 0.028, 0.240), (0.0, 0.112, 0.085), AMAR, 0.008, 1),
        # Frasco rosa de sabao preso ao corpo com dois aneis ciano
        cilindro("frasco", 0.048, 0.048, 0.175, (0.0, 0.132, 0.045), ROSA, "Z", 18),
        cilindro("tampa_frasco", 0.032, 0.036, 0.036, (0.0, 0.132, 0.145), BRAN, "Z", 16),
        cilindro("fundo_frasco", 0.046, 0.036, 0.026, (0.0, 0.132, -0.052), ROSA, "Z", 16),
        toro_anel("abracadeira_1", 0.051, 0.009, (0.0, 0.132, 0.005), CIANO, 18, 6),
        toro_anel("abracadeira_2", 0.051, 0.009, (0.0, 0.132, 0.095), CIANO, 18, 6),
        # Tubo ligando o frasco ao bocal
        tubo("mangueira", [(0.0, 0.132, 0.160), (0.0, 0.138, 0.215), (0.0, 0.095, 0.245), (0.0, 0.062, 0.255)], 0.012, LILAS, 8),
        # Bocal soprador em funil + coroa tripla de aneis de bolhas na ponta (+Z)
        cilindro("pescoco_bocal", 0.034, 0.030, 0.055, (0.0, 0.058, 0.265), BRAN, "Z", 16),
        cilindro("funil_bocal", 0.030, 0.064, 0.095, (0.0, 0.058, 0.340), CIANO, "Z", 20),
        toro_anel("aro_principal", 0.064, 0.011, (0.0, 0.058, 0.398), AMAR, 22, 8),
        toro_anel("aro_interno", 0.034, 0.007, (0.0, 0.058, 0.398), ROSA, 18, 6),
        toro_anel("aro_bolha_e", 0.020, 0.006, (-0.056, 0.088, 0.395), ROSA, 14, 6),
        toro_anel("aro_bolha_d", 0.020, 0.006, (0.056, 0.088, 0.395), ROSA, 14, 6),
    ]
    ob = juntar_malhas(partes, "bolhas_1")
    # Assar matrix_world na malha para a origem ficar exatamente em (0, 0, 0) sem rotacao residual
    bpy.context.view_layer.update()
    mw = ob.matrix_world.copy()
    ob.matrix_world = Matrix.Identity(4)
    ob.data.transform(mw)
    ob.data.update()
    mn, mx = bbox_malhas([ob])
    h_atual = mx.z - mn.z
    if abs(h_atual - 0.55) > 0.005:
        escala = 0.55 / max(h_atual, 1e-4)
        transformar_malhas([ob], Matrix.Scale(escala, 4))
        mn, mx = bbox_malhas([ob])
    vazio("ponta", (0.0, 0.058, mx.z))
    exportar_glb("bolhas_1", altura_esperada=0.55, nos_esperados=("ponta",))
    render_previa("bolhas_1")


# ---------------------------------------------------------------- 2. BOLHAS 2 (085 THE SUPER BUBBLER)
def gerar_bolhas_2():
    sub = achar_subpasta("085")
    if not sub:
        return _autoral_pistola("bolhas_2", 0.68, 0x3BD6F0, 0xFF4CA8, 0xA25BFF, canhao=True)
    objs = importar_glb(sub)
    # 085 traz varias bolhas decorativas soltas ao redor -> manter APENAS o corpo da arma!
    objs = manter_apenas_corpo_principal(objs, margem_bbox=0.06)
    # Bocal dianteiro fino, tanque/empunhadura atras mais largo
    alinhar_arma_de_tiro(objs, ponta_mais_larga=False)
    reduzir_malhas(objs, alvo=4000, limite=4750)
    z0, z1, (tx, ty) = normalizar_arma(objs, altura=0.68, frac_pega=0.26, engrossar=1.0)
    metal_fosco(objs, max_metal=0.35, min_rug=0.30)
    estilizar_materiais(sat=1.16, brilho=1.10, max_lado=768, max_noncolor=512)
    juntar_malhas(objs, "bolhas_2")
    vazio("ponta", (tx, ty, z1))
    exportar_glb("bolhas_2", altura_esperada=0.68, nos_esperados=("ponta",), formato_img="JPEG", qualidade_img=85)
    render_previa("bolhas_2")


def _remover_contorno_invertido(objs):
    """Remove malhas/ilhas de contorno escuro (inverted hull) comuns em modelos sketch/toon."""
    manter = []
    for o in objs:
        # Remove objetos cujo unico material e contorno escuro/preto
        nomes_mat = " ".join((m.name.lower() for m in o.data.materials if m))
        if any(k in nomes_mat for k in ("outline", "ink", "stroke", "lineart", "contour")):
            bpy.data.objects.remove(o, do_unlink=True)
            continue

        bm = bmesh.new()
        bm.from_mesh(o.data)
        bm.faces.ensure_lookup_table()
        ilhas = separar_ilhas_bmesh(bm)
        apagar = []
        for il in ilhas:
            il_set = set(il)
            faces_il = [f for f in bm.faces if f.verts[0] in il_set]
            if len(faces_il) < 4:
                continue
            pts = np.array([[v.co.x, v.co.y, v.co.z] for v in il], dtype=np.float64)
            centro = Vector(pts.mean(axis=0))
            soma_dot = 0.0
            for f in faces_il:
                vdir = f.calc_center_median() - centro
                if vdir.length > 1e-6:
                    soma_dot += f.normal.dot(vdir.normalized())
            # Casca invertida tem normais apontando para dentro (< -0.15)
            if soma_dot / len(faces_il) < -0.15:
                apagar.extend(il)

        if apagar and len(apagar) < len(bm.verts):
            print(f"  _remover_contorno_invertido: removidos {len(apagar)} verts de contorno em {o.name}")
            bmesh.ops.delete(bm, geom=apagar, context="VERTS")
            bm.to_mesh(o.data)
        elif apagar and len(apagar) == len(bm.verts):
            bm.free()
            bpy.data.objects.remove(o, do_unlink=True)
            continue
        bm.free()
        if len(o.data.polygons) > 0:
            manter.append(o)
        else:
            bpy.data.objects.remove(o, do_unlink=True)
    return manter


def _amostrar_cor_face_imagem(img_arr, uv_xy):
    H, W, _ = img_arr.shape
    u = float(uv_xy[0]) % 1.0
    v = float(uv_xy[1]) % 1.0
    ix = min(W - 1, max(0, int(u * (W - 1))))
    iy = min(H - 1, max(0, int(v * (H - 1))))
    return img_arr[iy, ix, :3]


def _imagem_para_array(img):
    if not img or img.size[0] == 0 or img.size[1] == 0:
        return None
    w, h = img.size[0], img.size[1]
    buf = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(buf)
    return buf.reshape((h, w, 4))


def _pintar_lanca_agua_cores_lisas(objs):
    """Remove texturas estragadas do 086 e pinta cada peca com cores lisas (azul, laranja, amarelo)."""
    AZUL = criar_mat("la1_azul", 0x2692E8, rug=0.34, met=0.08, coat=0.25)
    LARANJA = criar_mat("la1_laranja", 0xFF8424, rug=0.32, met=0.05, coat=0.28)
    AMARELO = criar_mat("la1_amarelo", 0xFFD038, rug=0.36, met=0.05, coat=0.18)
    mats_novos = [AZUL, LARANJA, AMARELO]

    mn_g, mx_g = bbox_malhas(objs)
    meio_y = 0.5 * (mn_g.y + mx_g.y)
    h_z = max(mx_g.z - mn_g.z, 1e-4)

    for o in objs:
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bm.faces.ensure_lookup_table()
        ilhas = separar_ilhas_bmesh(bm)

        # Classificar cada ilha (ou face se ilha unica) em azul / laranja / amarelo
        o.data.materials.clear()
        for m in mats_novos:
            o.data.materials.append(m)

        if len(ilhas) >= 3:
            # Achar a ilha mais volumosa para o deposito laranja
            infos = []
            for il in ilhas:
                p = np.array([[v.co.x, v.co.y, v.co.z] for v in il], dtype=np.float64)
                d = p.max(axis=0) - p.min(axis=0)
                vol = float(d[0] * d[1] * d[2])
                c = p.mean(axis=0)
                infos.append((il, vol, c, p.min(axis=0), p.max(axis=0)))
            infos.sort(key=lambda t: t[1], reverse=True)
            for idx, (il, vol, c, mn_i, mx_i) in enumerate(infos):
                il_set = set(il)
                if idx == 0:
                    mat_idx = 1  # Deposito principal grande -> laranja
                elif c[2] > mx_g.z - 0.22 * h_z or c[2] < mn_g.z + 0.28 * h_z or idx % 3 == 2:
                    mat_idx = 2  # Bocal, gatilho, detalhes -> amarelo
                else:
                    mat_idx = 0  # Corpo/cano -> azul
                for f in bm.faces:
                    if f.verts[0] in il_set:
                        f.material_index = mat_idx
        else:
            # Malha soldada: dividir por regiao geometrica (deposito +Y laranja, ponta/gatilho amarelo, corpo azul)
            for f in bm.faces:
                fc = f.calc_center_median()
                if fc.z > mx_g.z - 0.16 * h_z or (fc.y < meio_y - 0.03 and fc.z < mn_g.z + 0.42 * h_z):
                    f.material_index = 2  # amarelo
                elif fc.y > meio_y + 0.015:
                    f.material_index = 1  # laranja
                else:
                    f.material_index = 0  # azul

        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(o.data)
        bm.free()
        if o.data.polygons:
            o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))


def _limpar_logo_lanca_agua_2(objs):
    """Remove logotipo do deposito laranja do 087 substituindo por cores lisas limpas (laranja, ciano, azul)."""
    LARANJA = criar_mat("la2_laranja", 0xF2841D, rug=0.34, met=0.06, coat=0.22)
    CIANO = criar_mat("la2_ciano", 0x3AC4E8, rug=0.34, met=0.08, coat=0.20)
    AZUL = criar_mat("la2_azul", 0x2074C8, rug=0.36, met=0.10, coat=0.18)
    mats_limpos = [LARANJA, CIANO, AZUL]

    # Cachear arrays de imagens existentes antes de limpar materiais
    img_por_mat = {}
    for o in objs:
        for m in o.data.materials:
            if not m or m.name in img_por_mat:
                continue
            arr = None
            if m.use_nodes:
                for n in m.node_tree.nodes:
                    if n.type == "TEX_IMAGE" and n.image:
                        arr = _imagem_para_array(n.image)
                        if arr is not None:
                            break
            img_por_mat[m.name] = arr

    for o in list(objs):
        nomes = " ".join((m.name.lower() for m in o.data.materials if m))
        if any(k in nomes for k in ("logo", "decal", "sticker", "label")):
            bpy.data.objects.remove(o, do_unlink=True)
            objs.remove(o)
            continue

        bm = bmesh.new()
        bm.from_mesh(o.data)
        bm.faces.ensure_lookup_table()
        bm.faces.index_update()
        uv_layer = bm.loops.layers.uv.active
        mats_antigos = list(o.data.materials)

        # Classificar cada face em 0=laranja, 1=ciano, 2=azul pela cor original da textura/material
        face_cls = []
        for f in bm.faces:
            m = mats_antigos[f.material_index] if f.material_index < len(mats_antigos) else None
            rgb = np.array([0.2, 0.6, 0.9], dtype=np.float32)
            if m:
                arr = img_por_mat.get(m.name)
                if arr is not None and uv_layer is not None:
                    u = sum(l[uv_layer].uv.x for l in f.loops) / len(f.loops)
                    v = sum(l[uv_layer].uv.y for l in f.loops) / len(f.loops)
                    rgb = _amostrar_cor_face_imagem(arr, (u, v))
                elif m.use_nodes:
                    bsdf = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
                    if bsdf:
                        c = bsdf.inputs["Base Color"].default_value
                        rgb = np.array([c[0], c[1], c[2]], dtype=np.float32)

            r, g, b = float(rgb[0]), float(rgb[1]), float(rgb[2])
            # Branco/cinza do logotipo -> marcar como -1 para herdar da vizinhanca (laranja do tanque!)
            sat = max(r, g, b) - min(r, g, b)
            if sat < 0.14 and (r + g + b) > 1.35:
                face_cls.append(-1)
            elif r > b + 0.10:
                face_cls.append(0)  # laranja (deposito, esfera e tampa do cano)
            elif g > 0.42 and b > 0.45:
                face_cls.append(1)  # ciano claro (corpo/empunhadura)
            else:
                face_cls.append(2)  # azul medio (cano)

        # Se a ilha for majoritariamente laranja (ex.: tanque com adesivo colorido), pintar toda a ilha de laranja!
        ilhas = separar_ilhas_bmesh(bm)
        for il in ilhas:
            il_set = set(il)
            idxs = [f.index for f in bm.faces if f.verts[0] in il_set]
            if not idxs:
                continue
            cont = [0, 0, 0]
            for fi in idxs:
                if face_cls[fi] >= 0:
                    cont[face_cls[fi]] += 1
            tot = sum(cont)
            if tot > 0 and cont[0] / tot >= 0.48:
                for fi in idxs:
                    face_cls[fi] = 0

        # Propagar vizinhos para eliminar quaisquer triangulos neutros/manchas do logotipo
        for _ in range(6):
            mudou = False
            for f in bm.faces:
                if face_cls[f.index] >= 0:
                    continue
                votos = [0, 0, 0]
                for e in f.edges:
                    for nf in e.link_faces:
                        c = face_cls[nf.index]
                        if c >= 0:
                            votos[c] += 1
                if sum(votos) > 0:
                    face_cls[f.index] = int(np.argmax(votos))
                    mudou = True
            if not mudou:
                break

        o.data.materials.clear()
        for m in mats_limpos:
            o.data.materials.append(m)
        for f in bm.faces:
            c = face_cls[f.index]
            f.material_index = c if c >= 0 else 0
        bm.to_mesh(o.data)
        bm.free()
        if o.data.polygons:
            o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))


# ---------------------------------------------------------------- 3. LANCA-AGUA 1 (086 WATER GUN - CORES LISAS)
def gerar_lanca_agua_1():
    sub = achar_subpasta("086")
    if not sub:
        return _autoral_pistola("lanca_agua_1", 0.52, 0x2692E8, 0xFFD038, 0xFF8424, canhao=False)
    objs = importar_glb(sub)
    objs = _remover_contorno_invertido(objs)
    objs = manter_apenas_corpo_principal(objs, margem_bbox=0.12)
    alinhar_arma_de_tiro(objs, ponta_mais_larga=False)
    reduzir_malhas(objs, alvo=3800, limite=4700)
    z0, z1, (tx, ty) = normalizar_arma(objs, altura=0.52, frac_pega=0.26, engrossar=1.0)
    _pintar_lanca_agua_cores_lisas(objs)
    juntar_malhas(objs, "lanca_agua_1")
    vazio("ponta", (tx, ty, z1))
    exportar_glb("lanca_agua_1", altura_esperada=0.52, nos_esperados=("ponta",))
    render_previa("lanca_agua_1")


# ---------------------------------------------------------------- 4. LANCA-AGUA 2 (087 WATER GUN - SEM LOGOTIPO)
def gerar_lanca_agua_2():
    sub = achar_subpasta("087")
    if not sub:
        return _autoral_pistola("lanca_agua_2", 0.78, 0x3AC4E8, 0x2074C8, 0xF2841D, canhao=True)
    objs = importar_glb(sub)
    objs = manter_apenas_corpo_principal(objs, margem_bbox=0.10)
    alinhar_arma_de_tiro(objs, ponta_mais_larga=False)
    reduzir_malhas(objs, alvo=4000, limite=4750)
    z0, z1, (tx, ty) = normalizar_arma(objs, altura=0.78, frac_pega=0.26, engrossar=1.0)
    _limpar_logo_lanca_agua_2(objs)
    juntar_malhas(objs, "lanca_agua_2")
    vazio("ponta", (tx, ty, z1))
    exportar_glb("lanca_agua_2", altura_esperada=0.78, nos_esperados=("ponta",))
    render_previa("lanca_agua_2")


# ---------------------------------------------------------------- 5. BAIACU-BOMBA 1 (093 PUFFERFISH PEQUENO)
def gerar_baiacu_1():
    sub = achar_subpasta("093")
    if not sub:
        return _autoral_baiacu("baiacu_1", 0.30, 0xF5D248)
    objs = importar_glb(sub)
    objs = podar_ilhas_soltas(objs)
    # 093 ja e bem redondinho e simpatico; centralizar e colocar base em z = 0, topo em z = 0.30
    mn, mx = bbox_malhas(objs)
    transformar_malhas(objs, Matrix.Translation(-0.5 * (mn + mx)))
    reduzir_malhas(objs, alvo=3400, limite=4600)
    z0, z1, (tx, ty) = normalizar_arma(objs, altura=0.30, frac_pega=0.0, engrossar=1.0, centro_pega_xy="centro")
    metal_fosco(objs, max_metal=0.20, min_rug=0.42)
    estilizar_materiais(sat=1.22, brilho=1.12, max_lado=1024, max_noncolor=512)
    juntar_malhas(objs, "baiacu_1")
    vazio("ponta", (0.0, 0.0, z1))
    exportar_glb("baiacu_1", altura_esperada=0.30, nos_esperados=("ponta",))
    render_previa("baiacu_1")


# ---------------------------------------------------------------- 6. BAIACU-BOMBA 2 (DERIVADO DO 093 APROVADO: MAIOR, INCHADO, ESPINHOS MAIS LONGOS, COR CORAL-LARANJA)
def _recolorir_baiacu_coral(objs):
    """Transforma o amarelo do 093 em laranja-coral vivo (preservando barriga branca e olhos escuros)."""
    vistos_img = set()
    for o in objs:
        # 1) Materiais com cor lisa ou textura
        for m in o.data.materials:
            if not m or not m.use_nodes:
                continue
            bsdf = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
            if not bsdf:
                continue
            bc = bsdf.inputs["Base Color"]
            if not bc.is_linked:
                r, g, b, a = bc.default_value
                # Amarelo/dourado quente (nao branco nem preto) -> coral-tangerina vivo
                if r > 0.25 and g > 0.15 and (r - b) > 0.12:
                    bc.default_value = (min(1.0, r * 1.25 + 0.08), g * 0.36, b * 0.18, a)
            else:
                for n in m.node_tree.nodes:
                    if n.type == "TEX_IMAGE" and n.image and n.image.name not in vistos_img:
                        vistos_img.add(n.image.name)
                        img = n.image
                        w, h = img.size[0], img.size[1]
                        if w == 0 or h == 0:
                            continue
                        arr = np.empty(w * h * 4, dtype=np.float32)
                        img.pixels.foreach_get(arr)
                        px = arr.reshape((h, w, 4))
                        mask = (px[..., 0] > 0.30) & (px[..., 1] > 0.20) & ((px[..., 0] - px[..., 2]) > 0.14)
                        px[mask, 0] = np.clip(px[mask, 0] * 1.18 + 0.06, 0.0, 1.0)
                        px[mask, 1] = np.clip(px[mask, 1] * 0.48, 0.0, 1.0)
                        px[mask, 2] = np.clip(px[mask, 2] * 0.28, 0.0, 1.0)
                        img.pixels.foreach_set(px.ravel())
                        img.pack()
        # 2) Atributos de cor de vertice (caso o modelo Poly use vertex colors)
        for ca in o.data.color_attributes:
            for item in ca.data:
                r, g, b, a = item.color
                if r > 0.25 and g > 0.15 and (r - b) > 0.12:
                    item.color = (min(1.0, r * 1.25 + 0.08), g * 0.36, b * 0.18, a)


def gerar_baiacu_2():
    sub = achar_subpasta("093")
    if not sub:
        return _autoral_baiacu("baiacu_2", 0.46, 0xFF7624)
    objs = importar_glb(sub)
    objs = podar_ilhas_soltas(objs)
    mn, mx = bbox_malhas(objs)
    transformar_malhas(objs, Matrix.Translation(-0.5 * (mn + mx)))
    reduzir_malhas(objs, alvo=3800, limite=4700)

    # Inchar corpo e alongar os espinhos para fora (diferenca clara de silhueta em relacao ao baiacu_1)
    pts = todos_vertices_np(objs)
    centro = pts.mean(axis=0)
    dists = np.linalg.norm(pts - centro, axis=1)
    r_corpo = float(np.percentile(dists, 72))
    for o in objs:
        for v in o.data.vertices:
            dv = np.array([v.co.x - centro[0], v.co.y - centro[1], v.co.z - centro[2]], dtype=np.float64)
            r = float(np.linalg.norm(dv))
            if r > r_corpo and r > 1e-5:
                extra = (r - r_corpo) * 0.55
                fator = (r + extra) / r
                v.co.x = centro[0] + dv[0] * fator
                v.co.y = centro[1] + dv[1] * fator
                v.co.z = centro[2] + dv[2] * fator
            else:
                # Corpo ligeiramente mais bojudo e inchado
                v.co.x = centro[0] + dv[0] * 1.08
                v.co.y = centro[1] + dv[1] * 1.08
                v.co.z = centro[2] + dv[2] * 1.04
        o.data.update()

    _recolorir_baiacu_coral(objs)
    z0, z1, (tx, ty) = normalizar_arma(objs, altura=0.46, frac_pega=0.0, engrossar=1.0, centro_pega_xy="centro")
    metal_fosco(objs, max_metal=0.20, min_rug=0.42)
    estilizar_materiais(sat=1.22, brilho=1.12, max_lado=1024, max_noncolor=512)
    juntar_malhas(objs, "baiacu_2")
    vazio("ponta", (0.0, 0.0, z1))
    exportar_glb("baiacu_2", altura_esperada=0.46, nos_esperados=("ponta",))
    render_previa("baiacu_2")


# ---------------------------------------------------------------- 7. REMO (088 BOAT OAR, 1.25 m)
def gerar_remo_1():
    sub = achar_subpasta("088")
    if not sub:
        limpar_cena()
        mad_a, mad_n = tex_madeira_pintada("remo1_mad", 0xDF9654, 0x995826, semente=88)
        MAD = criar_mat("remo_mad", 0xDF9654, rug=0.48, met=0.0, alb=mad_a, nrm=mad_n)
        partes = [
            cilindro("cabo", 0.017, 0.018, 0.85, (0, 0, 0.12), MAD, "Z", 14),
            bloco("pa", (0.16, 0.022, 0.44), (0, 0, 0.72), MAD, 0.008, 1),
        ]
        juntar_malhas(partes, "remo_1")
        vazio("ponta", (0, 0, 0.94))
        exportar_glb("remo_1", altura_esperada=1.25, nos_esperados=("ponta",))
        render_previa("remo_1")
        return
    objs = importar_glb(sub)
    objs = podar_ilhas_soltas(objs)
    # Pa larga em +Z, aberta em X, pega em 26% do cabo
    alinhar_cabeca_larga_cima(objs, abrir_em_x=True, frac=0.32)
    reduzir_malhas(objs, alvo=3600, limite=4600)
    z0, z1, (tx, ty) = normalizar_arma(objs, altura=1.25, frac_pega=0.26, engrossar=1.08)
    metal_fosco(objs, max_metal=0.25, min_rug=0.42)
    estilizar_materiais(sat=1.22, brilho=1.15, max_lado=1024, max_noncolor=512)
    juntar_malhas(objs, "remo_1")
    vazio("ponta", (tx, ty, z1))
    exportar_glb("remo_1", altura_esperada=1.25, nos_esperados=("ponta",), formato_img="JPEG", qualidade_img=88)
    render_previa("remo_1")


# ---------------------------------------------------------------- 8. ESCUDO (090 STYLIZED TOWER SHIELD, 0.78 m)
def gerar_escudo_1():
    sub = achar_subpasta("090")
    if not sub:
        limpar_cena()
        mad_a, mad_n = tex_madeira_pintada("esc1_mad", 0xB87A42, 0x6F421E, semente=90)
        MAD = criar_mat("esc_mad", 0xB87A42, rug=0.52, met=0.0, alb=mad_a, nrm=mad_n)
        FER = criar_mat("esc_fer", 0x7A8B99, rug=0.38, met=0.58)
        partes = [
            bloco("corpo", (0.50, 0.055, 0.78), (0, 0, 0.06), MAD, 0.018, 2),
            cilindro("umbo", 0.11, 0.08, 0.05, (0, -0.04, 0.06), FER, "Y", 16),
        ]
        juntar_malhas(partes, "escudo_1")
        vazio("ponta", (0, 0, 0.45))
        exportar_glb("escudo_1", altura_esperada=0.78, nos_esperados=("ponta",))
        render_previa("escudo_1")
        return
    objs = importar_glb(sub)
    objs = podar_ilhas_soltas(objs)
    # Escudo em pe: eixo maior em Z, largura em X, espessura fina em Y
    pts = todos_vertices_np(objs)
    _, e0, e1, _ = eixo_principal_pca(pts)
    # Parte superior do escudo torre e mais larga que a ponta inferior -> topo largo em +Z!
    r_lo, r_hi = spread_radial_pontas(pts, e0, frac=0.28)
    dir_tip = e0 if r_hi >= r_lo else -e0
    transformar_malhas(objs, rotacao_para_eixo_z(dir_tip, e1))
    mn, mx = bbox_malhas(objs)
    if (mx.y - mn.y) > (mx.x - mn.x):
        transformar_malhas(objs, Matrix.Rotation(math.pi / 2, 4, "Z"))
    # Frente com umbo virada para -Y no Blender (= +Z no glTF/Three.js, voltada para o inimigo)
    # e pegas de couro voltadas para +Y no Blender (= -Z no glTF, junto ao braco do heroi)
    transformar_malhas(objs, Matrix.Rotation(math.pi, 4, "Z"))

    reduzir_malhas(objs, alvo=3900, limite=4750)
    z0, z1, (tx, ty) = normalizar_arma(objs, altura=0.78, frac_pega=0.42, engrossar=1.0, centro_pega_xy="centro")
    metal_fosco(objs, max_metal=0.55, min_rug=0.38)
    remover_manchas_vermelhas(modo="madeira")
    estilizar_materiais(sat=1.18, brilho=1.18, max_lado=768, max_noncolor=512)
    juntar_malhas(objs, "escudo_1")
    vazio("ponta", (0.0, 0.0, z1))
    exportar_glb("escudo_1", altura_esperada=0.78, nos_esperados=("ponta",), formato_img="JPEG", qualidade_img=85)
    render_previa("escudo_1")


# ---------------------------------------------------------------- 9. GANCHO (092 GRAPPLING HOOK, 0.55 m)
def gerar_gancho_1():
    sub = achar_subpasta("092")
    if not sub:
        limpar_cena()
        ACO = criar_mat("gan_aco", 0x6F879B, rug=0.36, met=0.60)
        LATAO = criar_mat("gan_lat", 0xE5B03B, rug=0.32, met=0.62)
        partes = [
            cilindro("haste", 0.020, 0.022, 0.42, (0, 0, 0.21), ACO, "Z", 12),
            toro_anel("argola", 0.045, 0.012, (0, 0, -0.02), LATAO, 16, 6, rot=(math.pi / 2, 0, 0)),
        ]
        for i in range(3):
            a = i * math.pi * 2 / 3
            ca, sa = math.cos(a), math.sin(a)
            partes.append(tubo(f"garra_{i}", [(0, 0, 0.43), (ca * 0.10, sa * 0.10, 0.45), (ca * 0.16, sa * 0.16, 0.36), (ca * 0.14, sa * 0.14, 0.28)], 0.016, ACO, 8))
        juntar_malhas(partes, "gancho_1")
        vazio("ponta", (0, 0, 0.46))
        exportar_glb("gancho_1", altura_esperada=0.55, nos_esperados=("ponta",))
        render_previa("gancho_1")
        return
    objs = importar_glb(sub)
    objs = podar_ilhas_soltas(objs)
    # 3 garras largas no topo (+Z), argola embaixo (-Z)
    alinhar_cabeca_larga_cima(objs, abrir_em_x=True, frac=0.34)
    reduzir_malhas(objs, alvo=3400, limite=4500)
    z0, z1, (tx, ty) = normalizar_arma(objs, altura=0.55, frac_pega=0.18, engrossar=1.08)
    metal_fosco(objs, max_metal=0.58, min_rug=0.34)
    # 092 original e cinza bem claro liso -> dar tom aco-azul nautico fosco + colar de latao na pega!
    for o in objs:
        for m in o.data.materials:
            if m and m.use_nodes:
                bsdf = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
                if bsdf and not bsdf.inputs["Base Color"].is_linked:
                    bsdf.inputs["Base Color"].default_value = (0.34, 0.44, 0.54, 1.0)
                    bsdf.inputs["Metallic"].default_value = 0.56
                    bsdf.inputs["Roughness"].default_value = 0.36
    LATAO = criar_mat("gancho1_latao", 0xE5B03B, rug=0.30, met=0.62)
    COURO = criar_mat("gancho1_pega", 0x1F6E7A, rug=0.66, met=0.0)
    extras = [
        revolucao("gancho_pega", [(-0.045, 0.022), (-0.015, 0.027), (0.015, 0.027), (0.045, 0.022)], COURO, 14, "Z"),
        revolucao("gancho_anel_b", [(-0.056, 0.022), (-0.048, 0.029), (-0.040, 0.022)], LATAO, 14, "Z"),
        revolucao("gancho_anel_c", [(0.040, 0.022), (0.048, 0.029), (0.056, 0.022)], LATAO, 14, "Z"),
    ]
    juntar_malhas(objs + extras, "gancho_1")
    vazio("ponta", (tx, ty, z1))
    exportar_glb("gancho_1", altura_esperada=0.55, nos_esperados=("ponta",))
    render_previa("gancho_1")


MAPA_GRUPO3 = {
    "bolhas_1": gerar_bolhas_1,
    "bolhas_2": gerar_bolhas_2,
    "lanca_agua_1": gerar_lanca_agua_1,
    "lanca_agua_2": gerar_lanca_agua_2,
    "baiacu_1": gerar_baiacu_1,
    "baiacu_2": gerar_baiacu_2,
    "remo_1": gerar_remo_1,
    "escudo_1": gerar_escudo_1,
    "gancho_1": gerar_gancho_1,
}

if __name__ == "__main__":
    for fn in MAPA_GRUPO3.values():
        fn()
