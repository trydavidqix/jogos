// Fase 3, "Catedral de Nácar → Fenda das Medusas → Santuário da Guardiã": onde fica cada coisa.
// Fonte única para malha, física, corais, água e construções, como em ../fase1/plano.js.
// Metros. +x leste, +z sul, y para cima. A superfície do mar é y = 0; nada-se quase sempre para norte (-z).
import { suave, ruido, ondas, perto } from '../fase1/plano.js'
export { suave, ruido, ondas, perto }
const { min, max, abs, hypot, sin, PI } = Math
export const mistura = (a, b, t) => a + (b - a) * t

export const LIMITES = { x0: -26, x1: 26, z0: -90, z1: 60 }
export const MAR = 0
export const TETO_NADO = -1.3 // no mar aberto, os pés não passam daqui para cima
export const INICIO = { x: 0, y: -4, z: 53, rumo: PI } // rumo do modelo: PI = -z (norte)

/** Nave de arcos de nácar, caída no fundo do recife. Corredor livre: |x| < 6. */
export const CATEDRAL = { x: 0, z0: 32, z1: 4, meia: 8.5, chao: -14, alto: 12 }
/** z de cada par de arcos. Os dois últimos estão partidos. */
export const ARCOS = [31, 26.5, 22, 17.5, 13, 8.5]
/** Concha gigante com a pérola de nácar. Abre e fecha: só se toca a pérola quando está aberta. */
export const CONCHA = { x: 0, z: 9.5, y: -13.9, r: 2.1, ciclo: 5 }
export const conchaAberta = (t) => suave(-.15, .45, sin(t * 2 * PI / CONCHA.ciclo)) // 0 fechada, 1 aberta
export const PEROLA_NACAR = { x: 0, y: -12.7, z: 9.5 }

/** Desfiladeiro que serpenteia para norte. meia largura em larguraFenda(t). */
export const FENDA = { linha: [[0, 3], [5, -6], [-5, -17], [5, -28], [0, -40]], chao: -20, topo: -4 }
export const larguraFenda = (t) => 4.6 + 1.8 * sin(t * PI * 3) ** 2 + 2.6 * suave(.86, 1, t)
/** Medusas que sobem e descem. Tocar empurra com suavidade, sem castigo. */
export const MEDUSAS = [[3, -3, .8], [5, -7.5, 1.1], [.5, -11, .9], [-4.5, -14, 1.2], [-6, -19, .9], [-1, -21.5, 1.1], [3.5, -25, .9], [6, -29.5, 1.2], [2.5, -33, .9], [-2, -36, 1]]
  .map(([x, z, r], i) => ({ x, z, r, y0: -18.2, y1: -9.5, ciclo: 9 + (i % 3) * 1.7, fase: i * 1.9 }))
export const medusaY = (m, t) => mistura(m.y0, m.y1, .5 + .5 * sin(t * 2 * PI / m.ciclo + m.fase))
/** Correntes que ajudam a avançar. Fracas: também se nada contra elas. */
export const CORRENTES = [{ de: [4.6, -13, -8], ate: [-4.2, -14, -15.5], r: 2, forca: 1.1 }, { de: [-3, -14, -20.5], ate: [4.6, -13, -27], r: 2, forca: 1.1 }]
export const PEROLA_FOGO = { x: 0, y: -17.6, z: -41.5 }

/** Portão do templo: abre com as duas pérolas nos encaixes. */
export const PORTAO = { x: 0, z: -52, meia: 2.6, chao: -13, alto: 4.6 }
/** Sala com ar preso sob a cúpula. A água só chega a `agua`; entra-se a nadar e sai-se a andar por uma rampa. */
export const SALA = { x: 0, z0: -53, z1: -88, meia: 13, chao: -7.4, agua: -8.2, teto: 2.6, rampa: [-54, -61] }
/** Tanque da raia, no fundo da sala, com o altar à frente (sul). */
export const TANQUE = { x: 0, z: -79.5, r: 5, fundo: -11 }
export const ALTAR = { x: 0, z: -73.4, y: -7.4, r: 1.7 }
/** Bomba de bronze com mangueira: F pega e larga o jato. */
export const BOMBA = { x: 3.6, z: -63.5, y: -7.4 }
/** Mosaicos cobertos de lodo. (x, y, z) = centro; rumo = para onde o desenho olha (0 = +z). */
export const MOSAICOS = [
  { x: -12.6, y: -4.6, z: -67.5, larg: 6, alt: 4, rumo: PI / 2 }, // a escuna na noite da tempestade
  { x: 12.6, y: -4.6, z: -67.5, larg: 6, alt: 4, rumo: -PI / 2 }, // o farol a dar a sua luz à rede
  { x: 0, y: -3.2, z: -87.5, larg: 9, alt: 5, rumo: 0 }, // a raia no meio dos oito guardiões
]
/** Pérolas miúdas, opcionais. */
export const MIUDAS = [[-7, -5, 44], [8, -7, 38], [0, -5, 26.5], [-5.6, -11, 20], [5.6, -8, 13], [4.8, -16, -6], [-7, -11, -17], [0, -18.5, -22], [6.5, -9, -28], [-6, -15, -42], [-8, -6.4, -61], [9, -6.4, -78]].map(([x, y, z]) => ({ x, y, z }))

/** Distância ao meio da fenda e meia largura ali. */
export const naFenda = (x, z) => { const r = perto(FENDA.linha, x, z); return { ...r, l: larguraFenda(r.t) } }
export const naSala = (x, z) => abs(x - SALA.x) < SALA.meia && z < SALA.z0 && z > SALA.z1
/** Altura da água ali: o mar, ou o nível preso dentro da sala. */
export const nivel = (x, z) => naSala(x, z) ? SALA.agua : MAR

export function altura(x, z) {
  const rug = ondas(x * .17, z * .17) * .55 + ondas(x * .5 + 9, z * .5) * .13
  // encosta do recife que desce até à catedral, com recantos dos lados
  let y = mistura(-7.5, CATEDRAL.chao, suave(50, 31, z)) + rug * suave(5, 10, abs(x))
  y += suave(9, 24, abs(x) + ruido(z * .13, 2) * 2.5) * 9.5 // paredes do vale
  y += suave(52, 60, z) * 5
  // desfiladeiro cortado no recife
  const f = naFenda(x, z), dentro = suave(f.l + 2.2, f.l - .2, f.d + ruido(x * .3, z * .3) * .7)
  const fora = mistura(y, FENDA.topo + ondas(x * .1, z * .1) * 1.5, suave(6, -3, z))
  y = mistura(fora, min(fora, FENDA.chao + rug * .5 + 6 * suave(-4, 4, z)), dentro)
  // largo diante do templo, a subir até ao portão
  const largo = suave(11, 7, abs(x)) * suave(-37, -41, z), rampa = mistura(FENDA.chao, PORTAO.chao, suave(-42, -50, z))
  if (z < -36 && z > SALA.z0) y = mistura(y, rampa + rug * .3 * suave(3, 6, abs(x)), largo)
  if (z <= SALA.z0 + .5) {
    const s = suave(SALA.meia + 1.6, SALA.meia + .6, abs(x)) * suave(SALA.z1 - 1.6, SALA.z1 - .6, z)
    let c = mistura(PORTAO.chao, SALA.chao, suave(SALA.rampa[0], SALA.rampa[1], z))
    c = mistura(c, SALA.chao, suave(4.5, 5.5, abs(x)) * suave(-54, -55, z)) // passeios dos dois lados da rampa
    c = mistura(c, TANQUE.fundo, suave(TANQUE.r + .15, TANQUE.r - .5, hypot(x - TANQUE.x, z - TANQUE.z)))
    y = mistura(max(y, -3), c, s)
  }
  return y
}
export function normal(x, z, e = .35) {
  const a = altura(x - e, z) - altura(x + e, z), c = altura(x, z - e) - altura(x, z + e), m = hypot(a, 2 * e, c)
  return { x: a / m, y: 2 * e / m, z: c / m }
}
