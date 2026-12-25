// Os 8 moradores (vizinhos) de A Minha Ilha (O Segredo das Oito Ilhas):
// criarMorador(T, id) -> { grupo, atualizar(t, dt, { anda 0..1, fala 0..1, contente 0..1, noite }), desligar() }
// Ids oficiais: lontra, coruja, tatu, gaivota, cabra, sapo, gato, urso.
// Alturas de 0,74 a 1,18 m, em pé, frente = +z, pés assentes em y = 0, até 9000 triângulos cada.
// Corpos cheios e arredondados pintados por vértice (ZERO cartões de pelo), cara simpática com
// olhos grandes brilhantes + pestanejar, silhueta e cor únicas e 1 peça de roupa em cada morador!
import {
  BancoIlha, hexLin, mistCor, lim, mistura, criarMatIlha, malha, criarColetor,
} from './base.js'

const { sin, cos, abs, min, PI } = Math

const C_OLHO_B = hexLin(0xfaf6ec)
const C_OLHO_P = hexLin(0x16141a)
const C_BRILHO = hexLin(0xffffff)
const C_BOCA = hexLin(0x3a2018)
const C_ROSA = hexLin(0xe89ca2)
const C_OURO = hexLin(0xeeb842)
const C_VERM = hexLin(0xc44034)
const C_CREME = hexLin(0xf5e8cc)
const C_AZUL = hexLin(0x3a6f98)
const C_MARINHO = hexLin(0x263f62)
const C_VERDE = hexLin(0x46783e)
const C_AMARELO = hexLin(0xf2c63c)
const C_TEAL = hexLin(0x2e7d7a)
const C_OCRE = hexLin(0xc58a3c)

/** Adiciona um par de olhos grandes simpáticos com brilho vivo (1 banco olhos + 1 banco pálpebras). */
function addOlhosSimpaticos(bOlho, bPalp, sepX, y, z, raio, corPalp) {
  for (const sx of [-1, 1]) {
    const x = sx * sepX
    bOlho.addVolume(x, y, z, raio, raio * 1.10, raio * 0.72, C_OLHO_B, C_OLHO_B, { nu: 10, nv: 7, rug: 0, varCor: 0 })
    bOlho.addVolume(x * 0.96, y, z + raio * 0.48, raio * 0.56, raio * 0.62, raio * 0.42, C_OLHO_P, C_OLHO_P, { nu: 9, nv: 6, rug: 0, varCor: 0 })
    // Dois pontos de brilho vivo para dar vida de filme de animação!
    bOlho.addVolume(x * 0.96 - raio * 0.20, y + raio * 0.24, z + raio * 0.84, raio * 0.22, raio * 0.22, raio * 0.14, C_BRILHO, C_BRILHO, { nu: 6, nv: 4, rug: 0, varCor: 0 })
    bOlho.addVolume(x * 0.96 + raio * 0.18, y - raio * 0.16, z + raio * 0.85, raio * 0.10, raio * 0.10, raio * 0.08, C_BRILHO, C_BRILHO, { nu: 5, nv: 3, rug: 0, varCor: 0 })
    // Pálpebra superior da cor do morador
    bPalp.addVolume(x, 0, 0, raio * 1.12, raio * 1.16, raio * 0.84, corPalp, corPalp, { nu: 9, nv: 5, rug: 0 })
  }
}

/** Adiciona um sorriso alegre curvado para cima (+z) em 16 pontos suaves. */
function addSorriso(b, y, z, larg, cor = C_BOCA) {
  b.addTubo([
    [-larg, y + larg * 0.26, z - larg * 0.12],
    [-larg * 0.45, y - larg * 0.05, z + larg * 0.08],
    [0, y - larg * 0.12, z + larg * 0.14],
    [larg * 0.45, y - larg * 0.05, z + larg * 0.08],
    [larg, y + larg * 0.26, z - larg * 0.12],
  ], larg * 0.16, 6, () => cor, { seg: 16, rug: 0 })
}

/** Constrói cada um dos 8 vizinhos com anatomia, roupa e cores próprias. */
export function criarMorador(T, id = 'lontra') {
  const col = criarColetor()
  const grupo = new T.Group()
  grupo.name = `morador-${id}`

  const bCorpo = new BancoIlha()
  const bCab = new BancoIlha()
  const bOlho = new BancoIlha()
  const bPalp = new BancoIlha()
  const bBracoE = new BancoIlha()
  const bBracoD = new BancoIlha()
  const bPernaE = new BancoIlha()
  const bPernaD = new BancoIlha()
  const bCauda = new BancoIlha()

  let yCab = 0.56
  let yOlho = 0.12
  let zOlho = 0.15
  let ombroX = 0.20, ombroY = 0.44
  let pernaX = 0.10, pernaY = 0.18
  let caudaPos = [0, 0.24, -0.18]
  let temCauda = false
  let seedPisca = 0.5

  // Helpers de braço e perna simétricos (pivô em 0,0,0!)
  const addBraco = (b, sx, comp, r, corA, corB, corMao = null) => {
    b.addTubo([[0, 0, 0], [sx * comp * 0.22, -comp * 0.48, comp * 0.14], [sx * comp * 0.18, -comp * 0.92, comp * 0.30]],
      [r, r * 0.85, r * 0.78], 8, (t) => mistCor(corA, corB, t), { seg: 16, rug: 0.04 })
    b.addVolume(sx * comp * 0.18, -comp * 0.95, comp * 0.33, r * 0.98, r * 0.88, r * 1.05, corMao || corB, corMao || corB, { nu: 8, nv: 6, rug: 0.04 })
  }
  const addPerna = (b, alt, r, corP, corPe) => {
    b.addTubo([[0, 0, 0], [0, -alt * 0.55, 0.01], [0, -alt + 0.045, 0.015]], [r, r * 0.88, r * 0.82], 8, () => corP, { seg: 16, rug: 0.03 })
    // Pé arredondado tocando EXATAMENTE y = -alt (logo em y = 0 do mundo!)
    b.addVolume(0, -alt + 0.042, 0.055, r * 1.05, 0.044, r * 1.65, corPe, corPe, { nu: 9, nv: 6, rug: 0.04, achataBase: 0.25 })
  }

  if (id === 'lontra') {
    // 1) LONTRA (~0,88 m): castanho-avelã, barriga creme, cauda de leme + CACHECOL listrado vermelho e creme!
    seedPisca = 0.3
    const cE = hexLin(0x5c3622), cM = hexLin(0x885436), cC = hexLin(0xdfcca8)
    yCab = 0.56; yOlho = 0.12; zOlho = 0.15; ombroX = 0.20; ombroY = 0.46; pernaX = 0.10; pernaY = 0.18; temCauda = true
    caudaPos = [0, 0.22, -0.17]

    bCorpo.addVolume(0, 0.37, 0, 0.21, 0.24, 0.19, (u, _v, p) => (p[2] > 0.05 ? mistCor(cM, cC, 0.85) : mistCor(cE, cM, 0.5)), null, { nu: 14, nv: 10, rug: 0.05 })
    // Cachecol listrado enrolado no pescoço + 2 pontas caindo no peito!
    bCorpo.addVolume(0, 0.55, 0.01, 0.185, 0.068, 0.175, (u) => (Math.floor(u * 10) % 2 ? C_VERM : C_CREME), null, { nu: 16, nv: 7, rug: 0.05 })
    bCorpo.addTubo([[0.06, 0.54, 0.16], [0.10, 0.40, 0.22], [0.13, 0.26, 0.21]], [[0.048, 0.022], [0.052, 0.020], [0.056, 0.018]], 8,
      (t) => (Math.floor(t * 6) % 2 ? C_VERM : C_CREME), { seg: 16, rug: 0.03 })
    bCorpo.addTubo([[-0.04, 0.53, 0.16], [-0.07, 0.43, 0.21], [-0.09, 0.34, 0.20]], [[0.042, 0.020], [0.046, 0.018], [0.048, 0.016]], 8,
      (t) => (Math.floor(t * 5) % 2 ? C_CREME : C_VERM), { seg: 16, rug: 0.03 })

    // Cabeça arredondada + orelhinhas laterais + focinho creme + nariz + bigodes + sorriso
    bCab.addVolume(0, 0.12, 0.01, 0.185, 0.165, 0.175, cE, cM, { nu: 14, nv: 10, rug: 0.04 })
    bCab.addVolume(0, 0.075, 0.145, 0.095, 0.068, 0.075, cC, C_CREME, { nu: 10, nv: 7, rug: 0.03 })
    bCab.addVolume(0, 0.102, 0.210, 0.036, 0.026, 0.024, C_OLHO_P, C_BOCA, { nu: 8, nv: 5 })
    for (const sx of [-1, 1]) {
      bCab.addVolume(sx * 0.165, 0.21, -0.02, 0.048, 0.052, 0.034, cE, cM, { nu: 8, nv: 5 })
      bCab.addTubo([[sx * 0.07, 0.08, 0.18], [sx * 0.16, 0.08, 0.17], [sx * 0.24, 0.06, 0.13]], 0.006, 5, () => C_CREME, { seg: 16 })
    }
    addSorriso(bCab, 0.045, 0.195, 0.048)
    addOlhosSimpaticos(bOlho, bPalp, 0.078, yOlho, zOlho, 0.042, cM)

    addBraco(bBracoE, 1, 0.24, 0.052, cM, cE, cE)
    addBraco(bBracoD, -1, 0.24, 0.052, cM, cE, cE)
    addPerna(bPernaE, pernaY, 0.058, cE, cE)
    addPerna(bPernaD, pernaY, 0.058, cE, cE)
    bCauda.addTubo([[0, 0, 0], [0, -0.04, -0.18], [0, -0.06, -0.38]], [0.095, 0.072, 0.028], 9, (t) => mistCor(cM, cE, t), { seg: 16 })
  } else if (id === 'coruja') {
    // 2) CORUJA (~0,92 m): corpo redondinho cor de mel/creme, tufos de orelha, asas + ÓCULOS redondos de latão!
    seedPisca = 1.1
    const cE = hexLin(0x6e4a2a), cM = hexLin(0xb8864c), cC = hexLin(0xf0dec0)
    yCab = 0.56; yOlho = 0.13; zOlho = 0.16; ombroX = 0.23; ombroY = 0.44; pernaX = 0.09; pernaY = 0.14

    bCorpo.addVolume(0, 0.36, 0, 0.24, 0.26, 0.22, (_u, v, p) => (p[2] > 0.04 ? mistCor(cC, cM, (sin(p[1] * 38) * 0.5 + 0.5) * 0.28) : mistCor(cE, cM, 1 - v)), null, { nu: 16, nv: 10, rug: 0.04 })
    bCab.addVolume(0, 0.13, 0, 0.20, 0.175, 0.185, cE, cM, { nu: 14, nv: 10, rug: 0.04 })
    // Disco facial creme em coração
    for (const sx of [-1, 1]) {
      bCab.addVolume(sx * 0.075, 0.13, 0.135, 0.095, 0.095, 0.048, cC, C_CREME, { nu: 10, nv: 7 })
      // Tufinhos de orelha da coruja
      bCab.addTubo([[sx * 0.12, 0.24, 0.02], [sx * 0.17, 0.32, 0.0], [sx * 0.21, 0.36, -0.02]], [0.048, 0.032, 0.010], 7, () => cE, { seg: 16 })
      // Aros redondos dos ÓCULOS de latão!
      const ptsAro = []
      for (let k = 0; k <= 16; k++) {
        const a = (k / 16) * PI * 2
        ptsAro.push([sx * 0.082 + cos(a) * 0.068, 0.13 + sin(a) * 0.068, 0.188])
      }
      bCab.addTubo(ptsAro, 0.011, 6, () => C_OURO, { seg: 18, fecharIni: false, fecharFim: false })
    }
    bCab.addTubo([[-0.015, 0.13, 0.192], [0.015, 0.13, 0.192]], 0.010, 5, () => C_OURO, { seg: 16 })
    // Bico dourado simpático
    bCab.addTubo([[0, 0.10, 0.175], [0, 0.075, 0.225], [0, 0.055, 0.235]], [0.036, 0.022, 0.006], 7, () => C_OURO, { seg: 16 })
    addOlhosSimpaticos(bOlho, bPalp, 0.082, yOlho, zOlho, 0.052, cM)

    // Asas arredondadas como braços
    for (const [bB, sx] of [[bBracoE, 1], [bBracoD, -1]]) {
      bB.addVolume(sx * 0.04, -0.14, 0.02, 0.068, 0.19, 0.13, cE, cM, { nu: 10, nv: 7, rotZ: sx * 0.16, rug: 0.05 })
    }
    addPerna(bPernaE, pernaY, 0.045, C_OURO, C_OURO)
    addPerna(bPernaD, pernaY, 0.045, C_OURO, C_OURO)
  } else if (id === 'tatu') {
    // 3) TATU (~0,78 m): carapaça terracota em 5 placas, orelhonas, focinho comprido + COLETE azul com botões!
    seedPisca = 1.9
    const cCasA = hexLin(0x985838), cCasB = hexLin(0xc88254), cPele = hexLin(0xdcb48e)
    yCab = 0.48; yOlho = 0.12; zOlho = 0.13; ombroX = 0.21; ombroY = 0.39; pernaX = 0.10; pernaY = 0.15; temCauda = true
    caudaPos = [0, 0.18, -0.20]

    bCorpo.addVolume(0, 0.32, 0, 0.21, 0.21, 0.21, cPele, cCasB, { nu: 14, nv: 9 })
    // 5 cintas arqueadas da carapaça nas costas (-z)
    for (let i = 0; i < 5; i++) {
      bCorpo.addVolume(0, 0.22 + i * 0.058, -0.04 - sin((i / 4) * PI) * 0.03, 0.225, 0.046, 0.195, i % 2 ? cCasA : cCasB, cCasB, { nu: 12, nv: 6 })
    }
    // COLETE azul de carpinteiro na frente com 3 botões dourados!
    bCorpo.addVolume(0, 0.33, 0.04, 0.215, 0.175, 0.185, (_u, _v, p) => (p[2] > 0.0 ? C_AZUL : cCasA), null, { nu: 14, nv: 8 })
    for (let b = 0; b < 3; b++) {
      bCorpo.addVolume(0, 0.26 + b * 0.068, 0.228, 0.018, 0.018, 0.012, C_OURO, C_CREME, { nu: 6, nv: 4 })
    }

    // Cabeça com elmo de carapaça, focinho alongado simpático e orelhonas em pé!
    bCab.addVolume(0, 0.11, 0.02, 0.15, 0.14, 0.16, cPele, cCasB, { nu: 12, nv: 9 })
    bCab.addTubo([[0, 0.08, 0.12], [0, 0.065, 0.22], [0, 0.058, 0.29]], [0.065, 0.044, 0.026], 9, () => cPele, { seg: 16 })
    bCab.addVolume(0, 0.062, 0.30, 0.026, 0.022, 0.020, C_BOCA, C_BOCA, { nu: 7, nv: 5 })
    for (const sx of [-1, 1]) {
      bCab.addVolume(sx * 0.11, 0.24, -0.02, 0.052, 0.105, 0.032, cPele, C_ROSA, { nu: 9, nv: 6, rotZ: -sx * 0.26 })
    }
    addSorriso(bCab, 0.035, 0.23, 0.038)
    addOlhosSimpaticos(bOlho, bPalp, 0.068, yOlho, zOlho, 0.038, cCasB)

    addBraco(bBracoE, 1, 0.21, 0.048, cPele, cCasA)
    addBraco(bBracoD, -1, 0.21, 0.048, cPele, cCasA)
    addPerna(bPernaE, pernaY, 0.055, cCasA, cCasA)
    addPerna(bPernaD, pernaY, 0.055, cCasA, cCasA)
    bCauda.addTubo([[0, 0, 0], [0, -0.02, -0.14], [0, 0.02, -0.28]], [0.068, 0.046, 0.018], 8, (t) => (Math.floor(t * 8) % 2 ? cCasA : cCasB), { seg: 16 })
  } else if (id === 'gaivota') {
    // 4) GAIVOTA (~0,88 m): branca e cinza-azulado, bico laranja alegre + BONÉ DE MARINHEIRO azul-marinho!
    seedPisca = 2.4
    const cBr = hexLin(0xf4f0e6), cCin = hexLin(0x7c8e9e), cBic = hexLin(0xe88628)
    yCab = 0.54; yOlho = 0.12; zOlho = 0.13; ombroX = 0.20; ombroY = 0.42; pernaX = 0.085; pernaY = 0.17; temCauda = true
    caudaPos = [0, 0.24, -0.18]

    bCorpo.addVolume(0, 0.36, 0, 0.20, 0.22, 0.22, (_u, _v, p) => (p[2] < -0.04 ? cCin : cBr), null, { nu: 14, nv: 10 })
    bCab.addVolume(0, 0.12, 0.01, 0.155, 0.15, 0.16, cBr, cBr, { nu: 14, nv: 9 })
    // Bico laranja simpático + risquinho de sorriso
    bCab.addTubo([[0, 0.095, 0.14], [0, 0.088, 0.24], [0, 0.072, 0.31]], [[0.046, 0.040], [0.034, 0.030], [0.012, 0.014]], 8, () => cBic, { seg: 16 })
    // BONÉ DE MARINHEIRO azul-marinho com faixa dourada e aba!
    bCab.addVolume(0, 0.255, 0.01, 0.155, 0.068, 0.16, C_MARINHO, C_AZUL, { nu: 14, nv: 7, rotX: -0.12 })
    bCab.addVolume(0, 0.215, 0.01, 0.145, 0.025, 0.148, C_OURO, C_CREME, { nu: 12, nv: 4, rotX: -0.12 })
    bCab.addVolume(0, 0.205, 0.14, 0.115, 0.018, 0.085, C_MARINHO, C_MARINHO, { nu: 10, nv: 4, rotX: 0.12 })
    addOlhosSimpaticos(bOlho, bPalp, 0.072, yOlho, zOlho, 0.040, cBr)

    for (const [bB, sx] of [[bBracoE, 1], [bBracoD, -1]]) {
      bB.addVolume(sx * 0.03, -0.12, -0.02, 0.056, 0.19, 0.14, cCin, cBr, { nu: 10, nv: 7, rotZ: sx * 0.16 })
    }
    addPerna(bPernaE, pernaY, 0.034, cBic, cBic)
    addPerna(bPernaD, pernaY, 0.034, cBic, cBic)
    bCauda.addVolume(0, 0.02, -0.08, 0.11, 0.035, 0.14, cBr, cCin, { nu: 8, nv: 5, rotX: 0.22 })
  } else if (id === 'cabra') {
    // 5) CABRA (~1,06 m): lã creme e caramelo, chifres curvados, barbicha + COLETE verde-oliva com sino dourado!
    seedPisca = 0.8
    const cLa = hexLin(0xf0e4ca), cCar = hexLin(0xb88656), cChif = hexLin(0x7c6244), cCasco = hexLin(0x362a22)
    yCab = 0.68; yOlho = 0.13; zOlho = 0.15; ombroX = 0.20; ombroY = 0.56; pernaX = 0.10; pernaY = 0.24; temCauda = true
    caudaPos = [0, 0.30, -0.19]

    bCorpo.addVolume(0, 0.44, 0, 0.20, 0.24, 0.20, cCar, cLa, { nu: 14, nv: 10, rug: 0.07 })
    // Colete de lã verde-oliva + coleira vermelha com sino de latão!
    bCorpo.addVolume(0, 0.46, 0.01, 0.212, 0.165, 0.208, C_VERDE, hexLin(0x64944e), { nu: 14, nv: 8, rug: 0.05 })
    bCorpo.addVolume(0, 0.64, 0.02, 0.14, 0.032, 0.14, C_VERM, C_VERM, { nu: 12, nv: 5 })
    bCorpo.addVolume(0, 0.59, 0.165, 0.044, 0.050, 0.044, C_OURO, C_CREME, { nu: 9, nv: 6 })

    // Cabeça alongada simpática + barbicha + orelhas caídas + 2 chifres curvos suaves (>= 16 pts!)
    bCab.addVolume(0, 0.13, 0.02, 0.155, 0.155, 0.175, cCar, cLa, { nu: 14, nv: 9 })
    bCab.addVolume(0, 0.085, 0.165, 0.088, 0.072, 0.088, cLa, C_CREME, { nu: 10, nv: 7 })
    bCab.addVolume(0, 0.108, 0.245, 0.032, 0.024, 0.022, C_ROSA, C_BOCA, { nu: 7, nv: 5 })
    bCab.addTubo([[0, 0.03, 0.19], [0, -0.04, 0.20], [0, -0.09, 0.18]], [0.038, 0.028, 0.010], 7, () => cLa, { seg: 16 })
    for (const sx of [-1, 1]) {
      bCab.addVolume(sx * 0.17, 0.14, -0.01, 0.045, 0.095, 0.035, cCar, cLa, { nu: 8, nv: 5, rotZ: sx * 0.52 })
      bCab.addTubo([
        [sx * 0.07, 0.24, 0.01], [sx * 0.11, 0.34, -0.03], [sx * 0.14, 0.39, -0.10], [sx * 0.15, 0.36, -0.17],
      ], [0.036, 0.028, 0.020, 0.008], 8, (t) => mistCor(cChif, C_CREME, t * 0.35), { seg: 18 })
    }
    addSorriso(bCab, 0.052, 0.23, 0.044)
    addOlhosSimpaticos(bOlho, bPalp, 0.074, yOlho, zOlho, 0.040, cLa)

    addBraco(bBracoE, 1, 0.28, 0.046, cLa, cCar, cCasco)
    addBraco(bBracoD, -1, 0.28, 0.046, cLa, cCar, cCasco)
    addPerna(bPernaE, pernaY, 0.050, cLa, cCasco)
    addPerna(bPernaD, pernaY, 0.050, cLa, cCasco)
    bCauda.addVolume(0, 0.02, -0.05, 0.052, 0.068, 0.052, cLa, C_CREME, { nu: 7, nv: 5, rotX: 0.4 })
  } else if (id === 'sapo') {
    // 6) SAPO (~0,76 m): gorducho verde-esmeralda, olhões no alto, sorrisão + CHAPÉU DE CHUVA amarelo!
    seedPisca = 1.5
    const cV1 = hexLin(0x368c3e), cV2 = hexLin(0x6ac452), cBar = hexLin(0xe8e4a8)
    yCab = 0.44; yOlho = 0.18; zOlho = 0.10; ombroX = 0.22; ombroY = 0.36; pernaX = 0.12; pernaY = 0.14

    bCorpo.addVolume(0, 0.29, 0, 0.23, 0.20, 0.21, (_u, _v, p) => (p[2] > 0.05 ? cBar : mistCor(cV1, cV2, 0.5)), null, { nu: 14, nv: 10 })
    // Cabeça larga de sapo com bochechas redondas e sorrisão alegre!
    bCab.addVolume(0, 0.08, 0.02, 0.21, 0.135, 0.18, cV1, cV2, { nu: 14, nv: 9 })
    addSorriso(bCab, 0.048, 0.185, 0.095)
    // Olhões altos no topo da cabeça
    for (const sx of [-1, 1]) {
      bCab.addVolume(sx * 0.105, 0.185, 0.075, 0.068, 0.068, 0.065, cV1, cV2, { nu: 10, nv: 7 })
    }
    addOlhosSimpaticos(bOlho, bPalp, 0.105, yOlho, zOlho, 0.052, cV2)
    // CHAPÉU DE CHUVA amarelo vivo entre os olhos com aba larga e folhinha verde!
    bCab.addVolume(0, 0.245, -0.01, 0.22, 0.032, 0.21, C_AMARELO, C_OCRE, { nu: 14, nv: 5, rotX: -0.14 })
    bCab.addVolume(0, 0.30, -0.02, 0.135, 0.095, 0.13, C_AMARELO, C_CREME, { nu: 12, nv: 7, rotX: -0.14, achataBase: 0.45 })
    bCab.addFolhaRedonda(0.11, 0.28, 0.04, 0.6, -0.35, 0.14, 0.08, 0.25, C_VERDE, cV2)

    addBraco(bBracoE, 1, 0.20, 0.045, cV2, cV1)
    addBraco(bBracoD, -1, 0.20, 0.045, cV2, cV1)
    addPerna(bPernaE, pernaY, 0.055, cV1, cV2)
    addPerna(bPernaD, pernaY, 0.055, cV1, cV2)
  } else if (id === 'gato') {
    // 7) GATO (~0,90 m): laranja-marmelada listrado, orelhas pontudas, cauda alta em S + AVENTAL e LAÇO verde-água!
    seedPisca = 2.8
    const cL1 = hexLin(0xd46a24), cL2 = hexLin(0xf2a246), cList = hexLin(0xa24414)
    yCab = 0.56; yOlho = 0.12; zOlho = 0.14; ombroX = 0.19; ombroY = 0.45; pernaX = 0.095; pernaY = 0.18; temCauda = true
    caudaPos = [0, 0.24, -0.17]

    bCorpo.addVolume(0, 0.36, 0, 0.195, 0.22, 0.185, (_u, v, p) => {
      if (p[2] > 0.06) return C_CREME
      return sin(v * PI * 8) > 0.35 ? cList : mistCor(cL1, cL2, 0.55)
    }, null, { nu: 14, nv: 10 })
    // AVENTAL listrado verde-água na frente + LAÇO elegante no pescoço!
    bCorpo.addVolume(0, 0.31, 0.06, 0.185, 0.145, 0.155, (u) => (Math.floor(u * 12) % 2 ? C_TEAL : C_CREME), null, { nu: 14, nv: 7 })
    for (const sx of [-1, 1]) {
      bCorpo.addVolume(sx * 0.068, 0.535, 0.175, 0.062, 0.042, 0.028, C_TEAL, hexLin(0x52a6a0), { nu: 8, nv: 5, rotZ: sx * 0.22 })
    }
    bCorpo.addVolume(0, 0.535, 0.185, 0.028, 0.028, 0.024, C_OURO, C_CREME, { nu: 7, nv: 5 })

    // Cabeça felina fofa + orelhas pontudas arredondadas com interior rosado + focinho + bigodes
    bCab.addVolume(0, 0.13, 0.01, 0.18, 0.155, 0.165, (u, v) => (v < 0.32 && abs(cos(u * PI * 2)) < 0.3 ? cList : mistCor(cL1, cL2, 0.6)), null, { nu: 14, nv: 10 })
    bCab.addVolume(0, 0.08, 0.14, 0.075, 0.052, 0.055, C_CREME, C_CREME, { nu: 10, nv: 6 })
    bCab.addVolume(0, 0.10, 0.192, 0.026, 0.020, 0.018, C_ROSA, C_ROSA, { nu: 7, nv: 5 })
    for (const sx of [-1, 1]) {
      bCab.addTubo([[sx * 0.11, 0.22, 0.01], [sx * 0.14, 0.30, 0.01], [sx * 0.15, 0.35, 0.0]], [[0.062, 0.036], [0.042, 0.026], [0.012, 0.010]], 8, () => cL1, { seg: 16 })
      bCab.addVolume(sx * 0.125, 0.27, 0.032, 0.028, 0.048, 0.012, C_ROSA, C_ROSA, { nu: 6, nv: 4, rotZ: -sx * 0.18 })
      bCab.addTubo([[sx * 0.06, 0.08, 0.17], [sx * 0.15, 0.085, 0.16], [sx * 0.23, 0.07, 0.12]], 0.005, 5, () => C_CREME, { seg: 16 })
    }
    addSorriso(bCab, 0.055, 0.182, 0.042)
    addOlhosSimpaticos(bOlho, bPalp, 0.074, yOlho, zOlho, 0.044, cL2)

    addBraco(bBracoE, 1, 0.23, 0.048, cL2, cL1, C_CREME)
    addBraco(bBracoD, -1, 0.23, 0.048, cL2, cL1, C_CREME)
    addPerna(bPernaE, pernaY, 0.050, cL1, C_CREME)
    addPerna(bPernaD, pernaY, 0.050, cL1, C_CREME)
    bCauda.addTubo([[0, 0, 0], [0, 0.08, -0.16], [0, 0.26, -0.22], [0, 0.42, -0.14]], [0.052, 0.048, 0.044, 0.036], 8,
      (t) => (Math.floor(t * 7) % 2 ? cList : cL2), { seg: 18 })
  } else {
    // 8) URSO (~1,18 m): grandão fofo cor de mel e canela, orelhas redondas + JARDINEIRA vermelha com suspensórios!
    seedPisca = 0.5
    const cU1 = hexLin(0x7c4a26), cU2 = hexLin(0xb87640), cFoc = hexLin(0xe8c89c)
    yCab = 0.78; yOlho = 0.15; zOlho = 0.19; ombroX = 0.27; ombroY = 0.64; pernaX = 0.13; pernaY = 0.24; temCauda = true
    caudaPos = [0, 0.30, -0.24]

    bCorpo.addVolume(0, 0.49, 0, 0.28, 0.30, 0.26, cU1, cU2, { nu: 16, nv: 10, rug: 0.05 })
    // JARDINEIRA vermelha + 2 suspensórios + 2 botões dourados!
    bCorpo.addVolume(0, 0.37, 0.01, 0.288, 0.185, 0.268, (u) => (Math.floor(u * 14) % 2 ? C_VERM : hexLin(0x9e3228)), null, { nu: 16, nv: 8 })
    for (const sx of [-1, 1]) {
      bCorpo.addTubo([
        [sx * 0.12, 0.50, 0.24], [sx * 0.14, 0.72, 0.14], [sx * 0.14, 0.74, -0.10], [sx * 0.12, 0.50, -0.22],
      ], [0.036, 0.034, 0.034, 0.036], 7, () => C_VERM, { seg: 18 })
      bCorpo.addVolume(sx * 0.12, 0.52, 0.258, 0.026, 0.026, 0.016, C_OURO, C_CREME, { nu: 7, nv: 5 })
    }

    // Cabeça grandona amigável de urso + orelhas redondas + focinho largo + nariz de botão
    bCab.addVolume(0, 0.16, 0.01, 0.225, 0.205, 0.215, cU1, cU2, { nu: 16, nv: 10, rug: 0.04 })
    bCab.addVolume(0, 0.105, 0.185, 0.115, 0.088, 0.092, cFoc, C_CREME, { nu: 12, nv: 8 })
    bCab.addVolume(0, 0.142, 0.268, 0.044, 0.034, 0.030, C_OLHO_P, C_BOCA, { nu: 8, nv: 6 })
    for (const sx of [-1, 1]) {
      bCab.addVolume(sx * 0.18, 0.32, -0.01, 0.072, 0.072, 0.048, cU1, cU2, { nu: 10, nv: 6 })
      bCab.addVolume(sx * 0.18, 0.32, 0.026, 0.042, 0.042, 0.022, cFoc, cFoc, { nu: 7, nv: 4 })
    }
    addSorriso(bCab, 0.068, 0.255, 0.058)
    addOlhosSimpaticos(bOlho, bPalp, 0.088, yOlho, zOlho, 0.046, cU2)

    addBraco(bBracoE, 1, 0.32, 0.074, cU2, cU1, cU1)
    addBraco(bBracoD, -1, 0.32, 0.074, cU2, cU1, cU1)
    addPerna(bPernaE, pernaY, 0.076, cU1, cU1)
    addPerna(bPernaD, pernaY, 0.076, cU1, cU1)
    bCauda.addVolume(0, 0, -0.04, 0.072, 0.072, 0.072, cU1, cU2, { nu: 8, nv: 5 })
  }

  const matCorpo = col.m(criarMatIlha(T, { roughness: 0.80, side: T.DoubleSide }))
  const matOlho = col.m(new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.12, metalness: 0.06 }))

  const raiz = new T.Group()
  const tronco = new T.Group()
  tronco.add(malha(T, col.g(bCorpo.construirGeo(T)), matCorpo, `${id}-corpo`))

  const cabeca = new T.Group()
  cabeca.position.set(0, yCab, 0)
  cabeca.add(
    malha(T, col.g(bCab.construirGeo(T)), matCorpo, `${id}-cabeca`),
    malha(T, col.g(bOlho.construirGeo(T)), matOlho, `${id}-olhos`, false),
  )
  const palpPivo = new T.Group()
  palpPivo.position.set(0, yOlho + 0.055, zOlho + 0.014)
  const mPalp = malha(T, col.g(bPalp.construirGeo(T)), matCorpo, `${id}-palp`, false)
  mPalp.position.set(0, -0.055, 0)
  palpPivo.add(mPalp)
  cabeca.add(palpPivo)
  tronco.add(cabeca)

  const bracoE = new T.Group()
  bracoE.position.set(ombroX, ombroY, 0.01)
  bracoE.add(malha(T, col.g(bBracoE.construirGeo(T)), matCorpo, `${id}-braco-e`))
  const bracoD = new T.Group()
  bracoD.position.set(-ombroX, ombroY, 0.01)
  bracoD.add(malha(T, col.g(bBracoD.construirGeo(T)), matCorpo, `${id}-braco-d`))
  tronco.add(bracoE, bracoD)

  let cauda = null
  if (temCauda && bCauda.idx.length > 0) {
    cauda = new T.Group()
    cauda.position.set(caudaPos[0], caudaPos[1], caudaPos[2])
    cauda.add(malha(T, col.g(bCauda.construirGeo(T)), matCorpo, `${id}-cauda`))
    tronco.add(cauda)
  }

  const pernaE = new T.Group()
  pernaE.position.set(pernaX, pernaY, 0)
  pernaE.add(malha(T, col.g(bPernaE.construirGeo(T)), matCorpo, `${id}-perna-e`))
  const pernaD = new T.Group()
  pernaD.position.set(-pernaX, pernaY, 0)
  pernaD.add(malha(T, col.g(bPernaD.construirGeo(T)), matCorpo, `${id}-perna-d`))

  raiz.add(tronco, pernaE, pernaD)
  grupo.add(raiz)

  let faseAnda = 0
  function atualizar(t = 0, dt = 0, estado = undefined) {
    const tt = Number.isFinite(t) ? t : 0
    const d = Number.isFinite(dt) && dt > 0 ? min(dt, 0.08) : 0
    const anda = lim(Number.isFinite(estado?.anda) ? estado.anda : 0)
    const fala = lim(Number.isFinite(estado?.fala) ? estado.fala : 0)
    const contente = lim(Number.isFinite(estado?.contente) ? estado.contente : 0)
    const noite = lim(Number.isFinite(estado?.noite) ? estado.noite : 0)

    faseAnda += d * (3.0 + anda * 6.5)
    const passo = sin(faseAnda) * anda
    const puloFel = abs(sin(tt * 5.2 + seedPisca)) * 0.14 * contente
    const resp = sin(tt * (2.4 - noite * 0.7) + seedPisca)

    // Corpo: respiração suave + gingado ao andar + pulinhos alegres quando contente!
    raiz.position.set(0, puloFel + abs(passo) * 0.035, 0)
    tronco.position.set(0, resp * 0.012, 0)
    tronco.rotation.set(anda * 0.08 - contente * 0.06, sin(tt * 2.2) * 0.06 * fala, passo * 0.08 + sin(tt * 3.5) * 0.05 * contente)

    // Cabeça: acena ao falar, inclina simpática quando contente, relaxa de leve à noite
    cabeca.rotation.set(
      sin(tt * 7.5) * 0.12 * fala + noite * 0.08 - contente * 0.06,
      sin(tt * 2.1 + seedPisca) * (0.08 + fala * 0.14),
      cos(tt * 3.2) * 0.08 * (fala + contente),
    )

    // Pestanejar natural determinístico (e pálpebra um pouco mais sonolenta à noite)
    const cic = (tt + seedPisca) % 3.6
    const pisca = cic < 0.15 ? sin((cic / 0.15) * PI) : 0
    const fecha = lim(Math.max(noite * 0.25, pisca), 0, 1)
    palpPivo.visible = fecha > 0.04
    palpPivo.scale.set(1, 0.1 + fecha * 0.95, 1)

    // Braços / asas: balançam ao andar, acenam no falar e sobem felizes em contente!
    const acenoE = -contente * (1.85 + sin(tt * 8.0) * 0.35) - fala * (0.45 + sin(tt * 6.5) * 0.28)
    const acenoD = -contente * (1.85 - sin(tt * 8.0) * 0.35) - fala * (0.35 - sin(tt * 6.5) * 0.22)
    bracoE.rotation.set(passo * 0.65 + acenoE, 0, 0.12 + contente * 0.32 + resp * 0.04)
    bracoD.rotation.set(-passo * 0.65 + acenoD, 0, -0.12 - contente * 0.32 - resp * 0.04)

    // Pernas: alternam sem atravessar y = 0
    pernaE.rotation.set(-passo * 0.62, 0, 0)
    pernaD.rotation.set(passo * 0.62, 0, 0)

    if (cauda) {
      cauda.rotation.set(0, sin(tt * (2.6 + contente * 6.5)) * (0.14 + contente * 0.35), 0)
    }
  }

  atualizar(0, 0, undefined)
  return { grupo, atualizar, desligar: () => col.desligar() }
}
