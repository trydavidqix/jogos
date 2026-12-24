import { beforeEach, describe, expect, test } from 'vitest'
import { JogoFase5 } from '../src/fase5/jogo.js'
import { AJUDA, Passeio, SAVE, achados, especial, missao, retomar } from '../src/fase5/ritmo.js'
import { ler, padrao } from '../src/conforto/regras.js'
import { CONCHINHAS, GOLPES, INICIO, LANTERNA, MOLINETE, OBSTACULOS, TORRE, VAOS, VOLTAS } from '../src/fase5/plano.js'

let dados
beforeEach(() => { dados = {}; globalThis.window = { localStorage: { getItem: (k) => dados[k] ?? null, setItem: (k, v) => { dados[k] = v } } } })
function abrir(mudar = {}) {
  const p = { ...padrao(), iniciado: true, ...mudar }, j = new JogoFase5(), v = new Passeio(j, p); j.eventos.length = 0
  const vistos = []; j.ouvir((e) => vistos.push(e.tipo))
  function passo(e = {}) { v.tempo(1 / 60); if (v.tela) return; j.passo(1 / 60, e, 0); v.observar(1 / 60); j.eventos.length = 0 }
  return { p, j, v, passo, vistos, esperar(t, e) { for (let i = 0; i < 60 * t; i++) passo(e) }, ate(f, e = () => ({}), t = 200) { for (let i = 0; i < 60 * t; i++) { if (f()) return; passo(e()) } throw Error(`parou em ${j.modo} s=${j.corrida.s}`) } }
}
const largar = ({ j, passo }) => { j.mov.colocar({ x: MOLINETE.x, z: MOLINETE.z + 2.2 }); passo({ agir: true }); passo({ saltar: true }); passo(); expect(j.modo).toBe('fuga') }
const riscos = [...OBSTACULOS, ...GOLPES.map((g) => ({ ...g, tipo: 'golpe' })), ...VAOS.map(([s, fim]) => ({ tipo: 'vao', s, fim }))].sort((a, b) => a.s - b.s)
function piloto(j) {
  const c = j.corrida, s = c.s, v = c.velocidade, r = riscos.find((a) => (a.fim ?? a.s) > s), l = riscos.find((a) => (a.fim ?? a.s) > s && !['saltar', 'deslizar'].includes(a.tipo))
  const d = (!l || l.tipo === 'vao' ? 0 : -Math.sign(l.lado) * 1.13) - c.lado - c.lateral * .06, e = { x: Math.abs(d) < .12 ? 0 : Math.sign(d) * (c.trecho.camera === 'frente' ? -1 : 1) }
  if (!r || !v) return e
  const falta = (r.s - s) / v; if (r.tipo === 'deslizar' && falta < .35) e.deslizar = true; if (r.tipo === 'saltar' && falta < .38 && j.mov.noChao) e.saltar = true
  if (r.tipo === 'vao') { if (falta > 0 && falta < .19 && j.mov.noChao) e.saltar = true; if (s > r.s - .5 && !j.mov.noChao && c.duplo && j.mov.vy < -2.05) e.saltar = true }
  return e
}
const naTorre = (a, ...feitos) => { largar(a); a.j.iniciarCorrida(9); a.j.corrida.s = 520; a.ate(() => a.j.modo === 'pe', () => piloto(a.j)); feitos.forEach((f) => a.j.feitos.add(f)); a.j.eventos.length = 0 }

test('o degrau 3 é o jogo original', () => expect(AJUDA[3]).toEqual(new JogoFase5().ritmo))
describe.each(['passeio', 'aventura', 'desafio'])('%s', (combate) => {
  test('a fuga inteira é possível sem nenhum tropeção', () => {
    const a = abrir({ combate }), { j, v, vistos } = a; largar(a); a.ate(() => j.modo === 'pe', () => piloto(j)); expect(vistos.filter((t) => t === 'agarra' || t === 'tropeca')).toEqual([]); expect(v.segredos).toEqual(expect.arrayContaining([2, 3, 4])); expect(v.sinal).toBe(false)
  })
})
test('ser apanhado duas vezes chama a raposa, ainda no tentáculo; a ajuda abranda', () => {
  const a = abrir({ combate: 'aventura' }), { j, v } = a; largar(a); a.ate(() => v.tela); expect(v.caidas).toBe(2); expect(v.tela).toBe('ajuda'); expect(j.agarrado.t).toBeGreaterThan(.74)
  v.ajuda(); expect(v.mensagem).toMatch(/\?$/); expect(j.ritmo).toBe(AJUDA[3]); v.ajuda(); expect(j.ritmo).toBe(AJUDA[1]); a.esperar(1); expect(j.modo).toBe('fuga')
})
test('na torre, quem só olha para a pinça recebe ajuda; quem pula não', () => {
  const a = abrir({ combate: 'aventura' }), { j, v } = a; naTorre(a, 'lanterna'); j.mov.colocar({ x: TORRE.x - 6, z: TORRE.z }); a.ate(() => v.tela, undefined, 60); expect(v.tela).toBe('ajuda'); v.ajuda(); v.ajuda(); expect(j.ritmo.presa).toBe(5); expect(j.modo).toBe('pe')
})
test('guarda e retoma a vila, a fuga e a torre, e recusa dados estragados', () => {
  const a = abrir(); a.j.mov.colocar(CONCHINHAS[0]); a.passo(); a.v.salvar(); let b = abrir(); expect(retomar(b.v, ler(SAVE))).toBe(true); expect(b.j.conchinhas.size).toBe(1); expect(b.v.tela).toBe('')
  largar(a); a.v.salvar(); a.ate(() => a.j.corrida.volta === 3, () => piloto(a.j)); a.v.salvar(); const f = ler(SAVE); b = abrir(); expect(retomar(b.v, f)).toBe(true); expect(b.v.tela).toBe('retomada'); expect(especial.retomada(b.v)).toContain('data-acao="voltar"')
  expect(b.j.modo).toBe('fuga'); expect(b.j.corrida.s).toBe(VOLTAS[3]); expect(b.j.tesouros).toEqual(a.j.tesouros); b.v.tela = ''; b.ate(() => b.j.modo === 'pe', () => piloto(b.j)); expect(b.vistos).not.toContain('agarra')
  const t = abrir(); naTorre(t, 'lanterna'); t.j.pisar(); t.v.salvar(); const s = ler(SAVE); b = abrir(); expect(retomar(b.v, s)).toBe(true); expect(b.j.pisadas).toBe(1); expect(b.j.objetivo.id).toBe('pinca'); expect(missao(b.v).i).toBe(3); b.esperar(3); expect(b.j.mov.pos.y).toBeCloseTo(TORRE.y, 1); expect(Math.hypot(b.j.polvo.x - TORRE.x, b.j.polvo.z - TORRE.z)).toBeGreaterThan(TORRE.r)
  t.j.pisar(); t.j.pisar(); t.v.salvar(); b = abrir(); expect(retomar(b.v, ler(SAVE))).toBe(true); b.esperar(7); expect(b.j.arco).toBe(1); expect(b.j.objetivo.id).toBe('arco')
  for (const ruim of [null, {}, { ...s, feitos: ['torre'] }, { ...s, pisadas: 3 }, { ...s, pisadas: '1' }, { ...s, volta: 12 }, { ...s, tesouros: [99] }, { ...s, pos: f.pos }, { ...f, pos: s.pos }, { ...f, volta: null }, { ...s, feitos: [...s.feitos, 'arco'] }]) { const x = abrir(); expect(retomar(x.v, ruim)).toBe(false); expect(x.j.modo).toBe('pe'); expect(x.j.mov.pos.z).toBe(INICIO.z) }
  b.v.recomecar(); expect(b.j.pisadas).toBe(0); expect(ler(SAVE).feitos).toEqual([])
})
test('oito descobertas, com a vila e a torre ao alcance', () => {
  const a = abrir(), { j, v, passo } = a; expect(achados).toHaveLength(8); for (const c of CONCHINHAS) { j.mov.colocar(c); passo() } expect(v.segredos).toEqual([0, 1])
  const t = abrir(); naTorre(t); t.j.mov.colocar({ x: TORRE.x - 11.8, z: TORRE.z - 1.5 }); t.passo(); expect(t.v.segredos).toContain(5); const u = abrir(); naTorre(u); u.esperar(1); expect(u.v.segredos).not.toContain(5); u.j.mov.colocar({ x: -41.24, z: -112.9 }); u.passo(); expect(u.v.segredos).toContain(5); expect(LANTERNA.z).toBeLessThan(TORRE.z)
})
