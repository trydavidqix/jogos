// Verde por cima da aldeia: ramos e cortinas de folhas nos telhados, onde um raio de cima encontra telha.
import * as T from 'three'
import * as P from './plano.js'
import { Copa } from './mata.js'
const { sin, cos, PI, sqrt, max } = Math, V = (x, y, z) => new T.Vector3(x, y, z)

/** Altura e inclinação da telha mais alta em cada quadradinho de 15 cm: mais leve do que lançar raios. */
function telhas(grupo) {
  const L = .15, M = new Map(), a = V(), b = V(), c = V(), u = V(), v = V(), perto = (p) => P.CABANAS.some((q) => (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < (q.r * 1.7) ** 2)
  grupo.updateMatrixWorld(true)
  grupo.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh) return
    const p = o.geometry.attributes.position, ix = o.geometry.index, t = ix ? ix.count : p.count, k = (i) => ix ? ix.getX(i) : i
    for (let i = 0; i < t; i += 3) {
      a.fromBufferAttribute(p, k(i)).applyMatrix4(o.matrixWorld); if (a.y < 4 || !perto(a)) continue
      b.fromBufferAttribute(p, k(i + 1)).applyMatrix4(o.matrixWorld); c.fromBufferAttribute(p, k(i + 2)).applyMatrix4(o.matrixWorld)
      u.subVectors(b, a); v.subVectors(c, a); const det = u.x * v.z - u.z * v.x; if (Math.abs(det) < 1e-6) continue; const n = u.clone().cross(v).normalize(); if (n.y < 0) n.negate()
      for (let gx = Math.ceil(Math.min(a.x, b.x, c.x) / L); gx * L <= max(a.x, b.x, c.x); gx++) for (let gz = Math.ceil(Math.min(a.z, b.z, c.z) / L); gz * L <= max(a.z, b.z, c.z); gz++) {
        const X = gx * L - a.x, Z = gz * L - a.z, s = (X * v.z - Z * v.x) / det, w = (u.x * Z - u.z * X) / det; if (s < 0 || w < 0 || s + w > 1) continue
        const y = a.y + u.y * s + v.y * w, id = gx * 8192 + gz, q = M.get(id); if (!q || q.y < y) M.set(id, { y, nx: n.x, ny: n.y, nz: n.z })
      }
    }
  })
  return (x, z) => M.get(Math.round(x / L) * 8192 + Math.round(z / L))
}

export function cobrirTelhados(cena, aldeia, M) {
  let s = 77; const R = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296), mist = (a, b, t) => a + (b - a) * t
  const c = new Copa(), n = V(), d = V(), cima = telhas(aldeia.grupo)
  for (const cb of P.CABANAS) {
    const y0 = P.altura(cb.x, cb.z), centro = V(cb.x, y0 + cb.h * .45, cb.z), f = R() * 9
    for (let i = 0; i < 330; i++) {
      const a = i * 2.399 + R() * .4, q = cb.r * 1.5 * sqrt((i + R()) / 330), x = cb.x + cos(a) * q, z = cb.z + sin(a) * q, perto = q / cb.r
      if (P.ondas(x * .55 + f, z * .55 - f) < mist(-.10, -.42, max(0, perto - .5) * 2)) continue
      const h = cima(x, z); if (!h || h.y < y0 + 2.1) continue; const ponto = V(x, h.y, z)
      n.set(h.nx, h.ny, h.nz); const fora = V(cos(a), 0, sin(a)), cai = perto > .85
      const quantos = cai ? 4 : 3
      for (let k = 0; k < quantos; k++) { const g = a + (R() - .5) * (cai ? 1.5 : 5); d.set(cos(g), cai ? mist(-.9, .1, R()) : mist(.0, .5, R()), sin(g)).addScaledVector(n, .30).normalize(); c.ramo(ponto.clone().addScaledVector(n, .02).addScaledVector(fora, R() * .15), d, mist(.55, 1.15, R()), R() < .6 ? 1 : 0, centro, R, cai ? .55 : .30, (R() - .5) * .8) }
    }
  }
  const g = new T.Mesh(c.geometria(), M.copaTelhado); g.castShadow = g.receiveShadow = true; g.name = 'verde-telhados'; cena.add(g); return g
}
