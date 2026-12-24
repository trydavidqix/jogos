// Chão da fase 1: malha que segue plano.js, com folhas, musgo, trilha de terra, lama à beira d'água e rocha nas encostas.
import * as T from 'three'
import * as PLANO from './plano.js'

/** pinta(x, z, h, peso) muda [trilha, água, encosta, musgo] do ponto; sem ela, vale a fase 1. */
export function criarChao(M, P = PLANO, pinta = null, { passo = .5, x0 = -62, x1 = 66, z0 = -80, z1 = 76 } = {}) {
  const nx = (x1 - x0) / passo + 1, nz = (z1 - z0) / passo + 1
  const pos = new Float32Array(nx * nz * 3), nor = new Float32Array(nx * nz * 3), peso = new Float32Array(nx * nz * 4), H = new Float32Array(nx * nz)
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) H[j * nx + i] = P.altura(x0 + i * passo, z0 + j * passo)
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, x = x0 + i * passo, z = z0 + j * passo, h = H[k]
    const a = H[j * nx + Math.max(0, i - 1)] - H[j * nx + Math.min(nx - 1, i + 1)], c = H[Math.max(0, j - 1) * nx + i] - H[Math.min(nz - 1, j + 1) * nx + i], m = Math.hypot(a, 2 * passo, c)
    pos.set([x, h, z], k * 3); nor.set([a / m, 2 * passo / m, c / m], k * 3)
    if (pinta) { peso.set(pinta(x, z, h, 2 * passo / m), k * 4); continue }
    const r = P.perto(P.RIACHO, x, z), perto = z > P.PLANALTO.z - 1 ? P.suave(P.larguraRiacho(r.t) + 1.5, P.larguraRiacho(r.t) - .2, r.d) : P.suave(P.CASCATA.largura * .5 + 1.4, P.CASCATA.largura * .5, Math.abs(x - P.CASCATA.x))
    const praia = P.suave(1.3, .2, h) * P.suave(-24, -34, x), ald = P.suave(P.ALDEIA.r * .62, P.ALDEIA.r * .3, Math.hypot(x - P.ALDEIA.x, z - P.ALDEIA.z))
    peso.set([Math.max(P.trilha(x, z), ald * .75), Math.max(perto, praia), P.suave(.80, .60, 2 * passo / m), P.suave(-.35, .45, P.ondas(x * .13 + 3, z * .13))], k * 4)
  }
  const idx = new Uint32Array((nx - 1) * (nz - 1) * 6); let q = 0
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; if ((i + j) & 1) idx.set([a, c, b, b, c, d], q); else idx.set([a, c, d, a, d, b], q); q += 6 }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('peso', new T.BufferAttribute(peso, 4)); g.setIndex(new T.BufferAttribute(idx, 1))
  const mat = new T.MeshStandardMaterial({ roughness: .93 }), x = M.tx
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tF: { value: x.folhas }, nF: { value: x.folhasN }, tT: { value: x.trilha }, nT: { value: x.trilhaN }, tR: { value: x.rocha }, nR: { value: x.rochaN }, tM: { value: x.musgo }, nM: { value: x.musgoN }, tL: { value: x.lama }, tS: { value: x.seixos } })
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec4 peso; varying vec4 vPe; varying vec3 vW, vWn;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n vPe=peso; vW=position; vWn=normal;')
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec4 vPe; varying vec3 vW, vWn; uniform sampler2D tF,nF,tT,nT,tR,nR,tM,nM,tL,tS; float molhado=0.; vec4 mist;
      float hs(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float ns(vec2 p){ vec2 i=floor(p),q=fract(p); q=q*q*(3.-2.*q); return mix(mix(hs(i),hs(i+vec2(1,0)),q.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),q.x),q.y); }
      void main() {`).replace('#include <map_fragment>', `
      vec2 a=vW.xz*.42, b=mat2(.8,.6,-.6,.8)*vW.xz*.19; float n=ns(vW.xz*.55)*.6+ns(vW.xz*2.3)*.4;
      vec3 cf=mix(texture2D(tF,a).rgb,texture2D(tL,b).rgb,.35+.3*n)*vec3(.80,.74,.62), cm=mix(texture2D(tM,vW.xz*.5).rgb,texture2D(tM,b*1.7).rgb,.4)*mix(vec3(.75,.88,.62),vec3(1.25,1.15,.8),n), ct=texture2D(tT,a*.9).rgb*vec3(1.35,1.16,.95), cs=texture2D(tS,a*.8).rgb*vec3(.62,.60,.52);
      vec2 ur=abs(vWn.x)>abs(vWn.z)?vW.zy:vW.xy; vec3 cr=texture2D(tR,ur*.34).rgb*vec3(.60,.56,.48);
      float lf=dot(cf,vec3(.33)), k;
      mist.x=smoothstep(.30,.62,vPe.w*.75+n*.55-lf*.6);                 // musgo sobre as folhas
      k=vPe.x+(n-.5)*.55; mist.y=smoothstep(.38,.66,k);                 // trilha
      k=vPe.y+(n-.5)*.4; mist.z=smoothstep(.30,.62,k);                  // seixo e lama
      mist.w=smoothstep(.25,.62,vPe.z+(n-.5)*.5);                       // rocha
      vec3 c=mix(cf,cm,mist.x*.92); c=mix(c,ct,mist.y); c=mix(c,cs,mist.z); c=mix(c,mix(cr,cm*.8,smoothstep(.55,.75,n+vWn.y*.4)),mist.w);
      molhado=smoothstep(.05,.6,vPe.y); c*=mix(1.,.50,molhado); c*=.82+.36*ns(vW.xz*.11);
      diffuseColor.rgb*=c;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.42,molhado*.8);')
      .replace('#include <normal_fragment_maps>', `
      vec3 tn=mix(texture2D(nF,a).xyz,texture2D(nM,vW.xz*.5).xyz,mist.x); tn=mix(tn,texture2D(nT,a*.9).xyz,max(mist.y,mist.z)); tn=tn*2.-1.;
      vec3 rn3=texture2D(nR,ur*.34).xyz*2.-1.; vec3 wn=normalize(vWn); vec3 w1=normalize(wn+vec3(tn.x,0.,-tn.y)*1.15);
      vec3 hz=normalize(vec3(wn.z,0.,-wn.x)+1e-4); vec3 w2=normalize(wn+(hz*rn3.x+vec3(0.,1.,0.)*rn3.y)*1.6); normal=normalize((viewMatrix*vec4(mix(w1,w2,mist.w),0.)).xyz);`)
  }
  const chao = new T.Mesh(g, mat); chao.receiveShadow = true; chao.castShadow = true; chao.name = 'chao'
  return chao
}
