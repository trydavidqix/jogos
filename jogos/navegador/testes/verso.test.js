import { readFileSync } from 'node:fs'
import { describe, test, expect } from 'vitest'
import {
  TITULO_INICIAL,
  noPortoSeco,
  sugerirPescaP9,
  tituloHistoria,
  fundoFinal,
  quadrosDoVerso,
  resumoOitoLuzes,
  notaDoBiscoito,
  falaSubstituta,
  Final,
} from '../src/mapa/verso.js'
import { desenhos, desenho } from '../src/mapa/desenhos.js'

const historiaTexto = () => readFileSync(new URL('../HISTORIA.md', import.meta.url), 'utf8')
const porto = { pos: { x: 2, z: 3 }, noChao: true }
const longe = { pos: { x: 23, z: -17 }, noChao: true }
const raposa = estado => ({ modelo: { visible: true }, guia: { estado } })

const coletarSequencia = (final, resumoBase, limite = 25) => {
  const saida = []
  for (let i = 0; i < limite; i++) {
    const c = final.passo(1, resumoBase)
    if (!c) {
      if (saida.length) break
      continue
    }
    if (saida.at(-1) !== c) saida.push(c)
  }
  return saida
}

describe('verso.js • pureza, sigilo antes de R8 e fidelidade ao HISTORIA.md', () => {
  test('sem DOM, sem Three.js e sem localStorage', () => {
    const fonte = readFileSync(new URL('../src/mapa/verso.js', import.meta.url), 'utf8')
    const codigo = fonte.replace(/\/\/.*$/gm, '')
    expect(codigo).not.toMatch(/from\s+['"]three/)
    expect(codigo).not.toMatch(/\b(document|window|localStorage)\b/)
  })

  test('nada da revelação sai antes de R8 vencida (vitorias < 8)', () => {
    for (const vitorias of [0, 4, 7]) {
      const pre = { vitorias, p6: true, p8: true, segundaPata: true, primeiraConclusao: 'farol' }
      expect(tituloHistoria(pre)).toBe(TITULO_INICIAL)
      expect(tituloHistoria(pre)).not.toMatch(/raposa|pescou/i)
      expect(fundoFinal(pre)).toBeNull()
      expect(quadrosDoVerso(pre)).toEqual([])
      expect(resumoOitoLuzes(pre)).toBeNull()
      expect(notaDoBiscoito(pre)).toBeNull()

      for (const sit of ['p0', 'p1', 'primeiraPesca', 'p2', 'p7']) {
        expect(falaSubstituta(sit, pre)).toBeNull()
      }
      expect(falaSubstituta('arcoBosque', { vitorias, p6: false })).toBeNull()

      const f = new Final({ versoVisto: true, segundaPata: true, gestos: ['aceno'] })
      const c = f.passo(0.5, { ...porto, vitorias, p8: true, acenar: true })
      expect(f.titulo).toBe(TITULO_INICIAL)
      expect(f.fundo).toBeNull()
      expect(f.concluido).toBe(false)
      if (c) {
        expect(c.texto).not.toMatch(/raposa|pescou|filhote|três anos|porta/i)
        expect(c.desenho).not.toMatch(/^verso/)
      }
      // Nomes de campos serializados não vazam a revelação
      const chaves = Object.keys(f.estado()).join(' ')
      expect(chaves).not.toMatch(/raposa|pescou|porta|filhote/i)
    }
  })

  test('todas as falas batem letra a letra com HISTORIA.md, <= 90 chars e desenhos existem', () => {
    const historia = historiaTexto()
    const cartoes = [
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
    ]

    // Coleta também os cartões dinâmicos de P9 e das duas ordens
    const f1 = new Final()
    cartoes.push(f1.passo(0.5, { ...longe, r8: false, p8: true }))
    const f2 = new Final({ versoVisto: true })
    cartoes.push(...coletarSequencia(f2, { ...longe, r8: true, p8: false }))
    const f3 = new Final({ versoVisto: true })
    cartoes.push(...coletarSequencia(f3, { ...longe, r8: true, p8: true }))
    const f4 = new Final()
    cartoes.push(...coletarSequencia(f4, { ...longe, r8: true, p6: true, p8: true }, 40))
    cartoes.push(...coletarSequencia(f4, { ...porto, r8: true, p6: true, p8: true, raposa: raposa('parado') }, 20))
    cartoes.push(...coletarSequencia(f4, { ...porto, r8: true, p6: true, p8: true, raposa: raposa('sentar') }, 20))
    cartoes.push(f4.passo(0.5, { ...porto, r8: true, p6: true, p8: true, raposa: raposa('sentar'), acenar: true }))
    cartoes.push(...coletarSequencia(f4, { ...porto, r8: true, p6: true, p8: true, raposa: raposa('andar'), andando: true }, 20))
    cartoes.push(f4.passo(0.5, { ...porto, r8: true, p6: true, p8: true, raposa: raposa('parado'), pescaRecompensa: true }))

    const unicos = [...new Set(cartoes.filter(Boolean))]
    expect(unicos.length).toBeGreaterThanOrEqual(25)
    for (const c of unicos) {
      expect(['papel', 'menino']).toContain(c.tipo)
      expect(c.texto.length).toBeLessThanOrEqual(90)
      expect(c.segundos).toBeGreaterThanOrEqual(3)
      expect(c.segundos).toBeLessThanOrEqual(6)
      expect(historia).toContain(c.texto)
      if (c.desenho) {
        expect(Object.prototype.hasOwnProperty.call(desenhos, c.desenho)).toBe(true)
        expect(desenho(c.desenho)).toContain('<svg')
      }
    }
  })
})

describe('as três imagens do verso e todas as ordens de P6, P8 e R8', () => {
  test.each([
    ['sem P6 e sem P8', false, false, 'Já sei o que preciso dizer lá embaixo.', 'farolApagado'],
    ['com P6 e sem P8', true, false, 'Já dei o terceiro. Falta mandar pelo farol.', 'farolApagado'],
    ['com P6 e com P8', true, true, 'Será que meu recado chegou à praia?', 'pata'],
    ['sem P6 e com P8', false, true, 'Será que meu recado chegou à praia?', 'pata'],
  ])('quadros do verso e resumo (%s)', (_, p6, p8, textoSeguinte, desenhoResumo) => {
    const q = quadrosDoVerso({ r8: true, p6, p8 })
    expect(q).toHaveLength(5)
    expect(q.map(c => c.desenho)).toEqual(['verso1', 'verso2', 'verso3', 'pata', undefined])
    expect(q[0].texto).toBe('Idade do filhote no dia da pesca… três anos.')
    expect(q[1].texto).toBe('Então o filhote era eu?')
    expect(q[2].texto).toBe('Foi ela que pescou você.')
    expect(q[3].texto).toBe('Você largou a vara pra abraçar sua amiga. Foi aí que faltou o terceiro puxão.')
    expect(q[4].texto).toBe(textoSeguinte)

    const resumo = resumoOitoLuzes({ r8: true, p8 })
    expect(resumo.desenho).toBe(desenhoResumo)
  })

  test('ordem 1: farol (P8) primeiro, depois oito nós (R8) -> fundo lente', () => {
    const f = new Final()
    const avisoFarol = f.passo(0.5, { ...longe, r8: false, p6: true, p8: true })
    expect(avisoFarol.texto).toBe('B abre as Rotas de Âmbar. Solte os nós que faltam.')
    expect(f.primeiraConclusao).toBe('farol')
    expect(f.fundo).toBeNull() // ainda falta R8

    // Vence R8: mostra o verso (com fala de P8 já feito) e depois avisa que a linha está solta
    const seq = coletarSequencia(f, { ...longe, r8: true, p6: true, p8: true }, 40)
    expect(seq.map(c => c.texto)).toEqual([
      'Idade do filhote no dia da pesca… três anos.',
      'Então o filhote era eu?',
      'Foi ela que pescou você.',
      'Você largou a vara pra abraçar sua amiga. Foi aí que faltou o terceiro puxão.',
      'Será que meu recado chegou à praia?',
      'A linha tá solta. Quero ver o que ela vai fazer.',
      'Volte ao Porto das Velas.',
    ])
    expect(f.versoVisto).toBe(true)
    expect(f.fundo).toBe('lente')
  })

  test('ordem 2: oito nós (R8) primeiro, depois farol (P8) -> fundo asa', () => {
    const f = new Final()
    const seqR8 = coletarSequencia(f, { ...longe, r8: true, p6: false, p8: false }, 40)
    expect(f.primeiraConclusao).toBe('nos')
    expect(f.versoVisto).toBe(true)
    expect(seqR8.map(c => c.texto)).toEqual([
      'Idade do filhote no dia da pesca… três anos.',
      'Então o filhote era eu?',
      'Foi ela que pescou você.',
      'Você largou a vara pra abraçar sua amiga. Foi aí que faltou o terceiro puxão.',
      'Já sei o que preciso dizer lá embaixo.',
      'Sua resposta precisa da luz da Enseada.',
      'Volte ao arquipélago e siga a seta.',
    ])
    // Falas substitutas pós-R8 já valem enquanto busca a luz
    expect(falaSubstituta('p1', { r8: true }).texto).toBe('Aqui! As duas marquinhas dos dentes dela!')
    expect(falaSubstituta('p7', { r8: true }).texto).toBe('A unha torta dela!')
    expect(falaSubstituta('arcoBosque', { r8: true, p6: false }).texto).toBe('Dessa vez eu vou até três.')

    // Ao acender o farol depois de R8, libera a volta ao Porto com fundo 'asa'
    const seqP8 = coletarSequencia(f, { ...longe, r8: true, p6: true, p8: true }, 20)
    expect(seqP8.map(c => c.texto)).toEqual([
      'A linha tá solta. Quero ver o que ela vai fazer.',
      'Volte ao Porto das Velas.',
    ])
    expect(f.fundo).toBe('asa')
  })

  test('se H escondeu a tela durante o verso, guarda as imagens até a interface voltar', () => {
    const f = new Final()
    expect(f.passo(5, { ...longe, r8: true, p6: true, p8: true, oculto: true })).toBeNull()
    expect(f.passo(5, { ...longe, r8: true, p6: true, p8: true, menu: true })).toBeNull()
    expect(f.versoVisto).toBe(false)

    const primeiro = f.passo(0.5, { ...longe, r8: true, p6: true, p8: true })
    expect(primeiro.desenho).toBe('verso1')
    expect(primeiro.texto).toBe('Idade do filhote no dia da pesca… três anos.')
  })
})

describe('P9 • cena final no Porto com os dois gestos, sem raposa e com tudo salvo', () => {
  test('reconhecimento de Porto seco e sugestão de F na margem', () => {
    expect(noPortoSeco({ pos: { x: 0, z: 0 }, noChao: true })).toBe(true)
    expect(noPortoSeco({ pos: { x: 14.9, z: 0 }, noChao: true })).toBe(true)
    expect(noPortoSeco({ pos: { x: 15, z: 0 }, noChao: true })).toBe(false)
    expect(noPortoSeco({ pos: { x: 0, z: 0 }, noChao: true, naPonte: true })).toBe(false)
    expect(noPortoSeco({ pos: { x: 0, z: 0 }, noChao: true, emPlataforma: true })).toBe(false)
    expect(noPortoSeco({ pos: { x: 0, z: 0 }, noChao: true, voo: true })).toBe(false)
    expect(noPortoSeco({ pos: { x: 0, z: 0 }, noChao: true, veiculo: true })).toBe(false)
    expect(noPortoSeco({ pos: { x: 0, z: 0 }, noChao: true, campanha: true })).toBe(false)

    expect(sugerirPescaP9({ margem: true, interacaoPrioritaria: false })).toBe(true)
    expect(sugerirPescaP9({ margem: true, interacaoPrioritaria: true })).toBe(false)
    expect(sugerirPescaP9({ margem: false, interacaoPrioritaria: false })).toBe(false)
  })

  test('P9 completo com aceno: pausa, raposa senta, aceno, segunda pata única, título e segundo gesto depois', () => {
    const f = new Final()
    const base = { ...porto, r8: true, p6: true, p8: true }
    // Fecha o verso e a volta ao Porto na mesma sessão
    coletarSequencia(f, { ...longe, r8: true, p6: true, p8: true }, 40)

    // Abertura no Porto antes de a raposa sentar
    const c1 = f.passo(0.5, { ...base, raposa: raposa('parado') })
    expect(c1.texto).toBe('Pode soltar. Eu já sei voltar.')
    expect(f.titulo).toBe(TITULO_INICIAL)

    // Raposa senta -> convite imediato sem prender o jogador
    const c2 = f.passo(0.5, { ...base, raposa: raposa('sentar') })
    expect(c2.texto).toBe('Ah. Agora é a minha vez de ir até você.')
    const c3 = f.passo(3, { ...base, raposa: raposa('sentar') })
    expect(c3.texto).toBe('Pare e use E para acenar. Ou pesque com F na margem.')

    // Criança acena com E
    const c4 = f.passo(0.5, { ...base, raposa: raposa('sentar'), acenar: true })
    expect(c4.texto).toBe('Vem comigo? Vou bem devagar.')
    expect(f.estado().gestos).toEqual(['aceno'])
    expect(f.segundaPata).toBe(false)

    // Mesmo se a criança sair do Porto e voltar, a escolha é conservada
    expect(f.passo(3, { ...longe, r8: true, p8: true, raposa: raposa('andar') })).toBeNull()
    expect(f.estado().gestos).toEqual(['aceno'])
    expect(f.segundaPata).toBe(false)

    // De volta ao Porto, a raposa retoma o passo -> segunda pata UMA única vez!
    const c5 = f.passo(0.5, { ...base, raposa: raposa('andar'), andando: true })
    expect(c5.texto).toBe('Você veio!')
    expect(c5.desenho).toBe('maoEPata')
    expect(f.segundaPata).toBe(true)
    expect(f.concluido).toBe(true)
    expect(f.titulo).toBe('A raposa que pescou um menino')

    const c6 = f.passo(3, { ...base, raposa: raposa('andar'), andando: true })
    expect(c6.texto).toBe('Quatro puxões querem dizer biscoito. Posso pedir dois?')
    expect(c6.desenho).toBe('biscoito')
    expect(f.passo(5, { ...base, raposa: raposa('andar'), andando: true })).toBeNull()

    // Caminhar novamente nunca imprime a segunda pata outra vez
    expect(f.passo(0.5, { ...base, raposa: raposa('correr'), andando: true })).toBeNull()

    // Depois do fim, fazer o outro gesto (pesca) acrescenta o segundo desenho sem repetir a segunda pata
    const c7 = f.passo(0.5, { ...base, raposa: raposa('parado'), pescaRecompensa: true })
    expect(c7.texto).toBe('Guardei o melhor lugar pra você.')
    expect(f.estado().gestos).toEqual(['aceno', 'pesca'])
    expect(f.passo(3, { ...base, raposa: raposa('andar'), andando: true })).toBeNull()
  })

  test('P9 por pescaria funciona direto mesmo sem esperar a abertura, e pausa durante a pesca', () => {
    const f = new Final({ primeiraConclusao: 'nos', versoVisto: true })
    const base = { ...porto, r8: true, p6: true, p8: true, raposa: raposa('sentar') }

    // Durante a pesca o cartão fica escondido
    expect(f.passo(1, { ...base, pescando: true })).toBeNull()
    // Ao concluir a pescaria na margem do Porto, aceita o gesto imediatamente
    const c1 = f.passo(0.5, { ...base, pescaRecompensa: true })
    expect(c1.texto).toBe('Guardei o melhor lugar pra você.')
    expect(f.estado().gestos).toEqual(['pesca'])

    // Raposa volta a andar -> Você veio!
    const c2 = f.passo(0.5, { ...base, raposa: raposa('andar'), andando: true })
    expect(c2.texto).toBe('Você veio!')
    expect(f.segundaPata).toBe(true)
  })

  test('sem modelo da raposa: basta pausar, fazer o gesto e caminhar no Porto', () => {
    const f = new Final()
    const base = { ...porto, r8: true, p6: true, p8: true, raposa: null }
    coletarSequencia(f, { ...longe, r8: true, p6: true, p8: true }, 40)

    const convite = f.passo(0.5, { ...base, andando: false })
    expect(convite.texto).toBe('Ah. Agora é a minha vez de ir até você.')

    const gesto = f.passo(0.5, { ...base, andando: false, acenar: true })
    expect(gesto.texto).toBe('Vem comigo? Vou bem devagar.')
    expect(f.segundaPata).toBe(false)

    // Sem modelo, basta caminhar no Porto para imprimir a segunda pata
    const fim = f.passo(0.5, { ...base, andando: true, acenar: false })
    expect(fim.texto).toBe('Você veio!')
    expect(f.segundaPata).toBe(true)
    expect(f.titulo).toBe('A raposa que pescou um menino')
  })

  test('carregamento com tudo já salvo: fundo liso sem histórico, retorno no Porto e sem repetir segunda pata', () => {
    // Caso 1: ambos os lados completos sem histórico de ordem, P9 ainda pendente no Porto
    const fPendente = new Final({ versoVisto: true, segundaPata: false })
    const retorno = fPendente.passo(0.5, { ...porto, r8: true, p8: true, raposa: raposa('parado') })
    expect(retorno.texto).toBe('Uma raposa pescou um menino. Hoje ele pode voltar por conta própria.')
    expect(fPendente.fundo).toBe('liso')
    expect(fPendente.titulo).toBe(TITULO_INICIAL)
    // Ao acabar o aviso de retorno no Porto, abre P9 automaticamente
    const abertura = fPendente.passo(6, { ...porto, r8: true, p8: true, raposa: raposa('parado') })
    expect(abertura.texto).toBe('Pode soltar. Eu já sei voltar.')

    // Caso 2: já completamente concluído ao abrir (não repete verso nem segunda pata)
    const fCompleto = new Final({ versoVisto: true, segundaPata: true, gestos: ['aceno'] })
    expect(fCompleto.passo(0.5, { ...porto, r8: true, p8: true, raposa: raposa('andar'), andando: true })).toBeNull()
    expect(fCompleto.titulo).toBe('A raposa que pescou um menino')
    expect(fCompleto.fundo).toBe('liso')
    expect(fCompleto.concluido).toBe(true)
  })
})
