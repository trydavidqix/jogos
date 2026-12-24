// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ligarEntradas } from '../src/heroi/controlo.js'
import { Evolucao, IDADES } from '../src/heroi/evolucao.js'
import { criarPainel } from '../src/sistemas/painel.js'

const chave = 'heroi-cores-v2'
const cores = [
  { chave: 'casaco', nome: 'Casaco', valor: '#ffee00', amostras: ['#ffee00', '#285392'] },
  { chave: 'tenis', nome: 'Tênis', valor: '#ffffff', amostras: ['#ffffff'] },
]

describe('criarPainel', () => {
  let raiz, painel, aoMudarCor, aoAgir

  beforeEach(() => {
    raiz = document.createElement('div')
    document.body.append(raiz)
    aoMudarCor = vi.fn()
    aoAgir = vi.fn()
  })

  afterEach(() => {
    painel?.desligar()
    raiz.remove()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  function criar(opcoes = {}) {
    painel = criarPainel(raiz, {
      cores, acoes: [{ id: 'saltar', nome: 'Saltar' }], aoMudarCor, aoAgir,
      ...opcoes,
    })
  }

  const botao = nome => [...raiz.querySelectorAll('button')].find(el => el.textContent === nome)
  const amostra = hex => raiz.querySelector('button[value="' + hex + '"]')
  const seletor = () => raiz.querySelector('input[type=color]')

  it('sincroniza a idade e a barra acessível com a evolução até o XP máximo', () => {
    const e = new Evolucao({ guardar: null })
    const aoIdade = vi.fn(id => e.escolher(id))
    criar({ idades: IDADES, aoIdade })
    painel.definirProgresso(e.progresso())
    const desligar = e.aoMudar(painel.definirProgresso)
    expect(raiz.querySelector('h2').textContent).toBe('Idade')
    for (const { id, nome, anos } of IDADES) {
      const opcao = botao(`${nome} ${anos} anos`)
      expect(opcao.getAttribute('aria-pressed')).toBe(String(id === 2))
      expect(opcao.tabIndex).toBe(0)
    }
    const barra = raiz.querySelector('[role="progressbar"]')
    expect(barra.getAttribute('aria-label')).toBeTruthy()
    e.ganhar(20)
    expect(barra.textContent).toBe('XP 120 / 300')
    expect(barra.getAttribute('aria-valuetext')).toBe(barra.textContent)
    expect(barra.getAttribute('aria-valuemin')).toBe('100')
    expect(barra.getAttribute('aria-valuemax')).toBe('300')
    expect(barra.getAttribute('aria-valuenow')).toBe('120')
    expect(barra.querySelector('.heroi-progresso').style.width).toBe('10%')
    expect(aoIdade).not.toHaveBeenCalled()
    const mestre = botao('Mestre pescador 17 anos')
    mestre.click()
    expect(aoIdade).toHaveBeenCalledWith(4)
    expect(mestre.getAttribute('aria-pressed')).toBe('true')
    expect(botao('Menino 7 anos').getAttribute('aria-pressed')).toBe('false')
    expect(barra.textContent).toBe('XP máximo')
    expect(barra.getAttribute('aria-valuetext')).toBe('XP máximo')
    expect(barra.getAttribute('aria-valuenow')).toBe(barra.getAttribute('aria-valuemax'))
    expect(barra.querySelector('.heroi-progresso').style.width).toBe('100%')
    desligar()
    painel.desligar()
    mestre.click()
    expect(aoIdade).toHaveBeenCalledTimes(1)
  })

  it('aceita progresso sem exibir a seção quando as idades são omitidas', () => {
    criar()
    painel.definirProgresso(new Evolucao().progresso())
    expect(raiz.querySelector('[role="progressbar"]')).toBeNull()
    expect(raiz.querySelector('h2').textContent).toBe('Cores')
  })

  it.each([true, false])('recria o painel preservando a escolha em tela estreita = %s', estreita => {
    vi.stubGlobal('matchMedia', () => ({ matches: estreita }))
    criar()
    expect(painel.recolhido).toBe(estreita)
    botao('Meu herói').click()
    painel.desligar()
    criar({ recolhido: painel.recolhido })
    expect(raiz.querySelectorAll('aside')).toHaveLength(1)
    expect(painel.recolhido).toBe(!estreita)
    expect(botao('Meu herói').getAttribute('aria-expanded')).toBe(String(estreita))
    expect(Boolean(seletor().closest('[hidden]'))).toBe(!estreita)
  })

  it('grava, restaura e repõe cores de uma idade sem afetar as outras', () => {
    criar({ chaveCores: 'cores-2' })
    amostra('#285392').click()
    painel.desligar()
    criar({ chaveCores: 'cores-3' })
    expect(seletor().value).toBe('#ffee00')
    seletor().value = '#123456'
    seletor().dispatchEvent(new Event('input'))
    painel.desligar()
    criar({ chaveCores: 'cores-2' })
    expect(seletor().value).toBe('#285392')
    botao('Repor').click()
    expect(localStorage.getItem('cores-2')).toBeNull()
    expect(JSON.parse(localStorage.getItem('cores-3')).casaco).toBe('#123456')
    expect(localStorage.getItem(chave)).toBeNull()
  })

  it('oferece controles nativos com nomes acessíveis e permite recolher e reabrir', () => {
    criar()
    expect(raiz.querySelectorAll('input[type=color]')).toHaveLength(2)
    expect(raiz.querySelectorAll('button[aria-pressed]')).toHaveLength(3)
    for (const el of raiz.querySelectorAll('button, input')) {
      expect(el.textContent || el.getAttribute('aria-label')).toBeTruthy()
      expect(el.tabIndex).toBe(0)
    }
    const alternar = raiz.querySelector('[aria-expanded]')
    alternar.focus()
    alternar.click()
    expect(alternar.getAttribute('aria-expanded')).toBe('false')
    expect(seletor().closest('[hidden]')).toBeTruthy()
    expect(document.activeElement).toBe(alternar)
    alternar.click()
    expect(seletor().closest('[hidden]')).toBeNull()
    botao('Saltar').click()
    expect(aoAgir).toHaveBeenCalledWith('saltar')
  })

  it('começa recolhido em tela estreita e abre pelo cabeçalho', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    criar()
    const alternar = raiz.querySelector('[aria-expanded]')
    expect(alternar.getAttribute('aria-expanded')).toBe('false')
    alternar.click()
    expect(alternar.getAttribute('aria-expanded')).toBe('true')
    expect(seletor().closest('[hidden]')).toBeNull()
  })

  it('mantém o espaço disponível para o botão e as setas para o jogo', () => {
    criar()
    const entradas = ligarEntradas(window)
    const acao = botao('Saltar')
    acao.focus()
    const pressionar = code => acao.dispatchEvent(new KeyboardEvent('keydown', {
      code, bubbles: true, cancelable: true,
    }))
    try {
      expect(pressionar('Space')).toBe(true)
      pressionar('ArrowUp')
      expect(entradas.ler()).toMatchObject({ saltar: false, z: 1 })
    } finally {
      entradas.desligar()
    }
  })

  it('sincroniza amostras, seletor livre e armazenamento sem duplicar eventos', () => {
    criar()
    amostra('#285392').click()
    expect(aoMudarCor).toHaveBeenCalledWith('casaco', '#285392')
    expect(seletor().value).toBe('#285392')
    expect(amostra('#285392').getAttribute('aria-pressed')).toBe('true')
    expect(amostra('#ffee00').getAttribute('aria-pressed')).toBe('false')
    seletor().value = '#123456'
    seletor().dispatchEvent(new Event('input'))
    seletor().dispatchEvent(new Event('change'))
    expect(aoMudarCor).toHaveBeenCalledTimes(2)
    expect(aoMudarCor).toHaveBeenLastCalledWith('casaco', '#123456')
    expect(amostra('#285392').getAttribute('aria-pressed')).toBe('false')
    expect(JSON.parse(localStorage.getItem(chave)).casaco).toBe('#123456')
  })

  it('aplica ao criar somente valores hex válidos de chaves conhecidas', () => {
    localStorage.setItem(chave, JSON.stringify({
      casaco: '#AABbCC', tenis: ['#999999'], desconhecida: '#000000',
    }))
    criar()
    expect(aoMudarCor).toHaveBeenCalledTimes(1)
    expect(aoMudarCor).toHaveBeenCalledWith('casaco', '#aabbcc')
    expect(seletor().value).toBe('#aabbcc')
  })

  it.each(['{', 'null', '[]', '42', '{"casaco":"#gg0000"}', '{"casaco":"#abcdef00"}'])(
    'tolera dados inválidos em %s', dados => {
      localStorage.setItem(chave, dados)
      criar()
      expect(aoMudarCor).not.toHaveBeenCalled()
      expect(seletor().value).toBe('#ffee00')
      amostra('#285392').click()
      expect(aoMudarCor).toHaveBeenCalledWith('casaco', '#285392')
    },
  )

  it('funciona quando o acesso ao localStorage lança uma exceção', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Bloqueado', 'SecurityError')
    })
    const e = new Evolucao()
    e.ganhar(20)
    expect(e.xp).toBe(120)
    criar()
    amostra('#285392').click()
    expect(aoMudarCor).toHaveBeenCalledWith('casaco', '#285392')
    botao('Repor').click()
    expect(seletor().value).toBe('#ffee00')
  })

  it('definir sincroniza os valores válidos sem reenviar callbacks', () => {
    criar()
    painel.definir([{ chave: 'casaco', valor: '#285392' }, { chave: 'tenis', valor: 'red' }])
    expect(seletor().value).toBe('#285392')
    expect(amostra('#285392').getAttribute('aria-pressed')).toBe('true')
    expect(amostra('#ffffff').getAttribute('aria-pressed')).toBe('true')
    expect(aoMudarCor).not.toHaveBeenCalled()
  })

  it('Repor restaura a paleta original e limpa somente a chave do herói', () => {
    localStorage.setItem(chave, '{"tenis":"#112233"}')
    localStorage.setItem('outro', 'preservado')
    criar()
    amostra('#285392').click()
    botao('Repor').click()
    for (const { chave, valor } of cores) {
      expect(aoMudarCor).toHaveBeenCalledWith(chave, valor)
      expect(amostra(valor).getAttribute('aria-pressed')).toBe('true')
    }
    expect(localStorage.getItem(chave)).toBeNull()
    expect(localStorage.getItem('outro')).toBe('preservado')
  })

  it('desliga os eventos e remove apenas o painel', () => {
    const outro = document.createElement('p')
    raiz.append(outro)
    criar()
    const acao = botao('Saltar')
    const cor = amostra('#285392')
    painel.desligar()
    acao.click()
    cor.click()
    expect(aoAgir).not.toHaveBeenCalled()
    expect(aoMudarCor).not.toHaveBeenCalled()
    expect([...raiz.children]).toEqual([outro])
  })
})
