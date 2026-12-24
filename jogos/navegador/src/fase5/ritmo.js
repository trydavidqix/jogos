// Conforto e ritmo da fase 5: o que muda por degrau, as frases da raposa e as descobertas.
import { Guia, indices } from '../conforto/guia.js'
import { ARCO, CONCHINHAS, FIM, INICIO, LANTERNA, TENAZ, TESOUROS, TORRE, VOLTAS, fuga } from './plano.js'
export { retomar, missao, especial } from '../conforto/guia.js'

export const SAVE = 'forte-v1'
/**
 * corre: velocidade da fuga (1 = original). aviso: segundos de sombra antes do tentáculo.
 * tropeco: segundos em que um segundo tropeção deixa o polvo apanhar. presa e pisa: tempo e largura da pinça presa.
 * O 3 é o jogo original.
 */
export const AJUDA = [null,
  { corre: .8, aviso: 1.6, tropeco: 1.6, presa: 5, pisa: 1.75 },
  { corre: .9, aviso: 1.35, tropeco: 2.8, presa: 4, pisa: 1.5 },
  { corre: 1, aviso: 1.1, tropeco: 4, presa: 3.2, pisa: 1.32 },
  { corre: 1.05, aviso: 1, tropeco: 5, presa: 2.8, pisa: 1.25 },
  { corre: 1.12, aviso: .92, tropeco: 6, presa: 2.4, pisa: 1.2 }]

const { hypot, abs } = Math, dist = (a, b) => hypot(a.x - b.x, a.z - b.z), chegada = fuga(FIM)
const naTorre = (j) => j.modo === 'pe' && j.feitos.has('torre'), correndo = (j) => j.modo === 'fuga'
export const achados = [
  ['Concha da vila', 'O que brilha perto das casas?', 'gota', 'perola', (j) => j.conchinhas.size > 0],
  ['Colar completo', 'Quantas conchas a vila esconde?', 'caixa', 'perola', (j) => j.conchinhas.size === CONCHINHAS.length],
  ['Tesouro no ar', 'O que flutua em cima dos buracos?', 'lua', 'cristal', (j) => [...j.tesouros].some((i) => TESOUROS[i].alto > 1.2)],
  ['Pulo dobrado', 'Dá para pular de novo no ar?', 'folha', 'pulo', (j) => correndo(j) && !j.corrida.duplo],
  ['Sombra vazia', 'O que acontece se você sai da sombra?', 'sol', 'madeira', (j) => correndo(j) && j.eventos.some((e) => e.tipo === 'golpe')],
  ['Vista da baía', 'O que se vê da beira da torre?', 'arco', 'cristal', (j, p) => naTorre(j) && dist(p, TORRE) > TORRE.r - 2 && [chegada, ARCO, LANTERNA, TENAZ].every((q) => dist(p, q) > 3.5)],
  ['Olho no olho', 'Quem mora dentro da muralha?', 'chifre', 'pinca', (j, p) => naTorre(j) && dist(p, TENAZ) < 4.4],
  ['Peixe da lua', 'Quem mora no cantinho da calma?', 'lua', 'cristal', () => false],
]
const marcos = ['molinete', 'torre', 'lanterna', 'solta'], seta = 'Siga a seta. Eu vou junto!'
const FASE = {
  save: SAVE, titulo: 'Forte da Ressaca', ajudas: AJUDA, achados,
  desenhos: ['caixa', 'peixe', 'sol', 'chifre', 'arco'], passoDe: (id) => ({ molinete: 0, fuga: 1, lanterna: 2, pinca: 3 })[id] ?? 4,
  direcoes: { molinete: 'F • Na ponta do cais', fuga: 'Siga a raposa • Fuja da sombra', lanterna: 'F • Perto da lanterna', pinca: 'Espere ela prender • Pule em cima', arco: 'F • Debaixo do arco' },
  pistas: { molinete: 'O que dá para girar no cais?', fuga: 'O que a raposa faz primeiro?', lanterna: 'O que está apagado na torre?', pinca: 'Quando a pinça fica parada?', arco: 'O que abriu na muralha?' },
  juntos: { molinete: seta, fuga: 'Eu vou na frente. Faça como eu!', lanterna: seta, pinca: 'A pinça fica presa mais tempo. Pule!', arco: seta },
  elogios: { torre: 'Você escapou do polvo!', solta: 'Você soltou o nó!' }, fecha: { torre: 120, solta: 45 },
  desafio: (j) => correndo(j) || j.feitos.has('lanterna') && j.pisadas < 3,
  // conta quando o polvo apanha, e na torre quando a pinça já prendeu duas vezes sem ninguém pular
  errou(v, j) {
    let sim = false
    for (const { tipo } of j.eventos) {
      if (tipo === 'inicio' || tipo === 'pisada') v.pincas = 0
      if (tipo === 'agarra') sim = true
      if (tipo === 'pinca' && (v.pincas = (v.pincas ?? 0) + 1) > 2) sim = true
    }
    return sim
  },
  andou: (j) => j.modo !== 'pe',
  // apanhado, o convite aparece quando o tentáculo já o está a pousar
  quieto: (j) => j.agarrado ? j.agarrado.t > .74 : j.modo === 'pe' && !j.retorno && j.mov.noChao,
  parte: (j) => j.modo === 'fuga' ? 'Pronto para correr?' : '',
  estado: (j) => ({ feitos: marcos.filter((m) => j.feitos.has(m)), volta: j.corrida.volta, pisadas: j.pisadas, conchinhas: [...j.conchinhas], tesouros: [...j.tesouros] }),
  repor(j, d) {
    const n = marcos.findIndex((m) => !d.feitos.includes(m)), feitos = n < 0 ? marcos.length : n, tem = (m) => marcos.indexOf(m) < feitos
    if (d.feitos.length !== feitos || !indices(d.conchinhas, CONCHINHAS.length) || !indices(d.tesouros, TESOUROS.length)) return false
    if (!indices([d.volta], VOLTAS.length) || !indices([d.pisadas], 4) || tem('solta') !== (d.pisadas === 3) || d.pisadas && !tem('lanterna')) return false
    if (tem('torre') !== d.pos.z < 0 || !tem('molinete') && (d.volta || d.tesouros.length) || !feitos && !d.conchinhas.length) return false
    j.conchinhas = new Set(d.conchinhas); j.tesouros = new Set(d.tesouros); j.pisadas = d.pisadas
    if (!tem('molinete')) return true
    j.feitos.add('molinete').add('acorda'); j.iniciarCorrida(tem('torre') ? VOLTAS.length - 1 : d.volta)
    if (!tem('torre')) { d.pos = { ...INICIO, y: j.mov.piso(INICIO.x, INICIO.z) }; return true }
    j.corrida.s = FIM; j.perseguir(0); marcos.forEach((m) => { if (tem(m)) j.feitos.add(m) })
    // o nó solta-se outra vez à vista, para o arco abrir
    if (tem('solta')) { j.polvo.humor = 'calmo'; j.origemSolta = { ...j.polvo }; j.pinca.fase = 'sobe' }
    return true
  },
}
export class Passeio extends Guia { constructor(jogo, p) { super(jogo, p, FASE) } }
