// Moedas, bolsa e vendas do mapa (sem Three.js nem DOM).
// Persistência defensiva em localStorage['ganhos-v1'] com versão, seguindo src/heroi/evolucao.js.
// Preços dos peixes calculados a partir dos tipos reais de src/mar/plano.js (PEIXES / TESOUROS)
// e dos itens genéricos de src/casa/regras.js (ITENS).
import { PEIXES, TESOUROS } from '../mar/plano.js'
import { ITENS } from '../casa/regras.js'

export const CHAVE_GANHOS = 'ganhos-v1'
export const VERSAO_GANHOS = 1
export const BOLSA_MAX = 24
const MOEDAS_MAX = 999999

// Preços arredondados em múltiplos de 5 para facilitar a leitura da criança.
// Peixes reais de src/mar/plano.js: força (0,1..0,9) e janela de hora (dia/tarde) definem a raridade.
const tabelaPrecos = {}
for (const p of PEIXES) {
  const bruto = 6 + p.forca * 50 + (p.hora ? 10 : 0)
  tabelaPrecos[p.id] = Math.max(10, Math.round(bruto / 5) * 5)
}
const precosTesouros = { garrafa: 40, concha: 25, perola: 75, bau: 90 }
for (const t of TESOUROS) {
  tabelaPrecos[t.id] = precosTesouros[t.id] ?? 35
}
// Itens da ilha/casa (src/casa/regras.js) e peixe genérico da pesca do cais (src/sistemas/pesca.js)
for (const id of Object.keys(ITENS)) {
  if (tabelaPrecos[id] !== undefined) continue
  tabelaPrecos[id] = id === 'peixe' ? 15 : id === 'carne' ? 10 : 5
}

export const PRECOS = Object.freeze(tabelaPrecos)

/** Preço em moedas de um tipo de item/peixe conhecido (mínimo 5 para tipos extras). */
export function precoDe(tipo) {
  if (typeof tipo !== 'string' || !tipo) return 0
  return Object.hasOwn(PRECOS, tipo) ? PRECOS[tipo] : 5
}

function armazenamentoLocal() {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

function inteiroSeguro(v, min, max, padrao) {
  const n = Math.floor(Number(v))
  if (!Number.isFinite(n)) return padrao
  return Math.max(min, Math.min(max, n))
}

export class Ganhos {
  #moedas = 0
  #bolsa = {}
  #bolsaMax
  #dia = 1
  #apanhadas = new Set()
  #guardar
  #chave
  #ouvintes = new Set()

  constructor({ guardar = armazenamentoLocal(), chave = CHAVE_GANHOS, bolsaMax = BOLSA_MAX, dia } = {}) {
    this.#guardar = guardar
    this.#chave = chave
    this.#bolsaMax = inteiroSeguro(bolsaMax, 1, 999, BOLSA_MAX)
    if (dia !== undefined) this.#dia = inteiroSeguro(dia, 1, 999999, 1)
    this.#carregar(dia)
  }

  get moedas() {
    return this.#moedas
  }

  get bolsa() {
    return { ...this.#bolsa }
  }

  get bolsaMax() {
    return this.#bolsaMax
  }

  get totalBolsa() {
    let soma = 0
    for (const k in this.#bolsa) soma += this.#bolsa[k]
    return soma
  }

  get espacoLivre() {
    return Math.max(0, this.#bolsaMax - this.totalBolsa)
  }

  get dia() {
    return this.#dia
  }

  jaApanhou(idMoeda) {
    return typeof idMoeda === 'string' && this.#apanhadas.has(idMoeda)
  }

  estado() {
    return {
      versao: VERSAO_GANHOS,
      moedas: this.#moedas,
      bolsa: { ...this.#bolsa },
      totalBolsa: this.totalBolsa,
      bolsaMax: this.#bolsaMax,
      dia: this.#dia,
      apanhadas: [...this.#apanhadas],
    }
  }

  /** Soma n moedas (inteiro positivo). Devolve o saldo atual. */
  moeda(n) {
    const ganho = inteiroSeguro(n, 0, MOEDAS_MAX, 0)
    if (ganho <= 0) return this.#moedas
    const novo = Math.min(MOEDAS_MAX, this.#moedas + ganho)
    if (novo === this.#moedas) return this.#moedas
    this.#moedas = novo
    this.#salvarENotificar()
    return this.#moedas
  }

  /** Guarda até n unidades de um tipo na bolsa. Devolve quantas couberam. */
  guardar(tipo, n = 1) {
    if (typeof tipo !== 'string' || !tipo.trim()) return 0
    const pedido = inteiroSeguro(n, 0, this.#bolsaMax, 0)
    if (pedido <= 0) return 0
    const coube = Math.min(pedido, this.espacoLivre)
    if (coube <= 0) return 0
    this.#bolsa[tipo] = (this.#bolsa[tipo] ?? 0) + coube
    this.#salvarENotificar()
    return coube
  }

  /** Vende um tipo (tudo ou até n unidades) e soma o valor em moedas. Devolve moedas ganhas. */
  vender(tipo, n) {
    if (typeof tipo !== 'string' || !Object.hasOwn(this.#bolsa, tipo)) return 0
    const atual = this.#bolsa[tipo]
    const qtd = n === undefined ? atual : Math.min(atual, inteiroSeguro(n, 0, atual, 0))
    if (qtd <= 0) return 0
    const ganho = qtd * precoDe(tipo)
    if (qtd >= atual) delete this.#bolsa[tipo]
    else this.#bolsa[tipo] = atual - qtd
    this.#moedas = Math.min(MOEDAS_MAX, this.#moedas + ganho)
    this.#salvarENotificar()
    return ganho
  }

  /** Vende todos os itens da bolsa. Devolve o total de moedas ganhas. */
  venderTudo() {
    let ganho = 0
    let vendeu = false
    for (const tipo of Object.keys(this.#bolsa)) {
      const qtd = this.#bolsa[tipo]
      if (qtd > 0) {
        ganho += qtd * precoDe(tipo)
        vendeu = true
      }
      delete this.#bolsa[tipo]
    }
    if (!vendeu) return 0
    this.#moedas = Math.min(MOEDAS_MAX, this.#moedas + ganho)
    this.#salvarENotificar()
    return ganho
  }

  /** Gasta n moedas se houver saldo suficiente. Devolve true ou false. */
  gastar(n) {
    const custo = inteiroSeguro(n, 0, MOEDAS_MAX, -1)
    if (custo <= 0 || this.#moedas < custo) return false
    this.#moedas -= custo
    this.#salvarENotificar()
    return true
  }

  /**
   * Regista a coleta de uma moeda do mapa no dia atual.
   * Devolve false se já foi apanhada hoje; true se foi nova (e soma valor em moedas).
   */
  apanhar(idMoeda, valor = 1) {
    if (typeof idMoeda !== 'string' || !idMoeda || this.#apanhadas.has(idMoeda)) return false
    this.#apanhadas.add(idMoeda)
    const ganho = inteiroSeguro(valor, 0, MOEDAS_MAX, 1)
    if (ganho > 0) this.#moedas = Math.min(MOEDAS_MAX, this.#moedas + ganho)
    this.#salvarENotificar()
    return true
  }

  /** Avança para um novo dia de jogo, permitindo voltar a apanhar as moedas do mapa. */
  novoDia(dia) {
    const alvo = dia === undefined ? this.#dia + 1 : inteiroSeguro(dia, 1, 999999, this.#dia + 1)
    if (alvo === this.#dia && this.#apanhadas.size === 0) return this.#dia
    this.#dia = alvo
    this.#apanhadas.clear()
    this.#salvarENotificar()
    return this.#dia
  }

  ouvir(fn) {
    if (typeof fn !== 'function') return () => {}
    this.#ouvintes.add(fn)
    return () => this.#ouvintes.delete(fn)
  }

  #carregar(diaExplicito) {
    if (!this.#guardar) return
    try {
      const bruto = this.#guardar.getItem(this.#chave)
      if (!bruto) return
      const d = JSON.parse(bruto)
      if (!d || typeof d !== 'object' || d.versao !== VERSAO_GANHOS) return
      this.#moedas = inteiroSeguro(d.moedas, 0, MOEDAS_MAX, 0)
      const diaSalvo = inteiroSeguro(d.dia, 1, 999999, 1)
      const diaAtual = diaExplicito !== undefined ? this.#dia : diaSalvo
      this.#dia = diaAtual

      const bolsaLimpa = {}
      let soma = 0
      if (d.bolsa && typeof d.bolsa === 'object' && !Array.isArray(d.bolsa)) {
        for (const [k, v] of Object.entries(d.bolsa)) {
          if (typeof k !== 'string' || !k.trim()) continue
          const q = inteiroSeguro(v, 0, this.#bolsaMax - soma, 0)
          if (q > 0) {
            bolsaLimpa[k] = q
            soma += q
          }
          if (soma >= this.#bolsaMax) break
        }
      }
      this.#bolsa = bolsaLimpa

      this.#apanhadas.clear()
      if (diaAtual === diaSalvo && Array.isArray(d.apanhadas)) {
        for (const id of d.apanhadas) {
          if (typeof id === 'string' && id) this.#apanhadas.add(id)
          if (this.#apanhadas.size >= 500) break
        }
      }
    } catch {
      // Armazenamento bloqueado ou dados inválidos: começa limpo em memória.
      this.#moedas = 0
      this.#bolsa = {}
      this.#apanhadas.clear()
    }
  }

  #salvarENotificar() {
    try {
      this.#guardar?.setItem(this.#chave, JSON.stringify({
        versao: VERSAO_GANHOS,
        moedas: this.#moedas,
        bolsa: this.#bolsa,
        dia: this.#dia,
        apanhadas: [...this.#apanhadas],
      }))
    } catch {
      // Continua funcionando em memória se o armazenamento estiver bloqueado.
    }
    const snap = this.estado()
    for (const fn of this.#ouvintes) fn(snap)
  }
}
