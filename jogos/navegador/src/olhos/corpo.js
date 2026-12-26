// Movimento dos bichos. Voador serve a abelha e o peixe; Trepador é o esquilo. rumo r olha para (sin r, cos r).
import { sin, cos, min, max, abs, hypot, atan2, exp, PI, limitar, giro } from './base.js'

class Corpo {
  constructor() { this.pos = { x: 0, y: 0, z: 0 }; this.v = { x: 0, y: 0, z: 0 }; this.rumo = this.olha = this.fase = this.curva = 0; this.noChao = false; this.preso = false }
  get angulo() { return this.rumo }
  get velocidade() { return hypot(this.v.x, this.v.y, this.v.z) }
  colocar({ x, y, z, rumo = 0 }) { Object.assign(this.pos, { x, y, z }); this.v.x = this.v.y = this.v.z = 0; this.rumo = rumo; this.olha = 0; this.preso = false }
  mirar(dt, e, giraMax = 2.1, baixo = -1.2, alto = 1.2) {
    this.curva += ((e.vira ?? 0) - this.curva) * (1 - exp(-dt * 9))
    this.rumo = giro(this.rumo - this.curva * giraMax * dt - (e.olhaX ?? 0)); this.olha = limitar(this.olha - (e.olhaY ?? 0), baixo, alto)
  }
  /** Empurra para fora de cilindros {x,z,r,y0,y1}. Devolve true se tocou. */
  desviar(lista, raio) {
    let tocou = false; const p = this.pos
    for (const c of lista) {
      if (p.y < (c.y0 ?? -1e3) - raio || p.y > (c.y1 ?? 1e3) + raio) continue
      const dx = p.x - c.x, dz = p.z - c.z, r = c.r + raio, d2 = dx * dx + dz * dz; if (d2 >= r * r) continue
      const d = Math.sqrt(d2) || 1e-4; p.x = c.x + dx / d * r; p.z = c.z + dz / d * r; tocou = true
      const n = (this.v.x * dx + this.v.z * dz) / d; if (n < 0) { this.v.x -= n * dx / d; this.v.z -= n * dz / d }
    }
    return tocou
  }
}

/**
 * Voa ou nada para onde olha. lugar = { colisores, chao(x,z), teto(x,z), dentro(pos) } ; dentro() pode puxar a posição para a área jogável.
 */
export class Voador extends Corpo {
  constructor(lugar, { max: m = 4.2, marcha = .4, trava = 3.2, raio = .16, sobe = 2.4, inclina = .8 } = {}) { super(); this.lugar = lugar; Object.assign(this, { maxima: m, marcha, trava, raio, sobeV: sobe, inclina }); this.empurrao = { x: 0, y: 0, z: 0 } }
  piso(x, z) { return this.lugar.chao(x, z) }
  bloqueado(x, z, y) { return this.lugar.colisores.some((c) => y > (c.y0 ?? -1e3) && y < (c.y1 ?? 1e3) && hypot(x - c.x, z - c.z) < c.r + this.raio * .8) }
  passo(dt, e) {
    this.mirar(dt, e); if (this.preso) { this.v.x = this.v.y = this.v.z = 0; return }
    const f = e.frente ?? 0, m = this.maxima * (f < 0 ? this.marcha : 1) * f, c = cos(this.olha * this.inclina), k = 1 - exp(-dt * this.trava)
    this.v.x += (sin(this.rumo) * c * m - this.v.x) * k; this.v.z += (cos(this.rumo) * c * m - this.v.z) * k; this.v.y += (sin(this.olha * this.inclina) * m + (e.sobe ?? 0) * this.sobeV - this.v.y) * k
    const p = this.pos, q = this.empurrao, some = exp(-dt * 2.6)
    for (const i of ['x', 'y', 'z']) { p[i] += (this.v[i] + q[i]) * dt; q[i] *= some }
    this.desviar(this.lugar.colisores, this.raio); this.lugar.dentro?.(p)
    const baixo = this.piso(p.x, p.z) + this.raio * 1.5, alto = this.lugar.teto(p.x, p.z) - this.raio
    if (p.y < baixo) { p.y = baixo; this.v.y = max(0, this.v.y) } else if (p.y > alto) { p.y = alto; this.v.y = min(0, this.v.y) }
    this.fase += this.velocidade * dt
  }
}

/**
 * Corre no chão e nos galhos, trepa troncos. mapa = { troncos: [{x,z,r,alto}], galhos: [{a:[x,y,z], b, r, tronco}], raio, centro, colisores }.
 * estado: 'chao' (chão ou galho), 'tronco' (agarrado) ou 'ar'.
 */
export class Trepador extends Corpo {
  constructor(mapa) { super(); this.mapa = mapa; this.estado = 'chao'; this.noChao = true; this.tronco = null; this.lado = 0; this.larga = 0; this.saltos = 0; this.galho = null }
  colocar(p) { super.colocar(p); this.estado = 'chao'; this.tronco = this.galho = null; this.noChao = true; this.larga = 0 }
  noGalho(g, x, z) { const dx = g.b[0] - g.a[0], dz = g.b[2] - g.a[2], t = limitar(((x - g.a[0]) * dx + (z - g.a[2]) * dz) / (dx * dx + dz * dz), 0, 1); return { t, d: hypot(x - g.a[0] - dx * t, z - g.a[2] - dz * t), y: g.a[1] + (g.b[1] - g.a[1]) * t + g.r } }
  /** Superfície mais alta que está debaixo dos pés, até um degrau acima. */
  piso(x, z, y = this.pos.y, degrau = .3) {
    let alto = 0; this.achado = null
    for (const g of this.mapa.galhos) { const q = this.noGalho(g, x, z); if (q.d < g.r + .16 && q.y <= y + degrau && q.y > alto) { alto = q.y; this.achado = g } }
    return alto
  }
  bloqueado(x, z, y) { return this.mapa.troncos.some((t) => y < t.alto && hypot(x - t.x, z - t.z) < t.r + .1) || this.mapa.colisores.some((c) => y < (c.y1 ?? 1e3) && hypot(x - c.x, z - c.z) < c.r + .1) }
  passo(dt, e) {
    this.larga = max(0, this.larga - dt); this.mirar(dt, e, 2.5); const f = e.frente ?? 0, p = this.pos
    if (this.preso) { this.v.x = this.v.z = 0; return }
    if (this.estado === 'tronco') return this.trepar(dt, e, f)
    const vel = f > 0 ? 5 * f : 2 * f, k = 1 - exp(-dt * (this.noChao ? 11 : 2.2))
    this.v.x += (sin(this.rumo) * vel - this.v.x) * k; this.v.z += (cos(this.rumo) * vel - this.v.z) * k
    if (e.salta && this.noChao) { this.v.y = 4.6; this.noChao = false; this.estado = 'ar'; this.saltos++; this.saltou = true }
    p.x += this.v.x * dt; p.z += this.v.z * dt
    // em cima de um galho, uma ajuda leve puxa para o meio
    if (this.noChao && this.galho && abs(f) > .1) { const g = this.galho, q = this.noGalho(g, p.x, p.z), dx = g.b[0] - g.a[0], dz = g.b[2] - g.a[2], l = hypot(dx, dz), ao = abs((this.v.x * dx + this.v.z * dz) / l) / (hypot(this.v.x, this.v.z) || 1); if (ao > .75 && q.t > .02 && q.t < .98) { const cx = g.a[0] + dx * q.t, cz = g.a[2] + dz * q.t, a = 1 - exp(-dt * 7); p.x += (cx - p.x) * a; p.z += (cz - p.z) * a } }
    if (!this.larga && f > .1) for (const t of this.mapa.troncos) {
      const dx = p.x - t.x, dz = p.z - t.z, d = hypot(dx, dz); if (d > t.r + .3 || p.y > t.alto - .5) continue
      if ((sin(this.rumo) * dx + cos(this.rumo) * dz) / d > -.55) continue
      this.estado = 'tronco'; this.tronco = t; this.lado = atan2(dx, dz); this.galho = null; this.noChao = true; this.v.x = this.v.y = this.v.z = 0; this.sobeV = 0; this.agarrou = true; return this.trepar(dt, e, f)
    }
    this.desviar(this.mapa.troncos.map((t) => ({ ...t, y1: t.alto })), .16); this.desviar(this.mapa.colisores, .16)
    const c = this.mapa.centro, d = hypot(p.x - c.x, p.z - c.z); if (d > this.mapa.raio) { p.x = c.x + (p.x - c.x) / d * this.mapa.raio; p.z = c.z + (p.z - c.z) / d * this.mapa.raio }
    const chao = this.piso(p.x, p.z, p.y, this.noChao ? .3 : .08)
    if (this.noChao && p.y - chao < .32) { p.y += (chao - p.y) * (1 - exp(-dt * 22)); this.v.y = 0; this.galho = this.achado; this.estado = 'chao' } else {
      this.noChao = false; this.estado = 'ar'; this.galho = null; this.v.y -= 11 * dt; p.y += this.v.y * dt
      const sob = this.piso(p.x, p.z, p.y, .1 - min(0, this.v.y) * dt); if (this.v.y <= 0 && p.y <= sob) { this.impacto = -this.v.y; p.y = sob; this.v.y = 0; this.noChao = true; this.estado = 'chao'; this.galho = this.achado; this.pousou = true }
    }
    this.fase += hypot(this.v.x, this.v.z) * dt
  }
  trepar(dt, e, f) {
    const t = this.tronco, p = this.pos, ao = giro(this.lado + PI)
    // a cabeça livre: a câmera olha para a casca, e A/D dá a volta ao tronco
    this.sobeV += (f * 3 - this.sobeV) * (1 - exp(-dt * 10)); p.y = p.y + this.sobeV * dt; this.lado = giro(this.lado + (e.vira ?? 0) * 1.5 * dt)
    this.rumo = giro(this.rumo + giro(ao - this.rumo) * (1 - exp(-dt * 10))); this.v.y = this.sobeV; this.v.x = this.v.z = 0
    const r = t.r + .2; p.x = t.x + sin(this.lado) * r; p.z = t.z + cos(this.lado) * r; this.fase += abs(this.sobeV) * dt
    if (e.salta) { this.estado = 'ar'; this.noChao = false; this.larga = .35; this.rumo = this.lado; this.v.x = sin(this.lado) * 3.4; this.v.z = cos(this.lado) * 3.4; this.v.y = 3.2; this.saltos++; this.saltou = true; return }
    if (p.y <= 0) { p.y = 0; if (f <= 0) { this.estado = 'chao'; this.larga = .4; this.rumo = this.lado; this.v.y = 0 } return }
    p.y = min(p.y, t.alto - .4)
    for (const g of this.mapa.galhos) {
      if (g.tronco !== t.id) continue
      const ang = atan2(g.b[0] - t.x, g.b[2] - t.z), topo = this.noGalho(g, p.x, p.z).y
      if (abs(giro(ang - this.lado)) > .85 || (f > 0 ? p.y < topo - .06 || p.y > topo + .4 : true)) continue
      const q = t.r + .34; p.x = t.x + sin(ang) * q; p.z = t.z + cos(ang) * q; p.y = this.noGalho(g, p.x, p.z).y; this.rumo = ang; this.estado = 'chao'; this.galho = g; this.larga = .5; this.v.y = 0; this.noChao = true; this.pousou = true; return
    }
  }
}
