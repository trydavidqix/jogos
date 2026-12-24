// Escalar as raízes: mãos e pés alternados, com o corpo à frente da parede.
import { MathUtils } from 'three'
import { criarArticulacao } from '../heroi/articula.js'
import { PLANALTO, RAIZES, suave } from './plano.js'
const { sin, exp, PI } = Math, { lerp, smoothstep } = MathUtils

/** Face da frente das raízes na altura y. */
export const faceRaizes = (y) => PLANALTO.z + lerp(1.25, .1, suave(0, 1, (y - RAIZES.base + .5) / (RAIZES.topo - RAIZES.base + .75))) + .16

export function criarEscalada(heroi) {
  const corpo = criarArticulacao(heroi); let peso = 0
  return {
    restaurar: corpo.restaurar,
    animar(sobe, y, dt) {
      peso += (+sobe - peso) * (1 - exp(-dt * 12)); if (peso < .01) { corpo.esquecer(); return }
      const frente = faceRaizes(y) + .20, m = heroi.modelo.position, w = peso * (1 - smoothstep(y, RAIZES.topo - .7, RAIZES.topo - .05)); if (frente > m.z) m.z += (frente - m.z) * w
      corpo.guardar(); const f = y * 2 * PI / 1.05
      corpo.inclinar(corpo.tronco, .06 * peso, .10 * sin(f) * peso, .07 * sin(f) * peso); corpo.inclinar(corpo.pescoco, -.28 * peso)
      for (const { s, braco, manga, cotovelo, coxa, joelho, pe } of corpo.lados) {
        const alto = .5 + .5 * sin(f * s), perna = 1 - alto
        corpo.apontar(braco, s * .42, lerp(-.05, 1, alto), .75, peso, manga); corpo.apontar(cotovelo, -s * .08, lerp(.95, 1, alto), lerp(.55, .22, alto), peso)
        corpo.apontar(coxa, s * .42, lerp(-1, -.30, perna), lerp(.22, .85, perna), peso); corpo.apontar(joelho, s * .06, -1, lerp(-.12, -.30, perna), peso); corpo.apontar(pe, s * .2, -.35, 1, peso)
      }
      corpo.limitar(dt)
    },
  }
}
