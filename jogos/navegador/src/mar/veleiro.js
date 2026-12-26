// Física do barquinho à vela. Flutua em cinco pontos do casco, surfa as descidas, salta das cristas e deita com o vento.
const { sin, cos, min, max, exp, hypot, atan2, atan, abs, sign } = Math
export const PASSO = 1 / 120, PROA = 1.55, BORDO = .68, G = 9.8
export const VENTO = { angulo: .3, forca: 1 }
const lim = (v, a, b) => min(b, max(a, v))

export class Veleiro {
  /** altura(x, z) já com a água que reage; terra(x, z): metros até à costa mais próxima; ilhas: círculos sólidos. */
  constructor({ altura, ilhas = [], raio = 400 }) { this.altura = altura; this.ilhas = ilhas; this.raio = raio; this.pos = { x: 0, y: 0, z: 0 }; this.colocar({ x: 0, z: 0, rumo: 0 }) }
  colocar({ x, z, rumo = 0 }) {
    const h = this.altura(x, z); Object.assign(this.pos, { x, z, y: h }); this.angulo = rumo
    this.vx = this.vz = this.vy = this.inclina = this.rola = this.vi = this.vr = this.giro = this.vela = this.leme = this.resto = this.impacto = this.bateu = this.tempoAr = 0; this.agua = h; this.antes = null; this.noAr = false; this.puxao = null
  }
  get velocidade() { return hypot(this.vx, this.vz) }
  get frente() { return this.vx * sin(this.angulo) + this.vz * cos(this.angulo) }
  get noChao() { return true }
  piso(x, z) { return this.altura(x, z) }
  bloqueado(x, z) { return hypot(x, z) > this.raio || this.ilhas.some((i) => hypot(x - i.x, z - i.z) < i.r + 1.2) }
  passo(dt, e = {}) { this.impacto = 0; this.bateu = 0; this.resto = min(.1, this.resto + dt); while (this.resto >= PASSO) { this.resto -= PASSO; this.um(PASSO, e) } }
  um(dt, e) {
    const p = this.pos, a = this.angulo, fx = sin(a), fz = cos(a), dx = -cos(a), dz = sin(a) // d: estibordo
    const hp = this.altura(p.x + fx * PROA, p.z + fz * PROA), ht = this.altura(p.x - fx * PROA, p.z - fz * PROA), hd = this.altura(p.x + dx * BORDO, p.z + dz * BORDO), he = this.altura(p.x - dx * BORDO, p.z - dz * BORDO), hc = this.altura(p.x, p.z)
    const h = hp * .2 + ht * .2 + hd * .15 + he * .15 + hc * .3, va = this.antes === null ? 0 : lim((h - this.antes) / dt, -6, 6); this.antes = h; this.agua = h
    // empuxo: quanto mais fundo, mais a água empurra; fora dela só há peso
    const fundo = h - p.y, molhado = lim(.5 + fundo * 2.2, 0, 1.6)
    this.vy += (-G + molhado * 2 * G - (this.vy - va) * 5.4 * min(1, molhado)) * dt; p.y += this.vy * dt
    const ar = fundo < -.24; if (ar) this.tempoAr += dt; else { if (this.noAr && this.tempoAr > .12) this.impacto = max(this.impacto, min(1, (va - this.vy) * .22 + this.tempoAr * .5)); this.tempoAr = 0 } this.noAr = ar
    if (p.y < h - .5) { p.y = h - .5; this.vy = max(this.vy, va) }

    // vela e leme
    const quer = lim(e.z ?? 0, -1, 1), dir = lim(e.x ?? 0, -1, 1), vento = .82 + .26 * cos(VENTO.angulo - a)
    this.vela += ((quer > 0 ? (e.correr ? 1 : .68) : .06) - this.vela) * (1 - exp(-dt * 2.2)); this.leme += (dir - this.leme) * (1 - exp(-dt * 5))
    let vf = this.vx * fx + this.vz * fz, vl = this.vx * dx + this.vz * dz; const agarra = ar ? .08 : 1
    vf += (this.vela * vento * 6.4 * (quer > 0 ? 1 : .15) - (quer < 0 ? 3.4 : 0)) * dt
    // a onda leva o barco: descer acelera, subir custa
    vf += lim((ht - hp) / (2 * PROA), -.5, .6) * G * .62 * agarra * dt; vl += lim((he - hd) / (2 * BORDO), -.5, .5) * G * .1 * agarra * dt
    vf -= vf * (.26 + abs(vf) * .052) * agarra * dt; vl *= exp(-dt * 3.2 * agarra); if (vf < -2) vf = -2
    if (this.puxao) { vf += (this.puxao.x * fx + this.puxao.z * fz) * dt; vl += (this.puxao.x * dx + this.puxao.z * dz) * dt * .5 }
    this.giro += (-this.leme * (.3 + .82 * min(1, abs(vf) / 4.5)) * (vf < -.3 ? -1 : 1) - this.giro) * (1 - exp(-dt * 3.4)) * agarra
    // um peixe forte roda a proa para o lado dele
    if (this.puxao) { const q = atan2(this.puxao.x, this.puxao.z), d = atan2(sin(q - a), cos(q - a)); this.giro += d * .35 * dt * hypot(this.puxao.x, this.puxao.z) }
    this.angulo = atan2(sin(a + this.giro * dt), cos(a + this.giro * dt))
    this.vx = fx * vf + dx * vl; this.vz = fz * vf + dz * vl; p.x += this.vx * dt; p.z += this.vz * dt

    // o casco segue o plano da água com inércia; rola: + deita para bombordo
    const pi = ar ? lim(atan2(this.vy, max(2, vf)) * .6, -.5, .4) : atan((hp - ht) / (2 * PROA)) + lim(vf * .008, 0, .07), pr = atan((hd - he) / (2 * BORDO)) * .62 + this.giro * vf * .05 - this.vela * .07 * sin(VENTO.angulo - a + .9)
    this.vi += ((pi - this.inclina) * (ar ? 7 : 34) - this.vi * (ar ? 2 : 6.4)) * dt; this.inclina = lim(this.inclina + this.vi * dt, -.75, .75)
    this.vr += ((pr - this.rola) * (ar ? 4 : 26) - this.vr * (ar ? 1.6 : 4.2)) * dt; this.rola = lim(this.rola + this.vr * dt, -.62, .62)

    // costa: escorrega e afasta-se devagar
    for (const i of this.ilhas) { const x = p.x - i.x, z = p.z - i.z, d = hypot(x, z), r = i.r + 1.4; if (d < r && d > 0) { const nx = x / d, nz = z / d, v = this.vx * nx + this.vz * nz; p.x = i.x + nx * r; p.z = i.z + nz * r; if (v < 0) { this.bateu = max(this.bateu, -v); this.vx -= nx * v * 1.35; this.vz -= nz * v * 1.35 } } }
    // no fim do mapa a corrente traz de volta
    const d = hypot(p.x, p.z); if (d > this.raio) { const k = min(1, (d - this.raio) / 14); this.vx -= p.x / d * 14 * k * dt; this.vz -= p.z / d * 14 * k * dt; if (d > this.raio + 16) { p.x *= (this.raio + 16) / d; p.z *= (this.raio + 16) / d } }
  }
}
