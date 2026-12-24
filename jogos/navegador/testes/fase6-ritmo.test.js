import { beforeEach, describe, expect, test } from 'vitest'
import { JogoFase6, resolver, sugestao } from '../src/fase6/jogo.js'
import { AJUDA, Passeio, SAVE, achados, missao, retomar } from '../src/fase6/ritmo.js'
import { sonsDaFeira } from '../src/fase6/sons.js'
import { ler, padrao } from '../src/conforto/regras.js'
import { ARCO, BANCA, BOTAS, CENOURAS, INICIO, LARGADA, ROTA, SINO, destinos } from '../src/fase6/plano.js'

let dados
beforeEach(() => { dados = {}; globalThis.window = { localStorage: { getItem: (k) => dados[k] ?? null, setItem: (k, v) => { dados[k] = v } } } })
function abrir(mudar = {}) {
  const p = { ...padrao(), iniciado: true, ...mudar }, j = new JogoFase6(), v = new Passeio(j, p), vistos = []
  function passo(e = {}) { v.tempo(1 / 60); if (v.tela) return; j.passo(1 / 60, e); v.observar(1 / 60); vistos.push(...j.eventos) }
  const a = { p, j, v, passo, vistos, esperar(t, e) { for (let i = 0; i < 60 * t; i++) passo(e) },
    ate(f, e = () => ({}), t = 60) { for (let i = 0; i < 60 * t; i++) { if (f()) return; passo(e(i)) } throw Error(`parou em ${j.modo} ${j.chefe.fase} tela=${v.tela}`) },
    andar(z) { a.ate(() => j.mov.pos.z <= z, () => ({ z: 1, correr: true })); a.esperar(.5) },
    mesa() { a.andar(9.5); passo({ agir: true }); expect(j.modo).toBe('mesa') },
    saltar(i) { passo({ casa: i }); a.ate(() => !j.salto) },
    vencer() { for (let n = 0; n < 20 && j.modo === 'mesa' && !j.saida; n++) a.saltar(sugestao(j)); a.ate(() => j.modo === 'rua') },
    gatos() { a.andar(-8.2); passo({ agir: true }); expect(j.modo).toBe('gatos') },
    encher() { while (j.modo === 'gatos') { passo({ dica: true }); passo({ confirmar: true }) } },
    arena() { for (let k = 0; k < 3; k++) { a.encher(); passo({ agir: true }) } a.ate(() => j.modo === 'luta', () => ({ z: 1 })) },
    pisar() {
      const n = j.pisadas, b = j.chefe, d = (r = 0) => { const x = b.x - j.mov.pos.x, z = b.z - j.mov.pos.z, l = Math.hypot(x, z); return l < r ? {} : { x: x / l, z: -z / l } }
      a.ate(() => b.fase === 'ajoelhado', () => b.fase === 'aviso' || b.fase === 'investida' ? { x: j.mov.pos.x > 0 ? -1 : 1, correr: true } : {}); a.esperar(.5); a.ate(() => Math.hypot(b.x - j.mov.pos.x, b.z - j.mov.pos.z) < 1.1, () => ({ ...d(), correr: true }), 4); a.esperar(.2); passo({ saltar: true, ...d() })
      for (let i = 0; i < 80; i++) passo(i < 30 ? d(.35) : {}); expect(j.pisadas).toBe(n + 1)
    } }
  return a
}

test('o degrau 3 é o jogo original', () => expect(AJUDA[3]).toEqual(new JogoFase6().ritmo))
test.each(['passeio', 'aventura', 'desafio'])('%s: do portão ao arco só por comandos', (combate) => {
  const a = abrir({ combate }), { j, v } = a; a.mesa(); a.vencer(); a.gatos(); a.arena(); for (let i = 0; i < 3; i++) a.pisar()
  a.ate(() => j.arco === 1); expect(j.objetivo.id).toBe('arco'); expect(v.segredos).toContain(1); a.ate(() => Math.abs(j.mov.pos.x) < .3, () => ({ x: -Math.sign(j.mov.pos.x) }))
  a.ate(() => j.mov.pos.z < -29.5, () => ({ z: 1 })); a.passo({ agir: true }); expect(j.terminada).toBe(true); expect(missao(v).i).toBe(4); expect(ler(SAVE).pos).toBe(null)
})
test('esbarrar duas vezes chama a raposa; ajuda pergunta, mostra e joga junto', () => {
  const a = abrir(), { j, v } = a; a.mesa(); a.saltar(15); a.saltar(12); expect(j.indice).toBe(LARGADA); expect(v.tela).toBe('')
  let n = 7; a.ate(() => v.tela, (i) => { if (j.salto || i % 60) return {}; const l = destinos(j.indice), vai = l.filter((k) => !CENOURAS.includes(k)); n = n * 73 % 101; return { casa: l.find((k) => k === j.aviso || k === j.rival) ?? vai[n % vai.length] } }); expect(v.tela).toBe('ajuda'); expect(v.caidas).toBe(2)
  v.ajuda(); expect(v.mensagem).toMatch(/\?$/); expect(j.guia).toBe(false); v.ajuda(); expect(j.ritmo).toBe(AJUDA[1]); v.ajuda(); expect(j.guia).toBe(true)
  for (let n = 0; n < 20 && !j.saida; n++) { a.passo({ confirmar: true }); a.ate(() => !j.salto) }
  a.ate(() => j.modo === 'rua'); expect(v.mensagem).toBe('Você tentou de novo e conseguiu!'); expect(j.guia).toBe(false)
})
test('no ritmo leve, esbarrar nunca deixa o tabuleiro sem saída', () => {
  for (let i = 0; i < 25; i++) for (let t = 0; t < ROTA.length; t++) for (let m = 0; m < 8; m++) {
    const j = new JogoFase6(); j.indice = i; j.turno = t; j.cenouras = new Set(CENOURAS.filter((_, k) => m >> k & 1)); expect(destinos(i)).toContain(sugestao(j))
  }
  const a = abrir({ combate: 'passeio' }), { j } = a; a.mesa(); a.saltar(15); a.saltar(12); expect(j.indice).not.toBe(LARGADA); a.vencer(); expect(j.feitos.has('sino')).toBe(true)
})
test('caixa sem saída conta como erro uma vez; jogar junto desfaz só o que é preciso', () => {
  const a = abrir(), { j, v, passo } = a; a.mesa(); a.vencer(); a.gatos(); a.encher(); passo({ agir: true }); expect(j.caixa.indice).toBe(1)
  passo({ gato: 3 }); passo({ casa: 5 }); expect(resolver(j.caixa)).toBe(null); expect(v.caidas).toBe(1); passo({ repor: true }); passo({ gato: 3 }); passo({ casa: 5 }); expect(v.caidas).toBe(2); a.esperar(1); expect(v.tela).toBe('ajuda')
  v.ajuda(); v.ajuda(); v.ajuda(); expect(resolver(j.caixa)).toBeTruthy(); for (let n = 0; n < 4; n++) passo({ confirmar: true }); expect(j.modo).toBe('cheia')
})
test('abrir a caixa a correr não impede o cartão da raposa', () => {
  const a = abrir(), { j, v } = a; a.mesa(); a.vencer(); a.ate(() => Math.hypot(j.mov.pos.x - BANCA.x, j.mov.pos.z - BANCA.z) < 3.2, () => ({ z: 1, correr: true })); a.passo({ agir: true, z: 1, correr: true }); expect(j.modo).toBe('gatos'); v.pedido = .1; a.esperar(.5); expect(v.tela).toBe('ajuda')
})
test('no ritmo leve um toque curto no Espaço chega à cabeça do cavaleiro', () => {
  for (const [combate, alcanca] of [['passeio', true], ['desafio', false]]) { const a = abrir({ combate }), { j } = a; a.mesa(); a.vencer(); a.gatos(); a.arena(); j.chefe.t = -99; let y = 0; a.passo({ saltar: true, segurarSalto: false }); for (let i = 0; i < 60; i++) { a.passo({ segurarSalto: false }); y = Math.max(y, j.mov.pos.y) } expect(y > .75).toBe(alcanca) }
})
test('ficar só a olhar o cavaleiro de joelhos chama a raposa', () => {
  const a = abrir(), { j, v } = a; a.mesa(); a.vencer(); a.gatos(); a.arena(); a.ate(() => v.tela, (i) => ({ x: Math.sin(i / 40) }), 90); expect(v.tela).toBe('ajuda'); expect(j.modo).toBe('luta')
})
describe('gravação', () => {
  test('retoma cenouras, caixa a meio e duelo; recusa dados estragados', () => {
    let a = abrir(), b; a.mesa(); a.saltar(15); a.v.salvar(); const m = ler(SAVE); b = abrir(); expect(retomar(b.v, m)).toBe(true); expect(b.j.cenouras.size).toBe(1); expect(b.j.modo).toBe('rua'); b.passo({ agir: true }); expect(b.j.modo).toBe('mesa'); b.vencer()
    a.vencer(); a.gatos(); a.encher(); a.v.salvar(); expect(ler(SAVE).caixa).toEqual({ i: 1, gatos: [] }); a.passo({ agir: true }); a.passo({ dica: true }); a.passo({ confirmar: true }); a.v.salvar(); const g = ler(SAVE)
    b = abrir(); expect(retomar(b.v, g)).toBe(true); b.passo({ agir: true }); expect(b.j.caixa.gatos).toEqual(a.j.caixa.gatos); b.arena()
    b.pisar(); b.v.salvar(); const d = ler(SAVE), c = abrir(); expect(retomar(c.v, d)).toBe(true); expect(c.j.pisadas).toBe(1); expect(missao(c.v).i).toBe(2); c.ate(() => c.j.modo === 'luta', () => ({ z: 1 })); c.pisar(); c.pisar(); c.v.salvar()
    const e = abrir(); expect(retomar(e.v, ler(SAVE))).toBe(true); e.esperar(1); expect(e.j.objetivo.id).toBe('arco'); expect(e.j.modo).toBe('rua')
    for (const ruim of [null, {}, { ...d, feitos: ['grade'] }, { ...d, feitos: [...d.feitos, 'x'] }, { ...d, pisadas: 3 }, { ...d, pisadas: '1' }, { ...d, amuleto: true }, { ...d, cenouras: [1] }, { ...d, pos: { ...d.pos, x: 40 } }, { ...g, caixa: { i: 9, gatos: [] } }, { ...g, caixa: { i: 1, gatos: [[0, false], [0, false]] } }, { ...m, pos: d.pos }]) { const x = abrir(); expect(retomar(x.v, ruim)).toBe(false); expect(x.j.mov.pos.z).toBe(INICIO.z); expect(x.j.feitos.size).toBe(0) }
    c.v.recomecar(); expect(ler(SAVE).feitos).toEqual([]); expect(c.j.mov.pos.z).toBe(INICIO.z)
  })
})
test('oito descobertas; os cantos estão ao alcance', () => {
  const a = abrir(), { j, v } = a; expect(achados).toHaveLength(8); a.esperar(3, { z: -1 }); expect(v.segredos).toContain(3); expect(SINO.z).toBeGreaterThan(ARCO.z)
  const b = abrir(); b.mesa(); b.vencer(); b.esperar(3, { x: 1, correr: true }); expect(b.v.segredos).toContain(4)
  j.arco = 1; j.feitos.add('sino').add('grade').add('solta'); j.grade = 1; j.pisadas = 3; j.mov.colocar({ x: BOTAS.x - 1, z: BOTAS.z }); a.passo(); expect(v.segredos).toContain(6)
})
test('os sons seguem os eventos e baixam a feira no duelo', () => {
  const tocou = [], amb = [], s = sonsDaFeira({ tocar: (...x) => tocou.push(x[0]), ajustar: (o) => amb.push(o.valdora) }), j = new JogoFase6(); j.eventos = ['salto', 'cheia', 'encaixou']; s.atualizar(j, 1 / 60); j.modo = 'luta'; j.eventos = []; s.atualizar(j, 1 / 60); expect(tocou).toEqual(['pulo', 'aro']); expect(amb).toEqual([.26, .1])
})
