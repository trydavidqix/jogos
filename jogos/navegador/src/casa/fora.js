// Céu pintado, mar até ao horizonte e a rede de dormir da casa.
import * as T from 'three'
const RUIDO = 'float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }'
// Cores do céu do Porto; cada ilha traz as suas (ilhas.js).
export const CEU = { borda: [.42, .69, .86], alto: [.13, .40, .74], bordaN: [.05, .09, .20], altoN: [.010, .022, .075], nuvem: [1.02, .96, .88], sombra: [.62, .70, .82] }
const v = (l) => `vec3(${l.map((n) => n.toFixed(4)).join()})`, borda = (c) => `vec3 borda(float noite){ return mix(${v(c.borda)},${v(c.bordaN)},noite); }`
/** Troca o céu da luz comum por um céu de ilha, com dia e noite. */
export function criarCeu(malha, cores = CEU) {
  const u = { ...malha.material.uniforms, noite: { value: 0 } }
  malha.material = new T.ShaderMaterial({ uniforms: u, side: T.BackSide, depthWrite: false, fog: false, vertexShader: malha.material.vertexShader, fragmentShader: `varying vec3 d0; uniform float t,noite; ${RUIDO} ${borda(cores)}
  void main(){ vec3 d=normalize(d0); float y=max(d.y,0.); vec3 c=mix(borda(noite),mix(${v(cores.alto)},${v(cores.altoN)},noite),smoothstep(0.,.62,y));
    vec2 q=d.xz/(d.y+.22)*1.1+t*.006; float m=fbm(q), k=smoothstep(.50,.66,m+.12*fbm(q*3.)), l=smoothstep(.45,.8,fbm(q+vec2(.22,.1)));
    c=mix(c,mix(mix(${v(cores.nuvem)},${v(cores.sombra)},l),vec3(.07,.10,.19),noite),k*.9*smoothstep(.02,.25,y));
    vec2 e=d.xz/(d.y+.4)*46.; float s=h(floor(e)); c+=noite*step(.985,s)*(1.-k)*smoothstep(.06,.3,y)*(1.-smoothstep(.05,.4,length(fract(e)-.5)))*(1.2+.6*sin(t*2.+s*900.));
    float lua=dot(d,normalize(vec3(.35,.42,.84))); c+=noite*(smoothstep(.9985,.9989,lua)*vec3(1.5,1.4,1.15)+pow(max(lua,0.),220.)*vec3(.22,.24,.30)); gl_FragColor=vec4(c,1.); }` })
  return u
}
export function criarMar(cores = CEU, raio = 18.6, longe = 420) {
  const o = new T.Mesh(new T.CircleGeometry(longe, 64).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: { t: { value: 0 }, noite: { value: 0 } }, vertexShader: 'varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }', fragmentShader: `varying vec3 w; uniform float t,noite; ${RUIDO} ${borda(cores)}
  void main(){ float d=length(w.xz-cameraPosition.xz), r=length(w.xz-vec2(2.5,2.5)); vec2 q=w.xz*.35; float a=fbm(q+vec2(t*.10,t*.05)), b=fbm(q*2.1-vec2(t*.12,-t*.07));
    vec3 c=mix(vec3(.10,.36,.56),vec3(.035,.17,.36),smoothstep(${(raio - 1.6).toFixed(1)},${(raio + 27.4).toFixed(1)},r)); float f=1.-smoothstep(.0,.055,abs(a-b*.35-.33)); c+=f*vec3(.16,.24,.26)*exp(-d*.02);
    c+=(1.-smoothstep(0.,.9,abs(r-${raio.toFixed(1)}-.8*a-.35*sin(t*.8))))*vec3(.35,.42,.42)*b; c=mix(c,c*vec3(.10,.15,.30),noite); gl_FragColor=vec4(mix(c,borda(noite),smoothstep(60.,400.,d)),1.); }` }))
  o.position.y = .3; return o
}
/** Rede às riscas de parede a parede, no fundo da sala. */
export function criarRede(chao) {
  const g = new T.Group(), NX = 40, NZ = 10, pos = [], cor = [], idx = [], L = 3.1, c = new T.Color(), tons = ['#c8503f', '#f0dcae', '#3f7699', '#f0dcae', '#d9a441', '#f0dcae']
  const alt = (u) => .62 + 1.0 * u * u
  for (let i = 0; i <= NX; i++) for (let k = 0; k <= NZ; k++) { const u = i / NX * 2 - 1, v = k / NZ * 2 - 1, larg = .46 * (1 - .72 * u ** 6) * (1 - .25 * u * u); pos.push(u * L / 2, alt(u) + .24 * v * v * (1 - u * u * .6) + .012 * Math.sin(i * 2.1 + k), v * larg); c.set(tons[Math.floor(i / 2.4) % tons.length]); cor.push(c.r, c.g, c.b) }
  for (let i = 0; i < NX; i++) for (let k = 0; k < NZ; k++) { const a = i * (NZ + 1) + k; idx.push(a, a + 1, a + NZ + 1, a + 1, a + NZ + 2, a + NZ + 1) }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); geo.setIndex(idx); geo.computeVertexNormals()
  const pano = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: .96, side: T.DoubleSide, emissive: 0x4a3a2a, emissiveIntensity: .5 })), corda = new T.MeshStandardMaterial({ color: 0xb08a50, roughness: .95 }); g.add(pano)
  const almofada = new T.Mesh(new T.SphereGeometry(.2, 20, 12).scale(1.05, .5, 1.3), new T.MeshStandardMaterial({ color: 0xf3e3bd, roughness: .95, emissive: 0x4a3a2a, emissiveIntensity: .5 })); almofada.position.set(-.95, 1.14, 0); almofada.rotation.z = -.55; g.add(almofada)
  for (const s of [-1, 1]) for (let k = -2; k <= 2; k++) { const a = new T.Vector3(s * L / 2, alt(1) + .02, k * .045), b = new T.Vector3(s * 1.78, 1.98, 0), h = a.distanceTo(b), m = new T.Mesh(new T.CylinderGeometry(.011, .011, h, 5), corda); m.position.copy(a).lerp(b, .5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.add(m) }
  g.traverse((o) => { o.castShadow = o.receiveShadow = true }); g.position.set(2.82, chao, 1.02); return g
}
