"""Tira do GLB do Sketchfab só a raposa (sem a clareira) e junta corpo e olhos numa malha.
Reforça a paleta: à luz do mapa, as patas e orelhas castanhas confundiam-se com o laranja.
Uso: python -I raposa.py origem.glb public/bichos/raposa.glb"""
import colorsys, io, json, struct, sys

from PIL import Image

COMP = {5120: ('b', 1), 5121: ('B', 1), 5122: ('h', 2), 5123: ('H', 2), 5125: ('I', 4), 5126: ('f', 4)}
NUM = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

with open(sys.argv[1], 'rb') as f:
    assert f.read(4) == b'glTF'
    f.read(8)
    n, _ = struct.unpack('<I4s', f.read(8))
    j = json.loads(f.read(n))
    n, _ = struct.unpack('<I4s', f.read(8))
    dados = f.read(n)


def ler(i):
    a = j['accessors'][i]
    v = j['bufferViews'][a['bufferView']]
    letra, tam = COMP[a['componentType']]
    k = NUM[a['type']]
    ini = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    passo = v.get('byteStride') or tam * k
    return [struct.unpack_from('<%d%s' % (k, letra), dados, ini + q * passo) for q in range(a['count'])], a


saida = bytearray()
vistas, acessos, feitos = [], [], {}


def vista(b, alvo=None):
    while len(saida) % 4:
        saida.append(0)
    v = {'buffer': 0, 'byteOffset': len(saida), 'byteLength': len(b)}
    if alvo:
        v['target'] = alvo
    vistas.append(v)
    saida.extend(b)
    return len(vistas) - 1


def gravar(linhas, comp, tipo, alvo=None, limites=False):
    b = b''.join(struct.pack('<%d%s' % (len(q), COMP[comp][0]), *q) for q in linhas)
    a = {'bufferView': vista(b, alvo), 'componentType': comp, 'count': len(linhas), 'type': tipo}
    if limites:
        a['min'] = [min(c) for c in zip(*linhas)]
        a['max'] = [max(c) for c in zip(*linhas)]
    acessos.append(a)
    return len(acessos) - 1


def copiar(i, limites=False):
    if i not in feitos:
        linhas, a = ler(i)
        feitos[i] = gravar(linhas, a['componentType'], a['type'], limites=limites)
    return feitos[i]


raiz = next(i for i, x in enumerate(j['nodes']) if x.get('name') == 'CanineRig')
pele = next(i for i, x in enumerate(j['nodes']) if x.get('skin') is not None)
# Manter os pais do esqueleto; largar tudo o que é cenário.
pai = {c: i for i, x in enumerate(j['nodes']) for c in x.get('children', [])}
usar, p = set(), raiz
while p is not None:
    usar.add(p)
    p = pai.get(p)
fila = [raiz]
while fila:
    i = fila.pop()
    usar.add(i)
    fila += j['nodes'][i].get('children', [])
com_malha = [i for i in sorted(usar) if 'mesh' in j['nodes'][i]]
usar -= set(com_malha[1:])
ordem = sorted(usar)
novo = {v: q for q, v in enumerate(ordem)}

prims = [j['meshes'][j['nodes'][i]['mesh']]['primitives'][0] for i in com_malha]
attrs, soma = {}, 0
for nome in ('POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0'):
    linhas = []
    for q in prims:
        l, a = ler(q['attributes'][nome])
        linhas += l
    attrs[nome] = gravar(linhas, a['componentType'], a['type'], 34962, nome == 'POSITION')
indices = []
for q in prims:
    indices += [(i + soma,) for (i,) in ler(q['indices'])[0]]
    soma += j['accessors'][q['attributes']['POSITION']]['count']
ind = gravar(indices, 5123 if soma < 65536 else 5125, 'SCALAR', 34963)

nos = []
for i in ordem:
    x = {k: v for k, v in j['nodes'][i].items() if k not in ('children', 'mesh', 'skin')}
    f = [novo[c] for c in j['nodes'][i].get('children', []) if c in novo]
    if f:
        x['children'] = f
    if i == com_malha[0]:
        x.update(name='raposa', mesh=0, skin=0)
    nos.append(x)

s = j['skins'][j['nodes'][pele]['skin']]
skin = {'joints': [novo[q] for q in s['joints']], 'inverseBindMatrices': copiar(s['inverseBindMatrices'])}
if s.get('skeleton') in novo:
    skin['skeleton'] = novo[s['skeleton']]

clipes = []
for a in j['animations']:
    am, ca = [], []
    for c in a['channels']:
        if c['target'].get('node') not in novo:
            continue
        q = a['samplers'][c['sampler']]
        ca.append({'sampler': len(am), 'target': {'node': novo[c['target']['node']], 'path': c['target']['path']}})
        am.append({'input': copiar(q['input'], True), 'output': copiar(q['output']), 'interpolation': q.get('interpolation', 'LINEAR')})
    clipes.append({'name': a['name'].split('|')[-1], 'channels': ca, 'samplers': am})

mat = j['materials'][prims[0]['material']]
img = j['images'][j['textures'][mat['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]
v = j['bufferViews'][img['bufferView']]
o = v.get('byteOffset', 0)


def cor(p):
    h, s, l = colorsys.rgb_to_hsv(*(c / 255 for c in p))
    if .04 < h < .12 and s < .62 and .3 < l < .62:  # meias, orelhas e máscara
        return tuple(int(c * k) for c, k in zip(p, (.42, .36, .36)))
    if .07 < h < .14 and l > .84:  # peito, focinho e ponta da cauda
        k = .72
        return tuple(int(c * (1 - k) + b * k) for c, b in zip(p, (250, 236, 212)))
    if h < .09 and s > .75 and l > .55:  # pelo
        return min(255, int(p[0] * 1.12)), int(p[1] * .98), int(p[2] * .8)
    return p


im = Image.open(io.BytesIO(dados[o:o + v['byteLength']])).convert('RGB')
im.putdata([cor(p) for p in im.getdata()])
b = io.BytesIO()
im.save(b, 'PNG', optimize=True)
imagem = vista(b.getvalue())

g = {'asset': {'version': '2.0', 'extras': j['asset'].get('extras')}, 'scene': 0,
     'scenes': [{'nodes': [novo[i] for i in ordem if pai.get(i) not in novo]}], 'nodes': nos,
     'meshes': [{'primitives': [{'attributes': attrs, 'indices': ind, 'material': 0}]}], 'skins': [skin],
     'materials': [{'name': 'raposa', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': .86}}],
     'textures': [{'source': 0, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9729}],
     'images': [{'mimeType': 'image/png', 'bufferView': imagem}],
     'animations': clipes, 'accessors': acessos, 'bufferViews': vistas}
while len(saida) % 4:
    saida.append(0)
g['buffers'] = [{'byteLength': len(saida)}]
t = json.dumps(g, separators=(',', ':'), ensure_ascii=False).encode()
t += b' ' * (-len(t) % 4)
with open(sys.argv[2], 'wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(saida)))
    f.write(struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(saida), b'BIN\0') + saida)
print('nos', len(nos), 'vertices', soma, 'triangulos', len(indices) // 3, 'KB', (28 + len(t) + len(saida)) // 1000)
