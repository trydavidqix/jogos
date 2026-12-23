import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import * as T from 'three'
import { Vagonete, amostrarTrilho, COMPRIMENTO_TRILHO, VAOS_TRILHO } from '../src/veiculos/vagonete.js'
import { NOS_VAGONETE } from '../src/veiculos/vagoneteModelo.js'
import { criarCenarioVagonete } from '../src/veiculos/cenarioVagonete.js'

const simular = (v, n, e) => { for (let i = 0; i < n; i++) v.passo(1 / 60, e) }

describe('Vagonete-foguete — física no trilho para dois jogadores', () => {
  it('percorre o circuito fechado acompanhando altura e inclinação do trilho', () => {
    const v = new Vagonete()
    const s0 = v.s
    simular(v, 90, { acelerar: 1 })
    expect(v.s).toBeGreaterThan(s0 + 18)
    const amostra = amostrarTrilho(v.s)
    expect(Math.hypot(v.x - amostra.x, v.z - amostra.z)).toBeLessThan(.05)
    expect(v.noTrilho).toBe(true)
  })

  it('salta com Espaço e atravessa vão quebrado com impulso dos barris-foguete', () => {
    const inicioVao = VAOS_TRILHO[0][0] * COMPRIMENTO_TRILHO
    const v = new Vagonete({ s: inicioVao - 10 })
    simular(v, 35, { acelerar: 1, turbo: true })
    let subiu = false
    for (let i = 0; i < 120; i++) {
      v.passo(1 / 60, { acelerar: 1, turbo: true, pular: i < 20 })
      if (!v.noTrilho) subiu = true
    }
    expect(subiu).toBe(true)
    expect(v.s).toBeGreaterThan(VAOS_TRILHO[0][1] * COMPRIMENTO_TRILHO)
    expect(v.quedas).toBe(0)
  })

  it('barril-foguete do copiloto eleva velocidade e recarrega energia após soltar', () => {
    const norm = new Vagonete()
    simular(norm, 120, { acelerar: 1 })

    const fog = new Vagonete()
    simular(fog, 120, { acelerar: 1, turbo: true })
    expect(fog.turbo).toBe(true)
    expect(fog.energia).toBeLessThan(.6)
    expect(fog.velocidade).toBeGreaterThan(norm.velocidade + 5)

    const e0 = fog.energia
    simular(fog, 90, { turbo: false })
    expect(fog.energia).toBeGreaterThan(e0 + .2)
  })

  it('lançador lateral mira com miraDir e dispara projéteis com cadência', () => {
    const v = new Vagonete()
    simular(v, 30, { atirar: true, miraDir: -1 })
    expect(v.canhaoAngulo).toBeLessThan(-.6)
    expect(v.canhaoRecuo).toBeGreaterThan(.1)
    const tiros = v.consumirTiros()
    expect(tiros.length).toBeGreaterThanOrEqual(2)
    expect(v.consumirTiros()).toHaveLength(0)
  })

  it('entradas inválidas não geram NaN', () => {
    const v = new Vagonete()
    simular(v, 60, { acelerar: NaN, direcao: Infinity, miraDir: NaN })
    expect(Number.isFinite(v.x)).toBe(true)
    expect(Number.isFinite(v.y)).toBe(true)
    expect(Number.isFinite(v.velTrilho)).toBe(true)
  })
})

describe('Vagonete-foguete — modelo 3D vagonete1.glb', () => {
  const arquivo = path.resolve(import.meta.dirname, '..', 'public', 'veiculos', 'vagonete1.glb')

  it('existe, tem tamanho razoável (< 2 MB) e contém todos os nós', () => {
    const st = fs.statSync(arquivo)
    expect(st.size).toBeGreaterThan(30000)
    expect(st.size).toBeLessThan(2_000_000)

    const buf = fs.readFileSync(arquivo)
    expect(buf.toString('utf8', 0, 4)).toBe('glTF')
    expect(buf.readUInt32LE(4)).toBe(2)

    const jsonLen = buf.readUInt32LE(12)
    const gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen))
    const nomes = new Set((gltf.nodes || []).map(n => n.name))
    for (const nome of NOS_VAGONETE) expect(nomes.has(nome)).toBe(true)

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

  it('circuito de trilhos monta e desmonta sem erros no Three.js', () => {
    const cena = new T.Scene()
    const cen = criarCenarioVagonete(cena)
    const v = new Vagonete()
    cen.atualizar(1 / 60, v)
    cen.desmontar()
    expect(cena.children).toHaveLength(0)
  })
})
