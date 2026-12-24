// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
import { criarHud, criarSonsFase4 } from '../src/fase4/hud.js'
import { JogoFase4 } from '../src/fase4/jogo.js'

it('HUD sinaliza a traça fora da tela, mostra progresso e remove ouvintes', () => {
  const j = new JogoFase4(), raiz = document.createElement('div'), hud = criarHud(raiz)
  const atualizar = () => hud.atualizar(j,1/60,0)
  atualizar()
  expect(raiz.querySelector('strong').textContent).toContain('moinho')
  j.marcar('aviao')
  j.tracas.push({estado:'pousa', x:j.aviao.x-10, y:j.aviao.y, z:j.aviao.z+10})
  j.trem.entregues = 1
  atualizar()
  expect(raiz.querySelector('.f4-seta').hidden).toBe(false)
  expect(raiz.querySelectorAll('.cheia')).toHaveLength(1)
  j.marcar('cozinha'); j.marcar('praia'); j.conchas[0] = .5
  atualizar()
  expect(raiz.querySelector('.f4-seta').hidden).toBe(true)
  expect(raiz.querySelectorAll('.f4-pecas')[1].firstElementChild.getAttribute('aria-label')).toBe('50%')
  j.terminada = true
  atualizar()
  raiz.querySelector('button').click()
  atualizar()
  expect(j.terminada).toBe(false)
  hud.desligar()
  expect(j.ouvintes.size).toBe(0)
  expect(raiz.children.length).toBe(0)
})

it('aciona síntese e efeitos da fase, sem o mergulho da fase 3', () => {
  const mistura = {tocar:vi.fn(), ajustar:vi.fn()}, fx = {tocar:vi.fn(), desligar:vi.fn()}
  const som = criarSonsFase4(mistura,fx), j = new JogoFase4()
  som.atualizar(j,.1)
  j.marcar('aviao'); som.atualizar(j,.1)
  j.emitir('rolha'); j.emitir('traca'); j.emitir('entrega',{indice:1})
  expect(fx.tocar.mock.calls.map(c=>c[0])).toEqual(expect.arrayContaining(['helice','trem','rolha','traca']))
  expect(mistura.tocar.mock.calls.map(c=>c[0])).toEqual(['roda-corrente','bronze'])
  som.desligar()
  expect(j.ouvintes.size).toBe(0)
})
