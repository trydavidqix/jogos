// Fase de seis salas para "Dois amigos, cinco formas" (sem Three.js e sem DOM).
// Passo fixo de 1/120 s (mesmo resultado a 30 e 144 fps).
// Persistência em localStorage['animais-fase-v1'] (tolerando armazenamento bloqueado/estragado).
//
// Mapa ao longo de +X (largura Z em [-5.5, +5.5]):
//   Sala 1 (0..16):   Toca     — raposa passa na toca (h=0.85) e cava a terra para abrir a porta.
//   Sala 2 (16..32):  Pedra    — urso empurra a pedra (h=0.95) até o degrau (h=1.85).
//   Sala 3 (32..48):  Canal    — golfinho nada no túnel submerso (teto -0.60) e abre a grade.
//   Sala 4 (48..64):  Penhasco — falcão sobe na corrente de ar (2.4 m) e sopra a vela da ponte.
//   Sala 5 (64..80):  Juntos   — urso segura o portão pesado; raposa passa e cava a tranca.
//   Sala 6 (80..104): Tudo     — urso quebra muro; menino segura manivela enquanto falcão sobe
//                                na corrente e sopra a vela da comporta; golfinho atravessa o
//                                túnel submerso e baixa a ponte; urso segura o portão final
//                                enquanto raposa passa na toca e destrava; festa juntos na marca!

import { dadosForma, podeMudarForma, TEMPO_TROCA } from './formas.js'
import { Dupla } from './dupla.js'

const { abs, min, max, hypot, atan2, sin, cos, sqrt } = Math

export const PASSO = 1 / 120
export const CHAVE_PROGRESSO = 'animais-fase-v1'
const EPS = 1e-12
const LARGURA_Z = 5.4

export const SALAS = Object.freeze([
  Object.freeze({ id: 0, nome: 'Toca', xMin: 0, xMax: 16, inicioX: 2.0, pista: 'pata', resumo: 'Só a raposa passa por baixo e abre a porta.' }),
  Object.freeze({ id: 1, nome: 'Pedra', xMin: 16, xMax: 32, inicioX: 17.8, pista: 'urso', resumo: 'Só o urso empurra a pedra para fazer degrau.' }),
  Object.freeze({ id: 2, nome: 'Canal', xMin: 32, xMax: 48, inicioX: 33.8, pista: 'golfinho', resumo: 'Só o golfinho atravessa o túnel debaixo de água.' }),
  Object.freeze({ id: 3, nome: 'Penhasco', xMin: 48, xMax: 64, inicioX: 49.8, pista: 'falcao', resumo: 'Só o falcão sobe na corrente de ar e baixa a ponte.' }),
  Object.freeze({ id: 4, nome: 'Juntos', xMin: 64, xMax: 80, inicioX: 65.8, pista: 'urso', resumo: 'O urso segura o portão enquanto a raposa o tranca aberto.' }),
  Object.freeze({ id: 5, nome: 'Tudo', xMin: 80, xMax: 104, inicioX: 81.8, pista: 'estrela', resumo: 'As cinco formas trabalham juntas até a festa.' }),
])

// Marcas pintadas no cenário (pistas visuais sem texto comprido).
export const MARCAS_CENARIO = Object.freeze([
  Object.freeze({ sala: 0, tipo: 'pata', x: 6.4, y: 0.02, z: 2.7 }),
  Object.freeze({ sala: 0, tipo: 'pata', x: 11.8, y: 0.02, z: 2.7 }),
  Object.freeze({ sala: 1, tipo: 'urso', x: 21.0, y: 0.02, z: 0 }),
  Object.freeze({ sala: 1, tipo: 'urso', x: 25.05, y: 0.02, z: 0 }),
  Object.freeze({ sala: 2, tipo: 'golfinho', x: 35.4, y: 0.02, z: 2.6 }),
  Object.freeze({ sala: 2, tipo: 'golfinho', x: 42.4, y: -1.3, z: 2.6 }),
  Object.freeze({ sala: 3, tipo: 'falcao', x: 52.0, y: 0.02, z: 0 }),
  Object.freeze({ sala: 3, tipo: 'falcao', x: 60.8, y: 2.42, z: 0 }),
  Object.freeze({ sala: 4, tipo: 'urso', x: 70.2, y: 0.02, z: -1.4 }),
  Object.freeze({ sala: 4, tipo: 'pata', x: 74.8, y: 0.02, z: 1.5 }),
  Object.freeze({ sala: 5, tipo: 'urso', x: 83.4, y: 0.02, z: -1.8 }),
  Object.freeze({ sala: 5, tipo: 'alavanca', x: 86.2, y: 0.02, z: -2.0 }),
  Object.freeze({ sala: 5, tipo: 'falcao', x: 88.0, y: 0.02, z: -3.4 }),
  Object.freeze({ sala: 5, tipo: 'falcao', x: 94.4, y: 2.42, z: -3.4 }),
  Object.freeze({ sala: 5, tipo: 'golfinho', x: 85.6, y: 0.02, z: 2.8 }),
  Object.freeze({ sala: 5, tipo: 'urso', x: 96.2, y: 0.02, z: 0.8 }),
  Object.freeze({ sala: 5, tipo: 'pata', x: 99.6, y: 0.02, z: -2.3 }),
  Object.freeze({ sala: 5, tipo: 'estrela', x: 101.6, y: 0.03, z: 0 }),
])

function storagePadrao() {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

function criarEstadoInicial() {
  return {
    // Sala 1: Toca
    portaS1: false,
    // Sala 2: Pedra (posição atual da pedra empurrável; alvo em x=25.05, z=0)
    pedraS2: { x: 21.0, z: 0, travada: false },
    // Sala 3: Canal
    gradeS3: false,
    // Sala 4: Penhasco
    ponteS4: false,
    // Sala 5: Juntos
    portaoS5Aberto: 0, // 0..1
    portaoS5Travado: false,
    // Sala 6: Tudo
    muroS6Quebrado: false,
    correnteS6Ativa: false,
    comportaS6Aberta: false,
    ponteS6: false,
    portaoS6Aberto: 0, // 0..1
    portaoS6Travado: false,
  }
}

export class FaseAnimais {
  constructor({ armazenamento, dupla } = {}) {
    this._storage = armazenamento === undefined ? storagePadrao() : armazenamento
    this.dupla = dupla ?? new Dupla({ jogadores: 1 })
    this.tempo = 0
    this._acum = 0
    this._p1 = { saltar: false, trocar: false, poder: false }
    this._p2 = { saltar: false, trocar: false, poder: false }
    this.eventos = []
    this.salaAtual = 0
    this.salasFeitas = new Set()
    this.concluida = false
    this.festaTempo = 0
    this.mecanismos = criarEstadoInicial()
    this._carregar()
  }

  _carregar() {
    let salvo = null
    try {
      const texto = this._storage?.getItem?.(CHAVE_PROGRESSO)
      if (texto) salvo = JSON.parse(texto)
    } catch {
      salvo = null
    }

    this.mecanismos = criarEstadoInicial()
    this.salasFeitas.clear()
    this.concluida = false
    this.festaTempo = 0
    this.salaAtual = 0

    if (salvo && typeof salvo === 'object') {
      if (Array.isArray(salvo.salasFeitas)) {
        for (const id of salvo.salasFeitas) {
          if (Number.isInteger(id) && id >= 0 && id < SALAS.length) this.salasFeitas.add(id)
        }
      }
      if (Number.isInteger(salvo.salaAtual) && salvo.salaAtual >= 0 && salvo.salaAtual < SALAS.length) {
        this.salaAtual = salvo.salaAtual
      }
      this.concluida = Boolean(salvo.concluida)
      if (this.concluida) {
        for (let i = 0; i < SALAS.length; i++) this.salasFeitas.add(i)
        this.salaAtual = SALAS.length - 1
      }
    }

    this.salaAtual = this._salaDeVolta()
    this._aplicarSalasFeitas()
    this._posicionarNaSala(this.salaAtual)
  }

  // Um boneco pode adiantar-se. Voltar nunca leva a dupla para lá de uma sala por fazer.
  _salaDeVolta() {
    const porFazer = SALAS.findIndex(s => !this.salasFeitas.has(s.id))
    return porFazer < 0 ? this.salaAtual : min(this.salaAtual, porFazer)
  }

  _aplicarSalasFeitas() {
    const m = this.mecanismos
    if (this.salasFeitas.has(0)) m.portaS1 = true
    if (this.salasFeitas.has(1)) m.pedraS2 = { x: 25.05, z: 0, travada: true }
    if (this.salasFeitas.has(2)) m.gradeS3 = true
    if (this.salasFeitas.has(3)) m.ponteS4 = true
    if (this.salasFeitas.has(4)) { m.portaoS5Travado = true; m.portaoS5Aberto = 1 }
    if (this.salasFeitas.has(5) || this.concluida) {
      m.muroS6Quebrado = true
      m.comportaS6Aberta = true
      m.ponteS6 = true
      m.portaoS6Travado = true
      m.portaoS6Aberto = 1
    }
  }

  salvar() {
    if (!this._storage?.setItem) return false
    try {
      this._storage.setItem(CHAVE_PROGRESSO, JSON.stringify({
        salaAtual: this.salaAtual,
        salasFeitas: [...this.salasFeitas].sort((a, b) => a - b),
        concluida: this.concluida,
      }))
      return true
    } catch {
      return false
    }
  }

  /** Recomeça toda a fase do início e apaga o progresso salvo. */
  recomecarFase() {
    this.salasFeitas.clear()
    this.concluida = false
    this.festaTempo = 0
    this.salaAtual = 0
    this.mecanismos = criarEstadoInicial()
    this.dupla.chamando = false
    this._posicionarNaSala(0)
    try { this._storage?.removeItem?.(CHAVE_PROGRESSO) } catch { /* ignorar */ }
    this.dupla.avisar('Fase reiniciada do começo.', 1.8)
  }

  /**
   * Tecla R: recoloca a pedra (ou objetos móveis) e devolve os dois ao início da sala atual.
   * Nunca apaga salas já concluídas.
   */
  reiniciarSala() {
    const sala = this.salaAtual = this._salaDeVolta()
    const m = this.mecanismos
    if (sala === 1 && !this.salasFeitas.has(1)) {
      m.pedraS2 = { x: 21.0, z: 0, travada: false }
    }
    this.dupla.chamando = false
    this._posicionarNaSala(sala)
    this.dupla.avisar(`Sala ${sala + 1} (${SALAS[sala].nome}) reposta.`, 1.8)
  }

  _posicionarNaSala(indice) {
    const s = SALAS[indice] ?? SALAS[0]
    const b0 = this.dupla.menino
    const b1 = this.dupla.raposa
    const posicoes = [
      [b0, s.inicioX, 0, -1.0, 'menino'],
      [b1, s.inicioX, 0, 1.0, 'raposa'],
    ]
    for (const [b, x, y, z, forma] of posicoes) {
      const info = dadosForma(forma)
      b.forma = b.formaAnterior = forma
      b.raio = info.raio
      b.altura = info.altura
      b.x = x; b.y = y; b.z = z
      b.vx = b.vy = b.vz = 0
      b.velocidade = 0
      b.noChao = true
      b.naAgua = false
      b.emCorrente = false
      b.energia = 1
      b.yDecolagem = y
      b.trocando = 0
      b.abano = 0
      b.segurando = null
      b.angulo = Math.PI / 2
      b.ultimoSeguro = { x, y, z }
    }
  }

  /** Verifica se (x, z) está em uma piscina/canal nadável e devolve seus dados. */
  zonaAgua(x, z) {
    // Sala 3: Canal (x 35.5..45.0, z 0.8..4.4)
    if (x >= 35.5 && x <= 45.0 && z >= 0.8 && z <= 4.4) {
      const margem = x < 36.8 || x > 43.7
      return { id: 'agua_s3', superficie: -0.12, fundo: -2.1, margem, xMin: 35.5, xMax: 45.0 }
    }
    // Sala 6: Canal sul (x 85.8..95.8, z 1.2..4.4)
    if (x >= 85.8 && x <= 95.8 && z >= 1.2 && z <= 4.4) {
      const margem = x < 87.2 || x > 94.5
      return { id: 'agua_s6', superficie: -0.12, fundo: -2.1, margem, xMin: 85.8, xMax: 95.8 }
    }
    return null
  }

  /** Verifica se (x, z) está em uma corrente de ar ativa. */
  emCorrenteDeAr(x, z) {
    // Sala 4: sempre ativa sobre o penhasco
    if (x >= 53.8 && x <= 58.2 && z >= -3.4 && z <= 3.4) {
      return { id: 'corrente_s4', teto: 3.5 }
    }
    // Sala 6: ativa enquanto o menino segura a manivela `valvula_s6` (ou se já concluída)
    if (this.mecanismos.correnteS6Ativa && x >= 88.4 && x <= 92.8 && z >= -5.2 && z <= -1.8) {
      return { id: 'corrente_s6', teto: 3.5 }
    }
    return null
  }

  /** Lista de obstáculos sólidos (caixas AABB) no estado atual da fase. */
  caixasSolidas(forma) {
    const m = this.mecanismos
    const lista = []

    // Sala 1: parede divisória em x=7.5..9.5 (toca em z=1.8..3.6, h=0.85; porta em z=-2.0..0.4)
    lista.push({ x0: 7.5, x1: 9.5, z0: -5.5, z1: -2.0, y0: 0, y1: 6.5 })
    lista.push({ x0: 7.5, x1: 9.5, z0: 0.4, z1: 1.8, y0: 0, y1: 6.5 })
    lista.push({ x0: 7.5, x1: 9.5, z0: 3.6, z1: 5.5, y0: 0, y1: 6.5 })
    // Teto da toca: só a raposa passa por baixo (falcão também bloqueado por asas)
    lista.push({
      x0: 7.5, x1: 9.5, z0: 1.8, z1: 3.6,
      y0: forma === 'falcao' ? 0 : 0.85,
      y1: 6.5,
      toca: true,
    })
    if (!m.portaS1) {
      lista.push({ x0: 7.5, x1: 9.5, z0: -2.0, z1: 0.4, y0: 0, y1: 6.5, porta: 'portaS1' })
    }

    // Sala 2: degrau alto (plat_s2 em x=26..30.6, y=0..1.85) + pedra empurrável
    lista.push({ x0: 26.0, x1: 30.6, z0: -5.5, z1: 5.5, y0: -1, y1: 1.85, pisavel: true })
    const p = m.pedraS2
    lista.push({
      x0: p.x - 0.85, x1: p.x + 0.85,
      z0: p.z - 0.85, z1: p.z + 0.85,
      y0: 0, y1: 0.95,
      pisavel: true, pedra: true,
    })

    // Sala 3: parede central em x=38.8..41.6 (grade norte z=-3.6..-1.0; túnel submerso sul z=1.0..4.2)
    lista.push({ x0: 38.8, x1: 41.6, z0: -5.5, z1: -3.6, y0: -3, y1: 6.5 })
    lista.push({ x0: 38.8, x1: 41.6, z0: -1.0, z1: 1.0, y0: -3, y1: 6.5 })
    lista.push({ x0: 38.8, x1: 41.6, z0: 4.2, z1: 5.5, y0: -3, y1: 6.5 })
    if (!m.gradeS3) {
      lista.push({ x0: 38.8, x1: 41.6, z0: -3.6, z1: -1.0, y0: 0, y1: 6.5, porta: 'gradeS3' })
    }
    // Bloco acima do túnel submerso: desce até y=-0.60, só golfinho passa por baixo
    lista.push({
      x0: 38.8, x1: 41.6, z0: 1.0, z1: 4.2,
      y0: forma === 'golfinho' ? -0.60 : -3.0,
      y1: 6.5,
      tunelAgua: true,
    })

    // Sala 4: penhasco alto à direita (x=59.5..62.6, y=0..2.4)
    lista.push({ x0: 59.5, x1: 62.6, z0: -5.5, z1: 5.5, y0: -3, y1: 2.4, pisavel: true })

    // Sala 5: parede e portão pesado em x=71.5..72.7 (z=-1.8..1.8)
    lista.push({ x0: 71.5, x1: 72.7, z0: -5.5, z1: -1.8, y0: 0, y1: 6.5 })
    lista.push({ x0: 71.5, x1: 72.7, z0: 1.8, z1: 5.5, y0: 0, y1: 6.5 })
    if (m.portaoS5Aberto < 0.7 && !m.portaoS5Travado) {
      lista.push({ x0: 71.5, x1: 72.7, z0: -1.8, z1: 1.8, y0: 0, y1: 6.5, porta: 'portaoS5' })
    }

    // Sala 6:
    // 6A: parede rachada em x=84.0..85.0 (z=-3.5..-0.2) e lateral fechada
    lista.push({ x0: 84.0, x1: 85.0, z0: -5.5, z1: -3.5, y0: 0, y1: 6.5 })
    lista.push({ x0: 84.0, x1: 85.0, z0: -0.2, z1: 5.5, y0: 0, y1: 6.5 })
    if (!m.muroS6Quebrado) {
      lista.push({ x0: 84.0, x1: 85.0, z0: -3.5, z1: -0.2, y0: 0, y1: 6.5, muroRachado: true })
    }
    // 6B: divisória central da Sala 6 (x=89.6..92.4) entre oeste e leste:
    //   - norte (z=-5.2..-2.0): abismo com corrente de ar levando ao balcão alto (plat_s6, x=93.0..95.8, y=2.4)
    //   - centro (z=-1.8..0.2): vão que recebe a passarela ponteS6 quando o golfinho destrava
    //   - divisória (z=0.2..1.2): parede sólida separando o vão do canal sul
    //   - sul (z=1.2..4.4): túnel submerso com comporta (abre quando falcão sopra vela_s6)
    lista.push({ x0: 89.6, x1: 92.4, z0: 0.2, z1: 1.2, y0: -3, y1: 6.5 })
    lista.push({ x0: 89.6, x1: 92.4, z0: 4.4, z1: 5.5, y0: -3, y1: 6.5 })
    lista.push({
      x0: 89.6, x1: 92.4, z0: 1.2, z1: 4.4,
      y0: (m.comportaS6Aberta && forma === 'golfinho') ? -0.60 : -3.0,
      y1: 6.5,
      tunelAgua: true,
    })
    // Balcão alto do falcão na Sala 6 (x=93.0..95.8, z=-5.2..-2.0, y=2.4)
    lista.push({ x0: 93.0, x1: 95.8, z0: -5.2, z1: -2.0, y0: -3, y1: 2.4, pisavel: true })

    // 6C: portão final em x=97.3..98.5 (toca em z=-3.2..-1.4; portão principal em z=-0.6..2.2)
    lista.push({ x0: 97.3, x1: 98.5, z0: -5.5, z1: -3.2, y0: 0, y1: 6.5 })
    lista.push({ x0: 97.3, x1: 98.5, z0: -1.4, z1: -0.6, y0: 0, y1: 6.5 })
    lista.push({ x0: 97.3, x1: 98.5, z0: 2.2, z1: 5.5, y0: 0, y1: 6.5 })
    // A toca final abre quando o urso segura `portaoS6` (ou após destravada) — só a raposa passa!
    const tocaFinalAberta = m.portaoS6Aberto >= 0.7 || m.portaoS6Travado
    lista.push({
      x0: 97.3, x1: 98.5, z0: -3.2, z1: -1.4,
      y0: (tocaFinalAberta && forma === 'raposa') ? 0.85 : 0,
      y1: 6.5,
      toca: true,
    })
    if (!m.portaoS6Travado) {
      lista.push({ x0: 97.3, x1: 98.5, z0: -0.6, z1: 2.2, y0: 0, y1: 6.5, porta: 'portaoS6' })
    }

    return lista
  }

  /** Altura do chão sólido ou rampa sob (x, z), ou -Infinity sobre abismos. */
  alturaChao(x, z, yAtual = 0) {
    const m = this.mecanismos
    if (x < 0 || x > 104 || abs(z) > LARGURA_Z) return -Infinity

    // Sala 2: platô alto x=26.0..30.6 (y=1.85), rampa suave de descida x=30.6..32.0 (1.85 -> 0)
    if (x >= 26.0 && x <= 30.6) return 1.85
    if (x > 30.6 && x <= 32.0) {
      const t = (x - 30.6) / 1.4
      return 1.85 * (1 - t)
    }

    // Sala 2: topo da pedra empurrável (degrau de 0.95 m)
    const p = m.pedraS2
    if (abs(x - p.x) <= 0.92 && abs(z - p.z) <= 0.92 && yAtual >= 0.65) {
      return 0.95
    }

    // Sala 3: canal de água (x=35.5..45.0, z=0.8..4.4)
    if (x >= 35.5 && x <= 45.0 && z >= 0.8 && z <= 4.4) {
      if (x < 37.5) return -2.1 * ((x - 35.5) / 2.0)
      if (x > 43.0) return -2.1 * ((45.0 - x) / 2.0)
      return -2.1
    }

    // Sala 4: abismo (x=53.0..59.5) com ponte abaixável (z=-1.8..1.8)
    if (x > 53.0 && x < 59.5) {
      if (m.ponteS4 && z >= -1.8 && z <= 1.8) {
        const t = min(1, (x - 53.0) / 5.7)
        return 2.4 * t
      }
      return -Infinity
    }
    if (x >= 59.5 && x <= 62.6) return 2.4
    if (x > 62.6 && x <= 64.0) {
      const t = (x - 62.6) / 1.4
      return 2.4 * (1 - t)
    }

    // Sala 6: abismo norte/centro sob a corrente de ar (x=88.2..93.0, z=-5.4..0.2)
    if (x > 88.2 && x < 93.0 && z >= -5.4 && z <= 0.2) {
      if (m.ponteS6 && z >= -1.8 && z <= 0.2) return 0
      return -Infinity
    }
    // Sala 6: balcão alto do falcão (x=93.0..95.8, z=-5.2..-2.0)
    if (x >= 93.0 && x <= 95.8 && z >= -5.2 && z <= -2.0) {
      return 2.4
    }
    // Sala 6: canal sul (x=85.8..95.8, z=1.2..4.4)
    if (x >= 85.8 && x <= 95.8 && z >= 1.2 && z <= 4.4) {
      if (x < 87.8) return -2.1 * ((x - 85.8) / 2.0)
      if (x > 93.8) return -2.1 * ((95.8 - x) / 2.0)
      return -2.1
    }

    return 0
  }

  /** Testa se uma forma cabe na posição atual do boneco sem interpenetrar paredes ou teto. */
  cabeForma(b, formaId) {
    const info = dadosForma(formaId)
    if (b.x - info.raio < 0.2 || b.x + info.raio > 103.8) return false
    if (abs(b.z) + info.raio > LARGURA_Z) return false
    const caixas = this.caixasSolidas(formaId)
    for (const c of caixas) {
      // Ignora o chão pisável diretamente sob os pés
      if (c.pisavel && b.y >= c.y1 - 0.08) continue
      if (b.y + info.altura <= c.y0 + 0.02 || b.y >= c.y1 - 0.02) continue
      const cx = max(c.x0, min(b.x, c.x1))
      const cz = max(c.z0, min(b.z, c.z1))
      if (hypot(b.x - cx, b.z - cz) < info.raio - 0.02) return false
    }
    return true
  }

  /**
   * Verifica se há caminho livre para o parceiro chamado com `C` caminhar até o ativo.
   * Amostra pontos ao longo da reta (e um pequeno desvio lateral em Z) para nunca atravessar
   * portas fechadas, abismos ou canais que o parceiro não consegue cruzar.
   */
  temCaminho(origem, destino) {
    const d = hypot(destino.x - origem.x, destino.z - origem.z)
    if (d < 1.2) return true
    const passos = max(6, Math.ceil(d / 0.45))
    const info = dadosForma(origem.forma)
    const caixas = this.caixasSolidas(origem.forma)

    const testarLinha = (zDesvio) => {
      for (let i = 1; i <= passos; i++) {
        const t = i / passos
        const x = origem.x + (destino.x - origem.x) * t
        const z = max(-LARGURA_Z + 0.5, min(LARGURA_Z - 0.5, origem.z + (destino.z - origem.z) * t + zDesvio * sin(Math.PI * t)))
        const chao = this.alturaChao(x, z, max(origem.y, destino.y))
        if (!Number.isFinite(chao)) return false
        // Não pode atravessar água profunda se não for golfinho
        const agua = this.zonaAgua(x, z)
        if (agua && !agua.margem && origem.forma !== 'golfinho') return false
        // Degrau alto demais sem salto possível
        if (chao - max(origem.y, destino.y) > info.salto + 0.1) return false
        for (const c of caixas) {
          if (c.pisavel && chao >= c.y1 - 0.1) continue
          if (chao + info.altura <= c.y0 + 0.05 || chao >= c.y1 - 0.05) continue
          const cx = max(c.x0, min(x, c.x1))
          const cz = max(c.z0, min(z, c.z1))
          if (hypot(x - cx, z - cz) < info.raio - 0.03) return false
        }
      }
      return true
    }

    return testarLinha(0) || testarLinha(-1.5) || testarLinha(1.5)
  }

  /** Tenta transformar o boneco `b` para a próxima forma (ou uma `destino` específica). */
  tentarTrocarForma(b, destino) {
    const res = podeMudarForma({
      dono: b.dono,
      formaAtual: b.forma,
      destino,
      naAgua: b.naAgua,
      noChao: b.noChao,
      trocando: b.trocando,
      cabe: f => this.cabeForma(b, f),
    })
    if (!res.ok) {
      if (res.motivo !== 'em_troca') {
        b.abano = 0.35
        if (res.dica) this.dupla.avisar(res.dica, 2.0)
        this.eventos.push({ tipo: 'troca_negada', dono: b.dono, motivo: res.motivo, x: b.x, y: b.y, z: b.z })
      }
      return res
    }
    b.formaAnterior = b.forma
    b.forma = res.forma
    b.trocando = TEMPO_TROCA
    b.segurando = null
    const info = dadosForma(res.forma)
    b.raio = info.raio
    b.altura = info.altura
    if (res.forma === 'falcao') b.yDecolagem = b.y
    if (res.forma === 'golfinho') {
      b.noChao = false
      b.y = min(b.y, -1.35)
    }
    this.eventos.push({ tipo: 'troca', dono: b.dono, forma: res.forma, x: b.x, y: b.y, z: b.z })
    return res
  }

  /** Aplica o poder do boneco (`F` / `ShiftDir` / `X`). */
  _usarPoder(b) {
    const m = this.mecanismos

    // Sala 1: terra fofa -> só raposa cava e abre portaS1
    if (hypot(b.x - 11.8, b.z - 2.7) < 1.65) {
      if (b.forma === 'raposa') {
        b.acaoTipo = 'cavar'; b.acaoTempo = 0.4
        if (!m.portaS1) {
          m.portaS1 = true
          this.eventos.push({ tipo: 'cavar', x: 11.8, y: 0, z: 2.7 })
          this.eventos.push({ tipo: 'porta', id: 'portaS1', x: 8.5, y: 1, z: -0.8 })
          this.dupla.avisar('A porta da toca abriu!', 2.0)
        }
        return true
      }
      this.dupla.avisar('Só a raposa cava terra fofa!', 1.8)
      return false
    }

    // Sala 2: pedra -> só urso empurra
    const p = m.pedraS2
    if (hypot(b.x - p.x, b.z - p.z) < 2.0) {
      if (b.forma === 'urso') {
        b.acaoTipo = 'empurrar'; b.acaoTempo = 0.35
        if (!p.travada) {
          p.x = min(25.05, p.x + 1.15)
          if (p.x >= 24.75) {
            p.x = 25.05; p.z = 0; p.travada = true
            this.eventos.push({ tipo: 'porta', id: 'pedraS2', x: p.x, y: 0.5, z: 0 })
            this.dupla.avisar('Pedra no lugar! Agora dá para subir.', 2.0)
          } else {
            this.eventos.push({ tipo: 'empurrar', x: p.x, y: 0.4, z: p.z })
          }
        }
        return true
      }
      this.dupla.avisar('Pesada demais! Só o urso empurra a pedra.', 1.8)
      return false
    }

    // Sala 3: tranca submersa do canal -> só golfinho abre gradeS3
    if (hypot(b.x - 42.4, b.z - 2.6) < 2.0) {
      if (b.forma === 'golfinho') {
        b.acaoTipo = 'nadar'; b.acaoTempo = 0.35
        if (!m.gradeS3) {
          m.gradeS3 = true
          this.eventos.push({ tipo: 'porta', id: 'gradeS3', x: 40.2, y: 1, z: -2.3 })
          this.dupla.avisar('A grade do canal abriu!', 2.0)
        }
        return true
      }
      this.dupla.avisar('Só o golfinho alcança a tranca no fundo!', 1.8)
      return false
    }

    // Sala 4: vela da ponte no penhasco -> só falcão sopra com as asas
    if (hypot(b.x - 60.8, b.z - 0) < 2.0 && b.y >= 1.9) {
      if (b.forma === 'falcao') {
        b.acaoTipo = 'soprar'; b.acaoTempo = 0.45
        if (!m.ponteS4) {
          m.ponteS4 = true
          this.eventos.push({ tipo: 'vela', id: 'ponteS4', x: 60.8, y: 2.5, z: 0 })
          this.eventos.push({ tipo: 'porta', id: 'ponteS4', x: 56.2, y: 1.2, z: 0 })
          this.dupla.avisar('A ponte baixou!', 2.0)
        }
        return true
      }
      this.dupla.avisar('Só o falcão sopra a vela com as asas!', 1.8)
      return false
    }

    // Sala 5: segurar portão pesado -> só urso segura; fica segurando ao trocar com Tab
    if (hypot(b.x - 70.2, b.z - (-1.4)) < 1.8) {
      if (b.forma === 'urso') {
        b.segurando = b.segurando === 'portaoS5' ? null : 'portaoS5'
        b.acaoTipo = 'segurar'; b.acaoTempo = 0.4
        if (b.segurando) {
          this.eventos.push({ tipo: 'empurrar', x: 71.5, y: 1, z: 0 })
          this.dupla.avisar('Urso segurando o portão! Agora a raposa passa.', 2.2)
        }
        return true
      }
      this.dupla.avisar('Pesado demais! Só o urso segura o portão.', 1.8)
      return false
    }

    // Sala 5: tranca do outro lado -> só raposa cava e tranca aberto
    if (hypot(b.x - 74.8, b.z - 1.5) < 1.7) {
      if (b.forma === 'raposa') {
        b.acaoTipo = 'cavar'; b.acaoTempo = 0.4
        if (!m.portaoS5Travado) {
          m.portaoS5Travado = true
          m.portaoS5Aberto = 1
          this.eventos.push({ tipo: 'cavar', x: 74.8, y: 0, z: 1.5 })
          this.eventos.push({ tipo: 'porta', id: 'portaoS5', x: 72.1, y: 1, z: 0 })
          this.dupla.avisar('Portão trancado aberto!', 2.0)
        }
        return true
      }
      this.dupla.avisar('Só a raposa cava a tranca do portão!', 1.8)
      return false
    }

    // Sala 6A: muro rachado -> só urso quebra
    if (!m.muroS6Quebrado && hypot(b.x - 83.4, b.z - (-1.8)) < 1.9) {
      if (b.forma === 'urso') {
        m.muroS6Quebrado = true
        b.acaoTipo = 'quebrar'; b.acaoTempo = 0.45
        this.eventos.push({ tipo: 'quebrar', x: 84.5, y: 1, z: -1.8 })
        this.dupla.avisar('Muro rachado quebrado!', 1.8)
        return true
      }
      this.dupla.avisar('Só o urso parte o muro rachado!', 1.8)
      return false
    }

    // Sala 6B: manivela do vento -> só menino segura para manter a corrente de ar ligada
    if (hypot(b.x - 86.2, b.z - (-2.0)) < 1.7) {
      if (b.forma === 'menino') {
        b.segurando = b.segurando === 'valvulaS6' ? null : 'valvulaS6'
        b.acaoTipo = 'alavanca'; b.acaoTempo = 0.4
        if (b.segurando) {
          this.eventos.push({ tipo: 'alavanca', x: 86.2, y: 0.8, z: -2.0 })
          this.dupla.avisar('Corrente de ar ligada! Agora o falcão sobe.', 2.2)
        }
        return true
      }
      this.dupla.avisar('Só o menino gira essa manivela!', 1.8)
      return false
    }

    // Sala 6B: vela da comporta no balcão alto -> só falcão sopra
    if (hypot(b.x - 94.4, b.z - (-3.4)) < 2.0 && b.y >= 1.9) {
      if (b.forma === 'falcao') {
        b.acaoTipo = 'soprar'; b.acaoTempo = 0.45
        if (!m.comportaS6Aberta) {
          m.comportaS6Aberta = true
          this.eventos.push({ tipo: 'vela', id: 'comportaS6', x: 94.4, y: 2.5, z: -3.4 })
          this.eventos.push({ tipo: 'porta', id: 'comportaS6', x: 91.0, y: -1, z: 2.8 })
          this.dupla.avisar('Comporta aberta! Agora o golfinho atravessa o canal.', 2.2)
        }
        return true
      }
      this.dupla.avisar('Só o falcão sopra essa vela!', 1.8)
      return false
    }

    // Sala 6B: tranca submersa do canal -> só golfinho baixa a ponteS6 (liga os dois lados)
    if (hypot(b.x - 93.4, b.z - 2.8) < 2.1) {
      if (b.forma === 'golfinho') {
        b.acaoTipo = 'nadar'; b.acaoTempo = 0.35
        if (!m.ponteS6) {
          m.ponteS6 = true
          this.eventos.push({ tipo: 'porta', id: 'ponteS6', x: 90.6, y: 0.2, z: -0.8 })
          this.dupla.avisar('Passarela baixada!', 1.8)
        }
        return true
      }
      this.dupla.avisar('Só o golfinho alcança a tranca no fundo!', 1.8)
      return false
    }

    // Sala 6C: portão final -> só urso segura para descobrir a toca da raposa
    if (hypot(b.x - 96.2, b.z - 0.8) < 1.9) {
      if (b.forma === 'urso') {
        b.segurando = b.segurando === 'portaoS6' ? null : 'portaoS6'
        b.acaoTipo = 'segurar'; b.acaoTempo = 0.4
        if (b.segurando) {
          this.eventos.push({ tipo: 'empurrar', x: 97.5, y: 1, z: 0.8 })
          this.dupla.avisar('Urso segurando o portão! A raposa passa pela toca.', 2.2)
        }
        return true
      }
      this.dupla.avisar('Só o urso segura esse portão pesado!', 1.8)
      return false
    }

    // Sala 6C: tranca final -> só raposa cava e libera o portão inteiro
    if (hypot(b.x - 99.6, b.z - (-2.3)) < 1.8) {
      if (b.forma === 'raposa') {
        b.acaoTipo = 'cavar'; b.acaoTempo = 0.4
        if (!m.portaoS6Travado) {
          m.portaoS6Travado = true
          m.portaoS6Aberto = 1
          this.eventos.push({ tipo: 'cavar', x: 99.6, y: 0, z: -2.3 })
          this.eventos.push({ tipo: 'porta', id: 'portaoS6', x: 97.9, y: 1, z: 0.8 })
          this.dupla.avisar('Portão final aberto! Juntem-se na estrela.', 2.2)
        }
        return true
      }
      this.dupla.avisar('Só a raposa cava a tranca final!', 1.8)
      return false
    }

    // Ação cosmética local se apertar poder longe de um mecanismo
    b.acaoTipo = b.forma === 'falcao' ? 'soprar' : b.forma === 'urso' ? 'empurrar' : 'poder'
    b.acaoTempo = 0.28
    return false
  }

  /** Avança simulação em passo fixo 1/120 s (igual a 30 e 144 fps). */
  passo(dt, e1 = {}, e2 = {}) {
    this.eventos.length = 0
    if (e1?.saltar) this._p1.saltar = true
    if (e1?.trocar) this._p1.trocar = true
    if (e1?.poder) this._p1.poder = true
    if (e2?.saltar) this._p2.saltar = true
    if (e2?.trocar) this._p2.trocar = true
    if (e2?.poder) this._p2.poder = true

    const h = Number.isFinite(dt) && dt > 0 ? min(dt, 0.05) : 0
    this._acum += h

    while (this._acum + EPS >= PASSO) {
      this._acum -= PASSO
      const a1 = { ...e1, saltar: this._p1.saltar, trocar: this._p1.trocar, poder: this._p1.poder }
      const a2 = { ...e2, saltar: this._p2.saltar, trocar: this._p2.trocar, poder: this._p2.poder }
      this._p1.saltar = this._p1.trocar = this._p1.poder = false
      this._p2.saltar = this._p2.trocar = this._p2.poder = false
      this._passoFixo(PASSO, a1, a2)
    }
    return this.eventos
  }

  _passoFixo(dt, e1, e2) {
    this.tempo += dt
    const entradas = this.dupla.distribuir(e1, e2, {
      dt,
      temCaminho: (o, d) => this.temCaminho(o, d),
    })

    for (let i = 0; i < 2; i++) {
      this._moverBoneco(this.dupla.bonecos[i], entradas[i], dt)
    }

    this._atualizarMecanismos(dt)
    this._atualizarProgresso(dt)
  }

  _moverBoneco(b, ent, dt) {
    const info = dadosForma(b.forma)
    b.raio = info.raio
    b.altura = info.altura

    if (b.trocando > 0) b.trocando = max(0, b.trocando - dt)
    if (b.abano > 0) b.abano = max(0, b.abano - dt)
    if (b.acaoTempo > 0) {
      b.acaoTempo = max(0, b.acaoTempo - dt)
      if (b.acaoTempo === 0) b.acaoTipo = null
    }

    if (ent.trocar) this.tentarTrocarForma(b)
    if (ent.poder) this._usarPoder(b)

    // Se o boneco se mover para longe, solta o que estava segurando.
    const querMover = hypot(ent.x, ent.z) > 0.05
    if (querMover && b.segurando) b.segurando = null

    const infoAtual = dadosForma(b.forma)
    const velBase = (b.forma === 'falcao' && !b.noChao) ? infoAtual.velAr : infoAtual.vel
    const alvoVx = ent.x * velBase
    const alvoVz = ent.z * velBase
    const taxa = b.noChao || b.forma === 'golfinho' ? 18 : 10
    b.vx += (alvoVx - b.vx) * min(1, taxa * dt)
    b.vz += (alvoVz - b.vz) * min(1, taxa * dt)
    if (!querMover && hypot(b.vx, b.vz) < 0.04) { b.vx = 0; b.vz = 0 }

    b.velocidade = hypot(b.vx, b.vz)
    if (b.velocidade > 0.12) {
      b.angulo = atan2(b.vx, b.vz)
    }

    // Movimento horizontal + colisão com paredes, portas e pedra da Sala 2
    const proxX = max(0.3 + b.raio, min(103.7 - b.raio, b.x + b.vx * dt))
    const proxZ = max(-LARGURA_Z + b.raio, min(LARGURA_Z - b.raio, b.z + b.vz * dt))

    // Empurrão contínuo do urso na pedra da Sala 2
    const p = this.mecanismos.pedraS2
    if (b.forma === 'urso' && !p.travada && b.noChao && b.vx > 0.2 &&
        abs(b.z - p.z) < 1.25 && proxX + b.raio > p.x - 0.85 && b.x < p.x) {
      p.x = min(25.05, p.x + min(2.4, b.vx) * dt)
      if (p.x >= 24.75) {
        p.x = 25.05; p.z = 0; p.travada = true
        this.eventos.push({ tipo: 'porta', id: 'pedraS2', x: p.x, y: 0.5, z: 0 })
        this.dupla.avisar('Pedra no lugar! Agora dá para subir.', 2.0)
      }
    }

    const caixas = this.caixasSolidas(b.forma)
    const bloqueia = (tx, tz) => {
      for (const c of caixas) {
        if (c.pisavel && b.y >= c.y1 - 0.18) continue
        if (b.y + b.altura <= c.y0 + 0.04 || b.y >= c.y1 - 0.04) continue
        const cx = max(c.x0, min(tx, c.x1))
        const cz = max(c.z0, min(tz, c.z1))
        const d = hypot(tx - cx, tz - cz)
        if (d >= b.raio - 0.01) continue
        // Quem já encosta (rampas que descem de um degrau) pode sempre afastar-se.
        const ax = max(c.x0, min(b.x, c.x1))
        const az = max(c.z0, min(b.z, c.z1))
        if (d === 0 || d <= hypot(b.x - ax, b.z - az)) return true
      }
      return false
    }

    // Tenta X e Z separadamente para deslizar suavemente junto às paredes
    if (!bloqueia(proxX, b.z)) b.x = proxX
    else b.vx = 0
    if (!bloqueia(b.x, proxZ)) b.z = proxZ
    else b.vz = 0

    // Água e correntes de ar (voar alto por cima da água não conta como estar molhado)
    const aguaZona = this.zonaAgua(b.x, b.z)
    const agua = aguaZona && b.y <= aguaZona.superficie + 0.18 ? aguaZona : null
    const antesAgua = b.naAgua
    b.naAgua = Boolean(agua)
    if (!antesAgua && b.naAgua) {
      this.eventos.push({ tipo: 'agua', x: b.x, y: -0.1, z: b.z })
    }

    const corrente = this.emCorrenteDeAr(b.x, b.z)
    b.emCorrente = Boolean(corrente && b.forma === 'falcao')

    // Movimento vertical
    const chao = this.alturaChao(b.x, b.z, b.y)

    if (b.forma === 'golfinho') {
      // Golfinho só existe na água: ao chegar à margem rasa ou terra seca, volta a menino.
      if (!agua || (agua.margem && chao >= -0.45)) {
        b.formaAnterior = 'golfinho'
        b.forma = 'menino'
        const im = dadosForma('menino')
        b.raio = im.raio; b.altura = im.altura
        b.trocando = TEMPO_TROCA
        b.y = max(0, Number.isFinite(chao) ? chao : 0)
        b.vy = 0; b.noChao = true
        this.eventos.push({ tipo: 'troca', dono: b.dono, forma: 'menino', auto: true, x: b.x, y: b.y, z: b.z })
        return
      }
      const alvoY = ent.segurarSalto ? agua.superficie - 0.48 : -1.45
      const minY = max(agua.fundo + 0.12, Number.isFinite(chao) ? chao + 0.1 : -2.0)
      // Junto ao túnel, desce sozinho: segurar Espaço não o prende na pedra.
      let maxY = agua.superficie - 0.35
      for (const c of caixas) {
        if (c.tunelAgua && c.y0 > agua.fundo + b.altura && b.x > c.x0 - 1.4 && b.x < c.x1 + 1.4 && b.z > c.z0 && b.z < c.z1) {
          maxY = min(maxY, c.y0 - b.altura - 0.04)
        }
      }
      b.y += (max(minY, min(maxY, alvoY)) - b.y) * min(1, 8 * dt)
      b.vy = 0
      b.noChao = false
      return
    }

    // Não-golfinho na água: flutua suave na superfície rasa (sem afundar nem atravessar o túnel)
    if (agua) {
      if (b.forma === 'urso' && !agua.margem) {
        this._devolverAoSeguro(b)
        return
      }
      const superficieSegura = agua.superficie - 0.24
      if (chao < superficieSegura && b.y <= superficieSegura + 0.06 && b.vy <= 0.1) {
        b.y = superficieSegura
        b.vy = 0
        b.noChao = true
        if (ent.saltar && infoAtual.salto > 0) {
          b.vy = sqrt(2 * infoAtual.gravidade * infoAtual.salto)
          b.noChao = false
        }
        return
      }
    }

    // Salto, gravidade e voo do falcão
    if (b.noChao) {
      b.coyote = 0.11
      b.yDecolagem = b.y
      if (b.forma === 'falcao') {
        b.energia = min(1, b.energia + infoAtual.recargaChao * dt)
      }
    } else {
      b.coyote = max(0, b.coyote - dt)
    }
    if (ent.saltar) b.saltoPendente = 0.12
    else b.saltoPendente = max(0, b.saltoPendente - dt)

    if (b.coyote > 0 && b.saltoPendente > 0 && infoAtual.salto > 0) {
      b.vy = sqrt(2 * infoAtual.gravidade * infoAtual.salto)
      b.noChao = false
      b.coyote = 0
      b.saltoPendente = 0
      b.yDecolagem = b.y
    }

    if (!b.noChao) {
      if (b.forma === 'falcao') {
        if (corrente && ent.segurarSalto) {
          // Corrente de ar sobe o falcão alto sem gastar energia
          b.energia = min(1, b.energia + 0.9 * dt)
          const alvoVy = b.y < corrente.teto ? 5.2 : 0.4
          b.vy += (alvoVy - b.vy) * min(1, 8 * dt)
        } else if (ent.segurarSalto && b.energia > 0) {
          // Voo curto sem corrente: gasta energia e nunca ultrapassa +1.30 m sobre a decolagem
          b.energia = max(0, b.energia - dt / infoAtual.energiaDuracao)
          const tetoSemCorrente = b.yDecolagem + infoAtual.alturaSemCorrente
          const alvoVy = b.y < tetoSemCorrente - 0.08 ? 1.6 : -0.35
          b.vy += (alvoVy - b.vy) * min(1, 9 * dt)
          if (b.y >= tetoSemCorrente && b.vy > 0) b.vy = 0
        } else {
          // Energia esgotada ou soltou espaço: plana suavemente para baixo
          b.vy = max(-4.2, b.vy - infoAtual.gravidade * dt)
        }
      } else {
        b.vy = max(-14, b.vy - infoAtual.gravidade * dt)
      }
      b.y += b.vy * dt
      // A cabeça bate no teto (toca, portões) e não entra na pedra.
      if (b.vy > 0) {
        for (const c of caixas) {
          if (c.y0 <= 0 || b.y >= c.y0 || b.y + b.altura <= c.y0) continue
          const cx = max(c.x0, min(b.x, c.x1))
          const cz = max(c.z0, min(b.z, c.z1))
          if (hypot(b.x - cx, b.z - cz) < b.raio - 0.02) {
            b.y = c.y0 - b.altura
            b.vy = 0
          }
        }
      }
    }

    // Colisão com o chão ou queda
    if (Number.isFinite(chao) && b.y <= chao + 0.06 && b.vy <= 0.1) {
      // Sobe pequenos degraus suaves (como a rampa da ponte ou da saída)
      if (chao - b.y <= 0.42 || !b.noChao) {
        b.y = chao
        b.vy = 0
        b.noChao = true
      }
    } else if (!Number.isFinite(chao) || b.y > chao + 0.08) {
      b.noChao = false
    }

    // Registra último ponto seguro (em terra seca, longe da beira de abismos)
    if (b.noChao && !agua && Number.isFinite(chao)) {
      const pertoBeira =
        !Number.isFinite(this.alturaChao(b.x + 0.45, b.z, b.y)) ||
        !Number.isFinite(this.alturaChao(b.x - 0.45, b.z, b.y))
      if (!pertoBeira) {
        b.ultimoSeguro = { x: b.x, y: b.y, z: b.z }
      }
    }

    // Queda no vazio -> volta imediatamente ao último lugar seguro (sem vidas, sem perder progresso)
    if (b.y < -1.5) {
      this._devolverAoSeguro(b)
    }
  }

  _devolverAoSeguro(b) {
    const s = b.ultimoSeguro
    b.x = s.x; b.y = s.y; b.z = s.z
    b.vx = b.vy = b.vz = 0
    b.noChao = true
    b.naAgua = false
    b.energia = 1
    b.segurando = null
    this.eventos.push({ tipo: 'queda', dono: b.dono, x: b.x, y: b.y, z: b.z })
  }

  _atualizarMecanismos(dt) {
    const m = this.mecanismos
    const b0 = this.dupla.menino
    const b1 = this.dupla.raposa

    // Sala 5: portão pesado abre enquanto o urso segura (ou se já trancado)
    const segurandoS5 = b0.forma === 'urso' && b0.segurando === 'portaoS5' && hypot(b0.x - 70.2, b0.z - (-1.4)) < 2.0
    if (!segurandoS5 && b0.segurando === 'portaoS5') b0.segurando = null
    const alvoS5 = (m.portaoS5Travado || segurandoS5) ? 1 : 0
    m.portaoS5Aberto += (alvoS5 - m.portaoS5Aberto) * min(1, 7 * dt)

    // Sala 6: corrente de ar ativa enquanto o menino segura a manivela
    const segurandoV6 = b0.forma === 'menino' && b0.segurando === 'valvulaS6' && hypot(b0.x - 86.2, b0.z - (-2.0)) < 1.9
    if (!segurandoV6 && b0.segurando === 'valvulaS6') b0.segurando = null
    m.correnteS6Ativa = segurandoV6

    // Sala 6: portão final abre a toca enquanto o urso segura (ou abre inteiro se trancado)
    const segurandoS6 = b0.forma === 'urso' && b0.segurando === 'portaoS6' && hypot(b0.x - 96.2, b0.z - 0.8) < 2.0
    if (!segurandoS6 && b0.segurando === 'portaoS6') b0.segurando = null
    const alvoS6 = (m.portaoS6Travado || segurandoS6) ? 1 : 0
    m.portaoS6Aberto += (alvoS6 - m.portaoS6Aberto) * min(1, 7 * dt)

    // Garante que b1 nunca fique com segurando indevido
    if (b1.segurando) b1.segurando = null
  }

  _atualizarProgresso(dt) {
    const b0 = this.dupla.menino
    const b1 = this.dupla.raposa
    const m = this.mecanismos

    // Marca cada sala como feita assim que seu obstáculo principal é vencido
    const antes = this.salasFeitas.size
    if (m.portaS1) this.salasFeitas.add(0)
    if (m.pedraS2.travada) this.salasFeitas.add(1)
    if (m.gradeS3) this.salasFeitas.add(2)
    if (m.ponteS4) this.salasFeitas.add(3)
    if (m.portaoS5Travado) this.salasFeitas.add(4)

    // Sala atual segue a posição do boneco mais avançado (ou do ativo em 1P)
    const xRef = this.dupla.jogadores === 2 ? max(b0.x, b1.x) : this.dupla.bonecoAtivo.x
    const idx = SALAS.findIndex(s => xRef >= s.xMin && xRef < s.xMax)
    const novaSala = idx >= 0 ? idx : SALAS.length - 1
    let mudou = this.salasFeitas.size !== antes
    if (novaSala !== this.salaAtual) {
      this.salaAtual = novaSala
      mudou = true
      this.eventos.push({ tipo: 'sala', sala: novaSala })
    }

    // Marca final da Sala 6: os dois juntos na estrela (101.6, 0, 0)
    if (!this.concluida &&
        hypot(b0.x - 101.6, b0.z) < 2.1 &&
        hypot(b1.x - 101.6, b1.z) < 2.1) {
      this.concluida = true
      this.salasFeitas.add(5)
      this.festaTempo = 0.01
      mudou = true
      this.eventos.push({ tipo: 'festa', x: 101.6, y: 0.5, z: 0 })
      this.dupla.avisar('Parabéns! Os dois amigos chegaram juntos!', 5.0)
    }

    if (this.concluida) this.festaTempo += dt
    if (mudou) this.salvar()
  }
}
