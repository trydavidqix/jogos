// Móveis da cozinha (MOVEIS: mesa, bancada com pia, fogão de ferro com brasa e chaminé,
// armário com vidro, banco de 3 pés, sacos de farinha) e rampas de livros, régua e palitos
// por baixo do TRILHO (sem nunca invadir os 3,2 m acima da linha do comboio!).
import { COZINHA, MOVEIS, JANELA, TRILHO } from '../plano.js'
import {
  criarRng, criarQuadro, quadroEm,
  BancoCor, hexLin, mistCor,
  addCaixaBoleada, addTuboArcoCor, addEsferaArcoCor, addSuperficieArco,
  criarMatMadeiraCor, criarMatCeramica, criarMatFerro, criarMatPanoCor, brilhoVivo,
} from './base4.js'

const { sin, cos, atan2, hypot, max, PI } = Math

const COR_MAD_MESA = hexLin(0x9a6d42)
const COR_MAD_ESCURA = hexLin(0x634124)
const COR_MAD_CLARA = hexLin(0xbfa072)
const COR_PEDRA_PIA = hexLin(0xc8c0b0)
const COR_FERRO = hexLin(0x3a3c42)
const COR_AZULEJO_FOG = hexLin(0x406c8e)
const COR_SACO_A = hexLin(0xd9ccb0)
const COR_SACO_B = hexLin(0xc4b392)
const COR_FARINHA = hexLin(0xf2ece0)
const COR_LIVROS = [hexLin(0x8e332b), hexLin(0x2d4e6e), hexLin(0x3a6140), hexLin(0xa8762c), hexLin(0x683c5c)]
const COR_PAGINA = hexLin(0xe8dec2)
const COR_REGUA = hexLin(0xd4ae62)
const COR_PALITO = hexLin(0xd9c298)
const COR_BRASA_BASE = hexLin(0x7a1c08)
const COR_BRASA_TOPO = hexLin(0xff8e24)

/** Constrói todos os móveis de MOVEIS e os suportes de livros/régua/palitos sob o TRILHO. */
export function construirMoveisCozinha(ctx) {
  const { T, mats, cozinha, luzes } = ctx
  const rng = criarRng(4022)

  const bMad = new BancoCor()
  const bPedra = new BancoCor()
  const bFerro = new BancoCor()
  const bPano = new BancoCor()
  const bLivros = new BancoCor()
  const bBrasa = new BancoCor()

  construirMesa(bMad)
  construirBancadaEPia(bMad, bPedra, bFerro)
  construirFogao(bFerro, bPedra, bBrasa, luzes)
  construirArmario(T, cozinha, bMad, bPedra)
  construirBanco3Pes(bMad)
  construirSacosFarinha(bPano, bMad, rng)
  construirSuportesTrilho(bLivros, bMad, rng)

  const mMad = bMad.finalizar(T, criarMatMadeiraCor(T, mats, 0.16), 'cozinha-moveis-madeira', { sombra: true, recebeSombra: true })
  const mPedra = bPedra.finalizar(T, criarMatCeramica(T, 0.55), 'cozinha-moveis-pedra', { sombra: true, recebeSombra: true })
  const mFerro = bFerro.finalizar(T, criarMatFerro(T), 'cozinha-fogao-ferro', { sombra: true, recebeSombra: true })
  const mPano = bPano.finalizar(T, criarMatPanoCor(T, mats), 'cozinha-sacos', { sombra: true, recebeSombra: true })
  const mLivros = bLivros.finalizar(T, criarMatCeramica(T, 0.62), 'cozinha-rampas-livros', { sombra: true, recebeSombra: true })

  const matBrasa = brilhoVivo(new T.MeshStandardMaterial({
    color: 0x5c1808, vertexColors: true, emissive: 0xff6e18, emissiveIntensity: 2.2, roughness: 0.4,
  }), 0.25, 1.8)
  const mBrasa = bBrasa.finalizar(T, matBrasa, 'cozinha-fogao-brasa', { sombra: false, recebeSombra: false })

  for (const m of [mMad, mPedra, mFerro, mPano, mLivros, mBrasa]) {
    if (m) cozinha.add(m)
  }

  return function atualizarMoveis(t) {
    matBrasa.emissiveIntensity = 2.0 + sin(t * 4.2) * 0.35 + sin(t * 7.1) * 0.15
  }
}

/** Mesa grande de moleiro: tampo de tábuas boleadas (y0..y1 = 7.2..8) e 4 pés torneados nos cantos. */
function construirMesa(bMad) {
  const m = MOVEIS.mesa
  const q = criarQuadro(m.x, 0, m.z)
  const esp = m.y1 - m.y0 // 0.8

  // Tampo feito de 5 pranchas largas boleadas lado a lado (sem face lisa única!)
  const nP = 5, largP = (m.hz * 2) / nP
  for (let i = 0; i < nP; i++) {
    const lz = -m.hz + (i + 0.5) * largP
    const tom = i % 2 === 0 ? COR_MAD_MESA : mistCor(COR_MAD_MESA, COR_MAD_CLARA, 0.35)
    addCaixaBoleada(bMad, quadroEm(q, 0, m.y0 + esp * 0.5, lz), m.hx * 2, esp, largP - 0.08, 0.14, tom)
  }

  // Saia alta logo abaixo do tampo (y = 6.3..7.2) mantendo o vão inferior livre para o avião voar!
  addCaixaBoleada(bMad, quadroEm(q, 0, m.y0 - 0.45, m.hz - 1.1), m.hx * 2 - 2.4, 0.9, 0.5, 0.08, COR_MAD_ESCURA)
  addCaixaBoleada(bMad, quadroEm(q, 0, m.y0 - 0.45, -m.hz + 1.1), m.hx * 2 - 2.4, 0.9, 0.5, 0.08, COR_MAD_ESCURA)

  // 4 pés torneados nos cantos (fino, dentro da caixa da mesa)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = sx * (m.hx - 1.25), pz = sz * (m.hz - 1.15)
      addTuboArcoCor(bMad, q, [
        [px, 0, pz], [px, 1.4, pz], [px, 3.6, pz], [px, 5.8, pz], [px, m.y0 + 0.1, pz],
      ], [0.58, 0.44, 0.56, 0.46, 0.62], 10, (t) => mistCor(COR_MAD_ESCURA, COR_MAD_MESA, t))
    }
  }
}

/** Bancada norte (y = 0..9) com portas de almofada, tampo boleado e pia de pedra sob JANELA. */
function construirBancadaEPia(bMad, bPedra, bFerro) {
  const b = MOVEIS.bancada
  const q = criarQuadro(b.x, 0, b.z)
  const hCorpo = b.y1 - 0.85

  // Corpo de madeira com 7 painéis/portas em relevo na frente (+z)
  addCaixaBoleada(bMad, quadroEm(q, 0, hCorpo * 0.5, -0.15), b.hx * 2 - 0.2, hCorpo, b.hz * 2 - 0.4, 0.14, COR_MAD_ESCURA)
  const nPortas = 7, largP = (b.hx * 2 - 2.0) / nPortas
  for (let i = 0; i < nPortas; i++) {
    const px = -b.hx + 1.0 + (i + 0.5) * largP
    addCaixaBoleada(bMad, quadroEm(q, px, hCorpo * 0.5, b.hz - 0.28), largP - 0.45, hCorpo - 1.4, 0.35, 0.08, COR_MAD_MESA)
    // Puxador de ferro/bronze em cada porta
    addEsferaArcoCor(bFerro, quadroEm(q, px + largP * 0.26, hCorpo * 0.62, b.hz - 0.02), 0.22, 0.22, 0.22, () => COR_FERRO, 7, 5)
  }

  // Tampo de pedra boleado em 3 trechos (deixando o buraco da pia sob JANELA.x!)
  const piaX = JANELA.x - b.x
  const piaL = 6.2
  const esqL = (piaX - piaL * 0.5) - (-b.hx)
  const dirL = b.hx - (piaX + piaL * 0.5)
  addCaixaBoleada(bPedra, quadroEm(q, -b.hx + esqL * 0.5, b.y1 - 0.42, 0), esqL, 0.85, b.hz * 2, 0.14, COR_PEDRA_PIA)
  addCaixaBoleada(bPedra, quadroEm(q, b.hx - dirL * 0.5, b.y1 - 0.42, 0), dirL, 0.85, b.hz * 2, 0.14, COR_PEDRA_PIA)
  // Bordas frontal e traseira + fundo da pia escavada
  addCaixaBoleada(bPedra, quadroEm(q, piaX, b.y1 - 0.42, b.hz - 0.55), piaL + 0.2, 0.85, 1.1, 0.10, COR_PEDRA_PIA)
  addCaixaBoleada(bPedra, quadroEm(q, piaX, b.y1 - 0.42, -b.hz + 0.65), piaL + 0.2, 0.85, 1.3, 0.10, COR_PEDRA_PIA)
  addCaixaBoleada(bPedra, quadroEm(q, piaX, b.y1 - 1.65, 0), piaL, 0.45, b.hz * 2 - 1.6, 0.08, mistCor(COR_PEDRA_PIA, COR_FERRO, 0.25))

  // Torneira curvada de ferro/bronze atrás da pia
  addTuboArcoCor(bFerro, q, [
    [piaX, b.y1, -b.hz + 0.8],
    [piaX, b.y1 + 2.2, -b.hz + 0.8],
    [piaX, b.y1 + 2.6, -b.hz + 1.8],
    [piaX, b.y1 + 1.9, -b.hz + 2.3],
  ], [0.24, 0.20, 0.18, 0.15], 8, () => COR_FERRO)
}

/** Fogão de ferro fundido e azulejo com brasa acesa, chaminé até o teto e panela em cima. */
function construirFogao(bFerro, bPedra, bBrasa, luzes) {
  const f = MOVEIS.fogao
  const q = criarQuadro(f.x, 0, f.z)

  // Base de alvenaria/azulejo + corpo de ferro fundido boleado + chapa superior
  addCaixaBoleada(bPedra, quadroEm(q, 0, 1.6, 0), f.hx * 2 - 0.4, 3.2, f.hz * 2 - 0.4, 0.16, COR_AZULEJO_FOG)
  addCaixaBoleada(bFerro, quadroEm(q, 0, 6.1, 0), f.hx * 2, 5.8, f.hz * 2, 0.24, COR_FERRO)
  addCaixaBoleada(bFerro, quadroEm(q, 0, f.y1 - 0.25, 0), f.hx * 2 + 0.3, 0.55, f.hz * 2 + 0.3, 0.12, COR_FERRO)

  // Portinhola do forno e fornalha na face oeste (-x, voltada para a cozinha) com BRASA viva!
  addCaixaBoleada(bFerro, quadroEm(q, -f.hx - 0.12, 6.0, 2.2), 0.28, 3.2, 4.2, 0.08, COR_FERRO)
  addCaixaBoleada(bFerro, quadroEm(q, -f.hx - 0.12, 6.0, -2.5), 0.28, 2.6, 3.2, 0.08, COR_FERRO)
  // Brasa viva visível pela fresta da fornalha e numa boca do fogão!
  addEsferaArcoCor(bBrasa, quadroEm(q, -f.hx - 0.02, 5.6, -2.5), 0.26, 0.85, 1.2, (u, v) => mistCor(COR_BRASA_TOPO, COR_BRASA_BASE, v), 8, 5)
  addEsferaArcoCor(bBrasa, quadroEm(q, -1.2, f.y1 + 0.05, 1.8), 1.4, 0.18, 1.4, (u, v) => mistCor(COR_BRASA_TOPO, COR_BRASA_BASE, v), 10, 4)

  // Chaminé grossa subindo do fogão (y = 9.5) até o teto (y = 27) — dentro da pegada do fogão!
  addTuboArcoCor(bFerro, q, [
    [1.6, f.y1 - 0.2, -3.2],
    [1.8, 17.5, -3.2],
    [2.0, COZINHA.alto + 0.3, -3.2],
  ], [1.45, 1.35, 1.40], 12, () => COR_FERRO)

  // Panela grande de ferro com tampo e 2 alças sobre a chapa acesa (altura < 3 m acima do tampo!)
  const qPan = quadroEm(q, -1.2, f.y1, 1.8)
  addTuboArcoCor(bFerro, qPan, [[0, 0, 0], [0, 1.2, 0], [0, 2.35, 0]], [1.55, 1.85, 1.70], 14, () => COR_FERRO)
  addEsferaArcoCor(bFerro, quadroEm(qPan, 0, 2.42, 0), 1.72, 0.35, 1.72, () => COR_FERRO, 12, 5)
  addEsferaArcoCor(bFerro, quadroEm(qPan, 0, 2.82, 0), 0.30, 0.22, 0.30, () => COR_FERRO, 8, 4)

  luzes.push({ x: f.x - f.hx - 2.0, y: 6.2, z: f.z - 2.0, cor: 0xff7b28, forca: 2.8 })
}

/** Armário alto na parede oeste (y = 0..21) com prateleiras de louça atrás de portas com vidro. */
function construirArmario(T, cozinha, bMad, bPedra) {
  const a = MOVEIS.armario
  const q = criarQuadro(a.x, 0, a.z)

  // Base fechada (y = 0..8.5) + corpo superior (y = 8.5..21) com 3 prateleiras cheias de pratos!
  addCaixaBoleada(bMad, quadroEm(q, 0, 4.25, 0), a.hx * 2, 8.5, a.hz * 2, 0.16, COR_MAD_ESCURA)
  // Traseira e laterais da cristaleira superior
  addCaixaBoleada(bMad, quadroEm(q, -a.hx + 0.4, 14.7, 0), 0.8, 12.5, a.hz * 2, 0.10, COR_MAD_ESCURA)
  addCaixaBoleada(bMad, quadroEm(q, 0, 14.7, -a.hz + 0.4), a.hx * 2, 12.5, 0.8, 0.10, COR_MAD_MESA)
  addCaixaBoleada(bMad, quadroEm(q, 0, 14.7, a.hz - 0.4), a.hx * 2, 12.5, 0.8, 0.10, COR_MAD_MESA)
  addCaixaBoleada(bMad, quadroEm(q, 0.1, a.y1 - 0.45, 0), a.hx * 2 + 0.4, 0.9, a.hz * 2 + 0.4, 0.14, COR_MAD_ESCURA)

  // 3 prateleiras com pilhas de pratos e jarras de cerâmica visíveis!
  for (const yp of [11.5, 14.8, 18.0]) {
    addCaixaBoleada(bMad, quadroEm(q, 0, yp, 0), a.hx * 2 - 0.4, 0.42, a.hz * 2 - 0.8, 0.06, COR_MAD_CLARA)
    for (let k = -2; k <= 2; k++) {
      const lz = k * 2.6
      if (k % 2 === 0) {
        // Pilha de 3 pratos creme/azul
        for (let p = 0; p < 3; p++) {
          addEsferaArcoCor(bPedra, quadroEm(q, 0.4, yp + 0.35 + p * 0.28, lz), 1.05, 0.16, 1.05, () => COR_PEDRA_PIA, 10, 4)
        }
      } else {
        // Jarra de cerâmica azul
        addTuboArcoCor(bPedra, quadroEm(q, 0.4, yp + 0.2, lz), [[0, 0, 0], [0, 0.8, 0], [0, 1.8, 0], [0, 2.3, 0]], [0.55, 0.85, 0.42, 0.52], 10, () => COR_AZULEJO_FOG)
      }
    }
  }

  // Molduras das portas frontais (+x) + vidro translúcido fino
  for (const lz of [-a.hz * 0.5, a.hz * 0.5]) {
    addCaixaBoleada(bMad, quadroEm(q, a.hx - 0.18, 14.7, lz - a.hz * 0.46), 0.36, 12.0, 0.45, 0.06, COR_MAD_MESA)
    addCaixaBoleada(bMad, quadroEm(q, a.hx - 0.18, 14.7, lz + a.hz * 0.46), 0.36, 12.0, 0.45, 0.06, COR_MAD_MESA)
  }
  const bVid = new BancoCor()
  addSuperficieArco(bVid, q, 2, 2, (u, v) => [a.hx - 0.10, 9.0 + v * 11.4, -a.hz + 0.9 + u * (a.hz * 2 - 1.8)], () => COR_PEDRA_PIA, { inverter: false })
  const matVidro = new T.MeshStandardMaterial({ color: 0xd8eef5, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.24, depthWrite: false })
  const mVidro = bVid.finalizar(T, matVidro, 'cozinha-armario-vidro', { sombra: false, recebeSombra: false })
  if (mVidro) cozinha.add(mVidro)
}

/** Banquinho redondo boleado com 3 pés abertos (gostoso de voar por baixo!). */
function construirBanco3Pes(bMad) {
  const b = MOVEIS.banco
  const q = criarQuadro(b.x, 0, b.z)
  const hAss = b.y1 - b.y0 // 0.6
  addTuboArcoCor(bMad, q, [[0, b.y0, 0], [0, b.y0 + hAss * 0.5, 0], [0, b.y1, 0]], [b.hx * 0.92, b.hx, b.hx * 0.92], 16, () => COR_MAD_MESA)
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * PI * 2 + 0.4
    addTuboArcoCor(bMad, q, [
      [cos(a) * (b.hx * 0.78), 0, -sin(a) * (b.hx * 0.78)],
      [cos(a) * (b.hx * 0.56), b.y0 + 0.1, -sin(a) * (b.hx * 0.56)],
    ], [0.36, 0.44], 8, () => COR_MAD_ESCURA)
  }
}

/** Sacos gordos de farinha em panoCor dentro da caixa MOVEIS.sacos. */
function construirSacosFarinha(bPano, bMad, rng) {
  const s = MOVEIS.sacos
  const q = criarQuadro(s.x, 0, s.z)
  const defs = [
    { x: -2.4, z: -1.4, r: 2.3, h: 6.4 },
    { x: 2.1, z: -1.6, r: 2.4, h: 6.8 },
    { x: -0.2, z: 1.5, r: 2.5, h: 5.8 },
    { x: 3.0, z: 1.8, r: 2.0, h: 5.2 },
    { x: -3.2, z: 1.9, r: 1.9, h: 4.9 },
  ]
  for (let i = 0; i < defs.length; i++) {
    const d = defs[i]
    const cor = i % 2 === 0 ? COR_SACO_A : COR_SACO_B
    const qs = quadroEm(q, d.x, 0, d.z, rng.faixa(0, PI))
    // Corpo bojudinho do saco amarrado no pescoço
    addTuboArcoCor(bPano, qs, [
      [0, 0, 0], [0, d.h * 0.35, 0], [0, d.h * 0.72, 0], [0, d.h * 0.84, 0], [0, d.h, 0],
    ], [d.r * 0.85, d.r, d.r * 0.76, d.r * 0.32, d.r * 0.56], 12, (t) => mistCor(cor, COR_FARINHA, t > 0.7 ? 0.45 : 0.08))
    // Corda amarrando o pescoço
    addTuboArcoCor(bMad, qs, [[0, d.h * 0.81, 0], [0, d.h * 0.87, 0]], d.r * 0.36, 10, () => COR_MAD_ESCURA)
  }
}

/**
 * Rampas de livros, régua gigante e palitos de apoio EXCLUSIVAMENTE POR BAIXO do TRILHO
 * (garantindo os 3,2 m livres acima de cada ponto do TRILHO!).
 */
function construirSuportesTrilho(bLivros, bMad, rng) {
  const n = TRILHO.length
  const mesa = MOVEIS.mesa, banc = MOVEIS.bancada

  const sobreMovel = (x, z, y) => {
    if (Math.abs(x - mesa.x) < mesa.hx && Math.abs(z - mesa.z) < mesa.hz && y > mesa.y0) return true
    if (Math.abs(x - banc.x) < banc.hx && Math.abs(z - banc.z) < banc.hz && y > banc.y0) return true
    return false
  }

  for (let i = 0; i < n; i++) {
    const pA = TRILHO[i]
    const pB = TRILHO[(i + 1) % n]
    const yMed = (pA[1] + pB[1]) * 0.5
    if (yMed < 0.75) continue // trecho rente ao chão

    const mx = (pA[0] + pB[0]) * 0.5
    const mz = (pA[2] + pB[2]) * 0.5
    if (sobreMovel(pA[0], pA[2], pA[1]) && sobreMovel(pB[0], pB[2], pB[1])) continue

    const dx = pB[0] - pA[0], dy = pB[1] - pA[1], dz = pB[2] - pA[2]
    const compH = hypot(dx, dz) || 1
    const comp3 = hypot(dx, dy, dz) || 1
    const rotY = atan2(dx, dz)
    const pitch = -atan2(dy, compH)
    // Prancha/régua exatamente ABAIXO do trilho (topo em yMed - 0.12 -> nunca sobe acima do trilho!)
    const ehRegua = i >= 9 && i <= 11 // ponte da mesa até a bancada!
    const qR = criarQuadro(mx, yMed - 0.36, mz, rotY, pitch, 0)
    if (ehRegua) {
      addCaixaBoleada(bLivros, qR, 3.0, 0.44, comp3 + 0.6, 0.06,
        (nx, ny, nz) => (Math.abs(nx) > 0.75 && sin(nz * 22) > 0.4 ? COR_MAD_ESCURA : COR_REGUA))
    } else {
      addCaixaBoleada(bMad, qR, 2.8, 0.42, comp3 + 0.5, 0.06, COR_MAD_CLARA)
    }

    // Pilares de apoio sob o ponto pA: livros empilhados nas rampas e palitos cruzados sob a régua!
    if (pA[1] > 1.0 && !sobreMovel(pA[0], pA[2], pA[1])) {
      const altApoio = pA[1] - 0.55
      if (ehRegua) {
        // Cavalete de 2 palitos de madeira cruzados até o chão
        const qP = criarQuadro(pA[0], 0, pA[2], rotY)
        addTuboArcoCor(bLivros, qP, [[-1.2, 0, 0], [-0.9, altApoio, 0]], 0.24, 6, () => COR_PALITO)
        addTuboArcoCor(bLivros, qP, [[1.2, 0, 0], [0.9, altApoio, 0]], 0.24, 6, () => COR_PALITO)
        addTuboArcoCor(bLivros, qP, [[-1.1, altApoio * 0.25, 0], [1.0, altApoio * 0.85, 0]], 0.16, 5, () => COR_PALITO)
      } else {
        // Pilha escalonada de livros grossos encadernados (cores variadas + páginas creme!)
        const espLivro = 1.25
        const nLivros = max(1, Math.floor(altApoio / espLivro))
        const altReal = altApoio / nLivros
        for (let k = 0; k < nLivros; k++) {
          const corCapa = COR_LIVROS[(i + k) % COR_LIVROS.length]
          const yL = (k + 0.5) * altReal
          const ql = criarQuadro(pA[0] + rng.faixa(-0.2, 0.2), yL, pA[2] + rng.faixa(-0.2, 0.2), rotY + rng.faixa(-0.28, 0.28))
          addCaixaBoleada(bLivros, ql, 4.4, altReal - 0.06, 5.6, 0.08,
            (nx, ny, nz) => (Math.abs(ny) < 0.7 && nx > -0.75 ? COR_PAGINA : corCapa))
        }
      }
    }
  }
}
