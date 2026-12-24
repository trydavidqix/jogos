import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import * as T from 'three'
import { Nave } from '../src/veiculos/nave.js'
import { NOS_NAVE } from '../src/veiculos/naveModelo.js'
import { criarCenarioNave } from '../src/veiculos/cenarioNave.js'

const simular = (n, q, e) => { for (let i = 0; i < q; i++) n.passo(1 / 60, e) }

describe('Nave-estrela — física de voo para dois jogadores', () => {
  it('voa à frente, inclina nas curvas e responde ao subir/descer com piso seguro', () => {
    const n = new Nave({ y: 6 })
    simular(n, 60, { acelerar: 1 })
    expect(n.z).toBeGreaterThan(8)
    expect(n.velocidade).toBeGreaterThan(10)

    const ang0 = n.angulo
    simular(n, 45, { acelerar: 1, direcao: 1 })
    expect(n.angulo).toBeLessThan(ang0 - .3)
    expect(n.rola).toBeLessThan(-.2)

    const y0 = n.y
    simular(n, 45, { acelerar: 1, subir: true })
    expect(n.y).toBeGreaterThan(y0 + 2)

    simular(n, 240, { descer: true })
    expect(n.y).toBeGreaterThanOrEqual(2.19)
  })

  it('turbo estelar do copiloto aumenta velocidade, drena e recarrega energia', () => {
    const sem = new Nave()
    simular(sem, 120, { acelerar: 1 })

    const com = new Nave()
    simular(com, 120, { acelerar: 1, turbo: true })
    expect(com.turbo).toBe(true)
    expect(com.energia).toBeLessThan(.6)
    expect(com.velocidade).toBeGreaterThan(sem.velocidade + 8)

    const eAntes = com.energia
    simular(com, 90, { turbo: false })
    expect(com.energia).toBeGreaterThan(eAntes + .2)
  })

  it('torreão dorsal gira com miraDir e dispara raios estelares com recuo', () => {
    const n = new Nave()
    simular(n, 30, { atirar: true, miraDir: 1 })
    expect(n.canhaoAngulo).toBeGreaterThan(.5)
    expect(n.canhaoRecuo).toBeGreaterThan(.1)
    const tiros = n.consumirTiros()
    expect(tiros.length).toBeGreaterThanOrEqual(2)
    expect(tiros.at(-1).vx).toBeGreaterThan(10)
    expect(n.consumirTiros()).toHaveLength(0)
  })

  it('respeita raio da arena e entradas inválidas', () => {
    const n = new Nave({ raio: 25, x: 24 })
    n.vx = 30
    simular(n, 30, { acelerar: NaN, direcao: Infinity, miraDir: NaN })
    expect(Math.hypot(n.x, n.z)).toBeLessThanOrEqual(25.01)
    expect(Number.isFinite(n.y)).toBe(true)
  })
})

describe('Nave-estrela — modelo 3D nave1.glb', () => {
  const arquivo = path.resolve(import.meta.dirname, '..', 'public', 'veiculos', 'nave1.glb')

  it('existe, tem tamanho enxuto (< 2 MB) e todos os nós esperados', () => {
    const st = fs.statSync(arquivo)
    expect(st.size).toBeGreaterThan(30000)
    expect(st.size).toBeLessThan(2_000_000)

    const buf = fs.readFileSync(arquivo)
    expect(buf.toString('utf8', 0, 4)).toBe('glTF')
    expect(buf.readUInt32LE(4)).toBe(2)

    const jsonLen = buf.readUInt32LE(12)
    const gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen))
    const nomes = new Set((gltf.nodes || []).map(n => n.name))
    for (const nome of NOS_NAVE) expect(nomes.has(nome)).toBe(true)

    let tris = 0
    for (const mesh of gltf.meshes || []) {
      for (const p of mesh.primitives || []) {
        const acc = gltf.accessors[p.indices ?? p.attributes.POSITION]
        tris += acc.count / 3
      }
    }
    expect(tris).toBeGreaterThan(2000)
    expect(tris).toBeLessThan(15000)
  })

  it('arena aérea monta e desmonta sem erros no Three.js', () => {
    const cena = new T.Scene()
    const cen = criarCenarioNave(cena)
    const n = new Nave()
    cen.atualizar(1 / 60, n)
    cen.desmontar()
    expect(cena.children).toHaveLength(0)
  })
})
