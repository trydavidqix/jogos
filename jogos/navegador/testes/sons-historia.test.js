import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { SonsHistoria, SONS_HISTORIA as S } from '../src/sistemas/sons-historia.js'
import { falas } from '../src/campanha/falas.js'
import { Final } from '../src/mapa/verso.js'

const base = { abertura: true, vitorias: 0 }
const queda = i => ({ ...base, cartao: falas[i].queda })

describe('sons da história', () => {
  test('só usa sons que existem em audio.js', () => {
    const audio = readFileSync(new URL('../src/sistemas/audio.js', import.meta.url), 'utf8')
    for (const nome of Object.values(S)) expect(audio).toMatch(new RegExp(`^  ${nome}: '/audio/`, 'm'))
  })

  test('o primeiro papel toca uma vez e as falas comuns ficam em silêncio', () => {
    const t = new SonsHistoria()
    expect(t.passo({ abertura: false })).toBeNull()
    expect(t.passo(base)).toBe(S.papelNovo)
    expect(t.passo(base)).toBeNull()
    expect(t.passo({ ...base, cartao: falas[0].chegada })).toBeNull()
  })

  test('o nó cala-se na primeira vitória, que já tem som, e toca uma vez ao repetir a rota', () => {
    const t = new SonsHistoria()
    t.passo(base)
    expect(t.passo({ ...queda(0), vitorias: 1 })).toBeNull()
    expect(t.passo({ ...queda(0), vitorias: 1 })).toBeNull()
    // Ao voltar ao Forte sem recarregar, o som da vitória não deve ter
    // consumido o toque do nó. O aviso tem prioridade sobre a descoberta.
    const volta = {...queda(0),vitorias:1,repetida:true}
    expect(t.passo({...volta,inimigos:[{vida:2,fase:'aviso'}]})).toBeNull()
    expect(t.passo(volta)).toBe(S.noSolto)
    expect(t.passo(volta)).toBeNull()
    const repetida = new SonsHistoria()
    repetida.passo({ ...base, vitorias: 1 })
    expect(repetida.passo({ ...queda(0), vitorias: 1 })).toBe(S.noSolto)
    expect(repetida.passo({ ...queda(0), vitorias: 1 })).toBeNull()
  })

  test('a revelação real vira três vezes e o final toca um só som', () => {
    const t = new SonsHistoria(), final = new Final(), sons = []
    const porto = { pos: { x: 2, z: 2 }, noChao: true, vitorias: 8, p6: true, p8: true }
    const raposa = estado => ({ modelo: { visible: true }, guia: { estado } })
    const passo = extra => {
      final.passo(.25, { ...porto, raposa: raposa('sentar'), ...extra })
      const som = t.passo({ ...base, vitorias: 8, final })
      if (som) sons.push(som)
    }
    t.passo({ ...base, vitorias: 8, final })
    for (let i = 0; i < 200; i++) passo()
    expect(sons).toEqual([S.folhaVirando, S.folhaVirando, S.folhaVirando])
    passo({ acenar: true })
    passo({ raposa: raposa('andar'), andando: true })
    for (let i = 0; i < 40; i++) passo()
    expect(sons.slice(3)).toEqual([S.gestoFinal, S.final])

    const reaberto = new SonsHistoria(), salvo = new Final(final.estado())
    salvo.passo(.25, { ...porto, raposa: raposa('sentar') })
    expect(reaberto.passo({ ...base, vitorias: 8, final: salvo })).toBeNull()
  })

  test('nada toca num ataque, em perigo ou com H; o momento espera', () => {
    for (const pausa of [{ oculto: true }, { perigo: true }, { inimigos: [{ vida: 1, fase: 'aviso' }] }, { inimigos: [{ vida: 1, fase: 'ataque' }] }]) {
      const t = new SonsHistoria()
      t.passo({ abertura: false })
      expect(t.passo({ ...base, ...pausa })).toBeNull()
      expect(t.passo(base)).toBe(S.papelNovo)
    }
  })
})
