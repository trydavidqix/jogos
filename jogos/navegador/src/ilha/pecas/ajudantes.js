// Ajudantes do Reino de A Minha Ilha (O Segredo das Oito Ilhas):
// AJUDANTES = ['lenhador', 'pedreiro', 'agricultor', 'pescador']
// criarAjudante(T, id) -> { grupo, mao, atualizar(t, dt, { anda, trabalha, carrega, contente, noite }), desligar() }
// Bichinhos originais, pequenos e redondos (0,52 a 0,58 m), da mesma família mas distinguíveis de longe
// pelo chapéu, cor e ferramenta. Frente = +z, pés em y = 0, até 5000 triângulos e 6 malhas cada!
import {
  BancoIlha, hexLin, mistCor, lim, mistura, criarMatIlha, malha, criarColetor,
} from './base.js'

const { sin, abs, min } = Math

export const AJUDANTES = ['lenhador', 'pedreiro', 'agricultor', 'pescador']

const C_CREME = hexLin(0xf6ead0)
const C_OLHO_B = hexLin(0xfaf6ec)
const C_OLHO_P = hexLin(0x16141a)
const C_BRILHO = hexLin(0xffffff)
const C_BOCA = hexLin(0x3a2018)
const C_BOCHECHA = hexLin(0xee9a96)
const C_MAD_E = hexLin(0x6b4528)
const C_MAD_C = hexLin(0xb8844c)
const C_FERRO = hexLin(0x4c5460)
const C_FERRO_C = hexLin(0x949ea8)
const C_OURO = hexLin(0xebb640)
const C_VERM = hexLin(0xc44034)
const C_VERDE_E = hexLin(0x2f6834)
const C_VERDE_C = hexLin(0x66a452)
const C_OCRE_E = hexLin(0x9e6232)
const C_OCRE_C = hexLin(0xdca05c)
const C_PALHA = hexLin(0xe8c468)
const C_AZUL_E = hexLin(0x2c5c88)
const C_AZUL_C = hexLin(0x5ca4d4)
const C_AMARELO = hexLin(0xf4c83a)
const C_CORDA = hexLin(0xd4bc8a)

const ESTILOS = {
  lenhador: { cBase: C_VERDE_E, cTopo: C_VERDE_C, cPe: C_MAD_E, seed: 0.4 },
  pedreiro: { cBase: C_OCRE_E, cTopo: C_OCRE_C, cPe: C_FERRO, seed: 1.2 },
  agricultor: { cBase: hexLin(0xd8962c), cTopo: C_AMARELO, cPe: C_MAD_E, seed: 2.1 },
  pescador: { cBase: C_AZUL_E, cTopo: C_AZUL_C, cPe: C_AZUL_E, seed: 2.9 },
}

/** Adiciona ferramenta própria de cada ajudante no banco da ferramenta (pivô na ponta da mão direita). */
function addFerramenta(b, id) {
  if (id === 'lenhador') {
    // Machado fofo com cabo curvado e lâmina prateada
    b.addTubo([[0, -0.05, 0], [0, 0.14, 0.02], [0, 0.30, 0.04]], [0.018, 0.016, 0.015], 6, () => C_MAD_C, { seg: 16 })
    b.addBlocoBoleado(0, 0.22, 0.09, 0.036, 0.11, 0.12, 0, C_FERRO, C_FERRO_C, { nu: 8, nv: 5, rug: 0.03 })
  } else if (id === 'pedreiro') {
    // Marreta / picareta de pedreiro robusta
    b.addTubo([[0, -0.05, 0], [0, 0.28, 0.02]], 0.018, 6, () => C_MAD_C, { seg: 16 })
    b.addBlocoBoleado(0, 0.23, 0.02, 0.085, 0.085, 0.18, 0, C_FERRO, C_FERRO_C, { nu: 8, nv: 5, rug: 0.03 })
  } else if (id === 'agricultor') {
    // Enxada de madeira com ponta metálica curvada
    b.addTubo([[0, -0.06, 0], [0, 0.32, 0.02]], 0.016, 6, () => C_MAD_C, { seg: 16 })
    b.addBlocoBoleado(0, 0.27, 0.09, 0.12, 0.042, 0.10, 0, C_FERRO, C_FERRO_C, { nu: 8, nv: 4, rug: 0.03 })
  } else {
    // pescador: varinha de bambu curvada com boia vermelha e creme
    b.addTubo([[0, -0.04, 0], [0, 0.18, 0.06], [0, 0.38, 0.18], [0, 0.48, 0.32]], [0.016, 0.012, 0.008, 0.005], 6, () => C_PALHA, { seg: 16 })
    b.addTubo([[0, 0.48, 0.32], [0, 0.30, 0.33]], 0.004, 4, () => C_CORDA, { seg: 16 })
    b.addVolume(0, 0.28, 0.33, 0.028, 0.034, 0.028, C_VERM, C_CREME, { nu: 7, nv: 5 })
  }
}

/** Constrói um dos 4 ajudantes originais (0,52..0,58 m, <= 5000 tris, 6 malhas exatas). */
export function criarAjudante(T, id = 'lenhador') {
  const chave = AJUDANTES.includes(id) ? id : 'lenhador'
  const est = ESTILOS[chave]
  const col = criarColetor()
  const grupo = new T.Group()
  grupo.name = `ajudante-${chave}`

  const bCorpo = new BancoIlha()
  const bBracoE = new BancoIlha()
  const bBracoD = new BancoIlha()
  const bPernaE = new BancoIlha()
  const bPernaD = new BancoIlha()
  const bFerr = new BancoIlha()

  // === 1. CORPO REDONDO DA MESMA FAMÍLIA + CARA SIMPÁTICA + CHAPÉU DISTINTIVO (1 malha!) ===
  // Corpo gotinha fofa (~0,44 m de altura, centro y = 0,27) com barriguinha creme e orelhinhas redondas
  bCorpo.addVolume(0, 0.27, 0, 0.175, 0.195, 0.165, (_u, v, p) => {
    if (p[2] > 0.06 && v > 0.24 && v < 0.85) return C_CREME
    return mistCor(est.cBase, est.cTopo, 1 - v)
  }, null, { nu: 14, nv: 10, rug: 0.04, seed: est.seed * 7 })
  // Duas orelhinhas/folhinhas fofas laterais (identidade da espécie original dos ajudantes!)
  for (const sx of [-1, 1]) {
    bCorpo.addVolume(sx * 0.155, 0.39, 0.0, 0.044, 0.056, 0.036, est.cBase, est.cTopo, { nu: 7, nv: 5, rotZ: -sx * 0.35 })
    // Bochechas rosadas
    bCorpo.addVolume(sx * 0.095, 0.275, 0.138, 0.028, 0.018, 0.014, C_BOCHECHA, C_BOCHECHA, { nu: 6, nv: 4, rug: 0 })
    // Olhos grandes brilhantes integrados (sclera + pupila + 2 pontos de brilho!)
    bCorpo.addVolume(sx * 0.062, 0.325, 0.132, 0.038, 0.042, 0.026, C_OLHO_B, C_OLHO_B, { nu: 9, nv: 6, rug: 0, varCor: 0 })
    bCorpo.addVolume(sx * 0.060, 0.325, 0.150, 0.022, 0.025, 0.016, C_OLHO_P, C_OLHO_P, { nu: 8, nv: 5, rug: 0, varCor: 0 })
    bCorpo.addVolume(sx * 0.060 - 0.008, 0.334, 0.163, 0.008, 0.008, 0.006, C_BRILHO, C_BRILHO, { nu: 5, nv: 3, rug: 0, varCor: 0 })
  }
  // Sorriso simpático
  bCorpo.addTubo([
    [-0.038, 0.278, 0.152], [-0.018, 0.264, 0.162], [0, 0.260, 0.165], [0.018, 0.264, 0.162], [0.038, 0.278, 0.152],
  ], 0.007, 5, () => C_BOCA, { seg: 16, rug: 0 })

  // Chapéu único e bem legível de longe (altura total final ~0,54..0,58 m!)
  if (chave === 'lenhador') {
    // Gorro vermelho de lenhador com borda dobrada e pompom creme no topo!
    bCorpo.addVolume(0, 0.455, -0.01, 0.148, 0.095, 0.145, C_VERM, hexLin(0xe25a48), { nu: 12, nv: 7, achataBase: 0.45 })
    bCorpo.addVolume(0, 0.425, 0.0, 0.156, 0.034, 0.152, C_CREME, C_CREME, { nu: 12, nv: 5 })
    bCorpo.addVolume(0, 0.555, -0.02, 0.044, 0.044, 0.044, C_CREME, C_CREME, { nu: 8, nv: 5 })
  } else if (chave === 'pedreiro') {
    // Capacete / boina de pedra-azul com crista e viseira curta
    bCorpo.addVolume(0, 0.458, 0, 0.155, 0.092, 0.158, C_FERRO, C_AZUL_C, { nu: 12, nv: 7, achataBase: 0.50 })
    bCorpo.addVolume(0, 0.426, 0.06, 0.148, 0.024, 0.125, C_OURO, C_OURO, { nu: 10, nv: 4 })
    bCorpo.addBlocoBoleado(0, 0.51, 0, 0.044, 0.052, 0.16, 0, C_OURO, C_CREME, { nu: 7, nv: 4 })
  } else if (chave === 'agricultor') {
    // Chapéu de palha largo de aba redonda com fita terracota!
    bCorpo.addVolume(0, 0.442, 0, 0.255, 0.028, 0.250, C_PALHA, C_AMARELO, { nu: 14, nv: 5, rug: 0.04 })
    bCorpo.addVolume(0, 0.495, 0, 0.132, 0.078, 0.130, C_PALHA, C_CREME, { nu: 12, nv: 6, achataBase: 0.4 })
    bCorpo.addVolume(0, 0.456, 0, 0.138, 0.022, 0.136, C_VERM, C_VERM, { nu: 12, nv: 4 })
  } else {
    // pescador: chapéu amarelo impermeável com aba mais longa atrás!
    bCorpo.addVolume(0, 0.442, -0.03, 0.215, 0.032, 0.235, C_AMARELO, C_OURO, { nu: 14, nv: 5, rotX: -0.10 })
    bCorpo.addVolume(0, 0.495, -0.01, 0.135, 0.082, 0.138, C_AMARELO, C_CREME, { nu: 12, nv: 6, achataBase: 0.4 })
    bCorpo.addVolume(0, 0.458, -0.01, 0.142, 0.020, 0.144, C_AZUL_E, C_AZUL_E, { nu: 12, nv: 4 })
  }

  // === 2. BRACINHOS, PEZINHOS (TOCAM y = 0!) E FERRAMENTA (5 malhas -> 6 no total!) ===
  const addBraco = (b, sx) => {
    b.addTubo([[0, 0, 0], [sx * 0.04, -0.07, 0.03], [sx * 0.03, -0.13, 0.08]], [0.038, 0.032, 0.030], 7,
      (t) => mistCor(est.cTopo, est.cBase, t), { seg: 16, rug: 0.03 })
    b.addVolume(sx * 0.03, -0.14, 0.095, 0.036, 0.034, 0.038, C_CREME, C_CREME, { nu: 7, nv: 5 })
  }
  addBraco(bBracoE, 1)
  addBraco(bBracoD, -1)

  const addPerna = (b) => {
    b.addVolume(0, -0.045, 0.02, 0.048, 0.045, 0.075, est.cPe, est.cPe, { nu: 8, nv: 5, achataBase: 0.25 })
  }
  addPerna(bPernaE)
  addPerna(bPernaD)
  addFerramenta(bFerr, chave)

  const mat = col.m(criarMatIlha(T, { roughness: 0.72 }))
  const raiz = new T.Group()
  const tronco = new T.Group()
  tronco.add(malha(T, col.g(bCorpo.construirGeo(T)), mat, `${chave}-corpo`))

  const bracoE = new T.Group()
  bracoE.position.set(0.165, 0.29, 0.02)
  bracoE.add(malha(T, col.g(bBracoE.construirGeo(T)), mat, `${chave}-braco-e`))

  const bracoD = new T.Group()
  bracoD.position.set(-0.165, 0.29, 0.02)
  bracoD.add(malha(T, col.g(bBracoD.construirGeo(T)), mat, `${chave}-braco-d`))

  const ferramenta = malha(T, col.g(bFerr.construirGeo(T)), mat, `${chave}-ferramenta`)
  ferramenta.position.set(-0.03, -0.14, 0.10)
  bracoD.add(ferramenta)

  // Ponto onde o jogo prende o fardo (estado 2) entre os dois bracinhos à frente!
  const mao = new T.Object3D()
  mao.name = `${chave}-mao`
  mao.position.set(0, 0.24, 0.24)
  tronco.add(bracoE, bracoD, mao)

  const pernaE = new T.Group()
  pernaE.position.set(0.075, 0.078, 0)
  pernaE.add(malha(T, col.g(bPernaE.construirGeo(T)), mat, `${chave}-perna-e`))
  const pernaD = new T.Group()
  pernaD.position.set(-0.075, 0.078, 0)
  pernaD.add(malha(T, col.g(bPernaD.construirGeo(T)), mat, `${chave}-perna-d`))

  raiz.add(tronco, pernaE, pernaD)
  grupo.add(raiz)

  let faseAnda = 0
  let faseTrab = 0

  function atualizar(t = 0, dt = 0, estado = undefined) {
    const tt = Number.isFinite(t) ? t : 0
    const d = Number.isFinite(dt) && dt > 0 ? min(dt, 0.08) : 0
    const anda = lim(Number.isFinite(estado?.anda) ? estado.anda : 0)
    const trabalha = lim(Number.isFinite(estado?.trabalha) ? estado.trabalha : 0)
    const carrega = lim(Number.isFinite(estado?.carrega) ? estado.carrega : 0)
    const contente = lim(Number.isFinite(estado?.contente) ? estado.contente : 0)
    const noite = lim(Number.isFinite(estado?.noite) ? estado.noite : 0)

    faseAnda += d * (3.5 + anda * 7.5)
    faseTrab += d * (4.0 + trabalha * 6.5)

    const passo = sin(faseAnda) * anda
    const golpe = sin(faseTrab) * trabalha
    const pulo = abs(sin(tt * 6.0 + est.seed)) * 0.11 * contente
    const resp = sin(tt * (2.6 - noite * 0.8) + est.seed)

    // Corpo: balanço de passo, inclinação ao trabalhar, sonolência suave à noite e pulinhos de alegria!
    const sono = noite * (1 - anda) * (1 - trabalha) * (1 - contente)
    raiz.position.set(0, pulo + abs(passo) * 0.028, 0)
    tronco.position.set(0, resp * 0.008, 0)
    tronco.rotation.set(
      anda * 0.08 + trabalha * (0.14 + golpe * 0.16) - carrega * 0.06 + sono * (0.10 + resp * 0.04),
      trabalha * golpe * 0.18,
      passo * 0.11 + sin(tt * 4.0) * 0.05 * contente,
    )

    // Braços: misturam andar, trabalhar (braço D bate com ferramenta), carregar (braços à frente) e contente!
    const trabD = -trabalha * (0.85 + golpe * 0.95) * (1 - carrega)
    const carrX = -carrega * 1.15
    const festX = -contente * (1.75 + sin(tt * 8.5) * 0.30) * (1 - carrega)

    bracoE.rotation.set(
      passo * 0.65 * (1 - carrega) + carrX + festX,
      -carrega * 0.32,
      mistura(0.14, -0.18, carrega) + contente * 0.25 * (1 - carrega),
    )
    bracoD.rotation.set(
      -passo * 0.65 * (1 - carrega) + trabD + carrX + festX,
      carrega * 0.32,
      mistura(-0.14, 0.18, carrega) - contente * 0.25 * (1 - carrega),
    )

    // Ferramenta recolhe suavemente quando está carregando um fardo nos braços
    const escF = lim(1 - carrega * 1.4, 0, 1)
    ferramenta.visible = escF > 0.05
    ferramenta.scale.set(escF, escF, escF)

    // Ponto do fardo acompanha o balanço leve do tronco
    mao.position.set(0, 0.24 + abs(passo) * 0.015, 0.24)

    // Pezinhos alternam suavemente acima de y = 0
    pernaE.rotation.set(-passo * 0.65, 0, 0)
    pernaD.rotation.set(passo * 0.65, 0, 0)
  }

  atualizar(0, 0, undefined)
  return { grupo, mao, atualizar, desligar: () => col.desligar() }
}
