// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { test, expect } from 'vitest'
import { Aposta } from '../src/mapa/historia.js'
import { Fase } from '../src/campanha/fase.js'
import { Companheiro } from '../src/companheiro/companheiro.js'
import { Travessia } from '../src/sistemas/travessia.js'
import { criarTextos } from '../src/sistemas/textos.js'

const bilhete = 'Quem pescou o filhote tem que soltar a linha.'
const alternativa = 'Mas ela vem porque quer. Quer, né?'
const faseNova = () => new Fase({ getItem: () => null, setItem() {} })
const parada = { modelo: { visible: true }, guia: { estado: 'parado' } }
const sentada = { modelo: { visible: true }, guia: { estado: 'sentar' } }
const solo = { raposa: sentada, noChao: true }

test.each([0, 180])('vitória acompanha a guia real após %i quadros de corrida', passos => {
  const historia = new Aposta(faseNova())
  const mov = new Travessia()
  const raposa = { modelo: { visible: true }, guia: new Companheiro() }
  const falas = []
  for (let i = 0; i < passos + 1500; i++) {
    const andando = i < passos
    mov.passo(1/60, andando ? { x: 0, z: 1, correr: true } : {}, 0)
    raposa.guia.passo(1/60, mov)
    const cartao = historia.passo(1/60, { raposa, noChao: mov.noChao, andando })
    if (cartao && falas.at(-1) !== cartao.texto) {
      falas.push(cartao.texto)
      if (cartao.texto === 'Ganhei!') expect(raposa.guia.estado).toBe('sentar')
    }
  }
  expect(falas).toEqual(['Duvido você fazer essa raposa sentar sem dizer nada.',
    'Ganhei!', bilhete, 'Eu nem usei isca!', 'Se eu soltar, você vai embora?'])
  historia.encontrar()
  expect(historia.passo(1, { ...solo, campanha: true })).toBeNull()
})

test('a dica acompanha a aposta e só a raposa visível em solo pode ganhar', () => {
  const a = new Aposta(faseNova())
  expect(a.passo(1, { raposa: parada }).dica).toBeUndefined()
  expect(a.passo(1, { raposa: parada }).dica).toBe('WASD para andar. E se você parar?')
  expect(a.passo(15, { ...solo, andando: true }).tipo).toBe('raposa')
  expect(a.passo(1, { ...solo, noChao: false }).tipo).toBe('raposa')
  expect(a.passo(1, { ...solo, raposa: { ...sentada, modelo: { visible: false } } })).toBeNull()
  expect(a.passo(.01, solo).texto).toBe('Ganhei!')
})

test('peixe durante a aposta, sem cobrir a fisgada nem repetir a fala na rota', () => {
  const a = new Aposta(faseNova())
  expect(a.passo(5, { ...solo, pescando: 'puxar' })).toBeNull()
  a.encontrar()
  expect(a.passo(1, solo).texto).toBe(bilhete)
  a.encontrar()
  expect(a.passo(5, { ...solo, campanha: true }).texto).toBe(alternativa)
  expect(a.passo(5, solo)).toBeNull()
})

test.each(['cristal0','cristal1','cristal2'])('só o cristal novo abre a dobra, mesmo com H (%s)', id => {
  const fase = faseNova()
  fase.marcar(id === 'cristal0' ? 'cristal1' : 'cristal0')
  const a = new Aposta(fase)
  fase.marcar('segredo0')
  expect(a.passo(1, { raposa: parada }).tipo).toBe('raposa')
  fase.marcar(id)
  expect(a.passo(10, { ...solo, oculto: true })).toBeNull()
  expect(a.passo(.1, solo).texto).toBe(bilhete)
})

test('a rota abre o bilhete e suspende a leitura durante avisos e ataques', () => {
  const a = new Aposta(faseNova())
  expect(a.passo(1, { ...solo, campanha: true }).texto).toBe(bilhete)
  for (const fase of ['aviso','ataque']) {
    expect(a.passo(7, { ...solo, inimigos: [{ fase, vida: 1 }] })).toBeNull()
  }
  expect(a.passo(4, solo).texto).toBe(bilhete)
  expect(a.passo(1, solo).texto).toBe(alternativa)
})

test('sem modelo, a primeira caminhada apresenta o papel sem prometer a aposta', () => {
  const a = new Aposta(faseNova())
  expect(a.passo(10, { raposa: null })).toBeNull()
  expect(a.passo(.1, { raposa: null, andando: true }).texto).toBe(bilhete)
})

test('um cartão só, sem modificar a dica, os comandos ou o armazenamento', () => {
  document.body.innerHTML = readFileSync('mundo.html', 'utf8').split('<body>')[1].split('</body>')[0]
  const textos = criarTextos(), a = new Aposta(faseNova())
  const papel = document.querySelector('#bilhete'), ajuda = document.querySelector('#ajuda').innerHTML
  const dados = JSON.stringify(localStorage)
  document.querySelector('#dica').textContent = 'F agora!'
  textos.bilhete(a.passo(2, { raposa: parada }))
  expect(papel.querySelector('small').textContent).toContain('WASD')
  textos.bilhete(a.passo(.1, solo))
  textos.bilhete(a.passo(2.5, solo))
  expect(document.querySelectorAll('#bilhete:not([hidden])')).toHaveLength(1)
  expect(papel.querySelector('p').textContent).toBe(bilhete)
  expect(papel.querySelector('small').textContent).toBe('')
  textos.bilhete(null)
  expect(papel.hidden).toBe(true)
  expect(document.querySelector('#dica').textContent).toBe('F agora!')
  expect(document.querySelector('#ajuda').innerHTML).toBe(ajuda)
  expect(JSON.stringify(localStorage)).toBe(dados)
})
