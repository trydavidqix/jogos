import { readFileSync } from 'node:fs'
import { describe, test, expect } from 'vitest'
import {
  NIVEL,
  TIPOS_MOTOR,
  LIMITES_SOM,
  parametrosMotor,
  criarMotores,
} from '../src/veiculos/motores.js'

function criarParamFalso(inicial = 0) {
  return {
    value: inicial,
    alvo: inicial,
    chamadas: 0,
    setTargetAtTime(v) {
      this.alvo = v
      this.value = v
      this.chamadas += 1
    },
  }
}

function criarContextoFalso(estadoInicial = 'running') {
  const nos = []
  const fontes = []
  const gains = []
  const oscs = []
  const filtros = []
  let resumes = 0
  let closes = 0

  function registrar(no, ehFonte = false) {
    no.conectado = false
    no.desconectado = false
    no.connect = () => { no.conectado = true }
    no.disconnect = () => { no.desconectado = true }
    nos.push(no)
    if (ehFonte) {
      no.iniciado = false
      no.parado = false
      no.start = () => { no.iniciado = true }
      no.stop = () => { no.parado = true }
      fontes.push(no)
    }
    return no
  }

  return {
    state: estadoInicial,
    sampleRate: 22050,
    currentTime: 0,
    destination: { nome: 'destination' },
    get totalNos() { return nos.length },
    get nos() { return nos },
    get fontes() { return fontes },
    get gains() { return gains },
    get oscs() { return oscs },
    get filtros() { return filtros },
    get resumes() { return resumes },
    get closes() { return closes },
    resume() {
      resumes += 1
      this.state = 'running'
      return Promise.resolve()
    },
    close() {
      closes += 1
      this.state = 'closed'
      return Promise.resolve()
    },
    createGain() {
      const g = registrar({ tipo: 'gain', gain: criarParamFalso(1) })
      gains.push(g)
      return g
    },
    createOscillator() {
      const o = registrar({ tipo: 'osc', type: 'sine', frequency: criarParamFalso(440) }, true)
      oscs.push(o)
      return o
    },
    createBiquadFilter() {
      const f = registrar({
        tipo: 'filter',
        type: 'lowpass',
        frequency: criarParamFalso(350),
        Q: criarParamFalso(1),
      })
      filtros.push(f)
      return f
    },
    createBuffer(canais, tamanho) {
      const dados = new Float32Array(tamanho)
      return {
        numberOfChannels: canais,
        length: tamanho,
        getChannelData: () => dados,
      }
    },
    createBufferSource() {
      return registrar({ tipo: 'buffer', buffer: null, loop: false }, true)
    },
  }
}

describe('motores.js • pureza e limites dos parâmetros por veículo', () => {
  test('módulo puro sem DOM nem Three.js e página dos veículos com botão de som', () => {
    const fonte = readFileSync(new URL('../src/veiculos/motores.js', import.meta.url), 'utf8')
    const codigo = fonte.replace(/\/\/.*$/gm, '')
    expect(codigo).not.toMatch(/from\s+['"]three/)
    expect(codigo).not.toMatch(/\b(document|window)\b/)

    const html = readFileSync(new URL('../veiculos.html', import.meta.url), 'utf8')
    const vitrine = readFileSync(new URL('../src/veiculos/vitrine.js', import.meta.url), 'utf8')
    expect(html).toContain('id="btnSom"')
    expect(vitrine).toContain('criarMotores')
    expect(vitrine).toContain('visibilitychange')
    expect(vitrine).toContain('desbloquear')
    expect(vitrine).toContain('desligar')
  })

  test.each(TIPOS_MOTOR)('%s: tom e volume sobem com a velocidade e ficam dentro dos limites', tipo => {
    const parado = parametrosMotor(tipo, { velocidade: 0 })
    const lento = parametrosMotor(tipo, { velocidade: 4 })
    const medio = parametrosMotor(tipo, { velocidade: 9 })
    const rapido = parametrosMotor(tipo, { velocidade: 16 })
    const extremo = parametrosMotor(tipo, { velocidade: 120, turbo: true, acelerar: 1 })

    // Parado fica quase em silêncio
    expect(parado.volume).toBeLessThanOrEqual(0.015)

    // Sobe de forma contínua com a velocidade
    expect(lento.tom).toBeGreaterThan(parado.tom)
    expect(medio.tom).toBeGreaterThan(lento.tom)
    expect(rapido.tom).toBeGreaterThan(medio.tom)

    expect(lento.volume).toBeGreaterThan(parado.volume)
    expect(medio.volume).toBeGreaterThan(lento.volume)
    expect(rapido.volume).toBeGreaterThan(medio.volume)

    expect(rapido.filtro).toBeGreaterThan(parado.filtro)

    // Mesmo em velocidade extrema tudo fica dentro dos limites confortáveis
    for (const p of [parado, lento, medio, rapido, extremo]) {
      expect(p.tom).toBeGreaterThanOrEqual(LIMITES_SOM.tomMin)
      expect(p.tom).toBeLessThanOrEqual(LIMITES_SOM.tomMax)
      expect(p.volume).toBeGreaterThanOrEqual(0)
      expect(p.volume).toBeLessThanOrEqual(LIMITES_SOM.volumeMax)
      expect(p.filtro).toBeGreaterThanOrEqual(LIMITES_SOM.filtroMin)
      expect(p.filtro).toBeLessThanOrEqual(LIMITES_SOM.filtroMax)
      expect(p.ruido).toBeGreaterThanOrEqual(0)
      expect(p.ruido).toBeLessThanOrEqual(LIMITES_SOM.ruidoMax)
      expect(p.batida).toBeGreaterThanOrEqual(0)
      expect(p.batida).toBeLessThanOrEqual(LIMITES_SOM.batidaMax)
    }
  })

  test.each(TIPOS_MOTOR)('%s: marcha atrás usa módulo da velocidade e velocidade zero quase cala', tipo => {
    const zero = parametrosMotor(tipo, { velocidade: 0 })
    const re = parametrosMotor(tipo, { velocidade: -4.5 })
    const frente = parametrosMotor(tipo, { velocidade: 4.5 })

    expect(zero.volume).toBeLessThanOrEqual(0.015)
    expect(re.tom).toBeGreaterThan(zero.tom)
    expect(re.volume).toBeGreaterThan(zero.volume)
    expect(re.tom).toBeCloseTo(frente.tom, 6)
    expect(re.volume).toBeCloseTo(frente.volume, 6)
  })

  test.each(TIPOS_MOTOR)('%s: turbo aumenta tom, brilho do filtro e volume dentro dos limites', tipo => {
    const normal = parametrosMotor(tipo, { velocidade: 10, turbo: false, energia: 0.8 })
    const turbo = parametrosMotor(tipo, { velocidade: 10, turbo: true, energia: 0.8 })

    expect(turbo.tom).toBeGreaterThan(normal.tom)
    expect(turbo.filtro).toBeGreaterThan(normal.filtro)
    expect(turbo.volume).toBeGreaterThan(normal.volume)
    expect(turbo.volume).toBeLessThanOrEqual(LIMITES_SOM.volumeMax)
    expect(turbo.filtro).toBeLessThanOrEqual(LIMITES_SOM.filtroMax)
  })

  test('veículo no ar suaviza contato: kart, barco, nave pousada e vagonete sem batida de trilho', () => {
    const kartChao = parametrosMotor('kart', { velocidade: 10, noChao: true, derrapa: true })
    const kartAr = parametrosMotor('kart', { velocidade: 10, noChao: false, derrapa: true })
    expect(kartAr.noAr).toBe(true)
    expect(kartAr.volume).toBeLessThan(kartChao.volume)
    expect(kartAr.ruido).toBeLessThan(kartChao.ruido)

    const barcoAgua = parametrosMotor('barco', { velocidade: 8, noMar: true })
    const barcoAr = parametrosMotor('barco', { velocidade: 8, noMar: false })
    expect(barcoAr.noAr).toBe(true)
    expect(barcoAr.volume).toBeLessThan(barcoAgua.volume)
    expect(barcoAr.ruido).toBeLessThan(barcoAgua.ruido)

    const navePousada = parametrosMotor('nave', { velocidade: 0, pousada: true })
    const naveVoando = parametrosMotor('nave', { velocidade: 10, pousada: false })
    expect(navePousada.noAr).toBe(false)
    expect(navePousada.volume).toBeLessThan(0.008)
    expect(naveVoando.noAr).toBe(true)
    expect(naveVoando.volume).toBeGreaterThan(navePousada.volume)

    const vagTrilho = parametrosMotor('vagonete', { velocidade: 12, noTrilho: true })
    const vagAr = parametrosMotor('vagonete', { velocidade: 12, noTrilho: false })
    expect(vagTrilho.batida).toBeGreaterThan(3)
    expect(vagAr.batida).toBe(0)
    expect(vagAr.volume).toBeLessThan(vagTrilho.volume)
  })

  test('valores inválidos e tipo desconhecido nunca geram NaN nem lançam erro', () => {
    for (const tipo of TIPOS_MOTOR) {
      const p = parametrosMotor(tipo, {
        velocidade: NaN,
        velMax: -5,
        acelerar: Infinity,
        energia: -Infinity,
        vela: NaN,
      })
      for (const v of [p.tom, p.volume, p.filtro, p.ruido, p.batida]) {
        expect(Number.isFinite(v)).toBe(true)
      }
    }
    expect(parametrosMotor(null, null)).toMatchObject({ tom: 0, volume: 0, ruido: 0, batida: 0 })
    expect(parametrosMotor('submarino', { velocidade: 20 })).toMatchObject({ tom: 0, volume: 0, ruido: 0, batida: 0 })
  })
})

describe('criarMotores • grafo Web Audio, trocas, suspensão, 1000 quadros e liberação', () => {
  test('troca de veículo usa um só grafo, zera motor no barco e silencia ao sair', () => {
    const ctx = criarContextoFalso('running')
    const m = criarMotores(ctx)

    // Kart ativo
    m.atualizar('kart', { velocidade: 10, acelerar: 1 }, 1 / 60)
    expect(m.ativo).toBe('kart')
    const master = ctx.gains[0]
    const tomGanho = ctx.gains[2]
    const ruidoGanho = ctx.gains[5]
    const velaGanho = ctx.gains[6]
    expect(master.gain.alvo).toBe(NIVEL.kart)
    expect(tomGanho.gain.alvo).toBeGreaterThan(0.05)

    // Troca para barco: primeiro mergulha suavemente para 0 antes de trocar timbre
    m.atualizar('barco', { velocidade: 8, noMar: true }, 1 / 60)
    expect(m.ativo).toBe('barco')
    expect(master.gain.alvo).toBe(0)

    // Depois da transição curta (~40 ms), barco toca só água + vela, SEM oscilador de motor
    for (let i = 0; i < 4; i++) {
      ctx.currentTime += 1 / 60
      m.atualizar('barco', { velocidade: 8, noMar: true }, 1 / 60)
    }
    expect(master.gain.alvo).toBe(NIVEL.barco)
    expect(tomGanho.gain.alvo).toBe(0)
    expect(ruidoGanho.gain.alvo).toBeGreaterThan(0.03)
    expect(velaGanho.gain.alvo).toBeGreaterThan(0.02)

    // Troca para vagonete: batida ligada à velocidade
    for (let i = 0; i < 5; i++) {
      ctx.currentTime += 1 / 60
      m.atualizar('vagonete', { velocidade: 14, noTrilho: true }, 1 / 60)
    }
    expect(m.ativo).toBe('vagonete')
    expect(ctx.oscs[3].frequency.alvo).toBeGreaterThan(4) // batidaLfo no ritmo da velocidade

    // Sair do veículo cala suavemente
    m.atualizar(null, null, 1 / 60)
    expect(m.ativo).toBeNull()
    expect(master.gain.alvo).toBe(0)
    m.desligar()
  })

  test('sem Web Audio tudo funciona calado e sem erros', () => {
    const m = criarMotores(null)
    expect(m.desbloquear()).toBe(false)
    expect(m.pronto).toBe(false)
    const p = m.atualizar('kart', { velocidade: 10 }, 1 / 60)
    expect(p.volume).toBeGreaterThan(0)
    expect(() => m.definirLigado(false)).not.toThrow()
    expect(() => m.definirPausa(true)).not.toThrow()
    expect(() => m.silenciar()).not.toThrow()
    expect(() => m.desligar()).not.toThrow()
  })

  test('contexto suspenso fica mudo até desbloquear() retomar, e pausa/mudo calam suavemente', () => {
    const ctx = criarContextoFalso('suspended')
    const m = criarMotores(ctx)

    m.atualizar('nave', { velocidade: 12 }, 1 / 60)
    const master = ctx.gains[0]
    expect(master.gain.alvo).toBe(0)
    expect(ctx.resumes).toBe(0)

    // Desbloqueio após clique/tecla retoma o contexto
    m.desbloquear()
    expect(ctx.resumes).toBe(1)
    expect(ctx.state).toBe('running')

    m.atualizar('nave', { velocidade: 12 }, 1 / 60)
    expect(master.gain.alvo).toBe(NIVEL.nave)

    // Página escondida / pausa cala
    m.definirPausa(true)
    expect(master.gain.alvo).toBe(0)
    m.atualizar('nave', { velocidade: 12 }, 1 / 60)
    expect(master.gain.alvo).toBe(0)

    // Volta da pausa e desliga pelo botão mudo
    m.definirPausa(false)
    m.atualizar('nave', { velocidade: 12 }, 1 / 60)
    expect(master.gain.alvo).toBe(NIVEL.nave)
    expect(m.alternar()).toBe(false)
    expect(master.gain.alvo).toBe(0)

    m.desligar()
  })

  test('número de nós permanece constante ao fim de 1000 quadros (inclusive trocas e saltos)', () => {
    const ctx = criarContextoFalso('running')
    const m = criarMotores(ctx)
    m.desbloquear()
    m.atualizar('kart', { velocidade: 5 }, 1 / 60)
    const nosIniciais = ctx.totalNos
    expect(nosIniciais).toBeGreaterThan(0)

    for (let i = 0; i < 1000; i++) {
      ctx.currentTime += 1 / 60
      const tipo = TIPOS_MOTOR[Math.floor(i / 250)]
      m.atualizar(tipo, {
        velocidade: (i % 40) - 5,
        acelerar: i % 3 === 0 ? 1 : 0,
        turbo: i % 17 === 0,
        noChao: i % 23 !== 0,
        noMar: i % 29 !== 0,
        noTrilho: i % 31 !== 0,
        energia: (i % 100) / 100,
      }, 1 / 60)
    }

    expect(ctx.totalNos).toBe(nosIniciais)
    m.desligar()
  })

  test('ao desligar, todas as fontes são paradas, todos os nós são desconectados e novas chamadas não recriam nós', () => {
    const ctx = criarContextoFalso('running')
    const m = criarMotores(ctx)
    m.atualizar('kart', { velocidade: 8 }, 1 / 60)
    const antes = ctx.totalNos

    m.desligar()
    expect(m.desligado).toBe(true)
    expect(m.pronto).toBe(false)
    expect(ctx.fontes.length).toBeGreaterThan(0)
    for (const f of ctx.fontes) expect(f.parado).toBe(true)
    for (const n of ctx.nos) expect(n.desconectado).toBe(true)
    // Contexto externo não é fechado pelo módulo
    expect(ctx.closes).toBe(0)

    // Chamadas após desligar não lançam erro nem criam nós
    m.atualizar('barco', { velocidade: 10 }, 1 / 60)
    m.desbloquear()
    expect(ctx.totalNos).toBe(antes)
  })
})
