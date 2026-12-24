// Vila do cais (ILHOTA, CASAS): 4 casas de pescadores tortas de madeira pintada e gasta,
// telhados de ripas, janelas acesas, redes a secar, covos, boias, remos e 2 barcos virados na areia.
// Devolve colisores apenas para as construções/barcos da vila (mantendo TRILHA 100% livre!).
import { CASAS, TRILHA, perto } from '../plano.js'
import {
  criarRng, chao, criarQuadro, quadroEm,
  BancoCor, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  montarGrupoTrecho,
} from './base5.js'

const { sin, cos, abs, PI } = Math

const TONS_CASA = [hexLin(0x4a7688), hexLin(0xc48b44), hexLin(0x9e4b3c), hexLin(0x5c7c62)]
const COR_CAL_VILA = hexLin(0xdfd5be)
const COR_MAD_VILA = hexLin(0x76502e)
const COR_MAD_ESC = hexLin(0x4c321c)
const COR_RIPA_A = hexLin(0x5e3d24)
const COR_RIPA_B = hexLin(0x785234)
const COR_JAN_VILA = hexLin(0xffcb68)
const COR_REDE_V = hexLin(0x7c765a)
const COR_BOIA_A = hexLin(0xc85838)
const COR_BOIA_B = hexLin(0xe6d6b0)
const COR_COVO = hexLin(0x9c7b4c)
const COR_BARCO_A = hexLin(0x3a647a)
const COR_BARCO_B = hexLin(0x944632)

/** Constrói a vila de pescadores na ilhota de chegada em um único grupo mesclado por material. */
export function construirVila(ctx) {
  const { T, grupo, colisores, luzes, m5 } = ctx
  const rng = criarRng(5505)

  const bMad = new BancoCor()
  const bCal = new BancoCor()
  const bRede = new BancoCor(), bCasa = new BancoCor()
  const bCer = new BancoCor()
  const bLuz = new BancoCor()

  // 1. Quatro casas de pescadores tortas em CASAS
  for (let i = 0; i < CASAS.length; i++) {
    construirCasaPescador(bMad, bCasa, bCal, bLuz, CASAS[i], TONS_CASA[i % TONS_CASA.length], i, colisores, luzes, rng)
  }

  // 2. Dois barcos de madeira virados na areia nas prainhas laterais (longe da trilha!)
  construirBarcoVirado(bMad, bCer, -18.5, 55.5, 0.72, COR_BARCO_A, colisores)
  construirBarcoVirado(bMad, bCer, 18.8, 57.5, -0.85, COR_BARCO_B, colisores)

  // 3. Redes a secar em varais de estacas (3 pontos fora da trilha!)
  for (const [rx, rz, rot] of [[-7.8, 66.5, 0.35], [8.5, 61.5, -0.45], [-6.8, 43.0, 0.9]]) {
    if (perto(TRILHA, rx, rz).d < 2.6) continue
    const ry = chao(rx, rz)
    const qR = criarQuadro(rx, ry, rz, rot)
    addTuboArcoCor(bMad, qR, [[-2.0, -0.3, 0], [-1.95, 2.25, 0]], [0.09, 0.07], 6, () => COR_MAD_ESC)
    addTuboArcoCor(bMad, qR, [[2.0, -0.3, 0], [1.95, 2.20, 0]], [0.09, 0.07], 6, () => COR_MAD_ESC)
    addTuboArcoCor(bMad, qR, [[-2.1, 2.15, 0], [2.1, 2.12, 0]], 0.06, 5, () => COR_MAD_VILA)
    addSuperficieArco(bRede, qR, 8, 5, (u, v) => [(u - 0.5) * 3.8, 2.1 - v * 1.75 - sin(u * PI) * 0.25 * (1 - v), sin(v * PI) * 0.24],
      (u, v) => mistCor(COR_REDE_V, COR_BOIA_B, v * 0.25), { inverter: false })
  }

  // 4. Covos (armadilhas de vime), boias de cortiça, barris e remos encostados perto das casas!
  const pontosVida = [
    [-9.2, 60.0], [9.4, 65.0], [-8.5, 49.5], [10.0, 49.0],
    [-16.2, 59.5], [16.5, 62.5], [-10.5, 55.2], [11.2, 54.0],
  ]
  for (let i = 0; i < pontosVida.length; i++) {
    const [px, pz] = pontosVida[i]
    if (perto(TRILHA, px, pz).d < 2.5) continue
    const py = chao(px, pz)
    const qP = criarQuadro(px, py, pz, rng.faixa(0, PI * 2))

    // Covo trançado (cilindro abaulado deitado)
    addTuboArcoCor(bMad, quadroEm(qP, 0, 0.34, 0, 0, 0, PI * 0.5), [[0, -0.52, 0], [0, 0, 0], [0, 0.52, 0]], [0.24, 0.36, 0.24], 9,
      () => COR_COVO, { estrias: 9, ampEstria: 0.08 })
    // 2 boias coloridas no chão ao lado
    addEsferaArcoCor(bCer, quadroEm(qP, 0.65, 0.16, 0.35), 0.18, 0.16, 0.18, (u, v) => (v > 0.5 ? COR_BOIA_A : COR_BOIA_B), 8, 5)
    addEsferaArcoCor(bCer, quadroEm(qP, 0.85, 0.13, 0.10), 0.14, 0.13, 0.14, () => COR_BOIA_B, 8, 5)
    // Remo de madeira apoiado obliquamente no par
    if (i % 2 === 0) {
      addTuboArcoCor(bMad, qP, [[-0.55, 0.06, -0.35], [-0.20, 1.85, -0.45]], [0.032, 0.028], 6, () => COR_MAD_VILA)
      addCaixaBoleada(bMad, quadroEm(qP, -0.18, 1.98, -0.46, 0, 0, -0.18), 0.20, 0.52, 0.035, 0.01, COR_BOIA_A)
    }
  }

  grupo.add(montarGrupoTrecho(T, 'trecho-vila', {
    madeira: bMad, cal: bCal, rede: bRede, casa: bCasa, ceramica: bCer, luzQuente: bLuz,
  }, m5))
}

/** Casa de pescador torta de madeira pintada gasta com base de pedra/cal, telhado de ripas e luz quente. */
function construirCasaPescador(bMad, bCasa, bCal, bLuz, casa, corTinta, idx, colisores, luzes, rng) {
  const cx = casa.x, cz = casa.z, cy = chao(cx, cz)
  const L = 5.4 + rng.faixa(-0.3, 0.4)
  const P = 4.6 + rng.faixa(-0.3, 0.3)
  const H = 3.5 + rng.faixa(-0.2, 0.35)
  const inclX = rng.faixa(-0.04, 0.04), inclZ = rng.faixa(-0.04, 0.04)
  const q = criarQuadro(cx, cy, cz, casa.rot, inclX, inclZ)

  // 1. Soco/alicerce de pedra e cal enterrado -1.1 m para assentar firme em terreno inclinado
  addCaixaBoleada(bCal, quadroEm(q, 0, 0.15, 0), L + 0.32, 2.3, P + 0.32, 0.10, COR_CAL_VILA)

  // 2. Corpo da casa de tábuas pintadas gastas (6 tábuas empilhadas de madeira sobrepostas!)
  const nFiadas = 5, altF = (H - 0.9) / nFiadas
  for (let f = 0; f < nFiadas; f++) {
    const yf = 1.15 + (f + 0.5) * altF
    const salta = 0.04 * (f % 2)
    const cor = mistCor(corTinta, COR_CAL_VILA, 0.12 + 0.18 * (f / nFiadas))
    addCaixaBoleada(bCasa, quadroEm(q, 0, yf, 0), L + salta, altF + 0.03, P + salta, 0.06, cor)
  }
  // Pilares de canto em madeira escura
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addCaixaBoleada(bMad, quadroEm(q, sx * (L * 0.5 + 0.04), 1.15 + (H - 0.9) * 0.5, sz * (P * 0.5 + 0.04)), 0.24, H - 0.85, 0.24, 0.04, COR_MAD_ESC)
    }
  }

  // 3. Empenas triangulares + telhado de duas águas de ripas sobrepostas (5 fiadas por água!)
  const yBeiral = H + 0.25, hCumeeira = 2.35
  for (const sz of [-1, 1]) {
    // Empena fechada (sem buraco sob o telhado!)
    addSuperficieArco(bCasa, quadroEm(q, 0, yBeiral, sz * (P * 0.5)), 4, 2, (u, v) => {
      const lx = (u - 0.5) * L * (1 - v)
      const ly = v * hCumeeira
      return [lx, ly, 0]
    }, () => mistCor(corTinta, COR_MAD_VILA, 0.4), { inverter: sz > 0 })
  }
  // 2 águas do telhado com ripas sobrepostas em degrau
  const nRipas = 5
  for (const lado of [-1, 1]) {
    for (let r = 0; r < nRipas; r++) {
      const t0 = r / nRipas, t1 = (r + 1.08) / nRipas
      const x0 = lado * (L * 0.58 * (1 - t0)), x1 = lado * (L * 0.58 * (1 - Math.min(1, t1)))
      const y0 = yBeiral - 0.18 + t0 * (hCumeeira + 0.28), y1 = yBeiral - 0.18 + Math.min(1, t1) * (hCumeeira + 0.28)
      const xm = (x0 + x1) * 0.5, ym = (y0 + y1) * 0.5
      const largR = Math.hypot(x1 - x0, y1 - y0) + 0.12
      const angR = Math.atan2(y1 - y0, x1 - x0)
      addCaixaBoleada(bCasa, quadroEm(q, xm, ym, 0, 0, 0, angR), largR, 0.16, P + 0.88, 0.03, r % 2 === 0 ? COR_RIPA_A : COR_RIPA_B)
    }
  }
  // Chaminé torta de cal saindo do telhado
  addCaixaBoleada(bCal, quadroEm(q, L * 0.24, yBeiral + hCumeeira * 0.65, -P * 0.22, 0.1, 0, -0.08), 0.72, 2.2, 0.72, 0.06, COR_CAL_VILA)

  // 4. Porta de madeira com degrau + 2 janelinhas acesas voltadas para o centro da vila (+z local!)
  addCaixaBoleada(bMad, quadroEm(q, -0.85, 1.35, P * 0.5 + 0.12), 1.15, 2.05, 0.18, 0.04, COR_MAD_ESC)
  addCaixaBoleada(bCal, quadroEm(q, -0.85, 0.22, P * 0.5 + 0.45), 1.55, 0.42, 0.72, 0.05, COR_CAL_VILA)
  for (const [jx, jz, rotJ] of [[1.15, P * 0.5 + 0.08, 0], [L * 0.5 + 0.08, 0.2, PI * 0.5], [-L * 0.5 - 0.08, -0.2, -PI * 0.5]]) {
    const qj = quadroEm(q, jx, 2.25, jz, rotJ)
    addCaixaBoleada(bMad, quadroEm(qj, 0, 0, 0.02), 1.08, 1.08, 0.16, 0.03, COR_MAD_ESC)
    addCaixaBoleada(bLuz, quadroEm(qj, 0, 0, 0.08), 0.82, 0.82, 0.08, 0.02, COR_JAN_VILA)
    // caixilho em cruz, portadas abertas e peitoril
    addCaixaBoleada(bMad, quadroEm(qj, 0, 0, 0.13), 0.06, 0.86, 0.05, 0.01, COR_MAD_ESC)
    addCaixaBoleada(bMad, quadroEm(qj, 0, 0.08, 0.13), 0.86, 0.06, 0.05, 0.01, COR_MAD_ESC)
    for (const sp of [-1, 1]) addCaixaBoleada(bCasa, quadroEm(qj, sp * 0.82, 0, 0.10, sp * 0.22), 0.48, 1.06, 0.06, 0.015, mistCor(corTinta, COR_CAL_VILA, 0.45))
    addCaixaBoleada(bMad, quadroEm(qj, 0, -0.60, 0.16), 1.28, 0.10, 0.30, 0.02, COR_MAD_VILA)
  }

  colisores.push({ x: cx, z: cz, hx: L * 0.54, hz: P * 0.54, rot: casa.rot, y0: cy - 1.0, y1: cy + H + 2.0 })
  const pLuz = q(0.6, 2.5, P * 0.5 + 1.4)
  if (idx < 4) luzes.push({ x: pLuz[0], y: pLuz[1], z: pLuz[2], cor: 0xffba54, forca: 2.6 })
}

/** Barco de pesca de madeira virado de quilha para cima na areia (com colisor). */
function construirBarcoVirado(bMad, bCer, bx, bz, rot, corPintura, colisores) {
  const by = chao(bx, bz)
  const q = criarQuadro(bx, by - 0.05, bz, rot, 0.05, 0.06)
  const comp = 5.2, meiaL = 1.25, alt = 1.05

  // Casco curvo virado para cima (normal para FORA: u = comprimento +z, v = esquerda->direita +x local!)
  // Em q local: +z = comprimento, +x = esquerda -> dP/du = +z, dP/dv = +x -> (+x)x(+z) = -y!
  // Logo inverter: true dá +y (para cima / fora do casco virado!).
  addSuperficieArco(bMad, q, 14, 10, (u, v) => {
    const lz = (u - 0.5) * comp
    const afil = Math.sin(u * PI)
    const th = (v - 0.5) * PI
    const lx = sin(th) * meiaL * Math.pow(afil, 0.55)
    const ly = cos(th) * alt * Math.pow(afil, 0.45)
    return [lx, ly, lz]
  }, (u, v) => (abs(v - 0.5) < 0.18 ? COR_MAD_ESC : mistCor(corPintura, COR_MAD_VILA, abs(v - 0.5) * 0.9)), { inverter: true })

  // Quilha saliente no topo do casco virado
  addTuboArcoCor(bMad, q, [[0, 0.15, -comp * 0.48], [0, alt + 0.06, 0], [0, 0.15, comp * 0.48]], [0.06, 0.09, 0.06], 5, () => COR_MAD_ESC)
  // Boia apoiada junto ao barco
  addEsferaArcoCor(bCer, quadroEm(q, meiaL + 0.35, 0.18, 0.4), 0.22, 0.20, 0.22, () => COR_BOIA_A, 8, 5)

  colisores.push({ x: bx, z: bz, hx: meiaL + 0.15, hz: comp * 0.48, rot, y0: by - 0.6, y1: by + alt + 0.2 })
}
