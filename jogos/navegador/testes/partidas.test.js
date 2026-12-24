import { readFileSync } from 'node:fs'
import { describe, test, expect } from 'vitest'
import {
  CHAVE_COPIA,
  CHAVES_JOGO,
  PARTIDAS,
  estadoPartidas,
  guardarCopia,
  comecarPartida,
  reporCopia,
} from '../src/sistemas/partidas.js'
import { Fase } from '../src/campanha/fase.js'
import { Confronto, Jornada } from '../src/campanha/confronto.js'
import { Folha } from '../src/mapa/historia.js'
import { Desvios } from '../src/mapa/desvios.js'
import { Evolucao } from '../src/heroi/evolucao.js'
import { InventarioArmas } from '../src/armas/inventario.js'

function criarStorage(inicial = {}) {
  const mapa = new Map(Object.entries(inicial))
  return {
    mapa,
    getItem(k) { return mapa.has(k) ? mapa.get(k) : null },
    setItem(k, v) { mapa.set(k, String(v)) },
    removeItem(k) { mapa.delete(k) },
    instantaneo() { return Object.fromEntries([...mapa.entries()].sort()) },
  }
}

function semearFamilia(store) {
  const fase = new Fase(store)
  fase.marcar('cristal1')
  fase.marcar('cristal0')
  fase.marcar('prova0')

  const jornada = new Jornada(store)
  jornada.vitorias = 2
  jornada.tesouros = 0b11
  jornada.check = 1
  jornada.salvar()

  const folha = new Folha(fase, jornada.vitorias, store)
  folha.abertura = true
  folha.ler('boia')
  folha.desvios.feitos.add('s1')
  folha.desvios.lendas.add('meias')
  folha.salvar()

  const evo = new Evolucao({ guardar: store })
  evo.ganhar(350) // 450 XP -> idade 3

  const inv = new InventarioArmas({ storage: store })
  inv.adicionarRecursos({ peixes: 12, conchas: 5, pecasChefe: 2 })
  inv.melhorar('cana')
  inv.selecionarTipo('tridente')
  inv.selecionarIsca('isca_peixinho')

  // Roupa e cores da família (algumas idades existem, outras ficam ausentes de propósito)
  store.setItem('heroi-roupa-v1-idade2', 'explorador')
  store.setItem('heroi-cores-v3-idade2', JSON.stringify({ casaco: '#1f5fae' }))
  // Chave fora do jogo: nunca pode ser tocada
  store.setItem('preferencia-alheia', 'manter-intacta')
}

describe('partidas.js • pureza, página de apoio e sem spoilers', () => {
  test('módulo puro sem DOM nem Three.js', () => {
    const fonte = readFileSync(new URL('../src/sistemas/partidas.js', import.meta.url), 'utf8')
    const codigo = fonte.replace(/\/\/.*$/gm, '')
    expect(codigo).not.toMatch(/from\s+['"]three/)
    expect(codigo).not.toMatch(/\b(document|window)\b/)
  })

  test('revisao.html avisa sobre outras abas e não revela o segredo da história', () => {
    const html = readFileSync(new URL('../revisao.html', import.meta.url), 'utf8')
    expect(html).toContain('/mundo.html')
    expect(html).toContain('Voltar à nossa partida')
    expect(html.toLowerCase()).toMatch(/feche antes outras abas/)
    expect(html.toLowerCase()).not.toContain('raposa que pescou um menino')
    expect(html.toLowerCase()).not.toContain('porta de madeira')
    expect(html.toLowerCase()).not.toContain('três anos')
  })
})

describe('partidas.js • as três partidas aceitas pelas classes reais', () => {
  test('Do começo deixa tudo vazio e aceito por Fase, Jornada, Folha, Desvios, Evolucao e InventarioArmas', () => {
    const store = criarStorage()
    semearFamilia(store)

    const res = comecarPartida(store, 'comeco')
    expect(res).toEqual({ ok: true, partida: 'comeco', nome: 'Do começo', manteveCopia: false })

    for (const k of CHAVES_JOGO) expect(store.getItem(k)).toBeNull()

    const fase = new Fase(store)
    const jornada = new Jornada(store)
    const folha = new Folha(fase, jornada.vitorias, store)
    const evo = new Evolucao({ guardar: store })
    const inv = new InventarioArmas({ storage: store })

    expect(fase.selos).toBe(0)
    expect(fase.completa).toBe(false)
    expect(jornada.vitorias).toBe(0)
    expect(jornada.tesouros).toBe(0)
    expect(jornada.check).toBe(0)
    expect(folha.abertura).toBe(false)
    expect(folha.final.versoVisto).toBe(false)
    expect(folha.final.segundaPata).toBe(false)
    expect(folha.final.titulo).toBe('O bilhete molhado')
    expect(folha.desvios.feitos.size).toBe(0)
    expect(evo.xp).toBe(100)
    expect(evo.idade).toBe(2)
    expect(inv.espacos).toEqual(['cana', 'arpao', 'lanca'])
    expect(inv.nivelDe('cana')).toBe(1)
    expect(inv.iscaAtual).toBe('isca_minhoca')
  })

  test('As rotas abre a história pronta para a primeira rota, sem revelação', () => {
    const store = criarStorage()
    const res = comecarPartida(store, 'rotas')
    expect(res.ok).toBe(true)

    const fase = new Fase(store)
    const jornada = new Jornada(store)
    const folha = new Folha(fase, jornada.vitorias, store)
    const evo = new Evolucao({ guardar: store })
    const inv = new InventarioArmas({ storage: store })

    expect(fase.selos).toBe(0)
    expect(jornada.vitorias).toBe(0)
    expect(jornada.ultima).toBe(0)
    expect(() => new Confronto(jornada, 0)).not.toThrow()
    expect(folha.abertura).toBe(true)
    expect(folha.primeiro).toBeNull()
    expect(folha.final.versoVisto).toBe(false)
    expect(folha.final.segundaPata).toBe(false)
    expect(folha.final.titulo).toBe('O bilhete molhado')
    expect(folha.desvios.feitos.size).toBe(0)
    expect(evo.idade).toBe(2)
    expect(inv.nivelDe('cana')).toBe(1)
  })

  test('Perto do fim acende o farol, vence 7 guardiões e deixa só Ínfera sem revelação vista', () => {
    const store = criarStorage()
    const res = comecarPartida(store, 'fim')
    expect(res.ok).toBe(true)

    const fase = new Fase(store)
    const jornada = new Jornada(store)
    const folha = new Folha(fase, jornada.vitorias, store)
    const desvios = new Desvios(JSON.parse(store.getItem('ambar-bilhete-v1')).desvios)
    const evo = new Evolucao({ guardar: store })
    const inv = new InventarioArmas({ storage: store })

    expect(fase.selos).toBe(8)
    expect(fase.pronta).toBe(true)
    expect(fase.completa).toBe(true)
    expect(fase.objetivo({ pos: { x: 0, y: 1, z: 0 }, nadando: false, galeria: null }, jornada.vitorias)[2]).toBe('rotas')

    expect(jornada.vitorias).toBe(7)
    expect(jornada.completa).toBe(false)
    expect(jornada.ultima).toBe(7)
    const confronto = new Confronto(jornada, 7)
    expect(confronto.r.i).toBe(7)
    expect(confronto.estado).toBe(0)

    expect(folha.abertura).toBe(true)
    expect(folha.primeiro).toBe('luz')
    expect(folha.completa).toBe(false)
    expect(folha.final.primeiraConclusao).toBe('farol')
    expect(folha.final.versoVisto).toBe(false)
    expect(folha.final.segundaPata).toBe(false)
    expect(folha.final.concluido).toBe(false)
    expect(folha.final.titulo).toBe('O bilhete molhado')
    expect(desvios.feitos.size).toBe(0)
    expect(evo.idade).toBe(2)
    expect(inv.nivelDe('cana')).toBe(1)
  })
})

describe('partidas.js • cópia, reposição exata, trocas sem repor e clique duplo', () => {
  test('cópia e reposição devolvem tudo byte a byte, inclusive chaves ausentes e chaves fora do jogo', () => {
    const store = criarStorage()
    semearFamilia(store)
    const antes = store.instantaneo()

    expect(estadoPartidas(store).emTeste).toBe(false)
    expect(comecarPartida(store, 'comeco').ok).toBe(true)

    // Simula a criança jogando na sessão de teste e gravando novas chaves que antes não existiam
    new Fase(store).marcar('cristal2')
    new Evolucao({ guardar: store }).escolher(4)
    new InventarioArmas({ storage: store }).selecionarIsca('isca_articulada')
    store.setItem('heroi-roupa-v1-idade1', 'original')
    store.setItem('heroi-cores-v3-idade4', JSON.stringify({ pele: '#f7cfae' }))
    expect(store.getItem('preferencia-alheia')).toBe('manter-intacta')

    const rep = reporCopia(store)
    expect(rep).toEqual({ ok: true })
    expect(store.getItem(CHAVE_COPIA)).toBeNull()
    expect(store.instantaneo()).toEqual(antes)
    // Chaves que não existiam antes voltaram a ser null (ausentes)
    expect(store.getItem('heroi-roupa-v1-idade1')).toBeNull()
    expect(store.getItem('heroi-cores-v3-idade4')).toBeNull()

    // Classes reais leem de volta exatamente o progresso da família
    const fase = new Fase(store)
    const jornada = new Jornada(store)
    const folha = new Folha(fase, jornada.vitorias, store)
    const evo = new Evolucao({ guardar: store })
    const inv = new InventarioArmas({ storage: store })
    expect(fase.tem('cristal1')).toBe(true)
    expect(fase.tem('cristal2')).toBe(false)
    expect(fase.tem('prova0')).toBe(true)
    expect(jornada.vitorias).toBe(2)
    expect(jornada.tesouros).toBe(0b11)
    expect(jornada.check).toBe(1)
    expect(folha.desvios.tem('s1')).toBe(true)
    expect(folha.desvios.temLenda('meias')).toBe(true)
    expect(evo.xp).toBe(450)
    expect(inv.nivelDe('cana')).toBe(2)
    expect(inv.tipoAtual).toBe('tridente')
    expect(inv.iscaAtual).toBe('isca_peixinho')
  })

  test('trocar de sessão (1 -> 2 -> 3) sem repor mantém sempre a primeira cópia da família', () => {
    const store = criarStorage()
    semearFamilia(store)
    const antes = store.instantaneo()

    expect(comecarPartida(store, 'comeco')).toMatchObject({ ok: true, manteveCopia: false })
    expect(estadoPartidas(store)).toMatchObject({ emTeste: true, partidaAtiva: 'comeco', nomeAtiva: 'Do começo' })
    new Fase(store).marcar('farol') // suja a sessão 1

    expect(comecarPartida(store, 'rotas')).toMatchObject({ ok: true, manteveCopia: true })
    expect(estadoPartidas(store)).toMatchObject({ emTeste: true, partidaAtiva: 'rotas', nomeAtiva: 'As rotas' })
    const j2 = new Jornada(store)
    j2.vitorias = 4
    j2.salvar()

    expect(comecarPartida(store, 'fim')).toMatchObject({ ok: true, manteveCopia: true })
    expect(estadoPartidas(store)).toMatchObject({ emTeste: true, partidaAtiva: 'fim', nomeAtiva: 'Perto do fim' })
    expect(new Jornada(store).vitorias).toBe(7)

    expect(reporCopia(store)).toEqual({ ok: true })
    expect(store.instantaneo()).toEqual(antes)
    expect(estadoPartidas(store)).toMatchObject({ emTeste: false, partidaAtiva: null, temCopia: false })
  })

  test('carregar duas vezes no mesmo botão reinicia a sessão de teste sem sobrescrever a cópia da família', () => {
    const store = criarStorage()
    semearFamilia(store)
    const antes = store.instantaneo()

    expect(comecarPartida(store, 'rotas')).toMatchObject({ ok: true, manteveCopia: false })
    // Progride na sessão 2
    const j = new Jornada(store)
    j.vitorias = 3
    j.salvar()
    expect(new Jornada(store).vitorias).toBe(3)

    // Carrega no mesmo botão outra vez
    expect(comecarPartida(store, 'rotas')).toMatchObject({ ok: true, manteveCopia: true })
    expect(new Jornada(store).vitorias).toBe(0)

    // Ao repor, volta à partida da família original (vitorias = 2), não à de teste
    expect(reporCopia(store)).toEqual({ ok: true })
    expect(store.instantaneo()).toEqual(antes)
    expect(new Jornada(store).vitorias).toBe(2)
  })

  test('guardarCopia explícita não sobrescreve cópia já existente e reporCopia sem cópia avisa', () => {
    const store = criarStorage()
    semearFamilia(store)
    expect(reporCopia(store)).toEqual({ ok: false, erro: 'sem_copia' })

    expect(guardarCopia(store)).toEqual({ ok: true, jaExistia: false })
    store.setItem('heroi-xp-v1', '999')
    expect(guardarCopia(store)).toEqual({ ok: true, jaExistia: true })

    expect(reporCopia(store)).toEqual({ ok: true })
    expect(new Evolucao({ guardar: store }).xp).toBe(450)
  })
})

describe('partidas.js • armazenamento cheio/bloqueado e cópia estragada', () => {
  test('armazenamento ausente ou bloqueado não quebra e não altera nada', () => {
    expect(estadoPartidas(null).disponivel).toBe(false)
    expect(comecarPartida(null, 'comeco')).toEqual({ ok: false, erro: 'armazenamento' })
    expect(reporCopia(null)).toEqual({ ok: false, erro: 'armazenamento' })

    const bloqueado = {
      getItem() { throw new Error('SecurityError') },
      setItem() { throw new Error('SecurityError') },
      removeItem() { throw new Error('SecurityError') },
    }
    expect(estadoPartidas(bloqueado).disponivel).toBe(false)
    expect(comecarPartida(bloqueado, 'fim')).toEqual({ ok: false, erro: 'armazenamento' })
    expect(reporCopia(bloqueado)).toEqual({ ok: false, erro: 'armazenamento' })
  })

  test('armazenamento cheio ao gravar a cópia não altera nenhuma chave do jogo', () => {
    const base = criarStorage()
    semearFamilia(base)
    const antes = base.instantaneo()

    const cheio = {
      getItem: k => base.getItem(k),
      setItem(k, v) {
        if (k === CHAVE_COPIA) throw new Error('QuotaExceededError')
        base.setItem(k, v)
      },
      removeItem: k => base.removeItem(k),
    }

    expect(comecarPartida(cheio, 'comeco')).toEqual({ ok: false, erro: 'armazenamento' })
    expect(base.instantaneo()).toEqual(antes)
    expect(base.getItem(CHAVE_COPIA)).toBeNull()
  })

  test('armazenamento cheio a meio da aplicação da partida desfaz e preserva a família', () => {
    const base = criarStorage()
    semearFamilia(base)
    const antes = base.instantaneo()

    let falhou = false
    const falhaMeio = {
      getItem: k => base.getItem(k),
      setItem(k, v) {
        if (k === 'ambar-bilhete-v1' && !falhou) {
          falhou = true
          throw new Error('QuotaExceededError')
        }
        base.setItem(k, v)
      },
      removeItem: k => base.removeItem(k),
    }

    expect(comecarPartida(falhaMeio, 'fim')).toEqual({ ok: false, erro: 'armazenamento' })
    expect(base.instantaneo()).toEqual(antes)
    expect(base.getItem(CHAVE_COPIA)).toBeNull()
  })

  test('armazenamento cheio ao repor mantém a cópia intacta para tentar novamente', () => {
    const base = criarStorage()
    semearFamilia(base)
    const antes = base.instantaneo()
    expect(comecarPartida(base, 'comeco').ok).toBe(true)

    const travaRepor = {
      getItem: k => base.getItem(k),
      setItem(k, v) {
        if (k === 'heroi-xp-v1') throw new Error('QuotaExceededError')
        base.setItem(k, v)
      },
      removeItem: k => base.removeItem(k),
    }

    expect(reporCopia(travaRepor)).toEqual({ ok: false, erro: 'armazenamento' })
    // A cópia continua salva; quando o armazenamento volta, repor funciona por completo
    expect(base.getItem(CHAVE_COPIA)).not.toBeNull()
    expect(reporCopia(base)).toEqual({ ok: true })
    expect(base.instantaneo()).toEqual(antes)
  })

  test.each([
    ['JSON quebrado', '{nao-e-json'],
    ['versão desconhecida', JSON.stringify({ versao: 99, partida: 'comeco', chaves: {} })],
    ['partida inválida', JSON.stringify({ versao: 1, partida: 'inventada', chaves: Object.fromEntries(CHAVES_JOGO.map(k => [k, null])) })],
    ['chaves incompletas', JSON.stringify({ versao: 1, partida: 'comeco', chaves: { 'ambar-fase-1-v1': null } })],
    ['valor inválido na chave', JSON.stringify({ versao: 1, partida: 'comeco', chaves: { ...Object.fromEntries(CHAVES_JOGO.map(k => [k, null])), 'heroi-xp-v1': 123 } })],
  ])('cópia estragada (%s) bloqueia troca e reposição sem apagar nada', (_, lixo) => {
    const store = criarStorage()
    semearFamilia(store)
    store.setItem(CHAVE_COPIA, lixo)
    const antes = store.instantaneo()

    expect(estadoPartidas(store)).toMatchObject({
      disponivel: true,
      copiaEstragada: true,
      emTeste: false,
      temCopia: false,
    })
    expect(comecarPartida(store, 'comeco')).toEqual({ ok: false, erro: 'copia_estragada' })
    expect(guardarCopia(store)).toEqual({ ok: false, erro: 'copia_estragada' })
    expect(reporCopia(store)).toEqual({ ok: false, erro: 'copia_estragada' })
    expect(store.instantaneo()).toEqual(antes)
  })

  test('partida desconhecida falha sem mexer no armazenamento', () => {
    const store = criarStorage()
    semearFamilia(store)
    const antes = store.instantaneo()
    expect(comecarPartida(store, 'nao-existe')).toEqual({ ok: false, erro: 'partida_desconhecida' })
    expect(store.instantaneo()).toEqual(antes)
    expect(PARTIDAS.map(p => p.id)).toEqual(['comeco', 'rotas', 'fim'])
  })
})
