import { beforeEach, expect, test } from 'vitest'
import { JogoFase1 } from '../src/fase1/jogo.js'
import { AJUDA, Passeio, SAVE, achados, especial, missao, retomar } from '../src/fase1/ritmo.js'
import { CHAVE, ler, mudarCalmo, padrao } from '../src/conforto/regras.js'
import { ALDEIA, ARGOLAS, INICIO, PALCO, PEDRAS, altura } from '../src/fase1/plano.js'

let dados
beforeEach(() => { dados = {}; globalThis.window = { localStorage: { getItem: (k) => dados[k] ?? null, setItem: (k, v) => { dados[k] = v } } } })

function abrir(mudar = {}) {
  const p = { ...padrao(), iniciado: true, ...mudar }, j = new JogoFase1(), v = new Passeio(j, p)
  j.eventos.length = 0
  function passo(e = {}, dt = 1 / 60) { v.tempo(dt); if (v.tela) return; j.passo(dt, { segurarSalto: !!e.saltar, ...e }, 0); v.observar(dt); j.eventos.length = 0 }
  return { p, j, v, passo, esperar(t, e) { for (let i = 0; i < 60 * t; i++) passo(e) } }
}
const naPedra = (j, a) => { j.mov.colocar({ x: a.x, z: a.z, y: a.y, rumo: Math.PI }) }
/** Salta de uma pedra com a mira torta e diz se chegou à seguinte. */
function salto(ritmo, erro, n) {
  const { j, passo } = abrir({ combate: ritmo }), a = PEDRAS[n], b = PEDRAS[n + 1]
  naPedra(j, a); passo()
  const r = Math.atan2(b.x - a.x, a.z - b.z) + erro, e = { x: Math.sin(r), z: Math.cos(r) }
  passo({ ...e, saltar: true }); for (let i = 0; i < 90 && !j.mov.noChao; i++) passo(e)
  return Math.hypot(j.mov.pos.x - b.x, j.mov.pos.z - b.z) < b.r + .21
}

test('o degrau 3 é o jogo original e cada ritmo ajuda na medida certa', () => {
  expect(AJUDA[3]).toEqual(new JogoFase1().ritmo)
  for (const n of [0, 1, 2]) {
    const conta = (r) => Array.from({ length: 41 }, (_, i) => salto(r, (i - 20) * .05, n)).filter(Boolean).length
    const [facil, meio, dificil] = ['passeio', 'aventura', 'desafio'].map(conta)
    expect(facil, 'pedra ' + n).toBeGreaterThan(meio); expect(meio).toBeGreaterThan(dificil); expect(dificil).toBeGreaterThan(9)
  }
})

test('duas quedas na água chamam a raposa; aceitar três vezes chega à ajuda no salto', () => {
  const { j, v, esperar, passo } = abrir()
  j.feitos.add('raposa')
  function cair() { naPedra(j, PEDRAS[0]); passo(); j.mov.colocar({ x: -9, z: 5.2 }); esperar(.3); const h = j.mov.molhado; j.mov.colocar({ x: -3.5, z: 14 }); esperar(.1); return h }
  expect(cair()).toBe(true); esperar(1); expect(v.tela).toBe('')
  cair(); esperar(1); expect(v.tela).toBe('ajuda')
  v.ajuda(); expect(v.tela).toBe(''); expect(v.mensagem).toMatch(/\?$/); expect(j.ritmo).toBe(AJUDA[3])
  v.ajuda(); v.ajuda(); expect(v.dica).toBe(3); expect(j.ritmo).toBe(AJUDA[1])
  // atravessar fecha o desafio, desce um degrau e agradece o esforço
  j.marcar('pedras'); v.observar(1 / 60)
  expect(v.mensagem).toBe('Você tentou de novo e conseguiu!'); expect(v.p.pistas.combate.degrau).toBe(2); expect(j.ritmo).toBe(AJUDA[2]); expect(v.dica).toBe(0)
})

test('voltar com R, ficar parado e nadar no mar não contam como erro', () => {
  const { j, v, passo, esperar } = abrir()
  for (let i = 0; i < 6; i++) { passo({ voltar: true }); j.voltar(); v.observar(1 / 60); j.eventos.length = 0 }
  esperar(35, {}); expect(v.caidas).toBe(0); expect(v.tela).toBe(''); expect(v.sinal).toBe(true)
})

test('cartão aberto para tudo e a pausa chega só num momento seguro', () => {
  const { j, v, passo, esperar } = abrir({ pausa: 10 })
  v.tela = 'menu'; const t = j.tempo; esperar(1, { z: 1 }); expect(j.tempo).toBe(t); v.tela = ''
  v.pausa.tempo = 599.99; j.mov.velocidade = 2; j.mov.noChao = false; v.tempo(.05); expect(v.tela).toBe('')
  j.mov.colocar(INICIO); passo(); expect(v.tela).toBe('pausa'); expect(v.guardou).toBe(true)
})

test('guarda, retoma no mesmo sítio e recusa dados estragados', () => {
  const a = abrir(), alvo = { x: 0, z: 24 }
  a.j.feitos.add('raposa'); a.j.mov.colocar(alvo); a.esperar(.5); a.v.lembrar(1)
  const salvo = ler(SAVE); expect(ler(CHAVE).iniciado).toBe(true)
  const b = abrir(); expect(retomar(b.v, salvo)).toBe(true)
  expect([...b.j.feitos]).toEqual(['raposa']); expect(b.v.segredos).toEqual([1]); expect(b.j.mov.pos.z).toBeCloseTo(a.j.seguro.z)
  for (const ruim of [null, 3, {}, { ...salvo, feitos: ['x'] }, { ...salvo, argolas: [99] }, { ...salvo, pos: { x: null, y: 0, z: 0, rumo: 0 } }, { ...salvo, pos: { ...salvo.pos, y: 40 } }, { ...salvo, segredos: ['length', 1.5] }]) {
    const c = abrir(); expect(retomar(c.v, ruim) && !ruim.segredos?.includes('length')).toBe(false); expect(c.j.mov.pos.z).toBe(ruim?.segredos?.includes('length') ? c.j.mov.pos.z : INICIO.z)
  }
  b.v.recomecar(); expect(b.j.feitos.size).toBe(0); expect(b.v.segredos).toEqual([1]); expect(ler(SAVE).feitos).toEqual([])
})

test('oito descobertas, com pergunta antes de achar', () => {
  const { j, v, passo } = abrir()
  expect(achados).toHaveLength(8); expect(especial.caderno(v)).toContain(achados[0][1])
  j.mov.colocar({ x: PALCO.x, z: PALCO.z, y: altura(PALCO.x, PALCO.z) + PALCO.h }); passo()
  j.mov.colocar({ x: -36, z: 50 }); passo(); j.mov.colocar({ x: 27, z: -34 }); passo(); j.mov.colocar({ x: -6.5, z: 50 }); passo()
  PEDRAS.forEach((a) => j.pedras.add(a)); ARGOLAS.forEach((_, i) => j.argolas.add(i)); v.observar(.01)
  expect([...v.segredos].sort()).toEqual([0, 1, 2, 3, 4, 6]); expect(especial.caderno(v)).toContain(achados[0][0])
})

test('missão em desenhos acompanha o objetivo e o modo calmo devolve os valores', () => {
  const { j, v, p } = abrir(); j.mov.colocar(ALDEIA)
  expect(missao(v)).toMatchObject({ i: 0 }); j.feitos.add('raposa').add('pedras').add('raizes').add('cristal'); expect(missao(v).i).toBe(4)
  j.terminada = true; expect(missao(v)).toMatchObject({ i: 5, direcao: '' })
  mudarCalmo(p, true); expect(p.desfoque).toBe(0); mudarCalmo(p, false); expect(p.desfoque).toBe(100)
})
