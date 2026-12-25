// O Reino: as peças existem com as medidas pedidas, a página lê bem as regras e um reino joga-se do princípio à festa.
import { describe, expect, it } from 'vitest'
import * as T from 'three'
import { criarRecurso } from '../src/ilha/pecas/recursos.js'
import { criarBioma } from '../src/ilha/pecas/biomas.js'
import { criarAjudante, AJUDANTES } from '../src/ilha/pecas/ajudantes.js'
import { criarConstrucao, criarFarol } from '../src/ilha/pecas/construcoes.js'
import { RECURSOS, TERRAS, OFICIOS, MELHORIAS, ETAPAS, TEXTOS } from '../src/reino/regras.js'
import { JogoReino, TERRENO, PROPRIO, meio, terraDe } from '../src/reino/jogo.js'
import { Governo } from '../src/reino/ritmo.js'
import { preferencias } from '../src/conforto/regras.js'

const tri = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3
const limpa = (partes) => { for (const { geo: g } of partes) for (const n of ['position', 'normal', 'color']) expect(g.attributes[n].array.every(Number.isFinite), n).toBe(true) }
const SOL = { outono: ['madeira', 'pedra'], neve: ['madeira', 'fruta'], deserto: ['pedra', 'peixe'], vulcao: ['trigo', 'fruta', 'peixe'], cristal: ['brasa', 'madeira', 'trigo'] }
const encher = (r) => { for (const k of RECURSOS) r.tem[k] = r.limite }
const abrirTudo = (j) => { for (const t in SOL) { encher(j.reino); expect(j.fazer({ tipo: 'abrir', terra: t, recursos: SOL[t] }).ok, t).toBe(true) } }

describe('peças do Reino', () => {
  it.each(RECURSOS)('%s tem os quatro estados sem números estragados', (r) => { for (const e of [0, 1, 2, 3]) { const { partes } = criarRecurso(T, r, e); limpa(partes); expect(partes.length).toBeLessThanOrEqual(2); expect(partes.reduce((n, p) => n + tri(p.geo), 0)).toBeLessThan(3000) } })
  it.each(['armazem', 'poco', 'cabana', 'caminho', 'placa'])('%s cabe na célula', (t) => { const { partes } = criarConstrucao(T, t, 0); limpa(partes); const b = new T.Box3(); for (const p of partes) { p.geo.computeBoundingBox(); b.union(p.geo.boundingBox) } expect(b.max.x - b.min.x).toBeLessThan(2.4) })
  it.each(TERRAS)('%s tem enfeites', (t) => { for (const q of [0, 1]) limpa(criarBioma(T, t, q).partes) })
  it('há um ajudante por ofício e na mesma ordem das cabanas', () => { expect([...AJUDANTES].sort()).toEqual(Object.keys(OFICIOS).sort()); for (const o of AJUDANTES) { const a = criarAjudante(T, o); for (let i = 0; i < 20; i++) a.atualizar(i / 20, .05, { anda: 1, trabalha: 1, carrega: 1, contente: 1, noite: 1 }); expect(a.mao).toBeTruthy(); a.desligar() } })
  it('o farol tem seis etapas, cores certas e chega aos nove metros', () => {
    const f = criarFarol(T); f.etapa(6); for (let i = 0; i < 60; i++) f.atualizar(i / 30, 1 / 30, { noite: 1 }); f.grupo.updateMatrixWorld(true); let malhas = 0
    f.grupo.traverse((o) => { if (o.isMesh) { malhas++; expect(o.geometry.attributes.color.array.every(Number.isFinite), o.name).toBe(true) } }); expect(malhas).toBeLessThanOrEqual(10); expect(new T.Box3().setFromObject(f.grupo).max.y).toBeGreaterThan(8.5)
  })
})

describe('página e regras', () => {
  it('as terras da página são as das regras', () => { const { reino } = new JogoReino({ semente: 4 }); for (const t of TERRAS) { const [x, z] = TERRENO[t]; for (const k of [21, 24, 81, 84]) expect(terraDe(reino, z * 20 + x + k)).toBe(t); expect(Number.isFinite(meio(t).x)).toBe(true) } })
  it('cada terra fechada tem fontes com segredo e textos', () => { const j = new JogoReino({ semente: 9 }); for (const t of Object.keys(PROPRIO)) { expect(j.dela(t).length, t).toBe(4); expect(TEXTOS.terras[t].adivinha).toBeTruthy(); expect(MELHORIAS[t].every((id) => TEXTOS.melhorias[id])).toBe(true) } })
  it('todas as terras abrem em qualquer mapa', () => { for (let s = 1; s < 25; s++) abrirTudo(new JogoReino({ semente: s * 7919 })) })
  it('cada segredo acorda as quatro fontes com duas obras', () => {
    const j = new JogoReino({ semente: 12 }), r = j.reino; abrirTudo(j)
    for (const t of Object.keys(PROPRIO)) {
      const q = t === 'neve' || t === 'cristal' ? 'fogueira' : 'poco', l = [...Array(400).keys()].filter((c) => terraDe(r, c) === t); let achou = false
      for (const a of l) { encher(r); if (!r.fazer({ tipo: 'por', qual: q, c: a }).ok) continue; achou = l.some((b) => { const x = { tipo: 'por', qual: q, c: b }; if (b <= a || !r.pode(x).ok) return false; const e = new Set(r.efeito(x).acorda); return j.dela(t).every((f) => f.acordada || e.has(f.c)) }); r.fazer({ tipo: 'tirar', c: a }); if (achou) break }
      expect(achou, t).toBe(true)
    }
  })
  it('os ajudantes juntam sozinhos', () => { const j = new JogoReino({ semente: 2 }), n = j.reino.tem.madeira; for (let i = 0; i < 30 * 60; i++) j.passo(1 / 30); expect(j.reino.tem.madeira).toBeGreaterThan(n + 1) })
  it('do primeiro tronco ao farol aceso, com descobertas e gravação', () => {
    const j = new JogoReino({ semente: 5 }), g = new Governo(j, { ...preferencias(), iniciado: true }), tipos = new Set(); abrirTudo(j); for (let e = 0; e < ETAPAS.length; e++) { encher(j.reino); expect(j.fazer({ tipo: 'etapa' }).ok).toBe(true) }
    for (const v of j.eventos) tipos.add(v.tipo); g.observar(1 / 30); expect(tipos.has('festa')).toBe(true); expect(j.reino.farol).toBe(6)
    const d = JSON.parse(JSON.stringify(j.estado())), k = new JogoReino({ semente: 1 }); expect(k.repor(d)).toBe(true); expect([...k.reino.abertas]).toEqual([...j.reino.abertas]); expect(k.reino.farol).toBe(6); expect(k.reino.fontes.map((f) => f.c)).toEqual(j.reino.fontes.map((f) => f.c)); expect(k.repor({ reino: { semente: 'x' } })).toBe(false)
  })
})
