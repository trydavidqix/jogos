// O mar: as mesmas ondas para a física (aqui) e para a imagem (GLSL), mais uma água que reage ao barco e à baleia.
const { sin, cos, exp, sqrt, PI, floor, min, max, hypot } = Math
const suave = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

/* direção, comprimento (m), altura (m), quanto a crista é afiada, quanto a linha da crista serpenteia */
const LISTA = [[.42, 58, 1.5, 1.5, 1.5], [-.18, 33, .95, 1.7, 1.2], [.85, 19, .46, 1.5, .9], [-.7, 11, .2, 1.2, .7]]
export const ONDAS = LISTA.map(([dir, L, A, S, w], i) => {
  const k = 2 * PI / L, kq = k * .33; let meia = 0; for (let j = 0; j < 64; j++) meia += exp(S * (sin(j / 64 * 2 * PI) - 1)) / 64
  return { dx: sin(dir), dz: cos(dir), k, A, S, w, kq, om: sqrt(9.8 * k) * .72, fi: i * 1.9, meia }
})
/** Perto do porto o mar é manso. */
export const abrigo = (x, z) => .3 + .7 * suave(34, 125, hypot(x, z + 40))

export function onda(x, z, t, forca = 1) {
  let h = 0
  for (const o of ONDAS) { const q = -x * o.dz + z * o.dx, f = o.k * (x * o.dx + z * o.dz) - o.om * t + o.w * sin(o.kq * q + o.fi); h += o.A * (exp(o.S * (sin(f) - 1)) - o.meia) }
  return h * forca * abrigo(x, z)
}
const n = (v) => v.toFixed(6)
/** ondas(p, g, crista): altura, declive e, por onda, a distância em metros à crista. */
export const GLSL = `
float abrigo(vec2 p){ return .3+.7*smoothstep(34.,125.,length(p+vec2(0.,40.))); }
float ondas(vec2 p, float t, float forca, out vec2 g, out vec4 crista){
  float h=0.; g=vec2(0.); float a=forca*abrigo(p);
${ONDAS.map((o, i) => `  { vec2 d=vec2(${n(o.dx)},${n(o.dz)}), e=vec2(-d.y,d.x); float s=${n(o.kq)}*dot(e,p)+${n(o.fi)}, f=${n(o.k)}*dot(d,p)-${n(o.om)}*t+${n(o.w)}*sin(s), v=${n(o.A)}*exp(${n(o.S)}*(sin(f)-1.));
    h+=v-${n(o.A * o.meia)}; g+=v*${n(o.S)}*cos(f)*(${n(o.k)}*d+${n(o.w * o.kq)}*cos(s)*e); crista[${i}]=(mod(f+${n(PI / 2)},${n(2 * PI)})-${n(PI)})/${n(o.k)}; }`).join('\n')}
  g*=a; return h*a; }`

/** Água que reage: uma grelha que anda com o barco, com altura, velocidade e espuma. */
export class Campo {
  constructor(N = 192, passo = .55) {
    this.N = N; this.dx = passo; this.h = new Float32Array(N * N); this.v = new Float32Array(N * N); this.f = new Float32Array(N * N)
    this.dados = new Float32Array(N * N * 2); this.ox = this.oz = 0; this.resto = 0; this.mole = new Float32Array(N)
    for (let i = 0; i < N; i++) this.mole[i] = suave(0, 14, min(i, N - 1 - i)) // as bordas absorvem
  }
  get lado() { return this.N * this.dx }
  /** Canto da grelha no mundo. */
  get canto() { return [(this.ox - this.N / 2) * this.dx, (this.oz - this.N / 2) * this.dx] }
  centrar(x, z) {
    const nx = floor(x / this.dx), nz = floor(z / this.dx), a = nx - this.ox, b = nz - this.oz; if (abs8(a) < 6 && abs8(b) < 6) return
    const { N } = this
    for (const c of ['h', 'v', 'f']) { const de = this[c], para = new Float32Array(N * N); for (let j = max(0, -b); j < min(N, N - b); j++) for (let i = max(0, -a); i < min(N, N - a); i++) para[j * N + i] = de[(j + b) * N + i + a]; this[c] = para }
    this.ox = nx; this.oz = nz
  }
  ler(x, z, c = this.h) {
    const [cx, cz] = this.canto, u = (x - cx) / this.dx - .5, w = (z - cz) / this.dx - .5, i = floor(u), j = floor(w), { N } = this
    if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) return 0
    const a = u - i, b = w - j, k = j * N + i; return (c[k] * (1 - a) + c[k + 1] * a) * (1 - b) + (c[k + N] * (1 - a) + c[k + N + 1] * a) * b
  }
  /** Percorre as células à volta de um ponto; peso 1 no centro e 0 na borda. */
  perto(x, z, r, faz) {
    const [cx, cz] = this.canto, { N, dx } = this, i0 = max(1, floor((x - r - cx) / dx)), i1 = min(N - 2, floor((x + r - cx) / dx)), j0 = max(1, floor((z - r - cz) / dx)), j1 = min(N - 2, floor((z + r - cz) / dx))
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = hypot(cx + (i + .5) * dx - x, cz + (j + .5) * dx - z) / r; if (d < 1) faz(j * N + i, (1 - d * d) ** 2) }
  }
  empurrar(x, z, r, forca, dt) { this.perto(x, z, r, (k, p) => { this.v[k] += forca * p * dt }) }
  /** Um corpo a chegar à superfície levanta a água até à sua altura. */
  corpo(x, z, r, alto, dt) { this.perto(x, z, r, (k, p) => { const q = alto * p; if (q > this.h[k]) { this.v[k] += (q - this.h[k]) * 70 * dt; this.v[k] *= 1 - 5 * dt } }) }
  espumar(x, z, r, quanto) { this.perto(x, z, r, (k, p) => { const q = quanto * p; if (q > this.f[k]) this.f[k] = q }) }
  passo(dt) {
    this.resto = min(.1, this.resto + dt); const P = 1 / 60
    while (this.resto >= P) { this.resto -= P; this.um(P) }
  }
  um(dt) {
    const { N, h, v, f, mole } = this, c = (5.2 / this.dx) ** 2 * dt, am = exp(-.42 * dt), seca = exp(-.2 * dt)
    for (let j = 1; j < N - 1; j++) for (let i = 1, k = j * N + 1; i < N - 1; i++, k++) { const l = h[k - 1] + h[k + 1] + h[k - N] + h[k + N] - 4 * h[k]; v[k] = (v[k] + l * c - h[k] * .5 * dt) * am }
    for (let j = 1; j < N - 1; j++) for (let i = 1, k = j * N + 1; i < N - 1; i++, k++) { const m = mole[i] * mole[j]; h[k] = max(-1.6, min(3.4, h[k] + v[k] * dt)) * (1 - (1 - m) * .2); f[k] *= seca * (1 - (1 - m) * .1) }
    this.novo = true
  }
  /** Altura e espuma lado a lado, para a textura. */
  empacotar() { const { h, f, dados } = this; for (let i = 0; i < h.length; i++) { dados[i * 2] = h[i]; dados[i * 2 + 1] = f[i] } return dados }
  limpar() { this.h.fill(0); this.v.fill(0); this.f.fill(0) }
}
const abs8 = Math.abs
