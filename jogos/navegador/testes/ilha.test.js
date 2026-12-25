// A Minha Ilha: as peças existem com as medidas pedidas, o chão serve para andar e os recados só têm uma resposta.
import { describe, expect, it } from 'vitest'
import * as T from 'three'
import { criarCoisa } from '../src/ilha/pecas/coisas.js'
import { criarEspecial } from '../src/ilha/pecas/especiais.js'
import { criarMorador } from '../src/ilha/pecas/moradores.js'
import { COISAS, N } from '../src/ilha/regras.js'
import { JogoIlha } from '../src/ilha/jogo.js'
import { Recados, NOMES, pistas } from '../src/ilha/recados.js'
import { TERRA, altura, cel, centro } from '../src/ilha/relevo.js'
import { criarCasas } from '../src/ilha/casas.js'
import { ANDAR, papeis, porta, vizinha } from '../src/ilha/planta.js'

const tri = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3, semNaN = (g) => g.attributes.position.array.every(Number.isFinite)
const c = (x, z) => z * N + x
function vila(semente = 5) {
  const j = new JogoIlha({ semente }), f = (tipo, x, z, o = {}) => j.ilha.fazer({ tipo, x, z, ...o })
  for (let z = 5; z < 15; z++) for (let x = 5; x < 15; x++) f('terra', x, z)
  const casa = (x, z, n, cor = 0) => { for (let i = 0; i < n; i++) f('casa', x, z, { cor }) }
  return { j, f, casa, pronto: () => { j.ler(); return j } }
}

describe('peças de A Minha Ilha', () => {
  it.each(COISAS)('%s cabe na célula e no orçamento', (nome) => {
    for (let v = 0; v < 3; v++) { const { partes } = criarCoisa(T, nome, v); expect(partes.length).toBeGreaterThan(0); expect(partes.length).toBeLessThanOrEqual(2); for (const p of partes) expect(semNaN(p.geo)).toBe(true); expect(partes.reduce((n, p) => n + tri(p.geo), 0)).toBeLessThanOrEqual(2600) }
  })
  it.each(['patio', 'farol', 'moinho', 'jardim', 'castelo', 'lago', 'rua', 'cais', 'festa', 'pomar'])('%s mexe-se sem estragar números', (id) => {
    const e = criarEspecial(T, id); e.atualizar(1, 1 / 60, { noite: 1, calmo: false }); e.grupo.updateMatrixWorld(true); const b = new T.Box3().setFromObject(e.grupo); expect(b.isEmpty()).toBe(false); expect([...b.min, ...b.max].every(Number.isFinite)).toBe(true); e.desligar()
  })
  it.each(Object.keys(NOMES))('%s tem o tamanho pedido', (id) => {
    const m = criarMorador(T, id); for (let i = 0; i < 30; i++) m.atualizar(i / 30, 1 / 30, { anda: 1, fala: 1, contente: 1, noite: 0 }); m.grupo.updateMatrixWorld(true); const b = new T.Box3().setFromObject(m.grupo); expect(b.max.y).toBeGreaterThan(.6); expect(b.max.y).toBeLessThan(1.5); expect([...b.min, ...b.max].every(Number.isFinite)).toBe(true); m.desligar()
  })
})

describe('chão e corpo', () => {
  it('a terra fica acima do mar e desce até ao fundo', () => {
    const { j } = vila(), p = centro(c(9, 9)), q = centro(c(2, 9)); expect(altura(j.ilha, p.x, p.z)).toBeGreaterThan(.4); expect(altura(j.ilha, q.x, q.z)).toBeLessThan(-1.5); expect(cel(p.x, p.z)).toBe(c(9, 9))
  })
  it('não se atravessa uma casa, passa-se por baixo da passagem e sobe-se a escadaria', () => {
    const { j, casa, pronto } = vila(); casa(8, 9, 2); casa(10, 9, 2); casa(6, 12, 1); casa(7, 12, 2); casa(8, 12, 3); casa(9, 12, 4); pronto(); const m = j.mov, em = (x, z) => centro(c(x, z)), a = em(8, 9), b = em(9, 9)
    expect(m.bloqueado(a.x, a.z, TERRA)).toBe(true); expect(j.papel.passagem.has(c(9, 9))).toBe(true); expect(m.bloqueado(b.x, b.z, TERRA)).toBe(false)
    const s = em(5, 12); j.modo = 'pe'; m.colocar({ x: s.x - .9, z: s.z, rumo: Math.PI / 2 })
    let y = 0; for (let i = 0; i < 60 * 9; i++) { j.passo(1 / 60, { x: 1, z: 0, correr: false }, 0); y = Math.max(y, m.pos.y) } expect(y).toBeGreaterThan(TERRA + 4 * ANDAR - .3)
  })
  it('não se entra no mar fundo', () => {
    const { j, pronto } = vila(); pronto(); j.modo = 'pe'; const p = centro(c(14, 9)); j.mov.colocar({ x: p.x, z: p.z, rumo: 0 }); for (let i = 0; i < 300; i++) j.passo(1 / 60, { x: 1, z: 0, correr: true }, 0); expect(j.mov.pos.y).toBeGreaterThan(-.35); expect(j.mov.pos.x).toBeLessThan(p.x + 2.2)
  })
  it('a porta dá para terra livre', () => { const { j, casa, pronto } = vila(); casa(8, 9, 1); casa(8, 10, 1); casa(9, 9, 1); pronto(); const r = porta(j.ilha, c(8, 9)); expect(j.ilha.alto[vizinha(c(8, 9), r)]).toBe(0); expect(papeis(j.ilha).raso.size).toBe(0) })
  it('grava e volta igual', () => { const { j, casa, pronto } = vila(); casa(8, 9, 3, 2); pronto(); const d = JSON.parse(JSON.stringify(j.estado())), k = new JogoIlha({ semente: 1 }); expect(k.repor(d)).toBe(true); expect([...k.ilha.alto]).toEqual([...j.ilha.alto]); expect(k.repor({ ilha: { alto: 3 } })).toBe(false) })
})

describe('vizinhos a pé', () => {
  it('quem não tem casa espera em terra livre e conta o que falta', () => { const { j, pronto } = vila(); pronto(); const v = j.ilha.vizinhos.find((x) => x.chegou), q = j.lugar(v); expect(v.casa).toBe(-1); expect(j.ilha.terra[cel(q.x, q.z)]).toBe(1); j.modo = 'pe'; j.mov.colocar({ x: q.x, z: q.z + .6, rumo: 0 }); let e = null; j.ouvir((x) => { if (x.tipo === 'falou') e = x }); j.passo(1 / 60, { x: 0, z: 0 }, 0); j.passo(1 / 60, { x: 0, z: 0, pescar: true }, 0); expect(e?.tipo).toBeTruthy(); expect(j.recados.atual).toBe(null) })
})

describe('recados', () => {
  const falsa = () => { const z = () => new Uint8Array(N * N), i = { terra: z().fill(1), alto: z(), cor: z(), coisa: z(), especiais: [], vizinhos: [] }; [['lontra', c(5, 5), 1, 0], ['coruja', c(9, 5), 5, 1], ['tatu', c(14, 14), 2, 2]].forEach(([id, k, n, cor]) => { i.alto[k] = n; i.cor[k] = cor; i.vizinhos.push({ id, casa: k, chegou: true }) }); return i }
  it('cada pista aponta para um só vizinho, nunca para quem pede', () => { const i = falsa(), l = pistas(i, 'lontra'); expect(l.length).toBeGreaterThan(3); expect(l.every((p) => p.para !== 'lontra')).toBe(true); expect(l.find((p) => p.tipo === 'alto').para).toBe('coruja'); expect(l.find((p) => p.tipo === 'longe').para).toBe('tatu') })
  it('entrega ao certo, aceita enganos sem castigo e esquece quem saiu', () => {
    const i = falsa(), r = new Recados(() => 0); expect(r.falar(i, 'lontra').tipo).toBe('recado'); const { para } = r.atual, outro = ['coruja', 'tatu'].find((v) => v !== para); expect(r.falar(i, outro).tipo).toBe('outro'); expect(r.falar(i, 'lontra').tipo).toBe('lembrar'); expect(r.falar(i, para).tipo).toBe('entregou'); expect(r.feitos).toBe(1)
    r.falar(i, 'lontra'); i.vizinhos.find((v) => v.id === r.atual.para).casa = -1; expect(r.falar(i, 'lontra').tipo).not.toBe('lembrar')
  })
  it('gravação estranha é ignorada', () => { const r = new Recados(); r.repor({ atual: { de: 'x', para: 'y', pista: '<b>' }, feitos: -4 }); expect(r.atual).toBe(null); expect(r.feitos).toBe(0) })
})

describe('casas desenhadas aos poucos', () => {
  const forma = (m) => m.grupo.children.filter((o) => o.visible).map((o) => Array.from(o.geometry.attributes.position?.array ?? []))
  it('acaba igual ao desenho feito de uma vez', () => {
    const { j, casa, pronto } = vila(); casa(8, 8, 2, 1); casa(9, 9, 3, 2); casa(10, 9, 1, 4); pronto()
    const a = criarCasas(), b = criarCasas(); a.refazer(j.ilha); casa(9, 10, 2, 3); casa(11, 9, 2, 5); pronto()
    a.refazer(j.ilha, true); for (let i = 0; i < 20; i++) a.atualizar(i / 60, 1 / 60, 0); b.refazer(j.ilha); expect(forma(a)).toEqual(forma(b))
  })
  it('cada janela acende por inteiro', () => {
    const { j, casa, pronto } = vila(); casa(8, 8, 4, 1); pronto(); const m = criarCasas(); m.refazer(j.ilha)
    for (const o of m.grupo.children.filter((q) => q.visible)) { const g = o.geometry, k = g.attributes.tipo, u = g.attributes.uv; for (let i = 0; i < g.index.count; i += 3) { const [a, b, d] = [0, 1, 2].map((n) => g.index.getX(i + n)); if (k.getX(a) === 5) { expect(u.getX(b)).toBe(u.getX(a)); expect(u.getX(d)).toBe(u.getX(a)) } } }
  })
})
