import { expect, it } from 'vitest'
import { onda, Campo } from '../src/mar/ondas.js'
import { JogoMar } from '../src/mar/jogo.js'
import { PEIXES, ZONAS, BRILHOS, ILHAS, PEDIDOS, terra } from '../src/mar/plano.js'
import { retomar } from '../src/conforto/guia.js'
const dt = 1 / 60, sorteio = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647
const novo = (s) => new JogoMar(sorteio(s)), corre = (j, s, e = {}, r) => { for (let i = 0; i < s * 60; i++) { j.eventos.length = 0; j.passo(dt, typeof e === 'function' ? e(j) : e, r) } }
const por = (j, s, longe = 8) => { j.mov.colocar({ x: s.x, z: s.z - longe, rumo: 0 }) }
const juntar = (j, s, e, r, ate) => { const l = []; for (let i = 0; i < s * 60; i++) { j.eventos.length = 0; j.passo(dt, e(j, i), typeof r === 'function' ? r(j) : r); l.push(...j.eventos); if (ate?.(l)) break } return l }

it('o barco flutua e fica sempre à tona, mesmo com mar grosso', () => {
  const j = novo(); j.mov.colocar({ x: -10, z: 200, rumo: 0 }); let pior = 0
  corre(j, 40, () => { pior = Math.max(pior, j.mov.agua - j.mov.pos.y); return { z: 1, x: Math.sin(j.t * .4), correr: true } })
  expect(pior).toBeLessThan(.55); expect(Math.abs(j.mov.rola)).toBeLessThan(.63); expect(Number.isFinite(j.mov.pos.x)).toBe(true)
})
it('com vela o barco anda, sem vela abranda, e o leme vira para o lado da tecla', () => {
  const j = novo(); j.baleia.espera = 1e9; corre(j, 8, { z: 1, correr: true }); const v = j.mov.velocidade; expect(v).toBeGreaterThan(5); expect(v).toBeLessThan(13)
  const a = j.mov.angulo; corre(j, 1, { z: 1, x: 1 }); expect(Math.sin(j.mov.angulo - a)).toBeLessThan(-.2); corre(j, 14); expect(j.mov.velocidade).toBeLessThan(v * .5)
})
it('descer a onda acelera: a mesma vela dá velocidades diferentes na subida e na descida', () => {
  const j = novo(); j.baleia.espera = 1e9; j.mov.colocar({ x: -10, z: 150, rumo: .3 }); corre(j, 6, { z: 1 }); let a = 0, b = 99; corre(j, 12, () => { a = Math.max(a, j.mov.velocidade); b = Math.min(b, j.mov.velocidade); return { z: 1 } }); expect(a - b).toBeGreaterThan(1)
})
it('a água que reage é estável, espalha a onda e volta a acalmar', () => {
  const c = new Campo(); c.centrar(0, 0); c.empurrar(0, 0, 3, -60, 1 / 6); for (let i = 0; i < 90; i++) c.passo(dt)
  let m = 0; for (const h of c.h) m = Math.max(m, Math.abs(h)); expect(m).toBeGreaterThan(.02); expect(Math.abs(c.ler(7, 0))).toBeGreaterThan(.004)
  for (let i = 0; i < 2400; i++) c.passo(dt); m = 0; for (const h of c.h) m = Math.max(m, Math.abs(h)); expect(m).toBeLessThan(.05)
})
it('a grelha acompanha o barco sem apagar as ondas', () => {
  const c = new Campo(); c.centrar(0, 0); c.empurrar(4, 4, 3, 50, 1 / 6); c.passo(dt); const a = c.ler(4, 4); c.centrar(12, -9); expect(c.ler(4, 4)).toBeCloseTo(a, 5)
})
it('a baleia passa ao lado, levanta o barco com a onda e deixa um cardume onde mergulhou', () => {
  const j = novo(); j.mov.colocar({ x: -10, z: 120, rumo: 0 }); j.baleia.espera = 0; let perto = 99, sobe = 0; const l = juntar(j, 18, () => { if (j.baleia.ativa && j.baleia.pos.y > -5) perto = Math.min(perto, Math.hypot(j.baleia.pos.x - j.mov.pos.x, j.baleia.pos.z - j.mov.pos.z)); sobe = Math.max(sobe, j.campo.ler(j.mov.pos.x, j.mov.pos.z)); return { z: 1 } })
  for (const t of ['baleia', 'sopro', 'cauda', 'mergulhou']) expect(l.some((e) => e.tipo === t), t).toBe(true); expect(perto).toBeGreaterThan(8); expect(sobe).toBeGreaterThan(.12); expect(j.cardumes.some((s) => s.baleia)).toBe(true)
})
it('nenhum peixe, tesouro ou ponto de partida fica em terra, e todo peixe tem quem o pesque', () => {
  const j = novo(); for (const s of j.cardumes) expect(terra(s.x, s.z), s.zona).toBeGreaterThan(3); for (const b of BRILHOS) expect(terra(b.x, b.z), b.id).toBeGreaterThan(8); expect(j.mov.bloqueado(j.mov.pos.x, j.mov.pos.z)).toBe(false)
  for (const p of PEIXES) { const k = novo(); if (p.hora === 'tarde') k.esperar(); expect(k.especies(p.zona, p.modo).some((q) => q.id === p.id), p.id).toBe(true) }
})
it('bater na ilha não prende o barco nem o deixa entrar', () => {
  const j = novo(); j.baleia.espera = 1e9; const i = ILHAS[3]; j.mov.colocar({ x: i.x, z: i.z - i.r - 14, rumo: 0 }); corre(j, 8, { z: 1, correr: true }); expect(terra(j.mov.pos.x, j.mov.pos.z)).toBeGreaterThan(1); corre(j, 14, { z: 1, x: 1 }); expect(terra(j.mov.pos.x, j.mov.pos.z)).toBeGreaterThan(6)
})

/** Pesca como uma pessoa atenta: responde à mordida, puxa com cuidado e vai para o lado contrário. */
const pescador = (j) => { const f = j.pesca; if (f.fase === 'morde') return { puxar: f.t > .3 }; if (f.fase === 'luta') return { puxar: f.tensao < .72, x: -f.puxa }; return {} }
const comVara = (j, s) => { por(j, s); return juntar(j, 90, (j) => { const f = j.pesca; if (!f.fase) return { puxar: !f.antesF }; if (f.fase === 'carrega') { return { puxar: f.longe < Math.hypot(s.x - j.mov.pos.x, s.z - j.mov.pos.z) } } return pescador(j) }, (j) => Math.atan2(s.x - j.mov.pos.x, s.z - j.mov.pos.z), (l) => l.some((e) => e.tipo === 'pescou')) }
it('vara: apanha todas as espécies de vara com calma', () => {
  for (const p of PEIXES.filter((p) => p.modo === 'vara')) { const j = novo(11); j.baleia.espera = 1e9; if (p.hora === 'tarde') j.esperar(); const s = j.nascer(p.zona, 'vara'); s.especie = p.id; const l = comVara(j, s); expect(l.some((e) => e.tipo === 'pescou' && e.id === p.id), p.id).toBe(true) }
})
it('vara: puxar sempre com força rebenta a linha de um peixe grande; não reagir deixa-o fugir', () => {
  const j = novo(5), f = j.pesca; f.boia = { x: 0, z: 10 }; f.fisgar(PEIXES.find((p) => p.id === 'garoupa'), null, 10, (x) => { f.fase = x; f.t = 0 }); f.troca = 0; const l = juntar(j, 20, () => ({ puxar: true, x: f.puxa }), 0, (l) => l.some((e) => e.tipo === 'escapou' || e.tipo === 'pescou')); expect(l.some((e) => e.tipo === 'escapou')).toBe(true)
})
it('corso: só morde com o barco a andar', () => {
  const j = novo(9); j.baleia.espera = 1e9; const s = j.cardumes.find((s) => s.modo === 'corso'); j.pesca.trocar('corso'); por(j, s, 4); let l = juntar(j, 8, (j, i) => ({ puxar: i === 0 }), 0); expect(l.some((e) => e.tipo === 'mordida')).toBe(false)
  const k = novo(9); k.baleia.espera = 1e9; const q = k.cardumes.find((s) => s.modo === 'corso'); k.pesca.trocar('corso'); por(k, q, 30); l = juntar(k, 120, (j, i) => (j.pesca.fase === 'luta' ? pescador(j) : { z: 1, puxar: i === 0, x: Math.max(-1, Math.min(1, -2 * Math.sin(Math.atan2(q.x - j.mov.pos.x, q.z - j.mov.pos.z) - j.mov.angulo))) }), 0, (l) => l.some((e) => e.tipo === 'pescou')); expect(l.some((e) => e.tipo === 'pescou' && e.modo === 'corso')).toBe(true)
})
const comRede = (j, s) => { por(j, s); j.pesca.trocar('rede'); return juntar(j, 12, (j) => { const f = j.pesca; if (!f.fase) return { puxar: !f.antesF }; if (f.fase === 'mira') return { puxar: f.longe < Math.hypot(s.x - j.mov.pos.x, s.z - j.mov.pos.z) - .2 }; return { puxar: f.fase === 'puxarede' } }, (j) => Math.atan2(s.x - j.mov.pos.x, s.z - j.mov.pos.z), (l) => l.some((e) => e.tipo === 'pescou')) }
it('rede: em cheio traz quatro ou mais; longe do cardume vem vazia', () => {
  const j = novo(); j.baleia.espera = 1e9; const l = comRede(j, j.cardumes.find((s) => s.zona === 'porto' && s.modo === 'rede')); expect(l.find((e) => e.tipo === 'pescou').n).toBeGreaterThan(3)
  const k = novo(); k.pesca.trocar('rede'); k.mov.colocar({ x: 0, z: 320, rumo: 0 }); expect(juntar(k, 3, (j, i) => ({ puxar: i < 20 }), 0).some((e) => e.tipo === 'vazia')).toBe(true)
})
const comGancho = (j, b) => { j.mov.colocar({ x: b.x, z: b.z, rumo: 0 }); j.pesca.trocar('gancho'); return juntar(j, 40, (j) => { const f = j.pesca; return { puxar: f.fase === 'gancho' ? f.fundo + f.vf * .22 < f.meta : !f.antesF } }, 0, (l) => l.some((e) => e.tipo === 'tesouro')) }
it('gancho: tira os quatro tesouros', () => { const j = novo(); j.baleia.espera = 1e9; for (const b of BRILHOS) expect(comGancho(j, b).some((e) => e.tipo === 'tesouro' && e.id === b.id), b.id).toBe(true); expect(j.tesouros.size).toBe(4) })
it('os seis recados do porto cumprem-se na mesma partida', () => {
  const j = novo(3); j.baleia.espera = 1e9; const s = (m, z) => j.cardumes.find((s) => s.modo === m && s.zona === z && !s.baleia), falta = () => j.pedido?.id
  comRede(j, s('rede', 'porto')); expect(falta()).toBe('gaivotas'); j.pesca.trocar('vara'); comVara(j, s('vara', 'porto')); expect(falta()).toBe('brilho'); comGancho(j, BRILHOS[0]); expect(falta()).toBe('corrida')
  const q = s('corso', 'largo'); j.pesca.trocar('corso'); por(j, q, 30); juntar(j, 120, (j, i) => (j.pesca.fase === 'luta' ? pescador(j) : { z: 1, puxar: !j.pesca.fase && !j.pesca.antesF, x: Math.max(-1, Math.min(1, -2 * Math.sin(Math.atan2(q.x - j.mov.pos.x, q.z - j.mov.pos.z) - j.mov.angulo))) }), 0, (l) => l.some((e) => e.tipo === 'pescou')); expect(falta()).toBe('roxo')
  j.pesca.trocar('vara'); expect(j.esperar()).toBe(true); corre(j, 6); comVara(j, j.cardumes.find((s) => s.especie === 'aurora')); expect(falta()).toBe('baleia')
  j.pesca.trocar('vara'); j.mov.colocar({ x: 30, z: 40, rumo: 0 }); j.baleia.espera = 0; juntar(j, 20, () => ({}), 0, (l) => l.some((e) => e.tipo === 'mergulhou')); const b = j.cardumes.find((s) => s.baleia); expect(b).toBeTruthy()
  if (b.modo === 'vara') comVara(j, b); else comRede(j, b); expect(j.terminada).toBe(true); expect(j.feitos.size).toBe(PEDIDOS.length)
})
it('grava e retoma no mesmo ponto; dados estranhos são recusados', () => {
  const j = novo(); j.album.sardinha = { n: 3, maior: 17 }; j.feitos.add('balaio'); const d = JSON.parse(JSON.stringify({ feitos: [...j.feitos], ...j.estado() })), k = novo(4); expect(k.repor(d)).toBe(true); expect(k.album).toEqual(j.album); expect(k.pedido.id).toBe('gaivotas')
  expect(novo().repor({ ...d, album: { tubarao: { n: 1, maior: 2 } } })).toBe(false); expect(novo().repor({ ...d, feitos: ['x'] })).toBe(false)
})
