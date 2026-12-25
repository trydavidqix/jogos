import { existsSync, readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { Chao, LUGARES, planoDe } from '../src/casa/plano.js'
import { CASAS, IDS, frente, guardar, ilhaDe } from '../src/casa/ilhas.js'
import { JogoCasa } from '../src/casa/jogo.js'
import { Passeio, SAVE } from '../src/casa/ritmo.js'
import { ITENS, Mochila, receitasDe } from '../src/casa/regras.js'
import { InventarioArmas } from '../src/armas/inventario.js'
import { padrao } from '../src/conforto/regras.js'
import { casaDe, LUGARES as ILHAS } from '../src/jogo/lugares.js'
import { CHAVES } from '../src/jogo/registo.js'

const loja = () => { const d = {}; return { d, getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v } } }
const chaos = {}, chaoDe = (id) => chaos[id] ??= (() => { const u = readFileSync(`public/casa/${id}.bin`); return new Chao(u.buffer.slice(u.byteOffset, u.byteOffset + u.length), planoDe(id)) })()
const criar = (id, s = loja()) => {
  const chao = chaoDe(id), m = CASAS[id].moveis, pontos = {}, volumes = []
  for (const n of Object.keys(m)) { const p = frente(m[n], n === 'cama' ? 1.5 : n === 'bancada' ? 1.45 : 1); pontos[n] = { ...p, y: chao.piso(p.x, p.z, 1.4) ?? 0 } }
  const [x, z] = CASAS[id].morador; volumes.push({ x, z, r: 1.15, y0: 0, y1: 2 })
  return new JogoCasa({ chao, mochila: new Mochila({ armas: new InventarioArmas({ storage: s }), storage: s, ilha: id }), pontos, volumes, cana: null })
}
/** Até onde se chega a andar, em casas de 36 cm. */
function alcance(j) {
  const { inicio } = j.chao.plano, P = .36, visto = new Map(), fila = [{ i: 0, j: 0, y: j.mov.piso(inicio.x, inicio.z) }]; visto.set('0,0', fila[0])
  for (const q of fila) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${q.i + a},${q.j + b}`; if (visto.has(k)) continue; const x = inicio.x + (q.i + a) * P, z = inicio.z + (q.j + b) * P, y = j.mov.piso(x, z, q.y + .4); if (y == null || y < q.y - 2.2 || j.mov.bloqueado(x, z, y)) continue; const c = { i: q.i + a, j: q.j + b, x, y, z }; visto.set(k, c); fila.push(c) }
  return fila.filter((c) => c.x != null)
}
beforeEach(() => { globalThis.localStorage = loja(); globalThis.window = globalThis })

describe.each(IDS)('casa de %s', (id) => {
  it('tem modelo, chão e móveis a que se chega a andar', () => {
    expect(existsSync(`public/casa/${id}.glb`)).toBe(true)
    const j = criar(id), a = alcance(j); expect(a.length).toBeGreaterThan(1200)
    for (const [n, p] of Object.entries(j.pontos)) { expect(j.mov.bloqueado(p.x, p.z, p.y), n).toBe(false); expect(Math.min(...a.map((c) => Math.hypot(c.x - p.x, c.z - p.z))), n).toBeLessThan(.6) }
  })
  it('espalha os itens onde se chega, sempre nos mesmos sítios', () => {
    const j = criar(id), a = alcance(j); expect(j.lugares.length).toBeGreaterThanOrEqual(20); expect(criar(id).lugares).toEqual(j.lugares)
    for (const l of j.lugares) expect(Math.min(...a.map((c) => Math.hypot(c.x - l.x, c.z - l.z, c.y - l.y)))).toBeLessThan(.6)
  })
  it('em toda visita há o que é preciso para o prato da ilha', () => {
    const j = criar(id), [r] = j.receitas; expect(r.id).toBe(CASAS[id].prato); expect(ITENS[CASAS[id].ingrediente].ilha).toBe(id)
    for (let v = 0; v < 12; v++) { j.mochila.visitas = v; j.semear(); const tem = new Set(j.itens.map((i) => i.tipo)); for (const c of [...r.com, 'madeira']) if (c !== 'peixe') expect(tem.has(c), `${c} na visita ${v}`).toBe(true) }
  })
  it('do pedido ao prato, à cama e ao fim', () => {
    const j = criar(id), [r] = j.receitas; j.marcar('lagostas'); expect(j.pedido.id).toBe(r.id); j.eventos.length = 0
    for (const c of [...r.com, 'madeira']) j.mochila.apanhar(c); j.cozinhou(j.mochila.cozinhar(r.com)); expect(j.efeitos.tem(r.efeito)).toBe(true); expect(j.eventos.map((e) => e.tipo)).toEqual(expect.arrayContaining(['prato', 'fim']))
    j.guardou(); j.dormir(); expect([...j.feitos].sort()).toEqual(['bau', 'cama', 'cozinhar', 'lagostas']); expect(j.mochila.noite).toBe(true)
  })
  it('em 25 passeios ao acaso nunca cai do mundo nem fica com números partidos', () => {
    let s = 11; const r = () => (s = Math.imul(s, 48271) % 2147483647, Math.abs(s) / 2147483647)
    for (let n = 0; n < 25; n++) { const j = criar(id), l = j.lugares[n % j.lugares.length]; j.mov.colocar({ ...l }); let e = {}; for (let i = 0; i < 420; i++) { if (i % 40 === 0) e = { x: r() * 2 - 1, z: r() * 2 - 1, correr: r() > .4, saltar: r() > .6 }; j.passo(1 / 60, e) } const p = j.mov.pos; expect([p.x, p.y, p.z].every(Number.isFinite)).toBe(true); expect(p.y).toBeGreaterThan(-1); expect(Math.hypot(p.x - 2.5, p.z - 2.5)).toBeLessThan(CASAS[id].raio + .5) }
  })
  it('guarda o passeio à parte das outras casas e entra na cópia do jogo', () => {
    const s = loja(); globalThis.localStorage = s; const j = criar(id, s), g = new Passeio(j, { ...padrao(), iniciado: true }); j.marcar('lagostas'); g.salvar(); expect(Object.keys(s.d)).toContain(guardar(id)); expect(s.d[SAVE]).toBeUndefined(); expect(CHAVES).toContain(guardar(id)); expect(casaDe(id)).toBe(`casa.html?ilha=${id}`); expect(ILHAS.some((l) => l.id === id)).toBe(true)
  })
})
describe('as oito casas', () => {
  it('endereço desconhecido abre o Porto, que não mudou', () => { expect(ilhaDe('')).toBe('porto'); expect(ilhaDe('?ilha=lua')).toBe('porto'); expect(ilhaDe('?ilha=ecos')).toBe('ecos'); expect(planoDe('porto').lugares).toBe(LUGARES); expect(receitasDe('porto')).toHaveLength(6); expect(casaDe('porto')).toBe('casa.html'); expect(casaDe('abismo')).toBeNull() })
  it('a mochila é a mesma de casa em casa', () => { const s = loja(); criar('ecos', s).mochila.apanhar('tamara'); expect(criar('geada', s).mochila.tem('tamara')).toBe(1) })
})
