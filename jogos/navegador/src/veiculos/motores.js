// Som contínuo dos veículos com Web Audio sintetizado (sem arquivos de áudio, sem Three.js, sem DOM).
// Duas partes separadas:
// 1. `parametrosMotor(tipo, estado)`: função pura que calcula { tom, volume, filtro, ruido, batida, noAr }.
// 2. `criarMotores(contexto)`: grafo fixo de nós reutilizados (zero nós novos por quadro),
//    transições suaves sem estalos, um veículo de cada vez e liberação completa em `desligar()`.
//
// Como ligar em `src/mundo.js` (depois de `conduz` e `audio`):
//   import { criarMotores } from './veiculos/motores.js'
//   const motores = criarMotores()
//   addEventListener('pointerdown', () => motores.desbloquear(), { passive: true })
//   addEventListener('keydown', () => motores.desbloquear())
//   document.addEventListener('visibilitychange', () => motores.definirPausa(document.hidden))
//   // Dentro de `quadro(dt)`:
//   const v = conduz.ativo ? garagem.frota.ativo : null
//   motores.atualizar(v?.id ?? null, v ? {
//     velocidade: v.velocidade, acelerar: e.z, turbo: e.correr && (v.id !== 'nave' || e.z > .15),
//     pousada: v.pousada, noChao: v._fisica?.noChao, noMar: v._fisica?.noMar,
//     energia: v._fisica?.energia, vela: v._fisica?.vela, derrapa: v._fisica?.derrapa,
//     velMax: v.id === 'kart' ? 8.5 : v.id === 'barco' ? 7.2 : 12.5,
//   } : null, dt)

const { abs, min, max } = Math

export const TIPOS_MOTOR = Object.freeze(['kart', 'barco', 'nave', 'vagonete'])

// Velocidades de referência padrão (m/s) da vitrine; no mapa `velMax` vem do veículo.
export const VEL_REFERENCIA = Object.freeze({
  kart: 14,
  barco: 10,
  nave: 18,
  vagonete: 18,
})

// Tetos globais para manter o som agradável atrás dos efeitos do jogo,
// sem agudos cortantes nem subgraves a tremer.
export const LIMITES_SOM = Object.freeze({
  tomMin: 60,
  tomMax: 580,
  volumeMax: 0.14,
  filtroMin: 200,
  filtroMax: 1550,
  ruidoMax: 0.14,
  batidaMax: 10.5,
})

// Nível de saída medido no navegador: os quatro ficam com a mesma força a andar,
// abaixo dos efeitos do jogo.
export const NIVEL = Object.freeze({ kart: 0.64, barco: 1.33, nave: 0.48, vagonete: 1.15 })

const num = (v, padrao = 0) => (Number.isFinite(v) ? v : padrao)
const limitar = (v, a, b) => min(b, max(a, num(v, a)))
const suavizar01 = x => {
  const t = limitar(x, 0, 1)
  return t * (2 - t) // curva suave: responde logo ao arrancar sem saltar no topo
}

const SILENCIO = Object.freeze({
  tom: 0,
  volume: 0,
  filtro: LIMITES_SOM.filtroMin,
  ruido: 0,
  batida: 0,
  noAr: false,
})

/**
 * Calcula, de forma pura, os parâmetros sonoros a partir do estado do veículo.
 * Aceita velocidade negativa (marcha atrás) usando o módulo e tolera valores inválidos.
 */
export function parametrosMotor(tipo, estado = {}) {
  if (!TIPOS_MOTOR.includes(tipo)) return { ...SILENCIO }
  const e = estado && typeof estado === 'object' ? estado : {}

  const velBruta = Number.isFinite(e.velocidade)
    ? e.velocidade
    : (Number.isFinite(e.rapidez) ? e.rapidez : 0)
  const vel = abs(velBruta)
  const ref = Number.isFinite(e.velMax) && e.velMax > 0.5 ? e.velMax : VEL_REFERENCIA[tipo]
  const vLin = limitar(vel / ref, 0, 1.35)
  const vNorm = suavizar01(min(1, vLin))
  const vExtra = max(0, vLin - 1) // folga acima da velocidade normal (ex.: turbo)

  const aceleracao = limitar(abs(num(e.acelerar, 0)), 0, 1)
  const turbo = Boolean(e.turbo)
  const energia = limitar(e.energia === undefined ? 1 : e.energia, 0, 1)
  const derrapa = Boolean(e.derrapa)

  if (tipo === 'kart') {
    const noChao = e.noChao !== false
    const noAr = !noChao
    // Motorzinho redondo e brincalhão: quente em marcha lenta, vivo ao acelerar.
    let tom = 84 + vNorm * 100 + vExtra * 22 + aceleracao * 12 + (turbo ? 26 : 0)
    if (noAr && aceleracao > 0.05) tom += 14 * aceleracao
    let volume = 0.008 + vNorm * 0.074 + vExtra * 0.010 + aceleracao * 0.010 + (turbo ? 0.016 : 0)
    let filtro = 260 + vNorm * 620 + vExtra * 110 + aceleracao * 95 + (turbo ? 210 : 0)
    let ruido = 0.002 + vNorm * 0.020 + (turbo ? 0.008 : 0) + (derrapa && noChao ? 0.015 : 0)
    if (noAr) {
      volume *= 0.72
      filtro *= 0.88
      ruido = 0.004 + (turbo ? 0.006 : 0)
    }
    return {
      tom: limitar(tom, LIMITES_SOM.tomMin, 250),
      volume: limitar(volume, 0, 0.115),
      filtro: limitar(filtro, LIMITES_SOM.filtroMin, 1250),
      ruido: limitar(ruido, 0, 0.048),
      batida: 0,
      noAr,
    }
  }

  if (tipo === 'barco') {
    const noMar = e.noMar !== false && e.noChao !== false
    const noAr = !noMar
    const vela = limitar(e.vela === undefined ? (turbo ? 1 : 0.22) : e.vela, 0, 1)
    // Sem motor: `tom` guia a ressonância do vento na vela; `ruido` e `filtro` guiam a água no casco.
    let tom = 220 + vNorm * 225 + vExtra * 45 + vela * 32 + (turbo ? 55 : 0)
    let volume = 0.006 + vNorm * 0.082 + vExtra * 0.012 + (turbo ? 0.020 : 0)
    let filtro = 300 + vNorm * 760 + vExtra * 130 + (turbo ? 240 : 0)
    let ruido = 0.007 + vNorm * 0.080 + vExtra * 0.014 + vela * 0.008 + (turbo ? 0.022 : 0)
    if (noAr) {
      volume *= 0.48
      filtro *= 0.76
      ruido *= 0.52
    }
    return {
      tom: limitar(tom, 180, LIMITES_SOM.tomMax),
      volume: limitar(volume, 0, 0.125),
      filtro: limitar(filtro, LIMITES_SOM.filtroMin, 1480),
      ruido: limitar(ruido, 0, 0.130),
      batida: 0,
      noAr,
    }
  }

  if (tipo === 'nave') {
    const pousada = Boolean(e.pousada) || e.noChao === true
    const noAr = !pousada
    const parado = pousada && vel < 0.2 && aceleracao < 0.05 && !turbo
    // Zumbido suave e macio de estrela flutuante; pousada fica quase calada.
    const tom = (parado ? 108 : 118) + vNorm * 118 + vExtra * 26 + aceleracao * 10 + (turbo ? 42 : 0)
    let volume = (parado ? 0.004 : 0.011) + vNorm * 0.068 + vExtra * 0.010 + aceleracao * 0.008 + (turbo ? 0.018 : 0)
    let filtro = (parado ? 290 : 350) + vNorm * 680 + vExtra * 140 + (turbo ? 240 + energia * 60 : 0)
    let ruido = (parado ? 0.001 : 0.003) + vNorm * 0.020 + (turbo ? 0.018 : 0)
    if (pousada && !parado) {
      volume *= 0.7
      filtro *= 0.85
    }
    return {
      tom: limitar(tom, 95, 320),
      volume: limitar(volume, 0, 0.110),
      filtro: limitar(filtro, LIMITES_SOM.filtroMin, 1480),
      ruido: limitar(ruido, 0, 0.050),
      batida: 0,
      noAr,
    }
  }

  // Vagonete: rodas no trilho com batida rítmica ligada à velocidade + sopro dos barris-foguete.
  const noTrilho = e.noTrilho !== false && e.noChao !== false
  const noAr = !noTrilho
  let tom = 92 + vNorm * 102 + vExtra * 22 + aceleracao * 8 + (turbo ? 32 : 0)
  let volume = 0.005 + vNorm * 0.078 + vExtra * 0.012 + (turbo ? 0.020 : 0)
  let filtro = 280 + vNorm * 680 + vExtra * 130 + (turbo ? 260 : 0)
  let ruido = 0.002 + vNorm * 0.044 + vExtra * 0.010 + (turbo ? 0.026 : 0) + (derrapa && noTrilho ? 0.012 : 0)
  let batida = noTrilho && vel >= 0.25 ? limitar(vel / 2.1, 1.0, LIMITES_SOM.batidaMax) : 0
  if (noAr) {
    batida = 0
    volume *= turbo ? 0.66 : 0.42
    filtro *= turbo ? 0.90 : 0.72
    ruido *= turbo ? 0.82 : 0.38
  }
  return {
    tom: limitar(tom, LIMITES_SOM.tomMin, 260),
    volume: limitar(volume, 0, 0.118),
    filtro: limitar(filtro, LIMITES_SOM.filtroMin, 1450),
    ruido: limitar(ruido, 0, 0.088),
    batida,
    noAr,
  }
}

// ---------- Síntese Web Audio com grafo fixo (sem criar nós durante os quadros)

function contextoNativo() {
  const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext
  if (typeof Ctor !== 'function') return null
  try {
    return new Ctor()
  } catch {
    return null
  }
}

function criarBufferRuido(ctx) {
  const taxa = Number.isFinite(ctx.sampleRate) && ctx.sampleRate > 0 ? ctx.sampleRate : 44100
  const tamanho = max(256, Math.floor(taxa * 2))
  const buffer = ctx.createBuffer(1, tamanho, taxa)
  const canal = buffer.getChannelData(0)
  // Ruído rosa suave determinístico: evita chiado áspero de ruído branco puro.
  let semente = 0x51a7b3c9
  let y = 0
  for (let i = 0; i < canal.length; i++) {
    semente = (Math.imul(semente, 1664525) + 1013904223) >>> 0
    const branco = (semente / 0x80000000) - 1
    y = y * 0.74 + branco * 0.26
    canal[i] = y * 1.45
  }
  return buffer
}

function ajustarParam(param, valor, agora, tau) {
  if (!param || !Number.isFinite(valor)) return
  if (typeof param.setTargetAtTime === 'function') {
    param.setTargetAtTime(valor, agora, tau)
  } else {
    param.value = valor
  }
}

function tempoSeguro(ctx) {
  return Number.isFinite(ctx?.currentTime) ? ctx.currentTime : 0
}

/**
 * Cria o sintetizador contínuo dos veículos.
 * - `contexto`: `AudioContext` opcional (injetável nos testes). Se omitido, cria sob demanda
 *   em `desbloquear()`. Se `null` ou sem Web Audio, roda calado e sem erros.
 */
export function criarMotores(contexto) {
  const temContextoExterno = contexto !== undefined
  let ctx = temContextoExterno ? contexto : null
  let donoContexto = false
  let grafo = null
  let ligado = true
  let pausado = false
  let desligado = false

  let tipoAtual = null
  let proximoTipo = null
  let trocaRestante = 0
  let ultimo = { ...SILENCIO }

  function montarGrafo() {
    if (grafo || !ctx || desligado) return Boolean(grafo)
    try {
      const agora = tempoSeguro(ctx)
      const master = ctx.createGain()
      master.gain.value = 0
      master.connect(ctx.destination)

      // Ramo tonal (kart, nave, corpo do vagonete; zerado no barco).
      const tomFiltro = ctx.createBiquadFilter()
      tomFiltro.type = 'lowpass'
      tomFiltro.frequency.value = 320
      tomFiltro.Q.value = 0.7
      tomFiltro.connect(master)

      const modGanho = ctx.createGain()
      modGanho.gain.value = 1
      modGanho.connect(tomFiltro)

      const tomGanho = ctx.createGain()
      tomGanho.gain.value = 0
      tomGanho.connect(modGanho)

      const osc1 = ctx.createOscillator()
      osc1.type = 'triangle'
      osc1.frequency.value = 100
      osc1.connect(tomGanho)

      const osc2Ganho = ctx.createGain()
      osc2Ganho.gain.value = 0
      osc2Ganho.connect(tomGanho)

      const osc2 = ctx.createOscillator()
      osc2.type = 'sine'
      osc2.frequency.value = 150
      osc2.connect(osc2Ganho)

      const pulsoLfo = ctx.createOscillator()
      pulsoLfo.type = 'sine'
      pulsoLfo.frequency.value = 12
      const pulsoProf = ctx.createGain()
      pulsoProf.gain.value = 0
      pulsoLfo.connect(pulsoProf)
      pulsoProf.connect(modGanho.gain)

      // Ramo de ruído contínuo (água no casco, pneus, ar da nave, rolagem do vagonete).
      const ruidoFonte = ctx.createBufferSource()
      ruidoFonte.buffer = criarBufferRuido(ctx)
      ruidoFonte.loop = true

      const ruidoFiltro = ctx.createBiquadFilter()
      ruidoFiltro.type = 'lowpass'
      ruidoFiltro.frequency.value = 400
      ruidoFiltro.Q.value = 0.8
      const ruidoGanho = ctx.createGain()
      ruidoGanho.gain.value = 0
      ruidoFonte.connect(ruidoFiltro)
      ruidoFiltro.connect(ruidoGanho)
      ruidoGanho.connect(master)

      // Ramo de ressonância/batida (vento na vela do barco ou batida de trilho do vagonete).
      const velaFiltro = ctx.createBiquadFilter()
      velaFiltro.type = 'bandpass'
      velaFiltro.frequency.value = 360
      velaFiltro.Q.value = 1.5
      const velaGanho = ctx.createGain()
      velaGanho.gain.value = 0
      const velaMod = ctx.createGain()
      velaMod.gain.value = 1
      ruidoFonte.connect(velaFiltro)
      velaFiltro.connect(velaGanho)
      velaGanho.connect(velaMod)
      velaMod.connect(master)

      const batidaLfo = ctx.createOscillator()
      batidaLfo.type = 'sine'
      batidaLfo.frequency.value = 2
      const batidaProf = ctx.createGain()
      batidaProf.gain.value = 0
      batidaLfo.connect(batidaProf)
      batidaProf.connect(velaMod.gain)

      osc1.start(agora)
      osc2.start(agora)
      pulsoLfo.start(agora)
      batidaLfo.start(agora)
      ruidoFonte.start(agora)

      grafo = {
        master, tomFiltro, modGanho, tomGanho, osc1, osc2, osc2Ganho,
        pulsoLfo, pulsoProf, ruidoFonte, ruidoFiltro, ruidoGanho,
        velaFiltro, velaGanho, velaMod, batidaLfo, batidaProf,
        fontes: [osc1, osc2, pulsoLfo, batidaLfo, ruidoFonte],
        todos: [
          master, tomFiltro, modGanho, tomGanho, osc1, osc2, osc2Ganho,
          pulsoLfo, pulsoProf, ruidoFonte, ruidoFiltro, ruidoGanho,
          velaFiltro, velaGanho, velaMod, batidaLfo, batidaProf,
        ],
      }
      return true
    } catch {
      grafo = null
      return false
    }
  }

  function aplicarTimbre(tipo) {
    if (!grafo) return
    if (tipo === 'kart') {
      grafo.osc1.type = 'triangle'
      grafo.ruidoFiltro.type = 'lowpass'
    } else if (tipo === 'barco') {
      grafo.osc1.type = 'sine'
      grafo.ruidoFiltro.type = 'lowpass'
    } else if (tipo === 'nave') {
      grafo.osc1.type = 'sine'
      grafo.ruidoFiltro.type = 'bandpass'
    } else if (tipo === 'vagonete') {
      grafo.osc1.type = 'triangle'
      grafo.ruidoFiltro.type = 'lowpass'
    }
  }

  function aplicarParametros(tipo, p, agora, tauFreq, tauGanho) {
    if (!grafo) return
    if (tipo === 'kart') {
      ajustarParam(grafo.osc1.frequency, p.tom, agora, tauFreq)
      ajustarParam(grafo.osc2.frequency, p.tom * 1.5, agora, tauFreq)
      ajustarParam(grafo.osc2Ganho.gain, 0.16, agora, tauGanho)
      ajustarParam(grafo.tomFiltro.frequency, p.filtro, agora, tauFreq)
      ajustarParam(grafo.tomFiltro.Q, 0.8, agora, tauGanho)
      ajustarParam(grafo.tomGanho.gain, p.volume, agora, tauGanho)
      ajustarParam(grafo.pulsoLfo.frequency, limitar(p.tom / 5.5, 10, 34), agora, tauFreq)
      ajustarParam(grafo.pulsoProf.gain, 0.13 * min(1, p.volume / 0.04), agora, tauGanho)

      ajustarParam(grafo.ruidoFiltro.frequency, max(200, p.filtro * 0.9), agora, tauFreq)
      ajustarParam(grafo.ruidoFiltro.Q, 0.7, agora, tauGanho)
      ajustarParam(grafo.ruidoGanho.gain, p.ruido, agora, tauGanho)

      ajustarParam(grafo.velaGanho.gain, 0, agora, tauGanho)
      ajustarParam(grafo.batidaProf.gain, 0, agora, tauGanho)
      return
    }

    if (tipo === 'barco') {
      // Barco sem motor: osciladores ficam em zero; só água no casco e vento na vela.
      ajustarParam(grafo.tomGanho.gain, 0, agora, tauGanho)
      ajustarParam(grafo.osc2Ganho.gain, 0, agora, tauGanho)
      ajustarParam(grafo.pulsoProf.gain, 0, agora, tauGanho)

      ajustarParam(grafo.ruidoFiltro.frequency, p.filtro, agora, tauFreq)
      ajustarParam(grafo.ruidoFiltro.Q, 0.8, agora, tauGanho)
      ajustarParam(grafo.ruidoGanho.gain, p.ruido * 0.78, agora, tauGanho)

      ajustarParam(grafo.velaFiltro.frequency, p.tom, agora, tauFreq)
      ajustarParam(grafo.velaFiltro.Q, 1.35, agora, tauGanho)
      ajustarParam(grafo.velaGanho.gain, p.volume * 0.62, agora, tauGanho)
      ajustarParam(grafo.batidaLfo.frequency, 0.55, agora, tauFreq)
      ajustarParam(grafo.batidaProf.gain, 0.18, agora, tauGanho)
      return
    }

    if (tipo === 'nave') {
      ajustarParam(grafo.osc1.frequency, p.tom, agora, tauFreq)
      ajustarParam(grafo.osc2.frequency, p.tom * 1.498, agora, tauFreq)
      ajustarParam(grafo.osc2Ganho.gain, 0.30, agora, tauGanho)
      ajustarParam(grafo.tomFiltro.frequency, p.filtro, agora, tauFreq)
      ajustarParam(grafo.tomFiltro.Q, 0.6, agora, tauGanho)
      ajustarParam(grafo.tomGanho.gain, p.volume, agora, tauGanho)
      ajustarParam(grafo.pulsoLfo.frequency, 2.8, agora, tauFreq)
      ajustarParam(grafo.pulsoProf.gain, 0.05, agora, tauGanho)

      ajustarParam(grafo.ruidoFiltro.frequency, max(240, p.filtro * 0.85), agora, tauFreq)
      ajustarParam(grafo.ruidoFiltro.Q, 1.1, agora, tauGanho)
      ajustarParam(grafo.ruidoGanho.gain, p.ruido, agora, tauGanho)

      ajustarParam(grafo.velaGanho.gain, 0, agora, tauGanho)
      ajustarParam(grafo.batidaProf.gain, 0, agora, tauGanho)
      return
    }

    // Vagonete: rolagem de rodas + batida rítmica no trilho.
    ajustarParam(grafo.osc1.frequency, p.tom, agora, tauFreq)
    ajustarParam(grafo.osc2.frequency, max(60, p.tom * 0.75), agora, tauFreq)
    ajustarParam(grafo.osc2Ganho.gain, 0.18, agora, tauGanho)
    ajustarParam(grafo.tomFiltro.frequency, p.filtro, agora, tauFreq)
    ajustarParam(grafo.tomFiltro.Q, 0.7, agora, tauGanho)
    ajustarParam(grafo.tomGanho.gain, p.volume * 0.55, agora, tauGanho)
    ajustarParam(grafo.pulsoLfo.frequency, 6, agora, tauFreq)
    ajustarParam(grafo.pulsoProf.gain, 0.04, agora, tauGanho)

    ajustarParam(grafo.ruidoFiltro.frequency, p.filtro, agora, tauFreq)
    ajustarParam(grafo.ruidoFiltro.Q, 0.85, agora, tauGanho)
    ajustarParam(grafo.ruidoGanho.gain, p.ruido * 0.85, agora, tauGanho)

    const temBatida = p.batida > 0
    ajustarParam(grafo.velaFiltro.frequency, min(1100, 380 + p.filtro * 0.45), agora, tauFreq)
    ajustarParam(grafo.velaFiltro.Q, 2.2, agora, tauGanho)
    ajustarParam(grafo.velaGanho.gain, temBatida ? p.volume * 0.55 : 0, agora, tauGanho)
    ajustarParam(grafo.batidaLfo.frequency, temBatida ? p.batida : 1, agora, tauFreq)
    ajustarParam(grafo.batidaProf.gain, temBatida ? 0.65 : 0, agora, tauGanho)
  }

  function silenciarSuave(tau = 0.045) {
    if (!grafo || !ctx) return
    const agora = tempoSeguro(ctx)
    ajustarParam(grafo.master.gain, 0, agora, tau)
  }

  return {
    get ligado() { return ligado },
    get pausado() { return pausado },
    get ativo() { return proximoTipo ?? tipoAtual },
    get pronto() { return Boolean(grafo && ctx && !desligado) },
    get desligado() { return desligado },
    get ultimo() { return { ...ultimo } },

    desbloquear() {
      if (desligado) return false
      if (!ctx && !temContextoExterno) {
        ctx = contextoNativo()
        donoContexto = Boolean(ctx)
      }
      if (!ctx) return false
      montarGrafo()
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        try {
          const promessa = ctx.resume()
          if (promessa && typeof promessa.catch === 'function') promessa.catch(() => {})
        } catch {
          // Navegador ainda aguardando gesto do usuário.
        }
      }
      return Boolean(grafo)
    },

    definirLigado(sim) {
      ligado = Boolean(sim)
      if (!ligado) silenciarSuave(0.035)
      return ligado
    },

    alternar() {
      return this.definirLigado(!ligado)
    },

    definirPausa(sim) {
      pausado = Boolean(sim)
      if (pausado) silenciarSuave(0.035)
    },

    silenciar() {
      tipoAtual = null
      proximoTipo = null
      trocaRestante = 0
      ultimo = { ...SILENCIO }
      silenciarSuave(0.045)
    },

    atualizar(tipo, estado = {}, dt = 1 / 60) {
      if (desligado) return { ...SILENCIO }
      const passo = Number.isFinite(dt) && dt > 0 ? min(dt, 0.1) : 1 / 60
      const valido = TIPOS_MOTOR.includes(tipo) ? tipo : null

      if (!valido) {
        this.silenciar()
        return { ...SILENCIO }
      }

      ultimo = parametrosMotor(valido, estado)
      if (!ctx) return { ...ultimo }
      if (!grafo && !montarGrafo()) return { ...ultimo }

      const agora = tempoSeguro(ctx)
      const rodando = ctx.state === undefined || ctx.state === 'running'
      if (!ligado || pausado || !rodando) {
        ajustarParam(grafo.master.gain, 0, agora, 0.035)
        return { ...ultimo }
      }

      // Troca de veículo com breve queda suave para 0 antes de alterar o timbre (sem estalo).
      if (valido !== tipoAtual) {
        if (tipoAtual === null) {
          tipoAtual = valido
          proximoTipo = null
          trocaRestante = 0
          aplicarTimbre(tipoAtual)
        } else {
          if (proximoTipo !== valido) {
            proximoTipo = valido
            trocaRestante = max(trocaRestante, 0.04)
          }
          trocaRestante -= passo
          ajustarParam(grafo.master.gain, 0, agora, 0.015)
          if (trocaRestante > 0) return { ...ultimo }
          tipoAtual = proximoTipo
          proximoTipo = null
          trocaRestante = 0
          aplicarTimbre(tipoAtual)
        }
      } else {
        proximoTipo = null
        trocaRestante = 0
      }

      aplicarParametros(tipoAtual, ultimo, agora, 0.045, 0.05)
      ajustarParam(grafo.master.gain, NIVEL[tipoAtual], agora, 0.05)
      return { ...ultimo }
    },

    desligar() {
      if (desligado) return
      desligado = true
      tipoAtual = null
      proximoTipo = null
      trocaRestante = 0
      ultimo = { ...SILENCIO }

      if (grafo) {
        for (const fonte of grafo.fontes) {
          try { fonte.stop?.() } catch { /* já parada */ }
        }
        for (const no of grafo.todos) {
          try { no.disconnect?.() } catch { /* já desconectado */ }
        }
        grafo = null
      }
      if (donoContexto && ctx && typeof ctx.close === 'function') {
        try {
          const promessa = ctx.close()
          if (promessa && typeof promessa.catch === 'function') promessa.catch(() => {})
        } catch { /* ignorar */ }
      }
      ctx = null
    },
  }
}
