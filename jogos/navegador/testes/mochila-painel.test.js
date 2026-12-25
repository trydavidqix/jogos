// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import { CABE, ITENS, TIPOS } from '../src/casa/regras.js'
import { DESENHOS_ITENS, criarPainelMochila, criarSvgItem } from '../src/mochila/painel.js'
import { carregarItens } from '../src/mochila/pecas.js'

function contarMalhasETris(obj) {
  let malhas = 0
  let tris = 0
  let luzes = 0
  obj.traverse((n) => {
    if (n.isLight) luzes++
    if (!n.isMesh || !n.geometry) return
    malhas++
    const g = n.geometry
    if (g.index) tris += Math.floor(g.index.count / 3)
    else if (g.attributes?.position) tris += Math.floor(g.attributes.position.count / 3)
  })
  return { malhas, tris, luzes }
}

afterEach(() => {
  document.body.textContent = ''
  vi.restoreAllMocks()
})

describe('Mochila única — desenhos, modelos 3D e painel', () => {
  it('todos os tipos de ITENS têm desenho SVG próprio e modelo 3D dentro dos limites', async () => {
    const fabrica = await carregarItens(THREE, null)
    try {
      for (const tipo of TIPOS) {
        // Desenho SVG exclusivo para cada tipo
        expect(typeof DESENHOS_ITENS[tipo]).toBe('string')
        expect(DESENHOS_ITENS[tipo]).toContain('<svg')
        const svgEl = criarSvgItem(tipo)
        expect(svgEl.tagName.toLowerCase()).toBe('svg')

        // Dois clones independentes partilhando geometria e material, <= 1.500 tris e <= 2 chamadas
        const a = fabrica.criar(tipo)
        const b = fabrica.criar(tipo)
        expect(a).not.toBe(b)

        const { malhas, tris, luzes } = contarMalhasETris(a)
        expect(malhas).toBeGreaterThanOrEqual(1)
        expect(malhas).toBeLessThanOrEqual(2)
        expect(tris).toBeGreaterThan(0)
        expect(tris).toBeLessThanOrEqual(1500)
        expect(luzes).toBe(0)

        expect(a.userData.corpo.geometry).toBe(b.userData.corpo.geometry)
        expect(a.userData.corpo.material).toBe(b.userData.corpo.material)
        expect(a.userData.halo.geometry).toBe(b.userData.halo.geometry)
        expect(a.userData.halo.material).toBe(b.userData.halo.material)

        // brilho(): esconde halo quando longe e acende + flutua quando perto
        fabrica.brilho(a, 1.5, false)
        expect(a.userData.halo.visible).toBe(false)
        fabrica.brilho(a, 1.5, true)
        expect(a.userData.halo.visible).toBe(true)
      }
    } finally {
      fabrica.liberar()
    }
  })

  it('abrir e fechar não deixa ouvintes de teclado presos', () => {
    const addSpy = vi.spyOn(window, 'addEventListener')
    const remSpy = vi.spyOn(window, 'removeEventListener')
    const aoFechar = vi.fn()
    const raiz = document.createElement('div')
    document.body.appendChild(raiz)

    const painel = criarPainelMochila({ raiz, aoFechar })
    const estado = {
      itens: [{ tipo: 'maca', nome: ITENS.maca.nome, quantos: 2, comida: true }],
      cheia: 2,
      cabe: CABE,
      noBau: 0,
      podeGuardar: false,
      fase: 1,
      apanhados: 1,
      total: 3,
    }

    // Ciclo 1: abrir -> fechar() programático
    painel.abrir(estado)
    expect(painel.aberto).toBe(true)
    painel.fechar()
    expect(painel.aberto).toBe(false)

    // Ciclo 2: abrir -> fechar com Esc
    painel.abrir(estado)
    expect(painel.aberto).toBe(true)
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(painel.aberto).toBe(false)
    expect(aoFechar).toHaveBeenCalledTimes(1)

    // Esc depois de fechado não deve disparar novamente
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(aoFechar).toHaveBeenCalledTimes(1)

    // Todos os ouvintes keydown adicionados foram removidos
    const addKey = addSpy.mock.calls.filter(([ev]) => ev === 'keydown').length
    const remKey = remSpy.mock.calls.filter(([ev]) => ev === 'keydown').length
    expect(addKey).toBeGreaterThan(0)
    expect(remKey).toBe(addKey)

    painel.liberar()
    expect(raiz.children.length).toBe(0)
  })

  it('mostra frase simpática no estado vazio, lugares livres e achados da fase', () => {
    const raiz = document.createElement('div')
    document.body.appendChild(raiz)
    const painel = criarPainelMochila({ raiz })

    painel.abrir({
      itens: [],
      cheia: 0,
      cabe: CABE,
      noBau: 0,
      podeGuardar: false,
      fase: 3,
      apanhados: 1,
      total: 3,
    })

    expect(raiz.textContent).toContain('Sua mochila está leve!')
    expect(raiz.textContent).toContain(`${CABE} lugares livres`)
    expect(raiz.textContent).toContain('Fase 3: 1/3')
    expect(raiz.querySelectorAll('.mp-bolinha.achado').length).toBe(1)
    expect(raiz.querySelectorAll('.mp-bolinha').length).toBe(3)

    const btnComer = raiz.querySelector('[data-mp-acao="comer"]')
    const btnGuardar = raiz.querySelector('[data-mp-acao="guardar"]')
    expect(btnComer).not.toBeNull()
    expect(btnComer.disabled).toBe(true)
    expect(btnGuardar).toBeNull()

    painel.liberar()
  })

  it('mostra aviso de mochila cheia, contagem no baú e botões Comer e Guardar no baú', () => {
    const raiz = document.createElement('div')
    document.body.appendChild(raiz)
    const aoComer = vi.fn()
    const aoGuardar = vi.fn()
    const painel = criarPainelMochila({ raiz, aoComer, aoGuardar })

    painel.abrir({
      itens: [
        { tipo: 'maca', nome: ITENS.maca.nome, quantos: 12, comida: true },
        { tipo: 'madeira', nome: ITENS.madeira.nome, quantos: 12, comida: false },
      ],
      cheia: CABE,
      cabe: CABE,
      noBau: 5,
      podeGuardar: true,
      fase: 5,
      apanhados: 3,
      total: 3,
    })

    expect(raiz.textContent).toContain(`Cheia! ${CABE} / ${CABE}`)
    expect(raiz.textContent).toContain('Mochila cheia!')
    expect(raiz.textContent).toContain('No baú: 5')
    expect(raiz.textContent).toContain('0 lugares livres')

    // Item selecionado inicial: Maçã (comida = true)
    const btnComer = raiz.querySelector('[data-mp-acao="comer"]')
    const btnGuardar = raiz.querySelector('[data-mp-acao="guardar"]')
    expect(btnComer.disabled).toBe(false)
    expect(btnGuardar).not.toBeNull()
    expect(btnGuardar.disabled).toBe(false)

    btnComer.click()
    expect(aoComer).toHaveBeenCalledWith('maca')

    btnGuardar.click()
    expect(aoGuardar).toHaveBeenCalledWith('maca')

    // Troca seleção para Madeira (comida = false): Comer desliga, Guardar continua ativo
    raiz.querySelector('[data-mp-tipo="madeira"]').click()
    const btnComer2 = raiz.querySelector('[data-mp-acao="comer"]')
    const btnGuardar2 = raiz.querySelector('[data-mp-acao="guardar"]')
    expect(btnComer2.disabled).toBe(true)
    expect(btnGuardar2.disabled).toBe(false)

    btnGuardar2.click()
    expect(aoGuardar).toHaveBeenCalledWith('madeira')

    painel.liberar()
  })
})
