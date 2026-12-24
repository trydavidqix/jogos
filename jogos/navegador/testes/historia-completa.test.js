import { describe, test, expect } from 'vitest'
import { Aposta, Folha } from '../src/mapa/historia.js'
import { Conversa, falas } from '../src/campanha/falas.js'
import { Final, tituloHistoria, TITULO_INICIAL } from '../src/mapa/verso.js'
import { Desvios, lendas, catalogoDesvios } from '../src/mapa/desvios.js'
import { htmlVerso, htmlFinal, htmlLembrancas } from '../src/mapa/folhaVerso.js'
import { marca } from '../src/mapa/marcas.js'
import { Fase } from '../src/campanha/fase.js'
import { Jornada } from '../src/campanha/confronto.js'

const REVELACAO = /raposa que pescou|foi ela que pescou|então o filhote era eu|idade do filhote/i

const memoria = (inicial = {}) => {
  const mapa = new Map(Object.entries(inicial))
  return {
    getItem: k => (mapa.has(k) ? mapa.get(k) : null),
    setItem: (k, v) => { mapa.set(k, String(v)) },
  }
}

const porto = { pos: { x: 2, z: 2 }, noChao: true }
const fora = { pos: { x: 23, z: -17 }, noChao: true }
const raposa = estado => ({ modelo: { visible: true }, guia: { estado } })

function verificarSemSpoiler(texto) {
  if (!texto) return
  expect(texto).not.toMatch(REVELACAO)
}

function drenar(fn, limite = 50) {
  const vistos = []
  for (let i = 0; i < limite; i++) {
    const c = fn()
    if (!c) {
      if (vistos.length) break
      continue
    }
    if (vistos.at(-1) !== c) vistos.push(c)
  }
  return vistos
}

function vencerRota(indice) {
  const c = new Conversa(indice, { estado: 0, reliquia: false, mercador: false })
  const cartoes = []
  const ver = item => { if (item && cartoes.at(-1) !== item) cartoes.push(item) }
  ver(c.passo(0.5, { estado: 0 }))
  ver(c.passo(0.5, { estado: 1 }))
  ver(c.passo(0.5, { estado: 2, naArena: true }))
  ver(c.passo(0.5, { estado: 3, noArco: false }))
  ver(c.passo(falas[indice].queda.segundos, { estado: 3, noArco: false }))
  return cartoes
}

function acenderFarol(fase, folha, vitorias) {
  const cartoes = []
  const passo = extra => {
    const c = folha.passo(1, {
      raposa: raposa('parado'),
      andando: false,
      noChao: true,
      campanha: false,
      vitorias,
      ...extra,
    })
    if (c) cartoes.push(c)
  }
  for (const selo of ['cristal1', 'cristal0', 'templo', 'perola0', 'perola1', 'guardia', 'cristal2', 'farol']) {
    fase.marcar(selo)
    for (let i = 0; i < 8; i++) passo(selo === 'guardia' ? { acao: 'saida' } : {})
  }
  return cartoes
}

describe('história completa • Aposta, Folha, Conversa, Final, Desvios e HTML', () => {
  test('ordem 1: farol (P0–P8) primeiro, depois oito nós (R1–R8), depois P9 com aceno', () => {
    const store = memoria()
    const fase = new Fase(store)
    const jornada = new Jornada(store)
    const folha = new Folha(fase, jornada.vitorias, store)
    const final = new Final()
    const desvios = new Desvios()

    // P0: aposta com a raposa sentando
    const aposta = new Aposta(fase)
    const ab = drenar(() => aposta.passo(1, { raposa: raposa('sentar'), noChao: true, andando: false }), 25)
    expect(ab.map(c => c.texto)).toContain('Ganhei!')
    for (const c of ab) verificarSemSpoiler(c.texto)

    // P1–P8 com farol aceso ANTES de R8: nenhum spoiler em cartões, títulos ou HTML
    const cartoesIlhas = acenderFarol(fase, folha, 0)
    expect(fase.completa).toBe(true)
    expect(folha.primeiro).toBe('luz')
    for (const c of cartoesIlhas) verificarSemSpoiler(c.texto)

    // R1 a R7 (ainda antes de R8 vencida)
    for (let i = 0; i < 7; i++) {
      const falasRota = vencerRota(i)
      for (const c of falasRota) verificarSemSpoiler(c.texto)
      jornada.vitorias = i + 1
      const cFinalPre = final.passo(0.5, { ...fora, vitorias: jornada.vitorias, p6: true, p8: true })
      verificarSemSpoiler(cFinalPre?.texto)
      expect(final.titulo).toBe(TITULO_INICIAL)
      expect(htmlVerso({ vitorias: jornada.vitorias, p6: true, p8: true, passo: 2 })).toBe('')
      expect(htmlFinal({ ...final.estado(), vitorias: jornada.vitorias, p8: true })).toBe('')
    }

    // Desvios pré-R8 também não vazam a revelação
    fase.marcar('prova0')
    desvios.passo(0.5, { fase, mercador: true, idade: 2 })
    const htmlLembPre = htmlLembrancas({ ...desvios.estado(), tesouros: 1, vitorias: 7 })
    verificarSemSpoiler(htmlLembPre)
    expect(marca('s1')).toContain('<svg')

    // R8: Ínfera larga a ponta -> libera o verso
    const falasR8 = vencerRota(7)
    expect(falasR8.at(-1).texto).toBe('Eu largo a ponta. Abra comigo.')
    jornada.vitorias = 8
    expect(jornada.completa).toBe(true)

    // Verso + volta ao Porto
    const seqVerso = drenar(() => final.passo(1, { ...fora, vitorias: 8, p6: true, p8: true }), 40)
    expect(seqVerso.map(c => c.texto)).toContain('Foi ela que pescou você.')
    expect(htmlVerso({ vitorias: 8, p6: true, p8: true, passo: 2 })).toContain('Foi ela que pescou você.')

    // P9 no Porto por aceno -> segunda pata -> título completo e fundo lente
    final.passo(0.5, { ...porto, vitorias: 8, p6: true, p8: true, raposa: raposa('sentar') })
    final.passo(0.5, { ...porto, vitorias: 8, p6: true, p8: true, raposa: raposa('sentar'), acenar: true })
    const fim = final.passo(0.5, { ...porto, vitorias: 8, p6: true, p8: true, raposa: raposa('andar'), andando: true })
    expect(fim.texto).toBe('Você veio!')
    expect(final.concluido).toBe(true)
    expect(final.fundo).toBe('lente')
    expect(final.titulo).toBe('A raposa que pescou um menino')

    const paginaFinal = htmlFinal({ ...final.estado(), vitorias: 8, p8: true })
    expect(paginaFinal).toContain('fv-fundo-lente')
    expect(paginaFinal).toContain('A raposa que pescou um menino')
    expect(paginaFinal).toContain('Quatro puxões querem dizer biscoito. Posso pedir dois?')
  })

  test('ordem 2: oito nós (R1–R8) primeiro, depois farol (P0–P8), depois P9 por pescaria', () => {
    const store = memoria()
    const fase = new Fase(store)
    const folha = new Folha(fase, 0, store)
    const final = new Final()

    // Vence R1–R8 antes de acender o farol
    for (let i = 0; i < 8; i++) {
      const f = vencerRota(i)
      if (i < 7) for (const c of f) verificarSemSpoiler(c.texto)
    }
    const seqR8 = drenar(() => final.passo(1, { ...fora, vitorias: 8, p6: false, p8: false }), 40)
    expect(seqR8.map(c => c.texto)).toContain('Já sei o que preciso dizer lá embaixo.')
    expect(final.primeiraConclusao).toBe('nos')

    // Depois busca a luz das ilhas (Folha usa textos pós-R8 e fecha o farol)
    const cartoesIlhas = acenderFarol(fase, folha, 8)
    expect(cartoesIlhas.map(c => c.texto)).toContain('Aqui! As duas marquinhas dos dentes dela!')
    expect(folha.completa).toBe(true)

    // P9 no Porto por pescaria -> segunda pata -> fundo asa com boia
    drenar(() => final.passo(1, { ...fora, vitorias: 8, p6: true, p8: true }), 20)
    final.passo(0.5, { ...porto, vitorias: 8, p6: true, p8: true, raposa: raposa('sentar'), pescaRecompensa: true })
    const fim = final.passo(0.5, { ...porto, vitorias: 8, p6: true, p8: true, raposa: raposa('andar'), andando: true })
    expect(fim.texto).toBe('Você veio!')
    expect(final.concluido).toBe(true)
    expect(final.fundo).toBe('asa')

    const paginaFinal = htmlFinal({ ...final.estado(), vitorias: 8, p8: true })
    expect(paginaFinal).toContain('fv-fundo-asa')
    expect(paginaFinal).toContain('fv-gesto-pesca')
    expect(paginaFinal).toContain('Boia de cortiça com dois furinhos de dentes')
  })

  test('guardar e reabrir a meio não perde progresso nem repete falas ou segunda pata', () => {
    const store = memoria()
    const fase1 = new Fase(store)
    const jornada1 = new Jornada(store)
    const folha1 = new Folha(fase1, 0, store)
    const final1 = new Final()
    const desvios1 = new Desvios()

    // Metade da jornada: 4 selos, 4 rotas, 1 desvio, 1 idade, 1 lenda
    for (const selo of ['cristal1', 'cristal0', 'templo', 'perola0']) fase1.marcar(selo)
    jornada1.vitorias = 4
    jornada1.tesouros = (1 << 0) | (1 << 2)
    jornada1.salvar()
    folha1.passo(1, { ...fora, vitorias: 4, raposa: raposa('parado') })

    fase1.marcar('prova0')
    desvios1.passo(0.5, { fase: fase1, idade: 2, pos: { x: -5, z: -36 }, noChao: true })
    const salvoFinal = JSON.stringify(final1.estado())
    const salvoDesvios = JSON.stringify(desvios1.estado())

    // Reabre tudo a partir do estado guardado
    const fase2 = new Fase(store)
    const jornada2 = new Jornada(store)
    const folha2 = new Folha(fase2, jornada2.vitorias, store)
    const final2 = new Final(JSON.parse(salvoFinal))
    const desvios2 = new Desvios(JSON.parse(salvoDesvios))

    expect(fase2.selos).toBe(4)
    expect(jornada2.vitorias).toBe(4)
    expect(desvios2.tem('s1')).toBe(true)
    expect(desvios2.temLenda('moinho')).toBe(true)
    // Não repete fala da idade 2, prova0 nem Inscrição do Moinho ao reabrir
    expect(desvios2.passo(0.5, { fase: fase2, idade: 2, pos: { x: -5, z: -36 }, noChao: true })).toBeNull()

    // Completa o resto, fecha P9 e reabre de novo após o fim
    for (const selo of ['perola1', 'guardia', 'cristal2', 'farol']) fase2.marcar(selo)
    jornada2.vitorias = 8
    jornada2.salvar()
    folha2.passo(1, { ...fora, vitorias: 8, raposa: raposa('parado') })
    expect(folha2.completa).toBe(true)

    drenar(() => final2.passo(1, { ...fora, vitorias: 8, p6: true, p8: true }), 40)
    final2.passo(0.5, { ...porto, vitorias: 8, p6: true, p8: true, raposa: raposa('sentar'), acenar: true })
    final2.passo(0.5, { ...porto, vitorias: 8, p6: true, p8: true, raposa: raposa('andar'), andando: true })
    expect(final2.concluido).toBe(true)

    // Reabrir depois de concluído não repete verso nem segunda pata
    const final3 = new Final(JSON.parse(JSON.stringify(final2.estado())))
    expect(final3.passo(0.5, { ...porto, vitorias: 8, p6: true, p8: true, raposa: raposa('andar'), andando: true })).toBeNull()
    expect(final3.concluido).toBe(true)
    expect(final3.titulo).toBe('A raposa que pescou um menino')
  })

  test('com H ligado nada se perde: a revelação espera e a história acaba quando a interface volta', () => {
    const store = memoria()
    const fase = new Fase(store)
    const folha = new Folha(fase, 0, store)
    const final = new Final()
    const desvios = new Desvios()

    // Joga tudo com H ligado (oculto: true)
    for (const selo of ['cristal1', 'cristal0', 'templo', 'perola0', 'perola1', 'guardia', 'cristal2', 'farol']) {
      fase.marcar(selo)
      expect(folha.passo(0.5, { ...fora, vitorias: 0, oculto: true, raposa: raposa('parado') })).toBeNull()
    }
    fase.marcar('prova0')
    expect(desvios.passo(0.5, { fase, oculto: true, idade: 2 })).toBeNull()
    expect(desvios.tem('s1')).toBe(true)

    // Vence R8 com H ligado
    expect(folha.passo(0.5, { ...fora, vitorias: 8, oculto: true, raposa: raposa('parado') })).toBeNull()
    expect(folha.completa).toBe(true)

    // HISTORIA.md, R8: com H, guardar as imagens para quando a interface aparecer.
    const noPorto = { ...porto, vitorias: 8, p6: true, p8: true }
    for (let i = 0; i < 80; i++) expect(final.passo(0.5, { ...noPorto, oculto: true, raposa: raposa('sentar') })).toBeNull()
    expect(final.concluido).toBe(false)

    // Volta a interface: tudo passa sozinho, sem carregar em nada.
    const vistos = new Set()
    for (let i = 0; i < 160; i++) vistos.add(final.passo(0.5, { ...noPorto, raposa: raposa('sentar') })?.desenho)
    for (const d of ['verso1', 'verso2', 'verso3']) expect(vistos).toContain(d)
    final.passo(0.5, { ...noPorto, raposa: raposa('sentar'), acenar: true })
    final.passo(0.5, { ...noPorto, raposa: raposa('andar'), andando: true })
    expect(final.concluido).toBe(true)
    expect(tituloHistoria({ r8: true, segundaPata: final.segundaPata })).toBe('A raposa que pescou um menino')
  })

  test('progresso guardado estragado ou com ids desconhecidos não parte nada', () => {
    const quebrado = memoria({
      'ambar-fase-1-v1': '{json quebrado',
      'ambar-expedicoes-v1': '???',
      'ambar-bilhete-v1': '{"lidas":[123,"inexistente"],"primeiro":"outro"}',
    })

    const fase = new Fase(quebrado)
    const jornada = new Jornada(quebrado)
    const folha = new Folha(fase, jornada.vitorias, quebrado)
    const final = new Final({ primeiraConclusao: 'invalido', gestos: ['<script>', 'voar'], versoVisto: 'nao' })
    const desvios = new Desvios({
      feitos: ['s99', '<img src=x>'],
      pousos: [-1, 99, 'a'],
      lendas: ['fantasma', '<svg>'],
      idades: [0, 99],
    })

    expect(fase.selos).toBe(0)
    expect(jornada.vitorias).toBe(0)
    expect(folha.completa).toBe(false)
    expect(final.estado().gestos).toEqual([])
    expect(final.estado().primeiraConclusao).toBeNull()
    expect(desvios.estado().feitos).toEqual([])
    expect(desvios.estado().pousos).toEqual([])
    expect(desvios.estado().lendas).toEqual([])
    expect(desvios.estado().idades).toEqual([])

    const html = htmlLembrancas({
      ...desvios.estado(),
      lendas: ['<script>x</script>', ...lendas.map(l => l.id).slice(0, 1)],
      feitos: ['<img src=x>', catalogoDesvios[0].id],
    })
    expect(html).not.toContain('<script>')
    expect(html).not.toContain('<img')
  })
})
