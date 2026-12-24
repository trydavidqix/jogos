// Peças de enigma e cenário modular da Fase 11 (Deserto dos Ecos — O Segredo das Oito Ilhas):
// - espelho(): espelho solar em pedestal de 45°, mostra de onde vem e para onde vai a luz. estado { angulo, luz 0..1, origem }.
// - relogioSol(): relógio de sol de arenito e latão em passos de 45°, mostra a origem da luz e o ponteiro. estado { angulo, luz 0..1, certo 0..1 }.
// - duna(tipo 0..2): dunas modulares com colisão simples e alturaEm(x, z).
// - ruina(tipo 0..2): ruínas de arenito modulares com colisão simples.
// - ponte(tipo 0..1): pontes de cânion (pedra e corda) com colisão, largura, entrada e saida.
// - cacto(tipo 0..2): três cactos de deserto com flores e colisão cilíndrica simples.
import {
  BancoCor, criarQuadro, quadroEm, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  lim, malhaPeca,
} from './base11.js'

const { sin, cos, max, PI } = Math

const COR_AREIA_A = hexLin(0xdcb472)
const COR_AREIA_B = hexLin(0xb88c4e)
const COR_AREN_A = hexLin(0xc89a64)
const COR_AREN_B = hexLin(0x986e44)
const COR_LATAO_D = hexLin(0xd4a442)
const COR_OURO_D = hexLin(0xf4cf64)
const COR_MAD_D = hexLin(0x7c5634)
const COR_CORDA_D = hexLin(0xc4a674)
const COR_CACTO_A = hexLin(0x4b7e42)
const COR_CACTO_B = hexLin(0x365e30)
const COR_FLOR_C = hexLin(0xe67248)

const PASSO45 = PI * 0.25

/** 1) Espelho solar do deserto (passos de 45°), mostrando claramente de onde vem e para onde vai a luz. */
export function prepararEspelho(T, m11) {
  const q0 = criarQuadro(0, 0, 0)

  // Pedestal de arenito com 8 entalhes de 45° em latão (base em y = 0)
  const bBase = new BancoCor()
  addTuboArcoCor(bBase, q0, [[0, 0, 0], [0, 0.34, 0], [0, 0.68, 0]], [0.92, 0.80, 0.64], 8, () => COR_AREN_A)
  for (let i = 0; i < 8; i++) {
    const a = i * PASSO45
    addEsferaArcoCor(bBase, quadroEm(q0, sin(a) * 0.76, 0.40, cos(a) * 0.76), 0.07, 0.06, 0.07, () => COR_LATAO_D, 6, 4)
  }
  const geoBase = bBase.construirGeo(T)

  // Moldura giratória de latão + suporte de forquilha segurando o disco refletor em y = 1,45 m
  const bMold = new BancoCor()
  addTuboArcoCor(bMold, q0, [[0, 0.68, 0], [0, 0.92, 0]], [0.58, 0.24], 10, () => COR_LATAO_D)
  for (const sx of [-1, 1]) {
    addTuboArcoCor(bMold, q0, [[sx * 0.14, 0.88, 0], [sx * 0.68, 1.14, 0], [sx * 0.68, 1.50, 0]], 0.065, 6, () => COR_LATAO_D)
  }
  const ptsAro = []
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * PI * 2
    ptsAro.push([sin(a) * 0.64, 1.48 + cos(a) * 0.64, 0])
  }
  addTuboArcoCor(bMold, q0, ptsAro, 0.075, 7, () => COR_LATAO_D, { fecharIni: false, fecharFim: false })
  const geoMold = bMold.construirGeo(T)

  // Disco espelhado central
  const bDisco = new BancoCor()
  addTuboArcoCor(bDisco, quadroEm(q0, 0, 1.48, 0, 0, PI * 0.5, 0), [[0, -0.04, 0], [0, 0.04, 0]], 0.58, 16, () => COR_OURO_D)
  const geoDisco = bDisco.construirGeo(T)

  // Indicador visual do feixe de entrada (mostra de onde vem a luz!) e feixe de saída refletido
  const bFeixe = new BancoCor()
  addTuboArcoCor(bFeixe, q0, [[0, 1.48, 0.05], [0, 1.48, 1.85]], [0.06, 0.09], 7, () => COR_OURO_D)
  const geoFeixe = bFeixe.construirGeo(T)

  return function criarEspelho() {
    const grupo = new T.Group()
    grupo.name = 'peca-espelho-deserto'

    grupo.add(malhaPeca(T, geoBase, m11.arenito, 'esp-base'))

    const pivo = new T.Group()
    pivo.add(malhaPeca(T, geoMold, m11.latao, 'esp-moldura'))
    const matDisco = m11.espelhoDisco.clone()
    pivo.add(malhaPeca(T, geoDisco, matDisco, 'esp-disco'))

    const matFeixe = m11.luzSol.clone()
    const feixeSaida = malhaPeca(T, geoFeixe, matFeixe, 'esp-feixe-saida', false)
    pivo.add(feixeSaida)

    const saida = new T.Object3D()
    saida.name = 'esp-saida'
    saida.position.set(0, 1.48, 1.85)
    pivo.add(saida)
    grupo.add(pivo)

    // Braço de origem da luz (gira por estado.origem para mostrar de onde o sol chega!)
    const origemGrp = new T.Group()
    const feixeEntrada = malhaPeca(T, geoFeixe, matFeixe, 'esp-feixe-entrada', false)
    origemGrp.add(feixeEntrada)
    const entrada = new T.Object3D()
    entrada.name = 'esp-entrada'
    entrada.position.set(0, 1.48, 1.85)
    origemGrp.add(entrada)
    grupo.add(origemGrp)

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const ang = Number.isFinite(estado?.angulo) ? estado.angulo : 0
      const luz = lim(Number.isFinite(estado?.luz) ? estado.luz : 0)
      const orig = Number.isFinite(estado?.origem) ? estado.origem : PI

      pivo.rotation.y = ang
      origemGrp.rotation.y = orig
      const pulso = sin(tt * 1.8) * 0.05
      matDisco.emissiveIntensity = (0.12 + luz * (0.55 + pulso)) * m11.brilho
      feixeSaida.visible = luz > 0.03
      feixeEntrada.visible = luz > 0.03
      if (luz > 0.03) {
        matFeixe.opacity = 0.25 + luz * 0.55
        matFeixe.emissiveIntensity = (0.35 + luz * 0.65) * m11.brilho
      }
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar, passo: PASSO45, entrada, saida, origemLuz: entrada }
  }
}

/** 2) Relógio de sol em passos de 45° que mostra de onde vem a luz e o alinhamento. */
export function prepararRelogioSol(T, m11) {
  const q0 = criarQuadro(0, 0, 0)

  // Mostrador circular de arenito escalonado com 8 marcas de 45° em latão (base em y = 0!)
  const bPedra = new BancoCor()
  addTuboArcoCor(bPedra, q0, [[0, 0, 0], [0, 0.28, 0], [0, 0.46, 0]], [1.55, 1.42, 1.28], 16, () => COR_AREN_A)
  const geoPedra = bPedra.construirGeo(T)

  const bMarcas = new BancoCor()
  for (let i = 0; i < 8; i++) {
    const a = i * PASSO45
    const tam = i % 2 === 0 ? 0.11 : 0.075
    addCaixaBoleada(bMarcas, quadroEm(q0, sin(a) * 1.08, 0.49, cos(a) * 1.08, a), tam, 0.06, 0.24, 0.015, COR_LATAO_D)
  }
  const geoMarcas = bMarcas.construirGeo(T)

  // Gnômon triangular de latão giratório + marcador solar elevado mostrando de onde vem a luz!
  const bGnomon = new BancoCor()
  addTuboArcoCor(bGnomon, q0, [[0, 0.46, -0.52], [0, 1.56, 0.36], [0, 0.46, 0.52], [0, 0.46, -0.52]], 0.065, 6, () => COR_LATAO_D)
  addCaixaBoleada(bGnomon, quadroEm(q0, 0, 0.50, 0.52), 0.14, 0.06, 0.96, 0.02, COR_OURO_D)
  const geoGnomon = bGnomon.construirGeo(T)

  // Arco dourado indicando a direção de onde vem a luz solar
  const bSol = new BancoCor()
  addEsferaArcoCor(bSol, quadroEm(q0, 0, 1.75, -0.88), 0.22, 0.22, 0.22, () => COR_OURO_D, 10, 6)
  addTuboArcoCor(bSol, q0, [[0, 1.75, -0.88], [0, 0.52, 0.85]], [0.05, 0.08], 6, () => COR_OURO_D)
  const geoSol = bSol.construirGeo(T)

  return function criarRelogioSol() {
    const grupo = new T.Group()
    grupo.name = 'peca-relogio-sol'

    grupo.add(malhaPeca(T, geoPedra, m11.arenito, 'rel-base'))
    grupo.add(malhaPeca(T, geoMarcas, m11.latao, 'rel-marcas'))

    const pivo = new T.Group()
    pivo.add(malhaPeca(T, geoGnomon, m11.latao, 'rel-gnomon'))

    const matSol = m11.luzSol.clone()
    const solFeixe = malhaPeca(T, geoSol, matSol, 'rel-feixe', false)
    pivo.add(solFeixe)

    const origemLuz = new T.Object3D()
    origemLuz.name = 'rel-origem-luz'
    origemLuz.position.set(0, 1.75, -0.88)
    const ponteiro = new T.Object3D()
    ponteiro.name = 'rel-ponteiro'
    ponteiro.position.set(0, 0.52, 0.95)
    pivo.add(origemLuz, ponteiro)
    grupo.add(pivo)

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const ang = Number.isFinite(estado?.angulo) ? estado.angulo : 0
      const luz = lim(Number.isFinite(estado?.luz) ? estado.luz : 0.6)
      const certo = lim(Number.isFinite(estado?.certo) ? estado.certo : 0)

      pivo.rotation.y = ang
      solFeixe.visible = luz > 0.03
      if (solFeixe.visible) {
        matSol.opacity = 0.26 + luz * 0.50 + certo * 0.14
        matSol.emissiveIntensity = (0.35 + luz * 0.45 + certo * 0.30 + sin(tt * 1.8) * 0.05) * m11.brilho
      }
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar, passo: PASSO45, origemLuz, ponteiro }
  }
}

/** 3) Dunas de areia modulares (tipo 0..2), com colisão simples e alturaEm(x, z). */
export function prepararDuna(T, m11) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = [null, null, null]
  const SPECS = [
    { lx: 14, lz: 10, alt: 3.2, crista: 0.62 },
    { lx: 18, lz: 12, alt: 4.8, crista: 0.58 },
    { lx: 10, lz: 14, alt: 2.6, crista: 0.50 },
  ]

  function montar(idx) {
    if (cache[idx]) return cache[idx]
    const sp = SPECS[idx]
    const hFn = (u, v) => {
      const bordaX = sin(lim(u, 0, 1) * PI)
      const bordaZ = sin(lim(v, 0, 1) * PI)
      const assim = v < sp.crista ? v / sp.crista : (1 - v) / (1 - sp.crista)
      const cristaCurva = sin(u * PI) * 0.12
      const onda = sin((v + cristaCurva) * PI * 6) * 0.05 * bordaX * bordaZ
      return max(0, sp.alt * Math.pow(bordaX, 1.35) * Math.pow(max(0, assim), 0.9) * bordaZ + onda)
    }

    const b = new BancoCor()
    // dP/du = +x, dP/dv = +z => inverter: false dá normal +y (para CIMA!)
    addSuperficieArco(b, q0, 16, 12, (u, v) => [(u - 0.5) * sp.lx, hFn(u, v), (v - 0.5) * sp.lz],
      (u, v) => mistCor(COR_AREIA_B, COR_AREIA_A, v < sp.crista ? 0.78 : 0.32), { inverter: false })

    cache[idx] = { geo: b.construirGeo(T), sp, hFn }
    return cache[idx]
  }

  return function criarDuna(tipo = 0) {
    const idx = ((Math.round(Number(tipo) || 0) % 3) + 3) % 3
    const g = montar(idx)
    const grupo = new T.Group()
    grupo.name = `peca-duna-${idx}`
    grupo.add(malhaPeca(T, g.geo, m11.areia, 'duna-areia'))

    function alturaEm(x = 0, z = 0) {
      if (!Number.isFinite(x) || !Number.isFinite(z)) return 0
      const u = x / g.sp.lx + 0.5
      const v = z / g.sp.lz + 0.5
      if (u <= 0 || u >= 1 || v <= 0 || v >= 1) return 0
      return g.hFn(u, v)
    }

    function atualizar() {}

    return {
      grupo,
      atualizar,
      alturaEm,
      colisao: { tipo: 'caixa', largura: g.sp.lx, comprimento: g.sp.lz, altura: g.sp.alt },
    }
  }
}

/** 4) Ruínas de arenito modulares (tipo 0..2) com colisão simples exposta. */
export function prepararRuina(T, m11) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = [null, null, null]

  function montar(idx) {
    if (cache[idx]) return cache[idx]
    const b = new BancoCor()
    let colisao = { largura: 5.0, profundidade: 2.2, altura: 4.8, raio: 2.5 }

    if (idx === 0) {
      // Tipo 0 — Arco de colunata do deserto com 2 pilares + verga encostada (base em y = 0!)
      colisao = { largura: 5.2, profundidade: 1.8, altura: 4.6, raio: 2.6 }
      for (const sx of [-2.0, 2.0]) {
        addCaixaBoleada(b, quadroEm(q0, sx, 0.25, 0), 1.25, 0.50, 1.35, 0.06, COR_AREN_B)
        addTuboArcoCor(b, quadroEm(q0, sx, 0.45, 0), [[0, 0, 0], [0, 3.65, 0]], [0.46, 0.38], 10, () => COR_AREN_A)
      }
      addCaixaBoleada(b, quadroEm(q0, 0, 4.30, 0), 5.2, 0.64, 1.20, 0.08, COR_AREN_B)
    } else if (idx === 1) {
      // Tipo 1 — Muro escalonado de santuário com nicho central
      colisao = { largura: 6.0, profundidade: 1.6, altura: 3.4, raio: 3.0 }
      addCaixaBoleada(b, quadroEm(q0, 0, 0.40, 0), 6.0, 0.80, 1.50, 0.08, COR_AREN_B)
      addCaixaBoleada(b, quadroEm(q0, -1.75, 1.95, 0), 2.1, 2.40, 1.15, 0.08, COR_AREN_A)
      addCaixaBoleada(b, quadroEm(q0, 1.85, 1.65, 0), 1.9, 1.80, 1.15, 0.08, COR_AREN_A)
      addCaixaBoleada(b, quadroEm(q0, 0, 1.05, 0), 1.8, 0.60, 1.10, 0.06, COR_AREN_A)
    } else {
      // Tipo 2 — Obelisco antigo partido ao lado do pedestal firme em y = 0
      colisao = { largura: 3.8, profundidade: 3.8, altura: 5.4, raio: 1.9 }
      addCaixaBoleada(b, quadroEm(q0, 0, 0.40, 0), 2.2, 0.80, 2.2, 0.08, COR_AREN_B)
      addTuboArcoCor(b, q0, [[0, 0.78, 0], [0, 4.6, 0], [0, 5.4, 0]], [0.76, 0.48, 0.05], 4, () => COR_AREN_A)
      addCaixaBoleada(b, quadroEm(q0, 1.45, 0.36, 0.75, 0.42), 1.1, 0.72, 1.8, 0.08, COR_AREN_B)
    }

    cache[idx] = { geo: b.construirGeo(T), colisao }
    return cache[idx]
  }

  return function criarRuina(tipo = 0) {
    const idx = ((Math.round(Number(tipo) || 0) % 3) + 3) % 3
    const g = montar(idx)
    const grupo = new T.Group()
    grupo.name = `peca-ruina-${idx}`
    grupo.add(malhaPeca(T, g.geo, m11.arenito, 'ruina-arenito'))

    function atualizar() {}

    return { grupo, atualizar, colisao: { ...g.colisao } }
  }
}

/** 5) Pontes modulares de cânion (0 arco de arenito, 1 madeira e corda; 8 m). */
export function prepararPonte(T, m11) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = [null, null]
  const LARG = 3.2, COMP = 8.0, Y_PISO = 0.24

  function montar(idx) {
    if (cache[idx]) return cache[idx]
    const bA = new BancoCor()
    const bB = new BancoCor()
    const hw = LARG * 0.5

    if (idx === 0) {
      // Tipo 0 — Ponte de arenito com muretas baixas e apoios assentes em y = 0
      addCaixaBoleada(bA, quadroEm(q0, 0, Y_PISO * 0.5, COMP * 0.5), LARG, Y_PISO, COMP, 0.04, COR_AREN_A)
      for (const sx of [-1, 1]) {
        addCaixaBoleada(bA, quadroEm(q0, sx * (hw - 0.16), Y_PISO + 0.26, COMP * 0.5), 0.32, 0.52, COMP, 0.04, COR_AREN_B)
      }
      for (const sz of [0.6, COMP - 0.6]) {
        addCaixaBoleada(bB, quadroEm(q0, 0, Y_PISO * 0.5, sz), LARG + 0.24, Y_PISO, 1.1, 0.04, COR_AREN_B)
      }
    } else {
      // Tipo 1 — Ponte de pranchas de deserto e corda
      for (const sx of [-1, 1]) {
        addCaixaBoleada(bA, quadroEm(q0, sx * (hw - 0.20), 0.08, COMP * 0.5), 0.24, 0.16, COMP, 0.02, COR_MAD_D)
        for (const sz of [0.2, 4.0, 7.8]) {
          addTuboArcoCor(bA, q0, [[sx * hw, 0, sz], [sx * hw, Y_PISO + 0.96, sz]], 0.08, 6, () => COR_MAD_D)
        }
        addTuboArcoCor(bB, q0, [[sx * hw, Y_PISO + 0.88, 0.2], [sx * hw, Y_PISO + 0.72, 4.0], [sx * hw, Y_PISO + 0.88, 7.8]], 0.036, 5, () => COR_CORDA_D)
      }
      for (let k = 0; k < 14; k++) {
        addCaixaBoleada(bA, quadroEm(q0, 0, Y_PISO - 0.06, 0.28 + k * 0.57), LARG, 0.12, 0.50, 0.02,
          k % 2 === 0 ? COR_MAD_D : COR_AREN_B)
      }
    }

    cache[idx] = {
      geoA: bA.construirGeo(T),
      geoB: bB.construirGeo(T),
      matA: idx === 0 ? m11.arenito : m11.madeira,
      matB: idx === 0 ? m11.arenito : m11.pano,
    }
    return cache[idx]
  }

  return function criarPonte(tipo = 0) {
    const idx = ((Math.round(Number(tipo) || 0) % 2) + 2) % 2
    const g = montar(idx)
    const grupo = new T.Group()
    grupo.name = `peca-ponte-deserto-${idx}`
    if (g.geoA) grupo.add(malhaPeca(T, g.geoA, g.matA, 'ponte11-a'))
    if (g.geoB) grupo.add(malhaPeca(T, g.geoB, g.matB, 'ponte11-b'))

    function atualizar() {}

    return {
      grupo,
      atualizar,
      largura: LARG,
      entrada: { x: 0, y: Y_PISO, z: 0, rumo: 0 },
      saida: { x: 0, y: Y_PISO, z: COMP, rumo: 0 },
      colisao: { tipo: 'caixa', largura: LARG, comprimento: COMP, altura: Y_PISO },
    }
  }
}

/** 6) Cactos estriados do deserto com flores (tipo 0..2), com colisão cilíndrica simples. */
export function prepararCacto(T, m11) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = [null, null, null]

  function montar(idx) {
    if (cache[idx]) return cache[idx]
    const b = new BancoCor()
    let colisao = { raio: 0.65, altura: 3.4 }

    if (idx === 0) {
      // Tipo 0 — Saguaro clássico de 2 braços + flor alaranjada no topo
      colisao = { raio: 0.65, altura: 3.5 }
      addTuboArcoCor(b, q0, [[0, 0, 0], [0, 3.45, 0]], [0.38, 0.34], 10, () => COR_CACTO_A, { estrias: 8, ampEstria: 0.10 })
      addTuboArcoCor(b, q0, [[0.24, 1.55, 0], [0.88, 1.62, 0], [0.92, 2.75, 0]], [0.24, 0.22, 0.20], 8, () => COR_CACTO_A, { estrias: 6, ampEstria: 0.08 })
      addTuboArcoCor(b, q0, [[-0.24, 2.05, 0], [-0.82, 2.12, 0], [-0.84, 3.02, 0]], [0.22, 0.20, 0.18], 8, () => COR_CACTO_B, { estrias: 6, ampEstria: 0.08 })
      addEsferaArcoCor(b, quadroEm(q0, 0, 3.52, 0), 0.16, 0.10, 0.16, () => COR_FLOR_C, 7, 5)
    } else if (idx === 1) {
      // Tipo 1 — Cacto candelabro baixo de 3 braços
      colisao = { raio: 0.78, altura: 2.4 }
      addTuboArcoCor(b, q0, [[0, 0, 0], [0, 2.35, 0]], [0.42, 0.36], 10, () => COR_CACTO_B, { estrias: 8, ampEstria: 0.10 })
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * PI * 2 + 0.4
        addTuboArcoCor(b, q0, [
          [sin(a) * 0.28, 1.05 + i * 0.15, cos(a) * 0.28],
          [sin(a) * 0.78, 1.18 + i * 0.15, cos(a) * 0.78],
          [sin(a) * 0.80, 1.98 + i * 0.15, cos(a) * 0.80],
        ], [0.22, 0.20, 0.18], 7, () => COR_CACTO_A)
      }
      addEsferaArcoCor(b, quadroEm(q0, 0, 2.42, 0), 0.18, 0.11, 0.18, () => COR_OURO_D, 7, 5)
    } else {
      // Tipo 2 — Trio de cactos-barril redondos com coroa de flores
      colisao = { raio: 0.92, altura: 1.25 }
      const pts = [[0, 0.56, 0, 0.56], [0.58, 0.36, 0.32, 0.36], [-0.48, 0.32, 0.38, 0.32]]
      for (const [cx, cy, cz, cr] of pts) {
        addEsferaArcoCor(b, quadroEm(q0, cx, cy, cz), cr, cr * 1.05, cr,
          (u) => mistCor(COR_CACTO_B, COR_CACTO_A, sin(u * PI * 16) * 0.35 + 0.65), 12, 8)
        addEsferaArcoCor(b, quadroEm(q0, cx, cy + cr * 1.02, cz), cr * 0.28, cr * 0.16, cr * 0.28, () => COR_FLOR_C, 6, 4)
      }
    }

    cache[idx] = { geo: b.construirGeo(T), colisao }
    return cache[idx]
  }

  return function criarCacto(tipo = 0) {
    const idx = ((Math.round(Number(tipo) || 0) % 3) + 3) % 3
    const g = montar(idx)
    const grupo = new T.Group()
    grupo.name = `peca-cacto-${idx}`
    grupo.add(malhaPeca(T, g.geo, m11.cacto, 'cacto-corpo'))

    function atualizar() {}

    return { grupo, atualizar, colisao: { ...g.colisao } }
  }
}
