// Física cooperativa da Nave-estrela (120 Hz, sem Three.js).
// Ângulo 0 = frente em +Z; frente (sin a, cos a), direita (-cos a, sin a).
// Jogador 1 (piloto): acelerar (W/S), direcao (A/D), subir (Espaço), descer (Shift).
// Jogador 2 (copiloto): turbo propulsor (↑), mira torreão (←/→), atirar raios (↓/Enter).
const { sin, cos, abs, min, max, exp, hypot, atan2 } = Math

export const PASSO = 1 / 120
export const G = 10

const limite = (v, a = -1, b = 1) => Number.isFinite(v) ? min(b, max(a, v)) : 0
const aproxima = (v, alvo, passo) => abs(alvo - v) <= passo ? alvo : v + Math.sign(alvo - v) * passo

export class Nave {
  constructor({
    solo = () => 0, raio = 105, x = 0, y = 5.5, z = 0, angulo = 0,
    velMax = 18, velTurbo = 32, velRe = 8, velSubir = 10, giro = 1.85,
    alturaMin = 2.2, alturaMax = 28, tetoRelativo = false,
  } = {}) {
    this.solo = (px, pz) => { const h = solo(px, pz); return Number.isFinite(h) ? h : 0 }
    this.raio = raio
    this.velMax = velMax
    this.velTurbo = velTurbo
    this.velRe = velRe
    this.velSubir = velSubir
    this.giroTaxa = giro
    this.alturaMin = alturaMin
    this.alturaMax = alturaMax
    this.tetoRelativo = tetoRelativo
    this.repor(x, z, angulo, y)
  }

  repor(x = 0, z = 0, angulo = 0, y = 5.5) {
    this.x = x; this.z = z; this.angulo = angulo
    this.y = max(y, this.solo(x, z) + this.alturaMin)
    this.vx = 0; this.vy = 0; this.vz = 0
    this.tempo = 0
    this.inclina = 0; this.rola = 0
    this.esterco = 0; this.energia = 1; this.turbo = false
    this.atirando = false; this.canhaoAngulo = 0; this.canhaoRecuo = 0; this.recarga = 0
    this.tiros = []
    this.giro = 0; this.distancia = 0; this.acc = 0
  }

  get velocidade() { return this.vx * sin(this.angulo) + this.vz * cos(this.angulo) }
  get rapidez() { return hypot(this.vx, this.vy, this.vz) }
  get derrapa() { return false }

  passo(dt, entrada = {}) {
    this.acc += Number.isFinite(dt) ? min(max(dt, 0), .1) : 0
    while (this.acc >= PASSO) { this.acc -= PASSO; this.um(PASSO, entrada) }
  }

  consumirTiros() {
    if (!this.tiros.length) return []
    const l = this.tiros
    this.tiros = []
    return l
  }

  um(dt, e) {
    this.tempo += dt
    const ac = limite(e.acelerar)
    const dir = limite(e.direcao)
    const subir = e.subir ? 1 : (e.travar ? 1 : 0)
    const descer = e.descer ? 1 : 0
    const miraDir = limite(e.velaDir ?? e.miraDir)

    this.esterco += (dir - this.esterco) * (1 - exp(-9 * dt))
    this.turbo = !!e.turbo && this.energia > .02
    this.energia = limite(this.energia + (this.turbo ? -.36 : .26) * dt, 0, 1)
    this.atirando = !!e.atirar
    this.giro += (this.turbo ? 12 : 3.4) * dt

    const a = this.angulo, fx = sin(a), fz = cos(a)
    let vf = this.vx * fx + this.vz * fz
    const vmax = this.turbo ? this.velTurbo : this.velMax
    const alvoF = ac > 0 ? ac * vmax : ac < 0 ? ac * this.velRe : (this.turbo ? this.velTurbo * .75 : 0)
    vf = aproxima(vf, alvoF, (ac * vf < 0 ? 34 : this.turbo ? 28 : 16) * dt)

    // Giro ágil no céu com inclinação suave das asas
    const fatorGiro = .65 + .35 * min(1, abs(vf) / 10)
    this.angulo -= this.giroTaxa * this.esterco * fatorGiro * dt

    const nfx = sin(this.angulo), nfz = cos(this.angulo)
    const rx = -cos(this.angulo), rz = sin(this.angulo)
    let vl = this.vx * rx + this.vz * rz
    vl *= exp(-5.5 * dt)
    this.vx = nfx * vf + rx * vl
    this.vz = nfz * vf + rz * vl
    this.distancia += vf * dt

    // Controle vertical amigável: Espaço sobe, Shift desce (ou paira suavemente), piso mínimo seguro
    const alvoY = (subir - descer) * this.velSubir + (this.turbo ? 1.5 : 0)
    this.vy += (alvoY - this.vy) * (1 - exp(-6 * dt))

    this.x += this.vx * dt
    this.y += this.vy * dt
    this.z += this.vz * dt

    const rr = hypot(this.x, this.z)
    if (rr > this.raio) {
      const nx = this.x / rr, nz = this.z / rr, rad = this.vx * nx + this.vz * nz
      this.x = nx * this.raio; this.z = nz * this.raio
      if (rad > 0) { this.vx -= 1.4 * rad * nx; this.vz -= 1.4 * rad * nz }
    }

    const soloY = this.solo(this.x, this.z)
    const chao = soloY + this.alturaMin
    const teto = this.tetoRelativo ? soloY + this.alturaMax : this.alturaMax
    if (this.y < chao) { this.y = chao; if (this.vy < 0) this.vy = 0 }
    if (this.y > teto) { this.y = teto; if (this.vy > 0) this.vy = 0 }

    // Arfagem e rolagem para o visual e ailerons
    const pitchAlvo = limite(-this.vy * .045 + (ac < 0 ? -.06 : .03), -.42, .42)
    const rollAlvo = limite(-this.esterco * (.38 + .25 * min(1, abs(vf) / 14)), -.62, .62)
    this.inclina += (pitchAlvo - this.inclina) * (1 - exp(-7 * dt))
    this.rola += (rollAlvo - this.rola) * (1 - exp(-7 * dt))

    // Torreão estelar dorsal (y local ~ 0.58, z local ~ 0.44 atrás)
    this.recarga = max(0, this.recarga - dt)
    this.canhaoRecuo *= exp(-9 * dt)
    const alvoCanhao = limite(miraDir * .95 - this.esterco * .30, -.95, .95)
    this.canhaoAngulo += (alvoCanhao - this.canhaoAngulo) * (1 - exp(-11 * dt))

    if (this.atirando && this.recarga <= 0) {
      this.recarga = .16
      this.canhaoRecuo = 1
      const angT = this.angulo + this.canhaoAngulo
      const tfx = sin(angT), tfz = cos(angT)
      const velT = 36 + max(0, vf * .6)
      this.tiros.push({
        x: this.x + nfx * .35 + tfx * .42,
        y: this.y + .62,
        z: this.z + nfz * .35 + tfz * .42,
        vx: tfx * velT,
        vy: this.vy * .4 + sin(this.inclina) * velT * .25,
        vz: tfz * velT,
      })
    }
  }
}
