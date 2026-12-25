// Chegada à saída de Valdora (z = 6..-12) e tabuleiro de brinquedo rico em pequenos bairros
// (z = -12..-86): casinhas com telhas pintadas, moinho, comboio em carris, lago pequeno,
// poço, canteiros, montes de feno, 3x mais árvores (bolas de feltro + pinheiros de cone de papel),
// arbustos, montes de folhas, flores de botão, cercas, pedrinhas, colinas baixas de feltro nas beiras
// e nuvens de algodão em fios. Tudo fora do caminho e dos pontos do plano, em poucas malhas.
import {
  BancoIlha, criarRng, hexLin, mistCor, malha,
  pontoLivre, addArvoreFeltro, addPinheiroPapel, addCasinhaBrinquedo, addMonteFeno, addFlorBotao,
} from './cena-base.js'
import { criarMatsPecas } from '../fase6/pecas/base6.js'
import { prepararBanca } from '../fase6/pecas/feira.js'

const { sin, cos, abs, max, atan2, hypot, PI } = Math

const C_OUT_V = hexLin(0xc43c28)
const C_OUT_L = hexLin(0xe87c24)
const C_OUT_O = hexLin(0xf4be3c)
const C_OUT_M = hexLin(0x7c9c38)
const C_PIN_E = hexLin(0x2d5e3a)
const C_PIN_C = hexLin(0x4e8a52)
const C_PIN_A = hexLin(0x2e6462)
const C_PIN_B = hexLin(0x52927c)
const C_ARB_E = hexLin(0x4a7632)
const C_ARB_C = hexLin(0x7aa844)
const C_CREME = hexLin(0xf5e8cc)
const C_TERRAC = hexLin(0xc85838)
const C_AZUL = hexLin(0x3a6f98)
const C_VERDE = hexLin(0x4a8244)
const C_OURO = hexLin(0xebb640)
const C_ROSA = hexLin(0xe47a84)
const C_LILAS = hexLin(0xa882c8)
const C_MAD_E = hexLin(0x5a3a22)
const C_MAD_C = hexLin(0x9a6b3e)
const C_TERRA = hexLin(0x4e3622)
const C_PEDRA_E = hexLin(0x62666c)
const C_PEDRA_C = hexLin(0xb0aaa0)
const C_FERRO = hexLin(0x464e5a)
const C_FERRO_C = hexLin(0x88929e)
const C_ALGODAO_S = hexLin(0xded5c6)
const C_ALGODAO_C = hexLin(0xfffaf0)
const C_LAGO_A = hexLin(0x2884a0)
const C_LAGO_B = hexLin(0x6cd2e4)
const C_COLINA_A = hexLin(0x5e8c3a)
const C_COLINA_B = hexLin(0x8ca244)
const C_COLINA_O = hexLin(0xb8863a)

// Órbita fechada do comboio de brinquedo no prado oeste (longe do caminho e entre os rios 0 e 1!)
const TRILHO_CX = -8.6
const TRILHO_CZ = -42.5
const TRILHO_RX = 2.85
const TRILHO_RZ = 4.6

function registrarArvore(col, obj, cast = true) {
  if (!obj) return
  obj.traverse((n) => {
    if (n.isMesh) {
      n.castShadow = cast
      n.receiveShadow = true
    }
    if (n.geometry) col.g(n.geometry)
    if (Array.isArray(n.material)) n.material.forEach((m) => col.m(m))
    else if (n.material) col.m(n.material)
  })
}

/** Constrói a locomotiva e 2 vagões miniatura de madeira pintada para o comboio. */
function criarComboio(T, col, mats) {
  const pecas = []
  const cores = [
    { corpo: C_OUT_V, teto: C_AZUL, caldeira: C_FERRO },
    { corpo: C_AZUL, teto: C_OURO, caldeira: null },
    { corpo: C_VERDE, teto: C_TERRAC, caldeira: null },
  ]
  for (let i = 0; i < 3; i++) {
    const b = new BancoIlha()
    const c = cores[i]
    b.addBlocoBoleado(0, 0.14, 0, 0.72, 0.16, 1.34, 0, C_MAD_E, C_MAD_C, { nu: 6, nv: 4 })
    for (const sx of [-0.36, 0.36]) {
      for (const sz of [-0.42, 0.42]) {
        b.addVolume(sx, 0.16, sz, 0.06, 0.16, 0.16, C_FERRO, C_OURO, { nu: 8, nv: 4 })
      }
    }
    if (i === 0) {
      b.addTubo([[0, 0.46, -0.05], [0, 0.46, 0.62]], 0.25, 9, () => c.caldeira, { seg: 6, direto: true })
      b.addTubo([[0, 0.66, 0.44], [0, 0.96, 0.44]], [0.08, 0.12], 7, () => C_OURO, { seg: 6, direto: true })
      b.addBlocoBoleado(0, 0.28, -0.34, 0.74, 0.62, 0.62, 0, c.corpo, c.corpo, { nu: 7, nv: 4 })
      b.addBlocoBoleado(0, 0.88, -0.34, 0.84, 0.12, 0.74, 0, c.teto, c.teto, { nu: 6, nv: 4 })
    } else {
      b.addBlocoBoleado(0, 0.28, 0, 0.72, 0.46, 1.16, 0, c.corpo, c.teto, { nu: 7, nv: 4 })
      b.addVolume(0, 0.72, 0, 0.26, 0.18, 0.42, C_CREME, C_OURO, { nu: 7, nv: 4, rug: 0.06 })
    }
    pecas.push(malha(T, col.g(b.construirGeo(T)), mats.madeira, `comboio-${i}`, true))
  }
  return pecas
}

/** Constrói um poço artesanal de brinquedo (aro de pedrinhas, postes, telhadinho e balde). */
function addPocoBrinquedo(bMad, bTelha, x, z, rotY) {
  const cr = cos(rotY), sr = sin(rotY)
  const pt = (lx, ly, lz) => [x + lx * cr + lz * sr, ly, z - lx * sr + lz * cr]
  // Aro de pedras arredondadas em volta da boca do poço
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2
    bMad.addVolume(x + cos(a) * 0.62, 0.34, z + sin(a) * 0.62, 0.28, 0.36, 0.26, C_PEDRA_E, C_PEDRA_C, {
      nu: 7, nv: 4, rug: 0.10, seed: 3 + i, achataBase: 0.35,
    })
  }
  // Fundo azulado dentro do poço
  bMad.addVolume(x, 0.40, z, 0.46, 0.06, 0.46, C_LAGO_A, C_LAGO_B, { nu: 8, nv: 3, rug: 0 })
  // Dois postes laterais + rolo de corda + balde pequenino
  for (const sx of [-0.62, 0.62]) {
    const pP = pt(sx, 0.35, 0)
    bMad.addBlocoBoleado(pP[0], pP[1], pP[2], 0.14, 1.38, 0.14, rotY, C_MAD_E, C_MAD_C, { nu: 5, nv: 4 })
  }
  bMad.addTubo([pt(-0.62, 1.24, 0), pt(0.62, 1.24, 0)], 0.055, 5, () => C_MAD_C, { seg: 4, direto: true })
  bMad.addVolume(x, 0.96, z, 0.16, 0.19, 0.16, C_MAD_E, C_OURO, { nu: 7, nv: 4, achataBase: 0.2 })
  // Telhadinho colorido em duas águas
  bTelha.addSuperficie(6, 4, (u, v) => {
    const lx = (u - 0.5) * 1.72
    const s = (v - 0.5) * 2
    const lz = s * 0.88
    const ly = 2.18 - abs(s) * 0.58
    return pt(lx, ly, lz)
  }, (_u, v) => mistCor(C_AZUL, C_CREME, (1 - abs(v - 0.5) * 2) * 0.25))
}

/** Constrói um canteiro retangular com moldura de tábuas, terra fofa e brotos verdinhos. */
function addCanteiro(bMad, bFolha, x, z, rotY, w, d) {
  const cr = cos(rotY), sr = sin(rotY)
  const pt = (lx, ly, lz) => [x + lx * cr + lz * sr, ly, z - lx * sr + lz * cr]
  // Moldura de tábuas + leito de terra
  bMad.addBlocoBoleado(x, -0.02, z, w + 0.18, 0.22, d + 0.18, rotY, C_MAD_E, C_MAD_C, { nu: 7, nv: 3 })
  bMad.addBlocoBoleado(x, 0.04, z, w - 0.04, 0.20, d - 0.04, rotY, C_TERRA, C_TERRA, { nu: 6, nv: 3, rug: 0.04 })
  // Fileiras de hortaliças/brotos gorduchos
  const nx = Math.max(2, Math.round(w / 0.45))
  const nz = Math.max(2, Math.round(d / 0.45))
  for (let ix = 0; ix < nx; ix++) {
    for (let iz = 0; iz < nz; iz++) {
      const lx = -w * 0.36 + (nx > 1 ? (ix / (nx - 1)) * w * 0.72 : 0)
      const lz = -d * 0.34 + (nz > 1 ? (iz / (nz - 1)) * d * 0.68 : 0)
      const p = pt(lx, 0.28, lz)
      const corB = (ix + iz) % 2 === 0 ? C_ARB_C : C_OUT_L
      bFolha.addVolume(p[0], p[1], p[2], 0.13, 0.12, 0.13, C_ARB_E, corB, { nu: 6, nv: 4, rug: 0.12, seed: ix * 5 + iz })
    }
  }
}

/** Monta chegada de Valdora e todos os bairros do tabuleiro; devolve `{ grupo, casas, tentarPor, atualizar }`. */
export function montarEnfeites(T, col, mats, plano) {
  const grupo = new T.Group()
  grupo.name = 'brinquedo-enfeites'
  const casas = []
  const rng = criarRng(6071)

  const dentroTrilho = (x, z, folga = 1.0) =>
    hypot((x - TRILHO_CX) / (TRILHO_RX + folga), (z - TRILHO_CZ) / (TRILHO_RZ + folga)) < 1.0

  // Lago pequeno no Bairro 3 (Lagoa da Casinha)
  const LAGO_X = 9.0, LAGO_Z = -45.2, LAGO_R = 2.05
  const dentroLago = (x, z, folga = 0.5) => hypot(x - LAGO_X, z - LAGO_Z) < LAGO_R + folga

  const tentarPor = (x, z, r) => {
    if (!pontoLivre(x, z, r, plano)) return false
    for (const c of casas) {
      if (hypot(x - c.x, z - c.z) < r + c.r + 0.25) return false
    }
    return true
  }

  // ==================== ZONA 1: CHEGADA À SAÍDA DE VALDORA (z = 6..-12) ====================
  const m6 = criarMatsPecas(T)
  for (const m of Object.values(m6)) col.m(m)
  const criarBanca = prepararBanca(T, m6)
  const bancasAnim = []

  const posBancas = [
    { x: -6.8, z: -0.5, rotY: PI * 0.45, tipo: 0, r: 1.8 },
    { x: 6.8, z: -4.2, rotY: -PI * 0.48, tipo: 1, r: 1.8 },
    { x: -7.4, z: -8.2, rotY: PI * 0.38, tipo: 2, r: 1.8 },
  ]
  for (const pb of posBancas) {
    if (!tentarPor(pb.x, pb.z, pb.r)) continue
    const b = criarBanca(pb.tipo)
    b.grupo.position.set(pb.x, 0, pb.z)
    b.grupo.rotation.y = pb.rotY
    registrarArvore(col, b.grupo, true)
    grupo.add(b.grupo)
    bancasAnim.push(b)
    casas.push({ x: pb.x, z: pb.z, r: pb.r })
  }

  // Postes com bandeirinhas de papel ladeando a saída da feira
  const bFeira = new BancoIlha()
  const coresBand = [C_OUT_V, C_OURO, C_AZUL, C_CREME]
  for (const sx of [-1, 1]) {
    const px = sx * 4.4
    bFeira.addBlocoBoleado(px, 0, 4.2, 0.16, 2.35, 0.16, 0, C_MAD_E, C_MAD_C, { nu: 6, nv: 4 })
    bFeira.addBlocoBoleado(px, 0, -7.8, 0.16, 2.35, 0.16, 0, C_MAD_E, C_MAD_C, { nu: 6, nv: 4 })
    for (let i = 0; i < 8; i++) {
      const t0 = i / 8, t1 = (i + 0.85) / 8
      const z0 = 4.2 - t0 * 12.0, z1 = 4.2 - t1 * 12.0
      const y0 = 2.18 - sin(t0 * PI) * 0.42, y1 = 2.18 - sin(t1 * PI) * 0.42
      const cB = coresBand[i % coresBand.length]
      bFeira.addSuperficie(1, 2, (u, v) => {
        const zt = z0 + (z1 - z0) * u
        const yt = y0 + (y1 - y0) * u
        const zm = (z0 + z1) * 0.5
        return [px, yt - v * 0.34, zt + (zm - zt) * v * v]
      }, () => cB)
    }
  }
  grupo.add(malha(T, col.g(bFeira.construirGeo(T)), mats.papel, 'chegada-bandeirinhas', true))

  // ==================== ZONA 2: BAIRROS DO TABULEIRO DE BRINQUEDO (z = -12..-86) ====================
  // 2A) Casinhas pintadas com telhas em relevo, chaminé, janelas e porta (agrupadas nos bairros!)
  const bCasaCorpo = new BancoIlha()
  const bCasaTelha = new BancoIlha()
  const casinhasDef = [
    // Bairro 1: Aldeia do Moinho (leste)
    { x: 8.4, z: -15.2, rotY: -0.62, esc: 1.05, p: C_CREME, t: C_TERRAC },
    { x: 10.6, z: -19.0, rotY: -1.18, esc: 0.88, p: hexLin(0xf4e4c4), t: C_AZUL },
    // Bairro 2: Cantinho do Poço (oeste)
    { x: -9.6, z: -15.6, rotY: 0.58, esc: 0.96, p: hexLin(0xf2dcc0), t: C_AZUL },
    // Bairro 3: Lagoa da Casinha (leste médio)
    { x: 9.6, z: -39.6, rotY: -1.05, esc: 1.00, p: C_CREME, t: C_OUT_V },
    // Bairro 5: Vila das Flores (leste sul/norte do rio 1)
    { x: 9.6, z: -60.2, rotY: -0.92, esc: 1.02, p: hexLin(0xede4ce), t: C_VERDE },
    { x: 8.6, z: -65.4, rotY: -0.52, esc: 0.88, p: hexLin(0xf5e2c6), t: C_TERRAC },
    // Bairro 6: Bosque de Papel (oeste)
    { x: -9.5, z: -61.8, rotY: 0.85, esc: 0.98, p: C_CREME, t: C_TERRAC },
    // Bairro 7: Fronteira do Outono
    { x: 8.8, z: -81.2, rotY: -0.75, esc: 0.94, p: hexLin(0xf0e0c4), t: C_AZUL },
  ]
  for (const cd of casinhasDef) {
    if (!tentarPor(cd.x, cd.z, 1.32 * cd.esc)) continue
    addCasinhaBrinquedo(bCasaCorpo, bCasaTelha, cd.x, cd.z, cd.rotY, cd.esc, cd.p, cd.t)
    casas.push({ x: cd.x, z: cd.z, r: 1.24 * cd.esc })
  }
  if (bCasaCorpo.idx.length > 0) grupo.add(malha(T, col.g(bCasaCorpo.construirGeo(T)), mats.madeira, 'tabuleiro-casinhas-corpo', true))
  if (bCasaTelha.idx.length > 0) grupo.add(malha(T, col.g(bCasaTelha.construirGeo(T)), mats.papel, 'tabuleiro-casinhas-telhas', true))

  // 2B) Moinho de brinquedo a girar (Bairro 1)
  let gPasMoinho = null
  const mx = 8.4, mz = -24.0
  if (tentarPor(mx, mz, 1.42)) {
    const bMoi = new BancoIlha()
    bMoi.addTubo([[0, -0.04, 0], [0, 1.3, 0], [0, 2.55, 0]], [0.96, 0.78, 0.58], 12,
      (t) => mistCor(C_CREME, hexLin(0xdecba8), t * 0.4), { seg: 8, direto: false })
    bMoi.addVolume(0, 2.86, 0, 0.74, 0.56, 0.74, C_OUT_V, C_TERRAC, { nu: 12, nv: 6, achataBase: 0.35 })
    bMoi.addBlocoBoleado(0, 0.02, 0.86, 0.48, 0.82, 0.16, 0, C_MAD_E, C_MAD_C, { nu: 6, nv: 4 })
    const gMoi = new T.Group()
    gMoi.name = 'tabuleiro-moinho'
    gMoi.position.set(mx, 0, mz)
    gMoi.rotation.y = -0.85
    gMoi.add(malha(T, col.g(bMoi.construirGeo(T)), mats.madeira, 'moinho-torre', true))

    gPasMoinho = new T.Group()
    gPasMoinho.position.set(0, 2.28, 0.74)
    const bPas = new BancoIlha()
    bPas.addVolume(0, 0, 0, 0.15, 0.15, 0.14, C_MAD_E, C_OURO, { nu: 8, nv: 5 })
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2
      const ca = cos(a), sa = sin(a)
      bPas.addTubo([[0, 0, 0], [ca * 1.55, sa * 1.55, 0]], 0.042, 5, () => C_MAD_E, { seg: 4, direto: true })
      bPas.addSuperficie(2, 4, (u, v) => {
        const comp = 0.32 + v * 1.18
        const larg = 0.05 + u * 0.34
        return [ca * comp - sa * larg, sa * comp + ca * larg, 0.02 + u * 0.04]
      }, () => C_CREME)
    }
    gPasMoinho.add(malha(T, col.g(bPas.construirGeo(T)), mats.papel, 'moinho-pas', true))
    gMoi.add(gPasMoinho)
    grupo.add(gMoi)
    casas.push({ x: mx, z: mz, r: 1.35 })
  }

  // 2C) Poço (Bairro 2), Canteiros (Bairros 1, 5, 7) e Montes de Feno (Bairros 1, 4, 5, 7)
  const bVidaMad = new BancoIlha()
  const bVidaTelha = new BancoIlha()
  const bVidaFolha = new BancoIlha()

  // Poço artesanal no Cantinho do Poço
  if (tentarPor(-6.7, -14.8, 0.95)) {
    addPocoBrinquedo(bVidaMad, bVidaTelha, -6.7, -14.8, 0.55)
    casas.push({ x: -6.7, z: -14.8, r: 0.90 })
  }
  // Canteiros com hortinha junto às casinhas
  const canteiros = [
    [6.1, -15.6, -0.3, 1.55, 1.05],
    [7.2, -60.6, 0.25, 1.65, 1.10],
    [6.8, -81.8, -0.4, 1.45, 0.98],
  ]
  for (const [cx, cz, rot, w, d] of canteiros) {
    if (!tentarPor(cx, cz, 0.95)) continue
    addCanteiro(bVidaMad, bVidaFolha, cx, cz, rot, w, d)
  }
  // Montes de feno agrupados perto do moinho, da vila e da estação
  const fenos = [
    [6.3, -25.4, 0.4, 1.05], [7.4, -26.4, 1.1, 0.85], [10.8, -24.4, -0.5, 0.95],
    [10.8, -62.8, 0.7, 0.95], [6.4, -64.0, -0.2, 0.85],
    [-11.2, -39.2, 0.3, 0.90], [10.8, -82.4, 0.9, 0.88],
  ]
  for (const [fx, fz, rot, sc] of fenos) {
    if (!pontoLivre(fx, fz, 0.65 * sc, plano) || dentroTrilho(fx, fz, 0.6)) continue
    addMonteFeno(bVidaTelha, fx, fz, rot, sc)
  }
  if (bVidaMad.idx.length > 0) grupo.add(malha(T, col.g(bVidaMad.construirGeo(T)), mats.madeira, 'tabuleiro-poco-canteiros', true))
  if (bVidaTelha.idx.length > 0) grupo.add(malha(T, col.g(bVidaTelha.construirGeo(T)), mats.papel, 'tabuleiro-fenos-telhado', true))
  if (bVidaFolha.idx.length > 0) grupo.add(malha(T, col.g(bVidaFolha.construirGeo(T)), mats.feltro, 'tabuleiro-horta', true))

  // 2D) Lago pequeno de resina com pedrinhas na borda e nenúfares (Bairro 3)
  if (tentarPor(LAGO_X, LAGO_Z, LAGO_R)) {
    const bLagoAgua = new BancoIlha()
    bLagoAgua.addSuperficie(18, 3, (u, v) => {
      const a = u * PI * 2
      const r = max(0.05, v * (LAGO_R - 0.15) * (1 + sin(a * 3) * 0.08))
      return [LAGO_X + cos(a) * r, 0.05, LAGO_Z - sin(a) * r]
    }, (_u, v) => mistCor(C_LAGO_A, C_LAGO_B, v * 0.75))
    grupo.add(malha(T, col.g(bLagoAgua.construirGeo(T)), mats.resina, 'tabuleiro-lago-agua', false))

    const bLagoBorda = new BancoIlha()
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * PI * 2
      const rad = (LAGO_R - 0.05) * (1 + sin(a * 3) * 0.08)
      const px = LAGO_X + cos(a) * rad
      const pz = LAGO_Z - sin(a) * rad
      bLagoBorda.addVolume(px, 0.10, pz, 0.34 + (i % 3) * 0.08, 0.18 + (i % 2) * 0.06, 0.30,
        C_PEDRA_E, C_PEDRA_C, { nu: 7, nv: 4, rug: 0.12, seed: 70 + i, achataBase: 0.4 })
    }
    // 3 nenúfares fofos com florzinha rosa no lago
    for (const [ox, oz, rN, temFlor] of [[-0.55, 0.35, 0.36, true], [0.58, -0.25, 0.32, false], [-0.10, -0.62, 0.28, true]]) {
      bLagoBorda.addVolume(LAGO_X + ox, 0.075, LAGO_Z + oz, rN, 0.03, rN, C_ARB_E, C_ARB_C, { nu: 8, nv: 3, rug: 0.04 })
      if (temFlor) {
        bLagoBorda.addVolume(LAGO_X + ox, 0.12, LAGO_Z + oz, 0.11, 0.08, 0.11, C_ROSA, C_CREME, { nu: 6, nv: 3 })
      }
    }
    grupo.add(malha(T, col.g(bLagoBorda.construirGeo(T)), mats.feltro, 'tabuleiro-lago-borda', true))
    casas.push({ x: LAGO_X, z: LAGO_Z, r: LAGO_R })
  }

  // 2E) Carris em oval + comboio pequeno a circular (Bairro 4)
  const bDormentes = new BancoIlha()
  const bTrilhos = new BancoIlha()
  const nDorm = 28
  for (let i = 0; i < nDorm; i++) {
    const a = (i / nDorm) * PI * 2
    const tx = TRILHO_CX + cos(a) * TRILHO_RX
    const tz = TRILHO_CZ + sin(a) * TRILHO_RZ
    const tang = atan2(-sin(a) * TRILHO_RX, cos(a) * TRILHO_RZ)
    bDormentes.addBlocoBoleado(tx, 0.00, tz, 0.92, 0.06, 0.14, tang, C_MAD_E, C_MAD_C, { nu: 5, nv: 3 })
  }
  for (const offR of [-0.30, 0.30]) {
    const pts = []
    for (let i = 0; i <= 32; i++) {
      const a = (i / 32) * PI * 2
      pts.push([TRILHO_CX + cos(a) * (TRILHO_RX + offR), 0.075, TRILHO_CZ + sin(a) * (TRILHO_RZ + offR)])
    }
    bTrilhos.addTubo(pts, 0.032, 5, () => C_FERRO_C, { direto: true, fecharIni: false, fecharFim: false })
  }
  grupo.add(malha(T, col.g(bDormentes.construirGeo(T)), mats.madeira, 'trilho-dormentes', false))
  grupo.add(malha(T, col.g(bTrilhos.construirGeo(T)), mats.metal, 'trilho-ferro', false))

  const comboio = criarComboio(T, col, mats)
  for (const v of comboio) grupo.add(v)

  // 2F) 3X MAIS ÁRVORES AGRUPADAS EM BOSQUEZINHOS (bolas de feltro + pinheiros de cone de papel!)
  // Batched em apenas 3 malhas para economizar chamadas! Nada alto no meio entre câmera e menino.
  const bArvTr = new BancoIlha()
  const bArvCo = new BancoIlha()
  const bPinPapel = new BancoIlha()
  const paletasOutono = [
    [C_OUT_V, C_OUT_L, C_OUT_O],
    [C_OUT_L, C_OUT_O, C_CREME],
    [C_OUT_M, C_OUT_O, C_OUT_L],
    [C_TERRAC, C_OUT_V, C_OUT_L],
  ]

  // Árvores agrupadas por bairro (deixando prados abertos entre os bairros!)
  // tipo: 0 = bola de feltro outonal, 1 = pinheiro de cone de papel
  const bosqueBairros = [
    // Chegada (bordas externas)
    [-11.2, 3.6, 0, 1.05], [-10.0, 2.2, 1, 0.92], [-11.5, -3.2, 0, 1.02], [-10.2, -5.2, 1, 0.85],
    [10.2, 4.0, 0, 1.04], [11.4, 2.2, 1, 0.96], [10.8, -0.8, 0, 0.94], [11.5, -7.2, 1, 1.05],
    [9.8, -9.2, 0, 0.88], [-11.2, -10.8, 0, 0.96],
    // Bairro 1: Aldeia do Moinho (leste, z = -12..-28)
    [11.4, -12.6, 0, 1.15], [10.2, -13.2, 1, 0.84], [5.8, -12.8, 0, 0.78], [11.6, -16.8, 1, 1.08],
    [11.4, -22.2, 0, 1.12], [6.2, -21.2, 0, 0.76], [11.2, -27.2, 1, 1.14], [9.6, -27.6, 0, 0.88],
    [5.8, -27.8, 0, 0.72],
    // Bairro 2: Cantinho do Poço (oeste, z = -12..-28)
    [-11.6, -12.6, 1, 1.10], [-10.2, -12.2, 0, 0.86], [-11.6, -18.4, 0, 1.06], [-11.2, -24.4, 1, 1.16],
    [-10.2, -26.8, 0, 0.92], [-8.8, -28.0, 1, 0.86], [-6.2, -28.2, 0, 0.74],
    // Bairro 3: Lagoa da Casinha (leste médio, z = -37..-48)
    [11.4, -37.2, 0, 1.16], [10.2, -36.8, 1, 0.88], [6.2, -38.2, 0, 0.74], [11.6, -42.4, 1, 1.08],
    [11.6, -46.8, 0, 1.12], [10.2, -48.2, 1, 0.92], [6.2, -47.4, 0, 0.78],
    // Bairro 4: Estação do Comboio (oeste médio, fora dos carris!)
    [-11.8, -37.2, 1, 1.14], [-10.0, -36.8, 0, 0.88], [-5.2, -37.6, 0, 0.72], [-11.8, -47.6, 0, 1.12],
    [-9.8, -48.4, 1, 0.94], [-5.2, -47.8, 1, 0.76],
    // Bairro 5: Vila das Flores (leste, z = -57..-68)
    [11.4, -57.0, 0, 1.14], [9.8, -56.8, 1, 0.88], [6.2, -57.6, 0, 0.74], [11.6, -64.4, 0, 1.12],
    [11.4, -67.8, 1, 1.16], [9.8, -68.0, 0, 0.92], [6.2, -67.2, 0, 0.78],
    // Bairro 6: Bosque de Papel (oeste, z = -57..-68)
    [-11.4, -57.2, 1, 1.18], [-9.8, -57.4, 1, 0.96], [-7.6, -57.8, 0, 0.82], [-5.4, -58.2, 1, 0.72],
    [-11.6, -64.8, 0, 1.14], [-10.8, -67.4, 1, 1.12], [-9.0, -67.8, 1, 0.90], [-7.0, -66.8, 0, 0.82],
    [-11.6, -60.2, 1, 1.02],
    // Bairro 7: Fronteira do Outono (z = -78..-85, preparando a entrada da floresta!)
    [-11.4, -78.6, 1, 1.16], [-9.6, -79.4, 0, 0.98], [-7.4, -80.4, 1, 0.88], [-6.2, -82.6, 0, 0.84],
    [-11.2, -83.4, 1, 1.20], [-9.0, -84.2, 1, 1.02], [11.4, -78.8, 0, 1.14], [10.4, -84.0, 1, 1.12],
    [6.0, -79.2, 0, 0.76], [7.2, -84.4, 1, 0.92], [11.6, -81.8, 1, 1.05],
  ]

  for (let i = 0; i < bosqueBairros.length; i++) {
    const [ax, az, tipo, escBase] = bosqueBairros[i]
    if (dentroTrilho(ax, az, 0.95) || dentroLago(ax, az, 0.45)) continue
    if (!tentarPor(ax, az, 0.62 * escBase)) continue
    const esc = escBase * (0.94 + rng() * 0.14)
    if (tipo === 0) {
      addArvoreFeltro(bArvTr, bArvCo, ax, az, esc, paletasOutono[i % paletasOutono.length], 30 + i * 7)
    } else {
      const par = i % 2 === 0 ? [C_PIN_E, C_PIN_C] : [C_PIN_A, C_PIN_B]
      addPinheiroPapel(bArvTr, bPinPapel, ax, az, esc, par[0], par[1], 50 + i * 5)
    }
    casas.push({ x: ax, z: az, r: 0.48 * esc })
  }
  if (bArvTr.idx.length > 0) grupo.add(malha(T, col.g(bArvTr.construirGeo(T)), mats.madeira, 'tabuleiro-arvores-troncos', true))
  if (bArvCo.idx.length > 0) grupo.add(malha(T, col.g(bArvCo.construirGeo(T)), mats.feltro, 'tabuleiro-arvores-copas', true))
  if (bPinPapel.idx.length > 0) grupo.add(malha(T, col.g(bPinPapel.construirGeo(T)), mats.papel, 'tabuleiro-pinheiros-papel', true))

  // 2G) Arbustos, montes de folhas de outono, pedrinhas e colinas baixas de feltro nas beiras (2 malhas!)
  const bArbustos = new BancoIlha()
  const bDetalhes = new BancoIlha()
  const bFlores = new BancoIlha()

  // Colinas baixas de feltro cosido abraçando as beiras laterais (|x| ~ 11..12,2, nunca tapando nada!)
  const colinas = [
    [-11.8, -14.5, 1.9, 0.62, 2.8, C_COLINA_A], [11.8, -14.2, 1.8, 0.58, 2.6, C_COLINA_O],
    [-11.9, -26.5, 1.8, 0.64, 2.5, C_COLINA_B], [11.8, -26.2, 1.9, 0.60, 2.7, C_COLINA_A],
    [11.9, -41.5, 1.8, 0.56, 3.0, C_COLINA_O], [-11.9, -62.0, 1.9, 0.66, 3.2, C_COLINA_A],
    [11.9, -63.0, 1.8, 0.62, 3.0, C_COLINA_B], [-11.8, -81.5, 1.9, 0.68, 2.8, C_COLINA_A],
    [11.8, -82.0, 1.8, 0.64, 2.6, C_COLINA_O],
  ]
  for (let i = 0; i < colinas.length; i++) {
    const [cx, cz, rx, ry, rz, cor] = colinas[i]
    bArbustos.addVolume(cx, 0.02, cz, rx, ry, rz, cor, mistCor(cor, C_CREME, 0.16), {
      nu: 9, nv: 5, rug: 0.08, seed: 200 + i, achataBase: 0.65,
    })
  }

  // Arbustos fofos agrupados nos pés das árvores e casinhas
  const arbustosPts = [
    [6.6, -13.6], [10.4, -15.8], [6.4, -22.8], [10.6, -26.2],
    [-8.2, -13.2], [-10.8, -16.8], [-10.4, -25.4],
    [7.4, -38.8], [11.2, -44.2], [7.2, -47.2],
    [-11.2, -38.2], [-11.0, -46.8],
    [7.2, -58.4], [11.0, -61.8], [7.0, -66.6],
    [-8.0, -59.2], [-10.8, -63.2], [-8.2, -66.2],
    [-10.2, -80.8], [7.2, -80.0], [10.6, -83.0],
  ]
  for (let i = 0; i < arbustosPts.length; i++) {
    const [bx, bz] = arbustosPts[i]
    if (!pontoLivre(bx, bz, 0.45, plano) || dentroTrilho(bx, bz, 0.5) || dentroLago(bx, bz, 0.2)) continue
    const sc = 0.72 + (i % 3) * 0.18
    const cTopo = i % 3 === 0 ? C_OUT_O : (i % 3 === 1 ? C_ARB_C : C_OUT_L)
    bArbustos.addVolume(bx, 0.24 * sc, bz, 0.50 * sc, 0.36 * sc, 0.46 * sc, C_ARB_E, cTopo, {
      nu: 7, nv: 4, rug: 0.14, seed: 90 + i, achataBase: 0.4,
    })
    bArbustos.addVolume(bx + 0.30 * sc, 0.18 * sc, bz + 0.18 * sc, 0.34 * sc, 0.26 * sc, 0.34 * sc, C_ARB_E, C_ARB_C, {
      nu: 6, nv: 4, rug: 0.12, seed: 120 + i, achataBase: 0.4,
    })
  }
  grupo.add(malha(T, col.g(bArbustos.construirGeo(T)), mats.feltro, 'tabuleiro-colinas-arbustos', true))

  // Montes de folhas caídas (laranja/vermelho/ocre) + grupinhos de pedrinhas pintadas
  const montesFolhas = [
    [5.8, -17.6], [9.4, -21.8], [-8.2, -18.2], [-9.4, -27.0],
    [7.4, -41.4], [-5.6, -40.2], [-5.8, -45.6],
    [6.4, -62.4], [-7.4, -62.8], [-10.4, -65.6],
    [-7.8, -82.4], [6.4, -83.4],
  ]
  for (let i = 0; i < montesFolhas.length; i++) {
    const [fx, fz] = montesFolhas[i]
    if (!pontoLivre(fx, fz, 0.45, plano) || dentroTrilho(fx, fz, 0.4)) continue
    const cF = i % 2 === 0 ? C_OUT_L : C_OUT_V
    bDetalhes.addVolume(fx, 0.08, fz, 0.58, 0.16, 0.52, cF, C_OUT_O, { nu: 7, nv: 4, rug: 0.18, seed: 15 + i, achataBase: 0.5 })
    bDetalhes.addVolume(fx + 0.34, 0.06, fz - 0.22, 0.34, 0.12, 0.32, C_OUT_V, C_OUT_L, { nu: 6, nv: 3, rug: 0.15, seed: 35 + i, achataBase: 0.5 })
  }
  const pedrinhasPts = [
    [4.6, -14.2], [-4.8, -14.8], [5.4, -24.4], [-9.8, -22.0],
    [6.2, -39.8], [6.8, -43.4], [-5.2, -59.6], [5.4, -61.8],
    [-6.6, -64.6], [5.2, -81.0], [-5.6, -80.4],
  ]
  for (let i = 0; i < pedrinhasPts.length; i++) {
    const [px, pz] = pedrinhasPts[i]
    if (!pontoLivre(px, pz, 0.35, plano)) continue
    for (let k = 0; k < 3; k++) {
      const a = i * 2.1 + k * 2.2
      const ox = cos(a) * (0.14 + k * 0.10)
      const oz = sin(a) * (0.14 + k * 0.10)
      const r = 0.12 + (2 - k) * 0.045
      bDetalhes.addVolume(px + ox, r * 0.45, pz + oz, r, r * 0.65, r * 0.9, C_PEDRA_E, C_PEDRA_C, {
        nu: 6, nv: 3, rug: 0.10, seed: 5 + i + k, achataBase: 0.4,
      })
    }
  }
  grupo.add(malha(T, col.g(bDetalhes.construirGeo(T)), mats.feltro, 'tabuleiro-folhas-pedrinhas', false))

  // Flores de botão artesanais em pequenos buquês espalhados pelos bairros!
  const coresBotao = [C_ROSA, C_OURO, C_AZUL, C_LILAS, C_OUT_V, C_CREME]
  const buquesFlor = [
    [5.8, -14.0], [7.2, -18.2], [6.4, -23.6], [-7.8, -13.6], [-8.8, -17.8],
    [7.0, -40.8], [6.8, -46.2], [-5.8, -38.8], [6.8, -59.0], [8.2, -62.8],
    [6.6, -65.8], [-7.4, -60.2], [-8.4, -64.4], [6.6, -80.6], [-7.4, -81.4],
  ]
  for (let i = 0; i < buquesFlor.length; i++) {
    const [cx, cz] = buquesFlor[i]
    if (!pontoLivre(cx, cz, 0.45, plano) || dentroTrilho(cx, cz, 0.4) || dentroLago(cx, cz, 0.25)) continue
    for (let k = 0; k < 4; k++) {
      const a = i * 1.4 + k * 1.65
      const r = 0.22 + (k % 2) * 0.26
      const cB = coresBotao[(i + k) % coresBotao.length]
      const cM = cB === C_OURO ? C_TERRAC : C_OURO
      addFlorBotao(bFlores, cx + cos(a) * r, cz + sin(a) * r, 0.88 + (k % 3) * 0.14, cB, cM, i * 11 + k * 3)
    }
  }
  grupo.add(malha(T, col.g(bFlores.construirGeo(T)), mats.madeira, 'tabuleiro-flores-botao', false))

  // 2H) Cercas baixas de madeira de brinquedo emoldurando os bairros
  const bCerca = new BancoIlha()
  const trechosCerca = [
    [[5.2, -13.2], [5.2, -18.2]],
    [[6.2, -37.2], [11.4, -37.2]],
    [[-11.4, -57.8], [-6.4, -57.8]],
    [[6.4, -78.8], [11.2, -78.8]],
    [[5.6, -66.8], [9.6, -67.6]],
  ]
  for (const [p0, p1] of trechosCerca) {
    const nP = 5
    for (let i = 0; i < nP; i++) {
      const u = i / (nP - 1)
      bCerca.addBlocoBoleado(p0[0] + (p1[0] - p0[0]) * u, 0, p0[1] + (p1[1] - p0[1]) * u, 0.12, 0.62, 0.12, 0, C_MAD_E, C_MAD_C, { nu: 5, nv: 3 })
    }
    bCerca.addTubo([[p0[0], 0.44, p0[1]], [p1[0], 0.44, p1[1]]], 0.036, 5, () => C_MAD_C, { direto: true })
    bCerca.addTubo([[p0[0], 0.22, p0[1]], [p1[0], 0.22, p1[1]]], 0.036, 5, () => C_MAD_C, { direto: true })
  }
  grupo.add(malha(T, col.g(bCerca.construirGeo(T)), mats.madeira, 'tabuleiro-cercas', true))

  // 2I) Nuvens de algodão presas por fios de latão na borda do tabuleiro
  const gNuvens = new T.Group()
  gNuvens.name = 'tabuleiro-nuvens'
  const bFios = new BancoIlha()
  const bNuvens = new BancoIlha()
  const nuvensPos = [
    [-13.5, -16, 4.2], [13.5, -20, 4.6], [-13.5, -34, 4.8], [13.5, -42, 4.1],
    [-13.5, -52, 4.5], [13.5, -58, 4.9], [-13.5, -68, 4.3], [13.5, -74, 4.7],
  ]
  for (let i = 0; i < nuvensPos.length; i++) {
    const [nx, nz, ny] = nuvensPos[i]
    const inX = nx > 0 ? -0.45 : 0.45
    bFios.addTubo([[nx, 0.24, nz], [nx + inX * 0.5, ny * 0.55, nz], [nx + inX, ny, nz]], 0.018, 4, () => C_OURO, { direto: true })
    bNuvens.addVolume(nx + inX, ny, nz, 1.05, 0.52, 0.72, C_ALGODAO_S, C_ALGODAO_C, { nu: 9, nv: 5, rug: 0.14, seed: i * 5 + 1 })
    bNuvens.addVolume(nx + inX - 0.55, ny - 0.08, nz + 0.16, 0.62, 0.38, 0.54, C_ALGODAO_S, C_ALGODAO_C, { nu: 7, nv: 4, rug: 0.12, seed: i * 5 + 2 })
    bNuvens.addVolume(nx + inX + 0.52, ny + 0.04, nz - 0.12, 0.66, 0.42, 0.56, C_ALGODAO_S, C_ALGODAO_C, { nu: 7, nv: 4, rug: 0.12, seed: i * 5 + 3 })
  }
  gNuvens.add(malha(T, col.g(bFios.construirGeo(T)), mats.metal, 'nuvens-fios', false))
  gNuvens.add(malha(T, col.g(bNuvens.construirGeo(T)), mats.algodao, 'nuvens-algodao', false))
  grupo.add(gNuvens)

  let angMoinho = 0
  let faseTrem = 0

  function atualizar(dt, t, estado) {
    const d = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.1) : 0
    const calmo = Boolean(estado?.calmo)
    const escVel = calmo ? 0.28 : 1.0

    if (gPasMoinho) {
      angMoinho += d * 0.85 * escVel
      gPasMoinho.rotation.z = angMoinho
    }

    faseTrem += d * 0.42 * escVel
    for (let i = 0; i < comboio.length; i++) {
      const a = faseTrem - i * 0.40
      const x = TRILHO_CX + cos(a) * TRILHO_RX
      const z = TRILHO_CZ + sin(a) * TRILHO_RZ
      const dx = -sin(a) * TRILHO_RX
      const dz = cos(a) * TRILHO_RZ
      const m = comboio[i]
      m.position.set(x, 0.02, z)
      m.rotation.y = atan2(dx, dz)
    }

    gNuvens.position.y = calmo ? 0 : sin(t * 0.9) * 0.09

    for (let i = 0; i < bancasAnim.length; i++) bancasAnim[i].atualizar(t, d, undefined)
  }

  return { grupo, casas, tentarPor, atualizar }
}
