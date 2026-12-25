import { statSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import { Ilha } from '../src/ilha/regras.js'
import { acoes, preparar, criarSonsIlha } from '../src/ilha/sons.js'

function iniciar() {
  const ilha = new Ilha({ semente: 2 })
  const mix = { tocar: vi.fn(), ajustar: vi.fn() }
  const som = criarSonsIlha(mix)
  ilha.limpar()
  const passo = () => som.atualizar(ilha, 1/60)
  return { ilha, som, mix, passo }
}

it('o catálogo inteiro existe nas pastas do mix', () => {
  for (const nome of preparar) {
    const pasta = acoes.includes(nome) ? 'acoes' : 'sons'
    expect(statSync(new URL('../public/mapa/'+pasta+'/'+nome+'.mp3', import.meta.url)).size).toBeGreaterThan(0)
  }
})

it('os seis andares sobem de tom na terra e na madeira', () => {
  const timbres = new Set()
  for (const z of [8,7]) {
    const { ilha, passo, mix } = iniciar()
    const tons = []
    for (let k=0;k<6;k++) {
      ilha.limpar()
      const inicio = mix.tocar.mock.calls.length
      expect(ilha.fazer({ tipo:'casa', x:10, z }).ok).toBe(true)
      passo()
      const [som,,tom] = mix.tocar.mock.calls[inicio]
      expect(preparar).toContain(som)
      timbres.add(som)
      tons.push(tom)
    }
    expect(tons.every((t,k) => !k || t>tons[k-1])).toBe(true)
  }
  expect(timbres.size).toBe(2)
})

it('toca uma vez sem consumir eventos da página e desliga o ambiente', () => {
  const { ilha, passo, mix, som } = iniciar()
  const lista = [{tipo:'por',oque:'terra'}, {tipo:'por',oque:'coisa',qual:'arvore'},
    ...['tirar','pintar','descobriu','chegou','contente','festa','nao'].map(tipo=>({tipo}))]
  for (const e of lista) {
    ilha.eventos.push(e)
    passo()
    passo()
  }
  expect(ilha.eventos).toEqual(lista)
  expect(mix.tocar).toHaveBeenCalledTimes(lista.length)
  expect(new Set(mix.tocar.mock.calls.map(a=>a[0])).size).toBe(lista.length)
  for (const [nome,volume,tom] of mix.tocar.mock.calls) {
    expect(preparar).toContain(nome)
    expect(volume).toBeLessThanOrEqual(.3)
    expect(tom).toBeLessThan(1.2)
  }
  expect(mix.ajustar.mock.lastCall[0].porto).toBeGreaterThan(0)
  som.desligar()
  expect(mix.ajustar).toHaveBeenLastCalledWith({})
})

it('arrastar não empilha sons e a recusa tem intervalo', () => {
  const { ilha, passo, mix } = iniciar()
  for(let x=1;x<10;x++) ilha.fazer({tipo:'terra',x,z:1})
  passo()
  expect(mix.tocar).toHaveBeenCalledTimes(1)
  for(let k=0;k<8;k++) {
    ilha.limpar()
    ilha.fazer({tipo:'terra',x:1,z:1})
    passo()
  }
  expect(mix.tocar).toHaveBeenCalledTimes(2)
})

