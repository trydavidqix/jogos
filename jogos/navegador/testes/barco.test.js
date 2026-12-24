import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { Barco } from '../src/veiculos/barco.js'
import { NOS_BARCO } from '../src/veiculos/barcoModelo.js'

const simular = (b, n, entrada) => { for (let i = 0; i < n; i++) b.passo(1 / 60, entrada) }

describe('Barco — física para dois jogadores', () => {
  it('acelera para frente, faz curva no leme e anda de ré', () => {
    const b = new Barco()
    simular(b, 90, { acelerar: 1 })
    expect(b.z).toBeGreaterThan(5)
    expect(b.velocidade).toBeGreaterThan(5)

    const ang0 = b.angulo
    simular(b, 45, { acelerar: 1, direcao: 1 })
    expect(b.angulo).toBeLessThan(ang0 - .3)
    expect(b.x).toBeLessThan(-1)

    const r = new Barco()
    simular(r, 90, { acelerar: -1 })
    expect(r.z).toBeLessThan(-1)
    expect(r.velocidade).toBeLessThan(0)
  })

  it('copiloto abre vela no turbo aumentando velocidade, consome energia e recarrega ao soltar', () => {
    const motor = new Barco({ ventoAngulo: 0, ventoForca: 1 })
    simular(motor, 180, { acelerar: 1 })

    const vela = new Barco({ ventoAngulo: 0, ventoForca: 1 })
    simular(vela, 120, { acelerar: 1, turbo: true })
    expect(vela.turbo).toBe(true)
    expect(vela.vela).toBeGreaterThan(.8)
    expect(vela.energia).toBeLessThan(.5)
    expect(vela.velocidade).toBeGreaterThan(motor.velocidade + 3)

    const energiaAntes = vela.energia
    simular(vela, 120, { acelerar: 1, turbo: false })
    expect(vela.energia).toBeGreaterThan(energiaAntes + .2)
  })

  it('velaDir orienta a retranca e mira o canhão d água', () => {
    const b = new Barco()
    simular(b, 40, { velaDir: 1 })
    expect(b.retranca).toBeGreaterThan(.6)
    expect(b.canhaoAngulo).toBeGreaterThan(.25)

    simular(b, 80, { velaDir: -1 })
    expect(b.retranca).toBeLessThan(-.3)
    expect(b.canhaoAngulo).toBeLessThan(-.25)
  })

  it('flutuação em 4 pontos inclina pelas ondas, salta na rampa e registra impacto na água', () => {
    const mar = (x, z, t) => .35 * Math.sin(z * .3 + t * 2) + .18 * Math.cos(x * .25)
    const rampa = (x, z) => (Math.abs(x) < 3 && z > 10 && z < 22) ? (z - 10) * .28 : -Infinity
    const b = new Barco({ onda: mar, rampa, z: 0 })
    simular(b, 180, { acelerar: 1, turbo: true })
    expect(b.z).toBeGreaterThan(15)

    let saiu = false, bateu = 0
    for (let i = 0; i < 240; i++) {
      b.passo(1 / 60, { acelerar: 1 })
      if (!b.noMar) saiu = true
      if (b.impacto > bateu) bateu = b.impacto
    }
    expect(saiu).toBe(true)
    expect(bateu).toBeGreaterThan(1)
  })

  it('canhão d água dispara projéteis à frente com cadência e recuo', () => {
    const b = new Barco()
    simular(b, 5, { atirar: true, velaDir: .5 })
    const tiros1 = b.consumirTiros()
    expect(tiros1.length).toBeGreaterThanOrEqual(1)
    expect(tiros1[0].vz).toBeGreaterThan(12)
    expect(tiros1[0].vy).toBeGreaterThan(1)
    expect(b.canhaoRecuo).toBeGreaterThan(.2)
    expect(b.consumirTiros()).toHaveLength(0)

    simular(b, 30, { atirar: true })
    expect(b.consumirTiros().length).toBeGreaterThanOrEqual(2)
  })

  it('limites da arena e entradas inválidas não corrompem o barco', () => {
    const b = new Barco({ raio: 20, x: 18 })
    b.vx = 18
    simular(b, 60, { acelerar: NaN, direcao: Infinity, velaDir: NaN })
    expect(Math.hypot(b.x, b.z)).toBeLessThanOrEqual(20.01)
    expect(Number.isFinite(b.x)).toBe(true)
    expect(Number.isFinite(b.y)).toBe(true)
    expect(Number.isFinite(b.inclina)).toBe(true)
  })
})

describe('Barco — modelo 3D barco1.glb', () => {
  const arquivo = path.resolve(import.meta.dirname, '..', 'public', 'veiculos', 'barco1.glb')

  it('existe, tem tamanho razoável (< 2 MB) e contém todos os nós esperados', () => {
    const st = fs.statSync(arquivo)
    expect(st.size).toBeGreaterThan(40000)
    expect(st.size).toBeLessThan(2_000_000)

    const buf = fs.readFileSync(arquivo)
    expect(buf.toString('utf8', 0, 4)).toBe('glTF')
    expect(buf.readUInt32LE(4)).toBe(2)

    const jsonLen = buf.readUInt32LE(12)
    const gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen))
    const nomes = new Set((gltf.nodes || []).map(n => n.name))
    for (const nome of NOS_BARCO) expect(nomes.has(nome)).toBe(true)

    let tris = 0
    for (const mesh of gltf.meshes || []) {
      for (const p of mesh.primitives || []) {
        const acc = gltf.accessors[p.indices ?? p.attributes.POSITION]
        tris += p.indices !== undefined ? acc.count / 3 : acc.count / 3
      }
    }
    expect(tris).toBeGreaterThan(2000)
    expect(tris).toBeLessThan(15000)
  })
})
