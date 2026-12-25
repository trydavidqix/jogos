import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import { LUGARES, PASSEIOS, TRAVESSIA, porPagina } from '../src/jogo/lugares.js'
import { lerJogo, visitar, concluir, seguinte, proximo, continuar, copiar, repor, CHAVE_JOGO } from '../src/jogo/registo.js'

const loja = (d = {}) => { const m = new Map(Object.entries(d)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m } }

describe('lugares', () => {
  it('todas as páginas existem e não se repetem', () => {
    const p = [...LUGARES, ...PASSEIOS].map((l) => l.pagina)
    expect(new Set(p).size).toBe(p.length)
    for (const x of p) expect(existsSync(new URL('../' + x, import.meta.url)), x).toBe(true)
  })
  it('reconhece a fase pela página', () => {
    expect(porPagina('/jogos/fase1.html').id).toBe('porto'); expect(porPagina('/fase12.html').id).toBe('abismo'); expect(porPagina('/mar.html')).toBe(null)
  })
})
describe('registo', () => {
  it('visita, conclui e continua pela ordem', () => {
    const s = loja(); expect(continuar(lerJogo(s)).id).toBe('porto')
    visitar('nacar', s); expect(continuar(lerJogo(s)).id).toBe('nacar')
    concluir('nacar', s); concluir('nacar', s); concluir('porto', s)
    expect(lerJogo(s).feitas).toEqual(['nacar', 'porto']); expect(continuar(lerJogo(s)).id).toBe('bosque')
    expect(seguinte('abismo').id).toBe('volta'); expect(seguinte('volta')).toBe(null)
  })
  it('entre Valdora e a Floresta passa-se pelo caminho de brinquedo, sem contar como fase', () => {
    expect(proximo('valdora')).toBe(TRAVESSIA); expect(proximo('brinquedo').id).toBe('floresta'); expect(proximo('forte').id).toBe('valdora'); expect(proximo('volta')).toBe(null)
    const s = loja({ 'brinquedo-v1': '{"a":1}' }); visitar('brinquedo', s); concluir('brinquedo', s)
    expect(lerJogo(s)).toEqual({ feitas: [], ultima: '' }); expect(copiar(s)).toContain('brinquedo-v1')
    concluir('valdora', s); expect(seguinte('valdora').id).toBe('floresta')
  })
  it('aguenta gravação estragada ou sem loja', () => {
    expect(lerJogo(loja({ [CHAVE_JOGO]: '{x' })).feitas).toEqual([])
    expect(lerJogo(loja({ [CHAVE_JOGO]: '{"feitas":["porto","zzz","porto"],"ultima":7}' }))).toEqual({ feitas: ['porto'], ultima: '' })
    expect(lerJogo(null).feitas).toEqual([]); expect(() => concluir('porto', null)).not.toThrow()
  })
  it('a cópia volta igual e só leva chaves do jogo', () => {
    const a = loja({ 'porto-v1': '{"a":1}', 'conforto-v1': '{}', outra: 'x' }); concluir('porto', a)
    const texto = copiar(a), b = loja({ 'bosque-v1': '{"velho":1}', outra: 'fica' })
    expect(texto).not.toContain('outra'); expect(repor(texto, b)).toBe(3)
    expect(b.getItem('porto-v1')).toBe('{"a":1}'); expect(b.getItem('bosque-v1')).toBe(null); expect(b.getItem('outra')).toBe('fica')
  })
  it('cópia inválida não muda nada', () => {
    const b = loja({ 'porto-v1': '{"a":1}' })
    for (const t of ['', '{', '{}', '{"versao":1,"dados":{}}', '{"versao":1,"dados":{"porto-v1":"{x"}}', '{"versao":1,"dados":{"porto-v1":3}}', '{"versao":1,"dados":{"alheia":"1"}}']) expect(repor(t, b)).toBe(0)
    expect(b.getItem('porto-v1')).toBe('{"a":1}')
  })
  it('se a loja falhar a meio, repõe o que havia', () => {
    const b = loja({ 'porto-v1': '{"a":1}' }), por = b.setItem; let n = 0
    b.setItem = (k, v) => { if (++n === 2) throw new Error('cheio'); por(k, v) }
    expect(repor('{"versao":1,"dados":{"bosque-v1":"{}","nacar-v1":"{}"}}', b)).toBe(0)
    expect(b.getItem('porto-v1')).toBe('{"a":1}'); expect(b.getItem('bosque-v1')).toBe(null)
  })
})

it('o mapa aberto e o Virar bicho têm um caminho de volta à ilha-maquete', async () => {
  const { readFileSync } = await import('node:fs')
  for (const [p, id] of [['mundo.html', 'voltar-ilha'], ['animais.html', 'voltarIlha']]) expect(readFileSync(p, 'utf8')).toContain(`<a id="${id}" href="jogo.html">`)
})
