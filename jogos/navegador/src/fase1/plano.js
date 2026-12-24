// Fase 1, "Porto das Velas → Jardim das Marés": onde fica cada coisa e a altura do chão.
// Fonte única para malha, física, plantas, água e aldeia. Sem Three.js e sem sorteio:
// a mesma entrada dá sempre a mesma saída.
// Metros. +x leste, +z sul, y para cima. O sol está baixo a oeste, sobre o mar.
const { min, max, abs, sin, cos, floor, hypot, exp, PI } = Math
export const suave = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const mistura = (a, b, t) => a + (b - a) * t

// ---- ruído de valor com repetição estável
const acaso = (i, j) => { const s = sin(i * 127.1 + j * 311.7) * 43758.5453; return s - floor(s) }
export function ruido(x, z) {
  const i = floor(x), j = floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
  return mistura(mistura(acaso(i, j), acaso(i + 1, j), a), mistura(acaso(i, j + 1), acaso(i + 1, j + 1), a), b) * 2 - 1
}
export const ondas = (x, z) => ruido(x, z) * .6 + ruido(x * 2.1 + 9, z * 2.1) * .28 + ruido(x * 4.3, z * 4.3 + 5) * .12

// ---- lugares
export const LIMITE = 62 // depois disto a mata fecha: o jogador não passa
export const MAR = 0 // altura da água do mar
export const COSTA = -47 // x onde a areia encontra o mar
export const INICIO = { x: 0, z: 55, rumo: PI } // rumo do modelo: 0 = +z, PI = -z (norte)
export const ALDEIA = { x: 0, z: 35, r: 17, y: 2.2 }
export const PALCO = { x: 0, z: 35, r: 3.1, h: .85 } // o toco gigante da praça
export const CABANAS = [
  { x: -12.5, z: 43, r: 3.4, h: 6.6 }, { x: -14.5, z: 31, r: 3.8, h: 7.8 }, { x: -7, z: 21, r: 3.0, h: 5.8 },
  { x: 9.5, z: 21.5, r: 3.5, h: 7.0 }, { x: 15, z: 32, r: 4.1, h: 8.6 }, { x: 12, z: 45, r: 3.1, h: 6.0 },
].map((c) => ({ ...c, rumo: Math.atan2(ALDEIA.x - c.x, ALDEIA.z - c.z) })) // a porta olha para a praça
export const BARRACA = { x: -6.5, z: 47.5, rumo: 2.3 } // banca de peixe e frutas
export const TRILHA = [[0, 58], [4.6, 45], [5.2, 34], [1.5, 24], [-3.5, 14], [-5, 3.5], [-9.5, -8], [-8, -20], [1.5, -29], [10, -35.2], [10, -41], [5, -47], [-6, -53], [-20, -57]]
export const RIACHO = [[28, -36.5], [24, -24], [12, -10], [-2, 2.2], [-17, 7.5], [-34, 6], [-50, 9]]
/** Pedras para atravessar a água a saltar, na linha da trilha. y = topo. */
export const PEDRAS = [{ x: -4.5, z: 6.2, r: .72, y: 1.60 }, { x: -5.6, z: 4.5, r: .62, y: 1.68 }, { x: -4.7, z: 2.8, r: .68, y: 1.63 }, { x: -5.9, z: 1.2, r: .72, y: 1.72 }]
/** Queda de água do planalto para a nascente do riacho. */
export const CASCATA = { x: 28, z: -38.2, largura: 5, topo: 7.6, base: 2.6 }
/** Parede de raízes: escala-se aqui para chegar ao planalto. A face olha para +z. */
export const RAIZES = { x: 10, z: -37.6, largura: 3.6, base: 2.9, topo: 7.2 }
export const PLANALTO = { z: -38, y: 7 }
export const JARDIM = { x: -20, z: -57, r: 9, y: 12 }
export const CRISTAL = { x: -20, z: -58.5, y: 13.1 }
/** Beira de onde se salta para planar de volta à aldeia. */
export const MIRANTE = { x: -17.5, z: -47.5 }
/** Colunas de vento que levantam quem está a planar. */
export const VENTO = [{ x: -13, z: -24, r: 4.5, topo: 17 }, { x: -7, z: 1, r: 4.5, topo: 15 }]
/** Argolas de luz no caminho do voo (opcionais). */
export const ARGOLAS = [{ x: -16, y: 13.4, z: -38 }, { x: -13, y: 14.2, z: -24 }, { x: -10, y: 12.6, z: -11 }, { x: -7, y: 12.6, z: 1 }, { x: -4, y: 9.2, z: 14 }]
/** Árvores gigantes (raio do tronco no chão). São obstáculos: a física e a mata usam a mesma lista. */
export const GIGANTES = [
  { x: -20, z: -64.5, r: 2.6 }, // a do Jardim, atrás do cristal
  { x: -16, z: -12, r: 1.5 }, { x: -2.5, z: -14.5, r: 1.3 }, { x: -15, z: -27, r: 1.7 }, { x: 4, z: -21, r: 1.5 }, { x: 17, z: -30.5, r: 1.4 },
  { x: 13, z: 4, r: 1.6 }, { x: -20, z: 17, r: 1.5 }, { x: 22, z: 19, r: 1.8 }, { x: -24, z: 40, r: 1.6 }, { x: 25, z: 42, r: 1.7 }, { x: -8, z: 58, r: 1.2 },
  { x: 10, z: 58, r: 1.4 }, { x: 25, z: -6, r: 1.6 }, { x: -29, z: -6, r: 1.4 }, { x: -30, z: 25, r: 1.2 }, { x: 0, z: -58, r: 1.4 }, { x: 16, z: -52, r: 1.6 }, { x: 38, z: 5, r: 1.8 }, { x: 36, z: -20, r: 1.7 },
]

// ---- distância a uma linha quebrada: { d, t } com t de 0 (começo) a 1 (fim)
export function perto(linha, x, z) {
  let d = Infinity, t = 0
  const n = linha.length - 1
  for (let i = 0; i < n; i++) {
    const [ax, az] = linha[i], bx = linha[i + 1][0] - ax, bz = linha[i + 1][1] - az
    const u = min(1, max(0, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)))
    const q = hypot(x - ax - bx * u, z - az - bz * u)
    if (q < d) { d = q; t = (i + u) / n }
  }
  return { d, t }
}
/** 1 no meio da trilha, 0 fora dela. */
export const trilha = (x, z) => 1 - suave(.7, 1.9, perto(TRILHA, x, z).d + ruido(x * .9, z * .9) * .35)
/** Altura da água do riacho no ponto t (0 na cascata, 1 no mar). */
export const nivelRiacho = (t) => mistura(2.35, 1.25, suave(0, .5, t)) * (1 - suave(.72, 1, t)) + MAR
export const larguraRiacho = (t) => 2.1 + 1.1 * suave(.35, 1, t) + 1.2 * (1 - suave(0, .12, t))

/** Altura do chão. */
export function altura(x, z) {
  let y = 2.3 + ondas(x * .055, z * .055) * 1.5 + ondas(x * .21 + 7, z * .21) * .28
  // planalto ao norte e subida até ao jardim
  const beira = PLANALTO.z + ruido(x * .16, 3) * 1.1 * suave(3, 9, abs(x - RAIZES.x))
  const alto = suave(beira + .55, beira - .75, z)
  const sobe = suave(16, 3, hypot(x - JARDIM.x, (z - JARDIM.z) * 1.15)) * (JARDIM.y - PLANALTO.y)
  y = mistura(y, PLANALTO.y + ondas(x * .09, z * .09) * .5 + sobe, alto)
  // mata que fecha o vale, menos a oeste, onde está o mar
  const fora = max(abs(z) - LIMITE, x - LIMITE + 14)
  y += suave(0, 26, fora) * 15 + suave(-6, 6, fora) * 1.4
  // aldeia plana
  const ka = suave(ALDEIA.r + 9, ALDEIA.r - 1, hypot(x - ALDEIA.x, z - ALDEIA.z))
  y = mistura(y, ALDEIA.y + ondas(x * .3, z * .3) * .07, ka)
  // praia e mar a oeste
  const areia = suave(COSTA + 15, COSTA - 9, x + ruido(z * .07, 1) * 4)
  y = mistura(y, -2.6, areia * suave(-44, -34, z + 0) + areia * (1 - suave(-44, -34, z)) * suave(-52, -60, x))
  // leito do riacho
  if (z > PLANALTO.z - 1) {
    const r = perto(RIACHO, x, z), l = larguraRiacho(r.t), n = nivelRiacho(r.t)
    y = mistura(y, max(min(y, n + .55), n - .1), suave(l + 3.2, l + .4, r.d) * .85)
    y = mistura(y, n - .62 - .12 * ondas(x * .8, z * .8), suave(l + .5, l - .9, r.d))
  } else {
    // o ribeiro que alimenta a queda, em cima
    const d = abs(x - CASCATA.x - sin(z * .2) * 1.2)
    y = mistura(y, CASCATA.topo - .75, suave(CASCATA.largura * .5 + 1.2, CASCATA.largura * .5 - .6, d))
  }
  // a trilha afunda um palmo
  return y - trilha(x, z) * .09
}
export function normal(x, z, e = .35) {
  const nx = altura(x - e, z) - altura(x + e, z), nz = altura(x, z - e) - altura(x, z + e), ny = 2 * e, m = hypot(nx, ny, nz)
  return { x: nx / m, y: ny / m, z: nz / m }
}
/** Altura da água neste ponto, ou null se é terra seca. */
export function agua(x, z) {
  const y = altura(x, z)
  if (z > PLANALTO.z - 1) { const r = perto(RIACHO, x, z), n = nivelRiacho(r.t); if (r.d < larguraRiacho(r.t) + 1 && y < n) return n }
  else if (abs(x - CASCATA.x) < CASCATA.largura && y < CASCATA.topo - .25) return CASCATA.topo - .25
  return x < COSTA + 18 && y < MAR ? MAR : null
}
