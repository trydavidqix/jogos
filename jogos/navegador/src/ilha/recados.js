// Recados: a pé, um vizinho pede para levar algo a outro sem dizer o nome. A pista vem sempre da ilha que o jogador construiu. Sem Three.js.
import { N, distancia, centro } from './relevo.js'
export const NOMES = { lontra: 'Lontra', coruja: 'Coruja', tatu: 'Tatu', gaivota: 'Gaivota', cabra: 'Cabra', sapo: 'Sapo', gato: 'Gato', urso: 'Urso' }
const CORES = ['da areia', 'do coral', 'do sol', 'da hortelã', 'do mar', 'da uva'], COISAS = ['um bolo ainda quente', 'uma concha embrulhada', 'um novelo de lã', 'um pote de mel', 'uma pipa consertada', 'três cartas'], PECA = { farol: 'de um farol', moinho: 'de um moinho', lago: 'de um lago', patio: 'de um pátio', castelo: 'de um castelo', pomar: 'de um pomar', passagem: 'de uma passagem', rua: 'de uma rua enfeitada', cais: 'de um cais', jardim: 'de um jardim alto' }
const quadros = (a, b) => Math.max(Math.abs(a % N - b % N), Math.abs(Math.floor(a / N) - Math.floor(b / N)))
const lados = (c) => [c + N, c % N < N - 1 ? c + 1 : -1, c - N, c % N ? c - 1 : -1].filter((v) => v >= 0 && v < N * N)
const uma = (l, nota) => { const s = l.map((v) => [nota(v), v]).sort((a, b) => b[0] - a[0]); return s.length > 1 && s[0][0] > s[1][0] ? s[0][1] : null }

/** Pistas que só servem a um vizinho entre os que têm casa. de: quem manda o recado. */
export function pistas(ilha, de) {
  const l = ilha.vizinhos.filter((v) => v.chegou && v.casa >= 0), alvo = l.filter((v) => v.id !== de), eu = l.find((v) => v.id === de), saida = [], por = (v, tipo, texto) => { if (v && v.id !== de) saida.push({ para: v.id, tipo, texto }) }
  if (!eu || !alvo.length) return saida
  const so = (f) => { const s = l.filter(f); return s.length === 1 ? s[0] : null }
  por(uma(l, (v) => ilha.alto[v.casa]), 'alto', 'Mora mais perto das nuvens do que todos nós.')
  por(uma(l, (v) => -ilha.alto[v.casa]), 'baixo', 'Tem a casa mais baixinha de todas.')
  por(uma(alvo, (v) => quadros(v.casa, eu.casa)), 'longe', 'É quem mora mais longe da minha porta.')
  if (alvo.length > 1) por(uma(alvo, (v) => -quadros(v.casa, eu.casa)), 'perto', 'É quem mora mais perto da minha porta.')
  CORES.forEach((n, k) => por(so((v) => ilha.cor[v.casa] === k), 'cor', `A casa dele tem a cor ${n}.`))
  por(so((v) => !ilha.terra[v.casa]), 'agua', 'Tem peixes passando embaixo da cama.')
  por(so((v) => !lados(v.casa).some((c) => ilha.alto[c])), 'so', 'Nenhuma casa encosta na dele.')
  por(uma(l, (v) => lados(v.casa).filter((c) => ilha.alto[c]).length), 'junto', 'É quem tem mais paredes de vizinhos.')
  for (const [id, n] of Object.entries(PECA)) { const e = ilha.especiais.filter((x) => x.id === id); if (e.length) por(so((v) => e.some((x) => x.celulas.some((c) => c !== v.casa && quadros(c, v.casa) <= 1))), 'peca', `Acorda ao lado ${n}.`) }
  return saida
}

export class Recados {
  constructor(sorte = Math.random) { this.sorte = sorte; this.atual = null; this.feitos = 0; this.ultimo = ''; this.erros = 0 }
  /** Falar com um vizinho: recebe, entrega ou ouve uma dica. Devolve { tipo, texto }. */
  falar(ilha, id) {
    const a = this.atual
    if (a && !ilha.vizinhos.some((v) => v.id === a.para && v.chegou && v.casa >= 0)) this.atual = null
    if (this.atual) {
      if (id === a.para) { this.atual = null; this.feitos++; this.erros = 0; this.ultimo = a.tipo; return { tipo: 'entregou', texto: 'É para mim! Como você descobriu?' } }
      if (id === a.de) return { tipo: 'lembrar', texto: a.pista }
      this.erros++; return { tipo: 'outro', texto: this.erros > 2 ? `Para mim, não. Que tal reler? “${a.pista}”` : 'Não é para mim. O que dizia a pista?' }
    }
    const l = pistas(ilha, id); if (!l.length) return { tipo: 'nada', texto: 'Que bom ver você por aqui!' }
    const boas = l.filter((p) => p.tipo !== this.ultimo), p = (boas.length ? boas : l)[Math.floor(this.sorte() * (boas.length || l.length))], leva = COISAS[Math.floor(this.sorte() * COISAS.length)]
    this.atual = { de: id, para: p.para, tipo: p.tipo, pista: p.texto, leva }; this.erros = 0
    return { tipo: 'recado', texto: `Leva ${leva}? ${p.texto}` }
  }
  estado() { return { atual: this.atual, feitos: this.feitos } }
  repor(d) { const a = d?.atual; this.feitos = Number.isInteger(d?.feitos) && d.feitos >= 0 ? d.feitos : 0; this.atual = a && a.de in NOMES && a.para in NOMES && typeof a.pista === 'string' && a.pista.length < 90 && typeof a.leva === 'string' && a.leva.length < 40 ? { de: a.de, para: a.para, tipo: String(a.tipo), pista: a.pista, leva: a.leva } : null }
}
export { centro, distancia }
