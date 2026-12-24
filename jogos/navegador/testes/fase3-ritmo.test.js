import { beforeEach, expect, test } from 'vitest'
import { JogoFase3 } from '../src/fase3/jogo.js'
import { AJUDA, Passeio, SAVE, achados, especial, missao, retomar } from '../src/fase3/ritmo.js'
import { ler, padrao } from '../src/conforto/regras.js'
import { ALTAR, INICIO, MEDUSAS, MIUDAS, TANQUE } from '../src/fase3/plano.js'

let dados
beforeEach(() => { dados = {}; globalThis.window = { localStorage: { getItem: (k) => dados[k] ?? null, setItem: (k, v) => { dados[k] = v } } } })
function abrir(mudar = {}) {
  const p = { ...padrao(), iniciado: true, ...mudar }, j = new JogoFase3(), v = new Passeio(j, p); j.eventos.length = 0
  function passo(e = {}) { v.tempo(1 / 60); if (v.tela) return; j.passo(1 / 60, e, 0); v.observar(1 / 60); j.eventos.length = 0 }
  return { p, j, v, passo, esperar(t, e) { for (let i = 0; i < 60 * t; i++) passo(e) } }
}
const noAltar = (j) => { j.perolas = new Set(['nacar', 'fogo']); j.portao = 1; ['nacar', 'fogo', 'portao', 'raia'].forEach((x) => j.feitos.add(x)); j.mascaras.forEach((m) => m.encher()); j.altar.ativo = true; j.mov.colocar({ x: 0, z: ALTAR.z + 2.2 }) }

test('o degrau 3 é o jogo original, com a faixa do altar no mesmo sítio', () => {
  const j = new JogoFase3(); expect(AJUDA[3]).toEqual(j.ritmo); expect(j.altar.faixa[0]).toBeCloseTo(2.2, 6); expect(j.altar.faixa[1]).toBeCloseTo(2.2 + 70 * Math.PI / 180, 6)
})
test('quem reage tarde ou cedo acerta mais no Passeio, e a faixa cabe sempre na volta', () => {
  const acertos = (combate) => { let n = 0; for (let k = 0; k < 40; k++) { const { j, passo } = abrir({ combate }); noAltar(j); passo(); j.altar.angulo = 2.2 + 35 * Math.PI / 180 + (k - 20) * .06; passo({ agir: true }); n += j.altar.voltas } return n }
  const [a, b, c] = ['passeio', 'aventura', 'desafio'].map(acertos); expect(a).toBeGreaterThan(b); expect(b).toBeGreaterThan(c); expect(c).toBeGreaterThan(5)
  for (const r of AJUDA.slice(1)) for (const voltas of [0, 1, 2, 3]) { const { j } = abrir(); j.ritmo = r; j.altar.voltas = voltas; j.medirFaixa(); expect(j.altar.faixa[0]).toBeGreaterThan(0); expect(j.altar.faixa[1]).toBeLessThan(2 * Math.PI) }
})
test('dois erros no altar chamam a raposa; a terceira ajuda alarga o dourado', () => {
  const { j, v, passo, esperar } = abrir(); noAltar(j); passo()
  for (let k = 0; k < 2; k++) { j.altar.angulo = .5; j.altar.trava = 0; passo({ agir: true }); passo() } expect(v.caidas).toBe(2); esperar(1); expect(v.tela).toBe('ajuda')
  const l = () => j.altar.faixa[1] - j.altar.faixa[0]; passo(); const antes = l(); v.ajuda(); expect(v.mensagem).toMatch(/\?$/); v.ajuda(); v.ajuda(); passo(); expect(l()).toBeGreaterThan(antes * 1.5)
})
test('a ajuda também abre a nado, parado; um encontrão repetido conta uma vez', () => {
  const { j, v, esperar } = abrir(); j.perolas.add('nacar'); j.feitos.add('nacar')
  const bater = () => { const m = MEDUSAS[2]; j.medusas[2].pausa = 0; j.mov.colocar({ x: m.x + .3, y: j.medusas[2].y - .4, z: m.z }); esperar(.1) }
  bater(); bater(); expect(v.caidas).toBe(1); esperar(4.5); bater(); expect(v.caidas).toBe(2); esperar(3); expect(j.mov.nadando).toBe(true); expect(v.tela).toBe('ajuda')
  const c = abrir(); c.passo({ voltar: true }); c.esperar(1); c.passo({ voltar: true }); c.esperar(1); expect(c.v.caidas).toBe(0)
})
test('guarda e retoma a nado e na sala, e recusa dados estragados', () => {
  const a = abrir(); a.j.miudas.add(3); a.j.mov.colocar({ x: 0, y: -9, z: 30 }); a.esperar(1); a.v.salvar(); const b = abrir(); expect(retomar(b.v, ler(SAVE))).toBe(true); expect(b.j.mov.pos.y).toBeCloseTo(-9, 0); expect(b.j.mov.nadando).toBe(true)
  noAltar(a.j); a.j.altar.voltas = 2; a.esperar(1); a.v.salvar(); const s = ler(SAVE), c = abrir(); expect(retomar(c.v, s)).toBe(true)
  expect(c.j.limpos).toBe(true); expect(c.j.altar).toMatchObject({ ativo: true, voltas: 2 }); expect(c.j.portao).toBe(1); expect(c.j.mov.noChao).toBe(true); expect(missao(c.v).i).toBe(4)
  for (const ruim of [null, {}, { ...s, perolas: ['fogo'] }, { ...s, perolas: null }, { ...s, limpos: [0, 0, 1] }, { ...s, limpos: [0] }, { ...s, miudas: [99] }, { ...s, feitos: ['fim'] }, { ...s, feitos: ['nacar', 'fogo'] }, { ...s, pos: { ...s.pos, x: 900 } }]) { const d = abrir(); expect(retomar(d.v, ruim)).toBe(false); expect(d.j.mov.pos.z).toBe(INICIO.z) }
  c.v.recomecar(); expect(c.j.limpeza).toEqual([0, 0, 0]); expect(ler(SAVE).feitos).toEqual([])
})
test('descobertas ao alcance de quem explora', () => {
  const { j, v, passo, esperar } = abrir(); expect(achados).toHaveLength(8); expect(especial.caderno(v)).toContain(achados[2][1])
  j.mov.colocar({ x: 0, y: -2, z: 20 }); passo(); const m = MEDUSAS[4]; j.mov.colocar({ x: m.x + m.r + 1.2, y: j.medusas[4].y, z: m.z }); passo(); j.mov.colocar({ x: .2, y: -13.5, z: -11.7 }); passo(); j.mov.colocar({ x: 0, y: -19.4, z: -23 }); passo()
  j.mov.colocar({ x: TANQUE.x + TANQUE.r + 1, z: TANQUE.z }); passo(); MIUDAS.slice(0, 6).forEach((_, i) => j.miudas.add(i)); esperar(.1); expect([...v.segredos].sort()).toEqual([0, 1, 2, 3, 4, 5, 6])
})
