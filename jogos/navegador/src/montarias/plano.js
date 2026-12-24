// Origem nos pés. A malha usa piso, inclusive sob a água. O limite jogável fica na praia.
export const LADO = 260
export const agua = 0
const { hypot, min, max, sin, cos } = Math
export const ZONAS = {
  terra: { nome: 'Planície dos gigantes', x: -39, z: 32 },
  ar: { nome: 'Ruínas do planalto', x: 0, z: -78 },
  mar: { nome: 'Lagoa funda', x: 54, z: 32, raio: 38 },
}
const ponto = (x, z) => ({ x, z })
const inicio = ponto(-12, 42)
const casas = {
  tirano: ponto(-35, 40), raptor: ponto(-52, 19), estego: ponto(-64, 59),
  gigante: ponto(-85, 6), pterano: ponto(-60, -55), pisto: ponto(33, 60),
  mamute: ponto(-11, 76), couraca: ponto(-21, 12), pegaso: ponto(-16, -72),
  grifo: ponto(29, -82), hipocampo: ponto(19, 32), sagitario: ponto(7, -53),
  'dragao-longo': ponto(58, -56), 'dragao-bronze': ponto(80, -31), riku: ponto(5, -12),
  'baleia-mitica': ponto(89, 32), jubarte: ponto(54, 67), arraia: ponto(54, -3),
}
const provas = [
  ['pedra', -60, 39, ['rugido'], 'Faça a pedra rachada tremer'],
  ['tronco', -22, 61, ['forca'], 'Empurre o tronco'],
  ['fenda', -52, 2, ['corrida', 'voo'], 'Atravesse o vão pelo alto'],
  ['alvo', -21, -54, ['arco', 'alto'], 'Alcance o alvo no alto'],
  ['pira', 35, -56, ['fogo'], 'Acenda a pira'],
  ['coral', 54, 32, ['canto', 'mergulho'], 'Abra a porta de coral'],
].map(([id, x, z, dons, texto]) => ({ id, x, z, dons, texto }))
const petiscos = [
  ['carne', -17, 42], ['folha', -12, 37], ['fruta', -7, 42], ['peixe', -12, 47], ['cristal', -16, 38],
  ['carne', -56, 20], ['folha', -71, 16], ['fruta', -23, -69], ['peixe', 12, 32], ['cristal', 48, -56],
].map(([tipo, x, z]) => ({ tipo, x, z }))
export const LUGARES = {
  inicio, casas, provas, petiscos, seguros: [inicio, ponto(-52, 8), ponto(0, -70), ponto(12, 32)],
  fenda: { x: -52, z: -6, largura: 20, vao: 8 },
}

export const distanciaLago = (x, z) => hypot(x - ZONAS.mar.x, z - ZONAS.mar.z) - ZONAS.mar.raio
const curva = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)
const { fenda } = LUGARES
const borda = (x, z) => max(Math.abs(x - fenda.x) - fenda.largura / 2, Math.abs(z - fenda.z) - fenda.vao / 2)
export function piso(x, z) {
  const d = distanciaLago(x, z)
  if (d < 0) return max(-14, d * .88)
  const planalto = curva((-z - 22 + 4 * sin(x * .065)) / 42)
  const relva = 3.8 + 1.1 * sin(x * .07) * cos(z * .09) + 15 * planalto
  const barranco = .55 + relva * curva((borda(x, z) + 1.8) / 2)
  return min(relva, d * .88, barranco, (125 - hypot(x, z)) * .7)
}
export const fundo = piso
export const noVale = (x, z, raio = 0) => hypot(x, z) + raio <= 121
export const naFenda = (x, z, raio = 0) => borda(x, z) < raio

// Árvores, colunas e provas que ocupam lugar. São sempre as mesmas, para a imagem e a física baterem certo.
export const SOLIDOS = []
const casinhas = new Map(), LADO_CASA = 12
const casa = (x, z) => Math.floor(x / LADO_CASA) * 1000 + Math.floor(z / LADO_CASA)
function por(s) { SOLIDOS.push(s); const k = casa(s.x, s.z); if (!casinhas.has(k)) casinhas.set(k, []); casinhas.get(k).push(s) }
const livre = (x, z, folga) => {
  const longe = (l, d) => l.every(p => hypot(p.x - x, p.z - z) > d + folga)
  return hypot(x, z) < 116 && distanciaLago(x, z) > 6 + folga && borda(x, z) > 7 && Math.abs(x - fenda.x) + max(0, Math.abs(z - fenda.z) - 24) > 11
    && longe(Object.values(casas), 7) && longe(provas, 7) && longe(petiscos, 2.6) && longe(LUGARES.seguros, 7) && longe([inicio], 11)
}
{
  let n = 7
  const sorte = () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  const { templo, estatuas } = { templo: ponto(12, -98), estatuas: [[2, -88], [22, -92], [-8, -62], [18, -66]] }
  por({ tipo: 'templo', ...templo, s: 1.7, a: 0, r: 7.4 })
  for (const [x, z] of estatuas) por({ tipo: 'estatua', x, z, s: 1.15, a: Math.atan2(-x, -70 - z), r: 1 })
  for (let i = 0; i < 7; i++) for (const lado of [-1, 1]) if (livre(lado * 7 + 5, -84 + i * 7.4, -2)) por({ tipo: i % 3 === 1 ? 'colunaPartida' : 'coluna', x: lado * 7 + 5, z: -84 + i * 7.4, s: 1.1, a: i, r: .8 })
  const longeDosOutros = (x, z, d) => SOLIDOS.every(q => hypot(q.x - x, q.z - z) > d + q.r)
  for (let i = 0; i < 2600 && SOLIDOS.length < 210; i++) {
    const x = (sorte() * 2 - 1) * 116, z = (sorte() * 2 - 1) * 116, t = sorte(), alto = z < -44
    const beira = hypot(x, z) > 92, tipo = t < (alto ? .3 : .55) ? 'araucaria' : t < .8 ? 'cicadacea' : 'rocha'
    // A planície fica aberta para correr e a mata fecha na beira da ilha.
    if (!beira && sorte() > .33 || !livre(x, z, 1) || !longeDosOutros(x, z, beira ? 5.4 : 8)) continue
    const s = .8 + sorte() * .55
    por({ tipo, x, z, s, a: sorte() * 6.28, r: tipo === 'araucaria' ? .6 * s : tipo === 'rocha' ? 1.25 * s : .5 * s })
  }
}
for (const [i, r] of [['pedra', 1.5], ['pira', .75], ['alvo', .5]]) por({ tipo: 'prova', ...provas.find(p => p.id === i), prova: i, r })
for (const d of [-1.4, 0, 1.4]) por({ tipo: 'prova', prova: 'tronco', x: -22 + d, z: 61, r: .75 })
/** Provas resolvidas deixam de ocupar o lugar: a pedra partiu, o tronco rolou. */
let abertos = new Set()
export const abrir = feitas => { abertos = feitas }
export function solido(x, z, raio = 0) {
  const i = Math.floor(x / LADO_CASA), j = Math.floor(z / LADO_CASA)
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const s of casinhas.get((i + a) * 1000 + j + b) ?? []) {
    if (hypot(s.x - x, s.z - z) < s.r + raio && !((s.prova === 'pedra' || s.prova === 'tronco') && abertos.has(s.prova))) return true
  }
  return false
}
export function bloqueia(x, z, raio = 0) {
  return !noVale(x, z, raio) || distanciaLago(x, z) < raio || naFenda(x, z, raio) || solido(x, z, raio)
}
