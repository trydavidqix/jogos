import { describe, expect, it } from 'vitest'
import { agua, bloqueia, fundo, LUGARES, piso } from '../src/montarias/plano.js'
import { Montada } from '../src/montarias/regras.js'
import { AJUDA, JogoMontarias, Passeio } from '../src/montarias/jogo.js'
import { padrao } from '../src/conforto/regras.js'
import { retomar } from '../src/conforto/guia.js'

// Catálogo de teste isolado das peças, com os nove dons e massas diferentes.
const dons = ['rugido','corrida','forca','alto','voo','mergulho','forca','forca','voo','voo','mergulho','arco','fogo','fogo','fogo','canto','canto','mergulho']
const bichos = Object.entries(LUGARES.casas).map(([id, casa], i) => ({
  id, casa, dom: dons[i], gosta: ['carne','folha','fruta','peixe','cristal'][i % 5],
  meio: ['mergulho','canto'].includes(dons[i]) ? 'mar' : ['voo','fogo'].includes(dons[i]) ? 'ar' : 'terra',
  raio: .65 + i % 4 * .42, anda: 2 + i % 3, corre: 7 + i % 5, pula: 1.4, vira: 3 + i % 4,
}))
const dt = 1 / 60
const andar = (m, s, e = {}, az = 0, fps = 60) => { for (let i = 0; i < Math.round(s * fps); i++) m.passo(1 / fps, e, az) }
const salvar = j => JSON.parse(JSON.stringify(j.estado()))
const novo = () => new JogoMontarias(bichos)
const F = { pescar: true }

describe.each(bichos)('$id', b => {
  it('anda, corre, vira, freia e respeita o piso ou a margem', () => {
    const m = new Montada(b)
    const az = b.meio === 'mar' ? Math.atan2(b.casa.x - 54, b.casa.z - 32) : 0
    andar(m, 1.5, { z: 1 }, az)
    expect(m.velocidade).toBeCloseTo(b.anda)
    expect(Math.hypot(m.pos.x - b.casa.x, m.pos.z - b.casa.z)).toBeGreaterThan(.1)
    const antes = m.angulo
    andar(m, 1, { x: 1, correr: true }, az)
    expect(Math.abs(m.angulo - antes)).toBeGreaterThan(1)
    expect(m.velocidade).toBeCloseTo(b.corre)
    andar(m, 1)
    expect(m.velocidade).toBe(0)
    if (b.meio === 'mar') {
      andar(m, 2, { descer: true })
      expect(m.estado).toBe('mergulha')
      andar(m, 12, { x: 1, correr: true, descer: true })
      expect(fundo(m.pos.x, m.pos.z)).toBeLessThan(agua)
      expect(m.pos.y).toBeGreaterThanOrEqual(fundo(m.pos.x, m.pos.z))
      andar(m, 5, { subir: true })
      expect(m.pos.y).toBe(agua)
    } else {
      m.passo(dt, { saltar: true })
      andar(m, .3)
      expect(m.voando).toBe(b.meio === 'ar')
      expect(m.pos.y).toBeGreaterThan(piso(m.pos.x, m.pos.z))
      andar(m, 6)
      expect(m.noChao).toBe(true)
      expect(m.pos.y).toBe(piso(m.pos.x, m.pos.z))
      expect(bloqueia(m.pos.x, m.pos.z, b.raio)).toBe(false)
    }
  })
  it('repete o trajeto a 30, 60 e 144 Hz e conserva toques curtos', () => {
    function percurso(fps) {
      const m = new Montada(b)
      andar(m, 1, { z: 1, correr: true }, .4, fps)
      m.passo(1 / fps, { saltar: true })
      andar(m, .5 - 1 / fps, {}, 0, fps)
      andar(m, .5, { x: -1, subir: true }, 0, fps)
      return [m.pos, m.angulo, m.vy, m.rola, m.estado]
    }
    expect(percurso(30)).toEqual(percurso(60))
    expect(percurso(144)).toEqual(percurso(60))
  })
})

// Só entradas relativas à câmera. Nenhuma escrita em pos, amigos, petiscos ou provas.
function ir(j, x, z, raio = .6) {
  const p = j.mov.pos
  for (let i = 0; i < 3600 && Math.hypot(p.x - x, p.z - z) > raio; i++) {
    j.passo(dt, { z: 1, correr: Math.hypot(p.x - x, p.z - z) > 4 }, Math.atan2(p.x - x, p.z - z))
  }
  expect(Math.hypot(p.x - x, p.z - z), JSON.stringify({ x, z, p })).toBeLessThanOrEqual(raio)
  andar(j, .6)
}
function montar(j, id) {
  const b = j.porId.get(id)
  const { x, z } = b.casa
  ir(j, x, z, b.meio === 'mar' ? 3.8 : b.raio * .6 + .8)
  expect(j.perto?.id).toBe(id)
  j.passo(dt, { ...F, petisco: b.gosta })
  expect(j.amigos.has(id)).toBe(true)
  j.passo(dt, F)
  expect(j.montada?.bicho.id).toBe(id)
}
function juntar(j) {
  for (const { x, z } of LUGARES.petiscos.slice(0, 5)) ir(j, x, z)
}
function dom(j, id) {
  j.passo(dt, { dom: true })
  expect(j.provas.has(id), JSON.stringify(j.eventos)).toBe(true)
}

it('couraca, o Sauropelta, usa a força em terra para empurrar o tronco', () => {
  const j = novo()
  juntar(j)
  montar(j, 'couraca')
  expect(j.montada.bicho).toMatchObject({ meio: 'terra', dom: 'forca' })
  ir(j, -22, 61, 4)
  dom(j, 'tronco')
})

it('as seis provas na mesma partida, com ida e volta pelo vale', () => {
  const j = novo()
  juntar(j)
  montar(j, 'tirano')
  ir(j, -60, 39, 3.6); dom(j, 'pedra')
  j.passo(dt, F)
  montar(j, 'estego')
  ir(j, -22, 61, 4); dom(j, 'tronco')
  j.passo(dt, F)
  montar(j, 'raptor')
  ir(j, -52, 2, .8)
  andar(j, .3, { z: 1 })
  j.passo(dt, { z: 1, correr: true, saltar: true })
  andar(j, 1.6)
  expect(j.provas.has('fenda')).toBe(true)
  j.passo(dt, F)
  ir(j, -12, 4)
  ir(j, -12, 37)
  montar(j, 'sagitario')
  ir(j, -21, -54, 9); dom(j, 'alvo')
  j.passo(dt, F)
  ir(j, -7, 42)
  ir(j, 0, -15)
  montar(j, 'dragao-longo')
  ir(j, 35, -56, 7); dom(j, 'pira')
  j.passo(dt, F)
  ir(j, 0, -15)
  ir(j, 12, 32)
  ir(j, -17, 42)
  ir(j, 12, 32)
  montar(j, 'hipocampo')
  ir(j, 54, 32, 3)
  j.passo(dt, F)
  expect(j.montada).toBeTruthy()
  j.passo(dt, { dom: true })
  expect(j.provas.size).toBe(5)
  andar(j, 2, { descer: true })
  dom(j, 'coral')
  expect(j.eventos.at(-1).tipo).toBe('fim')
  expect(j.objetivo.id).toBe('fim')
  const k = novo()
  expect(k.repor(salvar(j))).toBe(true)
  expect(salvar(k)).toEqual(salvar(j))
  andar(k, 4, { subir: true })
  ir(k, 19, 32, .8)
  k.passo(dt, F)
  expect(k.montada).toBeNull()
  expect(bloqueia(k.mov.pos.x, k.mov.pos.z, .28)).toBe(false)
})

it('voo atravessa a fenda, retoma no ar e pousa sem desmontar no vazio', () => {
  const j = novo()
  ir(j, -16, 38)
  ir(j, -30, -25)
  montar(j, 'pterano')
  ir(j, -33, -24, 2)
  ir(j, -35, -17, 1) // contorna a araucária em (-33,18; -17,33)
  ir(j, -32, 13, 2)
  ir(j, -52, 9, 2)
  j.passo(dt, { saltar: true })
  andar(j, 1, { subir: true })
  j.passo(dt, F)
  expect(j.montada.voando).toBe(true)
  const k = novo()
  expect(k.repor(salvar(j))).toBe(true)
  expect(k.montada.voando).toBe(true)
  andar(k, 4, { z: 1, correr: true, subir: true })
  expect(k.provas.has('fenda')).toBe(true)
  andar(k, 9, { descer: true })
  expect(k.montada.noChao).toBe(true)
})
it('o pescoço alcança o alvo e o canto abre o coral na superfície', () => {
  const j = novo()
  ir(j, -12, 47)
  montar(j, 'gigante')
  ir(j, -84, -35, 3)
  ir(j, -21, -54, 3)
  dom(j, 'alvo')
  j.passo(dt, F)
  ir(j, -12, 37)
  ir(j, 8, 77)
  montar(j, 'jubarte')
  ir(j, 54, 32, 3)
  expect(j.mov.pos.y).toBe(agua)
  dom(j, 'coral')
})
it('ir correndo ou errar o petisco não gasta, Q chama e o guia retoma sem duplicar', () => {
  const j = novo(), guia = new Passeio(j, padrao())
  expect(j.ritmo).toBe(AJUDA[3])
  juntar(j)
  ir(j, -31, 40)
  andar(j, .65, { x: -1, correr: true })
  const antes = { ...j.petiscos }
  j.passo(dt, { ...F, x: -1, correr: true, petisco: 'carne' })
  expect(j.eventos.at(-1)?.tipo).toBe('pista')
  andar(j, .4)
  j.passo(dt, { ...F, petisco: 'folha' })
  expect(j.eventos.at(-1)?.tipo).toBe('pista')
  expect(j.petiscos).toEqual(antes)
  expect(j.amigos.size).toBe(0)
  j.passo(dt, { ...F, petisco: 'carne' })
  expect(j.petiscos.carne).toBe(antes.carne - 1)
  ir(j, -12, 37)
  j.passo(dt, { chamar: true })
  expect(j.perto.id).toBe('tirano')
  const d = { ...salvar(j), feitos: [], segredos: [] }
  expect(retomar(guia, d)).toBe(true)
  j.passo(dt)
  expect(j.petiscos).toEqual(d.petiscos)
  j.passo(dt, F)
  expect(j.montada.bicho.id).toBe('tirano')
  ir(j, -22, 61, 4)
  j.passo(dt, { dom: true })
  expect(j.provas.size).toBe(0)
  expect(j.album.filter(a => a.amigo)).toHaveLength(1)
})
it('recusa gravações inválidas sem substituir a partida', () => {
  const j = novo()
  juntar(j)
  montar(j, 'tirano')
  const d = salvar(j)
  for (const erro of [null, 7, {}, { amigos: ['nada'] }, { provas: ['sol'] }, { pos: null },
    { petiscos: { ...d.petiscos, carne: -1 } }, { locais: null }, { voo: true }, { rumo: NaN },
    { pos: { ...d.pos, x: Infinity } }, { locais: { tirano: { x: 54, y: 0, z: 32 } } }]) {
    expect(j.repor(erro && Object.keys(erro).length ? { ...d, ...erro } : erro)).toBe(false)
    expect(salvar(j)).toEqual(d)
  }
  j.passo(NaN, { x: Infinity, z: NaN }, NaN)
  expect(salvar(j)).toEqual(d)
})
it('o menino não atravessa a lagoa ou o vão e não descola do relevo', () => {
  const j = novo()
  ir(j, 12, 32)
  for (let i = 0; i < 180; i++) {
    j.passo(dt, { x: 1, correr: true })
    expect(bloqueia(j.mov.pos.x, j.mov.pos.z, .28)).toBe(false)
  }
  expect(j.mov.pos.x).toBeLessThan(20)
  ir(j, -52, 6)
  // A mesma distância até a fenda. Com mais tempo ele contorna a borda.
  andar(j, 12.6 / j.mov.correr, { z: 1, correr: true })
  expect(j.mov.pos.z).toBeGreaterThan(-2)
  j.passo(dt, { saltar: true })
  andar(j, 8.4 / j.mov.correr, { z: 1, correr: true })
  expect(j.mov.pos.y).toBeCloseTo(piso(j.mov.pos.x, j.mov.pos.z))
  expect(j.mov.pos.z).toBeGreaterThan(-2)
})

it('Q chama a jubarte na água, mesmo quando o menino está longe da lagoa', () => {
  const j = novo()
  ir(j, -12, 37)
  ir(j, 8, 77)
  montar(j, 'jubarte')
  j.passo(dt, F)
  ir(j, 10, 78)
  ir(j, -12, 42)
  j.passo(dt, { chamar: true })
  const { x, y, z } = j.posicoes.jubarte
  expect(y).toBe(agua)
  expect(fundo(x, z)).toBeLessThan(agua)
  expect(j.perto).toBeNull()
  ir(j, x, z, 3)
  expect(j.perto.id).toBe('jubarte')
})

it('os pontos seguros e os petiscos cabem em terra nos cinco degraus', () => {
  for (const { x, z } of [...LUGARES.seguros, ...LUGARES.petiscos]) expect(bloqueia(x, z, .28)).toBe(false)
  for (const ritmo of AJUDA.slice(1)) {
    const j = novo()
    j.ritmo = ritmo
    ir(j, -17, 42)
    expect(j.petiscos.carne).toBe(1)
    montar(j, 'tirano')
  }
})

it('os bichos de verdade cabem no seu canto, com espaço para sair, e cada prova tem quem a resolva', async () => {
  const { BICHOS } = await import('../src/montarias/bichos.js')
  expect(BICHOS.length).toBe(18)
  for (const b of BICHOS) {
    const m = new Montada(b), { x, z } = m.pos
    if (b.meio !== 'mar') expect(bloqueia(x, z, b.raio), b.id).toBe(false)
    andar(m, 3, { z: 1 }, Math.atan2(x + 12, z - 42))
    expect(Math.hypot(m.pos.x - x, m.pos.z - z), b.id).toBeGreaterThan(1)
  }
  for (const p of LUGARES.provas) expect(BICHOS.some(b => p.dons.includes(b.dom)), p.id).toBe(true)
})
it('mergulhar no ar embala e subir gasta velocidade', async () => {
  const { porId } = await import('../src/montarias/bichos.js')
  const m = new Montada(porId.get('pegaso'))
  m.passo(dt, { saltar: true })
  andar(m, 4, { z: 1, correr: true, subir: true })
  const subindo = m.velocidade
  andar(m, 1, { z: 1, correr: true, descer: true })
  expect(m.velocidade).toBeGreaterThan(subindo * 1.3)
})
