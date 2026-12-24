// Provas de terra, mar e ar + placas indicativas do Vale das Montarias (O Segredo das Oito Ilhas):
// pedraRachada(), tronco(), portao(), portaCoral(), coral(tipo), argola(), placa(icone).
// Origem no chão (y = 0), ao centro. Sem luzes novas nem sombras ligadas à mão.
import {
  BancoM, criarQuadro, quadroEm, hexLin, mistCor, lim,
  addTuboCor, addEsferaOrg, addTabuaIrreg, addGradeCor, malhaM,
} from './baseM.js'

const { sin, cos, max, PI } = Math

const PEDRA_A = hexLin(0x7c746a)
const PEDRA_B = hexLin(0x5b554e)
const MUSGO = hexLin(0x567a3a)
const AMBAR = hexLin(0xe6a638)
const MAD_A = hexLin(0x7c4e2c)
const MAD_B = hexLin(0x55351e)
const BRONZE = hexLin(0x9a723c)
const OURO = hexLin(0xe8b64a)
const CREME = hexLin(0xf2e4c4)
const AZUL = hexLin(0x3f6f96)
const VERMELHO = hexLin(0xa8463c)
const CORAL_ROSA = hexLin(0xd6685c)
const CORAL_LAR = hexLin(0xdc8c42)
const CORAL_TURQ = hexLin(0x3e9a92)
const CORAL_ROXO = hexLin(0x7e5488)
const PEROLA = hexLin(0xece2cc)

/** 1) pedraRachada(): rocha rachada com musgo (~3,2 x 2,5 x 2,8 m); parte-se em 3 blocos com o rugido. */
export function prepararPedraRachada(T, mM) {
  const q0 = criarQuadro(0, 0, 0)
  const bE = new BancoM(), bD = new BancoM(), bC = new BancoM(), bFenda = new BancoM()

  // Bloco esquerdo, direito e superior com faces orgânicas e musgo no topo
  addEsferaOrg(bE, quadroEm(q0, -0.68, 0.95, 0.08), 0.98, 1.05, 1.15, (_u, v) => (v < 0.30 ? MUSGO : PEDRA_A), 9, 6, 0.16, 1.2)
  addEsferaOrg(bD, quadroEm(q0, 0.72, 0.92, -0.06), 0.96, 1.02, 1.12, (_u, v) => (v < 0.30 ? MUSGO : PEDRA_B), 9, 6, 0.16, 3.7)
  addEsferaOrg(bC, quadroEm(q0, 0.02, 1.72, 0.02), 1.05, 0.76, 0.98, (_u, v) => (v < 0.38 ? MUSGO : PEDRA_A), 9, 6, 0.18, 5.4)
  // Fenda brilhante âmbar no miolo indicando que o rugido a parte!
  addTuboCor(bFenda, q0, [[-0.08, 0.18, 0.95], [0.06, 1.18, 1.02], [-0.04, 2.02, 0.78]], [0.08, 0.12, 0.06], 6, () => AMBAR)
  addTuboCor(bFenda, q0, [[0.06, 1.18, 1.02], [0.68, 1.56, 0.82]], [0.08, 0.04], 5, () => AMBAR)

  const geoE = bE.construirGeo(T), geoD = bD.construirGeo(T), geoC = bC.construirGeo(T), geoF = bFenda.construirGeo(T)

  return function criarPedraRachada() {
    const root = new T.Group()
    root.name = 'mont-pedra-rachada'
    const blE = malhaM(T, geoE, mM.pedra, 'pedra-esq')
    const blD = malhaM(T, geoD, mM.pedra, 'pedra-dir')
    const blC = malhaM(T, geoC, mM.pedra, 'pedra-cima')
    const fenda = malhaM(T, geoF, mM.brilhoQuente, 'pedra-fenda')
    root.add(blE, blD, blC, fenda)

    let q = 0
    root.userData.atualizar = (dt = 0, _t = 0, estado = undefined) => {
      const d = Number.isFinite(dt) && dt > 0 ? dt : 0
      const alvo = typeof estado === 'number'
        ? lim(estado)
        : lim(Number(estado?.quebrada ?? estado?.aberta ?? estado?.racha ?? 0))
      q += (alvo - q) * (d > 0 ? Math.min(1, d * 5.5) : 1)
      blE.position.set(-q * 1.45, -q * 0.25, q * 0.35)
      blE.rotation.z = q * 0.55
      blD.position.set(q * 1.45, -q * 0.25, -q * 0.35)
      blD.rotation.z = -q * 0.55
      blC.position.set(q * 0.25, -q * 1.25, -q * 0.85)
      blC.rotation.x = -q * 0.9
      fenda.visible = q < 0.45
    }
    return root
  }
}

/** 2) tronco(): tronco caído pesado (~4,2 x 1,35 x 1,45 m) que rola quando empurrado pela força. */
export function prepararTronco(T, mM) {
  const q0 = criarQuadro(0, 0, 0)
  const b = new BancoM()

  // Tronco grosso ao longo de X, centrado em y = 0,66 m (toca y = 0!)
  addTuboCor(b, q0, [[-2.05, 0, 0.04], [-0.7, 0.04, -0.03], [0.7, -0.02, 0.02], [2.05, 0.02, -0.04]],
    [0.64, 0.60, 0.58, 0.52], 12, (t, u) => (u > 0.15 && u < 0.35 ? MUSGO : mistCor(MAD_B, MAD_A, sin(t * PI) * 0.5 + 0.3)), { rug: 0.10, seed: 2.2 })
  // Toco de galho curto + almofadas de musgo
  addTuboCor(b, q0, [[-0.55, 0.48, 0.18], [-0.88, 0.78, 0.36]], [0.18, 0.10], 7, () => MAD_B)
  addEsferaOrg(b, quadroEm(q0, 0.65, 0.56, 0.06), 0.52, 0.16, 0.36, () => MUSGO, 8, 5, 0.18, 4.1)

  const geo = b.construirGeo(T)

  return function criarTronco() {
    const root = new T.Group()
    root.name = 'mont-tronco'
    const piv = new T.Group()
    piv.position.set(0, 0.62, 0)
    piv.add(malhaM(T, geo, mM.fosco, 'tronco-malha'))
    root.add(piv)

    root.userData.atualizar = (_dt = 0, _t = 0, estado = undefined) => {
      const ang = typeof estado === 'number' ? estado : Number(estado?.rola ?? estado?.empurrado ?? 0)
      if (Number.isFinite(ang)) piv.rotation.x = ang * 1.4
    }
    return root
  }
}

/** 3) portao(): portão monumental de pedra e madeira (~5,2 x 4,4 x 1,5 m) com duas folhas articuladas. */
export function prepararPortao(T, mM) {
  const q0 = criarQuadro(0, 0, 0)
  const bArco = new BancoM()
  const bFolha = new BancoM()

  // Dois pilares de pedra + verga esculpida (vão livre 3,4 m x 3,4 m)
  for (const sx of [-2.15, 2.15]) {
    addTabuaIrreg(bArco, quadroEm(q0, sx, 0.22, 0), 1.15, 0.44, 1.45, () => PEDRA_B, { segX: 2, rug: 0.020, seed: 1.3 + sx })
    addTabuaIrreg(bArco, quadroEm(q0, sx, 2.05, 0), 0.92, 3.25, 1.18, () => PEDRA_A, { segX: 3, rug: 0.024, seed: 3.1 + sx })
  }
  addTabuaIrreg(bArco, quadroEm(q0, 0, 3.96, 0), 5.2, 0.78, 1.38, () => PEDRA_A, { segX: 4, arqueia: 0.14, rug: 0.025, seed: 5.8 })
  addTabuaIrreg(bArco, quadroEm(q0, 0, 4.34, 0), 3.6, 0.22, 1.05, () => OURO, { segX: 3, rug: 0.012, seed: 7.2 })

  // Uma folha de porta em madeira irregular com faixas de bronze (pivô em x = 0, largura 1,68 m -> +x)
  for (let i = 0; i < 4; i++) {
    addTabuaIrreg(bFolha, quadroEm(q0, 0.22 + i * 0.41, 1.72, 0, 0, 0, PI * 0.5),
      3.40, 0.37, 0.20, () => (i % 2 ? MAD_A : MAD_B), { segX: 3, rug: 0.012, seed: i + 2 })
  }
  for (const hy of [0.75, 2.65]) {
    for (const sz of [-0.11, 0.11]) {
      addTabuaIrreg(bFolha, quadroEm(q0, 0.84, hy, sz), 1.62, 0.18, 0.05, () => BRONZE, { segX: 3, rug: 0.006 })
    }
  }

  const geoArco = bArco.construirGeo(T)
  const geoFolha = bFolha.construirGeo(T)

  return function criarPortao() {
    const root = new T.Group()
    root.name = 'mont-portao'
    root.add(malhaM(T, geoArco, mM.pedra, 'portao-arco'))

    const pE = new T.Group()
    pE.position.set(-1.68, 0, 0)
    pE.add(malhaM(T, geoFolha, mM.fosco, 'portao-folha-e'))

    const pD = new T.Group()
    pD.position.set(1.68, 0, 0)
    const mD = malhaM(T, geoFolha, mM.fosco, 'portao-folha-d')
    mD.rotation.y = PI
    pD.add(mD)

    root.add(pE, pD)

    let ab = 0
    root.userData.atualizar = (dt = 0, _t = 0, estado = undefined) => {
      const d = Number.isFinite(dt) && dt > 0 ? dt : 0
      const alvo = typeof estado === 'number' ? lim(estado) : lim(Number(estado?.aberto ?? estado?.aberta ?? 0))
      ab += (alvo - ab) * (d > 0 ? Math.min(1, d * 4.5) : 1)
      pE.rotation.y = -ab * 1.38
      pD.rotation.y = ab * 1.38
    }
    return root
  }
}

/** 4) portaCoral(): arco marinho de corais (~5,4 x 4,6 x 1,6 m) com valvas de concha que abrem ao canto. */
export function prepararPortaCoral(T, mM) {
  const q0 = criarQuadro(0, 0, 0)
  const bArco = new BancoM()
  const bValva = new BancoM()
  const bPerola = new BancoM()

  // Arco vivo de coral trançado (base y = 0, topo 4,55 m)
  const ptsArco = []
  const raiosArco = []
  for (let i = 0; i <= 14; i++) {
    const u = i / 14
    const a = PI - u * PI
    ptsArco.push([cos(a) * 2.45, max(0, sin(a) * 4.25), sin(u * PI * 2) * 0.14])
    raiosArco.push(0.56 - sin(u * PI) * 0.14)
  }
  addTuboCor(bArco, q0, ptsArco, raiosArco, 10, (t) => mistCor(CORAL_TURQ, CORAL_ROSA, sin(t * PI)), { rug: 0.16, seed: 3.3 })
  // Ramos de coral decorativos nos ombros do arco
  for (const sx of [-1, 1]) {
    addTuboCor(bArco, q0, [[sx * 2.35, 2.2, 0.1], [sx * 2.75, 3.2, 0.25]], [0.24, 0.10], 7, () => CORAL_LAR)
    addEsferaOrg(bArco, quadroEm(q0, sx * 2.30, 0.45, 0.22), 0.58, 0.48, 0.56, () => CORAL_ROXO, 8, 5, 0.18, sx + 4)
  }

  // Valva de concha curva (pivô no canto, largura 1,95 m)
  addGradeCor(bValva, q0, 8, 6, (u, v) => {
    const x = u * 1.92
    const y = 0.18 + v * 3.35 * sin((1 - u * 0.35) * PI * 0.55)
    const z = sin(u * PI) * 0.32 + sin(v * PI * 5) * 0.045
    return [x, y, z]
  }, (u, v) => mistCor(PEROLA, CORAL_TURQ, u * 0.35 + v * 0.25), { dupla: true })

  // Pérolas luminosas no topo do arco que brilham com o canto
  for (const [px, py] of [[-0.75, 4.05], [0, 4.35], [0.75, 4.05]]) {
    addEsferaOrg(bPerola, quadroEm(q0, px, py, 0.36), 0.18, 0.18, 0.18, () => PEROLA, 8, 5, 0.03)
  }

  const geoArco = bArco.construirGeo(T)
  const geoValva = bValva.construirGeo(T)
  const geoPerola = bPerola.construirGeo(T)

  return function criarPortaCoral() {
    const root = new T.Group()
    root.name = 'mont-porta-coral'
    root.add(malhaM(T, geoArco, mM.fosco, 'porta-coral-arco'))

    const vE = new T.Group()
    vE.position.set(-1.92, 0, 0)
    vE.add(malhaM(T, geoValva, mM.pano, 'porta-coral-valva-e'))

    const vD = new T.Group()
    vD.position.set(1.92, 0, 0)
    const mVD = malhaM(T, geoValva, mM.pano, 'porta-coral-valva-d')
    mVD.rotation.y = PI
    vD.add(mVD)

    const perolas = malhaM(T, geoPerola, mM.cristal, 'porta-coral-perolas')
    root.add(vE, vD, perolas)

    let ab = 0
    root.userData.atualizar = (dt = 0, t = 0, estado = undefined) => {
      const tt = Number.isFinite(t) ? t : 0
      const d = Number.isFinite(dt) && dt > 0 ? dt : 0
      const alvo = typeof estado === 'number' ? lim(estado) : lim(Number(estado?.aberta ?? estado?.aberto ?? 0))
      ab += (alvo - ab) * (d > 0 ? Math.min(1, d * 3.8) : 1)
      vE.rotation.y = -ab * 1.32
      vD.rotation.y = ab * 1.32
      const s = 1 + ab * 0.22 + sin(tt * 2.8) * 0.05 * ab
      perolas.scale.set(s, s, s)
    }
    return root
  }
}

/** 5) coral(tipo): 3 formações marinhas bem distintas (0 ramificado, 1 prato/leque, 2 tubos). */
export function prepararCoral(T, mM) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = [null, null, null]

  function montar(idx) {
    if (cache[idx]) return cache[idx]
    const b = new BancoM()
    if (idx === 0) {
      // Coral ramificado (~2,0 x 1,9 x 1,9 m)
      addEsferaOrg(b, quadroEm(q0, 0, 0.26, 0), 0.65, 0.32, 0.62, () => CORAL_ROXO, 8, 5, 0.16, 1.1)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2 + 0.2
        const ca = cos(a), sa = sin(a)
        const h = 1.35 + (i % 3) * 0.26
        addTuboCor(b, q0, [
          [ca * 0.22, 0.24, sa * 0.22],
          [ca * 0.62, h * 0.55, sa * 0.62],
          [ca * 0.92, h, sa * 0.92],
        ], [0.16, 0.12, 0.075], 7, (t) => mistCor(CORAL_ROSA, CORAL_LAR, t), { rug: 0.12, seed: i + 2 })
        addTuboCor(b, q0, [
          [ca * 0.62, h * 0.55, sa * 0.62],
          [ca * 0.52 - sa * 0.35, h * 0.92, sa * 0.52 + ca * 0.35],
        ], [0.10, 0.055], 6, () => CORAL_LAR)
      }
    } else if (idx === 1) {
      // Coral em pratos/leques em camadas (~2,4 x 1,5 x 2,2 m)
      addTuboCor(b, q0, [[0, 0, 0], [0.08, 0.95, -0.05]], [0.32, 0.22], 8, () => CORAL_ROXO)
      const pratos = [
        { x: -0.45, y: 0.52, z: 0.32, r: 0.78, cor: CORAL_TURQ },
        { x: 0.52, y: 0.88, z: -0.22, r: 0.86, cor: CORAL_ROSA },
        { x: -0.06, y: 1.32, z: 0.04, r: 0.72, cor: CORAL_LAR },
      ]
      for (let k = 0; k < pratos.length; k++) {
        const p = pratos[k]
        addEsferaOrg(b, quadroEm(q0, p.x, p.y, p.z), p.r, 0.16, p.r * 0.92, (u) => mistCor(p.cor, PEROLA, sin(u * PI * 6) * 0.15 + 0.15), 11, 5, 0.18, k + 3)
      }
    } else {
      // Coral de tubos/anêmona (~1,8 x 2,1 x 1,8 m)
      addEsferaOrg(b, quadroEm(q0, 0, 0.24, 0), 0.76, 0.28, 0.76, () => PEDRA_B, 8, 5, 0.16, 4.1)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * PI * 2
        const rDist = i === 0 ? 0.05 : 0.42 + (i % 2) * 0.18
        const h = i === 0 ? 2.05 : 1.15 + (i % 3) * 0.34
        addTuboCor(b, q0, [
          [cos(a) * rDist, 0.18, sin(a) * rDist],
          [cos(a) * (rDist + 0.10), h * 0.55, sin(a) * (rDist + 0.10)],
          [cos(a) * (rDist + 0.18), h, sin(a) * (rDist + 0.18)],
        ], [0.16, 0.14, 0.18], 8, (t) => mistCor(CORAL_TURQ, CORAL_ROXO, 1 - t), { rug: 0.08, seed: i + 6 })
      }
    }
    cache[idx] = b.construirGeo(T)
    return cache[idx]
  }

  return function criarCoral(tipo = 0) {
    const idx = ((Math.round(Number(tipo) || 0) % 3) + 3) % 3
    const root = new T.Group()
    root.name = `mont-coral-${idx}`
    root.add(malhaM(T, montar(idx), mM.fosco, 'coral-malha'))
    return root
  }
}

/** 6) argola(): argola alada dourada de voo (~4,4 x 4,4 x 0,8 m, base tocando y = 0). */
export function prepararArgola(T, mM) {
  const q0 = criarQuadro(0, 0, 0)
  const bAro = new BancoM()
  const bLuz = new BancoM()

  // Aro externo em bronze dourado (raio 2,10 m -> diâmetro 4,4 m, centrado em y = 2,20 m)
  const ptsExt = []
  const ptsInt = []
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * PI * 2
    ptsExt.push([cos(a) * 2.08, sin(a) * 2.08, 0])
    ptsInt.push([cos(a) * 1.86, sin(a) * 1.86, 0])
  }
  addTuboCor(bAro, q0, ptsExt, 0.14, 8, (t) => mistCor(BRONZE, OURO, sin(t * PI * 4) * 0.5 + 0.5), { fecharIni: false, fecharFim: false })
  addTuboCor(bLuz, q0, ptsInt, 0.065, 6, () => OURO, { fecharIni: false, fecharFim: false })

  // 4 penas/adornos esculpidos ao redor da argola
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2 + PI * 0.25
    addTabuaIrreg(bAro, quadroEm(q0, cos(a) * 2.24, sin(a) * 2.24, 0, 0, 0, a), 0.42, 0.18, 0.12, () => OURO, { segX: 2, rug: 0.01 })
  }

  const geoAro = bAro.construirGeo(T)
  const geoLuz = bLuz.construirGeo(T)

  return function criarArgola() {
    const root = new T.Group()
    root.name = 'mont-argola'
    const piv = new T.Group()
    piv.position.set(0, 2.20, 0)
    piv.add(malhaM(T, geoAro, mM.bronze, 'argola-aro'))
    const luz = malhaM(T, geoLuz, mM.brilhoQuente, 'argola-luz')
    piv.add(luz)
    root.add(piv)

    let passou = 0
    root.userData.atualizar = (dt = 0, t = 0, estado = undefined) => {
      const tt = Number.isFinite(t) ? t : 0
      const d = Number.isFinite(dt) && dt > 0 ? dt : 0
      const alvo = typeof estado === 'number' ? lim(estado) : lim(Number(estado?.passou ?? estado?.ativa ?? 0))
      passou += (alvo - passou) * (d > 0 ? Math.min(1, d * 5) : 1)
      piv.rotation.z = tt * (0.35 + passou * 0.9)
      const s = 1 + sin(tt * 2.2) * 0.03 + passou * 0.14
      luz.scale.set(s, s, 1)
    }
    return root
  }
}

/** 7) placa(icone): placa de madeira pintada (~0,9 x 1,65 x 0,25 m) com emblema em relevo. */
export function prepararPlaca(T, mM) {
  const q0 = criarQuadro(0, 0, 0)
  const bBase = new BancoM()
  // Poste tortinho + tábua de madeira irregular virada para +z
  addTuboCor(bBase, q0, [[0, 0, 0], [0.03, 0.85, -0.02], [-0.02, 1.62, 0]], [0.085, 0.072, 0.062], 7, () => MAD_B, { rug: 0.09, seed: 2.1 })
  addTabuaIrreg(bBase, quadroEm(q0, 0, 1.24, 0.07, 0, 0, 0.03), 0.88, 0.56, 0.08, () => MAD_A, { segX: 3, arqueia: 0.012, rug: 0.012, seed: 4.4 })
  addTabuaIrreg(bBase, quadroEm(q0, 0, 1.24, 0.11, 0, 0, 0.03), 0.74, 0.44, 0.03, () => CREME, { segX: 3, rug: 0.006, seed: 5.1 })
  const geoBase = bBase.construirGeo(T)

  const cacheEmb = new Map()
  function montarEmblema(icone) {
    const chave = String(icone || 'pata').toLowerCase()
    if (cacheEmb.has(chave)) return cacheEmb.get(chave)
    const b = new BancoM()
    const cor = chave === 'fogo' || chave === 'carne' || chave === 'rugido' ? VERMELHO
      : (chave === 'peixe' || chave === 'mergulho' || chave === 'canto' || chave === 'voo' ? AZUL
        : (chave === 'folha' || chave === 'alto' ? MUSGO : OURO))

    // Emblema geométrico em relevo na face (+z = 0,14 m)
    if (chave === 'voo' || chave === 'arco') {
      for (const sx of [-1, 1]) {
        addTabuaIrreg(b, quadroEm(q0, sx * 0.14, 1.26, 0.14, 0, 0, -sx * 0.35), 0.26, 0.09, 0.04, () => cor, { segX: 2, rug: 0.004 })
      }
    } else if (chave === 'peixe' || chave === 'mergulho' || chave === 'canto') {
      addEsferaOrg(b, quadroEm(q0, -0.04, 1.24, 0.14), 0.18, 0.10, 0.04, () => cor, 8, 5, 0.04)
      addTabuaIrreg(b, quadroEm(q0, 0.18, 1.24, 0.14), 0.10, 0.16, 0.03, () => cor, { segX: 1, rug: 0.004 })
    } else if (chave === 'cristal' || chave === 'fogo') {
      addTuboCor(b, quadroEm(q0, 0, 1.08, 0.14), [[0, 0, 0], [0, 0.22, 0], [0, 0.34, 0]], [0.06, 0.11, 0.01], 5, () => cor)
    } else {
      // Pegada / emblema redondo acolhedor
      addEsferaOrg(b, quadroEm(q0, 0, 1.21, 0.14), 0.12, 0.10, 0.035, () => cor, 8, 5, 0.04)
      for (const [dx, dy] of [[-0.12, 1.34], [0, 1.37], [0.12, 1.34]]) {
        addEsferaOrg(b, quadroEm(q0, dx, dy, 0.14), 0.048, 0.052, 0.032, () => cor, 6, 4, 0.03)
      }
    }

    const geo = b.construirGeo(T)
    cacheEmb.set(chave, geo)
    return geo
  }

  return function criarPlaca(icone = 'pata') {
    const root = new T.Group()
    root.name = `mont-placa-${icone || 'pata'}`
    root.add(malhaM(T, geoBase, mM.fosco, 'placa-poste'))
    root.add(malhaM(T, montarEmblema(icone), mM.fosco, 'placa-emblema'))
    return root
  }
}
