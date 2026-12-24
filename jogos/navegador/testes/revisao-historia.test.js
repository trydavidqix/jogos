import { readFileSync } from 'node:fs'
import { describe, test, expect } from 'vitest'
import { ligarEntradas, Movimento } from '../src/heroi/controlo.js'
import { Folha } from '../src/mapa/historia.js'
import {
  Final,
  quadrosDoVerso,
  resumoOitoLuzes,
  notaDoBiscoito,
  falaSubstituta,
} from '../src/mapa/verso.js'
import { falas, mira, reliquias, avisoForte } from '../src/campanha/falas.js'
import {
  lendas,
  frasesIdade,
  falasRoupas,
  falaPescaPrecisao,
  falaKart,
  falaRecomeco,
  falaTerceiroGolpe,
} from '../src/mapa/desvios.js'
import { Fase } from '../src/campanha/fase.js'
import { Confronto, Jornada } from '../src/campanha/confronto.js'
import { Travessia } from '../src/sistemas/travessia.js'
import { Pesca } from '../src/sistemas/pesca.js'

const ler = rel => readFileSync(new URL(rel, import.meta.url), 'utf8')

const memoria = (inicial = {}) => {
  const mapa = new Map(Object.entries(inicial))
  return {
    getItem: k => (mapa.has(k) ? mapa.get(k) : null),
    setItem: (k, v) => { mapa.set(k, String(v)) },
  }
}

function alvoTeclado() {
  const ouvintes = new Map()
  return {
    addEventListener(tipo, fn) {
      if (!ouvintes.has(tipo)) ouvintes.set(tipo, new Set())
      ouvintes.get(tipo).add(fn)
    },
    removeEventListener(tipo, fn) {
      ouvintes.get(tipo)?.delete(fn)
    },
    emitir(tipo, evento) {
      for (const fn of ouvintes.get(tipo) ?? []) fn(evento)
    },
  }
}

describe('revisão com criança e adulto • teclas reais prometidas pelos textos', () => {
  test('WASD, Espaço, E e F prometidos pelos textos funcionam de fato em controlo.js + Movimento', () => {
    const alvo = alvoTeclado()
    const entradas = ligarEntradas(alvo)
    const mov = new Movimento()

    const teclar = code => {
      alvo.emitir('keydown', { code, repeat: false, preventDefault() {} })
      const e = entradas.ler()
      alvo.emitir('keyup', { code })
      return e
    }

    // E -> acenar (prometido em P9: "Pare e use E para acenar")
    const eAceno = teclar('KeyE')
    expect(eAceno.acenar).toBe(true)
    mov.passo(1 / 60, eAceno, 0)
    expect(mov.estado).toBe('acenar')

    // F -> pescar / interagir (prometido em Mira, discos, templo, farol e P9)
    expect(teclar('KeyF').pescar).toBe(true)

    // WASD -> andar (prometido em Aposta: "WASD para andar")
    alvo.emitir('keydown', { code: 'KeyW', repeat: false, preventDefault() {} })
    const eAndar = entradas.ler()
    expect(eAndar.z).toBe(1)
    mov.passo(0.05, eAndar, 0)
    expect(mov.velocidade).toBeGreaterThan(0)
    alvo.emitir('keyup', { code: 'KeyW' })

    // Espaço -> saltar
    const eSalto = teclar('Space')
    expect(eSalto.saltar).toBe(true)
    mov.passo(1 / 60, eSalto, 0)
    expect(mov.noChao).toBe(false)

    entradas.desligar()
  })

  test('todas as teclas prometidas nos textos (B, M, Esc, H, K, Q, G, R, F, E) existem nos ouvintes reais', () => {
    const expedicaoSrc = ler('../src/campanha/expedicao.js')
    const vistaSrc = ler('../src/sistemas/vista.js')
    const textosSrc = ler('../src/sistemas/textos.js')
    const mundoSrc = ler('../src/mundo.js')
    const controloSrc = ler('../src/heroi/controlo.js')

    // Verifica que os textos realmente mencionam essas teclas
    const resumo = resumoOitoLuzes({ r8: true, p8: false })
    expect(resumo.texto).toContain('Esc')
    expect(falaSubstituta('areaVisitada', { r8: false, p8: true }).texto).toContain('B')
    expect(mira.chamada).toContain('F')

    // Verifica os ouvintes reais no código do jogo
    expect(expedicaoSrc).toContain("'KeyB'")
    expect(expedicaoSrc).toContain("'Escape'")
    expect(expedicaoSrc).toContain("'KeyM'")
    expect(expedicaoSrc).toContain("'KeyK'")
    expect(expedicaoSrc).toContain("'KeyQ'")
    expect(expedicaoSrc).toContain("'KeyF'")
    expect(vistaSrc).toContain("'KeyM'")
    expect(textosSrc).toContain("'KeyH'")
    expect(mundoSrc).toContain("'KeyG'")
    expect(mundoSrc).toContain("'KeyR'")
    expect(mundoSrc).toContain("'KeyQ'")
    expect(controloSrc).toContain("'KeyE'")
    expect(controloSrc).toContain("'KeyF'")
    expect(controloSrc).toContain("'Space'")
  })
})

describe('revisão • tempo de leitura na tela segundo HISTORIA.md 9.2', () => {
  test('cada fala fica tempo suficiente para o seu tamanho (3 s curtas; 5–6 s acima de 44 caracteres)', () => {
    const cartoes = [
      avisoForte,
      ...falas.flatMap(r => [r.chegada, r.disco1, r.apresentacao, r.queda, r.arco].filter(Boolean)),
      ...mira.recibo,
      mira.posR8,
      ...reliquias,
      ...quadrosDoVerso({ r8: true, p6: false, p8: false }),
      ...quadrosDoVerso({ r8: true, p6: true, p8: false }),
      ...quadrosDoVerso({ r8: true, p6: true, p8: true }),
      resumoOitoLuzes({ r8: true, p8: false }),
      resumoOitoLuzes({ r8: true, p8: true }),
      notaDoBiscoito({ r8: true, segundaPata: true }),
      falaSubstituta('p0', { r8: true }),
      falaSubstituta('p2', { r8: true }),
      falaSubstituta('arcoBosque', { r8: true, p6: false }),
      falaSubstituta('arcoBosque', { r8: false, p6: true }),
      falaSubstituta('p7', { r8: true }),
      falaSubstituta('p3', { r8: false, p6: true, p8: false }),
      falaSubstituta('areaVisitada', { r8: false, p8: true }),
      ...lendas.map(l => l.cartao),
      ...Object.values(frasesIdade),
      ...Object.values(falasRoupas),
      falaPescaPrecisao,
      falaKart,
      falaRecomeco,
      falaTerceiroGolpe,
    ]

    for (const c of cartoes) {
      expect(c.texto.length).toBeLessThanOrEqual(90)
      expect(c.segundos).toBeGreaterThanOrEqual(3)
      expect(c.segundos).toBeLessThanOrEqual(6)
      if (c.texto.length > 44) {
        expect(c.segundos).toBeGreaterThanOrEqual(5)
      }
    }

    // Também verifica os cartões produzidos por Folha.ler em tempo real
    const fase = new Fase(memoria())
    const folha = new Folha(fase, 0, memoria())
    const lidos = ['boia', 'remo', 'par', 'sinal', 'arco', 'roda', 'travessia',
      'nacar', 'fogo', 'raia', 'ritmo', 'erro', 'tres', 'resposta', 'saida', 'unha', 'luz', 'rotas', 'lembrar']
      .map(id => folha.ler(id))
    for (const c of lidos) {
      expect(c.texto.length).toBeLessThanOrEqual(90)
      expect(c.segundos).toBeGreaterThanOrEqual(3)
      if (c.texto.length > 44) expect(c.segundos).toBe(6)
    }
  })
})

describe('revisão • objetivo nunca vazio nem apontando para algo já feito, nas duas ordens', () => {
  const ordensSelos = [
    ['ordem normal', ['cristal1', 'cristal0', 'templo', 'perola0', 'perola1', 'guardia', 'cristal2', 'farol']],
    ['Bosque e pérolas antes do Jardim e do templo', ['cristal0', 'perola0', 'perola1', 'guardia', 'cristal2', 'cristal1', 'templo', 'farol']],
    ['Enseada antes das pérolas', ['cristal2', 'cristal1', 'cristal0', 'templo', 'perola1', 'perola0', 'guardia', 'farol']],
  ]

  test.each(ordensSelos)('Fase.objetivo (%s) nas duas ordens com a campanha (vitorias 0 e 8)', (_, sequencia) => {
    for (const vitorias of [0, 8]) {
      const fase = new Fase(memoria())
      const mov = { pos: { x: 0, y: 1, z: 0 }, nadando: false, galeria: null }

      for (const selo of sequencia) {
        const [texto, , alvo] = fase.objetivo(mov, vitorias)
        expect(typeof texto).toBe('string')
        expect(texto.trim().length).toBeGreaterThan(0)
        // Nunca aponta para um selo que já está concluído
        if (alvo && alvo !== 'rotas' && alvo !== 'porto' && alvo !== 'saida') {
          expect(fase.tem(alvo)).toBe(false)
        }
        fase.marcar(selo)
      }

      // Depois dos 8 selos: aponta para rotas (se faltam nós) ou Porto (se os 8 nós já foram soltos)
      const [textoFinal, , alvoFinal] = fase.objetivo(mov, vitorias)
      expect(textoFinal.trim().length).toBeGreaterThan(0)
      expect(alvoFinal).toBe(vitorias === 8 ? 'porto' : 'rotas')
    }
  })
})

describe('revisão • falhar, sair ou recarregar em qualquer etapa deixa caminho para a frente', () => {
  test('falhar em rota, no altar de pulsos e na pesca permite sempre tentar de novo', () => {
    // 1. Perder todas as 6 vidas numa rota mantém o checkpoint e recupera vida
    const jornada = new Jornada(memoria({ 'ambar-expedicoes-v1': JSON.stringify({ vitorias: 1, tesouros: 0, check: 1 }) }))
    const jogo = new Confronto(jornada, 1)
    const mov = new Travessia()
    for (let k = 0; k < 6; k++) { jogo.imunidade = 0; jogo.dano(mov) }
    expect(jogo.vida).toBe(6)
    expect(jogo.estado).toBe(1)

    // 2. Errar o ritmo dos pulsos na Guardiã zera a tentativa sem travar a próxima
    const fase = new Fase(memoria())
    fase.marcar('perola0'); fase.marcar('perola1')
    const mAlt = { tempo: 0 }
    fase.pulsos = 2
    fase.limite = -1
    // Toca fora da faixa dourada (sin = 1 -> |sinal| >= 0.42)
    mAlt.tempo = Math.PI / (2 * (1.75 + 2 * 0.42))
    fase.usar('pulso', mAlt)
    expect(fase.pulsos).toBe(0)
    // Nova tentativa na faixa dourada (sin(0) = 0 < 0.42) volta a contar
    fase.limite = -1
    mAlt.tempo = 0
    fase.usar('pulso', mAlt)
    expect(fase.pulsos).toBe(1)

    // 3. Perder o peixe na pesca permite lançar de novo na hora
    const pesca = new Pesca()
    const cana = { fase: 'recolhida', soltar() { this.fase = 'solta' }, largar() { this.fase = 'pousada' }, recolher() { this.fase = 'recolhida' } }
    pesca.lancar(cana)
    pesca.passo(1.5, cana, 0, 2)
    expect(pesca.puxar(cana)).toBe('fuga')
    expect(pesca.fase).toBeNull()
    expect(pesca.lancar(cana)).toBe('lancamento')
  })

  test('sair e recarregar em cada etapa preserva o caminho para a frente', () => {
    const store = memoria()
    const mov = { pos: { x: 0, y: 1, z: 0 }, nadando: false, galeria: null }
    const selos = ['cristal1', 'cristal0', 'templo', 'perola0', 'perola1', 'guardia', 'cristal2', 'farol']

    for (let etapa = 0; etapa <= selos.length; etapa++) {
      const f = new Fase(store)
      if (etapa > 0) f.marcar(selos[etapa - 1])
      const j = new Jornada(store)
      j.vitorias = Math.min(8, etapa)
      j.check = etapa < 8 ? etapa % 3 : 0
      j.salvar()

      // Recarrega tudo do zero a partir do armazenamento
      const fRec = new Fase(store)
      const jRec = new Jornada(store)
      const folhaRec = new Folha(fRec, jRec.vitorias, store)
      const [texto] = fRec.objetivo(mov, jRec.vitorias)
      expect(fRec.selos).toBe(etapa)
      expect(jRec.vitorias).toBe(Math.min(8, etapa))
      expect(texto.trim().length).toBeGreaterThan(0)
      // Pode entrar na próxima rota disponível sem lançar erro
      expect(() => new Confronto(jRec, jRec.ultima)).not.toThrow()
      expect(folhaRec.completa).toBe(etapa === 8)
    }
  })

  test('acenar cedo demais, com a revelação ainda no papel, não estraga o final', () => {
    const final = new Final()
    const raposa = estado => ({ modelo: { visible: true }, guia: { estado } })
    const porto = { pos: { x: 2, z: 2 }, noChao: true, vitorias: 8, p6: true, p8: true }

    final.passo(0.5, { ...porto, raposa: raposa('sentar'), acenar: true })
    final.passo(0.5, { ...porto, raposa: raposa('andar'), andando: true })
    expect(final.concluido).toBe(false)
    for (let i = 0; i < 120; i++) final.passo(0.5, { ...porto, raposa: raposa('sentar') })
    final.passo(0.5, { ...porto, raposa: raposa('sentar'), acenar: true })
    final.passo(0.5, { ...porto, raposa: raposa('andar'), andando: true })
    expect(final.concluido).toBe(true)
  })
})
