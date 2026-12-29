// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { criarPainelIlha, calcularNivel, lerXpSalvo } from '../src/sistemas/painel-ilha.js'
import { Evolucao, IDADES } from '../src/heroi/evolucao.js'

function criarContextoCanvasFalso() {
  const chamadas = {
    createImageData: 0,
    putImageData: 0,
    drawImage: 0,
    rotate: 0,
    translate: 0,
  }
  const ctx = {
    chamadas,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    createImageData(w, h) {
      chamadas.createImageData++
      return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }
    },
    putImageData() { chamadas.putImageData++ },
    clearRect() {},
    fillRect() {},
    strokeRect() {},
    save() {},
    restore() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    ellipse() {},
    clip() {},
    fill() {},
    stroke() {},
    translate() { chamadas.translate++ },
    rotate() { chamadas.rotate++ },
    drawImage() { chamadas.drawImage++ },
  }
  return ctx
}

const relevoSimples = {
  x0: -20,
  z0: -20,
  passo: 1,
  lado: 41,
  linhas: 41,
  alturas: Float32Array.from({ length: 41 * 41 }, (_, i) => {
    const x = (i % 41) - 20
    const z = Math.floor(i / 41) - 20
    return Math.hypot(x, z) < 10 ? 2 : -2
  }),
  caminhos: new Float32Array(41 * 41).fill(5),
  pontes: [{ x: 0, z: 0, u: 0, v: -1, inicio: 2, fim: 8 }],
}

const lugaresSimples = {
  ilhas: [[0, 0, 10, 2, 'Porto']],
  construcoes: [{ x: -4, z: 2, y: 1.5 }],
  farol: { x: 0, z: -15 },
  moinho: { x: -5, z: -10 },
}

describe('Painel da ilha (src/sistemas/painel-ilha.js)', () => {
  let ctxBase
  let ctxMapa
  let getContextSpy

  beforeEach(() => {
    document.body.innerHTML = ''
    document.body.className = ''
    localStorage.clear()
    ctxBase = criarContextoCanvasFalso()
    ctxMapa = criarContextoCanvasFalso()
    let n = 0
    getContextSpy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => {
      return n++ === 0 ? ctxBase : ctxMapa
    })
  })

  afterEach(() => {
    getContextSpy.mockRestore()
  })

  it('usa exatamente a regra de XP de Evolucao (IDADES) sem gravar em localStorage', () => {
    const loja = new Map([['heroi-xp-v1', '350']])
    const storage = {
      getItem: (k) => loja.get(k) ?? null,
      setItem: vi.fn(),
    }
    expect(lerXpSalvo(storage)).toBe(350)
    expect(storage.setItem).not.toHaveBeenCalled()

    for (const xp of [0, 50, 99, 100, 299, 300, 699, 700, 1200]) {
      const evo = new Evolucao({ guardar: { getItem: () => String(xp), setItem() {} } })
      const p = evo.progresso()
      const c = calcularNivel(xp)
      expect(c.nivel).toBe(p.idade)
      expect(c.nome).toBe(p.nome)
      expect(c.de).toBe(p.de)
      expect(c.ate).toBe(p.ate)
      expect(c.fracao).toBeCloseTo(p.fracao, 6)
    }
    expect(IDADES).toHaveLength(4)
  })

  it('pinta o relevo uma única vez e só roda/desloca o canvas nos quadros seguintes; botão amplia e tecla M não interfere', () => {
    const raiz = document.createElement('div')
    document.body.append(raiz)
    const painel = criarPainelIlha({ raiz, relevo: relevoSimples, lugares: lugaresSimples })

    expect(ctxBase.chamadas.createImageData).toBe(1)
    expect(ctxBase.chamadas.putImageData).toBe(1)

    const estado = {
      x: 0,
      z: 0,
      angulo: Math.PI,
      moedas: 25,
      bolsa: 4,
      bolsaMax: 90,
      xp: 150,
      objetivo: { texto: 'Acender o farol', feito: 1, total: 3, x: 0, z: -90 },
      marcas: [
        { x: 5, z: -5, tipo: 'fase' },
        { x: -4, z: 2, tipo: 'casa' },
        { x: 6, z: 4, tipo: 'animal' },
        { x: -6, z: -4, tipo: 'pesca' },
      ],
      escondido: false,
    }

    painel.passo(1 / 60, estado)
    estado.x = 3
    estado.angulo = Math.PI + 0.5
    painel.passo(1 / 60, estado)

    expect(ctxBase.chamadas.putImageData).toBe(1)
    expect(ctxMapa.chamadas.drawImage).toBeGreaterThanOrEqual(2)
    expect(ctxMapa.chamadas.rotate).toBeGreaterThanOrEqual(2)

    expect(raiz.querySelector('.pi-bolsa .pi-valor').textContent).toBe('4/90')
    expect(raiz.querySelector('.pi-obj-texto').textContent).toBe('Acender o farol')
    expect(raiz.querySelector('.pi-obj-conta').textContent).toBe('1/3')
    expect(raiz.querySelector('.pi-nivel-rotulo').textContent).toBe('Nv. 2')

    const btn = raiz.querySelector('.pi-btn-mapa')
    const elRaiz = raiz.querySelector('.pi-raiz')
    expect(elRaiz.classList.contains('pi-grande')).toBe(false)

    // Tecla M está reservada para a vista geral (vista.js) e não altera o minimapa
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyM' }))
    expect(elRaiz.classList.contains('pi-grande')).toBe(false)

    // Botão amplia e diminui o minimapa
    btn.click()
    expect(elRaiz.classList.contains('pi-grande')).toBe(true)
    expect(btn.getAttribute('aria-pressed')).toBe('true')
    btn.click()
    expect(elRaiz.classList.contains('pi-grande')).toBe(false)

    painel.desligar()
    expect(raiz.querySelector('.pi-raiz')).toBeNull()
  })

  it('ganhar() mostra "+66" subindo e sumindo, conta até o novo valor e exibe cartão ao subir de nível', () => {
    const raiz = document.createElement('div')
    document.body.append(raiz)
    const painel = criarPainelIlha({ raiz, relevo: relevoSimples, lugares: lugaresSimples })

    const estado = {
      x: 0, z: 0, angulo: Math.PI,
      moedas: 100, bolsa: 2, bolsaMax: 24, xp: 280,
      objetivo: null, marcas: [], escondido: false,
    }
    painel.passo(0.016, estado)
    expect(raiz.querySelector('.pi-subiu').hidden).toBe(true)
    expect(raiz.querySelector('.pi-objetivo').hidden).toBe(true)

    estado.moedas = 166
    estado.xp = 320
    painel.ganhar({ moedas: 66, xp: 40, item: 'Maçã', posicaoEcra: { x: 400, y: 300 } })

    const ativos = [...raiz.querySelectorAll('.pi-flutua')].filter(n => !n.hidden)
    expect(ativos.map(n => n.textContent)).toEqual(['+66', '+40 XP', '+1 Maçã'])
    expect(raiz.querySelector('.pi-subiu').hidden).toBe(false)
    expect(raiz.querySelector('.pi-subiu strong').textContent).toContain('Nv. 3')

    // Avança animação: números chegam ao destino e flutuantes somem
    for (let i = 0; i < 90; i++) painel.passo(0.02, estado)
    expect(raiz.querySelector('.pi-moedas .pi-valor').textContent).toBe('166')
    expect(raiz.querySelector('.pi-nivel-rotulo').textContent).toBe('Nv. 3')
    expect([...raiz.querySelectorAll('.pi-flutua')].filter(n => !n.hidden)).toHaveLength(0)

    // Após ~3 s o cartão curto de subir de nível some
    for (let i = 0; i < 80; i++) painel.passo(0.03, estado)
    expect(raiz.querySelector('.pi-subiu').hidden).toBe(true)

    painel.desligar()
  })

  it('respeita escondido e modo calmo (sem animações de contagem)', () => {
    const raiz = document.createElement('div')
    document.body.append(raiz)
    document.body.classList.add('calmo')
    const painel = criarPainelIlha({ raiz, relevo: relevoSimples, lugares: lugaresSimples })

    const estado = {
      x: 0, z: 0, angulo: Math.PI,
      moedas: 10, bolsa: 24, bolsaMax: 24, xp: 100,
      escondido: false,
    }
    painel.passo(0.016, estado)
    expect(raiz.querySelector('.pi-raiz').classList.contains('pi-calmo')).toBe(true)
    expect(raiz.querySelector('.pi-bolsa').classList.contains('pi-cheia')).toBe(true)

    // No modo calmo, o número atualiza imediatamente sem contagem gradual
    painel.ganhar({ moedas: 66 })
    expect(raiz.querySelector('.pi-moedas .pi-valor').textContent).toBe('76')

    estado.escondido = true
    painel.passo(0.016, estado)
    expect(raiz.querySelector('.pi-raiz').hidden).toBe(true)

    painel.desligar()
  })

  it('mantém custo médio por quadro abaixo de 0,3 ms em 1000 quadros', () => {
    const raiz = document.createElement('div')
    document.body.append(raiz)
    const painel = criarPainelIlha({ raiz, relevo: relevoSimples, lugares: lugaresSimples })
    const estado = {
      x: 1, z: -2, angulo: Math.PI,
      moedas: 50, bolsa: 10, bolsaMax: 90, xp: 180,
      objetivo: { texto: 'Explorar o bosque', feito: 2, total: 5, x: -23, z: -17 },
      marcas: [{ x: 0, z: 0, tipo: 'casa' }, { x: 10, z: -10, tipo: 'pesca' }],
      escondido: false,
    }

    // Aquecimento
    for (let i = 0; i < 20; i++) painel.passo(1 / 60, estado)

    const t0 = performance.now()
    for (let i = 0; i < 1000; i++) {
      estado.x = (i % 40) * 0.2
      estado.angulo = Math.PI + i * 0.01
      painel.passo(1 / 60, estado)
    }
    const mediaMs = (performance.now() - t0) / 1000
    expect(mediaMs).toBeLessThan(0.3)

    painel.desligar()
  })
})
