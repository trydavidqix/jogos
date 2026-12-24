import * as mapa from './plano.js'

const { min, max, floor, hypot, exp } = Math
const liso = t => t * t * (3 - 2 * t)

// Profundidades em metros. A frente leva um tempo para cruzar cada célula.
// Uma célula alimentada continua recebendo água da nascente, mesmo em bifurcações.
export class Canais {
  constructor(plano = mapa) {
    this.grade = plano.AREAL ?? plano
    const { n, cel, x0, z0, funda } = this.grade
    const fonte = plano.NASCENTE ?? mapa.NASCENTE, rochas = plano.ROCHAS ?? mapa.ROCHAS
    this.altura = plano.altura ?? mapa.altura
    const campo = () => new Float32Array(n * n)
    this.cava = campo(); this.agua = campo(); this.flor = campo()
    this.base = campo(); this.fluxoX = campo(); this.fluxoZ = campo()
    this.frente = campo(); this.metaFlor = campo(); this.pedra = new Uint8Array(n * n)
    this.abertos = []; this.brotos = []; this.chegaram = []
    this.versao = this.relevo = 0
    this.halo = []
    const r = Math.ceil(1.4 / cel)
    for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
      const d = hypot(a, b) * cel
      if (d < 1.4) this.halo.push([a, b, Math.fround(liso(min(1, (1.4 - d) / 1.1)))])
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = i + j * n, x = x0 + (i + .5) * cel, z = z0 + (j + .5) * cel
      this.base[k] = this.altura(x, z)
      if (rochas.some(p => hypot(x - p.x, z - p.z) <= p.r)) { this.pedra[k] = 1; continue }
      const d = hypot(x - fonte.x, z - fonte.z)
      if (d >= fonte.r) continue
      this.cava[k] = funda * liso(min(1, (fonte.r - d) / .64))
      if (this.cava[k] >= .1) {
        this.abertos.push(k)
        this.frente[k] = 1
        this.agua[k] = this.cava[k] * .76
        this.florescer(k)
      }
    }
  }

  dentro(x, z) {
    const { x0, z0, n, cel } = this.grade
    return x >= x0 && z >= z0 && x < x0 + n * cel && z < z0 + n * cel
  }

  amostra(campo, x, z) {
    const { n, x0, z0, cel } = this.grade
    const u = min(n - 1, max(0, (x - x0) / cel - .5)), v = min(n - 1, max(0, (z - z0) / cel - .5))
    const i = floor(u), j = floor(v), a = i + n * j, b = min(i + 1, n - 1) + n * j
    const d = j + 1 < n ? n : 0, f = u - i, g = v - j
    // A meia célula de acabamento volta à altura do terreno externo.
    const borda = max(0, min(1, 2*(x-x0)/cel, 2*(z-z0)/cel, 2*(n-(x-x0)/cel), 2*(n-(z-z0)/cel)))
    return borda * ((campo[a] * (1 - f) + campo[b] * f) * (1 - g) + (campo[a+d] * (1 - f) + campo[b+d] * f) * g)
  }

  fundo(x, z) { return this.altura(x, z) - (this.dentro(x, z) ? this.amostra(this.cava, x, z) : 0) }
  nivel(x, z) {
    if (!this.dentro(x, z)) return null
    const h = this.amostra(this.agua, x, z)
    return h > .005 ? this.fundo(x, z) + h : null
  }

  cavar(x, z, raio = 1, forca = 1) {
    if (!(raio > 0 && forca > 0)) return false
    const { n, x0, z0, cel, funda } = this.grade
    const u = (x - x0) / cel - .5, v = (z - z0) / cel - .5, r = raio / cel * 1.32
    let mudou = false
    for (let j = max(0, floor(v - r)); j <= min(n - 1, v + r); j++) {
      for (let i = max(0, floor(u - r)); i <= min(n - 1, u + r); i++) {
        const k = i + j * n, d = hypot(u - i, v - j) * cel / raio
        if (d >= 1.32 || this.pedra[k]) continue
        const h = this.cava[k]
        if (d < 1) this.cava[k] = min(funda, max(0, h) + forca * liso(min(1, (1 - d) / .74)))
        else if (h <= 0) this.cava[k] = max(-.065, h - forca * .16 * (1 - Math.abs(d - 1.16) / .16))
        if (h < .1 && this.cava[k] >= .1) this.abertos.push(k)
        if (h !== this.cava[k]) mudou = true
      }
    }
    if (mudou) { this.versao++; this.relevo++ }
    return mudou
  }

  florescer(k) {
    const { n } = this.grade, i = k % n
    for (const [a, b, f] of this.halo) {
      const l = k + a + b * n
      if (i + a < 0 || i + a >= n || l < 0 || l >= n*n || this.pedra[l] || this.metaFlor[l] >= f) continue
      if (this.flor[l] === this.metaFlor[l]) this.brotos.push(l)
      this.metaFlor[l] = f
    }
  }

  // O desnível acelera a descida. A pressão da fonte vence pequenas subidas.
  alimentar(k, l, dx, dz, fator) {
    if (this.frente[l] !== 1) return
    const queda = this.base[l] - this.cava[l] - this.base[k] + this.cava[k]
    const v = fator * min(2.45, max(1.05, 2 + queda * 3))
    if (v <= this.melhor) return
    this.melhor = v
    this.fluxoX[k] = dx * v
    this.fluxoZ[k] = dz * v
  }

  avancar(dt) {
    const { n, cel } = this.grade, { frente, agua, cava, chegaram } = this
    const resposta = 1 - exp(-dt * 6)
    let mudou = false
    for (let a = 0; a < this.abertos.length; a++) {
      const k = this.abertos[a]
      if (frente[k] < 1) {
        this.melhor = 0
        const x = k % n
        if (x) this.alimentar(k, k-1, 1, 0, 1)
        if (x < n-1) this.alimentar(k, k+1, -1, 0, 1)
        if (k >= n) this.alimentar(k, k-n, 0, 1, 1)
        if (k < n*n-n) this.alimentar(k, k+n, 0, -1, 1)
        // Sem cortar esquinas de rocha ou saltar sobre areia intacta.
        for (let d = -1; d <= 1; d += 2) {
          if (x+d < 0 || x+d >= n || cava[k+d] < .1) continue
          if (cava[k-n] >= .1) this.alimentar(k, k-n+d, -d, 1, Math.SQRT1_2)
          if (cava[k+n] >= .1) this.alimentar(k, k+n+d, -d, -1, Math.SQRT1_2)
        }
        if (!this.melhor) continue
        const f = frente[k] + dt * this.melhor / cel
        if (f >= .99999) chegaram.push(k)
        else frente[k] = f
      }
      const h = cava[k] * .76 * liso(frente[k])
      if (h - agua[k] > .0001) { agua[k] += (h - agua[k]) * resposta; mudou = true }
    }
    // Publicar só depois da varredura para não favorecer um sentido.
    for (const k of chegaram) { frente[k] = 1; this.florescer(k) }
    if (mudou || chegaram.length || this.brotos.length) this.versao++
    chegaram.length = 0
    for (let i = this.brotos.length - 1; i >= 0; i--) {
      const k = this.brotos[i]
      this.flor[k] = min(this.metaFlor[k], this.flor[k] + dt * .85)
      if (this.flor[k] >= this.metaFlor[k]) { this.brotos[i] = this.brotos.at(-1); this.brotos.pop() }
    }
  }

  /** Só o relevo cavado, em texto curto. A água volta a correr sozinha desde a nascente. */
  guardar() {
    return Array.from(this.cava, h => h === 0 ? '.' : Math.round((h + .065) / (this.grade.funda + .065) * 35).toString(36))
      .join('').replace(/\.{3,}/g, s => '(' + s.length + ')')
  }

  repor(texto) {
    if (typeof texto !== 'string' || texto.length > this.cava.length) return false
    const { funda } = this.grade, total = this.cava.length
    let k = 0
    const novo = new Float32Array(total)
    for (const [parte, vazio] of texto.matchAll(/\((\d{1,5})\)|[0-9a-z.]|[^]/g)) {
      if (vazio) k += +vazio
      else if (!/^[0-9a-z.]$/.test(parte) || k >= total) return false
      else { if (parte !== '.') novo[k] = parseInt(parte, 36) / 35 * (funda + .065) - .065; k++ }
    }
    if (k !== total) return false
    for (k = 0; k < total; k++) {
      if (this.pedra[k] || !novo[k] || this.cava[k] >= .1 && novo[k] < this.cava[k]) continue
      if (this.cava[k] < .1 && novo[k] >= .1) this.abertos.push(k)
      this.cava[k] = novo[k]
    }
    this.versao++; this.relevo++
    return true
  }

  passo(dt) {
    const passos = Math.ceil(dt * 30)
    for (let i = 0; i < passos; i++) this.avancar(dt / passos)
  }
}
