import { mar, paredeGruta } from '../mapa/lugares.js'
import { centro } from '../mapa/relevo.js'

const { hypot, min, max, exp, PI, sin, cos, atan2 } = Math
const FOLGA = 1, LADO = .7, PERTO = .75, PASSO = .12
const giro = (a) => atan2(sin(a), cos(a))

// Decide onde está o companheiro, sem conhecer o Three.js. Só guarda os sítios
// que o menino pisou: assim nunca escolhe um caminho por onde ele não passou.
export class Companheiro {
  constructor() {
    this.pos = { x: 0, y: 0, z: 0 }
    this.angulo = this.velocidade = this.quieto = this.subida = this.tempo = 0
    this.estado = 'parado'; this.fracaoSalto = 0
    this.visivel = false; this.presenca = 0
    this.sinal = 1; this.aperto = 0
    this.rasto = []; this.base = null; this.ox = this.oz = 0
    this.salto = this.area = this.bordo = null
    this.apice = -Infinity; this.noAr = false
  }

  livre(m, x, z, y) {
    if (m.galeria ? m.galeria.bloqueado(x, z) : m.obstaculo(x, z) || paredeGruta(x, z)) return null
    const h = m.piso(x, z)
    return h != null && Math.abs(h - y) < .32 ? h : null
  }

  // Aparece ao lado do menino, do primeiro lado que tiver chão.
  chegar(m) {
    const { x, z } = m.pos, y = m.nadando ? mar.superficie : m.pos.y
    let bom = { x, y, z }
    for (const a of [2.4, -2.4, 1.6, -1.6, PI, .8, -.8]) {
      const px = x + sin(m.angulo + a) * .95, pz = z + cos(m.angulo + a) * .95
      const h = m.nadando ? y : this.livre(m, px, pz, y)
      if (h != null) { bom = { x: px, y: h, z: pz }; break }
    }
    this.base = { ...bom, agua: m.nadando }; Object.assign(this.pos, bom)
    this.rasto = [this.ponto(m)]; this.salto = this.bordo = null; this.noAr = false; this.apice = -Infinity
    this.ox = this.oz = this.velocidade = this.quieto = this.subida = 0
    this.angulo = m.angulo; this.presenca = 0
  }

  ponto(m) { return { x: m.pos.x, y: m.nadando ? mar.superficie : m.pos.y, z: m.pos.z, agua: m.nadando } }

  saltar(para, apice = -Infinity) {
    const de = { ...this.pos }, d = hypot(para.x - de.x, para.z - de.z), alto = max(de.y, para.y)
    this.salto = { de, para, t: 0, dura: min(.75, max(.34, d / 5.2 + .1)), topo: min(alto + .7, max(alto + .24 + d * .06, apice)) }
    this.ox = this.oz = 0
    if (d > .05) this.angulo = atan2(para.x - de.x, para.z - de.z)
  }

  registar(m) {
    const chao = m.noChao || m.nadando
    if (!chao) { this.noAr = true; this.escala ||= !!m.agil?.trajeto; this.apice = max(this.apice, m.pos.y); return }
    const p = this.ponto(m), u = this.rasto.at(-1) ?? this.base
    const d = hypot(p.x - u.x, p.z - u.z)
    if (d < PASSO && Math.abs(p.y - u.y) < .3) { this.noAr = this.escala = false; this.apice = -Infinity; return }
    p.salto = this.escala || (this.noAr && d > .6) || Math.abs(p.y - u.y) > .3 || p.agua !== u.agua
    p.apice = this.apice
    this.noAr = this.escala = false; this.apice = -Infinity
    this.rasto.push(p)
  }

  // Quando os dois estão perto e o chão entre eles é liso, ir direto.
  encurtar(m) {
    const b = this.base, p = this.ponto(m), d = hypot(p.x - b.x, p.z - b.z)
    if (!(m.noChao || m.nadando) || d > 1.9 || p.agua !== b.agua || Math.abs(p.y - b.y) > .45) return
    if (!p.agua) for (const k of [.25, .5, .75]) {
      const y = b.y + (p.y - b.y) * k
      if (this.livre(m, b.x + (p.x - b.x) * k, b.z + (p.z - b.z) * k, y) == null) return
    }
    this.rasto = [p]
  }

  passo(dt, m, oculto = false) {
    this.tempo += dt
    const { x, y, z } = m.pos
    const some = oculto || m.submerso
    const pulou = this.ultimo && hypot(x - this.ultimo.x, y - this.ultimo.y, z - this.ultimo.z) > 2.5
    this.ultimo = { x, y, z }
    if (some) { this.presenca = max(0, this.presenca - dt * 5); this.visivel = this.presenca > 0; this.base = null; return }
    if (!this.base || pulou || this.area !== m.galeria) {
      this.visivel = false
      if (!m.noChao && !m.nadando) { this.base = null; return }
      this.area = m.galeria; this.chegar(m)
    }
    this.visivel = true; this.presenca = min(1, this.presenca + dt * 3.2)
    const ax = this.pos.x, az = this.pos.z

    if (m.plataforma && m.noChao) { this.embarcar(dt, m) } else {
      if (this.bordo && !this.salto) { this.base = { ...this.pos, agua: false }; this.bordo = null }
      this.registar(m)
    }
    if (this.salto) { this.voar(dt); return }
    if (this.bordo) { this.descansar(dt, 0); return }

    this.encurtar(m)
    let falta = 0, u = this.base
    for (const p of this.rasto) { falta += hypot(p.x - u.x, p.z - u.z); u = p }
    if (falta > 16) { this.chegar(m); return }
    const anda = this.velocidade > .05 ? falta > FOLGA : falta > FOLGA + .3
    const alvo = anda ? min(max(m.velocidade, .5) + (falta - FOLGA) * 1.7, 8.5) : 0
    this.velocidade += (alvo - this.velocidade) * (1 - exp(-dt * (anda ? 7 : 12)))
    if (this.velocidade < .04) this.velocidade = 0

    let resta = this.velocidade * dt, dx = 0, dz = 0
    // Um salto pendente tem de ser feito mesmo com o menino já perto.
    while (this.rasto.length) {
      const p = this.rasto[0], d = hypot(p.x - this.base.x, p.z - this.base.z)
      if (p.salto) {
        this.rasto.shift(); this.saltar(p, p.apice); this.base = { ...p }
        return
      }
      if (d > 1e-4) { dx = (p.x - this.base.x) / d; dz = (p.z - this.base.z) / d }
      if (d > resta) {
        const k = d ? resta / d : 0
        this.base.x += (p.x - this.base.x) * k; this.base.z += (p.z - this.base.z) * k; this.base.y += (p.y - this.base.y) * k
        break
      }
      resta -= d
      if (this.rasto.length === 1) { this.base = { ...p }; break }
      this.base = { ...this.rasto.shift() }
    }
    this.desviar(dt, m, dx, dz)
    const vx = (this.pos.x - ax) / max(dt, 1e-4), vz = (this.pos.z - az) / max(dt, 1e-4), v = hypot(vx, vz)
    if (v > .22) this.angulo += giro(atan2(vx, vz) - this.angulo) * (1 - exp(-dt * 10))
    this.inclinar(dt, m)
    if (this.base.agua) { this.estado = 'nadar'; this.quieto = 0; this.ritmo = v; return }
    this.descansar(dt, v)
  }

  // Ir um pouco ao lado, para não tapar o menino nem ficar dentro dele.
  desviar(dt, m, dx, dz) {
    const b = this.base
    let ox = 0, oz = 0
    // Depois de tocar numa parede, seguir um instante atrás dele, sem voltar a abrir.
    this.aperto = max(0, this.aperto - dt)
    if ((dx || dz) && !this.aperto) for (const s of [this.sinal, -this.sinal]) {
      const lx = dz * LADO * s, lz = -dx * LADO * s
      if (b.agua || this.livre(m, b.x + lx, b.z + lz, b.y) != null) { ox = lx; oz = lz; this.sinal = s; break }
    }
    const k = 1 - exp(-dt * 3.5)
    if (this.velocidade || !(dx || dz)) { this.ox += (ox - this.ox) * k; this.oz += (oz - this.oz) * k }
    let x = b.x + this.ox, z = b.z + this.oz
    const px = x - m.pos.x, pz = z - m.pos.z, d = hypot(px, pz)
    if (d < PERTO) {
      const ux = d > .01 ? px / d : cos(m.angulo), uz = d > .01 ? pz / d : -sin(m.angulo)
      const e = min(PERTO - d, 3 * dt)
      if (b.agua || this.livre(m, x + ux * e, z + uz * e, b.y) != null) { this.ox += ux * e; this.oz += uz * e; x += ux * e; z += uz * e }
    }
    let h = b.agua ? b.y : this.livre(m, x, z, b.y)
    if (h == null) { this.aperto = .5; this.ox *= .8; this.oz *= .8; x = b.x + this.ox; z = b.z + this.oz; h = this.livre(m, x, z, b.y) ?? b.y }
    this.pos.x = x; this.pos.z = z
    this.pos.y += (h - this.pos.y) * (1 - exp(-dt * 18))
  }

  inclinar(dt, m) {
    let s = 0
    if (!this.base.agua) {
      const { x, y, z } = this.pos, a = sin(this.angulo) * .27, b = cos(this.angulo) * .27
      const f = this.livre(m, x + a, z + b, y), t = this.livre(m, x - a, z - b, y)
      if (f != null && t != null) s = atan2(f - t, .54)
    }
    this.subida += (s - this.subida) * (1 - exp(-dt * 9))
  }

  descansar(dt, v) {
    this.ritmo = v
    if (v > .15) { this.quieto = 0; this.estado = v > 2.2 ? 'correr' : 'andar' } else {
      this.quieto += dt
      this.estado = this.quieto > 2.6 ? 'sentar' : 'parado'
    }
  }

  voar(dt) {
    const s = this.salto
    s.t = min(1, s.t + dt / s.dura)
    const t = s.t, { de, para } = s
    // Parábola que passa pelos dois pontos e pelo topo pedido.
    const a = max(.05, s.topo - de.y), b = max(.05, s.topo - para.y), meio = Math.sqrt(a) / (Math.sqrt(a) + Math.sqrt(b))
    this.pos.x = de.x + (para.x - de.x) * t
    this.pos.z = de.z + (para.z - de.z) * t
    this.pos.y = s.topo - (t < meio ? a * (1 - t / meio) ** 2 : b * ((t - meio) / (1 - meio)) ** 2)
    this.estado = 'saltar'; this.fracaoSalto = t; this.quieto = 0
    this.subida = (t < meio ? .38 : -.32) * sin(PI * t)
    if (t === 1) { this.salto = null; this.velocidade = min(4, hypot(para.x - de.x, para.z - de.z) / s.dura); Object.assign(this.pos, { x: para.x, y: para.y, z: para.z }) }
  }

  // Numa plataforma que se move, fica preso ao mesmo sítio dela.
  embarcar(dt, m) {
    const p = m.plataforma, leva = centro(p, m.tempo) - centro(p, m.tempo - dt)
    if (this.bordo !== p) {
      this.bordo = p; this.rasto = []; this.noAr = false
      const b = max(.1, p.meio - .24)
      this.saltar({ x: centro(p, m.tempo) + (m.pos.x > centro(p, m.tempo) ? -b : b), y: m.pos.y, z: p.z + (m.pos.z > p.z ? -b : b) })
    }
    if (this.salto) this.salto.para.x += leva
    else { this.pos.x += leva; this.pos.y = m.pos.y }
    this.base = { ...this.pos, agua: false }
  }
}
