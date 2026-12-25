// Conforto e ritmo de A Minha Ilha: perguntas da raposa, descobertas e gravação. A lógica está em src/conforto/guia.js.
import { Guia } from '../conforto/guia.js'
export { retomar } from '../conforto/guia.js'
export const SAVE = 'ilha-v1'
const houve = (t) => (j) => j.eventos.some((e) => e.tipo === t), lua = ['Peixe da lua', 'Quem mora no cantinho da calma?', 'lua', 'cristal', () => false]
export const FASE = {
  save: SAVE, titulo: 'A Minha Ilha', ajudas: [null, {}, {}, {}, {}, {}], desenhos: ['caixa', 'raposa', 'trilha'], passoDe: (id) => ({ casa: 0, pedidos: 1 })[id] ?? 2,
  cala: () => false, desafio: () => false, andou: () => true, errou: () => false, quieto: () => true, cabe: () => true, estado: (j) => j.estado(), repor: (j, d) => j.repor(d),
  direcoes: { casa: 'Clique na terra e segure', pedidos: 'Clique na carinha de um vizinho', livre: 'Que forma ainda não experimentou?', visitar: 'F • Perto de um vizinho', recado: 'De quem a pista está falando?' },
  pistas: { casa: 'Onde um vizinho novo ia gostar de morar?', pedidos: 'O que ele pediu que a casa ainda não tem?', livre: 'Quais adivinhas ainda estão fechadas?', visitar: 'Quem quer conversar?', recado: 'Olhe as casas: qual combina com a pista?' },
  juntos: { casa: 'Uma casa aqui e outra ali!', pedidos: 'Abra o cartão e peça uma dica.', recado: 'Suba e olhe a ilha de cima!' },
  elogios: { descobriu: 'Uma peça secreta!', entregou: 'Você achou a casa certa!', festa: 'A ilha inteira está feliz!' }, fecha: {},
  achados: [
    ['Primeira peça', 'O que nasce quando a forma é certa?', 'cog', 'cristal', (j) => j.ilha.descobertas.size > 0],
    ['Pé na areia', 'Como é a ilha vista de baixo?', 'trilha', 'concha', (j) => j.feitos.has('desceu1')],
    ['Seis peças', 'Quantas formas secretas há?', 'arco', 'madeira', (j) => j.ilha.descobertas.size >= 6],
    ['Carteiro', 'Quem leva um recado sem nome?', 'folha', 'folhas', houve('entregou')],
    ['Casa cheia', 'Cabem oito vizinhos aqui?', 'raposa', 'bolhas', (j) => j.ilha.vizinhos.filter((v) => v.casa >= 0).length === 8],
    ['Todos contentes', 'E se ninguém precisar mudar?', 'sol', 'cristal', (j) => j.ilha.vizinhos.length === 8 && j.ilha.vizinhos.every((v) => v.contente)],
    ['As doze', 'Já resolveu todas as adivinhas?', 'certo', 'cristal', (j) => j.ilha.descobertas.size >= 12], lua],
}
export class Passeio extends Guia { constructor(jogo, p) { super(jogo, p, FASE) } }
