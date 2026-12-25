import { describe, expect, it } from 'vitest'
import { CABE, COMIDA, Efeitos, ITENS, Mochila, RECEITAS, SAVE_MOCHILA, certos, receitasDe, sortear } from '../src/casa/regras.js'
import { criarSonsCasa } from '../src/casa/sons.js'
import { InventarioArmas } from '../src/armas/inventario.js'

const loja = (d = {}) => ({ d, getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v } })
const nova = (storage = loja(), ilha) => new Mochila({ armas: new InventarioArmas({ storage }), storage, ilha })
const encher = (m, l) => l.forEach((t) => m.apanhar(t))
const ilhas = [
  ['forte', 'alga', 'bolhas'], ['valdora', 'queijo', 'estrelas'], ['floresta', 'cogumelo', 'pequeno'],
  ['forja', 'pimenta', 'brasas'], ['geada', 'amora', 'neve'], ['celeste', 'nuvem', 'pluma'], ['ecos', 'tamara', 'gigante'],
]

describe('mochila e baú', () => {
  it('migra o Porto mesmo abrindo outra casa primeiro e separa as noites e visitas', () => {
    const s = loja({ [SAVE_MOCHILA]: JSON.stringify({
      casa: { ilha: 'porto', visitas: 9, noite: true }, receitas: ['salada'], mochila: { coco: 2 }, bau: { maca: 1 },
    }) })
    const ecos = nova(s, 'ecos')
    expect([ecos.visitas, ecos.noite]).toEqual([0, false])
    encher(ecos, ['tamara', 'madeira'])
    expect(ecos.cozinhar(['tamara', 'coco']).ok).toBe(true)
    ecos.dormir(); ecos.dormir()
    const porto = nova(s)
    expect([porto.visitas, porto.noite]).toEqual([9, true])
    expect([porto.tem('coco'), porto.noBau('maca')]).toEqual([1, 1])
    expect(porto.receitas).toEqual(['salada', 'doce'])
    porto.dormir()
    const volta = nova(s, 'ecos')
    expect([volta.visitas, volta.noite]).toEqual([2, false])
    expect(nova(s).visitas).toBe(10)
  })
  it('ignora dados estragados de uma ilha sem perder as outras', () => {
    const s = loja({ [SAVE_MOCHILA]: JSON.stringify({ casas: {
      forte: { visitas: '5', noite: 1 }, forja: null, geada: { visitas: 7, noite: true },
    } }) })
    const m = nova(s, 'forte')
    expect([m.visitas, m.noite, nova(s, 'forja').visitas]).toEqual([0, false, 0])
    m.dormir()
    expect(nova(s, 'geada')).toMatchObject({ visitas: 7, noite: true })
  })
  it('guarda, fecha a página e volta com tudo', () => {
    const s = loja(), m = nova(s); encher(m, ['maca', 'maca', 'coco']); m.guardar('maca'); m.dormir()
    const n = nova(s); expect([n.tem('maca'), n.noBau('maca'), n.tem('coco'), n.noite, n.visitas]).toEqual([1, 1, 1, true, 1])
  })
  it('peixes e conchas usam a contagem das armas e não vão para o baú', () => {
    const m = nova(); encher(m, ['peixe', 'concha', 'concha'])
    expect(m.armas.recursos).toMatchObject({ peixes: 1, conchas: 2 }); expect(m.guardar('peixe')).toBe(0); expect(m.guardarTudo()).toBe(0); expect(m.tem('peixe')).toBe(1); expect(m.cheia).toBe(0)
  })
  it('nada some quando a mochila enche', () => {
    const m = nova(); for (let i = 0; i < CABE; i++) expect(m.apanhar('maca')).toBe(true)
    expect(m.apanhar('coco')).toBe(false); expect(m.apanhar('peixe')).toBe(true)
    expect(m.guardarTudo()).toBe(CABE); for (let i = 0; i < 5; i++) m.apanhar('coco')
    expect(m.tirar('maca', 99)).toBe(CABE - 5); expect(m.noBau('maca')).toBe(5)
  })
  it.each(['{', 'null', '[]', '"x"', '{"mochila":{"maca":-3,"coco":"9","__proto__":1,"peixe":50},"bau":7,"receitas":"bolo","casa":null}'])('aguenta gravação estragada: %s', (t) => {
    const m = nova(loja({ [SAVE_MOCHILA]: t })); expect([m.cheia, m.receitas.length, m.visitas]).toEqual([0, 0, 0]); expect(m.apanhar('maca')).toBe(true)
  })
  it('gravação com itens a mais passa o resto para o baú', () => {
    const m = nova(loja({ [SAVE_MOCHILA]: JSON.stringify({ mochila: { maca: 20, coco: 20 } }) })); expect(m.cheia).toBe(CABE); expect(m.cheia + m.noBau('maca') + m.noBau('coco')).toBe(40)
  })
  it('funciona com a gravação bloqueada', () => {
    const s = { getItem() { throw new Error('x') }, setItem() { throw new Error('x') } }, m = nova(s); expect(m.apanhar('coco')).toBe(true); expect(m.salvar()).toBe(false)
  })
})

describe('cozinha', () => {
  it.each(RECEITAS.map((r) => [r.id, r]))('%s sai em qualquer ordem e gasta o que usou', (_, r) => {
    const m = nova(); encher(m, [...r.com, 'madeira']); const x = m.cozinhar([...r.com].reverse())
    expect(x).toMatchObject({ ok: true, nova: true }); expect(x.receita.id).toBe(r.id); for (const t of [...r.com, 'madeira']) expect(m.tem(t)).toBe(0); expect(m.receitas).toEqual([r.id])
  })
  it('mistura errada devolve tudo e diz quantos estavam certos', () => {
    const m = nova(); encher(m, ['maca', 'carne', 'coco', 'madeira'])
    expect(m.cozinhar(['maca', 'carne', 'coco'])).toEqual({ ok: false, motivo: 'mistura', certos: 2 }); expect([m.tem('maca'), m.tem('carne'), m.tem('coco'), m.tem('madeira')]).toEqual([1, 1, 1, 1])
  })
  it('não cozinha o que não tem, sem lenha ou com lixo', () => {
    const m = nova(); encher(m, ['peixe', 'tempero']); expect(m.cozinhar(['peixe', 'tempero']).motivo).toBe('lenha'); encher(m, ['madeira'])
    expect(m.cozinhar(['peixe', 'peixe']).motivo).toBe('falta'); for (const l of [null, [], ['peixe'], ['peixe', 'madeira'], ['a', 'b']]) expect(m.cozinhar(l).ok).toBe(false)
    expect(m.cozinhar(['peixe', 'tempero']).ok).toBe(true); expect(m.armas.recursos.peixes).toBe(0)
  })
  it('receitas diferentes, pistas que não entregam a resposta', () => {
    expect(new Set(RECEITAS.map((r) => [...r.com].sort().join())).size).toBe(RECEITAS.length)
    expect(new Set(receitasDe('porto').map((r) => r.efeito)).size).toBe(6)
    expect(RECEITAS).toHaveLength(14)
    expect(RECEITAS.every((r) => r.pista.length && r.diz && r.dura >= 60 && r.dura <= 90)).toBe(true)
    for (const r of RECEITAS) { expect(r.pista.every((t) => r.com.includes(t))).toBe(true); expect(r.pista.length).toBeLessThan(r.com.length); expect(r.com.every((t) => COMIDA.includes(t))).toBe(true); expect(certos(r.com)).toBe(r.com.length) }
  })
  it('a torta das ilhas usa o baú compartilhado e não entra nos pedidos', () => {
    const s = loja()
    for (const [ilha, t] of [['valdora', 'queijo'], ['geada', 'amora'], ['ecos', 'tamara']]) {
      const m = nova(s, ilha); m.apanhar(t); m.guardar(t)
    }
    const m = nova(s)
    const ingredientes = ['amora', 'tamara', 'queijo']
    ingredientes.forEach((t) => m.tirar(t)); m.apanhar('madeira')
    const { receita } = m.cozinhar(ingredientes)
    expect(receita).toMatchObject({ ilha: 'viagem', nome: 'Torta das ilhas', efeito: 'cores' })
    for (const id of ['porto', ...ilhas.map(([id]) => id)]) expect(receitasDe(id)).not.toContain(receita)
  })
  it('efeito acaba sozinho e repetir renova', () => {
    const e = new Efeitos(); e.comer(RECEITAS[0]); e.passo(50); e.comer(RECEITAS[0]); e.passo(50); expect(e.tem('vento')).toBe(true); e.passo(11); expect(e.tem('vento')).toBe(false)
  })
})

describe('itens da ilhota', () => {
  const lugares = Array.from({ length: 20 }, (_, i) => ({ x: i, z: 0 }))
  it('mantém o sorteio original do Porto e os seis pratos em 300 visitas', () => {
    const primeira = sortear(lugares, 0)
    expect(primeira.map((p) => p.i)).toEqual([9, 10, 0, 13, 11, 7, 4, 8, 12, 5, 15, 3, 6, 18, 16, 2, 14, 1, 17, 19])
    expect(primeira.map((p) => p.tipo)).toEqual('madeira madeira madeira tempero tempero coco coco maca banana melancia abacaxi carne concha concha concha abacaxi madeira banana madeira tempero'.split(' '))
    const porto = receitasDe('porto')
    expect(porto.map((r) => r.id)).toEqual(['espetinho', 'salada', 'moqueca', 'assado', 'suco', 'bolo'])
    for (let v = 0; v < 300; v++) {
      const l = sortear(lugares, v).map((i) => i.tipo)
      for (const r of porto) for (const t of r.com) if (t !== 'peixe') expect(l).toContain(t)
      expect(l.filter((t) => t === 'madeira').length).toBeGreaterThanOrEqual(3)
      expect(l.every((t) => ITENS[t].ilha === 'porto')).toBe(true)
    }
  })
  it.each(ilhas)('%s oferece três unidades de %s e o prato em 300 visitas', (ilha, t, efeito) => {
    const pratos = receitasDe(ilha)
    expect(pratos).toHaveLength(1)
    expect(pratos[0].efeito).toBe(efeito)
    expect(ITENS[t].ilha).toBe(ilha)
    for (let v = 0; v < 300; v++) {
      const itens = sortear(lugares, v, ilha).map((p) => p.tipo)
      expect(itens.filter((i) => i === t)).toHaveLength(3)
      expect(itens.every((i) => i === t || ITENS[i].ilha === 'porto')).toBe(true)
      const m = nova(null, ilha)
      encher(m, itens)
      expect(m.cozinhar(pratos[0].com).receita).toBe(pratos[0])
    }
  })
  it('ilha desconhecida usa as regras do Porto', () => {
    for (const id of ['desconhecida', '__proto__', null]) {
      expect(nova(null, id).ilha).toBe('porto')
      expect(receitasDe(id)).toEqual(receitasDe('porto'))
      expect(sortear(lugares, 17, id)).toEqual(sortear(lugares, 17))
    }
  })
  it('mesma visita, mesmos lugares; visita nova muda', () => { const a = JSON.stringify(sortear(lugares, 4)); expect(JSON.stringify(sortear(lugares, 4))).toBe(a); expect(JSON.stringify(sortear(lugares, 5))).not.toBe(a) })
})

it('cada ilha tem um fundo distinto, mais baixo dentro de casa, e passos conforme o piso', () => {
  const fundos = new Set(), passos = []
  let volumes, dentro = false, piso
  const mix = { tocar: (nome) => passos.push(nome), ajustar: (v) => { volumes = v } }
  const j = { ouvir() {}, mochila: {}, mov: { pos: { x: 2, y: 1, z: 0 }, noChao: true, velocidade: 4 } }
  for (const id of ['porto', ...ilhas.map(([id]) => id)]) {
    const sons = criarSonsCasa(mix, id)
    dentro = false
    j.casa = { dentro: () => dentro, piso: () => piso }
    j.mov.pos.y = 1
    sons.atualizar(j, 0)
    if (id === 'porto') expect(volumes).toEqual({ porto: .42, noite: 0, brasa: 0 })
    fundos.add(JSON.stringify(volumes))
    const fora = volumes
    dentro = true; j.mov.pos.y = 3
    sons.atualizar(j, .2)
    for (const nome in fora) if (fora[nome]) expect(volumes[nome]).toBeLessThan(fora[nome])
    if (id !== 'porto') {
      for (piso of ['madeira', 'areia', 'pedra', 'neve', 'folhas', 'terra']) {
        for (let i = 0; i < 6; i++) sons.atualizar(j, .05)
        expect(passos.at(-1)).toBe(piso === 'neve' ? 'nevePasso' : piso)
      }
    }
    sons.desligar()
  }
  expect(fundos.size).toBe(8)
})
