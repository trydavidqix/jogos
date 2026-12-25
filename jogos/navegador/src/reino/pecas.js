// As peças do Reino: chão pintado por terra, partes de cada peça, marcas no chão, vulto do que se vai pôr e fotos dos botões.
import * as T from 'three'
import { N, CELULA, TERRA, centro } from '../ilha/relevo.js'
import { criarCoisa } from '../ilha/pecas/coisas.js'
import { folhar, miolo } from '../ilha/folhas.js'
import { criarRecurso } from '../ilha/pecas/recursos.js'
import { criarBioma, CORES_BIOMA } from '../ilha/pecas/biomas.js'
import { criarAjudante, AJUDANTES } from '../ilha/pecas/ajudantes.js'
import { criarConstrucao } from '../ilha/pecas/construcoes.js'
import { TERRENO } from './jogo.js'
const { max, min, floor } = Math, TERRAS = Object.keys(TERRENO)

// ---- a cor de cada terra, também debaixo de água, para as margens não misturarem
const FORCA = { prado: 0, outono: .82, neve: 1, deserto: .95, vulcao: .95, cristal: .8 }, TUFOS = { prado: 1, outono: .9, neve: .12, deserto: .1, vulcao: .08, cristal: .55 }
const maisPerto = (c) => { const x = c % N, z = floor(c / N); let m = 'prado', d = 1e9; for (const t of TERRAS) { const [a, b] = TERRENO[t], e = max(a - x, 0, x - a - 5) + max(b - z, 0, z - b - 5); if (e < d) { d = e; m = t } } return m }
function textura(campo, forca) {
  const d = new Uint16Array(N * N * 4), c = new T.Color(); for (let i = 0; i < N * N; i++) { const t = maisPerto(i); c.set(CORES_BIOMA[t][campo]); [c.r, c.g, c.b, forca(t)].forEach((v, k) => { d[i * 4 + k] = T.DataUtils.toHalfFloat(v) }) }
  const x = new T.DataTexture(d, N, N, T.RGBAFormat, T.HalfFloatType); x.minFilter = x.magFilter = T.LinearFilter; x.needsUpdate = true; return x
}
export function pintura() {
  const tufos = Object.fromEntries(TERRAS.map((t) => [t, { cor: new T.Color(CORES_BIOMA[t].relva), forca: FORCA[t] * .85, quanto: TUFOS[t] }]))
  return { erva: textura('relva', (t) => FORCA[t]), areia: textura('areia', (t) => t === 'prado' ? 0 : .75), tufo: (c) => tufos[maisPerto(c)] }
}
export const corDe = (t) => ({ prado: '#7aa33a', outono: '#d9702a', neve: '#8fc4e8', deserto: '#e0b040', vulcao: '#b8402c', cristal: '#46b3bd' })[t]

export const vento = { t: { value: 0 } }
const ventar = (m, k) => { m.onBeforeCompile = (s) => { s.uniforms.tv = vento.t; s.vertexShader = s.vertexShader.replace('void main() {', 'uniform float tv;\nvoid main() {').replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\n vec3 ov=instanceMatrix[3].xyz; float kv=max(0.,position.y-.6)*${k}; transformed.xz+=kv*vec2(sin(tv*1.1+ov.x*.4+position.y),.7*cos(tv*.9+ov.z*.5+position.x));\n#endif`) }; return m }
/** chave: fonte:recurso:estado, bioma:terra:qual ou obra:tipo:variante. */
export function partesDe(chave) {
  const [tipo, a, b] = chave.split(':'); if (tipo === 'fonte') return criarRecurso(T, a, +b).partes
  if (tipo === 'bioma') { const l = criarBioma(T, a, +b).partes; if (+b) return l; l.forEach((p) => ventar(p.mat, '.016')); return ['prado', 'outono'].includes(a) && l[1] ? [l[0], { geo: miolo(l[1].geo), mat: l[1].mat }, { ...folhar(l[1].geo, 1300, .17), sombra: false }] : l }
  return a === 'fogueira' ? criarCoisa(T, 'fogueira', 0).partes : criarConstrucao(T, a, +b || 0).partes
}

/** Quadrados de luz no chão. mostrar([[célula, r, g, b]]): acima de 1 leva contorno. */
export function criarMarcas(cena, mapa) {
  const MK = 90, M = new T.Matrix4(), cor = new T.Color(), o = new T.InstancedMesh(new T.PlaneGeometry(CELULA, CELULA).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { t: vento.t }, vertexShader: 'varying vec2 q; varying vec3 c; void main(){ q=uv*2.-1.; c=instanceColor; gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 q; varying vec3 c; uniform float t; void main(){ vec2 a=abs(q); float m=length(max(a-.72,0.))-.22+min(max(a.x,a.y)-.72,0.), f=max(c.r,max(c.g,c.b)), b=smoothstep(.07,.02,abs(m))*step(.99,f)+smoothstep(.0,-.05,m)*(.20+.06*sin(t*4.)); if(b<.01)discard; gl_FragColor=vec4(c*1.7,b*.9); }' }), MK)
  o.renderOrder = 9; o.frustumCulled = false; o.count = 0; o.setColorAt(0, cor); cena.add(o)
  return (l) => { let n = 0; for (const [c, r, g, b] of l) { if (n >= MK) break; const p = centro(c); o.setMatrixAt(n, M.makeTranslation(p.x, (mapa.terra[c] ? TERRA : 0) + .1, p.z)); o.setColorAt(n++, cor.setRGB(r, g, b)) } o.count = n; if (n) o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true }
}
/** A peça que se vai pôr, transparente, debaixo do ponteiro. */
export function criarVulto(cena, chao) {
  const g = new T.Group(), prontos = {}; let de = ''; g.visible = false; cena.add(g)
  return (chave, c, ok) => {
    if (!chave) { g.visible = false; return }
    if (de !== chave) { de = chave; g.clear(); prontos[chave] ??= partesDe(chave).map((p) => { const m = p.mat.clone(); m.transparent = true; return new T.Mesh(p.geo, m) }); g.add(...prontos[chave]) }
    const p = centro(c); g.position.set(p.x, chao(p.x, p.z), p.z); g.visible = true; for (const m of g.children) m.material.opacity = ok ? .7 : .3
  }
}

/** Fotos para os botões, tiradas das próprias peças. */
export function todasFotos(renderer, recursos) {
  const junto = (partes) => { const g = new T.Group(); for (const p of partes) g.add(new T.Mesh(p.geo, p.mat)); return g }
  const lista = [...recursos.map((r) => [r, junto(criarRecurso(T, r, 2).partes)]), ...['cabana', 'armazem', 'poco', 'fogueira', 'caminho'].map((t) => [t, junto(partesDe(`obra:${t}:0`))]), ...AJUDANTES.map((o) => [o, criarAjudante(T, o).grupo, .92])]
  const L = 144, so = new T.Scene(), c = new T.PerspectiveCamera(28, 1, .01, 60), rt = new T.WebGLRenderTarget(L, L, { samples: 4 }), buf = new Uint8Array(L * L * 4), fotos = {}, folha = document.createElement('canvas'), g = folha.getContext('2d'), cx = new T.Box3(), e = new T.Sphere(), s = new T.DirectionalLight(0xfff0d8, 2.6); folha.width = folha.height = L; s.position.set(2, 3, 3); so.add(new T.HemisphereLight(0xffffff, 0xb08a60, 2.4), s)
  for (const [t, o, k = 1] of lista) {
    so.add(o); o.updateMatrixWorld(true); cx.setFromObject(o).getBoundingSphere(e); c.position.set(.6, .55, 1).setLength(e.radius * 3.5 * k).add(e.center); c.lookAt(e.center); renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(so, c); renderer.readRenderTargetPixels(rt, 0, 0, L, L, buf); so.remove(o)
    const im = g.createImageData(L, L); for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) { const a = ((L - 1 - y) * L + x) * 4, b = (y * L + x) * 4, q = buf[a + 3] || 1; for (let i = 0; i < 3; i++) im.data[b + i] = 255 * (min(1, buf[a + i] / q)) ** (1 / 2.2); im.data[b + 3] = buf[a + 3] } g.putImageData(im, 0, 0); fotos[t] = folha.toDataURL()
  }
  renderer.setRenderTarget(null); rt.dispose(); return fotos
}
