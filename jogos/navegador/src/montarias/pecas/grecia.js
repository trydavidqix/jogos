// Ruínas gregas e provas de ar/arco/fogo do Vale das Montarias (O Segredo das Oito Ilhas):
// coluna(partida), templo(), estatua(), pira(), alvo().
// Mármore quente ao sol, madeira irregular e bronze gasto, sem luzes novas nem sombras à mão.
import {
  BancoM, criarQuadro, quadroEm, hexLin, mistCor, lim,
  addTuboCor, addEsferaOrg, addTabuaIrreg, malhaM,
} from './baseM.js'

const { sin, cos, PI } = Math

const MARM_A = hexLin(0xe8dec9)
const MARM_B = hexLin(0xcabca2)
const MARM_C = hexLin(0xa8987e)
const AZUL = hexLin(0x3f6f96)
const VERMELHO = hexLin(0xa8463c)
const OURO = hexLin(0xdca840)
const MAD_A = hexLin(0x7c4e2e)
const MAD_B = hexLin(0x58361f)
const BRONZE = hexLin(0x8e6b3c)
const CREME = hexLin(0xf2e4c4)
const CARVAO = hexLin(0x3a2c24)

/** Helper interno para adicionar uma coluna canelada a qualquer BancoM. */
function addColunaCanelada(b, q, altura, rBase = 0.42, rTopo = 0.36, inteira = true) {
  // Base chanfrada em dois degraus
  addTabuaIrreg(b, quadroEm(q, 0, 0.14, 0), rBase * 2.75, 0.28, rBase * 2.75, () => MARM_B, { segX: 2, rug: 0.018, seed: 1.2 })
  addTuboCor(b, q, [[0, 0.28, 0], [0, 0.44, 0]], [rBase * 1.18, rBase * 1.06], 12, () => MARM_A)

  // Fuste canelado (ondulação sutil de 12 lados)
  const hFuste = inteira ? altura - 0.86 : altura - 0.44
  const pts = []
  const raios = []
  for (let i = 0; i <= 5; i++) {
    const u = i / 5
    pts.push([0, 0.44 + hFuste * u, 0])
    raios.push(rBase + (rTopo - rBase) * u)
  }
  addTuboCor(b, q, pts, raios, 12, (t) => mistCor(MARM_B, MARM_A, t), { rug: 0.055, seed: 3.1 })

  if (inteira) {
    // Equino e ábaco dórico no topo
    addTuboCor(b, q, [[0, altura - 0.44, 0], [0, altura - 0.20, 0]], [rTopo, rTopo * 1.42], 12, () => MARM_A)
    addTabuaIrreg(b, quadroEm(q, 0, altura - 0.10, 0), rTopo * 3.1, 0.20, rTopo * 3.1, () => MARM_A, { segX: 2, rug: 0.014, seed: 4.5 })
  } else {
    // Quebra irregular inclinada no topo do fuste partido
    addEsferaOrg(b, quadroEm(q, 0.05, altura - 0.06, -0.04), rTopo * 0.96, 0.22, rTopo * 0.92, () => MARM_C, 8, 5, 0.22, 6.4)
  }
}

/** 1) coluna(partida): inteira (~1,2 x 5,2 x 1,2 m) ou partida com tambor caído (~2,4 x 2,8 x 1,4 m). */
export function prepararColuna(T, mM) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = [null, null]

  function montar(partida) {
    const idx = partida ? 1 : 0
    if (cache[idx]) return cache[idx]
    const b = new BancoM()
    if (!partida) {
      addColunaCanelada(b, q0, 5.2, 0.42, 0.36, true)
    } else {
      addColunaCanelada(b, quadroEm(q0, -0.38, 0, 0), 2.8, 0.42, 0.38, false)
      // Tambor quebrado tombado ao lado no chão (assente em y = 0)
      addTuboCor(b, quadroEm(q0, 0.68, 0.37, 0.18, 0.42, 0, PI * 0.5),
        [[0, -0.68, 0], [0, 0.68, 0]], [0.37, 0.35], 12, (t) => mistCor(MARM_C, MARM_A, t), { rug: 0.06, seed: 8.2 })
    }
    cache[idx] = b.construirGeo(T)
    return cache[idx]
  }

  return function criarColuna(partida = false) {
    const root = new T.Group()
    root.name = partida ? 'mont-coluna-partida' : 'mont-coluna'
    root.add(malhaM(T, montar(Boolean(partida)), mM.pedra, 'coluna-malha'))
    return root
  }
}

/** 2) templo(): pequeno templo grego aberto no planalto (~8,4 x 6,4 x 6,2 m, < 4 mil tris). */
export function prepararTemplo(T, mM) {
  const q0 = criarQuadro(0, 0, 0)
  const b = new BancoM()

  // Estilóbato em 2 degraus largos irregulares (base em y = 0, topo em y = 0,68)
  addTabuaIrreg(b, quadroEm(q0, 0, 0.18, 0), 8.4, 0.36, 6.2, () => MARM_C, { segX: 4, rug: 0.025, seed: 1.4 })
  addTabuaIrreg(b, quadroEm(q0, 0, 0.52, 0), 7.6, 0.32, 5.4, () => MARM_B, { segX: 4, rug: 0.020, seed: 2.7 })

  // 6 colunas caneladas (3 em cada lateral, centro totalmente aberto!)
  for (const sx of [-3.15, 0, 3.15]) {
    for (const sz of [-2.05, 2.05]) {
      addColunaCanelada(b, quadroEm(q0, sx, 0.68, sz), 4.15, 0.34, 0.29, true)
    }
  }

  // Arquitrave + friso em azul gasto
  for (const sz of [-2.05, 2.05]) {
    addTabuaIrreg(b, quadroEm(q0, 0, 5.04, sz), 7.4, 0.42, 0.72, () => MARM_A, { segX: 4, rug: 0.018, seed: 3.1 + sz })
    addTabuaIrreg(b, quadroEm(q0, 0, 5.26, sz), 7.2, 0.14, 0.78, () => AZUL, { segX: 4, rug: 0.010, seed: 4.2 })
  }
  for (const sx of [-3.15, 3.15]) {
    addTabuaIrreg(b, quadroEm(q0, sx, 5.04, 0, PI * 0.5), 4.8, 0.42, 0.72, () => MARM_A, { segX: 3, rug: 0.018, seed: 5.5 + sx })
  }

  // Frontão triangular baixo em duas águas suaves (topo em ~6,4 m)
  addTabuaIrreg(b, quadroEm(q0, 0, 5.76, -1.32, 0, 0.36, 0), 7.9, 0.24, 3.05, () => MARM_A, { segX: 4, rug: 0.020, seed: 7.1 })
  addTabuaIrreg(b, quadroEm(q0, 0, 5.76, 1.32, 0, -0.36, 0), 7.9, 0.24, 3.05, () => MARM_A, { segX: 4, rug: 0.020, seed: 7.9 })
  addTuboCor(b, q0, [[-4.0, 6.26, 0], [4.0, 6.26, 0]], 0.14, 7, () => OURO)

  const geo = b.construirGeo(T)

  return function criarTemplo() {
    const root = new T.Group()
    root.name = 'mont-templo'
    root.add(malhaM(T, geo, mM.pedra, 'templo-malha'))
    return root
  }
}

/** 3) estatua(): estátua de mármore de cavalo alado em pedestal (~1,6 x 3,8 x 2,0 m). */
export function prepararEstatua(T, mM) {
  const q0 = criarQuadro(0, 0, 0)
  const b = new BancoM()

  // Pedestal esculpido em 3 camadas (altura 1,35 m)
  addTabuaIrreg(b, quadroEm(q0, 0, 0.18, 0), 1.60, 0.36, 2.00, () => MARM_C, { segX: 2, rug: 0.018, seed: 1.2 })
  addTabuaIrreg(b, quadroEm(q0, 0, 0.76, 0), 1.22, 0.82, 1.56, () => MARM_B, { segX: 2, rug: 0.016, seed: 2.3 })
  addTabuaIrreg(b, quadroEm(q0, 0, 1.26, 0), 1.38, 0.20, 1.72, () => MARM_A, { segX: 2, rug: 0.012, seed: 3.1 })

  // Figura orgânica de cavalo alado empinando de leve (original, y = 1,35..3,80 m)
  addEsferaOrg(b, quadroEm(q0, 0, 2.26, -0.05, 0, -0.22, 0), 0.34, 0.36, 0.64, () => MARM_A, 10, 7, 0.06, 4.1)
  // Pescoço arqueado + cabeça estilizada (+z)
  addTuboCor(b, q0, [[0, 2.48, 0.38], [0, 3.04, 0.56], [0, 3.38, 0.48]], [0.22, 0.17, 0.15], 8, () => MARM_A)
  addTuboCor(b, q0, [[0, 3.38, 0.50], [0, 3.24, 0.86]], [0.15, 0.09], 7, () => MARM_A)
  // 4 patas apoiadas (traseiras firmes no pedestal, dianteiras erguidas com elegância)
  for (const sx of [-0.18, 0.18]) {
    addTuboCor(b, q0, [[sx, 2.08, -0.44], [sx * 1.1, 1.72, -0.52], [sx * 1.1, 1.35, -0.46]], [0.11, 0.085, 0.075], 7, () => MARM_B)
    addTuboCor(b, q0, [[sx, 2.24, 0.34], [sx * 1.1, 2.05, 0.62], [sx * 1.1, 1.78, 0.52]], [0.10, 0.075, 0.065], 7, () => MARM_B)
  }
  // Duas asas curvas esculpidas subindo até 3,8 m + cauda fluida
  for (const sx of [-1, 1]) {
    addTuboCor(b, q0, [
      [sx * 0.28, 2.48, 0.12], [sx * 0.64, 3.12, -0.14], [sx * 0.78, 3.72, -0.52],
    ], [0.16, 0.22, 0.06], 7, (t) => mistCor(MARM_B, MARM_A, t))
  }
  addTuboCor(b, q0, [[0, 2.22, -0.64], [0, 1.88, -0.82], [0, 1.50, -0.76]], [0.11, 0.13, 0.05], 6, () => MARM_B)

  const geo = b.construirGeo(T)

  return function criarEstatua() {
    const root = new T.Group()
    root.name = 'mont-estatua'
    root.add(malhaM(T, geo, mM.pedra, 'estatua-malha'))
    return root
  }
}

/** 4) pira(): pira grega de pedra e bronze (~1,15 x 1,55 x 1,15 m) que acende com fogo. */
export function prepararPira(T, mM) {
  const q0 = criarQuadro(0, 0, 0)
  const bPedra = new BancoM()
  const bBronze = new BancoM()
  const bChama = new BancoM()

  // Base em degrau + coluna curta + bacia de bronze larga
  addTabuaIrreg(bPedra, quadroEm(q0, 0, 0.14, 0), 1.12, 0.28, 1.12, () => MARM_C, { segX: 2, rug: 0.018, seed: 2.1 })
  addTuboCor(bPedra, q0, [[0, 0.28, 0], [0, 1.06, 0]], [0.34, 0.24], 10, (t) => mistCor(MARM_C, MARM_A, t), { rug: 0.06, seed: 3.4 })
  addTuboCor(bBronze, q0, [[0, 1.04, 0], [0, 1.24, 0], [0, 1.46, 0]], [0.22, 0.50, 0.56], 12, (t) => mistCor(BRONZE, OURO, t * 0.5))
  // Lenha/brasas dentro da taça
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI + 0.3
    addTuboCor(bPedra, quadroEm(q0, 0, 1.42, 0, a), [[-0.28, -0.02, 0], [0.28, 0.06, 0]], 0.065, 6, () => CARVAO)
  }

  // 5 línguas de fogo orgânicas pré-agrupadas (sem criar luzes nem objetos em atualizar!)
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI * 2
    const r = i === 0 ? 0 : 0.18
    const h = i === 0 ? 0.85 : 0.58
    addTuboCor(bChama, q0, [
      [cos(a) * r, 0, sin(a) * r],
      [cos(a) * r * 0.6, h * 0.5, sin(a) * r * 0.6],
      [cos(a) * r * 0.2, h, sin(a) * r * 0.2],
    ], [0.15, 0.12, 0.01], 7, (t) => mistCor(VERMELHO, OURO, t))
  }

  const geoPedra = bPedra.construirGeo(T)
  const geoBronze = bBronze.construirGeo(T)
  const geoChama = bChama.construirGeo(T)

  return function criarPira() {
    const root = new T.Group()
    root.name = 'mont-pira'
    root.add(malhaM(T, geoPedra, mM.pedra, 'pira-pedra'))
    root.add(malhaM(T, geoBronze, mM.bronze, 'pira-bacia'))

    const fogo = malhaM(T, geoChama, mM.fogo, 'pira-fogo')
    fogo.position.set(0, 1.42, 0)
    fogo.visible = false
    root.add(fogo)

    let nivel = 0
    root.userData.atualizar = (dt = 0, t = 0, estado = undefined) => {
      const tt = Number.isFinite(t) ? t : 0
      const d = Number.isFinite(dt) && dt > 0 ? dt : 0
      const alvo = typeof estado === 'number'
        ? lim(estado)
        : (estado?.acesa ? lim(Number(estado.acesa)) : (estado?.ativa ? 1 : 0))
      nivel += (alvo - nivel) * (d > 0 ? Math.min(1, d * 6) : 1)
      fogo.visible = nivel > 0.02
      if (fogo.visible) {
        const pul = 0.90 + sin(tt * 7.5) * 0.10
        fogo.scale.set(0.5 + nivel * 0.55, (0.35 + nivel * 0.85) * pul, 0.5 + nivel * 0.55)
        fogo.rotation.y = tt * 1.8
      }
    }
    return root
  }
}

/** 5) alvo(): alvo de arco em tripé irregular (~1,3 x 2,25 x 1,1 m) com anéis pintados. */
export function prepararAlvo(T, mM) {
  const q0 = criarQuadro(0, 0, 0)
  const bTripe = new BancoM()
  const bDisco = new BancoM()
  const bAro = new BancoM()

  // Tripé de 3 varas irregulares (base no chão y = 0, cruzamento em y = 1,95 m)
  addTuboCor(bTripe, q0, [[-0.56, 0, 0.24], [0, 2.02, 0]], [0.06, 0.048], 6, () => MAD_A, { rug: 0.08, seed: 1.1 })
  addTuboCor(bTripe, q0, [[0.56, 0, 0.24], [0, 2.02, 0]], [0.06, 0.048], 6, () => MAD_A, { rug: 0.08, seed: 2.3 })
  addTuboCor(bTripe, q0, [[0, 0, -0.78], [0, 1.98, 0.02]], [0.062, 0.048], 6, () => MAD_B, { rug: 0.08, seed: 3.7 })
  addTabuaIrreg(bTripe, quadroEm(q0, 0, 0.86, 0.14), 1.02, 0.10, 0.09, () => MAD_B, { segX: 3, rug: 0.008 })

  // Disco do alvo centrado em (0, 0, 0) no pivô (y = 1,45 m): 4 anéis concêntricos pintados!
  const aneis = [
    { r: 0.56, esp: 0.14, cor: CREME },
    { r: 0.42, esp: 0.16, cor: AZUL },
    { r: 0.28, esp: 0.18, cor: VERMELHO },
    { r: 0.14, esp: 0.20, cor: OURO },
  ]
  for (const an of aneis) {
    addTuboCor(bDisco, q0, [[0, 0, -an.esp * 0.5], [0, 0, an.esp * 0.5]], an.r, 16, () => an.cor)
  }

  // Aro dourado comemorativo ao redor do disco (aparece ao acertar!)
  const ptsAro = []
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * PI * 2
    ptsAro.push([cos(a) * 0.64, sin(a) * 0.64, 0.04])
  }
  addTuboCor(bAro, q0, ptsAro, 0.042, 6, () => OURO, { fecharIni: false, fecharFim: false })

  const geoTripe = bTripe.construirGeo(T)
  const geoDisco = bDisco.construirGeo(T)
  const geoAro = bAro.construirGeo(T)

  return function criarAlvo() {
    const root = new T.Group()
    root.name = 'mont-alvo'
    root.add(malhaM(T, geoTripe, mM.fosco, 'alvo-tripe'))

    const disco = malhaM(T, geoDisco, mM.fosco, 'alvo-disco')
    disco.position.set(0, 1.45, 0.10)
    const aro = malhaM(T, geoAro, mM.brilhoQuente, 'alvo-aro')
    aro.position.set(0, 1.45, 0.10)
    aro.visible = false
    root.add(disco, aro)

    let hit = 0
    root.userData.atualizar = (dt = 0, t = 0, estado = undefined) => {
      const tt = Number.isFinite(t) ? t : 0
      const d = Number.isFinite(dt) && dt > 0 ? dt : 0
      const alvoEst = typeof estado === 'number'
        ? lim(estado)
        : (estado?.acertado ? lim(Number(estado.acertado)) : (estado?.ativa ? 1 : 0))
      hit += (alvoEst - hit) * (d > 0 ? Math.min(1, d * 8) : 1)
      disco.rotation.x = -hit * 0.25 + sin(tt * 8) * 0.06 * hit * (1 - hit * 0.6)
      aro.visible = hit > 0.05
      if (aro.visible) {
        const s = 0.85 + hit * 0.20 + sin(tt * 3.5) * 0.04
        aro.scale.set(s, s, 1)
      }
    }
    return root
  }
}
