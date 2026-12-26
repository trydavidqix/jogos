// Monta a casa de uma ilha: o modelo, os mesmos móveis do Porto noutro arranjo, a cama e as lanternas. Mesma forma de carregarPecas.
import { carregarGlbsCasa, normalizarModelo, amostrarTopoObjeto } from './pecas/carregador.js'
import { montarBau } from './pecas/bau.js'
import { criarFabricaItens } from './pecas/itens.js'
import { criarMatsCasa, liberarRecursos } from './pecas/materiais.js'
import { CASAS, frente } from './ilhas.js'
const { sin, cos, PI, max, abs } = Math

export async function carregarPecasIlha(T, GLTFLoader, id, piso) {
  const c = CASAS[id], l = new GLTFLoader(), mats = criarMatsCasa(T), grupo = new T.Group(), colisores = [], luzes = [], recursos = []
  const [glbs, casa] = await Promise.all([carregarGlbsCasa(GLTFLoader, '/casa/', ['casa']), l.loadAsync(`/casa/${id}.glb`)])
  casa.scene.traverse((o) => { if (o.isMesh) { const m = o.material; m.metalness = 0; m.roughness = max(.7, m.roughness ?? 1); if (m.map) m.map.anisotropy = 8; if (m.transparent && !m.alphaTest) { m.alphaTest = .5; m.transparent = false } o.castShadow = o.receiveShadow = true; if (id === 'geada') nevar(m) } }); grupo.add(casa.scene)
  const itens = criarFabricaItens(T, glbs, mats)
  const pousa = (o, [x, z, a], larg, fundo, alto) => {
    const y = piso(x, z) ?? 0; o.position.set(x, y, z); o.rotation.y = a; grupo.add(o)
    const s = abs(sin(a)), k = abs(cos(a)), hx = (larg * k + fundo * s) / 2, hz = (larg * s + fundo * k) / 2; colisores.push({ x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz, y0: y, y1: y + alto }); return y
  }
  const { moveis: m } = c, pontos = {}
  const bau = montarBau(T, glbs, mats); pousa(bau.grupo, m.bau, bau.tamanho.x, bau.tamanho.z, .6)
  // bancada e fogão vêm com a frente para o outro lado: ficam dentro de um suporte
  const vira = (norm, meia) => { const g = new T.Group(); norm.grupo.rotation.y = meia ? PI : 0; g.add(norm.grupo); return g }
  if (glbs.bancada) { const n = normalizarModelo(T, glbs.bancada, 1.7, { nome: 'casa-bancada', larguraEmX: true }); pousa(vira(n, false), m.bancada, n.tamanho.x, n.tamanho.z, 1.7) }
  const f = m.fogao, yF = piso(f[0], f[1]) ?? 0; let alto = yF + .86
  if (glbs.fogao) { const n = normalizarModelo(T, glbs.fogao, 1.3, { nome: 'casa-fogao', larguraEmX: true }), g = vira(n, false); pousa(g, f, n.tamanho.x, n.tamanho.z, 1.3); g.updateMatrixWorld(true); alto = amostrarTopoObjeto(T, g, f[0], f[1], yF + .55, yF + 1.15, alto) }
  if (glbs.panela) { const n = normalizarModelo(T, glbs.panela, .3, { nome: 'casa-panela' }); n.grupo.position.set(f[0], alto, f[1]); grupo.add(n.grupo) }
  pousa(criarCama(T, c.cor, recursos), m.cama, 1.15, 2.15, .5)
  for (const n of ['bau', 'cama', 'bancada', 'fogao']) { const p = frente(m[n], n === 'cama' ? 1.5 : n === 'bancada' ? 1.45 : 1); pontos[n] = { ...p, y: piso(p.x, p.z) ?? 0 } }
  pontos.porta = { ...pontos.bau }

  // lanternas em postes, junto ao fogão, à cama e ao começo
  const ferro = new T.MeshStandardMaterial({ color: 0x4a3426, roughness: .9 }), vidro = new T.MeshStandardMaterial({ color: 0xffdf9e, emissive: 0xffa53c, emissiveIntensity: 1.2 }), gp = new T.CylinderGeometry(.045, .07, 2.1, 8), gb = new T.CylinderGeometry(.03, .03, .5, 6), gv = new T.IcosahedronGeometry(.13, 2), gt = new T.ConeGeometry(.2, .16, 8); recursos.push(ferro, vidro, gp, gb, gv, gt)
  const postes = [[f, 1.5, .5], [m.cama, -1.2, -.4], [m.bancada, -1.5, .3], [[c.inicio.x, c.inicio.z + 1.6, PI], 1.9, 0]]
  for (const [[x, z, a], lado, d] of postes) {
    const px = x + cos(a) * lado + sin(a) * d, pz = z - sin(a) * lado + cos(a) * d, y = piso(px, pz); if (y == null) continue
    const g = new T.Group(), p = new T.Mesh(gp, ferro), b = new T.Mesh(gb, ferro), v = new T.Mesh(gv, vidro), t = new T.Mesh(gt, ferro); p.position.y = 1.05; b.rotation.z = PI / 2; b.position.set(.2, 2.02, 0); v.position.set(.4, 1.8, 0); t.position.set(.4, 1.97, 0); for (const o of [p, b, t]) o.castShadow = true
    g.add(p, b, v, t); g.position.set(px, y - .05, pz); g.rotation.y = a + (lado > 0 ? PI : 0); grupo.add(g); g.updateMatrixWorld(true); const w = v.getWorldPosition(new T.Vector3()); luzes.push({ x: w.x, y: w.y, z: w.z, cor: 0xffb95e, alcance: 8, forca: 1 }); colisores.push({ x: px, z: pz, r: .1, y0: y, y1: y + 2.1 })
  }
  // lume e fumo da panela
  const N = 14, gn = new T.IcosahedronGeometry(.08, 1), fumo = new T.InstancedMesh(gn, mats.vapor, N), M = new T.Matrix4(), faisca = new T.InstancedMesh(gn, mats.faisca, 10); fumo.frustumCulled = faisca.frustumCulled = false; grupo.add(fumo, faisca); recursos.push(gn)
  const b = m.bancada, yB = (piso(b[0], b[1]) ?? 0) + 1
  grupo.updateMatrixWorld(true)
  return {
    grupo, colisores, pontos, luzes, itens: { criar: itens.criar }, casa: casa.scene,
    atualizar(t, dt, e) {
      bau.atualizar(t, dt, e.bauAberto); vidro.emissiveIntensity = .7 + 2.2 * e.noite
      for (let i = 0; i < N; i++) { const v = (t * .45 + i / N) % 1, s = sin(v * PI) * (.4 + .8 * e.cozinhando); M.makeScale(s, s * .9, s).setPosition(f[0] + sin(i * 2.1 + t) * (.05 + .2 * v), alto + .25 + v * 1.1, f[1] + cos(i * 2.1 + t) * (.05 + .2 * v)); fumo.setMatrixAt(i, M) }
      fumo.instanceMatrix.needsUpdate = true; faisca.visible = e.melhorando > 0
      if (faisca.visible) { for (let i = 0; i < 10; i++) { const v = (t * 1.6 + i / 10) % 1, s = .35 * (1 - v); M.makeScale(s, s, s).setPosition(b[0] + sin(i * 2.4) * v * .6, yB + v * (1.1 - v) * 1.4, b[1] + cos(i * 2.4) * v * .6); faisca.setMatrixAt(i, M) } faisca.instanceMatrix.needsUpdate = true }
    },
    liberar() { liberarRecursos([grupo, ...bau.recursos, ...recursos, ...itens.prototipos.values()], mats) },
  }
}

/** Cama baixa de madeira torta, com colchão fofo, manta às riscas e almofada. Os pés olham para a frente. */
function criarCama(T, cor, recursos) {
  const g = new T.Group(), pau = new T.MeshStandardMaterial({ color: 0x7a5232, roughness: .92 }), pano = new T.MeshStandardMaterial({ color: 0xf0e4c8, roughness: .97 }), manta = new T.MeshStandardMaterial({ roughness: .97, vertexColors: true })
  const mole = (w, h, d, q, f) => { const b = new T.BoxGeometry(w, h, d, 14, 6, 22), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w * 2, y = p.getY(i) / h * 2, z = p.getZ(i) / d * 2, r = 1 - q * (abs(x) ** 6 + abs(z) ** 6) * .5; p.setXYZ(i, p.getX(i) * (1 - q * .12 * y * y), p.getY(i) * r + (y > 0 ? f(x, z) : 0), p.getZ(i) * (1 - q * .06 * y * y)) } b.computeVertexNormals(); return b }
  const add = (geo, mat, x, y, z) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); recursos.push(geo); return o }
  for (const [x, z, h] of [[-.55, -1, .85], [.55, -1, .9], [-.55, 1, .5], [.55, 1, .46]]) add(new T.CylinderGeometry(.055, .07, h, 8), pau, x, h / 2, z).rotation.z = x * .06
  add(mole(1.1, .1, 2.05, .2, () => 0), pau, 0, .24, 0); add(mole(1.12, .36, .07, .5, (x) => .06 * cos(x * 1.4)), pau, 0, .58, -1.02)
  add(mole(1.02, .2, 1.95, .8, (x, z) => .015 * sin(x * 5 + z * 7)), pano, 0, .38, 0); add(mole(.66, .16, .36, 1.1, (x) => .02 * cos(x * 2)), pano, 0, .54, -.72)
  const gm = mole(1.1, .14, 1.3, .7, (x, z) => .018 * sin(x * 7 + z * 3) + .012 * sin(z * 11)), p = gm.attributes.position, c0 = new T.Color(cor), c1 = c0.clone().lerp(new T.Color('#f3e3bd'), .75), C = []; for (let i = 0; i < p.count; i++) { const c = Math.floor((p.getZ(i) + .65) / .186) % 2 ? c1 : c0; C.push(c.r, c.g, c.b) } gm.setAttribute('color', new T.Float32BufferAttribute(C, 3)); add(gm, manta, 0, .46, .33); recursos.push(pau, pano, manta)
  return g
}

/** O modelo da cabana da neve traz um chão de areia e uma sombra pintada: aqui é tudo neve. */
function nevar(m) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 nw;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nnw=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 nw;\nvoid main() {').replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 c=diffuseColor.rgb; float areia=smoothstep(.16,.32,c.r-c.b)*smoothstep(.22,.40,c.r)*smoothstep(2.2,1.7,nw.y), raso=smoothstep(.16,.06,nw.y); diffuseColor.rgb=mix(c,vec3(.80,.87,.94)*(.86+.2*dot(c,vec3(.33))),max(areia,raso)); }`)
  }
}
