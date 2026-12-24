"""Gera as duas pecas autorais do primeiro grupo de armas em Blender 5.3:
  1. cana_3.glb  - Cana Lendaria (madeira clara, ouro e cristal turquesa, 1,30 m)
  2. arpao_2.glb - Arpao de Mergulho / Speargun (substituto caprichado do 071, 1,20 m)

Convencao: pega em (0, 0, 0), arma aponta para +Z no Blender (= +Y no glTF/Three.js).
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
    linear,
    linear_para_srgb,
    img_de_array,
    normal_de_altura,
    criar_mat,
    novo_obj,
    suavizar,
    projetar_uv_caixa,
    biselar,
    fixar,
    juntar_malhas,
    vazio,
    revolucao,
    cilindro,
    bloco,
    tubo,
    toro_anel,
    exportar_glb,
    render_previa,
)


# ---------------------------------------------------------------- TEXTURAS PINTADAS PROCEDURAIS
def tex_madeira_pintada(nome, cor_clara, cor_escura, semente=11):
    """Madeira estilizada pintada a mao (512x512): veios suaves, quente e limpa."""
    W, H = 512, 512
    u = np.broadcast_to(np.linspace(0.0, 1.0, W, endpoint=False)[None, :], (H, W))
    v = np.broadcast_to(np.linspace(0.0, 1.0, H)[:, None], (H, W))
    rng = np.random.default_rng(semente)
    ruido = rng.normal(0.0, 0.03, (H, W)).astype(np.float32)

    onda = np.sin(u * math.pi * 16.0 + 0.8 * np.sin(v * math.pi * 4.0) + 0.35 * np.sin(v * math.pi * 10.0))
    veio = 0.5 + 0.5 * onda
    anel = 0.5 + 0.5 * np.sin(u * math.pi * 36.0 + 1.4 * np.cos(v * math.pi * 6.0))
    t = np.clip(0.65 * veio + 0.35 * anel + ruido, 0.0, 1.0)
    # Pinceladas suaves ao longo do comprimento
    pincel = 0.94 + 0.06 * np.sin(v * math.pi * 8.0 + u * math.pi * 4.0)

    c0 = np.array(linear(cor_escura), dtype=np.float32)
    c1 = np.array(linear(cor_clara), dtype=np.float32)
    lin = (c0[None, None, :] * (1.0 - t[..., None]) + c1[None, None, :] * t[..., None]) * pincel[..., None]
    srgb = linear_para_srgb(lin)
    alb = np.empty((H, W, 4), dtype=np.float32)
    alb[..., :3] = srgb
    alb[..., 3] = 1.0

    nrm = normal_de_altura(t * 0.6, forca=1.2)
    return img_de_array(f"{nome}_alb", alb, "sRGB"), img_de_array(f"{nome}_nrm", nrm, "Non-Color")


def tex_cristal_turquesa(nome):
    """Cristal turquesa pintado (512x512) com brilho interno agua-marinha."""
    W, H = 512, 512
    u = np.broadcast_to(np.linspace(0.0, 1.0, W, endpoint=False)[None, :], (H, W))
    v = np.broadcast_to(np.linspace(0.0, 1.0, H)[:, None], (H, W))
    faceta = np.abs(np.sin((u * 5.0 + v * 3.0) * math.pi)) * 0.45 + np.abs(np.cos((u * 3.0 - v * 4.0) * math.pi)) * 0.35
    brilho = np.clip(0.35 + 0.65 * v + 0.30 * faceta, 0.0, 1.0)

    c_fundo = np.array(linear(0x0E9AA7), dtype=np.float32)
    c_topo = np.array(linear(0x6AF2EA), dtype=np.float32)
    lin = c_fundo[None, None, :] * (1.0 - brilho[..., None]) + c_topo[None, None, :] * brilho[..., None]
    srgb = linear_para_srgb(lin)
    alb = np.empty((H, W, 4), dtype=np.float32)
    alb[..., :3] = srgb
    alb[..., 3] = 1.0
    return img_de_array(f"{nome}_alb", alb, "sRGB")


def cristal_facetado(nome, rx, ry, h_baixo, h_cima, loc, mat, lados=6, rot=(0, 0, 0)):
    """Gema / prisma facetado bicônico para detalhes de cristal turquesa."""
    bm = bmesh.new()
    th = [i * 2.0 * math.pi / lados for i in range(lados)]
    v_bot = bm.verts.new((0.0, 0.0, -h_baixo))
    v_top = bm.verts.new((0.0, 0.0, h_cima))
    anel = [bm.verts.new((math.cos(a) * rx, math.sin(a) * ry, 0.0)) for a in th]
    for i in range(lados):
        inext = (i + 1) % lados
        bm.faces.new((v_bot, anel[inext], anel[i]))
        bm.faces.new((v_top, anel[i], anel[inext]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = novo_obj(nome, bm, mat, loc)
    ob.rotation_euler = rot
    # Facetas nitidas (flat shading) para o cristal brilhar como gema
    ob.data.polygons.foreach_set("use_smooth", [False] * len(ob.data.polygons))
    projetar_uv_caixa(ob, escala=10.0)
    return ob


# ---------------------------------------------------------------- 1. CANA LENDARIA (NIVEL 3, 1.30 m)
def gerar_cana_3():
    limpar_cena()
    mad_a, mad_n = tex_madeira_pintada("cana3_mad", 0xE8C284, 0xBA8648, semente=31)
    cris_a = tex_cristal_turquesa("cana3_cris")

    MAD = criar_mat("madeira_clara", 0xE8C284, rug=0.44, met=0.0, coat=0.25, alb=mad_a, nrm=mad_n, uv_scale=1.5)
    OURO = criar_mat("ouro_lendario", 0xF5BE38, rug=0.24, met=0.88, coat=0.45)
    CRIS = criar_mat("cristal_turquesa", 0x3DE8DF, rug=0.14, met=0.05, coat=0.85, emite=0x2AD8D2, forca=0.42, alb=cris_a)
    COURO = criar_mat("pega_turquesa", 0x1A7A86, rug=0.62, met=0.0)
    PRATA = criar_mat("anel_claro", 0xE4EEF5, rug=0.22, met=0.85)

    partes = []

    # 1) Haste principal contínua em madeira clara esculpida (z = -0.145 .. +1.055)
    # Pega fica em z = 0.00; base total com pomo/gema chega em -0.180 e ponta cristal chega em +1.120 => H = 1.300 m!
    perfil_haste = [
        (-0.142, 0.020),
        (-0.115, 0.023),
        (-0.075, 0.020),
        (0.000, 0.019),
        (0.075, 0.020),
        (0.135, 0.024),
        (0.165, 0.021),
        (0.240, 0.019),
        (0.420, 0.016),
        (0.640, 0.0135),
        (0.850, 0.0110),
        (1.010, 0.0092),
        (1.055, 0.0085),
    ]
    partes.append(revolucao("haste_madeira", perfil_haste, MAD, seg=16, eixo="Z"))

    # 2) Envoltorio da pega em couro turquesa-marinho com relevo de faixas (z = -0.075 .. +0.075)
    perfil_pega = [(-0.074, 0.0195)]
    for i in range(9):
        z0 = -0.070 + i * 0.0175
        perfil_pega.append((z0, 0.0222))
        perfil_pega.append((z0 + 0.0085, 0.0238))
        perfil_pega.append((z0 + 0.0160, 0.0212))
    perfil_pega.append((0.074, 0.0195))
    partes.append(revolucao("pega_faixa", perfil_pega, COURO, seg=14, eixo="Z"))

    # 3) Pomo dourado + gema de cristal turquesa na base (chega exatamente a z = -0.180)
    perfil_pomo = [
        (-0.158, 0.016),
        (-0.150, 0.027),
        (-0.136, 0.028),
        (-0.125, 0.022),
    ]
    partes.append(revolucao("pomo_ouro", perfil_pomo, OURO, seg=16, eixo="Z"))
    partes.append(cristal_facetado("gema_base", 0.017, 0.017, 0.026, 0.016, (0.0, 0.0, -0.154), CRIS, lados=6))

    # Aneis dourados ao redor da pega e ao longo da haste
    for za, ra, ha in (
        (-0.080, 0.0245, 0.016),
        (0.080, 0.0245, 0.016),
        (0.145, 0.0265, 0.018),
        (0.415, 0.0185, 0.014),
        (0.635, 0.0160, 0.013),
        (0.845, 0.0135, 0.012),
        (1.005, 0.0115, 0.011),
    ):
        partes.append(revolucao(
            f"anel_{za:.2f}",
            [(za - ha * 0.5, ra * 0.88), (za - ha * 0.2, ra), (za + ha * 0.2, ra), (za + ha * 0.5, ra * 0.88)],
            OURO, seg=14, eixo="Z",
        ))

    # 4) Guarda / Coroa alada dourada com cristal turquesa (z = +0.16 .. +0.25)
    # Ecoa diretamente o estilo lendario da Lanca 3!
    partes.append(revolucao(
        "coroa_base",
        [(0.158, 0.022), (0.175, 0.032), (0.205, 0.028), (0.225, 0.021)],
        OURO, seg=14, eixo="Z",
    ))
    for sg in (-1, 1):
        # Asas/barbatanas estilizadas douradas dos dois lados
        asa_pts = [
            (sg * 0.018, 0.0, 0.176),
            (sg * 0.048, 0.0, 0.194),
            (sg * 0.064, 0.0, 0.228),
            (sg * 0.042, 0.0, 0.244),
            (sg * 0.018, 0.0, 0.214),
        ]
        partes.append(tubo(f"asa_ouro_{sg}", asa_pts, 0.0085, OURO, seg=6))
        # Pequeno cristal encaixado na asa
        partes.append(cristal_facetado(
            f"gema_asa_{sg}", 0.011, 0.009, 0.014, 0.022,
            (sg * 0.043, 0.0, 0.212), CRIS, lados=6, rot=(0.0, sg * -0.45, 0.0),
        ))
    # Cristal frontal/traseiro no colar
    for sg_y in (-1, 1):
        partes.append(cristal_facetado(
            f"gema_colar_{sg_y}", 0.013, 0.010, 0.016, 0.024,
            (0.0, sg_y * 0.026, 0.192), CRIS, lados=6, rot=(sg_y * 0.25, 0.0, 0.0),
        ))

    # 5) Carreto Lendario (montado em z = +0.105, lado -Y)
    # Pe do carreto ligando a haste ao tambor
    partes.append(tubo("pe_carreto", [(0.0, -0.018, 0.115), (0.0, -0.046, 0.105), (0.0, -0.062, 0.088)], 0.0095, OURO, seg=6))
    # Tambor dourado (eixo X) com nucleo brilhante de cristal turquesa
    cx, cy, cz = 0.0, -0.068, 0.082
    partes.append(cilindro("carreto_eixo", 0.014, 0.014, 0.072, (cx, cy, cz), OURO, eixo="X", seg=14))
    partes.append(cilindro("carreto_miolo", 0.030, 0.030, 0.046, (cx, cy, cz), CRIS, eixo="X", seg=16))
    for sg in (-1, 1):
        partes.append(cilindro(f"carreto_prato_{sg}", 0.039, 0.037, 0.010, (sg * 0.028, cy, cz), OURO, eixo="X", seg=18))
        partes.append(toro_anel(f"carreto_aro_{sg}", 0.036, 0.0055, (sg * 0.032, cy, cz), OURO, seg_u=16, seg_v=6, rot=(0.0, math.pi / 2, 0.0)))
    # Manivela dourada + pegador de madeira clara no lado +X
    partes.append(tubo("manivela_braco", [(0.035, cy, cz), (0.048, cy, cz), (0.052, cy - 0.036, cz - 0.020)], 0.0055, OURO, seg=6))
    partes.append(cilindro("manivela_puxador", 0.011, 0.009, 0.026, (0.064, cy - 0.036, cz - 0.020), MAD, eixo="X", seg=10))
    # Arco guia da linha no carreto
    partes.append(tubo(
        "carreto_arco",
        [(-0.026, cy - 0.018, cz + 0.030), (0.0, cy - 0.036, cz + 0.042), (0.026, cy - 0.018, cz + 0.030)],
        0.0042, PRATA, seg=6,
    ))

    # 6) 4 Passadores de linha dourados legiveis ao longe (lado -Y)
    for idx, (zg, rg, dy) in enumerate((
        (0.415, 0.018, -0.032),
        (0.635, 0.015, -0.027),
        (0.845, 0.0125, -0.023),
        (1.005, 0.0105, -0.019),
    )):
        partes.append(tubo(f"haste_pass_{idx}", [(0.0, -0.010, zg - 0.014), (0.0, dy + rg * 0.65, zg)], 0.0042, OURO, seg=6))
        partes.append(toro_anel(f"passador_{idx}", rg, 0.0038, (0.0, dy, zg), OURO, seg_u=14, seg_v=6))

    # 7) Ponta lendaria com crescente dourado, cristal turquesa e olhal da linha (topo exato z = +1.120!)
    partes.append(revolucao(
        "ponta_colar",
        [(1.045, 0.009), (1.060, 0.016), (1.072, 0.013)],
        OURO, seg=14, eixo="Z",
    ))
    partes.append(cristal_facetado("ponta_cristal", 0.014, 0.014, 0.016, 0.050, (0.0, 0.0, 1.070), CRIS, lados=6))
    # Olhal de linha no topo da cana
    partes.append(toro_anel("olhal_linha", 0.0095, 0.0030, (0.0, -0.014, 1.095), OURO, seg_u=12, seg_v=6, rot=(math.pi / 2, 0.0, 0.0)))

    juntar_malhas(partes, "cana_3")

    # Nos vazios obrigatorios: ponta e linha
    vazio("ponta", (0.0, 0.0, 1.120))
    vazio("linha", (0.0, -0.016, 1.105))

    exportar_glb("cana_3", altura_esperada=1.30, nos_esperados=("ponta", "linha"))
    render_previa("cana_3")


# ---------------------------------------------------------------- 2. ARPAO DE MERGULHO (NIVEL 2, 1.20 m)
def gerar_arpao_2():
    """Arpao de mergulho (speargun) robusto, colorido e estilizado.
    Substitui o 071 (que era um cilindro azul minusculo sem textura).
    Pega pistola na origem (0, 0, 0), coronha ate z = -0.220, ponta farpada em z = +0.980 => H = 1.200 m.
    """
    limpar_cena()
    teca_a, teca_n = tex_madeira_pintada("arpao2_teca", 0xC98245, 0x7E4822, semente=42)

    TECA = criar_mat("madeira_teca", 0xC98245, rug=0.46, met=0.0, coat=0.20, alb=teca_a, nrm=teca_n, uv_scale=2.0)
    AZUL = criar_mat("corpo_azul_mar", 0x1D829E, rug=0.34, met=0.10, coat=0.35)
    LATAO = criar_mat("latao_nautico", 0xE8AF38, rug=0.26, met=0.86, coat=0.35)
    CORAL = criar_mat("elastico_coral", 0xF55834, rug=0.52, met=0.0)
    ACO = criar_mat("aco_arpao", 0xD2E4F0, rug=0.20, met=0.90)
    BORR = criar_mat("borracha_naval", 0x1D2E3D, rug=0.72, met=0.0)
    LINHA = criar_mat("corda_clara", 0xEFE6CE, rug=0.76, met=0.0)

    partes = []

    # 1) Empunhadura pistola centrada na origem (0, 0, 0), ligeiramente inclinada para -Y (embaixo do cano)
    # No sistema do Blender: +Z = direcao do tiro, -Y = lado de baixo da arma (empunhadura/gatilho), +Y = topo do cano
    partes.append(bloco("empunhadura", (0.038, 0.095, 0.054), (0.0, -0.015, 0.000), BORR, bisel=0.010, seg=2, rot=(-0.28, 0.0, 0.0)))
    # Detalhe de madeira nas talas laterais da empunhadura
    partes.append(bloco("tala_pega", (0.044, 0.070, 0.038), (0.0, -0.012, 0.002), TECA, bisel=0.006, seg=1, rot=(-0.28, 0.0, 0.0)))
    # Base arredondada do punho
    partes.append(bloco("base_punho", (0.044, 0.022, 0.056), (0.0, -0.062, -0.014), LATAO, bisel=0.005, seg=1, rot=(-0.28, 0.0, 0.0)))

    # Guarda-mato dourado + gatilho coral (logo a frente do punho, em z = +0.04..+0.10)
    partes.append(tubo(
        "guarda_mato",
        [(0.0, -0.042, 0.020), (0.0, -0.052, 0.062), (0.0, -0.038, 0.096), (0.0, 0.016, 0.104)],
        0.0065, LATAO, seg=6,
    ))
    partes.append(bloco("gatilho", (0.012, 0.036, 0.014), (0.0, -0.018, 0.056), CORAL, bisel=0.003, seg=1, rot=(0.35, 0.0, 0.0)))

    # 2) Coronha de madeira teca + apoio de ombro (z = -0.220 .. +0.120, eixo do cano em y = +0.048)
    partes.append(bloco("coronha_corpo", (0.046, 0.068, 0.250), (0.0, 0.036, -0.062), TECA, bisel=0.012, seg=2))
    partes.append(bloco("coronha_pescoco", (0.044, 0.058, 0.120), (0.0, 0.046, 0.090), TECA, bisel=0.010, seg=2))
    # Apoio de ombro em borracha naval (chega exatamente em z = -0.220)
    partes.append(bloco("apoio_ombro", (0.054, 0.098, 0.034), (0.0, 0.026, -0.203), BORR, bisel=0.009, seg=2))
    partes.append(bloco("colar_coronha", (0.052, 0.076, 0.018), (0.0, 0.034, -0.180), LATAO, bisel=0.004, seg=1))

    # 3) Cano azul-turquesa de mergulho + trilho superior + abracadeiras de latao (z = +0.08 .. +0.69)
    cy_cano = 0.054
    partes.append(cilindro("cano_azul", 0.028, 0.024, 0.590, (0.0, cy_cano, 0.385), AZUL, eixo="Z", seg=14))
    # Faixas laterais de madeira teca embutidas no corpo do cano
    for sg in (-1, 1):
        partes.append(bloco(f"faixa_teca_{sg}", (0.012, 0.030, 0.440), (sg * 0.024, cy_cano - 0.004, 0.360), TECA, bisel=0.004, seg=1))
    # Trilho guia superior em latao onde corre o arpao
    partes.append(bloco("trilho_sup", (0.022, 0.016, 0.560), (0.0, cy_cano + 0.026, 0.390), LATAO, bisel=0.003, seg=1))
    # 3 abracadeiras douradas ao longo do cano
    for zc in (0.140, 0.360, 0.560):
        partes.append(cilindro(f"abr_{zc:.2f}", 0.031, 0.031, 0.022, (0.0, cy_cano, zc), LATAO, eixo="Z", seg=14))

    # 4) Bocal de latao (Muzzle fork, z = +0.66 .. +0.73) com orelhas laterais para os elasticos
    partes.append(cilindro("bocal_base", 0.030, 0.026, 0.068, (0.0, cy_cano, 0.692), LATAO, eixo="Z", seg=14))
    for sg in (-1, 1):
        partes.append(bloco(f"orelha_bocal_{sg}", (0.026, 0.032, 0.042), (sg * 0.034, cy_cano + 0.006, 0.695), LATAO, bisel=0.005, seg=1))
        partes.append(toro_anel(f"olhal_elast_{sg}", 0.012, 0.004, (sg * 0.044, cy_cano + 0.006, 0.695), LATAO, seg_u=12, seg_v=6))

    # 5) Elasticos corais de propulsao dos dois lados + arco metalico (wishbone)
    for sg in (-1, 1):
        partes.append(tubo(
            f"elastico_{sg}",
            [
                (sg * 0.044, cy_cano + 0.006, 0.695),
                (sg * 0.048, cy_cano + 0.016, 0.520),
                (sg * 0.040, cy_cano + 0.026, 0.320),
                (sg * 0.022, cy_cano + 0.034, 0.255),
            ],
            0.0105, CORAL, seg=8,
        ))
    # Arco (wishbone) prendendo os elasticos na haste do arpao
    partes.append(tubo(
        "wishbone",
        [(-0.022, cy_cano + 0.034, 0.255), (0.0, cy_cano + 0.038, 0.238), (0.022, cy_cano + 0.034, 0.255)],
        0.0045, LATAO, seg=6,
    ))

    # 6) Carretel compacto de mergulho embaixo do cano (z = +0.34)
    cz_car, cy_car = 0.340, cy_cano - 0.048
    partes.append(bloco("suporte_car", (0.024, 0.032, 0.040), (0.0, cy_cano - 0.026, cz_car), LATAO, bisel=0.004, seg=1))
    partes.append(cilindro("carretel_corda", 0.028, 0.028, 0.036, (0.0, cy_car, cz_car), LINHA, eixo="X", seg=16))
    for sg in (-1, 1):
        partes.append(cilindro(f"carretel_lado_{sg}", 0.035, 0.035, 0.008, (sg * 0.022, cy_car, cz_car), LATAO, eixo="X", seg=16))
    partes.append(cilindro("carretel_pino", 0.008, 0.008, 0.024, (0.034, cy_car, cz_car - 0.018), BORR, eixo="X", seg=8))

    # 7) Haste de aco do arpao + ponta farpada dupla (sai pelo bocal ate z = +0.980!)
    cy_haste = cy_cano + 0.034
    partes.append(cilindro("haste_aco", 0.0095, 0.0085, 0.720, (0.0, cy_haste, 0.510), ACO, eixo="Z", seg=12))
    # Colar dourado atras da ponta farpada
    partes.append(cilindro("colar_ponta", 0.014, 0.012, 0.024, (0.0, cy_haste, 0.855), LATAO, eixo="Z", seg=12))

    # Ponta farpada esculpida (z = +0.860 .. +0.980, total H = 0.980 - (-0.220) = 1.200 m!)
    bm_p = bmesh.new()
    v_tip = bm_p.verts.new((0.0, cy_haste, 0.980))
    v_base_t = bm_p.verts.new((0.0, cy_haste + 0.014, 0.885))
    v_base_b = bm_p.verts.new((0.0, cy_haste - 0.014, 0.885))
    v_mid_l = bm_p.verts.new((-0.024, cy_haste, 0.900))
    v_mid_r = bm_p.verts.new((0.024, cy_haste, 0.900))
    v_barb_l = bm_p.verts.new((-0.046, cy_haste, 0.835))
    v_barb_r = bm_p.verts.new((0.046, cy_haste, 0.835))
    v_in_l = bm_p.verts.new((-0.012, cy_haste, 0.862))
    v_in_r = bm_p.verts.new((0.012, cy_haste, 0.862))

    faces_p = [
        (v_tip, v_mid_r, v_base_t),
        (v_tip, v_base_t, v_mid_l),
        (v_tip, v_base_b, v_mid_r),
        (v_tip, v_mid_l, v_base_b),
        # Farpa direita
        (v_mid_r, v_barb_r, v_base_t),
        (v_mid_r, v_base_b, v_barb_r),
        (v_barb_r, v_in_r, v_base_t),
        (v_barb_r, v_base_b, v_in_r),
        # Farpa esquerda
        (v_mid_l, v_base_t, v_barb_l),
        (v_mid_l, v_barb_l, v_base_b),
        (v_barb_l, v_base_t, v_in_l),
        (v_barb_l, v_in_l, v_base_b),
        # Fechamento central
        (v_in_l, v_base_t, v_in_r),
        (v_in_l, v_in_r, v_base_b),
    ]
    for f_vs in faces_p:
        bm_p.faces.new(f_vs)
    bmesh.ops.recalc_face_normals(bm_p, faces=bm_p.faces)
    ponta_mesh = novo_obj("ponta_farpada", bm_p, ACO)
    ponta_mesh.data.polygons.foreach_set("use_smooth", [False] * len(ponta_mesh.data.polygons))
    projetar_uv_caixa(ponta_mesh, escala=8.0)
    partes.append(ponta_mesh)

    juntar_malhas(partes, "arpao_2")

    # No vazio obrigatorio
    vazio("ponta", (0.0, cy_haste, 0.980))

    exportar_glb("arpao_2", altura_esperada=1.20, nos_esperados=("ponta",))
    render_previa("arpao_2")


if __name__ == "__main__":
    gerar_cana_3()
    gerar_arpao_2()
