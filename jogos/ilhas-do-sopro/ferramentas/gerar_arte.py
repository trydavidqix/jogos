"""Modela personagens e cenario de Ilhas do Sopro. Cor por vertice, um so material.
blender -b --factory-startup --python-exit-code 1 --python ferramentas/gerar_arte.py
Personagens olham para +Y no Blender (-Z no Godot). Cada peca tem a origem na articulacao."""
import math, random
from pathlib import Path
import bpy, bmesh
from mathutils import Matrix, Vector, Euler

SAIDA = Path(__file__).resolve().parent.parent / "arte"

def cor(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return (*[x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c], 1.0)

class Peca:
    def __init__(s, nome, origem=(0, 0, 0), pai=None):
        s.nome, s.origem, s.pai = nome, Vector(origem), pai
        s.bm = bmesh.new()
        s.cam = s.bm.loops.layers.float_color.new("Color")

    def _fim(s, verts, c, topo=None, liso=True):
        c = cor(c)
        t = cor(topo) if topo else c
        zs = [v.co.z for v in verts]
        a, b = min(zs), max(zs)
        for f in {f for v in verts for f in v.link_faces}:
            f.smooth = liso
            for l in f.loops:
                k = (l.vert.co.z - a) / (b - a) if b > a else 0
                l[s.cam] = [c[i] + (t[i] - c[i]) * k for i in range(4)]
        return s

    def _m(s, pos, esc, rot):
        return Matrix.LocRotScale(Vector(pos), Euler([math.radians(r) for r in rot]), Vector(esc))

    def bola(s, pos, esc, c, rot=(0, 0, 0), n=16, topo=None, ruido=0.0, semente=1):
        if isinstance(esc, (int, float)): esc = (esc,) * 3
        r = bmesh.ops.create_uvsphere(s.bm, u_segments=n, v_segments=max(6, n * 2 // 3), radius=1)
        if ruido:
            rd = random.Random(semente)
            fs = [(rd.uniform(1.5, 3), rd.uniform(0, 6), rd.randrange(3)) for _ in range(5)]
            for v in r["verts"]:
                v.co *= 1 + ruido * sum(math.sin(v.co[e] * f + p) for f, p, e in fs) / 3
        bmesh.ops.transform(s.bm, matrix=s._m(pos, esc, rot), verts=r["verts"])
        return s._fim(r["verts"], c, topo)

    def cone(s, pos, r1, r2, h, c, rot=(0, 0, 0), n=16, topo=None, liso=True, esc=(1, 1, 1)):
        r = bmesh.ops.create_cone(s.bm, cap_ends=True, segments=n, radius1=r1, radius2=max(r2, 0.001), depth=h)
        bmesh.ops.transform(s.bm, matrix=s._m(pos, esc, rot), verts=r["verts"])
        s._fim(r["verts"], c, topo, liso)
        for f in {f for v in r["verts"] for f in v.link_faces}:
            if len(f.verts) > 4: f.smooth = False
        return s

    def caixa(s, pos, tam, c, rot=(0, 0, 0), topo=None, b=0.04):
        r = bmesh.ops.create_cube(s.bm, size=1)
        bmesh.ops.scale(s.bm, vec=tam, verts=r["verts"])
        vs = r["verts"]
        if b:
            es = list({e for v in vs for e in v.link_edges})
            q = bmesh.ops.bevel(s.bm, geom=es, offset=min(b, min(tam) * 0.4), segments=2, affect="EDGES", profile=0.5)
            vs = list({v for f in q["faces"] for v in f.verts})
        bmesh.ops.transform(s.bm, matrix=s._m(pos, (1, 1, 1), rot), verts=vs)
        return s._fim(vs, c, topo, False)

    def tubo(s, pts, raios, c, n=8, topo=None):
        pts = [Vector(p) for p in pts]
        todos, ant = [], None
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            # lado constante: sem isto o tubo torce quando a direcao muda
            lado = Vector((1, 0, 0)) if abs(d.x) < 0.8 else Vector((0, 1, 0))
            u = d.cross(lado).normalized()
            w = u.cross(d).normalized()
            r = raios[i] if isinstance(raios, (list, tuple)) else raios
            anel = [s.bm.verts.new(p + w * math.cos(a) * r + u * math.sin(a) * r) for a in (2 * math.pi * k / n for k in range(n))]
            if ant:
                for k in range(n):
                    s.bm.faces.new((ant[k], ant[(k + 1) % n], anel[(k + 1) % n], anel[k]))
            else: s.bm.faces.new(anel[::-1])
            todos += anel; ant = anel
        s.bm.faces.new(ant)
        return s._fim(todos, c, topo)

def exportar(nome, pecas):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mat = bpy.data.materials.new("tinta")
    obs, tot = {}, 0
    for p in pecas:
        me = bpy.data.meshes.new(p.nome)
        p.bm.transform(Matrix.Translation(-p.origem))
        p.bm.normal_update()
        p.bm.to_mesh(me); p.bm.free()
        me.color_attributes.active_color = me.color_attributes["Color"]
        me.color_attributes.render_color_index = me.color_attributes.find("Color")  # e este que o exportador le
        me.materials.append(mat)
        o = bpy.data.objects.new(p.nome, me)
        bpy.context.scene.collection.objects.link(o)
        obs[p.nome] = (o, p.origem)
        o.location = p.origem
        if p.pai:
            o.parent = obs[p.pai][0]
            o.location = p.origem - obs[p.pai][1]
        me.calc_loop_triangles(); tot += len(me.loop_triangles)
    bpy.ops.export_scene.gltf(filepath=str(SAIDA / f"{nome}.glb"), export_format="GLB", export_yup=True, export_animations=False,
                              export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_materials="EXPORT")
    print(f"ARTE {nome}: {len(pecas)} pecas, {tot} tris")

# ---------- Nilo: capa amarela, cachecol verde-agua, cabelo encaracolado
PELE, CABELO, CAPA, CAPA2, TEAL, TEAL2, BOTA, CALCA = "b97a56", "2b1d1a", "f7b928", "ffdb5c", "1f9e96", "5fd6c4", "7a4a8c", "3d4a6b"
corpo = Peca("Corpo", (0, 0, 0.42))
corpo.cone((0, 0, 0.6), 0.27, 0.13, 0.46, CAPA, n=20, topo=CAPA2).bola((0, 0, 0.38), (0.265, 0.25, 0.06), CAPA)
corpo.bola((0, -0.13, 0.82), (0.17, 0.12, 0.12), CAPA2)
for z in (0.52, 0.66): corpo.bola((0, 0.235 - (z - 0.42) * 0.27, z), 0.026, "ffffff", n=8)
corpo.tubo([(math.cos(a) * 0.165, math.sin(a) * 0.155, 0.845 + 0.012 * math.sin(3 * a)) for a in [i * math.pi / 8 for i in range(17)]], 0.062, TEAL, topo=TEAL2)
cab = Peca("Cabeca", (0, 0, 0.86), "Corpo")
cab.bola((0, 0, 1.12), (0.27, 0.255, 0.255), PELE, n=24)
rd = random.Random(4)
for i in range(46):
    a, e = i * 2.399, 1 - i / 46 * 1.15
    d = Vector((math.cos(a) * math.sqrt(1 - e * e), math.sin(a) * math.sqrt(1 - e * e), e))
    if d.y > 0.42 and d.z < 0.62: continue
    cab.bola(Vector((0, -0.012, 1.13)) + d * 0.255, rd.uniform(0.075, 0.1), CABELO, n=8, topo="4d342c")
for x in (-1, 1):
    cab.bola((x * 0.262, 0.01, 1.09), (0.04, 0.05, 0.06), PELE, n=10)
    cab.bola((x * 0.095, 0.232, 1.13), (0.036, 0.022, 0.056), "20161a", n=12)
    cab.bola((x * 0.095 - 0.01, 0.253, 1.152), 0.012, "ffffff", n=8)
    cab.bola((x * 0.155, 0.2, 1.045), (0.042, 0.022, 0.026), "d98268", n=10)
    cab.tubo([(x * 0.135, 0.222, 1.215), (x * 0.095, 0.24, 1.228), (x * 0.06, 0.24, 1.218)], 0.012, CABELO, n=6)
cab.bola((0, 0.262, 1.08), (0.028, 0.026, 0.024), "c98a64", n=10)
cab.tubo([(-0.05, 0.238, 1.02), (0, 0.246, 1.003), (0.05, 0.238, 1.02)], 0.01, "6b2f2a", n=6)
def braco(n, x):
    p = Peca(n, (x * 0.17, 0, 0.77), "Corpo")
    return p.tubo([(x * 0.17, 0, 0.77), (x * 0.25, 0.01, 0.65), (x * 0.29, 0.03, 0.54)], [0.062, 0.066, 0.078], CAPA, topo=CAPA2).bola((x * 0.297, 0.036, 0.505), 0.056, PELE, n=12)
def perna(n, x):
    p = Peca(n, (x * 0.1, 0, 0.42), "Corpo")
    return p.tubo([(x * 0.1, 0, 0.42), (x * 0.1, 0, 0.16)], 0.072, CALCA).bola((x * 0.1, 0.035, 0.075), (0.086, 0.13, 0.078), BOTA, topo="a56fb8").cone((x * 0.1, 0, 0.16), 0.088, 0.094, 0.09, BOTA, topo="a56fb8")
c1 = Peca("Cachecol1", (0.05, -0.16, 0.85), "Corpo").tubo([(0.05, -0.16, 0.85), (0.07, -0.3, 0.8), (0.06, -0.45, 0.74)], [0.055, 0.062, 0.066], TEAL2, topo=TEAL)
c2 = Peca("Cachecol2", (0.06, -0.45, 0.74), "Cachecol1").tubo([(0.06, -0.45, 0.74), (0.04, -0.62, 0.7), (0.06, -0.78, 0.68)], [0.066, 0.075, 0.085], TEAL, topo=TEAL2)
for i in range(4): c2.cone((0.0 + i * 0.04, -0.83, 0.68), 0.004, 0.018, 0.1, "ffdb5c", rot=(-90, 0, 0), n=6)
exportar("nilo", [corpo, cab, braco("BracoE", -1), braco("BracoD", 1), perna("PernaE", -1), perna("PernaD", 1), c1, c2])

# ---------- Lumi: lagartixa-mariposa
b = Peca("Corpo").bola((0, 0, 0), (0.12, 0.17, 0.11), "7fe0b8", topo="c8ffe2").bola((0, 0.17, 0.05), (0.125, 0.115, 0.105), "8ff0c6", topo="d6ffe9")
b.tubo([(0, -0.14, 0), (0, -0.27, -0.03), (0.03, -0.38, 0.03), (0, -0.44, 0.12)], [0.06, 0.04, 0.025, 0.015], "7fe0b8")
for x in (-1, 1):
    b.bola((x * 0.07, 0.25, 0.075), (0.034, 0.024, 0.042), "231a3a", n=10).bola((x * 0.062, 0.273, 0.09), 0.01, "ffffff", n=6)
    b.tubo([(x * 0.05, 0.17, 0.14), (x * 0.09, 0.2, 0.24), (x * 0.14, 0.24, 0.27)], [0.01, 0.008, 0.02], "ff9e7a", n=6)
    for y in (0.07, -0.08): b.bola((x * 0.1, y, -0.08), (0.03, 0.04, 0.03), "5cc79e", n=8)
def asa(n, x): return Peca(n, (x * 0.07, 0, 0.08), "Corpo").bola((x * 0.24, 0.03, 0.13), (0.19, 0.13, 0.014), "b79cff", rot=(8, -x * 14, x * 14), n=14, topo="ffc9ec").bola((x * 0.19, -0.13, 0.1), (0.13, 0.1, 0.012), "ffb59e", rot=(-8, -x * 10, -x * 20), n=12)
exportar("lumi", [b, asa("AsaE", -1), asa("AsaD", 1), Peca("Luz", (0, -0.44, 0.15), "Corpo").bola((0, -0.44, 0.17), 0.055, "fff2a8", n=12)])

# ---------- Resmungo: nuvem de pedra rabugenta
b = Peca("Corpo", (0, 0, 0.18)).bola((0, 0, 0.5), (0.46, 0.4, 0.36), "4b4668", n=20, topo="8d86b5", ruido=0.12, semente=3)
for x, y, z, r in ((-.3, -.1, .68, .2), (.28, -.12, .7, .22), (0, -.05, .84, .22), (-.38, 0, .42, .18), (.4, 0, .4, .17)): b.bola((x, y, z), r, "5a5480", n=12, topo="a39ccb")
for x in (-1, 1):
    b.bola((x * 0.15, 0.36, 0.55), (0.085, 0.05, 0.095), "fdf6e3", n=14).bola((x * 0.135, 0.402, 0.54), (0.034, 0.02, 0.045), "2b1d3a", n=10)
    b.caixa((x * 0.16, 0.39, 0.665), (0.2, 0.06, 0.05), "2f2a47", rot=(0, -x * 22, 0), b=0.02)
b.tubo([(-0.11, 0.385, 0.35), (0, 0.41, 0.385), (0.11, 0.385, 0.35)], 0.018, "2b1d3a", n=6)
b.tubo([(0.02, -0.05, 1.0), (0.1, -0.05, 1.12), (0.02, -0.05, 1.17), (0.12, -0.05, 1.32)], [0.045, 0.035, 0.035, 0.006], "ffe066", n=5)
def pe(n, x): return Peca(n, (x * 0.18, 0, 0.18), "Corpo").bola((x * 0.18, 0.05, 0.08), (0.12, 0.17, 0.08), "3a3553", n=12)
exportar("resmungo", [b, pe("PeE", -1), pe("PeD", 1)])

# ---------- Dona Brisa: garca contadora de historias
b = Peca("Corpo", (0, 0, 0.7)).bola((0, -0.05, 0.95), (0.29, 0.4, 0.33), "9cc7dd", n=20, topo="e4f4fa").bola((0, 0, 1.06), (0.3, 0.33, 0.2), "e8735a", n=18, topo="ff9d7d")
for x in (-1, 1): b.tubo([(x * 0.1, 0, 0.7), (x * 0.1, 0, 0.36), (x * 0.1, 0.02, 0.02)], 0.024, "d99a4e", n=6).bola((x * 0.1, 0.07, 0.025), (0.06, 0.13, 0.025), "d99a4e", n=8)
c = Peca("Cabeca", (0, 0.17, 1.15), "Corpo").tubo([(0, 0.14, 1.08), (0, 0.27, 1.2), (0, 0.32, 1.33), (0, 0.29, 1.46), (0, 0.26, 1.57), (0, 0.29, 1.7)], [0.13, 0.095, 0.076, 0.068, 0.066, 0.075], "c6e2ee", n=12)
c.bola((0, 0.31, 1.74), (0.13, 0.15, 0.13), "e4f4fa", n=16).cone((0, 0.6, 1.71), 0.045, 0.004, 0.42, "f2b04c", rot=(-90, 0, 0), n=8)
c.cone((0, 0.27, 1.855), 0.31, 0.29, 0.03, "d8b36a", n=24).cone((0, 0.27, 1.94), 0.16, 0.12, 0.15, "e8c887", n=20).cone((0, 0.27, 1.89), 0.167, 0.16, 0.045, "7a4a8c", n=20)
for x in (-1, 1): c.bola((x * 0.105, 0.38, 1.76), (0.018, 0.026, 0.032), "20161a", n=8)
exportar("dona_brisa", [b, c])

# ---------- cenario
def folhas(p, centro, r, n, c, topo, s):
    rd = random.Random(s)
    for _ in range(n):
        d = Vector((rd.gauss(0, 1), rd.gauss(0, 1), rd.gauss(0.2, 0.7))).normalized() * r * 0.62
        p.bola(Vector(centro) + d, r * rd.uniform(0.5, 0.72), c, n=10, topo=topo, ruido=0.08, semente=rd.randrange(99))
p = Peca("m").tubo([(0, 0, -0.3), (0.1, 0, 0.9), (-0.05, 0.05, 1.9), (0.1, 0, 2.9)], [0.3, 0.2, 0.17, 0.12], "7d5a4f", topo="a87b66")
folhas(p, (0.05, 0, 3.5), 1.35, 9, "e06f8f", "ffc2c7", 2); exportar("arvore_nuvem", [p])
p = Peca("m").tubo([(0, 0, -0.3), (-0.1, 0, 1.0), (0.05, 0, 2.2)], [0.24, 0.17, 0.12], "6b5148", topo="8f6f5f")
folhas(p, (0, 0, 2.9), 1.15, 8, "1f8f7a", "7fdcae", 7); exportar("arvore_verde", [p])
p = Peca("m").tubo([(0, 0, -0.3), (0, 0, 1.2)], [0.18, 0.13], "6b4a3a")
for i in range(5): p.cone((0, 0, 1.0 + i * 0.62), 1.05 - i * 0.19, 0.1, 0.85, "c8622f", rot=(0, 0, i * 25), n=9, topo="ffb85c", liso=False)
exportar("pinheiro", [p])
p = Peca("m")
for i in range(9):
    a, h = i * 2.4, 1.5 + (i % 3) * 0.45
    d = Vector((math.cos(a), math.sin(a), 0))
    p.tubo([d * 0.05, d * 0.5 + Vector((0, 0, h * 0.8)), d * 1.15 + Vector((0, 0, h)), d * 1.75 + Vector((0, 0, h * 0.62))], [0.03, 0.12, 0.2, 0.01], "14705e", n=5, topo="58c98f")
exportar("folhao", [p])
exportar("pedra", [Peca("m").bola((0, 0, 0.3), (0.95, 0.75, 0.62), "7d7f94", n=14, topo="c5c3cf", ruido=0.2, semente=5).bola((0.75, 0.3, 0.1), (0.42, 0.4, 0.34), "74768c", n=10, topo="b4b3c2", ruido=0.2, semente=9)])
p = Peca("m")
rd = random.Random(8)
for i in range(7):
    a, r = rd.uniform(0, 6.28), rd.uniform(0, 0.16)
    x, y, h = math.cos(a) * r, math.sin(a) * r, rd.uniform(0.22, 0.42)
    p.cone((x, y, h / 2), 0.028, 0.002, h, "3f9e62", rot=(rd.uniform(-18, 18), rd.uniform(-18, 18), 0), n=4, topo="b5e86f")
exportar("capim", [p])
p = Peca("m").tubo([(0, 0, 0), (0.02, 0, 0.32)], 0.014, "3f9e62", n=5).bola((0.02, 0, 0.36), 0.045, "ffe066", n=8)
for i in range(6): a = i * math.pi / 3; p.bola((0.02 + math.cos(a) * 0.08, math.sin(a) * 0.08, 0.35), (0.05, 0.05, 0.018), "fff3f0", n=6, topo="ffa9b8")
exportar("florzinha", [p])
exportar("semente", [Peca("m").bola((0, 0, 0), (0.2, 0.2, 0.28), "f07a12", n=12, topo="ffc21f").cone((0, 0, 0.33), 0.06, 0.004, 0.18, "3fae5c", n=6).bola((0.11, 0, 0.35), (0.13, 0.05, 0.025), "3fae5c", rot=(0, -25, 0), n=8)])
p = Peca("m")
for i in range(8):
    a = i * math.pi / 4
    p.bola((math.cos(a) * 0.62, math.sin(a) * 0.62, 0.5), (0.52, 0.32, 0.1), "4a5fd0", rot=(0, -38, i * 45), n=12, topo="a9c0ff")
p.cone((0, 0, 0.22), 0.3, 0.62, 0.44, "3448a8", n=18, topo="6f86ee").bola((0, 0, 0.4), (0.4, 0.4, 0.14), "ffd76a", n=14)
for i in range(4): a = i * math.pi / 2 + 0.4; p.bola((math.cos(a) * 0.8, math.sin(a) * 0.8, 0.06), (0.55, 0.24, 0.05), "2f9a6a", rot=(0, 0, math.degrees(a)), n=10)
exportar("flor_sopro", [p])
p = Peca("m").cone((0, 0, 0.3), 2.3, 2.1, 0.6, "8f8aa3", n=10, topo="bdb8c9", liso=False).cone((0, 0, 3.3), 1.5, 0.95, 5.6, "e9dfd0", n=20, topo="fffaf0")
for i in range(3): p.cone((0, 0, 1.6 + i * 1.6), 1.49 - i * 0.157, 1.42 - i * 0.157, 0.45, "f08a6a", n=20)
p.cone((0, 0, 6.2), 1.35, 1.35, 0.2, "5b4a7a", n=16)
for i in range(6): a = i * math.pi / 3; p.cone((math.cos(a) * 0.95, math.sin(a) * 0.95, 6.9), 0.07, 0.07, 1.3, "5b4a7a", n=6)
p.cone((0, 0, 7.95), 1.45, 0.12, 0.9, "3aa6a0", n=16, topo="8be3d0").caixa((0, 1.45, 1.35), (0.95, 0.35, 1.6), "7a4a8c")
lamp = Peca("Lampada", (0, 0, 6.85)).bola((0, 0, 6.85), (0.55, 0.55, 0.6), "cfd3e6", n=16)
cv = Peca("Cata", (0, 0.45, 8.75)).bola((0, 0.45, 8.75), 0.16, "ffffff", n=10)
for i in range(4):
    a = i * math.pi / 2
    d, t = Vector((math.cos(a), 0, math.sin(a))), Vector((-math.sin(a), 0, math.cos(a)))
    cv.bola(Vector((0, 0.45, 8.75)) + d * 0.72 + t * 0.2, (0.66, 0.05, 0.3), "ffd23f" if i % 2 else "ff8a5b", rot=(0, -math.degrees(a) - 14, 0), n=12)
exportar("farol", [p, lamp, cv])
p = Peca("m").caixa((0, 0, 0.12), (1.7, 0.8, 0.24), "8f8aa3", topo="bdb8c9")
for x in (-1, 1): p.tubo([(x * 0.72, 0, 0.1), (x * 0.78, 0, 1.3), (x * 0.5, 0, 2.2)], [0.13, 0.1, 0.09], "8a5a3c", topo="b9825a")
p.tubo([(-0.85, 0, 2.2), (0, 0, 2.42), (0.85, 0, 2.2)], 0.1, "8a5a3c", topo="b9825a")
sn = Peca("Sino", (0, 0, 2.3)).cone((0, 0, 1.75), 0.48, 0.26, 0.75, "f4f0ff", n=20, topo="ffffff").bola((0, 0, 2.1), (0.27, 0.27, 0.16), "ffffff", n=16).cone((0, 0, 1.37), 0.53, 0.48, 0.1, "d9d2ef", n=20).bola((0, 0, 1.28), 0.1, "5b4a7a", n=10)
exportar("sino", [p, sn])
p = Peca("m").bola((0, 0, 0.9), (1.9, 1.75, 1.75), "f3e2c7", n=24, topo="fff6e6")
for i in range(7): a = 0.9 * i; r = 1.75 * (1 - i / 8.5); p.bola((math.cos(a) * r * 0.45, math.sin(a) * r * 0.45, 2.0 + i * 0.27), (r * 0.72, r * 0.72, 0.42), "d8637a" if i % 2 else "f08c8c", n=16, topo="ffc2b0")
p.caixa((0, 1.62, 0.75), (0.85, 0.4, 1.5), "1f7f86").bola((0.28, 1.84, 0.75), 0.05, "ffd76a", n=8)
for x in (-1, 1): p.bola((x * 1.05, 1.36, 1.35), (0.32, 0.16, 0.32), "bdf0ff", rot=(0, 0, -x * 36), n=14)
exportar("casa_concha", [p])
p = Peca("m").caixa((0, 0, -0.22), (3, 4, 0.3), "a8744d", topo="d9a070", b=0.08)
for i in range(5): p.caixa((-1.2 + i * 0.6, 0, -0.02), (0.55, 4.1, 0.08), "c98f62" if i % 2 else "dba678", b=0.02)
p.bola((0, 0, -0.55), (1.35, 1.8, 0.5), "3fa36b", n=14, topo="8fdc8a", ruido=0.12)
exportar("jangada", [p])
exportar("cata_vento", [Peca("m").cone((0, 0, 0), 0.03, 0.03, 0.9, "ffffff", n=8).bola((0, 0.07, 0.42), 0.06, "ffffff", n=8)] )
