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
]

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

  /** Devolve um clone leve (partilhando geometrias e materiais) pronto para o chão em y = 0. */
  function criar(tipo = 'maca') {
    const chave = prototipos.has(tipo) ? tipo : 'maca'
    const clone = prototipos.get(chave).clone(true)
    clone.name = `item-${chave}`
    return clone
  }

  return { criar, trocasFrutas, prototipos }
}
