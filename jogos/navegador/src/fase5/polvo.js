// O polvo gigante da baía: corpo único esculpido por distância, oito braços com ventosas calculados a cada quadro,
// pele molhada que muda de cor com o humor. Assustado, nunca mau.
import * as T from 'three'
import { onda, suave, mistura } from './plano.js'
const { sin, cos, min, max, abs, hypot, exp, sqrt, atan2, PI } = Math
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lim = (v) => min(1, max(0, v))

// ---- corpo: raios a partir de um centro até à superfície da união suave de elipsoides
const uniao = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25 }
const elipse = (x, y, z, a, b, c) => { const k0 = hypot(x / a, y / b, z / c), k1 = hypot(x / a / a, y / b / b, z / c / c); return k1 < 1e-6 ? -min(a, b, c) : k0 * (k0 - 1) / k1 }
export const OLHO = { x: 1.90, y: 2.0, z: 2.22, r: 1.16 }
function corpo(x, y, z) {
  const c = cos(-.62), s = sin(-.62), dy = y - 4.9, dz = z + 3.1, my = dy * c - dz * s, mz = dy * s + dz * c // manto tombado para trás
  let d = elipse(x, my, mz, 3.35 + .42 * max(-.6, my / 4), 4.7, 3.5 + .3 * max(-.6, my / 4)) + .16 * sin(x * 1.1) * sin(my * .9 + 1) * sin(mz * .9)
  d = uniao(d, elipse(x, y - 1.3, z - .5, 2.65, 2.0, 2.5), 2.4) // cabeça
  d = uniao(d, elipse(x, y + 1.5, z - .2, 4.3, 1.5, 4.3), 2.6) // saia entre os braços
  const ax = abs(x); d = uniao(d, hypot(ax - OLHO.x, y - OLHO.y, z - OLHO.z + .30) - 1.22, 1.1) // órbitas
  d = uniao(d, hypot(ax - 2.0, y - 2.95, z - 1.9) - .46, .8) // sobrancelhas de pele
  return d
}
function geoCorpo(nu = 150, nv = 110) {
  const p = [], ix = [], o = V(0, 1.6, -.4), d = V()
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const a = i / nu * 2 * PI, b = j / nv * PI; d.set(sin(b) * sin(a), cos(b), sin(b) * cos(a)); let t = .4
    for (let k = 0; k < 90; k++) { const q = corpo(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t); if (abs(q) < .002) break; t += q * .7 }
    p.push(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t)
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + nu + 1; ix.push(a, a + 1, c, a + 1, c + 1, c) }
  const g = new T.BufferGeometry(), n = [], e = .03; g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix)
  for (let i = 0; i < p.length; i += 3) { const [x, y, z] = [p[i], p[i + 1], p[i + 2]]; d.set(corpo(x + e, y, z) - corpo(x - e, y, z), corpo(x, y + e, z) - corpo(x, y - e, z), corpo(x, y, z + e) - corpo(x, y, z - e)).normalize(); n.push(d.x, d.y, d.z) }
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('pele', new T.Float32BufferAttribute(p.flatMap((v, i) => i % 3 ? [] : [p[i], p[i + 1], p[i + 2], 0]), 4)); return g
}

// ---- braço em repouso: cada vértice sabe o seu t, o ângulo, a saliência e a normal nesse referencial
const ANEIS = 54, LADOS = 14, COMP = 27
const grosso = (t) => 1.02 * (1 - t) ** .82 * (1 - .12 * sin(t * PI)) + .055
function moldeBraco() {
  const v = [], ix = []
  for (let j = 0; j <= ANEIS; j++) for (let i = 0; i <= LADOS; i++) { const a = i / LADOS * 2 * PI, t = (j / ANEIS) ** .92, r = grosso(t), chato = 1 - .22 * max(0, -cos(a)); v.push([t, sin(a) * r, cos(a) * r * chato, 0, sin(a), cos(a), 0, 0]) }
  for (let j = 0; j < ANEIS; j++) for (let i = 0; i < LADOS; i++) { const a = j * (LADOS + 1) + i, c = a + LADOS + 1; ix.push(a, c, a + 1, a + 1, c, c + 1) }
  // ventosas aos pares por baixo (lado -y do referencial), cada vez mais pequenas
  let t = .07
  while (t < .97) {
    const r = grosso(t), s = r * .36 + .012
    for (const l of [-1, 1]) {
      const b = v.length, nx = l * .52, ny = -.855, perfil = [[1.12, 0], [1.05, .30], [.86, .42], [.62, .34], [.40, .08], [0, .02]], n = 9
      for (const [q, h] of perfil) for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI, u = cos(a) * q * s, w = sin(a) * q * s, k = r * .80 + h * s, cop = q < .8 ? 1 : 0; v.push([t, nx * k + -ny * u, ny * k + nx * u, w, nx + -ny * cos(a) * (cop ? -.6 : .7), ny + nx * cos(a) * (cop ? -.6 : .7), sin(a) * (cop ? -.6 : .7), q < .5 ? .55 : 1]) }
      for (let j = 0; j < perfil.length - 1; j++) for (let i = 0; i < n; i++) { const a = b + j * (n + 1) + i, c = a + n + 1; ix.push(a, a + 1, c, a + 1, c + 1, c) }
    }
    t += s * 2.35 / COMP + .001
  }
  return { v, ix }
}

export const RUIDO = `float hp(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float np(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(hp(i),hp(i+vec3(1,0,0)),f.x),mix(hp(i+vec3(0,1,0)),hp(i+vec3(1,1,0)),f.x),f.y),mix(mix(hp(i+vec3(0,0,1)),hp(i+vec3(1,0,1)),f.x),mix(hp(i+vec3(0,1,1)),hp(i+vec3(1,1,1)),f.x),f.y),f.z); }
float mancha(vec3 p){ return np(p)*.6+np(p*2.3)*.28+np(p*5.1)*.12; }
vec2 celula(vec3 p){ vec3 i=floor(p),f=fract(p); float a=9.,b=9.; for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){ vec3 g=vec3(x,y,z),q=g+vec3(hp(i+g),hp(i+g+7.1),hp(i+g+13.7))-f; float d=dot(q,q); if(d<a){b=a;a=d;}else if(d<b)b=d; } return sqrt(vec2(a,b)); }`
function materialPele(u) {
  const m = new T.MeshPhysicalMaterial({ roughness: .5, metalness: 0, clearcoat: .38, clearcoatRoughness: .30, envMapIntensity: .42 })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u)
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec4 pele; varying vec4 vPele; varying vec3 vMundo;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n vPele=pele; vMundo=(modelMatrix*vec4(transformed,1.)).xyz;')
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec4 vPele; varying vec3 vMundo; uniform float tp, calma, susto; ${RUIDO}\nvoid main() {`)
      .replace('#include <color_fragment>', `
 vec3 q=vPele.xyz; float vent=vPele.w, m1=mancha(q*.55), m2=mancha(q*1.7+4.); vec2 ce=celula(q*1.15); float anel=smoothstep(.10,.02,abs(ce.x-.24))*step(hp(floor(q*1.15)),.9);
 float onda=.5+.5*sin(length(q)*1.15-tp*1.7+m1*5.);
 vec3 bravo=mix(vec3(.26,.016,.022),vec3(.62,.082,.028),smoothstep(.30,.68,m1)); bravo=mix(bravo,vec3(.90,.36,.13),smoothstep(.58,.80,m2)*.6); bravo=mix(bravo,vec3(.20,.02,.07),smoothstep(.62,.9,m1)*.45);
 vec3 manso=mix(vec3(.012,.10,.15),vec3(.04,.32,.32),smoothstep(.30,.68,m1)); manso=mix(manso,vec3(.80,.50,.16),smoothstep(.58,.80,m2)*.6);
 vec3 cp=mix(bravo,manso,calma); cp=mix(cp,cp*1.45+vec3(.05,.02,.01),onda*.22*(1.-calma)*susto);
 vec3 luzA=mix(vec3(1.,.55,.22),vec3(.25,.95,1.),calma); cp=mix(cp,luzA*.75,anel*mix(.22,.75,calma));
 float baixo=vent>.1?1.:0.; cp=mix(cp,mix(vec3(.80,.42,.30),vec3(.70,.70,.52),calma)*(vent<.8&&vent>.1?.62:1.),baixo);
 float seco=smoothstep(-.4,.9,vMundo.y); diffuseColor.rgb=cp*mix(.55,1.,seco);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.42,.66,m2)*mix(1.,.8,baixo);')
      .replace('#include <normal_fragment_maps>', `
 { float e=.02; vec3 qq=q*3.4; float h0=np(qq)+.5*np(qq*2.7), hx=np(qq+vec3(e,0,0)*3.4)+.5*np((qq+vec3(e,0,0)*3.4)*2.7);
   vec3 dx=dFdx(vMundo),dy=dFdy(vMundo); float hh=(h0*.085+smoothstep(.55,.0,ce.x)*.07)*(1.-baixo*.8); float hX=dFdx(hh),hY=dFdy(hh); vec3 Nw=inverseTransformDirection(normal,viewMatrix), r1=cross(dy,Nw), r2=cross(Nw,dx); float det=dot(dx,r1); vec3 g=sign(det)*(hX*r1+hY*r2); normal=normalize((viewMatrix*vec4(normalize(abs(det)*Nw-g*1.1),0.)).xyz); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=luzA*anel*calma*(.35+.65*onda)*.55; { vec3 vd=normalize(cameraPosition-vMundo); float b=pow(1.-max(0.,dot(vd,inverseTransformDirection(normalize(vNormal),viewMatrix))),3.); totalEmissiveRadiance+=cp*b*.16; }')
  }
  m.customProgramCacheKey = () => 'pele-polvo'; return m
}

/** Olho com íris dourada, pupila em barra e brilho; as pálpebras são cascas de pele. */
function criarOlho(uOlho, pele) {
  const g = new T.Group(), m = new T.MeshPhysicalMaterial({ roughness: .12, clearcoat: 1, clearcoatRoughness: .04 })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uOlho); s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vO;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n vO=normalize(position);')
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vO; uniform float abre, calma; ${RUIDO}\nvoid main() {`).replace('#include <color_fragment>', `
 vec2 p=vO.xy; float r=length(p), a=atan(p.y,p.x), f=np(vec3(a*7.,r*5.,1.))*.6+np(vec3(a*19.,r*9.,3.))*.4;
 vec3 iris=mix(vec3(.98,.70,.18),vec3(.62,.24,.05),smoothstep(.2,.80,r)+.35*(f-.5)); iris=mix(iris,vec3(.55,.92,.70)*iris.g*1.35,calma*.6);
 vec3 c=vO.z<0.?vec3(.12,.04,.04):mix(iris,vec3(.10,.03,.03),smoothstep(.74,.84,r)); c=mix(c,vec3(.62,.36,.24),smoothstep(.80,.92,r));
 vec2 b=abs(p)-vec2(.36,mix(.075,.24,abre)); float pu=length(max(b,0.))+min(max(b.x,b.y),0.)-.07; c=mix(vec3(.004),c,smoothstep(-.012,.018,pu)); if(vO.z<0.) c=vec3(.5,.35,.3);
 diffuseColor.rgb=c;`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
 float bri=smoothstep(.13,.09,length(p-vec2(-.20,.24)))+.6*smoothstep(.06,.03,length(p-vec2(.17,-.15))); totalEmissiveRadiance+=vec3(1.,.95,.88)*bri*step(0.,vO.z)*1.4+c*.10;`)
  }
  const bola = new T.Mesh(new T.SphereGeometry(OLHO.r, 40, 28), m); g.add(bola)
  const casca = (de, ate) => { const q = new T.SphereGeometry(OLHO.r * 1.07, 34, 14, 0, PI * 2, de, ate); q.setAttribute('pele', new T.BufferAttribute(new Float32Array(q.attributes.position.array.length / 3 * 4).map((_, i) => i % 4 < 3 ? q.attributes.position.array[(i >> 2) * 3 + i % 4] + 9 : 0), 4)); const x = new T.Mesh(q, pele); g.add(x); return x }
  const cima = casca(0, PI / 2), baixo = casca(PI / 2, PI / 2); return { g, bola, cima, baixo }
}

/** Corrente com boia: elos instanciados ao longo de uma linha frouxa. */
export function criarCorrente(quantos = 90, tam = .34) {
  const g = new T.TorusGeometry(tam * .5, tam * .13, 7, 14); g.scale(1.45, 1, 1)
  const m = new T.MeshStandardMaterial({ color: 0x4a3a30, roughness: .62, metalness: .7 }), x = new T.InstancedMesh(g, m, quantos), q = new T.Quaternion(), r = new T.Quaternion(), mt = new T.Matrix4(), um = V(1, 1, 1), ex = V(1, 0, 0), a = V(), b = V(), d = V(); x.castShadow = true; x.frustumCulled = false
  return { malha: x, por(p0, p1, barriga) { const n = quantos, l = p0.distanceTo(p1); x.count = min(n, Math.ceil(l * 1.05 / (tam * 1.18))); const pt = (t, o) => o.lerpVectors(p0, p1, t).setY(mistura(p0.y, p1.y, t) - barriga * 4 * t * (1 - t)); for (let i = 0; i < x.count; i++) { pt(i / x.count, a); pt((i + 1) / x.count, b); d.subVectors(b, a).normalize(); q.setFromUnitVectors(ex, d); r.setFromAxisAngle(ex, i % 2 ? PI / 2 : 0); q.multiply(r); x.setMatrixAt(i, mt.compose(a.lerp(b, .5), q, um)) } x.instanceMatrix.needsUpdate = true } }
}

export function criarPolvo() {
  const grupo = new T.Group(), tronco = new T.Group(), u = { tp: { value: 0 }, calma: { value: 0 }, susto: { value: 0 } }, uOlho = { abre: { value: 0 }, calma: u.calma }, pele = materialPele(u)
  const manto = new T.Mesh(geoCorpo(), pele); manto.castShadow = manto.receiveShadow = true; tronco.add(manto)
  const olhos = [-1, 1].map((l) => { const o = criarOlho(uOlho, pele); o.g.position.set(OLHO.x * l, OLHO.y, OLHO.z); o.l = l; o.g.rotation.y = l * .62; tronco.add(o.g); return o })
  // sifão ao lado da cabeça
  const sif = new T.Mesh(new T.LatheGeometry([[.62, -.9], [.55, 0], [.46, .6], [.52, .82], [.44, .86], [.32, .5]].map(([x, y]) => new T.Vector2(x, y)), 20), pele); { const a = sif.geometry.attributes.position; sif.geometry.setAttribute('pele', new T.Float32BufferAttribute(Array.from({ length: a.count }, (_, i) => [a.getX(i) + 4, a.getY(i), a.getZ(i), 0]).flat(), 4)) } sif.position.set(2.5, .35, -1.4); sif.rotation.z = -1.15; sif.castShadow = true; tronco.add(sif); grupo.add(tronco)

  // os oito braços numa só malha
  const { v, ix } = moldeBraco(), n = v.length, B = 8, pos = new Float32Array(n * B * 3), nor = new Float32Array(n * B * 3), pel = new Float32Array(n * B * 4), idx = []
  for (let b = 0; b < B; b++) { for (const i of ix) idx.push(i + b * n); v.forEach((q, i) => pel.set([q[1] * 1.0 + b * 11, q[2], q[0] * COMP + q[3], q[7]], (b * n + i) * 4)) }
  const gb = new T.BufferGeometry(); gb.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage)); gb.setAttribute('normal', new T.BufferAttribute(nor, 3).setUsage(T.DynamicDrawUsage)); gb.setAttribute('pele', new T.BufferAttribute(pel, 4)); gb.setIndex(idx)
  const bracos = new T.Mesh(gb, pele); bracos.castShadow = bracos.receiveShadow = true; bracos.frustumCulled = false; grupo.add(bracos)

  const K = 40, linha = Array.from({ length: B }, () => Array.from({ length: K + 1 }, () => V())), tg = V(), up = V(), la = V(), a = V(), c = V(), raiz = V(), alvo = V(), p1 = V(), p2 = V(), fim = V(), deita = V()
  const quer = Array.from({ length: K + 1 }, () => V()), donos = new Map(), est = Array.from({ length: B }, () => ({ mola: 1 })); let pisca = 3, fecha = 0, nivel = -14, iniciado = false

  const cub = (o, A, B1, C, D, t) => { const s = 1 - t; return o.set(0, 0, 0).addScaledVector(A, s * s * s).addScaledVector(B1, 3 * s * s * t).addScaledVector(C, 3 * s * t * t).addScaledVector(D, t * t * t) }
  /** Repartir a linha em comprimentos iguais, com o comprimento do braço no máximo. */
  function assentar(L, k) { for (let i = 1; i <= K; i++) { a.subVectors(L[i], L[i - 1]); const l = a.length() || 1e-3, m = COMP * 1.25 / K; if (l > m) L[i].copy(L[i - 1]).addScaledVector(a, m / l) } }
  function pele1(b, L, vira) { // referencial sem torção ao longo da linha
    const ox = b * n * 3; tg.subVectors(L[1], L[0]).normalize(); up.copy(vira).addScaledVector(tg, -vira.dot(tg)).normalize(); const F = []
    for (let i = 0; i <= K; i++) { tg.subVectors(L[min(K, i + 1)], L[max(0, i - 1)]).normalize(); up.addScaledVector(tg, -up.dot(tg)).normalize(); la.crossVectors(up, tg); F.push(la.x, la.y, la.z, up.x, up.y, up.z, tg.x, tg.y, tg.z, L[i].x, L[i].y, L[i].z) }
    for (let i = 0; i < n; i++) { const q = v[i], f = q[0] * K, j = min(K - 1, f | 0), r = f - j, m = j * 12, e = (k) => F[m + k] + (F[m + 12 + k] - F[m + k]) * r, lx = e(0), ly = e(1), lz = e(2), ux = e(3), uy = e(4), uz = e(5), tx = e(6), ty = e(7), tz = e(8), o = ox + i * 3
      pos[o] = e(9) + lx * q[1] + ux * q[2] + tx * q[3]; pos[o + 1] = e(10) + ly * q[1] + uy * q[2] + ty * q[3]; pos[o + 2] = e(11) + lz * q[1] + uz * q[2] + tz * q[3]
      const h = 1 / (hypot(q[4], q[5], q[6]) || 1); nor[o] = (lx * q[4] + ux * q[5] + tx * q[6]) * h; nor[o + 1] = (ly * q[4] + uy * q[5] + ty * q[6]) * h; nor[o + 2] = (lz * q[4] + uz * q[5] + tz * q[6]) * h }
  }
  const CIMA = V(0, 1, 0), vir = V()
  return {
    grupo, tronco, bracos, olhos, pele, ponta: (b) => linha[b][K], linha,
    /** foco: para onde ele olha (o menino). */
    atualizar(t, dt, jogo, foco) {
      const P = jogo?.polvo ?? { x: -8, y: 0, z: -165, rumo: .3, desperto: 0, calmo: 0, humor: 'dorme' }, vivo = P.desperto ?? 1, calmo = P.calmo ?? 0, k = iniciado ? 1 - exp(-dt * 6) : 1
      u.tp.value = t; u.calma.value += (calmo - u.calma.value) * k; u.susto.value += ((P.humor === 'persegue' || P.humor === 'agarra' ? 1 : .3) - u.susto.value) * k
      const sobe = mistura(-7.6, .4, suave(0, 1, vivo)) + (P.y ?? 0), bal = onda(P.x, P.z, t) + sin(t * 1.1) * .22; nivel += (sobe - nivel) * (iniciado ? 1 - exp(-dt * 3) : 1); tronco.position.set(P.x, nivel + bal, P.z)
      const corre = P.humor === 'persegue' ? 1 : 0, resp = sin(t * (1.6 + corre * 1.8)); tronco.rotation.set(-.05 + corre * .13 + .035 * resp, P.rumo ?? 0, .04 * sin(t * .9), 'YXZ'); tronco.scale.set(1 + .025 * resp, 1 - .02 * resp, 1 + .025 * resp); tronco.updateMatrixWorld(true)
      // olhos: seguem o menino e piscam
      pisca -= dt; if (pisca < 0) { pisca = 2.4 + (sin(t * 7.3) + 1) * 1.8; fecha = 1 } fecha = max(0, fecha - dt * 5); uOlho.abre.value += ((P.humor === 'acorda' ? 1 : .35 + .45 * u.susto.value * (1 - calmo)) - uOlho.abre.value) * k
      const pestana = max(1 - suave(.05, .5, vivo), sin(fecha * PI), calmo * .34)
      for (const o of olhos) {
        if (foco) { a.copy(foco); o.g.parent.worldToLocal(a).sub(o.g.position); const yy = atan2(a.x, a.z), xx = atan2(-a.y, hypot(a.x, a.z)); o.bola.rotation.y += (T.MathUtils.clamp(atan2(sin(yy - o.g.rotation.y), cos(yy - o.g.rotation.y)), -.42, .42) - o.bola.rotation.y) * k; o.bola.rotation.x += (T.MathUtils.clamp(xx, -.32, .32) - o.bola.rotation.x) * k }
        o.cima.rotation.x = mistura(-.72 + .10 * u.susto.value, 0.02, pestana); o.cima.rotation.z = -o.l * .16 * (1 - calmo) * u.susto.value; o.baixo.rotation.x = mistura(.62, 0, pestana * .8)
      }
      // que braço faz o quê: o mais perto do alvo fica com ele até recolher
      const ts = jogo?.tentaculos ?? [], pega = jogo?.agarrado, ocup = new Set(donos.values())
      for (const id of donos.keys()) if (!ts.some((q) => q.id === id) && !(id === 'pega' && pega)) { ocup.delete(donos.get(id)); donos.delete(id) }
      const livre = (x, z) => { let m = -1, d0 = 1e9; for (let b = 0; b < B; b++) { if (ocup.has(b)) continue; const an = (P.rumo ?? 0) + (b + .5) / B * 2 * PI, d = hypot(P.x + sin(an) * 4 - x, P.z + cos(an) * 4 - z); if (d < d0) { d0 = d; m = b } } ocup.add(m); return m }
      for (const q of ts) if (!donos.has(q.id)) donos.set(q.id, livre(q.x, q.z)); if (pega && !donos.has('pega')) donos.set('pega', livre(pega.x, pega.z))
      const faz = Array(B).fill(null); for (const q of ts) if (donos.get(q.id) >= 0) faz[donos.get(q.id)] = q; if (pega && donos.get('pega') >= 0) faz[donos.get('pega')] = { ...pega, fase: 'pega' }

      for (let b = 0; b < B; b++) {
        const an = (b + .5) / B * 2 * PI, L = linha[b], q = faz[b]; raiz.set(sin(an) * 3.3, -1.6, cos(an) * 3.3).applyMatrix4(tronco.matrixWorld); const rx = sin(an + tronco.rotation.y), rz = cos(an + tronco.rotation.y); let pressa = 3.2; vir.copy(CIMA)
        if (q) { // arco alto até ao caminho; a ponta deita-se nas tábuas
          alvo.set(q.x, q.y ?? 0, q.z); const D = hypot(alvo.x - raiz.x, alvo.z - raiz.z) || 1, dx = (alvo.x - raiz.x) / D, dz = (alvo.z - raiz.z) / D, tt = lim(q.t ?? 1)
          // O evento, a colisão e as lascas ocorrem no fim do aviso. Começa
          // a descida antes, para a ponta tocar o piso no mesmo instante.
          const aviso = q.fase === 'aviso'
          const queda = aviso ? suave(.78, .97, tt) : 1
          const alto = aviso ? (mistura(3, 7.4, sqrt(tt)) + sin(t * 9) * .12) * (1 - queda) :
            q.fase === 'recolhe' ? 4 * tt : 0
          pressa = aviso ? mistura(6, 48, queda) : q.fase === 'pega' ? 16 : q.fase === 'recolhe' ? 6 : 40
          const pega0 = q.fase === 'pega'
          // A ponta acompanha a faixa marcada. Cruzar o cais de lado cobria
          // até quem desviou e parecia acertar fora da sombra.
          const fx = pega0 ? dx : sin(q.rumo), fz = pega0 ? dz : cos(q.rumo)
          const recuo = pega0 ? 1.4 : .85
          fim.set(alvo.x - fx * recuo, alvo.y + alto + (pega0 ? .55 : .24), alvo.z - fz * recuo)
          p1.set(raiz.x + dx * D * .18, raiz.y + 5 + D * .22 + alto * .5, raiz.z + dz * D * .18)
          const curva = pega0 ? 2 : .35 + alto * .3
          p2.set(fim.x - dx * curva, fim.y + 4.6 + D * .12 + alto * .2, fim.z - dz * curva)
          for (let i = 0; i <= K; i++) { const f = i / K; if (f <= .74) cub(quer[i], raiz, p1, p2, fim, f / .74); else { const g = (f - .74) / .26; if (pega0) { const g2 = g * 4.4 * PI, r = .46 - .12 * g; quer[i].set(alvo.x + (-dx * cos(g2) + dz * sin(g2)) * r - dx * .9 * (1 - lim(g * 5)), alvo.y + .34 + g * .55, alvo.z + (-dz * cos(g2) - dx * sin(g2)) * r - dz * .9 * (1 - lim(g * 5))) } else { const l = g * 2.25, ar = alto / 7.4; quer[i].set(fim.x + fx * l * (1 - ar * .5) + -dz * sin(g * 3.4) * .5 * ar, fim.y + ar * (-1.5 * g + 2.6 * g * g) + (g > .8 ? (g - .8) * 1.6 * (1 - ar) : 0), fim.z + fz * l * (1 - ar * .5) + dx * sin(g * 3.4) * .5 * ar) } } }
        } else { // a boiar: ondula para trás a nadar, pontas enroladas fora de água
          const fa = t * (1.0 + corre * 1.5) + b * 1.7, tras = corre * .85, fx = -sin(tronco.rotation.y) * tras, fz = -cos(tronco.rotation.y) * tras, m = COMP * .80 / K; p1.copy(raiz); let ax = rx + fx, az = rz + fz; const am = hypot(ax, az) || 1; ax /= am; az /= am; quer[0].copy(raiz); let el = -.30; const ergue = (b % 3 === 0 ? 1 : .45) * vivo * (1 - corre * .45) + calmo * (b === 1 ? 1.1 : 0)
          for (let i = 1; i <= K; i++) { const f = i / K; el = -.34 * (1 - f * 3) * (f < .34 ? 1 : 0) + ergue * suave(.35, .85, f) * 1.35 + .30 * sin(fa * 1.3 - f * 6) * f; const enr = suave(.70, 1, f) * (2.6 + 1.2 * sin(fa * .7)) * (b % 2 ? 1 : -1), gx = .55 * sin(fa - f * 5) * f + enr * .55, ca = cos(gx), sa = sin(gx), hx = ax * ca - az * sa, hz = ax * sa + az * ca, ee = el + suave(.8, 1, f) * 1.6 * (ergue > .6 ? 1 : .2), ce = cos(ee); quer[i].copy(quer[i - 1]).add(c.set(hx * ce * m, sin(ee) * m, hz * ce * m)) }
        }
        const kk = iniciado ? 1 - exp(-dt * pressa) : 1; est[b].mola += (pressa - est[b].mola) * (iniciado ? 1 - exp(-dt * 8) : 1)
        for (let i = 0; i <= K; i++) { const f = i / K, s = i ? iniciado ? 1 - exp(-dt * mistura(max(14, pressa * 1.5), pressa * (q ? 1 : .8), f)) : 1 : 1; L[i].lerp(quer[i], max(s, i ? 0 : kk)) } assentar(L)
        pele1(b, L, vir)
      }
      gb.attributes.position.needsUpdate = gb.attributes.normal.needsUpdate = true; iniciado = true
    },
  }
}
