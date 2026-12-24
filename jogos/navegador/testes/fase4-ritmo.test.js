import { beforeEach, expect, test } from 'vitest'
import { JogoFase4 } from '../src/fase4/jogo.js'
import { Canais } from '../src/fase4/canais.js'
import { AJUDA, Passeio, SAVE, achados, especial, missao, retomar } from '../src/fase4/ritmo.js'
import { ler, padrao } from '../src/conforto/regras.js'
import { CATAVENTOS, CONCHAS, INICIO, MOVEIS, NASCENTE, PORTA_SUL } from '../src/fase4/plano.js'

let dados
beforeEach(() => { dados = {}; globalThis.window = { localStorage: { getItem: (k) => dados[k] ?? null, setItem: (k, v) => { dados[k] = v } } } })
function abrir(mudar = {}) {
  const p = { ...padrao(), iniciado: true, ...mudar }, j = new JogoFase4(), v = new Passeio(j, p); j.eventos.length = 0
  function passo(e = {}) { v.tempo(1 / 60); if (v.tela) return; j.passo(1 / 60, e, 0); v.observar(1 / 60); j.eventos.length = 0 }
  return { p, j, v, passo, esperar(t, e) { for (let i = 0; i < 60 * t; i++) passo(e) } }
}
const embarcar = ({ j, passo }) => { j.mov.colocar({ ...PORTA_SUL, z: PORTA_SUL.z + 1.8 }); for (let i = 0; i < 12; i++) passo({ z: 1, correr: true }); expect(j.mov.velocidade).toBeGreaterThan(1); passo({ z: 1, agir: true }); passo(); expect(j.modo).toBe('aviao') }
const naPraia = (j, pos) => { ['aviao', 'cozinha', 'praia', 'pa'].forEach((f) => j.feitos.add(f)); j.trem.entregues = 3; j.pas = j.porta = 1; j.mov.colocar(pos) }

test('o degrau 3 é o jogo original', () => expect(AJUDA[3]).toEqual(new JogoFase4().ritmo))
test('sem ajuda nenhuma o trem anda sempre no Passeio e pára nos outros', () => {
  const v = ['passeio', 'aventura', 'desafio'].map((combate) => { const a = abrir({ combate }); embarcar(a); a.j.tracas.forEach((q) => { q.duracao = 0 }); a.j.tracas.push({ ...a.j.tracas[0], id: 9 }); a.passo(); a.passo(); return a.j.trem.velocidade })
  expect(v[0]).toBeCloseTo(.4); expect(v[1]).toBe(0); expect(v[2]).toBe(0)
  const chega = ['passeio', 'aventura', 'desafio'].map((combate) => { const a = abrir({ combate }); embarcar(a); return a.j.tracas[0].duracao }); expect(chega[0]).toBeGreaterThan(chega[1]); expect(chega[1]).toBeGreaterThan(chega[2])
})
test('trem preso duas vezes chama a raposa em pleno voo', () => {
  const a = abrir(), { j, v } = a; embarcar(a)
  for (let k = 0; k < 2; k++) { j.tracas = [0, 1, 2].map((i) => ({ x: 300, y: 9, z: 0, id: i, rumo: 0, estado: 'voa', carro: 1, t: 0, origem: { x: 300, y: 9, z: 0 }, duracao: .1 + i * .1 })); a.esperar(.5) }
  expect(v.caidas).toBe(2); a.esperar(1); expect(v.tela).toBe('ajuda'); v.ajuda(); expect(v.mensagem).toMatch(/\?$/); v.ajuda(); expect(j.ritmo).toBe(AJUDA[1])
})
test('a areia cavada volta igual e a água chega de novo; texto estragado é recusado', () => {
  const c = new Canais(); for (let x = NASCENTE.x; x < 2; x += .2) c.cavar(x, -23.5, 1.1, .4); c.passo(20); const s = c.guardar(), d = new Canais(); expect(s.length).toBeLessThan(5000); expect(d.repor(s)).toBe(true)
  c.cava.forEach((h, k) => { if (Math.abs(h - d.cava[k]) > .013) throw Error(`célula ${k}: ${h} e ${d.cava[k]}`) }); expect(new Set(d.abertos).size).toBe(d.abertos.length)
  d.passo(20); expect(d.nivel(1, -23.5)).not.toBeNull(); for (const r of [null, '', 'abc', s + '.', '(99999)', s.replace('(', '['), '(-3)']) expect(new Canais().repor(r)).toBe(false)
})
test('guarda e retoma a trilha, o voo e a praia, e recusa dados estragados', () => {
  const a = abrir(); a.j.mov.colocar({ x: 0, z: 50 }); a.j.cataventos.add(1); a.esperar(1); a.v.salvar(); const b = abrir(); expect(retomar(b.v, ler(SAVE))).toBe(true); expect(b.j.mov.pos.z).toBeCloseTo(50, 0)
  embarcar(a); a.j.trem.entregues = 2; a.v.salvar(); const c = abrir(); expect(retomar(c.v, ler(SAVE))).toBe(true); expect(c.j.modo).toBe('aviao'); expect(c.j.trem.entregues).toBe(2); expect(c.j.tracas).toHaveLength(4)
  naPraia(a.j, { x: NASCENTE.x + 1, z: NASCENTE.z }); a.esperar(1.5, { agir: true }); a.j.conchas[0] = 1; expect(a.j.feitos.has('nascente')).toBe(true); a.v.salvar(); const s = ler(SAVE), d = abrir(); expect(retomar(d.v, s)).toBe(true)
  expect(d.j.conchas).toEqual([1, 0, 0]); expect(d.j.objetivo.id).toBe('concha'); expect(d.j.objetivo.x).toBe(CONCHAS[1].x); expect(missao(d.v).i).toBe(3); d.esperar(1); expect(d.j.mov.pos.y).toBeGreaterThan(1)
  for (const ruim of [null, {}, { ...s, feitos: ['pa'] }, { ...s, feitos: [...s.feitos, 'roda'] }, { ...s, entregues: 1 }, { ...s, conchas: [7] }, { ...s, areia: 'zz' }, { ...s, areia: undefined }, { ...s, pos: { ...s.pos, y: 40 } }]) { const x = abrir(); expect(retomar(x.v, ruim)).toBe(false); expect(x.j.mov.pos.z).toBe(INICIO.z) }
  d.v.recomecar(); expect(d.j.conchas).toEqual([0, 0, 0]); expect(ler(SAVE).feitos).toEqual([])
})
test('descobertas ao alcance de quem explora, no chão e no ar', () => {
  const a = abrir(), { j, v, passo } = a; expect(achados).toHaveLength(8); expect(especial.caderno(v)).toContain(achados[2][1])
  j.mov.colocar(CATAVENTOS[0]); passo(); embarcar(a); Object.assign(j.aviao, { x: MOVEIS.mesa.x, y: 3.6, z: MOVEIS.mesa.z }); passo(); Object.assign(j.aviao, { x: 292, y: 19, z: -20 }); passo()
  naPraia(j, { x: 0, z: -56 }); j.conchas[1] = 1; passo(); expect(j.mov.molhado).toBe(true); expect([...v.segredos].sort()).toEqual([0, 1, 2, 3, 5, 6])
})
test('a dica do voo só aparece com o trem travado muito tempo', () => {
  const a = abrir(), { j, v } = a; embarcar(a); j.tracas.length = 0; for (let i = 0; i < 40 * 60; i++) { j.trem.s = 0; j.tracas.length = 0; a.passo() }
  expect(v.sinal).toBe(false)
  for (let i = 0; i < 31 * 60; i++) { j.trem.s = 0; j.tracas = [{ x: 300, y: 9, z: 0, id: 1, rumo: 0, estado: 'pousa', carro: 1, t: 1, origem: { x: 300, y: 9, z: 0 }, duracao: 1 }]; a.passo() }
  expect(v.sinal).toBe(true)
})
test('quem não consegue acertar nas traças recebe ajuda sem ter de a pedir', () => {
  const a = abrir({ combate: 'aventura' }), { j, v } = a; embarcar(a); for (let i = 0; i < 150 * 60 && !v.tela; i++) a.passo()
  expect(v.tela).toBe('ajuda'); expect(j.trem.velocidade).toBe(0); v.ajuda(); v.ajuda(); a.passo(); expect(j.trem.velocidade).toBeGreaterThan(.3)
})
