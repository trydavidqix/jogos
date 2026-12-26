import { beforeAll, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { criarFundo } from '../src/fase3/fundo3.js'
import { criarLugares } from '../src/fase3/lugares.js'
import { altura, PEROLA_NACAR } from '../src/fase3/plano.js'
import { JogoPeixe, AJUDA, ESCONDERIJOS, PARTES, toque } from '../src/olhos/peixe.js'

// Sem GPU: só as imagens são substituídas. A malha das rochas, a semente dos
// corais e os cilindros da nave são os mesmos da página.
let colisores
beforeAll(async () => {
  vi.stubGlobal('self', globalThis)
  vi.stubGlobal('createImageBitmap', async () => ({ width: 1, height: 1 }))
  vi.spyOn(T.TextureLoader.prototype, 'loadAsync').mockResolvedValue(new T.Texture())
  vi.spyOn(GLTFLoader.prototype, 'loadAsync').mockImplementation(function (url) {
    const bytes = readFileSync(new URL('../public/' + url, import.meta.url))
    return this.parseAsync(Uint8Array.from(bytes).buffer, '')
  })
  try {
    const fundo = await criarFundo(new T.Scene(), { tx: {} })
    const locais = criarLugares(T)
    colisores = [...fundo.colisores, ...locais.colisores]
    expect(fundo.colisores.length).toBeGreaterThan(0)
    expect(locais.colisores.filter(c => c.z > 5)).toHaveLength(13)
  } finally {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  }
}, 30000)

const dt = 1 / 30
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
function nadar(j, alvo, tolerancia = .55) {
  let parar = 0
  for (let k = 0; k < 1300; k++) {
    const m = j.mov, p = m.pos, a = typeof alvo === 'function' ? alvo() : alvo
    if (dist(p, a) < tolerancia) return
    const x = a.x - p.x, z = a.z - p.z, y = a.y - p.y
    // Soltar a direção, esperar a frenagem e mais dois segundos em silêncio.
    if (j.perigo > .48 && j.amigos.length < 5 && !parar) parar = 80
    const quieto = parar > 0
    if (quieto) parar--
    j.passo(dt, {
      sentido: true, olhaX: m.rumo - Math.atan2(x, z),
      frente: quieto ? 0 : Math.min(1, Math.hypot(x, z) * .6),
      sobe: quieto ? 0 : Math.max(-1, Math.min(1, y)),
    })
  }
  throw Error('Sem chegar ao alvo ' + JSON.stringify([j.semente, j.mov.pos, alvo]))
}

it.each([1,2,3,4,5,6,7,8,9,10])('só com entradas, do recife à pérola, semente %i', semente => {
  const j = new JogoPeixe({ semente, colisores })
  expect(j.mov.rumo).toBe(Math.PI)
  for (let i = 0; i < 5; i++) {
    expect(j.objetivo).toMatchObject({ id: 'amigos', segredo: true })
    nadar(j, j.objetivo)
    j.passo(dt, { agiu: true, sentido: true })
    expect(j.cardume).toHaveLength(i + 1)
  }
  expect(j.objetivo.id).toBe('lanterna')
  nadar(j, () => j.objetivo, 3.55)
  expect(j.lanterna.sono).toBe(true)
  expect(j.perigo).toBe(0)
  expect(j.objetivo.id).toBe('concha')
  nadar(j, j.objetivo)
  for (let k = 0; k < 160; k++) j.passo(dt, {})
  expect(j.terminada).toBe(true)
  const retomada = new JogoPeixe({ colisores })
  expect(retomada.repor(j.estado())).toBe(true)
  expect(retomada.lanterna.sono && retomada.terminada).toBe(true)
  expect(j.objetivo.id).toBe('fim')
  expect([...j.feitos]).toEqual(PARTES)
  expect(j.eventos.filter(e => e.tipo === 'juntou')).toHaveLength(5)
  expect(j.eventos.filter(e => e.tipo === 'fim')).toHaveLength(1)
  expect(j.eventos.some(e => e.tipo === 'voltar')).toBe(false)
})

it('todos os esconderijos e abrigos são acessíveis com o fundo real', () => {
  expect(ESCONDERIJOS.length).toBeGreaterThanOrEqual(14)
  const j = new JogoPeixe({ semente: 8, colisores })
  for (const [i, a] of ESCONDERIJOS.entries()) {
    for (const b of ESCONDERIJOS.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(5)
  }
  for (const a of [...ESCONDERIJOS, ...j.anemonas]) {
    j.reiniciar(8)
    expect(j.mov.bloqueado(a.x, a.z, a.y)).toBe(false)
    nadar(j, a)
    expect(dist(j.mov.pos, a)).toBeLessThan(.55)
  }
  const posicoes = j.esconderijos.map(a => a.x)
  j.reiniciar(9)
  expect(j.esconderijos.map(a => a.x)).not.toEqual(posicoes)
})

it('dois toques e pausa, intervalos irregulares e pulso longo', () => {
  function pulsos(ritmo, fim) {
    const t = []
    let antes = false
    for (let i = 0; i < fim; i++) {
      const ativo = toque(ritmo, i / 100) > 0
      if (ativo && !antes) t.push(i)
      antes = ativo
    }
    return t
  }
  expect(pulsos('amigo', 560)).toEqual([0, 39, 280, 319])
  const crab = pulsos('caranguejo', 670)
  expect(new Set(crab.slice(1).map((t, i) => t - crab[i])).size).toBeGreaterThan(2)
  expect(pulsos('lanterna', 380)).toEqual([0])
  expect(toque('lanterna', .25)).toBeGreaterThan(toque('amigo', .25))
})

it('só V mostra e toca as ondas próximas, sem repetir o áudio ao desenhar', () => {
  const j = new JogoPeixe({ semente: 1 })
  const a = j.esconderijos[0]
  j.mov.colocar(a)
  for (let i = 0; i < 90; i++) j.passo(dt, {})
  expect(j.ondas()).toEqual([])
  expect(j.eventos.some(e => e.tipo === 'onda')).toBe(false)
  for (let i = 0; i < 84; i++) {
    j.passo(dt, { sentido: true })
    for (const o of j.ondas()) {
      if (o.idade < 0 || o.idade > 1 || dist(j.mov.pos, o) > 14) throw Error('anel inválido')
    }
    j.ondas()
  }
  expect(j.eventos.filter(e => e.tipo === 'onda' && e.dist === 0)).toHaveLength(2)
  expect(AJUDA[0]).toBeNull()
  for (let i = 2; i <= 5; i++) {
    expect(AJUDA[i].alcance).toBeLessThan(AJUDA[i - 1].alcance)
    expect(AJUDA[i].ouve).toBeGreaterThan(AJUDA[i - 1].ouve)
  }
})

it('o beliscão empurra de leve e o coral descansa quatro segundos', () => {
  const j = new JogoPeixe({ semente: 43 })
  const a = j.esconderijos[5]
  j.mov.colocar(a)
  j.passo(dt, { agiu: true })
  for (let k = 0; k < 119; k++) j.passo(dt, { agiu: true })
  expect(j.eventos.filter(e => e.tipo === 'errado')).toHaveLength(1)
  expect(j.mov.pos.z).toBeLessThan(a.z)
  expect(a.descanso).toBeGreaterThan(0)
  j.passo(.05, {})
  expect(a.descanso).toBe(0)
  expect(j.feitos.size).toBe(0)
})

it('parar desfaz a procura em dois segundos e o lanterna volta à ronda', () => {
  const j = new JogoPeixe({ semente: 7 })
  const l = j.lanterna
  j.mov.colocar({ ...l, z: l.z + 4, rumo: Math.PI })
  for (let i = 0; i < 6; i++) j.passo(dt, { frente: 1 })
  expect(l.procura).toBe(1)
  for (let i = 0; i < 30; i++) j.passo(dt, {})
  expect(l.procura).toBeGreaterThan(0)
  for (let i = 0; i < 60; i++) j.passo(dt, {})
  expect(l.procura).toBe(0)
  expect(j.perigo).toBe(0)
  expect(j.eventos.some(e => e.tipo === 'voltar')).toBe(false)
})

it('a anêmona protege e é o retorno do próximo encontro', () => {
  const j = new JogoPeixe({ semente: 1 })
  const a = j.anemonas[2]
  j.mov.colocar(a)
  Object.assign(j.lanterna, a, { procura: 1 })
  for (let i = 0; i < 65; i++) j.passo(dt, { frente: .15, olhaX: .2 })
  expect(j.mov.velocidade).toBeGreaterThan(.35)
  expect(j.lanterna.procura).toBe(0)
  expect(dist(j.seguro, a)).toBe(0)
  expect(j.eventos.some(e => e.tipo === 'voltar')).toBe(false)
  j.mov.colocar(j.esconderijos[1])
  j.passo(dt, { agiu: true })
  j.mov.colocar(j.lanterna)
  j.passo(dt, { frente: 1 })
  expect(j.eventos.at(-1).tipo).toBe('voltar')
  expect(dist(j.mov.pos, a)).toBe(0)
  expect(j.cardume).toHaveLength(1)
})

it('o cardume vira junto sem cruzar e só entra quando a concha abre', () => {
  const j = new JogoPeixe({ semente: 5, colisores })
  for (const a of j.esconderijos.slice(0, 5)) {
    j.mov.colocar(a)
    j.passo(dt, { agiu: true })
  }
  j.mov.colocar(j.lanterna)
  j.passo(dt, {})
  expect(j.lanterna.sono).toBe(true)
  for (let i = 0; i < 110; i++) {
    j.passo(dt, { vira: 1, frente: .6 })
    for (const [k, a] of j.cardume.entries()) {
      expect(a.y).toBeGreaterThan(altura(a.x, a.z))
      for (const b of j.cardume.slice(k + 1)) expect(dist(a, b)).toBeGreaterThan(.34)
    }
  }
  j.mov.colocar(PEROLA_NACAR)
  j.passo(dt, {})
  expect(j.concha).toBe(0)
  expect(j.terminada).toBe(false)
  for (let i = 0; i < 60; i++) j.passo(dt, {})
  expect(j.terminada).toBe(true)
})

it('retoma os amigos na mesma ordem e rejeita dados estranhos sem tocar na partida', () => {
  const j = new JogoPeixe({ semente: 177 })
  for (const i of [3, 0, 4]) {
    j.mov.colocar(j.esconderijos[i])
    j.passo(dt, { agiu: true })
  }
  const salvo = JSON.parse(JSON.stringify(j.estado()))
  const outro = new JogoPeixe()
  expect(outro.repor(salvo)).toBe(true)
  expect(outro.estado()).toEqual(salvo)
  expect(outro.objetivo).toMatchObject({ id: 'amigos', segredo: true })
  expect(outro.cardume.map(a => a.cor)).toEqual(j.cardume.map(a => a.cor))
  expect(outro.esconderijos).toEqual(j.esconderijos)
  for (const erro of [{ semente: -1 }, { semente: NaN }, { amigos: [3, 3, 1] }, { amigos: [1, 2, 5] },
    { amigos: Array(3) }, { feitos: ['a0', 'a1', 'concha'] }, { feitos: ['a0'] }, { feitos: null }]) {
    const mov = outro.mov.pos
    expect(outro.repor({ ...salvo, ...erro })).toBe(false)
    expect(outro.estado()).toEqual(salvo)
    expect(outro.mov.pos).toBe(mov)
  }
})
