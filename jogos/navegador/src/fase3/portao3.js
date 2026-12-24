// Portão do Santuário: uma vieira de bronze partida em duas folhas que correm para dentro do muro,
// friso de pastilhas e quatro lampiões de concha que iluminam a fachada.
import * as T from 'three'
import { PORTAO } from './plano.js'
import { mergeGeometries as juntar } from 'three/addons/utils/BufferGeometryUtils.js'
import { criarMatBronze } from './lugares/base3.js'
import { friso } from './sala3.js'
const { PI, sin, cos, min } = Math, L = PORTAO.meia, H = PORTAO.alto

function folha(lado) { // desenhada de x = 0 (meio) para fora; lado -1 espelha
  const g = [], poe = (q, x, y, z, rz = 0) => { q = q.index ? q.toNonIndexed() : q; g.push(q.applyMatrix4(new T.Matrix4().makeRotationZ(rz)).translate(x, y, z)) }, caixa = (w, h, d, x, y, z, rz) => poe(new T.BoxGeometry(w, h, d), x, y, z, rz)
  caixa(L, H, .12, L / 2, H / 2, 0); for (const [w, h, x, y] of [[L, .24, L / 2, .12], [L, .24, L / 2, H - .12], [.2, H, L - .1, H / 2], [.13, H, .065, H / 2]]) caixa(w, h, .13, x, y, .10)
  // costelas da vieira, gordas ao meio, e as bordas em onda
  const cy = .62, n = 6; for (let i = 0; i < n; i++) { const a = PI / 2 - (i + .5) / n * PI / 2 * .94, c = min((L - .3) / Math.max(.01, cos(a)), (H - 1.05) / Math.max(.01, sin(a)), 3.25), s = new T.SphereGeometry(1, 12, 10); s.scale(c / 2, .052 * c + .06, .17); poe(s, cos(a) * (c / 2 + .16), cy + sin(a) * (c / 2 + .16), .06, a); poe(new T.SphereGeometry(.075, 10, 8), cos(a) * (c + .20), cy + sin(a) * (c + .20), .09) }
  const arco = new T.TorusGeometry(.42, .075, 8, 18, PI / 2); poe(arco, 0, cy - .02, .13); const mio = new T.SphereGeometry(.30, 14, 10, 0, PI).rotateY(0).scale(1, 1, .7); if (lado > 0) poe(mio, 0, cy, .06); for (let y = .55; y < H - .3; y += .55) poe(new T.SphereGeometry(.05, 8, 6), L - .1, y, .17)
  // argola
  poe(new T.TorusGeometry(.20, .035, 8, 22), .42, 2.05, .27); poe(new T.SphereGeometry(.07, 10, 8), .42, 2.27, .22)
  const r = juntar(g); if (lado < 0) { r.scale(-1, 1, 1); const p = r.attributes.position.array, m = r.attributes.normal.array; for (const a of [p, m]) for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t } } return r
}
export function criarPortao(M) {
  const grupo = new T.Group(), mat = criarMatBronze(T); mat.color.set(0xb98a4c); const folhas = [-1, 1].map((l) => { const o = new T.Mesh(folha(l), mat); o.position.set(0, PORTAO.chao, PORTAO.z - .42); o.castShadow = o.receiveShadow = true; grupo.add(o); return o }), luzes = []
  const mf = friso(M, -7.75, -6.55), f = new T.Mesh(new T.PlaneGeometry(26, 1.2), mf); f.position.set(0, -7.15, PORTAO.z + .04); f.receiveShadow = true; grupo.add(f)
  const vidro = new T.MeshStandardMaterial({ color: 0x5a3208, emissive: 0xffa838, emissiveIntensity: 2.6, roughness: .3 }), globo = new T.SphereGeometry(.21, 16, 12), aro = juntar([0, 1, 2].map((i) => new T.TorusGeometry(.25, .022, 6, 20).rotateY(i * PI / 3).toNonIndexed()).concat(new T.CylinderGeometry(.03, .03, .8, 6).translate(0, .62, 0).toNonIndexed(), new T.CylinderGeometry(.04, .04, .7, 6).rotateX(PI / 2).translate(0, 1, -.3).toNonIndexed()))
  for (const x of [-10.4, -5.95, 5.95, 10.4]) { const a = new T.Mesh(globo, vidro), b = new T.Mesh(aro, mat); for (const o of [a, b]) { o.position.set(x, -10.3, PORTAO.z + .75); grupo.add(o) } luzes.push({ x, y: -10.3, z: PORTAO.z + 1.6, cor: 0xffb050, forca: 4 }) }
  return { grupo, luzes, atualizar(t, jogo) { const a = jogo.portao, s = a * a * (3 - 2 * a); folhas.forEach((o, i) => { o.position.x = (i ? 1 : -1) * s * (L - .04) + (a > 0 && a < 1 ? sin(t * 55) * .006 : 0) }) } }
}
