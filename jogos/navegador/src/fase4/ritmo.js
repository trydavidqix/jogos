// Conforto e ritmo da fase 4: o que muda por degrau, as frases da raposa e as descobertas.
import { Guia, indices } from '../conforto/guia.js'
import { ARGOLAS, CATAVENTOS, CONCHAS, MIRANTE, MOVEIS, RELOGIO, TORROES, altura } from './plano.js'
export { retomar, missao, especial } from '../conforto/guia.js'

export const SAVE = 'moinho-v1'
/**
 * chega: quanto demoram as traças a pousar (1 = original). mira: abertura da pontaria, em graus.
 * freio e para: quanto cada traça trava o trem e quanto três o travam (1 = pára). cava e pa: rapidez e raio da pá.
 * argola: distância a que uma argola conta. O 3 é o jogo original.
 */
export const AJUDA = [null,
  { chega: 1.6, mira: 24, freio: .15, para: .6, cava: 2.6, pa: 1.3, argola: 2.6 },
  { chega: 1.25, mira: 18, freio: .22, para: .8, cava: 2.1, pa: 1.2, argola: 2.2 },
  { chega: 1, mira: 14, freio: .3, para: 1, cava: 1.65, pa: 1.08, argola: 1.9 },
  { chega: .88, mira: 11, freio: .3, para: 1, cava: 1.65, pa: 1, argola: 1.75 },
  { chega: .78, mira: 9, freio: .33, para: 1, cava: 1.65, pa: .95, argola: 1.6 }]

const { hypot, abs } = Math, voa = (j) => j.modo === 'aviao'
export const achados = [
  ['Moinho de papel', 'O que gira com o vento?', 'folha', 'aro', (j) => j.cataventos.size > 0],
  ['Torrão de açúcar', 'O que flutua pela cozinha?', 'caixa', 'cristal', (j) => j.torroes.size > 0],
  ['Por baixo da mesa', 'O avião cabe debaixo da mesa?', 'arco', 'madeira', (j) => voa(j) && abs(j.aviao.x - MOVEIS.mesa.x) < MOVEIS.mesa.hx && abs(j.aviao.z - MOVEIS.mesa.z) < MOVEIS.mesa.hz && j.aviao.y < MOVEIS.mesa.y0],
  ['Relógio da cozinha', 'Que horas são lá no alto?', 'sino', 'bronze', (j) => voa(j) && hypot(j.aviao.x - RELOGIO.x, j.aviao.y - RELOGIO.y, j.aviao.z - RELOGIO.z) < 5.5],
  ['Colar do vento', 'Quantas argolas brilham no céu?', 'trilha', 'aro', (j) => j.argolas.size === ARGOLAS.length],
  ['Praia florida', 'O que nasce por onde a água passa?', 'flor', 'concha', (j) => j.conchas.includes(1)],
  ['Pé no mar', 'Até onde vai a areia?', 'gota', 'poca', (j, p) => !voa(j) && j.mov.molhado && p.z < -50 && altura(p.x, p.z) < 0],
  ['Peixe da lua', 'Quem mora no cantinho da calma?', 'lua', 'cristal', () => false],
]
const marcos = ['aviao', 'cozinha', 'praia', 'pa', 'nascente', 'roda'], seta = 'Siga a seta. Eu vou junto!'
const FASE = {
  save: SAVE, titulo: 'Enseada da Lua', ajudas: AJUDA, achados,
  desenhos: ['trilha', 'caixa', 'folha', 'gota', 'lua'], passoDe: (id) => ({ moinho: 0, aviao: 1, mirante: 2, farol: 4 })[id] ?? 3,
  direcoes: { moinho: 'Pela trilha, até a porta', aviao: 'Segure F • Mire na traça', mirante: 'Espaço, e outra vez no ar', pa: 'F • Perto da pá', nascente: 'Segure F • Comece na água', concha: 'Segure F • Da água até a concha', farol: 'F • Perto do farol' },
  pistas: { moinho: 'Para onde vai a trilha?', aviao: 'Qual traça está travando o trem?', mirante: 'O que a asa faz no ar?', pa: 'O que dá para usar nesta areia?', nascente: 'De onde a água pode sair?', concha: 'Onde foi que a água parou?', farol: 'O que falta brilhar?' },
  juntos: { moinho: seta, aviao: 'As traças vão mais devagar. Vamos!', pa: seta, nascente: 'A pá ficou maior. Cave comigo!', concha: 'A pá ficou maior. Cave comigo!', farol: seta },
  elogios: { cozinha: 'Você salvou o trem!', roda: 'A água chegou em todas as conchas!', farol: 'O farol viu você!' },
  fecha: { cozinha: 100, roda: 70 }, desafio: (j) => voa(j) || j.feitos.has('nascente') && !j.feitos.has('roda'),
  // conta quando a terceira traça pousa e prende o trem, e de novo a cada 15 s com ele preso
  errou(v, j) {
    if (!voa(j) || j.tracas.filter((q) => q.estado === 'pousa').length < 3) { v.preso = 0; return false }
    if (v.preso && j.tempo - v.preso < 15) return false
    v.preso = j.tempo; return true
  },
  andou: (j) => voa(j) && !j.tracas.some((q) => q.estado === 'pousa'),
  quieto: (j) => !j.retorno && (voa(j) || j.mov.noChao && !j.cavando),
  cabe: (j, p) => abs(altura(p.x, p.z) - p.y) < 1.2 && !j.mov.bloqueado(p.x, p.z, p.y),
  estado: (j) => ({ feitos: marcos.filter((m) => j.feitos.has(m)), cataventos: [...j.cataventos], argolas: [...j.argolas], torroes: [...j.torroes], entregues: j.trem.entregues, conchas: j.conchas.flatMap((c, i) => c === 1 ? [i] : []), areia: j.feitos.has('nascente') ? j.canais.guardar() : '' }),
  repor(j, d) {
    const tem = (id) => d.feitos.includes(id), n = marcos.findIndex((m) => !tem(m)), feitos = n < 0 ? marcos.length : n
    // os marcos são uma corrente: não pode faltar nenhum no meio. A praia pode vir antes da pá, nunca ao contrário.
    if (new Set(d.feitos).size !== feitos || d.feitos.length !== feitos) return false
    if (!indices(d.cataventos, CATAVENTOS.length) || !indices(d.argolas, ARGOLAS.length) || !indices(d.torroes, TORROES.length) || !indices(d.conchas, CONCHAS.length)) return false
    if (!Number.isInteger(d.entregues) || d.entregues < 0 || d.entregues > 3 || tem('cozinha') !== (d.entregues === 3) || !tem('aviao') && d.entregues) return false
    if (tem('roda') !== (new Set(d.conchas).size === CONCHAS.length) || d.conchas.length && !tem('nascente') || !tem('cozinha') && d.pos.z < MIRANTE.z || !feitos && !d.cataventos.length) return false
    if (tem('nascente') && !j.canais.repor(d.areia)) return false
    j.feitos = new Set(d.feitos); j.cataventos = new Set(d.cataventos); j.argolas = new Set(d.argolas); j.torroes = new Set(d.torroes); j.trem.entregues = d.entregues
    j.conchas = CONCHAS.map((_, i) => d.conchas.includes(i) ? 1 : 0)
    if (tem('cozinha')) j.pas = j.porta = 1; else if (tem('aviao')) j.vaga()
    return true
  },
}
export class Passeio extends Guia { constructor(jogo, p) { super(jogo, p, FASE) } }
