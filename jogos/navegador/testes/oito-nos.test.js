// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { test, expect, vi } from 'vitest'
import { criarExpedicao } from '../src/campanha/expedicao.js'
import { Conversa, falas, mira, reliquias, avisoForte } from '../src/campanha/falas.js'
import { desenho } from '../src/mapa/desenhos.js'
import { criarTextos } from '../src/sistemas/textos.js'
import { Travessia } from '../src/sistemas/travessia.js'

vi.mock('../src/campanha/terras.js', () => ({
  criarTerras: () => ({ cena: { add() {} }, liberar() {} })
}))
vi.mock('../src/campanha/valdora.js', () => ({ carregarVila() {} }))

const html = readFileSync('mundo.html', 'utf8').split('<body>')[1].split('</body>')[0]
const el = id => document.getElementById(id)

test('o mesmo bilhete troca o nó pela pista, sem deixar a pista na fala seguinte', () => {
  document.body.innerHTML = html
  const { bilhete } = criarTextos()
  const papel = el('bilhete'), pista = papel.querySelector('.pista-rota'), corda = papel.querySelector('.corda')
  bilhete(avisoForte)
  expect(papel.matches('.pisada')).toBe(true)
  for (const r of falas) {
    const conversa = new Conversa(r.rota, { estado: 2 })
    bilhete(conversa.passo(.01, { estado: 2, naArena: true }))
    expect(papel.matches('.pisada')).toBe(false)
    expect(pista.textContent).toContain('Nó apertado')
    expect(corda.hidden).toBe(true)
    bilhete(conversa.passo(.01, { estado: 3 }))
    expect(papel.querySelector('p').textContent).toBe(r.queda.texto)
    expect(corda.hidden).toBe(false)
    expect(corda.textContent).toContain('Nó aberto')
    const molde = document.createElement('div')
    molde.innerHTML = desenho(r.desenho)
    expect(pista.innerHTML).toBe(molde.innerHTML)
    bilhete(reliquias[r.rota])
    expect(pista.innerHTML).toBe('')
    expect(corda.hidden).toBe(true)
    expect(papel.querySelector('strong').textContent).toBe(reliquias[r.rota].titulo)
  }
})

test('Valdora retoma no disco e troca a barra pela pista no próprio quadro da arma', async () => {
  // A passagem cria a camada de transição durante a carga do mapa.
  document.body.innerHTML = html + '<div id="nevoa" hidden></div>'
  const mov = new Travessia()
  localStorage.setItem('ambar-expedicoes-v1', JSON.stringify({ vitorias: 1, check: 2 }))
  const rota = criarExpedicao({
    mov, cena: {}, camera: { clone() {} }, preparar() {}, marcos: { fase: {} },
    heroi: () => ({ cana() {} })
  })
  const tecla = code => window.dispatchEvent(new KeyboardEvent('keydown', { code }))
  tecla('KeyB')
  rota.controle(.01, {}, true)
  tecla('Digit2')
  await vi.waitFor(() => {
    rota.controle(.52, {}, true)
    expect(rota.ativo).toBe(true)
  })
  rota.controle(.52, {}, true)
  const j = rota.jogo
  expect(rota.cartao(.01)).toBeNull()
  mov.mudarArea(j, j.r.vendedor, 0)
  rota.passo(.01, { pescar: true })
  expect(rota.cartao(.01)).toBe(mira.primeira)
  expect(el('recibo-mira').hidden).toBe(false)
  expect([...el('recibo-mira').querySelectorAll('p')].map(p => p.textContent))
    .toEqual(mira.recibo.map(c => c.titulo + ' — ' + c.texto))
  mov.mudarArea(j, j.r.arena, 0)
  expect(rota.cartao(.01)).toBe(falas[1].apresentacao)
  expect(el('batalha').hidden).toBe(false)
  j.boss.fase = 'aviso'
  expect(rota.cartao(8)).toBeNull()
  j.boss.fase = 'ataque'
  expect(rota.cartao(8)).toBeNull()
  j.boss.fase = 'pausa'
  j.boss.relogio = 1
  expect(rota.cartao(.01, true)).toBeNull()
  expect(rota.cartao(.01)).toBe(falas[1].apresentacao)
  rota.passo(.01, {})
  expect(j.golpear(j.boss, mov, 1200)).toBe(true)
  expect(rota.cartao(.01)).toBe(falas[1].queda)
  expect(el('batalha').hidden).toBe(true)
  expect(el('nome-chefe').textContent).toBe('')
  expect(rota.vitorias).toBe(2)
  mov.mudarArea(j, j.r.marco, 0)
  expect(rota.cartao(6)).toBeNull()
  for(let n=0;n<2;n++){
    tecla('KeyB')
    rota.controle(.01, {}, true)
    const pistas = [...el('falas-guardadas').querySelectorAll('p')].map(p => p.textContent)
    expect(pistas.filter(s => s.includes(falas[1].arco.texto))).toHaveLength(1)
    expect(pistas.join(' ')).not.toContain(mira.posR8.texto)
    tecla('Escape')
  }
})
