// Conforto e ritmo dos olhos de bicho: ajuda por degrau, perguntas da raposa e descobertas. A lógica está em src/conforto/guia.js.
import { Guia } from '../conforto/guia.js'
import { AJUDA as A1 } from './abelha.js'
import { AJUDA as A2 } from './esquilo.js'
import { AJUDA as A3 } from './peixe.js'
export { retomar } from '../conforto/guia.js'

export const guardar = (b) => `olhos-${b}-v1`
const lua = ['Peixe da lua', 'Quem mora no cantinho da calma?', 'lua', 'cristal', () => false], houve = (t) => (j) => j.eventos.some((e) => e.tipo === t)
const comum = { cala: () => false, desafio: () => true, quieto: () => true, cabe: (j, p) => !j.mov.bloqueado(p.x, p.z, p.y), estado: (j) => j.estado(), repor: (j, d) => j.repor(d), errou: (v, j) => j.eventos.some((e) => e.tipo === 'errado') }
export const FASES = {
  abelha: {
    ...comum, save: guardar('abelha'), titulo: 'Olhos de abelha', ajudas: A1, desenhos: ['raposa', 'flor', 'gota', 'sol', 'sino'], passoDe: (id) => ({ dancar: 0, colher: 1, voltar: 2, achar: 3, ensinar: 4 })[id] ?? 5,
    direcoes: { dancar: 'Pare em frente ao favo e olhe', colher: 'Conte os abanos e ache o sol', voltar: 'Entre na colmeia', achar: 'Siga a seta', ensinar: 'F • Em frente ao favo' },
    pistas: { dancar: 'O que a irmã está tentando dizer?', colher: 'Se "para cima" é o sol, para onde ela apontou?', voltar: 'Quem espera pelo néctar?', achar: 'Que flores ninguém viu ainda?', ensinar: 'De que lado do sol ficavam as flores?' },
    juntos: { colher: 'Vou com você: siga a seta!', ensinar: 'Lembra do caminho? Sol para cima, e vire a dança.' },
    elogios: { viu: 'Você leu a dança!', nectar: 'Que doce!', mel: 'O favo ficou mais cheio!', achou: 'Um campo novo!', fim: 'Agora você também ensina!' }, fecha: { mel: 90 },
    achados: [
      ['Voo de sol', 'O que o céu mostra aos olhos de abelha?', 'sol', 'cristal', (j) => j.sentido > .9 && j.mov.olha > .5],
      ['Alvo escondido', 'O que as flores só mostram às abelhas?', 'flor', 'concha', houve('nectar')],
      ['Três abanos', 'Até onde vai a dança mais comprida?', 'trilha', 'cristal', (j) => j.ronda > 2],
      ['Volta alta', 'Como é a clareira vista de cima?', 'arco', 'madeira', (j, p) => p.y > j.altura(p.x, p.z) + 6],
      ['Flor vazia', 'O que acontece com uma flor já visitada?', 'flor', 'folhas', houve('vazia')],
      ['Professora', 'Quem dança quando você descobre?', 'raposa', 'bolhas', (j) => j.modo === 'ensinar'],
      ['Favo cheio', 'Quanto mel cabe aqui?', 'gota', 'cristal', (j) => j.terminada], lua],
  },
  esquilo: {
    ...comum, save: guardar('esquilo'), titulo: 'Olhos de esquilo', ajudas: A2, desenhos: ['fruto', 'caixa', 'arco', 'folha'], passoDe: (id) => ({ apanhar: 0, esconder: 1, toca: 2, lembrar: 3 })[id] ?? 4,
    direcoes: { apanhar: 'Corra para um tronco e suba', esconder: 'F no montinho, com o gaio distraído', toca: 'Suba pelo tronco do meio', lembrar: 'Procure os seus marcos' },
    pistas: { apanhar: 'Que galho leva até ela?', esconder: 'Para onde o gaio está olhando?', toca: 'Onde dorme um esquilo?', lembrar: 'Ao lado do que você escondeu?' },
    juntos: { esconder: 'Cave um buraco vazio: o gaio vai lá ver!', lembrar: 'Siga a seta comigo!' },
    elogios: { guardou: 'Escondida! Guarde o lugar na cabeça.', enganou: 'Ele caiu no truque!', folhas: 'As folhas caíram. Onde estavam?', certo: 'Que memória!', fim: 'Barriga cheia até a primavera!' }, fecha: { guardou: 50, certo: 30 },
    achados: [
      ['Lá em cima', 'O que se vê do galho mais alto?', 'arco', 'madeira', (j, p) => p.y > 4],
      ['Voo de esquilo', 'Dá para saltar de um galho?', 'folha', 'folhas', (j, p) => j.mov.estado === 'ar' && p.y > 2.4],
      ['Truque do buraco', 'E se o buraco estiver vazio?', 'raposa', 'bolhas', houve('enganou')],
      ['De memória', 'Consegue sem o faro?', 'fruto', 'cristal', (j) => j.eventos.some((e) => e.tipo === 'certo') && j.sentido < .1],
      ['Os dez marcos', 'Quantos marcos tem a clareira?', 'trilha', 'cristal', (j) => (j.vistos ??= new Set(), j.montePerto >= 0 && j.vistos.add(j.montePerto), j.vistos.size === 10)],
      ['Faro', 'A que cheira uma bolota?', 'gota', 'concha', (j) => j.sentido > .9 && j.monte >= 0 && j.cheiro(j.monte) > .4],
      ['Outono', 'O que cai quando o esquilo dorme?', 'folha', 'folhas', (j) => j.lembrar], lua],
  },
  peixe: {
    ...comum, save: guardar('peixe'), titulo: 'Olhos de peixe', ajudas: A3, desenhos: ['peixe', 'lua', 'gota'], passoDe: (id) => ({ amigos: 0, lanterna: 1, concha: 2 })[id] ?? 3,
    direcoes: { amigos: 'Segure V e sinta as ondas', lanterna: 'Vão todos juntos até ele', concha: 'Entrem quando ela abrir' },
    pistas: { amigos: 'Quem bate duas vezes e espera?', lanterna: 'O que parece um cardume bem junto?', concha: 'Quando é que a concha respira?' },
    juntos: { amigos: 'Este é amigo: siga a seta!', lanterna: 'Todos juntos somos maiores!' },
    elogios: { juntou: 'Mais um no cardume!', fim: 'O cardume está em casa!' }, fecha: { juntou: 45 },
    achados: [
      ['Mar de ondas', 'O que se sente quando não se vê?', 'gota', 'bolhas', (j) => j.sentido > .9],
      ['Primeiro amigo', 'Quem bate duas vezes?', 'peixe', 'bolhas', houve('juntou')],
      ['Beliscão', 'Quem bate sem regra?', 'fruto', 'concha', houve('errado')],
      ['Estátua', 'Quem fica parado some?', 'lua', 'cristal', (j) => (j.escapou ??= { v: false }, j.eventos.some((e) => e.tipo === 'voltar') && (j.escapou.v = false), j.lanterna.procura > .5 ? (j.escapou.v = true, false) : j.escapou.v && j.lanterna.procura < .1)],
      ['Cama de anémona', 'Quem faz cócegas e protege?', 'flor', 'bolhas', (j, p) => j.anemonas.some((a) => Math.hypot(p.x - a.x, p.y - a.y, p.z - a.z) < 1)],
      ['Cinco e eu', 'Quantos fazem um peixão?', 'peixe', 'cristal', (j) => j.cardume.length === 5],
      ['Boa noite', 'O que faz um gigante com sono?', 'lua', 'noite', (j) => j.feitos.has('lanterna')], lua],
  },
}
export class Passeio extends Guia { constructor(jogo, p) { super(jogo, p, FASES[jogo.bicho]) } }
