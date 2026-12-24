// Conforto e ritmo da fase 2: o que muda por degrau, as frases da raposa e as descobertas.
import { Guia, indices } from '../conforto/guia.js'
import { CLAREIRA, LANTERNAS, NENUFARES, RESINAS, TOCO } from './plano.js'
export { retomar, missao, especial } from '../conforto/guia.js'

export const SAVE = 'bosque-v1'
/** afunda: metros por segundo que a folha desce. mira: quão certo tem de estar o comando para o salto ser guiado (1 = exato). O 3 é o jogo original. */
export const AJUDA = [null, { afunda: .1, mira: .6 }, { afunda: .16, mira: .7 }, { afunda: .24, mira: .8 }, { afunda: .29, mira: .86 }, { afunda: .34, mira: .9 }]

const perto = (p, a, d) => Math.hypot(p.x - a.x, p.z - a.z) < d
export const achados = [
  ['Mesa dos vigias', 'Quem dormia nas barracas?', 'trilha', 'madeira', (j, p) => perto(p, CLAREIRA, 5)],
  ['Gota de âmbar', 'O que brilha no ar?', 'gota', 'resina', (j) => j.resinas.size > 0],
  ['Folha que afunda', 'E se você esperar em cima da folha?', 'folha', 'nenufar', (j) => { const f = j.mov.folha; return f >= 0 && j.nenufares[f].y < NENUFARES[f].y - .2 }],
  ['Pulo de cogumelo', 'Até onde o cogumelo joga você?', 'cog', 'trampolim', (j, p) => j.mov.noChao && perto(p, TOCO, TOCO.r) && p.y > TOCO.y - .1],
  ['Fim do riacho', 'Para onde a água corre?', 'sol', 'poca', (j, p) => p.x < -33 && p.z > -25],
  ['Atrás da queda', 'O que a cachoeira esconde?', 'arco', 'passo-gruta', (j) => j.feitos.has('cascata')],
  ['Seis gotas', 'Quantas gotas cabem no bolso?', 'fruto', 'resina', (j) => j.resinas.size >= 6],
  ['Peixe da lua', 'Quem mora no cantinho da calma?', 'lua', 'cristal', () => false],
]
const marcos = ['lanternas', 'lagoa', 'cristal', 'cascata', 'roda', 'ponte']
const aSaltar = (j) => j.objetivo.id === 'lagoa' && (j.tocouFolha || j.mov.folha >= 0)
const FASE = {
  save: SAVE, titulo: 'Gruta das Correntes', ajudas: AJUDA, achados,
  desenhos: ['sol', 'folha', 'cog', 'gota', 'trilha', 'arco'],
  passoDe(id, j) { const i = { lanternas: 0, lagoa: 1, cogumelos: 2, cristal: 2, cascata: 3, roda: 4, ponte: 4, mirante: 5 }[id]; return i ?? Math.max(0, ['lanternas', 'lagoa', 'cristal'].findIndex((m) => !j.feitos.has(m))) },
  direcoes: { lanternas: 'F • Perto da lanterna', lagoa: 'Direção + Espaço • Folha por folha', cogumelos: 'Espaço • No chapéu', cristal: 'Perto do cristal', cascata: 'Pelas pedras, até a queda', roda: 'Pela gruta', ponte: 'Pelo meio da ponte', mirante: 'Até a varanda', volta: 'De volta ao bosque' },
  pistas: { lanternas: 'O que dá para acender por aqui?', lagoa: 'Qual folha fica parada e qual afunda?', cogumelos: 'E se você cair em cima dele?', cristal: 'Viu alguma coisa brilhando?', cascata: 'Será que tem algo atrás da água?', roda: 'O que segura a ponte lá em cima?', ponte: 'A ponte já encostou?', mirante: 'De onde vem a luz?', volta: 'O que ficou por fazer no bosque?' },
  juntos: { lanternas: 'Siga a seta. Eu vou junto!', cristal: 'Siga a seta. Eu vou junto!', roda: 'Siga a seta. Eu vou junto!', ponte: 'Siga a seta. Eu vou junto!', mirante: 'Siga a seta. Eu vou junto!', volta: 'Siga a seta. Eu vou junto!' },
  elogios: { lanternas: 'As três luzes acenderam!', lagoa: 'Você atravessou a lagoa!', cristal: 'Você acordou o cristal!', cascata: 'Você achou a passagem!', roda: 'Você soltou a ponte!' },
  fecha: { lagoa: 25 }, desafio: aSaltar,
  // cair na lagoa a meio da travessia, ou na fenda da gruta; voltar com R não conta
  errou: (v, j) => j.eventos.some((e) => e.tipo === 'voltar' && !e.pedido) && (aSaltar(j) || ['roda', 'ponte'].includes(j.objetivo.id)),
  estado: (j) => ({ lanternas: [...j.lanternas], resinas: [...j.resinas], roda: j.roda, cruzou: j.cruzou, margem: j.margem }),
  repor(j, d) {
    if (!d.feitos.every((f) => marcos.includes(f)) || !indices(d.lanternas, LANTERNAS.length) || !indices(d.resinas, RESINAS.length) || !Number.isFinite(d.roda) || d.roda < 0 || d.roda > 1 || !d.feitos.length && !d.lanternas.length && !d.resinas.length) return false
    j.feitos = new Set(d.feitos); j.lanternas = new Set(d.lanternas); j.resinas = new Set(d.resinas); j.roda = d.roda; j.margem = d.margem === -1 ? -1 : 1; j.cruzou = !!d.cruzou
    if (d.roda === 1) { j.ponte = 1; j.feitos.add('roda').add('ponte') }
    return true
  },
}
export class Passeio extends Guia { constructor(jogo, p) { super(jogo, p, FASE) } }
