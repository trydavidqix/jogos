// Efeitos da bancada. Gerados uma vez por página e tocados pelo limitador do conforto.
import { audioDaPagina } from '../conforto/audio.js'

const TAU = Math.PI * 2
const { sin, exp, min, max } = Math

function criarBanco(ctx) {
  const banco = {}
  let s = 523
  function acaso() {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }

  // Cada camada tem ataque e cauda próprios. O início nunca é um degrau.
  function som(nome, segundos, desenhar, hz = 24000) {
    const b = ctx.createBuffer(1, Math.ceil(hz * segundos), hz)
    const dados = b.getChannelData(0)
    function camada(inicio, duracao, ataque, volume, amostra) {
      const de = Math.round(inicio * hz), n = min(dados.length - de, Math.round(duracao * hz))
      for (let i = 0; i < n; i++) {
        const u = i / n, t = i / hz
        const borda = min(1, t / ataque, (1 - u) * 6)
        dados[de + i] += amostra(u, t) * borda * volume
      }
    }
    function corpo(inicio, duracao, de, ate, volume, ataque = .006) {
      let fase = 0
      camada(inicio, duracao, ataque, volume, u => {
        fase += TAU * (ate + (de - ate) * exp(-6 * u)) / hz
        return sin(fase) * exp(-4.2 * u)
      })
    }
    // Ruído entre duas frequências: folhas, ar deslocado, polpa e palmas.
    function sopro(inicio, duracao, grave, agudo, volume, ataque = .004) {
      const a = 1 - exp(-TAU * grave / hz), b = 1 - exp(-TAU * agudo / hz)
      let lento = 0, rapido = 0
      camada(inicio, duracao, ataque, volume, (u, t) => {
        const r = acaso() * 2 - 1
        lento += a * (r - lento)
        rapido += b * (r - rapido)
        return (rapido - lento) * exp(-4 * max(0, t - ataque) / duracao)
      })
    }
    desenhar(corpo, sopro, camada, hz)
    banco[nome] = b
  }

  som('folhas', .13, (_, ar) => ar(0, .13, 930, 3600, .21, .044))
  som('soco', .21, (_, ar) => {
    ar(0, .21, 100, 970, .95, .058)
    ar(.012, .15, 520, 2650, .26, .035)
  })
  // Mais peso, menos altura e mais polpa a cada soco da sequência.
  for (let i = 1; i <= 3; i++) {
    som('polpa' + i, .32, (corpo, ar) => {
      corpo(0, .14 + i * .05, 292 - 48 * i, 146 - 29 * i, .46 + .08 * i)
      corpo(.017, .11, 410 - i * 31, 166, .2)
      if (i > 1) ar(.049, .095, 860, 3750, .35)
      ar(0, .105, 350, 3100, .49)
      for (let k = 0; k <= i; k++) {
        const inicio = .024 + k * .021 + acaso() * .012
        corpo(inicio, .075, 245 + acaso() * 80, 530 + acaso() * 250, .17)
        ar(inicio, .048, 800, 4500, .16)
      }
    })
  }
  som('guarda', .22, (corpo, ar) => {
    corpo(0, .19, 170, 124, .52)
    corpo(.018, .12, 340, 310, .24)
    ar(0, .16, 170, 1320, .65)
  })
  som('apara', .55, (corpo, ar) => {
    corpo(0, .14, 304, 155, .39)
    ar(0, .09, 600, 3200, .34)
    corpo(.018, .44, 687, 747, .34)
    corpo(.034, .51, 1144, 1158, .21)
    corpo(.047, .25, 1820, 1812, .09)
  })
  som('talo', .37, (corpo, ar) => {
    ar(0, .063, 890, 4400, .64)
    ar(.031, .09, 560, 3700, .44)
    corpo(.043, .19, 142, 495, .52)
    corpo(.06, .24, 268, 108, .36)
  })
  som('pega', .29, (corpo, ar) => {
    ar(0, .17, 400, 2900, .35, .033)
    corpo(.023, .11, 155, 296, .39)
    corpo(.088, .19, 450, 655, .29)
  })
  som('broto', .63, (corpo, ar) => {
    ar(0, .54, 600, 2400, .28, .23)
    for (let i = 0; i < 4; i++) corpo(i * .096, .21, 163 + 54 * i, 295 + 121 * i, .28, .018)
    ar(.34, .27, 1050, 4600, .26, .042)
  })
  for (const fim of [false, true]) {
    som(fim ? 'fim' : 'inicio', fim ? 1.5 : 1.2, (corpo, ar) => {
      for (const t of fim ? [0, .29] : [0]) {
        ar(t, .08, 400, 2700, .28)
        corpo(t, 1.16, 536, 530, .31)
        corpo(t, .89, 542, 535, .17)
        corpo(t, .62, 1323, 1320, .12)
        corpo(t, .35, 2059, 2050, .051)
      }
    })
  }

  // Torcida em pequenos grupos, com vogais em alturas e tempos diferentes.
  // Palmas mais espaçadas no fim. Não fica nenhum loop tocando no menu.
  const vogal = Float32Array.from({ length: 1024 }, (_, i) => {
    const x = TAU * i / 1024
    return sin(x) + .75 * sin(2 * x) + .47 * sin(3 * x)
  })
  for (const festa of [false, true]) {
    som(festa ? 'festa' : 'torcida', festa ? 2.25 : 1.12, (_, ar, camada, hz) => {
      const duracao = festa ? 1.95 : .87
      ar(0, duracao, 250, 2250, .56, .19)
      for (let i = 0; i < 17; i++) {
        let fase = acaso() * 1024
        const voz = 1024 * (167 + acaso() * 253) / hz, subida = acaso() * .4 - .06
        const inicio = duracao * .38 * acaso()
        camada(inicio, duracao * (.31 + acaso() * .42), .08, .036, u => {
          const onda = 4 * u * (1 - u)
          fase += voz * (1 + subida * onda - .11 * u)
          return onda * vogal[fase & 1023]
        })
      }
      for (let i = 0; i < (festa ? 57 : 11); i++) {
        const t = .16 + acaso() * duracao
        const palma = .055 + .105 * acaso()
        ar(t, .062, 640, 3450, palma)
        ar(t + .012, .095, 380, 1650, palma)
      }
    }, 12000)
  }
  som('vitoria', .95, (corpo, ar) => {
    for (let i = 0; i < 7; i++) {
      const t = .09 * i + .05 * acaso()
      corpo(t, .22, 135 + 90 * acaso(), 410 + 480 * acaso(), .33)
      ar(t, .18, 430, 2800, .29)
    }
  })
  return banco
}

const efeitos = {
  inicio_ronda: ['inicio', .43], fim_ronda: ['fim', .37, .17], empate_ronda: ['fim', .37, .17],
  aviso_soco: ['folhas', .21], soco: ['soco', .25], defendeu: ['guarda', .41],
  aparou: ['apara', .46], membro_solto: ['talo', .43, .085], membro_apanhado: ['pega', .39],
  cresceu: ['broto', .36], fim_luta: ['vitoria', .39, .65],
}

export function criarSonsLuta(pref) {
  return audioDaPagina(pref, (_, { ctx, nivel }) => {
    const banco = criarBanco(ctx)
    const canais = {}
    for (const nome of ['ambiente', 'efeitos']) {
      const ganho = ctx.createGain()
      ganho.gain.value = nivel(nome)
      ganho.connect(ctx.destination)
      canais[nome] = { ganho, volume: ganho.gain.value }
    }
    let torcida = 0, variacao = 0
    function tocar(nome, volume, atraso = 0, canal = 'efeitos') {
      if (!canais[canal].volume) return
      const fonte = ctx.createBufferSource(), ganho = ctx.createGain()
      fonte.buffer = banco[nome]
      variacao = (variacao + .382) % 1
      fonte.playbackRate.value = 1 + (variacao - .5) * .115
      ganho.gain.value = volume
      fonte.connect(ganho).connect(canais[canal].ganho)
      fonte.start(ctx.currentTime + atraso)
    }
    return {
      atualizar(estado, dt = 0) {
        for (const nome in canais) {
          const canal = canais[nome], volume = nivel(nome)
          if (volume === canal.volume) continue
          const param = canal.ganho.gain, agora = ctx.currentTime
          param.cancelScheduledValues(agora)
          param.setTargetAtTime(volume, agora, .01)
          param.setValueAtTime(volume, agora + .06)
          canal.volume = volume
        }
        torcida = max(0, torcida - dt)
        let reacao = 0
        for (const e of estado?.eventos ?? []) {
          if (e.tipo === 'acerto') {
            tocar('polpa' + e.combo, .51, .013)
            reacao = max(reacao, .035 + e.combo * .099)
          } else if (efeitos[e.tipo]) {
            const [nome, volume, atraso] = efeitos[e.tipo]
            tocar(nome, volume, atraso)
            if (nome === 'apara') reacao = max(reacao, .39)
            if (nome === 'fim') reacao = .49
            if (nome === 'vitoria') reacao = .62
          }
        }
        if (reacao && (!torcida || reacao >= .39)) {
          tocar(reacao >= .49 ? 'festa' : 'torcida', reacao * .6, .105, 'ambiente')
          torcida = .49
        }
      },
      desligar() {
        for (const { ganho } of Object.values(canais)) ganho.disconnect()
      },
    }
  }, [], [])
}
