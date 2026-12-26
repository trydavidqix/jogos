// Peças da ilhota do farol (Final — O Segredo das Oito Ilhas):
// - farol(): 16 m, inteiro e bonito, branco com faixas de coral, porta azul, varanda e lente
//   grande de vidro facetado (estado = { luz: 0..1 }; SEM facho, discos nem cones de luz!).
// - mesaLente(): bancada de latão com duas chapas de vidro que se juntam (estado = { junta: 0..1 }).
// - novelo(): rede embaraçada com cordas e boias (estado = { solto: 0..1 }).
import {
  BancoF, criarQuadro, quadroEm, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  lim, malhaPeca,
} from './baseF.js'

const { sin, cos, PI } = Math

const BRANCO_A = hexLin(0xf4ede0)
const BRANCO_B = hexLin(0xdcd2be)
const CORAL_A = hexLin(0xd45b46)
const CORAL_B = hexLin(0xa83e2e)
const PORTA_AZ = hexLin(0x366e94)
const PORTA_ESC = hexLin(0x244c68)
const PEDRA_B = hexLin(0x7c7872)
const FERRO_V = hexLin(0x2e343c)
const LATAO_A = hexLin(0xd8a844)
const LATAO_B = hexLin(0xa27828)
const MAD_A = hexLin(0x7c5432)
const CORDA_A = hexLin(0xbfa26e)
const CORDA_B = hexLin(0x8e7448)
const BOIA_V = hexLin(0xc84638)
const BOIA_B = hexLin(0xf2e8d4)

/** 1) farol(): farol inteiro de 16 m, branco com faixas coral, porta azul, varanda e lente facetada. */
export function prepararFarol(T, mF) {
  const q0 = criarQuadro(0, 0, 0)
  const bTorre = new BancoF()
  const bDet = new BancoF()
  const bLente = new BancoF()

  // Base em degraus de pedra (y = 0..1,4 m) + torre cilíndrica cônica (y = 1,2..12,2 m) com 3 faixas coral!
  addTuboArcoCor(bTorre, q0, [[0, 0, 0], [0, 0.75, 0], [0, 1.35, 0]], [2.85, 2.72, 2.48], 16, () => PEDRA_B)
  const ptsT = []
  const rT = []
  for (let i = 0; i <= 14; i++) {
    const u = i / 14
    ptsT.push([0, 1.25 + u * 10.95, 0])
    rT.push(2.42 - u * 0.86)
  }
  addTuboArcoCor(bTorre, q0, ptsT, rT, 16, (t) => {
    const faixa = (t > 0.16 && t < 0.34) || (t > 0.50 && t < 0.68) || (t > 0.82 && t < 0.94)
    return faixa ? mistCor(CORAL_B, CORAL_A, sin(t * PI) * 0.4 + 0.5) : mistCor(BRANCO_B, BRANCO_A, t * 0.5 + 0.4)
  })

  // Porta azul acolhedora na frente (+z) com moldura branca, degrau e maçaneta de latão
  addCaixaBoleada(bTorre, quadroEm(q0, 0, 0.36, 2.75), 1.55, 0.32, 0.75, 0.05, PEDRA_B)
  addCaixaBoleada(bTorre, quadroEm(q0, 0, 1.72, 2.38), 1.32, 2.38, 0.32, 0.06, BRANCO_A)
  addCaixaBoleada(bDet, quadroEm(q0, 0, 1.68, 2.52), 1.04, 2.12, 0.14, 0.04,
    (_nx, ny) => mistCor(PORTA_ESC, PORTA_AZ, ny * 0.4 + 0.5))
  addEsferaArcoCor(bDet, quadroEm(q0, 0.34, 1.62, 2.62), 0.075, 0.075, 0.075, () => LATAO_A, 7, 5)

  // Janelinhas redondas azuis subindo a torre
  for (const [jy, jz] of [[5.6, 2.08], [9.2, 1.82]]) {
    addTuboArcoCor(bDet, quadroEm(q0, 0, jy, jz, 0, PI * 0.5, 0), [[0, -0.06, 0], [0, 0.12, 0]], 0.42, 12, () => PORTA_AZ)
  }

  // Varanda circular elegante (y = 12,1..13,1 m) com guarda-corpo de ferro
  addTuboArcoCor(bTorre, q0, [[0, 12.0, 0], [0, 12.42, 0]], [1.56, 2.12], 16, () => CORAL_A)
  const ptsCorrimao = []
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * PI * 2
    ptsCorrimao.push([cos(a) * 2.04, 13.18, sin(a) * 2.04])
    if (i < 16) {
      addTuboArcoCor(bDet, q0, [[cos(a) * 2.04, 12.40, sin(a) * 2.04], [cos(a) * 2.04, 13.18, sin(a) * 2.04]], 0.045, 5, () => FERRO_V)
    }
  }
  addTuboArcoCor(bDet, q0, ptsCorrimao, 0.055, 6, () => FERRO_V, { fecharIni: false, fecharFim: false })

  // Câmara da lanterna (y = 12,4..14,4 m) + cúpula coral com pináculo de latão até 16,0 m exatos!
  addTuboArcoCor(bTorre, q0, [[0, 12.40, 0], [0, 12.95, 0]], 1.46, 14, () => BRANCO_A)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2
    addTuboArcoCor(bDet, q0, [[cos(a) * 1.38, 12.92, sin(a) * 1.38], [cos(a) * 1.38, 14.38, sin(a) * 1.38]], 0.055, 5, () => FERRO_V)
  }
  addTuboArcoCor(bTorre, q0, [[0, 14.35, 0], [0, 15.10, 0], [0, 15.62, 0]], [1.54, 1.02, 0.14], 14, () => CORAL_A)
  addTuboArcoCor(bDet, q0, [[0, 15.60, 0], [0, 16.00, 0]], [0.09, 0.02], 7, () => LATAO_A)

  // Grande lente de Fresnel facetada (centrada em y = 13,65 m — gira e brilha sem facho!)
  addTuboArcoCor(bLente, q0, [[0, -0.58, 0], [0, -0.32, 0], [0, 0, 0], [0, 0.32, 0], [0, 0.58, 0]],
    [0.64, 0.96, 1.04, 0.96, 0.64], 12, () => BRANCO_A)
  for (const ang of [0, PI * 0.5, PI, PI * 1.5]) {
    addEsferaArcoCor(bLente, quadroEm(q0, cos(ang) * 0.98, 0, sin(ang) * 0.98), 0.34, 0.38, 0.18, () => BRANCO_A, 8, 5)
  }

  const geoTorre = bTorre.construirGeo(T)
  const geoDet = bDet.construirGeo(T)
  const geoLente = bLente.construirGeo(T)

  return function criarFarol() {
    const grupo = new T.Group()
    grupo.name = 'final-farol'
    grupo.add(malhaPeca(T, geoTorre, mF.fosco, 'farol-torre'))
    grupo.add(malhaPeca(T, geoDet, mF.ferro, 'farol-detalhes'))

    const matLente = mF.lente.clone()
    const lente = malhaPeca(T, geoLente, matLente, 'farol-lente', false)
    lente.position.set(0, 13.65, 0)
    grupo.add(lente)

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const luz = lim(Number.isFinite(estado?.luz) ? estado.luz : 0)
      lente.rotation.y = tt * (0.25 + luz * 0.75)
      matLente.emissiveIntensity = (0.10 + luz * 1.55 + sin(tt * 2.2) * 0.06 * luz) * mF.brilho
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}

/** 2) mesaLente(): bancada de latão (~2,0 x 1,05 x 1,3 m) com duas chapas de vidro que se juntam. */
export function prepararMesaLente(T, mF) {
  const q0 = criarQuadro(0, 0, 0)
  const bBase = new BancoF()
  const bLat = new BancoF()

  // Bancada robusta de madeira e latão + trilhos no tampo (y = 0,98 m)
  addCaixaBoleada(bBase, quadroEm(q0, 0, 0.92, 0), 2.02, 0.14, 1.24, 0.04, MAD_A)
  for (const [px, pz] of [[-0.84, -0.48], [0.84, -0.48], [-0.84, 0.48], [0.84, 0.48]]) {
    addTuboArcoCor(bLat, q0, [[px, 0, pz], [px, 0.90, pz]], [0.065, 0.055], 8, () => LATAO_B)
  }
  addTuboArcoCor(bLat, q0, [[-0.86, 0.28, 0], [0.86, 0.28, 0]], 0.045, 7, () => LATAO_B)
  for (const sz of [-0.28, 0.28]) {
    addTuboArcoCor(bLat, q0, [[-0.86, 1.01, sz], [0.86, 1.01, sz]], 0.028, 7, () => LATAO_A)
  }

  // Meia chapa de vidro óptico com aro de latão (pivô na borda interna x = 0 -> estende para +x)
  const criarChapa = (dirX) => {
    const bAro = new BancoF(), bVid = new BancoF()
    const pts = []
    for (let i = 0; i <= 10; i++) {
      const a = -PI * 0.5 + (i / 10) * PI
      pts.push([dirX * cos(a) * 0.42, 0.42 + sin(a) * 0.42, 0])
    }
    addTuboArcoCor(bAro, q0, pts, 0.036, 7, () => LATAO_A)
    addTuboArcoCor(bAro, q0, [[0, 0, 0], [0, 0.84, 0]], 0.026, 6, () => LATAO_B)
    addSuperficieArco(bVid, q0, 5, 6, (u, v) => {
      const a = -PI * 0.5 + v * PI
      const r = u * 0.40
      return [dirX * cos(a) * r, 0.42 + sin(a) * r, sin(u * PI) * 0.08]
    }, () => BRANCO_A, { inverter: false })
    return { geoAro: bAro.construirGeo(T), geoVid: bVid.construirGeo(T) }
  }

  const geoBase = bBase.construirGeo(T)
  const geoLat = bLat.construirGeo(T)
  const chE = criarChapa(-1)
  const chD = criarChapa(1)

  return function criarMesaLente() {
    const grupo = new T.Group()
    grupo.name = 'final-mesa-lente'
    grupo.add(malhaPeca(T, geoBase, mF.madeira, 'mesa-madeira'))
    grupo.add(malhaPeca(T, geoLat, mF.latao, 'mesa-latao'))

    const matVid = mF.lente.clone()
    const gE = new T.Group()
    gE.add(malhaPeca(T, chE.geoAro, mF.latao, 'lente-aro-e'), malhaPeca(T, chE.geoVid, matVid, 'lente-vid-e', false))
    const gD = new T.Group()
    gD.add(malhaPeca(T, chD.geoAro, mF.latao, 'lente-aro-d'), malhaPeca(T, chD.geoVid, matVid, 'lente-vid-d', false))
    grupo.add(gE, gD)

    let jAt = 0
    function atualizar(t = 0, dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const d = Number.isFinite(dt) && dt > 0 ? dt : 0
      const alvo = lim(Number.isFinite(estado?.junta) ? estado.junta : 0)
      jAt += (alvo - jAt) * (d > 0 ? Math.min(1, d * 5.0) : 1)

      const afast = (1 - jAt) * 0.44
      gE.position.set(-afast, 1.02, 0)
      gD.position.set(afast, 1.02, 0)
      matVid.emissiveIntensity = (0.18 + jAt * 1.15 + sin(tt * 2.6) * 0.06 * jAt) * mF.brilho
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}

/** 3) novelo(): rede embaraçada com cordas e boias (~2,4 x 1,1 x 2,2 m, estado = { solto: 0..1 }). */
export function prepararNovelo(T, mF) {
  const q0 = criarQuadro(0, 0, 0)
  const bCorda = new BancoF()
  const bBoia = new BancoF()

  // 7 laçadas grossas entrelaçadas formando um nó de rede volumoso
  for (let k = 0; k < 7; k++) {
    const pts = []
    const a0 = (k / 7) * PI * 2
    const rx = 0.65 + (k % 3) * 0.18
    const ry = 0.36 + (k % 2) * 0.16
    for (let j = 0; j <= 14; j++) {
      const u = j / 14
      const a = u * PI * 2
      pts.push([
        cos(a) * rx * cos(a0) - sin(a) * 0.35 * sin(a0),
        0.16 + ry + sin(a * 2 + k) * ry * 0.72,
        cos(a) * rx * sin(a0) + sin(a) * 0.55 * cos(a0),
      ])
    }
    addTuboArcoCor(bCorda, q0, pts, 0.068, 7, () => (k % 2 ? CORDA_A : CORDA_B), { fecharIni: false, fecharFim: false })
  }
  // 5 boias de cortiça presas na rede
  const boias = [
    [-0.78, 0.34, 0.45], [0.82, 0.42, -0.32], [0.12, 0.88, 0.25], [-0.42, 0.62, -0.68], [0.55, 0.28, 0.74],
  ]
  for (let i = 0; i < boias.length; i++) {
    const [bx, by, bz] = boias[i]
    addEsferaArcoCor(bBoia, quadroEm(q0, bx, by, bz), 0.18, 0.15, 0.18,
      (_u, v) => (v > 0.42 && v < 0.58 ? BOIA_B : BOIA_V), 9, 6)
  }

  const geoCorda = bCorda.construirGeo(T)
  const geoBoia = bBoia.construirGeo(T)

  return function criarNovelo() {
    const grupo = new T.Group()
    grupo.name = 'final-novelo'
    const miolo = new T.Group()
    miolo.add(malhaPeca(T, geoCorda, mF.corda, 'novelo-cordas'))
    miolo.add(malhaPeca(T, geoBoia, mF.fosco, 'novelo-boias'))
    grupo.add(miolo)

    let sAt = 0
    function atualizar(_t = 0, dt = 0, estado = undefined) {
      const d = Number.isFinite(dt) && dt > 0 ? dt : 0
      const alvo = lim(Number.isFinite(estado?.solto) ? estado.solto : 0)
      sAt += (alvo - sAt) * (d > 0 ? Math.min(1, d * 4.5) : 1)
      // Ao soltar, o emaranhado abaixa e abre suavemente no chão
      miolo.scale.set(1 + sAt * 0.48, Math.max(0.24, 1 - sAt * 0.72), 1 + sAt * 0.48)
      miolo.rotation.y = sAt * 0.45
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}
