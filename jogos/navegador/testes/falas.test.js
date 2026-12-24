import { readFileSync } from 'node:fs'
import { describe, test, expect } from 'vitest'
import { falas, mira, reliquias, avisoForte, Conversa } from '../src/campanha/falas.js'
import { Confronto, Jornada } from '../src/campanha/confronto.js'
import { regioes } from '../src/mapa/lugares.js'
import { desenhos, desenho } from '../src/mapa/desenhos.js'

const memoria = (inicial = null) => {
  let salvo = inicial ? JSON.stringify(inicial) : null
  return {
    getItem: () => salvo,
    setItem: (_, valor) => { salvo = valor },
  }
}

const todosOsCartoes = () => [
  avisoForte,
  ...falas.flatMap(r => [r.chegada, r.disco1, r.apresentacao, r.queda, r.arco].filter(Boolean)),
  ...mira.recibo,
  mira.posR8,
  ...reliquias,
]

describe('catálogo das falas de Oito nós', () => {
  test('sem DOM e sem Three.js', () => {
    const fonte = readFileSync(new URL('../src/campanha/falas.js', import.meta.url), 'utf8')
    const codigo = fonte.replace(/\/\/.*$/gm, '')
    expect(codigo).not.toMatch(/from\s+['"]three/)
    expect(codigo).not.toMatch(/\b(document|window|localStorage)\b/)
  })

  test('todas as 8 rotas batem com regioes de lugares.js e com o formato da etapa 1', () => {
    expect(falas).toHaveLength(8)
    expect(reliquias).toHaveLength(8)
    for (let i = 0; i < 8; i++) {
      expect(falas[i].rota).toBe(i)
      expect(falas[i].id).toBe(`R${i + 1}`)
      expect(falas[i].regiao).toBe(regioes[i].nome)
      expect(falas[i].guardiao).toBe(regioes[i].chefe)
      expect(reliquias[i].titulo).toBe(regioes[i].reliquia)
    }
    for (const c of todosOsCartoes()) {
      expect(['papel', 'menino']).toContain(c.tipo)
      expect(typeof c.titulo).toBe('string')
      expect(c.titulo.length).toBeGreaterThan(0)
      expect(typeof c.texto).toBe('string')
      expect(c.texto.length).toBeGreaterThan(0)
      expect(c.texto.length).toBeLessThanOrEqual(90)
      expect(c.segundos).toBeGreaterThanOrEqual(3)
      expect(c.segundos).toBeLessThanOrEqual(6)
      if (c.texto.length <= 44) expect(c.segundos).toBe(3)
    }
  })

  test('textos copiados letra a letra do HISTORIA.md', () => {
    const historia = readFileSync(new URL('../HISTORIA.md', import.meta.url), 'utf8')
    for (const c of todosOsCartoes()) {
      expect(historia).toContain(c.texto)
    }
    expect(mira.recibo).toHaveLength(5)
    expect(mira.primeira).toBe(mira.recibo[0])
    expect(historia).toContain(mira.chamada)
  })

  test('todos os desenhos referidos existem em src/mapa/desenhos.js', () => {
    const esperados = ['ficha', 'botas', 'maos', 'porta', 'pegadas', 'astrolabio', 'espelho', 'pata']
    for (let i = 0; i < 8; i++) {
      expect(falas[i].desenho).toBe(esperados[i])
      expect(falas[i].queda.desenho).toBe(esperados[i])
      expect(Object.prototype.hasOwnProperty.call(desenhos, falas[i].desenho)).toBe(true)
      expect(desenho(falas[i].desenho)).toContain('<svg')
      expect(Object.prototype.hasOwnProperty.call(desenhos, falas[i].no)).toBe(true)
    }
    expect(Object.prototype.hasOwnProperty.call(desenhos, mira.posR8.desenho)).toBe(true)
  })

  test('queda lê-se como alívio e R8 não antecipa o verso da etapa 4', () => {
    for (const r of falas) {
      expect(r.queda.texto.toLowerCase()).not.toMatch(/morr|mort|matar|matei|sangue/)
    }
    expect(falas[7].queda.texto).toBe('Eu largo a ponta. Abra comigo.')
    expect(falas[7].arco).toBeNull()
    const textosR8 = [falas[7].chegada, falas[7].disco1, falas[7].apresentacao, falas[7].queda]
      .map(c => c.texto)
      .join(' ')
      .toLowerCase()
    expect(textosR8).not.toMatch(/pescou|filhote|raposa|três anos/)
  })
})

describe('Conversa nas oito rotas', () => {
  test.each(falas.map((r, i) => [r.id, i]))('percurso completo da rota %s com um cartão por vez e sem repetição', (_, i) => {
    const c = new Conversa(i, { estado: 0, reliquia: false, mercador: false })
    const r = falas[i]
    const exibidos = []
    const registrar = cartao => {
      if (cartao && exibidos.at(-1) !== cartao) exibidos.push(cartao)
      return cartao
    }

    // Chegada
    const primeiro = registrar(c.passo(0.5, { estado: 0 }))
    expect(primeiro).toBe(r.chegada)
    // Mesmo objeto em quadros seguidos (para textos.bilhete comparar por referência)
    expect(c.passo(0.5, { estado: 0 })).toBe(r.chegada)
    expect(c.passo(6, { estado: 0 })).toBeNull()
    // Não repete chegada
    expect(c.passo(0.5, { estado: 0 })).toBeNull()

    // Aviso do Forte só em R1, antes da primeira vespa
    if (i === 0) {
      expect(registrar(c.passo(0.5, {
        estado: 0,
        inimigos: [{ vida: 2, fase: 'persegue', chefe: false }],
      }))).toBe(avisoForte)
      expect(c.passo(3, { estado: 0 })).toBeNull()
    } else {
      expect(c.passo(0.5, {
        estado: 0,
        inimigos: [{ vida: 2, fase: 'persegue', chefe: false }],
      })).toBeNull()
    }

    // Mira só em R2 (primeira réplica na hora; demais ficam no recibo)
    if (i === 1) {
      expect(registrar(c.passo(0.5, { estado: 0, mercador: true }))).toBe(mira.primeira)
      expect(c.passo(6, { estado: 0, mercador: true })).toBeNull()
      expect(c.passo(0.5, { estado: 0, mercador: true })).toBeNull()
    }

    // Relíquia opcional recolhida nesta visita
    expect(registrar(c.passo(0.5, { estado: 0, reliquia: true, mercador: i === 1 }))).toBe(reliquias[i])
    expect(c.passo(6, { estado: 0, reliquia: true, mercador: i === 1 })).toBeNull()

    // Primeiro disco
    expect(registrar(c.passo(0.5, { estado: 1, reliquia: true, mercador: i === 1 }))).toBe(r.disco1)
    expect(c.passo(6, { estado: 1, reliquia: true, mercador: i === 1 })).toBeNull()

    // Segundo disco (ainda fora da arena: apresentação só quando o nome do chefe aparece)
    expect(c.passo(0.5, { estado: 2, naArena: false, reliquia: true, mercador: i === 1 })).toBeNull()
    expect(registrar(c.passo(0.5, { estado: 2, naArena: true, reliquia: true, mercador: i === 1 }))).toBe(r.apresentacao)
    expect(c.passo(6, { estado: 2, naArena: true, reliquia: true, mercador: i === 1 })).toBeNull()

    // Queda do guardião e soltura do nó
    const queda = registrar(c.passo(0.5, { estado: 3, noArco: false, reliquia: true, mercador: i === 1 }))
    expect(queda).toBe(r.queda)
    expect(queda.desenho).toBe(r.desenho)

    // Depois da queda: R1–R7 falam a caminho do arco; R8 encerra sem revelar o verso
    const aposQueda = registrar(c.passo(r.queda.segundos, { estado: 3, noArco: false, reliquia: true, mercador: i === 1 }))
    if (i < 7) {
      expect(aposQueda).toBe(r.arco)
      expect(c.passo(r.arco.segundos, { estado: 3, noArco: false, reliquia: true, mercador: i === 1 })).toBeNull()
    } else {
      expect(aposQueda).toBeNull()
    }

    // Nenhuma deixa repetida
    expect(new Set(exibidos).size).toBe(exibidos.length)
  })

  test('avisos, ataques, perigo e H escondem o cartão e retomam sem pular texto', () => {
    const c = new Conversa(3)
    expect(c.passo(1, { estado: 0 })).toBe(falas[3].chegada)

    // Inimigo vivo em aviso ou ataque pausa o cartão sem consumir tempo
    for (const fase of ['aviso', 'ataque']) {
      expect(c.passo(10, { estado: 0, inimigos: [{ vida: 2, fase, chefe: false }] })).toBeNull()
    }
    // Tela oculta (H) e perigo ativo (queimadura / recuo) também pausam
    expect(c.passo(10, { estado: 0, oculto: true })).toBeNull()
    expect(c.passo(10, { estado: 0, queimadura: 1.1 })).toBeNull()
    expect(c.passo(10, { estado: 0, emRecuo: true })).toBeNull()
    expect(c.passo(10, { estado: 0, perigo: true })).toBeNull()

    // Inimigo derrotado em fase 'ataque' não bloqueia a leitura
    expect(c.passo(1.5, { estado: 0, inimigos: [{ vida: 0, fase: 'ataque', chefe: false }] })).toBe(falas[3].chegada)
    // Ainda faltava 0,5 s dos 3 s totais
    expect(c.passo(0.4, { estado: 0 })).toBe(falas[3].chegada)
    expect(c.passo(0.2, { estado: 0 })).toBeNull()
  })

  test('jogador mais rápido que as falas: a mais recente ganha e antigas não ficam em fila', () => {
    const c = new Conversa(0)
    expect(c.passo(0.2, { estado: 0 })).toBe(falas[0].chegada)
    expect(c.passo(0.2, { estado: 0, pertoPrimeiraSentinela: true })).toBe(avisoForte)
    expect(c.passo(0.2, { estado: 1 })).toBe(falas[0].disco1)
    expect(c.passo(0.2, { estado: 2, naArena: true })).toBe(falas[0].apresentacao)
    expect(c.passo(0.2, { estado: 3, noArco: false })).toBe(falas[0].queda)

    // Quando a queda acaba, segue só para o arco — nunca voltam chegada, aviso, disco1 nem apresentação
    expect(c.passo(falas[0].queda.segundos, { estado: 3, noArco: false })).toBe(falas[0].arco)
    expect(c.passo(falas[0].arco.segundos, { estado: 3, noArco: false })).toBeNull()
    expect(c.passo(1, { estado: 3, noArco: false })).toBeNull()

    // As falas interrompidas ficam guardadas para o diário, nunca em fila na tela
    expect(c.guardadas).toContain(falas[0].chegada)
    expect(c.guardadas).toContain(avisoForte)
  })

  test('salto direto entre etapas descarta falas antigas sem enfileirar', () => {
    const c = new Conversa(5, { estado: 0 })
    expect(c.passo(0.2, { estado: 2, naArena: true })).toBe(falas[5].apresentacao)
    expect(c.passo(6, { estado: 2, naArena: true })).toBeNull()
  })

  test('retomada a meio da rota após disco 1 ou disco 2 pula falas anteriores', () => {
    const aposDisco1 = new Conversa(4, { estado: 1, reliquia: true })
    expect(aposDisco1.passo(0.5, { estado: 1, reliquia: true })).toBeNull()
    expect(aposDisco1.passo(0.5, { estado: 2, naArena: true, reliquia: true })).toBe(falas[4].apresentacao)

    // Também funciona sem passar o estado inicial no construtor
    const aposDisco2 = new Conversa(6)
    expect(aposDisco2.passo(0.5, { estado: 2, naArena: false, reliquia: false })).toBeNull()
    expect(aposDisco2.passo(0.5, { estado: 2, naArena: true, reliquia: false })).toBe(falas[6].apresentacao)
    expect(aposDisco2.passo(0.5, { estado: 3, noArco: false, reliquia: false })).toBe(falas[6].queda)
  })

  test('perder e voltar na mesma visita não repete falas e mantém as seguintes', () => {
    const jornada = new Jornada(memoria({ vitorias: 2, tesouros: 0, check: 2 }))
    const jogo = new Confronto(jornada, 2)
    const c = new Conversa(jogo.r.i, jogo)
    const mov = { pos: { ...jogo.r.arena }, voltar() { this.pos = { ...jogo.r.alta } } }

    expect(c.passo(0.5, { estado: jogo.estado, naArena: true, inimigos: jogo.todos })).toBe(falas[2].apresentacao)

    // Perde todas as 6 vidas no Confronto real: volta para alta com vida 6
    for (let k = 0; k < 6; k++) {
      jogo.imunidade = 0
      jogo.dano(mov)
    }
    expect(jogo.vida).toBe(6)
    expect(jogo.estado).toBe(2)

    // Ao terminar a fala e retornar à arena, apresentação não repete
    expect(c.passo(6, { estado: jogo.estado, naArena: false, inimigos: jogo.todos })).toBeNull()
    expect(c.passo(0.5, { estado: jogo.estado, naArena: true, inimigos: jogo.todos })).toBeNull()

    // Ao vencer o chefe depois da volta, queda e arco funcionam normalmente
    jogo.ferir(jogo.boss, { seguro: jogo.r.alta }, jogo.boss.vida)
    expect(jogo.estado).toBe(3)
    expect(c.passo(0.5, { estado: jogo.estado, noArco: false, inimigos: jogo.todos })).toBe(falas[2].queda)
    expect(c.passo(falas[2].queda.segundos, { estado: jogo.estado, noArco: false, inimigos: jogo.todos })).toBe(falas[2].arco)
  })

  test('repetir rota já vencida revive a prova sem repetir relíquia já obtida', () => {
    const jornada = new Jornada(memoria({ vitorias: 3, tesouros: 1 << 0, check: 0 }))
    const jogo = new Confronto(jornada, 0)
    expect(jogo.feita).toBe(true)
    expect(jogo.estado).toBe(0)
    expect(jogo.reliquia).toBe(true)

    const c = new Conversa(jogo.r.i, jogo)
    expect(c.passo(0.5, { estado: jogo.estado, reliquia: jogo.reliquia })).toBe(falas[0].chegada)
    expect(c.passo(4, { estado: jogo.estado, reliquia: jogo.reliquia })).toBeNull()
    // Relíquia já existia no início, então não dispara
    expect(c.passo(0.5, { estado: jogo.estado, reliquia: true })).toBeNull()
  })

  test('R2 funciona sem falar com Mira', () => {
    const c = new Conversa(1, { estado: 0, mercador: false })
    expect(c.passo(0.5, { estado: 0, mercador: false })).toBe(falas[1].chegada)
    expect(c.passo(0.5, { estado: 1, mercador: false })).toBe(falas[1].disco1)
    expect(c.passo(0.5, { estado: 2, naArena: true, mercador: false })).toBe(falas[1].apresentacao)
    expect(c.passo(0.5, { estado: 3, noArco: false, mercador: false })).toBe(falas[1].queda)
    expect(c.passo(falas[1].queda.segundos, { estado: 3, noArco: false, mercador: false })).toBe(falas[1].arco)
    expect(c.vistas.has('mira')).toBe(false)
  })

  test('com o herói já no arco, guarda a última fala em vez de atrasar a saída', () => {
    const c = new Conversa(1, { estado: 2 })
    expect(c.passo(0.5, { estado: 3, noArco: true })).toBe(falas[1].queda)
    expect(c.passo(falas[1].queda.segundos, { estado: 3, noArco: true })).toBeNull()
    expect(c.passo(1, { estado: 3, noArco: true })).toBeNull()
    expect(c.guardadas).toContain(falas[1].arco)

    // Mesmo se entrar no arco durante a fala de queda, não abre a última fala depois
    const c2 = new Conversa(3, { estado: 2 })
    expect(c2.passo(0.5, { estado: 3, noArco: false })).toBe(falas[3].queda)
    expect(c2.passo(0.5, { estado: 3, noArco: true })).toBe(falas[3].queda)
    expect(c2.passo(falas[3].queda.segundos, { estado: 3, noArco: true })).toBeNull()
    expect(c2.guardadas).toContain(falas[3].arco)
  })

  test('valida índice da rota e tolera dt inválido', () => {
    expect(() => new Conversa(-1)).toThrow(RangeError)
    expect(() => new Conversa(8)).toThrow(RangeError)
    expect(() => new Conversa(1.5)).toThrow(RangeError)

    const c = new Conversa(0)
    expect(c.passo(0, { estado: 0 })).toBe(falas[0].chegada)
    expect(c.passo(-5, { estado: 0 })).toBe(falas[0].chegada)
    expect(c.passo(Number.NaN, { estado: 0 })).toBe(falas[0].chegada)
    expect(c.tempo).toBe(0)
  })
})
