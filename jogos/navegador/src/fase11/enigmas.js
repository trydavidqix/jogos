import { devolver, descansando } from '../conforto/ajuste.js'

export const rodadas = n => n + 2
export const completa = m => m.feitas.length === m.alvo.length
const espelho = f => f.map(l => [...l].reverse())
const gira = f => f.map((_, i) => f.map(l => l[i]).reverse())
const chave = f => f.flat().join('')

// Só usamos figuras que têm oito vistas diferentes, inclusive nas diagonais.
function vistas(f) {
  const todas = []
  for (let i = 0; i < 4; i++, f = gira(f)) todas.push(f, espelho(f))
  return todas
}
function imagem(qtd, azar) {
  const n = qtd + 1
  const figura = Array.from({ length: n }, () => Array(n).fill(0))
  // O canto cheio fixa o topo esquerdo. Os vizinhos diferentes fixam o sentido.
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++)
    figura[i][j] = azar(2)
  figura[0][0] = figura[0][1] = 1
  figura[1][0] = figura[0][n-1] = figura[n-1][0] = figura[n-1][n-1] = 0
  const [original, certa, direita, , baixo, , esquerda] = vistas(figura)
  const opcoes = [certa, direita, esquerda, baixo].slice(0, qtd)
  if (qtd === 5) {
    const quase = certa.map(l => [...l])
    quase[1 + azar(n-2)][1 + azar(n-2)] ^= 1
    opcoes.push(quase)
  }
  return { figura: original, opcoes }
}

// Coroa de 2*qtd marcas, no sentido horário. sol é o ponto inicial do ponteiro.
// Cada opção é uma posição absoluta do sol. A sombra está meia volta adiante.
export function mesa(id, n, seed, rodada = 0) {
  let s = (seed + n * 133 + rodada * 531) >>> 0
  const azar = k => { s = (Math.imul(s,1664525) + 1013904223) >>> 0; return Math.floor(k * s / 4294967296) }
  const qtd = 3 + Math.floor(n / 2), volta = 2 * qtd
  const m = { id, n, rodada, qtd, alvo: [], feitas: [], cartas: [], nivel: 0, erros: 0, tentadas: [] }
  for (let i = 0; i < qtd; i++) {
    let k = i ? azar(qtd) : (seed % qtd + rodada) % qtd
    if (k === m.alvo[i-1]) k = (k + 1) % qtd
    let carta
    if (id) carta = imagem(qtd, azar)
    else {
      const sol = azar(volta), passos = n >= 4 ? 2 : n === 3 ? 1 : 0
      const inicio = azar(volta)
      const opcoes = Array.from({ length: qtd }, (_, j) => (inicio + j) % volta)
      const alvo = (opcoes[0] + qtd + passos) % volta
      carta = { sol, alvo, passos, opcoes }
    }
    const a = carta.opcoes
    for (let j = qtd - 1; j > 1; j--) {
      const r = 1 + azar(j)
      ;[a[j], a[r]] = [a[r], a[j]]
    }
    ;[a[0], a[k]] = [a[k], a[0]]
    m.cartas.push(carta)
    m.alvo.push(k)
  }
  return m
}

export function colocar(m, i) {
  if (!Number.isInteger(i) || i < 0 || i >= m.qtd || descansando(m, i) || completa(m)) return 'espera'
  const c = m.cartas[m.feitas.length]
  const certo = m.id ? chave(c.opcoes[i]) === chave(espelho(c.figura))
    : (c.opcoes[i] + m.qtd + c.passos) % (2 * m.qtd) === c.alvo
  if (!certo) {
    devolver(m, i)
    m.pista = m.id ? 'O alto continua no alto. Qual lado trocou de lugar?'
      : c.passos ? 'Conte as horas para trás. Depois procure o lado oposto.' : 'A sombra fica do outro lado do sol.'
    return 'erro'
  }
  m.feitas.push(i)
  m.erros = m.nivel = 0
  m.tentadas = []
  m.pista = ''
  return completa(m) ? 'feito' : 'certo'
}
