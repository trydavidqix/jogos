// As três peças-chave da fase 3: a ostra gigante, o ninho da pérola de fogo e a raia-guardiã com a sua coluna de água.
import * as T from 'three'
import { altura, CONCHA, PEROLA_FOGO, SALA, TANQUE } from './plano.js'
import { chifre, leque, vivo } from './corais.js'
import { sorte } from '../fase1/mata.js'
import { mar } from './luz3.js'
const { PI, sin, cos, abs, min, max, exp } = Math, mix = (a, b, t) => a + (b - a) * t
const RUIDO = 'float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float r2(vec2 p){ vec2 i=floor(p),q=fract(p); q=q*q*(3.-2.*q); return mix(mix(h2(i),h2(i+vec2(1,0)),q.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),q.x),q.y); }'
/** Grelha nu×nv de fn(u,v) → [x,y,z]. */
function pano(nu, nv, fn, vira = false) { const p = [], uv = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(...fn(i / nu, j / nv)); uv.push(i / nu, j / nv) } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + nu + 1; vira ? ix.push(a, a + 1, c, a + 1, c + 1, c) : ix.push(a, c, a + 1, a + 1, c, c + 1) } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g }
function pinta(o, topo, corpo, brilho = '', vert = '') { const m = new T.MeshStandardMaterial(o); m.customProgramCacheKey = () => topo + corpo + brilho + vert; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { mq: { value: mar }, ...(o.userData?.u ?? {}) }); s.vertexShader = s.vertexShader.replace('void main() {', `varying vec2 vU; varying vec3 vP; uniform vec4 mq; ${topo}\nvoid main() { vU=uv; vP=position;`).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vert); s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec2 vU; varying vec3 vP; uniform vec4 mq; ${RUIDO} ${topo}\nvoid main() {`).replace('#include <color_fragment>', '#include <color_fragment>\n' + corpo).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + brilho) }; return m }

// ---- ostra gigante: leque de sete ondas, casca rugosa, interior de nácar e manto pintado
function ostra() {
  const g = new T.Group(), R = CONCHA.r * 1.95, abre = 1.22, onda = (u) => sin(u * PI * 14 - PI / 2)
  const valva = (sinal, fora) => (u, v) => { const a = (u - .5) * 2 * abre, w = max(.02, v), raio = R * (.80 + .20 * cos(a)) * w * (1 + .035 * onda(u) * w), fundo = sin(min(1, w * 1.02) * PI) ** .8 * .62 + (fora ? .10 : 0), d = onda(u) * .16 * w * w; return [sin(a) * raio, sinal * -fundo * (1 - .25 * abs(u - .5)) + d + .02 * sinal + (fora ? -sinal * (.03 + .05 * max(0, onda(u)) * w) : 0), cos(a) * raio * .92 - (fora ? 0 : .01)] }
  const casca = pinta({ roughness: .92, side: T.DoubleSide }, '', '{ float l=fract(vU.y*13.+.35*r2(vU*vec2(30.,3.))), n=r2(vU*vec2(60.,26.)); vec3 c=mix(vec3(.20,.17,.15),vec3(.62,.55,.46),n*.7+.3*l); c=mix(c,vec3(.10,.16,.09),smoothstep(.55,.8,r2(vU*vec2(12.,7.)+4.))); diffuseColor.rgb*=c*(.62+.38*smoothstep(0.,.25,l)); }')
  const nacar = pinta({ roughness: .22, metalness: .05, side: T.DoubleSide }, '', '{ float e=r2(vU*vec2(9.,5.)); vec3 i=.5+.5*cos(6.283*(vU.y*1.3+e*.7+vU.x*.8+vec3(0.,.33,.62))); diffuseColor.rgb*=mix(vec3(.98,.92,.88),i*1.1+.15,.34)*(.75+.25*smoothstep(0.,.35,vU.y)); }', '{ float e=r2(vU*vec2(9.,5.)); vec3 i=.5+.5*cos(6.283*(vU.y*1.3+e*.7+vU.x*.8+vec3(0.,.33,.62))); totalEmissiveRadiance+=mix(vec3(.9,.85,.95),i,.6)*.13; }')
  const manto = pinta({ roughness: .5, side: T.DoubleSide }, '', '{ vec2 q=vU*vec2(150.,7.); vec2 i=floor(q); float s=smoothstep(.36,.18,length(fract(q)-.5-(vec2(h2(i),h2(i+7.))-.5)*.3))*step(.35,h2(i+3.)); vec3 c=mix(vec3(.035,.10,.34),vec3(.05,.42,.52),smoothstep(.2,.9,vU.y+.25*r2(vU*vec2(40.,3.)))); c=mix(c,vec3(.55,.18,.52),smoothstep(.55,.9,r2(vU*vec2(18.,2.)))*.7); diffuseColor.rgb*=mix(c,vec3(.45,1.,.85),s*.85); }', 'totalEmissiveRadiance+=diffuseColor.rgb*.34;', 'transformed.y+=.03*sin(mq.x*1.6+uv.x*40.)*uv.y;')
  const beira = (sinal) => (u, v) => { const p = valva(sinal, false)(u, .80 + .24 * v), k = sin(v * PI); return [p[0] * (1 + .02 * v), p[1] + sinal * (.10 * k + .05) + .05 * sin(u * PI * 44) * v, p[2] * (1 + .02 * v)] }
  const metade = (sinal) => { const o = new T.Group(); for (const [ge, m, s] of [[pano(150, 18, valva(sinal, true)), casca, true], [pano(150, 18, valva(sinal, false)), nacar, false], [pano(300, 6, beira(sinal)), manto, false]]) { const x = new T.Mesh(ge, m); x.castShadow = s; x.receiveShadow = true; o.add(x) } return o }
  const baixo = metade(1), cima = metade(-1); g.add(baixo, cima); const almofada = new T.Mesh(new T.SphereGeometry(1, 28, 14).scale(.72, .34, .6).translate(0, -.12, R * .50), manto); g.add(almofada)
  return { g, cima, R }
}

// ---- raia: um pano só, dobrado em cima e em baixo, com asas que batem no vértice
function raia() {
  const E = 2.9 // meia envergadura
  const pele = (lado) => (u, v) => { const s = (u - .5) * 2, k = abs(s), frente = .98 - 1.02 * k ** 1.7 + .10 * sin(k * PI), tras = -.95 + .98 * k ** .62 - .16 * sin(k * PI), z = mix(tras, frente, v), esp = .34 * (1 - k) ** 1.5 * sin(v * PI) ** .65 + .035 * (1 - k ** 3) * sin(v * PI) ** .5; return [s * E * (1 - .05 * k * v), lado * esp * (lado > 0 ? 1.05 : .62), z * 1.28] }
  const bate = 'float kA=abs(position.x)/2.9; float fA=sin(mq.x*1.9-kA*1.7)*(.75*kA*kA+.10*kA); transformed.y+=fA*1.05+.02; transformed.x*=1.-.07*fA*fA*kA; transformed.y+=.05*sin(mq.x*1.9)*smoothstep(-.2,-3.,position.z);'
  const dorso = `{ vec2 p=vP.xz; float k=abs(p.x), n=r2(p*5.)*.6+r2(p*17.)*.4; vec3 c=mix(vec3(.012,.040,.095),vec3(.020,.105,.185),smoothstep(-1.2,1.1,p.y)+.3*n-.2); c*=.75+.5*n; float cima=step(.0,lado);
    vec3 v=mix(vec3(.72,.78,.78),vec3(.45,.55,.60),smoothstep(1.2,2.9,k)); c=mix(v*(.85+.2*n),c,cima); float g=0.; for(int i=0;i<5;i++){ float q=float(i); g=max(g,smoothstep(.022,.006,abs(p.y-.35+q*.15+.18*(k-.4)*(k-.4)))*step(.24,k)*step(k,.62-q*.03)); } c*=1.-.65*g*(1.-cima); diffuseColor.rgb*=c; }`
  const luz = `{ vec2 p=vec2(abs(vP.x),vP.z); float cima=step(0.,lado), o=0.; vec2 q=p*vec2(5.2,5.2), i=floor(q); vec2 d=fract(q)-.5-(vec2(h2(i),h2(i+9.))-.5)*.55; float perto=smoothstep(.9,.1,abs(p.y-(.62-.13*p.x*p.x))); o=smoothstep(.20,.05,length(d))*step(.48-.35*perto,h2(i+4.)*.999*(.35+.65*perto)); float veia=smoothstep(.035,.0,abs(p.y-(.62-.13*p.x*p.x)))*smoothstep(0.,.3,p.x)*smoothstep(2.8,1.6,p.x); veia=max(veia,smoothstep(.030,.0,abs(p.y-(.12-.10*p.x*p.x)))*smoothstep(.2,.6,p.x)*smoothstep(2.2,1.2,p.x));
    float r=pow(1.-saturate(abs(dot(normal,normalize(vViewPosition)))),3.); totalEmissiveRadiance+=cima*vec3(1.,.66,.24)*(o*2.4+veia*1.3)*(.25+acesa*1.25)*(.8+.2*sin(mq.x*2.+p.x*4.))+vec3(.06,.42,.52)*r*r*(.10+.35*acesa); }`
  const acesa = { value: 0 }, mat = (l) => pinta({ roughness: .30, side: T.DoubleSide, userData: { u: { acesa, lado: { value: l } } } }, 'uniform float acesa,lado;', dorso, luz, bate), g = new T.Group(), a = mat(1), b = mat(-1)
  const poe = (ge, m) => { const o = new T.Mesh(ge, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; g.add(o) }; poe(pano(72, 22, pele(1)), a); poe(pano(72, 22, pele(-1), true), b)
  const fio = (pts, r0, r1, m) => { const c = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), tb = new T.TubeGeometry(c, 26, 1, 7), p = tb.attributes.position; for (let i = 0; i <= 26; i++) { const q = c.getPointAt(i / 26), r = mix(r0, r1, i / 26); for (let j = 0; j <= 7; j++) { const k = i * 8 + j; p.setXYZ(k, q.x + (p.getX(k) - q.x) * r, q.y + (p.getY(k) - q.y) * r, q.z + (p.getZ(k) - q.z) * r) } } tb.computeVertexNormals(); poe(tb, m) }
  fio([[0, .02, -1.05], [0, .03, -2.2], [.06, 0, -3.3], [0, -.03, -4.3]], .075, .008, a); for (const s of [-1, 1]) { fio([[s * .34, .02, 1.02], [s * .42, .02, 1.34], [s * .33, -.05, 1.62], [s * .20, -.12, 1.70]], .10, .035, a); const olho = new T.Mesh(new T.SphereGeometry(.062, 14, 10), new T.MeshStandardMaterial({ color: 0x05080a, roughness: .06 })); olho.position.set(s * .50, .085, .98); g.add(olho) }
  return { g, acesa }
}

export function criarCriaturas() {
  const grupo = new T.Group(), R = sorte(717), o = ostra(), chao = altura(CONCHA.x, CONCHA.z), luzes = []
  o.g.position.set(CONCHA.x, max(CONCHA.y, chao) + .42, CONCHA.z - o.R * .47); grupo.add(o.g)
  // ninho: corais escuros de pontas em brasa, abertos do lado de quem chega
  { const mc = vivo({ grao: .03, brilha: .7, ponta: [6, 2.0, .9], color: 0x4a2238 }), ml = vivo({ balanco: .05, alto: 1, brilha: .8, ponta: [5, 1.8, .9], color: 0x5c2030, side: T.DoubleSide }); for (let i = 0; i < 26; i++) { const a = i * 2.4, d = mix(.75, 2.1, R()), frente = max(0, sin(a)), x = PEROLA_FOGO.x + cos(a) * d, z = PEROLA_FOGO.z + sin(a) * d, s = mix(.8, 1.55, R()) * (1 - .55 * frente), m = new T.Mesh(i % 3 ? chifre(R, 1, 7, .06) : leque(R, 1), i % 3 ? mc : ml); m.position.set(x, altura(x, z) - .06, z); m.rotation.set(sin(a) * .30, R() * 6, -cos(a) * .30); m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; grupo.add(m) } }
  // raia e tanque
  const r = raia(); r.g.scale.setScalar(.84); grupo.add(r.g); let ang = 0, y = TANQUE.fundo + .7, sobe = 0, on = 0
  const lt = { x: TANQUE.x, y: SALA.agua - .5, z: TANQUE.z, cor: 0x6fe0e0, forca: 4, ligada: () => on > .2 }; luzes.push(lt)
  const uc = { mq: { value: mar }, sobe: { value: 0 } }, coluna = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 72, 40, true).translate(0, .5, 0).rotateY(PI), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.FrontSide, uniforms: uc,
    vertexShader: `uniform vec4 mq; uniform float sobe; varying vec2 u; varying vec3 n,v; ${RUIDO} void main(){ u=uv; float h=position.y, a=atan(position.z,position.x), rr=mix(4.3,3.0,smoothstep(0.,.55,h))+.35*sin(a*3.+h*7.-mq.x*2.4)*h+.25*sin(a*5.-h*11.+mq.x*3.)*h; vec3 p=vec3(${TANQUE.x.toFixed(1)}+cos(a)*rr,${SALA.agua.toFixed(2)}+h*sobe*9.6,${TANQUE.z.toFixed(1)}+sin(a)*rr); n=vec3(cos(a),0.,sin(a)); v=cameraPosition-p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform vec4 mq; uniform float sobe; varying vec2 u; varying vec3 n,v; ${RUIDO} void main(){ float t=mq.x, k=u.x*26.; vec2 q=vec2(k+u.y*5.,u.y*3.2*sobe-t*1.9); float f=r2(vec2(q.x*1.6,q.y))*.38+r2(vec2(q.x*4.1,q.y*1.7))*.36+r2(vec2(q.x*9.,q.y*3.))*.26; float fio=smoothstep(.46,.72,f), g=pow(1.-abs(dot(normalize(n),normalize(v))),2.); vec3 c=mix(vec3(.05,.34,.38),vec3(.80,.97,.93),fio)+vec3(1.,.75,.35)*pow(f,6.)*1.6; float a=(.20+.45*fio+.45*g)*smoothstep(1.,.72,u.y+.18*(f-.5))*smoothstep(0.,.05,sobe); gl_FragColor=vec4(c,a*.8); }` })); coluna.frustumCulled = false; coluna.renderOrder = 7; grupo.add(coluna)
  return { grupo, luzes, get altura() { return y },
    atualizar(t, dt, jogo, cam) {
      const longe = cam.position.z < -40; coluna.visible = sobe > .01; r.g.visible = cam.position.z < SALA.z0 + 2; o.g.visible = !longe
      o.cima.rotation.x = -.03 - jogo.concha * 1.02
      const v = jogo.altar.voltas, acorda = jogo.limpos || jogo.altar.ativo; on += ((acorda ? 1 : 0) - on) * (1 - exp(-dt * .9)); r.acesa.value = on * (.6 + v * .3)
      sobe += ((v >= 3 ? 1 : 0) - sobe) * (1 - exp(-dt * (v >= 3 ? 1.1 : 6))); uc.sobe.value = sobe
      const vel = on * (.55 + v * .16), raio = mix(0, 1.75, on) + (v >= 3 ? .25 * sobe : 0), yy = [-9.0, -8.6, -8.15, -4.6][min(3, v)] * on + (TANQUE.fundo + .62) * (1 - on); ang += dt * vel; y += (yy - y) * (1 - exp(-dt * 1.15)); if (!acorda) ang = 0
      r.g.position.set(TANQUE.x + cos(ang) * raio, y + sin(t * 1.9) * .10 * on, TANQUE.z - sin(ang) * raio); r.g.rotation.set(-.10 * on - .25 * sobe, ang + PI * on, -.17 * on, 'YXZ'); lt.y = max(SALA.agua - .6, y + .8)
    } }
}
