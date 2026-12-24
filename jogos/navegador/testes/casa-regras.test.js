import { describe, expect, it } from 'vitest'
import { CABE, COMIDA, Efeitos, Mochila, RECEITAS, SAVE_MOCHILA, certos, sortear } from '../src/casa/regras.js'
import { InventarioArmas } from '../src/armas/inventario.js'

const loja = (d = {}) => ({ d, getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v } })
const nova = (storage = loja()) => new Mochila({ armas: new InventarioArmas({ storage }), storage })
const encher = (m, l) => l.forEach((t) => m.apanhar(t))

describe('mochila e baú', () => {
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
    expect(new Set(RECEITAS.map((r) => [...r.com].sort().join())).size).toBe(RECEITAS.length); expect(new Set(RECEITAS.map((r) => r.efeito)).size).toBe(6)
    for (const r of RECEITAS) { expect(r.pista.every((t) => r.com.includes(t))).toBe(true); expect(r.pista.length).toBeLessThan(r.com.length); expect(r.com.every((t) => COMIDA.includes(t))).toBe(true); expect(certos(r.com)).toBe(r.com.length) }
  })
  it('efeito acaba sozinho e repetir renova', () => {
    const e = new Efeitos(); e.comer(RECEITAS[0]); e.passo(50); e.comer(RECEITAS[0]); e.passo(50); expect(e.tem('vento')).toBe(true); e.passo(11); expect(e.tem('vento')).toBe(false)
  })
})

describe('itens da ilhota', () => {
  const lugares = Array.from({ length: 20 }, (_, i) => ({ x: i, z: 0 }))
  it('em 300 visitas há sempre com que fazer todos os pratos', () => {
    for (let v = 0; v < 300; v++) { const l = sortear(lugares, v).map((i) => i.tipo); for (const r of RECEITAS) for (const t of r.com) if (t !== 'peixe') expect(l).toContain(t); expect(l.filter((t) => t === 'madeira').length).toBeGreaterThanOrEqual(3) }
  })
  it('mesma visita, mesmos lugares; visita nova muda', () => { const a = JSON.stringify(sortear(lugares, 4)); expect(JSON.stringify(sortear(lugares, 4))).toBe(a); expect(JSON.stringify(sortear(lugares, 5))).not.toBe(a) })
})
