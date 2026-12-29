import { describe, expect, it, vi } from 'vitest'
import { Ganhos, CHAVE_GANHOS, VERSAO_GANHOS, BOLSA_MAX, PRECOS, precoDe } from '../src/sistemas/ganhos.js'
import { PEIXES } from '../src/mar/plano.js'

function criarStorageMemoria(inicial = {}) {
  const mapa = new Map(Object.entries(inicial))
  return {
    mapa,
    getItem: (k) => (mapa.has(k) ? mapa.get(k) : null),
    setItem: (k, v) => { mapa.set(k, String(v)) },
  }
}

describe('Ganhos (src/sistemas/ganhos.js)', () => {
  it('inicia limpo, grava em ganhos-v1 com versão e recupera corretamente', () => {
    const loja = criarStorageMemoria()
    const g = new Ganhos({ guardar: loja })
    expect(g.moedas).toBe(0)
    expect(g.bolsaMax).toBe(BOLSA_MAX)
    expect(g.totalBolsa).toBe(0)

    expect(g.moeda(40)).toBe(40)
    expect(g.guardar('sardinha', 3)).toBe(3)
    expect(g.apanhar('m-001')).toBe(true)

    const salvo = JSON.parse(loja.getItem(CHAVE_GANHOS))
    expect(salvo.versao).toBe(VERSAO_GANHOS)
    expect(salvo.moedas).toBe(41)
    expect(salvo.bolsa).toEqual({ sardinha: 3 })
    expect(salvo.apanhadas).toEqual(['m-001'])

    const g2 = new Ganhos({ guardar: loja })
    expect(g2.moedas).toBe(41)
    expect(g2.bolsa).toEqual({ sardinha: 3 })
    expect(g2.jaApanhou('m-001')).toBe(true)
  })

  it('tolera JSON estragado, versão errada, excesso na bolsa e storage bloqueado', () => {
    const estragado = criarStorageMemoria({ [CHAVE_GANHOS]: '{quebrado' })
    const g1 = new Ganhos({ guardar: estragado })
    expect(g1.moedas).toBe(0)
    expect(g1.totalBolsa).toBe(0)

    const versaoAntiga = criarStorageMemoria({
      [CHAVE_GANHOS]: JSON.stringify({ versao: 99, moedas: 500, bolsa: { atum: 2 } }),
    })
    const g2 = new Ganhos({ guardar: versaoAntiga })
    expect(g2.moedas).toBe(0)

    const excesso = criarStorageMemoria({
      [CHAVE_GANHOS]: JSON.stringify({ versao: 1, moedas: -10, bolsa: { sardinha: 20, atum: 10 }, dia: 2 }),
    })
    const g3 = new Ganhos({ guardar: excesso })
    expect(g3.moedas).toBe(0)
    expect(g3.totalBolsa).toBe(24)
    expect(g3.bolsa).toEqual({ sardinha: 20, atum: 4 })

    const bloqueado = {
      getItem() { throw new Error('sem acesso') },
      setItem() { throw new Error('sem acesso') },
    }
    const g4 = new Ganhos({ guardar: bloqueado })
    expect(g4.moeda(15)).toBe(15)
    expect(g4.guardar('robalo', 2)).toBe(2)
    expect(g4.gastar(10)).toBe(true)
    expect(g4.moedas).toBe(5)
  })

  it('respeita bolsaMax (24), preços reais dos peixes de mar/plano.js, vendas e gastos', () => {
    const g = new Ganhos({ guardar: criarStorageMemoria() })
    // Todos os peixes reais de PEIXES têm preço crescente com raridade/força
    for (const p of PEIXES) {
      expect(PRECOS[p.id]).toBeGreaterThanOrEqual(10)
    }
    expect(precoDe('marlim')).toBeGreaterThan(precoDe('garoupa'))
    expect(precoDe('garoupa')).toBeGreaterThan(precoDe('sardinha'))

    expect(g.guardar('sardinha', 20)).toBe(20)
    expect(g.guardar('marlim', 10)).toBe(4) // só cabem mais 4 até 24
    expect(g.guardar('atum', 1)).toBe(0)
    expect(g.totalBolsa).toBe(24)

    const ganhoMarlim = g.vender('marlim')
    expect(ganhoMarlim).toBe(4 * precoDe('marlim'))
    expect(g.bolsa.marlim).toBeUndefined()
    expect(g.moedas).toBe(ganhoMarlim)

    const ganhoResto = g.venderTudo()
    expect(ganhoResto).toBe(20 * precoDe('sardinha'))
    expect(g.totalBolsa).toBe(0)
    expect(g.moedas).toBe(ganhoMarlim + ganhoResto)
    expect(g.venderTudo()).toBe(0)

    expect(g.gastar(g.moedas + 1)).toBe(false)
    expect(g.gastar(0)).toBe(false)
    expect(g.gastar(-5)).toBe(false)
    expect(g.gastar(50)).toBe(true)
    expect(g.moedas).toBe(ganhoMarlim + ganhoResto - 50)
  })

  it('apanhar(idMoeda) não repete no mesmo dia, reabre em novoDia() e notifica ouvir()', () => {
    const g = new Ganhos({ guardar: criarStorageMemoria() })
    const ouvinte = vi.fn()
    const desligar = g.ouvir(ouvinte)

    expect(g.apanhar('m-010')).toBe(true)
    expect(g.apanhar('m-010')).toBe(false)
    expect(g.moedas).toBe(1)
    expect(ouvinte).toHaveBeenCalledTimes(1)

    g.novoDia()
    expect(g.dia).toBe(2)
    expect(g.jaApanhou('m-010')).toBe(false)
    expect(g.apanhar('m-010')).toBe(true)
    expect(g.moedas).toBe(2)

    desligar()
    g.moeda(10)
    expect(ouvinte).toHaveBeenCalledTimes(3)
  })
})
