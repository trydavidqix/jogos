// A mata da fase 2: Bosque de Âmbar. Peças da fase 1 com outro mapa, copas douradas entre as verdes
// e resina a escorrer nos troncos.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import * as P from './plano.js'
import { vestir } from '../fase1/materiais.js'
import { Copa, Tapete, conifera, erva, flor, folhosa, gigante, samambaia, sorte, tubo, usarPlano } from '../fase1/mata.js'

const { PI, sin, cos, min, max, hypot, abs, exp } = Math
const V = (x, y, z) => new T.Vector3(x, y, z), mistura = (a, b, t) => a + (b - a) * t
const longeDe = (lista, x, z, folga) => !lista.some((o) => hypot(o.x - x, o.z - z) < (o.r ?? 1) + folga)

/** Chão: [trilha, seixo e lama, rocha, musgo]. */
export const pintaChao = (x, z, h, plano) => {
  const g = P.naGruta(x, z), dentro = z < P.PLANALTO.z + 1 && g.d < g.l + 1.4, r = P.perto(P.RIACHO, x, z)
  const agua = z > P.PLANALTO.z - 1 ? max(P.suave(P.larguraRiacho(r.t) + 1.5, P.larguraRiacho(r.t) - .2, r.d), P.suave(1.16, 1.0, P.naLagoa(x, z))) : P.suave(P.CASCATA.largura * .5 + 1.4, P.CASCATA.largura * .5, abs(x - P.ribeiro(z)))
  const clareira = P.suave(P.CLAREIRA.r * .8, P.CLAREIRA.r * .35, hypot(x - P.CLAREIRA.x, z - P.CLAREIRA.z)), pes = P.suave(P.TOCO.r + 3, P.TOCO.r, hypot(x - P.TOCO.x, z - P.TOCO.z)) * .4
  if (dentro) return [0, .62 + .3 * P.suave(-.2, .4, P.ondas(x * .3, z * .3)), P.suave(.84, .66, plano), 0]
  return [max(P.trilha(x, z), clareira * .75, pes), max(agua, P.suave(1.3, .2, h) * P.suave(-24, -34, x)), P.suave(.80, .60, plano), P.suave(-.35, .45, P.ondas(x * .13 + 3, z * .13))]
}

export async function criarMata2(cena, M) {
  usarPlano({ ...P, LIMITE: 70, ALDEIA: P.CLAREIRA })
  const gl = new GLTFLoader(), [pl, pd] = await Promise.all([gl.loadAsync('fase1/plantas.glb'), gl.loadAsync('fase1/pedras.glb')])
  const grupo = new T.Group(); cena.add(grupo); const colisores = [], R = sorte(73)
  const junta = (g, m, sombra = true) => { const x = new T.Mesh(g, m); x.castShadow = sombra; x.receiveShadow = true; grupo.add(x); return x }
  const inst = (g, m, ms, sombra = true, onde = grupo) => { if (!ms.length) return; const x = new T.InstancedMesh(g, m, ms.length); ms.forEach((q, i) => x.setMatrixAt(i, q)); x.castShadow = sombra; x.receiveShadow = true; x.computeBoundingSphere(); onde.add(x) }
  const mt = (x, y, z, s = 1, ry = 0, rx = 0, rz = 0) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), typeof s === 'number' ? V(s, s, s) : s)
  const tinge = (m, r, g, b, o) => { const n = m.clone(); n.color.setRGB(r, g, b); return vestir(n, { vento: .11, alto: 14, luzPassa: 1.0, cartao: true, raso: true, ...o }) }
  const copas = [M.copa, tinge(M.copa, 2.5, 1.12, .20), tinge(M.copa, 2.4, .62, .14)], resina = new T.MeshStandardMaterial({ color: 0xd8761a, emissive: 0xff7a14, emissiveIntensity: .55, roughness: .12 })

  // ---- gigantes, com copas de cor alternada e resina
  const troncos = [], folhas = copas.map(() => new Copa()), hera = new Copa(), gotas = []
  P.GIGANTES.forEach((g, qual) => {
    const alt = 24 + g.r * 6, y = P.altura(g.x, g.z), copa = folhas[[1, 0, 2, 1, 0][qual % 5]]; troncos.push(gigante(g, alt, R)); const centro = V(g.x, y + alt * .62, g.z)
    for (let i = 0; i < 46; i++) { const k = (i + R()) / 46, h = mistura(y + 8.5, y + alt, k ** .85), a = i * 2.399 + R(), e = mistura(4.6, 1.8, k) * mistura(.75, 1.2, R()), r = g.r * .8 * (1 - .80 * k ** 1.5); copa.ramo(V(g.x + cos(a) * r, h, g.z + sin(a) * r), V(cos(a), mistura(.12, .6, k) - R() * .3, sin(a)).normalize(), e, 2, centro, R, .34, (R() - .5) * .9) }
    for (let i = 0; i < 4; i++) { const a = R() * 2 * PI, h = y + mistura(5, 10, R()), r = g.r * .78, o = V(g.x + cos(a) * r, h, g.z + sin(a) * r), e = V(o.x + cos(a) * 3.6, h + 2, o.z + sin(a) * 3.6); troncos.push(tubo([o, o.clone().lerp(e, .5).add(V(0, .5, 0)), e], [g.r * .13, g.r * .08, .02], 6, .08, R)) }
    const casca = (h) => g.r * (.86 * (1 - .80 * (h / alt) ** .68) + .10 * exp(-h / (.8 * g.r)))
    for (let i = 0; i < 7; i++) { // fio de resina que engrossa e acaba em gota
      const a = R() * 2 * PI, h = mistura(2.2, 5.5, R()), l = mistura(.7, 1.9, R()), n = 5, pts = []
      for (let k = 0; k <= n; k++) { const hh = h - l * k / n, q = casca(hh) + .015, aa = a + .05 * sin(k * 1.7 + i); pts.push(V(g.x + cos(aa) * q, y + hh, g.z + sin(aa) * q)) }
      const e = mistura(.025, .06, R()); gotas.push(tubo(pts, [.008, e * .7, e * .55, e * .8, e * 1.7, .01], 7, 0, R))
    }
    for (let i = 0; i < 4; i++) { const a = R() * 2 * PI, h = mistura(4, 8, R()), l = mistura(3, 5, R()), b = hera.p.length / 3; for (let k = 0; k <= 5; k++) for (const s of [-1, 1]) { const yy = h - l * k / 5, q = g.r * (.95 + .35 * exp(-yy / g.r)) + .10, aa = a + s * .32 / g.r; hera.p.push(g.x + cos(aa) * q, y + yy, g.z + sin(aa) * q); hera.n.push(cos(aa), .3, sin(aa)); hera.u.push(s * .5 + .5, 1 - k / 5) } for (let k = 0; k < 5; k++) { const e = b + k * 2; hera.i.push(e, e + 1, e + 2, e + 1, e + 3, e + 2) } }
  })
  junta(mergeGeometries(troncos), M.cedro); folhas.forEach((c, i) => c.p.length && junta(c.geometria(), copas[i])); junta(hera.geometria(), M.hera, false); junta(mergeGeometries(gotas), resina, false)

  // ---- floresta
  const tipos = [conifera(R, 23, .42, .30, 74, 3.5), conifera(R, 18, .32, .20, 66, 2.9), conifera(R, 27, .52, .38, 78, 3.8), conifera(R, 9, .13, .05, 44, 1.9)], fol = [folhosa(R, 6.8, 1, 24), folhosa(R, 8.2, 0, 26), folhosa(R, 5.6, 1, 22)], postos = []
  const ms = tipos.map(() => [[], [], []]), mf = fol.map(() => [[], []])
  const seco = (x, z, folga) => z > P.PLANALTO.z - 1 ? P.perto(P.RIACHO, x, z).d > folga + 1.6 && P.naLagoa(x, z) > 1.12 + folga * .05 : abs(x - P.ribeiro(z)) > 4.5
  const livre = (x, z, folga) => P.distTrilha(x, z) > folga && seco(x, z, folga) && hypot(x - P.CLAREIRA.x, z - P.CLAREIRA.z) > P.CLAREIRA.r + 1.5 && longeDe(P.GIGANTES, x, z, 2.4) && longeDe([P.TOCO], x, z, 3) && longeDe(P.COGUMELOS, x, z, 1.6) && longeDe(P.LANTERNAS, x, z, 1.6) && longeDe([P.MIRANTE], x, z, 3) && P.naGruta(x, z).d > P.naGruta(x, z).l + 1.8 && abs(z - P.PLANALTO.z) > 2.2
  const cabe = (x, z, d) => !postos.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < d * d)
  for (let i = 0; i < 9000 && postos.length < 600; i++) {
    const x = mistura(-42, 66, R()), z = mistura(-92, 80, R()), L = P.LIMITES, fora = max(z - L.z1, x - L.x1 + 8, L.z0 - z), y = P.altura(x, z); if (y < 1.1 || (x < -30 && R() < .6)) continue
    if (fora < -7 && (R() > .11 || !livre(x, z, 3.2))) continue; if (fora < 2 && !livre(x, z, 2.4)) continue; if (!cabe(x, z, fora > 0 ? 2.7 : 3.6)) continue
    const k = R() < .16 ? 3 : R() * 3 | 0, s = mistura(.8, 1.22, R()), tom = P.ondas(x * .05 + 40, z * .05) + (R() - .5) * .5; postos.push({ x, z }); ms[k][tom > .10 ? 1 : tom > -.12 && R() < .4 ? 2 : 0].push(mt(x, y, z, V(s, s * mistura(.92, 1.12, R()), s), R() * 6.28, (R() - .5) * .05, (R() - .5) * .05)); if (fora < 6) colisores.push({ x, z, r: [.5, .4, .6, .22][k] * s, y0: y - 1, y1: y + 14 })
  }
  tipos.forEach((t, i) => { inst(t.tronco, M.tronco, ms[i].flat()); ms[i].forEach((l, c) => inst(t.copa, copas[c], l)) })
  let quantas = 0
  for (let i = 0; i < 900 && quantas < 38; i++) { const x = mistura(-30, 30, R()), z = mistura(-39, 60, R()); if (!livre(x, z, 1.7) || !cabe(x, z, 4.2) || P.altura(x, z) < 1.2) continue; const y = P.altura(x, z), s = mistura(.85, 1.2, R()); postos.push({ x, z }); mf[quantas % 3][R() < .86 ? 1 : 0].push(mt(x, y, z, s, R() * 6.28)); colisores.push({ x, z, r: .24 * s, y0: y - 1, y1: y + 5 }); quantas++ }
  fol.forEach((t, i) => { inst(t.tronco, M.tronco, mf[i].flat()); mf[i].forEach((l, c) => inst(t.copa, copas[c], l)) })

  // ---- pedras
  const pecas = {}; pd.scene.updateMatrixWorld(true); pd.scene.traverse((o) => { if (o.isMesh) { const g = o.geometry.clone().applyMatrix4(o.matrixWorld), n = o.parent && !o.parent.isScene && o.parent.name && o.parent !== pd.scene ? o.parent.name : o.name; (pecas[n] ??= []).push({ g, m: o.material }) } })
  const mr = Object.fromEntries(Object.keys(pecas).map((k) => [k, []])), mg = Object.fromEntries(Object.keys(pecas).map((k) => [k, []])), daGruta = new T.Group(), rochas = Object.keys(pecas).filter((n) => n.startsWith('rocha')), lajes = Object.keys(pecas).filter((n) => n.startsWith('laje')), caixa = (n) => { const g = pecas[n][0].g; g.boundingBox ?? g.computeBoundingBox(); return g.boundingBox }
  const pedra = (lista, x, z, s, enterra = .3, col = true, yy = null) => { const n = lista[R() * lista.length | 0], b = caixa(n), h = (b.max.y - b.min.y) * s, y = (yy ?? P.altura(x, z)) - h * enterra; (yy === P.GRUTA.chao ? mg : mr)[n].push(mt(x, y, z, s, R() * 6.28, (R() - .5) * .35, (R() - .5) * .35)); if (col && h * (1 - enterra) > .28) colisores.push({ x, z, r: min(b.max.x - b.min.x, b.max.z - b.min.z) * s * .40, y0: y - 1, y1: y + h * .86 }) }
  const passagem = (x, z) => P.distTrilha(x, z) < 1.9 || !longeDe(P.PEDRAS, x, z, .9) || !longeDe(P.NENUFARES, x, z, .9)
  for (let k = 0; k < 2; k++) for (let t = .02; t < .9; t += .0095 * mistura(.8, 1.35, R())) { // margens do riacho
    const n = P.RIACHO.length - 1, i = min(n - 1, t * n | 0), u = t * n - i, [ax, az] = P.RIACHO[i], [bx, bz] = P.RIACHO[i + 1], l = hypot(bx - ax, bz - az), lado = k ? 1 : -1, d = P.larguraRiacho(t) + mistura(-.75, .3, R()), x = ax + (bx - ax) * u - (bz - az) / l * lado * d, z = az + (bz - az) * u + (bx - ax) / l * lado * d
    if (passagem(x, z) || P.naLagoa(x, z) < 1.05 || z < P.PLANALTO.z + 1.8) continue
    pedra(R() < .7 ? lajes : rochas, x, z, mistura(.45, 1.15, R()), mistura(.3, .5, R())); if (R() < .6) pedra(lajes, x + R() - .5, z + R() - .5, mistura(.2, .42, R()), .4, false)
  }
  for (let a = 0; a < 2 * PI; a += mistura(.05, .10, R())) { const q = mistura(1.0, 1.1, R()), x = P.LAGOA.x + cos(a) * P.LAGOA.rx * q, z = P.LAGOA.z + sin(a) * P.LAGOA.rz * q; if (!passagem(x, z) && P.perto(P.RIACHO, x, z).d > 2.4) pedra(R() < .75 ? lajes : rochas, x, z, mistura(.35, 1.1, R()), .4) }
  for (let x = -38; x < 48; x += mistura(1.3, 2.1, R())) { if (abs(x - P.CASCATA.x) < P.CASCATA.largura * .5 + .9) continue // encosta do planalto
    for (let c = 0; c < 5; c++) pedra(rochas, x + R() - .5, P.PLANALTO.z + P.ruido(x * .16, 8) + mistura(.4, 1.5, R()) - c * .42, mistura(1, 1.7, R()), .25, false, 2 + c * 1.75 + R() * .5) }
  for (const s of [-1, 1]) for (let i = 0; i < 13; i++) pedra(rochas, P.CASCATA.x + s * (P.CASCATA.largura * .5 + 1 + R() * .7), P.CASCATA.z + mistura(-.6, 2.4, R()), mistura(.8, 1.5, R()), .2, false, 1.6 + i * .74)
  for (let i = 0; i < 120; i++) { const x = mistura(-32, 38, R()), z = mistura(-39, 60, R()); if (livre(x, z, 1.9) && P.altura(x, z) > .7) pedra(R() < .5 ? lajes : rochas, x, z, mistura(.35, 1.25, R() ** 1.5), .32) }
  P.PEDRAS.forEach((p) => { const n = 'laje8' in pecas ? 'laje8' : lajes[0], b = caixa(n), s = p.r * 2.1 / (b.max.x - b.min.x); mr[n].push(mt(p.x, p.y - (b.max.y - b.min.y) * s * 1.25, p.z, V(s, s * 1.32, s * 1.2), p.x * 9)) })
  for (const [x, z, a, s] of [[-14.5, 43.5, .5, 1.1], [10.5, 30, 2.2, 1], [-9, 23, 1.1, .8], [9, -16.5, .2, 1.2], [-19, -20, 2.6, 1]]) { const y = P.altura(x, z); mr.tronco?.push(mt(x, y - .22 * s, z, s, a)); for (const k of [-1.2, 0, 1.2]) colisores.push({ x: x + cos(a) * k * s, z: z - sin(a) * k * s, r: .42 * s, y0: y - 1, y1: y + .62 * s }) }
  // pé das paredes da gruta: montes de pedra, seixos e fetos onde ainda chega claridade
  const fetosG = [], nG = P.GRUTA.linha.length - 1
  for (const lado of [-1, 1]) for (let t = .03; t < .95; t += .0062 * mistura(.6, 1.4, R())) {
    let i = 0, resto = 0; { const tr = []; let tot = 0; for (let k = 0; k < nG; k++) { const [ax, az] = P.GRUTA.linha[k], [bx, bz] = P.GRUTA.linha[k + 1]; tr.push(hypot(bx - ax, bz - az)); tot += tr[k] } resto = t * tot; while (i < nG - 1 && resto > tr[i]) resto -= tr[i++]; resto /= tr[i] }
    const [ax, az] = P.GRUTA.linha[i], [bx, bz] = P.GRUTA.linha[i + 1], c = hypot(bx - ax, bz - az), px = ax + (bx - ax) * resto, pz = az + (bz - az) * resto, l0 = P.naGruta(px, pz).l
    const poe = (folga) => { const d = l0 + folga; return [px - (bz - az) / c * lado * d, pz + (bx - ax) / c * lado * d] }
    const cabeG = (x, z) => { const g = P.naGruta(x, z); return z < P.PLANALTO.z - 1.5 && g.d > g.l - 1 && (x < P.FENDA.x0 - .6 || x > P.FENDA.x1 + .6) && hypot(x - P.RODA.x, z - P.RODA.z) > 2.2 }
    const monte = P.ruido(px * .35 + lado * 9, pz * .35)
    let [x, z] = poe(mistura(.35, .8, R())); if (cabeG(x, z) && monte > -.25) pedra(R() < .6 ? rochas : lajes, x, z, mistura(.35, .95, R()) * (monte > .2 ? 1.25 : 1), .3, false, P.GRUTA.chao);
    [x, z] = poe(mistura(-.55, .3, R())); if (cabeG(x, z) && R() < .75) pedra(lajes, x, z, mistura(.10, .28, R()), .35, false, P.GRUTA.chao)
    const claro = max(P.suave(.30, .05, t), P.suave(.80, .95, t)); [x, z] = poe(mistura(-.1, .5, R())); if (cabeG(x, z) && R() < .12 + claro * .75) fetosG.push(mt(x, P.GRUTA.chao, z, mistura(.7, 1.5, R()), R() * 6.28))
  }
  const vistas = new Set()
  for (const n in mr) for (const { g, m } of pecas[n]) if (mr[n].length + mg[n].length) { if (!vistas.has(m)) { vistas.add(m); m.roughness = .88; m.metalness = 0; m.metalnessMap = null; if (n.startsWith('rocha')) m.color.set(0x9a948a); vestir(m, { musgo: n.startsWith('tro') || n.startsWith('toco') ? { cima: .9, ruido: 1.3, norte: .2, de: .5 } : { cima: 1.05, ruido: 1.5, norte: .25, de: .50 } }) } inst(g, m, mr[n]); inst(g, m, mg[n], false, daGruta) }
  grupo.add(daGruta)

  // ---- raízes que saem do chão junto às gigantes do caminho
  const rc = []; for (const g of P.GIGANTES) if (P.distTrilha(g.x, g.z) < 9) for (let i = 0; i < 6; i++) { const a = R() * 2 * PI, l = mistura(2.4, 4.6, R()), pts = []; for (let k = 0; k <= 5; k++) { const t = k / 5, d = g.r * .8 + t * l, aa = a + sin(t * 3 + i) * .28, x = g.x + cos(aa) * d, z = g.z + sin(aa) * d; pts.push(V(x, P.altura(x, z) + mistura(.10, -.12, t) + .03 * sin(k * 2), z)) } rc.push(tubo(pts, [g.r * .17, g.r * .10, .04], 7, .1, R)) }
  junta(mergeGeometries(rc), M.cedro)

  // ---- tapete de plantas
  const pt = {}, mv = new Map(); pl.scene.updateMatrixWorld(true)
  pl.scene.traverse((o) => { if (o.isMesh) { pt[o.name] = o.geometry.clone().applyMatrix4(o.matrixWorld); mv.set(o.name, o.material) } })
  const verde = (nome, o) => { const m = mv.get(nome); m.side = T.DoubleSide; m.roughness = .7; m.metalness = 0; m.alphaTest = m.alphaMode === 'OPAQUE' ? 0 : .4; m.transparent = false; m.depthWrite = true; m.color.set(o.cor ?? 0xffffff); return vestir(m, { luzPassa: .8, foge: true, pe: .30, varia: .8, raso: true, ...o }) }
  const tap = new Tapete(cena), Q = P.ondas
  const solo = (x, z) => {
    if (P.altura(x, z) < .55 || P.agua(x, z) !== null) return 0
    const g = P.naGruta(x, z); if (z < P.PLANALTO.z + 1.2 && g.d < g.l + 1.6) return 0
    if (!longeDe(P.GIGANTES, x, z, .05) || !longeDe([P.TOCO], x, z, .2) || !longeDe(P.PEDRAS, x, z, 0)) return 0
    const ka = hypot(x - P.CLAREIRA.x, z - P.CLAREIRA.z); return P.suave(.75, 1.7, P.distTrilha(x, z) + Q(x * .5, z * .5) * .5) * (.45 + .55 * P.suave(3, P.CLAREIRA.r, ka + Q(x * .4, z * .4) * 1.5)) }
  const cache = new Map(), S = (x, z) => { const k = Math.round(x * 3) * 4096 + Math.round(z * 3); let v = cache.get(k); if (v === undefined) cache.set(k, v = solo(x, z)); return v }
  const mancha = (x, z, f, d, a, b) => P.suave(a, b, Q(x * f + d, z * f - d)), beira = (x, z) => z > P.PLANALTO.z ? max(P.suave(4.5, 1.2, P.perto(P.RIACHO, x, z).d - 2.6), P.suave(1.4, 1.08, P.naLagoa(x, z))) : 0
  const g = (...n) => n.map((k) => pt[k]).filter(Boolean)
  tap.tipo(g('trevo1', 'trevo2', 'trevo3', 'trevoflor'), verde('trevo1', { alto: .06, some: [9, 15], pe: .35 }), 15, 5, (x, z) => S(x, z) * mancha(x, z, .3, 2, -.45, .1), [2.8, 4.8], 1, { inclina: 1 })
  tap.tipo(g('relva1', 'relva2'), verde('relva1', { alto: .17, some: [15, 24], vento: .02, cor: 0xf0e09a }), 24, .5, (x, z) => S(x, z) * (.35 + .65 * mancha(x, z, .22, 11, -.35, .25)), [1.1, 2.1], 2)
  tap.tipo(g('capim1', 'capim2'), verde('capim1', { alto: .25, some: [17, 27], vento: .035, cor: 0xffd98a }), 27, .55, (x, z) => S(x, z) * (.25 + .75 * mancha(x, z, .17, 31, -.1, .3)), [1.0, 1.9], 3)
  tap.tipo(g('mato1', 'mato2'), verde('mato1', { alto: .10, some: [13, 20] }), 20, 1.2, (x, z) => S(x, z) * (.3 + .7 * mancha(x, z, .2, 61, -.1, .3)), [1.2, 2.2], 5)
  tap.tipo(g('dente1', 'dente2'), verde('dente1', { alto: .16, some: [11, 17] }), 17, .4, (x, z) => S(x, z) * mancha(x, z, .15, 71, -.05, .3), [1, 1.6], 6)
  tap.tipo(g('lingua1', 'lingua2'), verde('lingua1', { alto: .3, some: [24, 36], vento: .012 }), 36, .36, (x, z) => S(x, z) * (.3 + .7 * beira(x, z)), [.8, 1.35], 7)
  tap.tipo(g('lirio1', 'lirio2', 'lirio3'), verde('lirio1', { alto: .27, some: [18, 28], vento: .015 }), 28, .45, (x, z) => S(x, z) * max(beira(x, z), .4 * mancha(x, z, .12, 83, .1, .35)), [1.5, 2.6], 8)
  tap.tipo(g('urtiga1', 'urtiga2'), verde('urtiga1', { alto: .22, some: [16, 25], vento: .012 }), 25, .45, (x, z) => S(x, z) * mancha(x, z, .16, 107, 0, .3), [1.4, 2.6], 10)
  const Rs = sorte(9), feto = vestir(M.samambaia.clone(), { vento: .035, alto: .5, some: [30, 44], luzPassa: .85, foge: true, pe: .22, varia: .6, cartao: true, raso: true }); feto.color.setRGB(1.25, .98, .42)
  for (const m of [M.samambaia, feto, M.hera, ...copas]) m.alphaToCoverage = true
  tap.tipo([samambaia(Rs, 11, .62), samambaia(Rs, 9, .50)], M.samambaia, 44, .85, (x, z) => S(x, z) * max(beira(x, z) * .8, .22 + .78 * mancha(x, z, .11, 5, -.30, .15)), [.95, 1.9], 11, { sombra: true })
  inst(samambaia(sorte(31), 11, .62), M.samambaia, fetosG, false, daGruta)
  tap.tipo([samambaia(Rs, 13, .78)], feto, 44, .45, (x, z) => S(x, z) * mancha(x, z, .10, 55, -.1, .25), [.95, 1.8], 16, { sombra: true })
  const mErva = vestir(new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, side: T.DoubleSide, color: new T.Color(1.35, 1.0, .72) }), { luzPassa: .9, foge: true, alto: .26, some: [20, 32], vento: .035, pe: .45, varia: .8, cartao: true, raso: true })
  tap.tipo([erva(Rs, 20, .26, .0065), erva(Rs, 16, .34, .0075), erva(Rs, 22, .18, .006)], mErva, 32, 16, (x, z) => S(x, z) * (.30 + .70 * mancha(x, z, .19, 23, -.35, .2)), [.8, 1.55], 15)
  const mFlor = vestir(new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, side: T.DoubleSide }), { luzPassa: .7, foge: true, alto: .5, some: [22, 34], vento: .03, raso: true })
  tap.tipo([flor('margarida', Rs), flor('margarida', Rs)], mFlor, 34, .28, (x, z) => S(x, z) * mancha(x, z, .13, 17, .02, .3), [.9, 1.4], 12)
  tap.tipo([flor('papoila', Rs), flor('papoila', Rs)], mFlor, 34, .40, (x, z) => S(x, z) * mancha(x, z, .12, 139, 0, .28), [.9, 1.5], 14)

  // ---- a floresta que brota: onda de flores a partir do cristal
  const ub = { raio: { value: 0 }, t: { value: 0 } }, brota = new T.Group(), cx = P.CRISTAL.x, cz = P.CRISTAL.z; brota.visible = false; cena.add(brota)
  for (const [tipo, quantas, dia] of [['margarida', 420, 26], ['papoila', 420, 26], ['tremoco', 260, 24]]) {
    const lista = []; for (let i = 0; i < quantas * 6 && lista.length < quantas; i++) { const a = R() * 2 * PI, d = dia * Math.sqrt(R()), x = cx + cos(a) * d, z = cz + sin(a) * d; if (d < P.TOCO.r - .5) { if (hypot(x - cx, z - cz) > 1.1 && hypot(x - P.TOCO.x, z - P.TOCO.z) < P.TOCO.r - .4) lista.push(mt(x, P.TOCO.y, z, mistura(1, 1.5, R()), R() * 6.28)) } else if (S(x, z) > .3) lista.push(mt(x, P.altura(x, z) - .02, z, mistura(1.4, 2.3, R()), R() * 6.28)) }
    const m = mFlor.clone(); vestir(m, { luzPassa: .8, foge: true, alto: .5, vento: .04, raso: true }); const antes = m.onBeforeCompile; m.customProgramCacheKey = () => 'brota'
    m.onBeforeCompile = (s) => { antes(s); s.uniforms.raioB = ub.raio; s.vertexShader = s.vertexShader.replace('void main() {', 'uniform float raioB;\nvoid main() {').replace('#include <begin_vertex>', `#include <begin_vertex>\n { float d = distance((modelMatrix*instanceMatrix)[3].xz, vec2(${cx.toFixed(2)},${cz.toFixed(2)})), k = clamp((raioB-d)*.28,0.,1.); transformed *= k*(1.+.55*sin(k*3.1416)); }`) }
    const g = flor(tipo, sorte(77)), x = new T.InstancedMesh(g, m, lista.length); lista.forEach((q, i) => x.setMatrixAt(i, q)); x.receiveShadow = true; x.computeBoundingSphere(); brota.add(x)
  }
  const nl = 420, pl2 = new Float32Array(nl * 3); for (let i = 0; i < nl; i++) pl2.set([R() * 2 * PI, R(), R()], i * 3)
  const gl2 = new T.BufferGeometry(); gl2.setAttribute('position', new T.BufferAttribute(pl2, 3)); const luzinhas = new T.Points(gl2, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: ub, vertexShader: `uniform float raio,t; varying float a; void main(){ float d=raio*(.55+.45*position.y); vec3 p=vec3(${cx.toFixed(2)}+cos(position.x+t*.25)*d,${(P.CRISTAL.y + .4).toFixed(2)}-smoothstep(3.,8.,d)*5.6+position.z*2.6+sin(t*2.+position.x*7.)*.2,${cz.toFixed(2)}+sin(position.x+t*.25)*d); vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; a=smoothstep(26.,12.,raio)*smoothstep(0.,1.5,raio)*(.5+.5*sin(t*6.+position.z*40.)); gl_PointSize=(30.+60.*position.z)/max(-v.z,.6); }`, fragmentShader: 'varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.6,1.05,.35)*a*smoothstep(.5,0.,d),1.); }' })); luzinhas.frustumCulled = false; brota.add(luzinhas)

  // ---- folhas que caem e pó dourado
  const N = 260, fp = new Float32Array(N * 3), q = new T.CircleGeometry(.034, 6).scale(1.5, .7, 1); for (let i = 0; i < N; i++) fp.set([R() * 26, R() * 9, R() * 26], i * 3)
  const fg = new T.InstancedBufferGeometry(); fg.index = q.index; fg.setAttribute('position', q.attributes.position); fg.setAttribute('onde', new T.InstancedBufferAttribute(fp, 3)); fg.instanceCount = N
  const uf = { t: { value: 0 }, seco: { value: 1 } }
  const cai = new T.Mesh(fg, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: uf, vertexShader: `attribute vec3 onde; uniform float t,seco; varying vec3 c; void main(){ float s=fract(onde.x*7.31+onde.z*3.17); vec3 o=onde+vec3(sin(t*.8+s*30.)*.7+t*.25,-t*(.45+s*.3),cos(t*.6+s*20.)*.6); vec3 b=cameraPosition-vec3(13.,3.,13.); o=b+mod(o-b,vec3(26.,9.,26.)); float a=t*(1.5+s*2.)+s*40.; vec3 p=position; p.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.yz; p.xz=mat2(cos(a*.7),sin(a*.7),-sin(a*.7),cos(a*.7))*p.xz; vec4 v=viewMatrix*vec4(o+p*seco*smoothstep(.6,2.,distance(o,cameraPosition)),1.); c=mix(vec3(.95,.50,.10),vec3(.80,.24,.06),s)*(.6+.5*abs(sin(a))); gl_Position=projectionMatrix*v; }`, fragmentShader: 'varying vec3 c; void main(){ gl_FragColor=vec4(c,1.); }' })); cai.frustumCulled = false; cena.add(cai)

  const prontas = {}; for (const n of ['lanterna', 'cesto', 'cestoAlto', 'barril', 'vaso', 'tronco', 'toco']) if (pecas[n]) { const o = new T.Group(), k = { cesto: 2.1, cestoAlto: 2.1, vaso: 1.7 }[n] ?? 1; for (const { g: q0, m } of pecas[n === 'cesto' ? 'cestoAlto' : n]) { const x = new T.Mesh(k === 1 ? q0 : q0.clone().scale(k, k * (n === 'cestoAlto' ? 1.35 : 1), k), m); x.castShadow = x.receiveShadow = true; o.add(x) } prontas[n] = o }
  return { grupo, colisores, pedras: pecas, pecas: prontas, resina, brotar(sim, dt) { brota.visible = sim; if (!sim) ub.raio.value = 0; else if (ub.raio.value < 32) ub.raio.value += dt * 7; else luzinhas.visible = false; if (ub.raio.value < 30) luzinhas.visible = true; ub.t.value += dt }, atualizar(t, camera, dentro = 0) { daGruta.visible = camera.position.z < P.PLANALTO.z + 9; tap.atualizar(camera); uf.t.value = t; uf.seco.value = 1 - dentro } }
}
