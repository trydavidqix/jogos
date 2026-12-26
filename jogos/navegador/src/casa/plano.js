// Medidas da ilhota e chão da casa, em metros. O chão vem de public/casa/chao.bin (ferramentas/casa/chao.mjs).
import { CASAS, MEIO, fundo } from './ilhas.js'
export const ESCALA = .11
const X0 = -144, Z0 = -156, C = 1.6, N = 208, CAMADAS = 4, { floor, min, max } = Math
export const INICIO = { x: 2.4, z: -13.2, rumo: 0 }
export const DEGRAU = .43, CORPO = 1.2, FUNDO = 9 // colunas de água onde ainda se tem pé
export const ESCADA = { x0: 14.6 * ESCALA, x1: 29.8 * ESCALA, z0: -95 * ESCALA, z1: -77.4 * ESCALA }
export const SALA = { x0: .9, x1: 4.75, z0: -2.95, z1: 1.75, y: 2.95 }
/** Lugares dos itens: areia, traseiras, debaixo do deck, varandas. O sorteio de regras.js escolhe o que está em cada um. */
export const LUGARES = [[7.48, .33, 17.07], [20.15, 1.04, -.35], [-4.49, 3.27, 4.05], [6.95, 1.26, -.35], [13.82, 1.35, -10.03], [16.28, .52, 10.21], [4.31, 2.94, 8.98], [-2.02, .77, -3.52], [-.97, .36, 7.39], [-5.02, .96, -13.55], [13.64, 1.21, 2.82], [7.3, .88, -7.39], [9.77, 1.18, 10.91], [12.58, 1.18, -3.7], [1.32, .8, 1.76], [-3.78, 3.38, 9.86], [18.04, 1.07, -5.81], [7.13, 1.32, 5.28], [.5, .9, -8.6], [4.84, 1.07, 12.67], [-3, 3.1, 7.4], [5.2, 3, -5.2]].map(([x, y, z]) => ({ x, y, z }))

/** Escada da frente: rampa pelo meio dos degraus. null fora dela. */
export function rampa(x, z) {
  if (x < ESCADA.x0 || x > ESCADA.x1 || z < ESCADA.z0 || z > ESCADA.z1) return null
  const q = z / ESCALA; return min(27, 14 + (q + 87.6) * .94 + max(0, q + 81) * 1.2) * ESCALA
}

/** O que o chão e as regras precisam de saber sobre cada casa. */
export function planoDe(id = 'porto') {
  const c = CASAS[id]; if (!c) return { id: 'porto', inicio: INICIO, lugares: LUGARES, rampa, sala: SALA }
  return { id, casa: c, inicio: c.inicio, lugares: null, rampa: () => null, sala: null }
}

export class Chao {
  constructor(buffer, plano = planoDe()) {
    this.plano = plano; this.casa = plano.casa ?? null
    if (buffer.byteLength !== N * N * 9) throw new Error('chao.bin estragado')
    this.pisos = new Uint8Array(buffer, 0, N * N * CAMADAS); this.azul = new Uint8Array(buffer, N * N * CAMADAS, N * N)
    const d = new DataView(buffer, N * N * 5); this.cheio = Uint32Array.from({ length: N * N }, (_, i) => d.getUint32(i * 4, true))
    this.taparFrestas(); this.medirAgua()
  }
  alturas(c) { const l = []; for (let k = 0; k < CAMADAS; k++) { const v = this.pisos[c * CAMADAS + k]; if (v) l.push((v - 1) / 4 * ESCALA) } return l }
  /** Entre duas tábuas à mesma altura há sempre chão, mesmo que a malha tenha uma fresta de um palmo. */
  taparFrestas() {
    const t = this.tapa = new Float32Array(N * N), todas = Array.from({ length: N * N }, (_, c) => this.alturas(c))
    for (let j = 3; j < N - 3; j++) for (let i = 3; i < N - 3; i++) {
      const c = j * N + i
      for (const v of [1, N, N + 1, N - 1]) for (const [a, b] of [[1, 1], [1, 2], [2, 1], [2, 2]]) for (const y of todas[c - v * a]) {
        if (y < 1.6 || y < t[c]) continue
        const z = todas[c + v * b].find((h) => Math.abs(h - y) < .3); if (z != null && !todas[c].some((h) => Math.abs(h - y) < .45)) t[c] = (y + z) / 2
      }
    }
  }
  rampa(x, z) { return this.plano.rampa(x, z) }
  /** Terra à volta das casas das ilhas, sem contar com a casa. null fora da ilha. */
  terra(x, z) { const c = this.casa; return !c || Math.hypot(x - MEIO.x, z - MEIO.z) > c.raio ? null : c.terreno(x, z) }
  coluna(x, z) { const i = floor((x / ESCALA - X0) / C), j = floor((z / ESCALA - Z0) / C); return i < 1 || j < 1 || i > N - 2 || j > N - 2 ? -1 : j * N + i }
  /** Distância à areia, em colunas, só para a água. Manchas pequenas (poças, tinta) não contam. */
  medirAgua() {
    const l = this.longe = new Uint8Array(N * N), fila = []
    for (let c = N; c < N * N - N; c++) if (!this.azul[c] && this.pisos[c * CAMADAS]) fila.push(c)
    for (let q = 0; q < fila.length; q++) { const c = fila[q], d = l[c] + 1; if (d > 40) continue; for (const v of [c + 1, c - 1, c + N, c - N]) if (this.azul[v] && !l[v]) { l[v] = d; fila.push(v) } }
  }
  /** Piso mais alto até `teto`, ou null. */
  piso(x, z, teto = Infinity) {
    const r = this.rampa(x, z); if (r != null && r <= teto) return r
    const c = this.coluna(x, z); if (c < 0) return null
    let h = null; if (this.casa) { h = this.terra(x, z); if (h == null) return null; if (h > teto) h = null }
    for (let k = 0; k < CAMADAS; k++) { const v = this.pisos[c * CAMADAS + k]; if (!v) break; const y = (v - 1) / 4 * ESCALA; if (y <= teto && (h == null || y > h)) h = y }
    const t = this.tapa[c]; if (t && t <= teto && (h == null || t > h)) h = t
    // junto às paredes a malha do soalho tem frestas: dentro da sala há sempre chão
    if (!this.casa && teto >= SALA.y - .4 && (h == null || h < SALA.y - .3) && x > SALA.x0 && x < SALA.x1 && z > SALA.z0 && z < SALA.z1) h = SALA.y
    return h
  }
  /** Colunas de água entre este ponto e a areia; 0 em terra ou num piso de madeira por cima da água. */
  agua(x, z, y = 0) { if (this.casa) { const h = this.terra(x, z); return h != null && y > h + .12 ? 0 : fundo(this.casa, h) } const c = this.coluna(x, z); return c < 0 || y > 1.6 ? 0 : this.longe[c] }
  ocupado(x, z, de, ate) {
    const c = this.coluna(x, z); if (c < 0) return true
    const a = max(0, floor(de / ESCALA / 2)), b = min(31, floor(ate / ESCALA / 2)); for (let i = a; i <= b; i++) if (this.cheio[c] >>> i & 1) return true
    return false
  }
  /** Para a câmera: paredes, tetos e pisos com uma folga. */
  solido(x, y, z) { const f = .12; return y < 7 && (this.ocupado(x, z, y - f, y + f) || this.ocupado(x + f, z, y, y) || this.ocupado(x - f, z, y, y) || this.ocupado(x, z + f, y, y) || this.ocupado(x, z - f, y, y)) && this.coluna(x, z) >= 0 }
}
