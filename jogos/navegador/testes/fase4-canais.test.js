import { expect, it } from 'vitest'
import * as plano from '../src/fase4/plano.js'
import { Canais } from '../src/fase4/canais.js'

const { NASCENTE, ROCHAS, CONCHAS, AREAL } = plano
function abrir(c, pontos, raio = .94) {
  let a = NASCENTE
  for (const b of pontos) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .28)
    for (let i = 0; i <= n; i++) c.cavar(a.x + (b.x-a.x)*i/n, a.z + (b.z-a.z)*i/n, raio, .35)
    a = b
  }
}
function simular(c, segundos) {
  for (let i = 0; i < segundos * 60; i++) c.passo(1/60)
}

it('leva a água às três conchas por um canal com curvas e conserva a flor', () => {
  const c = new Canais(plano)
  abrir(c, [{x: 2, z: -24}, CONCHAS[0], {x: 0, z: -31}, {x: 0, z: -37}, CONCHAS[1], {x: -6, z: -45}, CONCHAS[2]])
  const inicio = performance.now()
  simular(c, 42)
  console.log('Canais.passo, média em ms', (performance.now() - inicio) / (42 * 60))
  for (const p of CONCHAS) expect(c.nivel(p.x, p.z)).toBeGreaterThan(c.fundo(p.x, p.z))
  const flor = c.flor.slice()
  expect(c.amostra(flor, 0, -36)).toBeGreaterThan(.9)
  c.cavar(0, -36, 1, 1)
  simular(c, 1)
  expect(c.flor.every((v, k) => v >= flor[k])).toBe(true)
  expect(c.agua.every((v, k) => v === 0 || v < c.cava[k])).toBe(true)
})

it('avança perto de 2 m/s, não salta areia intacta, alcança o trecho reconectado', () => {
  const c = new Canais(AREAL)
  abrir(c, [{x: 1, z: NASCENTE.z}])
  c.cavar(4, NASCENTE.z)
  const chegou = () => c.nivel(1, NASCENTE.z) != null
  simular(c, 3.5)
  expect(chegou()).toBe(false)
  simular(c, 2.5)
  expect(chegou()).toBe(true)
  expect(c.nivel(4, NASCENTE.z)).toBeNull()
  abrir(c, [{x: 4, z: NASCENTE.z}])
  simular(c, 3)
  expect(c.nivel(4, NASCENTE.z)).not.toBeNull()
})

it('uma rocha interrompe o fluxo até cavar a volta', () => {
  const c = new Canais(), p = ROCHAS[0], alvo = { x: 3, z: p.z }
  abrir(c, [p, alvo], .7)
  simular(c, 10)
  expect(c.nivel(alvo.x, alvo.z)).toBeNull()
  abrir(c, [{x: 2, z: -24}, alvo])
  simular(c, 10)
  expect(c.nivel(alvo.x, alvo.z)).not.toBeNull()
  expect(c.agua.every((v, k) => !c.pedra[k] || (!v && !c.cava[k]))).toBe(true)
})

it('uma derivação feita depois abastece as conchas em outra ordem', () => {
  const c = new Canais()
  const canto = {x:-6,z:-45}
  abrir(c,[{x:-7,z:-36},canto,CONCHAS[2]])
  simular(c,26)
  const cheias = () => CONCHAS.map(p => c.nivel(p.x,p.z)!=null)
  expect(cheias()).toEqual([false,false,true])
  abrir(c,[CONCHAS[1]])
  simular(c,12)
  expect(cheias()).toEqual([false,true,true])
  abrir(c,[{x:3,z:-24},CONCHAS[0]])
  simular(c,16)
  expect(cheias()).toEqual([true,true,true])
})
