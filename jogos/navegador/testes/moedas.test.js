import { describe, expect, it } from 'vitest'
import * as T from 'three'
import { criarMoedas, gerarPosicoesMoedas } from '../src/sistemas/moedas.js'
import { ilhas, construcoes, paredeGruta } from '../src/mapa/lugares.js'
import { piso, ponteEm } from '../src/mapa/relevo.js'

describe('Moedas 3D do arquipélago (src/sistemas/moedas.js)', () => {
  it('gera cerca de 120 moedas nas 5 ilhas, nos 4 tipos de grupo, sempre em chão seco e fora de casas/rochas', () => {
    const lista = gerarPosicoesMoedas()
    expect(lista.length).toBeGreaterThanOrEqual(105)
    expect(lista.length).toBeLessThanOrEqual(130)

    const grupos = new Set(lista.map((m) => m.grupo))
    expect([...grupos].sort()).toEqual(['arco', 'circulo', 'salto', 'trilha'])

    const porIlha = new Map()
    const ids = new Set()
    for (const m of lista) {
      expect(ids.has(m.id)).toBe(false)
      ids.add(m.id)
      porIlha.set(m.ilha, (porIlha.get(m.ilha) ?? 0) + 1)

      // Nunca dentro de parede da gruta nem de construções
      expect(paredeGruta(m.x, m.z)).toBe(false)
      for (const c of construcoes) {
        const folga = c.teto ? Math.max(2.2, c.teto[0] * 0.72) : 2.3
        expect(Math.hypot(m.x - c.x, m.z - c.z)).toBeGreaterThanOrEqual(folga - 0.05)
      }

      // Sempre acima do chão ou sobre ponte (nunca dentro de água)
      const h = piso(m.x, m.z)
      expect(h).not.toBeNull()
      if (!ponteEm(m.x, m.z)) {
        expect(h).toBeGreaterThan(0.25)
      }
      expect(m.y).toBeGreaterThan(h + 0.3)
    }

    // Todas as 5 ilhas de lugares.js têm moedas
    for (const [, , , , nome] of ilhas) {
      expect(porIlha.get(nome) ?? 0, `ilha "${nome}" sem moedas`).toBeGreaterThan(0)
    }
  })

  it('usa 1 InstancedMesh para moedas (2 com brilho) e fica abaixo de 25 mil triângulos', () => {
    const cena = new T.Scene()
    const moedas = criarMoedas(cena)

    expect(moedas.malha.isInstancedMesh).toBe(true)
    expect(moedas.brilho.isInstancedMesh).toBe(true)
    expect(moedas.brilho.visible).toBe(false)
    expect(cena.children).toHaveLength(2)
    expect(moedas.triangulos).toBeLessThanOrEqual(25000)

    // Confirma que a geometria tem normais, cores de vértice e índice simples
    const geo = moedas.malha.geometry
    expect(geo.attributes.normal).toBeDefined()
    expect(geo.attributes.color).toBeDefined()
    expect(geo.index).not.toBeNull()

    moedas.desligar()
    expect(cena.children).toHaveLength(0)
  })

  it('coleta moeda ao chegar perto (raio 1,6), voa para o herói, não repete e respeita modo calmo', () => {
    const cena = new T.Scene()
    const moedas = criarMoedas(cena)
    const alvo = moedas.itens.find((m) => m.grupo === 'circulo')
    expect(alvo).toBeDefined()

    // Longe: nada apanhado
    const r0 = moedas.passo(0.016, { x: alvo.x + 5, y: alvo.y - 0.5, z: alvo.z }, 0.1)
    expect(r0).toHaveLength(0)

    // Perto (dentro do raio 1,6): inicia voo e termina em ~0,18 s
    const posHeroi = { x: alvo.x + 0.5, y: alvo.y - 0.5, z: alvo.z }
    const pegou = []
    for (let i = 0; i < 12; i++) {
      const lista = moedas.passo(0.03, posHeroi, i * 0.03)
      // Deve reutilizar sempre o mesmo array (sem criar novo a cada quadro)
      expect(lista).toBe(r0)
      for (const id of lista) pegou.push(id)
    }
    expect(pegou).toContain(alvo.id)
    expect(pegou.filter((id) => id === alvo.id)).toHaveLength(1)
    expect(moedas.brilho.visible).toBe(true)

    // Modo calmo desliga o brilho imediatamente
    moedas.definirCalmo(true)
    expect(moedas.brilho.visible).toBe(false)

    const outra = moedas.itens.find((m) => m.grupo === 'trilha' && m.id !== alvo.id)
    const pos2 = { x: outra.x, y: outra.y - 0.5, z: outra.z }
    for (let i = 0; i < 12; i++) moedas.passo(0.03, pos2, 1 + i * 0.03)
    expect(moedas.brilho.visible).toBe(false)

    moedas.desligar()
  })

  it('executa passo() abaixo de 0,3 ms por quadro em média', () => {
    const cena = new T.Scene()
    const moedas = criarMoedas(cena)
    const pos = { x: 90, y: 2, z: 90 }

    for (let i = 0; i < 20; i++) moedas.passo(1 / 60, pos, i * 0.016)

    const t0 = performance.now()
    for (let i = 0; i < 600; i++) {
      moedas.passo(1 / 60, pos, i * 0.016)
    }
    const mediaMs = (performance.now() - t0) / 600
    expect(mediaMs).toBeLessThan(0.3)

    moedas.desligar()
  })
})
