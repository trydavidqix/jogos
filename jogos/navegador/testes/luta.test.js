import { describe, expect, it, vi } from 'vitest'
import { criarSonsLuta } from '../src/luta/sons.js'
import { Luta, PASSO_FIXO } from '../src/luta/regras.js'
import { RivalLuta, criarRngLuta, DICAS_RIVAL } from '../src/luta/rival.js'
import { RitmoLuta, FRASES_AJUDA } from '../src/luta/ritmo.js'

function aproximar(luta, distAlvo = 1.2) {
  for (let i = 0; i < 240; i++) {
    const [a, b] = luta.estado.lutadores
    if (Math.abs(b.x - a.x) <= distAlvo) break
    luta.passo(PASSO_FIXO, { mover: 1 }, { mover: -1 })
  }
}

describe('Luta de legumes — regras e rival', () => {
  it('apara no momento certo: bloqueia dano e deixa o atacante tonto', () => {
    const luta = new Luta()
    aproximar(luta, 1.15)
    luta.consumirEventos()

    // P1 inicia soco1 (aviso = 0,20 s)
    luta.passo(PASSO_FIXO, { atacar: true }, {})
    // P2 espera metade do aviso e apara no momento certo!
    for (let i = 0; i < 12; i++) luta.passo(PASSO_FIXO, {}, {})
    luta.passo(PASSO_FIXO, {}, { aparar: true })
    for (let i = 0; i < 20; i++) luta.passo(PASSO_FIXO, {}, {})

    const evs = luta.consumirEventos()
    expect(evs.some((e) => e.tipo === 'aparou' && e.defensor === 1 && e.atacante === 0)).toBe(true)
    expect(luta.estado.lutadores[1].energia).toBe(100)
    expect(luta.estado.lutadores[0].pose).toBe('tonto')
  })

  it('encadeia três socos seguidos (soco1 -> soco2 -> soco3)', () => {
    const luta = new Luta()
    aproximar(luta, 1.15)
    luta.consumirEventos()

    const combosAcertados = []
    let prevAtacar = false
    for (let i = 0; i < 280; i++) {
      const p1 = luta.estado.lutadores[0]
      const p2 = luta.estado.lutadores[1]
      const perto = Math.abs(p2.x - p1.x) <= 1.35
      // Dispara borda de subida quando livre ou no golpe para encadear 1 -> 2 -> 3
      const querAtacar = perto && (!p1.faseAtaque || p1.faseAtaque === 'golpe')
      const atacar = querAtacar && !prevAtacar
      prevAtacar = querAtacar
      luta.passo(PASSO_FIXO, { mover: perto ? 0 : 1, atacar }, {})
      for (const e of luta.consumirEventos()) {
        if (e.tipo === 'acerto' && e.atacante === 0) combosAcertados.push(e.combo)
      }
      if (combosAcertados.includes(3)) break
    }

    expect(combosAcertados).toContain(1)
    expect(combosAcertados).toContain(2)
    expect(combosAcertados).toContain(3)
    expect(luta.estado.lutadores[1].energia).toBeLessThan(90)
  })

  it('solta membro em golpe forte, permite apanhar como arma e volta a crescer depois', () => {
    const luta = new Luta()
    aproximar(luta, 1.15)
    luta.consumirEventos()

    let soltou = false
    let prevAtacar = false
    // Bate até soltar um membro de P2 (perto de metade do fôlego!)
    for (let i = 0; i < 1400; i++) {
      const [p1, p2] = luta.estado.lutadores
      const perto = Math.abs(p2.x - p1.x) <= 1.32
      const querAtacar = perto && (!p1.faseAtaque || p1.faseAtaque === 'golpe')
      const atacar = querAtacar && !prevAtacar
      prevAtacar = querAtacar
      luta.passo(PASSO_FIXO, { mover: perto ? 0 : 1, atacar }, {})
      const evs = luta.consumirEventos()
      if (evs.some((e) => e.tipo === 'membro_solto')) { soltou = true; break }
    }
    expect(soltou).toBe(true)
    expect(luta.estado.lutadores[1].energia).toBeLessThanOrEqual(55)
    expect(luta.estado.lutadores[1].semBraco || luta.estado.lutadores[1].semPerna).toBeTruthy()
    expect(luta.estado.membros.length).toBeGreaterThan(0)

    // Espera o membro cair no chão e P1 caminha até ele e apanha como arma!
    let apanhou = false
    for (let i = 0; i < 360; i++) {
      const m = luta.estado.membros[0]
      if (!m) break
      const p1 = luta.estado.lutadores[0]
      const dx = m.x - p1.x
      const dir = Math.abs(dx) > 0.4 ? (dx > 0 ? 1 : -1) : 0
      luta.passo(PASSO_FIXO, { mover: dir, pegar: m.noChao && Math.abs(dx) <= 0.9 }, {})
      if (luta.consumirEventos().some((e) => e.tipo === 'membro_apanhado' && e.lutador === 0)) {
        apanhou = true
        break
      }
    }
    expect(apanhou).toBe(true)
    expect(luta.estado.lutadores[0].arma).not.toBeNull()

    // Avança o tempo até o membro voltar a crescer em P2
    let cresceu = false
    for (let i = 0; i < 1100; i++) {
      luta.passo(PASSO_FIXO, {}, {})
      if (luta.consumirEventos().some((e) => e.tipo === 'cresceu' && e.lutador === 1)) {
        cresceu = true
        break
      }
    }
    expect(cresceu).toBe(true)
    expect(luta.estado.lutadores[1].semBraco).toBeNull()
    expect(luta.estado.lutadores[1].semPerna).toBeNull()
  })

  it('encerra rondas em melhor de três e deixa o vencido sentado e tonto (sem morte)', () => {
    const luta = new Luta({ tempoRonda: 60, pausaRonda: 0.2, vitoriasAlvo: 2 })
    let prevAtacar = false

    for (let i = 0; i < 9600; i++) {
      if (luta.estado.fase === 'fim') break
      const [p1, p2] = luta.estado.lutadores
      const perto = Math.abs(p2.x - p1.x) <= 1.32
      const querAtacar = perto && (!p1.faseAtaque || p1.faseAtaque === 'golpe')
      const atacar = querAtacar && !prevAtacar
      prevAtacar = querAtacar
      luta.passo(PASSO_FIXO, { mover: perto ? 0 : 1, atacar }, {})
    }

    expect(luta.estado.fase).toBe('fim')
    expect(luta.estado.vencedor).toBe(0)
    expect(luta.estado.vitorias[0]).toBe(2)
    expect(luta.estado.lutadores[0].pose).toBe('ganha')
    expect(luta.estado.lutadores[1].pose).toBe('cai')
  })

  it('empata a ronda quando o tempo termina com a mesma energia', () => {
    const luta = new Luta({ tempoRonda: 1.0, pausaRonda: 0.2, vitoriasAlvo: 2 })
    luta.consumirEventos()

    for (let i = 0; i < 150; i++) luta.passo(PASSO_FIXO, {}, {})

    const evs = luta.consumirEventos()
    expect(evs.some((e) => e.tipo === 'empate_ronda')).toBe(true)
    expect(luta.estado.empates).toBe(1)
    expect(luta.estado.vitorias).toEqual([0, 0])
    expect(luta.estado.vencedor).toBeNull()
  })

  it('degrau 1 avisa por mais tempo e perde mais vezes do que o degrau 5 contra o mesmo jogador simulado', () => {
    const r1 = new RivalLuta(1, 10)
    const r5 = new RivalLuta(5, 10)
    expect(r1.avisoExtra).toBeGreaterThan(r5.avisoExtra)

    // Jogador simulado fixo e justo (só vê o estado público!)
    function simularPartida(degrau, semente) {
      const rival = new RivalLuta(degrau, semente)
      const rngJog = criarRngLuta(9000 + semente)
      const luta = new Luta({ tempoRonda: 60, pausaRonda: 0.15, vitoriasAlvo: 2, avisoExtra2: rival.avisoExtra })
      let esperaJ = 0.25
      let pulsoJ = false
      const dt = 1 / 60

      for (let f = 0; f < 9000; f++) {
        const est = luta.estado
        if (est.fase === 'fim') break
        const [p1, p2] = est.lutadores
        const dx = p2.x - p1.x
        const dist = Math.abs(dx)
        esperaJ = Math.max(0, esperaJ - dt)

        const c1 = { mover: 0, atacar: false, defender: false, aparar: false, pegar: false }
        if (est.fase === 'luta') {
          if (p2.faseAtaque === 'aviso' && dist < 1.8 && !p1.faseAtaque && rngJog() < 0.20) {
            c1.aparar = true
          } else if (dist > 1.32) {
            c1.mover = dx >= 0 ? 1 : -1
          } else if (!p1.faseAtaque && esperaJ <= 0) {
            c1.atacar = true
            esperaJ = 0.55 + rngJog() * 0.35
            pulsoJ = false
          } else if (p1.faseAtaque === 'golpe' && p1.combo < 2 && !pulsoJ) {
            c1.atacar = true
            pulsoJ = true
          }
        }

        const c2 = rival.decidir(est, dt, 1)
        luta.passo(dt, c1, c2)
      }
      return luta.estado.vencedor
    }

    let derrotasDegrau1 = 0
    let derrotasDegrau5 = 0
    const sementes = [11, 22, 33, 44, 55, 66, 77, 88, 99, 111]
    for (const sem of sementes) {
      if (simularPartida(1, sem) === 0) derrotasDegrau1++
      if (simularPartida(5, sem) === 0) derrotasDegrau5++
    }

    // Degrau 1 deve perder claramente mais vezes do que o degrau 5 contra o mesmo jogador simulado!
    expect(derrotasDegrau1).toBeGreaterThan(derrotasDegrau5)
  })

  it('liga Passeio/Aventura/Desafio aos degraus e oferece ajuda em 3 passos após 2 derrotas seguidas', () => {
    const r = new RitmoLuta(null)
    r.definirRitmo('passeio')
    expect(r.degrau).toBe(1)
    r.definirRitmo('desafio')
    expect(r.degrau).toBe(5)
    r.definirRitmo('aventura')
    expect(r.degrau).toBe(3)

    // Duas rondas perdidas seguidas -> raposa oferece ajuda; 3 passos progressivos
    r.registrarRonda(1, 12)
    expect(r.ofertaAjuda).toBe(false)
    r.registrarRonda(1, 12)
    expect(r.ofertaAjuda).toBe(true)

    expect(r.aceitarAjuda()).toBe(1)
    expect(r.falaRaposa).toBe(FRASES_AJUDA[1])
    expect(r.mostraSinalRival).toBe(false)

    r.registrarRonda(1, 12)
    r.registrarRonda(1, 12)
    expect(r.ofertaAjuda).toBe(true)
    expect(r.aceitarAjuda()).toBe(2)
    expect(r.mostraSinalRival).toBe(true)
    expect(r.mostraAvisoAparar).toBe(false)

    r.registrarRonda(1, 12)
    r.registrarRonda(1, 12)
    expect(r.ofertaAjuda).toBe(true)
    expect(r.aceitarAjuda()).toBe(3)
    expect(r.mostraAvisoAparar).toBe(true)
  })

  it('mantém uma ronda normal entre 20 e 35 segundos no Passeio e na Aventura com dois lutadores simulados', () => {
    function medirRonda(degrau1, degrau2, semente) {
      const a = new RivalLuta(degrau1, semente)
      const b = new RivalLuta(degrau2, semente + 31)
      const luta = new Luta({ tempoRonda: 60, vitoriasAlvo: 1, avisoExtra1: a.avisoExtra, avisoExtra2: b.avisoExtra })
      const dt = 1 / 60
      let dur = 0
      for (let f = 0; f < 3600; f++) {
        const est = luta.estado
        if (est.fase !== 'luta') break
        const c1 = a.decidir(est, dt, 0)
        const c2 = b.decidir(est, dt, 1)
        luta.passo(dt, c1, c2)
        dur += dt
      }
      return dur
    }

    // Simula lutadores em Passeio (degrau 1 vs degrau 2) e Aventura (degrau 3 vs degrau 3)
    const medias = [
      [1, 2],
      [3, 3],
    ].map(([d1, d2]) => {
      const durs = [7, 19, 41, 67].map((s) => medirRonda(d1, d2, s))
      return durs.reduce((x, y) => x + y, 0) / durs.length
    })

    for (const media of medias) {
      expect(media).toBeGreaterThanOrEqual(20)
      expect(media).toBeLessThanOrEqual(35)
    }
  })
})

// Só comandos da página. K mantido antes do ataque protege, um toque no
// final do aviso apara. Quem protege contra-ataca quando a série acaba.
function simular(degrau, tipo, estilo, seed, intervalo = 7) {
  let rival = new RivalLuta(degrau, seed, tipo)
  const luta = new Luta({ tipo2: tipo, avisoExtra2: rival.avisoExtra })
  const dt = 1 / 60
  let estado = luta.estado, guarda = 0, resposta = 0, aviso = 0
  for (let quadro = 0; quadro < 60 * 260; quadro++) {
    const [eu, ele] = estado.lutadores
    const perto = ele.x - eu.x <= 1.32
    const jogador = { mover: perto ? 0 : 1 }
    if (estilo === 'soco') {
      jogador.atacar = quadro % intervalo === 0
    } else {
      aviso -= dt
      resposta -= dt
      guarda -= dt
      if (ele.pose === 'tonto') resposta = .32
      if (ele.faseAtaque === 'fim' && resposta <= 0) resposta = .48
      if (resposta > 0) {
        jogador.atacar = perto && (!eu.faseAtaque || eu.faseAtaque === 'golpe')
      } else if (estilo === 'defesa') {
        if (perto && guarda <= 0) guarda = .52
        jogador.defender = guarda > 0 || ele.faseAtaque === 'aviso'
      } else {
        jogador.defender = ele.faseAtaque === 'aviso' && aviso < .11
      }
    }
    estado = luta.passo(dt, jogador, rival.decidir(estado, dt))
    for (const e of luta.consumirEventos()) {
      if (e.tipo === 'aviso_soco' && e.lutador === 1) aviso = e.duracao
      if (e.tipo === 'fim_ronda') rival = new RivalLuta(degrau, seed + e.ronda * 7, tipo)
      if (e.tipo === 'inicio_ronda') resposta = guarda = aviso = 0
    }
    if (estado.fase === 'fim') return estado.vencedor
  }
  throw Error('Partida sem fim')
}

describe('Personalidades na bancada', () => {
  it('cada legume anuncia um padrão próprio e deixa uma abertura', () => {
    expect(new Set(DICAS_RIVAL).size).toBe(4)
    function observar(tipo) {
      const r = new RivalLuta(3, 37, tipo)
      const l = new Luta({ tipo2: tipo, avisoExtra2: r.avisoExtra })
      const poses = new Set(), golpes = []
      let respiro = 0
      for (let i = 0; i < 360; i++) {
        const c = r.decidir(l.estado)
        const e = l.passo(1 / 60, {}, c)
        if (!golpes.length && c.mover > 0) poses.add('recua')
        if (!golpes.length && c.defender) poses.add('guarda')
        for (const ev of l.consumirEventos()) {
          if (ev.tipo !== 'aviso_soco') continue
          if (ev.combo === 1 && golpes.length) return { poses, golpes, respiro }
          golpes.push(ev.combo)
        }
        if (golpes.length && e.lutadores[1].pose === 'parado') respiro++
      }
      throw Error('Rival não retomou o ataque')
    }
    const batata = observar(0), cenoura = observar(1), beringela = observar(2)
    expect(batata.poses.has('guarda')).toBe(true)
    expect(batata.golpes).toEqual([1, 2])
    expect(cenoura.golpes).toEqual([1, 2, 3])
    expect(cenoura.respiro).toBeGreaterThanOrEqual(28)
    expect(beringela.poses.has('recua')).toBe(true)
    expect(observar(3).golpes).toEqual([1, 2, 3])
    expect(new RivalLuta(3, 37, 3).avisoExtra).toBeGreaterThan(new RivalLuta(3, 37, 1).avisoExtra)
  })

  it('mesma semente e entradas repetem golpes, tempos e resultado', () => {
    function registro(tipo) {
      const r = new RivalLuta(3, 31, tipo)
      const l = new Luta({ avisoExtra2: r.avisoExtra })
      const eventos = []
      for (let i = 0; i < 600; i++) {
        l.passo(1 / 60, { atacar: i % 8 === 0 }, r.decidir(l.estado))
        eventos.push(...l.consumirEventos())
      }
      return eventos
    }
    for (const tipo of [undefined, 0, 1, 2, 3]) expect(registro(tipo)).toEqual(registro(tipo))
  })

  const sementes = Array.from({ length: 10 }, (_, i) => 11 + i * 17)
  for (const combate of ['passeio', 'aventura', 'desafio']) {
    it.each([0, 1, 2, 3])(combate + ' contra tipo %i, dez partidas por estratégia', tipo => {
      const { degrau } = new RitmoLuta({ combate, tipo2: tipo })
      const vitorias = ['soco', 'defesa', 'apara'].map(estilo =>
        sementes.filter(seed => simular(degrau, tipo, estilo, seed) === 0).length)
      const [soco, defesa, apara] = vitorias
      if (combate === 'passeio') expect(soco).toBeGreaterThanOrEqual(8)
      if (combate === 'desafio') {
        expect(soco).toBe(0)
        for (const intervalo of [3, 5, 9, 12, 15, 21, 30]) {
          expect(simular(degrau, tipo, 'soco', 109, intervalo)).toBe(1)
        }
      }
      expect(defesa).toBeGreaterThan(0)
      expect(apara).toBeGreaterThanOrEqual(soco)
    })
  }
})

it('silenciar e reativar os canais não deixa escapar o primeiro golpe', () => {
  const fontes = []
  class Contexto {
    currentTime = 0
    createBuffer(_, n) {
      const dados = new Float32Array(n)
      return { getChannelData: () => dados }
    }
    createGain() {
      const gain = { cancelScheduledValues() {}, setTargetAtTime() {}, setValueAtTime() {} }
      return { gain, connect: alvo => alvo, disconnect() {} }
    }
    createDynamicsCompressor() {
      return { threshold: {}, knee: {}, ratio: {}, attack: {}, connect() {} }
    }
    createBufferSource() {
      return { playbackRate: {}, connect: alvo => alvo, start() { fontes.push(this) } }
    }
    async close() {}
  }
  vi.stubGlobal('AudioContext', Contexto)
  vi.stubGlobal('window', Object.assign(new EventTarget(), { AudioContext: Contexto }))
  vi.stubGlobal('document', new EventTarget())
  const pref = { ambiente: 80, efeitos: 80, limite: true }
  const sons = criarSonsLuta(pref)
  try {
    window.dispatchEvent(new Event('keydown'))
    function bater(ambiente, efeitos) {
      Object.assign(pref, { ambiente, efeitos })
      fontes.length = 0
      sons.atualizar({ eventos: [{ tipo: 'acerto', combo: 3 }] }, 1)
      return fontes.slice()
    }
    const [soco, torcida] = bater(80, 80)
    expect(soco.buffer).not.toBe(torcida.buffer)
    expect(bater(0, 0)).toHaveLength(0)
    expect(bater(80, 0)[0].buffer).toBe(torcida.buffer)
    const [novo] = bater(0, 80)
    expect(novo.buffer).toBe(soco.buffer)
    expect(novo.playbackRate.value).not.toBe(soco.playbackRate.value)
  } finally {
    sons.desligar()
    vi.unstubAllGlobals()
  }
})
