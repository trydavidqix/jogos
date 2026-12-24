// Terreno e plantas da fase 5: a ilhota de areia e relva da vila, e o rochedo por baixo do forte.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import * as P from './plano.js'
import { AREIA_SECA } from '../fase4/graos.js'
import { vestir } from '../fase1/materiais.js'
import { criarChao } from '../fase1/chao.js'
import { Tapete, conifera, erva, flor, folhosa, sorte, usarPlano } from '../fase1/mata.js'
const { PI, sin, cos, min, max, hypot, abs } = Math
const V = (x, y, z) => new T.Vector3(x, y, z), mistura = P.mistura
const longeDe = (lista, x, z, folga) => !lista.some((o) => hypot(o.x - x, o.z - z) < (o.r ?? 1) + folga)
const naVila = (x, z) => z > -20

/** Um pedaço do terreno: a malha da fase 1, deslocada, sem o que fica fundo no mar. */
function pedaco(M, ox, oz, cabe) {
  const Q = { ...P, altura: (x, z) => P.altura(x + ox, z + oz) }
  const c = criarChao(M, Q, (x, z, h, plano) => { x += ox; z += oz; const praia = naVila(x, z) ? 0 : P.suave(1.6, .3, h) * .7; return [P.trilha(x, z), praia, max(P.suave(.86, .66, plano), naVila(x, z) ? 0 : P.suave(9.5, 7, h) * .5), P.suave(-.35, .45, P.ondas(x * .13 + 3, z * .13)) * (naVila(x, z) ? .7 : 1)] })
  const g = c.geometry, p = g.attributes.position, ar = new Float32Array(p.count), i0 = g.index.array, idx = []
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + ox, z = p.getZ(i) + oz; ar[i] = naVila(x, z) ? P.suave(2.1, 1.35, p.getY(i) + P.ruido(x * .3, z * .3) * .35) : 0 }
  for (let i = 0; i < i0.length; i += 3) { const [a, b, d] = [i0[i], i0[i + 1], i0[i + 2]]; if (max(p.getY(a), p.getY(b), p.getY(d)) > -2.6 && cabe(p.getX(a) + ox, p.getZ(a) + oz)) idx.push(a, b, d) }
  g.setIndex(idx); g.setAttribute('areia', new T.BufferAttribute(ar, 1)); g.computeBoundingSphere()
  const m = c.material, antes = m.onBeforeCompile; m.color.setRGB(.98, 1.0, .92); m.customProgramCacheKey = () => 'chao5'
  m.onBeforeCompile = (s) => {
    antes(s)
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float areia; varying float vAreia;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n vAreia=areia;')
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying float vAreia; float kA=0.; ${AREIA_SECA}\nvoid main() {`)
      .replace('diffuseColor.rgb*=c;', 'kA=smoothstep(.32,.62,vAreia+(n-.5)*.5); float mol=smoothstep(.85,.15,vW.y+.14*ns(vW.xz*.5)); c=mix(c,corAreia(vW.xz)/diffuseColor.rgb,kA); c*=mix(vec3(1.),vec3(.46,.45,.46),mol); molhado=max(molhado*(1.-kA),mol*.95); diffuseColor.rgb*=c;')
      .replace('normal=normalize((viewMatrix*vec4(mix(w1,w2,mist.w),0.)).xyz);', '{ vec3 w3=relevoAreia(vW.xz,wn); normal=normalize((viewMatrix*vec4(mix(mix(w1,w2,mist.w),w3,kA),0.)).xyz); }')
  }
  c.position.set(ox, 0, oz); return c
}

export async function criarMata5(cena, M) {
  usarPlano({ ...P, LIMITE: 95, ALDEIA: { x: 0, z: -900, r: 1, y: 0 } })
  const gl = new GLTFLoader(), [pl, pd] = await Promise.all([gl.loadAsync('fase1/plantas.glb'), gl.loadAsync('fase1/pedras.glb')])
  const grupo = new T.Group(), vila = new T.Group(); cena.add(grupo); grupo.add(vila); const colisores = [], R = sorte(53)
  vila.add(pedaco(M, 0, 30, () => true)); grupo.add(pedaco(M, -50, -182, (x, z) => z < -106), pedaco(M, -30, -26, (x, z) => z >= -106 && z < -60))
  const inst = (g, m, ms, pai = grupo) => { if (!ms.length) return; const x = new T.InstancedMesh(g, m, ms.length); ms.forEach((q, i) => x.setMatrixAt(i, q)); x.castShadow = x.receiveShadow = true; x.computeBoundingSphere(); pai.add(x) }
  const mt = (x, y, z, s = 1, ry = 0, rx = 0, rz = 0) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), typeof s === 'number' ? V(s, s, s) : s)
  const tinge = (m, r, g, b) => { const n = m.clone(); n.color.setRGB(r, g, b); n.alphaToCoverage = true; return vestir(n, { vento: .19, alto: 8, luzPassa: 1, cartao: true, raso: true }) }
  const verde = tinge(M.copa, .92, 1.02, .70)

  // ---- árvores baixas, dobradas pelo vento do mar
  const livre = (x, z, f) => P.altura(x, z) > 1.9 && perto(x, z) > f && longeDe(P.CASAS.map((c) => ({ ...c, r: 4 })), x, z, f * .4) && longeDe([P.INICIO, P.MOLINETE], x, z, 3), perto = (x, z) => P.perto(P.TRILHA, x, z).d
  const arv = [folhosa(R, 4.4, 1, 20), folhosa(R, 5.2, 1, 22)], pin = [conifera(R, 9, .19, .08, 60, 2.6), conifera(R, 6.5, .13, .05, 46, 2.1)], ma = [[], []], mp = [[], []], postos = []
  for (let i = 0; i < 900 && postos.length < 34; i++) { const a = R() * 2 * PI, d = mistura(9, 24, R()), x = P.ILHOTA.x + cos(a) * d, z = P.ILHOTA.z + sin(a) * d; if (!livre(x, z, 2.4) || z < 42 || postos.some((q) => hypot(q.x - x, q.z - z) < 2.8)) continue; postos.push({ x, z }); const y = P.altura(x, z), k = R() < .5 ? 0 : 1, s = mistura(.8, 1.15, R()), t = mt(x, y - .05, z, s, R() * 6.28, (R() - .5) * .10, -.07 - R() * .1); (R() < .45 ? ma : mp)[k].push(t); colisores.push({ x, z, r: .24, y0: y - 1, y1: y + 5 }) }
  arv.forEach((t, i) => { inst(t.tronco, M.tronco, ma[i], vila); inst(t.copa, verde, ma[i], vila) }); pin.forEach((t, i) => { inst(t.tronco, M.tronco, mp[i], vila); inst(t.copa, verde, mp[i], vila) })

  // ---- pedras: em volta da ilhota, ilhéus e a base do forte
  const pecas = {}; pd.scene.updateMatrixWorld(true); pd.scene.traverse((o) => { if (o.isMesh) { const g = o.geometry.clone().applyMatrix4(o.matrixWorld), n = o.parent && !o.parent.isScene && o.parent.name && o.parent !== pd.scene ? o.parent.name : o.name; (pecas[n] ??= []).push({ g, m: o.material }) } })
  const nomes = Object.keys(pecas), rochas = nomes.filter((n) => n.startsWith('rocha')), lajes = nomes.filter((n) => n.startsWith('laje')), mr = [{}, {}], caixa = (n) => { const g = pecas[n][0].g; g.boundingBox ?? g.computeBoundingBox(); return g.boundingBox }
  const pedra = (lista, x, z, s, enterra = .3, col = false, yy = null) => { const n = lista[R() * lista.length | 0], b = caixa(n), h = (b.max.y - b.min.y) * s, y = (yy ?? P.altura(x, z)) - h * enterra; (mr[+!naVila(x, z)][n] ??= []).push(mt(x, y, z, s, R() * 6.28, (R() - .5) * .4, (R() - .5) * .4)); if (col && h * (1 - enterra) > .28) colisores.push({ x, z, r: min(b.max.x - b.min.x, b.max.z - b.min.z) * s * .40, y0: y - 1, y1: y + h * .86 }) }
  for (let i = 0; i < 130; i++) { const a = R() * 2 * PI, d = mistura(23, 34, R()), x = P.ILHOTA.x + cos(a) * d, z = P.ILHOTA.z + sin(a) * d, h = P.altura(x, z); if (h > .9 || h < -3 || abs(x) < 5 && z < 40) continue; pedra(R() < .3 ? lajes : rochas, x, z, mistura(.5, 1.9, R() ** 1.5), .3) }
  for (let i = 0; i < 46; i++) { const a = R() * 2 * PI, d = mistura(4, 24, R()), x = P.ILHOTA.x + cos(a) * d, z = P.ILHOTA.z + sin(a) * d; if (livre(x, z, 1.6)) pedra(R() < .5 ? lajes : rochas, x, z, mistura(.25, .8, R()), .36, true) }
  for (const o of P.ROCHEDOS) for (let k = 0; k < 7; k++) { const a = k * 2.4 + R(), d = k ? o.r * mistura(.4, 1, R()) : 0; pedra(rochas, o.x + cos(a) * d, o.z + sin(a) * d, o.r * (k ? mistura(.4, .75, R()) : 1.15), .1, false, -1.1 - (k ? .5 : 0)) }
  for (let i = 0; i < 1500; i++) { // fraldas do forte: só onde a encosta aparece e fora da muralha
    const x = mistura(-112, 12, R()), z = mistura(-272, -92, R()), h = P.altura(x, z); if (h < -2 || h > 9.5) continue; const q = P.pertoFuga(x, z), t = hypot(x - P.TORRE.x, z - P.TORRE.z); if (q.s < 300 || q.d < 4.6 || t < P.TORRE.r + 2.4 || q.d > 15 && t > 24) continue
    pedra(rochas, x, z, mistura(.7, 2.3, R() ** 1.4), .38)
  }
  const vistas = new Set()
  mr.forEach((porNome, k) => { for (const n in porNome) for (const { g, m } of pecas[n]) { if (!vistas.has(m)) { vistas.add(m); m.roughness = .82; m.metalness = 0; m.metalnessMap = null; if (n.startsWith('rocha')) m.color.set(0x8f8a82); vestir(m, { musgo: { cima: .7, ruido: 1.5, norte: .2, de: .70, acima: 2.2 } }) } inst(g, m, porNome[n], k ? grupo : vila) } })

  // ---- tapete da ilhota: relva rala, capim das dunas, cravos-do-mar
  const pt = {}, mv = new Map(); pl.scene.updateMatrixWorld(true); pl.scene.traverse((o) => { if (o.isMesh) { pt[o.name] = o.geometry.clone().applyMatrix4(o.matrixWorld); mv.set(o.name, o.material) } })
  const planta = (nome, o) => { const m = mv.get(nome); m.side = T.DoubleSide; m.roughness = .7; m.metalness = 0; m.alphaTest = m.alphaMode === 'OPAQUE' ? 0 : .4; m.transparent = false; m.depthWrite = true; m.color.set(o.cor ?? 0xffffff); return vestir(m, { luzPassa: .8, foge: true, pe: .30, varia: .8, raso: true, ...o }) }
  const tap = new Tapete(cena), Q = P.ondas, g = (...n) => n.map((k) => pt[k]).filter(Boolean), Rs = sorte(23), casas = P.CASAS.map((c) => ({ ...c, r: 2.6 }))
  const solo = (x, z) => { const h = P.altura(x, z); if (!naVila(x, z) || h < 1.25 || !longeDe(casas, x, z, .2) || !longeDe([P.MOLINETE], x, z, .8)) return 0; return P.suave(.85, 1.9, perto(x, z) + Q(x * .5, z * .5) * .5) * P.suave(1.45, 2.1, h) }
  const cache = new Map(), S = (x, z) => { const k = Math.round(x * 3) * 4096 + Math.round(z * 3); let v = cache.get(k); if (v === undefined) cache.set(k, v = solo(x, z)); return v }
  const mancha = (x, z, fr, d, a, b) => P.suave(a, b, Q(x * fr + d, z * fr - d)), duna = (x, z) => { const h = P.altura(x, z); return naVila(x, z) && h > 1.15 && h < 2.1 && perto(x, z) > 1.4 ? .55 * mancha(x, z, .3, 7, -.2, .3) : 0 }
  tap.tipo(g('trevo1', 'trevo2', 'trevo3', 'trevoflor'), planta('trevo1', { alto: .06, some: [9, 15], pe: .35 }), 15, 4, (x, z) => S(x, z) * mancha(x, z, .3, 2, -.45, .1), [2.6, 4.6], 1, { inclina: 1 })
  tap.tipo(g('relva1', 'relva2'), planta('relva1', { alto: .17, some: [16, 26], vento: .05, cor: 0xc8d49a }), 26, .8, (x, z) => S(x, z) * (.35 + .65 * mancha(x, z, .22, 11, -.35, .25)), [1.1, 2.2], 2)
  tap.tipo(g('capim1', 'capim2'), planta('capim1', { alto: .25, some: [19, 30], vento: .10, cor: 0xe4d49a }), 30, .8, (x, z) => max(S(x, z) * (.3 + .7 * mancha(x, z, .17, 31, -.2, .25)), duna(x, z)), [1.2, 2.4], 3)
  const mErva = vestir(new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, side: T.DoubleSide, color: new T.Color(1.10, 1.02, .78) }), { luzPassa: .95, foge: true, alto: .30, some: [24, 38], vento: .10, pe: .45, varia: .9, cartao: true, raso: true })
  tap.tipo([erva(Rs, 20, .30, .0070), erva(Rs, 16, .42, .0080), erva(Rs, 22, .22, .0062)], mErva, 38, 13, (x, z) => max(S(x, z) * (.45 + .55 * mancha(x, z, .19, 23, -.4, .1)), duna(x, z) * .6), [.9, 1.8], 15)
  const mFlor = vestir(new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, side: T.DoubleSide }), { luzPassa: .75, foge: true, alto: .5, some: [28, 42], vento: .07, raso: true })
  tap.tipo([flor('margarida', Rs), flor('margarida', Rs)], mFlor, 42, .55, (x, z) => S(x, z) * mancha(x, z, .11, 17, -.02, .28), [.9, 1.5], 12)
  tap.tipo([flor('tremoco', Rs)], mFlor, 42, .28, (x, z) => S(x, z) * mancha(x, z, .09, 127, .02, .3), [.9, 1.5], 13)

  // ---- maresia: gotas finas levadas pelo vento
  const N = 700, pp = new Float32Array(N * 3); for (let i = 0; i < N; i++) pp.set([R() * 30, R() * 10, R() * 30], i * 3)
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pp, 3)); const up = { t: { value: 0 }, alt: { value: 900 }, sol: { value: 0 } }
  const po = new T.Points(pg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: up, vertexShader: 'uniform float t,alt; varying float a; void main(){ float r=fract(position.y*7.31); vec3 p=position+vec3(-t*(2.2+2.*r)+sin(t*.9+position.y*3.)*.5,sin(t*1.1+position.x)*.35-t*.25,t*(1.1+r)); vec3 k=cameraPosition-vec3(15.,4.,15.); p=k+mod(p-k,vec3(30.,10.,30.)); vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; a=smoothstep(15.,8.,-v.z)*smoothstep(.6,2.,-v.z)*(.4+.6*r); gl_PointSize=alt*.0055*(.5+r)/max(-v.z,.5)*2.2; }', fragmentShader: 'uniform float sol; varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(mix(vec3(.50,.56,.62),vec3(1.2,.9,.55),sol)*a*smoothstep(.5,.05,d)*.55,1.); }' })); po.frustumCulled = false; cena.add(po)

  const prontas = {}; for (const n of ['lanterna', 'cesto', 'cestoAlto', 'barril', 'vaso', 'tronco', 'toco']) if (pecas[n]) { const o = new T.Group(), k = { cesto: 2.1, cestoAlto: 2.1, vaso: 1.7 }[n] ?? 1; for (const { g: q0, m } of pecas[n === 'cesto' ? 'cestoAlto' : n]) { const x = new T.Mesh(k === 1 ? q0 : q0.clone().scale(k, k * (n === 'cestoAlto' ? 1.35 : 1), k), m); x.castShadow = x.receiveShadow = true; o.add(x) } prontas[n] = o }
  return { grupo, vila, colisores, pecas: prontas, atualizar(t, camera, alt, sol) {
    const longe = camera.position.z < -70; for (const x of tap.tipos) x.im.visible = !longe; if (!longe) tap.atualizar(camera); up.t.value = t; up.alt.value = alt; up.sol.value = sol
  } }
}
