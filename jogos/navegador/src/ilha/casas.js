// Casas de A Minha Ilha: paredes, telhados, portas, janelas, palafitas e passagens, feitas conforme as vizinhas. Cada bloco de 5 x 5 células é uma malha.
import * as T from 'three'
import { N, CELULA, TERRA, centro } from './relevo.js'
import { ANDAR, LADOS, viz, vizinha, papeis, porta } from './planta.js'
const { sin, cos, PI, max, min, floor, hypot } = Math, F = 1.05, B = 1.2, R = .17, EIRA = 1.38, BLOCO = 5, NB = N / BLOCO
const LISO = 0, REBOCO = 1, TELHA = 2, MADEIRA = 3, PEDRA = 4, VIDRO = 5, FOLHA = 6
const az = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v) }
const c3 = (h) => new T.Color(h)
/** Parede, telhado e madeira de cada cor. */
export const PALETA = [['#efe0bf', '#b9552f', '#4f7f86'], ['#e08a72', '#40646e', '#f0dfba'], ['#ecc062', '#9c4a34', '#3f6f63'], ['#9cc7a4', '#c4603c', '#7a4a34'], ['#7fb0cf', '#d08a3e', '#f2e6cb'], ['#b79ac6', '#59456f', '#e8c470']]
const COR = PALETA.map((l) => l.map(c3)), PED = c3('#a39a8b'), MAD = c3('#7d573a'), MADC = c3('#a87f55'), VID = c3('#27485a'), VERDE = [c3('#4f7a35'), c3('#6d963f'), c3('#3f6b3a')], FLOR = ['#e8607a', '#f2c64e', '#f4efe2', '#d765b0', '#ef8248'].map(c3), CAL = c3('#f4ead4'), ESCURO = c3('#3a2618')

/** Nada fica a direito numa casa feita à mão: cada canto da grelha sai um pouco do sítio e o resto acompanha, para as janelas não fugirem da parede. */
const FORA = 24, L1 = 64, A1 = 16, CANTOS = new Float64Array(L1 * L1 * A1 * 3)
for (let i = 0, n = 0; i < L1; i++) for (let k = 0; k < L1; k++) for (let j = 0; j < A1; j++) for (let e = 0; e < 3; e++) CANTOS[n++] = (az(i * 7.3 + j * 31.7 + k * 113.1 + e * 5.9) - .5) * (e === 1 ? (j ? .10 : 0) : j ? .13 : .06)
const TORTO = [0, 0, 0]
function torto(x, y, z) {
  const a = x / CELULA + FORA, b = min(A1 - 2, max(0, (y - TERRA) / ANDAR)), c = z / CELULA + FORA, i = floor(a), j = floor(b), k = floor(c), u = a - i, v = b - j, w = c - k
  let rx = 0, ry = 0, rz = 0
  for (let q = 0; q < 8; q++) { const A = q & 1, D = q >> 1 & 1, E = q >> 2, g = (A ? u : 1 - u) * (D ? v : 1 - v) * (E ? w : 1 - w); if (g) { const n = (((i + A) * L1 + k + E) * A1 + j + D) * 3; rx += g * CANTOS[n]; ry += g * CANTOS[n + 1]; rz += g * CANTOS[n + 2] } }
  TORTO[0] = rx; TORTO[1] = ry; TORTO[2] = rz; return TORTO
}

class Malha {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.k = []; this.i = [] }
  em(c, base) { this.cel = c; const { x, z } = centro(c); this.x = x; this.z = z; this.y = base; this.r = 0; return this }
  /** Ponto na frente do lado r: u para a direita, y para cima, d para fora. */
  ponto(u, y, d) { const a = this.r * PI / 2, s = sin(a), k = cos(a); return [this.x + s * d + k * u, this.y + y, this.z + k * d - s * u] }
  dir(u, y, d) { const a = this.r * PI / 2, s = sin(a), k = cos(a); return [s * d + k * u, y, k * d - s * u] }
  v(p, n, cor, k, uv = [0, 0], tom = 1) {
    const x = p[0], y = p[1], z = p[2], o = torto(x, y, z); this.p.push(x + o[0], y + o[1], z + o[2]); this.n.push(n[0], n[1], n[2]); this.c.push(cor.r * tom, cor.g * tom, cor.b * tom); this.u.push(k === VIDRO ? this.luz : uv[0], uv[1]); this.k.push(k, this.cel); return this.p.length / 3 - 1
  }
  /** Quatro pontos já no mundo, contra os ponteiros do relógio vistos de fora. */
  q(a, b, c, d, cor, k, uv, tons = [1, 1, 1, 1], ns) {
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], g = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], w = hypot(...f) > 1e-4 ? f : g
    let n = [e[1] * w[2] - e[2] * w[1], e[2] * w[0] - e[0] * w[2], e[0] * w[1] - e[1] * w[0]]; const l = hypot(...n) || 1; n = n.map((v) => v / l)
    const o = [a, b, c, d].map((p, i) => this.v(p, ns?.[i] ?? n, cor, k, uv?.[i], tons[i])); this.i.push(o[0], o[1], o[2], o[0], o[2], o[3])
  }
  /** Sorte de cada janela: todo o vidro acende ou fica apagado por inteiro. */
  sorte(u, y) { this.luz = az(u * 3.1 + y * 7.7 + this.x * 1.7 + this.z * 2.9 + this.r * 5.3) }
  f(u0, u1, y0, y1, d, cor, k, tons) { if (k === VIDRO) this.sorte(u0, y0); this.q(this.ponto(u0, y0, d), this.ponto(u1, y0, d), this.ponto(u1, y1, d), this.ponto(u0, y1, d), cor, k, null, tons) }
  caixa(u0, u1, y0, y1, d0, d1, cor, k = MADEIRA, fundo = false) {
    const P = (u, y, d) => this.ponto(u, y, d), t = [.78, .78, 1, 1]
    this.f(u0, u1, y0, y1, d1, cor, k, t); this.q(P(u1, y0, d1), P(u1, y0, d0), P(u1, y1, d0), P(u1, y1, d1), cor, k, null, t); this.q(P(u0, y0, d0), P(u0, y0, d1), P(u0, y1, d1), P(u0, y1, d0), cor, k, null, t)
    this.q(P(u0, y1, d1), P(u1, y1, d1), P(u1, y1, d0), P(u0, y1, d0), cor, k); this.q(P(u0, y0, d0), P(u1, y0, d0), P(u1, y0, d1), P(u0, y0, d1), cor, k, null, [.5, .5, .5, .5]); if (fundo) this.q(P(u1, y0, d0), P(u0, y0, d0), P(u0, y1, d0), P(u1, y1, d0), cor, k)
  }
  bola(u, y, d, r, cor, k = FOLHA, alto = 1) {
    const L = 6, A = 3, p = this.ponto(u, y, d), b = this.p.length / 3
    for (let j = 0; j <= A; j++) for (let i = 0; i < L; i++) { const e = -PI / 2 + PI * j / A, a = 2 * PI * (i + j * .5) / L, n = [cos(e) * cos(a), sin(e), cos(e) * sin(a)], m = r * (.9 + .2 * az(i * 7 + j * 3 + p[0] * 5)); this.v([p[0] + n[0] * m, p[1] + n[1] * m * alto, p[2] + n[2] * m], n, cor, k, [0, 0], .62 + .5 * j / A) }
    for (let j = 0; j < A; j++) for (let i = 0; i < L; i++) { const a = b + j * L + i, c = b + j * L + (i + 1) % L; this.i.push(a, a + L, c, c, a + L, c + L) }
  }
  estaca(u, d, y0, y1, r, cor = MAD) {
    const L = 7; for (let i = 0; i < L; i++) { const a = i / L * 2 * PI, b = (i + 1) / L * 2 * PI, P = (g, y) => this.ponto(u + sin(g) * r, y, d + cos(g) * r); this.q(P(a, y0), P(b, y0), P(b, y1), P(a, y1), cor, MADEIRA, null, [.55, .55, 1, 1], [a, b, b, a].map((g) => this.dir(sin(g), 0, cos(g)))) }
    const m = this.v(this.ponto(u, y1, d), [0, 1, 0], cor, MADEIRA); for (let i = 0; i < L; i++) { const P = (g) => this.v(this.ponto(u + sin(g) * r, y1, d + cos(g) * r), [0, 1, 0], cor, MADEIRA); this.i.push(m, P(i / L * 2 * PI), P((i + 1) / L * 2 * PI)) }
  }
  /** Vão com topo em arco: pano cheio, à frente da parede. */
  arco(u, y0, w, h, d, cor, k, S = 8) {
    if (k === VIDRO) this.sorte(u, y0)
    const m = this.v(this.ponto(u, y0 + h * .5, d), this.dir(0, 0, 1), cor, k), l = [[u - w, y0], [u + w, y0]]; for (let i = 0; i <= S; i++) { const a = PI * i / S; l.push([u + cos(a) * w, y0 + h - w * .8 + sin(a) * w * .8]) }
    const o = l.map(([a, y]) => this.v(this.ponto(a, y, d), this.dir(0, 0, 1), cor, k)); for (let i = 0; i < o.length; i++) this.i.push(m, o[i], o[(i + 1) % o.length])
  }
  /** Moldura à volta do mesmo vão. */
  moldura(u, y0, w, h, d0, d1, e, cor, k, S = 8) {
    const l = [[-1, y0, 0]]; for (let i = S; i >= 0; i--) { const a = PI * i / S; l.push([cos(a), y0 + h - w * .8, sin(a)]) } l.push([1, y0, 0])
    const P = ([a, y, s], r, d) => this.ponto(u + a * r, y + s * r * .8, d)
    for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1]; this.q(P(a, w, d1), P(b, w, d1), P(b, w + e, d1), P(a, w + e, d1), cor, k); this.q(P(a, w + e, d1), P(b, w + e, d1), P(b, w + e, d0), P(a, w + e, d0), cor, k, null, [.85, .85, .7, .7]); this.q(P(b, w, d1), P(a, w, d1), P(a, w, d0), P(b, w, d0), cor, k, null, [.6, .6, .4, .4]) }
  }
  geo() {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('tipo', new T.Float32BufferAttribute(this.k, 2)); g.setIndex(this.i); g.computeBoundingSphere(); return g
  }
}

function janela(M, s, y, cor, u = 0, peq = 1) {
  const w = .27 * peq, h = .82 * peq, base = y + .78 + (1 - peq) * .3, folha = az(s + 5), arc = az(s + 1) < .45
  const mold = az(s + 9) < .5 ? CAL : COR[cor][2]
  if (arc) { M.arco(u, base, w, h + .06, F + .042, VID, VIDRO); M.moldura(u, base, w, h + .06, F, F + .07, .075, mold, LISO) } else {
    M.f(u - w, u + w, base, base + h, F + .042, VID, VIDRO); for (const k of [-1, 1]) M.caixa(u + k * (w + .035) - .035, u + k * (w + .035) + .035, base - .02, base + h + .02, F, F + .07, mold, LISO); M.caixa(u - w - .11, u + w + .11, base + h, base + h + .09, F, F + .1, mold, LISO)
  }
  M.caixa(u - .014, u + .014, base, base + h * .98, F, F + .062, mold, LISO); M.caixa(u - w, u + w, base + h * .52, base + h * .56, F, F + .06, mold, LISO); M.caixa(u - w - .13, u + w + .13, base - .08, base, F, F + .15, mold, LISO)
  if (folha < .62 && peq === 1) for (const k of [-1, 1]) { // portadas de ripas, encostadas à parede
    const a = u + k * (w + .1), b = u + k * (w + .36), e = min(a, b), g = max(a, b); M.caixa(e, g, base - .01, base + h * (arc ? .9 : 1), F, F + .045, COR[cor][2], MADEIRA); M.caixa(e + .03, g - .03, base + h * .2, base + h * .26, F + .04, F + .062, COR[cor][2], LISO); M.caixa(e + .03, g - .03, base + h * .68, base + h * .74, F + .04, F + .062, COR[cor][2], LISO)
  }
  if (az(s + 3) < .45) { M.caixa(u - w - .06, u + w + .06, base - .24, base - .07, F + .02, F + .23, MADC); for (let i = 0; i < 5; i++) M.bola(u - w + i * w * .5, base - .03 + .03 * az(s + i), F + .13, .085, VERDE[i % 3]); for (let i = 0; i < 6; i++) M.bola(u - w + i * w * .4, base + .05 + .05 * az(s + i * 3), F + .13 + .06 * az(s + i * 5), .042, FLOR[floor(az(s + 7) * 5)]) }
}
function entrada(M, s, cor, mar) {
  const w = .31, h = 1.42, y = mar ? .04 : .06; M.arco(0, y, w, h, F + .042, COR[cor][2], MADEIRA); M.moldura(0, y, w, h, F, F + .1, .1, PED, PEDRA)
  M.caixa(-w * .9, w * .9, y + .32, y + .37, F, F + .062, ESCURO, LISO); M.caixa(-w * .9, w * .9, y + .92, y + .97, F, F + .062, ESCURO, LISO); M.bola(w * .62, y + .62, F + .075, .035, c3('#e0b04c'), LISO)
  if (!mar) { M.caixa(-.5, .5, -.3, .06, F, F + .34, PED, PEDRA) }
  // telheiro sobre a porta e candeeiro ao lado
  if (az(s) < .6) { const P = (u, a, d) => M.ponto(u, a, d), t = 1.95; M.q(P(-.55, t - .22, F + .52), P(.55, t - .22, F + .52), P(.55, t, F), P(-.55, t, F), COR[cor][1], TELHA, [[0, 0], [1.1, 0], [1.1, .56], [0, .56]]); M.caixa(-.55, .55, t - .29, t - .22, F + .44, F + .52, MAD); for (const k of [-1, 1]) M.caixa(k * .47 - .03, k * .47 + .03, t - .5, t - .2, F, F + .34, MAD) }
  M.caixa(.52, .56, 1.28, 1.32, F, F + .16, ESCURO, LISO); M.caixa(.49, .59, 1.06, 1.26, F + .09, F + .19, c3('#ffce73'), 7)
}
function varanda(M, s, y, cor) {
  const w = .3, h = 1.4; M.arco(0, y + .1, w, h, F + .042, VID, VIDRO); M.moldura(0, y + .1, w, h, F, F + .07, .08, CAL, LISO); M.caixa(-.014, .014, y + .1, y + 1.45, F, F + .062, CAL, LISO)
  M.caixa(-.72, .72, y - .02, y + .08, F, F + .55, MADC); for (const k of [-1, 1]) M.caixa(k * .5 - .04, k * .5 + .04, y - .28, y, F, F + .4, MAD)
  M.caixa(-.72, .72, y + .6, y + .67, F + .48, F + .55, MAD); for (const k of [-1, 1]) M.caixa(k * .69 - .03, k * .69 + .03, y + .6, y + .67, F, F + .5, MAD)
  for (let i = 0; i <= 8; i++) M.caixa(-.7 + i * .175 - .018, -.7 + i * .175 + .018, y + .08, y + .6, F + .5, F + .535, i % 4 ? MADC : MAD); for (const k of [-1, 1]) for (let i = 1; i < 3; i++) M.caixa(k * .69 - .018, k * .69 + .018, y + .08, y + .6, F + i * .17, F + i * .17 + .035, MADC)
  M.bola(-.5, y + .25, F + .3, .15, VERDE[1]); M.bola(-.46, y + .4, F + .32, .06, FLOR[floor(az(s) * 5)]); M.bola(-.56, y + .37, F + .27, .055, FLOR[floor(az(s) * 5)])
}
function hera(M, s, y, h) { for (let i = 0; i < 16; i++) { const v = az(s + i * 1.7) ** 1.4, u = (az(s + i * 3.1) - .5) * (1.5 - v * 1.1) + .15 * sin(v * 6); M.bola(u, y + .1 + v * h, F + .02, .09 + .06 * az(s + i), VERDE[i % 3], FOLHA, .8) } }

/** Telhado que nasce das vizinhas: águas, espigões e empenas encontram-se sozinhos. */
function telhado(M, ilha, c, H, raso, base) {
  const cor = ilha.cor[c], alto = ilha.alto[c], sobe = (v) => v < 0 ? 0 : ilha.alto[v] > alto ? 2 : ilha.alto[v] === alto && !raso.has(v) ? 1 : 0
  const lado = [0, 1, 2, 3].map((r) => sobe(vizinha(c, r))), nada = lado.every((l) => !l), linha = lado.filter(Boolean).length === 1
  const h = nada && alto > 3 ? 2.1 : 1.12, eixo = az(c * 5) < .5 ? 0 : 1
  const emp = [0, 1, 2, 3].map((r) => !lado[r] && !(nada && alto > 3) && ((nada && r % 2 === eixo) || (linha && lado[(r + 2) & 3])))
  const eira = -h * (EIRA / B - 1), alt = (r) => lado[r] || emp[r] ? h : eira, dist = (r) => lado[r] === 1 ? B : EIRA
  const Tc = COR[cor][1], comp = hypot(h, B)
  for (let r = 0; r < 4; r++) {
    M.r = r; const e = (r + 1) & 3, dv = viz(c, LADOS[r][0] + LADOS[e][0], LADOS[r][1] + LADOS[e][1]), canto = lado[r] && lado[e] ? (sobe(dv) ? h * 1.55 : 0) : eira
    const du = lado[e] === 1 ? B : EIRA, dd = lado[r] === 1 ? B : EIRA, P = (u, y, d) => M.ponto(u, H + y, d), O = P(0, h, 0), A = P(0, alt(r), dd), K = P(du, lado[r] && lado[e] ? canto : (lado[r] || lado[e]) ? (lado[r] ? -h * (du / B - 1) : -h * (dd / B - 1)) : canto, dd), E = P(du, alt(e), 0)
    const sl = (p) => (h - (p[1] - M.y - H)) / h * comp, uvA = (p, k) => [k ? p[0] * LADOS[(r + 1) & 3][0] + p[2] * LADOS[(r + 1) & 3][1] : p[0] * LADOS[r][0] + p[2] * LADOS[r][1], comp - sl(p)]
    if (alt(r) !== h || !(lado[r] || emp[r])) M.q(O, A, K, K, Tc, TELHA, [O, A, K, K].map((p) => uvA(p, 1)))
    else M.q(O, A, K, K, Tc, TELHA, [O, A, K, K].map((p) => uvA(p, 0)))
    M.q(O, K, E, E, Tc, TELHA, [O, K, E, E].map((p) => uvA(p, lado[e] || emp[e] ? 1 : 0)))
    if (lado[r] === 1 && lado[e] === 1 && !sobe(dv)) { const x = eira, a = P(B, 0, B), b = P(EIRA, x, B), g = P(B, x, EIRA); M.q(a, g, b, b, Tc, TELHA) }
    // beiral: testa de madeira e forro
    const testa = (rr, a, b) => { const s = M.r; M.r = rr; M.q([a[0], a[1] - .11, a[2]], [b[0], b[1] - .11, b[2]], b, a, MAD, MADEIRA); M.r = s }
    if (!lado[r]) { testa(r, A, K); const w = P(0, alt(r) - .11 + (emp[r] ? 0 : .27), F - .05), q = P(du, K[1] - M.y - H - .11 + (emp[r] ? 0 : .27), F - .05); M.q([q[0], q[1], q[2]], [w[0], w[1], w[2]].map((v) => v), [A[0], A[1] - .11, A[2]].slice(), [K[0], K[1] - .11, K[2]], MADC, MADEIRA, null, [.45, .45, .6, .6]) }
    if (!lado[e]) { testa(e, K, E); const w = P(F - .05, alt(e) - .11 + (emp[e] ? 0 : .27), 0), q = P(F - .05, K[1] - M.y - H - .11 + (emp[e] ? 0 : .27), dd); M.q(w, q, [K[0], K[1] - .11, K[2]], [E[0], E[1] - .11, E[2]], MADC, MADEIRA, null, [.45, .45, .6, .6]) }
    if (emp[r]) { // empena com óculo
      const l = F - .02, y1 = h * (1 - l / B), W = COR[cor][0]; for (const k of [-1, 1]) { const a = M.ponto(k * l, H - .02, F), b = M.ponto(0, H - .02, F), g = M.ponto(0, H + h - .1, F), i = M.ponto(k * l, H + y1 - .08, F); k < 0 ? M.q(a, b, g, i, W, REBOCO) : M.q(b, a, i, g, W, REBOCO) }
      M.arco(0, H + .28, .13, .3, F + .042, VID, VIDRO, 10); M.moldura(0, H + .28, .13, .3, F, F + .075, .05, CAL, LISO, 10)
    } else if (!lado[r]) M.f(-(lado[(r + 3) & 3] ? B : F - R), lado[e] ? B : F - R, H - .02, H + .13, F, COR[cor][0], REBOCO, [.8, .8, .6, .6])
  }
  if (az(c * 11) < .5 && !(nada && alto > 3)) { M.r = 0; const u = az(c) < .5 ? .5 : -.5, d = az(c + .5) < .5 ? .45 : -.45; M.caixa(u - .15, u + .15, H + .2, H + 1.22, d - .15, d + .15, PED, PEDRA, true); M.caixa(u - .2, u + .2, H + 1.2, H + 1.3, d - .2, d + .2, COR[cor][1], LISO, true); base.push({ c, ...((p) => ({ x: p[0], y: p[1], z: p[2] }))(M.ponto(u, H + 1.35, d)) }) }
}

function casa(M, ilha, c, papel, fumo) {
  const alto = ilha.alto[c], cor = ilha.cor[c], mar = !ilha.terra[c], por = porta(ilha, c), ladoAlto = [0, 1, 2, 3].map((r) => { const v = vizinha(c, r); return v < 0 ? 0 : ilha.alto[v] }), W = COR[cor][0]; M.em(c, TERRA)
  for (let k = 0; k < alto; k++) {
    const y = k * ANDAR, H = y + ANDAR, abre = ladoAlto.map((a) => a <= k)
    for (let r = 0; r < 4; r++) {
      M.r = r; const e = (r + 1) & 3, a = (r + 3) & 3, s = c * 13.7 + r * 5.3 + k * 91.1
      if (!abre[r]) { const v = viz(c, LADOS[r][0] + LADOS[e][0], LADOS[r][1] + LADOS[e][1]); if (!abre[e] && (v < 0 || ilha.alto[v] <= k)) M.q(M.ponto(F, y, B), M.ponto(B, y, F), M.ponto(B, H, F), M.ponto(F, H, B), W, REBOCO); continue }
      const u0 = abre[a] ? -(F - R) : -B, u1 = abre[e] ? F - R : B, t = k ? [1, 1, .96, .96] : [.72, .72, 1, 1]
      M.f(u0, u1, y - (k ? 0 : .35), H, F, W, REBOCO, t)
      if (abre[e]) for (let i = 0; i < 4; i++) { const A = PI / 2 * i / 4, D = PI / 2 * (i + 1) / 4, P = (g, h) => M.ponto(F - R + sin(g) * R, h, F - R + cos(g) * R), n = (g) => M.dir(sin(g), 0, cos(g)); M.q(P(A, y - (k ? 0 : .35)), P(D, y - (k ? 0 : .35)), P(D, H), P(A, H), W, REBOCO, null, t, [n(A), n(D), n(D), n(A)]) }
      // soco de pedra em baixo, cinta de madeira entre andares e cunhais
      if (!k && !mar) M.caixa(u0 - .02, u1 + .02, -.35, .3, F - .06, F + .055, PED, PEDRA)
      if (k) M.caixa(u0 - (abre[a] ? .1 : 0), u1 + (abre[e] ? .1 : 0), y - .07, y + .06, F - .05, F + .05, MAD)
      if (abre[e] && az(c + 2) < .55) for (let i = 0; i < 5; i++) { const g = y + .32 + i * .4, l = i % 2 ? .2 : .32; M.caixa(F - l, F + .035, g, g + .27, F - .1, F + .035, PED, PEDRA); const q = M.r; M.r = e; M.caixa(-F - .035, -F + (i % 2 ? .32 : .2), g, g + .27, F - .1, F + .035, PED, PEDRA); M.r = q }
      const livre = vizinha(c, r), passa = papel.passagem.get(livre)
      if (!k && r === por) entrada(M, s, cor, mar)
      else if (papel.escada.has(livre) && k <= papel.escada.get(livre).y / ANDAR + .1 && papel.escada.get(livre).rumo === ((r + 2) & 3)) M.arco(0, y + .06, .3, 1.42, F + .042, COR[cor][2], MADEIRA)
      else if (passa && k === 1 && passa.rumo % 2 === r % 2) { /* aqui encosta a passagem */ }
      else if (k && az(s) < .2 && ladoAlto[r] < k) varanda(M, s, y, cor)
      else if (az(s + 2) < .13) hera(M, s, y, 1.8)
      else if (az(s + 4) < .2) { janela(M, s, y, cor, -.42, .72); janela(M, s, y, cor, .42, .72) } else janela(M, s, y, cor)
      if (!k && !mar && r !== por && az(s + 8) < .3) hera(M, s + 3, -.1, 1.1)
    }
  }
  const H = alto * ANDAR
  if (papel.raso.has(c)) {
    M.r = 0; M.q(M.ponto(-B, H, B), M.ponto(B, H, B), M.ponto(B, H, -B), M.ponto(-B, H, -B), PED, PEDRA)
    const es = papel.escada.get(c); for (let r = 0; r < 4; r++) { M.r = r; if (ladoAlto[r] > alto || (es && r === es.rumo) || (escadaAcima(ilha, papel, c, r))) continue; M.caixa(-F - .06, F + .06, H - .12, H + .34, F - .14, F + .07, W, REBOCO, true); M.caixa(-F - .1, F + .1, H + .34, H + .42, F - .18, F + .11, PED, PEDRA, true) }
  } else telhado(M, ilha, c, H, papel.raso, fumo)
  if (mar) { // palafita: estacas, travessas e um passadiço à volta
    M.r = 0; for (const u of [-.86, .86]) for (const d of [-.86, .86]) M.estaca(u, d, -2.6, -.02, .1); const v = [0, 1, 2, 3].map((r) => ladoAlto[r] ? B : B + .22)
    for (let r = 0; r < 4; r++) { M.r = r; if (ladoAlto[r]) continue; const e = v[(r + 1) & 3], a = v[(r + 3) & 3]; for (let i = 0; i < 3; i++) M.caixa(-a, e, -.09, .02 - i * .004, F - .08 + i * .16, F + .06 + i * .16, i % 2 ? MADC : MAD); M.caixa(-.95, .95, -.75, -.65, .8, .9, MAD)
      if (r === por) { M.caixa(-.26, -.2, -1.5, .1, F + .36, F + .42, MAD, MADEIRA, true); M.caixa(.2, .26, -1.5, .1, F + .36, F + .42, MAD, MADEIRA, true); for (let i = 0; i < 5; i++) M.caixa(-.24, .24, -.28 - i * .26, -.23 - i * .26, F + .37, F + .41, MADC, MADEIRA, true) } }
    M.r = 0; M.q(M.ponto(-B, -.09, -B), M.ponto(B, -.09, -B), M.ponto(B, -.09, B), M.ponto(-B, -.09, B), MAD, MADEIRA, null, [.4, .4, .4, .4])
  }
}
const escadaAcima = (ilha, papel, c, r) => { const v = vizinha(c, r), e = papel.escada.get(v); return !!e && ((e.rumo + 2) & 3) === r }
function degraus(M, c, { rumo, y }, base) { M.em(c, base); M.r = rumo; const n = 8, p = ANDAR / n; for (let i = 0; i < n; i++) M.caixa(-.62, .62, y - .05, y + (i + 1) * p, -B + .2 + i * .275, i === n - 1 ? EIRA : -B + .2 + (i + 1) * .275, PED, PEDRA); for (const k of [-1, 1]) for (let i = 0; i < n; i += 2) M.caixa(k * .68 - .06, k * .68 + .06, y - .05, y + (i + 2) * p + .16, -B + .2 + i * .275, -B + .2 + (i + 2) * .275, CAL, REBOCO, true) }
function ponte(M, ilha, c, e) {
  M.em(c, TERRA); const r0 = e.rumo === 1 ? 0 : 1, a = vizinha(c, e.rumo === 1 ? 1 : 0), cor = ilha.cor[a], W = COR[cor][0], L = EIRA - .02, D = .82, H = 2 * ANDAR, S = 12, arc = (u) => 1.05 + 1.0 * Math.sqrt(max(0, 1 - (u / L) ** 2))
  for (const r of [r0, r0 + 2]) {
    M.r = r; for (let i = 0; i < S; i++) { const u = -L + 2 * L * i / S, v = -L + 2 * L * (i + 1) / S; M.q(M.ponto(u, arc(u), D), M.ponto(v, arc(v), D), M.ponto(v, H, D), M.ponto(u, H, D), W, REBOCO, null, [.85, .85, 1, 1]); M.q(M.ponto(u, arc(u) - .0, D + .05), M.ponto(v, arc(v), D + .05), M.ponto(v, arc(v) + .2, D + .05), M.ponto(u, arc(u) + .2, D + .05), PED, PEDRA); if (r === r0) M.q(M.ponto(u, arc(u), -D - .05), M.ponto(v, arc(v), -D - .05), M.ponto(v, arc(v), D + .05), M.ponto(u, arc(u), D + .05), PED, PEDRA, null, [.6, .6, .6, .6]) }
    // janelas à face da ponte
    const f = M.ponto; M.ponto = (u, y, d) => f.call(M, u, y, d - F + D); for (const u of [-.5, .5]) janela(M, c * 3 + r, ANDAR + .02, cor, u, .8); M.ponto = f
    const h = .75, P = (u, y, d) => M.ponto(u, H + y, d); M.q(P(-L, -.16, D + .26), P(L, -.16, D + .26), P(L, h, 0), P(-L, h, 0), COR[cor][1], TELHA, [[0, 0], [2 * L, 0], [2 * L, 1.4], [0, 1.4]]); M.q(P(-L, -.26, D + .26), P(L, -.26, D + .26), P(L, -.16, D + .26), P(-L, -.16, D + .26), MAD, MADEIRA)
  }
}

const RUIDO = /* glsl */`float ch(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float cn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(ch(i),ch(i+vec2(1,0)),f.x),mix(ch(i+vec2(0,1)),ch(i+vec2(1,1)),f.x),f.y); }
float cf(vec2 p){ return cn(p)*.55+cn(p*2.3+7.)*.3+cn(p*5.1)*.15; }`
export function criarCasas() {
  const grupo = new T.Group(), pulo = new T.DataTexture(new Float32Array(N * N), N, N, T.RedFormat, T.FloatType), u = { noite: { value: 0 }, t: { value: 0 }, pulo: { value: pulo } }; pulo.needsUpdate = true
  const abana = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec2 tipo; varying float vk; varying vec2 vu; varying vec3 vw, vm; uniform sampler2D pulo;\nvoid main() {').replace('#include <begin_vertex>', `#include <begin_vertex>
      vk=tipo.x; vu=uv; vw=position; vm=normal; { float c=tipo.y, x=mod(c,${N}.), z=floor(c/${N}.), s=texelFetch(pulo,ivec2(int(x),int(z)),0).r; vec2 m=(vec2(x,z)+.5)*${CELULA}-${(N * CELULA / 2).toFixed(1)}; transformed.y=${TERRA}+(transformed.y-${TERRA})*(1.+s); transformed.xz=m+(transformed.xz-m)*(1.-s*.45); }`) }
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: T.DoubleSide, shadowSide: T.DoubleSide }); mat.onBeforeCompile = (s) => {
    abana(s); s.fragmentShader = s.fragmentShader.replace('void main() {', `varying float vk; varying vec2 vu; varying vec3 vw, vm; uniform float noite,t; ${RUIDO} float gRug=.9, gAlt=0.; vec3 gLuz=vec3(0.);\nvoid main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 a=abs(vm); vec2 q=a.y>.7?vw.xz:a.x>a.z?vec2(vw.z,vw.y):vec2(vw.x,vw.y); float perto=1.-smoothstep(14.,55.,length(vViewPosition)), n=cf(q*1.3), f=cn(q*11.);
        if(vk<.5){ diffuseColor.rgb*=.92+.16*n; gRug=.7; }
        else if(vk<1.5){ float g=cf(q*3.4+3.); diffuseColor.rgb*=.86+.26*n; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.80,.74,.66),smoothstep(.60,.78,g)*.75); diffuseColor.rgb*=1.-.07*smoothstep(.55,.9,cn(vec2(q.x*7.,q.y*.5))); gAlt=(g*.6+f*.25)*.035; }
        else if(vk<2.5){ float l=vu.y/.27, i=floor(l), v=fract(l), c=vu.x/.24+mod(i,2.)*.5, j=floor(c), w=fract(c)-.5, id=ch(vec2(i,j)); diffuseColor.rgb*=(.74+.5*id)*mix(1.,.62+.5*sqrt(max(0.,1.-w*w*4.)),perto); diffuseColor.rgb*=mix(1.,.55+.45*smoothstep(1.,.80,v),perto); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.27,.09),smoothstep(.62,.8,n)*.55); gAlt=(sqrt(max(0.,1.-w*w*4.))*.05+(1.-v)*.05+id*.01)*perto; gRug=.8; }
        else if(vk<3.5){ float r=cn(vec2(q.x*26.,q.y*2.6))*.6+cn(vec2(q.x*2.6,q.y*26.))*.4; diffuseColor.rgb*=.70+.55*r; gAlt=r*.012*perto; }
        else if(vk<4.5){ vec2 p=q*vec2(2.6,3.6); p.x+=mod(floor(p.y),2.)*.5+(n-.5)*.3; vec2 i=floor(p), v=fract(p)-.5; float b=smoothstep(.5,.36,max(abs(v.x)*.98,abs(v.y))); diffuseColor.rgb*=mix(.55,.82+.38*ch(i),b)*(.86+.28*f); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.27,.10),smoothstep(.60,.78,cf(q*1.7+9.))*.6); gAlt=b*.03*perto; }
        else if(vk<5.5){ float id=vu.x; gRug=.18; diffuseColor.rgb*=.8+.5*smoothstep(.4,.6,cn(q*2.+vw.x)); gLuz=vec3(1.,.55,.20)*step(.28,id)*noite*(1.6+.9*id)*(.94+.06*sin(t*3.+id*40.)); }
        else if(vk<6.5){ diffuseColor.rgb*=.75+.5*f; }
        else gLuz=diffuseColor.rgb*(.25+3.4*noite);
        diffuseColor.rgb*=mix(.66,1.,smoothstep(${TERRA - .1},${TERRA + .9},vw.y)); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRug;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 px=dFdx(-vViewPosition), py=dFdy(-vViewPosition), r1=cross(py,normal), r2=cross(normal,px); float dt=dot(px,r1); vec3 g=sign(dt)*(dFdx(gAlt)*r1+dFdy(gAlt)*r2); normal=normalize(max(abs(dt),1e-9)*normal-g); }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gLuz;')
  }
  const matS = new T.MeshDepthMaterial({ side: T.DoubleSide }); matS.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec2 tipo; uniform sampler2D pulo;\nvoid main() {').replace('#include <begin_vertex>', `#include <begin_vertex>
      { float c=tipo.y, x=mod(c,${N}.), z=floor(c/${N}.), s=texelFetch(pulo,ivec2(int(x),int(z)),0).r; vec2 m=(vec2(x,z)+.5)*${CELULA}-${(N * CELULA / 2).toFixed(1)}; transformed.y=${TERRA}+(transformed.y-${TERRA})*(1.+s); transformed.xz=m+(transformed.xz-m)*(1.-s*.45); }`) }
  const blocos = Array.from({ length: NB * NB }, () => { const o = new T.Mesh(new T.BufferGeometry(), mat); o.customDepthMaterial = matS; o.castShadow = o.receiveShadow = true; o.visible = false; grupo.add(o); return o }), fumos = blocos.map(() => []), assina = blocos.map(() => '')
  const molas = new Map()
  const espera = new Map(), dentro = []
  return {
    grupo, u, mat, get fumos() { return fumos.flat() },
    /** Refaz só os blocos em que alguma coisa mudou. Com `aosPoucos`, o bloco mexido sai já e os vizinhos seguem um por quadro, para o jogo não prender. */
    refazer(ilha, aosPoucos = false) {
      const papel = papeis(ilha), marca = (c) => c < 0 ? '' : ilha.alto[c] + ',' + ilha.cor[c] + ilha.terra[c] + (ilha.coisa[c] ? 1 : 0) + (papel.raso.has(c) ? 'r' : '') + (papel.escada.get(c)?.rumo ?? '') + (papel.passagem.get(c)?.rumo ?? '') + ';'
      const M0 = Array.from({ length: N * N }, (_, c) => marca(c)); let feitos = 0; espera.clear()
      blocos.forEach((o, b) => {
        const x0 = b % NB * BLOCO, z0 = floor(b / NB) * BLOCO; let a = '', meu = ''; for (let z = z0; z < z0 + BLOCO; z++) for (let x = x0; x < x0 + BLOCO; x++) meu += M0[z * N + x]; for (let z = max(0, z0 - 2); z < min(N, z0 + BLOCO + 2); z++) for (let x = max(0, x0 - 2); x < min(N, x0 + BLOCO + 2); x++) a += M0[z * N + x]
        if (a === assina[b]) return; const fazer = () => { assina[b] = a; dentro[b] = meu; const M = new Malha(); fumos[b] = []
        for (let z = z0; z < z0 + BLOCO; z++) for (let x = x0; x < x0 + BLOCO; x++) { const c = z * N + x, e = papel.escada.get(c); if (ilha.alto[c]) casa(M, ilha, c, papel, fumos[b]); if (e) degraus(M, c, e, TERRA); const p = papel.passagem.get(c); if (p) ponte(M, ilha, c, p) }
        o.geometry.dispose(); o.visible = M.i.length > 0; if (o.visible) o.geometry = M.geo() }
        if (aosPoucos && meu === dentro[b]) espera.set(b, fazer); else { fazer(); feitos++ }
      })
      return feitos
    },
    pular(c, f = -.32) { molas.set(c, { s: f, v: 0 }) },
    atualizar(t, dt, noite) {
      u.t.value = t; u.noite.value = noite; for (const [b, f] of espera) { espera.delete(b); f(); break } if (!molas.size) return; const d = pulo.image.data
      for (const [c, m] of molas) { for (let i = 0; i < 4; i++) { m.v += (-m.s * 420 - m.v * 13) * dt / 4; m.s += m.v * dt / 4 } if (Math.abs(m.s) + Math.abs(m.v) * .05 < .002) { d[c] = 0; molas.delete(c) } else d[c] = m.s } pulo.needsUpdate = true
    },
  }
}
