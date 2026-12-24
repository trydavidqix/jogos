import { beforeEach, expect, test } from 'vitest'
import { JogoFase2 } from '../src/fase2/jogo.js'
import { AJUDA, Passeio, SAVE, achados, especial, missao, retomar } from '../src/fase2/ritmo.js'
import { ler, padrao } from '../src/conforto/regras.js'
import { CLAREIRA, COGUMELOS, INICIO, LANTERNAS, NENUFARES, TOCO } from '../src/fase2/plano.js'

let dados
beforeEach(() => { dados = {}; globalThis.window = { localStorage: { getItem: (k) => dados[k] ?? null, setItem: (k, v) => { dados[k] = v } } } })
function abrir(mudar = {}) {
  const p = { ...padrao(), iniciado: true, ...mudar }, j = new JogoFase2(), v = new Passeio(j, p); j.eventos.length = 0
  function passo(e = {}) { v.tempo(1 / 60); if (v.tela) return; j.passo(1 / 60, { segurarSalto: !!e.saltar, ...e }, 0); v.observar(1 / 60); j.eventos.length = 0 }
  return { p, j, v, passo, esperar(t, e) { for (let i = 0; i < 60 * t; i++) passo(e) } }
}
const naFolha = (j, i) => { const a = NENUFARES[i]; j.mov.colocar({ x: a.x, z: a.z, y: a.y, rumo: Math.PI }); j.mov.folha = i; j.tocouFolha = true }

test('o degrau 3 é o jogo original; a folha espera mais e a pontaria perdoa mais no Passeio', () => {
  expect(AJUDA[3]).toEqual(new JogoFase2().ritmo)
  const espera = (combate) => { const { j, passo } = abrir({ combate }); j.lanternas = new Set([0, 1, 2]); naFolha(j, 1); let n = 0; while (!j.retorno && n++ < 900) passo(); return n / 60 }
  const [a, b, c] = ['passeio', 'aventura', 'desafio'].map(espera); expect(a).toBeGreaterThan(b * 1.8); expect(b).toBeGreaterThan(c); expect(c).toBeGreaterThan(1)
  for (let n = 0; n < 5; n++) {
    const acerta = (combate) => Array.from({ length: 41 }, (_, i) => {
      const { j } = abrir({ combate }), A = NENUFARES[n], B = NENUFARES[n + 1]; naFolha(j, n)
      j.mov.rumo = Math.atan2(B.x - A.x, B.z - A.z) + (i - 20) * .06; const m = j.mov.mirar(); return m && m.x === B.x && m.z === B.z
    }).filter(Boolean).length
    const [f, m, d] = ['passeio', 'aventura', 'desafio'].map(acerta); expect(f, 'folha ' + n).toBeGreaterThan(m); expect(m).toBeGreaterThan(d); expect(d).toBeGreaterThan(5)
  }
})

test('duas quedas na lagoa chamam a raposa, com pergunta, caminho e ajuda', () => {
  const { j, v, esperar } = abrir(); j.lanternas = new Set([0, 1, 2]); j.feitos.add('lanternas')
  function cair() { naFolha(j, 1); j.mov.colocar({ x: 5, z: -3, y: 1 }); j.tocouFolha = true; esperar(1.2) }
  cair(); expect(v.caidas).toBe(1); expect(v.tela).toBe(''); cair(); esperar(1); expect(v.tela).toBe('ajuda')
  v.ajuda(); expect(v.mensagem).toMatch(/\?$/); v.ajuda(); v.ajuda(); expect(j.ritmo).toBe(AJUDA[1])
  j.marcar('lagoa'); v.observar(1 / 60); expect(v.mensagem).toBe('Você tentou de novo e conseguiu!'); expect(j.ritmo).toBe(AJUDA[2])
})

test('voltar com R e cair no lago só a passear não contam como erro', () => {
  const { j, v, passo, esperar } = abrir()
  passo({ voltar: true }); esperar(1); passo({ voltar: true }); esperar(1); j.mov.colocar({ x: 5, z: -3, y: 1 }); esperar(1)
  expect(v.caidas).toBe(0); expect(v.tela).toBe('')
})

test('guarda e retoma, com a ponte já descida, e recusa dados estragados', () => {
  const a = abrir(); a.j.marcar('lanternas'); a.j.lanternas = new Set([0, 1, 2]); a.j.resinas.add(4); a.j.roda = 1; a.j.mov.colocar({ x: 0, z: 40 }); a.esperar(.4); a.v.salvar()
  const s = ler(SAVE), b = abrir(); expect(retomar(b.v, s)).toBe(true); expect(b.j.ponte).toBe(1); expect(b.j.lanternas.size).toBe(3); expect([...b.j.resinas]).toEqual([4]); expect(b.j.mov.pos.z).toBeCloseTo(40, 0)
  for (const ruim of [null, {}, { ...s, lanternas: [7] }, { ...s, resinas: 'x' }, { ...s, roda: null }, { ...s, roda: 4 }, { ...s, feitos: ['fim'] }, { ...s, pos: { ...s.pos, x: 900 } }]) { const c = abrir(); expect(retomar(c.v, ruim)).toBe(false); expect(c.j.mov.pos.z).toBe(INICIO.z) }
  b.v.recomecar(); expect(b.j.ponte).toBe(0); expect(ler(SAVE).feitos).toEqual([])
})

test('descobertas e missão em desenhos acompanham a fase', () => {
  const { j, v, esperar, passo } = abrir(); expect(achados).toHaveLength(8); expect(especial.caderno(v)).toContain(achados[2][1])
  j.mov.colocar({ x: CLAREIRA.x, z: CLAREIRA.z }); passo(); naFolha(j, 1); esperar(1.1); j.mov.colocar({ x: TOCO.x, z: TOCO.z, y: TOCO.y }); passo(); [0, 1, 2, 3, 4, 5].forEach((i) => j.resinas.add(i)); v.observar(.01)
  expect(v.segredos).toEqual(expect.arrayContaining([0, 1, 2, 3, 6]))
  const c = abrir(); expect(missao(c.v).i).toBe(0); LANTERNAS.forEach((_, i) => c.j.lanternas.add(i)); c.j.feitos.add('lanternas'); expect(missao(c.v).i).toBe(1); c.j.feitos.add('lagoa'); expect(missao(c.v)).toMatchObject({ i: 2, direcao: 'Espaço • No chapéu' }); expect(COGUMELOS).toHaveLength(3)
})
