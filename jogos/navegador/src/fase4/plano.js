// Fase 4, "Alto do Moinho → cozinha do moinho → Enseada da Lua": onde fica cada coisa.
// Fonte única para malha, física, plantas, água e construções, como em ../fase1/plano.js.
// Metros. +x leste, +z sul, y para cima. Anda-se quase sempre para norte (-z). A cozinha fica longe, em x = 300, dez vezes maior.
import { suave, ruido, ondas, perto } from '../fase1/plano.js'
export { suave, ruido, ondas, perto }
const { min, max, abs, hypot, sin, PI } = Math
export const mistura = (a, b, t) => a + (b - a) * t

export const LIMITES = { x0: -36, x1: 36, z0: -70, z1: 62 }
export const MAR = 0
export const COSTA = -58 // z onde a areia encontra o mar, a norte
export const INICIO = { x: 0, z: 56, rumo: PI } // rumo do modelo: PI = -z (norte)

// ---- Alto do Moinho
export const COLINA = { x: 0, z: 18, r: 30, y: 15, topo: 11 } // topo: raio plano em cima
/** Torre redonda. Porta a sul (entra-se), porta a norte (abre depois da cozinha). Eixo das pás a sul, no alto. */
export const MOINHO = { x: 0, z: 18, r: 3.6, alto: 11, eixo: 9.2, pas: 6.4 }
export const PORTA_SUL = { x: 0, z: 22.4 }
export const PORTA_NORTE = { x: 0, z: 13.4, rumo: PI }
/** Trilho de terra que sobe a colina às voltas. */
export const TRILHA = [[0, 60], [5, 52], [13, 45], [15, 35], [9, 28.5], [0, 26], [0, 22]]
export const TRILHA2 = [[0, 14], [0, 8.5]]
/** Beira norte de onde se salta para planar até à praia. */
export const MIRANTE = { x: 0, z: 7.6 }
export const VENTO = [{ x: 0, z: 0, r: 4.5, topo: 20 }, { x: 2, z: -11, r: 4.5, topo: 15 }]
export const ARGOLAS = [[0, 16.6, 2], [1, 16.2, -5], [2, 14, -12], [1, 10.6, -18], [0, 7, -23]].map(([x, y, z]) => ({ x, y, z }))
/** Oito moinhinhos de papel espalhados: apanhar é opcional. */
export const CATAVENTOS = [[-4, 50], [10, 50.5], [16.5, 39], [6, 30.5], [-7, 23], [6, 11.5], [-13, -26], [13, -40]].map(([x, z]) => ({ x, z }))
export const ARVORES = [[-14, 48, 1], [19, 53, 1.1], [-20, 36, 1.2], [23, 41, .9], [-25, 52, 1.1], [28, 28, 1.2], [-27, 22, 1], [-24, 5, 1.1], [26, 8, 1], [-28, -10, .9], [29, -14, 1.1], [-30, 36, 1.2], [31, 52, 1]].map(([x, z, t]) => ({ x, z, t, r: .45 * t }))

// ---- Cozinha do moinho, vista de um aviãozinho de brinquedo: 1 metro de verdade = 10 aqui
export const COZINHA = { x: 300, z: 0, y: 0, hx: 32, hz: 24, alto: 27 } // meia largura, meio fundo, altura do teto
const C = (o) => ({ ...o, x: COZINHA.x + o.x, z: COZINHA.z + o.z })
/** Móveis em caixas (centro no chão, meias medidas, y0 a y1). O tampo é y1; por baixo da mesa passa-se. */
export const MOVEIS = {
  mesa: C({ x: -8, z: 3, hx: 10, hz: 6, y0: 7.2, y1: 8 }), // quatro pés finos nos cantos
  bancada: C({ x: 2, z: -20.5, hx: 22, hz: 3.5, y0: 0, y1: 9 }), // encostada à parede norte, com a pia por baixo da janela
  fogao: C({ x: 27, z: -10, hx: 5, hz: 6.5, y0: 0, y1: 9.5 }), // ferro e azulejo, com chaminé até ao teto
  armario: C({ x: -28.5, z: -8, hx: 3.5, hz: 8, y0: 0, y1: 21 }), // louça atrás de vidro
  banco: C({ x: 11, z: 8, hx: 3, hz: 3, y0: 4.6, y1: 5.2 }), // três pés
  sacos: C({ x: 24, z: 17, hx: 6, hz: 5, y0: 0, y1: 7 }), // farinha
}
export const JANELA = C({ x: 2, y: 16.5, z: -24, larg: 16, alt: 11 }) // sol da tarde a entrar
export const RELOGIO = C({ x: -8, y: 19.5, z: -24, r: 2.6 })
/** Engrenagem-mãe, na parede leste: recebe as três peças e põe o moinho a rodar. */
export const ENGRENAGEM = C({ x: 31, y: 14, z: 8, r: 5.4, rumo: -PI / 2 })
/** Linha do trenzinho: volta fechada. Sobe por uma rampa de livros à mesa, passa a régua até à bancada e desce por outra rampa. */
export const TRILHO = [
  [22, .3, 9], [16, .3, 16], [4, .3, 19], [-10, .3, 19], [-21, .5, 16], [-25, 2.4, 9], [-22, 5.6, 3.5], [-17, 8.2, 2], [-9, 8.3, 3.5], [-2, 8.3, 1], [1, 8.4, -5], [2, 9.1, -12], [5, 9.3, -18.6],
  [12, 9.3, -20.4], [19, 9.3, -19.2], [20.6, 8.2, -13], [19.6, 4.6, -6], [20, 1.5, 0], [22.4, .4, 4.5],
].map(([x, y, z]) => [COZINHA.x + x, y, COZINHA.z + z])
export const ESTACAO = 0 // índice do ponto do TRILHO onde o comboio larga cada peça, ao pé da engrenagem
export const AVIAO = C({ x: -14, y: 14, z: 16, rumo: PI * .75 }) // onde o voo começa
/** Torrões de açúcar a voar: opcionais. */
export const TORROES = [[-14, 12, 3], [-8, 3.6, 3], [2, 12.5, -20], [24, 13, -8], [11, 8, 8], [-24, 23.4, -8], [20, 20, 14], [-20, 18, 14], [0, 22, 0], [2, 4, 10]].map(([x, y, z]) => C({ x, y, z }))
/** Buracos do rodapé e frestas de onde saem as traças de corda. */
export const TOCAS = [C({ x: -31, y: 24, z: 14 }), C({ x: 14, y: 25, z: -23 }), C({ x: -30, y: 1.5, z: 20 }), C({ x: 30, y: 24, z: -20 })]

// ---- Enseada da Lua
/** Quadrado de areia que se cava. n casas de `cel` metros, a partir do canto (x0, z0) para +x e +z. */
export const AREAL = { x0: -14.4, z0: -50.4, n: 96, cel: .3, funda: .75 } // funda: escavação máxima
export const NASCENTE = { x: -9, z: -22.6, r: 1.5 } // olho de água que nunca seca
/** Conchas que se enchem com a água, pela ordem da descida. A última dá força à roda do farol. */
export const CONCHAS = [{ x: 8.5, z: -29, r: 1.25 }, { x: -8.5, z: -38.5, r: 1.25 }, { x: 4, z: -47.6, r: 1.45 }]
/** Rochas do areal: não se cavam, obrigam a dar a volta. */
export const ROCHAS = [{ x: 0, z: -26.5, r: 1.5 }, { x: 4.4, z: -34, r: 1.7 }, { x: -3.6, z: -33, r: 1.4 }, { x: 11, z: -38.5, r: 1.6 }, { x: -1.6, z: -43, r: 1.6 }, { x: -11.4, z: -46, r: 1.5 }]
export const PA = { x: -5.5, z: -20.5 } // a pá de madeira espetada na areia
/** Torre branca num rochedo à beira-mar. A porta e a vigília ficam a sul. */
export const FAROL = { x: 8, z: -57, r: 2.6, y: 2.6, alto: 17 }
export const VIGILIA = { x: 6.4, z: -52.6, r: 1.3 }
export const LUA = { x: -.38, y: .30, z: -.87 } // direção da lua, sobre o mar

export const distTrilha = (x, z) => min(perto(TRILHA, x, z).d, perto(TRILHA2, x, z).d)
export const trilha = (x, z) => 1 - suave(.8, 2, distTrilha(x, z) + ruido(x * .9, z * .9) * .35)
export const naCozinha = (x) => x > COZINHA.x - 60
/** 1 na praia de areia, 0 na relva. */
export const areia = (x, z) => suave(-16, -21, z + ruido(x * .15, 4) * 2) * suave(27, 20, abs(x) + ruido(z * .12, 8) * 3)
/** Altura da areia por cavar: desce devagar da nascente para o farol. */
export const areal = (x, z) => mistura(3.3, 1.15, max(0, min(1, (-20 - z) / 30))) + ondas(x * .2, z * .2) * .05 + .018 * abs(x)

/** Altura do chão, sem contar o que o jogador cavou. */
export function altura(x, z) {
  if (naCozinha(x)) return COZINHA.y
  let y = 3.2 + ondas(x * .06, z * .06) * 1.1 + ondas(x * .22 + 7, z * .22) * .2
  // a colina: a sul sobe devagar, a norte acaba numa falésia
  const d = hypot(x - COLINA.x, z - COLINA.z), n = suave(12, 4, z) * suave(20, 9, abs(x))
  const cume = suave(mistura(COLINA.r, 15, n) + ruido(x * .15, z * .15) * 1.2 * suave(12, 16, d), COLINA.topo, d)
  y = mistura(y, COLINA.y + ondas(x * .1, z * .1) * .25 * suave(4, 9, d), cume)
  // o trilho corta a encosta com subida constante
  if (z > 20) { const t = perto(TRILHA, x, z), s = suave(.08, .78, t.t) * .35 + max(0, min(1, (t.t - .08) / .7)) * .65; y = mistura(y, mistura(3.2, COLINA.y, s), suave(5, 1.5, t.d)) }
  // praia a norte, em anfiteatro
  y = mistura(y, areal(x, z), suave(-13, -20, z) * suave(27, 20, abs(x)))
  // mata e dunas que fecham os lados
  const fora = max(abs(x) - 25, (z - 60) * 1.2)
  y += suave(0, 14, fora) * 8 * suave(COSTA - 4, COSTA + 10, z)
  // mar a norte e o rochedo do farol
  y = mistura(y, -3, suave(-51, -66, z + ruido(x * .1, 2) * 2))
  y = mistura(y, FAROL.y, suave(FAROL.r + 4.2, FAROL.r + 1.6, hypot(x - FAROL.x, (z - FAROL.z) * .95) + ruido(x * .5, z * .5) * .5))
  return y - trilha(x, z) * .08
}
export function normal(x, z, e = .35) {
  const nx = altura(x - e, z) - altura(x + e, z), nz = altura(x, z - e) - altura(x, z + e), m = hypot(nx, 2 * e, nz)
  return { x: nx / m, y: 2 * e / m, z: nz / m }
}
/** Altura do mar neste ponto, ou null em terra. A água dos canais vem do jogo. */
export const agua = (x, z) => !naCozinha(x) && z < COSTA + 14 && altura(x, z) < MAR ? MAR : null
