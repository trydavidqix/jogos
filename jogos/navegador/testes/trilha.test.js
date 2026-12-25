import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { criarTrilha, escolher, lugares, volume } from '../src/trilha/trilha.js'

const falso = () => {
  const feitos = []
  const novo = url => { const e = { url, volume: 1, paused: true, duration: 100, currentTime: 0, play() { e.paused = false; return Promise.resolve() }, pause() { e.paused = true } }; feitos.push(e); return e }
  return { feitos, novo }
}
const correr = async (t, s) => { for (let i = 0; i < s * 20; i++) { t.passo(.05); await null; await null } }

describe('trilha sonora', () => {
  it('toda página aponta para um ficheiro que existe', () => {
    for (const f of new Set([...Object.values(lugares), 'luta', 'chefe', 'fuga'])) expect(existsSync('public/musica/' + f + '.ogg'), f).toBe(true)
  })
  it('passa à luta, à fuga e volta ao lugar', () => {
    expect(escolher('fase7', { emCombate: true })).toBe('luta')
    expect(escolher('fase8', { emCombate: true })).toBe('chefe')
    expect(escolher('fase5', { modo: 'fuga' })).toBe('fuga')
    expect(escolher('fase7', { emCombate: true, terminada: true })).toBe('floresta')
  })
  it('troca de faixa sem corte e larga a antiga', async () => {
    const { feitos, novo } = falso(), t = criarTrilha('fase7', novo, () => ({ musica: 70 }))
    await correr(t, 3)
    expect(feitos).toHaveLength(1)
    const cheio = feitos[0].volume
    t.ouvir({ emCombate: true }); await correr(t, 1)
    expect(feitos[1].url).toContain('luta')
    expect(feitos[0].volume).toBeGreaterThan(0)
    expect(feitos[0].volume).toBeLessThan(cheio)
    await correr(t, 3)
    expect(feitos[0].paused).toBe(true)
    expect(t.vozes).toHaveLength(1)
  })
  it('emenda a própria música antes do fim', async () => {
    const { feitos, novo } = falso(), t = criarTrilha('mundo', novo, () => null)
    await correr(t, 3); feitos[0].currentTime = 97; await correr(t, .2)
    expect(feitos).toHaveLength(2)
    expect(feitos[1].url).toContain('mapa')
  })
  it('baixa nos cartões e cala com o volume a zero', async () => {
    const p = { musica: 70 }, { feitos, novo } = falso(), t = criarTrilha('mundo', novo, () => p)
    await correr(t, 3); const cheio = feitos[0].volume
    t.ouvir(null, true); await correr(t, .1)
    expect(feitos[0].volume).toBeCloseTo(cheio * .45)
    p.musica = 0; await correr(t, 4)
    expect(t.vozes).toHaveLength(0)
    expect(volume({ musica: 70, calmo: true })).toBeLessThan(volume({ musica: 70 }))
  })
})
