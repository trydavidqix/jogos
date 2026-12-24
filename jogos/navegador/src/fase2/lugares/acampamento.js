// Acampamento abandonado dos vigias em CLAREIRA (0, 38):
// três barracas de vela remendada, fogueira apagada com panela, mesa com mapa e corda,
// caixotes, remos, varais com bandeirolas, musgo, trepadeiras e ferrugem.
// Lições da fase 1: plantas nunca coladas à câmera na chegada; interiores fechados; escala do menino (1,16 m).
import { CLAREIRA } from '../plano.js'
import {
  criarRng, chao, longeDasTrilhas,
  criarQuadro, quadroEm,
  addTabua, addTubo, addCilindroOrg, addTufo,
  hexLin, mistCor, addGradeCor,
} from './base2.js'

const { sin, cos, atan2, hypot, max, PI } = Math

// Paleta de velas envelhecidas e remendos (cor nos vértices de panoCor)
const COR_VELA_CREME = hexLin(0xd8c8a4)
const COR_VELA_SUJA = hexLin(0xa99672)
const COR_REMENDO_AZUL = hexLin(0x4b6e82)
const COR_REMENDO_OCRE = hexLin(0xc48b45)
const COR_REMENDO_FERRUGEM = hexLin(0x9e533b)
const COR_MOFO = hexLin(0x6c7d52)

const CORES_BAND_VIGIA = [0xd6c49e, 0x4f748a, 0xc28a46, 0x99523c, 0x738559]
const TONS_FOLHA = [0xe8d98a, 0xd4c97a, 0xc2d48c, 0xdfb962, 0xb4cc7e] // bosque de âmbar: dourado + verde
const TONS_PALHA = [0xffffff, 0xe8d49c, 0xd1ba82]

/** Constrói o acampamento abandonado na clareira. */
export function construirAcampamento(ctx) {
  const rng = criarRng(2026)
  const fogX = CLAREIRA.x + 1.8
  const fogZ = CLAREIRA.z + 0.4

  construirFogueira(ctx, fogX, fogZ, rng)
  const ancoras = construirBarracas(ctx, fogX, fogZ, rng)
  construirMesaMapa(ctx, rng)
  construirVaraisAcampamento(ctx, ancoras, rng)
  construirAderecosAcampamento(ctx, rng)
}

/** Fogueira apagada com círculo de pedras, cinzas, lenha queimada, tripé e panela de ferro. */
function construirFogueira(ctx, fx, fz, rng) {
  const { banco, colisores } = ctx
  const yBase = chao(fx, fz)
  const q = criarQuadro(fx, yBase, fz, 0, 0, 0)

  // Leito raso de cinza e terra queimada no centro
  addCilindroOrg(banco, 'barro', q, { rBase: 0.72, rTopo: 0.65, y0: -0.04, y1: 0.05, lados: 12, aneis: 1, rug: 0.08 })
  addCilindroOrg(banco, 'escuro', q, { rBase: 0.56, rTopo: 0.48, y0: 0.02, y1: 0.07, lados: 11, aneis: 1, rug: 0.12 })

  // 11 pedras irregulares em volta + musgo nos vãos
  const nPedras = 11
  for (let i = 0; i < nPedras; i++) {
    const a = (i / nPedras) * PI * 2 + rng.faixa(-0.1, 0.1)
    const r = 0.74 + rng.faixa(-0.05, 0.06)
    const px = cos(a) * r, pz = -sin(a) * r
    addTufo(banco, 'barro', quadroEm(q, px, 0.08, pz, a + rng.faixa(-0.4, 0.4)), rng.faixa(0.18, 0.26), rng.faixa(0.12, 0.18), rng.faixa(0.15, 0.22), i * 2.1, 7, 4)
    if (i % 3 === 0) {
      addTufo(banco, 'musgo', quadroEm(q, px * 1.15, 0.06, pz * 1.15, a), 0.16, 0.06, 0.14, i + 4, 5, 3)
    }
  }

  // Toras meio queimadas cruzadas na fogueira apagada
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI * 2 + 0.3
    const qt = quadroEm(q, cos(a) * 0.20, 0.11, -sin(a) * 0.20, a, 0.18, PI * 0.5)
    addCilindroOrg(banco, 'casca', qt, { rBase: 0.052, rTopo: 0.044, y0: -0.32, y1: 0.34, lados: 6, aneis: 2, rug: 0.12 })
  }

  // Tripé de 3 galhos tortos amarrados no topo com corda
  const yTopo = 1.48
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * PI * 2 + 0.55
    const rPe = 0.96
    addTubo(banco, 'galho', q, [
      [cos(a) * rPe, -0.15, -sin(a) * rPe],
      [cos(a) * 0.48, yTopo * 0.52, -sin(a) * 0.48],
      [-cos(a) * 0.12, yTopo + 0.24, sin(a) * 0.12],
    ], [0.046, 0.038, 0.028], 5, { rug: 0.10, seed: k * 3 })
  }
  addCilindroOrg(banco, 'corda', quadroEm(q, 0, yTopo, 0), { rBase: 0.085, rTopo: 0.085, y0: -0.05, y1: 0.05, lados: 7, aneis: 1 })

  // Corrente/gancho de ferro + panela velha pendurada torta
  addTubo(banco, 'metal', q, [[0, yTopo, 0], [0.02, 0.96, -0.01]], 0.014, 4)
  const qPan = quadroEm(q, 0.02, 0.62, -0.01, 0.2, 0.08, -0.11)
  // Corpo da panela + borda + alça arqueada
  addCilindroOrg(banco, 'metal', qPan, {
    rBase: 0.20, rTopo: 0.24, y0: 0, y1: 0.24, lados: 11, aneis: 3, barriga: 0.04, tampaTopo: false,
  })
  addCilindroOrg(banco, 'escuro', qPan, { rBase: 0.21, rTopo: 0.21, y0: 0.15, y1: 0.18, lados: 10, aneis: 1 })
  const alca = []
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * PI
    alca.push([cos(a) * 0.24, 0.23 + sin(a) * 0.22, 0])
  }
  addTubo(banco, 'metal', qPan, alca, 0.012, 4)
  // Colher de pau esquecida dentro da panela
  addTubo(banco, 'madeira', qPan, [[0.02, 0.12, 0], [0.16, 0.42, 0.06]], 0.015, 4)

  // Tronco baixo de assento perto da fogueira (escala do menino: 0.36 m de altura)
  const qAss = quadroEm(q, -1.55, 0, 1.25, 0.55, 0, 0)
  addCilindroOrg(banco, 'casca', quadroEm(qAss, 0, 0.18, 0, 0, 0, PI * 0.5), {
    rBase: 0.18, rTopo: 0.16, y0: -0.78, y1: 0.78, lados: 8, aneis: 3, rug: 0.11,
  })
  addTufo(banco, 'musgo', quadroEm(qAss, -0.45, 0.05, 0.18), 0.25, 0.08, 0.22, 2.3, 5, 3)

  colisores.push({ x: fx, z: fz, r: 0.88, y0: yBase - 0.5, y1: yBase + 1.4 })
}

/** Três barracas de vela remendada abandonadas (fechadas no fundo, cor por vértice em panoCor). */
function construirBarracas(ctx, fogX, fogZ, rng) {
  const { banco, panoCor, inst, colisores } = ctx
  const defs = [
    // 0: leste-sul (visível na chegada, voltada para a fogueira)
    { x: 6.4, z: 40.6, larg: 2.55, prof: 2.95, alt: 2.15, estilo: 0 },
    // 1: norte-leste (toldo-cabana assimétrico meio cedido)
    { x: 5.0, z: 32.6, larg: 2.70, prof: 2.60, alt: 2.05, estilo: 1 },
    // 2: oeste (além da trilha, tenda em arco de pescador)
    { x: -7.8, z: 39.8, larg: 2.40, prof: 2.85, alt: 1.95, estilo: 2 },
  ]

  const ancoras = []
  for (let bi = 0; bi < defs.length; bi++) {
    const b = defs[bi]
    const yBase = chao(b.x, b.z)
    const rumo = atan2(fogX - b.x, fogZ - b.z)
    const q = criarQuadro(b.x, yBase, b.z, rumo, 0, 0)
    const hw = b.larg * 0.5
    const hp = b.prof * 0.5

    // 1. Piso de esteira/tábuas baixas + colchonete/manta enrolada lá dentro (interior vivo e fechado!)
    for (let t = 0; t < 4; t++) {
      const lx = (t - 1.5) * (b.larg * 0.22)
      addTabua(banco, 'tabua', quadroEm(q, lx, 0.025, -0.15, PI * 0.5 + rng.faixa(-0.04, 0.04)), b.prof * 0.78, 0.04, 0.26, { segX: 3 })
    }
    // Manta enrolada no fundo da barraca
    const qManta = quadroEm(q, rng.faixa(-0.35, 0.35), 0.17, -hp * 0.45, rng.faixa(-0.2, 0.2), 0, PI * 0.5)
    addGradeCor(panoCor, qManta, 8, 4, (u, v) => {
      const a = u * PI * 2
      const y = (v - 0.5) * 0.95
      const r = 0.14 + 0.02 * sin(v * 9)
      return [cos(a) * r, y, -sin(a) * r]
    }, (u, v) => (v > 0.35 && v < 0.65 ? COR_REMENDO_FERRUGEM : COR_VELA_SUJA))

    // 2. Armação de galhos/mastros da barraca + estacas e cordas no chão
    const inclina = bi === 1 ? 0.14 : rng.faixa(-0.06, 0.06)
    if (b.estilo === 2) {
      // Barraca em arcos envergados (3 arcos de galho)
      for (const lz of [-hp, 0, hp]) {
        const pts = []
        for (let s = 0; s <= 8; s++) {
          const a = (s / 8) * PI
          pts.push([cos(a) * hw, sin(a) * b.alt - 0.12, lz])
        }
        addTubo(banco, 'galho', q, pts, 0.052, 5, { rug: 0.08 })
      }
      addTubo(banco, 'galho', q, [[0, b.alt - 0.12, -hp - 0.18], [0, b.alt - 0.08, hp + 0.22]], 0.048, 5)
    } else {
      // Barraca triangular de vigia (2 mastros + cumeeira + reforços)
      addCilindroOrg(banco, 'casca', quadroEm(q, 0, -0.25, hp), { rBase: 0.072, rTopo: 0.054, y0: 0, y1: b.alt + 0.40, lados: 6, aneis: 3, tortoX: inclina })
      addCilindroOrg(banco, 'casca', quadroEm(q, 0, -0.25, -hp), { rBase: 0.072, rTopo: 0.054, y0: 0, y1: b.alt + 0.22, lados: 6, aneis: 3, tortoX: -inclina * 0.5 })
      addTubo(banco, 'galho', q, [[-inclina * 0.5, b.alt - 0.04, -hp - 0.22], [inclina * 0.3, b.alt + 0.06, 0], [inclina, b.alt + 0.12, hp + 0.30]], 0.055, 5)
    }

    // 3. Lona de vela remendada (cor nos vértices com remendos quadrados, manchas de mofo na base!)
    const corLona = (u, v) => {
      // v = 0 topo/cumeeira, v = 1 beira no chão; u = 0 fundo (-z), u = 1 frente (+z)
      let c = mistCor(COR_VELA_CREME, COR_VELA_SUJA, 0.35 + 0.45 * v)
      // Mofo/musgo subindo pela base úmida
      if (v > 0.78) c = mistCor(c, COR_MOFO, (v - 0.78) / 0.22 * 0.65)
      return c
    }

    // Dois panos laterais (esquerdo e direito) descendo até -0.10 abaixo do chão (nunca flutua!)
    for (const lado of [-1, 1]) {
      const lona = (u, v) => {
        const z = -hp + u * b.prof
        const topX = inclina * u
        const topY = b.alt + (b.estilo === 2 ? -0.10 : (u - 0.5) * 0.16)
        let x, y
        if (b.estilo === 2) {
          const ang = v * (PI * 0.52)
          x = topX + lado * sin(ang) * (hw + 0.12)
          y = cos(ang) * topY - (v > 0.9 ? (v - 0.9) * 1.4 : 0)
        } else {
          const flacidez = sin(u * PI) * sin(v * PI) * 0.16
          x = topX + lado * (v * (hw + 0.18) - flacidez * 0.35)
          y = topY * (1 - v) - 0.12 * v - flacidez
        }
        // Dobra leve na frente como aba aberta
        const ond = sin(u * 11 + bi) * 0.025 * sin(v * PI)
        return [x + lado * ond, y, z]
      }
      addGradeCor(panoCor, q, 24, 16, lona, corLona, { escalaU: b.prof, escalaV: b.alt, inverter: lado === -1 })
      // Remendos cosidos por cima da lona: bainha crua e pano de cor dentro
      const remendos = [
        [0.24, 0.45, 0.26, 0.58, bi === 0 ? COR_REMENDO_AZUL : COR_REMENDO_OCRE],
        [0.62, 0.83, 0.44, 0.74, bi === 2 ? COR_REMENDO_AZUL : COR_REMENDO_FERRUGEM],
      ].slice(lado === 1 ? 0 : 1)
      for (const [u0, u1, v0, v1, tom] of remendos) for (const [folga, alt, c] of [[0, 0.012, COR_VELA_SUJA], [0.018, 0.022, mistCor(tom, COR_VELA_SUJA, 0.25)]]) {
        addGradeCor(panoCor, q, 8, 8, (u, v) => {
          const p = lona(u0 + folga + (u1 - u0 - 2 * folga) * u + 0.012 * sin(v * 5 + bi), v0 + folga + (v1 - v0 - 2 * folga) * v + 0.012 * sin(u * 4 + bi * 2))
          return [p[0] + lado * alt, p[1] + alt, p[2]]
        }, () => c, { inverter: lado === -1 })
      }
    }

    // Fundo fechado (triângulo/parede traseira da tenda em z = -hp, sem buracos!)
    addGradeCor(panoCor, q, 6, 5, (u, v) => {
      const s = (u - 0.5) * 2 // -1..+1
      const y = (1 - v) * b.alt - 0.12 * v
      const meia = b.estilo === 2 ? sin(v * PI * 0.5) * (hw + 0.08) : v * (hw + 0.12)
      const x = -inclina * 0.5 * (1 - v) + s * meia
      const z = -hp - sin(v * PI) * (1 - s * s) * 0.10
      return [x, y, z]
    }, (u, v) => mistCor(COR_VELA_SUJA, COR_MOFO, max(0, v - 0.65)), { escalaU: b.larg, escalaV: b.alt })

    // 4. Estacas de madeira e cordas esticando a lona ao chão (4 pontos por barraca)
    for (const lado of [-1, 1]) {
      for (const lz of [-hp * 0.72, hp * 0.72]) {
        const ex = lado * (hw + 0.52)
        const pM = q(ex, 0, lz)
        const yS = chao(pM[0], pM[2]) - yBase
        addCilindroOrg(banco, 'galho', quadroEm(q, ex, yS - 0.12, lz, 0, 0, -lado * 0.25), { rBase: 0.035, rTopo: 0.028, y0: 0, y1: 0.36, lados: 5, aneis: 1 })
        addTubo(banco, 'corda', q, [[lado * (hw + 0.08), 0.16, lz], [ex, yS + 0.18, lz]], 0.012, 4)
      }
    }

    // 5. Musgo na base e pequena trepadeira SÓ na traseira (longe da câmera!)
    for (let m = 0; m < 4; m++) {
      const mx = rng.faixa(-hw, hw), mz = -hp - rng.faixa(0.05, 0.25)
      addTufo(banco, 'musgo', quadroEm(q, mx, 0.07, mz, rng.faixa(0, PI)), rng.faixa(0.28, 0.52), rng.faixa(0.10, 0.18), rng.faixa(0.24, 0.42), bi * 4 + m, 6, 4)
    }
    // Trepadeira subindo pela quina traseira
    const ptsT = []
    for (let s = 0; s <= 5; s++) {
      const f = s / 5
      const lx = (bi % 2 === 0 ? 1 : -1) * (hw * (1 - f * 0.75))
      const ly = 0.05 + f * (b.alt * 0.88)
      const lz = -hp + f * 0.45
      ptsT.push([lx, ly, lz])
      if (s > 0) {
        const pw = q(lx, ly, lz)
        for (let fl = 0; fl < 3; fl++) {
          inst.folhas.push({
            x: pw[0] + rng.faixa(-0.10, 0.10), y: pw[1] + rng.faixa(-0.08, 0.08), z: pw[2] + rng.faixa(-0.10, 0.10),
            rx: rng.faixa(-0.4, 0.5), ry: rng.faixa(0, PI * 2), rz: rng.faixa(-0.3, 0.3),
            sx: rng.faixa(0.65, 1.0), sy: rng.faixa(0.65, 1.0), sz: 1,
            cor: rng.item(TONS_FOLHA),
          })
        }
      }
    }
    addTubo(banco, 'galho', q, ptsT, 0.018, 4)

    // Colisor da barraca
    colisores.push({ x: b.x, z: b.z, hx: hw + 0.15, hz: hp + 0.10, rot: rumo, y0: yBase - 0.5, y1: yBase + b.alt })

    // Âncora no topo frontal do mastro para ligar varais
    const pAnc = q(inclina, b.alt + 0.14, hp + 0.15)
    ancoras.push({ x: pAnc[0], y: pAnc[1], z: pAnc[2] })
  }

  return ancoras
}

/** Mesa rústica de mapas dos vigias (altura 0.72 m, escala do menino) com mapa desenhado e corda. */
function construirMesaMapa(ctx, rng) {
  const { banco, panoCor, colisores } = ctx
  const mx = 2.6, mz = 34.4, rot = -0.35
  const yBase = chao(mx, mz)
  const q = criarQuadro(mx, yBase, mz, rot, 0, 0)
  const hMesa = 0.72

  // 4 pernas de galho torto + travessas inferiores
  for (const sx of [-0.68, 0.68]) {
    for (const sz of [-0.38, 0.38]) {
      addCilindroOrg(banco, 'casca', quadroEm(q, sx, -0.15, sz), {
        rBase: 0.055, rTopo: 0.048, y0: 0, y1: hMesa + 0.14, lados: 6, aneis: 2, rug: 0.10,
      })
    }
    addTubo(banco, 'galho', q, [[sx, 0.24, -0.40], [sx, 0.26, 0.40]], 0.032, 5)
  }
  addTubo(banco, 'galho', q, [[-0.70, 0.25, 0], [0.70, 0.25, 0]], 0.035, 5)

  // Tampo feito de 4 tábuas grossas com folgas
  for (let i = 0; i < 4; i++) {
    const lz = -0.33 + i * 0.22
    addTabua(banco, 'tabua', quadroEm(q, 0, hMesa, lz, rng.faixa(-0.015, 0.015)), 1.62, 0.048, 0.195, { segX: 3, rug: 0.005 })
  }

  // Mapa desenrolado sobre a mesa (cor por vértice: pergaminho, lagoa azul, rota em ocre, X vermelho!)
  const corPapel = hexLin(0xe8d9b0)
  const corBorda = hexLin(0xb89a66)
  const corAgua = hexLin(0x4b7e91)
  const corMarca = hexLin(0xa8382a)
  addGradeCor(panoCor, quadroEm(q, -0.12, hMesa + 0.032, 0.02, 0.08), 10, 8, (u, v) => {
    const lx = (u - 0.5) * 0.92
    const lz = (v - 0.5) * 0.62
    // Pontas levemente enroladas para cima!
    const enr = (u < 0.12 ? Math.pow((0.12 - u) / 0.12, 2) * 0.045 : 0) + (u > 0.88 ? Math.pow((u - 0.88) / 0.12, 2) * 0.05 : 0)
    const ond = sin(u * PI * 3) * 0.006 * sin(v * PI)
    return [lx, enr + ond, lz]
  }, (u, v) => {
    if (u < 0.08 || u > 0.92 || v < 0.08 || v > 0.92) return corBorda
    // Lagoa no meio do mapa
    if (hypot((u - 0.45) * 1.4, (v - 0.52) * 1.8) < 0.24) return corAgua
    // Marca do destino a norte
    if (hypot(u - 0.72, v - 0.28) < 0.08) return corMarca
    return corPapel
  }, { escalaU: 0.92, escalaV: 0.62 })

  // Pedra peso de papel no canto do mapa + caneca de ferro + rolo de corda ao lado
  addTufo(banco, 'barro', quadroEm(q, -0.52, hMesa + 0.06, -0.20), 0.08, 0.05, 0.07, 1.4, 6, 4)
  addCilindroOrg(banco, 'metal', quadroEm(q, 0.50, hMesa + 0.02, 0.22), { rBase: 0.052, rTopo: 0.056, y0: 0, y1: 0.11, lados: 8, aneis: 1 })
  // Espiral de corda enrolada na ponta direita da mesa
  const ptsCorda = []
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * PI * 6
    const rr = 0.05 + (i / 18) * 0.14
    ptsCorda.push([0.52 + cos(a) * rr, hMesa + 0.045 + (i % 3) * 0.012, -0.14 - sin(a) * rr])
  }
  addTubo(banco, 'corda', q, ptsCorda, 0.019, 5)

  colisores.push({ x: mx, z: mz, hx: 0.86, hz: 0.48, rot, y0: yBase - 0.4, y1: yBase + hMesa + 0.05 })
}

/** Varais com bandeirolas desbotadas ligando as barracas e postes (fora da linha da câmera). */
function construirVaraisAcampamento(ctx, ancoras, rng) {
  const { banco, inst } = ctx
  if (ancoras.length < 3) return

  // Poste extra no fundo norte da clareira para fechar um triângulo alto de varais
  const px = -1.6, pz = 30.8
  const yP = chao(px, pz)
  const hP = 3.55
  addCilindroOrg(banco, 'casca', criarQuadro(px, yP, pz), { rBase: 0.10, rTopo: 0.068, y0: -0.35, y1: hP, lados: 7, aneis: 3, tortoX: 0.10, rug: 0.12 })
  const ancNorte = { x: px + 0.10, y: yP + hP - 0.15, z: pz }

  const ligar = (a, b, flecha) => {
    const dist = hypot(b.x - a.x, b.z - a.z)
    const segs = max(6, Math.round(dist))
    const pts = []
    for (let s = 0; s <= segs; s++) {
      const t = s / segs
      pts.push([
        a.x + (b.x - a.x) * t,
        a.y + (b.y - a.y) * t - 4 * flecha * t * (1 - t),
        a.z + (b.z - a.z) * t,
      ])
    }
    addTubo(banco, 'corda', (x, y, z) => [x, y, z], pts, 0.015, 4, { fecharIni: false, fecharFim: false })

    const nB = max(4, Math.min(9, Math.round(dist / 1.15)))
    const ang = atan2(b.x - a.x, b.z - a.z)
    for (let k = 1; k <= nB; k++) {
      const t = k / (nB + 1)
      inst.bandeirinhas.push({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t - 4 * flecha * t * (1 - t),
        z: a.z + (b.z - a.z) * t,
        ry: ang - PI * 0.5,
        sx: rng.faixa(0.82, 1.08),
        sy: rng.faixa(0.80, 1.08),
        sz: 1,
        fase: t * 4.5 + rng.faixa(0, PI * 2),
        vel: rng.faixa(1.4, 2.0),
        amp: rng.faixa(0.14, 0.25),
        cor: rng.item(CORES_BAND_VIGIA),
      })
    }
  }

  // Varal entre barraca 0 e barraca 1 (lado leste), e barraca 1 -> poste norte -> barraca 2
  ligar(ancoras[0], ancoras[1], 0.48)
  ligar(ancoras[1], ancNorte, 0.42)
  ligar(ancNorte, ancoras[2], 0.55)
}

/** Caixotes, remos velhos, cestos/barris na escala do menino (1,16 m) e lenha empilhada. */
function construirAderecosAcampamento(ctx, rng) {
  const { banco, inst, colisores } = ctx

  // Caixotes de madeira (0.42–0.46 m de altura, proporcionais ao menino!)
  const caixotes = [
    { x: 4.5, z: 42.1, rot: 0.35, s: 0.44 },
    { x: 4.95, z: 42.45, rot: -0.22, s: 0.38 },
    { x: 3.4, z: 32.8, rot: 0.65, s: 0.42 },
    { x: -6.1, z: 41.2, rot: -0.48, s: 0.44 },
  ]
  for (let i = 0; i < caixotes.length; i++) {
    const cx = caixotes[i]
    if (!longeDasTrilhas(cx.x, cx.z, 0.45)) continue
    const yS = chao(cx.x, cx.z)
    const q = criarQuadro(cx.x, yS - 0.02, cx.z, cx.rot, 0, 0)
    const L = cx.s * 1.25, H = cx.s, P = cx.s * 0.92
    // Corpo do caixote com tábuas e cantoneiras de madeira (fechado!)
    addTabua(banco, 'tabua', quadroEm(q, 0, H * 0.5, 0), L, H, P, { segX: 2, rug: 0.006 })
    // Molduras externas em relevo
    for (const sy of [0.06, H - 0.06]) {
      addTabua(banco, 'madeira', quadroEm(q, 0, sy, P * 0.5 + 0.015), L + 0.04, 0.06, 0.03, { segX: 1 })
      addTabua(banco, 'madeira', quadroEm(q, 0, sy, -P * 0.5 - 0.015), L + 0.04, 0.06, 0.03, { segX: 1 })
    }
    if (i % 2 === 0) addTufo(banco, 'musgo', quadroEm(q, L * 0.3, H + 0.02, P * 0.2), 0.16, 0.05, 0.14, i * 2, 5, 3)
    colisores.push({ x: cx.x, z: cx.z, hx: L * 0.55, hz: P * 0.55, rot: cx.rot, y0: yS - 0.3, y1: yS + H })
  }

  // Remos velhos encostados perto das barracas 0 e 2
  const remos = [
    { x: 5.5, z: 39.2, ry: -0.8, rx: -0.22 },
    { x: 5.3, z: 39.5, ry: -0.6, rx: -0.28 },
    { x: -6.4, z: 38.6, ry: 1.2, rx: -0.25 },
  ]
  for (const r of remos) {
    const yS = chao(r.x, r.z)
    const qr = criarQuadro(r.x, yS - 0.03, r.z, r.ry, r.rx, 0)
    addCilindroOrg(banco, 'madeira', qr, { rBase: 0.022, rTopo: 0.020, y0: 0, y1: 1.45, lados: 6, aneis: 2 })
    addTabua(banco, 'tabua', quadroEm(qr, 0, 1.68, 0, 0, 0, PI * 0.5), 0.62, 0.15, 0.022, { segX: 2 })
  }

  // Barris e cestos à escala do menino (escala ~0.76) perto das barracas
  const barris = [[6.8, 38.4], [7.3, 37.8], [-6.6, 37.8]]
  for (const [bx, bz] of barris) {
    if (!longeDasTrilhas(bx, bz, 0.4)) continue
    const yS = chao(bx, bz)
    const s = 0.78
    inst.barris.push({ x: bx, y: yS - 0.03, z: bz, ry: rng.faixa(0, PI * 2), sx: s, sy: s, sz: s })
    colisores.push({ x: bx, z: bz, r: 0.30, y0: yS - 0.3, y1: yS + 0.72 })
  }
  const cestos = [[4.2, 34.4], [-6.8, 41.8], [5.8, 42.6]]
  for (const [cx, cz] of cestos) {
    if (!longeDasTrilhas(cx, cz, 0.35)) continue
    const yS = chao(cx, cz)
    const s = 0.76
    inst.cestos.push({ x: cx, y: yS - 0.02, z: cz, ry: rng.faixa(0, PI * 2), sx: s, sy: s, sz: s })
  }

  // Pequena pilha de lenha seca perto da barraca 1
  const lx = 3.8, lz = 36.2
  if (longeDasTrilhas(lx, lz, 0.6)) {
    const yS = chao(lx, lz)
    const q = criarQuadro(lx, yS, lz, 0.45, 0, 0)
    for (let c = 0; c < 3; c++) {
      const n = 3 - c
      for (let i = 0; i < n; i++) {
        const qt = quadroEm(q, (i - (n - 1) * 0.5) * 0.16, 0.07 + c * 0.13, 0, 0, PI * 0.5, 0)
        addCilindroOrg(banco, 'casca', qt, { rBase: 0.07, rTopo: 0.065, y0: -0.32, y1: 0.32, lados: 6, aneis: 1 })
      }
    }
  }

  // Feixes de palha espalhados nas bordas inferiores das barracas (ar de abandono)
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * PI * 2
    const px = 6.4 + cos(a) * rng.faixa(1.1, 1.5)
    const pz = 40.6 - sin(a) * rng.faixa(1.1, 1.5)
    inst.palha.push({
      x: px, y: chao(px, pz) + 0.12, z: pz,
      rx: rng.faixa(0.8, 1.2), ry: a, rz: rng.faixa(-0.3, 0.3),
      sx: 0.75, sy: 0.65, sz: 0.8, cor: rng.item(TONS_PALHA),
    })
  }
}
