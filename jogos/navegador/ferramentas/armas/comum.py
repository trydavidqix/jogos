"""Utilitarios comuns para gerar, estilizar, validar e fotografar armas e iscas em Blender 5.3.
Convencao do projeto: 1 unidade = 1 metro; pega em (0,0,0); arma aponta para +Z no Blender
(que o exportador glTF Y-up converte para +Y no Three.js).
"""
import io
import json
import math
import os
import struct
import numpy as np
import bpy
import bmesh
from mathutils import Vector, Matrix

RAIZ_AGENTE = r"E:\Jogos\_agentes\antigravity"
DIR_DL = os.path.join(RAIZ_AGENTE, "_downloads", "armas")
DIR_PREVIAS = os.path.join(DIR_DL, "previas")
DIR_SAIDA = os.path.join(RAIZ_AGENTE, "jogos", "navegador", "public", "armas")

MAX_TRIS = 5000
MAX_TEX = 1024


def garantir_pastas():
    os.makedirs(DIR_SAIDA, exist_ok=True)
    os.makedirs(DIR_PREVIAS, exist_ok=True)


def limpar_cena():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    return bpy.context.scene


# ---------------------------------------------------------------- COR E TEXTURAS
def linear(h):
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return tuple(f(((h >> s) & 255) / 255.0) for s in (16, 8, 0))


def linear_para_srgb(arr):
    return np.where(
        arr <= 0.0031308,
        arr * 12.92,
        1.055 * (np.maximum(arr, 1e-6) ** (1.0 / 2.4)) - 0.055,
    )


def img_de_array(nome, arr, colorspace="sRGB", alpha=False):
    H, W, _ = arr.shape
    img = bpy.data.images.new(nome, width=W, height=H, alpha=alpha)
    img.colorspace_settings.name = colorspace
    img.pixels.foreach_set(np.clip(arr, 0.0, 1.0).astype(np.float32).ravel())
    img.pack()
    return img


def normal_de_altura(h, forca=1.8):
    gx = np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)
    gy = np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)
    nx, ny, nz = -gx * forca, -gy * forca, np.ones_like(h)
    inv = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    H, W = h.shape
    out = np.empty((H, W, 4), dtype=np.float32)
    out[..., 0] = (nx * inv) * 0.5 + 0.5
    out[..., 1] = (ny * inv) * 0.5 + 0.5
    out[..., 2] = (nz * inv) * 0.5 + 0.5
    out[..., 3] = 1.0
    return out


def criar_mat(nome, hexa, rug=0.42, met=0.0, coat=0.0, emite=None, forca=0.0, alb=None, nrm=None, uv_scale=1.0):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*linear(hexa), 1.0)
    b.inputs["Roughness"].default_value = rug
    b.inputs["Metallic"].default_value = met
    if coat > 0.0 and "Coat Weight" in b.inputs:
        b.inputs["Coat Weight"].default_value = coat
        b.inputs["Coat Roughness"].default_value = 0.10
    if emite is not None and forca > 0.0:
        b.inputs["Emission Color"].default_value = (*linear(emite), 1.0)
        b.inputs["Emission Strength"].default_value = forca

    coord = None
    if uv_scale != 1.0 and (alb or nrm):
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
    if nrm is not None:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = nrm
        if coord:
            nt.links.new(coord, t.inputs["Vector"])
        nm = nt.nodes.new("ShaderNodeNormalMap")
        nm.inputs["Strength"].default_value = 0.85
        nt.links.new(t.outputs["Color"], nm.inputs["Color"])
        nt.links.new(nm.outputs["Normal"], b.inputs["Normal"])
    return m


# ---------------------------------------------------------------- PRIMITIVAS BMESH
def novo_obj(nome, bm, mat, loc=(0, 0, 0)):
    sc = bpy.context.scene
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(nome, me)
    sc.collection.objects.link(ob)
    ob.location = loc
    for mt in (mat if isinstance(mat, (list, tuple)) else [mat]):
        me.materials.append(mt)
    if not me.uv_layers:
        me.uv_layers.new(name="UVMap")
    return ob


def suavizar(ob):
    if ob.data.polygons:
        ob.data.polygons.foreach_set("use_smooth", [True] * len(ob.data.polygons))


def projetar_uv_caixa(ob, escala=4.0):
    """Atribui UVs limpos por projecao triplanar simples (sem precisar de operador de janela)."""
    me = ob.data
    bm = bmesh.new()
    bm.from_mesh(me)
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in f.loops:
            p = loop.vert.co
            if az >= ax and az >= ay:
                u, v = p.x * escala, p.y * escala
            elif ax >= ay:
                u, v = p.y * escala, p.z * escala
            else:
                u, v = p.x * escala, p.z * escala
            loop[uv_layer].uv = (u, v)
    bm.to_mesh(me)
    bm.free()


def biselar(ob, larg=0.004, seg=1, ang=35):
    b = ob.modifiers.new("bisel", "BEVEL")
    b.width, b.segments, b.limit_method = larg, seg, "ANGLE"
    b.angle_limit = math.radians(ang)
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


def juntar_malhas(partes, nome):
    partes = [o for o in partes if o and o.type == "MESH" and len(o.data.polygons) > 0]
    for o in partes:
        if o.modifiers:
            fixar(o)
        if not o.data.uv_layers:
            o.data.uv_layers.new(name="UVMap")
        o.data.uv_layers[0].name = "UVMap"
    if len(partes) == 1:
        ob = partes[0]
        ob.name = ob.data.name = nome
        return ob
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
    sc = bpy.context.scene
    e = bpy.data.objects.new(nome, None)
    e.empty_display_type = "PLAIN_AXES"
    e.empty_display_size = 0.04
    sc.collection.objects.link(e)
    e.location = loc
    e.rotation_euler = rot
    if pai:
        e.parent = pai
    return e


def revolucao(nome, perfil, mat, seg=18, eixo="Z", fechado=False, uv_escala=6.0):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    th = np.linspace(0.0, 2.0 * math.pi, seg, endpoint=False)
    aneis = []
    for ax, r in perfil:
        r = max(1e-4, r)
        if eixo == "Z":
            aneis.append([(math.cos(a) * r, math.sin(a) * r, ax) for a in th])
        elif eixo == "Y":
            aneis.append([(math.cos(a) * r, ax, math.sin(a) * r) for a in th])
        else:
            aneis.append([(ax, math.cos(a) * r, math.sin(a) * r) for a in th])
    verts = [[bm.verts.new(p) for p in anel] for anel in aneis]
    R = len(verts)
    for r_i in range(R - 1):
        v0 = perfil[r_i][0] * uv_escala
        v1 = perfil[r_i + 1][0] * uv_escala
        for c in range(seg):
            cn = (c + 1) % seg
            u0, u1 = c / seg, (c + 1) / seg
            f = bm.faces.new((verts[r_i][c], verts[r_i][cn], verts[r_i + 1][cn], verts[r_i + 1][c]))
            for loop, uv in zip(f.loops, ((u0, v0), (u1, v0), (u1, v1), (u0, v1))):
                loop[uv_layer].uv = uv
    if fechado:
        for c in range(seg):
            cn = (c + 1) % seg
            f = bm.faces.new((verts[-1][c], verts[-1][cn], verts[0][cn], verts[0][c]))
            for loop in f.loops:
                loop[uv_layer].uv = (0.5, 0.5)
    else:
        if perfil[0][1] > 2e-4:
            f = bm.faces.new(verts[0][::-1])
            for loop in f.loops:
                loop[uv_layer].uv = (0.5, 0.0)
        if perfil[-1][1] > 2e-4:
            f = bm.faces.new(verts[-1])
            for loop in f.loops:
                loop[uv_layer].uv = (0.5, 1.0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = novo_obj(nome, bm, mat)
    suavizar(ob)
    return ob


def cilindro(nome, r1, r2, compr, loc, mat, eixo="Z", seg=14, rot=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r1, radius2=r2, depth=compr)
    if eixo == "X":
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, "Y"))
    elif eixo == "Y":
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, "X"))
    ob = novo_obj(nome, bm, mat, loc)
    if rot:
        ob.rotation_euler = rot
    projetar_uv_caixa(ob)
    suavizar(ob)
    return ob


def bloco(nome, dim, loc, mat, bisel=0.004, seg=1, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= dim[0]
        v.co.y *= dim[1]
        v.co.z *= dim[2]
    ob = novo_obj(nome, bm, mat, loc)
    ob.rotation_euler = rot
    if bisel > 0:
        biselar(ob, bisel, seg)
        fixar(ob)
    else:
        suavizar(ob)
    projetar_uv_caixa(ob)
    return ob


def tubo(nome, pts, raio, mat, seg=8, fechado=False):
    sc = bpy.context.scene
    cu = bpy.data.curves.new(nome, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = raio
    cu.bevel_resolution = 0 if seg <= 6 else 1
    cu.use_fill_caps = not fechado
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for p, c in zip(sp.points, pts):
        p.co = (c[0], c[1], c[2], 1.0)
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
    me.materials.append(mat)
    projetar_uv_caixa(ob)
    suavizar(ob)
    return ob


def toro_anel(nome, r_maior, r_menor, loc, mat, seg_u=16, seg_v=8, rot=(0, 0, 0)):
    bm = bmesh.new()
    verts = []
    for i in range(seg_u):
        a = 2.0 * math.pi * i / seg_u
        ca, sa = math.cos(a), math.sin(a)
        anel = []
        for j in range(seg_v):
            b = 2.0 * math.pi * j / seg_v
            r = r_maior + r_menor * math.cos(b)
            anel.append(bm.verts.new((ca * r, sa * r, r_menor * math.sin(b))))
        verts.append(anel)
    for i in range(seg_u):
        inext = (i + 1) % seg_u
        for j in range(seg_v):
            jnext = (j + 1) % seg_v
            bm.faces.new((verts[i][j], verts[inext][j], verts[inext][jnext], verts[i][jnext]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = novo_obj(nome, bm, mat, loc)
    ob.rotation_euler = rot
    projetar_uv_caixa(ob)
    suavizar(ob)
    return ob


# ---------------------------------------------------------------- IMPORTACAO E LIMPEZA
def importar_glb(subpasta):
    """Importa modelo.glb, achata hierarquia aplicando matrizes de mundo nos vertices."""
    limpar_cena()
    fp = os.path.join(DIR_DL, subpasta, "modelo.glb")
    bpy.ops.import_scene.gltf(filepath=fp)
    bpy.context.view_layer.update()

    # Remover luzes e cameras vindas do arquivo
    for o in list(bpy.context.scene.objects):
        if o.type in ("CAMERA", "LIGHT"):
            bpy.data.objects.remove(o, do_unlink=True)

    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH" and len(o.data.polygons) > 0]
    # Aplicar matrix_world direto na malha (sem depender de operadores de parentesco)
    for o in meshes:
        mw = o.matrix_world.copy()
        o.parent = None
        o.matrix_world = Matrix.Identity(4)
        o.data = o.data.copy()
        o.data.transform(mw)
        # Se determinante negativo, corrigir normais invertidas
        if mw.determinant() < 0:
            bm = bmesh.new()
            bm.from_mesh(o.data)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            bm.to_mesh(o.data)
            bm.free()

    # Limpar empties soltos vindos do Sketchfab
    for o in list(bpy.context.scene.objects):
        if o.type != "MESH":
            bpy.data.objects.remove(o, do_unlink=True)

    bpy.context.view_layer.update()
    return [o for o in bpy.context.scene.objects if o.type == "MESH"]


def bbox_malhas(objs):
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for o in objs:
        mw = o.matrix_world
        for v in o.data.vertices:
            p = mw @ v.co
            if p.x < mn.x: mn.x = p.x
            if p.y < mn.y: mn.y = p.y
            if p.z < mn.z: mn.z = p.z
            if p.x > mx.x: mx.x = p.x
            if p.y > mx.y: mx.y = p.y
            if p.z > mx.z: mx.z = p.z
    return mn, mx


def transformar_malhas(objs, mat4):
    for o in objs:
        o.data.transform(mat4)
        o.data.update()
    bpy.context.view_layer.update()


def contar_tris(objs=None):
    if objs is None:
        objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    dg = bpy.context.evaluated_depsgraph_get()
    total = 0
    for o in objs:
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        me.calc_loop_triangles()
        total += len(me.loop_triangles)
        ev.to_mesh_clear()
    return total


def reduzir_malhas(objs, alvo=4000, limite=4800):
    """Decima malhas preservando UVs e materiais ate ficar abaixo do alvo."""
    atual = contar_tris(objs)
    if atual <= alvo:
        return atual

    for tentativa in range(4):
        atual = contar_tris(objs)
        if atual <= limite and (tentativa > 0 or atual <= alvo):
            break
        # Distribuir reducao focando nos objetos mais pesados
        pesados = sorted(objs, key=lambda o: len(o.data.polygons), reverse=True)
        alvo_passo = int(alvo * (0.90 ** tentativa))
        ratio_global = max(0.05, min(0.95, alvo_passo / max(1, atual)))
        for o in pesados:
            me = o.data
            me.calc_loop_triangles()
            n_t = len(me.loop_triangles)
            if n_t < 80:
                continue
            r = ratio_global
            # Se um objeto sozinho domina (>50% dos tris), decima um pouco mais
            if n_t > atual * 0.45 and atual > alvo * 1.5:
                r = max(0.04, r * 0.85)
            mod = o.modifiers.new("decimar", "DECIMATE")
            mod.decimate_type = "COLLAPSE"
            mod.ratio = r
            mod.use_collapse_triangulate = True
            if o.data.uv_layers:
                mod.delimit = {"UV"}
            fixar(o)
    return contar_tris(objs)


def estilizar_materiais(sat=1.22, brilho=1.12, max_lado=1024, max_noncolor=512, ganho_cor=(1.0, 1.0, 1.0), min_rug=0.24, max_rug=0.78):
    """Limpa texturas (<= 1024 px), realca cor pintada nos Base Color e harmoniza rugosidade."""
    base_imgs = set()
    noncolor_imgs = set()

    for m in bpy.data.materials:
        if not m.use_nodes or not m.node_tree:
            continue
        nt = m.node_tree
        bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if not bsdf:
            continue

        # Rastrear imagens ligadas a Base Color vs outras entradas
        def rastrear(inp, destino):
            for lk in inp.links:
                nd = lk.from_node
                if nd.type == "TEX_IMAGE" and nd.image:
                    destino.add(nd.image)
                else:
                    for sub in nd.inputs:
                        rastrear(sub, destino)

        rastrear(bsdf.inputs["Base Color"], base_imgs)
        for k in ("Roughness", "Metallic", "Normal"):
            if k in bsdf.inputs:
                rastrear(bsdf.inputs[k], noncolor_imgs)

        # Harmonizar rugosidade base quando nao ha textura ligada
        if not bsdf.inputs["Roughness"].is_linked:
            r = bsdf.inputs["Roughness"].default_value
            bsdf.inputs["Roughness"].default_value = max(min_rug, min(max_rug, r))
        # Se nao ha imagem no Base Color, dar leve saturacao/brilho na cor solida
        if not bsdf.inputs["Base Color"].is_linked:
            col = list(bsdf.inputs["Base Color"].default_value)
            rgb = np.array(col[:3], dtype=np.float32)
            lum = float(rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722)
            rgb = lum + (rgb - lum) * sat
            rgb = np.clip(rgb * brilho * np.array(ganho_cor, dtype=np.float32), 0.0, 1.0)
            bsdf.inputs["Base Color"].default_value = (float(rgb[0]), float(rgb[1]), float(rgb[2]), col[3])

    for img in bpy.data.images:
        w, h = img.size
        if w <= 0 or h <= 0:
            continue
        eh_base = img in base_imgs
        teto = max_lado if eh_base else min(max_lado, max_noncolor)
        if max(w, h) > teto:
            esc = teto / float(max(w, h))
            nw = max(16, int(round(w * esc)))
            nh = max(16, int(round(h * esc)))
            img.scale(nw, nh)

        if eh_base and (sat != 1.0 or brilho != 1.0 or ganho_cor != (1.0, 1.0, 1.0)):
            arr = np.empty(img.size[0] * img.size[1] * 4, dtype=np.float32)
            img.pixels.foreach_get(arr)
            px = arr.reshape((-1, 4))
            rgb = px[:, :3]
            lum = rgb[:, 0:1] * 0.2126 + rgb[:, 1:2] * 0.7152 + rgb[:, 2:3] * 0.0722
            # Leve lift em sombras muito escuras para leitura limpa no jogo
            rgb = lum + (rgb - lum) * sat
            rgb = rgb * brilho + 0.015 * np.maximum(0.0, 1.0 - lum)
            rgb *= np.array(ganho_cor, dtype=np.float32)[None, :]
            px[:, :3] = np.clip(rgb, 0.0, 1.0)
            img.pixels.foreach_set(px.ravel())
        img.pack()


# ---------------------------------------------------------------- EXPORTACAO E VALIDACAO GLB
def _dimensao_imagem_bytes(blob, mime):
    if blob[:8] == b"\x89PNG\r\n\x1a\n" and len(blob) >= 24:
        w, h = struct.unpack(">II", blob[16:24])
        return w, h
    if blob[:2] == b"\xff\xd8":
        i = 2
        while i + 9 < len(blob):
            if blob[i] != 0xFF:
                i += 1
                continue
            m = blob[i + 1]
            i += 2
            if m in (0xD8, 0xD9) or (0xD0 <= m <= 0xD7):
                continue
            if i + 2 > len(blob):
                break
            seg_len = struct.unpack(">H", blob[i:i + 2])[0]
            if m in (0xC0, 0xC1, 0xC2, 0xC3) and i + 7 <= len(blob):
                h, w = struct.unpack(">HH", blob[i + 3:i + 7])
                return w, h
            i += seg_len
    if blob[:4] == b"RIFF" and blob[8:12] == b"WEBP":
        chunk = blob[12:16]
        if chunk == b"VP8X" and len(blob) >= 30:
            w = 1 + int.from_bytes(blob[24:27], "little")
            h = 1 + int.from_bytes(blob[27:30], "little")
            return w, h
    return (0, 0)


def inspecionar_glb(caminho):
    with open(caminho, "rb") as f:
        buf = f.read()
    assert buf[:4] == b"glTF", "GLB invalido"
    j_len = struct.unpack_from("<I", buf, 12)[0]
    j = json.loads(buf[20:20 + j_len].decode("utf-8"))
    b_off = 20 + j_len
    bin_data = b""
    if b_off + 8 <= len(buf):
        b_len = struct.unpack_from("<I", buf, b_off)[0]
        bin_data = buf[b_off + 8:b_off + 8 + b_len]

    tris = 0
    for m in j.get("meshes", []):
        for p in m.get("primitives", []):
            if "indices" in p:
                tris += j["accessors"][p["indices"]]["count"] // 3
            else:
                tris += j["accessors"][p["attributes"]["POSITION"]]["count"] // 3

    max_tex = 0
    tex_dims = []
    for im in j.get("images", []):
        if "bufferView" in im:
            bv = j["bufferViews"][im["bufferView"]]
            o = bv.get("byteOffset", 0)
            blob = bin_data[o:o + bv["byteLength"]]
            w, h = _dimensao_imagem_bytes(blob, im.get("mimeType", ""))
            tex_dims.append((w, h))
            max_tex = max(max_tex, w, h)

    nos = [n.get("name", "") for n in j.get("nodes", [])]
    clips = [a.get("name", "") for a in j.get("animations", [])]

    min_y, max_y = 1e9, -1e9
    for m in j.get("meshes", []):
        for p in m.get("primitives", []):
            acc = j["accessors"][p["attributes"]["POSITION"]]
            if "min" in acc and "max" in acc:
                min_y = min(min_y, acc["min"][1])
                max_y = max(max_y, acc["max"][1])

    return {
        "kb": len(buf) // 1024,
        "tris": tris,
        "max_tex": max_tex,
        "tex_dims": tex_dims,
        "nos": nos,
        "clips": clips,
        "min_y": min_y,
        "max_y": max_y,
        "altura_y": max_y - min_y if max_y > min_y else 0.0,
    }


def forcar_opaco(objs=None, cor_se_transparente=None, max_metal=None, min_rug=None):
    """Remove transparencia/transmissao/alpha dos materiais para pecas solidas."""
    mats = set()
    if objs is None:
        mats.update(bpy.data.materials)
    else:
        for o in objs:
            for m in o.data.materials:
                if m:
                    mats.add(m)

    for m in mats:
        if hasattr(m, "blend_method"):
            try:
                m.blend_method = "OPAQUE"
            except Exception:
                pass
        if not m.use_nodes or not m.node_tree:
            continue
        nt = m.node_tree
        bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if not bsdf:
            continue

        era_transp = False
        if "Alpha" in bsdf.inputs:
            if bsdf.inputs["Alpha"].is_linked:
                era_transp = True
                for lk in list(bsdf.inputs["Alpha"].links):
                    nt.links.remove(lk)
            elif bsdf.inputs["Alpha"].default_value < 0.95:
                era_transp = True
            bsdf.inputs["Alpha"].default_value = 1.0

        for k in ("Transmission Weight", "Transmission"):
            if k in bsdf.inputs:
                if bsdf.inputs[k].is_linked:
                    era_transp = True
                    for lk in list(bsdf.inputs[k].links):
                        nt.links.remove(lk)
                elif bsdf.inputs[k].default_value > 0.05:
                    era_transp = True
                bsdf.inputs[k].default_value = 0.0

        # Se era plastico/vidro transparente sem textura de cor, dar cor pintada limpa
        if era_transp and cor_se_transparente is not None and not bsdf.inputs["Base Color"].is_linked:
            bsdf.inputs["Base Color"].default_value = (*linear(cor_se_transparente), 1.0)
            bsdf.inputs["Roughness"].default_value = 0.30
            bsdf.inputs["Metallic"].default_value = 0.12

        if max_metal is not None and not bsdf.inputs["Metallic"].is_linked:
            bsdf.inputs["Metallic"].default_value = min(max_metal, bsdf.inputs["Metallic"].default_value)
        if min_rug is not None and not bsdf.inputs["Roughness"].is_linked:
            bsdf.inputs["Roughness"].default_value = max(min_rug, bsdf.inputs["Roughness"].default_value)

    # Forcar canal alfa = 1.0 em todas as imagens empacotadas
    for img in bpy.data.images:
        w, h = img.size
        if w <= 0 or h <= 0 or len(img.pixels) != w * h * 4:
            continue
        arr = np.empty(w * h * 4, dtype=np.float32)
        img.pixels.foreach_get(arr)
        px = arr.reshape((-1, 4))
        if float(px[:, 3].min()) < 0.99:
            px[:, 3] = 1.0
            img.pixels.foreach_set(px.ravel())
            img.pack()


def remover_manchas_vermelhas(modo="metal"):
    """Remove manchas vermelho-sangue das texturas Base Color (jogo infantil).
    modo='metal': neutraliza tons avermelhados para aco limpo (arpao_1).
    modo='madeira': converte manchas carmesim na madeira/tanque para castanho quente ou azul limpo (arpao_3).
    """
    base_imgs = set()
    for m in bpy.data.materials:
        if not m.use_nodes or not m.node_tree:
            continue
        bsdf = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if not bsdf:
            continue
        for lk in bsdf.inputs["Base Color"].links:
            nd = lk.from_node
            if nd.type == "TEX_IMAGE" and nd.image:
                base_imgs.add(nd.image)

    for img in base_imgs:
        w, h = img.size
        if w <= 0 or h <= 0 or len(img.pixels) != w * h * 4:
            continue
        arr = np.empty(w * h * 4, dtype=np.float32)
        img.pixels.foreach_get(arr)
        px = arr.reshape((-1, 4))
        r, g, b = px[:, 0], px[:, 1], px[:, 2]

        if modo == "metal":
            # Qualquer pixel avermelhado/ferrugem-sangue vira aco escovado limpo e claro
            mascara = (r > g * 1.12) & (r > b * 1.15)
            lum = 0.25 * r + 0.50 * g + 0.25 * b
            lum_limpo = np.clip(lum * 1.25 + 0.08, 0.0, 0.88)
            r = np.where(mascara, lum_limpo * 0.93, r)
            g = np.where(mascara, lum_limpo * 0.97, g)
            b = np.where(mascara, lum_limpo * 1.05, b)
        else:
            # Manchas carmesim (R alto com G e B bem mais baixos; preserva amarelo/latao onde G e alto)
            mancha = (r > g * 1.38) & (r > b * 1.42) & ((r - np.maximum(g, b)) > 0.045)
            no_azul = mancha & (b > g * 1.05)
            na_mad = mancha & (~no_azul)
            # Na madeira: puxa vermelho-sangue para castanho/mel limpo (sobe G e reduz excesso de R)
            r = np.where(na_mad, r * 0.72 + g * 0.28, r)
            g = np.where(na_mad, np.maximum(g, r * 0.62), g)
            b = np.where(na_mad, np.maximum(b, r * 0.34), b)
            # No cilindro azul: limpa respingos vermelhos para o tom azul do cilindro
            r = np.where(no_azul, b * 0.45, r)
            g = np.where(no_azul, b * 0.68, g)
            b = np.where(no_azul, np.clip(b * 1.18, 0.0, 1.0), b)

        px[:, 0] = np.clip(r, 0.0, 1.0)
        px[:, 1] = np.clip(g, 0.0, 1.0)
        px[:, 2] = np.clip(b, 0.0, 1.0)
        img.pixels.foreach_set(px.ravel())
        img.pack()


def exportar_glb(nome, altura_esperada, nos_esperados=("ponta",), animar=False, clipe=None, formato_img="AUTO", qualidade_img=88):
    garantir_pastas()
    saida = os.path.join(DIR_SAIDA, f"{nome}.glb")
    props_validas = set(bpy.ops.export_scene.gltf.get_rna_type().properties.keys())
    kw = {
        "filepath": saida,
        "export_format": "GLB",
        "export_apply": not animar,
        "export_yup": True,
        "export_cameras": False,
        "export_lights": False,
        "export_image_format": formato_img,
        "export_image_quality": qualidade_img,
        "export_animations": animar,
    }
    if animar:
        kw["export_animation_mode"] = "ACTIONS"
        kw["export_frame_range"] = True
        kw["export_force_sampling"] = True
        kw["export_skins"] = True
        kw["export_def_bones"] = True
    kw = {k: v for k, v in kw.items() if k in props_validas}
    bpy.ops.export_scene.gltf(**kw)

    info = inspecionar_glb(saida)
    erros = []
    if info["tris"] > MAX_TRIS:
        erros.append(f"tris={info['tris']}>{MAX_TRIS}")
    if info["max_tex"] > MAX_TEX:
        erros.append(f"tex={info['max_tex']}>{MAX_TEX}")
    for n in nos_esperados:
        if n not in info["nos"]:
            erros.append(f"falta_no:{n}")
    if clipe and clipe not in info["clips"]:
        erros.append(f"falta_clipe:{clipe}")
    if abs(info["altura_y"] - altura_esperada) > altura_esperada * 0.08:
        erros.append(f"altura={info['altura_y']:.3f}!=esp={altura_esperada:.3f}")
    status = "OK" if not erros else "AVISO(" + ",".join(erros) + ")"
    print(
        f"[{status}] {nome}.glb | {info['kb']} KB | tris={info['tris']} | maxTex={info['max_tex']} | "
        f"Y=[{info['min_y']:.3f}..{info['max_y']:.3f}] H={info['altura_y']:.3f}m | "
        f"nos={info['nos']} | clips={info['clips']}"
    )
    return saida, info


# ---------------------------------------------------------------- PREVIA EM STUDIO (2 ANGULOS)
def render_previa(nome, animar_frame=None):
    """Renderiza previa 2-angulos (3/4 frente + perfil 90 graus) em _downloads/armas/previas/<nome>.png.
    Deve ser chamada APOS exportar_glb (duplica a malha temporariamente para o segundo angulo)."""
    garantir_pastas()
    sc = bpy.context.scene
    if animar_frame is not None:
        sc.frame_set(animar_frame)
        bpy.context.view_layer.update()

    meshes = [o for o in sc.objects if o.type == "MESH"]
    if not meshes:
        return

    # Achatar uma copia avaliada para o studio (inclui pose animada se houver!)
    dg = bpy.context.evaluated_depsgraph_get()
    copias_esq = []
    copias_dir = []
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))

    for o in meshes:
        ev = o.evaluated_get(dg)
        me = bpy.data.meshes.new_from_object(ev)
        me.transform(o.matrix_world)
        for v in me.vertices:
            p = v.co
            mn.x = min(mn.x, p.x); mn.y = min(mn.y, p.y); mn.z = min(mn.z, p.z)
            mx.x = max(mx.x, p.x); mx.y = max(mx.y, p.y); mx.z = max(mx.z, p.z)
        o.hide_render = True
        c1 = bpy.data.objects.new(f"prev_a_{o.name}", me)
        sc.collection.objects.link(c1)
        copias_esq.append(c1)

        me2 = me.copy()
        c2 = bpy.data.objects.new(f"prev_b_{o.name}", me2)
        sc.collection.objects.link(c2)
        copias_dir.append(c2)

    dim = mx - mn
    centro_z = 0.5 * (mn.z + mx.z)
    h = max(dim.z, 0.04)
    larg = max(dim.x, dim.y, h * 0.14)
    sep = max(h * 0.22, larg * 0.72)

    for c in copias_esq:
        c.rotation_euler = (0.0, 0.0, math.radians(24))
        c.location = (-sep, 0.0, 0.0)
    for c in copias_dir:
        c.rotation_euler = (0.0, 0.0, math.radians(114))
        c.location = (sep, 0.0, 0.0)

    # Marcador sutil do plano da pega (z = 0) como barra fina horizontal atras
    mat_ref = criar_mat("_ref_pega", 0xFFD060, rug=0.5, emite=0xFFD060, forca=0.6)
    bm_r = bmesh.new()
    bmesh.ops.create_cube(bm_r, size=1.0)
    for v in bm_r.verts:
        v.co.x *= sep * 1.95
        v.co.y *= max(0.0015, h * 0.0035)
        v.co.z *= max(0.0015, h * 0.0035)
    novo_obj("_ref_z0", bm_r, mat_ref, (0.0, h * 0.22, 0.0))

    # Motor, fundo azul-petroleo limpo e luz 3-pontos
    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x, sc.render.resolution_y = 960, 640
    sc.render.image_settings.file_format = "PNG"
    sc.view_settings.view_transform = "AgX"

    w = bpy.data.worlds.new("studio_armas")
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (0.14, 0.24, 0.30, 1.0)
    bg.inputs[1].default_value = 1.15
    sc.world = w

    sol = bpy.data.objects.new("sol_key", bpy.data.lights.new("sol_key", "SUN"))
    sol.data.energy = 3.8
    sol.data.color = (1.0, 0.96, 0.88)
    sol.rotation_euler = (math.radians(48), math.radians(15), math.radians(-35))
    sc.collection.objects.link(sol)

    fill = bpy.data.objects.new("sol_fill", bpy.data.lights.new("sol_fill", "SUN"))
    fill.data.energy = 1.6
    fill.data.color = (0.72, 0.88, 1.0)
    fill.rotation_euler = (math.radians(65), math.radians(-10), math.radians(140))
    sc.collection.objects.link(fill)

    alvo = vazio("_cam_alvo", (0.0, 0.0, centro_z))
    cam = bpy.data.objects.new("_cam", bpy.data.cameras.new("_cam"))
    cam.data.lens = 50.0
    cam.data.sensor_width = 36.0
    cam.data.sensor_fit = "HORIZONTAL"
    cam.data.clip_start = 0.002
    cam.data.clip_end = 100.0
    sc.collection.objects.link(cam)
    sc.camera = cam

    # Enquadramento exato para 960x640 (aspecto 1.5 -> sensor vertical = 24 mm):
    # tan(vFOV/2) = 12 / lens, tan(hFOV/2) = 18 / lens; deixar ~13% de margem em cada borda
    tan_v = (36.0 / 1.5 * 0.5) / cam.data.lens
    tan_h = (36.0 * 0.5) / cam.data.lens
    larg_total = 2.0 * sep + larg * 1.15
    dist_v = (h * 0.5) / (tan_v * 0.76)
    dist_h = (larg_total * 0.5) / (tan_h * 0.82)
    dist = max(dist_v, dist_h) + larg * 0.65
    cam.location = (0.0, -dist, centro_z)
    tr = cam.constraints.new("TRACK_TO")
    tr.target, tr.track_axis, tr.up_axis = alvo, "TRACK_NEGATIVE_Z", "UP_Y"

    fp = os.path.join(DIR_PREVIAS, f"{nome}.png")
    sc.render.filepath = fp
    bpy.ops.render.render(write_still=True)
    print(f"  previa salva: {fp}")
