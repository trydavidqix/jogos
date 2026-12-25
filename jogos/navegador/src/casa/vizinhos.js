// O que rodeia o quintal das casas das ilhas, com modelos prontos do jogo: rochas com musgo no limite, plantas e a vila de Valdora.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { CASAS, MEIO } from './ilhas.js'
const { sin, cos, PI, abs, floor, hypot, atan2 } = Math
const az = (n) => { const v = sin(n * 127.1 + 11.7) * 43758.5453; return v - floor(v) }

/** Tinta por ilha: quanto do verde do musgo fica e que cor se deita por cima (neve, areia, cinza). */
const PEDRA = { forte: ['#c9b48c', .35, .2], valdora: ['#8a9a5a', .15, .1], floresta: ['#5f7a3a', .2, .3], forja: ['#2a2226', .78, .1], geada: ['#f1f7ff', .35, .9], celeste: ['#8fb05a', .15, .25], ecos: ['#d6a35c', .72, .35] }
const PLANTAS = {
  valdora: [['capim3', 70, 1.5], ['relva2', 90, 1.7], ['dente2', 40, 1.5], ['lirio1', 34, 1.4], ['trevoflor', 60, 2.4]],
  floresta: [['lingua2', 46, 1.6], ['lingua1', 40, 1.7], ['capim3', 60, 1.5], ['urtiga2', 34, 1.4], ['vinca2', 40, 1.5]],
  celeste: [['capim3', 60, 1.4], ['dente2', 44, 1.5], ['lirio2', 44, 1.7], ['relva2', 70, 1.6], ['vinca1', 34, 1.5]],
}

/** Junta tudo num grupo. livre(x, z) diz onde se pode plantar; altura(x, z) é o chão. */
export async function criarVizinhos(id, livre, altura) {
  const c = CASAS[id], l = new GLTFLoader(), g = new T.Group(), soltos = [], [pd, pl, vila, sob] = await Promise.all([l.loadAsync('/fase1/pedras.glb'), PLANTAS[id] ? l.loadAsync('/fase1/plantas.glb') : null, id === 'valdora' ? l.loadAsync('/mapa/acervo/casas.glb') : null, id === 'valdora' ? l.loadAsync('/mapa/acervo/sobrado.glb') : null])
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), pele = new Map()
  /** Instâncias de um modelo pronto: lista de { x, y, z, a, e, inclina }. */
  const por = (glb, nome, lista, sombra, mudar) => { const n = glb.scene.getObjectByName(nome); if (!n || !lista.length) return; n.updateMatrixWorld(true); const base = n.matrixWorld.clone().setPosition(0, 0, 0); n.traverse((o) => { if (!o.isMesh) return
    let m = o.material; if (mudar) { if (!pele.has(m)) pele.set(m, mudar(m.clone())); m = pele.get(m) }
    const i = new T.InstancedMesh(o.geometry, m, lista.length); lista.forEach((q, k) => { M.compose(P.set(q.x, q.y, q.z), Q.setFromEuler(E.set(q.inclina ?? 0, q.a, (q.inclina ?? 0) * .6)), S.setScalar(q.e)).multiply(base); i.setMatrixAt(k, M) }); i.castShadow = i.receiveShadow = sombra; i.computeBoundingSphere(); g.add(i); soltos.push(i) }) }
  // folhas finas: luz de cima e mais cor, senão a metade virada para baixo fica preta
  const folhagem = (m) => { m.metalness = 0; m.roughness = .95; m.side = T.DoubleSide; m.customProgramCacheKey = () => 'viz-folha'; m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb=sqrt(max(diffuseColor.rgb,vec3(0.)))*diffuseColor.rgb*1.6+diffuseColor.rgb*.9+vec3(.012,.022,.004);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,.75));') }; return m }
  const [tom, forca, topo] = PEDRA[id], pinta = (m) => { const k = new T.Color(tom); m.metalness = 0; m.roughness = .95; m.customProgramCacheKey = () => 'viz-pedra-' + id; m.onBeforeCompile = (s) => {
    s.uniforms.tom = { value: k }; s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vn;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nvn=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);')
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vn; uniform vec3 tom;\nvoid main() {').replace('#include <map_fragment>', `#include <map_fragment>
      { float cinza=dot(diffuseColor.rgb,vec3(.35,.45,.2)); vec3 k=diffuseColor.rgb*1.25; k=mix(k,tom*(.45+1.9*cinza),${forca.toFixed(2)}); k=mix(k,tom*(.72+cinza),smoothstep(.45,.85,vn.y)*${topo.toFixed(2)}); diffuseColor.rgb=k; }`) }; return m }
  // rochas em círculo: baixas à frente, para não tapar a chegada
  const nomes = ['rocha1', 'rocha2', 'rocha4', 'rocha5', 'rocha6', 'laje11'], listas = nomes.map(() => []), n = c.flutua ? 26 : 44
  for (let i = 0; i < n; i++) {
    const a = i / n * 2 * PI + .10 * sin(i * 12.9), r = c.raio + .9 + .8 * sin(i * 7.3), x = MEIO.x + cos(a) * r, z = MEIO.z + sin(a) * r, chega = abs(x - c.inicio.x) < 4 && z < c.inicio.z, h = altura(x, z); if (h == null || (c.mar != null && i % 3)) continue
    const e = (.62 + .75 * az(i)) * (chega ? .3 : c.flutua ? .5 : 1); listas[i % nomes.length].push({ x, y: h - .12 * e, z, a: i * 1.7, e, inclina: .12 * sin(i * 3) })
    if (az(i + 50) > .45 && !chega) listas[(i + 2) % nomes.length].push({ x: x + cos(a + 1) * 1.3 * e, y: h - .06, z: z + sin(a + 1) * 1.3 * e, a: i * 2.9, e: e * .45 })
  }
  nomes.forEach((q, i) => por(pd, q, listas[i], true, pinta))
  if (id === 'floresta') { por(pd, 'tronco', [{ x: -7.6, y: altura(-7.6, 11), z: 11, a: .6, e: 1.1 }, { x: 14, y: altura(14, 6), z: 6, a: 1.9, e: 1 }], true); por(pd, 'toco', [{ x: 12.6, y: altura(12.6, -7), z: -7, a: 0, e: 1 }, { x: -11, y: altura(-11, 5), z: 5, a: 2, e: 1.2 }], true) }
  if (pl) for (const [k, [nome, quantas, e]] of PLANTAS[id].entries()) {
    const lista = []; for (let i = 0; lista.length < quantas && i < quantas * 5; i++) { const s = k * 911 + i, a = az(s) * 2 * PI, r = Math.sqrt(az(s + .37)) * (c.flutua ? 13.4 : 21), x = MEIO.x + cos(a) * r, z = MEIO.z + sin(a) * r; if (sin(x * .7 + k) + sin(z * .8 - k) < -.1 || !livre(x, z)) continue; lista.push({ x, y: (altura(x, z) ?? 0) - .02, z, a: az(s + .8) * 6.3, e: e * (.8 + .6 * az(s + .6)) }) }
    por(pl, nome, lista, false, folhagem)
  }
  if (vila) {
    const tres = { Forja: [], Pousada: [], Sobrado: [] }, q = [[-.1, 33, 0], [.24, 27, 1], [.58, 36, 2], [.92, 29, 1], [1.22, 38, 0], [1.52, 28, 2], [1.86, 35, 1], [2.2, 28, 0], [2.52, 37, 2], [2.86, 29, 1], [3.2, 35, 0], [3.55, 30, 2], [.4, 50, 1], [1.05, 53, 0], [1.7, 50, 2], [2.35, 52, 1], [3.0, 50, 0]]
    for (const [a, d, t] of q) { const x = MEIO.x + cos(a) * d, z = MEIO.z + sin(a) * d, nome = ['Forja', 'Pousada', 'Sobrado'][t]; tres[nome].push({ x, y: altura(x, z) - .1, z, a: atan2(MEIO.x - x, MEIO.z - z) + (az(d) - .5) * .7, e: (t === 2 ? 3 : 1.15) * (d > 45 ? 1.25 : 1) }) }
    por(vila, 'Forja', tres.Forja, true); por(vila, 'Pousada', tres.Pousada, true); por(sob, 'Sobrado', tres.Sobrado, true)
  }
  return { grupo: g, liberar() { for (const i of soltos) { i.dispose(); i.geometry.dispose() } for (const m of pele.values()) m.dispose() } }
}
