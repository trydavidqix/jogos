import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import * as plano from '../src/brinquedo/plano.js'
import { distCaminho } from '../src/brinquedo/cena-base.js'
import { criarCenario } from '../src/brinquedo/cenario.js'
import { criarPedras } from '../src/brinquedo/pedras.js'

function medirCena(cena) {
  let malhas = 0
  let tris = 0
  cena.traverse((n) => {
    if (!n.isMesh || !n.geometry) return
    malhas++
    const g = n.geometry
    const base = g.index ? Math.floor(g.index.count / 3) : Math.floor((g.attributes?.position?.count || 0) / 3)
    tris += n.isInstancedMesh ? base * n.count : base
  })
  return { malhas, tris }
}

describe('O Caminho de Brinquedo — cenário e pedras vivas', () => {
  it('nenhuma casa/obstáculo tapa o caminho, placa, portão, pontes, passadiço, apoios ou fim', async () => {
    const cena = new THREE.Scene()
    const cen = await criarCenario(THREE, cena, plano)
    try {
      expect(Array.isArray(cen.casas)).toBe(true)
      expect(cen.casas.length).toBeGreaterThan(35)

      for (const c of cen.casas) {
        expect(Number.isFinite(c.x)).toBe(true)
        expect(Number.isFinite(c.z)).toBe(true)
        expect(c.r).toBeGreaterThan(0)

        // Fora dos limites do caminho
        expect(distCaminho(c.x, c.z, plano.CAMINHO)).toBeGreaterThanOrEqual(plano.LARGURA * 0.5 + c.r)
        // Dentro da largura do tabuleiro
        expect(Math.abs(c.x) + c.r).toBeLessThanOrEqual(plano.LADO)
        // Fora da placa de peso
        expect(Math.hypot(c.x - plano.PLACA.x, c.z - plano.PLACA.z)).toBeGreaterThanOrEqual(plano.PLACA.r + c.r)
        // Fora do portão
        expect(Math.hypot(c.x - plano.PORTAO.x, c.z - plano.PORTAO.z)).toBeGreaterThanOrEqual(1.6 + c.r)
        // Fora dos apoios (checkpoints)
        for (const ap of plano.APOIOS) {
          expect(Math.hypot(c.x - ap.x, c.z - ap.z)).toBeGreaterThanOrEqual(1.6 + c.r)
        }
        // Fora do fim
        expect(Math.hypot(c.x - plano.FIM.x, c.z - plano.FIM.z)).toBeGreaterThanOrEqual(2.0 + c.r)
        // Fora das pontes e do passadiço
        for (const pt of plano.PONTES) {
          const rio = plano.RIOS[pt.rio]
          const lo = Math.min(rio.z0, rio.z1) - 1.2
          const hi = Math.max(rio.z0, rio.z1) + 1.2
          if (c.z >= lo - c.r && c.z <= hi + c.r) {
            expect(Math.abs(c.x - pt.x)).toBeGreaterThanOrEqual(pt.largura * 0.5 + c.r)
          }
        }
        const psLo = Math.min(plano.PASSADICO.z0, plano.PASSADICO.z1) - 1.5
        const psHi = Math.max(plano.PASSADICO.z0, plano.PASSADICO.z1) + 1.5
        if (c.z >= psLo - c.r && c.z <= psHi + c.r) {
          expect(Math.abs(c.x - plano.PASSADICO.x)).toBeGreaterThanOrEqual(plano.PASSADICO.largura * 0.5 + c.r)
        }
      }
    } finally {
      cen.liberar()
    }
  })

  it('tem mesa de oficina, floresta fechada sem planos de névoa, sombras e variação nas pedras', async () => {
    const cena = new THREE.Scene()
    const cen = await criarCenario(THREE, cena, plano)
    const pedras = criarPedras(THREE, cena, 12)
    try {
      const chao = cena.getObjectByName('tabuleiro-chao')
      const mesa = cena.getObjectByName('mesa-tampo')
      const arco = cena.getObjectByName('floresta-arco-fim')
      const troncosFundo = cena.getObjectByName('floresta-troncos-fundo')
      const nevoaVelha = cena.getObjectByName('floresta-nevoa')
      const corpoPedras = cena.getObjectByName('pedras-corpo')
      const folhaPedras = cena.getObjectByName('pedras-folha')
      const florPedras = cena.getObjectByName('pedras-flor')

      expect(chao?.receiveShadow).toBe(true)
      expect(mesa?.receiveShadow).toBe(true)
      // As copas e os troncos do fundo não tapam o sol: a luz tem de chegar ao caminho.
      expect(arco?.castShadow).toBe(false)
      expect(troncosFundo?.castShadow).toBe(false)
      expect(cena.getObjectByName('peixe-do-lago')).toBeTruthy()
      expect(nevoaVelha).toBeUndefined()
      expect(corpoPedras?.instanceColor).toBeTruthy()
      expect(folhaPedras?.isInstancedMesh).toBe(true)
      expect(florPedras?.isInstancedMesh).toBe(true)
    } finally {
      cen.liberar()
      pedras.liberar()
    }
  })

  it('mantém malhas e triângulos dentro dos tetos, anima todos os estados e liberar() limpa a cena', async () => {
    const cena = new THREE.Scene()
    const cen = await criarCenario(THREE, cena, plano)
    const pedras = criarPedras(THREE, cena, 12)

    const { malhas, tris } = medirCena(cena)
    expect(malhas).toBeGreaterThan(20)
    expect(malhas).toBeLessThanOrEqual(150) // teto da página: 300 chamadas
    expect(tris).toBeLessThanOrEqual(500_000) // teto da página: 2,5M com sombra

    // Anima cenário nos 5 modos e com todos os mecanismos dos enigmas
    const modos = ['chegada', 'sobe', 'mapa', 'desce', 'floresta']
    for (let i = 0; i < modos.length; i++) {
      cen.atualizar(0.016, i * 0.5, {
        modo: modos[i],
        placa: i / 4,
        portao: i / 4,
        passadico: Math.min(3, i),
        range: i === 2 ? 0.8 : 0,
        calmo: i % 2 === 1,
        menino: { x: 0, y: 0, z: -i * 22 },
      })
    }
    cen.atualizar(0.016, 3.0, undefined)

    // Anima pedras vivas nos 5 modos (incluindo queda na água -> chape)
    pedras.mostrar([
      { x: -2, y: 0, z: -18, rumo: 0, passo: 0, modo: 'dorme' },
      { x: 0, y: 0, z: -22, rumo: 0.4, passo: 0.5, modo: 'segue' },
      { x: -5, y: 0, z: -22, rumo: 1.2, passo: 0.2, modo: 'tonta' },
      { x: 3, y: plano.AGUA, z: -51, rumo: 0, passo: 0, modo: 'cai' },
      { x: 3, y: 0, z: -52, rumo: 0, passo: 0, modo: 'fixa' },
    ], 1.2, 0.016)
    pedras.mostrar([], 2.0, 0.016)

    // liberar() remove tudo da cena
    cen.liberar()
    pedras.liberar()
    expect(cena.children.length).toBe(0)
  })
})
