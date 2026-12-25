// Conforto e ritmo do Reino: perguntas da raposa, descobertas e gravação. A lógica está em src/conforto/guia.js.
import { Guia } from '../conforto/guia.js'
export { retomar } from '../conforto/guia.js'
export const SAVE = 'reino-v1'
const houve = (t, quer = () => true) => (j) => j.eventos.some((e) => e.tipo === t && quer(e)), lua = ['Peixe da lua', 'Quem mora no cantinho da calma?', 'lua', 'cristal', () => false]
const dormem = (j) => j.reino.fontes.filter((f) => !f.acordada).length
export const FASE = {
  save: SAVE, titulo: 'O Reino', ajudas: [null, {}, {}, {}, {}, {}], desenhos: ['caixa', 'trilha', 'sol'], passoDe: (id) => ({ juntar: 0, cabana: 0, abrir: 1, acordar: 1 })[id] ?? 2,
  cala: () => false, desafio: () => false, andou: () => true, errou: () => false, quieto: () => true, cabe: () => true, estado: (j) => j.estado(), repor: (j, d) => j.repor(d),
  direcoes: { juntar: 'Clique num tronco ou numa pedra', cabana: 'Escolha a cabana e clique na terra', abrir: 'Clique num letreiro no mar', acordar: 'Clique numa fonte que dorme', melhorar: 'Abra as melhorias', etapa: 'Clique no Grande Farol', livre: 'O reino é seu' },
  pistas: { juntar: 'O que está faltando para a próxima obra?', cabana: 'Quem podia trabalhar por você?', abrir: 'Que coisas combinam com a adivinha?', acordar: 'O que esta terra tem de diferente?', melhorar: 'Qual das duas ajuda mais agora?', etapa: 'De que o Farol precisa?', livre: 'Dá para o caminho ficar mais curto?' },
  juntos: { abrir: 'Abra o letreiro e peça uma dica.', acordar: 'Peça uma dica na carta da terra.', juntar: 'Apanhe um, eu olho o próximo!' },
  elogios: { abriu: 'Uma terra nova!', etapa: 'O Farol cresceu!', festa: 'O Grande Farol acendeu!' }, fecha: {},
  achados: [
    ['Primeira terra', 'O que há debaixo da neblina?', 'trilha', 'cristal', houve('abriu')],
    ['Bom dia, fonte', 'Como se acorda quem dorme?', 'sol', 'folhas', houve('acordou')],
    ['Terra desperta', 'Dá para acordar todas de uma vez?', 'flor', 'concha', (j) => [...j.reino.abertas].some((t) => { const l = j.dela(t); return l.length > 0 && l.every((f) => f.acordada) })],
    ['Time completo', 'E se houver um de cada ofício?', 'raposa', 'madeira', (j) => new Set(j.reino.ajudantes.map((a) => a.oficio)).size === 4],
    ['Seis terras', 'Até onde vai o reino?', 'arco', 'bolhas', (j) => j.reino.abertas.size === 6],
    ['Ninguém dorme', 'O que acontece quando tudo acorda?', 'certo', 'cristal', (j) => j.reino.abertas.size === 6 && !dormem(j)],
    ['Luz no mar', 'Quem acende o Grande Farol?', 'cog', 'cristal', (j) => j.reino.farol >= 6], lua],
}
export class Governo extends Guia { constructor(jogo, p) { super(jogo, p, FASE) } }
