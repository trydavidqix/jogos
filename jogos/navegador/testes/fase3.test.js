import { expect, test } from 'vitest'
import * as P from '../src/fase3/plano.js'
import { JogoFase3 } from '../src/fase3/jogo.js'

// Só teclas e rato; a câmera (az) aponta para onde a guia do ecrã manda.
function partida(hz = 60, opcoes) {
  const j = new JogoFase3(opcoes), p = j.mov.pos, vistos = []; j.ouvir((v) => vistos.push(v.tipo)); let az = 0
  const tick = (e = {}) => { j.passo(1 / hz, e, az); if (!Number.isFinite(p.x + p.y + p.z)) throw Error('posição perdida'); if (p.y < P.altura(p.x, p.z) - .06) throw Error('dentro da rocha ' + JSON.stringify(p)) }
  const esperar = (t, e) => { for (let i = 0; i < t * hz; i++) tick(e) }
  const virar = (a) => { az = Math.atan2(p.x - a.x, p.z - a.z) }
  const seguir = (pronto, max = 60, extra = {}) => { for (let i = 0; i < max * hz; i++) { if (pronto()) return i / hz; const o = j.objetivo; virar(o); const d = Math.hypot(o.x - p.x, o.z - p.z); tick({ ...(d > .5 ? { z: 1 } : {}), ...extra }) } throw Error(`não chegou: ${j.objetivo.id} em ${JSON.stringify(p)}`) }
  const ir = (x, z, lim = .3, max = 20) => { for (let i = 0; i < max * hz; i++) { if (Math.hypot(x - p.x, z - p.z) < lim) return; virar({ x, z }); tick({ z: 1 }) } throw Error(`parou em ${JSON.stringify(p)}`) }
  const lavar = (i, max = 60) => { const m = P.MOSAICOS[i]; let k = 0; for (; k < max * hz && !j.mascaras[i].limpa; k++) { const s = k / hz, u = .5 + .46 * Math.sin(s * 1.1), v = .5 + .44 * Math.sin(s * .31 + 1.5), a = (u - .5) * m.larg, alvo = { x: m.x + Math.cos(m.rumo) * a, y: m.y + (v - .5) * m.alt, z: m.z - Math.sin(m.rumo) * a }; virar(m); const o = { x: p.x + Math.sin(az) * 3, y: p.y + 2, z: p.z + Math.cos(az) * 3 }; tick({ agir: true, mira: { ...o, dx: alvo.x - o.x, dy: alvo.y - o.y, dz: alvo.z - o.z } }) } return k / hz }
  const ateAoSino = () => { while (j.portao === 0) seguir(() => j.portao > 0) }
  return { j, p, tick, esperar, virar, seguir, ir, lavar, ateAoSino, vistos, get az() { return az } }
}
const atePe = (s) => { s.seguir(() => s.j.perolas.has('nacar')); s.seguir(() => s.j.perolas.has('fogo')); s.seguir(() => s.j.modo === 'pe') }
const ateBomba = (s) => { atePe(s); s.ir(P.BOMBA.x - .9, P.BOMBA.z + .4); s.tick({ agir: true }); s.tick(); expect(s.j.modo).toBe('jato') }

test.each([30, 60, 144])('do mergulho ao altar só com W, F e rato, a %i Hz', (hz) => {
  const s = partida(hz), { j } = s; ateBomba(s)
  const pontos = [[-6, -67.5], [6, -67.5], [6.4, -83.5]], tempos = P.MOSAICOS.map((_, i) => { s.ir(...pontos[i]); return s.lavar(i) })
  for (const t of tempos) { expect(t).toBeGreaterThan(8); expect(t).toBeLessThan(24) }
  expect(j.feitos.has('raia')).toBe(true); s.ir(6.6, -76); s.ir(1.2, -71.6); expect(j.modo).toBe('altar')
  for (let n = 1; n <= 3; n++) { for (let i = 0; i < 8 * hz && !(j.altar.volta !== j.altar.ultima && j.altar.angulo > j.altar.faixa[0] + .3 && j.altar.angulo < j.altar.faixa[1]); i++) s.tick(); s.tick({ agir: true }); s.tick(); expect(j.altar.voltas).toBe(n) }
  s.esperar(3); expect(j.terminada).toBe(true); expect(j.tempo).toBeLessThan(420)
  for (const id of ['nacar', 'fogo', 'portao', 'ar', 'bomba', 'raia', 'fim']) expect(s.vistos.filter((v) => v === id).length, id).toBe(1)
  j.reiniciar(); expect(j.terminada).toBe(false); expect(j.limpeza).toEqual([0, 0, 0]); expect(j.mov.nadando).toBe(true)
})
test('portão fechado sem as duas pérolas e parede do templo sólida', () => {
  const s = partida(), { j } = s; j.mov.colocar({ x: 0, y: -12, z: -49 }); s.virar({ x: 0, z: -80 }); s.esperar(4, { z: 1, correr: true }); expect(s.p.z).toBeGreaterThan(P.PORTAO.z); expect(j.portao).toBe(0)
  j.perolas.add('nacar'); j.perolas.add('fogo'); j.mov.colocar({ x: 5, y: -11, z: -49.5 }); s.esperar(3); j.portao = 1; s.virar({ x: 5, z: -80 }); for (let i = 0; i < 240; i++) j.passo(1 / 60, { z: 1, subir: true }, 0); expect(s.p.z).toBeGreaterThan(P.PORTAO.z)
})
test('a concha só entrega a pérola aberta', () => {
  const { j, tick } = partida(); while (j.concha > .02) tick(); j.mov.colocar({ x: 0, y: -12.9, z: 9.6 }); tick(); expect(j.perolas.size).toBe(0); for (let i = 0; i < 400; i++) tick(); expect(j.perolas.has('nacar')).toBe(true)
})
test('segurar ou martelar F não resolve o altar', () => {
  const s = partida(), { j } = s; j.mov.colocar({ x: 0, z: -71.2 }); j.altar.ativo = true; s.esperar(12, { agir: true }); expect(j.altar.voltas).toBeLessThan(2); j.altar.voltas = 0
  for (let i = 0; i < 900; i++) s.tick({ agir: i % 12 < 6 }); expect(j.altar.voltas).toBeLessThan(2)
})
test('entra e sai da água da sala sem saltos nem ficar preso', () => {
  const s = partida(), { j, p } = s; atePe(s); let y = p.y, pior = 0
  const ve = (e) => { s.tick(e); pior = Math.max(pior, Math.abs(p.y - y)); y = p.y }
  for (let k = 0; k < 4; k++) { s.virar({ x: 0, z: 0 }); for (let i = 0; i < 1500 && !j.mov.nadando; i++) ve({ z: 1 }); expect(j.mov.nadando).toBe(true); for (let i = 0; i < 30; i++) ve({ z: 1 }); s.virar({ x: 0, z: -90 }); for (let i = 0; i < 1500 && j.mov.nadando; i++) ve({ z: 1 }); expect(j.mov.nadando).toBe(false); for (let i = 0; i < 40; i++) ve({ z: 1 }) }
  expect(pior).toBeLessThan(.32)
  // cair do passeio para o canal e sair pela rampa
  j.mov.colocar({ x: 7, z: -57 }); s.virar({ x: 0, z: -57 }); s.esperar(3, { z: 1 }); expect(j.mov.nadando).toBe(true); s.seguir(() => !j.mov.nadando, 20)
})
test('nadar ao acaso não atravessa rocha nem prende; R volta', () => {
  for (const [x, y, z] of [[0, -4, 50], [0, -10, 20], [4, -14, -8], [-3, -15, -20], [0, -15, -43]]) for (let a = 0; a < 8; a++) {
    const s = partida(), { j, p } = s; j.mov.colocar({ x, y, z }); for (let i = 0; i < 300; i++) j.passo(1 / 60, { z: 1, subir: a % 3 === 0, descer: a % 3 === 1, correr: true }, a * Math.PI / 4)
    expect(p.y).toBeGreaterThan(P.altura(p.x, p.z) - .06); expect(p.y).toBeLessThan(P.TETO_NADO + .5); const q = { ...p }; for (let i = 0; i < 90; i++) j.passo(1 / 60, { z: 1 }, (a + 4) * Math.PI / 4); expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(1); j.passo(1 / 60, { voltar: true }); s.esperar(.6); expect(p.y).toBeGreaterThan(P.altura(p.x, p.z))
  }
})
test('medusa empurra sem castigo', () => {
  const s = partida(), { j, p } = s, m = P.MEDUSAS[2]; for (let i = 0; i < 60; i++) s.tick(); j.mov.colocar({ x: m.x + .5, y: j.medusas[2].y - .4, z: m.z }); s.tick(); expect(s.vistos).toContain('medusa'); s.esperar(.5); expect(Math.hypot(p.x - m.x, p.z - m.z)).toBeGreaterThan(m.r); expect(j.retorno).toBe(0)
})
