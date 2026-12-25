// Ilha-maquete: uma ilha flutuante em miniatura com um pedaço de cada fase, um comboio à
// volta da montanha e nuvens por baixo. Tudo gerado aqui, em poucas malhas juntas.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { LUGARES } from './lugares.js'

const { sin, cos, PI, min, max, hypot, atan2, abs, sqrt } = Math
const lim = (x, a = 0, b = 1) => min(b, max(a, x))
const suave = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const h2 = (x, z) => { const s = sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s) }
const ruido = (x, z) => {
  const i = Math.floor(x), k = Math.floor(z), u = x - i, v = z - k, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
  return (h2(i, k) * (1 - a) + h2(i + 1, k) * a) * (1 - b) + (h2(i, k + 1) * (1 - a) + h2(i + 1, k + 1) * a) * b
}
const fbm = (x, z) => ruido(x, z) * .6 + ruido(x * 2.1 + 7, z * 2.1) * .27 + ruido(x * 4.4, z * 4.4 + 3) * .13
function sorteio(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }

export const TRILHO = 10.3 // raio da linha do comboio
const L = Object.fromEntries(LUGARES.map((l) => [l.id, l]))
const borda = (a) => 24.2 + 1.5 * sin(a * 3 + .7) + .9 * sin(a * 7 + 2) + .5 * sin(a * 13)
const longe = (x, z, l) => hypot(x - l.x, z - l.z)
// rio: da montanha ao porto, e cai pela borda
const RIO = [[-1.5, 3.4], [-3.4, 7], [-4.6, 10.3], [-3.6, 14], [-4.8, 18], [-6.4, 21.5], [-7.2, 25]]
function doRio(x, z) {
  let d = 99
  for (let i = 0; i + 1 < RIO.length; i++) {
    const [ax, az] = RIO[i], bx = RIO[i + 1][0] - ax, bz = RIO[i + 1][1] - az, t = lim(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz))
    d = min(d, hypot(x - ax - bx * t, z - az - bz * t))
  }
  return d
}
const BAIA = { x: 1.6, z: 21.6, r: 3.1 } // onde o cais do porto encontra a água
/** Altura do chão da maquete. */
export function altura(x, z) {
  const r = hypot(x, z), a = atan2(x, z), R = borda(a)
  let y = 1.5 + fbm(x * .22 + 5, z * .22) * 1.5
  const m = longe(x, z, L.geada); y += 9.5 * Math.pow(max(0, 1 - m / 8.2), 1.55) * (.72 + .56 * fbm(x * .6, z * .6))
  const v = longe(x, z, L.forja); y += 5.6 * Math.pow(max(0, 1 - v / 5.4), 1.2) * (v < 1.25 ? .62 + .38 * v / 1.25 : 1)
  y += 2.3 * suave(4.4, .8, longe(x, z, L.moinho)) + 1.5 * suave(4.8, 2.8, longe(x, z, L.forte)) + .9 * suave(4.4, 2.6, longe(x, z, L.valdora))
  y += .55 * sin(x * 1.25 + z * .5 + sin(z * .7)) * suave(5.4, 2.6, longe(x, z, L.ecos))
  y -= 1.7 * suave(3.1, 1.7, longe(x, z, L.nacar))
  y -= 6.5 * suave(2.9, .7, longe(x, z, L.abismo))
  y = y + (1.55 - y) * suave(4.6, 2.6, longe(x, z, L.porto)) * .85
  y = y + (.35 - y) * suave(BAIA.r + .5, BAIA.r - 1, longe(x, z, BAIA))
  y = y + (2.35 - y) * suave(1.7, .95, abs(r - TRILHO)) // leito do comboio
  y -= 1.25 * suave(1.15, .35, doRio(x, z)) * suave(1.2, 2.2, y)
  return y * (1 - .5 * suave(R - 1.5, R, r))
}
const C = (n) => new T.Color(n)
const COR = { relva: C(0x7d9a45), relva2: C(0xa3ad4d), bosque: C(0xb5762c), areia: C(0xe2be7e), duna: C(0xe0a45a), neve: C(0xe9f1f6), gelo: C(0xa7cfe0), rocha: C(0x7f7568), basalto: C(0x3c3335), lava: C(0xff6a22), musgo: C(0x4d7240), nacar: C(0xd9cfe0), roxo: C(0x4a3560), pedra: C(0xb3a48b), terra: C(0x8a6a48) }
function corChao(x, z, y, incl, out) {
  out.copy(COR.relva).lerp(COR.relva2, fbm(x * .5, z * .5 + 9))
  const em = (l, c, a, b) => out.lerp(c, suave(a, b, longe(x, z, l) + (fbm(x * .9, z * .9) - .5) * 2))
  em(L.bosque, COR.bosque, 5.6, 3.4); em(L.floresta, COR.musgo, 6, 3.6); em(L.ecos, COR.duna, 5.8, 4); em(L.forja, COR.basalto, 6, 4)
  em(L.nacar, COR.nacar, 3.8, 2.4); em(L.abismo, COR.roxo, 4.6, 2.6); em(L.porto, COR.areia, 3.6, 2.4); em(L.valdora, COR.pedra, 3.4, 2); em(L.forte, COR.pedra, 3.2, 2)
  const m = longe(x, z, L.geada)
  if (m < 9) { out.lerp(COR.rocha, suave(2.8, 4.2, y) * .9); out.lerp(COR.neve, suave(5, 6.6, y + fbm(x, z) * 1.6)) } else out.lerp(COR.rocha, suave(.55, 1.1, incl) * .7)
  if (longe(x, z, L.forja) < 1.15) out.copy(COR.lava)
  if (abs(hypot(x, z) - TRILHO) < .55) out.lerp(COR.terra, .8)
  return out.lerp(COR.areia, suave(1.3, .7, doRio(x, z)) * .7 * (m < 7 ? 0 : 1))
}
function terreno() {
  const N = 220, A = 460, pos = [], cor = [], idx = [], c = new T.Color()
  for (let i = 0; i <= N; i++) for (let k = 0; k < A; k++) {
    const a = k / A * 2 * PI, r = i / N * borda(a), x = sin(a) * r, z = cos(a) * r, y = altura(x, z), e = .12
    const incl = hypot(altura(x + e, z) - y, altura(x, z + e) - y) / e
    pos.push(x, y, z); corChao(x, z, y, incl, c); c.multiplyScalar(.9 + .2 * h2(x * 3, z * 3)); cor.push(c.r, c.g, c.b)
  }
  const liga = (i, k) => i * A + k % A
  for (let i = 0; i < N; i++) for (let k = 0; k < A; k++) idx.push(liga(i, k), liga(i + 1, k), liga(i + 1, k + 1), liga(i, k), liga(i + 1, k + 1), liga(i, k + 1))
  // rocha por baixo, com camadas
  const B = 34, ini = pos.length / 3
  for (let i = 0; i <= B; i++) for (let k = 0; k < A; k++) {
    const a = k / A * 2 * PI, t = i / B, raio = borda(a) * (i ? sqrt(max(0, 1 - t * t)) * .97 + .02 : 1) * (1 + (i ? .1 * (fbm(a * 7 + 30, t * 7) - .5) : 0)), x = sin(a) * raio, z = cos(a) * raio
    const y = i ? altura(sin(a) * borda(a), cos(a) * borda(a)) * (1 - t) - t * 15 * (.72 + .55 * fbm(sin(a) * 2.4 + 9, cos(a) * 2.4)) : altura(x, z)
    pos.push(x, y, z); c.copy(COR.terra).lerp(COR.rocha, suave(.03, .2, t)).multiplyScalar(.66 + .34 * (fbm(a * 9, y * 1.7) > .5 ? 1 : .72)); if (t < .04) c.lerp(COR.relva, .75); cor.push(c.r, c.g, c.b)
  }
  for (let i = 0; i < B; i++) for (let k = 0; k < A; k++) { const a = ini + liga(i, k), b = ini + liga(i + 1, k), d = ini + liga(i + 1, k + 1), e = ini + liga(i, k + 1); idx.push(a, b, d, a, d, e) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); g.setIndex(idx); g.computeVertexNormals()
  return g
}

/** Junta peças pintadas numa malha só. */
class Pecas {
  constructor() { this.lista = []; this.m = new T.Matrix4(); this.q = new T.Quaternion(); this.e = new T.Euler() }
  por(g, cor, x, y, z, { e = 1, ex = e, ey = e, ez = e, rx = 0, ry = 0, rz = 0 } = {}) {
    g = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k)
    this.m.compose(new T.Vector3(x, y, z), this.q.setFromEuler(this.e.set(rx, ry, rz)), new T.Vector3(ex, ey, ez)); g.applyMatrix4(this.m)
    const c = C(cor), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3)
    g.setAttribute('color', new T.BufferAttribute(a, 3)); this.lista.push(g); return this
  }
  malha(mat, sombra = true) { const m = new T.Mesh(mergeGeometries(this.lista), mat); m.castShadow = sombra; m.receiveShadow = true; for (const g of this.lista) g.dispose(); return m }
}
const caixa = new T.BoxGeometry(1, 1, 1), cil = new T.CylinderGeometry(1, 1, 1, 18), cone = new T.ConeGeometry(1, 1, 18), piram = new T.ConeGeometry(1, 1, 4), bola = new T.SphereGeometry(1, 18, 12), aro = new T.TorusGeometry(1, .14, 10, 28, PI), aroInteiro = new T.TorusGeometry(1, .12, 10, 36), cristal = new T.OctahedronGeometry(1, 0)

function casinha(P, B, x, z, ry, e, parede, telha) {
  const y = altura(x, z) - .05, o = { ry }
  P.por(caixa, parede, x, y + .42 * e, z, { ...o, ex: 1.05 * e, ey: .9 * e, ez: .85 * e })
  P.por(piram, telha, x, y + 1.2 * e, z, { ry: ry + PI / 4, ex: .95 * e, ey: .72 * e, ez: .82 * e })
  P.por(caixa, 0x8c6a4e, x + .28 * e * cos(ry), y + 1.35 * e, z - .28 * e * sin(ry), { ...o, ex: .14 * e, ey: .5 * e, ez: .14 * e })
  B.por(caixa, 0xffc46a, x + .44 * e * sin(ry), y + .5 * e, z + .44 * e * cos(ry), { ...o, ex: .26 * e, ey: .28 * e, ez: .03 * e })
}
function torre(P, B, x, y, z, r, alt, pedra, telha) {
  P.por(cil, pedra, x, y + alt / 2, z, { ex: r, ey: alt, ez: r }); P.por(cil, pedra, x, y + alt, z, { ex: r * 1.2, ey: .16, ez: r * 1.2 })
  if (telha) P.por(cone, telha, x, y + alt + r * 1.25, z, { ex: r * 1.25, ey: r * 2.4, ez: r * 1.25 })
  else for (let i = 0; i < 6; i++) P.por(caixa, pedra, x + sin(i * PI / 3) * r, y + alt + .17, z + cos(i * PI / 3) * r, { ex: .15, ey: .2, ez: .15, ry: i * PI / 3 })
  B.por(caixa, 0xffc46a, x + r * .98 * sin(.5), y + alt * .7, z + r * .98 * cos(.5), { ry: .5, ex: .11, ey: .22, ez: .05 })
}

export function criarMaquete(cena) {
  const R = sorteio(8), grupo = new T.Group(); cena.add(grupo)
  const chao = new T.Mesh(terreno(), new T.MeshStandardMaterial({ vertexColors: true, roughness: .92 })); chao.castShadow = chao.receiveShadow = true; grupo.add(chao)
  const P = new Pecas(), B = new Pecas(), V = new Pecas() // pintado, luminoso, vidro e cristal
  const y = (l, dx = 0, dz = 0) => altura(l.x + dx, l.z + dz)
  // 1 Porto: casas, cais e barcos
  let l = L.porto
  casinha(P, B, -1.9, 16.6, .3, 1, 0xf0dcb4, 0xc0573a); casinha(P, B, .1, 15.9, 0, 1.15, 0xe9cfa6, 0x2f7f7a); casinha(P, B, 2.1, 16.7, -.3, .95, 0xf3e2c2, 0xc0573a)
  P.por(cil, 0x8a5a34, .2, y(l) + .22, 18.4, { ex: .55, ey: .5, ez: .55 })
  for (let i = 0; i < 9; i++) P.por(caixa, i % 2 ? 0x9a6b41 : 0x8a5c36, 1, 1.36, 18.7 + i * .5, { ex: 1, ey: .09, ez: .5 })
  // 2 Bosque: arco de raízes e cogumelos
  l = L.bosque; P.por(aro, 0x6b4527, l.x, y(l) - .1, l.z, { e: 1.25, ry: .5 }); P.por(aro, 0x7a5230, l.x - .2, y(l) - .1, l.z - .7, { e: 1.05, ry: .65 })
  for (let i = 0; i < 7; i++) { const a = i * 2.4, dx = sin(a) * 1.9, dz = cos(a) * 1.7, h = .25 + R() * .3; P.por(cil, 0xf0e0c0, l.x + dx, y(l, dx, dz) + h / 2, l.z + dz, { ex: .07, ey: h, ez: .07 }); P.por(bola, 0xd9582f, l.x + dx, y(l, dx, dz) + h, l.z + dz, { ex: .24, ey: .15, ez: .24 }) }
  // 3 Catedral de Nácar: lagoa, arcos claros e pérola
  l = L.nacar; for (let i = 0; i < 4; i++) P.por(aro, i % 2 ? 0xf0e4ec : 0xdfcfe4, l.x + (i - 1.5) * .62, .75, l.z - .4, { ex: 1.25 - i * .06, ey: 2 - abs(i - 1.5) * .35, ez: 1.2, ry: PI / 2 })
  B.por(bola, 0xfff0dc, l.x + .1, 1.35, l.z - .4, { e: .34 })
  // 4 Moinho e farol
  l = L.moinho; const ym = y(l); P.por(new T.CylinderGeometry(.62, 1, 1, 14), 0xf2e6cf, l.x, ym + 1.15, l.z, { ey: 2.5 }); P.por(cone, 0xb14f35, l.x, ym + 2.75, l.z, { ex: .85, ey: .85, ez: .85 }); B.por(caixa, 0xffc46a, l.x + .7, ym + 1.3, l.z + .45, { ex: .1, ey: .36, ez: .26, ry: -.55 })
  const fx = l.x - 2.4, fz = l.z + 2.6, yf = altura(fx, fz); for (let i = 0; i < 5; i++) P.por(cil, i % 2 ? 0xc9553b : 0xf6ecd9, fx, yf + .3 + i * .56, fz, { ex: .5 - i * .05, ey: .57, ez: .5 - i * .05 }); B.por(cil, 0xffd98a, fx, yf + 3.1, fz, { ex: .22, ey: .42, ez: .22 }); P.por(cone, 0xb14f35, fx, yf + 3.55, fz, { ex: .38, ey: .48, ez: .38 })
  // 5 Forte
  l = L.forte; const yo = y(l) - .1, q = 1.75; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) torre(P, B, l.x + sx * q, yo, l.z + sz * q, .52, 1.9, 0xa7977d)
  for (const [sx, sz, r] of [[0, -1, 0], [0, 1, 0], [-1, 0, PI / 2], [1, 0, PI / 2]]) P.por(caixa, 0xb5a68b, l.x + sx * q, yo + .6, l.z + sz * q, { ex: q * 2, ey: 1.25, ez: .34, ry: r }); torre(P, B, l.x, yo, l.z, .8, 2.7, 0xb5a68b); P.por(caixa, 0xd6472f, l.x + .4, yo + 3.5, l.z, { ex: .75, ey: .42, ez: .03 }); P.por(cil, 0x6b4a30, l.x, yo + 3.2, l.z, { ex: .035, ey: 1.2, ez: .035 })
  // 6 Valdora: castelo e feira
  l = L.valdora; const yv = y(l) - .1; P.por(caixa, 0xe5d6b8, l.x, yv + .9, l.z, { ex: 1.9, ey: 1.8, ez: 1.3 }); for (const [dx, dz, h] of [[-1.1, .5, 2.6], [1.1, .5, 2.6], [-1, -.7, 3.2], [1, -.7, 3.2], [0, -.3, 4.1]]) torre(P, B, l.x + dx, yv, l.z + dz, dx ? .36 : .48, h, 0xe9dcc2, 0x3f6f9a)
  B.por(caixa, 0xffb65a, l.x, yv + .5, l.z + .66, { ex: .46, ey: .8, ez: .04 }); for (let i = 0; i < 4; i++) { const dx = -2.1 + i * 1.4, dz = 2 + (i % 2) * .4; P.por(piram, [0xd6472f, 0xf0b43e, 0x2f8f86, 0xe07a34][i], l.x + dx, y(l, dx, dz) + .62, l.z + dz, { ex: .5, ey: .38, ez: .5, ry: PI / 4 }); P.por(caixa, 0x8f6a45, l.x + dx, y(l, dx, dz) + .22, l.z + dz, { ex: .5, ey: .42, ez: .4 }) }
  // 7 Floresta: gigantes de copa larga
  l = L.floresta; for (const [dx, dz, e] of [[0, 0, 1.25], [-1.9, 1.1, .95], [1.9, .9, 1.05], [.6, -2.1, 1], [-1.6, -1.6, .85], [2.6, -1.4, .8]]) { const yy = y(l, dx, dz); P.por(new T.CylinderGeometry(.2, .46, 1, 10), 0x6a4c33, l.x + dx, yy + 1.2 * e, l.z + dz, { ex: e, ey: 2.6 * e, ez: e }); for (let i = 0; i < 6; i++) P.por(bola, [0x3f6b3a, 0x4f7d40, 0x5c8c45][i % 3], l.x + dx + sin(i * 1.05) * .8 * e * (i ? 1 : 0), yy + (2.75 + (i % 2) * .35) * e, l.z + dz + cos(i * 1.05) * .8 * e * (i ? 1 : 0), { ex: .92 * e, ey: .6 * e, ez: .92 * e }) }
  B.por(bola, 0xb8ff8f, l.x, y(l) + .55, l.z + 1.2, { e: .2 })
  // 8 Vulcão: lava na cratera e a escorrer
  l = L.forja; B.por(cil, 0xff7a2a, l.x, y(l) + .5, l.z, { ex: 1.05, ey: .1, ez: 1.05 }); for (let i = 0; i < 12; i++) { const t = 1.3 + i * .22, a = 3.9 + .18 * sin(i * .8), dx = sin(a) * t, dz = -cos(a) * t; B.por(bola, 0xff6420, l.x + dx, y(l, dx, dz), l.z + dz, { ex: .24, ey: .1, ez: .24 }) }
  // 9 Cordilheira: cristais no gelo
  l = L.geada; for (let i = 0; i < 15; i++) { const a = i * 2.4, r = 1.6 + R() * 3.2, dx = sin(a) * r, dz = cos(a) * r, h = .5 + R() * .8; V.por(cristal, i % 3 ? 0x9fe3f5 : 0xc9b8ff, l.x + dx, y(l, dx, dz) + h * .55, l.z + dz, { ex: h * .3, ey: h, ez: h * .3, rx: (R() - .5) * .6, rz: (R() - .5) * .6 }) }
  // 11 Deserto: pirâmides, ruína e palmeiras
  l = L.ecos; P.por(piram, 0xe8b468, l.x + .5, y(l) + 1, l.z - .6, { ex: 1.7, ey: 2.3, ez: 1.7, ry: .6 }); P.por(piram, 0xd9a157, l.x - 1.6, y(l, -1.6, .8) + .55, l.z + .8, { ex: .95, ey: 1.3, ez: .95, ry: .9 }); P.por(aro, 0xd8a868, l.x + 1.4, y(l, 1.4, 1.8), l.z + 1.8, { e: .8, ry: .3 }); B.por(bola, 0xffb347, l.x + 1.4, y(l, 1.4, 1.8) + .5, l.z + 1.8, { e: .17 })
  // 12 Abismo: cristais roxos em volta do poço e moldura
  l = L.abismo; for (let i = 0; i < 13; i++) { const a = i / 13 * 2 * PI, r = 2.6 + R() * .5, dx = sin(a) * r, dz = cos(a) * r, h = .45 + R() * .75; V.por(cristal, i % 2 ? 0x9a6bff : 0x5fd8d0, l.x + dx, y(l, dx, dz) + h * .4, l.z + dz, { ex: h * .3, ey: h, ez: h * .3, rx: cos(a) * -.35, rz: sin(a) * .35 }) }
  B.por(bola, 0x7f5cff, l.x, y(l) + 1.1, l.z, { ex: .9, ey: .3, ez: .9 })
  // 13 A volta: oito lanternas num mastro de festa
  l = L.volta; P.por(cil, 0x7b5231, l.x - .9, y(l, -.9) + .8, l.z, { ex: .05, ey: 1.8, ez: .05 }); P.por(cil, 0x7b5231, l.x + .9, y(l, .9) + .8, l.z, { ex: .05, ey: 1.8, ez: .05 }); for (let i = 0; i < 8; i++) { const t = i / 7; B.por(bola, 0xffc870, l.x - .9 + 1.8 * t, 3 - .9 * sin(PI * t) * .7, l.z, { ex: .09, ey: .12, ez: .09 }) }
  // linha do comboio e túnel
  for (let i = 0; i < 150; i++) { const a = i / 150 * 2 * PI; P.por(caixa, 0x6b4a30, sin(a) * TRILHO, 2.42, cos(a) * TRILHO, { ex: .62, ey: .05, ez: .13, ry: a }) }
  for (const r of [-.2, .2]) P.por(new T.TorusGeometry(TRILHO + r, .028, 6, 200), 0x9a9da0, 0, 2.48, 0, { rx: PI / 2 })
  P.por(aro, 0x9b8b74, sin(3.6) * TRILHO, 2.3, cos(3.6) * TRILHO, { ex: .75, ey: 1.05, ez: 2.2, ry: 3.6 + PI / 2 })
  P.por(caixa, 0xa8794c, sin(2.75) * TRILHO, 2, cos(2.75) * TRILHO, { ex: .8, ey: .7, ez: 2.6, ry: 2.75 + PI / 2 })
  // casinhas perdidas pelos campos
  for (const [x, z, ry, e] of [[-6.7, 1.5, .8, .7], [6.8, -5.4, -.6, .7], [5.2, 12.8, .2, .75], [-13.8, 1.6, 1, .7], [4, -12.8, .4, .7], [13.6, -1.6, -.8, .7]]) casinha(P, B, x, z, ry, e, 0xf0dfc0, [0xb14f35, 0x2f7f7a, 0xc98a34][abs(x | 0) % 3])

  const pintado = new T.MeshStandardMaterial({ vertexColors: true, roughness: .78 })
  const luminoso = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5 }); luminoso.onBeforeCompile = (s) => { s.uniforms.acesa = acesa; s.fragmentShader = 'uniform float acesa;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor.rgb * acesa;') }
  const acesa = { value: 2.2 }
  const vidro = new T.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: .1, flatShading: true, emissive: 0x2c4d66, emissiveIntensity: .6 })
  grupo.add(P.malha(pintado), B.malha(luminoso, false), V.malha(vidro))

  // Árvores miúdas em três feitios, por região
  const feitio = (faz) => { const p = new Pecas(); faz(p); return mergeGeometries(p.lista) }
  const tipos = [
    feitio((p) => { p.por(cil, 0x6a4a30, 0, .15, 0, { ex: .06, ey: .3, ez: .06 }); for (let i = 0; i < 3; i++) p.por(cone, 0x547f43, 0, .42 + i * .26, 0, { ex: .34 - i * .08, ey: .42, ez: .34 - i * .08 }) }),
    feitio((p) => { p.por(cil, 0x6a4a30, 0, .2, 0, { ex: .06, ey: .4, ez: .06 }); p.por(bola, 0x86a04a, 0, .62, 0, { ex: .36, ey: .32, ez: .36 }); p.por(bola, 0x96ad50, .18, .5, .1, { e: .22 }); p.por(bola, 0x789543, -.17, .52, -.08, { e: .24 }) }),
    feitio((p) => { p.por(cil, 0x6a4a30, 0, .2, 0, { ex: .06, ey: .4, ez: .06 }); p.por(bola, 0xd8892e, 0, .62, 0, { ex: .36, ey: .34, ez: .36 }); p.por(bola, 0xe5a53c, .18, .5, .1, { e: .22 }); p.por(bola, 0xb9642a, -.17, .52, -.08, { e: .24 }) }),
    feitio((p) => { p.por(cil, 0x9a744a, 0, .4, 0, { ex: .05, ey: .8, ez: .05, rz: .1 }); for (let i = 0; i < 6; i++) p.por(bola, 0x5f8f45, sin(i * 1.05) * .24, .8, cos(i * 1.05) * .24, { ex: .28, ey: .035, ez: .08, ry: i * 1.05 - PI / 2, rz: -.35 }) }),
  ]
  const sitios = [[], [], [], []]
  for (let i = 0; i < 5200; i++) {
    const a = R() * 2 * PI, r = sqrt(R()) * 23, x = sin(a) * r, z = cos(a) * r, yy = altura(x, z), d = (i2) => longe(x, z, L[i2])
    if (abs(r - TRILHO) < 1.05 || doRio(x, z) < 1 || yy > 5.2 || r > borda(a) - 1.1) continue
    if (d('porto') < 4 || longe(x, z, BAIA) < 4 || d('valdora') < 3.1 || d('forte') < 2.9 || d('nacar') < 3 || d('moinho') < 1.6 || d('forja') < 5 || d('abismo') < 3.8 || d('volta') < 1.6 || hypot(x - fx, z - fz) < 1) continue
    const dens = fbm(x * .35 + 20, z * .35)
    if (d('ecos') < 5) { if (R() < .06 && d('ecos') > 2.4) sitios[3].push([x, yy, z]); continue }
    if (d('bosque') < 5.2) { if (d('bosque') > 1.7 && R() < .5) sitios[2].push([x, yy, z]); continue }
    if (d('floresta') < 5.5) { if (R() < .3) sitios[0].push([x, yy, z]); continue }
    if (dens < .5 || R() > .42) continue
    sitios[r < TRILHO ? 0 : 1].push([x, yy, z])
  }
  const mt = new T.Matrix4(), qt = new T.Quaternion(), up = new T.Vector3(0, 1, 0), pv = new T.Vector3(), ev = new T.Vector3(), cv = new T.Color()
  sitios.forEach((s, i) => { if (!s.length) return; const im = new T.InstancedMesh(tipos[i], pintado, s.length); s.forEach(([x, yy, z], k) => { const e = .72 + R() * .75; im.setMatrixAt(k, mt.compose(pv.set(x, yy - .04, z), qt.setFromAxisAngle(up, R() * 6.3), ev.set(e, e * (.9 + R() * .3), e))); im.setColorAt(k, cv.setScalar(.8 + R() * .4)) }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; grupo.add(im) })

  // Água: rio, lagoa, mar do porto e queda pela borda
  const agua = new T.MeshStandardMaterial({ color: 0x3f9fae, roughness: .12, metalness: .05, transparent: true, opacity: .9 }), tA = { value: 0 }
  agua.onBeforeCompile = (s) => { s.uniforms.tA = tA; s.vertexShader = 'varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;'); s.fragmentShader = 'uniform float tA; varying vec3 vP;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat on=sin(vP.x*5.+vP.z*3.+tA*1.6)*sin(vP.z*6.-vP.x*2.-tA*2.1+vP.y*4.+tA*step(vP.y,.4)*7.); diffuseColor.rgb+=smoothstep(.62,.95,on)*.45;') }
  const fita = []; const curva = new T.CatmullRomCurve3(RIO.map(([x, z]) => new T.Vector3(x, 0, z))), pts = curva.getPoints(90), idxF = []
  let nivel = 9
  pts.forEach((p, i) => { nivel = min(nivel, altura(p.x, p.z) + .34); const q2 = pts[min(i + 1, 90)], q1 = pts[max(i - 1, 0)], dx = q2.x - q1.x, dz = q2.z - q1.z, n = hypot(dx, dz) || 1, w = .55 + i * .005; const dentro = hypot(p.x, p.z) < borda(atan2(p.x, p.z)); fita.push([p.x, dentro ? nivel : nivel, p.z, -dz / n * w, dx / n * w]) })
  const corte = fita.findIndex(([x, , z]) => hypot(x, z) > borda(atan2(x, z)) - .1), util = fita.slice(0, corte < 0 ? undefined : corte + 1), fimR = util[util.length - 1]
  for (let i = 1; i <= 26; i++) { const t = i / 26; util.push([fimR[0] - .5 * sqrt(t), fimR[1] - 13 * t * t - .2 * t, fimR[2] + 1.5 * sqrt(t), fimR[3] * (1 - .3 * t), fimR[4] * (1 - .3 * t)]) }
  const pa = util.flatMap(([x, yy, z, a, b]) => [x + a, yy, z + b, x - a, yy, z - b]); for (let i = 0; i + 1 < util.length; i++) idxF.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
  const gF = new T.BufferGeometry(); gF.setAttribute('position', new T.Float32BufferAttribute(pa, 3)); gF.setIndex(idxF); gF.computeVertexNormals(); agua.side = T.DoubleSide
  const rio = new T.Mesh(gF, agua), lagoa = new T.Mesh(new T.CircleGeometry(2.75, 48).rotateX(-PI / 2), agua); lagoa.position.set(L.nacar.x, .95, L.nacar.z); const baia = new T.Mesh(new T.CircleGeometry(BAIA.r + .1, 48).rotateX(-PI / 2), agua); baia.position.set(BAIA.x, 1.02, BAIA.z); rio.receiveShadow = lagoa.receiveShadow = baia.receiveShadow = true; grupo.add(rio, lagoa, baia)

  // Moinho, comboio, barcos, ilhotas do céu
  const pas = new Pecas(); for (let i = 0; i < 4; i++) { const a = i * PI / 2; pas.por(caixa, 0x6b4a30, sin(a) * .85, cos(a) * .85, 0, { ex: .07, ey: 1.7, ez: .05, rz: -a }); pas.por(caixa, 0xf7edd8, sin(a) * 1 + cos(a) * .17, cos(a) * 1 - sin(a) * .17, .02, { ex: .32, ey: 1.2, ez: .02, rz: -a }) }
  const moinho = pas.malha(pintado); moinho.position.set(L.moinho.x + .5, ym + 2.15, L.moinho.z + .75); moinho.rotation.y = .6; grupo.add(moinho)
  const vagao = (cor, maq) => { const p = new Pecas(); p.por(caixa, 0x3c3a3c, 0, .14, 0, { ex: .4, ey: .1, ez: .95 }); if (maq) { p.por(cil, cor, 0, .38, .16, { ex: .19, ey: .62, ez: .19, rx: PI / 2 }); p.por(caixa, cor, 0, .46, -.28, { ex: .4, ey: .54, ez: .36 }); p.por(caixa, 0x2c2f33, 0, .76, -.28, { ex: .48, ey: .07, ez: .46 }); p.por(cil, 0x2c2f33, 0, .66, .34, { ex: .07, ey: .3, ez: .07 }); p.por(bola, 0xffd98a, 0, .4, .5, { e: .08 }) } else { p.por(caixa, cor, 0, .42, 0, { ex: .4, ey: .44, ez: .84 }); p.por(caixa, 0xf1e2c4, 0, .68, 0, { ex: .46, ey: .08, ez: .92 }); for (const s of [-1, 1]) for (const k of [-.24, 0, .24]) p.por(caixa, 0xffd58a, s * .205, .48, k, { ex: .01, ey: .16, ez: .15 }) } for (const s of [-1, 1]) for (const k of [-.28, .28]) p.por(cil, 0x2a2a2c, s * .19, .1, k, { ex: .1, ey: .05, ez: .1, rz: PI / 2 }); return p.malha(pintado) }
  const comboio = [vagao(0xc4472f, true), vagao(0x2f7f7a), vagao(0xd99a35), vagao(0x2f7f7a)]; grupo.add(...comboio)
  const fumo = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshStandardMaterial({ color: 0xfaf2e6, roughness: 1 }), 22); fumo.frustumCulled = false; grupo.add(fumo)
  const barco = () => { const p = new Pecas(); p.por(bola, 0x9a5f35, 0, 0, 0, { ex: .24, ey: .17, ez: .6 }); p.por(cil, 0x5e4029, 0, .55, 0, { ex: .025, ey: 1.1, ez: .025 }); p.por(piram, 0xfff3dc, 0, .62, -.17, { ex: .03, ey: .9, ez: .38 }); return p.malha(pintado) }
  const barcos = [0, 1, 2].map((i) => { const b = barco(); b.scale.setScalar(1.15 - i * .15); grupo.add(b); return b })
  const ceuP = new Pecas(), ceuB = new Pecas(); l = L.celeste
  for (const [dx, dy, dz, r] of [[0, 0, 0, 1.75], [-2.4, 1.1, .9, .9], [1.9, 1.7, 1.2, .8], [.4, 2.6, -2, 1]]) {
    ceuP.por(new T.SphereGeometry(1, 22, 8, 0, 2 * PI, 0, PI / 2), 0x8fae55, dx, dy, dz, { ex: r, ey: r * .2, ez: r }); ceuP.por(new T.ConeGeometry(1, 1, 11, 4), 0x9a8468, dx, dy - r * .72, dz, { ex: r * .98, ey: r * 1.5, ez: r * .98, rx: PI })
    for (let i = 0; i < 4; i++) { const a = i * 1.9 + dx, k = r * .55; ceuP.por(bola, 0x7f9f4a, dx + sin(a) * k, dy + r * .16 + .3, dz + cos(a) * k, { ex: .2, ey: .26, ez: .2 }) }
  }
  ceuP.por(cil, 0xf0e6d2, 0, .85, 0, { ex: .34, ey: 1.1, ez: .34 }); ceuP.por(cone, 0x4d7fb0, 0, 1.75, 0, { ex: .5, ey: .8, ez: .5 }); ceuP.por(aroInteiro, 0xe2b04d, .4, 2.9, .2, { e: .75, ry: .6 }); ceuB.por(bola, 0xffe6a8, .4, 2.9, .2, { e: .26 })
  const ilhotas = new T.Group(); ilhotas.add(ceuP.malha(pintado), ceuB.malha(luminoso, false)); ilhotas.position.set(l.x, l.alto - 1.6, l.z); grupo.add(ilhotas)

  // Mar de nuvens por baixo e à volta
  const nuvens = new T.InstancedMesh(new T.SphereGeometry(1, 20, 14), new T.MeshStandardMaterial({ color: 0xfff3e2, roughness: 1, emissive: 0x6f7f98, emissiveIntensity: .35 }), 620), bases = []
  for (let i = 0; i < 124; i++) { const a = R() * 2 * PI, perto = i < 26, r = perto ? 27 + R() * 8 : 34 + sqrt(R()) * 90, yy = perto ? -5 - R() * 6 : -15 - R() * 7, e = perto ? 1.1 + R() * 1.1 : 3.4 + R() * 4.6; for (let k = 0; k < 5; k++) bases.push([a, r, yy + (k ? 0 : e * .35) + R() * e * .2, (k - 2) * e * .85, (R() - .5) * e, e * (k === 2 ? 1 : .55 + R() * .35), .004 + .006 * h2(i, 3)]) }
  nuvens.frustumCulled = false; grupo.add(nuvens)

  const o = new T.Object3D()
  return {
    grupo, acesa,
    /** Onde pôr a marca de cada lugar. */
    marca: (id, v) => { const m = L[id]; return v.set(m.x, (m.alto ?? altura(m.x, m.z)) + ({ geada: 1.6, forja: 1.6, valdora: 5, forte: 4.6, floresta: 5, moinho: 4.3, celeste: 2.6, abismo: 7 }[id] ?? 2.7), m.z) },
    atualizar(t, dt, { calmo = false, noite = 0 } = {}) {
      const w = calmo ? .35 : 1; tA.value += dt * w; moinho.rotation.z -= dt * .7 * w; acesa.value = 1.6 + 2.6 * noite
      this.ang = (this.ang ?? 0) + dt * .16 * w
      comboio.forEach((c, i) => { const a = this.ang - i * .108; c.position.set(sin(a) * TRILHO, 2.44, cos(a) * TRILHO); c.rotation.y = a + PI / 2 })
      for (let i = 0; i < 22; i++) { const v = ((t * .55 * w + i / 22) % 1), a = this.ang + .035 - v * .3; o.position.set(sin(a) * TRILHO + sin(i * 3) * v * .4, 3.2 + v * 2.2, cos(a) * TRILHO); o.scale.setScalar(.06 + .34 * sin(PI * v)); o.rotation.set(0, 0, 0); o.updateMatrix(); fumo.setMatrixAt(i, o.matrix) } fumo.instanceMatrix.needsUpdate = true
      barcos.forEach((b, i) => { if (i) { b.scale.setScalar(.8); b.position.set(i > 1 ? 2.5 : -.1, 1.07 + .03 * sin(t * 1.3 + i), i > 1 ? 21.4 : 21.9); b.rotation.set(.04 * sin(t + i), i > 1 ? .5 : -.2, .05 * sin(t * .9 + i)); return } const a = .18 - i * .3 + t * .012 * (i + 1) * w; const r = 29.5 + i * 2; b.position.set(sin(sin(a) * .7) * r, -1.6 + .22 * sin(t * .9 + i * 2), cos(sin(a) * .7) * r); b.rotation.set(.05 * sin(t + i), sin(a) * .7 + PI / 2, .06 * sin(t * .8 + i)) })
      ilhotas.position.y = L.celeste.alto - 1.6 + .25 * sin(t * .5) * w; ilhotas.rotation.y = .12 * sin(t * .15)
      bases.forEach(([a, r, yy, dx, dz, e, v], i) => { const b = a + t * v * w * .5, s = sin(b), c = cos(b); o.position.set(s * r + c * dx, yy, c * r - s * dx + dz); o.scale.set(e, e * .62, e); o.rotation.set(0, 0, 0); o.updateMatrix(); nuvens.setMatrixAt(i, o.matrix) }); nuvens.instanceMatrix.needsUpdate = true
    },
  }
}
