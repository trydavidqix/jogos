// Verde por cima da aldeia: ramos e cortinas de folhas nos telhados, onde um raio de cima encontra telha.
import * as T from 'three'
import * as P from './plano.js'
import { Copa } from './mata.js'
const { sin, cos, PI, sqrt, max } = Math, V = (x, y, z) => new T.Vector3(x, y, z)

export function cobrirTelhados(cena, aldeia, M) {
  let s = 77; const R = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296), mist = (a, b, t) => a + (b - a) * t
  aldeia.grupo.updateMatrixWorld(true); const alvo = []; aldeia.grupo.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) alvo.push(o) })
  const raio = new T.Raycaster(), baixo = V(0, -1, 0), c = new Copa(), n = V(), d = V(), m3 = new T.Matrix3()
  for (const cb of P.CABANAS) {
    const y0 = P.altura(cb.x, cb.z), centro = V(cb.x, y0 + cb.h * .45, cb.z), f = R() * 9
    for (let i = 0; i < 330; i++) {
      const a = i * 2.399 + R() * .4, q = cb.r * 1.5 * sqrt((i + R()) / 330), x = cb.x + cos(a) * q, z = cb.z + sin(a) * q, perto = q / cb.r
      if (P.ondas(x * .55 + f, z * .55 - f) < mist(-.10, -.42, max(0, perto - .5) * 2)) continue
      raio.set(V(x, y0 + 16, z), baixo); const h = raio.intersectObjects(alvo, false)[0]; if (!h || h.point.y < y0 + 2.1) continue
      n.copy(h.face.normal).applyMatrix3(m3.getNormalMatrix(h.object.matrixWorld)); if (n.y < 0) n.negate(); const fora = V(cos(a), 0, sin(a)), cai = perto > .85
      const quantos = cai ? 4 : 3
      for (let k = 0; k < quantos; k++) { const g = a + (R() - .5) * (cai ? 1.5 : 5); d.set(cos(g), cai ? mist(-.9, .1, R()) : mist(.0, .5, R()), sin(g)).addScaledVector(n, .30).normalize(); c.ramo(h.point.clone().addScaledVector(n, .02).addScaledVector(fora, R() * .15), d, mist(.55, 1.15, R()), R() < .6 ? 1 : 0, centro, R, cai ? .55 : .30, (R() - .5) * .8) }
    }
  }
  const g = new T.Mesh(c.geometria(), M.copaTelhado); g.castShadow = g.receiveShadow = true; g.name = 'verde-telhados'; cena.add(g); return g
}
