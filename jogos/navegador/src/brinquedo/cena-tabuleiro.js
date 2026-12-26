// Tabuleiro de madeira pintada, relva de feltro com caminho por píxel, rios de resina,
// pontes (a comprida balança com `range`), placa de peso, portão e passadiço (0..3 pedras).
import {
  BancoIlha, hexLin, mistCor, lim, suave, fbm2, malha, distCaminho,
} from './cena-base.js'

const { sin, cos, abs, min, max, hypot, PI } = Math

const C_FELTRO_A = hexLin(0x5c8838)
const C_FELTRO_B = hexLin(0x889e42)
const C_FELTRO_OUT = hexLin(0xbe8234)
const C_FELTRO_FL_A = hexLin(0x2a4e24)
const C_FELTRO_FL_B = hexLin(0x426832)
const C_FEIRA = hexLin(0xb8a06a)
const C_MAD_TAB_E = hexLin(0x4c2e16)
const C_MAD_TAB_C = hexLin(0x845630)
const C_MAD_CLARA = hexLin(0xc49256)
const C_RIO_FUNDO = hexLin(0x1b6482)
const C_RIO_BORDA = hexLin(0x56bed6)
const C_ESPUMA = hexLin(0xe8f9ff)
const C_PEDRA_E = hexLin(0x5a6068)
const C_PEDRA_C = hexLin(0xb4aea2)
const C_MUSGO = hexLin(0x588c3a)
const C_OURO = hexLin(0xeab844)
const C_VERM = hexLin(0xb83c2c)
const C_FERRO = hexLin(0x3a404c)
const C_CORDA = hexLin(0xd8be88)

/**
 * Calcula a altura do terreno e a cor base de fundo (a borda exata do caminho,
 * os pespontos de costura, fibras e remendos são feitos POR PÍXEL em mats.feltroChao!).
 */
function alturaECorBase(x, z, plano) {
  let fatorRio = 0
  let margemRio = 0
  for (const r of plano.RIOS) {
    const lo = min(r.z0, r.z1)
    const hi = max(r.z0, r.z1)
    const meio = (lo + hi) * 0.5
    const meia = (hi - lo) * 0.5
    const dz = abs(z - meio)
    const dentro = 1 - suave(meia - 0.55, meia + 0.45, dz)
    const beira = 1 - suave(meia - 0.1, meia + 1.1, dz)
    if (dentro > fatorRio) fatorRio = dentro
    if (beira > margemRio) margemRio = beira
  }

  const dCam = distCaminho(x, z, plano.CAMINHO)
  const meiaCam = plano.LARGURA * 0.5
  const naPlaca = 1 - suave(plano.PLACA.r - 0.2, plano.PLACA.r + 0.95, hypot(x - plano.PLACA.x, z - plano.PLACA.z))

  // Caminho e zonas jogáveis rigorosamente planos em y = 0; colinas baixas de feltro nas beiras (|x| alto)!
  const n = fbm2(x * 0.26 + 3.1, z * 0.26 - 1.7)
  const lateral = suave(meiaCam + 2.2, plano.LADO - 1.4, dCam) * (1 - naPlaca) * (1 - margemRio)
  const beiraAlta = suave(plano.LADO - 3.6, plano.LADO - 0.4, abs(x)) * (1 - margemRio) * (1 - suave(-10, -4, z))
  // O chão fica plano à volta do lago (9, -45.2), para o feltro não cobrir a água.
  const dLago = Math.hypot(x - 9, z + 45.2), foraLago = Math.max(0, Math.min(1, (dLago - 2.5) / 1.2))
  const yColina = foraLago * (lateral * (0.07 + 0.14 * (0.5 + 0.5 * n)) + beiraAlta * (0.34 + 0.22 * (0.5 + 0.5 * n)))
  const y = fatorRio > 0.001
    ? (plano.AGUA - 0.52) * fatorRio
    : yColina

  // Cor base por zona: chegada de Valdora (z > -10), tabuleiro de outono (-10..-86), floresta (-86..-108)
  const tCheg = suave(-14, -4, z)
  const tFlor = suave(-82, -91, z)

  let cRelva = mistCor(C_FELTRO_A, C_FELTRO_B, 0.5 + 0.5 * n)
  cRelva = mistCor(cRelva, C_FELTRO_OUT, suave(0.18, 0.85, fbm2(x * 0.15 + 7, z * 0.15)) * 0.44)
  cRelva = mistCor(cRelva, C_FEIRA, tCheg * 0.48)
  cRelva = mistCor(cRelva, mistCor(C_FELTRO_FL_A, C_FELTRO_FL_B, 0.5 + 0.5 * n), tFlor * 0.92)

  return { y, c: cRelva }
}

/** Constrói a malha única do feltro/leitos de rio com recebimento de sombra (~14 mil tris). */
function criarGeoTerreno(T, plano) {
  const xMin = -plano.LADO - 0.2
  const xMax = plano.LADO + 0.2
  const zMin = -107.5
  const zMax = 10
  const nx = 48
  const nz = 152

  const pos = []
  const cor = []
  const idx = []

  for (let iz = 0; iz <= nz; iz++) {
    const vz = iz / nz
    const z = zMin + vz * (zMax - zMin)
    for (let ix = 0; ix <= nx; ix++) {
      const vx = ix / nx
      const x = xMin + vx * (xMax - xMin)
      const { y, c } = alturaECorBase(x, z, plano)
      pos.push(x, y, z)
      cor.push(c[0], c[1], c[2])
    }
  }

  const passo = nx + 1
  for (let iz = 0; iz < nz; iz++) {
    const r0 = iz * passo
    const r1 = (iz + 1) * passo
    for (let ix = 0; ix < nx; ix++) {
      idx.push(r0 + ix, r1 + ix, r1 + ix + 1, r0 + ix, r1 + ix + 1, r0 + ix + 1)
    }
  }

  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(cor, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  return geo
}

/** Constrói uma ponte de madeira artesanal (tabuado irregular, vigas e guarda-corpo baixo para não tapar o menino). */
function montarPonte(T, col, mats, comp, largura, nome) {
  const g = new T.Group()
  g.name = nome
  const b = new BancoIlha()
  const nTabuas = max(7, Math.round(comp / 0.48))
  const hw = largura * 0.5
  const hc = comp * 0.5

  for (const sx of [-1, 1]) {
    b.addBlocoBoleado(sx * (hw - 0.16), -0.22, 0, 0.20, 0.18, comp + 0.8, 0, C_MAD_TAB_E, C_MAD_TAB_C, { nu: 6, nv: 4 })
  }
  for (let i = 0; i < nTabuas; i++) {
    const u = (i + 0.5) / nTabuas
    const z = -hc - 0.15 + u * (comp + 0.30)
    const tom = i % 2 === 0 ? C_MAD_TAB_C : C_MAD_CLARA
    b.addBlocoBoleado(0, -0.10, z, largura + 0.12, 0.11, 0.38, (i % 3 - 1) * 0.015, C_MAD_TAB_E, tom, { nu: 7, nv: 4, rug: 0.03 })
  }
  const nPostes = max(3, Math.round(comp / 1.8) + 1)
  for (const sx of [-1, 1]) {
    const px = sx * (hw + 0.04)
    const pts = []
    for (let i = 0; i < nPostes; i++) {
      const z = -hc + (i / (nPostes - 1)) * comp
      b.addBlocoBoleado(px, -0.12, z, 0.13, 0.58, 0.13, 0, C_MAD_TAB_E, C_MAD_TAB_C, { nu: 6, nv: 4 })
      pts.push([px, 0.38, z])
    }
    b.addTubo(pts, 0.032, 5, () => C_CORDA, { direto: true, rug: 0.02 })
  }

  g.add(malha(T, col.g(b.construirGeo(T)), mats.madeira, `${nome}-malha`, true))
  return g
}

/** Constrói o tabuleiro, rios de resina, 2 pontes e os 3 mecanismos dos enigmas (placa, portão, passadiço). */
export function montarTabuleiro(T, col, mats, plano) {
  const grupo = new T.Group()
  grupo.name = 'brinquedo-tabuleiro'

  // === 1. RELVA DE FELTRO + CAMINHO POR PÍXEL + LEITOS (recebe sombra!) ===
  const geoChao = col.g(criarGeoTerreno(T, plano))
  const chao = malha(T, geoChao, mats.feltroChao, 'tabuleiro-chao', false)
  chao.receiveShadow = true
  grupo.add(chao)

  // === 2. MOLDURA DE MADEIRA DO TABULEIRO (pára suavemente antes do fundo da floresta!) ===
  const bBorda = new BancoIlha()
  const zNorte = -104.0
  const zSul = 10.6
  const zMeio = (zNorte + zSul) * 0.5
  const compLat = zSul - zNorte
  const xBorda = plano.LADO + 0.55

  // Laterais (oeste e leste), borda sul e base grossa sobre a mesa de oficina (norte aberto para a floresta!)
  bBorda.addBlocoBoleado(-xBorda, -1.42, zMeio, 0.96, 1.72, compLat + 1.0, 0, C_MAD_TAB_E, C_MAD_TAB_C, { nu: 8, nv: 5, rug: 0.01 })
  bBorda.addBlocoBoleado(xBorda, -1.42, zMeio, 0.96, 1.72, compLat + 1.0, 0, C_MAD_TAB_E, C_MAD_TAB_C, { nu: 8, nv: 5, rug: 0.01 })
  bBorda.addBlocoBoleado(0, -1.42, zSul, xBorda * 2 + 1.0, 1.72, 1.0, 0, C_MAD_TAB_E, C_MAD_TAB_C, { nu: 8, nv: 5, rug: 0.01 })
  bBorda.addBlocoBoleado(0, -1.44, zMeio, xBorda * 2, 0.34, compLat, 0, C_MAD_TAB_E, C_MAD_TAB_E, { nu: 6, nv: 4, rug: 0 })
  // Cantoneiras de latão nas pontas sul e na transição para a floresta
  for (const sx of [-1, 1]) {
    for (const sz of [zSul, zNorte]) {
      bBorda.addBlocoBoleado(sx * xBorda, 0.26, sz, 1.06, 0.14, 1.06, 0, C_OURO, C_OURO, { nu: 6, nv: 3 })
    }
  }
  const mMold = malha(T, col.g(bBorda.construirGeo(T)), mats.madeira, 'tabuleiro-moldura', true)
  mMold.receiveShadow = true
  grupo.add(mMold)

  // === 3. TRÊS RIOS DE RESINA BRILHANTE (1 malha só, com shader fino + espuma nas pontes!) ===
  const bRio = new BancoIlha()
  for (const r of plano.RIOS) {
    const lo = min(r.z0, r.z1) - 0.35
    const hi = max(r.z0, r.z1) + 0.35
    const larg = hi - lo
    bRio.addSuperficie(24, 6, (u, v) => {
      const x = -plano.LADO - 0.1 + u * (plano.LADO * 2 + 0.2)
      const z = lo + v * larg
      return [x, plano.AGUA, z]
    }, (_u, v) => {
      const borda = abs(v - 0.5) * 2
      if (borda > 0.88) return C_ESPUMA
      return mistCor(C_RIO_FUNDO, C_RIO_BORDA, suave(0.18, 0.88, borda))
    })
  }
  grupo.add(malha(T, col.g(bRio.construirGeo(T)), mats.resina, 'tabuleiro-rios', false))

  // === 4. PONTES (0: ponte normal sobre rio 0; 1: ponte comprida que range sobre rio 2) ===
  let gPonteRange = null
  for (let i = 0; i < plano.PONTES.length; i++) {
    const pt = plano.PONTES[i]
    const rio = plano.RIOS[pt.rio]
    if (!rio) continue
    const lo = min(rio.z0, rio.z1)
    const hi = max(rio.z0, rio.z1)
    const comp = hi - lo
    const zC = (lo + hi) * 0.5
    const pGrupo = montarPonte(T, col, mats, comp, pt.largura, `ponte-${i}`)
    pGrupo.position.set(pt.x, 0, zC)
    grupo.add(pGrupo)
    if (i === 1) gPonteRange = pGrupo
  }

  // === 5. ENIGMA 1: PLACA DE PESO + TRILHA VISUAL DE CORDA ATÉ AO PORTÃO + PORTÃO ===
  const bEnigma1 = new BancoIlha()
  const pl = plano.PLACA
  const po = plano.PORTAO
  bEnigma1.addSuperficie(24, 3, (u, v) => {
    const a = u * PI * 2
    const rad = pl.r + 0.04 + v * 0.26
    const y = v < 0.5 ? 0.08 : 0.01
    return [pl.x + cos(a) * rad, y, pl.z - sin(a) * rad]
  }, (_u, v) => mistCor(C_MAD_TAB_C, C_PEDRA_E, v))
  bEnigma1.addTubo([
    [pl.x + pl.r * 0.8, 0.04, pl.z - 0.5],
    [pl.x + 2.4, 0.04, pl.z - 2.6],
    [po.x - 1.85, 0.04, po.z + 1.2],
    [po.x - 2.0, 0.14, po.z],
  ], 0.065, 6, () => C_OURO, { seg: 16, rug: 0.02 })
  for (const sx of [-1, 1]) {
    bEnigma1.addBlocoBoleado(po.x + sx * 2.08, -0.04, po.z, 0.56, 2.90, 0.56, 0, C_PEDRA_E, C_PEDRA_C, { nu: 7, nv: 5 })
    bEnigma1.addVolume(po.x + sx * 2.08, 2.94, po.z, 0.34, 0.22, 0.34, C_VERM, C_OURO, { nu: 8, nv: 5 })
  }
  bEnigma1.addBlocoBoleado(po.x, 2.58, po.z, 4.70, 0.36, 0.44, 0, C_MAD_TAB_E, C_MAD_TAB_C, { nu: 8, nv: 4 })
  for (const ox of [-0.55, 0, 0.55]) {
    bEnigma1.addVolume(po.x + ox, 2.76, po.z + 0.22, 0.14, 0.14, 0.06, C_OURO, C_OURO, { nu: 7, nv: 4 })
  }
  grupo.add(malha(T, col.g(bEnigma1.construirGeo(T)), mats.madeira, 'enigma-portao-arco', true))

  const bPlaca = new BancoIlha()
  bPlaca.addVolume(0, 0.04, 0, pl.r - 0.04, 0.10, pl.r - 0.04, C_PEDRA_E, C_PEDRA_C, { nu: 20, nv: 5, achataBase: 0.45 })
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2 - PI * 0.5
    bPlaca.addVolume(cos(a) * 0.68, 0.135, sin(a) * 0.68, 0.28, 0.025, 0.28, C_OURO, C_OURO, { nu: 9, nv: 4 })
  }
  const mPlaca = malha(T, col.g(bPlaca.construirGeo(T)), mats.brilhoPlaca, 'enigma-placa', true)
  mPlaca.position.set(pl.x, 0, pl.z)
  grupo.add(mPlaca)

  const criarFolha = (lado) => {
    const piv = new T.Group()
    piv.position.set(po.x + lado * 1.82, 0, po.z)
    const bF = new BancoIlha()
    const cx = -lado * 0.90
    bF.addBlocoBoleado(cx, 0.04, 0, 1.76, 2.15, 0.18, 0, C_MAD_TAB_E, C_MAD_CLARA, { nu: 7, nv: 5 })
    bF.addBlocoBoleado(cx, 0.55, 0.06, 1.66, 0.14, 0.12, 0, C_FERRO, C_FERRO, { nu: 6, nv: 3 })
    bF.addBlocoBoleado(cx, 1.55, 0.06, 1.66, 0.14, 0.12, 0, C_FERRO, C_FERRO, { nu: 6, nv: 3 })
    piv.add(malha(T, col.g(bF.construirGeo(T)), mats.madeira, `portao-folha-${lado > 0 ? 'd' : 'e'}`, true))
    grupo.add(piv)
    return piv
  }
  const folhaE = criarFolha(-1)
  const folhaD = criarFolha(1)

  // === 6. ENIGMA 2: PASSADIÇO NO RIO 1 ===
  const ps = plano.PASSADICO
  const psLo = min(ps.z0, ps.z1)
  const psHi = max(ps.z0, ps.z1)
  const bPassPista = new BancoIlha()
  bPassPista.addBlocoBoleado(ps.x, -0.06, psHi + 0.35, ps.largura + 0.3, 0.12, 0.72, 0, C_MAD_TAB_E, C_MAD_CLARA, { nu: 7, nv: 4 })
  bPassPista.addBlocoBoleado(ps.x, -0.06, psLo - 0.35, ps.largura + 0.3, 0.12, 0.72, 0, C_MAD_TAB_E, C_MAD_CLARA, { nu: 7, nv: 4 })
  const zPedrasPass = []
  for (let i = 0; i < 3; i++) {
    const zp = psHi - (i + 0.5) * ((psHi - psLo) / 3)
    zPedrasPass.push(zp)
    bPassPista.addSuperficie(14, 2, (u, v) => {
      const a = u * PI * 2
      const r = 0.56 + v * 0.16
      return [ps.x + cos(a) * r, plano.AGUA + 0.03, zp - sin(a) * r]
    }, () => C_ESPUMA)
  }
  grupo.add(malha(T, col.g(bPassPista.construirGeo(T)), mats.madeira, 'enigma-passadico-pista', false))

  const bPedraPass = new BancoIlha()
  bPedraPass.addVolume(0, -0.26, 0, ps.largura * 0.48, 0.34, 0.62, C_PEDRA_E, C_PEDRA_C, { nu: 11, nv: 6, rug: 0.12, achataBase: 0.25 })
  bPedraPass.addVolume(0, -0.04, 0, ps.largura * 0.42, 0.07, 0.52, C_MUSGO, C_FELTRO_B, { nu: 10, nv: 4, rug: 0.06 })
  const geoPedraPass = col.g(bPedraPass.construirGeo(T))
  const pedrasPass = zPedrasPass.map((zp, i) => {
    const m = malha(T, geoPedraPass, mats.feltro, `passadico-pedra-${i}`, true)
    m.position.set(ps.x, plano.AGUA - 0.5, zp)
    m.visible = false
    grupo.add(m)
    return m
  })
  const progPass = [0, 0, 0]

  let placaSuave = 0
  let portaoSuave = 0
  let rangeSuave = 0

  function atualizar(dt, t, estado) {
    const d = Number.isFinite(dt) && dt > 0 ? min(dt, 0.1) : 0
    const calmo = Boolean(estado?.calmo)
    const kSuave = calmo ? 1 : min(1, d * 7.5)

    mats.uTempo.value = t
    mats.uCalmo.value = calmo ? 1 : 0

    const alvoPlaca = lim(Number.isFinite(estado?.placa) ? estado.placa : 0)
    placaSuave += (alvoPlaca - placaSuave) * (d > 0 ? kSuave : 1)
    mPlaca.position.y = -placaSuave * 0.10
    mats.brilhoPlaca.emissiveIntensity = 0.16 + placaSuave * 0.68

    const alvoPortao = lim(Number.isFinite(estado?.portao) ? estado.portao : 0)
    portaoSuave += (alvoPortao - portaoSuave) * (d > 0 ? kSuave : 1)
    const angPorta = suave(0, 1, portaoSuave) * 1.48
    folhaE.rotation.y = angPorta
    folhaD.rotation.y = -angPorta

    const nPass = lim(Math.floor(Number.isFinite(estado?.passadico) ? estado.passadico : 0), 0, 3)
    for (let i = 0; i < 3; i++) {
      const quer = i < nPass ? 1 : 0
      if (calmo || d <= 0) progPass[i] = quer
      else progPass[i] = lim(progPass[i] + (quer ? d * 2.8 : -d * 3.5))
      const p = suave(0, 1, progPass[i])
      pedrasPass[i].visible = p > 0.01
      pedrasPass[i].position.y = (plano.AGUA - 0.55) * (1 - p)
    }

    const alvoRange = lim(Number.isFinite(estado?.range) ? estado.range : 0)
    rangeSuave += (alvoRange - rangeSuave) * (d > 0 ? kSuave : 1)
    if (gPonteRange) {
      const amp = calmo ? 0.30 : 1.0
      gPonteRange.position.y = -rangeSuave * 0.12 * amp
      gPonteRange.rotation.z = sin(t * (calmo ? 2.4 : 8.2)) * rangeSuave * 0.052 * amp
      gPonteRange.rotation.x = cos(t * (calmo ? 1.8 : 6.0)) * rangeSuave * 0.022 * amp
    }
  }

  return { grupo, atualizar }
}
