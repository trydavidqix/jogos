import { afterEach, describe, expect, it, vi } from 'vitest'
import { Evolucao, IDADES } from '../src/heroi/evolucao.js'

function armazenamento() {
  const dados = new Map()
  return {
    getItem: chave => dados.get(chave) ?? null,
    setItem: (chave, valor) => dados.set(chave, valor),
  }
}

describe('Evolucao', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('começa como Menino e calcula o avanço dentro de cada faixa de XP', () => {
    const e = new Evolucao({ guardar: null })
    expect(e.progresso()).toEqual({
      xp: 100, idade: 2, nome: 'Menino', anos: 7, de: 100, ate: 300, fracao: 0,
    })
    expect(e.ganhar(20)).toEqual({ subiu: false, de: 2, para: 2 })
    expect(e.progresso().fracao).toBeCloseTo(0.1)
    expect(e.ganhar(180)).toEqual({ subiu: true, de: 2, para: 3 })
    expect(e.progresso()).toEqual({
      xp: 300, idade: 3, nome: 'Rapaz', anos: 12, de: 300, ate: 700, fracao: 0,
    })
    e.ganhar(399.5)
    expect(e.idade).toBe(3)
    expect(e.ganhar(0.5)).toEqual({ subiu: true, de: 3, para: 4 })
    expect(e.progresso()).toEqual({
      xp: 700, idade: 4, nome: 'Mestre pescador', anos: 17, de: 700, ate: null, fracao: 1,
    })
  })

  it('permite escolher qualquer idade e voltar ao início da faixa atual', () => {
    const e = new Evolucao({ guardar: null })
    for (const { id, xp } of IDADES) {
      e.escolher(id)
      expect(e.idade).toBe(id)
      expect(e.xp).toBe(xp)
    }
    e.escolher(1)
    expect(e.progresso()).toEqual({
      xp: 0, idade: 1, nome: 'Pequeno', anos: 3, de: 0, ate: 100, fracao: 0,
    })
    e.ganhar(50)
    e.escolher(1)
    expect(e.ganhar(100)).toEqual({ subiu: true, de: 1, para: 2 })
    expect(e.xp).toBe(100)
  })

  it('atravessa várias idades de uma vez e limita o XP mesmo após recarregar', () => {
    const guardar = armazenamento()
    const e = new Evolucao({ guardar })
    e.escolher(1)
    expect(e.ganhar(Number.MAX_VALUE)).toEqual({ subiu: true, de: 1, para: 4 })
    expect(e.xp).toBe(999999)
    expect(e.ganhar(10)).toEqual({ subiu: false, de: 4, para: 4 })
    expect(new Evolucao({ guardar }).xp).toBe(999999)
    guardar.setItem('heroi-xp-v1', '1234567')
    expect(new Evolucao({ guardar }).xp).toBe(999999)
  })

  it('ignora ganhos e idades inválidos sem alterar o progresso', () => {
    const e = new Evolucao({ guardar: null })
    const ouvir = vi.fn()
    e.aoMudar(ouvir)
    for (const n of [0, -1, NaN, Infinity, -Infinity, '10', null, undefined, true]) {
      expect(e.ganhar(n)).toEqual({ subiu: false, de: 2, para: 2 })
    }
    for (const id of [-1, 0, 5, 1.5, '3', NaN, null]) e.escolher(id)
    expect(e.xp).toBe(100)
    expect(ouvir).not.toHaveBeenCalled()
  })

  it('envia o progresso apenas quando muda e permite desligar cada ouvinte', () => {
    const e = new Evolucao({ guardar: null })
    const primeiro = vi.fn()
    const segundo = vi.fn()
    const desligar = e.aoMudar(primeiro)
    e.aoMudar(segundo)
    e.ganhar(1)
    expect(primeiro).toHaveBeenCalledWith(e.progresso())
    desligar()
    e.escolher(3)
    e.escolher(3)
    expect(primeiro).toHaveBeenCalledTimes(1)
    expect(segundo).toHaveBeenCalledTimes(2)
    expect(segundo).toHaveBeenLastCalledWith(e.progresso())
  })

  it('restaura o XP inclusive zero e separa a chave padrão da personalizada', () => {
    const guardar = armazenamento()
    vi.stubGlobal('localStorage', guardar)
    new Evolucao().ganhar(201)
    new Evolucao({ chave: 'outro' }).escolher(1)
    expect(guardar.getItem('heroi-xp-v1')).toBe('301')
    expect(new Evolucao().idade).toBe(3)
    expect(new Evolucao({ chave: 'outro' }).xp).toBe(0)
  })

  it('descarta dados corrompidos e permite salvar novamente', () => {
    const guardar = armazenamento()
    for (const valor of ['', '{', 'null', '[]', '{}', 'true', '"300"', '-1', '1e500']) {
      guardar.setItem('heroi-xp-v1', valor)
      const e = new Evolucao({ guardar })
      expect(e.xp).toBe(100)
      e.ganhar(10)
      expect(new Evolucao({ guardar }).xp).toBe(110)
    }
  })

  it('repõe um XP anterior e ignora valores inválidos', () => {
    const e = new Evolucao({ guardar: armazenamento() })
    e.ganhar(20)
    e.escolher(4)
    e.repor(120)
    expect([e.xp, e.idade]).toEqual([120, 2])
    e.repor(NaN)
    e.repor(-5)
    expect(e.xp).toBe(120)
  })

  it('continua em memória quando a leitura e a gravação falham', () => {
    const bloquear = () => { throw new Error('Bloqueado') }
    const e = new Evolucao({ guardar: { getItem: bloquear, setItem: bloquear } })
    expect(e.xp).toBe(100)
    e.ganhar(20)
    expect(e.xp).toBe(120)
    e.escolher(4)
    expect(e.idade).toBe(4)
  })
})
