import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { Chao, CORPO, DEGRAU, FUNDO, INICIO, LUGARES } from '../src/casa/plano.js'
import { JogoCasa } from '../src/casa/jogo.js'
import { Passeio, retomar, SAVE } from '../src/casa/ritmo.js'
import { Efeitos, Mochila, RECEITAS } from '../src/casa/regras.js'
import { InventarioArmas } from '../src/armas/inventario.js'
import { ler, padrao } from '../src/conforto/regras.js'

const u = readFileSync('public/casa/chao.bin'), chao = new Chao(u.buffer.slice(u.byteOffset, u.byteOffset + u.length))
export const pontos = { bau: { x: 2.28, y: 2.92, z: -.75 }, cama: { x: 2.82, y: 2.92, z: .08 }, bancada: { x: 4.85, y: 3, z: -4.37 }, fogao: { x: .44, y: 3.1, z: 5.46 } }
const loja = () => { const d = {}; return { d, getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v } } }
const cana = () => ({ fase: 'solta', soltar() { this.fase = 'solta' }, largar(...a) { this.fase = 'pousada'; this.onde = a }, recolher() { this.fase = 'solta' } })
const criar = (s = loja()) => new JogoCasa({ chao, mochila: new Mochila({ armas: new InventarioArmas({ storage: s }), storage: s }), pontos, cana: cana() })
const andar = (j, s, e = {}, az = 0) => { for (let i = 0; i < s * 60; i++) j.passo(1 / 60, e, az) }
const para = (j, x, z, s = 6) => { for (let i = 0; i < s * 60 && Math.hypot(x - j.mov.pos.x, z - j.mov.pos.z) > .2; i++) { const p = j.mov.pos, dx = x - p.x, dz = z - p.z; j.passo(1 / 60, { x: dx, z: -dz }) } }
beforeEach(() => { globalThis.localStorage = loja(); globalThis.window = globalThis })

describe('andar na casa', () => {
  it('da areia sobe a escada, passa a porta e chega à sala', () => {
    const j = criar(); para(j, 2.4, -8); para(j, 2.8, -4); expect(j.mov.pos.y).toBeGreaterThan(2.7); para(j, 2.8, -1.2)
    expect(j.mov.pos).toMatchObject({ x: expect.closeTo(2.8, 0) }); expect(j.mov.pos.z).toBeGreaterThan(-1.6); expect(j.mov.pos.y).toBeGreaterThan(2.7)
  })
  it('não atravessa as paredes da sala, nem a saltar', () => {
    for (const [x, z] of [[-9, 0], [9, 0], [0, 9]]) { const j = criar(); j.mov.colocar({ x: 2.6, y: 2.95, z: -1 }); for (let i = 0; i < 360; i++) j.passo(1 / 60, { x, z: -z, correr: true, saltar: i % 50 === 0 }); const p = j.mov.pos; expect(p.x, `${x},${z}`).toBeGreaterThan(.8); expect(p.x).toBeLessThan(4.9); expect(p.z).toBeLessThan(1.8); expect(p.y).toBeGreaterThan(2.6) }
  })
  it('em 60 passeios ao acaso nunca fica preso, cai do mundo ou vai ao fundo', () => {
    let s = 7; const r = () => (s = Math.imul(s, 48271) % 2147483647, Math.abs(s) / 2147483647)
    for (let n = 0; n < 60; n++) {
      const j = criar(), l = LUGARES[n % LUGARES.length]; j.mov.colocar({ ...l, y: chao.piso(l.x, l.z, l.y + .3) }); if (n % 3 === 0) { j.efeitos.comer({ efeito: 'vento', dura: 99 }); j.efeitos.comer({ efeito: 'mola', dura: 99 }) }
      for (let k = 0; k < 12; k++) { const a = r() * 6.28; andar(j, .8, { x: Math.sin(a), z: Math.cos(a), correr: r() > .4, saltar: r() > .8 }); const p = j.mov.pos; expect(Number.isFinite(p.x + p.y + p.z)).toBe(true); expect(p.y).toBeGreaterThan(-.6); expect(p.y).toBeLessThan(8); expect(chao.agua(p.x, p.z, p.y)).toBeLessThanOrEqual(FUNDO) }
      const q = { ...j.mov.pos }; let saiu = 0; for (let k = 0; k < 8; k++) { andar(j, .5, { x: Math.sin(k * .785), z: Math.cos(k * .785) }); saiu = Math.max(saiu, Math.hypot(j.mov.pos.x - q.x, j.mov.pos.z - q.z)) } expect(saiu, `passeio ${n} em ${q.x.toFixed(1)},${q.y.toFixed(1)},${q.z.toFixed(1)}`).toBeGreaterThan(.3)
    }
  })
  it('a andar para na borda do deck; a saltar desce', () => {
    const j = criar(), de = { x: 1.9, y: 3.13, z: 8.74 }; j.mov.colocar(de); andar(j, 1.5, { x: -1, z: 0 }); expect(j.mov.pos.y).toBeGreaterThan(2.7)
    j.mov.colocar(de); j.passo(1/60, { x: -1, saltar: true }); andar(j, 1, { x: -1, segurarSalto: true }); andar(j, 1.5); expect(j.mov.pos.y).toBeLessThan(1.6)
  })
  it('todos os lugares de itens são alcançáveis a pé', () => {
    const S = .16, y0 = chao.piso(INICIO.x, INICIO.z), q = [[0, 0, y0]], v = new Set(), falta = new Set(LUGARES.map((_, i) => i)), m = criar().mov
    for (let k = 0; k < q.length && falta.size; k++) { const [i, j, y] = q[k]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = INICIO.x + (i + a) * S, z = INICIO.z + (j + b) * S, h = m.piso(x, z, y); if (h == null || m.bloqueado(x, z, h)) continue; const c = `${i + a},${j + b},${Math.round(h / .3)}`; if (v.has(c)) continue; v.add(c); q.push([i + a, j + b, h]); for (const f of falta) { const l = LUGARES[f]; if (Math.hypot(l.x - x, l.z - z) < .55 && Math.abs(l.y - h) < .6) falta.delete(f) } } }
    expect([...falta]).toEqual([])
  })
})

describe('jogar', () => {
  it('apanha ao passar perto e a mochila cheia avisa sem perder o item', () => {
    const j = criar(), i = j.itens.find((x) => x.tipo === 'coco'); j.mov.colocar({ x: i.x, y: i.y, z: i.z }); andar(j, .1); expect(j.mochila.tem('coco')).toBeGreaterThan(0); expect(i.levado).toBe(true)
    while (j.mochila.apanhar('maca'));
    const k = j.itens.find((x) => !x.levado && x.tipo === 'madeira'); j.mov.colocar({ x: k.x, y: k.y, z: k.z }); andar(j, .1); expect(k.levado).toBe(false); expect(j.eventos.some((e) => e.tipo === 'cheia')).toBe(true)
  })
  it('percorre lagostas, prato, baú e cama e depois pede outro prato', () => {
    const j = criar(); expect(j.objetivo).toMatchObject({ id: 'lagostas', x: 5.9, z: 12.2 }); j.mov.colocar(pontos.fogao); andar(j, .1); expect(j.feitos.has('lagostas')).toBe(true); expect(j.pedido.id).toBe('salada'); expect(j.objetivo.id).toBe('juntar')
    for (const t of ['maca', 'banana', 'melancia', 'madeira']) j.mochila.apanhar(t)
    expect(j.objetivo.id).toBe('cozinhar'); j.passo(1 / 60, { pescar: true }); expect(j.eventos.at(-1)).toMatchObject({ tipo: 'abrir', ecra: 'cozinha' })
    j.cozinhou(j.mochila.cozinhar(['maca', 'banana', 'melancia'])); expect(j.efeitos.tem('mola')).toBe(true); expect(j.objetivo.id).toBe('bau'); j.guardou(); expect(j.objetivo.id).toBe('cama')
    j.mov.colocar(pontos.cama); andar(j, .1); j.passo(1 / 60, { pescar: true }); expect(j.mochila.noite).toBe(true); expect(j.objetivo.id).toBe('juntar'); expect(j.pedido.id).toBe('espetinho')
  })
  it('acaba com os seis pratos, sem fechar a casa', () => {
    const j = criar(); j.feitos = new Set(['lagostas', 'cozinhar', 'bau', 'cama']); for (const r of RECEITAS) { for (const t of [...r.com, 'madeira']) j.mochila.apanhar(t); j.cozinhou(j.mochila.cozinhar(r.com)) }
    expect(j.objetivo.id).toBe('fim'); expect(j.pedido).toBe(null); expect(j.terminada).toBe(false); expect(j.eventos.filter((e) => e.tipo === 'fim').length).toBe(1)
  })
  it('recarregar guarda o que falta do poder do prato e ignora estragos', () => {
    const a = new Efeitos(); a.comer({ efeito: 'mola', dura: 60 }); a.passo(20); const b = new Efeitos(); b.repor(JSON.parse(JSON.stringify([...a.ativos]))); expect(b.ativos.get('mola')).toBe(40)
    const c = new Efeitos(); c.repor([['mola', 9999], ['nada', 5], null, ['vento', 'x']]); expect(c.ativos.get('mola')).toBeLessThan(200); expect(c.ativos.size).toBe(1); c.repor('x')
  })
  it('pesca à beira da água, com bónus de concha na hora certa', () => {
    const j = criar(); let ok = false
    busca: for (let x = -14; x < 6; x += .4) for (let z = -14; z < 4; z += .4) { const y = chao.piso(x, z); if (y == null || y > 1.4 || chao.agua(x, z, y) || j.mov.bloqueado(x, z, y)) continue; j.mov.colocar({ x, y, z, rumo: -Math.PI / 2 }); if (j.aguaAFrente()) { ok = true; break busca } }
    expect(ok).toBe(true); andar(j, .1); expect(j.perto).toBe('agua'); j.passo(1 / 60, { pescar: true }); expect(j.modo).toBe('pesca')
    for (let i = 0; i < 600 && j.pesca.fase !== 'puxar'; i++) j.passo(1 / 60); expect(j.cana.onde[2]).toBeGreaterThan(.1); j.passo(1 / 60, { pescar: true }); andar(j, 1.2); expect([j.mochila.tem('peixe'), j.mochila.tem('concha')]).toEqual([1, 1])
  })
  it('pluma cai devagar e o íman traz os itens', () => {
    const j = criar(); j.efeitos.comer({ efeito: 'pluma', dura: 9 }); j.passo(1 / 60, { saltar: true }); let v = 0; for (let i = 0; i < 90; i++) { j.passo(1 / 60, {}); v = Math.min(v, j.mov.vy) } expect(v).toBeGreaterThanOrEqual(-1.71)
    const i = j.itens.find((x) => x.y < 1.5); j.efeitos.comer({ efeito: 'ima', dura: 20 }); const a = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => ({ x: i.x + x * 3, z: i.z + z * 3 })).find((p) => { const y = chao.piso(p.x, p.z, i.y + .4); return y != null && Math.abs(y - i.y) < .7 }); j.mov.colocar({ ...a, y: chao.piso(a.x, a.z, i.y + .4) }); andar(j, 3); expect(i.levado).toBe(true)
  })
})

describe('gravar', () => {
  const pronto = () => ({ ...padrao(), iniciado: true })
  it('fecha e volta ao mesmo sítio, com os itens já apanhados', () => {
    const j = criar(globalThis.localStorage), v = new Passeio(j, pronto()); const i = j.itens[3]; j.mov.colocar({ x: i.x, y: i.y, z: i.z }); andar(j, .5); expect(v.salvar()).toBe(true)
    const k = criar(globalThis.localStorage), w = new Passeio(k, pronto()); expect(retomar(w, ler(SAVE))).toBe(true); expect(k.itens.find((x) => x.i === i.i).levado).toBe(true); expect(k.mov.pos.x).toBeCloseTo(j.seguro.x, 3)
  })
  it.each([null, 3, {}, { feitos: ['x'], levados: [], pos: { x: 2.4, y: .7, z: -13.2, rumo: 0 } }, { feitos: [], levados: [99], pos: { x: 2.4, y: .7, z: -13.2, rumo: 0 } }, { feitos: [], levados: [], pos: { x: 900, y: 0, z: 0, rumo: 0 } }])('recusa gravação estranha %#', (d) => { const j = criar(), v = new Passeio(j, pronto()); expect(retomar(v, d)).toBe(false); expect(j.objetivo.id).toBe('lagostas') })
  it('duas misturas erradas chamam a raposa', () => { const j = criar(), v = new Passeio(j, pronto()); for (let n = 0; n < 2; n++) { j.eventos.length = 0; j.emitir('mistura', { motivo: 'mistura' }); v.observar(1 / 60) } expect(v.pedido).toBeGreaterThan(0) })
})
