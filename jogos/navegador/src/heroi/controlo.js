import { lerControle } from '../sistemas/comando.js'

const zonaMorta = 0.18
const passoFixo = 1 / 240
const gravidadeSubida = 16
const gravidadeTopo = 8
const gravidadeQueda = 24
const velocidadeTopo = 0.6
const quedaMaxima = 9
const alturaPadrao = 0.55
const toleranciaSalto = 0.12
// Metros por segundo em terra firme. Os clipes têm uma calibração própria.
export const A_PE = Object.freeze({ andar: 4.2, correr: 6.4 })
export const passoPorIdade = idade => idade === 1
  ? { andar: A_PE.andar * .6, correr: A_PE.correr * .6 } : A_PE
// Da crista da trajetória até o apoio: 2 m = 30% de dano em Aventura.
// Procura o primeiro chão na parábola, incluindo a velocidade terminal.
export const QUEDA_PERIGOSA = 2
export function quedaPrevista(m) {
  if (m.noChao || m.vy >= 0 || m.nadando || m.subida || m.agil?.trajeto) return 0
  const { x, y, z } = m.pos, topo = Math.max(y, m.apice)
  let h = y, v = m.vy
  for (let i = 0; i <= 16; i++) {
    const t = i / 24, a = x + m.vx * t, b = z + m.vz * t
    const base = m.apoioQueda ? m.apoioQueda(a, b, t) : m.piso(a, b, y)
    if (h <= (base ?? 0)) return Math.max(0, topo - (base ?? 0))
    if (topo - h >= QUEDA_PERIGOSA) return topo - h
    v = Math.max(-quedaMaxima, v - gravidadeQueda / 24)
    h += v / 24
  }
  return 0
}
const epsilon = 1e-9

export function ligarEntradas(alvo = window, usarQuadrado = () => false) {
  const documento = alvo.document ?? alvo.ownerDocument ?? globalThis.document
  const navegador = alvo.navigator ?? globalThis.navigator
  const teclas = new Set()
  const letras = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyF', 'KeyC', 'Space']
  const setas = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
  let saltar = false
  let acenar = false
  let pescar = false
  let aAnterior = false
  let xAnterior = false
  let yAnterior = false
  let ativo = true
  let sincronizar = false
  let comFoco = true

  function pressionar(evento) {
    const codigo = evento.code
    if (letras.includes(codigo)) {
      const campo = 'input, select, button'
      if (evento.target?.closest?.(campo) || documento?.activeElement?.matches(campo)) return
    } else if (!setas.includes(codigo) && codigo !== 'ShiftLeft' && codigo !== 'ShiftRight') {
      return
    }

    if (codigo === 'Space' || setas.includes(codigo)) evento.preventDefault()
    if (evento.repeat || teclas.has(codigo)) return
    teclas.add(codigo)
    if (codigo === 'Space') saltar = true
    if (codigo === 'KeyE') acenar = true
    if (codigo === 'KeyF') pescar = true
  }

  function soltar(evento) {
    teclas.delete(evento.code)
  }

  function limpar() {
    teclas.clear()
    saltar = acenar = pescar = false
    // Um botão que já vinha premido ao voltar não conta como toque novo.
    sincronizar = true
  }

  function perderFoco() {
    comFoco = false
    limpar()
  }

  function voltarAoJogo() {
    comFoco = true
  }

  function obterControle() {
    if (!ativo || !comFoco || documento?.hidden) return
    try {
      return lerControle(navegador)
    } catch {
      // O navegador pode bloquear a Gamepad API.
      return null
    }
  }

  const pressionada = (a, b) => teclas.has(a) || teclas.has(b)

  function ler() {
    let x = pressionada('KeyD', 'ArrowRight') - pressionada('KeyA', 'ArrowLeft')
    let z = pressionada('KeyW', 'ArrowUp') - pressionada('KeyS', 'ArrowDown')
    const controle = obterControle()
    const [horizontal = 0, vertical = 0] = controle?.axes ?? []
    const raio = Math.hypot(horizontal, vertical)
    if (raio > zonaMorta) {
      const intensidade = (Math.min(1, raio) - zonaMorta) / (1 - zonaMorta)
      x += horizontal / raio * intensidade
      z -= vertical / raio * intensidade
    }

    const divisor = Math.max(1, Math.hypot(x, z))
    const botoes = controle?.buttons ?? []
    const apertado = i => Boolean(botoes[i]?.pressed || botoes[i]?.value > 0.5)
    const a = apertado(0)
    const xis = apertado(2)
    const y = apertado(3)
    if (sincronizar && controle) {
      aAnterior = a
      xAnterior = xis
      yAnterior = y
      sincronizar = false
    }
    const quadrado = xis && !xAnterior
    const usar = quadrado && usarQuadrado()
    const entrada = {
      x: x / divisor,
      z: z / divisor,
      correr: pressionada('ShiftLeft', 'ShiftRight') || apertado(7) || apertado(10),
      deslizar: teclas.has('KeyC') || apertado(1),
      saltar: saltar || (a && !aAnterior),
      segurarSalto: teclas.has('Space') || a,
      acenar: acenar || (quadrado && !usar),
      pescar: pescar || usar || (y && !yAnterior),
    }
    const [, , olharX = 0, olharY = 0] = controle?.axes ?? []
    const alcance = Math.hypot(olharX, olharY)
    if (alcance > zonaMorta) {
      const ganho = ((Math.min(1, alcance) - zonaMorta) / (1 - zonaMorta)) ** 2 / alcance
      entrada.olharX = olharX * ganho
      entrada.olharY = olharY * ganho
    }
    if (apertado(11)) entrada.centralizar = true
    aAnterior = a
    xAnterior = xis
    yAnterior = y
    saltar = acenar = pescar = false
    return entrada
  }

  alvo.addEventListener('keydown', pressionar)
  alvo.addEventListener('keyup', soltar)
  alvo.addEventListener('blur', perderFoco)
  alvo.addEventListener('focus', voltarAoJogo)
  const visibilidade = documento ?? alvo
  visibilidade.addEventListener('visibilitychange', limpar)

  function desligar() {
    ativo = false
    limpar()
    alvo.removeEventListener('keydown', pressionar)
    alvo.removeEventListener('keyup', soltar)
    alvo.removeEventListener('blur', perderFoco)
    alvo.removeEventListener('focus', voltarAoJogo)
    visibilidade.removeEventListener('visibilitychange', limpar)
  }

  return { ler, desligar }
}

function limitarRaio(pos, raio) {
  const distancia = Math.hypot(pos.x, pos.z)
  if (distancia > raio) {
    pos.x *= raio / distancia
    pos.z *= raio / distancia
  }
}

function girar(angulo, alvo, limite) {
  const delta = alvo - angulo
  const giro = Math.atan2(Math.sin(delta), Math.cos(delta))
  return angulo + Math.max(-limite, Math.min(limite, giro))
}

export class Movimento {
  constructor({ raio = 4.5, andar = A_PE.andar, correr = A_PE.correr, altura = alturaPadrao } = {}) {
    this.raio = raio
    this.andar = andar
    this.correr = correr
    this.altura = altura
    this.pos = { x: 0, y: 0, z: 0 }
    this.fisica = { ...this.pos }
    this.publicada = { ...this.pos }
    this.acumulador = 0
    this.angulo = 0
    this.velocidade = 0
    this.noChao = true
    this.estado = 'parado'
    this.vx = this.vy = this.vz = 0
    this.acelera = this.impacto = 0
    this.derrapa = false
    this.fracaoSalto = 1
    this.apice = 0
    this.tempoMinimo = 0
    this.limiteCorte = 0
    this.cortado = this.cortePendente = false
    this.coyote = toleranciaSalto
    this.saltoPendente = 0
    this.acenoPendente = false
    this.tempoAceno = 0
    this.saltos = 0
  }

  passo(dt, entrada, anguloCamera = 0) {
    const { x = 0, z = 0, correr, saltar, acenar, segurarSalto = true } = entrada
    const modulo = Math.hypot(x, z)
    // O eixo de avanço da câmera é -Z, e a frente do modelo é +Z.
    const direcao = Math.atan2(x, -z) + anguloCamera
    const alvo = Math.min(1, modulo) * (correr ? this.correr : this.andar)

    // O mundo pode ter corrigido um eixo de pos após uma colisão.
    this.fisica.x += this.pos.x - this.publicada.x
    this.fisica.z += this.pos.z - this.publicada.z
    if (this.pos.y !== this.publicada.y) this.fisica.y = this.pos.y

    // Guarde os toques mesmo em um quadro mais curto que o passo da física.
    this.impacto = 0
    if (saltar) {
      this.saltoPendente = toleranciaSalto
      this.cortePendente = false
    }
    if (!segurarSalto) this.cortePendente = this.cortado = true
    if (acenar) this.acenoPendente = true
    this.acumulador += Math.max(0, Math.min(dt, 0.05))
    while (this.acumulador + epsilon >= passoFixo) {
      this.acumulador -= passoFixo
      this.atualizarSalto(passoFixo)
      this.mover(passoFixo, alvo, direcao)
      this.atualizarEstado(passoFixo, modulo > 0)
    }

    // Projete só o tempo residual (< 4,2 ms), sem realimentar a simulação.
    const resto = this.acumulador < epsilon ? 0 : this.acumulador
    this.pos.x = this.fisica.x + this.vx * resto
    this.pos.y = Math.max(0, this.fisica.y + this.vy * resto)
    this.pos.z = this.fisica.z + this.vz * resto
    limitarRaio(this.pos, this.raio)
    Object.assign(this.publicada, this.pos)
  }

  get embalo() {
    const faixa = Math.max(epsilon, this.correr - this.andar)
    return Math.max(0, Math.min(1, (this.velocidade - this.andar) / faixa))
  }

  mover(dt, alvo, direcao) {
    // Preserva o alcance dos vãos desenhados antes do trote mais rápido.
    if (!this.noChao && this.limiteAereo && !this.emRecuo) {
      alvo = Math.min(alvo, this.limiteAereo)
      const fator = this.limiteAereo / Math.hypot(this.vx, this.vz)
      if (fator < 1) { this.vx *= fator; this.vz *= fator }
    }
    const { vx, vz, velocidade, andar, correr } = this
    const giro = (16 - 4 * this.embalo) * dt
    // Os pés respondem primeiro. O modelo conclui a curva sem estalar.
    if (alvo > 0) this.angulo = girar(this.angulo, direcao, (10.5 - 3.5 * this.embalo) * dt)

    if (!this.noChao) {
      this.derrapa = false
      // Soltar a direção conserva o embalo. O analógico permite corrigir a trajetória.
      if (alvo > 0) {
        const dx = Math.sin(direcao) * alvo - vx
        const dz = Math.cos(direcao) * alvo - vz
        const ajuste = Math.min(1, 1.8 * correr * dt / (Math.hypot(dx, dz) || 1))
        this.vx += dx * ajuste
        this.vz += dz * ajuste
      }
    } else {
      const rumo = Math.atan2(vx, vz)
      const inverter = alvo > 0 && velocidade > 0 && Math.cos(direcao - rumo) < -0.5
      const frear = alvo === 0 || inverter
      this.derrapa = frear && (this.derrapa || velocidade > andar * 1.15)
      if (frear) {
        // Mantenha o rumo da derrapagem até parar, mesmo enquanto o corpo gira.
        const freio = this.derrapa ? correr / (inverter ? 0.075 : 0.115) : andar / 0.055
        const restante = Math.max(0, velocidade - freio * dt)
        const fator = restante > epsilon ? restante / velocidade : 0
        this.vx = vx * fator
        this.vz = vz * fator
        if (!fator) this.derrapa = false
      } else {
        const novoRumo = velocidade ? girar(rumo, direcao, giro) : direcao
        // O impulso inicial perde força à medida que a velocidade se aproxima do alvo.
        const impulso = 3.6 * correr + 7 * (correr - velocidade)
        const nova = velocidade < alvo
          ? Math.min(alvo, velocidade + impulso * dt)
          : Math.max(alvo, velocidade - correr * 6 * dt)
        this.vx = Math.sin(novoRumo) * nova
        this.vz = Math.cos(novoRumo) * nova
      }
    }

    this.velocidade = Math.hypot(this.vx, this.vz)
    this.fisica.x += this.vx * dt
    this.fisica.z += this.vz * dt
    limitarRaio(this.fisica, this.raio)
    const frontal = ((this.vx - vx) * Math.sin(this.angulo) + (this.vz - vz) * Math.cos(this.angulo)) / dt
    this.acelera += (frontal - this.acelera) * (1 - Math.exp(-dt / 0.045))
  }

  atualizarEstado(dt, mexe) {
    if (!this.noChao || mexe) this.tempoAceno = 0
    else if (this.acenoPendente) this.tempoAceno = 2
    this.acenoPendente = false
    this.tempoAceno = Math.max(0, this.tempoAceno - dt)

    // Limiares distintos evitam alternar as animações com ruído do analógico.
    const limiar = this.andar * (this.estado === 'correr' ? 1.02 : 1.12)
    if (!this.noChao) this.estado = 'saltar'
    else if (this.tempoAceno > epsilon) this.estado = 'acenar'
    else if (this.velocidade > limiar) this.estado = 'correr'
    else if (this.velocidade > 0 || mexe) this.estado = 'andar'
    else this.estado = 'parado'
  }

  atualizarSalto(dt) {
    if (this.noChao) this.coyote = toleranciaSalto
    if (this.coyote > epsilon && this.saltoPendente > epsilon) this.iniciarSalto()
    if (this.noChao) return

    // Mesmo um toque entre quadros tem um impulso mínimo antes do corte.
    if (this.cortado && this.vy > 0 && this.tempoMinimo <= epsilon) {
      this.vy = Math.min(this.vy, this.limiteCorte)
    }
    this.tempoMinimo = Math.max(0, this.tempoMinimo - dt)
    const vy = this.vy
    const g = Math.abs(vy) <= velocidadeTopo ? gravidadeTopo
      : vy > 0 ? gravidadeSubida : gravidadeQueda
    const novaVy = Math.max(-quedaMaxima, vy - g * dt)
    const y = this.fisica.y
    const novaAltura = y + (vy + novaVy) * dt / 2
    if (novaAltura <= 0 && vy <= 0) {
      this.impacto = Math.min(quedaMaxima, Math.sqrt(vy * vy + 2 * g * y))
      const atePouso = 2 * y / (this.impacto - vy || 1)
      this.fisica.y = this.vy = 0
      this.noChao = true
      this.apice = 0
      this.fracaoSalto = 1
      this.coyote = toleranciaSalto
      if (this.saltoPendente > epsilon && this.saltoPendente >= atePouso) this.iniciarSalto()
      this.saltoPendente = 0
      return
    }

    this.fisica.y = novaAltura
    this.vy = novaVy
    if (novaVy > 0) {
      // Distribua apenas a fração restante até o topo. Cortar vy não muda a pose de uma vez.
      const falta = Math.max(0, vy - velocidadeTopo) / gravidadeSubida
        + Math.min(vy, velocidadeTopo) / gravidadeTopo
      this.fracaoSalto += (0.5 - this.fracaoSalto) * Math.min(1, dt / falta)
    } else {
      // Uma queda de uma borda pode começar sem impulso de salto.
      this.apice = Math.max(this.apice, y, novaAltura)
      this.fracaoSalto = 0.5 + 0.5 * Math.sqrt(1 - novaAltura / this.apice)
    }
    this.coyote = Math.max(0, this.coyote - dt)
    this.saltoPendente = Math.max(0, this.saltoPendente - dt)
  }

  iniciarSalto() {
    const altura = this.altura * (1 + this.embalo * 0.10 / alturaPadrao)
    // A faixa de gravidade reduzida já contribui com parte da altura.
    const topo = velocidadeTopo ** 2 / (2 * gravidadeTopo)
    this.vy = altura <= topo ? Math.sqrt(2 * gravidadeTopo * altura)
      : Math.sqrt(2 * gravidadeSubida * (altura - topo) + velocidadeTopo ** 2)
    const escala = Math.sqrt(this.altura / alturaPadrao)
    this.tempoMinimo = 0.05 * escala
    this.limiteCorte = 1.25 * escala
    this.cortado = this.cortePendente
    this.noChao = false
    this.apice = 0
    this.fracaoSalto = 0
    this.saltos++
    this.coyote = this.saltoPendente = 0
  }
}
