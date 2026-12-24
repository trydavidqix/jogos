// Os três desenhos dos mosaicos e a sua conversão em pastilhas inclinadas, cada uma com o seu brilho.
import { sorte } from '../fase1/mata.js'
const { PI, sin, cos, min, max, hypot, atan2, floor } = Math
const novo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
const OURO = '#e9b23c', OURO2 = '#f7d77a'

function ceu(g, w, h, cores) { const q = g.createLinearGradient(0, 0, 0, h); cores.forEach((c, i) => q.addColorStop(i / (cores.length - 1), c)); g.fillStyle = q; g.fillRect(0, 0, w, h) }
const traco = (g, cor, l, fn) => { g.strokeStyle = cor; g.lineWidth = l; g.lineCap = g.lineJoin = 'round'; g.beginPath(); fn(g); g.stroke() }
const forma = (g, cor, fn) => { g.fillStyle = cor; g.beginPath(); fn(g); g.closePath(); g.fill() }
const curva = (g, pts) => { pts.forEach((p, i) => i ? p.length > 2 ? g.bezierCurveTo(...p) : g.lineTo(...p) : g.moveTo(...p)) }
/** Vento em caracóis. */
function caracol(g, x, y, r, s, cor, l) { traco(g, cor, l, () => { for (let i = 0; i <= 50; i++) { const t = i / 50, a = t * 4.4 * PI * s, q = r * (1 - t * .92); const px = x + cos(a) * q, py = y + sin(a) * q; i ? g.lineTo(px, py) : g.moveTo(px, py) } }) }
/** Ondas em escamas, como leques. */
function escamas(g, w, y0, y1, r, cores, fase = 0) { let k = 0; for (let y = y0; y < y1 + r; y += r * .46, k++) for (let x = -r + (k % 2) * r; x < w + r; x += r * 2) { const yy = y + sin(x * .008 + fase) * r * .5; cores.forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(x, yy + r * .5, r * (1 - i * .23), PI, 0); g.lineTo(x + r * (1 - i * .23), yy + r); g.lineTo(x - r * (1 - i * .23), yy + r); g.fill() }) } }
function moldura(g, w, h) {
  const b = h * .055; g.fillStyle = '#123a48'; g.fillRect(0, 0, w, b); g.fillRect(0, h - b, w, b); g.fillRect(0, 0, b, h); g.fillRect(w - b, 0, b, h)
  const passo = b * 1.5; g.fillStyle = OURO; for (let x = passo * .5; x < w; x += passo) for (const y of [b * .5, h - b * .5]) { g.beginPath(); g.arc(x, y, b * .26, 0, 7); g.fill() } for (let y = passo * .5; y < h; y += passo) for (const x of [b * .5, w - b * .5]) { g.beginPath(); g.arc(x, y, b * .26, 0, 7); g.fill() }
  traco(g, OURO2, b * .16, () => g.rect(b * 1.1, b * 1.1, w - b * 2.2, h - b * 2.2))
}

function escuna(g, w, h) {
  ceu(g, w, h, ['#0d1c3f', '#1b3a6b', '#35608c', '#6b86a0']); const u = h / 100
  forma(g, '#f4e3b0', () => g.arc(w * .80, h * .22, 9 * u, 0, 7)); forma(g, '#1a3563', () => g.arc(w * .775, h * .20, 7.6 * u, 0, 7))
  ;[[.16, .20, 13, 1], [.36, .13, 9, -1], [.58, .17, 8, 1], [.93, .38, 9, -1], [.07, .45, 8, -1]].forEach(([x, y, r, s]) => { caracol(g, x * w, y * h, r * u, s, '#9fb9cf', 2.2 * u); caracol(g, x * w, y * h, r * u * .8, s, '#5f84ab', 1.4 * u) })
  traco(g, OURO2, 1.7 * u, () => curva(g, [[w * .26, h * .06], [w * .22, h * .22], [w * .27, h * .25], [w * .20, h * .44]]))
  escamas(g, w, h * .60, h, 7.5 * u, ['#0f3f5e', '#1f7390', '#58b2b8', '#d8efe0'], 1)
  g.save(); g.translate(w * .50, h * .64); g.rotate(-.13); // casco, mastros e velas cheias
  forma(g, '#6b2f1c', () => curva(g, [[-32 * u, -7 * u], [-24 * u, 9 * u, 16 * u, 11 * u, 34 * u, -12 * u], [20 * u, -5 * u, -10 * u, -4 * u, -32 * u, -7 * u]])); traco(g, OURO, 1.5 * u, () => curva(g, [[-31 * u, -5 * u], [-12 * u, -1 * u, 16 * u, -1 * u, 33 * u, -11 * u]])); traco(g, '#3a1a12', 1.7 * u, () => { g.moveTo(-12 * u, -5 * u); g.lineTo(-12 * u, -46 * u); g.moveTo(10 * u, -5 * u); g.lineTo(10 * u, -52 * u); g.moveTo(32 * u, -11 * u); g.lineTo(46 * u, -19 * u) })
  for (const [x, a, l] of [[-12, 44, 15], [10, 50, 18]]) { forma(g, '#f2dfb4', () => curva(g, [[x * u, -a * u], [(x - l * 1.3) * u, -a * .7 * u, (x - l * 1.25) * u, -a * .4 * u, (x - l) * u, -9 * u], [x * u, -9 * u]])); traco(g, '#d08a4a', 1.2 * u, () => { for (const t of [.3, .55, .78]) { g.moveTo(x * u, -a * (1 - t) * u - 6 * u); g.lineTo((x - l * (.45 + t * .7)) * u, -a * (1 - t) * u - 4 * u) } }) }
  forma(g, '#e06a3c', () => curva(g, [[11 * u, -48 * u], [22 * u, -36 * u, 34 * u, -26 * u, 44 * u, -19 * u], [28 * u, -16 * u, 18 * u, -12 * u, 12 * u, -10 * u]])); forma(g, '#e3b04a', () => curva(g, [[10 * u, -52 * u], [2 * u, -55 * u], [10 * u, -47 * u]])); g.restore()
  traco(g, OURO2, 1.3 * u, () => curva(g, [[w * .30, h * .66], [w * .20, h * .78, w * .30, h * .86, w * .16, h * .92]])) // a linha que desce
  escamas(g, w, h * .80, h, 7.5 * u, ['#0b3450', '#17607c', '#3f9ba8', '#bfe3d6'], 3)
}
function peixe(g, x, y, s, r, cor) { g.save(); g.translate(x, y); g.rotate(r); forma(g, cor, () => { g.ellipse(0, 0, s, s * .45, 0, 0, 7) }); forma(g, cor, () => curva(g, [[-s * .8, 0], [-s * 1.6, -s * .55], [-s * 1.35, 0], [-s * 1.6, s * .55]])); forma(g, '#102a3a', () => g.arc(s * .55, -s * .1, s * .11, 0, 7)); g.restore() }
function farol(g, w, h) {
  ceu(g, w, h, ['#241b4a', '#5a3565', '#c4694e', '#eeb25e']); const u = h / 100, fx = w * .27, fy = h * .25
  for (let i = 0; i < 11; i++) { const a = -.42 + i * .115; forma(g, i % 2 ? '#f6d27a' : '#eaa94a', () => curva(g, [[fx, fy], [fx + cos(a) * w, fy + sin(a) * w], [fx + cos(a + .062) * w, fy + sin(a + .062) * w]])) }
  escamas(g, w, h * .62, h, 7 * u, ['#143c62', '#1f6f8c', '#4aa9ac', '#f0d9a0'], 0)
  traco(g, OURO2, 1.0 * u, () => { for (let i = 0; i <= 12; i++) { const a = i / 12; g.moveTo(w * (.40 + .56 * a), h * (.46 + .08 * sin(a * 6))); g.bezierCurveTo(w * (.42 + .5 * a), h * .66, w * (.52 + .3 * a), h * .82, w * (.56 + .2 * a), h * .94) } for (let k = 1; k < 7; k++) { const t = k / 7; g.moveTo(w * (.40 + .15 * t), h * (.47 + .46 * t)); g.quadraticCurveTo(w * .68, h * (.60 + .42 * t), w * (.96 - .19 * t), h * (.47 + .46 * t)) } })
  peixe(g, w * .62, h * .70, 4.6 * u, .3, '#e8643c'); peixe(g, w * .74, h * .66, 4 * u, -.4, '#f1e4b8'); peixe(g, w * .70, h * .80, 4.2 * u, .1, '#58c4b6'); peixe(g, w * .83, h * .75, 3.6 * u, 2.7, '#e9a53c')
  forma(g, '#3a2f3d', () => curva(g, [[w * .07, h * .82], [w * .10, h * .64, w * .19, h * .60, w * .27, h * .61], [w * .36, h * .61, w * .43, h * .70, w * .46, h * .82]])); forma(g, '#5d4a52', () => curva(g, [[w * .13, h * .72], [w * .19, h * .63, w * .28, h * .62, w * .35, h * .67], [w * .26, h * .70]]))
  for (let i = 0; i < 6; i++) { const y0 = h * (.62 - i * .052), y1 = y0 - h * .053, a0 = (7.6 - i * .55) * u, a1 = (7.05 - i * .55) * u; forma(g, i % 2 ? '#c4402c' : '#f3e6c6', () => curva(g, [[fx - a0, y0], [fx + a0, y0], [fx + a1, y1], [fx - a1, y1]])) }
  forma(g, '#4a2a1c', () => g.rect(fx - 6 * u, h * .295, 12 * u, 1.9 * u)); forma(g, '#fff3c0', () => g.rect(fx - 3.6 * u, h * .205, 7.2 * u, 9 * u)); forma(g, OURO, () => curva(g, [[fx - 5 * u, h * .21], [fx, h * .125], [fx + 5 * u, h * .21]])); forma(g, '#fffbe8', () => g.arc(fx, fy, 2.6 * u, 0, 7))
  escamas(g, w, h * .84, h, 7 * u, ['#0f2f50', '#18597a', '#3b95a0', '#e6cf98'], 2)
}
// Oito vigias: silhuetas nossas, em medalhões à volta da raia.
const VIGIA = [
  (g, u) => curva(g, [[-6 * u, 5 * u], [-5 * u, -1 * u], [-6.5 * u, -7 * u], [-2 * u, -3.5 * u], [2 * u, -3.5 * u], [6.5 * u, -7 * u], [5 * u, -1 * u], [6 * u, 1 * u, 2 * u, 5 * u, 0, 7 * u]]), // raposa
  (g, u) => curva(g, [[-7 * u, 2 * u], [-4 * u, -6 * u, 4 * u, -6 * u, 7 * u, 2 * u], [4 * u, 3 * u], [5 * u, 6 * u], [2 * u, 3.5 * u], [-2 * u, 3.5 * u], [-5 * u, 6 * u], [-4 * u, 3 * u]]), // tartaruga
  (g, u) => curva(g, [[-7 * u, 4 * u], [-5 * u, -6 * u, 3 * u, -7 * u, 7 * u, 0], [3 * u, -1 * u], [4 * u, 3 * u], [0, 0], [-4 * u, 1 * u, -5 * u, 3 * u, -7 * u, 4 * u]]), // golfinho
  (g, u) => { curva(g, [[0, 7 * u], [-3 * u, 2 * u], [-2.6 * u, -1 * u], [-7 * u, -3 * u], [-6 * u, -7 * u], [-4 * u, -4 * u], [0, -2 * u], [4 * u, -4 * u], [6 * u, -7 * u], [7 * u, -3 * u], [2.6 * u, -1 * u], [3 * u, 2 * u]]) }, // cervo
  (g, u) => curva(g, [[-8 * u, -3 * u], [-3 * u, -5 * u, -1 * u, -2 * u, 0, 0], [1 * u, -2 * u, 3 * u, -5 * u, 8 * u, -3 * u], [4 * u, -1.5 * u, 2 * u, 1 * u, 0, 4 * u], [-2 * u, 1 * u, -4 * u, -1.5 * u, -8 * u, -3 * u]]), // gaivota
  (g, u) => curva(g, [[-5 * u, 6 * u], [-7 * u, 0, -5 * u, -5 * u, 0, -6 * u], [5 * u, -5 * u, 7 * u, 0, 5 * u, 6 * u], [2.5 * u, 3 * u], [0, 6.5 * u], [-2.5 * u, 3 * u]]), // polvo
  (g, u) => curva(g, [[-7 * u, -6 * u], [-2 * u, -7 * u, -2 * u, -2 * u, -4 * u, -2 * u], [-2 * u, 0], [2 * u, 0], [4 * u, -2 * u], [2 * u, -2 * u, 2 * u, -7 * u, 7 * u, -6 * u], [7 * u, 0, 5 * u, 5 * u, 0, 5.5 * u], [-5 * u, 5 * u, -7 * u, 0, -7 * u, -6 * u]]), // caranguejo
  (g, u) => curva(g, [[-6 * u, 6 * u], [-4 * u, -2 * u], [-5 * u, -7 * u], [-1.5 * u, -4 * u], [3 * u, -4 * u], [7 * u, 0], [3 * u, 1.5 * u], [2 * u, 6 * u]]), // lobo
]
function raia(g, w, h) {
  ceu(g, w, h, ['#0c3550', '#125a72', '#0f4a66', '#0a2c48']); const u = h / 100, cx = w / 2, cy = h * .5
  escamas(g, w, 0, h, 8 * u, ['#0d3e5a', '#125671', '#17687f'], 0)
  for (let i = 0; i < 48; i++) { const a = i / 48 * 2 * PI; forma(g, i % 2 ? '#d9983a' : OURO2, () => curva(g, [[cx + cos(a) * 28 * u, cy + sin(a) * 28 * u], [cx + cos(a + .05) * (i % 2 ? 35 : 41) * u, cy + sin(a + .05) * (i % 2 ? 35 : 41) * u], [cx + cos(a + .1) * 28 * u, cy + sin(a + .1) * 28 * u]])) }
  forma(g, '#0b2f4c', () => g.arc(cx, cy, 29 * u, 0, 7)); for (const [r, c] of [[29, OURO], [25.5, '#2f8f9c']]) traco(g, c, 1.5 * u, () => g.arc(cx, cy, r * u, 0, 7))
  for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * PI + PI / 8, x = cx + cos(a) * w * .385, y = cy + sin(a) * h * .355; forma(g, '#0a2740', () => g.arc(x, y, 11.5 * u, 0, 7)); traco(g, OURO, 1.4 * u, () => g.arc(x, y, 11.5 * u, 0, 7)); g.save(); g.translate(x, y); forma(g, ['#e2683a', '#5fb98a', '#7fc4dc', '#d8a35a', '#f1ead2', '#b56bc0', '#e2503e', '#aab8c4'][k], () => VIGIA[k](g, u)); g.restore() }
  g.save(); g.translate(cx, cy - 1 * u) // a raia, vista de cima
  forma(g, '#dfeef0', () => curva(g, [[0, -14 * u], [7 * u, -14 * u, 14 * u, -17 * u, 25 * u, 3 * u], [17 * u, -3 * u, 10 * u, 0, 4 * u, 10 * u], [2 * u, 12 * u, -2 * u, 12 * u, -4 * u, 10 * u], [-10 * u, 0, -17 * u, -3 * u, -25 * u, 3 * u], [-14 * u, -17 * u, -7 * u, -14 * u, 0, -14 * u]])); forma(g, '#3f86a8', () => curva(g, [[0, -11.5 * u], [6 * u, -11.5 * u, 12 * u, -13 * u, 19.5 * u, -2.5 * u], [13 * u, -5 * u, 7 * u, -1 * u, 2.6 * u, 8 * u], [1 * u, 9 * u, -1 * u, 9 * u, -2.6 * u, 8 * u], [-7 * u, -1 * u, -13 * u, -5 * u, -19.5 * u, -2.5 * u], [-12 * u, -13 * u, -6 * u, -11.5 * u, 0, -11.5 * u]]))
  traco(g, '#dfeef0', 1.8 * u, () => curva(g, [[0, 9 * u], [5 * u, 16 * u, -5 * u, 19 * u, 1 * u, 25 * u]])); for (const s of [-1, 1]) { forma(g, '#dfeef0', () => curva(g, [[s * 4.5 * u, -13 * u], [s * 7.5 * u, -21 * u, s * 3.5 * u, -20 * u, s * 2 * u, -13 * u]])); forma(g, OURO2, () => g.arc(s * 5 * u, -7 * u, 1.5 * u, 0, 7)); for (let i = 0; i < 4; i++) forma(g, OURO2, () => g.arc(s * (4 + i * 3) * u, (-2 + i * .1) * u, (1.2 - i * .18) * u, 0, 7)) } g.restore()
}

/** Pinta o desenho e parte-o em pastilhas. Devolve cor, normal e (rugosidade, metal). */
export function pastilhas(qual, larg, alt, pxm) {
  const w = floor(larg * pxm), h = floor(alt * pxm), base = novo(floor(w / 2), floor(h / 2)), b = base.getContext('2d', { willReadFrequently: true }), R = sorte(500 + qual); [escuna, farol, raia][qual](b, base.width, base.height); moldura(b, base.width, base.height)
  const W = base.width, H = base.height, d = b.getImageData(0, 0, W, H).data, lum = (x, y) => { const k = (min(H - 1, max(0, y | 0)) * W + min(W - 1, max(0, x | 0))) * 4; return d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11 }
  const cor = novo(w, h), nor = novo(w, h), orm = novo(w, h), c = cor.getContext('2d'), n = nor.getContext('2d'), o = orm.getContext('2d'); c.fillStyle = '#57524a'; c.fillRect(0, 0, w, h); n.fillStyle = 'rgb(128,128,255)'; n.fillRect(0, 0, w, h); o.fillStyle = 'rgb(0,235,0)'; o.fillRect(0, 0, w, h)
  const T = pxm * .052; for (let y = T * .5, l = 0; y < h + T; y += T, l++) for (let x = (l % 2) * T * .5; x < w + T; x += T) {
    const px = x + (R() - .5) * T * .16, py = y + (R() - .5) * T * .16, ix = px / 2, iy = py / 2, s = T * .7, gx = lum(ix + s, iy) - lum(ix - s, iy), gy = lum(ix, iy + s) - lum(ix, iy - s), forca = hypot(gx, gy), a = forca > 14 ? atan2(gy, gx) : 0, k = (min(H - 1, max(0, iy | 0)) * W + min(W - 1, max(0, ix | 0))) * 4
    const v = .80 + R() * .38, r = min(255, d[k] * v + (R() - .5) * 14), gg = min(255, d[k + 1] * v + (R() - .5) * 14), bb = min(255, d[k + 2] * v + (R() - .5) * 18), ouro = d[k] > 190 && d[k + 1] > 120 && d[k + 2] < 150 && d[k] - d[k + 2] > 70, m = T * .455, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [(i + (R() - .5) * .22) * m, (j + (R() - .5) * .22) * m])
    const desenha = (g, f) => { g.fillStyle = f; g.beginPath(); q.forEach(([i, j], z) => { const X = px + i * cos(a) - j * sin(a), Y = py + i * sin(a) + j * cos(a); z ? g.lineTo(X, Y) : g.moveTo(X, Y) }); g.closePath(); g.fill() }
    desenha(c, `rgb(${r | 0},${gg | 0},${bb | 0})`); desenha(n, `rgb(${128 + (R() - .5) * (ouro ? 74 : 46) | 0},${128 + (R() - .5) * (ouro ? 74 : 46) | 0},250)`); desenha(o, `rgb(0,${ouro ? 62 : 40 + R() * 90 | 0},${ouro ? 235 : 0})`)
  }
  return { cor, nor, orm }
}
