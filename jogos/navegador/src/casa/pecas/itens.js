// Fábrica de itens coletáveis da casa do Porto das Velas (O Segredo das Oito Ilhas):
// itens.criar(tipo) devolve um Object3D leve (clone partilhando geometria e material) para os 10 tipos:
// maca, banana, melancia, abacaxi, coco, peixe, carne, tempero, concha, madeira.
import {
  BancoMalhas, criarQuadro, quadroEm,
  addTabua, addTubo, addCilindroOrg, addTufo,
  geoPeixe, geoFruta,
} from '../../fase1/aldeia/base.js'
import { umaCoxa } from './separar.js'
import { normalizarModelo, extrairNosComMalha } from './carregador.js'

const { sin, cos, max, PI } = Math

export const TIPOS_ITEM = [
  'maca', 'banana', 'melancia', 'abacaxi', 'coco',
  'peixe', 'carne', 'tempero', 'concha', 'madeira',
  'alga', 'queijo', 'cogumelo', 'pimenta', 'amora', 'nuvem', 'tamara',
]

const ITENS_ILHAS = ['alga', 'queijo', 'cogumelo', 'pimenta', 'amora', 'nuvem', 'tamara']

// Regras de correspondência de nomes (PT/EN) para extrair as 5 frutas de frutas.glb
const REGRAS_FRUTA = [
  { tipo: 'maca', alt: 0.16, exato: /(^|[^e])apple|maca/i, parecido: /pear|peach|plum|cherry|tomato|persimmon|berry|pomegranate/i },
  { tipo: 'banana', alt: 0.20, exato: /banana|plantain/i, parecido: /corn|pepper|chilli|lemon|mango|papaya/i },
  { tipo: 'melancia', alt: 0.28, exato: /watermelon.?2|melancia/i, parecido: /melon|cantaloupe|pumpkin|squash|gourd/i },
  { tipo: 'abacaxi', alt: 0.27, exato: /pineapple|abacaxi|ananas/i, parecido: /dragon|papaya|mango|pear|strawberry|avocado/i },
  { tipo: 'coco', alt: 0.20, exato: /coconut.?4|coco(?!a|n)/i, parecido: /kiwi|avocado|orange|cocoa|pomegranate|lime|nut|lemon/i },
]

function limparTexto(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

/** Constrói fallback fosco pintado à mão caso algum GLB opcional não tenha carregado. */
function criarItemReserva(T, tipo, mats) {
  const q0 = criarQuadro(0, 0, 0)
  const b = new BancoMalhas()
  const grp = new T.Group()
  grp.name = `item-prot-${tipo}`

  if (tipo === 'concha') {
    // Concha espiralada costeira (mat fosco creme/barro, ~0,22 m)
    const pts = []
    const raios = []
    for (let i = 0; i <= 12; i++) {
      const u = i / 12
      const a = u * PI * 2.4
      const rEsp = 0.015 + u * 0.085
      pts.push([cos(a) * rEsp, 0.04 + u * 0.07, sin(a) * rEsp])
      raios.push(0.012 + u * 0.052)
    }
    addTubo(b, 'concha', q0, pts, raios, 8, { rug: 0.08, seed: 2.4 })
    addTufo(b, 'barro', quadroEm(q0, 0.06, 0.075, 0.02), 0.055, 0.042, 0.045, 3.1, 7, 4)
    grp.add(b.finalizar(T, mats).grupo)
  } else if (tipo === 'madeira') {
    // Feixe de 3 tábuas irregulares de madeira à deriva amarradas com corda (~0,30 m)
    addTabua(b, 'tabua', quadroEm(q0, 0, 0.032, -0.045, 0.06), 0.32, 0.052, 0.082, { segX: 3, rug: 0.008, seed: 1.4 })
    addTabua(b, 'madeira', quadroEm(q0, 0.01, 0.034, 0.048, -0.05), 0.30, 0.054, 0.082, { segX: 3, rug: 0.008, seed: 2.8 })
    addTabua(b, 'tabua', quadroEm(q0, -0.01, 0.086, 0.0, 0.03, 0, 0.04), 0.31, 0.050, 0.085, { segX: 3, rug: 0.008, seed: 4.1 })
    for (const sx of [-0.075, 0.075]) {
      addTubo(b, 'corda', q0, [
        [sx, 0.008, -0.095], [sx, 0.115, -0.065], [sx, 0.118, 0.065], [sx, 0.008, 0.095], [sx, 0.008, -0.095],
      ], 0.012, 5, { fecharIni: false, fecharFim: false })
    }
    grp.add(b.finalizar(T, mats).grupo)
  } else if (tipo === 'tempero') {
    // Frasquinho de barro com rolha de cortiça e cordel (~0,22 m)
    addCilindroOrg(b, 'barro', q0, { rBase: 0.062, rTopo: 0.036, y0: 0, y1: 0.165, lados: 9, aneis: 3, barriga: 0.020, rug: 0.04, seed: 5.2 })
    addCilindroOrg(b, 'corda', q0, { rBase: 0.028, rTopo: 0.032, y0: 0.165, y1: 0.205, lados: 7, aneis: 1 })
    addTubo(b, 'vermelhoGasto', q0, [[-0.042, 0.135, 0], [0, 0.135, 0.044], [0.042, 0.135, 0], [0, 0.135, -0.044], [-0.042, 0.135, 0]], 0.011, 5)
    grp.add(b.finalizar(T, mats).grupo)
  } else if (tipo === 'peixe') {
    const gP = geoPeixe(T)
    const mP = new T.Mesh(gP, mats.azulGasto)
    mP.scale.setScalar(0.85)
    mP.position.y = 0.06
    grp.add(mP)
  } else if (tipo === 'carne') {
    addTufo(b, 'vermelhoGasto', quadroEm(q0, 0, 0.08, 0), 0.11, 0.075, 0.085, 2.1, 8, 5)
    addTubo(b, 'creme', q0, [[-0.14, 0.08, 0], [0.14, 0.08, 0]], 0.022, 6)
    grp.add(b.finalizar(T, mats).grupo)
  } else if (tipo === 'banana') {
    addTubo(b, 'ocre', q0, [[-0.09, 0.03, 0], [-0.02, 0.09, 0.01], [0.06, 0.12, 0], [0.11, 0.08, -0.01]], [0.014, 0.034, 0.032, 0.012], 7)
    grp.add(b.finalizar(T, mats).grupo)
  } else if (tipo === 'melancia') {
    addTufo(b, 'folha', quadroEm(q0, 0, 0.12, 0), 0.15, 0.12, 0.12, 1.8, 10, 6)
    grp.add(b.finalizar(T, mats).grupo)
  } else if (tipo === 'abacaxi') {
    addCilindroOrg(b, 'ocre', q0, { rBase: 0.072, rTopo: 0.065, y0: 0, y1: 0.19, lados: 9, aneis: 3, barriga: 0.022, rug: 0.08, seed: 3.3 })
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2
      addTubo(b, 'folha', q0, [[0, 0.18, 0], [cos(a) * 0.06, 0.27, sin(a) * 0.06]], [0.024, 0.008], 5)
    }
    grp.add(b.finalizar(T, mats).grupo)
  } else if (tipo === 'coco') {
    addTufo(b, 'madeiraEscura', quadroEm(q0, 0, 0.095, 0), 0.098, 0.095, 0.094, 4.1, 9, 6)
    grp.add(b.finalizar(T, mats).grupo)
  } else {
    // maca
    const gF = geoFruta(T)
    const mF = new T.Mesh(gF, mats.vermelhoGasto)
    mF.scale.setScalar(1.15)
    mF.position.y = 0.085
    addTubo(b, 'madeiraEscura', q0, [[0, 0.155, 0], [0.015, 0.195, 0]], 0.008, 4)
    grp.add(mF, b.finalizar(T, mats).grupo)
  }

  return grp
}

/** Cria materiais foscos pintados à mão próprios dos 7 ingredientes das outras ilhas. */
function criarMatsItensIlha(T) {
  const fosco = (cor, opt = {}) => new T.MeshStandardMaterial({
    color: cor,
    roughness: opt.roughness ?? 0.88,
    metalness: 0.0,
    emissive: opt.emissive ?? cor,
    emissiveIntensity: opt.emissiveIntensity ?? 0.16,
    side: opt.side ?? T.FrontSide,
  })
  return {
    alga: fosco(0x2f7d58, { roughness: 0.82, side: T.DoubleSide }),
    algaCl: fosco(0x5da870, { roughness: 0.80 }),
    queijo: fosco(0xeab848, { roughness: 0.84 }),
    queijoCasca: fosco(0xc48228, { roughness: 0.90 }),
    queijoFuro: fosco(0xaa6c1e, { roughness: 0.92 }),
    cogumeloChapeu: fosco(0xb84632, { roughness: 0.86 }),
    pimenta: fosco(0xc83024, { roughness: 0.72, emissiveIntensity: 0.18 }),
    amora: fosco(0x3b2458, { roughness: 0.78 }),
    amoraCl: fosco(0x523676, { roughness: 0.76 }),
    nuvem: fosco(0xf6f1e6, { roughness: 0.94, emissive: 0xffecc4, emissiveIntensity: 0.24 }),
    tamara: fosco(0x884420, { roughness: 0.78 }),
  }
}

/** Constrói geometria de fatia triangular arredondada de queijo (setIndex em array simples). */
function criarGeoFatiaQueijo(T) {
  const r = 0.185, h = 0.125, ang = 0.72, seg = 8
  const pos = [], uv = [], idx = []
  const cx = -0.055, cz = 0
  // Vértices base (y=0) e topo (y=h): 0 = ponta, 1..seg+1 = arco traseiro
  const addAnel = (y) => {
    const off = pos.length / 3
    pos.push(cx, y, cz); uv.push(0, 0)
    for (let i = 0; i <= seg; i++) {
      const a = -ang * 0.5 + (i / seg) * ang
      const x = cx + cos(a) * r
      const z = cz + sin(a) * r
      pos.push(x, y, z)
      uv.push(i / seg, 1)
    }
    return off
  }
  const b0 = addAnel(0.004)
  const t0 = addAnel(h)
  // Fundo (-Y) e topo (+Y)
  for (let i = 1; i <= seg; i++) {
    idx.push(b0, b0 + i, b0 + i + 1)
    idx.push(t0, t0 + i + 1, t0 + i)
  }
  // Lateral direita (ponta -> início arco) e esquerda (fim arco -> ponta)
  idx.push(b0, t0, t0 + 1, b0, t0 + 1, b0 + 1)
  idx.push(b0 + seg + 1, t0 + seg + 1, t0, b0 + seg + 1, t0, b0)
  // Casca curva traseira
  for (let i = 1; i <= seg; i++) {
    idx.push(b0 + i, t0 + i, t0 + i + 1, b0 + i, t0 + i + 1, b0 + i + 1)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  return geo
}

/** Constrói cada um dos 7 novos ingredientes das outras ilhas (0,15 a 0,30 m, base em y = 0). */
function criarItemIlha(T, tipo, mats, matsExtra) {
  const q0 = criarQuadro(0, 0, 0)
  const b = new BancoMalhas()
  const todosMats = { ...mats, ...matsExtra }
  const grp = new T.Group()
  grp.name = `item-prot-${tipo}`

  if (tipo === 'alga') {
    // Alga marinha ondulada (5 fitas/ramos saindo de um pezinho + 4 bolhinhas de ar, ~0,24 m)
    addTufo(b, 'madeiraEscura', quadroEm(q0, 0, 0.024, 0), 0.052, 0.026, 0.048, 1.7, 7, 4)
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * PI * 2 + 0.3
      const ca = cos(a), sa = sin(a)
      const alt = 0.17 + (i % 3) * 0.036
      const alc = 0.065 + (i % 2) * 0.025
      addTubo(b, i % 2 === 0 ? 'alga' : 'algaCl', q0, [
        [ca * 0.015, 0.02, sa * 0.015],
        [ca * alc * 0.55 - sa * 0.024, alt * 0.42, sa * alc * 0.55 + ca * 0.024],
        [ca * alc * 0.85 + sa * 0.022, alt * 0.78, sa * alc * 0.85 - ca * 0.022],
        [ca * alc * 1.15, alt, sa * alc * 1.15],
      ], [0.018, 0.028, 0.022, 0.008], 6, { rug: 0.12, seed: 10 + i })
      if (i < 4) {
        addTufo(b, 'algaCl', quadroEm(q0, ca * alc * 0.62, alt * 0.52, sa * alc * 0.62), 0.018, 0.016, 0.018, 2.2 + i, 6, 4)
      }
    }
    grp.add(b.finalizar(T, todosMats).grupo)
  } else if (tipo === 'queijo') {
    // Fatia de queijo dourado com casca de cera e furinhos redondos (~0,22 m)
    const mQueijo = new T.Mesh(criarGeoFatiaQueijo(T), matsExtra.queijo)
    mQueijo.name = 'item-queijo-fatia'
    grp.add(mQueijo)
    // Casca traseira um pouco mais escura e furinhos esculpidos dos dois lados e em cima
    addTubo(b, 'queijoCasca', q0, [
      [0.118, 0.064, -0.065], [0.132, 0.064, 0], [0.118, 0.064, 0.065],
    ], 0.018, 6)
    const furos = [
      [0.02, 0.068, 0.036, 0.022], [0.065, 0.042, 0.052, 0.018], [0.055, 0.092, 0.046, 0.015],
      [0.025, 0.058, -0.036, 0.021], [0.072, 0.082, -0.054, 0.017],
      [0.038, 0.126, 0.006, 0.022], [0.085, 0.126, -0.018, 0.016],
    ]
    for (let i = 0; i < furos.length; i++) {
      const [fx, fy, fz, fr] = furos[i]
      addTufo(b, 'queijoFuro', quadroEm(q0, fx, fy, fz), fr, fr * 0.85, fr * 0.85, 3.1 + i, 7, 4)
    }
    grp.add(b.finalizar(T, todosMats).grupo)
  } else if (tipo === 'cogumelo') {
    // Cogumelo da floresta com chapéu pintado com bolinhas creme + cogumelinho ao lado (~0,22 m)
    addTubo(b, 'creme', q0, [[0, 0, 0], [0.012, 0.075, 0.006], [0, 0.145, 0]], [0.042, 0.034, 0.030], 8, { rug: 0.06, seed: 4.1 })
    addTufo(b, 'cogumeloChapeu', quadroEm(q0, 0, 0.155, 0), 0.105, 0.068, 0.102, 2.3, 10, 6)
    addCilindroOrg(b, 'creme', q0, { rBase: 0.088, rTopo: 0.078, y0: 0.118, y1: 0.136, lados: 10, aneis: 1 })
    const pintas = [
      [0.045, 0.200, 0.032, 0.019], [-0.048, 0.195, 0.038, 0.017], [0.005, 0.218, -0.025, 0.020],
      [-0.058, 0.175, -0.035, 0.016], [0.062, 0.174, -0.028, 0.016], [0.012, 0.184, 0.074, 0.015],
    ]
    for (let i = 0; i < pintas.length; i++) {
      const [px, py, pz, pr] = pintas[i]
      addTufo(b, 'creme', quadroEm(q0, px, py, pz), pr, pr * 0.72, pr, 5.1 + i, 6, 4)
    }
    // Cogumelinho brotando junto à base
    addTubo(b, 'creme', q0, [[0.068, 0, 0.048], [0.078, 0.055, 0.052]], [0.020, 0.015], 6)
    addTufo(b, 'cogumeloChapeu', quadroEm(q0, 0.080, 0.068, 0.054), 0.046, 0.030, 0.045, 6.2, 8, 5)
    grp.add(b.finalizar(T, todosMats).grupo)
  } else if (tipo === 'pimenta') {
    // Pimenta vulcânica vermelha curvada com cálice e cabinho verde (~0,23 m)
    addTubo(b, 'pimenta', q0, [
      [-0.085, 0.078, 0], [-0.035, 0.054, 0.012], [0.028, 0.042, 0.014],
      [0.084, 0.064, 0.006], [0.118, 0.112, -0.004],
    ], [0.042, 0.046, 0.038, 0.022, 0.006], 9, { rug: 0.05, seed: 7.2 })
    // Cálice verde abraçando a base e cabinho curvado
    addTufo(b, 'folha', quadroEm(q0, -0.094, 0.086, 0), 0.036, 0.044, 0.042, 3.4, 8, 5)
    addTubo(b, 'folha', q0, [[-0.102, 0.095, 0], [-0.132, 0.135, -0.006], [-0.120, 0.168, -0.012]], [0.014, 0.010, 0.008], 6)
    grp.add(b.finalizar(T, todosMats).grupo)
  } else if (tipo === 'amora') {
    // Amora silvestre (16 bolinhas roxas em cacho cônico + roseta verde no topo, ~0,18 m)
    const camadas = [
      { y: 0.042, r: 0.044, n: 6, b: 0.034 },
      { y: 0.088, r: 0.048, n: 6, b: 0.034 },
      { y: 0.130, r: 0.030, n: 4, b: 0.028 },
    ]
    for (let c = 0; c < camadas.length; c++) {
      const cam = camadas[c]
      for (let i = 0; i < cam.n; i++) {
        const a = (i / cam.n) * PI * 2 + c * 0.52
        addTufo(b, (i + c) % 2 === 0 ? 'amora' : 'amoraCl',
          quadroEm(q0, cos(a) * cam.r, cam.y, sin(a) * cam.r), cam.b, cam.b * 0.96, cam.b, 8.1 + c * 7 + i, 7, 5)
      }
    }
    addTufo(b, 'amora', quadroEm(q0, 0, 0.075, 0), 0.052, 0.064, 0.052, 9.2, 7, 5)
    // Coroinha de 5 folhinhas no topo
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * PI * 2
      addTubo(b, 'folha', q0, [[0, 0.155, 0], [cos(a) * 0.052, 0.168, sin(a) * 0.052]], [0.016, 0.006], 5)
    }
    addTubo(b, 'folha', q0, [[0, 0.155, 0], [0.008, 0.188, 0]], [0.009, 0.007], 5)
    grp.add(b.finalizar(T, todosMats).grupo)
  } else if (tipo === 'nuvem') {
    // Nuvem comestível fofa de 7 volumes macios + 3 estrelinhas douradas (~0,26 m)
    const fofos = [
      [0, 0.088, 0, 0.086, 0.068, 0.074],
      [-0.078, 0.066, 0.008, 0.064, 0.052, 0.060],
      [0.080, 0.068, -0.006, 0.066, 0.054, 0.062],
      [-0.042, 0.118, -0.012, 0.058, 0.050, 0.055],
      [0.044, 0.114, 0.014, 0.056, 0.048, 0.054],
      [0, 0.056, 0.052, 0.054, 0.044, 0.046],
      [0, 0.058, -0.050, 0.054, 0.044, 0.046],
    ]
    for (let i = 0; i < fofos.length; i++) {
      const [nx, ny, nz, rx, ry, rz] = fofos[i]
      addTufo(b, 'nuvem', quadroEm(q0, nx, ny, nz), rx, ry, rz, 11.2 + i * 2.1, 8, 5)
    }
    for (const [sx, sy, sz] of [[-0.062, 0.142, 0.032], [0.058, 0.146, -0.020], [0.006, 0.160, 0.028]]) {
      addTufo(b, 'ocre', quadroEm(q0, sx, sy, sz), 0.014, 0.014, 0.014, 4.4, 5, 4)
    }
    grp.add(b.finalizar(T, todosMats).grupo)
  } else {
    // tamara: raminho dourado com cacho de 5 tâmaras carameladas (~0,22 m)
    addTubo(b, 'ocre', q0, [[-0.09, 0.12, 0], [-0.02, 0.135, 0.01], [0.06, 0.105, -0.01]], [0.012, 0.010, 0.008], 6)
    const frutos = [
      [-0.055, 0.048, 0.025, 0.2], [0.002, 0.052, 0.042, -0.15],
      [0.058, 0.046, 0.012, 0.3], [-0.022, 0.050, -0.038, -0.25],
      [0.035, 0.048, -0.035, 0.18],
    ]
    for (let i = 0; i < frutos.length; i++) {
      const [tx, ty, tz, rot] = frutos[i]
      addTubo(b, 'corda', q0, [[tx * 0.7, 0.115, tz * 0.5], [tx, ty + 0.042, tz]], [0.006, 0.008], 5)
      addTufo(b, 'corda', quadroEm(q0, tx, ty + 0.040, tz), 0.018, 0.010, 0.018, 12.1 + i, 6, 4)
      addTufo(b, 'tamara', quadroEm(q0, tx, ty, tz, rot, 0.25, 0), 0.028, 0.046, 0.028, 14.3 + i, 8, 5)
    }
    grp.add(b.finalizar(T, todosMats).grupo)
  }

  return grp
}

/**
 * Monta os protótipos normalizados dos 10 itens coletáveis (partilhando geometria e material).
 * Devolve `{ criar(tipo), trocasFrutas, prototipos }`.
 */
export function criarFabricaItens(T, glbs, mats) {
  const prototipos = new Map()
  const trocasFrutas = []

  // 1. Extrai e casa as 5 frutas a partir de frutas.glb (15 nós)
  const nosFrutas = extrairNosComMalha(glbs.frutas)
  const usados = new Set()

  // Mede o nome normalizado de cada nó de fruta
  const infoFrutas = nosFrutas.map((no, idx) => ({
    no,
    idx,
    nomeOrig: no.name || `fruta_${idx}`,
    nomeLimpo: limparTexto(no.name),
  }))

  // Primeira passagem: busca por nome exato (PT/EN)
  const casados = new Map()
  for (const reg of REGRAS_FRUTA) {
    const achado = infoFrutas.find((f) => !usados.has(f.idx) && reg.exato.test(f.nomeLimpo))
    if (achado) {
      usados.add(achado.idx)
      casados.set(reg.tipo, { info: achado, trocada: false })
    }
  }

  // Segunda passagem: se alguma fruta faltar no pacote, escolhe a mais parecida entre as restantes
  for (const reg of REGRAS_FRUTA) {
    if (casados.has(reg.tipo)) continue
    let achado = infoFrutas.find((f) => !usados.has(f.idx) && reg.parecido.test(f.nomeLimpo))
    if (!achado) achado = infoFrutas.find((f) => !usados.has(f.idx))
    if (achado) {
      usados.add(achado.idx)
      casados.set(reg.tipo, { info: achado, trocada: true })
      trocasFrutas.push({ pedida: reg.tipo, usada: achado.nomeOrig })
    }
  }

  for (const reg of REGRAS_FRUTA) {
    const m = casados.get(reg.tipo)
    if (m) {
      const norm = normalizarModelo(T, m.info.no, reg.alt, {
        nome: `item-${reg.tipo}`,
        clonar: true,
        porMaior: reg.tipo === 'banana',
      })
      prototipos.set(reg.tipo, norm.grupo)
    } else {
      prototipos.set(reg.tipo, criarItemReserva(T, reg.tipo, mats))
    }
  }

  // 2. Peixe e carne (dos GLBs próprios, ou fallback fosco se falharem)
  if (glbs.peixe) {
    prototipos.set('peixe', normalizarModelo(T, glbs.peixe, 0.25, { nome: 'item-peixe', clonar: true, porMaior: true }).grupo)
  } else {
    prototipos.set('peixe', criarItemReserva(T, 'peixe', mats))
  }

  if (glbs.carne) {
    prototipos.set('carne', normalizarModelo(T, umaCoxa(T, glbs.carne), 0.26, { nome: 'item-carne', clonar: true, porMaior: true }).grupo)
  } else {
    prototipos.set('carne', criarItemReserva(T, 'carne', mats))
  }

  // 3. Tempero (tenta frasco de utensilios.glb; se não achar, usa frasquinho de barro próprio)
  const nosUtens = extrairNosComMalha(glbs.utensilios)
  const frascoUt = nosUtens.find((n) => /(jar|bottle|spice|salt|pepper|pot|jug|frasco|pote)/i.test(limparTexto(n.name)))
  if (frascoUt) {
    prototipos.set('tempero', normalizarModelo(T, frascoUt, 0.22, { nome: 'item-tempero', clonar: true }).grupo)
  } else {
    prototipos.set('tempero', criarItemReserva(T, 'tempero', mats))
  }

  // 4. Concha e madeira (originais em estilo pintado à mão fosco)
  prototipos.set('concha', criarItemReserva(T, 'concha', mats))
  prototipos.set('madeira', criarItemReserva(T, 'madeira', mats))

  // 5. Sete ingredientes próprios das outras ilhas (0,15 a 0,30 m, estilo pintado fosco)
  const matsExtra = criarMatsItensIlha(T)
  for (const tipoIlha of ITENS_ILHAS) {
    prototipos.set(tipoIlha, criarItemIlha(T, tipoIlha, mats, matsExtra))
  }

  /** Devolve um clone leve (partilhando geometrias e materiais) pronto para o chão em y = 0. */
  function criar(tipo = 'maca') {
    const chave = prototipos.has(tipo) ? tipo : 'maca'
    const clone = prototipos.get(chave).clone(true)
    clone.name = `item-${chave}`
    return clone
  }

  return { criar, trocasFrutas, prototipos }
}
