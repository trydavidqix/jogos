// Conforto e ritmo da fase 6: o que muda por degrau, as frases da raposa e as descobertas.
import { Guia, indices } from '../conforto/guia.js'
import { caixa, encaixe, resolver } from './jogo.js'
import { BOTAS, CAIXAS, CENOURAS, livre, perto } from './plano.js'
export { retomar, missao, especial } from '../conforto/guia.js'

export const SAVE = 'valdora-v1'
/**
 * perto: esbarrar no rival devolve à casa anterior em vez da largada. passo: velocidade do cavaleiro.
 * alto: no duelo, um toque curto no Espaço também dá o salto inteiro.
 * aviso, investida, joelho: segundos do círculo vermelho, do golpe e de joelhos. pisa: alcance do pulo na cabeça.
 * O 3 é o jogo original.
 */
export const AJUDA = [null,
  { perto: true, alto: true, passo: .75, aviso: 2, investida: .6, joelho: 8, pisa: 1.7 },
  { perto: true, alto: true, passo: .88, aviso: 1.65, investida: .52, joelho: 6.2, pisa: 1.45 },
  { perto: false, alto: false, passo: 1, aviso: 1.35, investida: .44, joelho: 4.8, pisa: 1.24 },
  { perto: false, alto: false, passo: 1.12, aviso: 1.2, investida: .4, joelho: 4.2, pisa: 1.18 },
  { perto: false, alto: false, passo: 1.25, aviso: 1.05, investida: .37, joelho: 3.6, pisa: 1.12 }]

const rua = (j) => j.modo === 'rua', marcos = ['sino', 'grade', 'solta']
export const achados = [
  ['Troco antigo', 'Quem guarda um troco para você?', 'folha', 'perola', (j) => j.feitos.has('mira')],
  ['Cesta cheia', 'O que o rival deixou no tabuleiro?', 'fruto', 'concha', (j) => j.cenouras.size === CENOURAS.length],
  ['Ronrom', 'Do que os gatos gostam?', 'flor', 'patas', (j) => j.eventos.includes('carinho')],
  ['Portão da vila', 'O que ficou atrás de você?', 'trilha', 'madeira', (j, p) => rua(j) && p.z > 25.3],
  ['Canto da feira', 'O que se vende no cantinho da praça?', 'caixa', 'concha', (j, p) => rua(j) && Math.abs(p.x) > 6 && p.z < 6 && p.z > -9],
  ['Amuleto valente', 'Para que serve o amuleto?', 'sol', 'resina', (j) => j.eventos.includes('escudo')],
  ['Duas botas', 'De quem são as botas vazias?', 'cog', 'cristal', (j, p) => rua(j) && j.arco === 1 && perto(p, BOTAS, 1.6)],
  ['Peixe da lua', 'Quem mora no cantinho da calma?', 'lua', 'cristal', () => false],
]
const seta = 'É logo em frente. Eu vou junto!'
const FASE = {
  save: SAVE, titulo: 'Reino de Valdora', ajudas: AJUDA, achados,
  desenhos: ['sino', 'caixa', 'sol', 'arco'], passoDe: (id) => ({ sino: 0, mesa: 0, rival: 0, banca: 1, gatos: 1, cavaleiro: 2 })[id] ?? 3,
  direcoes: { sino: 'F • No meio da praça', mesa: 'Pule nos círculos verdes • Fuja do ×', rival: 'Pule na casa do rival', banca: 'F • Na banca, à esquerda', gatos: 'H • Mostra um lugar', cavaleiro: 'Saia do círculo • Pule quando ele abaixar', arco: 'F • Debaixo do arco' },
  pistas: { sino: 'O que brilha no meio da praça?', mesa: 'Onde o rival vai cair agora?', rival: 'Quem ainda está no tabuleiro?', banca: 'Quem está miando ali perto?', gatos: 'Qual é o gato mais comprido?', cavaleiro: 'Quando o cavaleiro fica baixinho?', arco: 'O que se abriu lá na frente?' },
  juntos: { sino: seta, mesa: 'Eu aponto a casa. Você pula!', rival: 'Eu aponto a casa. Você pula!', banca: seta, gatos: 'Eu mostro o lugar. Você encaixa!', cavaleiro: 'Ele fica abaixado mais tempo. Pule!', arco: seta },
  elogios: { sino: 'Você venceu o rival!', cheia: 'Todo mundo coube!', solta: 'Você soltou o nó!' }, fecha: { sino: 60, cheia: 75, solta: 50 },
  desafio: (j) => !rua(j) && j.modo !== 'cheia',
  // três toques em falso valem por um erro; encher a caixa sem saída também conta
  errou(v, j) {
    let sim = false
    for (const e of j.eventos) {
      if (['mesa', 'banca', 'encaixou', 'cenoura'].includes(e)) v.tortos = 0
      if (['duelo', 'pisada'].includes(e)) v.joelhos = 0
      if (['esbarrou', 'recuo', 'escudo'].includes(e)) sim = true
      if (['invalida', 'apertado'].includes(e) && (v.tortos = (v.tortos ?? 0) + 1) > 2) { v.tortos = 0; sim = true }
      if (e === 'ajoelhado' && (v.joelhos = (v.joelhos ?? 0) + 1) > 2) sim = true
      if (e === 'encaixou') { const cabe = j.modo !== 'gatos' || !!resolver(j.caixa); if (!cabe && !v.preso) sim = true; v.preso = !cabe } else if (['escolheu', 'repor', 'banca'].includes(e)) v.preso = j.modo === 'gatos' && !resolver(j.caixa)
    }
    return sim
  },
  quieto: (j) => j.modo === 'mesa' ? !j.salto && !j.saida : j.modo === 'gatos' || j.modo === 'cheia' || j.mov.noChao,
  cabe: () => true,
  estado(j) {
    const c = j.caixa, cheia = j.modo === 'cheia', ultima = c?.indice === CAIXAS.length - 1
    return {
      feitos: [...j.feitos].filter((f) => f === 'mira' || marcos.includes(f)).concat(cheia && ultima ? ['grade'] : []),
      cenouras: [...j.cenouras], amuleto: j.amuleto, pisadas: j.pisadas,
      caixa: !c || j.feitos.has('grade') || cheia && ultima ? null : cheia ? { i: c.indice + 1, gatos: [] } : { i: c.indice, gatos: c.gatos.map((g) => g && [g.pos, g.vertical]) },
    }
  },
  repor(j, d) {
    const feitos = new Set(d.feitos), n = marcos.filter((m) => feitos.has(m)).length, tem = (m) => marcos.indexOf(m) < n, { x, z } = d.pos
    if (feitos.size !== d.feitos.length || feitos.size !== n + feitos.has('mira') || marcos.some((m) => feitos.has(m) !== tem(m)) || !livre(x, z, feitos)) return false
    if (typeof d.amuleto !== 'boolean' || d.amuleto && !feitos.has('mira') || !indices([d.pisadas], 4) || (d.pisadas === 3) !== tem('solta') || d.pisadas && !tem('grade')) return false
    if (!Array.isArray(d.cenouras) || !d.cenouras.every((c) => CENOURAS.includes(c)) || tem('sino') && new Set(d.cenouras).size !== CENOURAS.length) return false
    let c = null
    if (d.caixa != null) {
      if (!tem('sino') || !indices([d.caixa.i], CAIXAS.length) || !Array.isArray(d.caixa.gatos)) return false
      c = caixa(d.caixa.i)
      for (const [i, g] of d.caixa.gatos.entries()) if (g && !(c.gatos[i] = encaixe(c, i, g[0], !!g[1]))) return false
      if ((c.ativo = c.gatos.indexOf(null)) < 0) return false
    }
    j.feitos = feitos; j.cenouras = new Set(d.cenouras); j.amuleto = d.amuleto; j.pisadas = d.pisadas; j.caixa = tem('grade') ? undefined : c ?? undefined
    if (tem('grade')) j.grade = 1
    if (tem('solta')) { j.arco = 1; Object.assign(j.chefe, { fase: 'livre', z: -24 }) }
    return true
  },
}
export class Passeio extends Guia {
  constructor(jogo, p) { super(jogo, p, FASE) }
  /** Na terceira ajuda a raposa aponta cada jogada e a criança confirma. */
  aplicar() { super.aplicar(); this.jogo.juntos(this.dica >= 3) }
}
