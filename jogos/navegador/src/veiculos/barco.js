// Física do barco de dupla. Não conhece o Three.js: o mundo só entrega `onda(x, z, t)` e opcionalmente `rampa(x, z)`.
// Eixos como o herói e o kart: ângulo 0 = virado para +Z, frente (sin a, cos a), direita (-cos a, sin a).
// Passo fixo de 120 Hz.
// `entrada`: {
//   acelerar (-1..1), direcao (-1..1, + = direita), travar,
//   turbo (copiloto abre vela cheia + rajada), atirar (copiloto dispara canhão d'água),
//   velaDir (-1..1, ajuste fino da retranca/mira do canhão)
// }
const { sin, cos, abs, min, max, exp, hypot, atan2, sign } = Math

export const PASSO = 1 / 120
export const G = 14
export const medidas = { entre: 1.3, base: 2.6 }

const limite = (v, a = -1, b = 1) => Number.isFinite(v) ? min(b, max(a, v)) : 0
const aproxima = (v, alvo, passo) => abs(alvo - v) <= passo ? alvo : v + sign(alvo - v) * passo

export class Barco {
  constructor({
    onda = () => 0, rampa = () => -Infinity, raio = Infinity, x = 0, z = 0, angulo = 0,
    ventoAngulo = .55, ventoForca = 1,
    escala = 1, velBase = 9.5, velRe = 4.2, ventoTurbo = 8.5, ventoNormal = 3.2, giro = 1.55,
  } = {}) {
    this.onda = (px, pz, t) => { const h = onda(px, pz, t); return Number.isFinite(h) ? h : 0 }
    this.rampa = (px, pz) => { const h = rampa(px, pz); return Number.isFinite(h) ? h : -Infinity }
    this.raio = raio
    this.ventoAngulo = ventoAngulo
    this.ventoForca = ventoForca
    this.escala = escala
    this.entre = medidas.entre * escala
    this.base = medidas.base * escala
    this.velBase = velBase
    this.velRe = velRe
    this.ventoTurbo = ventoTurbo
    this.ventoNormal = ventoNormal
    this.giro = giro
    this.repor(x, z, angulo)
  }

  repor(x = 0, z = 0, angulo = 0) {
    this.x = x; this.z = z; this.angulo = angulo
    this.vx = 0; this.vz = 0; this.vy = 0
    this.tempo = 0
    const s = this.superficie(x, z, angulo, 0)
    this.y = s.g; this.inclina = s.inclina; this.rola = s.rola
    this.noMar = true; this.naRampa = false; this.tempoAr = 0
    this.esterco = 0; this.energia = 1; this.turbo = false
    this.vela = 0; this.retranca = .35; this.eficienciaVento = 0
    this.atirando = false; this.canhaoAngulo = 0; this.canhaoRecuo = 0; this.recarga = 0
    this.tiros = []
    this.impacto = 0; this.distancia = 0; this.acc = 0
  }

  get velocidade() { return this.vx * sin(this.angulo) + this.vz * cos(this.angulo) }
  get lateral() { return -this.vx * cos(this.angulo) + this.vz * sin(this.angulo) }
  get rapidez() { return hypot(this.vx, this.vz) }
  get derrapa() { return this.noMar && abs(this.lateral) > 1.8 }

  alturaEm(px, pz, t) {
    const hw = this.onda(px, pz, t)
    const hr = this.rampa(px, pz)
    return hr > hw ? { h: hr, rampa: true } : { h: hw, rampa: false }
  }

  // Plano em 4 pontos do casco: proa, popa, bombordo e boreste.
  superficie(x, z, a, t) {
    const e = this.entre, b = this.base
    const fx = sin(a), fz = cos(a), rx = -cos(a), rz = sin(a)
    const pr = this.alturaEm(x + fx * (b * .5), z + fz * (b * .5), t)
    const po = this.alturaEm(x - fx * (b * .5), z - fz * (b * .5), t)
    const es = this.alturaEm(x + rx * (e * .5), z + rz * (e * .5), t)
    const di = this.alturaEm(x - rx * (e * .5), z - rz * (e * .5), t)
    return {
      g: (pr.h + po.h + es.h + di.h) * .25,
      inclina: atan2(pr.h - po.h, b),
      rola: atan2(es.h - di.h, e),
      emRampa: pr.rampa || po.rampa || es.rampa || di.rampa,
    }
  }

  passo(dt, entrada = {}) {
    this.impacto = 0
    this.acc += Number.isFinite(dt) ? min(max(dt, 0), .1) : 0
    while (this.acc >= PASSO) { this.acc -= PASSO; this.um(PASSO, entrada) }
  }

  // Retira os disparos gerados desde o último frame (para o renderizador criar partículas).
  consumirTiros() {
    if (!this.tiros.length) return []
    const lista = this.tiros
    this.tiros = []
    return lista
  }

  um(dt, e) {
    this.tempo += dt
    const ac = limite(e.acelerar), dir = limite(e.direcao), trava = !!e.travar
    const velaDir = limite(e.velaDir)
    this.atirando = !!e.atirar
    this.esterco += (dir - this.esterco) * (1 - exp(-8 * dt))

    // Vela e vento (copiloto): segurar turbo abre a vela cheia e gasta rajada; velaDir orienta a retranca.
    const querVela = !!e.turbo || abs(velaDir) > .05
    this.turbo = !!e.turbo && this.energia > .02
    this.energia = limite(this.energia + (this.turbo ? -.42 : .24) * dt, 0, 1)
    this.vela += ((this.turbo ? 1 : querVela ? .55 : .15) - this.vela) * (1 - exp(-6 * dt))

    // Direção do vento no espaço local do barco
    const ventoRel = this.ventoAngulo - this.angulo
    const alvoAuto = limite(sin(ventoRel) * .9, -1.1, 1.1)
    if (abs(velaDir) > .05) {
      this.retranca = limite(this.retranca + velaDir * 1.9 * dt, -1.15, 1.15)
    } else if (this.turbo) {
      this.retranca += (alvoAuto - this.retranca) * (1 - exp(-2.5 * dt))
    } else {
      this.retranca += (.35 * sign(alvoAuto || 1) - this.retranca) * (1 - exp(-1.5 * dt))
    }

    // Eficiência da vela: máximo quando empurra com componente a favor e retranca angulada corretamente
    const ventoCostas = max(0, cos(ventoRel) * .55 + .45)
    const alinhamento = max(.35, 1 - abs(this.retranca - alvoAuto) * .45)
    this.eficienciaVento = this.vela * ventoCostas * alinhamento * this.ventoForca

    const a = this.angulo, fx = sin(a), fz = cos(a), rx = -cos(a), rz = sin(a)
    let vf = this.vx * fx + this.vz * fz, vl = this.vx * rx + this.vz * rz

    if (this.noMar) {
      const empurraoVento = (this.turbo ? this.ventoTurbo : this.ventoNormal) * this.eficienciaVento
      const vmax = this.velBase + empurraoVento
      const alvo = ac > 0 ? ac * vmax : ac < 0 ? ac * this.velRe : (this.turbo ? vmax * .88 : 0)
      if (ac !== 0 || this.turbo) {
        const freia = ac * vf < 0
        vf = aproxima(vf, alvo, (freia ? 18 : this.turbo ? 16 : 9.5) * dt)
      } else {
        vf = aproxima(vf, 0, 2.6 * dt)
      }
      if (trava) vf = aproxima(vf, 0, 9 * dt)
      vl *= exp(-(trava ? 1.8 : 6.2) * dt)

      // Leme gira mesmo em baixa velocidade (bom para criança manobrar fácil na água)
      const fatorGiro = .38 + .62 * min(1, abs(vf) / 4.5)
      const sentido = vf < -.4 ? -1 : 1
      this.angulo -= this.giro * this.esterco * fatorGiro * (trava ? 1.35 : 1) * sentido * dt
    }

    this.vx = fx * vf + rx * vl
    this.vz = fz * vf + rz * vl
    this.distancia += vf * dt

    this.x += this.vx * dt
    this.z += this.vz * dt
    const rr = hypot(this.x, this.z)
    if (rr > this.raio) {
      const nx = this.x / rr, nz = this.z / rr, rad = this.vx * nx + this.vz * nz
      this.x = nx * this.raio; this.z = nz * this.raio
      if (rad > 0) { this.vx -= 1.4 * rad * nx; this.vz -= 1.4 * rad * nz }
    }

    // Flutuação e saltos em ondas/rampas
    const s = this.superficie(this.x, this.z, this.angulo, this.tempo)
    this.naRampa = s.emRampa
    const yb = this.y + this.vy * dt - .5 * G * dt * dt
    if (this.noMar && yb <= s.g + .05) {
      // Acompanhamento elástico suave na água (e direto na rampa para decolar bem)
      const k = s.emRampa ? 1 : (1 - exp(-18 * dt))
      const novoY = this.y + (s.g - this.y) * k
      this.vy = limite((novoY - this.y) / dt, -25, 25)
      this.y = novoY
    } else if (!this.noMar && yb <= s.g) {
      const im = max(0, -(this.vy - G * dt))
      this.impacto = max(this.impacto, im)
      const k = 1 - min(.25, im * .018)
      this.vx *= k; this.vz *= k
      this.noMar = true; this.y = s.g; this.vy = -im * .18
    } else {
      this.noMar = false
      this.y = yb
      this.vy -= G * dt
    }
    this.tempoAr = this.noMar ? 0 : this.tempoAr + dt

    // Inclinação (arfagem + adernamento em curva + vento na vela)
    const adernaCurva = -this.esterco * min(1, abs(vf) / 10) * .16
    const adernaVento = sin(this.retranca) * this.vela * .08
    if (this.noMar) {
      const k = 1 - exp(-10 * dt)
      this.inclina += (s.inclina - this.inclina) * k
      this.rola += (s.rola + adernaCurva + adernaVento - this.rola) * k
    } else {
      const k = 1 - exp(-3 * dt)
      this.inclina += (atan2(this.vy, max(this.rapidez, 3)) * .55 - this.inclina) * k
      this.rola += (adernaCurva * .5 - this.rola) * k
    }

    // Canhão d'água na proa direita (-X): mira com velaDir/esterco e dispara em cadência
    this.recarga = max(0, this.recarga - dt)
    this.canhaoRecuo *= exp(-14 * dt)
    const alvoCanhao = limite(-this.esterco * .45 + velaDir * .55, -.75, .75)
    this.canhaoAngulo += (alvoCanhao - this.canhaoAngulo) * (1 - exp(-10 * dt))

    if (this.atirando && this.recarga <= 0) {
      this.recarga = .20
      this.canhaoRecuo = 1
      // Posição da boca do canhão no mundo: local (-0.22, +0.72, +1.20)
      const lx = -.22, ly = .72, lz = 1.20
      const bx = this.x + fx * lz + rx * lx
      const bz = this.z + fz * lz + rz * lx
      const by = this.y + ly
      const angTiro = this.angulo + this.canhaoAngulo
      const tfx = sin(angTiro), tfz = cos(angTiro)
      const vSaida = 20 + max(0, vf)
      this.tiros.push({
        x: bx + tfx * .35,
        y: by + .06,
        z: bz + tfz * .35,
        vx: tfx * vSaida + this.vx * .25,
        vy: 3.8 + max(0, this.vy * .3),
        vz: tfz * vSaida + this.vz * .25,
      })
    }
  }
}
