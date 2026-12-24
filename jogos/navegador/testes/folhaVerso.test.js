import { readFileSync } from 'node:fs'
import { describe, test, expect } from 'vitest'
import { htmlVerso, htmlFinal, htmlLembrancas } from '../src/mapa/folhaVerso.js'
import { lendas, catalogoDesvios, frasesIdade } from '../src/mapa/desvios.js'
import { reliquias, mira } from '../src/campanha/falas.js'

const css = () => readFileSync(new URL('../src/mapa/folhaVerso.css', import.meta.url), 'utf8')
const fonteJs = () => readFileSync(new URL('../src/mapa/folhaVerso.js', import.meta.url), 'utf8')

const classesDoHtml = html => {
  const lista = []
  for (const m of html.matchAll(/class="([^"]+)"/g)) {
    for (const c of m[1].trim().split(/\s+/)) if (c) lista.push(c)
  }
  return lista
}

describe('folhaVerso • pureza, prefixo fv-, acessibilidade e sigilo pré-R8', () => {
  test('módulo puro sem DOM nem Three.js e CSS só com classes fv- + reduced-motion', () => {
    const codigo = fonteJs().replace(/\/\/.*$/gm, '')
    expect(codigo).not.toMatch(/from\s+['"]three/)
    expect(codigo).not.toMatch(/\b(document|window|localStorage)\b/)

    const estilo = css()
    expect(estilo).toContain('prefers-reduced-motion: reduce')
    const semComentarios = estilo.replace(/\/\*[\s\S]*?\*\//g, '')
    const seletoresClasse = [...semComentarios.matchAll(/\.([a-zA-Z_-][a-zA-Z0-9_-]*)/g)].map(m => m[1])
    expect(seletoresClasse.length).toBeGreaterThan(20)
    for (const nome of seletoresClasse) {
      expect(nome.startsWith('fv-')).toBe(true)
    }

    const amostra = [
      htmlVerso({ r8: true, p6: true, p8: true, passo: 2 }),
      htmlFinal({ r8: true, p8: true, primeiraConclusao: 'farol', gestos: ['aceno', 'pesca'], segundaPata: true }),
      htmlLembrancas({ lendas: ['meias'], tesouros: 1, feitos: ['s1', 's11'], idades: [2], r8: true }),
    ].join('')
    for (const cls of classesDoHtml(amostra)) {
      expect(cls.startsWith('fv-')).toBe(true)
    }
  })

  test('antes de R8 vencida, nada da revelação aparece no HTML, classes ou nomes acessíveis', () => {
    for (const vitorias of [0, 3, 7]) {
      expect(htmlVerso({ vitorias, p6: true, p8: true, passo: 0 })).toBe('')
      expect(htmlVerso({ vitorias, p6: true, p8: true, passo: 2 })).toBe('')
      expect(htmlFinal({ vitorias, p8: true, primeiraConclusao: 'farol', gestos: ['aceno', 'pesca'], segundaPata: true })).toBe('')
    }

    // Em lembranças antes de R8, o recibo de Mira não mostra posR8 e nada vaza a revelação
    const lembPre = htmlLembrancas({
      lendas: lendas.map(l => l.id),
      tesouros: 255,
      feitos: catalogoDesvios.map(d => d.id),
      idades: [1, 2, 3, 4],
      mercador: true,
      vitorias: 7,
    })
    expect(lembPre).not.toContain(mira.posR8.texto)
    expect(lembPre).not.toMatch(/raposa que pescou|Foi ela que pescou|Idade do filhote|verso1|verso2|verso3/i)
  })

  test('ids desconhecidos ou maliciosos no progresso salvo nunca viram HTML', () => {
    const mal = '<img src=x onerror=alert(1)>'
    const script = '<script>alert(2)</script>'

    const hFinal = htmlFinal({
      r8: true,
      p8: true,
      primeiraConclusao: mal,
      gestos: [mal, script, 'voar', 'pesca'],
      segundaPata: true,
    })
    expect(hFinal).not.toContain('<img')
    expect(hFinal).not.toContain('<script')
    expect(hFinal).not.toContain('onerror')
    expect(hFinal).toContain('fv-fundo-liso')
    expect(hFinal).toContain('fv-gesto-pesca')
    expect(hFinal).not.toContain('fv-gesto-aceno')

    const hLemb = htmlLembrancas({
      lendas: [mal, 'lenda-inventada', 'meias'],
      reliquias: [-1, 99, mal, 0],
      feitos: [script, 's99', 's1'],
      idades: [0, 5, mal, 2],
    })
    expect(hLemb).not.toContain('<img')
    expect(hLemb).not.toContain('<script')
    expect(hLemb).not.toContain('lenda-inventada')
    expect(hLemb).not.toContain('s99')
    expect(hLemb.match(/class="fv-item fv-item-lenda"/g)).toHaveLength(1)
    expect(hLemb.match(/class="fv-item fv-item-reliquia"/g)).toHaveLength(1)
    expect(hLemb.match(/data-marca=/g)).toHaveLength(1)
  })
})

describe('htmlVerso • as três imagens da revelação uma de cada vez', () => {
  test('passo 0 mostra só verso1 em destaque, sem anteriores', () => {
    const html = htmlVerso({ r8: true, p6: true, p8: true, passo: 0 })
    expect(html).toContain('Idade do filhote no dia da pesca… três anos.')
    expect(html).toContain('Menino de três anos descalço sentado na porta à deriva')
    expect(html).not.toContain('fv-anteriores')
    expect(html).not.toContain('fv-assinatura')
    expect(html).toContain('<h2 ')
    expect(html).not.toContain('<h1')
  })

  test('passo 1 destaca verso2 com verso1 pequena ao lado', () => {
    const html = htmlVerso({ r8: true, p6: true, p8: true, passo: 1 })
    expect(html).toContain('Então o filhote era eu?')
    expect(html).toContain('fv-anteriores')
    expect((html.match(/class="fv-anterior"/g) ?? [])).toHaveLength(1)
    expect(html).toContain('Menino de três anos descalço')
    expect(html).toContain('Linha contínua da vara até a praia onde a raposa puxa a boia')
  })

  test('passo 2 destaca verso3 com verso1 e verso2 pequenas ao lado e carimbo da pata', () => {
    const html = htmlVerso({ r8: true, p6: true, p8: true, passo: 2 })
    expect(html).toContain('Foi ela que pescou você.')
    expect((html.match(/class="fv-anterior"/g) ?? [])).toHaveLength(2)
    expect(html).toContain('fv-assinatura')
    expect(html).toContain('Vara caída na areia e o menino abraçando a raposa')
  })

  test('passo 4 inclui fala seguinte e rodapé conforme P8', () => {
    const semP8 = htmlVerso({ r8: true, p6: true, p8: false, passo: 4 })
    expect(semP8).toContain('Já dei o terceiro. Falta mandar pelo farol.')
    expect(semP8).toContain('Esc para voltar às ilhas e acender o farol.')

    const comP8 = htmlVerso({ r8: true, p6: true, p8: true, passo: 4 })
    expect(comP8).toContain('Será que meu recado chegou à praia?')
    expect(comP8).toContain('Esc para voltar às ilhas. Encontre sua amiga no Porto.')
  })
})

describe('htmlFinal • fundos, gestos, título inteiro e nota do biscoito', () => {
  test.each([
    ['farol', 'fv-fundo-lente'],
    ['nos', 'fv-fundo-asa'],
    [null, 'fv-fundo-liso'],
  ])('fundo correto para primeiraConclusao=%s (%s)', (primeiraConclusao, classeEsperada) => {
    const html = htmlFinal({ r8: true, p8: true, primeiraConclusao, gestos: ['aceno'], segundaPata: true })
    expect(html).toContain(classeEsperada)
    expect(html).toContain('A raposa que pescou um menino')
    expect(html).toContain('Quatro puxões querem dizer biscoito. Posso pedir dois?')
    expect(html).toContain('Marca de mão de criança e marca de pata de raposa')
    // Elementos decorativos têm aria-hidden="true"
    expect(html).toContain('class="fv-marca-fundo" aria-hidden="true"')
    expect(html).toContain('class="fv-linha-solta" aria-hidden="true"')
  })

  test('mostra a boia quando pescou, o aceno quando acenou, e ambos quando fez os dois', () => {
    const soAceno = htmlFinal({ r8: true, p8: true, gestos: ['aceno'], segundaPata: true })
    expect(soAceno).toContain('fv-gesto-aceno')
    expect(soAceno).not.toContain('fv-gesto-pesca')

    const soPesca = htmlFinal({ r8: true, p8: true, gestos: ['pesca'], segundaPata: true })
    expect(soPesca).toContain('fv-gesto-pesca')
    expect(soPesca).toContain('Boia de cortiça com dois furinhos de dentes')
    expect(soPesca).not.toContain('fv-gesto-aceno')

    const ambos = htmlFinal({ r8: true, p8: true, gestos: ['aceno', 'pesca'], segundaPata: true })
    expect(ambos).toContain('fv-gesto-aceno')
    expect(ambos).toContain('fv-gesto-pesca')
  })

  test('antes da segunda pata não libera o título completo nem a nota do biscoito', () => {
    const antes = htmlFinal({ r8: true, p8: true, gestos: ['aceno'], segundaPata: false })
    expect(antes).toContain('O bilhete molhado')
    expect(antes).not.toContain('A raposa que pescou um menino')
    expect(antes).not.toContain('Quatro puxões querem dizer biscoito')
  })
})

describe('htmlLembrancas • estado vazio, a meio e completo', () => {
  test('o varal só recebe uma meia por pouso diferente, sem antecipar a marca', () => {
    const h = htmlLembrancas({pousos: [3,0,3,-1,8]})
    expect(h).not.toContain('data-marca="s6"')
    expect(h).not.toContain('Três pares')
    expect(h).toContain('Meias no varal')
    expect(h.match(/<path /g)).toHaveLength(3) // fio e duas meias
    const cheio = htmlLembrancas({pousos:[0,1,2,3,4,5], feitos:['s6']})
    expect(cheio).toContain('data-marca="s6"')
    expect(cheio.match(/<path /g)).toHaveLength(7)
  })

  test('estado vazio mostra apenas espaços vazios sem dizer o que falta', () => {
    const html = htmlLembrancas({})
    expect(html).not.toMatch(/\d+\/(8|12)\b/)
    expect(html).not.toContain('data-marca=')
    // 8 lendas + 8 relíquias + 12 desvios + 4 idades = 32 espaços vazios
    expect((html.match(/fv-vazio/g) ?? [])).toHaveLength(32)
    // Nenhum texto de item não descoberto pode vazar
    for (const l of lendas) {
      expect(html).not.toContain(l.titulo)
      expect(html).not.toContain(l.frente)
      expect(html).not.toContain(l.verso)
    }
    for (const r of reliquias) {
      expect(html).not.toContain(r.titulo)
      expect(html).not.toContain(r.texto)
    }
    for (const d of catalogoDesvios) {
      expect(html).not.toContain(d.nome)
    }
    for (const f of Object.values(frasesIdade)) {
      expect(html).not.toContain(f.texto)
    }
  })

  test('estado a meio mostra só o encontrado e mantém o restante vazio', () => {
    const html = htmlLembrancas({
      lendas: ['meias', 'moinho'],
      tesouros: (1 << 0) | (1 << 2),
      feitos: ['s1', 's7'],
      idades: [2],
    })
    expect(html.match(/data-marca="s\d+"/g)).toEqual(['data-marca="s1"','data-marca="s7"'])
    expect(html.match(/class="fv-item fv-item-lenda"/g)).toHaveLength(2)
    expect(html.match(/class="fv-item fv-item-reliquia"/g)).toHaveLength(2)

    expect(html).toContain(lendas[0].titulo)
    expect(html).toContain(lendas[0].frente)
    expect(html).toContain(lendas[0].verso)
    expect(html).not.toContain(lendas[2].titulo)

    expect(html).toContain(reliquias[0].titulo)
    expect(html).toContain(reliquias[2].texto)
    expect(html).not.toContain(reliquias[1].titulo)

    expect(html).toContain('Pesca de precisão')
    expect(html).toContain('Corrida de quatro patas')
    expect(html).not.toContain('Contagem pelo alto')

    expect(html).toContain(frasesIdade[2].texto)
    expect(html).not.toContain(frasesIdade[4].texto)
  })

  test('estado completo após R8 mostra todas as lendas, relíquias, desvios, idades e recibo de Mira', () => {
    const html = htmlLembrancas({
      lendas: lendas.map(l => l.id),
      tesouros: 255,
      feitos: catalogoDesvios.map(d => d.id),
      idades: [1, 2, 3, 4],
      mercador: true,
      r8: true,
    })
    expect((html.match(/fv-vazio/g) ?? [])).toHaveLength(0)
    for (const l of lendas) {
      expect(html).toContain(l.frente)
      expect(html).toContain(l.verso)
    }
    for (const r of reliquias) {
      expect(html).toContain(r.titulo)
      expect(html).toContain(r.texto)
    }
    for (const f of Object.values(frasesIdade)) {
      expect(html).toContain(f.texto)
    }
    expect(html).toContain(mira.recibo[0].texto)
    expect(html).toContain(mira.posR8.texto)
  })
})
