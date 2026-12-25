// Peças costeiras mediterrânicas da Fase 12 — Abismo Esquecido (O Segredo das Oito Ilhas):
// casa(), cipreste(v), oliveira(v), arbusto(v), tufoFlores(v) (<= 500 tris), veleiro(),
// vila(v), cavalete() (devolve também { tela }), gizGrande(cor).
// Silhuetas limpas e cores por vértice com sombra pintada para realçar os 4 estilos.
import {
  Banco12, criarQuadro, quadroEm, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  malhaPeca,
} from './base12.js'

const { sin, cos, PI } = Math

const CAL_A = hexLin(0xf4ead6)
const CAL_B = hexLin(0xd8c9ae)
const TELHA_A = hexLin(0xc85e38)
const TELHA_B = hexLin(0x9a4224)
const PORTADA_AZ = hexLin(0x3c769e)
const PORTADA_VD = hexLin(0x4a7d58)
const MAD_A = hexLin(0x7c502e)
const MAD_B = hexLin(0x52341c)
const CIPR_A = hexLin(0x2c5634)
const CIPR_B = hexLin(0x1f3e26)
const OLIV_A = hexLin(0x6e8b5c)
const OLIV_B = hexLin(0x4e6642)
const ARBU_A = hexLin(0x4b7438)
const ARBU_B = hexLin(0x365428)
const PAPOILA = hexLin(0xd8362e)
const MARGARIDA = hexLin(0xf6f2e4)
const MIOLO_AM = hexLin(0xf0be32)
const MIOLO_ESC = hexLin(0x2c1e1a)
const VELA_CR = hexLin(0xf4ebd6)
const CASCO_AZ = hexLin(0x38668c)

/** 1) casa(): casa mediterrânica (~6,2 x 5,8 x 5,2 m) com telhas, varanda e portadas. */
export function prepararCasa(T, m12) {
  const q0 = criarQuadro(0, 0, 0)
  const b = new Banco12()

  // Corpo rebocado quente (sombra pintada em baixo) + beiral de pedra
  addCaixaBoleada(b, quadroEm(q0, 0, 2.15, 0), 5.6, 4.3, 4.4, 0.14,
    (_nx, ny) => mistCor(CAL_B, CAL_A, ny * 0.45 + 0.55))
  addCaixaBoleada(b, quadroEm(q0, 0, 0.22, 0), 5.8, 0.44, 4.6, 0.08, CAL_B)

  // Telhado em duas águas com fileiras de telhas onduladas
  for (const sz of [-1, 1]) {
    addCaixaBoleada(b, quadroEm(q0, 0, 4.92, sz * 1.25, 0, sz * 0.44, 0), 6.2, 0.24, 2.9, 0.05, TELHA_B)
    for (let k = 0; k < 5; k++) {
      const tx = -2.4 + k * 1.2
      addTuboArcoCor(b, quadroEm(q0, tx, 4.98, sz * 1.25, 0, sz * 0.44, 0),
        [[0, 0.12, -1.35], [0, 0.12, 1.35]], 0.16, 6, () => (k % 2 ? TELHA_A : TELHA_B))
    }
  }
  addTuboArcoCor(b, q0, [[-3.1, 5.56, 0], [3.1, 5.56, 0]], 0.18, 7, () => TELHA_A)

  // Chaminé mediterrânica redonda
  addTuboArcoCor(b, q0, [[1.85, 4.9, -0.7], [1.85, 6.05, -0.7]], [0.28, 0.24], 8, () => CAL_A)
  addCaixaBoleada(b, quadroEm(q0, 1.85, 6.12, -0.7), 0.62, 0.14, 0.62, 0.03, TELHA_A)

  // Porta arqueada e janelas com portadas azuis na frente (+z) e laterais
  addCaixaBoleada(b, quadroEm(q0, -0.95, 1.15, 2.22), 1.05, 2.1, 0.14, 0.04, MAD_A)
  for (const [wx, wy, wz, ry] of [[1.15, 1.55, 2.22, 0], [-1.05, 3.25, 2.22, 0], [1.15, 3.25, 2.22, 0], [2.82, 2.9, 0, PI * 0.5]]) {
    const qw = quadroEm(q0, wx, wy, wz, ry)
    addCaixaBoleada(b, qw, 0.96, 1.12, 0.10, 0.03, MAD_B)
    for (const sx of [-0.66, 0.66]) {
      addCaixaBoleada(b, quadroEm(qw, sx, 0, 0.05, -sx * 0.25), 0.36, 1.10, 0.06, 0.02, PORTADA_AZ)
    }
  }

  // Varanda de madeira na frente (+z = 2,65, y = 2,42 m) com balaústres
  addCaixaBoleada(b, quadroEm(q0, 0.95, 2.42, 2.68), 2.55, 0.16, 0.98, 0.04, MAD_A)
  addCaixaBoleada(b, quadroEm(q0, 0.95, 3.18, 3.12), 2.55, 0.10, 0.10, 0.02, MAD_B)
  for (let i = 0; i < 6; i++) {
    addTuboArcoCor(b, q0, [[-0.20 + i * 0.46, 2.48, 3.12], [-0.20 + i * 0.46, 3.16, 3.12]], 0.04, 5, () => MAD_A)
  }

  const geo = b.construirGeo(T)
  return function criarCasa() {
    const grupo = new T.Group()
    grupo.name = 'fase12-casa'
    grupo.add(malhaPeca(T, geo, m12.fosco, 'casa-malha'))
    return { grupo, atualizar() {} }
  }
}

/** 2) cipreste(v): cipreste mediterrânico esguio em chama (~1,6 x 8,2 m, 3 variações). */
export function prepararCipreste(T, m12) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = [null, null, null]

  function montar(v) {
    if (cache[v]) return cache[v]
    const b = new Banco12()
    const alt = 7.4 + v * 0.95
    addTuboArcoCor(b, q0, [[0, 0, 0], [0.06 * (v - 1), 1.6, 0]], [0.22, 0.16], 7, () => MAD_B)
    // 5 lóbulos afunilados suaves formando a silhueta clássica de cipreste
    const niveis = [
      [0.0, 2.1, 0.78, 1.35],
      [0.08 * (v - 1), 3.6, 0.72, 1.45],
      [-0.06 * (v - 1), 5.1, 0.56, 1.35],
      [0.04, 6.4 + v * 0.5, 0.38, 1.15],
      [0.0, alt - 0.55, 0.20, 0.85],
    ]
    for (let i = 0; i < niveis.length; i++) {
      const [nx, ny, nr, nh] = niveis[i]
      addEsferaArcoCor(b, quadroEm(q0, nx, ny, 0), nr, nh, nr * 0.94,
        (_u, fv) => mistCor(CIPR_A, CIPR_B, fv * 0.7), 9, 6)
    }
    cache[v] = b.construirGeo(T)
    return cache[v]
  }

  return function criarCipreste(v = 0) {
    const idx = ((Math.round(Number(v) || 0) % 3) + 3) % 3
    const grupo = new T.Group()
    grupo.name = `fase12-cipreste-${idx}`
    const m = malhaPeca(T, montar(idx), m12.fosco, 'cipreste-malha')
    grupo.add(m)
    return {
      grupo,
      atualizar(t = 0) {
        const tt = Number.isFinite(t) ? t : 0
        m.rotation.z = sin(tt * 1.1 + idx * 1.7) * 0.025
      },
    }
  }
}

/** 3) oliveira(v): oliveira retorcida com copa arredondada (~4,8 x 4,4 m, 3 variações). */
export function prepararOliveira(T, m12) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = [null, null, null]

  function montar(v) {
    if (cache[v]) return cache[v]
    const b = new Banco12()
    const torto = (v - 1) * 0.28
    addTuboArcoCor(b, q0, [[0, 0, 0], [torto * 0.6, 1.05, 0.12], [torto, 2.05, -0.08]], [0.42, 0.32, 0.26], 8, () => MAD_B)
    const galhos = [
      [[-1.15, 2.95, 0.35], 1.28],
      [[1.22, 2.85, -0.25], 1.22],
      [[0.12, 3.45, 0.08], 1.48],
      [[-0.35, 3.05, -1.05], 1.12],
      [[0.45, 2.95, 1.05], 1.15],
    ]
    for (let i = 0; i < galhos.length; i++) {
      const [p, r] = galhos[i]
      addTuboArcoCor(b, q0, [[torto, 1.92, -0.05], [p[0] * 0.8, p[1] - 0.3, p[2] * 0.8]], [0.16, 0.09], 6, () => MAD_A)
      addEsferaArcoCor(b, quadroEm(q0, p[0] + torto * 0.3, p[1], p[2]), r, r * 0.72, r * 0.94,
        (_u, fv) => mistCor(OLIV_A, OLIV_B, fv * 0.75), 9, 6)
    }
    cache[v] = b.construirGeo(T)
    return cache[v]
  }

  return function criarOliveira(v = 0) {
    const idx = ((Math.round(Number(v) || 0) % 3) + 3) % 3
    const grupo = new T.Group()
    grupo.name = `fase12-oliveira-${idx}`
    grupo.add(malhaPeca(T, montar(idx), m12.fosco, 'oliveira-malha'))
    return { grupo, atualizar() {} }
  }
}

/** 4) arbusto(v): arbusto costeiro arredondado (~1,5 x 1,0 m, 3 variações). */
export function prepararArbusto(T, m12) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = [null, null, null]

  function montar(v) {
    if (cache[v]) return cache[v]
    const b = new Banco12()
    const lobos = [
      [0, 0.44, 0, 0.56, 0.48, 0.54],
      [0.44, 0.34, 0.18, 0.38, 0.34, 0.38],
      [-0.42, 0.36, -0.15, 0.42, 0.36, 0.40],
      [0.08, 0.32, -0.38, 0.36, 0.32, 0.36],
    ]
    for (let i = 0; i < lobos.length; i++) {
      const [x, y, z, rx, ry, rz] = lobos[i]
      addEsferaArcoCor(b, quadroEm(q0, x + (v - 1) * 0.08, y, z), rx, ry, rz,
        (_u, fv) => mistCor(v === 2 ? OLIV_A : ARBU_A, ARBU_B, fv * 0.72), 8, 5)
    }
    cache[v] = b.construirGeo(T)
    return cache[v]
  }

  return function criarArbusto(v = 0) {
    const idx = ((Math.round(Number(v) || 0) % 3) + 3) % 3
    const grupo = new T.Group()
    grupo.name = `fase12-arbusto-${idx}`
    grupo.add(malhaPeca(T, montar(idx), m12.fosco, 'arbusto-malha'))
    return { grupo, atualizar() {} }
  }
}

/** 5) tufoFlores(v): papoilas vermelhas e margaridas brancas (~0,95 x 0,55 m, ~310 tris <= 500!). */
export function prepararTufoFlores(T, m12) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = [null, null, null]

  function montar(v) {
    if (cache[v]) return cache[v]
    const b = new Banco12()
    // 6 flores (3 papoilas + 3 margaridas) com talos leves (~310 triângulos no total)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2 + v * 0.7
      const r = 0.14 + (i % 3) * 0.12
      const h = 0.28 + ((i + v) % 3) * 0.11
      const fx = cos(a) * r, fz = sin(a) * r
      addTuboArcoCor(b, q0, [[fx * 0.4, 0, fz * 0.4], [fx, h, fz]], 0.014, 4, () => ARBU_A, { fecharIni: false, fecharFim: false })
      const ehPapoila = (i + v) % 2 === 0
      if (ehPapoila) {
        addEsferaArcoCor(b, quadroEm(q0, fx, h + 0.02, fz), 0.095, 0.055, 0.095, () => PAPOILA, 6, 3)
        addEsferaArcoCor(b, quadroEm(q0, fx, h + 0.055, fz), 0.036, 0.024, 0.036, () => MIOLO_ESC, 5, 2)
      } else {
        addEsferaArcoCor(b, quadroEm(q0, fx, h + 0.015, fz), 0.092, 0.024, 0.092, () => MARGARIDA, 6, 2)
        addEsferaArcoCor(b, quadroEm(q0, fx, h + 0.036, fz), 0.042, 0.025, 0.042, () => MIOLO_AM, 5, 2)
      }
    }
    cache[v] = b.construirGeo(T)
    return cache[v]
  }

  return function criarTufoFlores(v = 0) {
    const idx = ((Math.round(Number(v) || 0) % 3) + 3) % 3
    const grupo = new T.Group()
    grupo.name = `fase12-flores-${idx}`
    const m = malhaPeca(T, montar(idx), m12.fosco, 'flores-malha')
    grupo.add(m)
    return {
      grupo,
      atualizar(t = 0) {
        const tt = Number.isFinite(t) ? t : 0
        m.rotation.z = sin(tt * 2.0 + idx) * 0.04
      },
    }
  }
}

/** 6) veleiro(): veleiro mediterrânico (~4,6 x 5,4 x 1,9 m) que balança suave nas ondas. */
export function prepararVeleiro(T, m12) {
  const q0 = criarQuadro(0, 0, 0)
  const bCasco = new Banco12()
  const bVela = new Banco12()

  // Casco curvo (base y = 0, proa em +z)
  addTuboArcoCor(bCasco, q0, [
    [0, 0.56, -2.15], [0, 0.44, -0.95], [0, 0.44, 0.85], [0, 0.72, 2.25],
  ], [0.52, 0.92, 0.88, 0.14], 10, (t, g) => (sin(g) > 0.1 ? CAL_A : (t > 0.5 ? CASCO_AZ : PORTADA_AZ)))
  addCaixaBoleada(bCasco, quadroEm(q0, 0, 0.88, -0.15), 1.38, 0.14, 3.05, 0.04, MAD_A)
  // Mastro + verga diagonal (vela latina!)
  addTuboArcoCor(bCasco, q0, [[0, 0.88, 0.15], [0, 5.25, 0.15]], [0.09, 0.055], 7, () => MAD_B)
  addTuboArcoCor(bCasco, q0, [[0, 1.55, -1.75], [0, 5.15, 1.55]], 0.05, 6, () => MAD_A)

  // Vela triangular enfunada pelo vento
  addSuperficieArco(bVela, q0, 8, 8, (u, v) => {
    const z = -1.65 + u * 3.15
    const yTop = 1.65 + u * 3.45
    const y = 1.45 + v * (yTop - 1.45)
    const bojo = sin(u * PI) * sin(v * PI) * 0.48
    return [bojo, y, z]
  }, (_u, v) => mistCor(CAL_B, VELA_CR, v * 0.7 + 0.2), { inverter: false })

  const geoCasco = bCasco.construirGeo(T)
  const geoVela = bVela.construirGeo(T)

  return function criarVeleiro() {
    const grupo = new T.Group()
    grupo.name = 'fase12-veleiro'
    const corpo = new T.Group()
    corpo.add(malhaPeca(T, geoCasco, m12.fosco, 'veleiro-casco'))
    corpo.add(malhaPeca(T, geoVela, m12.pano, 'veleiro-vela'))
    grupo.add(corpo)
    return {
      grupo,
      atualizar(t = 0) {
        const tt = Number.isFinite(t) ? t : 0
        corpo.position.y = sin(tt * 1.35) * 0.10
        corpo.rotation.z = sin(tt * 1.1) * 0.06
        corpo.rotation.x = cos(tt * 0.95) * 0.035
      },
    }
  }
}

/** 7) vila(v): vila costeira ao longe (7 casinhas + torre em penhasco, ~16 x 10 x 12 m). */
export function prepararVila(T, m12) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = [null, null, null]

  function montar(v) {
    if (cache[v]) return cache[v]
    const b = new Banco12()
    // Base rochosa suave
    addEsferaArcoCor(b, quadroEm(q0, 0, 1.2, 0), 7.8, 2.2, 5.8, () => hexLin(0x9a8c76), 10, 5)
    // 7 casinhas coloridas empilhadas na encosta
    const casas = [
      [-4.2, 2.4, 2.1, 2.4, 2.6, 2.0, CAL_A],
      [-1.5, 3.1, 2.4, 2.2, 2.8, 2.2, hexLin(0xf0d8a8)],
      [1.8, 2.6, 2.2, 2.6, 2.4, 2.2, CAL_A],
      [4.5, 2.1, 1.4, 2.2, 2.3, 1.9, hexLin(0xe8ccb0)],
      [-3.2, 3.8, -0.6, 2.5, 3.0, 2.2, CAL_A],
      [2.6, 3.9, -0.8, 2.4, 3.2, 2.2, hexLin(0xf2e2be)],
      [0.2, 4.4, -2.1, 2.8, 2.8, 2.4, CAL_A],
    ]
    for (let i = 0; i < casas.length; i++) {
      const [cx, cy, cz, w, h, d, cor] = casas[i]
      const ry = ((i + v) % 3 - 1) * 0.14
      const qc = quadroEm(q0, cx, cy + h * 0.5, cz, ry)
      addCaixaBoleada(b, qc, w, h, d, 0.08, cor)
      addCaixaBoleada(b, quadroEm(qc, 0, h * 0.5 + 0.24, 0), w + 0.28, 0.42, d + 0.28, 0.08, i % 2 ? TELHA_A : TELHA_B)
    }
    // Torre sineira central (topo ~10 m)
    const tx = (v - 1) * 0.9
    addCaixaBoleada(b, quadroEm(q0, tx, 5.8, -0.4), 2.1, 5.8, 2.1, 0.10, CAL_A)
    addEsferaArcoCor(b, quadroEm(q0, tx, 9.1, -0.4), 1.18, 1.15, 1.18, () => PORTADA_AZ, 9, 5)
    cache[v] = b.construirGeo(T)
    return cache[v]
  }

  return function criarVila(v = 0) {
    const idx = ((Math.round(Number(v) || 0) % 3) + 3) % 3
    const grupo = new T.Group()
    grupo.name = `fase12-vila-${idx}`
    grupo.add(malhaPeca(T, montar(idx), m12.fosco, 'vila-malha'))
    return { grupo, atualizar() {} }
  }
}

/** 8) cavalete(): cavalete de pintor (~1,1 x 1,85 x 0,95 m) com tela em branco devolvida em { tela }. */
export function prepararCavalete(T, m12) {
  const q0 = criarQuadro(0, 0, 0)
  const bMad = new Banco12()
  // 3 pernas inclinadas em tripé + travessa + bandeja de pincéis
  addTuboArcoCor(bMad, q0, [[-0.44, 0, 0.30], [-0.08, 1.82, -0.02]], 0.036, 6, () => MAD_A)
  addTuboArcoCor(bMad, q0, [[0.44, 0, 0.30], [0.08, 1.82, -0.02]], 0.036, 6, () => MAD_A)
  addTuboArcoCor(bMad, q0, [[0, 0, -0.62], [0, 1.78, -0.04]], 0.036, 6, () => MAD_B)
  addCaixaBoleada(bMad, quadroEm(q0, 0, 0.78, 0.20), 0.98, 0.07, 0.14, 0.015, MAD_A)
  // Moldurinha de madeira atrás da tela
  addCaixaBoleada(bMad, quadroEm(q0, 0, 1.24, 0.12, 0, -0.17, 0), 0.94, 0.84, 0.05, 0.015, MAD_B)
  const geoMad = bMad.construirGeo(T)

  // Malha da tela em branco (0,86 x 0,76 m, normal +z, UV 0..1, setIndex em array simples)
  const geoTela = new T.BufferGeometry()
  geoTela.setAttribute('position', new T.Float32BufferAttribute([
    -0.43, -0.38, 0,  0.43, -0.38, 0,  0.43, 0.38, 0,  -0.43, 0.38, 0,
  ], 3))
  geoTela.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
  geoTela.setIndex([0, 1, 2, 0, 2, 3])
  geoTela.computeVertexNormals()
  geoTela.computeBoundingSphere()

  return function criarCavalete() {
    const grupo = new T.Group()
    grupo.name = 'fase12-cavalete'
    grupo.add(malhaPeca(T, geoMad, m12.madeira, 'cavalete-mad'))
    const tela = malhaPeca(T, geoTela, m12.tela.clone(), 'cavalete-tela', false)
    tela.position.set(0, 1.24, 0.155)
    tela.rotation.x = -0.17
    grupo.add(tela)
    return { grupo, tela, atualizar() {} }
  }
}

/** 9) gizGrande(cor): pedaço de giz colorido de 0,5 m a flutuar (0 amarelo, 1 azul, 2 rosa). */
export function prepararGizGrande(T, m12) {
  const q0 = criarQuadro(0, 0, 0)
  const PALETA = [hexLin(0xf5d84c), hexLin(0x5cb4ec), hexLin(0xf07aa6)]
  const PAPEL = hexLin(0xf4efe2)
  const cache = new Map()

  function montar(chave, corLin) {
    if (cache.has(chave)) return cache.get(chave)
    const b = new Banco12()
    // Bastão cilíndrico chanfrado de 0,50 m com pontinha gasta e cinta de papel
    addTuboArcoCor(b, q0, [[0, 0.04, 0], [0, 0.44, 0], [0, 0.54, 0]], [0.068, 0.064, 0.042], 10,
      (t) => (t > 0.16 && t < 0.44 ? PAPEL : corLin))
    const geo = b.construirGeo(T)
    cache.set(chave, geo)
    return geo
  }

  return function criarGizGrande(cor = 0) {
    let chave, corLin
    if (typeof cor === 'number' && cor >= 0 && cor <= 2) {
      chave = `i${cor}`
      corLin = PALETA[Math.round(cor) % 3]
    } else if (typeof cor === 'number') {
      chave = `h${cor}`
      corLin = hexLin(cor)
    } else {
      const c = new T.Color(cor || 0xf5d84c)
      chave = `s${c.getHexString()}`
      corLin = [c.r, c.g, c.b]
    }

    const grupo = new T.Group()
    grupo.name = `fase12-giz-${chave}`
    const malha = malhaPeca(T, montar(chave, corLin), m12.fosco, 'giz-malha')
    malha.rotation.z = 0.24
    grupo.add(malha)

    return {
      grupo,
      atualizar(t = 0) {
        const tt = Number.isFinite(t) ? t : 0
        malha.position.y = 0.22 + sin(tt * 2.4) * 0.12
        malha.rotation.y = tt * 1.35
      },
    }
  }
}
