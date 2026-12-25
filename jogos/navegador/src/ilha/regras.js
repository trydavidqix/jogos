import { criarVizinhos, acomodar, dicaPara } from './vizinhos.js'

export const N = 20, CELULA = 2.4, ANDAR = 2.2, TOPO = 6, CORES = 6
export const COISAS = ['arvore','palmeira','flores','horta','banco','lampiao','banca','barco','fogueira']
export const NOMES = {
  passagem: 'Passagem', patio: 'Pátio', farol: 'Farol', moinho: 'Moinho',
  jardim: 'Jardim no telhado', castelo: 'Castelo', lago: 'Lago', escadaria: 'Escadaria',
  rua: 'Rua de bandeirinhas', cais: 'Cais', festa: 'Festa das cores', pomar: 'Pomar',
}
export const ADIVINHAS = {
  passagem: 'Dois prédios frente a frente. Quem faz a travessia?',
  patio: 'Um pedacinho de terra cercado de portas.',
  farol: 'Bem alto, sozinho na praia, guio quem vem do mar.',
  moinho: 'No terceiro andar, o vento pede espaço de sobra.',
  jardim: 'Meu teto toma sombra de todos os vizinhos.',
  castelo: 'No meu quadrado, as torres dos cantos são irmãs.',
  lago: 'Guarde um pouquinho de mar no bolso da ilha.',
  escadaria: 'Cada vizinho sobe um andar. A fila não faz curva.',
  rua: 'Duas filas de casas deixam a turma desfilar.',
  cais: 'Uma casa de pernas molhadas quer sair de barco.',
  festa: 'Quando a rua veste a paleta inteira, eu chego!',
  pomar: 'Que tal um quadradinho de sombra com raízes?',
}

const total = N * N
const grade = Array.from({ length: total }, (_, c) => c)
const dentro = x => Number.isInteger(x) && x >= 0 && x < N
const anel = c => c < N || c >= total - N || c % N === 0 || c % N === N - 1
const vizinhas = saltos => grade.map(c => saltos.map(d => c + d)
  .filter(v => v >= 0 && v < total && Math.abs(v % N - c % N) <= 1))
const lados = vizinhas([N, 1, -N, -1])
const volta = vizinhas([N, 1, -N, -1, N+1, N-1, 1-N, -N-1])
const passo = (c, d) => lados[c]?.includes(c + d) ? c + d : -1

function centralizar(lista) {
  let x = 0, z = 0
  for (const c of lista) { x += c % N; z += Math.floor(c / N) }
  const d = c => (c % N * lista.length - x) ** 2 + (Math.floor(c / N) * lista.length - z) ** 2
  lista.sort((a, b) => d(a) - d(b) || a - b)
}

function detectar({ terra, alto, cor, coisa }) {
  const pecas = [], vistos = new Uint8Array(total), patio = new Uint8Array(total)
  const por = (id, celulas, rumo = 0, nivel = 0) => pecas.push({ id, celulas, rumo, nivel })
  // Três tipos de região: casas, chão livre e mar (inclusive sob as palafitas).
  function regiao(c, casas) {
    const lista = [c], marca = casas ? 1 : 2
    vistos[c] |= marca
    let fechado = true, cores = 0
    for (let i = 0; i < lista.length; i++) {
      const a = lista[i]
      if (casas) cores |= 1 << cor[a]
      else if (anel(a) || alto[a]) fechado = false
      for (const v of lados[a]) {
        if (casas ? !alto[v] : terra[c] ? alto[v] : terra[v]) continue
        if (!casas && terra[c] && !terra[v]) { fechado = false; continue }
        if (vistos[v] & marca) continue
        vistos[v] |= marca
        lista.push(v)
      }
    }
    if (casas) {
      if (cores === (1 << CORES) - 1) por('festa', lista)
    } else if (fechado && lista.length <= 6) {
      centralizar(lista)
      if (terra[c]) for (const a of lista) patio[a] = 1
      por(terra[c] ? 'patio' : 'lago', lista)
    }
  }
  for (let c = 0; c < total; c++) {
    if (alto[c] && !(vistos[c] & 1)) regiao(c, true)
    if ((!terra[c] || !alto[c]) && !(vistos[c] & 2)) regiao(c, false)
  }
  const via = (c, d) => terra[c] && !alto[c] && alto[passo(c, d)] && alto[passo(c, -d)]
  for (let c = 0; c < total; c++) {
    const h = alto[c], l = lados[c], v = volta[c]
    if (h) {
      if (h >= 5 && !v.some(a => alto[a]) && l.some(a => !terra[a])) por('farol', [c], 0, h)
      if (h === 3 && v.length === 8 && v.every(a => terra[a] && !alto[a] && !coisa[a])) por('moinho', [c], 0, h)
      if (l.length === 4 && l.every(a => alto[a] > h)) por('jardim', [c], 0, h)
      if (v.length === 8 && v.every(a => alto[a])) {
        const topo = alto[v[4]]
        if (topo >= 3 && h < topo && l.every(a => alto[a] < topo) &&
            v.slice(4).every(a => alto[a] === topo)) por('castelo', [c, ...v], 0, topo)
      }
      if (h === 1) for (const [rumo, d] of [N, 1, -N, -1].entries()) {
        if (alto[passo(c,d)] === 2 && alto[passo(c+d,d)] === 3 && alto[passo(c+2*d,d)] === 4)
          por('escadaria', [c,c+d,c+2*d,c+3*d], rumo)
      }
      if (!terra[c]) for (const a of l) {
        if (coisa[a] === 8) por('cais', [c, a], [N, 1, -N, -1].indexOf(a - c))
      }
    } else {
      if (!patio[c] && coisa[c] !== 1 && coisa[c] !== 2) {
        for (const d of [1, N]) if (alto[passo(c,d)] >= 2 && alto[passo(c,-d)] >= 2) {
          por('passagem', [c], d === 1 ? 1 : 0, 1)
          break
        }
      }
      if (coisa[c] === 1 && c % N < N-1 && coisa[c+1] === 1 && coisa[c+N] === 1 && coisa[c+N+1] === 1)
        por('pomar', [c,c+1,c+N,c+N+1])
      if (terra[c]) for (const d of [1,N]) {
        const lateral = d === N ? 1 : N
        if (!via(c, lateral) || via(passo(c,-d), lateral)) continue
        const fila = []
        for (let a = c; via(a, lateral); a = passo(a,d)) fila.push(a)
        if (fila.length >= 4) por('rua', fila, d === N ? 0 : 1)
      }
    }
  }
  return pecas
}

const sim = { ok: true, motivo: '' }
const nao = motivo => ({ ok: false, motivo })
const codigo = qual => typeof qual === 'string' ? COISAS.indexOf(qual) + 1 : qual
function cabe(i, c, q) {
  if (i.alto[c]) return false
  if (q === 8) return !i.terra[c] && lados[c].some(v => i.terra[v] || i.alto[v])
  if (!i.terra[c]) return false
  if (q === 2) return i.praia(c)
  return ![1, 4, 9].includes(q) || !i.praia(c)
}

const campos = ['terra','alto','cor','coisa']
const inteiro = (n, teto) => Number.isInteger(n) && n >= 0 && n <= teto

export class Ilha {
  constructor({ semente = Math.floor(Math.random() * 2 ** 32) } = {}) {
    this.semente = semente >>> 0
    for (const nome of campos) this[nome] = new Uint8Array(total)
    for (const c of grade) {
      if ((c % N - N/2) ** 2 + (Math.floor(c / N) - N/2) ** 2 <= 4) this.terra[c] = 1
    }
    this.versao = 0
    this.eventos = []
    this.descobertas = new Set()
    this.festejou = false
    this.passado = []
    this.futuro = []
    this.moradores = criarVizinhos(this.semente)
    this.vizinhos = []
    this.atualizar()
  }

  limpar() { this.eventos.length = 0 }
  praia(c) { return !!this.terra[c] && volta[c].some(v => !this.terra[v]) }
  get podeDesfazer() { return this.passado.length > 0 }
  get podeRefazer() { return this.futuro.length > 0 }
  get especiais() {
    if (this.calculada !== this.versao) {
      this.pecas = detectar(this)
      this.calculada = this.versao
    }
    return this.pecas
  }

  pode({ tipo, x, z, cor, qual } = {}) {
    if (!dentro(x) || !dentro(z)) return nao('Fora da ilha.')
    const c = z * N + x, h = this.alto[c], q = this.coisa[c]
    switch (tipo) {
      case 'terra':
        if (anel(c)) return nao('Deixe o mar dar a volta.')
        return this.terra[c] ? nao('Já tem terra aqui.') : sim
      case 'casa':
      case 'pintar':
        if (cor !== undefined && !inteiro(cor, CORES - 1)) return nao('Escolha outra tinta.')
        if (tipo === 'pintar') {
          if (!h) return nao('Cadê a casa?')
          return cor == null || cor === this.cor[c] ? nao('Tente outra cor.') : sim
        }
        if (h >= TOPO) return nao('Já dá para tocar as nuvens!')
        if (q && q !== 3 && q !== 4) return nao('Libere esse lugar primeiro.')
        if (!h && !this.terra[c] && !lados[c].some(a => this.terra[a] || this.alto[a]))
          return nao('Comece ao lado da terra ou de outra casa.')
        return sim
      case 'coisa': {
        const n = codigo(qual)
        if (!inteiro(n, COISAS.length) || !n) return nao('Escolha uma peça.')
        if (h) return nao('Aqui tem uma casa.')
        if (n === q) return nao('Já está aqui.')
        if (cabe(this, c, n)) return sim
        if (n === 8) return nao('Ponha no mar, junto da terra ou de uma casa.')
        if (n === 2) return nao('A palmeira gosta de praia.')
        return nao(this.terra[c] ? 'Tente mais longe da praia.' : 'Procure terra firme.')
      }
      case 'apagar':
        if (q || h) return sim
        if (!this.terra[c]) return nao('Aqui só tem água.')
        return this.terra.indexOf(1) === this.terra.lastIndexOf(1) ? nao('Guarde um pedacinho da ilha.') : sim
      default: return nao('Escolha uma ferramenta.')
    }
  }

  fazer(acao) {
    const teste = this.pode(acao)
    if (!teste.ok) {
      this.eventos.push({ tipo: 'nao', motivo: teste.motivo })
      return { ...teste, celulas: [] }
    }
    if (!this.lote) return this.grupo(() => this.fazer(acao))
    const { tipo, x, z, cor, qual } = acao, c = z * N + x
    const celulas = [c]
    this.anotar(c)
    if (tipo === 'terra') this.terra[c] = 1
    else if (tipo === 'coisa') this.coisa[c] = codigo(qual)
    else if (tipo === 'pintar') this.cor[c] = cor
    else if (tipo === 'casa') {
      this.coisa[c] = 0
      this.alto[c]++
      if (cor !== undefined) this.cor[c] = cor
    } else if (this.coisa[c]) this.coisa[c] = 0
    else if (this.alto[c]) {
      this.alto[c]--
      if (!this.alto[c]) this.cor[c] = 0
    } else this.terra[c] = 0
    // Se a praia mudou de lugar, o mesmo desfazer também traz de volta as plantas e barcos.
    for (const v of [c, ...volta[c]]) {
      if (this.coisa[v] && !cabe(this, v, this.coisa[v])) {
        if (v !== c) { this.anotar(v); celulas.push(v) }
        this.coisa[v] = 0
      }
    }
    this.eventos.push({ tipo: tipo === 'apagar' ? 'tirar' : tipo === 'pintar' ? 'pintar' : 'por',
      c, oque: tipo, qual: COISAS[this.coisa[c] - 1], nivel: this.alto[c], palafita: !this.terra[c] })
    this.versao++
    this.atualizar()
    return { ...sim, celulas }
  }

  anotar(c) {
    if (!this.lote.has(c)) this.lote.set(c, campos.map(nome => this[nome][c]))
  }

  grupo(fn) {
    if (this.lote) return fn()
    this.lote = new Map()
    try { return fn() } finally {
      if (this.lote.size) {
        this.passado.push(this.lote)
        if (this.passado.length > 300) this.passado.shift()
        this.futuro.length = 0
      }
      this.lote = null
    }
  }

  trocar(de, para) {
    if (!de.length || this.lote) return null
    const lote = de.pop()
    for (const [c, valores] of lote) {
      campos.forEach((nome, k) => {
        const atual = this[nome][c]
        this[nome][c] = valores[k]
        valores[k] = atual
      })
    }
    para.push(lote)
    this.versao++
    this.atualizar()
    return [...lote.keys()]
  }

  desfazer() { return this.trocar(this.passado, this.futuro) }
  refazer() { return this.trocar(this.futuro, this.passado) }

  atualizar() {
    for (const { id, celulas } of this.especiais) {
      if (this.descobertas.has(id)) continue
      this.descobertas.add(id)
      this.eventos.push({ tipo: 'descobriu', id, c: celulas[0] })
    }
    const antes = this.vizinhos
    this.vizinhos = acomodar(this, lados, N)
    this.vizinhos.forEach(({ id, chegou, casa, contente }, k) => {
      const v = antes[k]
      if (chegou && !v?.chegou) this.eventos.push({ tipo: 'chegou', id })
      if (casa !== -1 && v?.casa !== casa) this.eventos.push({ tipo: 'mudou', id, casa })
      if (contente !== !!v?.contente) this.eventos.push({ tipo: contente ? 'contente' : 'triste', id, casa })
    })
    if (!this.festejou && this.vizinhos.every(v => v.contente)) {
      this.festejou = true
      this.eventos.push({ tipo: 'festa' })
    }
  }

  dica(id, nivel = 1) { return dicaPara(this, id, nivel, N) }

  estado() {
    return { semente: this.semente, ...Object.fromEntries(campos.map(k => [k, [...this[k]]])),
      descobertas: [...this.descobertas], festejou: this.festejou,
      chegaram: this.vizinhos.filter(v => v.chegou).length, casas: this.vizinhos.map(v => v.casa) }
  }

  repor(d) {
    const lista = (a, n, aceita) => Array.isArray(a) && a.length === n && Array.from(a).every(aceita)
    if (!inteiro(d?.semente, 0xffffffff) || typeof d.festejou !== 'boolean' ||
        !inteiro(d.chegaram, 8) || !d.chegaram || (d.festejou && d.chegaram !== 8) ||
        !lista(d.casas, 8, (c, k) => c === -1 || (k < d.chegaram && inteiro(c, total - 1))) ||
        !Array.isArray(d.descobertas) || new Set(d.descobertas).size !== d.descobertas.length ||
        !d.descobertas.every(id => typeof id === 'string' && Object.hasOwn(NOMES, id))) return false
    const copia = new Ilha({ semente: d.semente })
    for (const [k, nome] of campos.entries()) {
      if (!lista(d[nome], total, n => inteiro(n, [1, TOPO, CORES - 1, COISAS.length][k]))) return false
      copia[nome].set(d[nome])
    }
    if (!copia.terra.includes(1)) return false
    for (const c of grade) {
      if ((anel(c) && copia.terra[c]) || (!copia.alto[c] && copia.cor[c]) ||
          (copia.coisa[c] && !cabe(copia, c, copia.coisa[c]))) return false
    }
    copia.vizinhos = d.casas.map((casa, k) => ({ casa, chegou: k < d.chegaram }))
    copia.descobertas = new Set(d.descobertas)
    copia.festejou = d.festejou
    copia.versao = this.versao + 1
    copia.atualizar()
    if (copia.descobertas.size !== d.descobertas.length || copia.festejou !== d.festejou ||
        copia.vizinhos.some((v, k) => v.casa !== d.casas[k] || v.chegou !== (k < d.chegaram))) return false
    copia.limpar()
    Object.assign(this, copia)
    return true
  }
}

