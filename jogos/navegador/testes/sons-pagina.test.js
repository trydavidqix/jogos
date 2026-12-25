import { describe, expect, it } from 'vitest'
import { contar, essenciais, ficheiros, ler, resumo } from '../src/sons/votos.js'
const partes = [{ id: 'a', nome: 'A Ilha', sons: [{ id: 'a1', nome: 'Pôr casa' }, { id: 'a2', nome: 'Tirar' }] }, { id: 'b', nome: 'Mar', sons: [{ id: 'b1', nome: 'Onda' }] }]
describe('página de sons', () => {
  it('ignora votos estragados', () => { expect(ler('{')).toEqual({}); expect(ler('[1]')).toEqual({}); expect(ler('{"a1":{"voto":"x"},"a2":{"voto":"bom"},"b1":null}')).toEqual({ a2: { voto: 'bom', nota: '' } }) })
  it('o resumo diz o que trocar, o que usar e quantos ficam', () => {
    const v = { a1: { voto: 'trocar', nota: 'mais grave' }, a2: { voto: 'novo', nota: '' }, b1: { voto: 'bom', nota: '' } }, t = resumo(partes, v)
    expect(contar(partes[0].sons, v)).toBe(2); expect(t).toContain('ouvi 3 de 3'); expect(t).toContain('- A Ilha: Pôr casa (a1): mais grave'); expect(t).toContain('Usar o som novo:\n- A Ilha: Tirar (a2)'); expect(t).toContain('Aprovados: 1.')
  })
  it('a lista curta mostra cada gravação uma vez', () => {
    const t = (n) => (m) => m.tocar(n, .1), l = essenciais([{ id: 'a', sons: [{ id: 'a1', tocar: t('pedra') }, { id: 'a-passo-areia', tocar: t('areia') }] }, { id: 'b', sons: [{ id: 'b1', tocar: t('pedra') }, { id: 'b2', tocar: t('pedra'), novo: {} }] }, { id: 'c', sons: [{ id: 'c1', tocar: t('pedra') }] }])
    expect(l.map((p) => p.sons.map((s) => s.id))).toEqual([['a1'], ['b2']])
  })
  it('descobre os ficheiros sem tocar', () => { expect(ficheiros({ fundo: { porto: .1 } })).toEqual(['porto']); expect(ficheiros({ tocar(m) { m.tocar('pedra', .2); m.tocar('folhas', .1) } })).toEqual(['pedra', 'folhas']); expect(ficheiros({ tocar(m, s) { s.ctx.createGain() } })).toEqual([]) })
})
