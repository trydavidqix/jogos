// Conforto e ritmo da fase 1: o que muda por degrau, as frases da raposa e as descobertas.
// A lógica comum está em src/conforto/guia.js.
import { Guia, indices } from '../conforto/guia.js'
import { ARGOLAS, BARRACA, CASCATA, PALCO, PEDRAS, VENTO, altura } from './plano.js'
export { retomar, missao, especial } from '../conforto/guia.js'

export const SAVE = 'porto-v1'
/** Alcance e força da ajuda ao saltar para uma pedra, e raio das argolas. O 3 é o jogo original. vizinha: só puxa para a pedra ao lado. */
export const AJUDA = [null, { alcance: 2, puxa: 4.4, argola: 2.6, vizinha: true }, { alcance: 1.75, puxa: 3.3, argola: 2.2, vizinha: true }, { alcance: 1.55, puxa: 2.4, argola: 1.9 }, { alcance: 1.35, puxa: 1.8, argola: 1.75 }, { alcance: 1.15, puxa: 1.2, argola: 1.6 }]

const perto = (p, a, d) => Math.hypot(p.x - a.x, p.z - a.z) < d
export const achados = [
  ['Toco gigante', 'O que se vê do alto da praça?', 'arco', 'madeira', (j, p) => j.mov.noChao && perto(p, PALCO, PALCO.r) && p.y > altura(PALCO.x, PALCO.z) + PALCO.h - .1],
  ['Banca do porto', 'Onde se guardam os peixes?', 'peixe', 'terra', (j, p) => perto(p, BARRACA, 3.6)],
  ['Areia do porto', 'Onde a mata acaba?', 'sol', 'areia', (j, p) => p.x < -34 && p.z > 30],
  ['Quatro pedras', 'Dá para pisar em todas?', 'gota', 'pedra', (j) => j.pedras.size === PEDRAS.length],
  ['Cascata', 'De onde vem o riacho?', 'gota', 'poca', (j, p) => p.y < 6 && perto(p, CASCATA, 6)],
  ['Vento quente', 'O que empurra a asa?', 'folha', 'asa', (j, p) => j.mov.asa && VENTO.some((v) => perto(p, v, v.r))],
  ['Colar de luz', 'Quantas argolas brilham?', 'trilha', 'aro', (j) => j.argolas.size === ARGOLAS.length],
  ['Peixe da lua', 'Quem mora no cantinho da calma?', 'lua', 'cristal', () => false],
]
const passos = ['raposa', 'pedras', 'raizes', 'cristal'], naTravessia = (j) => j.objetivo.id === 'pedras' && j.pedras.size > 0
const FASE = {
  save: SAVE, titulo: 'Jardim das Marés', ajudas: AJUDA, achados,
  desenhos: ['raposa', 'gota', 'folha', 'sol', 'arco'], passoDe: (id) => { const i = passos.indexOf(id); return i < 0 ? 4 : i },
  direcoes: { raposa: 'Pare no meio da praça', pedras: 'Espaço • Uma pedra de cada vez', raizes: '↑ Contra as raízes', cristal: 'Perto do cristal', mirante: 'Espaço, e outra vez no ar', planar: 'Siga as argolas', volta: 'De volta à praça' },
  pistas: { raposa: 'E se você ficar bem quietinho?', pedras: 'E se você parar em cada pedra antes de pular?', raizes: 'O que será que dá para escalar?', cristal: 'Viu alguma coisa brilhando?', mirante: 'O que a asa faz no ar?', planar: 'Para onde apontam as argolas?', volta: 'Lembra onde a raposa sentou?' },
  elogios: { raposa: 'Ela confiou em você!', pedras: 'Você atravessou o riacho!', raizes: 'Você chegou lá em cima!', cristal: 'Você acordou o cristal!', pouso: 'Que voo!' },
  cala: (tipo, j) => tipo === 'pouso' && !j.voou, fecha: { pedras: 25 }, desafio: naTravessia,
  // cair das pedras para a água; andar no riacho por gosto não conta
  errou(v, j) { const m = j.mov, molhou = m.molhado && !v.naAgua && naTravessia(j); v.naAgua = m.molhado || (v.naAgua && !m.noChao); return molhou },
  estado: (j) => ({ argolas: [...j.argolas], voou: j.voou }),
  repor(j, d) {
    if (!d.feitos.every((f) => passos.includes(f)) || !indices(d.argolas, ARGOLAS.length) || !d.feitos.length && !d.argolas.length) return false
    j.feitos = new Set(d.feitos); j.argolas = new Set(d.argolas); j.voou = !!d.voou; return true
  },
}
export class Passeio extends Guia { constructor(jogo, p) { super(jogo, p, FASE) } }
