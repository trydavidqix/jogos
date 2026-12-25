import { describe, it, expect } from 'vitest'
import { JogoAbelha, CANTEIROS, SOL_RUMO, PALCO, PORTA, danca, duracaoDanca, PARTES as PA } from '../src/olhos/abelha.js'
import { JogoEsquilo, MONTES, NINHOS, TOCA, TRONCOS, DESENHO, GALHOS, MARCOS, CENTRO, PARTES as PE } from '../src/olhos/esquilo.js'
import { giro, hypot, atan2, limitar } from '../src/olhos/base.js'
import { altura, GIGANTES } from '../src/fase2/plano.js'

const D = 1 / 60
const colisores = GIGANTES.map((g) => ({ x: g.x, z: g.z, r: g.r }))
const abelha = (semente = 5) => new JogoAbelha({ semente, altura, colisores })
/** Voa até um ponto só com as teclas e o rato. */
function voar(j, x, y, z, perto = .3, tecto = 20) {
  const m = j.mov
  for (let t = 0; t < tecto; t += D) {
    const dx = x - m.pos.x, dy = y - m.pos.y, dz = z - m.pos.z, d = hypot(dx, dz); if (hypot(dx, dy, dz) < perto || j.flor >= 0) return true
    const erro = giro(atan2(dx, dz) - m.rumo)
    j.passo(D, { vira: limitar(-erro * 3, -1, 1), frente: Math.abs(erro) < .5 ? Math.min(1, d) : 0, sobe: limitar(dy * 2, -1, 1), olhaY: m.olha * .2 })
  }
  return false
}
const esperar = (j, t, e = {}) => { for (let i = 0; i < t / D; i++) j.passo(D, e) }
const casa = (j) => { const y = altura(PORTA.x, PORTA.z) + 1.5; voar(j, j.mov.pos.x, y + 3.2, j.mov.pos.z, .4); voar(j, .3, y + 2.6, 40, .5); return voar(j, .1, y, 37.4, .4) }
function colher(j) {
  const c = CANTEIROS[j.certo]; voar(j, j.mov.pos.x, altura(0, 37) + 4.2, j.mov.pos.z, .4); voar(j, c.x + (Math.abs(c.x) < 2 && c.z < 34 ? 0 : 0), altura(c.x, c.z) + 4, c.z, .5)
  for (let n = 0; n < 8 && j.nectar < 3; n++) { const i = [...j.cheias][0], f = j.pousos[i]; voar(j, f.x, f.y + 1.1, f.z, .25); voar(j, f.x, f.y + .1, f.z, .1); esperar(j, 1.4); esperar(j, 1) }
}

describe('abelha', () => {
  it('a dança aponta para o canteiro: ângulo a partir do sol, abanos pela distância', () => {
    for (const c of CANTEIROS) {
      const a = danca(c.k, c.n, .01), b = danca(c.k, c.n, c.n * .52 - .01), ang = atan2(b.x - a.x, b.y - a.y)
      expect(Math.abs(giro(ang - c.k * Math.PI / 4))).toBeLessThan(1e-6)
      expect(Math.abs(giro(atan2(c.x, c.z - 36) - (SOL_RUMO - ang)))).toBeLessThan(1e-6)
      const vistos = new Set(); for (let t = 0; t < duracaoDanca(c.n); t += .01) vistos.add(danca(c.k, c.n, t).i); vistos.delete(0); expect(vistos.size).toBe(c.n)
    }
  })
  it('a dança não salta ao repetir', () => { for (let t = 0; t < 12; t += .01) { const a = danca(3, 2, t), b = danca(3, 2, t + .01); expect(hypot(a.x - b.x, a.y - b.y)).toBeLessThan(.05) } })
  it('canteiros e pousos ficam fora dos troncos e em terra', () => { const j = abelha(); for (const f of j.pousos) { expect(j.mov.bloqueado(f.x, f.z, f.y + .3)).toBe(false); expect(altura(f.x, f.z)).toBeGreaterThan(1.7) } expect(j.flores.length).toBeLessThanOrEqual(220) })
  it.each([1, 2, 3, 4, 5, 6, 7, 8])('joga-se até ao fim só com as teclas (semente %i)', (s) => {
    const j = abelha(s)
    for (let r = 0; r < 3; r++) { expect(casa(j)).toBe(true); esperar(j, 6); expect(j.lida).toBe(true); colher(j); expect(j.nectar).toBe(3); casa(j); esperar(j, .2); expect(j.ronda).toBe(r + 1) }
    const c = CANTEIROS[j.certo]; voar(j, j.mov.pos.x, altura(0, 37) + 4.2, j.mov.pos.z, .4); voar(j, c.x, altura(c.x, c.z) + 4, c.z, 1); expect(j.feitos.has('achou')).toBe(true)
    casa(j); j.passo(D, { agiu: true }); expect(j.modo).toBe('ensinar')
    j.passo(D, { agiu: true }); esperar(j, 3); if (c.k || c.n !== 1) expect(j.terminada).toBe(false)
    for (let i = 0; i < c.k; i++) j.passo(D, { passoX: 1 }); for (let i = 1; i < c.n; i++) j.passo(D, { passoY: 1 })
    j.passo(D, { agiu: true }); esperar(j, 3); expect(j.terminada).toBe(true); expect([...j.feitos]).toEqual(PA)
  })
  it('quem para em frente ao favo, mesmo sem encostar, já lê a dança', () => { const j = abelha(); Object.assign(j.mov.pos, { x: .3, y: 4.1, z: 38.6 }); esperar(j, 6); expect(j.lida).toBe(true) })
  it('canteiro errado não dá néctar e conta como engano', () => {
    const j = abelha(); casa(j); esperar(j, 6); const i = j.flores.findIndex((f) => f.canteiro !== j.certo && f.alvo), f = j.pousos[i], tipos = []; j.ouvir((v) => tipos.push(v.tipo))
    voar(j, j.mov.pos.x, 7, j.mov.pos.z, .4); voar(j, f.x, 6.4, f.z, .3); voar(j, f.x, f.y + .1, f.z, .1); esperar(j, 1.5); expect(j.nectar).toBe(0); expect(tipos).toContain('errado')
  })
  it('grava, repõe e recusa dados estranhos', () => {
    const j = abelha(9); casa(j); esperar(j, 6); colher(j); const d = JSON.parse(JSON.stringify({ ...j.estado(), feitos: [...j.feitos] })), k = abelha(1); expect(k.repor(d)).toBe(true); expect(k.nectar).toBe(3); expect(k.certo).toBe(j.certo)
    for (const x of [{}, { ...d, semente: 'a' }, { ...d, bebidas: [999] }, { ...d, feitos: ['d1'] }, { ...d, nectar: 9 }]) expect(abelha(1).repor(x)).toBe(false)
  })
})

const esq = (semente = 5) => new JogoEsquilo({ semente })
/** Corre até um ponto no chão, contornando os troncos. */
function correr(j, x, z, perto = .35, tecto = 25) {
  const m = j.mov
  for (let t = 0; t < tecto; t += D) {
    const dx = x - m.pos.x, dz = z - m.pos.z, d = hypot(dx, dz); if (d < perto) return true
    let alvo = atan2(dx, dz)
    for (const c of [...TRONCOS, ...MARCOS.map((o) => ({ ...o, r: .34 }))]) { const ox = c.x - m.pos.x, oz = c.z - m.pos.z, o = hypot(ox, oz), a = giro(atan2(ox, oz) - alvo), l = Math.asin(Math.min(1, (c.r + .45) / Math.max(o, .01))); if (o < Math.min(d, 3.4) && Math.abs(a) < l) alvo += a > 0 ? a - l : a + l }
    const erro = giro(alvo - m.rumo); j.passo(D, { vira: limitar(-erro * 4, -1, 1), frente: Math.abs(erro) < .6 ? Math.min(1, d) : 0 })
  }
  return false
}
/** Trepa o tronco pelo lado do galho e corre por ele até à bolota. */
function irAoNinho(j, n) {
  const m = j.mov, alvo = NINHOS[n], ordem = [0, 1, 2, 3, 4, 5, 6, 7, 8], g = DESENHO[ordem[n]], t = TRONCOS[g.tronco], ang = atan2(g.b[0] - t.x, g.b[2] - t.z)
  if (!subir(j, g, t, ang)) return false
  for (let s = 0; s < 8; s += D) { const erro = giro(atan2(alvo.x - m.pos.x, alvo.z - m.pos.z) - m.rumo); j.passo(D, { vira: limitar(-erro * 4, -1, 1), frente: Math.abs(erro) < .5 ? .6 : 0 }); if (j.leva >= 0) return true }
  return false
}
function subir(j, g, t, ang) {
  const m = j.mov; if (!correr(j, t.x + Math.sin(ang) * (t.r + 1.3), t.z + Math.cos(ang) * (t.r + 1.3))) return false
  for (let s = 0; s < 10; s += D) { const erro = giro(atan2(t.x - m.pos.x, t.z - m.pos.z) - m.rumo), preso = m.estado === 'tronco'; j.passo(D, { vira: preso ? limitar(giro(ang - m.lado) * 4, -1, 1) : limitar(-erro * 4, -1, 1), frente: preso || Math.abs(erro) < .3 ? 1 : 0 }); if (m.estado === 'chao' && m.pos.y > 1.5 && m.galho === g) return true }
  return false
}
const descer = (j) => { const m = j.mov; for (let s = 0; s < 6 && m.pos.y > .05; s += D) j.passo(D, { vira: m.estado === 'ar' ? 0 : 1, frente: 1 }) ; for (let s = 0; s < 3 && m.pos.y > .05; s += D) j.passo(D, { frente: m.estado === 'tronco' ? -1 : 1 }) }
function esconder(j, q, engana = false) {
  const m = MONTES[q]; if (!correr(j, m.x, m.z, .3)) throw new Error('monte ' + q)
  for (let s = 0; s < 40; s += D) { const g = j.gaio; if (!engana && !g.alerta && !g.voa && g.t < .4) break; if (engana && g.alerta && g.t < .3) break; j.passo(D, {}) }
  const antes = j.guardadas; for (let s = 0; s < 3 && (engana ? !j.gaio.voa : j.guardadas === antes); s += D) j.passo(D, { agir: true }); esperar(j, .7)
}

describe('esquilo', () => {
  it('marcos e montinhos afastados, fora dos troncos e dentro da clareira', () => {
    MONTES.forEach((m, i) => { expect(hypot(m.x - CENTRO.x, m.z - CENTRO.z)).toBeLessThan(17); for (const t of TRONCOS) expect(hypot(m.x - t.x, m.z - t.z)).toBeGreaterThan(t.r + .5); MONTES.forEach((o, k) => k > i && expect(hypot(m.x - o.x, m.z - o.z)).toBeGreaterThan(2)) })
    expect(GALHOS.length).toBe(DESENHO.length + 6)
  })
  it.each([0, 1, 2, 3, 4, 5, 6, 7, 8])('chega-se à bolota do ninho %i pelo tronco e pelo galho', (n) => { const j = esq(); j.bolotas[0].ninho = n; j.bolotas.slice(1).forEach((b) => { b.onde = 'comida' }); expect(irAoNinho(j, n)).toBe(true) })
  it.each([1, 2, 3, 4, 5, 6])('joga-se até ao fim (semente %i)', (s) => {
    const j = esq(s), usados = []
    for (let k = 0; k < 5; k++) { const b = j.bolotas.find((b) => b.onde === 'galho'); expect(irAoNinho(j, b.ninho)).toBe(true); descer(j); expect(j.mov.pos.y).toBeLessThan(.06); const q = (k * 3 + s) % 10; usados.push(q); esconder(j, q); expect(j.guardadas).toBe(k + 1) }
    const g = DESENHO[9], t = TRONCOS[0]; expect(j.objetivo.id).toBe('toca'); subir(j, g, t, atan2(g.b[0] - t.x, g.b[2] - t.z)); esperar(j, .3); expect(j.lembrar).toBe(true); expect(j.objetivo.segredo).toBe(true); descer(j)
    for (const q of usados) { correr(j, MONTES[q].x, MONTES[q].z, .3); esperar(j, .7); for (let u = 0; u < 2 && j.bolotas.some((b) => b.monte === q && b.onde === 'monte'); u += D) j.passo(D, { agir: true }) }
    expect(j.terminada).toBe(true); expect([...j.feitos]).toEqual(PE)
  })
  it('o que o gaio vê, o gaio rouba; e a bolota volta a um galho', () => {
    const j = esq(3), tipos = []; j.ouvir((v) => tipos.push(v.tipo)); irAoNinho(j, j.bolotas[0].ninho); descer(j); correr(j, MONTES[2].x, MONTES[2].z, .3)
    for (let s = 0; s < 30 && !(j.gaio.alerta && j.gaio.t < .2); s += D) j.passo(D, {}); for (let s = 0; s < 2 && j.leva >= 0; s += D) j.passo(D, { agir: true }); esperar(j, 5)
    expect(tipos).toContain('viram'); expect(j.guardadas).toBe(0); expect(j.bolotas.filter((b) => b.onde === 'galho').length).toBe(5); expect(j.feitos.size).toBe(0)
  })
  it('um buraco vazio engana o gaio e dá tempo', () => { const j = esq(3), tipos = []; j.ouvir((v) => tipos.push(v.tipo)); esconder(j, 4, true); expect(tipos).toContain('enganou'); esperar(j, 3); expect(j.gaio.alerta).toBe(false); expect(j.erros).toBe(0) })
  it('o faro só chega perto e só com o sentido ligado', () => { const j = esq(); j.bolotas[0].onde = 'monte'; j.bolotas[0].monte = 1; j.feitos.add('dormir'); j.mov.colocar({ ...MONTES[1], y: 0 }); expect(j.cheiro(1)).toBe(0); esperar(j, 1, { sentido: true }); expect(j.cheiro(1)).toBeGreaterThan(.7); expect(j.cheiro(4)).toBe(0) })
  it('20 passeios ao acaso nunca saem da clareira nem caem do mundo', () => { for (let s = 1; s <= 20; s++) { const j = esq(s); let r = s * 97; const R = () => (r = (r * 16807) % 2147483647) / 2147483647; let e = {}; for (let i = 0; i < 2400; i++) { if (i % 25 === 0) e = { frente: R() * 1.6 - .4, vira: R() * 2 - 1, salta: R() < .3, agir: R() < .15 }; j.passo(D, e); e.salta = false; const p = j.mov.pos; expect(Number.isFinite(p.x + p.y + p.z)).toBe(true); expect(p.y).toBeGreaterThanOrEqual(-.01); expect(hypot(p.x - CENTRO.x, p.z - CENTRO.z)).toBeLessThan(18) } } })
  it('grava, repõe e recusa dados estranhos', () => {
    const j = esq(4); irAoNinho(j, j.bolotas[0].ninho); descer(j); esconder(j, 3); const d = JSON.parse(JSON.stringify({ ...j.estado(), feitos: [...j.feitos] })), k = esq(1); expect(k.repor(d)).toBe(true); expect(k.guardadas).toBe(1)
    for (const x of [{}, { ...d, bolotas: [] }, { ...d, feitos: ['dormir'] }, { ...d, vazios: [77] }, { ...d, bolotas: d.bolotas.map((b) => ({ ...b, onde: 'monte', monte: 3 })) }]) expect(esq(1).repor(x)).toBe(false)
  })
})
