// Acabamento da sala seca: piso de lajes e pastilhas, azulejos, cúpula pintada de noite,
// feixe do óculo, taças de fogo e plantas que caem da cimalha.
import * as T from 'three'
import { altura, MOSAICOS, SALA, TANQUE } from './plano.js'
import { SOL } from '../fase1/luz.js'
import { geo, sorte } from '../fase1/mata.js'
import { mar } from './luz3.js'
const { PI, sin, cos, min, max, hypot, abs } = Math, f = (n) => `(${Number(n).toFixed(3)})`, CZ = (SALA.z0 + SALA.z1) / 2

const COMUM = `uniform vec4 marS; varying vec3 vS, vSn; float lisoS=0., ouroS=0., juntaS=0.; vec3 incS=vec3(0.);
  float hs(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } vec2 hs2(vec2 p){ return vec2(hs(p),hs(p+19.7)); }
  float ns(vec2 p){ vec2 i=floor(p),q=fract(p); q=q*q*(3.-2.*q); return mix(mix(hs(i),hs(i+vec2(1,0)),q.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),q.x),q.y); }
  // pastilha: devolve a junta e a inclinação própria de cada peça
  vec2 pastilha(vec2 p, float t, out float j){ vec2 g=p/t; g.x+=.5*mod(floor(g.y),2.); vec2 i=floor(g), q=abs(fract(g)-.5); j=smoothstep(.38,.47,max(q.x,q.y)+.05*hs(i+3.)); incS+=(vec3(hs(i),hs(i+7.),hs(i+13.))-.5)*.30*(1.-j); return i; }`
function material(M, corpo, o = {}) {
  const m = new T.MeshStandardMaterial({ roughness: .8, ...o }); m.customProgramCacheKey = () => corpo
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { marS: { value: mar }, tR: { value: M.tx.rocha }, nR: { value: M.tx.rochaN }, tM: { value: M.tx.musgo } })
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vS, vSn;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n vS=(modelMatrix*vec4(position,1.)).xyz; vSn=normalize(mat3(modelMatrix)*normal);')
    s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform sampler2D tR,nR,tM; ${COMUM}\nvoid main() {`).replace('#include <map_fragment>', corpo)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.10,lisoS); roughnessFactor=mix(roughnessFactor,.26,ouroS);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor=ouroS*.85;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=normalize(normal+(viewMatrix*vec4(incS,0.)).xyz*(1.-.7*lisoS*(1.-ouroS)));')
  }
  return m
}
const PISO = `
  vec2 p=vS.xz; float ra=length(p-vec2(${f(TANQUE.x)},${f(TANQUE.z)})), an=atan(p.y-${f(TANQUE.z)},p.x-${f(TANQUE.x)}), j=0.; vec3 c;
  // lajes de tamanhos desencontrados
  vec2 g=p/vec2(1.55,1.05); g.x+=.37*floor(g.y)+.2*hs(vec2(floor(g.y),2.)); vec2 id=floor(g), q=fract(g); float corte=.42+.16*hs(id); if(hs(id+5.)>.52){ id.x+=q.x>corte?.5:0.; q.x=q.x>corte?(q.x-corte)/(1.-corte):q.x/corte; } vec2 b=min(q,1.-q)*vec2(1.3,1.05); float bd=min(b.x,b.y)+.030*(ns(p*7.)-.5); j=smoothstep(.045,.015,bd);
  vec3 pd=texture2D(tR,p*.33+hs2(id)*3.).rgb; c=mix(vec3(dot(pd,vec3(.33))),pd,.45)*mix(vec3(1.50,1.32,1.02),vec3(1.15,1.18,1.12),hs(id+1.))*(.75+.5*hs(id+9.)); incS=vec3(hs(id+2.)-.5,0.,hs(id+4.)-.5)*.10+vec3(texture2D(nR,p*.33+hs2(id)*3.).xy-.5,0.).xzy*.9; incS+=vec3(q.x<.5?-1.:1.,0.,0.)*smoothstep(.10,.03,b.x)*.35+vec3(0.,0.,q.y<.5?-1.:1.)*smoothstep(.10,.03,b.y)*.35;
  // passadeira e anéis de pastilhas: ondas azuis com ouro
  float faixa=step(abs(p.x),1.45)*step(p.y,-61.6)*step(-71.4,p.y), anel=step(ra,7.6)*step(5.55,ra);
  if(faixa+anel>.5){ incS=vec3(0.); float jj; vec2 k, u=anel>.5?vec2(an*6.6,ra):vec2(p.y,p.x+6.6); k=pastilha(u,.062,jj); vec2 uu=k*.062; float o=anel>.5?ra-6.58:p.x, lim=anel>.5?.98:1.38;
    float onda=abs(o)-.52-.24*sin(uu.x*3.6), bl=hs(k); c=mix(vec3(.030,.16,.24),vec3(.05,.34,.38),bl); c=mix(c,vec3(.70,.62,.46)*(.7+.5*bl),smoothstep(.02,-.02,abs(onda)-.085)); float ou=max(step(abs(abs(o)-lim*.92),.055),step(abs(onda-.20),.028)); ou=max(ou,step(length(vec2(fract(uu.x/1.745+.25)-.5,o)*vec2(1.745,1.)),.15)); c=mix(c,vec3(.95,.62,.20)*(.75+.4*bl),ou); ouroS=ou*(1.-jj); c=mix(c,vec3(.16,.15,.12),jj); lisoS=.35*(1.-jj); j=max(jj*.3,0.); }
  float mus=smoothstep(.56,.80,ns(p*.33+4.)*.65+ns(p*1.7)*.35+j*.24); c=mix(c,c*.32,j); c=mix(c,texture2D(tM,p*.6).rgb*vec3(.80,.95,.55),mus*.88); ouroS*=1.-mus;
  float poca=smoothstep(.60,.70,ns(p*.24+11.)*.75+ns(p*1.1+2.)*.25)*(1.-mus); c*=1.-.42*poca; lisoS=max(lisoS,poca*.95); incS*=1.-.92*poca; diffuseColor.rgb*=c;`
const PAREDE = (y0, y1) => `
  vec2 p=vec2(abs(vSn.x)>.5?vS.z:vS.x,vS.y); float j; vec2 k=pastilha(p,.085,j), u=k*.085; float v=(u.y-${f(y0)})/${f(y1 - y0)}, bl=hs(k), on=v-.5-.22*sin(u.x*2.6)-.05*sin(u.x*7.8);
  vec3 c=mix(vec3(.020,.115,.19),vec3(.035,.27,.31),bl); c=mix(c,vec3(.04,.42,.40)*(.7+.5*bl),smoothstep(.0,-.02,on)); c=mix(c,vec3(.72,.66,.50)*(.7+.4*bl),step(abs(on),.05)); float ou=max(step(abs(v-.05),.045),step(abs(v-.95),.045)); ou=max(ou,step(length(vec2((fract(u.x/2.417+.25)-.5)*2.417,(v-.80)*${f(y1 - y0)})),.13)); c=mix(c,vec3(.95,.62,.20)*(.75+.4*bl),ou);
  float falta=smoothstep(.70,.74,ns(p*1.3+8.)); c=mix(c,vec3(.15,.14,.115),max(j,falta)); ouroS=ou*(1.-j)*(1.-falta); lisoS=.45*(1.-j)*(1.-falta); float mu=smoothstep(.55,.8,ns(p*.8+2.)+.25*(1.-v)-.12); c=mix(c,texture2D(tM,p*.7).rgb*vec3(.7,.85,.5),mu*.8); ouroS*=1.-mu; diffuseColor.rgb*=c;`
const CUPULA = `
  vec2 p=vS.xz-vec2(0.,${f(CZ)}); float al=clamp((vS.y+1.6)/4.2,0.,1.), n=ns(p*.7)*.6+ns(p*2.9)*.4; vec3 c=mix(vec3(.020,.050,.135),vec3(.045,.17,.30),al*al); c*=.75+.55*n; float vl=smoothstep(.50,.75,ns(vec2(p.x*.35+p.y*.2,p.y*.5-p.x*.15))); c+=vec3(.03,.07,.10)*vl;
  float ou=0.; for(int i=0;i<2;i++){ float t=i==0?1.05:.46; vec2 g=p/t+float(i)*7.3, id=floor(g), o=fract(g)-.5-(hs2(id)-.5)*.6; float r=(i==0?.115:.075)*(.5+.8*hs(id+3.))*step(.42,hs(id+8.)), a=atan(o.y,o.x)+hs(id)*6.; ou=max(ou,step(length(o),r*(.45+.55*pow(abs(cos(a*(i==0?4.:2.))),3.)))); }
  float casca=smoothstep(.67,.72,ns(p*.9+20.)*.7+ns(p*4.+3.)*.3); c=mix(c,vec3(.44,.38,.29)*(.7+.5*n),casca); ou*=1.-casca; c=mix(c,vec3(1.,.70,.28),ou); ouroS=ou; diffuseColor.rgb*=c; totalE=vec3(1.,.62,.22)*ou*.35+vec3(.010,.028,.060)*(1.-casca);`

export const friso = (M, y0, y1) => material(M, PAREDE(y0, y1))

export function criarSala(M) {
  const grupo = new T.Group(), R = sorte(909), luzes = [], poe = (g, m, sombra = false) => { const o = new T.Mesh(g, m); o.receiveShadow = true; o.castShadow = sombra; grupo.add(o); return o }
  // piso, com buracos no canal e no tanque
  { const pos = [], idx = [], passo = .25, x0 = -13, z0 = SALA.z1, nx = 26 / passo, nz = 35 / passo; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { let x = x0 + i * passo, z = z0 + j * passo; const dx = x - TANQUE.x, dz = z - TANQUE.z, d = hypot(dx, dz); if (d < TANQUE.r + .5 && d > TANQUE.r - .1) { x = TANQUE.x + dx / d * (TANQUE.r + .5); z = TANQUE.z + dz / d * (TANQUE.r + .5) } pos.push(x, SALA.chao + .012, z) }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + (i + .5) * passo, z = z0 + (j + .5) * passo; if (hypot(x - TANQUE.x, z - TANQUE.z) < TANQUE.r + .28 || abs(x) < 4.8 && z > -61.05) continue; const a = j * (nx + 1) + i, c = a + nx + 1; idx.push(a, c, a + 1, a + 1, c, c + 1) }
    poe(geo(pos, null, pos.flatMap((_, i) => i % 3 ? [] : [pos[i], pos[i + 2]]), idx), material(M, PISO)) }
  // rampa em pedra molhada
  { const g = new T.PlaneGeometry(9.7, 8.2, 24, 34).rotateX(-PI / 2).translate(0, 0, -57.05), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, altura(p.getX(i), p.getZ(i)) + .02); g.computeVertexNormals(); poe(g, material(M, PISO)) }
  // azulejos: rodapé alto e friso por baixo da cimalha
  for (const [y0, y1] of [[SALA.chao, -6.72], [-2.5, -1.78]]) { const m = material(M, PAREDE(y0, y1)), painel = (x, z, l, ry) => { const o = poe(new T.PlaneGeometry(l, y1 - y0, 1, 1), m); o.position.set(x, (y0 + y1) / 2, z); o.rotation.y = ry }; painel(-SALA.meia + .03, CZ, 35, PI / 2); painel(SALA.meia - .03, CZ, 35, -PI / 2); painel(0, SALA.z1 + .03, 26, 0); if (y0 > -5) painel(0, SALA.z0 - .03, 26, PI); else for (const s of [-1, 1]) painel(s * 8.9, SALA.z0 - .03, 8.2, PI) }
  // cúpula pintada, um dedo por dentro da de pedra
  { const nu = 192, nv = 14, pos = [], uv = [], idx = [], m = SALA.meia - .28, hz = 17.22, ro = 3.95; for (let v = 0; v <= nv; v++) for (let u = 0; u <= nu; u++) { const a = u / nu * 2 * PI, ca = cos(a), sa = sin(a), k = min(m / max(1e-5, abs(ca)), hz / max(1e-5, abs(sa))), t = v / nv, w = 1 - cos(t * PI / 2); pos.push(ca * k + (ca * ro - ca * k) * w, -1.6 + (SALA.teto + 1.6) * sin(t * PI / 2) - .13, CZ - sa * k + (sa * k - sa * ro) * w); uv.push(u / nu, t) }
    for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) { const a = v * (nu + 1) + u, c = a + nu + 1; idx.push(a, c, a + 1, a + 1, c, c + 1) } const mt = material(M, CUPULA, { side: T.DoubleSide, roughness: .9 }), velho = mt.onBeforeCompile; mt.onBeforeCompile = (s) => { velho(s); s.fragmentShader = s.fragmentShader.replace('uniform sampler2D tR', 'vec3 totalE=vec3(0.); uniform sampler2D tR').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=totalE;') }; poe(geo(pos, null, uv, idx), mt) }
  // plantas que caem da cimalha
  { const p = [], n = [], u = [], ix = [], livre = (x, z) => !MOSAICOS.some((m) => hypot(m.x - x, m.z - z) < m.larg / 2 + .3); const queda = (x, z, nx, nz) => { if (!livre(x, z)) return; const l = .9 + R() * 2.6, w = .35 + R() * .35, b = p.length / 3, tx = nz, tz = -nx; for (let k = 0; k <= 5; k++) for (const s of [-1, 1]) { const t = k / 5, d = .34 * (1 - t * .55) + .05 * sin(k * 2 + x); p.push(x + nx * d + tx * w * s, -1.45 - l * t, z + nz * d + tz * w * s); n.push(nx, .35, nz); u.push(s * .5 + .5, 1 - t) } for (let k = 0; k < 5; k++) { const e = b + k * 2; ix.push(e, e + 2, e + 1, e + 1, e + 2, e + 3) } }
    for (let i = 0; i < 74; i++) { const z = SALA.z1 + R() * 35, s = R() < .5 ? -1 : 1; queda(s * SALA.meia, z, -s, 0) } for (let i = 0; i < 34; i++) queda(-13 + R() * 26, SALA.z1, 0, 1); for (let i = 0; i < 20; i++) queda(-13 + R() * 26, SALA.z0, 0, -1); poe(geo(p, n, u, ix), M.hera, true) }
  // taças de fogo
  const bronze = new T.MeshStandardMaterial({ color: 0x7a5a34, metalness: .75, roughness: .5 }), perfil = [[0, 0], [.26, 0], [.28, .05], [.10, .12], [.07, .5], [.09, .82], [.20, .90], [.40, 1.06], [.47, 1.22], [.43, 1.22], [.36, 1.10], [0, 1.02]].map(([x, y]) => new T.Vector2(x, y)), taca = new T.LatheGeometry(perfil, 22), sitios = [[-7.2, -63.2], [7.4, -72.9], [-7.4, -72.9], [-8.2, -84.6], [8.2, -84.6], [9.4, -59], [-9.4, -56.5]], it = new T.InstancedMesh(taca, bronze, sitios.length)
  sitios.forEach(([x, z], i) => { it.setMatrixAt(i, new T.Matrix4().makeTranslation(x, SALA.chao, z)); luzes.push({ x, y: SALA.chao + 1.75, z, cor: 0xff9a45, forca: 3.6 }) }); it.castShadow = it.receiveShadow = true; grupo.add(it)
  const gf = new T.InstancedBufferGeometry(), pl = new T.PlaneGeometry(1.1, 1.5).translate(0, .62, 0); gf.index = pl.index; gf.setAttribute('position', pl.attributes.position); gf.setAttribute('uv', pl.attributes.uv); gf.setAttribute('onde', new T.InstancedBufferAttribute(new Float32Array(sitios.flatMap(([x, z], i) => [x, SALA.chao + 1.06, z, i * 7.1])), 4)); gf.instanceCount = sitios.length
  const RU = 'float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float r(vec2 p){ vec2 i=floor(p),q=fract(p); q=q*q*(3.-2.*q); return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y); }'
  const fogo = new T.Mesh(gf, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { mar: { value: mar } }, vertexShader: 'attribute vec4 onde; varying vec2 u; varying float s; void main(){ u=uv; s=onde.w; vec3 d=normalize(vec3(cameraPosition.x-onde.x,0.,cameraPosition.z-onde.z)); vec3 p=onde.xyz+vec3(d.z,0.,-d.x)*position.x+vec3(0.,position.y,0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: `uniform vec4 mar; varying vec2 u; varying float s; ${RU} void main(){ float t=mar.x; vec2 q=vec2((u.x-.5)*2.,u.y); q.x+=(r(vec2(q.y*3.-t*2.6,s))-.5)*.75*q.y; float n=r(vec2(q.x*3.2+s,q.y*3.-t*3.4))*.65+r(vec2(q.x*7.,q.y*6.-t*5.5+s))*.35, c=1.-smoothstep(.0,.62*(1.-q.y*.86),abs(q.x)); float f=c*smoothstep(.10+.75*q.y,.45+.75*q.y,n+.42)*smoothstep(0.,.10,q.y); vec3 k=mix(vec3(1.,.16,.02),vec3(1.,.62,.16),f); k=mix(k,vec3(1.,.93,.66),smoothstep(.62,1.,f)); gl_FragColor=vec4(k*f*2.6,1.); }` })); fogo.frustumCulled = false; fogo.renderOrder = 5; grupo.add(fogo)
  // feixe do óculo
  const comp = 11.6 / SOL.y, gc = new T.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, -.5, 0), feixe = new T.Mesh(gc, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.BackSide, blending: T.AdditiveBlending, uniforms: { mar: { value: mar }, S: { value: SOL } },
    vertexShader: `uniform vec3 S; varying vec3 w; varying float k; void main(){ k=-position.y; vec3 p=vec3(position.x*3.7,${f(SALA.teto + 1.5)},${f(CZ)}+position.z*3.7)-S*${f(comp)}*k; w=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform vec4 mar; uniform vec3 S; varying vec3 w; varying float k; ${RU} void main(){ vec3 r=normalize(w-cameraPosition), a=vec3(0.,${f(SALA.teto + 1.5)},${f(CZ)}); // corda que a vista corta dentro do feixe
      vec3 pe=cross(r,S), o=cameraPosition-a; float s=length(pe), d=abs(dot(o,pe))/max(s,.05), c=2.*sqrt(max(0.,9.6-d*d))/max(s,.35); vec3 m=w-r*c*.5; float n=.6+.8*nevoa(m); gl_FragColor=vec4(vec3(1.,.80,.50)*min(c,9.)*.016*n*smoothstep(1.02,.55,k)*smoothstep(0.,.05,k),1.); }`.replace('void main(){ vec3 r=', 'float nevoa(vec3 m){ vec2 q=m.xz-S.xz/S.y*m.y; return r(q*1.6+mar.x*.03)*r(q*.7-mar.x*.02)*1.6; } void main(){ vec3 r=') })); feixe.frustumCulled = false; feixe.renderOrder = 6; grupo.add(feixe);
  return { grupo, luzes, atualizar(t, cam) { grupo.visible = cam.position.z < -40 } }
}
