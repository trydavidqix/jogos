// O chão à volta das casas das ilhas: terra, areia, neve, basalto com lava ou uma ilha que flutua. A altura vem de ilhas.js.
import * as T from 'three'
import { CASAS, MEIO } from './ilhas.js'
const { sin, cos, PI, max, min, hypot } = Math
const RUIDO = /* glsl */`float th(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float tn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(th(i),th(i+vec2(1,0)),f.x),mix(th(i+vec2(0,1)),th(i+vec2(1,1)),f.x),f.y); }
float tf(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*tn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
vec2 celula(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ vec2 g=vec2(x,y),q=g+vec2(th(i+g),th(i+g+7.7))-f; float d=dot(q,q); if(d<a){b=a;a=d;}else b=min(b,d);} return vec2(sqrt(a),sqrt(b)-sqrt(a)); }`

export function criarTerreno(id) {
  const c = CASAS[id], u = { noite: { value: 0 }, t: { value: 0 }, c0: { value: new T.Color(c.solo[0]) }, c1: { value: new T.Color(c.solo[1]) }, c2: { value: new T.Color(c.solo[2]) } }
  const grupo = new T.Group(), ate = c.flutua ? 14.6 : c.mar != null ? 40 : 240, aneis = [], N = 128
  for (let r = .4, p = .4; r < ate; r += p) { aneis.push(r); if (r > 17) p *= 1.16 } aneis.push(ate)
  // na ilha que flutua, a beira segue o recorte de ilhas.js
  const beira = (a) => { let r = 15.6; while (c.terreno(MEIO.x + cos(a) * r, MEIO.z + sin(a) * r) == null && r > 9) r -= .1; return r }
  const h = (x, z) => c.terreno(x, z) ?? 0
  const pos = [MEIO.x, h(MEIO.x, MEIO.z), MEIO.z], idx = [], corte = c.flutua ? Array.from({ length: N }, (_, k) => beira(k / N * 2 * PI)) : null
  aneis.forEach((r, j) => { for (let k = 0; k < N; k++) {
    const a = k / N * 2 * PI, q = corte ? r / ate * corte[k] : r, x = MEIO.x + cos(a) * q, z = MEIO.z + sin(a) * q; pos.push(x, h(x, z), z)
    const b = 1 + j * N + k, d = 1 + j * N + (k + 1) % N; if (!j) idx.push(0, d, b); else idx.push(b - N, d - N, b, d - N, d, b)
  } })
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
  const m = new T.MeshStandardMaterial({ roughness: c.brilho ? .72 : .96 })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u)
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 tw;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\ntw=position;')
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 tw; uniform float noite,t; uniform vec3 c0,c1,c2; ${RUIDO}\nvoid main() {`)
      .replace('#include <map_fragment>', `
        vec2 q=tw.xz; float raio=length(q-vec2(${MEIO.x.toFixed(1)},${MEIO.z.toFixed(1)})), A=tf(q*.42+3.), B=tf(q*1.7-5.), fino=tn(q*9.), longe=smoothstep(14.,60.,length(tw-cameraPosition));
        vec3 k=mix(c0,c1,smoothstep(.38,.62,A)); k=mix(k,c2,smoothstep(.55,.70,B)*.75); k*=.86+.28*mix(fino,.5,longe);
        // caminho gasto, do começo até à porta
        float cam=smoothstep(1.7,.5,abs(q.x-2.5-sin(q.y*.5)*.5)+(B-.5)*1.4)*step(q.y,3.)*smoothstep(-16.,-13.,q.y);
        ${c.chaoTipo === 'pedra' && !c.lava ? 'vec2 pe=celula(q*1.5); float calc=smoothstep(11.5,8.,raio+(A-.5)*5.); vec3 laje=mix(vec3(.42,.37,.31),vec3(.60,.52,.42),th(floor(q*1.5)+pe.x*.01)+pe.x*.3)*(.8+.3*B); k=mix(k,mix(c1*.55,laje,smoothstep(.03,.12,pe.y)),max(calc,cam));' : c.brilho ? 'k=mix(k,c1*.90,cam*.45);' : c.lava ? 'k=mix(k,vec3(.20,.16,.155),cam*.7);' : c.chaoTipo === 'areia' ? 'float onda=sin(q.y*5.+sin(q.x*1.1)*1.6+A*9.); k*=1.+.07*onda*(1.-longe); k=mix(k,k*1.12,cam*.6);' : 'k=mix(k,vec3(.36,.25,.15)*(.75+.5*B),cam*.85);'}
        ${c.mar != null ? `float mol=smoothstep(.10,.0,tw.y-${c.mar.toFixed(2)}); k=mix(k,k*vec3(.50,.52,.50),mol);` : ''}
        diffuseColor.rgb=k;`)
      .replace('#include <emissivemap_fragment>', c.lava ? `
        vec2 rc=celula(tw.xz*.24+tf(tw.xz*.5)*.45); float some=1.-smoothstep(40.,120.,raio); float veio=smoothstep(.055,.0,rc.y)*smoothstep(12.5,17.5,raio+(A-.5)*4.)*smoothstep(.36,.58,tf(tw.xz*.11+9.))*some;
        totalEmissiveRadiance+=vec3(2.6,.62,.10)*veio*(.7+.3*sin(t*.8+tw.x*.6+tw.z*.4))+vec3(.32,.05,.01)*smoothstep(.22,.0,rc.y)*smoothstep(13.,18.,raio)*smoothstep(.36,.58,tf(tw.xz*.11+9.))*some;`
        : c.brilho ? `
        float gl=step(.9965,th(floor(tw.xz*22.)))*(1.-longe); totalEmissiveRadiance+=gl*vec3(.7,.85,1.)*(.5+.5*sin(t*1.6+tw.x*40.))*(1.-.6*noite);` : '')
  }
  const chao = new T.Mesh(g, m); chao.receiveShadow = true; grupo.add(chao); const soltos = [g, m]
  if (c.flutua) {
    // barriga de pedra da ilha: um cone torto, com camadas e pontas
    const V = [], I = [], C = [], R = 18, cor = new T.Color(), a0 = new T.Color('#6d6a78'), a1 = new T.Color('#4a4658'), a2 = new T.Color('#5f8a45')
    for (let j = 0; j <= R; j++) for (let k = 0; k < N; k++) {
      const a = k / N * 2 * PI, v = j / R, dente = .5 * sin(a * 5 + 1) + .5 * sin(a * 11 + v * 3), f = max(.02, (1 - v ** 1.25) * (1 + .10 * dente * v) - .05 * (j % 3 === 1) * (1 - v)), r = corte[k] * f
      const x = MEIO.x + cos(a) * r, z = MEIO.z + sin(a) * r; V.push(x, (j ? 0 : h(MEIO.x + cos(a) * corte[k], MEIO.z + sin(a) * corte[k])) - 13 * v - (j ? .5 + .5 * dente * v : 0), z)
      cor.copy(a0).lerp(a1, v * .8 + .2 * dente); if (j < 2) cor.lerp(a2, 1 - j * .45); C.push(cor.r, cor.g, cor.b)
      if (j < R) { const b = j * N + k, d = j * N + (k + 1) % N; I.push(b, d, b + N, d, d + N, b + N) }
    }
    const gb = new T.BufferGeometry(); gb.setAttribute('position', new T.Float32BufferAttribute(V, 3)); gb.setAttribute('color', new T.Float32BufferAttribute(C, 3)); gb.setIndex(I); gb.computeVertexNormals()
    const mb = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true }); grupo.add(new T.Mesh(gb, mb)); soltos.push(gb, mb)
  }
  if (['valdora', 'floresta', 'celeste'].includes(id)) grupo.add(relva(c, h, u, soltos, corte))
  return { grupo, u, livrar(chao) { grupo.children.forEach((o) => o.userData.livrar?.(chao)) }, liberar() { for (const s of soltos) s.dispose() } }
}

/** Tufos de relva baixa, a mexer com o vento. Fora do caminho, dos móveis e da casa. */
function relva(c, h, u, soltos, corte) {
  const V = [], I = [], F = 7
  for (let k = 0; k < F; k++) { const a = k / F * 2 * PI + .4 * sin(k * 5), l = .022, t = .13 + .10 * Math.abs(sin(k * 3.1)), d = .05 + .03 * sin(k * 2.7), x = cos(a) * d, z = sin(a) * d, n = V.length / 3
    V.push(x - sin(a) * l, 0, z + cos(a) * l, x + sin(a) * l, 0, z - cos(a) * l, x * 1.7 - sin(a) * l * .7, t * .6, z * 1.7 + cos(a) * l * .7, x * 1.7 + sin(a) * l * .7, t * .6, z * 1.7 - cos(a) * l * .7, x * 3, t, z * 3); I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2, n + 2, n + 3, n + 4) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(V.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I)
  const m = new T.MeshStandardMaterial({ roughness: .95, side: T.DoubleSide }); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('void main() {', 'uniform float t; varying float alto;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nalto=clamp(position.y/.2,0.,1.); vec3 on=instanceMatrix[3].xyz; transformed.xz+=alto*alto*.05*vec2(sin(t*1.7+on.x*.8+on.z*.5),cos(t*1.3+on.z*.9));')
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float alto;\nvoid main() {').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=.62+.62*alto;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);') }
  const pontos = [], az = (n) => { const v = sin(n * 127.1) * 43758.5453; return v - Math.floor(v) }
  for (let i = 0; i < 5200; i++) { const a = az(i) * 2 * PI, R = corte ? corte[Math.floor(a / 2 / PI * 128)] - .5 : 27, r = Math.sqrt(az(i + .5)) * R, x = MEIO.x + cos(a) * r, z = MEIO.z + sin(a) * r; if (sin(x * .9 + z * .4) + sin(z * 1.1 - x * .5) + az(i + .7) * 1.6 > .5) pontos.push([x, z, .8 + az(i + .2) * .9, az(i + .9)]) }
  const o = new T.InstancedMesh(g, m, pontos.length), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), c0 = new T.Color(c.solo[0]), c1 = new T.Color(c.solo[1]), cor = new T.Color(); o.receiveShadow = true; o.frustumCulled = false; soltos.push(g, m)
  // só depois de a casa estar no sítio se sabe onde há terra livre
  o.userData.livrar = (livre) => { let n = 0; for (const [x, z, e, v] of pontos) { if (!livre(x, z)) continue; M.compose(P.set(x, h(x, z) - .01, z), Q.setFromEuler(E.set(0, v * 6.3, 0)), S.set(e, e * (.8 + .5 * v), e)); o.setMatrixAt(n, M); o.setColorAt(n++, cor.copy(c0).lerp(c1, v * .8).multiplyScalar(1.05)) } o.count = n; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true }
  return o
}
