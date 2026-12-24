// Câmera da fase 1: baixa e perto, segue por trás com calma, desvia de troncos e do chão.
import * as T from 'three'
import { altura as alturaFase1 } from './plano.js'
const { sin, cos, min, max, exp, PI, atan2, abs } = Math
const dif = (a) => atan2(sin(a), cos(a))

/** teto(x, z): altura máxima da câmera ali, ou null a céu aberto. minimo: não chega mais perto por causa de troncos e pedras. solido(x, y, z): paredes de uma casa. */
export function criarCamera(tela, colisores, altura = alturaFase1, teto = null, minimo = .9, solido = null) {
  const cam = new T.PerspectiveCamera(42, 1, .12, 420), foco = new T.Vector3(), olho = new T.Vector3(), d = new T.Vector3()
  let az = 0, inc = .20, dist = 4.9, livre = 4.9, pausa = 0, inicio = true, sy = 0, fov = 42, arrasto = false
  const grossos = colisores.filter((c) => (c.r ?? max(c.hx, c.hz)) > .5 && c.y1 - c.y0 > 1.6)
  const girar = (x, y) => { az -= x; inc = min(1.15, max(-.22, inc + y)); pausa = 1.6 }
  tela.addEventListener('click', () => { if (document.pointerLockElement !== tela) tela.requestPointerLock?.()?.catch?.(() => {}) })
  tela.addEventListener('pointerdown', () => { arrasto = true; tela.focus() }); addEventListener('pointerup', () => { arrasto = false })
  addEventListener('pointermove', (e) => { if (document.pointerLockElement === tela) girar(e.movementX * .0024, e.movementY * .0020); else if (arrasto) girar(e.movementX * .0045, e.movementY * .0035) })
  tela.addEventListener('wheel', (e) => { e.preventDefault(); dist = min(7.5, max(2.4, dist * exp(e.deltaY * .0009))) }, { passive: false })
  const dentro = (x, y, z) => { if (y < altura(x, z) + .28 || solido?.(x, y, z)) return true; const tt = teto?.(x, z); if (tt != null && y > tt) return true; for (const c of grossos) { if (y > c.y1 || y < c.y0) continue; const a = x - c.x, b = z - c.z; if (c.r ? a * a + b * b < (c.r + .22) ** 2 : abs(a * cos(c.rot ?? 0) - b * sin(c.rot ?? 0)) < c.hx + .2 && abs(a * sin(c.rot ?? 0) + b * cos(c.rot ?? 0)) < c.hz + .2) return 2 } return false }
  return {
    cam, get az() { return az }, get dist() { return livre }, por(a, i = .2) { az = a; inc = i; inicio = true }, girar,
    atualizar(dt, m, modo, e) {
      if (e.olharX || e.olharY) girar(e.olharX * dt * 2.6, e.olharY * dt * 1.7)
      pausa = max(0, pausa - dt); const voa = modo === 'planar', sobe = modo === 'escalar'
      if (!pausa && (m.velocidade > .5 || voa || sobe)) { const q = dif(m.angulo + PI - az); if (abs(q) < 2.5) az += q * (1 - exp(-dt * (voa ? 1.7 : .28 + .20 * m.velocidade * abs(sin(q))))); inc += ((voa ? .30 : sobe ? .05 : e.inclina ?? .20) - inc) * (1 - exp(-dt * .9)) }
      const k = inicio ? 1 : 1 - exp(-dt * 11); sy = inicio ? m.pos.y : sy + (m.pos.y - sy) * (1 - exp(-dt * (m.noChao ? 7 : 12)))
      foco.lerp(d.set(m.pos.x + m.vx * .10, sy + 1.22, m.pos.z + m.vz * .10), k)
      const quer = dist * (voa ? 1.45 : 1) + min(1, m.velocidade / 5) * .45; d.set(sin(az) * cos(inc), sin(inc), cos(az) * cos(inc)); let l = quer
      for (let i = 1; i <= 16; i++) { const t = quer * i / 16; if (t > l && l < quer) break; const toca = dentro(foco.x + d.x * t, foco.y + d.y * t, foco.z + d.z * t); if (toca) { const p = t - quer / 16 - .1; if (toca !== 2 || minimo <= .9) { l = max(.9, min(l, p)); break } l = min(l, max(minimo, p)) } }
      livre = inicio || l < livre ? l + (livre - l) * (inicio ? 0 : exp(-dt * 18)) : livre + (l - livre) * (1 - exp(-dt * 2.2))
      olho.copy(foco).addScaledVector(d, livre); olho.y = max(olho.y, altura(olho.x, olho.z) + .3); cam.position.copy(olho)
      // o menino fica um pouco abaixo do centro
      cam.lookAt(foco.x, foco.y + .34 + (livre < 2.5 ? .1 : 0), foco.z)
      const f = 42 + (voa ? 9 : min(1, max(0, m.velocidade - 2.4) / 2) * 3.5); fov += (f - fov) * (1 - exp(-dt * 4)); if (abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix() }
      cam.updateMatrixWorld(); inicio = false
    },
  }
}
