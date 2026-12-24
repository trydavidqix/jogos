// Fase 2, "Bosque de Âmbar → Gruta das Correntes": onde fica cada coisa e a altura do chão.
// Fonte única para malha, física, plantas, água e construções, como em ../fase1/plano.js.
// Metros. +x leste, +z sul, y para cima. O sol está baixo a oeste, sobre o mar.
import { suave, ruido, ondas, perto } from '../fase1/plano.js'
export { suave, ruido, ondas, perto }
const { min, max, abs, hypot, PI } = Math
const mistura = (a, b, t) => a + (b - a) * t

export const LIMITES = { x0: -42, x1: 40, z0: -74, z1: 62 } // depois disto o jogador não passa
export const MAR = 0
export const COSTA = -46 // x onde a terra encontra o mar
export const INICIO = { x: 0, z: 55, rumo: PI } // rumo do modelo: 0 = +z, PI = -z (norte)
/** Acampamento abandonado dos vigias: três barracas, fogueira apagada, mesa de mapas. */
export const CLAREIRA = { x: 0, z: 38, r: 9, y: 2.6 }
/** Três lanternas para acender com F. y = chão. */
export const LANTERNAS = [{ x: -15, z: 29 }, { x: 14, z: 24 }, { x: -3, z: 13.5 }]
/** Lagoa funda: quem cai volta à margem. */
export const LAGOA = { x: -1, z: -3, rx: 17, rz: 10, nivel: 1.6 }
/** Folhas de nenúfar para atravessar a saltar. y = topo. As marcadas afundam devagar com peso e voltam. */
export const NENUFARES = [
  { x: -2.5, z: 5.6, r: 1.25, y: 1.72 }, { x: -.4, z: 2.6, r: 1.15, y: 1.72, afunda: true }, { x: -2.6, z: -.4, r: 1.35, y: 1.72 },
  { x: -.6, z: -3.5, r: 1.15, y: 1.72, afunda: true }, { x: -2.8, z: -6.5, r: 1.3, y: 1.72 }, { x: -4.2, z: -9.6, r: 1.15, y: 1.72, afunda: true },
]
/** Cogumelos que lançam para cima. y = topo do chapéu, impulso = altura extra ganha. Sobem até ao toco. */
export const COGUMELOS = [{ x: -5.2, z: -21.5, r: 1.15, y: 3.4, impulso: 2.6 }, { x: -7.3, z: -24.6, r: 1.2, y: 5.2, impulso: 3 }, { x: -8.6, z: -28, r: 1.25, y: 7.1, impulso: 3 }]
/** Toco do salgueiro que deu a resina: o cristal com o remo está em cima. */
export const TOCO = { x: -13.5, z: -29, r: 4.2, y: 8.6 }
export const CRISTAL = { x: -14.5, z: -29.4, y: 8.6 }
export const PLANALTO = { z: -42, y: 11 }
export const CASCATA = { x: 12, z: -42.4, largura: 5.4, topo: 11.2, base: 2.2 }
/** Pedras do poço até à passagem atrás da queda. */
export const PEDRAS = [{ x: 9.2, z: -36.6, r: .8, y: 2.5 }, { x: 10.6, z: -38.6, r: .75, y: 2.6 }, { x: 11.8, z: -40.6, r: .8, y: 2.65 }]
/** Gruta: corredor cavado no planalto. O teto é uma malha à parte; aqui só há chão e paredes. */
export const GRUTA = { linha: [[12, -42], [12, -52], [6, -60], [-4, -64], [-20, -64], [-31, -60]], chao: 2.7, teto: 9 }
export const larguraGruta = (t) => 2.6 + 3.6 * suave(.3, .5, t) - 1.2 * suave(.72, .95, t)
/** Fenda com correnteza que corta a gruta, entre x0 e x1. Só se passa pela ponte. */
export const FENDA = { x0: -16.5, x1: -10, fundo: -2.2, agua: -.7 }
/** Roda que baixa a ponte: segurar F. */
export const RODA = { x: -5.5, z: -67.2, y: 2.7, rumo: 0 }
/** Ponte de tábuas, dobradiça a leste. aberta = deitada sobre a fenda. */
export const PONTE = { x: -13.25, z: -64, comprimento: 7.6, largura: 2.2, y: 2.78 }
/** Fim: varanda de pedra aberta para o mar. */
export const MIRANTE = { x: -33, z: -59, r: 4.5, y: 2.7 }
/** Bolhas de resina que brilham (opcionais, 12). y = altura do centro. */
export const RESINAS = [[-8, 44, 3.6], [8, 33, 3.5], [-20, 22, 3.8], [19, 17, 3.6], [-.4, 2.6, 2.9], [-.6, -3.5, 2.9], [-7.3, -24.6, 7.4], [-8.6, -28, 9.6], [18, -30, 3.6], [7, -57, 3.8], [1, -66, 3.8], [-25, -62.6, 3.8]].map(([x, z, y]) => ({ x, y, z }))
export const TRILHA = [[0, 60], [0, 46], [-3, 38], [-10, 31], [-4, 24], [7, 23], [3, 17], [-2.5, 9]]
/** Segunda parte da trilha, na outra margem. */
export const TRILHA2 = [[-4.2, -13], [-4.6, -19], [0, -28], [6, -34], [9, -36.5]]
export const RIACHO = [[12, -40], [13, -32], [9, -22], [5, -12], [-4, -2], [-18, 0], [-32, 4], [-50, 6]]
/** Árvores gigantes (raio do tronco no chão). Obstáculos para a física, a mata e a câmera. */
export const GIGANTES = [
  { x: -10, z: 52, r: 1.4 }, { x: 11, z: 50, r: 1.6 }, { x: -20, z: 38, r: 1.8 }, { x: 19, z: 36, r: 1.7 }, { x: -23, z: 25, r: 1.5 }, { x: 24, z: 22, r: 1.8 },
  { x: -12, z: 18, r: 1.5 }, { x: 13, z: 12, r: 1.6 }, { x: 26, z: 5, r: 1.8 }, { x: -25, z: 12, r: 1.6 }, { x: 23, z: -13, r: 1.7 }, { x: -24, z: -14, r: 1.7 },
  { x: 2, z: -20, r: 1.3 }, { x: 20, z: -27, r: 1.6 }, { x: -24, z: -30, r: 1.9 }, { x: 0, z: -37, r: 1.4 }, { x: 24, z: -38, r: 1.6 }, { x: -9, z: -38, r: 1.3 },
  { x: 34, z: 14, r: 1.7 }, { x: 34, z: -20, r: 1.6 }, { x: -33, z: 30, r: 1.5 }, { x: -34, z: -22, r: 1.5 },
]

/** 1 no meio da trilha, 0 fora dela. */
export const distTrilha = (x, z) => min(perto(TRILHA, x, z).d, perto(TRILHA2, x, z).d)
export const trilha = (x, z) => 1 - suave(.7, 1.9, distTrilha(x, z) + ruido(x * .9, z * .9) * .35)
/** Altura da água do riacho no ponto t (0 no poço, 1 no mar). */
export const nivelRiacho = (t) => mistura(2.2, LAGOA.nivel, suave(.05, .4, t)) * (1 - suave(.75, 1, t)) + MAR
export const larguraRiacho = (t) => 1.9 + 2.2 * (1 - suave(0, .1, t)) + .9 * suave(.75, 1, t)
/** Menos de 1 dentro da lagoa. */
export const naLagoa = (x, z) => hypot((x - LAGOA.x) / LAGOA.rx, (z - LAGOA.z) / LAGOA.rz) + ruido(x * .18, z * .18) * .07
/** Dentro da gruta: { d, t, l } com l = meia largura; d < l é chão. */
export const naGruta = (x, z) => { const r = perto(GRUTA.linha, x, z); return { ...r, l: larguraGruta(r.t) } }
/** Há teto por cima deste ponto? (câmera e luz) */
export const coberto = (x, z) => { const g = naGruta(x, z); return z < PLANALTO.z - .6 && g.d < g.l + 1 && x > MIRANTE.x + 3.5 }

/** Meio do ribeiro de cima: vem de leste e só cruza a gruta por cima do teto, junto à queda. */
export const ribeiro = (z) => CASCATA.x + 10 * suave(PLANALTO.z - 1.5, PLANALTO.z - 9, z)

/** Altura do chão. */
export function altura(x, z) {
  let y = 2.6 + ondas(x * .06 + 20, z * .06) * 1.3 + ondas(x * .21, z * .21 + 3) * .28
  const beira = PLANALTO.z + ruido(x * .16, 8) * 1 * suave(3, 9, abs(x - CASCATA.x))
  y = mistura(y, PLANALTO.y + ondas(x * .09, z * .09) * .6, suave(beira + .5, beira - .8, z))
  // mata que fecha o vale, menos a oeste, onde está o mar
  const fora = max(z - LIMITES.z1, x - LIMITES.x1 + 8, LIMITES.z0 - z)
  y += suave(0, 26, fora) * 13 + suave(-6, 6, fora) * 1.2
  y = mistura(y, CLAREIRA.y + ondas(x * .3, z * .3) * .07, suave(CLAREIRA.r + 7, CLAREIRA.r - 1, hypot(x - CLAREIRA.x, z - CLAREIRA.z)))
  // mar a oeste: areia ao sul, falésia junto ao mirante
  const beiraMar = x + ruido(z * .07, 4) * 2, areia = suave(COSTA + 12, COSTA - 6, beiraMar), falesia = suave(-38, -40.5, beiraMar), aSul = suave(-46, -36, z)
  y = mistura(y, -2.6, mistura(falesia, areia, aSul))
  if (z > PLANALTO.z - 1) {
    const k = naLagoa(x, z)
    y = mistura(y, LAGOA.nivel + .35, suave(1.28, 1.04, k) * .9)
    const r = perto(RIACHO, x, z), l = larguraRiacho(r.t), n = nivelRiacho(r.t)
    y = mistura(y, max(min(y, n + .55), n - .1), suave(l + 3.2, l + .4, r.d) * .85)
    y = mistura(y, n - .62 - .12 * ondas(x * .8, z * .8), suave(l + .5, l - .9, r.d))
    y = mistura(y, LAGOA.nivel - 2.1, suave(1.02, .8, k))
  } else {
    const d = abs(x - ribeiro(z))
    y = mistura(y, CASCATA.topo - .75, suave(CASCATA.largura * .5 + 1.2, CASCATA.largura * .5 - .6, d))
  }
  // gruta cavada no planalto e varanda sobre o mar
  const g = naGruta(x, z), chao = GRUTA.chao + ondas(x * .5, z * .5) * .1
  if (z < PLANALTO.z + 1.6) y = mistura(y, chao, suave(g.l + 1.4, g.l + .5, g.d) * suave(PLANALTO.z + 1.4, PLANALTO.z + .2, z))
  y = mistura(y, chao, suave(MIRANTE.r + .8, MIRANTE.r - .2, hypot(x - MIRANTE.x, z - MIRANTE.z)))
  // a varanda abre em leque para o mar
  const leque = suave(-36.9, -38.3, x) * suave(1.4, -1.4, abs(z - MIRANTE.z) - 4 - max(0, MIRANTE.x - x) * .9)
  y = min(y, mistura(y, -2.6, leque))
  if (g.d < g.l + 2 && z < -50) y = mistura(y, FENDA.fundo, suave(FENDA.x0 - .3, FENDA.x0 + .3, x) * suave(FENDA.x1 + .3, FENDA.x1 - .3, x) * suave(g.l + 1.6, g.l + .6, g.d))
  return y - trilha(x, z) * .09
}
export function normal(x, z, e = .35) {
  const nx = altura(x - e, z) - altura(x + e, z), nz = altura(x, z - e) - altura(x, z + e), ny = 2 * e, m = hypot(nx, ny, nz)
  return { x: nx / m, y: ny / m, z: nz / m }
}
/** Altura da água neste ponto, ou null se é terra seca. */
export function agua(x, z) {
  const y = altura(x, z)
  if (x > FENDA.x0 - .4 && x < FENDA.x1 + .4 && z < -50 && y < FENDA.agua) return FENDA.agua
  if (z > PLANALTO.z - 1) {
    if (naLagoa(x, z) < 1.05 && y < LAGOA.nivel) return LAGOA.nivel
    const r = perto(RIACHO, x, z), n = nivelRiacho(r.t); if (r.d < larguraRiacho(r.t) + 1 && y < n) return n
  } else if (abs(x - ribeiro(z)) < CASCATA.largura && y < CASCATA.topo - .25 && y > CASCATA.topo - 1.6 && naGruta(x, z).d > naGruta(x, z).l + 1) return CASCATA.topo - .25
  return x < COSTA + 14 && y < MAR ? MAR : null
}
/** Funda demais para andar: a física devolve o jogador à margem. */
export const funda = (x, z) => { const a = agua(x, z); return a != null && a - altura(x, z) > .95 }
