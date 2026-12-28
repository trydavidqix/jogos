import { test, expect } from 'vitest'
import { Scene } from 'three'
import { criarMundo } from '../src/mapa/arquipelago.js'
import { Travessia } from '../src/sistemas/travessia.js'
import { Companheiro } from '../src/companheiro/companheiro.js'
import { saltos } from '../src/mapa/relevo.js'

const mundo = criarMundo(new Scene())
const dt = 1 / 60
function partir(x = 0, z = 0) {
  const m = new Travessia(mundo.obstaculo, mundo.solo, mundo.rocha), c = new Companheiro()
  m.mudarArea(null, { x, z }, Math.PI)
  for (let i = 0; i < 30; i++) { m.passo(dt, {}, 0); c.passo(dt, m) }
  return { m, c }
}
const longe = ({ m, c }) => Math.hypot(m.pos.x - c.pos.x, m.pos.z - c.pos.z)
function andar(p, n, e, ver) {
  for (let i = 0; i < n; i++) { p.m.passo(dt, typeof e === 'function' ? e(i) : e, 0); p.c.passo(dt, p.m); ver?.(i) }
}

test('fica ao lado, segue, para perto e senta', () => {
  const p = partir()
  expect(longe(p)).toBeGreaterThan(.6)
  andar(p, 60, { x: 0, z: .45 }); expect(p.c.estado).toBe('andar')
  andar(p, 60, { x: 0, z: 1, correr: true }); expect(p.c.estado).toBe('correr')
  andar(p, 240, {})
  expect(longe(p)).toBeGreaterThan(.55); expect(longe(p)).toBeLessThan(1.9)
  expect(p.c.estado).toBe('sentar')
  const a = { ...p.c.pos }; andar(p, 60, {}); expect(Math.hypot(a.x - p.c.pos.x, a.z - p.c.pos.z)).toBeLessThan(.02)
})

test('afasta-se quando o menino anda contra ela', () => {
  const p = partir(); let perto = 9
  andar(p, 90, { x: 0, z: -1 }, () => { perto = Math.min(perto, longe(p)) })
  expect(perto).toBeGreaterThan(.45)
})

test('some ao voar ou mergulhar e volta a aparecer ao lado', () => {
  const p = partir()
  for (let i = 0; i < 30; i++) p.c.passo(dt, p.m, true)
  expect(p.c.visivel).toBe(false)
  andar(p, 40, {}); expect(p.c.visivel).toBe(true); expect(p.c.presenca).toBe(1); expect(longe(p)).toBeLessThan(1.5)
})

test('a passear pelo mapa não flutua, não dá saltos de posição nem fica para trás', () => {
  let r = 7
  const sorte = () => (r = (r * 16807) % 2147483647) / 2147483647
  const maus = []; let quadros = 0, pulos = 0, nados = 0, pior = 0
  for (const [x, z] of [[0, 0], [0, -8], [-9.5, 3], [10, 0], [-10, -13], [24, 0], [10, -30], [0, -40], [-12, -28]]) {
    if (mundo.solo(x, z) == null) continue
    const p = partir(x, z)
    let e = {}, ant = { ...p.c.pos }, antes = { ...p.m.pos }, fora = 0
    andar(p, 3000, (i) => {
      if (i % 45 === 0) { const a = sorte() * 6.283; e = sorte() < .15 ? {} : { x: Math.sin(a), z: Math.cos(a), correr: sorte() < .6 } }
      return { ...e, saltar: i % 45 === 20 && sorte() < .5, segurarSalto: true }
    }, () => {
      const { c, m } = p; quadros++
      const d = Math.hypot(c.pos.x - ant.x, c.pos.z - ant.z)
      if (c.visivel && c.presenca > .2 && d > .3) maus.push(['pulo', +d.toFixed(2), { ...c.pos }])
      if (!Number.isFinite(c.pos.x + c.pos.y + c.pos.z + c.angulo)) maus.push(['nan'])
      if (c.estado === 'saltar') pulos++; if (c.estado === 'nadar') nados++
      if (c.visivel && !c.salto && !c.bordo && !c.base?.agua) {
        const h = m.piso(c.pos.x, c.pos.z)
        fora = h == null || Math.abs(h - c.pos.y) > .3 ? fora + 1 : 0
        if (fora === 20) maus.push(['flutua', h, { ...c.pos }])
      }
      if (c.visivel && m.noChao) pior = Math.max(pior, longe(p))
      ant = { ...c.pos }; antes = { ...m.pos }
    })
  }
  console.info(quadros, 'quadros,', pulos, 'a saltar,', nados, 'a nadar, distância máxima', pior.toFixed(1), 'falhas', maus.length, JSON.stringify(maus.slice(0, 8)))
  expect(pulos).toBeGreaterThan(100)
  expect(maus).toEqual([])
  expect(pior).toBeLessThan(9)
}, 60000)

test('sobe à pedra que se move e fica em cima dela', () => {
  const pedra = saltos.flat().find((s) => s.movel), p = partir()
  p.m.mudarArea(null, { x: pedra.x, z: pedra.z }, 0)
  const f = p.m.fisica; Object.assign(f, { x: pedra.x, y: pedra.y + .5, z: pedra.z }); Object.assign(p.m.pos, f); p.m.noChao = false
  andar(p, 200, {})
  expect(p.m.plataforma).toBeTruthy()
  expect(p.c.bordo).toBe(p.m.plataforma); expect(p.c.pos.y).toBeCloseTo(pedra.y, 1)
  let pior = 0
  andar(p, 300, {}, () => { pior = Math.max(pior, longe(p)) }); expect(pior).toBeLessThan(1.6)
})

test('a raposa acompanha o trote e a corrida na ponte do Moinho',()=>{
  const p=partir()
  let maximo=0
  for(const correr of [false,true]){
    andar(p,115,{aPe:true,z:1,correr},()=>{maximo=Math.max(maximo,longe(p))})
    expect(p.m.velocidade).toBeCloseTo(correr?p.m.correr:p.m.andar)
  }
  expect(p.m.pos.z).toBeLessThan(-18)
  expect(maximo).toBeLessThan(3)
})
