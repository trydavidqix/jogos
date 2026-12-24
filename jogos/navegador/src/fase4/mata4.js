// Chão e plantas da fase 4: prado dourado na colina, falésia a norte, dunas, e as flores que nascem onde a água passa.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import * as P from './plano.js'
import { AREIA_SECA } from './graos.js'
import { vestir } from '../fase1/materiais.js'
import { criarChao } from '../fase1/chao.js'
import { Tapete, conifera, erva, flor, folhosa, samambaia, sorte, usarPlano } from '../fase1/mata.js'

const { PI, sin, cos, min, max, hypot, abs } = Math
const V = (x, y, z) => new T.Vector3(x, y, z), mistura = P.mistura, f = (n) => `(${Number(n).toFixed(4)})`
const longeDe = (lista, x, z, folga) => !lista.some((o) => hypot(o.x - x, o.z - z) < (o.r ?? 1) + folga)
const noAreal = (x, z, m = 0) => { const a = P.AREAL, l = a.n * a.cel; return x > a.x0 + m && x < a.x0 + l - m && z > a.z0 + m && z < a.z0 + l - m }

function chao(M) {
  const c = criarChao(M, P, (x, z, h, plano) => {
    const a = P.areia(x, z), falesia = P.suave(.80, .60, plano)
    return [P.trilha(x, z), a > .5 ? 0 : P.suave(.7, .1, h) * .8, falesia * (1 - a), P.suave(-.35, .45, P.ondas(x * .13 + 3, z * .13)) * .8]
  })
  const g = c.geometry, p = g.attributes.position, ar = new Float32Array(p.count), i0 = g.index.array, idx = []
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); ar[i] = max(P.areia(x, z), P.suave(-48, -53, z)); if (noAreal(x, z, -.05)) p.setY(i, p.getY(i) - .12) }
  for (let i = 0; i < i0.length; i += 3) { const x = (p.getX(i0[i]) + p.getX(i0[i + 1]) + p.getX(i0[i + 2])) / 3, z = (p.getZ(i0[i]) + p.getZ(i0[i + 1]) + p.getZ(i0[i + 2])) / 3; if (!noAreal(x, z, .55)) idx.push(i0[i], i0[i + 1], i0[i + 2]) }
  g.setIndex(idx); g.setAttribute('areia', new T.BufferAttribute(ar, 1))
  const m = c.material, antes = m.onBeforeCompile; m.color.setRGB(1.12, 1.04, .82); m.customProgramCacheKey = () => 'chao4'
  m.onBeforeCompile = (s) => {
    antes(s)
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float areia; varying float vAreia;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n vAreia=areia;')
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying float vAreia; float kA=0.; ${AREIA_SECA}\nvoid main() {`)
      .replace('diffuseColor.rgb*=c;', `kA=smoothstep(.32,.62,vAreia+(n-.5)*.5); float mol=smoothstep(.75,.15,vW.y+.12*ns(vW.xz*.5)); c=mix(c,corAreia(vW.xz)/diffuseColor.rgb*mix(vec3(1.),vec3(.50,.47,.46),mol),kA); molhado=max(molhado*(1.-kA),mol*kA*.9); diffuseColor.rgb*=c;`)
      .replace('normal=normalize((viewMatrix*vec4(mix(w1,w2,mist.w),0.)).xyz);', `{ vec3 w3=relevoAreia(vW.xz,wn); normal=normalize((viewMatrix*vec4(mix(mix(w1,w2,mist.w),w3,kA),0.)).xyz); }`)
  }
  return c
}

export async function criarMata4(cena, M) {
  usarPlano({ ...P, LIMITE: 64, ALDEIA: { x: 0, z: 0, r: 1, y: 8 } })
  const gl = new GLTFLoader(), [pl, pd] = await Promise.all([gl.loadAsync('fase1/plantas.glb'), gl.loadAsync('fase1/pedras.glb')])
  const grupo = new T.Group(); cena.add(grupo); const colisores = [], R = sorte(97); const solo4 = chao(M); grupo.add(solo4)
  const inst = (g, m, ms, sombra = true) => { if (!ms.length) return; const x = new T.InstancedMesh(g, m, ms.length); ms.forEach((q, i) => x.setMatrixAt(i, q)); x.castShadow = sombra; x.receiveShadow = true; x.computeBoundingSphere(); grupo.add(x); return x }
  const mt = (x, y, z, s = 1, ry = 0, rx = 0, rz = 0) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), typeof s === 'number' ? V(s, s, s) : s)
  const tinge = (m, r, g, b) => { const n = m.clone(); n.color.setRGB(r, g, b); n.alphaToCoverage = true; return vestir(n, { vento: .13, alto: 9, luzPassa: 1, cartao: true, raso: true }) }
  const verde1 = tinge(M.copa, 1.15, 1.12, .62), ouro = tinge(M.copa, 1.9, 1.15, .32); M.samambaia.alphaToCoverage = true

  // ---- árvores soltas na encosta e pinhal que fecha os lados
  const fol = [folhosa(R, 6.6, 1, 24), folhosa(R, 8, 0, 26), folhosa(R, 5.6, 1, 22)], mf = fol.map(() => [[], []]), postos = []
  P.ARVORES.forEach((a, i) => { const y = P.altura(a.x, a.z); postos.push(a); mf[i % 3][i % 4 === 1 ? 1 : 0].push(mt(a.x, y, a.z, a.t, R() * 6.28)); colisores.push({ x: a.x, z: a.z, r: a.r * .6, y0: y - 1, y1: y + 5 }) })
  fol.forEach((t, i) => { inst(t.tronco, M.tronco, mf[i].flat()); inst(t.copa, verde1, mf[i][0]); inst(t.copa, ouro, mf[i][1]) })
  const tipos = [conifera(R, 17, .34, .16, 92, 3.7), conifera(R, 13, .27, .10, 80, 3.2), conifera(R, 8, .13, .04, 54, 2.2)], ms = tipos.map(() => [])
  for (let i = 0; i < 7000 && postos.length < 300; i++) {
    const x = mistura(-60, 64, R()), z = mistura(-46, 74, R()), fora = max(abs(x) - 29, (z - 62) * 1.1), y = P.altura(x, z)
    if (y < 1.4 || fora < 0 || R() > .25 + fora * .08 || postos.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 9)) continue
    const k = z < -14 ? 2 : R() * 3 | 0, s = mistura(.8, 1.2, R()); postos.push({ x, z }); ms[k].push(mt(x, y, z, V(s, s * mistura(.9, 1.12, R()), s), R() * 6.28, (R() - .5) * .06, (R() - .5) * .06)); if (fora < 7) colisores.push({ x, z, r: [.4, .34, .2][k] * s, y0: y - 1, y1: y + 12 })
  }
  tipos.forEach((t, i) => { inst(t.tronco, M.tronco, ms[i]); inst(t.copa, verde1, ms[i]) })

  // ---- pedras: falésia, muros soltos no prado, rochedo do farol e beira do mar
  const pecas = {}; pd.scene.updateMatrixWorld(true); pd.scene.traverse((o) => { if (o.isMesh) { const g = o.geometry.clone().applyMatrix4(o.matrixWorld), n = o.parent && !o.parent.isScene && o.parent.name && o.parent !== pd.scene ? o.parent.name : o.name; (pecas[n] ??= []).push({ g, m: o.material }) } })
  const mr = Object.fromEntries(Object.keys(pecas).map((k) => [k, []])), rochas = Object.keys(pecas).filter((n) => n.startsWith('rocha')), lajes = Object.keys(pecas).filter((n) => n.startsWith('laje')), caixa = (n) => { const g = pecas[n][0].g; g.boundingBox ?? g.computeBoundingBox(); return g.boundingBox }
  const pedra = (lista, x, z, s, enterra = .3, col = true, yy = null) => { const n = lista[R() * lista.length | 0], b = caixa(n), h = (b.max.y - b.min.y) * s, y = (yy ?? P.altura(x, z)) - h * enterra; mr[n].push(mt(x, y, z, s, R() * 6.28, (R() - .5) * .35, (R() - .5) * .35)); if (col && h * (1 - enterra) > .28) colisores.push({ x, z, r: min(b.max.x - b.min.x, b.max.z - b.min.z) * s * .40, y0: y - 1, y1: y + h * .86 }) }
  for (let i = 0; i < 420; i++) { // a pedra acompanha a encosta íngreme
    const x = mistura(-24, 24, R()), z = mistura(-2, 14, R()), n = P.normal(x, z); if (n.y > .74 || P.distTrilha(x, z) < 1) continue
    pedra(rochas, x + n.x * .1, z + n.z * .1, mistura(.8, 1.75, R()), .42, false)
  }
  for (let i = 0; i < 150; i++) { const x = mistura(-28, 28, R()), z = mistura(-20, 60, R()); if (P.distTrilha(x, z) > 1.8 && longeDe([P.MOINHO], x, z, 3) && longeDe([P.INICIO], x, z, 3) && longeDe([P.MIRANTE], x, z, 3) && P.normal(x, z).y > .8) pedra(R() < .55 ? lajes : rochas, x, z, mistura(.25, 1.0, R() ** 1.7), .34) }
  P.ROCHAS.forEach((o) => { const n = rochas[R() * rochas.length | 0], b = caixa(n), s = 2.15 * o.r / min(b.max.x - b.min.x, b.max.z - b.min.z), sy = (1 + 1.05 * o.r) / (b.max.y - b.min.y); mr[n].push(mt(o.x, P.areal(o.x, o.z) - 1 - b.min.y * sy, o.z, V(s, sy, s), R() * 6.28)) })
  for (let i = 0; i < 90; i++) { const a = R() * 2 * PI, d = mistura(3.6, 7, R()), x = P.FAROL.x + cos(a) * d, z = P.FAROL.z + sin(a) * d; if (hypot(x - P.VIGILIA.x, z - P.VIGILIA.z) < 2.2 || (z > P.FAROL.z + 1 && noAreal(x, z, -.4)) || (abs(x - P.VIGILIA.x) < 1.8 && z > P.FAROL.z)) continue; pedra(rochas, x, z, mistura(.6, 1.5, R()), .4, z > -56) }
  for (let i = 0; i < 70; i++) { const x = mistura(-30, 30, R()), z = mistura(-62, -52, R()); if (longeDe([P.FAROL], x, z, 4)) pedra(R() < .5 ? lajes : rochas, x, z, mistura(.4, 1.5, R()), .4, z > -56) }
  for (let i = 0; i < 60; i++) { const s = R() < .5 ? -1 : 1, x = s * mistura(16, 24, R()), z = mistura(-50, -18, R()); pedra(R() < .6 ? lajes : rochas, x, z, mistura(.4, 1.3, R()), .36) }
  const vistas = new Set()
  for (const n in mr) for (const { g, m } of pecas[n]) if (mr[n].length) { if (!vistas.has(m)) { vistas.add(m); m.roughness = .9; m.metalness = 0; m.metalnessMap = null; if (n.startsWith('rocha')) m.color.set(0xb0a694); vestir(m, { musgo: { cima: .85, ruido: 1.5, norte: .2, de: .62, acima: 1.6 } }) } inst(g, m, mr[n]) }

  // ---- tapete de plantas
  const pt = {}, mv = new Map(); pl.scene.updateMatrixWorld(true); pl.scene.traverse((o) => { if (o.isMesh) { pt[o.name] = o.geometry.clone().applyMatrix4(o.matrixWorld); mv.set(o.name, o.material) } })
  const verde = (nome, o) => { const m = mv.get(nome); m.side = T.DoubleSide; m.roughness = .7; m.metalness = 0; m.alphaTest = m.alphaMode === 'OPAQUE' ? 0 : .4; m.transparent = false; m.depthWrite = true; m.color.set(o.cor ?? 0xffffff); return vestir(m, { luzPassa: .8, foge: true, pe: .30, varia: .8, raso: true, ...o }) }
  const tap = new Tapete(cena), Q = P.ondas
  const solo = (x, z) => {
    if (P.altura(x, z) < .8 || !longeDe([P.MOINHO], x, z, .3)) return 0
    const a = P.areia(x, z); if (a > .6 || noAreal(x, z, -.3) || z < -50) return 0
    return P.suave(.85, 1.8, P.distTrilha(x, z) + Q(x * .5, z * .5) * .5) * P.suave(.55, .1, a) }
  const cache = new Map(), S = (x, z) => { const k = Math.round(x * 3) * 4096 + Math.round(z * 3); let v = cache.get(k); if (v === undefined) cache.set(k, v = solo(x, z)); return v }
  const mancha = (x, z, fr, d, a, b) => P.suave(a, b, Q(x * fr + d, z * fr - d)), duna = (x, z) => { const a = P.areia(x, z); return a > .12 && a < .98 && P.altura(x, z) > .9 && !noAreal(x, z, -.2) ? P.suave(.12, .4, a) * P.suave(1, .8, a) : 0 }
  const g = (...n) => n.map((k) => pt[k]).filter(Boolean), Rs = sorte(19)
  tap.tipo(g('trevo1', 'trevo2', 'trevo3', 'trevoflor'), verde('trevo1', { alto: .06, some: [9, 15], pe: .35 }), 15, 4, (x, z) => S(x, z) * mancha(x, z, .3, 2, -.45, .1), [2.6, 4.6], 1, { inclina: 1 })
  tap.tipo(g('relva1', 'relva2'), verde('relva1', { alto: .17, some: [16, 26], vento: .03, cor: 0xe4eca0 }), 26, .7, (x, z) => S(x, z) * (.35 + .65 * mancha(x, z, .22, 11, -.35, .25)), [1.2, 2.4], 2)
  tap.tipo(g('capim1', 'capim2'), verde('capim1', { alto: .25, some: [19, 30], vento: .06, cor: 0xf4dc90 }), 30, .75, (x, z) => max(S(x, z) * (.25 + .75 * mancha(x, z, .17, 31, -.2, .25)), duna(x, z)), [1.2, 2.3], 3)
  tap.tipo(g('ficaria1', 'ficaria2'), verde('ficaria1', { alto: .16, some: [12, 19], vento: .008 }), 19, .9, (x, z) => S(x, z) * mancha(x, z, .26, 47, -.05, .3), [1.0, 1.8], 4)
  tap.tipo(g('dente1', 'dente2'), verde('dente1', { alto: .16, some: [11, 17] }), 17, .5, (x, z) => S(x, z) * mancha(x, z, .15, 71, -.1, .25), [1, 1.7], 6)
  tap.tipo(g('vinca1', 'vinca2'), verde('vinca1', { alto: .3, some: [16, 25], vento: .015 }), 25, .2, (x, z) => S(x, z) * mancha(x, z, .14, 97, .05, .3), [1.1, 1.8], 9)
  const mErva = vestir(new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, side: T.DoubleSide, color: new T.Color(1.28, 1.08, .74) }), { luzPassa: .95, foge: true, alto: .30, some: [26, 40], vento: .06, pe: .45, varia: .9, cartao: true, raso: true })
  tap.tipo([erva(Rs, 20, .30, .0070), erva(Rs, 16, .40, .0080), erva(Rs, 22, .22, .0062)], mErva, 40, 15, (x, z) => max(S(x, z) * (.45 + .55 * mancha(x, z, .19, 23, -.4, .1)), duna(x, z) * .5), [.9, 1.8], 15)
  const mFlor = vestir(new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, side: T.DoubleSide }), { luzPassa: .75, foge: true, alto: .5, some: [30, 46], vento: .05, raso: true })
  tap.tipo([flor('papoila', Rs), flor('papoila', Rs)], mFlor, 46, .62, (x, z) => S(x, z) * mancha(x, z, .10, 139, -.10, .22), [1.1, 1.9], 14)
  tap.tipo([flor('margarida', Rs), flor('margarida', Rs)], mFlor, 46, .48, (x, z) => S(x, z) * mancha(x, z, .11, 17, -.02, .28), [1.0, 1.7], 12)
  tap.tipo([flor('tremoco', Rs)], mFlor, 46, .30, (x, z) => S(x, z) * mancha(x, z, .09, 127, .02, .3), [1.0, 1.7], 13)
  tap.tipo([samambaia(Rs, 11, .62)], M.samambaia, 40, .30, (x, z) => S(x, z) * P.suave(16, 26, abs(x)) * mancha(x, z, .11, 5, -.2, .2), [.95, 1.7], 11, { sombra: true })

  // ---- a praia que floresce: cada pé cresce conforme `flor` na sua casa da quadrícula
  const A = P.AREAL, l = A.n * A.cel, tex = new T.DataTexture(new Uint8Array(A.n * A.n * 2), A.n, A.n, T.RGFormat); tex.magFilter = tex.minFilter = T.LinearFilter; tex.needsUpdate = true
  const ub = { flores: { value: tex }, tb: { value: 0 } }, praia = new T.Group(); cena.add(praia)
  const camp = () => { // campânula da maré: haste curva com sinos que brilham de noite
    const gs = [], pinta = (q, c0, c1) => { q.deleteAttribute('uv'); if (q.index) q = q.toNonIndexed(); q.computeBoundingBox(); const a = new Float32Array(q.attributes.position.count * 3), c = new T.Color(), A0 = new T.Color(c0), B0 = new T.Color(c1), y0 = q.boundingBox.min.y, d = max(1e-4, q.boundingBox.max.y - y0); for (let i = 0; i < a.length / 3; i++) { c.copy(A0).lerp(B0, (q.attributes.position.getY(i) - y0) / d); a.set([c.r, c.g, c.b], i * 3) } q.setAttribute('color', new T.BufferAttribute(a, 3)); gs.push(q) }
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + R(), h = mistura(.26, .44, R()), c = new T.QuadraticBezierCurve3(V(0, 0, 0), V(cos(a) * .03, h * 1.1, sin(a) * .03), V(cos(a) * .16, h, sin(a) * .16)); pinta(new T.TubeGeometry(c, 7, .0045, 4), 0x24503c, 0x5c9a68)
      for (let j = 0; j < 4; j++) { const p = c.getPoint(.62 + j * .125), s = .6 + .4 * (j / 3), q = new T.LatheGeometry([[.002, .045], [.014, .038], [.018, .02], [.020, .006], [.029, -.006]].map(([x, y]) => new T.Vector2(x * s, y * s)), 7); q.translate(p.x, p.y - .045 * s, p.z); pinta(q, 0x9fe8ff, 0x5a62e0) } }
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28, q = new T.PlaneGeometry(.035, .17, 1, 3); q.translate(0, .085, 0); q.rotateX(.85); q.rotateY(a); pinta(q, 0x1e4a38, 0x4f9a6a) } return mergeGeometries(gs) }
  const leitos = []
  const especies = [[camp(), 2300, [.75, 1.3], 1.0], [flor('margarida', sorte(5)), 1500, [.7, 1.15], .22], [erva(sorte(8), 18, .26, .0075), 5200, [.8, 1.6], 0], [flor('tremoco', sorte(6)), 620, [.6, .95], .35]]
  especies.forEach(([gf, quantas, tam, brilha], qual) => {
    const lista = []; for (let i = 0; i < quantas * 4 && lista.length < quantas; i++) { const x = A.x0 + .4 + R() * (l - .8), z = A.z0 + .4 + R() * (l - .8); if (!longeDe(P.ROCHAS, x, z, -.1) || !longeDe(P.CONCHAS, x, z, .15) || !longeDe([P.NASCENTE], x, z, 0) || P.altura(x, z) > 2.55 && z < -48) continue; lista.push(mt(x, P.areal(x, z) - .02, z, mistura(...tam, R()), R() * 6.28)) }
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: T.DoubleSide }); vestir(m, { luzPassa: .7, foge: true, alto: .45, vento: .03, raso: true }); const antes = m.onBeforeCompile; m.customProgramCacheKey = () => 'praia' + qual
    m.onBeforeCompile = (s) => { antes(s); Object.assign(s.uniforms, ub)
      s.vertexShader = s.vertexShader.replace('void main() {', 'uniform sampler2D flores; varying float vFl;\nvoid main() {').replace('#include <begin_vertex>', `#include <begin_vertex>\n { vec2 b=(modelMatrix*instanceMatrix)[3].xz; vec4 q=texture2D(flores,(b-vec2(${f(A.x0)},${f(A.z0)}))/${f(l)}); float r=fract(sin(dot(b,vec2(12.9,78.2)))*437.5), k=smoothstep(.10+.68*r,.26+.70*r,q.r)*smoothstep(.40,.16,q.g); vFl=k; transformed*=k*(1.+.4*sin(k*3.1416)); }`)
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float tb; varying float vFl;\nvoid main() {').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb*vColor.rgb*${f(brilha * 1.5)}*(.75+.25*sin(tb*1.6+vMp.x*2.+vMp.z*1.3))*(.35+.65*smoothstep(1.,.6,vFl)+.4)*step(.12,vColor.b-vColor.g*.55);`) }
    const x = new T.InstancedMesh(gf, m, lista.length); lista.forEach((q, i) => x.setMatrixAt(i, q)); x.receiveShadow = true; x.computeBoundingSphere(); x.count = 0; praia.add(x)
    leitos.push({ x, lista, casa: lista.map((q) => Math.floor((q.elements[12] - A.x0) / A.cel) + A.n * Math.floor((q.elements[14] - A.z0) / A.cel)) })
  })
  // só se desenham os pés que já têm água por perto
  const semear = (fl) => { for (const { x, lista, casa } of leitos) { let k = 0; for (let i = 0; i < lista.length; i++) if (fl[casa[i]] > .1) x.setMatrixAt(k++, lista[i]); x.count = k; x.visible = k > 0; x.instanceMatrix.needsUpdate = true } }
  // a floração alastra uns metros para lá da margem, cada vez mais rala
  const campo = new Float32Array(A.n * A.n), alastra = (fl) => { const n = A.n, q = .085; campo.set(fl); for (let j = 0; j < n; j++) { const b = j * n; for (let i = 1; i < n; i++) campo[b + i] = max(campo[b + i], campo[b + i - 1] - q); for (let i = n - 2; i >= 0; i--) campo[b + i] = max(campo[b + i], campo[b + i + 1] - q) } for (let i = 0; i < n; i++) { for (let j = 1; j < n; j++) campo[i + n * j] = max(campo[i + n * j], campo[i + n * j - n] - q); for (let j = n - 2; j >= 0; j--) campo[i + n * j] = max(campo[i + n * j], campo[i + n * j + n] - q) } return campo }
  let vista = -1, dono = null

  // ---- pólen de dia, pirilampos de noite
  const N = 620, pp = new Float32Array(N * 3); for (let i = 0; i < N; i++) pp.set([R() * 26, R() * 8, R() * 26], i * 3)
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pp, 3)); const up = { t: { value: 0 }, alt: { value: 900 }, noite: { value: 0 } }
  const po = new T.Points(pg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: up, vertexShader: 'uniform float t,alt,noite; varying float a; varying vec3 c; void main(){ float r=fract(position.y*7.31); vec3 p=position+vec3(sin(t*.23+position.y*3.)*.6+t*.35*(1.-noite),sin(t*.31+position.x)*.35,cos(t*.19+position.z)*.5); vec3 k=cameraPosition-vec3(13.,3.2,13.); p=k+mod(p-k,vec3(26.,8.,26.)); vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; float some=mix(1.,step(.72,r),noite); a=some*smoothstep(13.,7.,-v.z)*smoothstep(.6,1.8,-v.z)*(.5+.5*sin(t*(1.3+noite)+position.x*9.))*mix(.5,1.5,noite); c=mix(vec3(1.3,.95,.5),vec3(.75,1.3,.45),noite); gl_PointSize=alt*.0085*(.5+r)/max(-v.z,.5)*mix(2.2,3.4,noite); }', fragmentShader: 'varying float a; varying vec3 c; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(c*a*(smoothstep(.5,.05,d)*.6+smoothstep(.16,.0,d)),1.); }' })); po.frustumCulled = false; cena.add(po)

  const prontas = {}; for (const n of ['lanterna', 'cesto', 'cestoAlto', 'barril', 'vaso', 'tronco', 'toco']) if (pecas[n]) { const o = new T.Group(), k = { cesto: 2.1, cestoAlto: 2.1, vaso: 1.7 }[n] ?? 1; for (const { g: q0, m } of pecas[n === 'cesto' ? 'cestoAlto' : n]) { const x = new T.Mesh(k === 1 ? q0 : q0.clone().scale(k, k * (n === 'cestoAlto' ? 1.35 : 1), k), m); x.castShadow = x.receiveShadow = true; o.add(x) } prontas[n] = o }
  return { grupo, colisores, pecas: prontas, praia, atualizar(t, camera, alt, noite, dentro, jogo) {
    grupo.visible = praia.visible = po.visible = !dentro; for (const x of tap.tipos) x.im.visible = !dentro; if (dentro) return
    tap.atualizar(camera); up.t.value = ub.tb.value = t; up.alt.value = alt; up.noite.value = P.suave(.4, .7, noite)
    const c = jogo?.canais; if (c && (c.versao !== vista || c !== dono)) { vista = c.versao; dono = c; const fl = alastra(c.flor); semear(fl); const d = tex.image.data; let soma = 0; for (let i = 0; i < fl.length; i++) { d[i * 2] = min(1, fl[i]) * 255; d[i * 2 + 1] = min(1, c.cava[i]) * 255; soma += d[i * 2] } praia.visible = soma > 0; tex.needsUpdate = true }
  } }
}
