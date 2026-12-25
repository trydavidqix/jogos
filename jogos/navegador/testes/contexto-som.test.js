import { afterEach, expect, it, vi } from 'vitest'

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules() })

async function abrir() {
  const criados = []
  class Contexto { constructor() { criados.push(this) } async close() { this.fechado = true } }
  vi.stubGlobal('window', { AudioContext: Contexto })
  return { criados, ...await import('../src/sistemas/contexto-som.js') }
}

it('cria o som ao carregar e entrega sempre o mesmo', async () => {
  const { criados, pedirSom } = await abrir()
  expect(criados).toHaveLength(1)
  expect(pedirSom()).toBe(criados[0])
  expect(pedirSom()).toBe(criados[0])
  expect(criados).toHaveLength(1)
})

it('só fecha quando o último larga, e abre outro se voltarem a pedir', async () => {
  const { criados, pedirSom, largarSom } = await abrir()
  pedirSom(); pedirSom(); largarSom()
  expect(criados[0].fechado).toBeUndefined()
  largarSom(); largarSom()
  expect(criados[0].fechado).toBe(true)
  expect(pedirSom()).toBe(criados[1])
})

it('sem Web Audio o jogo segue calado', async () => {
  vi.stubGlobal('window', {})
  const { pedirSom, largarSom } = await import('../src/sistemas/contexto-som.js')
  expect(pedirSom()).toBeNull()
  expect(largarSom).not.toThrow()
})
