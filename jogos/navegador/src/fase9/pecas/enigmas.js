// Peças de enigmas e ambientação da Fase 9 (Cordilheira de Cristal — O Segredo das Oito Ilhas):
// - sino(nota 0..4): cinco sinos de gelo de tamanhos e formas diferentes. estado { toque 0..1 }.
// - braseiro(): braseiro de ferro e pedra. estado { aceso 0..1 }.
// - cristal(forma 0..3): cristal que desvia raio de luz sobre base de passos de 45°. estado { angulo, luz 0..1 }.
//   Expõe entrada, saida, pontosRaio e passo.
// - pegada(tipo 'menino'|'raposa'|'lobo'): marcas distintas na neve. estado { brilho 0..1 }.
import {
  BancoCor, criarQuadro, quadroEm, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  lim, malhaPeca,
} from './base9.js'

const { sin, cos, PI } = Math

const COR_GELO_A = hexLin(0x88c8ec)
const COR_GELO_B = hexLin(0x5292c6)
const COR_GELO_CL = hexLin(0xb8e0f6)
const COR_MAD_S = hexLin(0x6c4c32)
const COR_FERRO_E = hexLin(0x3a3e46)
const COR_LATAO_E = hexLin(0xc89840)
const COR_PEDRA_E = hexLin(0x5c6470)
const COR_CARVAO = hexLin(0x28262a)
const COR_FOGO_A = hexLin(0xe87822)
const COR_FOGO_B = hexLin(0xf2b448)
const COR_NEVE_BORDA = hexLin(0xc8daf0)
const COR_PEGADA_FUNDO = hexLin(0x6e94be)

/** 1) Cinco sinos de gelo de tamanhos e silhuetas distintas (nota 0..4). estado { toque 0..1 }. */
export function prepararSino(T, m9) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = [null, null, null, null, null]

  // Perfis distintos de cada sino (nota 0 grave/grande -> nota 4 agudo/pequeno)
  const SPECS = [
    { hArco: 2.35, wArco: 1.55, rBase: 0.62, alt: 0.88, lados: 16, tipo: 'catedral' },
    { hArco: 2.18, wArco: 1.35, rBase: 0.46, alt: 0.92, lados: 14, tipo: 'flautado' },
    { hArco: 2.02, wArco: 1.25, rBase: 0.44, alt: 0.74, lados: 14, tipo: 'tulipa' },
    { hArco: 1.86, wArco: 1.15, rBase: 0.36, alt: 0.68, lados: 6, tipo: 'lanterna' },
    { hArco: 1.70, wArco: 1.05, rBase: 0.28, alt: 0.56, lados: 12, tipo: 'carrilhao' },
  ]

  function montar(idx) {
    if (cache[idx]) return cache[idx]
    const sp = SPECS[idx]
    // Pórtico de madeira nevada assentado firme em y = 0
    const bArco = new BancoCor()
    const hw = sp.wArco * 0.5
    for (const sx of [-1, 1]) {
      addTuboArcoCor(bArco, q0, [[sx * hw, 0, 0], [sx * (hw * 0.88), sp.hArco, 0]], [0.13, 0.10], 7, () => COR_MAD_S)
      addCaixaBoleada(bArco, quadroEm(q0, sx * hw, 0.10, 0), 0.36, 0.20, 0.56, 0.04, COR_PEDRA_E)
    }
    addTuboArcoCor(bArco, q0, [[-hw * 1.02, sp.hArco, 0], [hw * 1.02, sp.hArco, 0]], 0.11, 7, () => COR_MAD_S)
    addEsferaArcoCor(bArco, quadroEm(q0, 0, sp.hArco - 0.06, 0), 0.10, 0.10, 0.10, () => COR_LATAO_E, 8, 6)

    // Corpo esculpido do sino de gelo (pivô no topo [0, 0, 0], desce em -y!)
    const bSino = new BancoCor()
    const corSino = mistCor(COR_GELO_B, COR_GELO_CL, idx * 0.18)
    const raioSino = (u) => {
      if (sp.tipo === 'catedral') return sp.rBase * (0.28 + 0.72 * Math.pow(u, 1.35))
      if (sp.tipo === 'flautado') return sp.rBase * (0.34 + 0.48 * u + 0.18 * sin(u * PI * 2.5))
      if (sp.tipo === 'tulipa') return sp.rBase * (0.24 + 0.56 * sin(u * PI * 0.72) + 0.22 * u * u)
      if (sp.tipo === 'lanterna') return sp.rBase * (0.30 + 0.70 * sin(u * PI * 0.65))
      return sp.rBase * (0.25 + 0.75 * u)
    }
    // Superfície externa + interna do sino (sólido e translúcido!)
    for (const [esp, inv] of [[0, true], [-0.045, false]]) {
      addSuperficieArco(bSino, q0, 10, sp.lados, (u, v) => {
        const a = v * PI * 2
        const rr = Math.max(0.04, raioSino(u) + esp)
        return [sin(a) * rr, -0.08 - u * sp.alt, cos(a) * rr]
      }, (u) => mistCor(COR_GELO_B, corSino, u), { inverter: inv })
    }
    // Alça de topo + detalhes próprios (no tipo 4, barra transversal de gelo ligando os dois pingentes laterais!)
    addEsferaArcoCor(bSino, quadroEm(q0, 0, -0.08, 0), sp.rBase * 0.34, 0.10, sp.rBase * 0.34, () => COR_GELO_CL, 8, 5)
    if (sp.tipo === 'carrilhao') {
      addTuboArcoCor(bSino, q0, [[-0.38, -0.08, 0], [0.38, -0.08, 0]], 0.042, 6, () => COR_GELO_CL)
      for (const sx of [-1, 1]) {
        addTuboArcoCor(bSino, q0, [[sx * 0.36, -0.08, 0], [sx * 0.36, -0.46, 0]], [0.055, 0.015], 6, () => COR_GELO_CL)
      }
    }

    // Badalo de gelo pendurado por dentro
    const bBad = new BancoCor()
    addTuboArcoCor(bBad, q0, [[0, -0.10, 0], [0, -(sp.alt + 0.10), 0]], 0.032, 6, () => COR_LATAO_E)
    addEsferaArcoCor(bBad, quadroEm(q0, 0, -(sp.alt + 0.14), 0), sp.rBase * 0.20, sp.rBase * 0.22, sp.rBase * 0.20, () => COR_GELO_CL, 8, 6)

    cache[idx] = {
      geoArco: bArco.construirGeo(T),
      geoSino: bSino.construirGeo(T),
      geoBadalo: bBad.construirGeo(T),
      hArco: sp.hArco,
    }
    return cache[idx]
  }

  return function criarSino(nota = 0) {
    const idx = ((Math.round(Number(nota) || 0) % 5) + 5) % 5
    const g = montar(idx)
    const grupo = new T.Group()
    grupo.name = `peca-sino-${idx}`

    grupo.add(malhaPeca(T, g.geoArco, m9.madeira, 'sino-portico'))

    const matSino = m9.gelo.clone()
    const pivoSino = new T.Group()
    pivoSino.position.set(0, g.hArco - 0.06, 0)
    pivoSino.add(malhaPeca(T, g.geoSino, matSino, 'sino-gelo'))

    const badalo = malhaPeca(T, g.geoBadalo, m9.geloSolido, 'sino-badalo')
    pivoSino.add(badalo)
    grupo.add(pivoSino)

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const toque = lim(Number.isFinite(estado?.toque) ? estado.toque : 0)
      const freq = 5.2 + idx * 1.1
      pivoSino.rotation.z = sin(tt * freq) * toque * 0.34
      badalo.rotation.z = sin(tt * freq - 0.65) * toque * 0.42
      // Brilho frio contido no toque, sem clarão estourado!
      matSino.emissiveIntensity = (0.12 + toque * 0.62) * m9.brilho
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar, nota: idx }
  }
}

/** 2) Braseiro de ferro forjado e pedra sobre 3 pés (y = 0). estado { aceso 0..1 }. */
export function prepararBraseiro(T, m9) {
  const q0 = criarQuadro(0, 0, 0)

  // Corpo de ferro forjado + base de pedra + 3 pés arqueados tocando y = 0
  const bFerro = new BancoCor()
  addTuboArcoCor(bFerro, q0, [[0, 0, 0], [0, 0.16, 0]], [0.68, 0.60], 12, () => COR_PEDRA_E)
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2
    addTuboArcoCor(bFerro, q0, [
      [sin(a) * 0.54, 0.12, cos(a) * 0.54],
      [sin(a) * 0.46, 0.52, cos(a) * 0.46],
      [sin(a) * 0.62, 0.88, cos(a) * 0.62],
    ], 0.065, 7, () => COR_FERRO_E)
  }
  // Bacia funda do braseiro + anel de latão
  addTuboArcoCor(bFerro, q0, [[0, 0.62, 0], [0, 0.88, 0], [0, 1.04, 0]], [0.36, 0.66, 0.76], 16,
    (t) => (t > 0.85 ? COR_LATAO_E : COR_FERRO_E))
  const geoFerro = bFerro.construirGeo(T)

  // Monte de carvão/brasas no fundo da bacia
  const bBrasa = new BancoCor()
  addEsferaArcoCor(bBrasa, quadroEm(q0, 0, 0.96, 0), 0.58, 0.22, 0.58,
    (u, v) => (v < 0.45 ? COR_FOGO_A : COR_CARVAO), 12, 7)
  const geoBrasa = bBrasa.construirGeo(T)

  // Três línguas de chama estilizadas e suaves (sobem conforme aceso 0..1)
  const bChama = new BancoCor()
  const chamas = [[0, 0, 0.26, 0.62], [-0.20, 0.14, 0.18, 0.42], [0.22, -0.10, 0.17, 0.46]]
  for (const [cx, cz, cr, ch] of chamas) {
    addTuboArcoCor(bChama, quadroEm(q0, cx, 0, cz), [[0, 0, 0], [cx * 0.2, ch * 0.55, cz * 0.2], [0, ch, 0]], [cr, cr * 0.68, 0.02], 7,
      (t) => mistCor(COR_FOGO_A, COR_FOGO_B, t))
  }
  const geoChama = bChama.construirGeo(T)

  return function criarBraseiro() {
    const grupo = new T.Group()
    grupo.name = 'peca-braseiro'

    grupo.add(malhaPeca(T, geoFerro, m9.ferro, 'braseiro-ferro'))

    const matBrasa = new T.MeshStandardMaterial({
      color: 0x382824, vertexColors: true, emissive: 0xe6681c,
      emissiveIntensity: 0.08 * m9.brilho, roughness: 0.72,
    })
    grupo.add(malhaPeca(T, geoBrasa, matBrasa, 'braseiro-carvao'))

    const matChama = new T.MeshStandardMaterial({
      color: 0xe07424, vertexColors: true, emissive: 0xf09430,
      emissiveIntensity: 0.75 * m9.brilho, roughness: 0.30, transparent: true, opacity: 0.86,
    })
    const chama = malhaPeca(T, geoChama, matChama, 'braseiro-chama', false)
    chama.position.set(0, 0.98, 0)
    grupo.add(chama)

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const aceso = lim(Number.isFinite(estado?.aceso) ? estado.aceso : 0)
      const resp = sin(tt * 2.1) * 0.06
      matBrasa.emissiveIntensity = (0.04 + aceso * (0.68 + resp)) * m9.brilho
      chama.visible = aceso > 0.02
      if (chama.visible) {
        const s = 0.25 + aceso * 0.85
        chama.scale.set(s * (1 + sin(tt * 2.6) * 0.05), s * (1 + cos(tt * 2.2) * 0.08), s)
        chama.rotation.y = sin(tt * 1.4) * 0.14
        matChama.emissiveIntensity = (0.28 + aceso * 0.62) * m9.brilho
        matChama.opacity = 0.35 + aceso * 0.52
      }
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}

/** 3) Cristal que desvia raio de luz sobre base de passos de 45° (forma 0..3). estado { angulo, luz 0..1 }. */
export function prepararCristal(T, m9) {
  const q0 = criarQuadro(0, 0, 0)
  const PASSO = PI * 0.25 // 45 graus exatos!
  const cache = [null, null, null, null]

  // Direções de saída do raio (no espaço local do cristal giratório) para cada uma das 4 formas
  const SAIDAS = [
    [-0.52, 1.24, 0.0],   // forma 0: espelho chanfrado 90° à direita
    [0.37, 1.24, 0.37],   // forma 1: prisma hexagonal +45°
    [-0.37, 1.24, -0.37], // forma 2: prisma duplo -135°
    [0.0, 1.24, 0.52],    // forma 3: lente/obelisco reto +z
  ]

  // Pedestal fixo com 8 encaixes de 45° em latão (toca y = 0!)
  const bBase = new BancoCor()
  addTuboArcoCor(bBase, q0, [[0, 0, 0], [0, 0.28, 0], [0, 0.56, 0]], [0.76, 0.68, 0.56], 8, () => COR_PEDRA_E)
  for (let i = 0; i < 8; i++) {
    const a = i * PASSO
    addEsferaArcoCor(bBase, quadroEm(q0, sin(a) * 0.64, 0.34, cos(a) * 0.64), 0.065, 0.055, 0.065, () => COR_LATAO_E, 6, 4)
  }
  const geoBase = bBase.construirGeo(T)

  // Anel giratório com ponteiro de latão marcando o ângulo atual
  const bAnel = new BancoCor()
  addTuboArcoCor(bAnel, q0, [[0, 0.56, 0], [0, 0.72, 0]], [0.54, 0.46], 12, () => COR_LATAO_E)
  addCaixaBoleada(bAnel, quadroEm(q0, 0, 0.64, 0.52), 0.14, 0.10, 0.24, 0.02, COR_LATAO_E)
  const geoAnel = bAnel.construirGeo(T)

  function montarForma(idx) {
    if (cache[idx]) return cache[idx]
    const bCris = new BancoCor()
    if (idx === 0) {
      // Forma 0 — Prisma espelhado chanfrado a 45° (desvia 90°)
      addCaixaBoleada(bCris, quadroEm(q0, 0, 1.24, 0, PI * 0.25), 0.78, 1.04, 0.34, 0.06,
        (_nx, ny) => mistCor(COR_GELO_B, COR_GELO_CL, ny * 0.5 + 0.5))
      addTuboArcoCor(bCris, q0, [[0, 0.72, 0], [0, 1.88, 0]], [0.34, 0.04], 6, () => COR_GELO_A)
    } else if (idx === 1) {
      // Forma 1 — Diamante hexagonal alto (desvia +45°)
      addTuboArcoCor(bCris, q0, [[0, 0.72, 0], [0, 1.24, 0], [0, 1.98, 0]], [0.24, 0.46, 0.04], 6,
        (t) => mistCor(COR_GELO_B, COR_GELO_CL, t))
    } else if (idx === 2) {
      // Forma 2 — Cristal em V / chevron duplo (desvia -135°)
      for (const ang of [-0.42, 0.42]) {
        addTuboArcoCor(bCris, quadroEm(q0, sin(ang) * 0.22, 0.72, cos(ang) * 0.14, 0, 0, -ang * 0.7),
          [[0, 0, 0], [0, 0.62, 0], [0, 1.18, 0]], [0.20, 0.28, 0.03], 6, () => COR_GELO_A)
      }
    } else {
      // Forma 3 — Lente/arco cristalino que concentra o raio para a frente
      addTuboArcoCor(bCris, quadroEm(q0, 0, 1.24, 0, 0, PI * 0.5, 0), [[0, -0.22, 0], [0, 0.22, 0]], [0.46, 0.46], 10, () => COR_GELO_CL)
      for (const sx of [-1, 1]) {
        addTuboArcoCor(bCris, q0, [[sx * 0.32, 0.72, 0], [sx * 0.42, 1.24, 0], [0, 1.84, 0]], [0.14, 0.12, 0.06], 6, () => COR_GELO_B)
      }
    }

    // Dois marcadores óticos finos mostrando entrada e saída do feixe quando luz > 0
    const bFeixe = new BancoCor()
    const sPt = SAIDAS[idx]
    addTuboArcoCor(bFeixe, q0, [[0, 1.24, -0.52], [0, 1.24, 0]], 0.055, 6, () => COR_GELO_CL)
    addTuboArcoCor(bFeixe, q0, [[0, 1.24, 0], sPt], 0.055, 6, () => COR_GELO_CL)

    cache[idx] = {
      geoCris: bCris.construirGeo(T),
      geoFeixe: bFeixe.construirGeo(T),
      saidaPos: sPt,
    }
    return cache[idx]
  }

  return function criarCristal(forma = 0) {
    const idx = ((Math.round(Number(forma) || 0) % 4) + 4) % 4
    const g = montarForma(idx)
    const grupo = new T.Group()
    grupo.name = `peca-cristal-${idx}`

    grupo.add(malhaPeca(T, geoBase, m9.pedra, 'cristal-base'))

    const pivo = new T.Group()
    pivo.name = 'cristal-pivo'
    pivo.add(malhaPeca(T, geoAnel, m9.metal, 'cristal-anel'))

    const matCris = m9.gelo.clone()
    pivo.add(malhaPeca(T, g.geoCris, matCris, 'cristal-prisma'))

    const matFeixe = new T.MeshStandardMaterial({
      color: 0xa4dcfa, emissive: 0x76ccf6, emissiveIntensity: 0.65 * m9.brilho,
      transparent: true, opacity: 0.0, roughness: 0.2,
    })
    const feixe = malhaPeca(T, g.geoFeixe, matFeixe, 'cristal-feixe', false)
    pivo.add(feixe)

    // Pontos de entrada e saída presos ao pivô giratório (acompanham a rotação em passos de 45°!)
    const entrada = new T.Object3D()
    entrada.name = 'cristal-entrada'
    entrada.position.set(0, 1.24, -0.52)
    const saida = new T.Object3D()
    saida.name = 'cristal-saida'
    saida.position.set(g.saidaPos[0], g.saidaPos[1], g.saidaPos[2])
    pivo.add(entrada, saida)
    grupo.add(pivo)

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const ang = Number.isFinite(estado?.angulo) ? estado.angulo : 0
      const luz = lim(Number.isFinite(estado?.luz) ? estado.luz : 0)
      pivo.rotation.y = ang
      const pulso = sin(tt * 2.0) * 0.06
      matCris.emissiveIntensity = (0.12 + luz * (0.72 + pulso)) * m9.brilho
      feixe.visible = luz > 0.03
      if (feixe.visible) {
        matFeixe.opacity = 0.22 + luz * 0.56
        matFeixe.emissiveIntensity = (0.35 + luz * 0.68) * m9.brilho
      }
    }

    atualizar(0, 0, undefined)
    return {
      grupo,
      atualizar,
      entrada,
      saida,
      pontosRaio: { entrada, saida },
      passo: PASSO,
    }
  }
}

/** 4) Pegadas distintas na neve ('menino' | 'raposa' | 'lobo'). estado { brilho 0..1 }. */
export function prepararPegada(T, m9) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = new Map()

  function montar(tipo) {
    if (cache.has(tipo)) return cache.get(tipo)
    const bBorda = new BancoCor()
    const bMarca = new BancoCor()

    if (tipo === 'menino') {
      // Pegada pequena de pé descalço de criança (~0,38 m): calcanhar + arco + 5 dedinhos graduados!
      addEsferaArcoCor(bBorda, quadroEm(q0, 0, 0.015, 0), 0.14, 0.025, 0.24, () => COR_NEVE_BORDA, 12, 5)
      // Sola + calcanhar
      addEsferaArcoCor(bMarca, quadroEm(q0, 0, 0.026, -0.10), 0.056, 0.016, 0.065, () => COR_PEGADA_FUNDO, 9, 4)
      addEsferaArcoCor(bMarca, quadroEm(q0, 0.008, 0.026, 0.02), 0.072, 0.016, 0.078, () => COR_PEGADA_FUNDO, 9, 4)
      // 5 dedinhos do pé (dedão à esquerda +x -> mindinho à direita -x)
      const dedos = [
        [0.054, 0.132, 0.026], [0.020, 0.142, 0.020], [-0.012, 0.136, 0.018],
        [-0.040, 0.122, 0.016], [-0.064, 0.102, 0.014],
      ]
      for (const [dx, dz, dr] of dedos) {
        addEsferaArcoCor(bMarca, quadroEm(q0, dx, 0.028, dz), dr, 0.015, dr * 1.15, () => COR_PEGADA_FUNDO, 7, 4)
      }
    } else if (tipo === 'raposa') {
      // Pata delicada e estreita em losango (~0,34 m): almofada triangular pequena + 4 dedinhos finos (2 à frente!)
      addEsferaArcoCor(bBorda, quadroEm(q0, 0, 0.015, 0), 0.14, 0.024, 0.21, () => COR_NEVE_BORDA, 12, 5)
      addEsferaArcoCor(bMarca, quadroEm(q0, 0, 0.026, -0.06), 0.048, 0.016, 0.042, () => COR_PEGADA_FUNDO, 8, 4)
      const dedosR = [
        [-0.028, 0.095, 0.022, 0.036], [0.028, 0.095, 0.022, 0.036],
        [-0.070, 0.025, 0.020, 0.032], [0.070, 0.025, 0.020, 0.032],
      ]
      for (const [dx, dz, rx, rz] of dedosR) {
        addEsferaArcoCor(bMarca, quadroEm(q0, dx, 0.028, dz), rx, 0.015, rz, () => COR_PEGADA_FUNDO, 7, 4)
      }
    } else {
      // 'lobo': patona larga de guardião (~0,94 m): almofada grande + 4 dedos bem abertos + 4 marcas de garras rombudas!
      addEsferaArcoCor(bBorda, quadroEm(q0, 0, 0.022, 0), 0.44, 0.042, 0.52, () => COR_NEVE_BORDA, 14, 5)
      addEsferaArcoCor(bMarca, quadroEm(q0, 0, 0.040, -0.14), 0.17, 0.024, 0.15, () => COR_PEGADA_FUNDO, 10, 4)
      const dedosL = [
        [-0.10, 0.18, 0.078, 0.105], [0.10, 0.18, 0.078, 0.105],
        [-0.26, 0.04, 0.072, 0.098], [0.26, 0.04, 0.072, 0.098],
      ]
      for (const [dx, dz, rx, rz] of dedosL) {
        addEsferaArcoCor(bMarca, quadroEm(q0, dx, 0.042, dz), rx, 0.024, rz, () => COR_PEGADA_FUNDO, 8, 4)
        // Marquinha discreta da garra à frente de cada dedo
        addEsferaArcoCor(bMarca, quadroEm(q0, dx * 1.06, 0.042, dz + rz + 0.045), 0.024, 0.018, 0.042, () => COR_PEGADA_FUNDO, 6, 4)
      }
    }

    const res = {
      geoBorda: bBorda.construirGeo(T),
      geoMarca: bMarca.construirGeo(T),
    }
    cache.set(tipo, res)
    return res
  }

  return function criarPegada(tipo = 'menino') {
    const chave = ['menino', 'raposa', 'lobo'].includes(tipo) ? tipo : 'menino'
    const g = montar(chave)
    const grupo = new T.Group()
    grupo.name = `peca-pegada-${chave}`

    grupo.add(malhaPeca(T, g.geoBorda, m9.neve, `pegada-${chave}-borda`, false))

    const matMarca = new T.MeshStandardMaterial({
      color: 0x455679, vertexColors: true, roughness: 0.58, metalness: 0.04,
      emissive: chave === 'raposa' ? 0xd8a048 : 0x5cb4e6,
      emissiveIntensity: 0.08 * m9.brilho,
    })
    grupo.add(malhaPeca(T, g.geoMarca, matMarca, `pegada-${chave}-marca`, false))

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const br = lim(Number.isFinite(estado?.brilho) ? estado.brilho : 0)
      matMarca.emissiveIntensity = (0.025 + br * (0.11 + sin(tt * 2.0) * 0.06)) * m9.brilho
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar, tipo: chave }
  }
}
