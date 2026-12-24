import * as vale from './plano.js'

const { abs, sin, cos, atan2, min, max, hypot, sqrt, PI } = Math
const H = 1 / 120
const numero = x => Number.isFinite(x) ? x : 0
const limita = (x, a) => max(-a, min(a, x))
const aproxima = (x, alvo, taxa) => x + limita(alvo - x, taxa * H)

// Deslizar pela margem é sempre permitido, mesmo com a direção apontando para dentro dela.
export function deslizar(p, x, z, cabe, margem, lago = vale.ZONAS.mar) {
  if (cabe(x, z)) { p.x = x; p.z = z; return }
  // Nos cantos da margem circular, tentar só X ou só Z prenderia os dois eixos.
  if (lago) {
    const dx = x - lago.x, dz = z - lago.z, d = hypot(dx, dz)
    const r = lago.raio + margem
    if (abs(d - r) < .5 && d > 0) {
      const a = lago.x + dx * r / d, b = lago.z + dz * r / d
      if (cabe(a, b)) { p.x = a; p.z = b; return }
    }
  }
  // Contornar: procurar para os lados a primeira direção livre, em vez de parar contra o tronco.
  const dx = x - p.x, dz = z - p.z
  for (const a of [.35, .7, 1.05, 1.4]) for (const s of [1, -1]) {
    const c = cos(a), n = sin(a) * s, u = p.x + (dx * c - dz * n) * c, v = p.z + (dx * n + dz * c) * c
    if (cabe(u, v)) { p.x = u; p.z = v; return }
  }
}

export class Montada {
  constructor(bicho, mundo = vale) {
    this.bicho = bicho
    this.mundo = mundo
    const { x, z } = bicho.casa ?? vale.LUGARES.casas[bicho.id]
    this.mar = bicho.meio === 'mar'
    this.pos = { x, z, y: this.mar ? mundo.agua : mundo.piso(x, z) }
    this.angulo = PI
    this.inclina = this.rola = this.velocidade = this.vy = this.giro = this.resto = this.tempoDom = 0
    this.estado = this.mar ? 'nada' : 'parado'
    this.voando = false
    this.salto = null
    this.cabe = (x, z) => {
      const r = bicho.raio
      if (this.mar) return mundo.fundo(x, z) < mundo.agua - .4 && (!mundo.distanciaLago || mundo.distanciaLago(x, z) <= -r)
      if (this.voando) return (mundo.noVale ?? vale.noVale)(x, z, r)
      if (this.outros?.(x, z, r * .6, this.pos)) return false
      return !mundo.bloqueia(x, z, r) || (this.salto?.longo && mundo.naFenda(x, z, r))
    }
  }

  get noChao() { return !this.mar && !this.voando && !this.salto }
  passo(dt, e = {}, az = 0) {
    // Conservar o toque entre dois passos, inclusive em telas de 144 Hz.
    this.pular ||= !!e.saltar
    this.usar ||= !!e.dom
    this.resto += max(0, min(.1, numero(dt)))
    const x = numero(e.x), z = numero(e.z)
    const rumo = atan2(x, -z) + numero(az)
    while (this.resto + 1e-10 >= H) {
      this.resto -= H
      this.avancar(e, rumo, min(1, hypot(x, z)))
      this.pular = this.usar = false
    }
  }

  avancar(e, rumo, forca) {
    const { bicho: b, mundo: m, pos: p } = this
    const giro = forca ? atan2(sin(rumo - this.angulo), cos(rumo - this.angulo)) : 0
    // A curva ganha e perde força aos poucos: um corpo pesado não vira de repente nem para de repente.
    const quer = limita(giro * 8, b.vira)
    this.giro = aproxima(this.giro, quer, b.vira * (abs(quer) < abs(this.giro) ? 9 : 5))
    this.angulo += abs(this.giro * H) > abs(giro) && this.giro * giro > 0 ? giro : this.giro * H
    this.rola = aproxima(this.rola, -limita(this.giro / b.vira, 1) * (this.voando ? .25 + .4 * min(1, this.velocidade / b.corre) : .1 * min(1, this.velocidade / b.anda)), this.voando ? 1.5 : 1)
    let alvo = forca * (e.correr ? b.corre : b.anda) * max(0, cos(giro)), puxa = b.corre * (alvo ? 2 : 3.8) / sqrt(max(.5, b.raio))
    if (this.voando) {
      // No ar a altura vira velocidade: mergulhar embala, subir gasta, e o embalo demora a passar.
      alvo *= 1 - .045 * this.vy
      puxa = this.velocidade > alvo ? b.corre * (forca ? .3 : .75) : b.corre * (this.vy < -3 ? 1.1 : .8)
    }
    this.velocidade = aproxima(this.velocidade, alvo, puxa)
    this.tempoDom = this.usar ? .52 : max(0, this.tempoDom - H)
    const longo = b.dom === 'corrida' && (this.usar || (this.pular && e.correr))
    if (this.noChao && (this.pular || longo || (this.usar && b.dom === 'voo'))) {
      if (b.meio === 'ar') { this.voando = true; this.vy = 9 }
      else if (b.pula > 0 || longo) {
        this.salto = { ...p, longo, rumo: this.angulo }
        this.vy = longo ? 12 : sqrt(36 * b.pula)
      }
    }
    const a = this.salto?.longo ? this.salto.rumo : this.angulo
    const passo = H * (this.salto?.longo ? 13 : this.velocidade)
    const y = p.y
    deslizar(p, p.x + sin(a) * passo, p.z + cos(a) * passo, this.cabe, (b.raio + .0001) * (this.mar ? -1 : 1), m.ZONAS?.mar ?? null)
    const solo = m.piso(p.x, p.z)
    if (this.mar) {
      this.vy = aproxima(this.vy, e.descer ? -5 : e.subir ? 6 : 0, 16)
      p.y = min(m.agua, max(m.fundo(p.x, p.z) + .4, y + this.vy * H))
      this.vy = (p.y - y) / H
    } else if (this.voando) {
      // Com embalo as asas seguram o corpo; devagar ele desce mais depressa, mas sempre manso.
      const embalo = min(1, this.velocidade / b.corre)
      this.vy = aproxima(this.vy, e.subir ? 6 + 3 * embalo : e.descer ? -8 - 3 * embalo : -2.1 + 1.1 * embalo, e.subir ? 14 : 11)
      const seguro = !m.bloqueia(p.x, p.z, b.raio)
      const base = seguro ? solo : max(solo, m.agua) + 2
      p.y = min(58, max(base, y + this.vy * H))
      if (p.y === base && this.vy <= 0) { this.voando = !seguro; this.vy = 0 }
      if (p.y === 58) this.vy = 0
    } else if (this.salto) {
      this.vy -= 18 * H
      p.y += this.vy * H
      if (p.y <= solo && this.vy < 0) {
        if (m.bloqueia(p.x, p.z, b.raio)) {
          const { x, y, z } = this.salto
          Object.assign(p, { x, y, z })
          this.velocidade = 0
        } else p.y = solo
        this.salto = null
        this.vy = 0
      }
    } else p.y = solo
    const declive = this.noChao ? (p.y - y) / max(.001, passo) : this.vy / max(4, this.velocidade)
    this.inclina = aproxima(this.inclina, limita(Math.atan(declive), .65), 2.8)
    this.estado = this.tempoDom ? 'dom'
      : this.mar ? (p.y < m.agua - .12 ? 'mergulha' : 'nada')
      : this.voando ? (this.vy < 0 ? 'plana' : 'voa')
      : this.salto ? 'salto' : this.velocidade > b.anda * 1.05 ? 'corre' : this.velocidade ? 'anda' : 'parado'
  }
}
