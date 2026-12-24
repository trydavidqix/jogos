"""Gera as 8 pecas do segundo grupo de armas de pescador em Blender 5.3:
  - tridente_1 (autoral: ferro cinzento fosco + cabo de madeira esguio, 1,30 m)
  - tridente_2 (077, aprovado, 1,35 m)
  - rede_1     (autoral: camaroeiro pequeno, saco em losangos de corda clara, 0,95 m)
  - rede_2     (autoral: rede grande com boias laranja, chumbos e cabo reforcado, 1,20 m)
  - ancora_1   (080, aprovado, 1,10 m)
  - ancora_2   (punho + corrente reta de 7 elos + ancora de batalha do 080 com latao, 1,20 m)
  - estilingue_1 (autoral: madeira em pe, elasticos curtos esticados e bolsinha no meio, 0,38 m)
  - estilingue_2 (083, aprovado, 0,42 m)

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
    DIR_DL,
    limpar_cena,
    importar_glb,
    bbox_malhas,
    transformar_malhas,
    reduzir_malhas,
    estilizar_materiais,
    forcar_opaco,
    remover_manchas_vermelhas,
    novo_obj,
    projetar_uv_caixa,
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


def achar_subpasta(prefixo):
    """Procura em _downloads/armas uma subpasta que comece com `<prefixo>-` e contenha modelo.glb."""
    if not os.path.isdir(DIR_DL):
        return None
    for nome in sorted(os.listdir(DIR_DL)):
        if nome.startswith(f"{prefixo}-") or nome == prefixo:
            p = os.path.join(DIR_DL, nome)
            if os.path.isdir(p) and os.path.exists(os.path.join(p, "modelo.glb")):
                return nome
    return None


def metal_fosco(objs, max_metal=0.62, min_rug=0.30, max_rug=0.76, preservar_alpha_tex=False):
    """Garante materiais opacos e metal fosco/acetinado (evita efeito espelho invisivel)."""
    mats = set()
    for o in objs:
        for m in o.data.materials:
            if m:
                mats.add(m)

    for m in mats:
        if not m.use_nodes or not m.node_tree:
            continue
        nt = m.node_tree
        bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if not bsdf:
            continue

        for k in ("Transmission Weight", "Transmission"):
            if k in bsdf.inputs:
                for lk in list(bsdf.inputs[k].links):
                    nt.links.remove(lk)
                bsdf.inputs[k].default_value = 0.0

        if "Alpha" in bsdf.inputs:
            if not (preservar_alpha_tex and bsdf.inputs["Alpha"].is_linked):
                for lk in list(bsdf.inputs["Alpha"].links):
                    nt.links.remove(lk)
                bsdf.inputs["Alpha"].default_value = 1.0
                if hasattr(m, "blend_method"):
                    try:
                        m.blend_method = "OPAQUE"
                    except Exception:
                        pass

        out_nd = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"), None)
        if out_nd and out_nd.inputs["Surface"].is_linked and not preservar_alpha_tex:
            orig = out_nd.inputs["Surface"].links[0].from_node
            if orig.type != "BSDF_PRINCIPLED":
                nt.links.new(bsdf.outputs["BSDF"], out_nd.inputs["Surface"])

        if bsdf.inputs["Metallic"].is_linked:
            for lk in list(bsdf.inputs["Metallic"].links):
                nt.links.remove(lk)
            bsdf.inputs["Metallic"].default_value = min(max_metal, 0.52)
        else:
            bsdf.inputs["Metallic"].default_value = min(max_metal, bsdf.inputs["Metallic"].default_value)

        if bsdf.inputs["Roughness"].is_linked:
            for lk in list(bsdf.inputs["Roughness"].links):
                nt.links.remove(lk)
            bsdf.inputs["Roughness"].default_value = max(min_rug, 0.36)
        else:
            r = bsdf.inputs["Roughness"].default_value
            bsdf.inputs["Roughness"].default_value = max(min_rug, min(max_rug, r))

    if not preservar_alpha_tex:
        forcar_opaco(objs, max_metal=max_metal, min_rug=min_rug)


def podar_ilhas_soltas(objs, margem_rel=0.35):
    """Remove ilhas minusculas flutuando muito longe do corpo principal da arma."""
    if not objs:
        return objs
    melhor_vol = -1.0
    c_mn = c_mx = None
    for o in objs:
        mn_o, mx_o = bbox_malhas([o])
        d = mx_o - mn_o
        vol = d.x * d.y * d.z
        if vol > melhor_vol:
            melhor_vol = vol
            c_mn, c_mx = mn_o, mx_o
    c_cen = 0.5 * (c_mn + c_mx)
    c_len = max((c_mx - c_mn).x, (c_mx - c_mn).y, (c_mx - c_mn).z, 1e-4)

    manter = []
    for o in objs:
        bm = bmesh.new()
        bm.from_mesh(o.data)
        ilhas = separar_ilhas_bmesh(bm)
        if len(ilhas) > 1:
            apagar = []
            for il in ilhas:
                p = np.array([[v.co.x, v.co.y, v.co.z] for v in il], dtype=np.float64)
                ci = Vector(p.mean(axis=0))
                if len(il) < 180 and (ci - c_cen).length > c_len * (0.65 + margem_rel):
                    apagar.extend(il)
            if apagar and len(apagar) < len(bm.verts):
                bmesh.ops.delete(bm, geom=apagar, context="VERTS")
                bm.to_mesh(o.data)
        bm.free()
        if len(o.data.polygons) > 0:
            manter.append(o)
        else:
            bpy.data.objects.remove(o, do_unlink=True)
    return manter


def alinhar_cabeca_larga_cima(objs, abrir_em_x=True, frac=0.28):
    """Alinha eixo longo para +Z colocando a extremidade mais larga em +Z."""
    pts = todos_vertices_np(objs)
    _, e0, e1, _ = eixo_principal_pca(pts)
    r_lo, r_hi = spread_radial_pontas(pts, e0, frac=frac)
    dir_tip = e0 if r_hi >= r_lo else -e0
    transformar_malhas(objs, rotacao_para_eixo_z(dir_tip, e1))
    mn, mx = bbox_malhas(objs)
    if abrir_em_x and (mx.y - mn.y) > (mx.x - mn.x):
        transformar_malhas(objs, Matrix.Rotation(math.pi / 2, 4, "Z"))


def _ponta_farpada(nome, x0, z_base, h_lamina, larg, esp, mat, farpa_lado=0):
    """Cria uma ponta de tridente/lanca facetada nitida. farpa_lado: 0=dupla, -1=esq, +1=dir."""
    bm = bmesh.new()
    v_tip = bm.verts.new((x0, 0.0, z_base + h_lamina))
    v_f = bm.verts.new((x0, esp, z_base + h_lamina * 0.28))
    v_b = bm.verts.new((x0, -esp, z_base + h_lamina * 0.28))
    v_bot = bm.verts.new((x0, 0.0, z_base))
    lx = larg * (1.35 if farpa_lado <= 0 else 0.55)
    rx = larg * (1.35 if farpa_lado >= 0 else 0.55)
    v_l = bm.verts.new((x0 - lx, 0.0, z_base + h_lamina * 0.16))
    v_r = bm.verts.new((x0 + rx, 0.0, z_base + h_lamina * 0.16))
    for tri in (
        (v_tip, v_r, v_f), (v_tip, v_f, v_l),
        (v_tip, v_b, v_r), (v_tip, v_l, v_b),
        (v_bot, v_f, v_r), (v_bot, v_l, v_f),
        (v_bot, v_r, v_b), (v_bot, v_b, v_l),
    ):
        bm.faces.new(tri)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = novo_obj(nome, bm, mat)
    ob.data.polygons.foreach_set("use_smooth", [False] * len(ob.data.polygons))
    projetar_uv_caixa(ob, escala=8.0)
    return ob


def _saco_rede_losangos(prefixo, z_aro, r_aro, prof_y, n_fios, mat_fio, r_fio=0.0042):
    """Cria saco de rede em losangos (espirais horarias + anti-horarias de tubos de 4 lados),
    todo preso ao aro (y = 0) e fechado no fundo em y = -prof_y."""
    partes = []
    passos = 6
    giro_total = math.pi * 0.72
    for sentido, tag in ((1, "cw"), (-1, "ccw")):
        for i in range(n_fios):
            a0 = i * (2.0 * math.pi / n_fios)
            pts = []
            for k in range(passos + 1):
                s = k / float(passos)
                ang = a0 + sentido * giro_total * s
                # Perfil arredondado do saco afundando para -Y
                r = r_aro * max(0.14, math.cos(s * math.pi * 0.48))
                y = -prof_y * math.sin(s * math.pi * 0.50)
                pts.append((math.cos(ang) * r, y, z_aro + math.sin(ang) * r))
            partes.append(tubo(f"{prefixo}_{tag}_{i}", pts, r_fio, mat_fio, seg=4))

    # Fecho limpo no fundo do saco (anel pequeno + cruzamento)
    r_fundo = r_aro * 0.14
    partes.append(toro_anel(f"{prefixo}_fundo_anel", r_fundo, r_fio * 1.1, (0.0, -prof_y, z_aro), mat_fio, seg_u=10, seg_v=4, rot=(math.pi / 2, 0.0, 0.0)))
    partes.append(tubo(f"{prefixo}_fundo_x", [(-r_fundo, -prof_y, z_aro), (r_fundo, -prof_y, z_aro)], r_fio, mat_fio, seg=4))
    partes.append(tubo(f"{prefixo}_fundo_z", [(0.0, -prof_y, z_aro - r_fundo), (0.0, -prof_y, z_aro + r_fundo)], r_fio, mat_fio, seg=4))
    return partes


# ---------------------------------------------------------------- 1. TRIDENTE 1 (AUTORAL: FERRO CINZENTO FOSCO + CABO MADEIRA ESGUIO, 1.30 m)
def gerar_tridente_1():
    """Tridente de ferro (nivel 1): pontas de ferro cinzento fosco limpo (sem manchas vermelhas),
    cabo de madeira esguio e comprido, pega na origem (0,0,0), altura exata 1,30 m."""
    limpar_cena()
    mad_a, mad_n = tex_madeira_pintada("trid1_mad", 0xC68B50, 0x845228, semente=76)

    MAD = criar_mat("trid1_madeira", 0xC68B50, rug=0.50, met=0.0, alb=mad_a, nrm=mad_n, uv_scale=1.8)
    FERRO = criar_mat("trid1_ferro", 0x8FA2B2, rug=0.35, met=0.58)
    FERRO_ESC = criar_mat("trid1_ferro_esc", 0x5E6F7D, rug=0.40, met=0.52)
    COURO = criar_mat("trid1_pega", 0x266B76, rug=0.66, met=0.0)
    LATAO = criar_mat("trid1_latao", 0xDDA83C, rug=0.32, met=0.60)

    partes = []
    # Altura: z = -0.470 (pomo) ate z = +0.830 (ponta central) => H = 1.300 m, pega em z = 0.00!
    z0, z_colar, z_tip = -0.470, 0.455, 0.830

    # Cabo de madeira esguio (raio ~1.35 cm, metade da grossura anterior) e comprido (0.92 m)
    partes.append(revolucao(
        "cabo_madeira",
        [(z0 + 0.025, 0.0145), (-0.12, 0.0145), (0.0, 0.014), (0.12, 0.0145), (z_colar, 0.0155)],
        MAD, seg=14, eixo="Z",
    ))

    # Pega em couro turquesa-marinho centrada em z = 0 (-0.095 .. +0.095)
    perf_pega = [(-0.095, 0.0148)]
    for i in range(9):
        za = -0.090 + i * 0.020
        perf_pega.append((za, 0.0172))
        perf_pega.append((za + 0.010, 0.0185))
        perf_pega.append((za + 0.018, 0.0165))
    perf_pega.append((0.095, 0.0148))
    partes.append(revolucao("pega_couro", perf_pega, COURO, seg=14, eixo="Z"))

    # Aneis de latao e pomo metalico na base (chega exatamente em z = -0.470)
    partes.append(revolucao(
        "pomo_base",
        [(z0, 0.004), (z0 + 0.018, 0.021), (z0 + 0.036, 0.020), (z0 + 0.052, 0.0155)],
        FERRO_ESC, seg=14, eixo="Z",
    ))
    for za, ra in ((-0.102, 0.0195), (0.102, 0.0195), (z_colar - 0.015, 0.0205)):
        partes.append(revolucao(
            f"anel_{za:.2f}",
            [(za - 0.009, ra * 0.86), (za - 0.003, ra), (za + 0.003, ra), (za + 0.009, ra * 0.86)],
            LATAO, seg=14, eixo="Z",
        ))

    # Encaixe forjado em ferro cinzento + trava curva das 3 pontas
    partes.append(revolucao(
        "bocal_ferro",
        [(z_colar - 0.010, 0.017), (z_colar + 0.020, 0.026), (z_colar + 0.055, 0.021), (z_colar + 0.075, 0.014)],
        FERRO_ESC, seg=14, eixo="Z",
    ))
    # Haste central de ferro + ponta central farpada (chega exatamente a z = +0.830!)
    partes.append(cilindro("haste_central", 0.0135, 0.0095, 0.230, (0.0, 0.0, z_colar + 0.160), FERRO, "Z", 12))
    partes.append(_ponta_farpada("ponta_central", 0.0, z_tip - 0.145, 0.145, 0.028, 0.014, FERRO, farpa_lado=0))

    # Bracos laterais curvos em ferro cinzento fosco + pontas laterais farpadas
    for sg in (-1, 1):
        partes.append(tubo(
            f"braco_{sg}",
            [
                (sg * 0.014, 0.0, z_colar + 0.035),
                (sg * 0.068, 0.0, z_colar + 0.045),
                (sg * 0.108, 0.0, z_colar + 0.095),
                (sg * 0.112, 0.0, z_tip - 0.175),
            ],
            0.0115, FERRO, seg=8,
        ))
        partes.append(_ponta_farpada(f"ponta_lat_{sg}", sg * 0.112, z_tip - 0.185, 0.125, 0.023, 0.012, FERRO, farpa_lado=sg))

    juntar_malhas(partes, "tridente_1")
    vazio("ponta", (0.0, 0.0, z_tip))
    exportar_glb("tridente_1", altura_esperada=1.30, nos_esperados=("ponta",))
    render_previa("tridente_1")


# ---------------------------------------------------------------- 2. TRIDENTE 2 (077 - APROVADO, NAO MEXER)
def gerar_tridente_2():
    sub = achar_subpasta("077")
    objs = importar_glb(sub)
    objs = podar_ilhas_soltas(objs)
    alinhar_cabeca_larga_cima(objs, abrir_em_x=True, frac=0.32)
    reduzir_malhas(objs, alvo=4000, limite=4750)
    z0, z1, (tx, ty) = normalizar_arma(objs, altura=1.35, frac_pega=0.36, engrossar=1.0)
    metal_fosco(objs, max_metal=0.65, min_rug=0.28)
    remover_manchas_vermelhas(modo="madeira")
    estilizar_materiais(sat=1.20, brilho=1.18, max_lado=768, max_noncolor=512, ganho_cor=(1.04, 1.01, 0.94))
    juntar_malhas(objs, "tridente_2")
    vazio("ponta", (tx, ty, z1))
    exportar_glb("tridente_2", altura_esperada=1.35, nos_esperados=("ponta",), formato_img="JPEG", qualidade_img=86)
    render_previa("tridente_2")


# ---------------------------------------------------------------- 3. REDE 1 (AUTORAL: CAMAROEIRO PEQUENO, 0.95 m)
def gerar_rede_1():
    """Camaroeiro pequeno por codigo: cabo de madeira com punho de corda, aro de madeira clara,
    saco de fios claros em losangos afundando ~24 cm para tras (-Y). Altura exata 0,95 m."""
    limpar_cena()
    mad_a, mad_n = tex_madeira_pintada("rede1_mad", 0xD8A76C, 0x996432, semente=78)

    MAD = criar_mat("rede1_madeira", 0xD8A76C, rug=0.48, met=0.0, alb=mad_a, nrm=mad_n, uv_scale=1.6)
    ARO = criar_mat("rede1_aro", 0xE2C48D, rug=0.42, met=0.0, alb=mad_a, nrm=mad_n, uv_scale=2.2)
    CORDA_PEGA = criar_mat("rede1_pega", 0x26828E, rug=0.68, met=0.0)
    LATAO = criar_mat("rede1_latao", 0xE0AE3E, rug=0.32, met=0.58)
    TEIA = criar_mat("rede1_teia", 0xF3E9D2, rug=0.72, met=0.0)

    partes = []
    # z = -0.210 (base) ate z = +0.740 (topo do aro) => H = 0.950 m, pega em (0, 0, 0)!
    z0 = -0.210
    r_aro = 0.160
    r_tubo_aro = 0.011
    z_aro = 0.740 - r_aro - r_tubo_aro  # = 0.569 -> topo exato em 0.740!
    z_juncao = z_aro - r_aro

    # Cabo de madeira + pomo arredondado
    partes.append(revolucao(
        "cabo",
        [(z0, 0.010), (z0 + 0.015, 0.020), (-0.11, 0.0175), (0.0, 0.017), (0.11, 0.0175), (z_juncao + 0.012, 0.0155)],
        MAD, seg=14, eixo="Z",
    ))

    # Punho de corda enrolada centrado em z = 0 (-0.09 .. +0.09)
    perf_pega = [(-0.090, 0.0175)]
    for i in range(9):
        za = -0.085 + i * 0.019
        perf_pega.append((za, 0.0205))
        perf_pega.append((za + 0.009, 0.0222))
        perf_pega.append((za + 0.017, 0.0195))
    perf_pega.append((0.090, 0.0175))
    partes.append(revolucao("punho_corda", perf_pega, CORDA_PEGA, seg=14, eixo="Z"))

    # Aneis de latao + forquilha de juncao ligando firme o cabo ao aro
    for za, ra in ((-0.096, 0.0225), (0.096, 0.0225)):
        partes.append(revolucao(f"anel_{za:.2f}", [(za - 0.008, ra * 0.88), (za, ra), (za + 0.008, ra * 0.88)], LATAO, 12, "Z"))
    partes.append(cilindro("luva_aro", 0.020, 0.023, 0.055, (0.0, 0.0, z_juncao - 0.012), LATAO, "Z", 12))
    for sg in (-1, 1):
        partes.append(tubo(
            f"brace_{sg}",
            [(0.0, 0.0, z_juncao - 0.025), (sg * 0.055, 0.0, z_juncao + 0.010), (sg * 0.095, 0.0, z_juncao + 0.032)],
            0.0085, LATAO, seg=6,
        ))

    # Aro circular limpo no plano XZ
    partes.append(toro_anel("aro", r_aro, r_tubo_aro, (0.0, 0.0, z_aro), ARO, seg_u=24, seg_v=8, rot=(math.pi / 2, 0.0, 0.0)))

    # Saco de rede em losangos de corda clara afundando 24 cm para tras (-Y)
    partes.extend(_saco_rede_losangos("rede1", z_aro, r_aro, prof_y=0.24, n_fios=10, mat_fio=TEIA, r_fio=0.0038))

    juntar_malhas(partes, "rede_1")
    vazio("ponta", (0.0, 0.0, 0.740))
    exportar_glb("rede_1", altura_esperada=0.95, nos_esperados=("ponta",))
    render_previa("rede_1")


# ---------------------------------------------------------------- 4. REDE 2 (AUTORAL: REDE GRANDE COM BOIAS LARANJA E CHUMBOS, 1.20 m)
def gerar_rede_2():
    """Rede grande por codigo: cabo reforcado com punho de corda, aro maior de metal fosco claro
    com boias laranja e chumbos presos ao saco mais fundo (~34 cm) em losangos. Altura 1,20 m."""
    limpar_cena()
    mad_a, mad_n = tex_madeira_pintada("rede2_mad", 0xC98D52, 0x824E24, semente=79)

    MAD = criar_mat("rede2_madeira", 0xC98D52, rug=0.48, met=0.0, alb=mad_a, nrm=mad_n, uv_scale=1.6)
    ARO = criar_mat("rede2_aro", 0xB8CDD8, rug=0.34, met=0.54)
    CORDA_PEGA = criar_mat("rede2_pega", 0x1B6D7A, rug=0.68, met=0.0)
    LATAO = criar_mat("rede2_latao", 0xE5B03B, rug=0.30, met=0.60)
    TEIA = criar_mat("rede2_teia", 0xF5ECD7, rug=0.72, met=0.0)
    BOIA = criar_mat("rede2_boia_laranja", 0xFF6A24, rug=0.40, met=0.0, coat=0.25)
    CHUMBO = criar_mat("rede2_chumbo", 0x45525E, rug=0.46, met=0.56)

    partes = []
    # z = -0.260 (base) ate z = +0.940 (topo do aro com boia) => H = 1.200 m, pega em (0, 0, 0)!
    z0 = -0.260
    r_aro = 0.220
    r_tubo_aro = 0.013
    r_boia = 0.024
    z_aro = 0.940 - r_aro - r_boia  # = 0.696 -> topo exato com a boia superior em 0.940!
    z_juncao = z_aro - r_aro

    # Cabo reforcado mais grosso + pomo de latao
    partes.append(revolucao(
        "cabo_reforcado",
        [(z0 + 0.025, 0.021), (-0.13, 0.021), (0.0, 0.020), (0.13, 0.021), (z_juncao + 0.018, 0.0185)],
        MAD, seg=14, eixo="Z",
    ))
    partes.append(revolucao(
        "pomo_base",
        [(z0, 0.012), (z0 + 0.018, 0.027), (z0 + 0.036, 0.024)],
        LATAO, seg=14, eixo="Z",
    ))

    # Punho de corda enrolada centrado em z = 0 (-0.115 .. +0.115)
    perf_pega = [(-0.115, 0.0205)]
    for i in range(11):
        za = -0.110 + i * 0.020
        perf_pega.append((za, 0.0245))
        perf_pega.append((za + 0.010, 0.0265))
        perf_pega.append((za + 0.018, 0.0235))
    perf_pega.append((0.115, 0.0205))
    partes.append(revolucao("punho_corda", perf_pega, CORDA_PEGA, seg=14, eixo="Z"))

    # Abracadeiras de latao + forquilha dupla reforcada ligando o cabo ao aro grande
    for za, ra in ((-0.122, 0.027), (0.122, 0.027), (0.310, 0.024)):
        partes.append(revolucao(f"anel_{za:.2f}", [(za - 0.010, ra * 0.88), (za, ra), (za + 0.010, ra * 0.88)], LATAO, 14, "Z"))
    partes.append(cilindro("luva_aro", 0.024, 0.028, 0.075, (0.0, 0.0, z_juncao - 0.018), LATAO, "Z", 14))
    for sg in (-1, 1):
        partes.append(tubo(
            f"brace_{sg}",
            [(0.0, 0.0, z_juncao - 0.040), (sg * 0.085, 0.0, z_juncao + 0.015), (sg * 0.145, 0.0, z_juncao + 0.055)],
            0.0105, LATAO, seg=6,
        ))

    # Aro grande de metal fosco claro
    partes.append(toro_anel("aro_grande", r_aro, r_tubo_aro, (0.0, 0.0, z_aro), ARO, seg_u=26, seg_v=8, rot=(math.pi / 2, 0.0, 0.0)))

    # 5 boias laranja vibrantes vestidas diretamente NO aro (topo e laterais superiores)
    for k, deg in enumerate((30, 60, 90, 120, 150)):
        a = math.radians(deg)
        bx = math.cos(a) * r_aro
        bz = z_aro + math.sin(a) * r_aro
        # Cilindro arredondado tangente ao aro (eixo ao longo da tangente (-sin a, 0, cos a) no plano XZ)
        boia = cilindro(f"boia_{k}", r_boia * 0.86, r_boia * 0.86, 0.056, (bx, 0.0, bz), BOIA, eixo="Z", seg=12, rot=(0.0, -a, 0.0))
        partes.append(boia)
        # Aneis claros nas pontas de cada boia
        for s_end in (-1, 1):
            tx = -math.sin(a) * s_end * 0.026
            tz = math.cos(a) * s_end * 0.026
            partes.append(cilindro(f"boia_cap_{k}_{s_end}", r_boia * 0.72, r_boia * 0.72, 0.010, (bx + tx, 0.0, bz + tz), LATAO, eixo="Z", seg=10, rot=(0.0, -a, 0.0)))

    # 5 chumbos escuros presos na borda inferior do aro/saco (sem flutuar!)
    for k, deg in enumerate((210, 240, 270, 300, 330)):
        a = math.radians(deg)
        cx = math.cos(a) * r_aro
        cz = z_aro + math.sin(a) * r_aro
        partes.append(cilindro(f"chumbo_{k}", 0.017, 0.017, 0.036, (cx, -0.014, cz), CHUMBO, eixo="Z", seg=10, rot=(0.0, -a, 0.0)))

    # Saco de rede mais fundo (~34 cm) em losangos de corda clara
    partes.extend(_saco_rede_losangos("rede2", z_aro, r_aro, prof_y=0.34, n_fios=12, mat_fio=TEIA, r_fio=0.0044))

    juntar_malhas(partes, "rede_2")
    vazio("ponta", (0.0, 0.0, 0.940))
    exportar_glb("rede_2", altura_esperada=1.20, nos_esperados=("ponta",))
    render_previa("rede_2")


# ---------------------------------------------------------------- 5. ANCORA 1 (080 - APROVADO, NAO MEXER)
def gerar_ancora_1():
    sub = achar_subpasta("080")
    objs = importar_glb(sub)
    objs = podar_ilhas_soltas(objs)
    alinhar_cabeca_larga_cima(objs, abrir_em_x=True, frac=0.32)
    reduzir_malhas(objs, alvo=3900, limite=4750)
    z0, z1, (tx, ty) = normalizar_arma(objs, altura=1.10, frac_pega=0.22, engrossar=1.0)
    metal_fosco(objs, max_metal=0.56, min_rug=0.42)
    remover_manchas_vermelhas(modo="madeira")
    estilizar_materiais(sat=1.16, brilho=1.22, max_lado=768, max_noncolor=512)
    juntar_malhas(objs, "ancora_1")
    vazio("ponta", (tx, ty, z1))
    exportar_glb("ancora_1", altura_esperada=1.10, nos_esperados=("ponta",), formato_img="JPEG", qualidade_img=85)
    render_previa("ancora_1")


# ---------------------------------------------------------------- 6. ANCORA 2 (PUNHO + CORRENTE RETA 7 ELOS + ANCORA DE BATALHA COM LATAO, 1.20 m)
def gerar_ancora_2():
    """Ancora de batalha com corrente (1,20 m):
    - Punho robusto em baixo (z = -0.18 .. +0.15, pega em 0,0,0)
    - Corrente reta de 7 elos encaixados para cima (z = +0.17 .. +0.52)
    - Ancora de batalha inteira na ponta (z = +0.50 .. +1.02), reaproveitando o 080 limpo
      em aco naval fosco com detalhes de latao dourado!"""
    sub_080 = achar_subpasta("080")
    cabeca_objs = []
    if sub_080:
        cabeca_objs = importar_glb(sub_080)
        cabeca_objs = podar_ilhas_soltas(cabeca_objs)
        alinhar_cabeca_larga_cima(cabeca_objs, abrir_em_x=True, frac=0.32)
        reduzir_malhas(cabeca_objs, alvo=2200, limite=2600)
        # Escalar a ancora inteira para 0.52 m e posicionar de z = +0.500 ate z = +1.020!
        mn_c, mx_c = bbox_malhas(cabeca_objs)
        h_c = max(1e-5, mx_c.z - mn_c.z)
        esc = 0.520 / h_c
        transformar_malhas(cabeca_objs, Matrix.Scale(esc, 4))
        mn_c, mx_c = bbox_malhas(cabeca_objs)
        cx_c = 0.5 * (mn_c.x + mx_c.x)
        cy_c = 0.5 * (mn_c.y + mx_c.y)
        transformar_malhas(cabeca_objs, Matrix.Translation((-cx_c, -cy_c, 0.500 - mn_c.z)))
        metal_fosco(cabeca_objs, max_metal=0.60, min_rug=0.34)
        # Limpar ferrugem avermelhada -> aco naval cinza-azulado limpo de batalha!
        remover_manchas_vermelhas(modo="metal")
        estilizar_materiais(sat=0.70, brilho=1.18, max_lado=768, max_noncolor=512, ganho_cor=(0.90, 0.96, 1.08))
    else:
        limpar_cena()

    ACO_ESC = criar_mat("anc2_aco", 0x4E5E6C, rug=0.38, met=0.60)
    LATAO = criar_mat("anc2_latao", 0xE5B03B, rug=0.30, met=0.62)
    COURO = criar_mat("anc2_couro", 0x1F6E7A, rug=0.65, met=0.0)

    partes = []
    # 1) Punho firme em baixo (z = -0.180 .. +0.140, pega centrada em z = 0.00!)
    z0 = -0.180
    partes.append(revolucao(
        "punho_base",
        [(z0, 0.016), (z0 + 0.020, 0.036), (z0 + 0.042, 0.030), (-0.115, 0.021)],
        LATAO, seg=14, eixo="Z",
    ))
    perf_pega = [(-0.115, 0.021)]
    for i in range(10):
        za = -0.110 + i * 0.022
        perf_pega.append((za, 0.025))
        perf_pega.append((za + 0.011, 0.027))
        perf_pega.append((za + 0.020, 0.0235))
    perf_pega.append((0.110, 0.021))
    partes.append(revolucao("punho_couro", perf_pega, COURO, seg=14, eixo="Z"))
    # Guarda superior do punho + manilha dourada de engate da corrente
    partes.append(revolucao(
        "punho_guarda",
        [(0.105, 0.022), (0.122, 0.038), (0.145, 0.034), (0.162, 0.022)],
        LATAO, seg=14, eixo="Z",
    ))
    partes.append(toro_anel("manilha_punho", 0.028, 0.009, (0.0, 0.0, 0.175), LATAO, seg_u=14, seg_v=6, rot=(math.pi / 2, 0.0, 0.0)))

    # 2) Corrente curta e direita para cima: 7 elos ovais encaixados (z = +0.21 .. +0.50)
    n_elos = 7
    z_ini_elo = 0.215
    passo_elo = 0.046
    for k in range(n_elos):
        ze = z_ini_elo + k * passo_elo
        rot_z = 0.0 if (k % 2 == 0) else (math.pi / 2)
        mat_elo = ACO_ESC if (k % 2 == 0) else LATAO
        # Elo oval alongado em Z (comprimento ~7.2 cm -> sobrepoe ~2.6 cm em cada elo vizinho!)
        elo = toro_anel(f"elo_{k}", 0.026, 0.0085, (0.0, 0.0, ze), mat_elo, seg_u=14, seg_v=6, rot=(math.pi / 2, 0.0, rot_z))
        bm_e = bmesh.new()
        bm_e.from_mesh(elo.data)
        for v in bm_e.verts:
            v.co.z *= 1.38
        bm_e.to_mesh(elo.data)
        bm_e.free()
        partes.append(elo)

    # 3) Detalhes de latao na ancora de batalha (colares na haste e cravos na trava!)
    if cabeca_objs:
        # Anel dourado reforcando o engate da ancora na corrente + 2 colares dourados na haste
        partes.append(toro_anel("anel_engate_anc", 0.042, 0.011, (0.0, 0.0, 0.535), LATAO, seg_u=14, seg_v=6, rot=(math.pi / 2, 0.0, 0.0)))
        partes.append(bloco("trava_latao", (0.22, 0.068, 0.048), (0.0, 0.0, 0.625), LATAO, bisel=0.008, seg=1))
        partes.append(cilindro("colar_coroa", 0.036, 0.042, 0.038, (0.0, 0.0, 0.885), LATAO, "Z", 12))
    else:
        # Fallback completo da ancora de batalha se 080 faltar
        partes.append(cilindro("anc_haste", 0.026, 0.034, 0.44, (0.0, 0.0, 0.74), ACO_ESC, "Z", 12))
        partes.append(bloco("anc_trava", (0.28, 0.055, 0.050), (0.0, 0.0, 0.63), LATAO, 0.008, 1))
        for sg in (-1, 1):
            partes.append(tubo(f"anc_pata_{sg}", [(0, 0, 0.96), (sg * 0.14, 0, 0.98), (sg * 0.24, 0, 0.87), (sg * 0.25, 0, 0.75)], 0.028, ACO_ESC, 8))
            partes.append(_ponta_farpada(f"anc_garra_{sg}", sg * 0.25, 0.70, 0.12, 0.035, 0.018, LATAO, farpa_lado=sg))
        partes.append(_ponta_farpada("anc_topo", 0.0, 0.94, 0.08, 0.045, 0.025, LATAO, farpa_lado=0))

    todos = cabeca_objs + partes
    juntar_malhas(todos, "ancora_2")
    mn_f, mx_f = bbox_malhas([bpy.data.objects["ancora_2"]])
    vazio("ponta", (0.0, 0.0, mx_f.z))
    exportar_glb("ancora_2", altura_esperada=1.20, nos_esperados=("ponta",), formato_img="JPEG", qualidade_img=85)
    render_previa("ancora_2")


# ---------------------------------------------------------------- 7. ESTILINGUE 1 (AUTORAL: MADEIRA EM PE, ELASTICOS CURTOS ESTICADOS, 0.38 m)
def gerar_estilingue_1():
    """Estilingue de madeira (nivel 1) por codigo: cabo vertical com forquilha em Y para +Z,
    elasticos curtos esticados entre as duas pontas e bolsinha de couro ao meio (como estilingue_2).
    Altura exata 0,38 m, pega em (0, 0, 0)."""
    limpar_cena()
    mad_a, mad_n = tex_madeira_pintada("est1_mad", 0xD18E4B, 0x8A5224, semente=82)

    MAD = criar_mat("est1_madeira", 0xD18E4B, rug=0.48, met=0.0, alb=mad_a, nrm=mad_n, uv_scale=3.0)
    COURO = criar_mat("est1_couro", 0x5C331E, rug=0.64, met=0.0)
    ELAST = criar_mat("est1_elastico", 0xC9562B, rug=0.52, met=0.0)
    CORDA = criar_mat("est1_corda", 0xE2C478, rug=0.70, met=0.0)

    partes = []
    # z = -0.110 (base do cabo) ate z = +0.270 (topo dos garfos) => H = 0.380 m, pega em (0, 0, 0)!
    z0, z_bif, z1 = -0.110, 0.080, 0.270

    # Cabo vertical de madeira rustica + pomo arredondado
    partes.append(revolucao(
        "cabo_est1",
        [(z0, 0.011), (z0 + 0.014, 0.025), (-0.06, 0.021), (0.0, 0.019), (0.055, 0.021), (z_bif + 0.012, 0.022)],
        MAD, seg=14, eixo="Z",
    ))

    # Amarracao de corda clara no pescoco do cabo e no topo de cada garfo
    for za in (0.055, 0.068):
        partes.append(toro_anel(f"amarra_cabo_{za:.3f}", 0.0215, 0.0045, (0.0, 0.0, za), CORDA, seg_u=14, seg_v=5))

    # Forquilha em Y simetrica e robusta apontando para +Z (aberta em X)
    for sg in (-1, 1):
        partes.append(tubo(
            f"garfo_{sg}",
            [
                (0.0, 0.0, z_bif - 0.008),
                (sg * 0.042, 0.0, z_bif + 0.032),
                (sg * 0.080, 0.0, z_bif + 0.092),
                (sg * 0.090, 0.0, z1 - 0.015),
            ],
            0.0155, MAD, seg=10,
        ))
        # Ponta arredondada do garfo (chega exatamente a z = +0.270)
        partes.append(cilindro(f"topo_garfo_{sg}", 0.0155, 0.0125, 0.020, (sg * 0.090, 0.0, z1 - 0.010), MAD, "Z", 12))
        # Amarracao de corda clara prendendo o elastico em cada ponta
        for dz in (-0.006, 0.005):
            partes.append(toro_anel(f"amarra_g_{sg}_{dz:.3f}", 0.0165, 0.0042, (sg * 0.090, 0.0, 0.228 + dz), CORDA, seg_u=14, seg_v=5))

        # Elastico curto e esticado direto da ponta do garfo ate a bolsinha no meio!
        partes.append(tubo(
            f"elastico_{sg}",
            [
                (sg * 0.088, -0.004, 0.228),
                (sg * 0.052, -0.016, 0.226),
                (sg * 0.022, -0.022, 0.225),
            ],
            0.0060, ELAST, seg=6,
        ))

    # Bolsinha de couro esticada bem no meio entre as duas pontas (sem pender para baixo!)
    partes.append(bloco("bolsinha", (0.048, 0.014, 0.036), (0.0, -0.024, 0.225), COURO, bisel=0.005, seg=1))
    # Dois rebites claros nas bordas da bolsinha
    for sg in (-1, 1):
        partes.append(cilindro(f"rebite_b_{sg}", 0.005, 0.005, 0.016, (sg * 0.020, -0.024, 0.225), CORDA, "Y", 8))

    juntar_malhas(partes, "estilingue_1")
    vazio("ponta", (0.0, 0.0, z1))
    exportar_glb("estilingue_1", altura_esperada=0.38, nos_esperados=("ponta",))
    render_previa("estilingue_1")


# ---------------------------------------------------------------- 8. ESTILINGUE 2 (083 - APROVADO, NAO MEXER)
def gerar_estilingue_2():
    sub = achar_subpasta("083")
    objs = importar_glb(sub)
    objs = podar_ilhas_soltas(objs)
    alinhar_cabeca_larga_cima(objs, abrir_em_x=True, frac=0.35)
    reduzir_malhas(objs, alvo=3600, limite=4600)
    z0, z1, (tx, ty) = normalizar_arma(objs, altura=0.42, frac_pega=0.26, engrossar=1.0)
    metal_fosco(objs, max_metal=0.40, min_rug=0.38)
    estilizar_materiais(sat=1.22, brilho=1.18, max_lado=768, max_noncolor=512)
    juntar_malhas(objs, "estilingue_2")
    vazio("ponta", (0.0, 0.0, z1))
    exportar_glb("estilingue_2", altura_esperada=0.42, nos_esperados=("ponta",), formato_img="JPEG", qualidade_img=86)
    render_previa("estilingue_2")


MAPA_GRUPO2 = {
    "tridente_1": gerar_tridente_1,
    "tridente_2": gerar_tridente_2,
    "rede_1": gerar_rede_1,
    "rede_2": gerar_rede_2,
    "ancora_1": gerar_ancora_1,
    "ancora_2": gerar_ancora_2,
    "estilingue_1": gerar_estilingue_1,
    "estilingue_2": gerar_estilingue_2,
}

if __name__ == "__main__":
    for fn in MAPA_GRUPO2.values():
        fn()
