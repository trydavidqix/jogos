// A baleia: nada ao lado do barco, sopra, arqueia e mergulha de cauda no ar. O corpo segue o mesmo caminho, como um comboio.
const { sin, cos, min, max, hypot, atan2, atan } = Math
const suave = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export const DURA = 13.5, COMPRIDA = 17
/** Altura do meio do corpo ao longo da passagem. */
const alto = (t) => -9 + 7.9 * suave(.4, 3.6, t) - .5 * suave(4, 5.4, t) + 2.3 * suave(5.4, 7.3, t) - 13.2 * suave(7.6, 11.4, t)

export class Baleia {
  constructor(semente = Math.random) { this.sorte = semente; this.espera = 9; this.t = -1; this.pos = { x: 0, y: -20, z: 0 }; this.angulo = 0; this.inclina = 0; this.vel = 8; this.lado = 1; this.soprou = this.caiu = false }
  get ativa() { return this.t >= 0 }
  chamar() { if (!this.ativa) this.espera = 0 }
  altura(off = 0) { return alto(this.t + off / this.vel) }
  /** b: barco; livre(x, z): metros até à terra. Devolve eventos. */
  passo(dt, b, livre) {
    const ev = []
    if (!this.ativa) {
      if ((this.espera -= dt) > 0) return ev
      // só vem se tiver mar à frente
      for (const l of this.sorte() < .5 ? [1, -1] : [-1, 1]) {
        const a = b.angulo, v = max(6, b.velocidade * 1.04 + 1.9), x = b.pos.x + cos(a) * 11.5 * l + sin(a) * 2, z = b.pos.z - sin(a) * 11.5 * l + cos(a) * 2
        let ok = true; for (let i = 0; i <= 12; i++) if (livre(x + sin(a) * v * i, z + cos(a) * v * i) < 13) ok = false
        if (ok) { Object.assign(this.pos, { x, z }); this.angulo = a; this.vel = v; this.lado = l; this.t = 0; this.soprou = this.caiu = false; ev.push({ tipo: 'baleia' }); return ev }
      }
      this.espera = 4; return ev
    }
    this.t += dt; const p = this.pos
    // acompanha o barco sem nunca se encostar
    if (this.t < 6.5) { const dx = p.x - b.pos.x, dz = p.z - b.pos.z, d = hypot(dx, dz), a = b.angulo, q = atan2(sin(a - this.angulo), cos(a - this.angulo)); this.angulo += max(-.22, min(.22, q * .5)) * dt; if (d < 11) { p.x += dx / d * (11 - d) * dt * 1.6; p.z += dz / d * (11 - d) * dt * 1.6 } }
    p.x += sin(this.angulo) * this.vel * dt; p.z += cos(this.angulo) * this.vel * dt; p.y = this.altura(); this.inclina = atan((this.altura(3) - this.altura(-3)) / 6)
    if (!this.soprou && this.t > 3.5) { this.soprou = true; ev.push({ tipo: 'sopro' }) }
    if (!this.caiu && this.t > 9.6) { this.caiu = true; ev.push({ tipo: 'cauda', x: p.x - sin(this.angulo) * 7, z: p.z - cos(this.angulo) * 7 }) }
    if (this.t > DURA) { this.t = -1; this.espera = 38 + this.sorte() * 26; ev.push({ tipo: 'mergulhou', x: p.x, z: p.z }) }
    return ev
  }
  /** Empurra a água com o corpo inteiro, da cabeça à cauda. */
  mexer(campo, dt) {
    if (!this.ativa) return; const s = sin(this.angulo), c = cos(this.angulo)
    // o vulto inteiro levanta um ombro de água largo, que chega ao barco
    const vem = suave(-6, -1.4, this.pos.y); if (vem) for (const o of [-5, 4]) campo.corpo(this.pos.x + s * o, this.pos.z + c * o, 17, 1.5 * vem, dt)
    for (let o = -7.5; o <= 7.5; o += 1.5) {
      const y = this.altura(o), g = 1 - (o / 9.5) ** 2, r = 1.2 + 1.7 * g, topo = y + r * .8, x = this.pos.x + s * o, z = this.pos.z + c * o
      if (topo > -2.6) campo.corpo(x, z, r * 2.3, min(1, (topo + 2.6) * .5) * g, dt)
      if (topo > -.7) { campo.espumar(x + c * r * 1.15, z - s * r * 1.15, 1.5, .9); campo.espumar(x - c * r * 1.15, z + s * r * 1.15, 1.5, .9) }
      if (topo < -.7 && topo > -3.5) campo.espumar(x, z, r * 1.5, .5)
    }
  }
}
