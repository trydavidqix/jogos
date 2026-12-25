import { InventarioArmas } from '../armas/inventario.js'
import { Mochila, CABE, COMIDA, ITENS, TIPOS } from '../casa/regras.js'
import { LUGARES } from './lugares.js'

// Só os índices pertencem à partida. Quantidades, receitas e baú continuam
// com os mesmos donos da casa, inclusive quando a gravação está bloqueada.
export class Coleta {
  constructor(fase, { storage, armas = new InventarioArmas({ storage }), apanhados } = {}) {
    this.fase = fase
    this.bolsa = new Mochila({ storage, armas })
    this.apanhados = new Set()
    if (Array.isArray(apanhados)) {
      for (const { id } of LUGARES[fase]) if (apanhados.includes(id)) this.apanhados.add(id)
    }
  }

  reiniciar() { this.apanhados.clear() }

  apanhar(id) {
    const item = LUGARES[this.fase].find(p => p.id === id)
    if (!item || this.apanhados.has(id)) return null
    const { tipo } = item, b = this.bolsa
    const bau = !b.apanhar(tipo)
    if (bau) {
      b.bau[tipo] = b.noBau(tipo) + 1
      b.salvar()
    }
    this.apanhados.add(id)
    return { tipo, bau, texto: bau ? 'Mochila cheia! Foi para o baú: ' + ITENS[tipo].nome : '+1 ' + ITENS[tipo].nome }
  }

  comer(tipo) {
    if (!COMIDA.includes(tipo) || !this.bolsa.gastar(tipo)) return false
    if (!ITENS[tipo].recurso) this.bolsa.salvar()
    return true
  }

  guardar(tipo) {
    if (tipo == null) return this.bolsa.guardarTudo()
    return TIPOS.includes(tipo) && !ITENS[tipo].recurso ? this.bolsa.guardar(tipo) : 0
  }

  estado() {
    const b = this.bolsa
    return {
      itens: TIPOS.filter(tipo => b.tem(tipo) > 0).map(tipo => ({
        tipo, nome: ITENS[tipo].nome, quantos: b.tem(tipo), comida: COMIDA.includes(tipo),
      })),
      cheia: b.cheia, cabe: CABE, noBau: TIPOS.reduce((n, t) => n + b.noBau(t), 0),
      podeGuardar: b.cheia > 0, fase: this.fase, apanhados: this.apanhados.size, total: LUGARES[this.fase].length,
    }
  }
}
