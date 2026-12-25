// O guardião de cada ilha, em ponto pequeno, sentado perto do fogão à espera do prato.
import * as T from 'three'
import { CASAS } from './ilhas.js'
const { sin, cos, PI, exp } = Math

async function fazer(id, mats) {
  if (id === 'forte') { const { criarTenaz } = await import('../fase5/tenaz.js'); return criarTenaz() }
  if (id === 'valdora') {
    const [{ criarMatsPecas }, { prepararGatos }] = await Promise.all([import('../fase6/pecas/base6.js'), import('../fase6/pecas/gatos.js')]), gatos = prepararGatos(T, criarMatsPecas(T, mats)), grupo = new T.Group()
    const l = [[3, 'reta', 0, 0, .3], [2, 'reta', 1, .75, -.5], [3, 'L', 2, -.8, .2]].map(([n, f, c, x, z]) => { const q = gatos(n, f, c); q.grupo.position.set(x, 0, z); grupo.add(q.grupo); return q }); return { grupo, atualizar: (t, dt, e) => l.forEach((q, i) => q.atualizar(t + i * 1.7, dt, e)) }
  }
  if (id === 'floresta') { const [a, b] = await Promise.all([import('../fase7/pecas/base7.js'), import('../fase7/pecas/cervo.js')]); return b.prepararCervo(T, a.criarMatsFase7(T, mats))() }
  if (id === 'forja') { const [a, b] = await Promise.all([import('../fase8/pecas/base8.js'), import('../fase8/pecas/brasa.js')]); return b.prepararBrasa(T, a.criarMatsFase8(T, mats))() }
  if (id === 'geada') { const [a, b] = await Promise.all([import('../fase9/pecas/base9.js'), import('../fase9/pecas/lobo.js')]); return b.prepararLobo(T, a.criarMatsFase9(T, mats))() }
  if (id === 'celeste') { const [a, b] = await Promise.all([import('../fase10/pecas/base10.js'), import('../fase10/pecas/criaturas.js')]); return b.prepararSerpe(T, a.criarMatsFase10(T, mats))() }
  const { criarMandibula } = await import('../fase11/mandibula.js'); return criarMandibula()
}

/** { grupo, colisor, atualizar(t, dt, pos do menino, contente) } */
export async function criarMorador(id, mats, piso) {
  const [x, z, a, e] = CASAS[id].morador, y = piso(x, z) ?? 0, m = await fazer(id, mats), grupo = new T.Group(), foco = new T.Vector3(), inv = new T.Matrix4(), casa = new T.Matrix4()
  m.grupo.updateMatrixWorld(true); casa.copy(m.grupo.matrixWorld)
  // o Tenaz vem no sítio da torre dele: volta à origem
  if (id === 'forte') { const d = new T.Group(); d.matrixAutoUpdate = false; d.matrix.copy(casa).invert(); d.add(m.grupo); grupo.add(d) } else grupo.add(m.grupo)
  grupo.position.set(x, y, z); grupo.rotation.y = a; grupo.scale.setScalar(e); grupo.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true })
  const pts = Array.from({ length: 42 }, () => new T.Vector3()); let festa = 0
  return {
    grupo, colisor: { x, z, r: id === 'celeste' ? .9 : id === 'valdora' ? 1 : 1.15, y0: y, y1: y + 2 },
    atualizar(t, dt, p, contente = false) {
      festa += ((contente ? 1 : 0) - festa) * (1 - exp(-dt * 4)); const pulo = festa * Math.abs(sin(t * 5)) * .16; grupo.position.y = y + pulo + (id === 'forte' ? .86 : 0)
      foco.set(p.x, p.y + 1, p.z); const est = { fase: 'descansa', t: 0, solto: 1, pisadas: 3, foco }
      if (id === 'forte') { grupo.updateMatrixWorld(true); foco.applyMatrix4(inv.copy(grupo.matrixWorld).invert()).applyMatrix4(casa); m.atualizar(t, dt, { feitos: new Set(), solta: 1 }, foco) }
      else if (id === 'ecos') m.atualizar(t, dt, { fase: 'dorme', travas: 3 })
      else if (id === 'celeste') {
        // enrolada em si mesma, com a cabeça erguida e virada para o menino
        for (let k = 0; k < pts.length; k++) { const v = k / (pts.length - 1), w = max0(1 - v * 4), g = v * 2 * PI * 1.35 + 1.2, r = 1.9 + 1.3 * v; pts[k].set(sin(g) * r * (1 - w), .8 + 3.4 * w * w * (3 - 2 * w) + .14 * sin(t * 1.2 - v * 8), cos(g) * r * (1 - w) + w * 2.2) }
        if (m.rasto) m.rasto.grupo.visible = false; m.atualizar(t, dt, { pontos: pts, solto: 1 })
      } else m.atualizar(t, dt, est)
    },
  }
}
const max0 = (v) => v > 0 ? v : 0
