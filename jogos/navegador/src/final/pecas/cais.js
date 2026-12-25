// Peças do cais do Porto das Velas (Final — O Segredo das Oito Ilhas):
// - troco(): 6 m em Z x 5,2 m em X, topo em y = 0, tábuas irregulares, estacas até y = -5 m.
// - estaca(i): cabeço de 1,3 m com molinete de madeira e latão, corda enrolada e fita da cor da ilha.
//   estado = { tensao: 0..1, puxa: 0..1, solto: 0..1 }.
// - entrada(): pórtico do cais com corda e bandeirinhas, estado = { aberto: 0..1 } (corda cai).
import {
  ILHAS, BancoF, criarQuadro, quadroEm, hexLin, mistCor, cssLin,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  lim, malhaPeca,
} from './baseF.js'

const { sin, cos, PI } = Math

const MAD_A = hexLin(0x8e6742)
const MAD_B = hexLin(0x6e4d2e)
const MAD_SAL = hexLin(0x7c6e5c)
const MAD_MOLH = hexLin(0x3a2d22)
const CORDA_A = hexLin(0xbca06e)
const CORDA_B = hexLin(0x94794a)
const LATAO_A = hexLin(0xd4a442)
const FERRO_A = hexLin(0x3a3c42)
const BAND_CORES = [hexLin(0xc84e3c), hexLin(0x3d7498), hexLin(0xf0d8a8), hexLin(0xe8a83c)]

/** 1) troco(): 6 m de cais de tábuas irregulares (5,2 m de largo, topo em y = 0, estacas até -5 m). */
export function prepararTroco(T, mF) {
  const q0 = criarQuadro(0, 0, 0)
  const bMad = new BancoF()
  const bCorda = new BancoF()

  // 14 tábuas transversais irregulares ao longo de Z (-3..+3 m), topo exato em y = 0!
  const nTab = 14
  const passoZ = 6.0 / nTab
  for (let i = 0; i < nTab; i++) {
    const tz = -3.0 + (i + 0.5) * passoZ
    const largX = 5.12 + sin(i * 2.3) * 0.14
    const esp = 0.085
    const ry = sin(i * 3.7) * 0.012
    const cor = i % 3 === 0 ? MAD_SAL : (i % 2 === 0 ? MAD_A : MAD_B)
    addCaixaBoleada(bMad, quadroEm(q0, sin(i * 1.9) * 0.04, -esp * 0.5, tz, ry), largX, esp, passoZ - 0.032, 0.018,
      (nx) => mistCor(cor, MAD_B, Math.abs(nx) * 0.25))
  }

  // Longarinas grossas por baixo das tábuas + meio-fio lateral gasto
  for (const sx of [-2.25, 0, 2.25]) {
    addCaixaBoleada(bMad, quadroEm(q0, sx, -0.22, 0), 0.24, 0.26, 6.0, 0.03, MAD_B)
  }
  for (const sx of [-2.54, 2.54]) {
    addCaixaBoleada(bMad, quadroEm(q0, sx, 0.045, 0), 0.16, 0.10, 5.96, 0.025, MAD_SAL)
  }

  // 4 estacas grossas descendo até y = -5,0 m com escurecimento da linha da maré e travessas em X
  for (const sz of [-1.85, 1.85]) {
    for (const sx of [-2.30, 2.30]) {
      addTuboArcoCor(bMad, q0, [
        [sx, -5.0, sz], [sx + sin(sz) * 0.04, -2.2, sz], [sx, 0.18, sz],
      ], [0.24, 0.23, 0.21], 9, (t) => (t < 0.72 ? MAD_MOLH : mistCor(MAD_B, MAD_SAL, (t - 0.72) / 0.28)))
      // Amarração de corda perto do topo da estaca
      addTuboArcoCor(bCorda, q0, [[sx, -0.35, sz], [sx, -0.18, sz]], 0.235, 8, () => CORDA_A)
    }
    // Travessa horizontal e diagonais submersas
    addTuboArcoCor(bMad, q0, [[-2.30, -0.65, sz], [2.30, -0.65, sz]], 0.12, 6, () => MAD_MOLH)
    addTuboArcoCor(bMad, q0, [[-2.30, -2.4, sz], [2.30, -0.7, sz]], 0.095, 6, () => MAD_MOLH)
  }

  const geoMad = bMad.construirGeo(T)
  const geoCorda = bCorda.construirGeo(T)

  return function criarTroco() {
    const grupo = new T.Group()
    grupo.name = 'final-cais-troco'
    grupo.add(malhaPeca(T, geoMad, mF.madeira, 'cais-madeira'))
    grupo.add(malhaPeca(T, geoCorda, mF.corda, 'cais-corda'))
    return { grupo, atualizar() {} }
  }
}

/** 2) estaca(i): cabeço de 1,3 m com molinete de madeira e latão, corda enrolada e fita na cor ILHAS[i].cor. */
export function prepararEstaca(T, mF) {
  const q0 = criarQuadro(0, 0, 0)

  // Cabeço principal + base reforçada (altura 1,30 m)
  const bBase = new BancoF()
  addCaixaBoleada(bBase, quadroEm(q0, 0, 0.08, 0), 0.72, 0.16, 0.72, 0.04, MAD_B)
  addTuboArcoCor(bBase, q0, [[0, 0.08, 0], [0.02, 0.72, 0], [0, 1.28, 0]], [0.22, 0.20, 0.19], 10,
    (t) => mistCor(MAD_B, MAD_SAL, t))
  // Cabeça arredondada com anel de ferro
  addEsferaArcoCor(bBase, quadroEm(q0, 0, 1.28, 0), 0.21, 0.09, 0.21, () => MAD_A, 10, 5)
  const geoBase = bBase.construirGeo(T)

  // Tambor do molinete + manivela de latão (gira quando puxa!)
  const bMol = new BancoF()
  addTuboArcoCor(bMol, quadroEm(q0, 0, 0, 0, 0, 0, PI * 0.5), [[0, -0.22, 0], [0, 0.22, 0]], 0.14, 10, () => MAD_A)
  for (const sx of [-0.21, 0.21]) {
    addTuboArcoCor(bMol, quadroEm(q0, sx, 0, 0, 0, 0, PI * 0.5), [[0, -0.025, 0], [0, 0.025, 0]], 0.20, 10, () => LATAO_A)
  }
  // Manivela lateral de latão
  addTuboArcoCor(bMol, q0, [[0.24, 0, 0], [0.28, 0.24, 0], [0.42, 0.24, 0]], [0.025, 0.024, 0.032], 6, () => LATAO_A)
  const geoMol = bMol.construirGeo(T)

  // Corda enrolada no cabeço/molinete
  const bCorda = new BancoF()
  for (let k = 0; k < 4; k++) {
    const pts = []
    const cy = 0.56 + k * 0.085
    for (let j = 0; j <= 12; j++) {
      const a = (j / 12) * PI * 2
      pts.push([cos(a) * 0.235, cy + sin(a * 2) * 0.012, sin(a) * 0.235])
    }
    addTuboArcoCor(bCorda, q0, pts, 0.036, 6, () => (k % 2 ? CORDA_A : CORDA_B), { fecharIni: false, fecharFim: false })
  }
  const geoCorda = bCorda.construirGeo(T)

  // Cache da fita na cor de cada uma das 8 ilhas
  const geosFita = Array.from({ length: 8 }, (_, idx) => {
    const corIlha = cssLin(ILHAS[idx]?.cor, 0xffc864)
    const bF = new BancoF()
    // Laço ao redor do topo + ponta comprida esvoaçante (0,55 m)
    addSuperficieArco(bF, q0, 8, 3, (u, v) => [
      0.18 + u * 0.54,
      (v - 0.5) * 0.14 * (1 - u * 0.25) - u * u * 0.12,
      sin(u * PI * 2.5) * 0.045,
    ], (u) => mistCor(corIlha, hexLin(0xffffff), u * 0.12), { inverter: false })
    return bF.construirGeo(T)
  })

  return function criarEstaca(i = 0) {
    const idx = ((Math.round(Number(i) || 0) % 8) + 8) % 8
    const grupo = new T.Group()
    grupo.name = `final-estaca-${idx}`

    const corpo = new T.Group()
    corpo.add(malhaPeca(T, geoBase, mF.madeira, 'estaca-poste'))

    const molinete = malhaPeca(T, geoMol, mF.latao, 'estaca-molinete')
    molinete.position.set(0, 0.86, 0.22)
    corpo.add(molinete)

    const corda = malhaPeca(T, geoCorda, mF.corda, 'estaca-corda')
    corpo.add(corda)

    const fita = malhaPeca(T, geosFita[idx], mF.pano, `estaca-fita-${idx}`)
    fita.position.set(0, 1.12, 0)
    corpo.add(fita)

    grupo.add(corpo)

    let giroMol = 0
    function atualizar(t = 0, dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const d = Number.isFinite(dt) && dt > 0 ? dt : 0.016
      const tensao = lim(Number.isFinite(estado?.tensao) ? estado.tensao : 0)
      const puxa = lim(Number.isFinite(estado?.puxa) ? estado.puxa : 0)
      const solto = lim(Number.isFinite(estado?.solto) ? estado.solto : 0)

      // Sob tensão inclina e range de leve; ao puxar gira o molinete; ao soltar relaxa!
      const eficTensao = tensao * (1 - solto)
      corpo.rotation.z = eficTensao * 0.065 + sin(tt * 16) * 0.014 * puxa
      giroMol += d * (puxa * 6.5 + solto * 0.25)
      molinete.rotation.x = giroMol

      corda.scale.set(1 + solto * 0.08, 1 - solto * 0.28, 1 + solto * 0.08)
      corda.position.y = -solto * 0.22

      // Fita balança alegremente na brisa do mar
      fita.rotation.y = sin(tt * 2.2 + idx * 0.9) * (0.28 + solto * 0.22)
      fita.rotation.z = cos(tt * 1.7 + idx) * 0.14 + solto * 0.24
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}

/** 3) entrada(): pórtico do cais (vão livre 5,2 m) com corda que cai e bandeirinhas (estado = { aberto: 0..1 }). */
export function prepararEntrada(T, mF) {
  const q0 = criarQuadro(0, 0, 0)
  const bMad = new BancoF()
  const bCorda = new BancoF()
  const bBand = new BancoF()

  // Dois postes altos nas bordas do cais (x = ±2,72 m, altura 4,35 m) + viga em arco no topo
  for (const sx of [-1, 1]) {
    const px = sx * 2.74
    addTuboArcoCor(bMad, q0, [[px, 0, 0], [px - sx * 0.05, 2.2, 0], [px, 4.35, 0]], [0.24, 0.20, 0.18], 9,
      (t) => mistCor(MAD_B, MAD_SAL, t))
    addEsferaArcoCor(bMad, quadroEm(q0, px, 4.40, 0), 0.22, 0.14, 0.22, () => MAD_A, 8, 5)
    addTuboArcoCor(bCorda, q0, [[px, 3.65, 0], [px, 3.92, 0]], 0.21, 8, () => CORDA_A)
    // Mão-francesa diagonal
    addTuboArcoCor(bMad, q0, [[px, 3.15, 0], [px - sx * 0.95, 3.95, 0]], 0.095, 7, () => MAD_B)
  }
  addTuboArcoCor(bMad, q0, [[-3.15, 3.92, 0], [0, 4.18, 0], [3.15, 3.92, 0]], [0.14, 0.17, 0.14], 8, () => MAD_A)

  // Fio de bandeirinhas festivas pendurado sob o pórtico
  const ptsFio = []
  for (let i = 0; i <= 12; i++) {
    const u = i / 12
    const x = -2.62 + u * 5.24
    const y = 3.88 - sin(u * PI) * 0.44
    ptsFio.push([x, y, 0.12])
    if (i > 0 && i < 12) {
      const corB = BAND_CORES[i % BAND_CORES.length]
      addSuperficieArco(bBand, q0, 2, 2, (fu, fv) => [
        x + (fu - 0.5) * 0.34 * (1 - fv), y - fv * 0.38, 0.12 + sin(fv * PI) * 0.04,
      ], () => corB, { inverter: false })
    }
  }
  addTuboArcoCor(bCorda, q0, ptsFio, 0.018, 5, () => CORDA_A)

  // Corda de barreira grossa esticada de ponta a ponta (pivô em y = 0,04 para cair ao abrir!)
  const bBarreira = new BancoF()
  const ptsBar = []
  for (let i = 0; i <= 12; i++) {
    const u = i / 12
    ptsBar.push([-2.64 + u * 5.28, 1.12 - sin(u * PI) * 0.18, 0])
  }
  addTuboArcoCor(bBarreira, q0, ptsBar, 0.055, 7, () => CORDA_A)
  for (const sx of [-0.75, 0, 0.75]) {
    addEsferaArcoCor(bBarreira, quadroEm(q0, sx, 0.96, 0), 0.11, 0.09, 0.11, () => BAND_CORES[0], 7, 4)
  }

  const geoMad = bMad.construirGeo(T)
  const geoCorda = bCorda.construirGeo(T)
  const geoBand = bBand.construirGeo(T)
  const geoBar = bBarreira.construirGeo(T)

  return function criarEntrada() {
    const grupo = new T.Group()
    grupo.name = 'final-cais-entrada'
    grupo.add(malhaPeca(T, geoMad, mF.madeira, 'entrada-portico'))
    grupo.add(malhaPeca(T, geoCorda, mF.corda, 'entrada-corda'))
    const band = malhaPeca(T, geoBand, mF.pano, 'entrada-bandeirinhas')
    grupo.add(band)

    const barreira = malhaPeca(T, geoBar, mF.corda, 'entrada-barreira')
    grupo.add(barreira)

    let ab = 0
    function atualizar(t = 0, dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const d = Number.isFinite(dt) && dt > 0 ? dt : 0
      const alvo = lim(Number.isFinite(estado?.aberto) ? estado.aberto : 0)
      ab += (alvo - ab) * (d > 0 ? Math.min(1, d * 5.0) : 1)

      // Quando aberto -> 1, a corda cai suavemente até pousar nas tábuas do cais!
      barreira.scale.set(1, Math.max(0.06, 1 - ab * 0.94), 1)
      barreira.position.y = ab * 0.02
      band.rotation.x = sin(tt * 2.1) * 0.045
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}
