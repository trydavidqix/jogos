// A mata da fase 1: árvores gigantes, floresta à volta, arvoredo, pedras com musgo, parede de raízes
// e o tapete de plantas, que só existe perto da câmera e à frente dela.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import * as PLANO from './plano.js'
import { vestir } from './materiais.js'

// As outras fases usam estas peças com o mapa delas.
let P = PLANO
export const usarPlano = (plano) => { P = plano; normais.clear() }

const { PI, sin, cos, min, max, hypot, abs, atan2, exp, sqrt } = Math
export const sorte = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const V = (x, y, z) => new T.Vector3(x, y, z)

export function geo(pos, nor, uv, idx) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); if (nor) g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); if (!nor) g.computeVertexNormals(); return g }

/** Tubo por pontos, com raio por ponto. UV em metros. */
export function tubo(pts, raios, lados = 7, rugas = 0, R = Math.random) {
  const pos = [], uv = [], idx = [], c = new T.CatmullRomCurve3(pts), n = (pts.length - 1) * 4, fr = c.computeFrenetFrames(n, false), p = V(), fase = R() * 6; let s = 0, ant = null
  for (let i = 0; i <= n; i++) {
    const t = i / n, k = t * (raios.length - 1), a = Math.floor(min(k, raios.length - 1.001)), r = raios[a] + (raios[a + 1] - raios[a]) * (k - a); c.getPoint(t, p); if (ant) s += p.distanceTo(ant); ant = p.clone()
    for (let j = 0; j <= lados; j++) { const g = j / lados * 2 * PI, q = r * (1 + rugas * sin(g * 3 + fase + t * 5)); pos.push(p.x + (fr.normals[i].x * cos(g) + fr.binormals[i].x * sin(g)) * q, p.y + (fr.normals[i].y * cos(g) + fr.binormals[i].y * sin(g)) * q, p.z + (fr.normals[i].z * cos(g) + fr.binormals[i].z * sin(g)) * q); uv.push(g / 2 / PI * max(1, Math.round(raios[0] * 6.28)), s) }
  }
  const w = lados + 1; for (let i = 0; i < n; i++) for (let j = 0; j < lados; j++) { const a = i * w + j; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w) }
  return geo(pos, null, uv, idx)
}

/** Cartões de folhagem: ramo dobrado que nasce em `o` e cresce na direção `d`. A normal aponta para fora da copa. */
export class Copa {
  constructor() { this.p = []; this.n = []; this.u = []; this.i = [] }
  ramo(o, d, tam, cel, centro, R, cai = .25, gira = 0) {
    const a = V(0, 1, 0).cross(d); if (a.lengthSq() < .01) a.set(1, 0, 0); a.normalize().applyAxisAngle(d, gira); const b = this.p.length / 3, larg = tam * .5, q = V(), nn = V()
    for (let k = 0; k <= 2; k++) for (let j = 0; j <= 2; j++) {
      const t = k / 2, s = j - 1; q.copy(o).addScaledVector(d, t * tam).addScaledVector(a, s * larg); q.y -= (t * t * cai + abs(s) * .10) * tam
      this.p.push(q.x, q.y, q.z); nn.copy(q).sub(centro).normalize().addScaledVector(V(0, 1, 0), .55).normalize(); this.n.push(nn.x, nn.y, nn.z); this.u.push((cel + .01 + j / 2 * .98) / 3, .01 + t * .98)
    }
    for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) { const e = b + k * 3 + j; this.i.push(e, e + 1, e + 3, e + 1, e + 4, e + 3) }
  }
  geometria() { return geo(this.p, this.n, this.u, this.i) }
}

/** Tronco de árvore gigante: sulcos fundos e raízes que se abrem no chão. Coordenadas do mundo. */
export function gigante({ x, z, r }, alt, R) {
  const lados = 56, an = 44, pos = [], uv = [], idx = [], f = [R() * 6, R() * 6, R() * 6], inc = [R() * .05 - .025, R() * .05 - .025], y0 = P.altura(x, z), nr = 5 + (R() * 3 | 0)
  for (let i = 0; i <= an; i++) {
    const t = i / an, h = alt * t ** 1.9
    for (let j = 0; j <= lados; j++) {
      const a = j / lados * 2 * PI, raiz = max(0, cos(a * nr + f[0] + .5 * sin(a * 2 + f[1]))) ** 1.6
      const sulco = .055 * sin(a * 17 + f[1] + sin(h * .35) * .8) + .035 * sin(a * 31 + h * .3) + .05 * P.ruido(a * 3 + f[2], h * .5)
      let q = r * .86 * (1 - .80 * t ** 1.3) * (1 + sulco) + r * raiz * (.62 * exp(-h / (.55 * r)) + .20 * exp(-h / (1.9 * r))) + r * .10 * exp(-h / (.8 * r))
      const px = x + cos(a) * q + inc[0] * h * h * .05, pz = z + sin(a) * q + inc[1] * h * h * .05; const base = P.altura(px, pz) - .35
      pos.push(px, i ? mistura(base, y0, min(1, h / 1.6)) + h : base, pz); uv.push(j / lados * Math.round(r * 6.28), h)
    }
  }
  const w = lados + 1; for (let i = 0; i < an; i++) for (let j = 0; j < lados; j++) { const a = i * w + j; idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1) }
  return geo(pos, null, uv, idx)
}
const mistura = (a, b, t) => a + (b - a) * t

/** Conífera alta: { tronco, copa } em coordenadas locais. */
export function conifera(R, alt, r0, desde, n, tam) {
  const inc = V(R() * .6 - .3, 0, R() * .6 - .3), t = tubo([V(0, -.5, 0), V(0, alt * .12, 0), V(inc.x * .4, alt * .45, inc.z * .4), V(inc.x, alt, inc.z)], [r0 * 1.7, r0, r0 * .7, r0 * .12], 9, .07, R), c = new Copa(), o = V(), d = V()
  for (let i = 0; i < n; i++) { const k = (i + R()) / n, h = alt * (desde + (1 - desde) * k ** .9), a = i * 2.399 + R(), e = tam * (1.05 - k * .8) * mistura(.7, 1.2, R()); o.set(inc.x * k, h, inc.z * k); d.set(cos(a), -.12 + k * .75 - R() * .25, sin(a)).normalize(); c.ramo(o, d, e, 2, V(0, h - e * .8, 0), R, .28, (R() - .5) * .9) }
  return { tronco: t, copa: c.geometria() }
}
/** Árvore de folha larga, tronco inclinado e camadas de folhas claras. */
export function folhosa(R, alt, cel, folhas = 10) {
  const gal = [], c = new Copa(), a0 = R() * 6, topo = V(cos(a0) * alt * .28, alt * .62, sin(a0) * alt * .28), centro = V(topo.x * .9, alt * .62, topo.z * .9)
  gal.push(tubo([V(0, -.4, 0), V(topo.x * .1 + R() * .2, alt * .2, topo.z * .1), V(topo.x * .5 - R() * .3, alt * .42, topo.z * .55), topo], [alt * .036, alt * .024, alt * .018, alt * .010], 8, .10, R))
  for (let i = 0; i < 8; i++) {
    const k = .42 + .58 * (i / 7), b = V(topo.x * k * k, alt * .62 * k, topo.z * k * k), a = a0 + i * 2.4 + R(), l = alt * mistura(.24, .42, R()), m = V(b.x + cos(a) * l * .5, b.y + l * .32, b.z + sin(a) * l * .5), e = V(b.x + cos(a) * l, b.y + l * mistura(.3, .62, R()), b.z + sin(a) * l)
    gal.push(tubo([b, m, e], [alt * .011, alt * .007, alt * .002], 5, 0, R))
    for (let j = 0; j < folhas; j++) { const u = mistura(folhas > 10 ? .12 : .35, 1, (j + R()) / folhas), o = b.clone().lerp(m, min(1, u * 2)).lerp(e, max(0, u * 2 - 1)), g = a + (R() - .5) * 3.4; c.ramo(o, V(cos(g), mistura(-.12, .35, R()), sin(g)).normalize(), alt * mistura(.17, .28, R()), cel, centro, R, .22, (R() - .5) * .6) }
  }
  return { tronco: mergeGeometries(gal), copa: c.geometria() }
}

export function samambaia(R, n, comp) { // folhas em roseta, arqueadas
  const pos = [], nor = [], uv = [], idx = []
  for (let i = 0; i < n; i++) {
    const a = i / n * 2 * PI + R() * .5, l = comp * mistura(.72, 1.1, R()), sobe = mistura(.75, 1.25, R()), b = pos.length / 3, w = l * .20, S = 6; let x = 0, y = 0
    for (let k = 0; k <= S; k++) { const t = k / S, g = sobe * (1 - t * 1.75); if (k) { x += cos(g) * l / S; y += sin(g) * l / S } for (const s of [-1, 0, 1]) { pos.push(cos(a) * x - sin(a) * s * w, y - (s ? .22 * w : 0) + .02, sin(a) * x + cos(a) * s * w); const nx = -sin(g) * .6; nor.push(cos(a) * nx * -.4, 1, sin(a) * nx * -.4); uv.push(s * .5 + .5, .005 + t * .99) } }
    for (let k = 0; k < S; k++) for (let j = 0; j < 2; j++) { const e = b + k * 3 + j; idx.push(e, e + 1, e + 3, e + 1, e + 4, e + 3) }
  }
  return geo(pos, nor, uv, idx)
}
/** Tufo de erva leve: folhas finas curvas, para tapar o chão com poucos triângulos. */
export function erva(R, n, alt, larg) {
  const pos = [], nor = [], cor = [], idx = [], A = new T.Color(0x2c4416), B = new T.Color(0x86a83e), c = new T.Color()
  for (let i = 0; i < n; i++) {
    const a = R() * 2 * PI, r = sqrt(R()) * .13, x0 = cos(a) * r, z0 = sin(a) * r, g = a + (R() - .5) * 1.8, h = alt * mistura(.55, 1.1, R()), cai = mistura(.25, .95, R()) * h, w = larg * mistura(.7, 1.2, R()), b = pos.length / 3, tom = mistura(.8, 1.15, R())
    for (let k = 0; k <= 2; k++) { const t = k / 2, q = w * (1 - t * t * .75), x = x0 + cos(g) * cai * t * t, z = z0 + sin(g) * cai * t * t, y = h * t * (1 - .22 * t); for (const s of k < 2 ? [-1, 1] : [0]) { pos.push(x - sin(g) * s * q, y, z + cos(g) * s * q); nor.push(cos(g) * .25, 1, sin(g) * .25); c.copy(A).lerp(B, t).multiplyScalar(tom); cor.push(c.r, c.g, c.b) } }
    idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4)
  }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); o.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); o.setIndex(idx); return o
}
/** Flores nossas em cor por vértice: margarida, tremoço roxo e papoila. */
export function flor(tipo, R) {
  const gs = [], pinta = (g, c, c2 = c) => { g.deleteAttribute('uv'); if (g.index) g = g.toNonIndexed(); const n = g.attributes.position.count, a = new Float32Array(n * 3), A = new T.Color(c), B = new T.Color(c2); g.computeBoundingBox(); const y0 = g.boundingBox.min.y, dy = max(1e-4, g.boundingBox.max.y - y0); for (let i = 0; i < n; i++) { const q = A.clone().lerp(B, (g.attributes.position.getY(i) - y0) / dy); a.set([q.r, q.g, q.b], i * 3) } g.setAttribute('color', new T.BufferAttribute(a, 3)); gs.push(g) }
  const haste = (x, h, z, c = 0x5d7a2c) => { const t = tubo([V(0, 0, 0), V(x * .3, h * .5, z * .3), V(x, h, z)], [.005, .004, .003], 4, 0, R); pinta(t, 0x3a5220, c) }
  if (tipo === 'tremoco') for (let k = 0; k < 3; k++) { const x = (R() - .5) * .16, z = (R() - .5) * .16, h = mistura(.42, .62, R()); haste(x, h, z); for (let i = 0; i < 34; i++) { const t = i / 34, a = i * 2.4, r = .030 * (1 - t * .75), o = new T.OctahedronGeometry(.0165 * (1.1 - t * .6), 0); o.scale(1, .75, 1); o.translate(x + cos(a) * r, h * (.48 + .54 * t), z + sin(a) * r); pinta(o, t < .7 ? 0x6a3fb0 : 0x9a6fd0, 0xb48ae0) }
    for (let f = 0; f < 5; f++) { const a = f / 5 * 2 * PI + k, g = new T.ConeGeometry(.018, .13, 3, 1); g.scale(1, 1, .25); g.rotateZ(-1.25); g.translate(.06, 0, 0); g.rotateY(a); g.translate(x * .2, h * .25, z * .2); pinta(g, 0x4c7030) } }
  else for (let k = 0; k < (tipo === 'margarida' ? 5 : 2); k++) {
    const x = (R() - .5) * .22, z = (R() - .5) * .22, h = mistura(.24, .46, R()), np = tipo === 'margarida' ? 13 : 5, l = tipo === 'margarida' ? .034 : .030; haste(x, h, z)
    const inc = new T.Matrix4().makeRotationFromEuler(new T.Euler((R() - .5) * .9, 0, (R() - .5) * .9)).setPosition(x, h, z)
    for (let i = 0; i < np; i++) { const g = new T.PlaneGeometry(tipo === 'margarida' ? .013 : .040, l, 1, 2); g.rotateX(-PI / 2 + (tipo === 'margarida' ? .15 : .7)); g.translate(0, .004, -l * .62); g.rotateY(i / np * 2 * PI); g.applyMatrix4(inc); pinta(g, tipo === 'margarida' ? 0xf4f0e2 : 0xd8301c, tipo === 'margarida' ? 0xffffff : 0xf0512c) }
    const m = new T.IcosahedronGeometry(tipo === 'margarida' ? .0115 : .008, 1); m.scale(1, .6, 1); m.translate(0, .006, 0); m.applyMatrix4(inc); pinta(m, tipo === 'margarida' ? 0xe0a020 : 0x201810)
  }
  const g = mergeGeometries(gs); return g
}

const normais = new Map(), normal = (x, z) => { const k = Math.round(x) * 4096 + Math.round(z); let n = normais.get(k); if (!n) normais.set(k, n = P.normal(Math.round(x), Math.round(z))); return n }
/** Tapete de plantas. Cada tipo é uma só chamada: a lista é refeita quando a câmera anda ou vira. */
export class Tapete {
  constructor(cena) { this.tipos = []; this.cena = cena; this.ult = null; this.LADO = 4 }
  tipo(geos, mat, raio, porM2, aceita, tam, seed, { inclina = .5, sombra = false } = {}) {
    // vários desenhos do mesmo material dividem os lugares
    geos.forEach((g, qual) => {
      const R = sorte(seed * 97 + qual * 13), cel = new Map(), m = new T.Matrix4(), q = new T.Quaternion(), q2 = new T.Quaternion(), up = V(0, 1, 0), n = V(), s = V(), p = V()
      const X = P.LIMITE + 4, total = Math.round((2 * X) ** 2 * porM2 / geos.length); let maior = 0
      for (let i = 0; i < total; i++) {
        const x = (R() * 2 - 1) * X, z = (R() * 2 - 1) * X - 4, a = aceita(x, z), sr = R(), g1 = R() * 2 * PI, t1 = R(); if (sr > a) continue
        const nn = normal(x, z); if (nn.y < .66) continue; const y = P.altura(x, z)
        n.set(nn.x * inclina, 1, nn.z * inclina).normalize(); q.setFromUnitVectors(up, n); q2.setFromAxisAngle(up, g1); q.multiply(q2); s.setScalar(mistura(tam[0], tam[1], t1 * t1) * mistura(.75, 1.1, a)); m.compose(p.set(x, y - .015, z), q, s)
        const k = Math.floor(x / this.LADO) + ',' + Math.floor(z / this.LADO); let c = cel.get(k); if (!c) cel.set(k, c = { x: (Math.floor(x / this.LADO) + .5) * this.LADO, z: (Math.floor(z / this.LADO) + .5) * this.LADO, y, a: [] }); c.a.push(...m.elements)
      }
      const cs = [...cel.values()]; cs.forEach((c) => { c.a = new Float32Array(c.a) }); maior = Math.ceil(cs.reduce((t, c) => t + c.a.length / 16, 0) / cs.length * PI * (raio + 4) ** 2 / 16 * .75) + 60
      const im = new T.InstancedMesh(g, mat, maior); im.frustumCulled = false; im.receiveShadow = true; im.castShadow = sombra; im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.count = 0; this.cena.add(im); this.tipos.push({ im, cs, raio, maior })
    })
  }
  atualizar(cam, forcar) {
    const d = cam.getWorldDirection(this.d ??= V()), p = cam.position, u = this.ult
    if (!forcar && u && (u.p.x - p.x) ** 2 + (u.p.z - p.z) ** 2 < 1 && u.d.dot(d) > .985 && abs(u.p.y - p.y) < 1.5) return
    this.ult = { p: p.clone(), d: d.clone() }
    const dx = d.x, dz = d.z, m = hypot(dx, dz) || 1, meio = atan2(Math.tan(cam.fov * PI / 360) * cam.aspect, 1) + .24, cf = cos(min(meio, 1.5)), baixo = d.y < -.75
    for (const t of this.tipos) {
      let n = 0; const a = t.im.instanceMatrix.array, r2 = (t.raio + 3) ** 2, h2 = (p.y - P.ALDEIA.y) ** 2 * .3
      for (const c of t.cs) { const x = c.x - p.x, z = c.z - p.z, q = x * x + z * z; if (q + h2 > r2) continue; if (q > 60 && !baixo && (x * dx + z * dz) / m < sqrt(q) * cf - 3) continue; const k = c.a.length / 16; if (n + k > t.maior) break; a.set(c.a, n * 16); n += k }
      t.im.count = n; t.im.instanceMatrix.clearUpdateRanges(); t.im.instanceMatrix.addUpdateRange(0, n * 16); t.im.instanceMatrix.needsUpdate = true
    }
  }
}

export async function criarMata(cena, M, renderer) {
  const gl = new GLTFLoader(), [pl, pd] = await Promise.all([gl.loadAsync('fase1/plantas.glb'), gl.loadAsync('fase1/pedras.glb')])
  const grupo = new T.Group(); cena.add(grupo); const colisores = [], R = sorte(41)
  const junta = (g, m, o = {}) => { const x = new T.Mesh(g, m); x.castShadow = o.sombra ?? true; x.receiveShadow = true; grupo.add(x); return x }
  const inst = (g, m, ms, o = {}) => { if (!ms.length) return; const x = new T.InstancedMesh(g, m, ms.length); ms.forEach((q, i) => x.setMatrixAt(i, q)); x.castShadow = o.sombra ?? true; x.receiveShadow = true; x.computeBoundingSphere(); grupo.add(x); return x }
  const mt = (x, y, z, s = 1, ry = 0, rx = 0, rz = 0) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), typeof s === 'number' ? V(s, s, s) : s)

  // ---- gigantes
  const troncos = [], copaG = new Copa(), heraG = new Copa()
  for (const g of P.GIGANTES) {
    const alt = 24 + g.r * 6, y = P.altura(g.x, g.z); troncos.push(gigante(g, alt, R)); const centro = V(g.x, y + alt * .62, g.z)
    for (let i = 0; i < 46; i++) { const k = (i + R()) / 46, h = mistura(y + 8.5, y + alt, k ** .85), a = i * 2.399 + R(), e = mistura(4.6, 1.8, k) * mistura(.75, 1.2, R()), r = g.r * .8 * (1 - .80 * k ** 1.5); copaG.ramo(V(g.x + cos(a) * r, h, g.z + sin(a) * r), V(cos(a), mistura(.12, .6, k) - R() * .3, sin(a)).normalize(), e, 2, centro, R, .34, (R() - .5) * .9) }
    for (let i = 0; i < 4; i++) { const a = R() * 2 * PI, h = y + mistura(5, 10, R()), r = g.r * .78, o = V(g.x + cos(a) * r, h, g.z + sin(a) * r), e = V(o.x + cos(a) * 3.6, h + 2.0, o.z + sin(a) * 3.6); troncos.push(tubo([o, o.clone().lerp(e, .5).add(V(0, .5, 0)), e], [g.r * .13, g.r * .08, .02], 6, .08, R)) }
    // hera agarrada ao tronco
    for (let i = 0; i < 5; i++) { const a = R() * 2 * PI, h = mistura(4, 8, R()), l = mistura(3, 5, R()), b = heraG.p.length / 3; for (let k = 0; k <= 5; k++) for (const s of [-1, 1]) { const yy = h - l * k / 5, q = g.r * (.95 + .35 * exp(-yy / g.r)) + .10, aa = a + s * .32 / g.r; heraG.p.push(g.x + cos(aa) * q, y + yy, g.z + sin(aa) * q); heraG.n.push(cos(aa), .3, sin(aa)); heraG.u.push(s * .5 + .5, 1 - k / 5) } for (let k = 0; k < 5; k++) { const e = b + k * 2; heraG.i.push(e, e + 1, e + 2, e + 1, e + 3, e + 2) } }
  }
  junta(mergeGeometries(troncos), M.cedro); junta(copaG.geometria(), M.copa); junta(heraG.geometria(), M.hera, { sombra: false })

  // ---- floresta: conífera em volta e dentro, longe do caminho
  const tipos = [conifera(R, 23, .42, .30, 74, 3.5), conifera(R, 18, .32, .20, 66, 2.9), conifera(R, 27, .52, .38, 78, 3.8), conifera(R, 9, .13, .05, 44, 1.9)], fol = [folhosa(R, 6.4, 1), folhosa(R, 7.6, 0), folhosa(R, 5.2, 1)], ms = tipos.map(() => []), mf = fol.map(() => []), postos = []
  const livre = (x, z, folga) => P.perto(P.TRILHA, x, z).d > folga && (z < P.PLANALTO.z - 1 ? abs(x - P.CASCATA.x) > 4.5 : P.perto(P.RIACHO, x, z).d > folga + 1.6) && hypot(x - P.ALDEIA.x, z - P.ALDEIA.z) > P.ALDEIA.r + 3.5 && hypot(x - P.JARDIM.x, z - P.JARDIM.z) > P.JARDIM.r && !P.GIGANTES.some((g) => hypot(g.x - x, g.z - z) < g.r + 2.4) && !P.CABANAS.some((c) => hypot(c.x - x, c.z - z) < c.r + 2.5) && !P.VENTO.some((v) => hypot(v.x - x, v.z - z) < v.r + 1.5) && !(abs(z - P.PLANALTO.z) < 2.2) && hypot(x - P.MIRANTE.x, z - P.MIRANTE.z) > 5 && !(x < -8 && x > -26 && z > -48 && z < -34)
  const rota = [[P.MIRANTE.x, P.MIRANTE.z], ...P.ARGOLAS.map((a) => [a.x, a.z]), [P.PALCO.x, P.PALCO.z]], voo = (x, z) => P.perto(rota, x, z).d
  const cabe = (x, z, d) => !postos.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < d * d)
  for (let i = 0; i < 9000 && postos.length < 640; i++) {
    const x = mistura(-46, 66, R()), z = mistura(-80, 76, R()), fora = max(abs(z) - P.LIMITE, x - P.LIMITE + 14), y = P.altura(x, z); if (y < 1.1) continue
    if (x < -26 && R() < .72) continue; if (z < 40 && z > -50 && voo(x, z) < 6.5) continue
    if (fora < -7 && (R() > .10 || !livre(x, z, 3.2))) continue; if (fora < 2 && !livre(x, z, 2.4)) continue; if (!cabe(x, z, fora > 0 ? 2.7 : 3.6)) continue
    const k = R() < .16 ? 3 : R() * 3 | 0, s = mistura(.8, 1.22, R()); postos.push({ x, z }); ms[k].push(mt(x, y, z, V(s, s * mistura(.92, 1.12, R()), s), R() * 6.28, (R() - .5) * .05, (R() - .5) * .05)); if (fora < 6) colisores.push({ x, z, r: [.5, .4, .6, .22][k] * s, y0: y - 1, y1: y + 14 })
  }
  tipos.forEach((t, i) => { inst(t.tronco, M.tronco, ms[i]); inst(t.copa, M.copa, ms[i]) })
  const arv = [[-9.5, 14.5], [7.5, 11], [3.2, 16.5], [-13.5, 1.5], [1.8, -5.5], [-3.5, -22.5], [-14.5, -19], [6.8, -28], [14.5, -41.5], [4.8, -42.5], [-27, -50], [-12, -61], [19, 27.5], [-19.5, 25], [-19, 46], [18.5, 50], [5.5, 54.5], [-6.5, 53], [-25, 12], [-22, -2], [17, 13], [20, -14], [-12, 50.5], [10.5, 14.5]]
  arv.filter(([x, z]) => voo(x, z) > 3.2).forEach(([x, z], i) => { const y = P.altura(x, z), s = mistura(.85, 1.2, R()); mf[i % 3].push(mt(x, y, z, s, R() * 6.28)); colisores.push({ x, z, r: .24 * s, y0: y - 1, y1: y + 5 }) })
  fol.forEach((t, i) => { inst(t.tronco, M.tronco, mf[i]); inst(t.copa, M.copa, mf[i]) })

  // ---- pedras
  const pecas = {}; pd.scene.updateMatrixWorld(true); pd.scene.traverse((o) => { if (o.isMesh) { const g = o.geometry.clone().applyMatrix4(o.matrixWorld), n = o.parent && !o.parent.isScene && o.parent.name && o.parent !== pd.scene ? o.parent.name : o.name; (pecas[n] ??= []).push({ g, m: o.material }) } })
  const mr = Object.fromEntries(Object.keys(pecas).map((k) => [k, []])), rochas = Object.keys(pecas).filter((n) => n.startsWith('rocha')), lajes = Object.keys(pecas).filter((n) => n.startsWith('laje'))
  const pedra = (lista, x, z, s, enterra = .3, col = true, yy = null) => { const n = lista[R() * lista.length | 0], g = pecas[n][0].g; g.boundingBox ?? g.computeBoundingBox(); const b = g.boundingBox, h = (b.max.y - b.min.y) * s, y = (yy ?? P.altura(x, z)) - h * enterra; mr[n].push(mt(x, y, z, s, R() * 6.28, (R() - .5) * .35, (R() - .5) * .35)); if (col && h * (1 - enterra) > .28) colisores.push({ x, z, r: min(b.max.x - b.min.x, b.max.z - b.min.z) * s * .40, y0: y - 1, y1: y + h * .86 }) }
  for (let k = 0; k < 2; k++) for (let t = .02; t < .86; t += .0085 * mistura(.8, 1.35, R())) { // margens do riacho
    const n = P.RIACHO.length - 1, i = min(n - 1, t * n | 0), u = t * n - i, [ax, az] = P.RIACHO[i], [bx, bz] = P.RIACHO[i + 1], l = hypot(bx - ax, bz - az), lado = k ? 1 : -1, d = P.larguraRiacho(t) + mistura(-.75, .30, R()), x = ax + (bx - ax) * u - (bz - az) / l * lado * d, z = az + (bz - az) * u + (bx - ax) / l * lado * d
    if (P.perto(P.TRILHA, x, z).d < 1.9 || z < P.PLANALTO.z + 1.5) continue
    pedra(R() < .7 ? lajes : rochas, x, z, mistura(.45, 1.15, R()), mistura(.30, .5, R())); if (R() < .6) pedra(lajes, x + R() - .5, z + R() - .5, mistura(.2, .42, R()), .4, false)
  }
  for (let x = -40; x < 48; x += mistura(1.3, 2.1, R())) { // encosta do planalto
    if (abs(x - P.RAIZES.x) < P.RAIZES.largura * .5 + 1.3 || abs(x - P.CASCATA.x) < P.CASCATA.largura * .5 + .5) continue
    for (let c = 0; c < 3; c++) { const z = P.PLANALTO.z + P.ruido(x * .16, 3) * 1.1 + mistura(.5, 1.5, R()) - c * .55; pedra(rochas, x + R() - .5, z, mistura(.9, 1.55, R()), .25, false, 2.0 + c * 1.75 + R() * .5) }
  }
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) pedra(rochas, P.CASCATA.x + s * (P.CASCATA.largura * .5 + .7 + R() * .7), P.CASCATA.z + mistura(-1, 2.4, R()), mistura(.8, 1.5, R()), .2, false, 1.6 + i * .72)
  for (let i = 0; i < 120; i++) { const x = mistura(-32, 44, R()), z = mistura(-60, 60, R()); if (livre(x, z, 1.9) && P.altura(x, z) > .7) pedra(R() < .5 ? lajes : rochas, x, z, mistura(.35, 1.25, R() ** 1.5), .32) }
  P.PEDRAS.forEach((p) => { const n = 'laje8' in pecas ? 'laje8' : lajes[0], g = pecas[n][0].g; g.computeBoundingBox(); const b = g.boundingBox, s = p.r * 2.1 / (b.max.x - b.min.x), h = b.max.y - b.min.y; mr[n].push(mt(p.x, p.y - h * s * 1.25, p.z, V(s, s * 1.32, s * 1.2), p.x * 9)) })
  for (const [x, z, a, s] of [[-12.6, -15.5, .5, 1.15], [3.2, -25.2, 2.2, 1], [-1.5, 10.8, 1.1, .8], [14, -23, .2, 1.2], [-7.5, -49.8, 2.6, 1]]) { const y = P.altura(x, z); mr.tronco?.push(mt(x, y - .22 * s, z, s, a)); for (const k of [-1.2, 0, 1.2]) colisores.push({ x: x + cos(a) * k * s, z: z - sin(a) * k * s, r: .42 * s, y0: y - 1, y1: y + .62 * s }) }
  for (const [x, z, s] of [[-8.6, 9.9, .8], [8.8, -31, .9], [2.6, -15.8, .7], [-26, -53, .9], [3.4, 50, .7]]) mr.toco?.push(mt(x, P.altura(x, z) - .1, z, s, x))
  const vistas = new Set()
  for (const n in mr) for (const { g, m } of pecas[n]) if (mr[n].length) { if (!vistas.has(m)) { vistas.add(m); m.roughness = .88; m.metalness = 0; m.metalnessMap = null; if (n.startsWith('rocha')) m.color.set(0x9a948a); vestir(m, { musgo: n.startsWith('tro') || n.startsWith('toco') ? { cima: .9, ruido: 1.3, norte: .2, de: .5 } : { cima: 1.05, ruido: 1.5, norte: .25, de: .50 } }) } inst(g, m, mr[n]) }

  // ---- parede de raízes, onde se escala
  const rz = [], W = P.RAIZES
  for (let i = 0; i < 26; i++) { const x = W.x + (i / 25 - .5) * (W.largura + 1.6) + (R() - .5) * .3, r = mistura(.06, .19, R() ** 1.6), pts = []; for (let k = 0; k <= 7; k++) { const t = k / 7, y = k === 7 ? W.topo - .55 : mistura(W.base - .5, W.topo + .30, t), z = P.PLANALTO.z + mistura(1.25, .1, P.suave(0, 1, t)) - (k === 7 ? 1.5 : 0) + (R() - .5) * .28; pts.push(V(x + sin(t * 4 + i) * .34 * (1 - t * .4) + (R() - .5) * .2, y, z)) } rz.push(tubo(pts, [r * 1.7, r * 1.1, r, r * .9, r * .75], 7, .12, R)) }
  for (let i = 0; i < 9; i++) { const y = W.base + .35 + i * .47, z = P.PLANALTO.z + mistura(1.35, .42, i / 8), a = -W.largura * mistura(.25, .6, R()), b = W.largura * mistura(.2, .6, R()), dy = (R() - .5) * 1.5; rz.push(tubo([V(W.x + a, y - dy, z), V(W.x + a * .3, y + (R() - .5) * .34, z + .12), V(W.x + b * .4, y + (R() - .5) * .34, z + .1), V(W.x + b, y + dy, z)], [.05, .085, .07, .045], 6, .1, R)) }
  junta(mergeGeometries(rz), M.cedro)
  // raízes que atravessam o chão junto às gigantes do caminho
  const rc = []; for (const g of P.GIGANTES) if (P.perto(P.TRILHA, g.x, g.z).d < 9) for (let i = 0; i < 6; i++) { const a = R() * 2 * PI, l = mistura(2.4, 4.6, R()), pts = []; for (let k = 0; k <= 5; k++) { const t = k / 5, d = g.r * .8 + t * l, aa = a + sin(t * 3 + i) * .28, x = g.x + cos(aa) * d, z = g.z + sin(aa) * d; pts.push(V(x, P.altura(x, z) + mistura(.10, -.12, t) + .03 * sin(k * 2), z)) } rc.push(tubo(pts, [g.r * .17, g.r * .10, .04], 7, .1, R)) }
  junta(mergeGeometries(rc), M.cedro)

  // ---- tapete de plantas
  const pt = {}, mv = new Map(); pl.scene.updateMatrixWorld(true)
  pl.scene.traverse((o) => { if (o.isMesh) { pt[o.name] = o.geometry.clone().applyMatrix4(o.matrixWorld); mv.set(o.name, o.material) } })
  const verde = (nome, o) => { const m = mv.get(nome); if (!m.userData.pronto) { m.userData.pronto = true; m.side = T.DoubleSide; m.roughness = .7; m.metalness = 0; m.alphaTest = m.alphaMode === 'OPAQUE' ? 0 : .4; m.transparent = false; m.depthWrite = true; m.color.set(o.cor ?? 0xffffff); vestir(m, { luzPassa: .8, foge: true, pe: .30, varia: .8, raso: true, ...o }) } return m }
  const tap = new Tapete(cena), Q = P.ondas
  const solo = (x, z) => { // quanto cabe planta aqui
    const h = P.altura(x, z); if (h < .55) return 0; if (P.agua(x, z) !== null) return 0
    const t = P.perto(P.TRILHA, x, z).d, ka = hypot(x - P.ALDEIA.x, z - P.ALDEIA.z), pr = hypot(x - P.PALCO.x, z - P.PALCO.z); let k = P.suave(.75, 1.7, t + Q(x * .5, z * .5) * .5) * P.suave(P.PALCO.r + 1.0, P.PALCO.r + 3.4, pr + Q(x * .4, z * .4) * 1.2)
    if (ka < P.ALDEIA.r) k *= .55 + .45 * P.suave(-.1, .3, Q(x * .3 + 5, z * .3)); for (const c of P.CABANAS) if (hypot(x - c.x, z - c.z) < c.r + .15) return 0
    for (const g of P.GIGANTES) if (hypot(x - g.x, z - g.z) < g.r * 1.05) return 0; return k }
  const cache = new Map(), S = (x, z) => { const k = Math.round(x * 3) * 4096 + Math.round(z * 3); let v = cache.get(k); if (v === undefined) cache.set(k, v = solo(x, z)); return v }
  const mancha = (x, z, f, d, a, b) => P.suave(a, b, Q(x * f + d, z * f - d)), beira = (x, z) => z > P.PLANALTO.z ? P.suave(4.5, 1.2, P.perto(P.RIACHO, x, z).d - 2.6) : 0
  // canteiro à volta das cabanas, sem tapar a porta
  const roda = (x, z) => { let k = 0; for (const c of P.CABANAS) { const dx = x - c.x, dz = z - c.z, d = hypot(dx, dz); if (d < c.r + 2 && d > c.r) { const a = atan2(dx, dz) - c.rumo; if (cos(a) < .82) k = max(k, P.suave(c.r + 2, c.r + .5, d)) } } return k }
  const g = (...n) => n.map((k) => pt[k]).filter(Boolean)
  tap.tipo(g('trevo1', 'trevo2', 'trevo3', 'trevoflor'), verde('trevo1', { alto: .06, some: [9, 15], pe: .35 }), 15, 5, (x, z) => S(x, z) * mancha(x, z, .3, 2, -.45, .1), [2.8, 4.8], 1, { inclina: 1 })
  tap.tipo(g('relva1', 'relva2'), verde('relva1', { alto: .17, some: [15, 24], vento: .02, cor: 0xd8f0b0 }), 24, .5, (x, z) => S(x, z) * (.35 + .65 * mancha(x, z, .22, 11, -.35, .25)), [1.1, 2.1], 2)
  tap.tipo(g('capim1', 'capim2'), verde('capim1', { alto: .25, some: [17, 27], vento: .035, cor: 0xe0f0b8 }), 27, .45, (x, z) => S(x, z) * (.25 + .75 * mancha(x, z, .17, 31, -.1, .3)), [1.0, 1.7], 3)
  tap.tipo(g('ficaria1', 'ficaria2'), verde('ficaria1', { alto: .16, some: [12, 19], vento: .008 }), 19, 1.7, (x, z) => S(x, z) * mancha(x, z, .26, 47, -.15, .25), [1.0, 1.8], 4)
  tap.tipo(g('mato1', 'mato2'), verde('mato1', { alto: .10, some: [13, 20] }), 20, 1.2, (x, z) => S(x, z) * (.3 + .7 * mancha(x, z, .2, 61, -.1, .3)), [1.2, 2.2], 5)
  tap.tipo(g('dente1', 'dente2'), verde('dente1', { alto: .16, some: [11, 17] }), 17, .30, (x, z) => S(x, z) * mancha(x, z, .15, 71, -.05, .3), [1, 1.6], 6)
  tap.tipo(g('lingua1', 'lingua2'), verde('lingua1', { alto: .3, some: [24, 36], vento: .012 }), 36, .34, (x, z) => S(x, z) * (.3 + .7 * beira(x, z)), [.8, 1.35], 7)
  tap.tipo(g('lirio1', 'lirio2', 'lirio3'), verde('lirio1', { alto: .27, some: [18, 28], vento: .015 }), 28, .42, (x, z) => S(x, z) * max(beira(x, z), .55 * mancha(x, z, .12, 83, .1, .35)), [1.5, 2.5], 8)
  tap.tipo(g('vinca1', 'vinca2'), verde('vinca1', { alto: .3, some: [16, 25], vento: .015 }), 25, .16, (x, z) => S(x, z) * mancha(x, z, .14, 97, .1, .35), [1.1, 1.7], 9)
  tap.tipo(g('urtiga1', 'urtiga2'), verde('urtiga1', { alto: .22, some: [16, 25], vento: .012 }), 25, .45, (x, z) => S(x, z) * mancha(x, z, .16, 107, 0, .3), [1.4, 2.6], 10)
  const Rs = sorte(5); M.samambaia.alphaToCoverage = M.copa.alphaToCoverage = M.hera.alphaToCoverage = true
  tap.tipo([samambaia(Rs, 11, .62), samambaia(Rs, 9, .50), samambaia(Rs, 13, .78)], M.samambaia, 44, 1.25, (x, z) => S(x, z) * max(roda(x, z) * 1.6, beira(x, z) * .8, hypot(x - P.ALDEIA.x, z - P.ALDEIA.z) < 9 ? .1 : .22 + .78 * mancha(x, z, .11, 5, -.30, .15)), [.95, 1.9], 11, { sombra: true })
  const mErva = vestir(new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, side: T.DoubleSide }), { luzPassa: .9, foge: true, alto: .26, some: [20, 32], vento: .035, pe: .45, varia: .8, cartao: true, raso: true })
  tap.tipo([erva(Rs, 20, .26, .0065), erva(Rs, 16, .34, .0075), erva(Rs, 22, .18, .006)], mErva, 32, 16, (x, z) => S(x, z) * (.30 + .70 * mancha(x, z, .19, 23, -.35, .2)), [.8, 1.55], 15)
  const mFlor = vestir(new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, side: T.DoubleSide }), { luzPassa: .7, foge: true, alto: .5, some: [22, 34], vento: .03, raso: true })
  tap.tipo([flor('margarida', Rs), flor('margarida', Rs)], mFlor, 34, .34, (x, z) => S(x, z) * mancha(x, z, .13, 17, .02, .3), [.9, 1.4], 12)
  tap.tipo([flor('tremoco', Rs), flor('tremoco', Rs)], mFlor, 34, .26, (x, z) => S(x, z) * mancha(x, z, .10, 127, .08, .32), [.9, 1.45], 13)
  tap.tipo([flor('papoila', Rs)], mFlor, 34, .12, (x, z) => S(x, z) * mancha(x, z, .12, 139, .05, .3), [.9, 1.3], 14)

  // ---- pó dourado e pólen no ar
  const N = 700, pp = new Float32Array(N * 3); for (let i = 0; i < N; i++) pp.set([R() * 24, R() * 9, R() * 24], i * 3)
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pp, 3))
  const po = new T.Points(pg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, alt: { value: 900 } }, vertexShader: `uniform float t,alt; varying float a; void main(){ vec3 p=position+vec3(sin(t*.23+position.y*3.)*.6+t*.12,sin(t*.31+position.x)*.35,cos(t*.19+position.z)*.5); vec3 c=cameraPosition-vec3(12.,3.5,12.); p=c+mod(p-c,vec3(24.,9.,24.)); vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; a=smoothstep(12.,6.,-v.z)*smoothstep(.5,1.6,-v.z)*(.5+.5*sin(t*1.3+position.x*9.)); gl_PointSize=alt*.0085*(.5+fract(position.y*7.))/max(-v.z,.5)*2.2; }`, fragmentShader: 'varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.3,.95,.5)*a*smoothstep(.5,.05,d)*.55,1.); }' })); po.frustumCulled = false; cena.add(po)

  const prontas = {}; for (const n of ['lanterna', 'cesto', 'cestoAlto', 'barril', 'vaso', 'tronco', 'toco']) if (pecas[n]) { const o = new T.Group(), k = { cesto: 2.1, cestoAlto: 2.1, vaso: 1.7 }[n] ?? 1; for (const { g: q0, m } of pecas[n === 'cesto' ? 'cestoAlto' : n]) { const q = k === 1 ? q0 : q0.clone().scale(k, k * (n === 'cestoAlto' ? 1.35 : 1), k); const x = new T.Mesh(q, m); x.castShadow = x.receiveShadow = true; o.add(x) } prontas[n] = o }
  return { grupo, colisores, pedras: pecas, pecas: prontas, tap, atualizar(t, camera, alt) { tap.atualizar(camera); po.material.uniforms.t.value = t; po.material.uniforms.alt.value = alt } }
}
