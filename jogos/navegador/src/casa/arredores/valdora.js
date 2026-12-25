// Arredores da ilha Reino de Valdora (20 a 160 m):
// Colinas verdes com casas de feira (telhados de terracota, ocre e ardósia, torres e janelas
// acesas à noite), castelo de conto de fadas ao longe, bandeirolas festivas e balões de papel.
// Orçamento: ~7 chamadas, ~35 mil triângulos.
import {
  CX, CZ, BancoArredor, criarRng, hexLin, mistCor, pontoAnel,
  criarMatPintado, criarMatAceso, adicionarMalha, criarRecursos,
  criarParticulasGPU, lim,
} from './base.js'

const { sin, cos, min, PI } = Math

const COR_RELVA_B = hexLin(0x4b7438)
const COR_RELVA_T = hexLin(0x7ca24a)
const COR_MURO_B = hexLin(0xc8b48e)
const COR_MURO_T = hexLin(0xe8dbc0)
const COR_PEDRA_B = hexLin(0x7d776e)
const COR_PEDRA_T = hexLin(0xbcb2a2)
const COR_TELHA_A = hexLin(0xb24a38)
const COR_TELHA_B = hexLin(0xd28b3c)
const COR_TELHA_C = hexLin(0x436785)

/** Constrói os arredores do Reino de Valdora. */
export function criarArredoresValdora(T) {
  const grupo = new T.Group()
  grupo.name = 'arredores-valdora'
  const rec = criarRecursos()
  const rng = criarRng(602)
  const uNoite = { value: 0 }

  const bColina = new BancoArredor()
  const bParedes = new BancoArredor()
  const bTelhado = new BancoArredor()
  const bJanela = new BancoArredor()

  // === 1. COLINAS VERDES DOURADAS AO REDOR DA FEIRA (26 a 156 m) ===
  const colinas = [
    [0.35, 52, 24, 9], [1.15, 68, 28, 12], [2.10, 60, 26, 10], [2.95, 58, 24, 9],
    [-2.55, 76, 30, 12], [-1.75, 118, 42, 20], [-0.85, 92, 32, 13], [-0.15, 66, 22, 8],
    [1.52, 118, 44, 24], // morro alto do castelo ao longe!
    [0.72, 132, 38, 18], [2.52, 128, 36, 17], [-2.95, 138, 40, 18],
  ]
  for (let i = 0; i < colinas.length; i++) {
    const [a, d, r, h] = colinas[i]
    const [x, z] = pontoAnel(a, d)
    bColina.addRocha(x, -2.0, z, r, h, r * (0.85 + rng() * 0.28), COR_RELVA_B, COR_RELVA_T, 10 + i * 5, 11, 6, 0.16, { achataTopo: 0.25 })
  }

  // === 2. TORRES DA VILA (as casas são modelos prontos, em vizinhos.js) ===
  const telhasPal = [
    [COR_TELHA_A, hexLin(0xd46a52)],
    [COR_TELHA_B, hexLin(0xebaa56)],
    [COR_TELHA_C, hexLin(0x6389a8)],
  ]
  // 4 Torres esguias da vila com cúpula colorida
  for (let i = 0; i < 4; i++) {
    const a = [0.42, 1.18, 2.42, -2.42][i]
    const d = [50, 56, 52, 60][i]
    const [tx, tz] = pontoAnel(a, d)
    const hT = 16 + (i % 2) * 4.5
    bParedes.addTuboOrg([[tx, 0, tz], [tx, hT * 0.55, tz], [tx, hT, tz]], [3.4, 3.0, 3.3], 9,
      (t) => mistCor(COR_PEDRA_B, COR_MURO_T, t * 0.85), { rug: 0.06, seed: 110 + i })
    const [tB, tT] = telhasPal[(i + 2) % 3]
    bTelhado.addTelhadoTorre(tx, hT - 0.2, tz, 4.1, 7.8, tB, tT, 120 + i, 9)
    const angC = Math.atan2(CZ - tz, CX - tx)
    bJanela.addBlocoOrg(tx + cos(angC) * 3.1, hT * 0.72, tz + sin(angC) * 3.1, 1.2, 2.0, 0.4, -angC + PI * 0.5,
      hexLin(0xf8cf76), hexLin(0xffebb0), 140 + i, { segX: 1, segY: 1, rug: 0.02 })
  }

  // === 3. CASTELO DE CONTO DE FADAS AO LONGE (no morro em ang = 1,52, dist = 114 m) ===
  const [kx, kz] = pontoAnel(1.52, 114)
  const ky = 16.5
  bParedes.addBlocoOrg(kx, ky - 4, kz, 26, 20, 18, 0.22, COR_PEDRA_B, COR_PEDRA_T, 200, { segX: 3, segY: 2, rug: 0.08 })
  bParedes.addBlocoOrg(kx, ky + 14, kz, 14, 14, 12, 0.22, COR_PEDRA_T, COR_MURO_T, 201, { segX: 2, segY: 2, rug: 0.06 })
  const torresCast = [
    [0, 0, 5.2, 34, 13, 2], [-12, -6, 3.8, 24, 9.5, 0], [12, -5, 3.8, 25, 10, 0],
    [-10, 8, 3.6, 22, 9, 2], [11, 7, 4.0, 26, 10.5, 1],
  ]
  for (let i = 0; i < torresCast.length; i++) {
    const [ox, oz, r, h, hTel, cIdx] = torresCast[i]
    bParedes.addTuboOrg([[kx + ox, ky - 2, kz + oz], [kx + ox, ky + h, kz + oz]], [r * 1.06, r * 0.94], 9,
      (t) => mistCor(COR_PEDRA_B, COR_MURO_T, t), { rug: 0.05, seed: 210 + i })
    const [tB, tT] = telhasPal[cIdx]
    bTelhado.addTelhadoTorre(kx + ox, ky + h - 0.3, kz + oz, r * 1.25, hTel, tB, tT, 220 + i, 9)
    bJanela.addBlocoOrg(kx + ox, ky + h * 0.68, kz + oz - r * 0.95, 1.6, 2.8, 0.6, 0,
      hexLin(0xf8cf76), hexLin(0xffebb0), 230 + i, { segX: 1, segY: 1, rug: 0.02 })
  }

  const matColina = criarMatPintado(T, uNoite, { escala: 0.04, manchas: 0.24, roughness: 0.92, chave: 'arr-vald-colina' })
  const matParede = criarMatPintado(T, uNoite, { escala: 0.09, manchas: 0.22, roughness: 0.88, chave: 'arr-vald-parede' })
  const matTelha = criarMatPintado(T, uNoite, { escala: 0.14, manchas: 0.24, roughness: 0.84, chave: 'arr-vald-telha' })
  const matJanela = criarMatAceso(T, 0x4b4238, 0xffc45e, { diaForca: 0.06, vertexColors: true })

  adicionarMalha(T, grupo, bColina.construirGeo(T), matColina, 'valdora-colinas', rec)
  adicionarMalha(T, grupo, bParedes.construirGeo(T), matParede, 'valdora-vila-castelo', rec)
  adicionarMalha(T, grupo, bTelhado.construirGeo(T), matTelha, 'valdora-telhados', rec)
  adicionarMalha(T, grupo, bJanela.construirGeo(T), matJanela, 'valdora-janelas', rec)

  // === 5. BALÕES DE PAPEL QUENTES SUBINDO DEVAGAR (26 instâncias; acendem forte à noite!) ===
  const bBalao = new BancoArredor()
  bBalao.addRocha(0, 0.65, 0, 0.72, 0.96, 0.72, hexLin(0xf08c42), hexLin(0xffe098), 7.1, 9, 6, 0.05)
  bBalao.addTuboOrg([[0, -0.25, 0], [0, -0.05, 0]], [0.24, 0.30], 7, () => hexLin(0x7c4828))
  const baloes = criarParticulasGPU(T, grupo, bBalao.construirGeo(T), 26, {
    nome: 'valdora-baloes',
    seed: 619,
    modo: 'sobe',
    rMin: 20,
    rMax: 115,
    yMin: 9,
    yMax: 52,
    escMin: 0.75,
    escMax: 1.65,
    velCiclo: 0.025,
    ampX: 3.5,
    corDia: [0.98, 0.90, 0.76],
    corNoite: [1.22, 0.84, 0.42],
    alfaDia: 0.92,
    alfaNoite: 0.98,
    depthWrite: true,
  }, rec)

  let tempoSuave = 0
  function atualizar(_t = 0, dt = 0, estado = undefined) {
    const d = Number.isFinite(dt) && dt > 0 ? min(dt, 0.1) : 0
    const noite = lim(Number.isFinite(estado?.noite) ? estado.noite : 0)
    const calmo = Boolean(estado?.calmo)
    tempoSuave += d * (calmo ? 0.40 : 1.0)
    uNoite.value = noite
    matJanela.emissiveIntensity = 0.06 + noite * 1.50
    baloes.atualizar(d, noite, calmo)
  }

  atualizar(0, 0, undefined)
  return { grupo, atualizar, liberar: () => rec.liberar() }
}
