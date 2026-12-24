// Corais, esponjas e algas da fase 3: formas feitas à mão, com pontas claras e pólipos.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { geo } from '../fase1/mata.js'
import { mar } from './luz3.js'

const { PI, sin, cos, min, max, hypot, abs, sqrt, atan2 } = Math
const V = (x, y, z) => new T.Vector3(x, y, z), mix = (a, b, t) => a + (b - a) * t

/** Tubo por pontos com poucos anéis: um coral tem centenas de ramos. */
function tubo(pts, raios, lados = 6, rugas = 0, R = Math.random, an = 3) {
  const pos = [], uv = [], idx = [], c = new T.CatmullRomCurve3(pts), fr = c.computeFrenetFrames(an, false), p = V(), fase = R() * 6
  for (let i = 0; i <= an; i++) { const t = i / an, k = t * (raios.length - 1), a = Math.floor(min(k, raios.length - 1.001)), r = raios[a] + (raios[a + 1] - raios[a]) * (k - a), N = fr.normals[i], Q = fr.binormals[i]; c.getPoint(t, p); for (let j = 0; j <= lados; j++) { const g = j / lados * 2 * PI, q = r * (1 + rugas * sin(g * 3 + fase + t * 5)), x = cos(g) * q, y = sin(g) * q; pos.push(p.x + N.x * x + Q.x * y, p.y + N.y * x + Q.y * y, p.z + N.z * x + Q.z * y); uv.push(j / lados, t) } }
  const w = lados + 1; for (let i = 0; i < an; i++) for (let j = 0; j < lados; j++) { const a = i * w + j; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w) } return geo(pos, null, uv, idx)
}
/** Marca cada ponto com 0 na base e 1 na ponta. */
function pontas(g, fn) { const p = g.attributes.position, a = new Float32Array(p.count); for (let i = 0; i < p.count; i++) a[i] = min(1, max(0, fn(p.getX(i), p.getY(i), p.getZ(i), i))); g.setAttribute('ponta', new T.BufferAttribute(a, 1)); return g }
const junta = (l) => { const g = mergeGeometries(l); l.forEach((x) => x.dispose()); return g }
const tampa = (p, r) => { const g = new T.SphereGeometry(r, 5, 3); g.translate(p.x, p.y, p.z); return g }

/**
 * Material dos vivos. grao: tamanho dos pólipos; sulco: labirinto de coral-cérebro; balanco: metros na ponta;
 * brilha: luz própria das pontas dentro da fenda.
 */
export function vivo({ grao = 0, sulco = 0, balanco = 0, alto = 1, brilha = 1, passa = 0, lado = T.FrontSide, aspero = .72, ponta = [1.5, 1.4, 1.3], ...o } = {}) {
  const m = new T.MeshStandardMaterial({ roughness: aspero, side: lado, ...o })
  m.customProgramCacheKey = () => 'vivo' + JSON.stringify([grao, sulco, balanco, alto, brilha, passa, ponta])
  m.onBeforeCompile = (s) => {
    s.uniforms.marV = { value: mar }
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float ponta; varying float vK; varying vec3 vL; varying vec3 vO; uniform vec4 marV;\nvoid main() {').replace('#include <begin_vertex>', `#include <begin_vertex>
      vK=ponta; vL=position; 
      #ifdef USE_INSTANCING
        mat4 mI=modelMatrix*instanceMatrix;
      #else
        mat4 mI=modelMatrix;
      #endif
      vO=mI[3].xyz;
      ${balanco ? `{ vec3 w=(mI*vec4(position,1.)).xyz; float k=clamp(position.y/${f(alto)},0.,1.3); k*=k; float a=marV.x*.75+vO.x*.35+vO.z*.28;
        vec3 d=${f(balanco)}*k*vec3(sin(a)+.35*sin(a*2.3+w.y*1.4),-.25*k*abs(sin(a)),.7*cos(a*.83)+.3*sin(a*1.9+w.y)); mat3 r=mat3(mI); transformed+=(transpose(r)*d)/max(dot(r[0],r[0]),1e-5); }` : ''}`)
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying float vK; varying vec3 vL, vO; uniform vec4 marV;
      float hv(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
      float rv(vec3 p){ vec3 i=floor(p),q=fract(p); q=q*q*(3.-2.*q); return mix(mix(mix(hv(i),hv(i+vec3(1,0,0)),q.x),mix(hv(i+vec3(0,1,0)),hv(i+vec3(1,1,0)),q.x),q.y),mix(mix(hv(i+vec3(0,0,1)),hv(i+vec3(1,0,1)),q.x),mix(hv(i+vec3(0,1,1)),hv(i+vec3(1,1,1)),q.x),q.y),q.z); }
      float polipos(vec3 p){ vec3 i=floor(p); float a=9.; for(int z=-1;z<=1;z++) for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec3 g=i+vec3(x,y,z); vec3 o=g+.5+.35*(vec3(hv(g),hv(g+17.),hv(g+31.))*2.-1.)-p; a=min(a,dot(o,o)); } return a; }
      float relevo=0.;
      void main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float n=rv(vL*3.1+vO), dl=length(vViewPosition); diffuseColor.rgb*=.72+.56*n;
        ${grao ? `{ float q=polipos(vL/${f(grao)}); relevo=(1.-smoothstep(.02,.32,q))*(1.-smoothstep(5.,11.,dl)); diffuseColor.rgb*=1.+.55*relevo-.18*(1.-smoothstep(5.,11.,dl)); }` : ''}
        ${sulco ? `{ vec3 p=vL*${f(sulco)}; p+=1.7*vec3(rv(p*.45),rv(p*.45+9.),rv(p*.45+21.)); float q=sin(p.x*2.1+1.6*sin(p.y*1.7+p.z))*cos(p.z*2.1+1.6*sin(p.x*1.5-p.y)); relevo=smoothstep(-.30,.34,q); diffuseColor.rgb*=mix(vec3(.34,.40,.38),vec3(1.22,1.16,1.),relevo); }` : ''}
        diffuseColor.rgb*=mix(vec3(.30,.32,.36),vec3(1.),smoothstep(0.,.45,vK)); diffuseColor.rgb=mix(diffuseColor.rgb,min(diffuseColor.rgb*vec3(${ponta.map(f)})+.05,vec3(1.)),smoothstep(.62,1.,vK)); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      ${grao || sulco ? `{ vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition); vec3 r1=cross(sy,normal), r2=cross(normal,sx); float det=dot(sx,r1); float e=${f(sulco ? .035 : grao * .35)}; vec3 gr=sign(det)*(dFdx(relevo)*e*r1+dFdy(relevo)*e*r2); normal=normalize(abs(det)*normal-gr); }` : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float fz=smoothstep(3.,-6.,vO.z)*smoothstep(-50.,-42.,vO.z); totalEmissiveRadiance+=diffuseColor.rgb*fz*${f(brilha)}*(.10+pow(vK,3.)*1.5*(.72+.28*sin(marV.x*1.1+vO.x*2.+vO.z)));
        ${passa ? `totalEmissiveRadiance+=diffuseColor.rgb*${f(passa)}*(.35+.65*vK)*marV.y;` : ''} }`)
  }
  return m
}
const f = (n) => Number(n).toFixed(4)

/** Coral-chifre: ramos que se abrem e voltam a subir para a luz. */
export function chifre(R, alt = 1, ramos = 7, r0 = .055) {
  const l = []; const cresce = (o, d, c, r, n) => {
    const m = o.clone().addScaledVector(d, c * .5).add(V((R() - .5) * c * .2, c * .04, (R() - .5) * c * .2)), e = o.clone().addScaledVector(d, c).add(V(0, c * .22, 0)); l.push(tubo([o, m, e], [r, r * .86, r * (n ? .68 : .34)], 5, .06, R, 2)); if (!n) { l.push(tampa(e, r * .36)); return }
    const q = 2 + (R() > .55); for (let i = 0; i < q; i++) { const a = R() * 2 * PI, b = mix(.35, .75, R()); cresce(i ? m.clone().lerp(e, R()) : e, d.clone().add(V(cos(a) * b, .32, sin(a) * b)).normalize(), c * mix(.55, .8, R()), r * .68, n - 1) }
  }
  for (let i = 0; i < ramos; i++) { const a = i * 2.4 + R(), b = mix(.3, 1.05, R()); cresce(V(cos(a) * .06, -.08, sin(a) * .06), V(cos(a) * b, .8, sin(a) * b).normalize(), alt * mix(.28, .42, R()), r0 * mix(.8, 1.15, R()), 2) }
  return pontas(junta(l), (x, y, z) => hypot(x, y, z) / alt)
}
/** Coral-mesa: pé curto e prato largo com bordas recortadas e dedinhos por cima. */
export function mesa(R, r = 1) {
  const l = [tubo([V(0, -.15, 0), V(.03, .22 * r, 0), V(0, .42 * r, 0)], [.17 * r, .11 * r, .26 * r], 9, .1, R, 5)], fz = [R() * 6, R() * 6, R() * 6], borda = (a) => r * (1 + .10 * sin(a * 3 + fz[0]) + .07 * sin(a * 7 + fz[1]) + .035 * sin(a * 17 + fz[2])), alt = (q, a) => .42 * r + .14 * r * q * q + .05 * r * sin(a * 3 + fz[1]) * q
  for (const lado of [1, 0]) { const pos = [], uv = [], idx = [], na = 48, nr = 7; for (let i = 0; i <= nr; i++) for (let j = 0; j <= na; j++) { const a = j / na * 2 * PI, q = i / nr, e = borda(a) * q; pos.push(cos(a) * e, alt(q, a) - (lado ? 0 : .055 * r * (1.25 - q)), sin(a) * e); uv.push(q, a) } for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j, b = a + na + 1; lado ? idx.push(a, a + 1, b, a + 1, b + 1, b) : idx.push(a, b, a + 1, a + 1, b, b + 1) } l.push(geo(pos, null, uv, idx)) }
  const nd = 150; for (let i = 0; i < nd; i++) { const q = sqrt((i + R()) / nd) * .98, a = i * 2.399, e = borda(a) * q, h = r * mix(.05, .10, R()) * (1.15 - q * .4), g = new T.ConeGeometry(r * .022, h, 5, 1, true); g.rotateX((R() - .5) * .5); g.translate(cos(a) * e, alt(q, a) + h * .45, sin(a) * e); l.push(g) }
  return pontas(junta(l), (x, y, z) => hypot(x, z) / r * .95 + (y > alt(hypot(x, z) / r, atan2(z, x)) + .03 * r ? .3 : 0))
}
/** Cúpula do coral-cérebro. */
export function cerebro(R, r = 1) {
  const g = new T.IcosahedronGeometry(r, 4), p = g.attributes.position, s = R() * 9; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .09 * sin(x * 2.3 / r + s) * cos(z * 2.7 / r + s) + .05 * sin(y * 4 / r + x * 3 / r); p.setXYZ(i, x * k, max(-.25 * r, y * k * .72), z * k) }
  g.computeVertexNormals(); return pontas(g, (x, y) => .35 + y / r * .45)
}
/** Leque-do-mar: ramos num plano, com malha fina a uni-los. */
export function leque(R, alt = 1) {
  const l = [], cresce = (x, y, a, c, r, n) => { const ex = x + sin(a) * c, ey = y + cos(a) * c, z = .05 * sin(x * 4 + y * 3) * alt, ez = .05 * sin(ex * 4 + ey * 3) * alt; l.push(tubo([V(x, y, z), V((x + ex) / 2 + .02 * alt * (R() - .5), (y + ey) / 2, (z + ez) / 2), V(ex, ey, ez)], [r, r * .8, r * .62], 3, 0, R, 1)); if (!n) return; const q = n > 3 ? 3 : 2; for (let i = 0; i < q; i++) cresce(ex, ey, a * .82 + (i - (q - 1) / 2) * mix(.5, .85, R()), c * mix(.70, .88, R()), r * .66, n - 1) }
  cresce(0, -.05, (R() - .5) * .2, alt * .20, .032 * alt, 5); return pontas(junta(l), (x, y) => hypot(x, y) / alt)
}
/** Esponjas em tubo, ocas, em família. */
export function esponja(R, alt = 1, n = 6) {
  const l = []; for (let i = 0; i < n; i++) { const a = i * 2.4 + R(), d = i ? mix(.12, .30, R()) * alt : 0, h = alt * mix(.45, 1, i ? R() : 1), r = alt * mix(.07, .11, R()), t = V(cos(a) * d * .7, 0, sin(a) * d * .7), o = V(cos(a) * d, 0, sin(a) * d); l.push(tubo([o.clone().setY(-.08), o.clone().add(t).setY(h * .5), o.clone().addScaledVector(t, 1.3).setY(h), o.clone().addScaledVector(t, 1.32).setY(h * 1.03), o.clone().addScaledVector(t, 1.3).setY(h * .99), o.clone().addScaledVector(t, 1.1).setY(h * .62)], [r * .72, r, r * 1.16, r * 1.05, r * .80, r * .5], 11, .05, R, 10)) }
  return pontas(junta(l), (x, y) => y / alt)
}
/** Anémona: coroa de tentáculos macios. */
export function anemona(R, r = 1, n = 48) {
  const l = [tubo([V(0, -.1, 0), V(0, .16 * r, 0), V(0, .30 * r, 0)], [.34 * r, .28 * r, .40 * r], 14, .04, R)]
  for (let i = 0; i < n; i++) { const q = sqrt((i + .5) / n), a = i * 2.399, c = r * mix(.42, .66, R()), o = V(cos(a) * q * .34 * r, .27 * r, sin(a) * q * .34 * r), d = V(cos(a) * q * .9, 1, sin(a) * q * .9).normalize(), e = o.clone().addScaledVector(d, c); e.x += (R() - .5) * .16 * r; e.z += (R() - .5) * .16 * r; l.push(tubo([o, o.clone().lerp(e, .55).add(V(0, .05 * r, 0)), e], [.036 * r, .030 * r, .026 * r], 4, 0, R, 3)); const t = tampa(e, .040 * r); l.push(t) }
  return pontas(junta(l), (x, y, z) => (hypot(x, y - .27 * r, z) / r - .12) * 1.9)
}
/** Coral-alface: folhas onduladas em roseta. */
export function alface(R, r = 1, n = 9) {
  const l = []; for (let i = 0; i < n; i++) { const a0 = i * 2.4, inc = mix(.25, 1.0, i / n), larg = mix(1.3, 2.0, R()), pos = [], uv = [], idx = [], na = 14, nr = 6, fz = R() * 6, c = r * mix(.55, 1, i / n); for (let k = 0; k <= nr; k++) for (let j = 0; j <= na; j++) { const t = k / nr, u = j / na - .5, a = a0 + u * larg, q = c * t, on = .09 * r * t * t * sin(u * 19 + fz); pos.push(cos(a) * (q * sin(inc) + .06 * r) + cos(a) * on, q * cos(inc) - .05 + abs(on) * .4 - .15 * r * u * u, sin(a) * (q * sin(inc) + .06 * r) + sin(a) * on); uv.push(t, u) } for (let k = 0; k < nr; k++) for (let j = 0; j < na; j++) { const a = k * (na + 1) + j, b = a + na + 1; idx.push(a, a + 1, b, a + 1, b + 1, b) } l.push(pontas(geo(pos, null, uv, idx), (x, y, z, q) => Math.floor(q / (na + 1)) / nr)) }
  return junta(l)
}
/** Alga gigante: fita que sobe com folhas alternadas e boias. */
export function kelp(R, alt = 8) {
  const pos = [], uv = [], idx = [], n = Math.round(alt * 2.6), curva = (y) => V(sin(y * .5) * .22, y, cos(y * .37) * .18), talo = tubo([0, .33, .66, 1].map((t) => curva(t * alt)), [.028, .024, .018, .008], 4, 0, R, 10), boias = []
  for (let i = 1; i < n; i++) { const y = alt * i / n, a = i * 2.4 + R() * .5, c = mix(.55, .95, R()) * (1.12 - .45 * i / n), o = curva(y), b = pos.length / 3; for (let k = 0; k <= 5; k++) { const t = k / 5, w = .075 * sin(PI * min(1, t * .88 + .12)) * (1 + .22 * sin(k * 2.3)), q = V(o.x + cos(a) * c * t, o.y + c * (.42 * t - .55 * t * t), o.z + sin(a) * c * t); for (const s of [-1, 1]) { pos.push(q.x - sin(a) * w * s, q.y + .03 * sin(k * 1.9 + s), q.z + cos(a) * w * s); uv.push(s * .5 + .5, t) } if (k < 5) { const e = b + k * 2; idx.push(e, e + 1, e + 2, e + 1, e + 3, e + 2) } } if (i % 2) boias.push(tampa(V(o.x + cos(a) * .06, o.y, o.z + sin(a) * .06), .034)) }
  return pontas(junta([talo, geo(pos, null, uv, idx), ...boias]), (x, y, z) => .35 + hypot(x, z) * .5 + y / alt * .25)
}
/** Tufo de erva-marinha. */
export function relva(R, n = 11, alt = .6) {
  const pos = [], uv = [], idx = []; for (let i = 0; i < n; i++) { const a = R() * 2 * PI, d = R() * .16, g = R() * 2 * PI, h = alt * mix(.55, 1.1, R()), b = pos.length / 3, dob = mix(.05, .28, R()) * h; for (let k = 0; k <= 4; k++) { const t = k / 4, w = .011 * (1 - t * .8) + .001; for (const s of [-1, 1]) { pos.push(cos(a) * d + cos(g) * dob * t * t - sin(g) * w * s, h * t - .03, sin(a) * d + sin(g) * dob * t * t + cos(g) * w * s); uv.push(s * .5 + .5, t) } if (k < 4) { const e = b + k * 2; idx.push(e, e + 1, e + 2, e + 1, e + 3, e + 2) } } }
  return pontas(geo(pos, null, uv, idx), (x, y) => y / alt)
}
/** Estrela-do-mar deitada. */
export function estrela(R, r = .22) {
  const novo = [], uv = [], idx = [], na = 50, nr = 5; for (let k = 0; k <= nr; k++) for (let j = 0; j <= na; j++) { const t = k / nr, a = j / na * 2 * PI, b = .34 + .66 * abs(cos(a * 2.5)) ** 2.2, q = r * t * b; novo.push(cos(a) * q, .05 * (r / .22) * (1 - t * t) * (.55 + .45 * b) + .004, sin(a) * q); uv.push(t, a) } for (let k = 0; k < nr; k++) for (let j = 0; j < na; j++) { const a = k * (na + 1) + j, b = a + na + 1; idx.push(a, a + 1, b, a + 1, b + 1, b) }
  return pontas(geo(novo, null, uv, idx), (x, y, z) => hypot(x, z) / r)
}
