import { statSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import { acoes, preparar, criarSonsOlhos } from '../src/olhos/sons.js'

function partida(bicho) {
  const mix = { tocar: vi.fn(), ajustar: vi.fn() }
  const ouvintes = new Set()
  const jogo = {
    mov: { preso: false }, sentido: 0, perigo: 0,
    ouvir(fn) { ouvintes.add(fn); return () => ouvintes.delete(fn) },
  }
  const sons = criarSonsOlhos(mix, bicho)
  sons.atualizar(jogo, 0)
  const emitir = (tipo, dados) => ouvintes.forEach(fn => fn({ tipo, ...dados }))
  return { jogo, mix, sons, emitir }
}

it('todos os sons preparados existem na pasta que audioDaPagina usa', () => {
  for (const nome of preparar) {
    const pasta = acoes.includes(nome) ? 'acoes' : 'sons'
    const arquivo = new URL(`../public/mapa/${pasta}/${nome}.mp3`, import.meta.url)
    expect(statSync(arquivo).size).toBeGreaterThan(0)
  }
})

it.each(['abelha', 'esquilo', 'peixe'])('%s baixa o fundo, responde uma vez e desliga', bicho => {
  const { jogo, mix, sons, emitir } = partida(bicho)
  const fundo = bicho === 'peixe' ? 'mergulho' : 'bosque'
  const volume = () => mix.ajustar.mock.lastCall[0][fundo]
  expect(preparar).toContain(fundo)
  const normal = volume()
  jogo.sentido = 1
  sons.atualizar(jogo, .2)
  expect(volume()).toBeGreaterThan(0)
  expect(volume()).toBeLessThan(normal)
  const eventos = ['pousar', 'saltar', 'certo', 'errado', 'parte', 'fim', 'voltar']
  if (bicho === 'abelha') eventos.push('nectar', 'mel')
  if (bicho === 'esquilo') eventos.push('passo', 'cavar', 'enterrar', 'folhas', 'gaio')
  if (bicho === 'peixe') eventos.push('juntou')
  for (const tipo of eventos) emitir(tipo, { olha: true })
  emitir('sentido', { ligado: true })
  emitir('sentido', { ligado: false })
  sons.desligar()
  emitir('fim')
  expect(mix.ajustar).toHaveBeenLastCalledWith({})
  expect(mix.tocar).toHaveBeenCalledTimes(eventos.length + 2)
  for (const [nome] of mix.tocar.mock.calls) expect(preparar).toContain(nome)
})

it('cada abano produz uma batida contável', () => {
  const { mix, emitir } = partida('abelha')
  for (let n = 1; n <= 8; n++) {
    emitir('abano', { n })
    expect(mix.tocar).toHaveBeenCalledTimes(n)
    expect(preparar).toContain(mix.tocar.mock.lastCall[0])
  }
})

it('as três ondas têm timbres diferentes e perdem volume com a distância', () => {
  const { mix, emitir } = partida('peixe')
  const timbres = new Set()
  for (const ritmo of ['amigo', 'caranguejo', 'lanterna']) {
    let anterior = 1
    for (const dist of [0, 3, 12, 30]) {
      emitir('onda', { ritmo, dist })
      const [nome, volume] = mix.tocar.mock.lastCall
      expect(preparar).toContain(nome)
      expect(volume).toBeGreaterThan(0)
      expect(volume).toBeLessThan(anterior)
      anterior = volume
      timbres.add(nome)
    }
  }
  expect(timbres.size).toBe(3)
  expect(mix.tocar).toHaveBeenCalledTimes(12)
})
