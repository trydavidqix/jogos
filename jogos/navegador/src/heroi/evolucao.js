export const IDADES = [
  { id: 1, nome: 'Pequeno', anos: 3, xp: 0 },
  { id: 2, nome: 'Menino', anos: 7, xp: 100 },
  { id: 3, nome: 'Rapaz', anos: 12, xp: 300 },
  { id: 4, nome: 'Mestre pescador', anos: 17, xp: 700 },
]

const xpMaximo = 999999

function armazenamentoLocal() {
  try {
    return globalThis.localStorage
  } catch {
    return null
  }
}

export class Evolucao {
  #xp = IDADES[1].xp
  #guardar
  #chave
  #ouvintes = new Set()

  constructor({ guardar = armazenamentoLocal(), chave = 'heroi-xp-v1' } = {}) {
    this.#guardar = guardar
    this.#chave = chave
    try {
      const xp = JSON.parse(guardar?.getItem(chave) ?? null)
      if (Number.isFinite(xp) && xp >= 0) this.#xp = Math.min(xp, xpMaximo)
    } catch {
      // Sem acesso ou com dados inválidos, começa como Menino.
    }
  }

  get xp() {
    return this.#xp
  }

  get idade() {
    return IDADES.findLast(faixa => this.xp >= faixa.xp).id
  }

  progresso() {
    const { xp, idade } = this
    const { nome, anos, xp: de } = IDADES[idade - 1]
    const ate = IDADES[idade]?.xp ?? null
    const fracao = ate === null ? 1 : (xp - de) / (ate - de)
    return { xp, idade, nome, anos, de, ate, fracao }
  }

  ganhar(n) {
    const de = this.idade
    if (Number.isFinite(n) && n > 0) this.#atualizar(Math.min(this.xp + n, xpMaximo))
    const para = this.idade
    return { subiu: para > de, de, para }
  }

  escolher(id) {
    const faixa = IDADES.find(idade => idade.id === id)
    if (faixa) this.#atualizar(faixa.xp)
  }

  /** Repõe um valor anterior, por exemplo se a idade nova não carregar. */
  repor(xp) {
    if (Number.isFinite(xp) && xp >= 0) this.#atualizar(Math.min(xp, xpMaximo))
  }

  aoMudar(fn) {
    this.#ouvintes.add(fn)
    return () => this.#ouvintes.delete(fn)
  }

  #atualizar(xp) {
    if (xp === this.xp) return
    this.#xp = xp
    try {
      this.#guardar?.setItem(this.#chave, String(xp))
    } catch {
      // O progresso continua disponível em memória.
    }
    const progresso = this.progresso()
    for (const fn of this.#ouvintes) fn(progresso)
  }
}
