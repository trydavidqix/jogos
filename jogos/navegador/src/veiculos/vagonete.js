// Física cooperativa do Vagonete-foguete em trilho fechado com saltos sobre vãos (DKC + It Takes Two).
// Passo fixo de 120 Hz. Jogador 1: acelerar/frear (W/S), inclinar/equilibrar (A/D), pular (Espaço).
// Jogador 2: barris-foguete turbo/planar (↑), mirar lançador lateral (←/→), atirar (↓/Enter).
const { sin, cos, abs, min, max, exp, hypot, atan2, PI } = Math

export const PASSO = 1 / 120
export const G = 20

const limite = (v, a = -1, b = 1) => Number.isFinite(v) ? min(b, max(a, v)) : 0
const aproxima = (v, alvo, passo) => abs(alvo - v) <= passo ? alvo : v + Math.sign(alvo - v) * passo

// Pista paramétrica fechada em formato de oito/trevo suave no espaço (x, y, z)
function bruto(t) {
  const th = t * PI * 2
  const x = 42 * sin(th) + 12 * sin(2 * th)
  const z = 36 * cos(th) + 8 * cos(3 * th)
  const y = 4.6 + 3.2 * sin(2 * th) + 1.5 * cos(3 * th)
  return { x, y, z }
}

function construirTabela(N = 480) {
  const pts = []
  let acum = 0
  let ant = bruto(0)
  for (let i = 0; i <= N; i++) {
    const p = bruto(i / N)
    if (i > 0) acum += hypot(p.x - ant.x, p.y - ant.y, p.z - ant.z)
    pts.push({ ...p, acum })
    ant = p
  }
  const comp = acum
  const uniforme = []
  let j = 0
  for (let i = 0; i < N; i++) {
    const s = (i / N) * comp
    while (j < N - 1 && pts[j + 1].acum < s) j++
    const a = pts[j], b = pts[j + 1]
    const span = max(1e-6, b.acum - a.acum)
    const f = (s - a.acum) / span
    uniforme.push({
      x: a.x + (b.x - a.x) * f,
      y: a.y + (b.y - a.y) * f,
      z: a.z + (b.z - a.z) * f,
    })
  }
  return { uniforme, N, comp }
}

const TAB = construirTabela(480)
export const COMPRIMENTO_TRILHO = TAB.comp

// 3 vãos quebrados no trilho onde o piloto precisa saltar com Espaço!
export const VAOS_TRILHO = [
  [0.18, 0.215],
  [0.52, 0.555],
  [0.83, 0.865],
]

export function estaNoVao(s) {
  const u = (((s % TAB.comp) + TAB.comp) % TAB.comp) / TAB.comp
  return VAOS_TRILHO.some(([a, b]) => u >= a && u <= b)
}

export function amostrarTrilho(s) {
  const { uniforme, N, comp } = TAB
  const sm = ((s % comp) + comp) % comp
  const pos = (sm / comp) * N
  const i0 = Math.floor(pos) % N
  const i1 = (i0 + 1) % N
  const iPrev = (i0 - 1 + N) % N
  const iNext = (i0 + 2) % N
  const f = pos - Math.floor(pos)
  const a = uniforme[i0], b = uniforme[i1], ap = uniforme[iPrev], bn = uniforme[iNext]

  const x = a.x + (b.x - a.x) * f
  const y = a.y + (b.y - a.y) * f
  const z = a.z + (b.z - a.z) * f

  const dx = bn.x - ap.x, dy = bn.y - ap.y, dz = bn.z - ap.z
  const dh = hypot(dx, dz) || 1
  const len = hypot(dx, dy, dz) || 1
  const angulo = atan2(dx, dz)
  const inclina = atan2(dy, dh)

  // Curvatura lateral aproximada para adernar nas curvas
  const dirA = atan2(b.x - a.x, b.z - a.z)
  const dirPrev = atan2(a.x - ap.x, a.z - ap.z)
  const dAng = atan2(sin(dirA - dirPrev), cos(dirA - dirPrev))

  return {
    x, y, z,
    fx: dx / len, fy: dy / len, fz: dz / len,
    angulo, inclina,
    curva: dAng * 14,
    vao: estaNoVao(sm),
  }
}

export class Vagonete {
  constructor({ s = 0 } = {}) {
    this.repor(0, 0, 0, s)
  }

  repor(_x = 0, _z = 0, _a = 0, s = 0) {
    this.s = s
    const t = amostrarTrilho(s)
    this.x = t.x; this.y = t.y; this.z = t.z
    this.angulo = t.angulo; this.inclina = t.inclina; this.rola = 0
    this.velTrilho = 9.5
    this.vy = 0
    this.noTrilho = true
    this.coyote = 0
    this.saltoPed = 0
    this.tempo = 0
    this.esterco = 0
    this.energia = 1
    this.turbo = false
    this.atirando = false
    this.canhaoAngulo = 0
    this.canhaoRecuo = 0
    this.recarga = 0
    this.impacto = 0
    this.quedas = 0
    this.tiros = []
    this.distancia = 0
    this.acc = 0
  }

  get velocidade() { return this.velTrilho }
  get rapidez() { return hypot(this.velTrilho, this.vy) }
  get derrapa() { return this.noTrilho && abs(this.esterco) > .5 && abs(this.velTrilho) > 10 }

  passo(dt, entrada = {}) {
    this.impacto = 0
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
    const pula = !!(e.pular || e.travar)
    const miraDir = limite(e.velaDir ?? e.miraDir)

    this.esterco += (dir - this.esterco) * (1 - exp(-10 * dt))
    this.turbo = !!e.turbo && this.energia > .02
    this.energia = limite(this.energia + (this.turbo ? -.38 : .28) * dt, 0, 1)
    this.atirando = !!e.atirar

    // Piloto controla aceleração mínima contínua + impulso/freio no trilho; barril-foguete dá alta velocidade
    const vMin = 6.5
    const vMax = this.turbo ? 27.5 : 17.5
    const alvoV = ac > 0 ? vMin + ac * (vMax - vMin) : ac < 0 ? max(-6, this.velTrilho + ac * 14) : (this.turbo ? 25.0 : 11.0)
    const taxa = this.turbo ? 22 : ac < 0 ? 20 : 10
    this.velTrilho = aproxima(this.velTrilho, alvoV, taxa * dt)

    this.s += this.velTrilho * dt
    this.distancia += this.velTrilho * dt
    const t = amostrarTrilho(this.s)

    if (pula) this.saltoPed = .15
    else this.saltoPed = max(0, this.saltoPed - dt)

    if (this.noTrilho) {
      if (t.vao) {
        // Entrou no vão sem pular ainda: pequena tolerância (coyote) antes de cair
        this.noTrilho = false
        this.coyote = .14
        this.vy = t.fy * this.velTrilho
      } else {
        this.coyote = .14
        this.vy = t.fy * this.velTrilho
      }
    }

    if ((this.noTrilho || this.coyote > 0) && this.saltoPed > 0) {
      this.noTrilho = false
      this.coyote = 0
      this.saltoPed = 0
      this.vy = max(10.5, t.fy * this.velTrilho + 9.2)
    }

    if (!this.noTrilho) {
      this.coyote = max(0, this.coyote - dt)
      // Barris-foguete ligados fazem o vagonete planar melhor nos saltos!
      const grav = (this.turbo && this.vy < 0) ? G * .52 : G
      this.y += this.vy * dt
      this.vy -= grav * dt

      if (!t.vao && this.y <= t.y + .06 && this.vy <= t.fy * this.velTrilho + 1.5) {
        this.impacto = max(0, -(this.vy - t.fy * this.velTrilho))
        this.y = t.y
        this.vy = t.fy * this.velTrilho
        this.noTrilho = true
      } else if (this.y < t.y - 3.6) {
        // Resgate amigável se cair no vão: pula de volta no trilho sem frustrar criança!
        this.quedas += 1
        while (amostrarTrilho(this.s).vao) this.s += 1.5
        const r = amostrarTrilho(this.s)
        this.y = r.y + .8
        this.vy = 2.5
        this.velTrilho = 10
        this.noTrilho = false
      }
    } else {
      this.y = t.y
    }

    this.x = t.x
    this.z = t.z
    this.angulo = t.angulo
    const inclAlvo = this.noTrilho ? t.inclina : atan2(this.vy, max(8, abs(this.velTrilho))) * .75
    this.inclina += (inclAlvo - this.inclina) * (1 - exp(-12 * dt))
    const rolaAlvo = limite(t.curva * (this.velTrilho / 18) - this.esterco * .28, -.55, .55)
    this.rola += (rolaAlvo - this.rola) * (1 - exp(-10 * dt))

    // Lançador lateral de estrelas/cocos do copiloto
    this.recarga = max(0, this.recarga - dt)
    this.canhaoRecuo *= exp(-9 * dt)
    const alvoCanhao = limite(miraDir * 1.1, -1.2, 1.2)
    this.canhaoAngulo += (alvoCanhao - this.canhaoAngulo) * (1 - exp(-11 * dt))

    if (this.atirando && this.recarga <= 0) {
      this.recarga = .18
      this.canhaoRecuo = 1
      const fx = sin(this.angulo), fz = cos(this.angulo), rx = -cos(this.angulo), rz = sin(this.angulo)
      const lx = -.50, ly = .84, lz = .25
      const angT = this.angulo + this.canhaoAngulo
      const tfx = sin(angT), tfz = cos(angT)
      const vTiro = 28 + max(0, this.velTrilho * .5)
      this.tiros.push({
        x: this.x + fx * lz + rx * lx + tfx * .32,
        y: this.y + ly,
        z: this.z + fz * lz + rz * lx + tfz * .32,
        vx: tfx * vTiro,
        vy: 3.4,
        vz: tfz * vTiro,
      })
    }
  }
}
