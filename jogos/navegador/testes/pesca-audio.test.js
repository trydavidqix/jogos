import { describe, expect, it } from 'vitest'
import { Pesca } from '../src/sistemas/pesca.js'

function criarCana() {
  return {
    fase: 'solta',
    soltar() { this.fase = 'solta' },
    largar() { this.fase = 'pousada' },
    recolher() { this.fase = 'recolhe' },
  }
}

function avancarAte(pesca, cana, fase) {
  const eventos = []
  for (let i = 0; i < 600 && pesca.fase !== fase; i++) {
    const { evento } = pesca.passo(1 / 60, cana, 0, 1)
    if (evento) eventos.push(evento)
  }
  return eventos
}

describe('eventos de áudio da pesca', () => {
  it('emite lançamento, mordida e recompensa nos momentos do jogo', () => {
    const pesca = new Pesca()
    const cana = criarCana()

    const eventos = [pesca.lancar(cana), ...avancarAte(pesca, cana, 'puxar')]
    expect(eventos).toEqual(['lancamento', 'mordida'])

    pesca.puxar(cana)
    const resultado = pesca.passo(0.51, cana, 0, 1)
    expect(resultado).toMatchObject({ xp: 60, evento: 'recompensa' })
  })

  it('emite fuga somente quando o jogador puxa antes da mordida', () => {
    const pesca = new Pesca()
    const cana = criarCana()

    pesca.lancar(cana)
    avancarAte(pesca, cana, 'esperar')

    expect(pesca.puxar(cana)).toBe('fuga')
    expect(pesca.fase).toBeNull()
  })
})
