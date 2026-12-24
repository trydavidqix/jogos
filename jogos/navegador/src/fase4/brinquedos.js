// Brinquedos da cozinha: avião de corda, trenzinho, traças, rolhas e torrões de açúcar.
// Um só material: a cor vem dos vértices e `metal` diz o que é latão. A tinta gasta-se e mostra a madeira.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { ENGRENAGEM, TORROES } from './plano.js'
import { sorte } from '../fase1/mata.js'

const { PI, sin, cos, min, max, exp, hypot } = Math, TAU = PI * 2
const V = (x, y, z) => new T.Vector3(x, y, z), v2 = (l) => l.map(([x, y]) => new T.Vector2(x, y))
const COR = { vermelho: 0xb02a1e, creme: 0xe9d6ac, verde: 0x2f6a58, azul: 0x2d5f8c, amarelo: 0xd99a2b, madeira: 0x9a6638, escura: 0x4a2c18, latao: 0xd6b476, cobre: 0xc88462, ferro: 0x3a3d42, pano: 0xcbb28a, rolha: 0xc29260 }

function criarMaterial(lado = T.FrontSide) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: lado })
  m.customProgramCacheKey = () => 'brinquedo'
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec2 feito; varying vec2 vFe; varying vec3 vL;\nvoid main() {').replace('#include <begin_vertex>', `#include <begin_vertex>
      vFe=feito; vL=position;
      #ifdef USE_INSTANCING
        vL+=instanceMatrix[3].xyz*.37;
      #endif`)
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec2 vFe; varying vec3 vL; float gasto=0., grao=0.;
      float hb(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
      float rb(vec3 p){ vec3 i=floor(p),q=fract(p); q=q*q*(3.-2.*q); return mix(mix(mix(hb(i),hb(i+vec3(1,0,0)),q.x),mix(hb(i+vec3(0,1,0)),hb(i+vec3(1,1,0)),q.x),q.y),mix(mix(hb(i+vec3(0,0,1)),hb(i+vec3(1,0,1)),q.x),mix(hb(i+vec3(0,1,1)),hb(i+vec3(1,1,1)),q.x),q.y),q.z); }
      void main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float a=rb(vL*3.1)*.55+rb(vL*9.7)*.3+rb(vL*31.)*.15; grao=rb(vL*vec3(42.,42.,5.)); float metal=vFe.x, listra=step(1.5,vFe.y), pano=vFe.y-2.*listra; float lx=abs(abs(fract(abs(vL.x)/.74+.12)-.5)-.25)*.74; if(listra>.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.030,.018),smoothstep(-.004,.004,lx*sign(abs(fract(abs(vL.x)/.74+.12)-.5)-.25)));
        gasto=smoothstep(.60,.68,a)*(1.-metal)*(1.-pano); vec3 pau=mix(vec3(.20,.105,.045),vec3(.42,.25,.12),grao);
        diffuseColor.rgb=mix(diffuseColor.rgb*(.80+.32*a+.10*grao),pau,gasto*.85);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*mix(vec3(.42,.40,.30),vec3(1.12),smoothstep(.30,.62,a)),metal);
        float trama=sin(vL.x*150.)*sin(vL.z*150.+vL.y*150.); diffuseColor.rgb*=1.+pano*.12*trama*smoothstep(12.,3.,length(vViewPosition)); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(mix(.42+.2*grao,.85,gasto),.30+.35*rb(vL*7.),vFe.x); roughnessFactor=mix(roughnessFactor,.95,min(1.,mod(vFe.y,2.)));')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor=vFe.x*.92;')
  }
  return m
}

/** Junta peças coloridas numa só malha. */
class Peca {
  constructor() { this.g = [] }
  por(g, cor, { metal = 0, pano = 0, p, r, s, riscas } = {}) {
    if (g.index) g = g.toNonIndexed(); else g = g.clone(); for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n)
    g.applyMatrix4(new T.Matrix4().compose(V(...(p ?? [0, 0, 0])), new T.Quaternion().setFromEuler(new T.Euler(...(r ?? [0, 0, 0]))), V(...(s ?? [1, 1, 1]))))
    const n = g.attributes.position.count, c = new Float32Array(n * 3), e = new Float32Array(n * 2), q = new T.Color(cor)
    for (let i = 0; i < n; i++) { c.set([q.r, q.g, q.b], i * 3); e.set([metal, pano + (riscas ? 2 : 0)], i * 2) }
    g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('feito', new T.BufferAttribute(e, 2)); this.g.push(g); return this
  }
  caixa(l, a, f, cor, o, raio = .05) { return this.por(new RoundedBoxGeometry(l, a, f, 3, min(raio, l / 2.01, a / 2.01, f / 2.01)), cor, o) }
  torno(pts, cor, o, lados = 28) { return this.por(new T.LatheGeometry(v2(pts), lados), cor, o) }
  tubo(pts, r, cor, o, lados = 8) { return this.por(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => V(...p))), pts.length * 6, r, lados), cor, o) }
  rebite(x, y, z, r = .035, cor = COR.latao) { return this.por(new T.SphereGeometry(r, 8, 6), cor, { metal: 1, p: [x, y, z] }) }
  geo() { return mergeGeometries(this.g) }
}

/** Roda dentada com aro, raios e furo. Eixo em z. */
function engrenagem(r, dentes, fundo, raios = 5) {
  const s = new T.Shape(), n = dentes * 4; for (let i = 0; i <= n; i++) { const a = (i + .5) / n * TAU, q = i % 4 < 2 ? r : r * .86; s[i ? 'lineTo' : 'moveTo'](cos(a) * q, sin(a) * q) }
  for (let k = 0; k < raios; k++) { const h = new T.Path(), a0 = k / raios * TAU + .16, a1 = (k + 1) / raios * TAU - .16; h.absarc(0, 0, r * .70, a0, a1, false); h.absarc(0, 0, r * .30, a1 - .1, a0 + .1, true); h.closePath(); s.holes.push(h) }
  const g = new T.ExtrudeGeometry(s, { depth: fundo, bevelEnabled: true, bevelSize: r * .025, bevelThickness: r * .025, bevelSegments: 2, curveSegments: 8 }); g.translate(0, 0, -fundo / 2); return g
}
/** Chave de corda: duas argolas e haste ao longo de z. */
const chave = (p, r = .2, onde = [0, 0, 0]) => { const [x, y, z] = onde; for (const l of [-1, 1]) p.por(new T.TorusGeometry(r, r * .26, 8, 18), COR.latao, { metal: 1, p: [x + l * r * 1.12, y, z - r * 1.5] }); p.por(new T.CylinderGeometry(r * .24, r * .24, r * 2.2, 10), COR.latao, { metal: 1, p: [x, y, z - r * .6], r: [PI / 2, 0, 0] }); return p }

function criarAviao() {
  const p = new Peca(), quilha = [[.02, -1.75], [.17, -1.70], [.30, -1.2], [.44, -.5], [.52, .2], [.50, .85], [.42, 1.15], [.40, 1.2]]
  p.por(new T.LatheGeometry(v2(quilha), 30), COR.vermelho, { r: [PI / 2, 0, 0] })
  for (const z of [-1.05, -.35, 1.0]) { const r = z > .5 ? .475 : z > -.5 ? .462 : .335; p.por(new T.TorusGeometry(r, .022, 8, 34), COR.latao, { metal: 1, p: [0, 0, z] }) }
  p.torno([[.40, 0], [.41, .05], [.33, .16], [.16, .25], [.05, .28]], COR.creme, { p: [0, 0, 1.17], r: [PI / 2, 0, 0] })
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; p.tubo([[cos(a) * .40, sin(a) * .40, 1.02], [cos(a) * .55, sin(a) * .55, .95], [cos(a) * .57, sin(a) * .57, .66]], .05, COR.cobre, { metal: 1 }) }
  // asas baixas com nervuras, pano às riscas e pontas redondas
  const asa = (env, corda, grossa) => { const s = new T.Shape(); s.moveTo(0, -corda * .5); s.lineTo(env - corda * .45, -corda * .42); s.absarc(env - corda * .42, 0, corda * .42, -PI / 2, PI / 2); s.lineTo(0, corda * .5); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: grossa, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 3, curveSegments: 14, steps: 1 }); g.rotateX(PI / 2); return g }
  for (const l of [-1, 1]) {
    p.por(asa(2.15, 1.02, .05), COR.creme, { riscas: true, pano: .55, p: [l * .30, -.17, .32], r: [0, 0, l * .085], s: [l, 1, 1] })
    for (let k = 0; k < 5; k++) { const x = .55 + k * .37; p.caixa(.035, .035, .98 - k * .03, COR.madeira, { p: [l * (x + .1), -.115 + x * .085, .32], r: [0, 0, l * .085] }, .015) }
    p.tubo([[l * .44, .16, .34], [l * 1.2, .12, .32], [l * 1.72, .06, .32]], .022, COR.latao, { metal: 1 })
    p.por(asa(.78, .52, .03), COR.creme, { pano: .5, p: [l * .10, .05, -1.45], s: [l, 1, 1] })
    // rodas de botão
    p.tubo([[l * .22, -.40, .62], [l * .42, -.68, .68], [l * .48, -.80, .70]], .035, COR.latao, { metal: 1 }); p.por(new T.TorusGeometry(.15, .062, 10, 22), COR.escura, { p: [l * .56, -.82, .70], r: [0, PI / 2, 0] }); p.torno([[0, -.05], [.12, -.045], [.13, 0], [.12, .045], [0, .05]], COR.amarelo, { p: [l * .56, -.82, .70], r: [0, 0, PI / 2] }, 18)
  }
  const leme = new T.Shape(); leme.moveTo(-.30, 0); leme.quadraticCurveTo(-.36, .66, -.02, .70); leme.quadraticCurveTo(.22, .55, .36, 0); leme.closePath(); const gl = new T.ExtrudeGeometry(leme, { depth: .04, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 2 }); gl.translate(0, 0, -.02); gl.rotateY(-PI / 2 + PI); p.por(gl, COR.creme, { p: [0, .16, -1.42] })
  // habitáculo: rebordo de cabedal, para-brisas e fundo escuro
  const borda = new T.TorusGeometry(.33, .065, 12, 32); p.por(borda, COR.escura, { p: [0, .47, .02], r: [PI / 2 - .05, 0, 0], s: [1, 1.18, 1] }); p.por(new T.CircleGeometry(.33, 24), 0x120a06, { p: [0, .475, .02], r: [-PI / 2, 0, 0], s: [1, 1.18, 1], pano: 1 })
  p.tubo([[-.27, .46, .42], [-.23, .72, .50], [0, .80, .53], [.23, .72, .50], [.27, .46, .42]], .024, COR.latao, { metal: 1 })
  for (const l of [-1, 1]) p.tubo([[l * .20, .40, .95], [l * .20, .42, 1.18], [l * .20, .42, 1.34]], .062, COR.latao, { metal: 1 }, 12) // canos das rolhas
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; p.rebite(cos(a) * .475, sin(a) * .475, .88, .022) }
  const mat = criarMaterial(), g = new T.Group(), corpo = new T.Mesh(p.geo(), mat); g.add(corpo)
  const h = new Peca(); for (const a of [0, PI]) { const s = new T.Shape(); s.moveTo(-.06, 0); s.bezierCurveTo(-.17, .35, -.15, .85, 0, .95); s.bezierCurveTo(.13, .85, .09, .35, .06, 0); s.closePath(); const q = new T.ExtrudeGeometry(s, { depth: .03, bevelEnabled: true, bevelSize: .02, bevelThickness: .015, bevelSegments: 2 }); q.rotateY(.35); q.rotateZ(a); h.por(q, COR.madeira) } h.torno([[.11, -.05], [.12, .02], [.08, .12], [0, .16]], COR.latao, { metal: 1, r: [PI / 2, 0, 0] }, 18)
  const helice = new T.Mesh(h.geo(), mat); helice.position.z = 1.48; g.add(helice)
  const disco = new T.Mesh(new T.CircleGeometry(.98, 40), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { a: { value: 0 } }, vertexShader: 'varying vec2 q; void main(){ q=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 q; uniform float a; void main(){ float r=length(q), g=atan(q.y,q.x); gl_FragColor=vec4(vec3(.85,.66,.42),(.10+.10*pow(abs(cos(g+a)),6.))*smoothstep(.98,.9,r)*smoothstep(.1,.3,r)); }' })); disco.position.z = 1.52; g.add(disco)
  const ck = new T.Mesh(chave(new Peca(), .17).geo(), mat); ck.position.set(0, 0, -1.74); g.add(ck)
  g.traverse((o) => { if (o.isMesh && o !== disco) o.castShadow = o.receiveShadow = true }); g.rotation.order = 'YXZ'
  return { g, helice, disco, ck, mat }
}

function criarTrem(mat) {
  const rodas = (p, l, zs, r = .36) => { for (const z of zs) for (const s of [-1, 1]) { p.por(new T.TorusGeometry(r, .06, 8, 26), COR.latao, { metal: 1, p: [s * l, r, z], r: [0, PI / 2, 0] }); for (let k = 0; k < 4; k++) p.caixa(.05, r * 1.9, .055, COR.vermelho, { p: [s * l, r, z], r: [k * PI / 4, 0, 0] }, .02); p.por(new T.CylinderGeometry(.09, .11, .1, 14), COR.latao, { metal: 1, p: [s * (l + .05), r, z], r: [0, 0, PI / 2] }) } }
  const loco = new Peca(); loco.caixa(1.25, .22, 3.0, COR.escura, { p: [0, .56, 0] }); rodas(loco, .66, [-.95, -.1, .85])
  loco.por(new T.LatheGeometry(v2([[0, -.95], [.50, -.93], [.54, -.85], [.54, .78], [.50, .88], [.34, .98], [.10, 1.04], [0, 1.05]]), 32), COR.verde, { p: [0, 1.17, .55], r: [PI / 2, 0, 0] })
  for (const z of [-.2, .45, 1.15]) loco.por(new T.TorusGeometry(.55, .028, 8, 36), COR.latao, { metal: 1, p: [0, 1.17, z] })
  loco.torno([[.15, 0], [.16, .12], [.13, .4], [.15, .62], [.27, .78], [.28, .86], [.20, .88], [.18, .8], [.10, .6]], COR.latao, { metal: 1, p: [0, 1.62, 1.1] }, 24); loco.torno([[.21, 0], [.22, .1], [.18, .24], [.06, .32], [0, .33]], COR.latao, { metal: 1, p: [0, 1.66, .35] }, 22)
  loco.por(new T.CylinderGeometry(.17, .20, .22, 20), COR.latao, { metal: 1, p: [0, 1.42, 1.62], r: [PI / 2, 0, 0] })
  for (const s of [-1, 1]) { loco.caixa(.07, .95, .10, COR.vermelho, { p: [s * .60, 1.55, -.52] }, .03); loco.caixa(.07, .95, .10, COR.vermelho, { p: [s * .60, 1.55, -1.42] }, .03); loco.caixa(.08, .55, 1.0, COR.vermelho, { p: [s * .60, .94, -.97] }, .035); loco.tubo([[s * .60, .80, 1.35], [s * .62, .84, .2], [s * .60, .80, -.5]], .03, COR.cobre, { metal: 1 }); loco.caixa(.05, .09, 1.85, COR.latao, { metal: 1, p: [s * .77, .36, -.05] }, .02) }
  loco.caixa(1.28, .55, .08, COR.vermelho, { p: [0, .94, -.50] }, .03); const teto = new T.CylinderGeometry(.98, .98, 1.28, 30, 1, false, -.80, 1.60); loco.por(teto, COR.creme, { p: [0, 1.20, -.97], r: [-PI / 2, PI, 0], s: [1, 1, 1] }); loco.caixa(1.30, .07, 1.30, COR.creme, { p: [0, 2.05, -.97] }, .03)
  for (let k = -3; k <= 3; k++) loco.por(new T.CylinderGeometry(.035, .045, .62, 8), COR.latao, { metal: 1, p: [k * .13, .34, 1.66 + .14 - Math.abs(k) * .05], r: [-.55, 0, k * .10] })
  const locoM = new T.Mesh(loco.geo(), mat), ck = new T.Mesh(chave(new Peca(), .26).geo(), mat); ck.position.set(.72, 1.17, .4); ck.rotation.y = -PI / 2; locoM.add(ck)
  const farolM = new T.Mesh(new T.CircleGeometry(.14, 20), new T.MeshBasicMaterial({ color: new T.Color(3.2, 2.3, 1.1) })); farolM.position.set(0, 1.42, 1.735); locoM.add(farolM)
  const vag = [COR.azul, COR.amarelo, COR.vermelho].map((cor) => { const p = new Peca(); p.caixa(1.15, .16, 2.3, COR.escura, { p: [0, .54, 0] }); rodas(p, .62, [-.7, .7], .30); for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) p.caixa(.08, .19, 2.2, k === 1 ? COR.creme : cor, { p: [s * .58, .74 + k * .205, 0] }, .035); for (const z of [-1.0, 0, 1.0]) p.caixa(.05, .70, .13, COR.latao, { metal: 1, p: [s * .635, .92, z] }, .02) } for (const z of [-1.08, 1.08]) for (let k = 0; k < 3; k++) p.caixa(1.16, .19, .08, k === 1 ? COR.creme : cor, { p: [0, .74 + k * .205, z] }, .035); p.tubo([[0, .52, 1.1], [0, .47, 1.35], [0, .52, 1.55]], .05, COR.ferro, { metal: 1 }); for (let k = 0; k < 14; k++) p.tubo([[(k % 5 - 2) * .2, .68, -.9 + k * .13], [(k % 4 - 1.5) * .25, .82, -.8 + k * .12], [(k % 3 - 1) * .3, .70, -.7 + k * .12]], .035, COR.pano, { pano: 1 }, 5); return new T.Mesh(p.geo(), mat) })
  const ge = new Peca(); ge.por(engrenagem(.82, 14, .20), COR.latao, { metal: 1 }); ge.por(new T.TorusGeometry(.20, .07, 10, 22), COR.cobre, { metal: 1 }); const gg = ge.geo()
  const pecas = vag.map((v) => { const o = new T.Mesh(gg, mat); o.position.set(0, 1.42, 0); o.rotation.y = PI / 2 - .25; v.add(o); return o })
  for (const o of [locoM, ck, ...vag, ...pecas]) o.castShadow = o.receiveShadow = true
  for (const o of [locoM, ...vag]) o.rotation.order = 'YXZ'
  return { carros: [locoM, ...vag], pecas, ck, gg }
}

/** Traça de corda: corpo de latão, asas de pano remendado, olhos de botão e chave às costas. */
function criarTraca() {
  const p = new Peca(); p.por(new T.LatheGeometry(v2([[0, -.62], [.09, -.58], [.17, -.40], [.20, -.18], [.15, .02], [.20, .16], [.24, .34], [.16, .50], [0, .55]]), 22), COR.cobre, { metal: 1, r: [PI / 2, 0, 0] })
  for (let k = 0; k < 4; k++) p.por(new T.TorusGeometry([.14, .19, .20, .17][k], .022, 7, 20), COR.latao, { metal: 1, p: [0, 0, -.46 + k * .14] })
  p.por(new T.SphereGeometry(.17, 18, 12), COR.pano, { pano: 1, p: [0, .03, .60] }); for (const s of [-1, 1]) { p.torno([[0, -.03], [.10, -.025], [.115, 0], [.10, .03], [.03, .025], [0, .035]], 0x1a1512, { p: [s * .10, .08, .735], r: [PI / 2, 0, s * -.35] }, 18); p.por(new T.SphereGeometry(.028, 8, 6), 0xffffff, { metal: 1, p: [s * .125, .125, .785] }); p.tubo([[s * .06, .14, .68], [s * .20, .38, .86], [s * .36, .42, .96]], .014, COR.latao, { metal: 1 }, 5); p.por(new T.SphereGeometry(.035, 8, 6), COR.latao, { metal: 1, p: [s * .36, .42, .96] }); for (let k = 0; k < 3; k++) p.tubo([[s * .14, -.08, .3 - k * .22], [s * .34, -.12, .34 - k * .26], [s * .40, -.34, .36 - k * .30]], .016, COR.latao, { metal: 1 }, 5) }
  const asa = (cor, a, b) => { const q = new Peca(), s = new T.Shape(); s.moveTo(.05, .10); s.bezierCurveTo(.4, .62 * a, 1.1, .75 * a, 1.32 * b, .42); s.bezierCurveTo(1.25 * b, .12, 1.18 * b, .05, 1.02 * b, -.08); s.bezierCurveTo(.98, -.30, .92, -.35, .82, -.42); s.bezierCurveTo(.6, -.72 * a, .25, -.55 * a, .05, -.10); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelSize: .012, bevelThickness: .008, bevelSegments: 1, curveSegments: 10 }); g.rotateX(PI / 2); q.por(g, cor, { pano: 1 })
    q.caixa(.34, .03, .26, COR.vermelho, { pano: 1, p: [.62, .012, -.02], r: [0, .35, 0] }, .01); q.caixa(.22, .03, .20, COR.azul, { pano: 1, p: [.98, .012, .28], r: [0, -.3, 0] }, .01); for (let k = 0; k < 4; k++) q.tubo([[.06, .015, 0], [.5, .02, .30 - k * .24], [1.08 * b - k * .09, .015, .52 - k * .30]], .013, COR.latao, { metal: 1 }, 5); return q.geo() }
  return { corpo: p.geo(), asa: asa(COR.pano, 1, 1), chave: chave(new Peca(), .13).geo() }
}

export function criarBrinquedos(pontoTrilho) {
  const grupo = new T.Group(), aviao = criarAviao(), mat = aviao.mat, pano = criarMaterial(T.DoubleSide), trem = criarTrem(mat), R = sorte(3)
  grupo.add(aviao.g, ...trem.carros)

  // ---- linha: dois carris de latão sobre fósforos
  const N = 420, pts = []; for (let i = 0; i < N; i++) pts.push(pontoTrilho(i / N)); const linha = new Peca(), poe = (l, y) => new T.CatmullRomCurve3(pts.filter((_, i) => i % 2 === 0).map((p) => V(p.x + cos(p.rumo) * l, p.y + y, p.z - sin(p.rumo) * l)), true)
  for (const l of [-.64, .64]) linha.por(new T.TubeGeometry(poe(l, -.05), 640, .055, 6, true), COR.latao, { metal: 1 })
  const carris = new T.Mesh(linha.geo(), mat); carris.castShadow = carris.receiveShadow = true; grupo.add(carris)
  let comp = 0; for (let i = 0; i < N; i++) { const a = pts[i], b = pts[(i + 1) % N]; comp += hypot(a.x - b.x, a.y - b.y, a.z - b.z) }
  const nf = Math.round(comp / .72), fos = new Peca(); fos.caixa(1.75, .13, .17, 0xd8b47c, { p: [0, -.17, 0] }, .03); fos.por(new T.SphereGeometry(.13, 12, 8), COR.vermelho, { p: [.92, -.17, 0], s: [1.25, .9, 1] }); const dorm = new T.InstancedMesh(fos.geo(), mat, nf), mm = new T.Matrix4(), qq = new T.Quaternion(), ee = new T.Euler(0, 0, 0, 'YXZ'); for (let i = 0; i < nf; i++) { const p = pontoTrilho(i / nf); ee.set(-(p.inclina ?? 0), p.rumo + (R() - .5) * .08 + (i % 2 ? PI : 0), 0); if (i % 2) ee.x *= -1; dorm.setMatrixAt(i, mm.compose(V(p.x, p.y, p.z), qq.setFromEuler(ee), V(1, 1, 1))) } dorm.castShadow = dorm.receiveShadow = true; dorm.frustumCulled = false; grupo.add(dorm)

  // ---- traças em reserva
  const gt = criarTraca(), tracas = Array.from({ length: 8 }, () => { const g = new T.Group(), c = new T.Mesh(gt.corpo, mat), k = new T.Mesh(gt.chave, mat), asas = [-1, 1].map((s) => { const a = new T.Group(), m = new T.Mesh(gt.asa, pano); m.scale.x = s; m.castShadow = true; a.position.set(s * .1, .12, .12); a.add(m); g.add(a); return a }); k.position.set(0, .22, -.05); k.rotation.x = PI / 2; c.castShadow = true; g.add(c, k); g.scale.setScalar(1.25); g.rotation.order = 'YXZ'; g.visible = false; grupo.add(g); return { g, k, asas } })
  const alvoM = new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 q; void main(){ q=position.xy; vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.); float s=max(1.,-c.z*.075); gl_Position=projectionMatrix*(c+vec4(position.xy*s,0.,0.)); }', fragmentShader: 'varying vec2 q; uniform float t; void main(){ float r=length(q), a=atan(q.y,q.x)+t*1.4, w=smoothstep(.07,.02,abs(r-1.)); gl_FragColor=vec4(vec3(1.,.46,.16)*w*step(.0,sin(a*4.)+.35)*(.75+.25*sin(t*7.)),1.); }' })
  const marcas = Array.from({ length: 4 }, () => { const m = new T.Mesh(new T.PlaneGeometry(2.4, 2.4), alvoM); m.renderOrder = 12; m.frustumCulled = false; m.visible = false; grupo.add(m); return m })

  // ---- rolhas, torrões, fumo e fiapos
  const pr = new Peca(); pr.torno([[0, -.17], [.085, -.165], [.10, -.13], [.125, .13], [.115, .17], [0, .175]], COR.rolha, { pano: .4, r: [PI / 2, 0, 0] }, 14); const rolhas = new T.InstancedMesh(pr.geo(), mat, 40); rolhas.castShadow = true; rolhas.frustumCulled = false; rolhas.count = 0; grupo.add(rolhas)
  const riscos = new T.InstancedMesh(new T.CylinderGeometry(.05, .004, 1.7, 6, 1, true).rotateX(PI / 2).translate(0, 0, -.95), new T.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: .28, depthWrite: false, blending: T.AdditiveBlending, fog: false }), 40); riscos.frustumCulled = false; riscos.count = 0; grupo.add(riscos)
  const mAcucar = new T.MeshPhysicalMaterial({ color: 0xfff6e4, roughness: .55, emissive: 0xffd9a0, emissiveIntensity: .22, sheen: .6 }); mAcucar.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vL;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n vL=position;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vL; float ha(vec3 p){ return fract(sin(dot(floor(p),vec3(12.9,78.2,37.7)))*43758.5); }\nvoid main() {').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 q=vL*34.; normal=normalize(normal+(vec3(ha(q),ha(q+9.),ha(q+21.))-.5)*.34); }') }
  const torroes = TORROES.map((t) => { const m = new T.Mesh(new RoundedBoxGeometry(.72, .72, .72, 3, .09), mAcucar); m.position.set(t.x, t.y, t.z); m.castShadow = true; grupo.add(m); return m })
  const NP = 220, part = Array.from({ length: NP }, () => ({ v: 0, p: V(), d: V(), c: new T.Color(), s: 1, l: 1, g: 0 })), pa = new Float32Array(NP * 3), pc = new Float32Array(NP * 4), ps = new Float32Array(NP), pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pa, 3)); pg.setAttribute('cor', new T.BufferAttribute(pc, 4)); pg.setAttribute('tam', new T.BufferAttribute(ps, 1)); const up = { alt: { value: 900 } }
  const po = new T.Points(pg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: up, vertexShader: 'attribute vec4 cor; attribute float tam; uniform float alt; varying vec4 c; void main(){ c=cor; vec4 v=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; gl_PointSize=alt*tam/max(-v.z,.4); }', fragmentShader: 'varying vec4 c; void main(){ vec2 q=gl_PointCoord-.5; float d=length(q); float s=smoothstep(.5,.08,d); gl_FragColor=vec4(c.rgb*(.75-.5*q.y),c.a*s); }' })); po.frustumCulled = false; po.renderOrder = 9; grupo.add(po); let prox = 0
  const solta = (x, y, z, n, { cor = [.9, .84, .74], forca = 1, tam = .3, vida = 1, sobe = 0, cai = 0 } = {}) => { for (let i = 0; i < n; i++) { const q = part[prox++ % NP]; q.v = q.l = vida * (.7 + Math.random() * .6); q.p.set(x, y, z); q.d.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(forca * 2); q.d.y += sobe; q.c.setRGB(...cor); q.s = tam * (.6 + Math.random() * .8); q.g = cai } }

  const voa = [] // engrenagem entregue a voar para o encaixe
  const eixo = V(), a = V(), O = V(0, 0, 0), Z = V(0, 0, 1), U = V(1, 1, 1); let fumo = 0, rodaCk = 0
  return {
    grupo, aviao: aviao.g, locomotiva: trem.carros[0],
    evento(v, jogo) {
      if (v.tipo === 'traca') { const q = jogo.tracas?.find((x) => x.id === v.indice || x.id === v.id); const x = v.x ?? q?.x, y = v.y ?? q?.y, z = v.z ?? q?.z; if (x != null) { solta(x, y, z, 14, { cor: [.80, .66, .45], forca: 2.6, tam: .22, vida: .7, cai: 3 }); solta(x, y, z, 6, { cor: [1.6, 1.1, .4], forca: 4, tam: .10, vida: .5 }) } }
      if (v.tipo === 'entrega') { const m = new T.Mesh(trem.gg, mat); m.castShadow = true; trem.pecas[v.indice]?.getWorldPosition(m.position); voa.push({ m, de: m.position.clone(), t: 0 }); grupo.add(m); solta(m.position.x, m.position.y, m.position.z, 16, { cor: [1.6, 1.15, .45], forca: 3, tam: .13, vida: .9 }) }
      if (v.tipo === 'torrao' || v.tipo === 'acucar') { const t = TORROES[v.indice]; if (t) solta(t.x, t.y, t.z, 18, { cor: [1.3, 1.2, 1.05], forca: 3, tam: .11, vida: .7, cai: 4 }) }
    },
    atualizar(t, dt, jogo, alt = 900) {
      up.alt.value = alt; alvoM.uniforms.t.value = t; const v = jogo.aviao
      aviao.g.position.set(v.x, v.y, v.z); aviao.g.rotation.set(-v.inclina, v.rumo, v.rola); aviao.helice.rotation.z = t * 31; aviao.disco.material.uniforms.a.value = t * 23; aviao.ck.rotation.z = t * 2.6
      const tr = jogo.trem; tr.carros.forEach((c, i) => { const o = trem.carros[i]; if (!o) return; o.position.set(c.x, c.y, c.z); o.rotation.set(-(c.inclina ?? 0), c.rumo, sin(t * 9 + i * 1.7) * .012 * tr.velocidade) }); rodaCk += dt * 2.5 * tr.velocidade; trem.ck.rotation.set(0, -PI / 2, rodaCk)
      trem.pecas.forEach((o, i) => { o.visible = i >= tr.entregues })
      if ((fumo -= dt) < 0) { fumo = .10 / max(.25, tr.velocidade); a.set(0, 2.55, 1.1).applyMatrix4(trem.carros[0].matrixWorld); solta(a.x, a.y, a.z, 1, { cor: [.92, .87, .80], forca: .25, tam: .55, vida: 1.7, sobe: 1.5 }) }
      let k = 0, mk = 0
      for (const q of jogo.tracas) { const o = tracas[k++]; if (!o) break; o.g.visible = true; o.g.position.set(q.x, q.y, q.z); const cai = q.estado === 'cai', pousa = q.estado === 'pousa'; o.g.rotation.set(cai ? q.t * 7 : pousa ? 0 : -.12, q.rumo + (cai ? q.t * 9 : 0), cai ? q.t * 5 : sin(t * 3 + q.id) * .15); const b = pousa ? .35 + .30 * sin(t * 5 + q.id) : .15 + .85 * sin(t * (cai ? 9 : 24) + q.id * 2); o.asas[0].rotation.z = -b; o.asas[1].rotation.z = b; o.k.rotation.z = t * 5; if (!cai && mk < marcas.length) { marcas[mk].visible = true; marcas[mk].position.set(q.x, q.y, q.z); mk++ } }
      for (; k < tracas.length; k++) tracas[k].g.visible = false; for (; mk < marcas.length; mk++) marcas[mk].visible = false
      let n = 0; for (const r of jogo.rolhas) { if (n >= 40) break; eixo.set(r.dx, r.dy, r.dz).normalize(); qq.setFromUnitVectors(Z, eixo); mm.compose(a.set(r.x, r.y, r.z), qq, U); rolhas.setMatrixAt(n, mm); riscos.setMatrixAt(n, mm); n++ } rolhas.count = riscos.count = n; rolhas.instanceMatrix.needsUpdate = riscos.instanceMatrix.needsUpdate = true
      torroes.forEach((o, i) => { o.visible = !jogo.torroes.has(i); o.rotation.set(t * .7 + i, t * .9 + i * 2, 0); o.position.y = TORROES[i].y + sin(t * 1.6 + i) * .18 })
      for (let i = voa.length - 1; i >= 0; i--) { const q = voa[i]; q.t = min(1, q.t + dt * .75); const u = q.t * q.t * (3 - 2 * q.t); q.m.position.lerpVectors(q.de, O.set(ENGRENAGEM.x - .6, ENGRENAGEM.y, ENGRENAGEM.z), u); q.m.position.y += sin(u * PI) * 3.5; q.m.rotation.set(0, u * PI * 3 + PI / 2 * u, t * 4); if (q.t >= 1) { grupo.remove(q.m); solta(ENGRENAGEM.x - 1, ENGRENAGEM.y, ENGRENAGEM.z, 22, { cor: [1.7, 1.2, .45], forca: 4, tam: .16, vida: 1 }); voa.splice(i, 1) } }
      part.forEach((q, i) => { if (q.v > 0) { q.v -= dt; q.d.multiplyScalar(exp(-dt * 2.2)); q.d.y -= q.g * dt; q.p.addScaledVector(q.d, dt) } const f = max(0, q.v / q.l); pa.set([q.p.x, q.p.y, q.p.z], i * 3); pc.set([q.c.r, q.c.g, q.c.b, f * f * (q.s > .4 ? .34 : .9)], i * 4); ps[i] = f > 0 ? q.s * (1 + (1 - f) * 1.7) : 0 }); for (const n of ['position', 'cor', 'tam']) pg.attributes[n].needsUpdate = true
    },
  }
}
