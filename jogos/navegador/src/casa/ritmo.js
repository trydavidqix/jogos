// Conforto e ritmo da casa: ajuda por degrau, frases da raposa e descobertas. A lógica está em src/conforto/guia.js.
import { Guia, indices } from '../conforto/guia.js'
import { CASAS, guardar } from './ilhas.js'
import { PARTES } from './jogo.js'
export { retomar } from '../conforto/guia.js'

export const SAVE = guardar('porto')
/** apanha: distância a que se apanha um item; morde: segundos a mais ou a menos até o peixe morder. O 3 é o jogo original. */
export const AJUDA = [null, { apanha: 1.3, morde: -1 }, { apanha: 1, morde: -.5 }, { apanha: .8, morde: 0 }, { apanha: .7, morde: .4 }, { apanha: .6, morde: .8 }]
export const achados = [
  ['Varanda da frente', 'O que há no alto da escada?', 'arco', 'madeira', (j, p) => p.y > 2.6 && p.z < -3.2 && p.z > -7.6],
  ['Mesa das lagostas', 'Quem está com fome no deck?', 'fruto', 'bolhas', (j) => j.feitos.has('lagostas')],
  ['Ponta da areia', 'Onde a ilhota acaba?', 'sol', 'areia', (j, p) => p.x > 17.5],
  ['Pés na água', 'Até onde dá pé?', 'gota', 'poca', (j) => j.mov.fundo > 6],
  ['Primeiro peixe', 'Quem morde a boia?', 'peixe', 'saltoMar', (j) => j.eventos.some((e) => e.tipo === 'pescou')],
  ['Seis pratos', 'Quantas receitas cabem no caderno?', 'fruto', 'cristal', (j) => j.mochila.receitas.length === 6],
  ['Noite na ilha', 'O que muda depois de dormir?', 'lua', 'noite', (j) => j.mochila.noite && j.feitos.has('cama')],
  ['Peixe da lua', 'Quem mora no cantinho da calma?', 'lua', 'cristal', () => false],
]
const passo = { lagostas: 0, juntar: 1, cozinhar: 2, bau: 3, cama: 4 }
const FASE = {
  save: SAVE, titulo: 'Casa do Porto', ajudas: AJUDA, achados, desenhos: ['raposa', 'fruto', 'gota', 'caixa', 'lua'], passoDe: (id) => passo[id] ?? 5,
  direcoes: { lagostas: 'Dê a volta até o deck de trás', juntar: 'Passe perto para apanhar', cozinhar: 'F • Na panela', bau: 'F • No baú da sala', cama: 'F • Na cama' },
  pistas: { lagostas: 'Quem está com fome atrás da casa?', juntar: 'O que as lagostas mostraram no balão?', cozinhar: 'O que combina com o que elas mostraram?', bau: 'Onde se guarda o que sobrou?', cama: 'O que muda depois de uma noite?' },
  juntos: { cozinhar: 'Uma bolinha acesa é um ingrediente certo!', juntar: 'Siga a seta comigo!' },
  elogios: { lagostas: 'Elas estavam à sua espera!', prato: 'Que cheiro bom!', bau: 'Tudo guardado!', cama: 'Bom descanso!', pescou: 'Que peixão!', fim: 'Você descobriu todos os pratos!' },
  fecha: { prato: 60 }, desafio: (j) => j.objetivo.id === 'cozinhar',
  errou: (v, j) => j.eventos.some((e) => e.tipo === 'mistura' && e.motivo === 'mistura'), quieto: (j) => j.mov.noChao && !j.pesca.fase,
  estado: (j) => ({ levados: j.itens.filter((i) => i.levado).map((i) => i.i), visita: j.mochila.visitas, efeitos: [...j.efeitos.ativos].map(([e, t]) => [e, +t.toFixed(1)]) }),
  repor(j, d) {
    if (!d.feitos.every((f) => PARTES.includes(f)) || !indices(d.levados, j.lugares.length)) return false
    j.feitos = new Set(d.feitos); j.semear(d.visita === j.mochila.visitas ? d.levados : []); j.efeitos.repor(d.efeitos); return true
  },
}
/** As casas das ilhas partilham o passeio do Porto, com o guardião de cada uma à espera do prato. */
export function faseDe(id) {
  const c = CASAS[id]; if (!c) return FASE
  return {
    ...FASE, save: guardar(id), titulo: c.titulo,
    achados: [
      ['Visita com fome', c.pergunta, 'raposa', 'bolhas', (j) => j.feitos.has('lagostas')],
      ['Só daqui', 'O que cresce nesta ilha e em mais nenhuma?', 'fruto', 'concha', (j) => j.eventos.some((e) => e.tipo === 'item' && e.item === c.ingrediente)],
      ['Prato da ilha', 'O que combina com o que só existe aqui?', 'fruto', 'cristal', (j) => j.receitas.every((r) => j.mochila.receitas.includes(r.id))],
      ['Volta inteira', 'O que há atrás da casa?', 'trilha', 'madeira', (j) => j.lados.size === 4],
      ['Baú de viagem', 'Para onde vai o que se guarda aqui?', 'caixa', 'madeira', (j) => j.feitos.has('bau')],
      ['Noite na ilha', 'O que muda depois de dormir?', 'lua', 'noite', (j) => j.mochila.noite && j.feitos.has('cama')],
      ['Torta das ilhas', 'E se três ilhas coubessem numa panela?', 'sol', 'cristal', (j) => j.mochila.receitas.includes('ilhas')],
      ['Peixe da lua', 'Quem mora no cantinho da calma?', 'lua', 'cristal', () => false],
    ],
    direcoes: { ...FASE.direcoes, lagostas: 'Chegue perto do fogão', bau: 'F • No baú' },
    pistas: { ...FASE.pistas, lagostas: c.pergunta, juntar: 'O que apareceu no balão?', cozinhar: `O que combina com ${c.ingrediente === 'tamara' ? 'tâmara' : c.ingrediente}?` },
    elogios: { ...FASE.elogios, lagostas: 'Era você que faltava!', fim: 'O prato da ilha é seu!' },
  }
}
export class Passeio extends Guia { constructor(jogo, p) { super(jogo, p, faseDe(jogo.ilha)) } }
