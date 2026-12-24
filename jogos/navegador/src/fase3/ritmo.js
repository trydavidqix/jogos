// Conforto e ritmo da fase 3: o que muda por degrau, as frases da raposa e as descobertas.
import { Guia, indices } from '../conforto/guia.js'
import { CATEDRAL, CORRENTES, FENDA, MEDUSAS, MIUDAS, MOSAICOS, SALA, TANQUE, naSala } from './plano.js'
export { retomar, missao, especial } from '../conforto/guia.js'

export const SAVE = 'nacar-v1'
/**
 * concha: quanto tem de estar aberta (0 a 1). medusa e folga: força do empurrão e margem à volta dela.
 * jato: rapidez a limpar. faixa: largura do dourado no altar, em graus. volta: segundos do ponteiro.
 * anda: quanto a faixa muda de sítio depois de cada acerto, em radianos. O 3 é o jogo original.
 */
export const AJUDA = [null,
  { concha: .25, medusa: 2, folga: .1, jato: 1.7, faixa: 120, volta: 4.4, anda: 0 },
  { concha: .4, medusa: 2.6, folga: .25, jato: 1.3, faixa: 95, volta: 3.8, anda: 0 },
  { concha: .5, medusa: 3.1, folga: .4, jato: 1, faixa: 70, volta: 3.2, anda: 0 },
  { concha: .6, medusa: 3.5, folga: .5, jato: .9, faixa: 56, volta: 2.9, anda: .6 },
  { concha: .7, medusa: 3.9, folga: .6, jato: .8, faixa: 46, volta: 2.6, anda: 1.1 }]

const { hypot } = Math
const naCorrente = (p) => CORRENTES.some(({ de, ate, r }) => hypot(p.x - (de[0] + ate[0]) / 2, p.y - (de[1] + ate[1]) / 2, p.z - (de[2] + ate[2]) / 2) < r)
export const achados = [
  ['Alto da catedral', 'O que se vê por cima dos arcos?', 'sol', 'bolhas', (j, p) => p.y > -3 && Math.abs(p.x) < 7 && p.z < CATEDRAL.z0 && p.z > CATEDRAL.z1],
  ['Pérola miúda', 'O que brilha nos cantos do recife?', 'gota', 'perola', (j) => j.miudas.size > 0],
  ['Dança da medusa', 'E se você ficar quietinho ao lado de uma?', 'flor', 'medusa', (j, p) => j.mov.nadando && j.mov.velocidade < .3 && MEDUSAS.some((m, i) => j.medusas[i].toque < .05 && hypot(p.x - m.x, p.y - j.medusas[i].y, p.z - m.z) < m.r + 2)],
  ['Carona da corrente', 'Para onde a água empurra você?', 'folha', 'bracada', (j, p) => naCorrente(p)],
  ['Fundo da fenda', 'O que tem lá no fundo?', 'lua', 'abismo', (j, p) => p.z < -6 && p.z > -36 && p.y < FENDA.chao + 1.4],
  ['Janela da raia', 'Quem dorme no tanque?', 'peixe', 'raia-altar', (j, p) => j.mov.noChao && hypot(p.x - TANQUE.x, p.z - TANQUE.z) < TANQUE.r + 1.4],
  ['Seis pérolas', 'Quantas pérolas cabem no bolso?', 'fruto', 'perola', (j) => j.miudas.size >= 6],
  ['Peixe da lua', 'Quem mora no cantinho da calma?', 'lua', 'cristal', () => false],
]
const marcos = ['nacar', 'fogo', 'portao', 'raia'], naFenda = (j) => j.objetivo.id === 'fogo' && j.mov.pos.z < 2
const seta = 'Siga a seta. Eu fico de olho!'
const FASE = {
  save: SAVE, titulo: 'Santuário da Guardiã', ajudas: AJUDA, achados,
  desenhos: ['lua', 'sol', 'arco', 'gota', 'sino'], passoDe: (id) => ({ nacar: 0, fogo: 1, portao: 2, altar: 4 })[id] ?? 3,
  direcoes: { nacar: 'Até a concha grande', fogo: 'Pela fenda, entre as medusas', portao: 'Até a porta do templo', ar: 'Suba a rampa', bomba: 'F • Perto da mangueira', lavar: 'Segure F • Mire na sujeira', altar: 'F • No dourado' },
  pistas: { nacar: 'O que a concha faz se você esperar?', fogo: 'Por onde a medusa vai passar agora?', portao: 'Onde cabem as duas pérolas?', ar: 'Dá para sair da água por aqui?', bomba: 'O que será que limpa essa sujeira?', lavar: 'Sobrou alguma sujeirinha no desenho?', altar: 'O que o ponteiro faz antes de chegar no dourado?' },
  juntos: { nacar: 'A concha espera mais. Vamos!', fogo: 'As medusas vão devagar com você!', portao: seta, ar: seta, bomba: seta, lavar: 'A água ficou mais forte!', altar: 'O dourado cresceu. Tente agora!' },
  elogios: { nacar: 'Você achou a primeira!', fogo: 'Você passou pelas medusas!', raia: 'Você limpou a história inteira!', fim: 'Você entendeu o ritmo da raia!' },
  fecha: { fogo: 30, fim: 16 }, desafio: (j) => naFenda(j) || j.altar.ativo && j.altar.voltas < 3 && j.juntoAltar,
  // um encontrão que logo se repete conta uma vez só
  errou(v, j) {
    if (j.eventos.some((e) => e.tipo === 'pulso' && !e.certo)) return true
    if (!j.eventos.some((e) => e.tipo === 'medusa') || v.relogio - (v.toque ?? -9) < 4) return false
    v.toque = v.relogio; return true
  },
  quieto: (j) => (j.mov.nadando || j.mov.noChao) && !j.jato && !j.retorno,
  cabe: (j, p) => !j.mov.bloqueado(p.x, p.z, p.y) && p.y < SALA.teto,
  estado: (j) => ({ perolas: [...j.perolas], miudas: [...j.miudas], limpos: j.mascaras.flatMap((m, i) => m.limpa ? [i] : []), voltas: j.altar.voltas }),
  repor(j, d) {
    const tem = (id) => d.feitos.includes(id), todos = d.limpos?.length === MOSAICOS.length
    if (!d.feitos.every((f) => marcos.includes(f)) || !indices(d.miudas, MIUDAS.length) || !indices(d.limpos, MOSAICOS.length) || new Set(d.limpos).size !== d.limpos.length) return false
    if (!Array.isArray(d.perolas) || !d.perolas.every((x) => (x === 'nacar' || x === 'fogo') && tem(x)) || tem('portao') && d.perolas.length !== 2 || tem('raia') !== todos) return false
    if (naSala(d.pos.x, d.pos.z) && !tem('portao') || !d.feitos.length && !d.miudas.length) return false
    j.feitos = new Set(d.feitos); j.perolas = new Set(d.perolas); j.miudas = new Set(d.miudas); if (tem('portao')) j.portao = 1
    for (const i of d.limpos) j.mascaras[i].encher()
    if (todos) { j.altar.ativo = true; j.altar.voltas = [1, 2].includes(d.voltas) ? d.voltas : 0 }
    return true
  },
}
export class Passeio extends Guia { constructor(jogo, p) { super(jogo, p, FASE) } }
