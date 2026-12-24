// Fase 5, "Forte da Ressaca": onde fica cada coisa.
// Fonte única para malha, física, água e construções, como em ../fase1/plano.js.
// Metros. +x leste, +z sul, y para cima. A baía é uma ferradura: a fuga dá a volta e o polvo nada no meio, sempre à vista.
import { suave, ruido, ondas, perto } from '../fase1/plano.js'
export { suave, ruido, ondas, perto }
const { min, max, abs, hypot, sin, cos, atan2, floor, PI } = Math
export const mistura = (a, b, t) => a + (b - a) * t

export const LIMITES = { x0: -135, x1: 115, z0: -300, z1: 92 }
export const MAR = 0
export const INICIO = { x: 0, z: 78, rumo: PI } // rumo do modelo: PI = -z (norte)
export const BAIA = { x: -8, z: -165 } // centro da água onde o polvo dorme

// ---- Vila do cais: ilhota de chegada, a pé
export const ILHOTA = { x: 0, z: 58, r: 27, y: 2.2 }
export const TRILHA = [[0, 82], [-3, 72], [4, 62], [2, 52], [0, 42], [0, 34]]
export const MOLINETE = { x: 0, z: 30, r: 1.5 } // roda grande de ferro e madeira na ponta do cais; F aqui começa a fuga
export const CASAS = [{ x: -13, z: 62, rot: .5 }, { x: 13, z: 66, rot: -.6 }, { x: -12, z: 47, rot: 1.2 }, { x: 14, z: 48, rot: -1.1 }]
/** Oito conchas-moeda da vila e da fuga: apanhar é opcional. As da fuga estão em TESOUROS. */
export const CONCHINHAS = [[-7, 70], [8, 57], [-6, 53], [7, 41]].map(([x, z]) => ({ x, z }))

// ---- A fuga: caminho medido em metros (s). Meia largura útil MEIA; o jogo soma o desvio lateral.
export const MEIA = 2.3
const PONTOS = [[0, 2.2, 27], [0, 2.2, 6], [0, 2.2, -22], [5, 2.2, -48], [18, 2.6, -74], [35, 3.4, -98], [52, 3.8, -124], [62, 4, -152], [62, 4, -182], [50, 3.4, -210], [30, 3, -231], [6, 3.6, -245], [-20, 6.5, -252], [-46, 11, -248], [-68, 14, -232], [-81, 14, -207], [-84, 14, -178], [-77, 14, -151], [-62, 14, -131], [-41.4, 14, -117.6]]
const PASSOS = 40, tab = [] // tabela por comprimento
{
  const c = (a, b, d, e, t) => .5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t ** 3), n = PONTOS.length
  let s = 0, ant = null
  for (let i = 0; i < n - 1; i++) for (let k = i ? 1 : 0; k <= PASSOS; k++) {
    const q = [PONTOS[max(0, i - 1)], PONTOS[i], PONTOS[i + 1], PONTOS[min(n - 1, i + 2)]], p = [0, 1, 2].map((e) => c(q[0][e], q[1][e], q[2][e], q[3][e], k / PASSOS))
    if (ant) s += hypot(p[0] - ant[0], p[2] - ant[2]); tab.push([s, ...p]); ant = p
  }
}
export const FIM = tab.at(-1)[0] // comprimento da fuga
/** Ponto do caminho a s metros do começo. rumo: para onde se corre. lado: desvio para a direita de quem corre. */
export function fuga(s, lado = 0) {
  s = max(0, min(FIM, s)); let a = 0, b = tab.length - 1
  while (b - a > 1) { const m = (a + b) >> 1; if (tab[m][0] <= s) a = m; else b = m }
  const A = tab[a], B = tab[b], t = (s - A[0]) / (B[0] - A[0] || 1), dx = B[1] - A[1], dz = B[3] - A[3], l = hypot(dx, dz) || 1
  return { x: mistura(A[1], B[1], t) - dz / l * lado, y: mistura(A[2], B[2], t), z: mistura(A[3], B[3], t) + dx / l * lado, rumo: atan2(dx, dz), inclina: atan2(B[2] - A[2], l) }
}
/** s e desvio do ponto do caminho mais perto de (x, z). */
export function pertoFuga(x, z) {
  let m = 1e9, s = 0, i0 = 0; for (let i = 0; i < tab.length; i++) { const d = (x - tab[i][1]) ** 2 + (z - tab[i][3]) ** 2; if (d < m) { m = d; s = tab[i][0]; i0 = i } }
  return { d: Math.sqrt(m), s, y: tab[i0][2] }
}
/** Trechos da fuga, em metros. camera: 'frente' = o menino corre para a câmera e vê-se o polvo atrás; 'costas' = normal. */
export const TRECHOS = [
  { id: 'cais', de: 0, ate: 71.7, camera: 'frente' }, // cais de pedra, com redes e caixotes
  { id: 'passadico', de: 71.7, ate: 124.8, camera: 'costas' }, // tábuas sobre estacas, a partir
  { id: 'escuna', de: 127.8, ate: 168.8, camera: 'costas' }, // convés do primeiro navio
  { id: 'galeao', de: 172.8, ate: 226.6, camera: 'costas' }, // navio grande encalhado, com velas rasgadas
  { id: 'chata', de: 230.6, ate: 263.6, camera: 'costas' }, // barcaça de barris
  { id: 'destrocos', de: 263.6, ate: 309.8, camera: 'costas' }, // jangadas e pedaços de casco
  { id: 'rampa', de: 309.8, ate: 372.2, camera: 'costas' }, // rampa de pedra do forte
  { id: 'muralha', de: 372.2, ate: 485.5, camera: 'frente' }, // adarve com ameias
  { id: 'ponte', de: 485.5, ate: FIM, camera: 'costas' }, // ponte levadiça até à torre
]
/** Vãos sem chão: saltam-se. */
export const VAOS = [[97.1, 99.7], [124.8, 127.8], [168.8, 172.8], [226.6, 230.6], [245.1, 247.7], [272.8, 275.8], [287.8, 291], [299.4, 302], [423.1, 426.1], [497.1, 500.5]]
/** Obstáculos. saltar: baixo e a toda a largura; deslizar: passa-se por baixo; desviar: ocupa `larg` metros em `lado`. */
export const OBSTACULOS = [
  [20.8, 'desviar', -1.1, 2.4], [34.7, 'saltar'], [48.6, 'desviar', 1.1, 2.4], [62.4, 'deslizar'], [85.5, 'desviar', -1, 2.4], [112.1, 'saltar'],
  [139.9, 'deslizar'], [154.9, 'desviar', 1.1, 2.4], [186.1, 'saltar'], [200, 'deslizar'], [213.9, 'desviar', -1.1, 2.4], [238.1, 'saltar'], [259.4, 'desviar', 1, 2.4],
  [323.7, 'desviar', -1.1, 2.4], [339.9, 'saltar'], [357.2, 'desviar', 1.1, 2.4], [388.4, 'saltar'], [403.4, 'deslizar'], [441.6, 'desviar', -1, 2.4], [457.8, 'deslizar'], [474, 'saltar'],
].map(([s, tipo, lado = 0, larg = MEIA * 2]) => ({ s, tipo, lado, larg }))
/** Tentáculos que batem no chão: a sombra avisa 1,1 s antes. lado: onde caem. */
export const GOLPES = [[76.3, .9], [106.4, -.9], [146.8, -1], [161.8, .9], [193.1, 1], [220.8, .8], [251.4, -.9], [281.6, .8], [316.7, 1], [331.8, .9], [349.1, -1], [380.3, .9], [396.5, -.9], [412.7, 1], [449.7, .9], [465.9, -1], [490.1, .8]].map(([s, lado]) => ({ s, lado, r: 1.15 }))
/** Pontos para onde se volta quando o polvo apanha o menino. */
export const VOLTAS = [0, 71.7, 127.8, 172.8, 230.6, 263.6, 309.8, 372.2, 430, 485.5]
/** Conchinhas da fuga, em arcos por cima dos saltos e a marcar o lado seguro. */
export const TESOUROS = [[20.8, 1.1], [48.6, -1.1], [98.6, 0, 1.5], [126.6, 0, 1.6], [154.9, -1.1], [171.1, 0, 1.7], [213.9, 1.1], [228.9, 0, 1.7], [274.5, 0, 1.5], [323.7, 1.1], [357.2, -1.1], [424.8, 0, 1.6], [441.6, 1], [499, 0, 1.7]].map(([s, lado, alto = .7]) => ({ s, lado, alto }))

// ---- Torre do cais: a pinça do Tenaz
export const TORRE = { x: -30, z: -111, r: 13, y: 14 } // praça redonda no alto; a lanterna fica no meio da borda norte
export const LANTERNA = { x: -26, z: -121.4, alto: 9 }
export const TENAZ = { x: -20.5, z: -103.5, rumo: atan2(-9.5, -7.5) } // caranguejo gigante, meio encaixado na muralha, virado para a praça
/** Onde a pinça bate e fica presa um instante. Pisar três vezes solta o nó. */
export const PINCA = [{ x: -29, z: -108 }, { x: -34, z: -113 }, { x: -28, z: -115 }]
export const ARCO = { x: -40.6, z: -104, rumo: atan2(-.83, .55) } // saída para Valdora, aberta no fim
export const SOLP = { x: -.72, y: .24, z: -.65 } // direção do sol: fim de tarde de ressaca, com nuvens carregadas
export const ROCHEDOS = [[-34, 40, 3], [30, 34, 2.6], [24, -30, 2.2], [88, -120, 4], [96, -176, 5], [84, -226, 4], [28, -270, 4.4], [-16, -284, 5], [-118, -190, 4], [-60, -60, 3.4], [-30, -40, 2.4]].map(([x, z, r]) => ({ x, z, r }))

export const trilha = (x, z) => z > 30 ? 1 - suave(.9, 2.1, perto(TRILHA, x, z).d + ruido(x * .9, z * .9) * .35) : 0
/** Altura do terreno (areia, rocha e fundo do mar). Cais, navios, rampa, muralha e praça são construções: a física deles vem de fuga() e TORRE. */
export function altura(x, z) {
  let y = -5 + ondas(x * .05, z * .05) * 1.2
  const d = hypot(x - ILHOTA.x, (z - ILHOTA.z) * .92) + ruido(x * .12, z * .12) * 3
  y = mistura(y, ILHOTA.y + ondas(x * .16, z * .16) * .22 * suave(3, 7, abs(x)), suave(ILHOTA.r + 9, ILHOTA.r - 5, d))
  // rochedo do forte: acompanha a rampa e a muralha por baixo
  if (z > -76 || x > 32) return y - trilha(x, z) * .07
  const f = pertoFuga(x, z), t = hypot(x - TORRE.x, z - TORRE.z)
  if (f.s > 298) { const topo = f.y - mistura(1.2, 5.5, suave(320, 385, f.s)), n = ruido(x * .16, z * .16); y = mistura(y, topo + n * 1.4, suave(13, 3.5, f.d + n * 2.5) * suave(300, 318, f.s)) }
  y = max(y, mistura(-5, TORRE.y - 5 + ruido(x * .2, z * .2), suave(21, 11, t)))
  return y - trilha(x, z) * .07
}
export function normal(x, z, e = .35) {
  const nx = altura(x - e, z) - altura(x + e, z), nz = altura(x, z - e) - altura(x, z + e), m = hypot(nx, 2 * e, nz)
  return { x: nx / m, y: 2 * e / m, z: nz / m }
}
/** Ondulação do mar, igual na malha e nos barcos que balançam. */
export const onda = (x, z, t) => .22 * sin(x * .11 + t * .9) + .16 * sin(z * .17 - t * 1.15 + x * .05) + .07 * sin((x + z) * .41 + t * 1.9)
export const agua = (x, z) => altura(x, z) < MAR ? MAR : null
