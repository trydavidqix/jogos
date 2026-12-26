// Ilhas do Mar Aberto: arco de pedra, jardim suspenso, agulhas, farol e o porto. Formas nossas, recortadas em faces.
import * as T from 'three'
import { ILHAS } from './plano.js'
import { tinta, juntar, facetar, mover, sorteio } from './tinta.js'
const { sin, cos, PI, min, max, hypot, abs } = Math
const PEDRA = ['#8a9cc0', '#7d8fb6', '#98a9ca'], ERVA = ['#8fbf4a', '#7bb043', '#a3cc55'], FOLHA = ['#3f8f3c', '#58a83f', '#7fc248', '#2f7a3a']
const caixa = (x, y, z) => new T.BoxGeometry(x, y, z), cil = (a, b, h, n = 8) => new T.CylinderGeometry(a, b, h, n)

/** Coluna de rocha com arestas: anéis irregulares, mais estreita em cima, com tampa de relva. */
function rocha(r, h, s, { topo = .72, lados = 9, relva = true, torta = .12, base = -7 } = {}) {
  const q = sorteio(s), n = 5, an = [], dx = (q() - .5) * torta * h, dz = (q() - .5) * torta * h, raio = Array.from({ length: lados }, () => .8 + q() * .36)
  for (let j = 0; j <= n; j++) { const v = j / n, y = base + (h - base) * v, k = 1.12 - (1.12 - topo) * v ** .8 + (j === 2 ? .05 : 0); an.push(raio.map((e, i) => { const a = (i + (q() - .5) * .22) / lados * 2 * PI, l = r * k * (e + (q() - .5) * .07); return [sin(a) * l + dx * v, y + (j === n ? (q() - .5) * h * .07 : 0), cos(a) * l + dz * v] })) }
  const p = [], tri = (a, b, c) => p.push(...a, ...b, ...c); for (let j = 0; j < n; j++) for (let i = 0; i < lados; i++) { const k = (i + 1) % lados, a = an[j][i], b = an[j][k], c = an[j + 1][i], d = an[j + 1][k]; tri(a, b, d); tri(a, d, c) }
  const g = new T.BufferGeometry(), meio = [dx, h + r * .03, dz]; for (let i = 0; i < lados; i++) tri(an[n][i], an[n][(i + 1) % lados], meio); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals()
  const partes = [[g, PEDRA[s % 3]]]
  if (relva) { const t = []; const f = (e, y, k) => [dx + (e[0] - dx) * k, e[1] + y, dz + (e[2] - dz) * k], u = (a, b, c) => t.push(...a, ...b, ...c); for (let i = 0; i < lados; i++) { const a = an[n][i], b = an[n][(i + 1) % lados], q1 = r * (.1 + .13 * ((i * 7 + s) % 5) / 4), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; u(f(a, r * .07, 1.07), f(b, r * .07, 1.07), [dx, h + r * .17, dz]); u(f(a, r * .07, 1.07), f(m, -q1, 1.1), f(b, r * .07, 1.07)) } const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(t, 3)); gg.computeVertexNormals(); partes.push([gg, ERVA[s % 3]]) }
  return { partes, topo: [dx, h, dz] }
}
const bola = new T.IcosahedronGeometry(1, 2)
/** Copa em camadas, como almofadas: escuras em baixo, claras em cima. */
function copa(x, y, z, r, s, camadas = 3) {
  const q = sorteio(s), l = []; for (let c = 0; c < camadas; c++) { const v = c / max(1, camadas - 1), n = camadas === 1 ? 4 : 7 - c * 2, R = r * (1 - v * .62); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + q() * .8, d = R * .72; const e = r * (.42 - v * .08) * (.85 + q() * .3); l.push([mover(bola, x + sin(a) * d, y + v * r * .78, z + cos(a) * d, q() * 6, 0, 0, [e * 1.25, e * .62, e * 1.25]), FOLHA[c === 0 ? 3 : c === camadas - 1 ? 2 : i % 2]]) } } return l
}
function arvore(x, y, z, h, r, s) { const q = sorteio(s), t = (q() - .5) * .3; return [[mover(cil(h * .035, h * .07, h, 7), x + sin(t) * h * .45, y + h * .47, z, 0, 0, -t), '#6b4a3a'], [mover(cil(h * .02, h * .035, h * .4, 6), x + r * .25 + sin(t) * h * .7, y + h * .78, z, 0, 0, -.8), '#6b4a3a'], ...copa(x + sin(t) * h * .9, y + h, z, r, s + 1)] }
const cipo = (x, y, z, l, s) => [mover(new T.ConeGeometry(.42 + (s % 3) * .13, l, 5), x, y - l / 2, z, s, PI), s % 2 ? '#6fb245' : '#8cc751']
const moita = (x, y, z, r, s) => copa(x, y, z, r, s, 2)

function arco(partes) {
  // dois pés e uma ponte grossa, com o vão por onde o barco passa
  const [e, d] = [ILHAS[1], ILHAS[2]], cx = (e.x + d.x) / 2, cz = (e.z + d.z) / 2, L = hypot(d.x - e.x, d.z - e.z) / 2, ry = -Math.atan2(d.z - e.z, d.x - e.x), q = sorteio(5), f = new T.Shape(), ext = [[-L - 15, -7], [-L - 13, 10], [-L - 9, 30], [-L - 5, 41], [-L + 5, 47], [-8, 51], [9, 50], [L - 3, 46], [L + 6, 37], [L + 10, 21], [L + 14, -7]], int = [[L - 11, -7], [L - 12, 14], [L - 16, 26], [5, 34], [-7, 34], [-L + 14, 25], [-L + 11, 12], [-L + 11, -7]]
  ext.concat(int).forEach(([x, y], i) => (i ? f.lineTo(x, y) : f.moveTo(x, y))); f.closePath()
  let g = new T.ExtrudeGeometry(f, { depth: 15, steps: 3, bevelEnabled: true, bevelSize: 2.6, bevelThickness: 3.4, bevelSegments: 1 }); g.translate(0, 0, -7.5); const p = g.attributes.position, m = new Map(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(1)).join(); if (!m.has(k)) m.set(k, [(q() - .5) * 2.4, (q() - .5) * 1.8, (q() - .5) * 2.8]); const o = m.get(k); p.setXYZ(i, p.getX(i) + o[0], p.getY(i) + o[1], p.getZ(i) + o[2]) } g = facetar(g); partes.push([mover(g, cx, 0, cz, ry), '#8c9ec2'])
  // relva por cima da ponte, a pender
  for (let i = 0; i < 9; i++) { const u = -L - 2 + i * (2 * L + 4) / 8, y = 47.5 + 3 * cos(u / L * 1.3) - (abs(u) > L ? 6 : 0), x = cx + cos(ry) * u, z = cz - sin(ry) * u; partes.push([mover(facetar(new T.IcosahedronGeometry(1, 1)), x, y, z, i, 0, 0, [7.4, 2.3, 9.6]), ERVA[i % 3]]); if (i % 2) for (const s of [-1, 1]) partes.push(cipo(x + sin(ry) * s * 9.6, y + .6, z + cos(ry) * s * 9.6, 5 + (i * 3 % 5), i)) }
  partes.push(...arvore(cx - 11, 50, cz + 1, 7, 5, 12), ...moita(cx + 9, 51, cz, 3.2, 44))
  for (const [i, s] of [[e, -1], [d, 1]]) for (let k = 0; k < 4; k++) { const a = k * 1.7 + s, r = 2.6 + q() * 3.4, o = rocha(r, 2 + q() * 5, 30 + k + s * 7, { relva: k % 2 === 0, topo: .55, lados: 7 }); o.partes.forEach(([g, c]) => partes.push([mover(g, i.x + sin(a) * 13, 0, i.z + cos(a) * 13), c])) }
}
function jardim(partes) {
  const i = ILHAS[3], q = sorteio(9), o = rocha(i.r * .9, 13, 7, { topo: 1.02, lados: 15, torta: .03 }); o.partes.forEach(([g, c]) => partes.push([mover(g, i.x, 0, i.z), c]))
  const o2 = rocha(i.r * .5, 23, 22, { topo: .9, lados: 11, base: 6 }); o2.partes.forEach(([g, c]) => partes.push([mover(g, i.x - 3, 0, i.z + 4), c]))
  for (let k = 0; k < 34; k++) { const a = k / 34 * 2 * PI, r = i.r * (.93 + q() * .08); partes.push(cipo(i.x + sin(a) * r, 14.4, i.z + cos(a) * r, 4 + q() * 7, k)) }
  for (let k = 0; k < 11; k++) { const a = k * 2.4, r = i.r * (.55 + q() * .26); partes.push(...arvore(i.x + sin(a) * r, 14, i.z + cos(a) * r, 5 + q() * 4, 5 + q() * 2.6, 60 + k)) }
  for (let k = 0; k < 4; k++) { const a = k * 1.6 + .4; partes.push(...arvore(i.x - 3 + sin(a) * 7, 24, i.z + 4 + cos(a) * 7, 6 + q() * 4, 6 + q() * 2, 90 + k)) } for (let k = 0; k < 12; k++) { const a = q() * 6.28, r = i.r * (.5 + q() * .42); partes.push(...moita(i.x + sin(a) * r, 14.8, i.z + cos(a) * r, 1.8 + q() * 1.4, 120 + k)) }
}
function agulhas(partes) {
  [[4, 47, 14], [5, 35, 25], [6, 26, 36], [8, 40, 13], [9, 52, 24]].forEach(([n, h, s]) => { const i = ILHAS[n], o = rocha(i.r * .92, h, s, { topo: .5, lados: 8, torta: .14 }); o.partes.forEach(([g, c]) => partes.push([mover(g, i.x, 0, i.z), c])); const [x, y, z] = o.topo; partes.push(...moita(i.x + x, y + i.r * .13, i.z + z, i.r * .26, s)); if (n > 7) partes.push(...arvore(i.x + x + 2, y + 1.6, i.z + z, 6, 4.4, s)); const q = sorteio(s); for (let k = 0; k < 4; k++) { const a = k * 1.55 + q(), r = i.r * (.95 + q() * .1), f = rocha(2 + q() * 2.4, 3 + q() * 9, s + k, { relva: k < 2, topo: .5, lados: 6 }); f.partes.forEach(([g, c]) => partes.push([mover(g, i.x + sin(a) * r, 0, i.z + cos(a) * r), c])) } })
}
function farol(partes, luzes) {
  const i = ILHAS[7], o = rocha(i.r * .92, 9, 31, { topo: .86, lados: 12, torta: .02 }); o.partes.forEach(([g, c]) => partes.push([mover(g, i.x, 0, i.z), c])); const y = 9.8
  for (let k = 0; k < 5; k++) partes.push([mover(cil(3.5 - k * .32 - .32, 3.5 - k * .32, 4.6, 16), i.x, y + 2.3 + k * 4.6, i.z), k % 2 ? '#d4543e' : '#f6ead2'])
  partes.push([mover(cil(3.3, 2.6, .8, 16), i.x, y + 23.3, i.z), '#5b3f36'], [mover(cil(.12, .12, 3.4, 6), i.x + 1.7, y + 25, i.z), '#5b3f36'], [mover(new T.ConeGeometry(2.7, 2.6, 16), i.x, y + 28, i.z), '#d4543e'], [mover(cil(.5, .5, 1, 8), i.x, y + 29.4, i.z), '#f0c04a']); luzes.push([i.x, y + 25.2, i.z, 1.5])
  partes.push([mover(caixa(5, 3.4, 4), i.x + 7, y + 1.5, i.z - 2, .4), '#f2dfbd'], [mover(facetar(new T.ConeGeometry(4.3, 2.6, 4)), i.x + 7, y + 4.4, i.z - 2, .4 + PI / 4), '#b1523c'], ...arvore(i.x - 8, y - .3, i.z + 3, 6, 4, 77), ...moita(i.x + 2, y + .3, i.z + 9, 2.2, 78), ...moita(i.x - 4, y, i.z - 9, 2, 79))
}
function casa(partes, luzes, x, y, z, ry, w, d, h, parede, telha, s) {
  const p = (g, c, a, b, e, r = 0, rx = 0, rz = 0) => { const k = cos(ry), l = sin(ry); partes.push([mover(mover(g, a, b, e, r, rx, rz), x, y, z, ry), c]) }
  p(caixa(w, h, d), parede, 0, h / 2, 0); p(caixa(w + .3, .5, d + .3), '#8a8fa8', 0, .1, 0)
  for (const a of [-1, 1]) for (const b of [-1, 1]) p(caixa(.28, h, .28), '#6b4632', a * w / 2, h / 2, b * d / 2); p(caixa(w + .1, .24, .3), '#6b4632', 0, h * .58, d / 2); p(caixa(.3, .24, d + .1), '#6b4632', w / 2, h * .58, 0); p(caixa(.3, .24, d + .1), '#6b4632', -w / 2, h * .58, 0)
  const f = new T.Shape([new T.Vector2(-w / 2, 0), new T.Vector2(w / 2, 0), new T.Vector2(0, w * .48)]), e = new T.ExtrudeGeometry(f, { depth: d, bevelEnabled: false }); p(e, parede, 0, h, -d / 2)
  const agua = hypot(w / 2, w * .48) + .7, ang = Math.atan2(w * .48, w / 2); for (const a of [-1, 1]) for (let k = 0; k < 4; k++) p(caixa(agua / 4 + .16, .2, d + 1.3), k % 2 ? telha : new T.Color(telha).multiplyScalar(1.12).getStyle(), a * (cos(ang) * agua * (k + .5) / 4), h + w * .48 - sin(ang) * agua * (k + .5) / 4 + .2 - k * .03, 0, 0, 0, -a * ang)
  p(caixa(1.25, 2.1, .16), '#7c4a2e', -w * .16, 1.15, d / 2 + .05); p(caixa(1.5, .2, .4), '#e9d5a8', -w * .16, 2.35, d / 2 + .1)
  for (const [a, b] of [[w * .24, h * .4], [0, h + w * .16]]) { p(caixa(1.1, 1.05, .12), '#6b4632', a, b + .1, d / 2 + .05); const q = new T.Vector3(a, b + .1, d / 2 + .13).applyAxisAngle(new T.Vector3(0, 1, 0), ry); luzes.push([x + q.x, y + q.y, z + q.z, .42]) } p(caixa(.8, 1.9, .8), '#9b8f97', w * .27, h + w * .42, -d * .22)
}
function porto(partes, luzes) {
  const i = ILHAS[0], q = sorteio(21), t = new T.CircleGeometry(1, 56, 0, 2 * PI), alt = (x, z) => { const r = hypot(x, z) / i.r; return 5.2 * (1 - min(1, max(0, (r - .34) / .46))) ** 1.4 + 2.1 * max(0, 1 - r * r) - .75 }
  // praia que desce para o mar e relvado com casas
  const disco = (R, dy, c, n = 9) => { const p = [], F = (r, a) => { const k = R * r * (1 + .06 * sin(a * 3 + 1) + .03 * sin(a * 7)), x = sin(a) * k, z = cos(a) * k; return [i.x + x, alt(x, z) + dy, i.z + z] }; for (let j = 0; j < n; j++) for (let k = 0; k < 48; k++) { const a = k / 48 * 2 * PI, b = (k + 1) / 48 * 2 * PI, A = F(j / n, a), B = F(j / n, b), C = F((j + 1) / n, a), D = F((j + 1) / n, b); p.push(...A, ...C, ...D, ...A, ...D, ...B) } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); partes.push([g, c]) }
  disco(i.r * 1.04, 0, '#f0cf93', 12); disco(i.r * .73, .28, '#8cc04e', 9); disco(i.r * .5, .42, '#7bb347', 6)
  const em = (x, z) => [i.x + x, alt(x, z) + .3, i.z + z]; casa(partes, luzes, ...em(-9, 8), .35, 7, 6, 4, '#f3e2c2', '#c0573d', 1); casa(partes, luzes, ...em(5, 1), -.25, 6, 6.6, 4.4, '#e8cfa6', '#5a7fa8', 2); casa(partes, luzes, ...em(-17, -4), .7, 5.4, 5, 3.6, '#f1dccb', '#a2603b', 3)
  for (const [x, z, h, r, s] of [[15, 6, 7, 5, 1], [-22, 9, 6, 4.4, 2], [12, -10, 9, 6, 3], [-4, -12, 10, 6.4, 4], [22, -4, 6, 4.4, 5], [-14, -16, 8, 5.6, 6]]) partes.push(...arvore(...em(x, z), h, r, 200 + s)); for (let k = 0; k < 16; k++) { const a = q() * 6.28, r = i.r * (.42 + q() * .27); partes.push(...moita(...em(sin(a) * r, cos(a) * r), .9 + q() * .8, 230 + k)) }
  // cais de tábuas até à água funda
  const X = i.x + 8, z0 = i.z + 26, C = 27; for (let k = 0; k < 36; k++) partes.push([mover(caixa(3.1, .16, .64), X + (q() - .5) * .12, 1.5 + (q() - .5) * .05, z0 + k * C / 36, (q() - .5) * .03), k % 3 ? '#a4714a' : '#8e5f3d']); for (let k = 0; k < 7; k++) for (const s of [-1, 1]) partes.push([mover(cil(.17, .2, 6.2, 7), X + s * 1.5, -.7, z0 + 1 + k * (C - 2) / 6), '#6a4532'])
  for (const [x, z] of [[.9, 23], [-1, 24.6], [.8, 15]]) partes.push([mover(cil(.42, .36, 1, 10), X + x, 2.1, z0 + z), '#8b5a38'], [mover(cil(.45, .45, .1, 10), X + x, 2.3, z0 + z), '#4f4a52']); partes.push([mover(cil(.07, .09, 3.4, 6), X - 1.35, 3.1, z0 + C - .6), '#6a4532'], [mover(caixa(.9, .08, .08), X - 1, 4.7, z0 + C - .6), '#6a4532']); luzes.push([X - .6, 4.35, z0 + C - .6, .3])
  for (const s of [1, 2]) partes.push([mover(new T.SphereGeometry(.34, 10, 8), X + 1.7, 1.2 - s * .1, z0 + 8 * s + 2), s % 2 ? '#e2573c' : '#f4e7cc'])
}
export function criarIlhas(cena) {
  const luzes = [], m = tinta(0xffffff, { cores: true, pincel: .26, escala: .043 }), l = [porto, arco, jardim, agulhas, farol].map((f) => { const p = []; f(p, luzes); const o = new T.Mesh(juntar(p), m); o.receiveShadow = true; cena.add(o); return o })
  // janelas e lanternas acendem ao fim da tarde
  const g = juntar(luzes.map(([x, y, z, r]) => [mover(r > 1 ? new T.CylinderGeometry(r, r, 3, 12) : new T.IcosahedronGeometry(r, 1), x, y, z, 0, 0, 0, r > .4 && r < 1 ? [1, 1, .42] : 1), 0xffffff])), luz = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0xffd27a })); cena.add(luz)
  const halo = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(luzes.flatMap(([x, y, z]) => [x, y, z]), 3)).setAttribute('tam', new T.Float32BufferAttribute(luzes.map((k) => k[3] * 9), 1)), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { f: { value: 0 } }, vertexShader: 'attribute float tam; void main(){ vec4 v=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; gl_PointSize=clamp(tam*700./-v.z,2.,260.); }', fragmentShader: 'uniform float f; void main(){ float r=length(gl_PointCoord*2.-1.); gl_FragColor=vec4(1.,.6,.25,pow(max(0.,1.-r),2.2)*f); }' })); cena.add(halo)
  const dia = new T.Color('#5f7da0'), noite = new T.Color('#ffd98a'); return { malhas: l, atualizar(tarde) { luz.material.color.copy(dia).lerp(noite, .2 + .8 * tarde); halo.material.uniforms.f.value = tarde * .55 } }
}
