// Luz da fase 1: sol baixo a oeste, céu, neblina com altura e o acabamento da imagem
// (oclusão, raios de sol, brilho, foco e cor). Importar antes de criar materiais: muda
// os blocos de neblina do three para toda a cena.
import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

export const SOL = new T.Vector3(-.74, .62, -.36).normalize()
export const COR_SOL = new T.Color(1, .76, .46)
export const COR_SOMBRA = new T.Color(.30, .42, .52)
const f = (n) => Number(n).toFixed(5), v3 = (v) => `vec3(${f(v.x ?? v.r)},${f(v.y ?? v.g)},${f(v.z ?? v.b)})`

/** Cor do ar na direção d. A mesma no céu, na neblina e na água. */
export const AR = /* glsl */`
#define SOL_DIR ${v3(SOL)}
vec3 corAr(vec3 d){
  float s = max(dot(normalize(vec3(d.x, d.y*.6, d.z)), SOL_DIR), 0.);
  vec3 c = mix(vec3(.25,.345,.36), vec3(.50,.50,.40), .5+.5*dot(normalize(d.xz+1e-4), normalize(SOL_DIR.xz)));
  return c + vec3(1.05,.66,.30)*pow(s,5.)*.42 + vec3(1.2,.80,.42)*pow(s,40.)*.7;
}`
const RUIDO = /* glsl */`
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float rn(vec2 p){ vec2 i=floor(p),q=fract(p); q=q*q*(3.-2.*q); return mix(mix(h21(i),h21(i+vec2(1,0)),q.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),q.x),q.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*rn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }`

T.ShaderChunk.fog_pars_vertex = `#ifdef USE_FOG\n varying vec3 vAr;\n#endif`
T.ShaderChunk.fog_vertex = `#ifdef USE_FOG\n vAr = transpose(mat3(viewMatrix)) * mvPosition.xyz;\n#endif`
T.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\n varying vec3 vAr;\n uniform vec3 fogColor; uniform float fogDensity;\n ${AR}
 float quantoAr(vec3 r){ float d=length(r), b=.085, y0=cameraPosition.y, y1=y0+r.y, k=b*(y1-y0);
  float h = exp(-b*max(y0-1.,0.)) * (abs(k)<.001 ? 1. : (1.-exp(-k))/k);
  return min(.97, 1.-exp(-pow(max(d-5.,0.)*fogDensity,1.18)*clamp(h,.12,1.6))); }\n#endif`
T.ShaderChunk.fog_fragment = `#ifdef USE_FOG\n gl_FragColor.rgb = mix(gl_FragColor.rgb, corAr(normalize(vAr)), quantoAr(vAr));\n#endif`

const CEU = /* glsl */`
varying vec3 d0; uniform float t; ${AR} ${RUIDO}
void main(){
  vec3 d=normalize(d0); float h=max(d.y,0.);
  vec3 alto=mix(vec3(.33,.52,.70),vec3(.10,.24,.50),smoothstep(.05,.75,h));
  vec3 c=mix(corAr(d)*1.12, alto, smoothstep(.0,.42,h));
  float s=max(dot(d,SOL_DIR),0.);
  vec2 q=d.xz/(d.y+.16)*1.25+t*.004; float n=fbm(q), m=smoothstep(.47,.80,n+.10*fbm(q*3.1));
  float luz=clamp((fbm(q+SOL_DIR.xz*.16)-n)*-2.6+.55,0.,1.);
  c=mix(c, mix(vec3(.46,.50,.58),vec3(1.05,.93,.76),luz)*(1.+pow(s,6.)*.9), m*.85*smoothstep(.02,.22,h));
  c+=vec3(1.3,.85,.45)*(pow(s,90.)*1.4+smoothstep(.9993,.9997,s)*22.);
  if(d.y<0.) c=corAr(d);
  gl_FragColor=vec4(c,1.);
}`
export function criarLuz(cena, renderer) {
  const matCeu = new T.ShaderMaterial({ uniforms: { t: { value: 0 } }, side: T.BackSide, depthWrite: false, depthTest: true, fog: false, toneMapped: false,
    vertexShader: 'varying vec3 d0; void main(){ d0=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }', fragmentShader: CEU })
  const ceu = new T.Mesh(new T.SphereGeometry(10, 48, 24), matCeu); ceu.frustumCulled = false; ceu.renderOrder = -5
  const so = new T.Scene(); so.add(ceu.clone())
  const pm = new T.PMREMGenerator(renderer); cena.environment = pm.fromScene(so, .02).texture; cena.environmentIntensity = .85; pm.dispose()
  cena.add(ceu); cena.background = null; cena.fog = new T.FogExp2(0x808080, .0150)

  const hemi = new T.HemisphereLight(0xb4d0e0, 0x6a6a38, 1.35)
  const sol = new T.DirectionalLight(COR_SOL, 7.6); sol.castShadow = true
  sol.shadow.mapSize.set(4096, 4096); sol.shadow.bias = -.0004; sol.shadow.normalBias = .035; sol.shadow.radius = 2.2; sol.shadow.intensity = .97
  const L = 46; Object.assign(sol.shadow.camera, { left: -L, right: L, top: L, bottom: -L, near: 5, far: 190 })
  cena.add(hemi, sol, sol.target)
  // passo inteiro de texel, para a sombra não tremer quando a câmera anda
  const vz = SOL.clone(), vx = new T.Vector3(0, 1, 0).cross(vz).normalize(), vy = vz.clone().cross(vx), p = new T.Vector3(), g = new T.Vector3()
  return {
    sol, hemi, ceu,
    atualizar(t, alvo, camera) {
      matCeu.uniforms.t.value = t
      camera.getWorldDirection(g); p.copy(alvo).addScaledVector(g.setY(0).normalize(), 24)
      const q = 2 * L / 4096, a = Math.round(p.dot(vx) / q) * q, b = Math.round(p.dot(vy) / q) * q, c = p.dot(vz)
      sol.target.position.set(0, 0, 0).addScaledVector(vx, a).addScaledVector(vy, b).addScaledVector(vz, c)
      sol.position.copy(sol.target.position).addScaledVector(SOL, 95)
    },
  }
}

const VQ = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }'
/** Cena → oclusão → raios → brilho → foco, cor e vinheta. Tudo em alcance alto até ao fim. */
export function criarImagem(renderer, cena, camera) {
  const alvo = (w, h, extra) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, depthBuffer: false, ...extra })
  const cenaRT = alvo(4, 4, { depthBuffer: true, samples: 4 }); cenaRT.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType)
  const aoA = alvo(4, 4, { type: T.UnsignedByteType }), aoB = alvo(4, 4, { type: T.UnsignedByteType }), raioA = alvo(4, 4), raioB = alvo(4, 4)
  const NB = 5, desce = Array.from({ length: NB }, () => alvo(4, 4)), sobe = Array.from({ length: NB - 1 }, () => alvo(4, 4))
  const quad = new FullScreenQuad(), P = { value: cenaRT.depthTexture }, C = { value: cenaRT.texture }, px = { value: new T.Vector2() }
  const inv = { value: camera.projectionMatrixInverse }, proj = { value: camera.projectionMatrix }, solTela = { value: new T.Vector3() }
  const mat = (fragmentShader, uniforms) => new T.ShaderMaterial({ vertexShader: VQ, fragmentShader: 'varying vec2 u;\n' + fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false })
  const VER = 'uniform sampler2D P; uniform mat4 inv; vec3 ver(vec2 q){ vec4 p=inv*vec4(vec3(q,texture2D(P,q).r)*2.-1.,1.); return p.xyz/p.w; }'

  const mAO = mat(`${VER} uniform mat4 proj; uniform vec2 px;
    float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
    void main(){ vec3 c=ver(u); if(-c.z>90.){ gl_FragColor=vec4(1.); return; }
      vec3 dx1=ver(u+vec2(px.x,0.))-c, dx2=c-ver(u-vec2(px.x,0.)), dy1=ver(u+vec2(0.,px.y))-c, dy2=c-ver(u-vec2(0.,px.y));
      vec3 n=normalize(cross(abs(dx1.z)<abs(dx2.z)?dx1:dx2, abs(dy1.z)<abs(dy2.z)?dy1:dy2));
      float a=ign(gl_FragCoord.xy)*6.2831, s=0., R=mix(.38,1.5,smoothstep(3.,30.,-c.z)), k=R*proj[1][1]*.5/-c.z;
      for(int i=0;i<12;i++){ float r=(float(i)+.5)/12.; vec2 o=vec2(cos(a),sin(a))*sqrt(r)*k; o.x*=px.x/px.y; a+=2.39996;
        vec3 v=ver(u+o)-c; float d=dot(v,v); s+=max(0.,dot(v,n)-.02+.0015*c.z)/(d+.02)*smoothstep(R*R*3.,R*R*.4,d)*.62; }
      gl_FragColor=vec4(vec3(clamp(1.-s/12.*3.1*R*1.6,0.,1.)),1.); }`, { P, inv, proj, px: { value: new T.Vector2() } })
  const mBorra = mat(`${VER} uniform sampler2D A; uniform vec2 px; void main(){ float z=ver(u).z, s=0., w=0.; for(int x=-2;x<2;x++) for(int y=-2;y<2;y++){ vec2 q=u+(vec2(x,y)+.5)*px; float k=exp(-abs(ver(q).z-z)*4./(1.-z*.1))+1e-4; s+=texture2D(A,q).r*k; w+=k; } gl_FragColor=vec4(vec3(s/w),1.); }`, { P, inv, A: { value: aoA.texture }, px: { value: new T.Vector2() } })
  const mLuzRaio = mat(`uniform sampler2D C,P; void main(){ float d=texture2D(P,u).r; vec3 c=min(texture2D(C,u).rgb,vec3(6.)); float l=dot(c,vec3(.3,.6,.1)); gl_FragColor=vec4(c*(d>.99999?1.:smoothstep(.55,1.2,l)*.35)*smoothstep(.35,1.4,l),1.); }`, { C, P })
  const mRaio = mat(`uniform sampler2D A; uniform vec3 sol; uniform float passo; float h(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
    void main(){ vec2 d=(sol.xy-u)*passo; float j=h(gl_FragCoord.xy); vec3 s=vec3(0.); float w=0.; for(int i=0;i<16;i++){ float t=(float(i)+j)/16.; float k=1.-t*.55; vec2 q=u+d*t; s+=texture2D(A,clamp(q,0.,1.)).rgb*k*step(0.,q.y)*step(q.y,1.); w+=k; } gl_FragColor=vec4(s/w,1.); }`, { A: { value: null }, sol: solTela, passo: { value: 1 } })
  const mDesce = mat(`uniform sampler2D A; uniform vec2 px; uniform float corte; void main(){ vec3 s=vec3(0.); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){ vec3 c=min(texture2D(A,u+vec2(x,y)*px).rgb,vec3(14.)); float l=max(c.r,max(c.g,c.b)); s+=c*(corte>0.?smoothstep(corte,corte*2.4,l)/(1.+l*.12):1.)*(x==0?2.:1.)*(y==0?2.:1.)/16.; } gl_FragColor=vec4(s,1.); }`, { A: { value: null }, px: { value: new T.Vector2() }, corte: { value: 0 } })
  const mSobe = mat(`uniform sampler2D A,B; uniform vec2 px; void main(){ vec3 s=vec3(0.); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) s+=texture2D(A,u+vec2(x,y)*px).rgb*(x==0?2.:1.)*(y==0?2.:1.)/16.; gl_FragColor=vec4(s*.85+texture2D(B,u).rgb,1.); }`, { A: { value: null }, B: { value: null }, px: { value: new T.Vector2() } })
  const mFim = mat(`${VER} uniform sampler2D C,A,R,G; uniform vec2 px; uniform float foco,t,forca; uniform vec3 sol,tinta;
    vec3 filme(vec3 x){ x*=.92; mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
      x=a*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(b*x,0.,1.); }
    void main(){ float z=-ver(u).z; vec3 c=texture2D(C,u).rgb;
      // foco: fundo e folhas coladas à lente ficam macios
      float r=clamp((z-foco*3.2)/70.,0.,1.)*2.3+smoothstep(foco*.42,foco*.12,z)*7.; r*=forca;
      if(r>.35){ vec3 s=c; float w=1.; float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.28; for(int i=0;i<14;i++){ float q=sqrt((float(i)+.5)/14.)*r; vec2 o=u+vec2(cos(a),sin(a))*q*px; a+=2.39996; float k=-ver(o).z>z-1.2-z*.12||z<foco*.42?1.:.04; s+=min(texture2D(C,o).rgb,vec3(9.))*k; w+=k; } c=s/w; }
      else { vec3 b=(texture2D(C,u+vec2(px.x,0.)).rgb+texture2D(C,u-vec2(px.x,0.)).rgb+texture2D(C,u+vec2(0.,px.y)).rgb+texture2D(C,u-vec2(0.,px.y)).rgb)*.25; c=max(vec3(0.),c+clamp(c-b,-.12,.12)*.38); }
      float ao=texture2D(A,u).r, longe=exp(-z*.022); c*=mix(vec3(1.),mix(vec3(.10,.13,.16),vec3(1.),ao),longe);
      c+=texture2D(G,u).rgb*vec3(1.,.90,.76)*.085; c+=texture2D(R,u).rgb*vec3(1.,.83,.58)*sol.z*.50;
      c=filme(c*1.32*tinta);
      float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.10); c=mix(c,c*vec3(.93,1.0,1.07),(1.-smoothstep(0.,.42,l))*.55); c=mix(c,c*vec3(1.06,1.0,.92),smoothstep(.35,.9,l)*.6);
      vec2 q=u-.5; c*=1.-smoothstep(.32,.95,length(q*vec2(1.,.9)))*.62;
      c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
      c+=(fract(sin(dot(gl_FragCoord.xy+t,vec2(12.9898,78.233)))*43758.5453)-.5)/160.;
      gl_FragColor=vec4(c,1.); }`, { P, inv, C, A: { value: aoB.texture }, R: { value: raioA.texture }, G: { value: sobe[0].texture }, px, foco: { value: 3.4 }, t: { value: 0 }, sol: solTela, forca: { value: 1 }, tinta: { value: new T.Vector3(1, 1, 1) } })
  const passar = (m, rt) => { quad.material = m; renderer.setRenderTarget(rt); quad.render(renderer) }
  const v = new T.Vector3(), g = new T.Vector3()
  let tam = [0, 0]
  return {
    fim: mFim.uniforms, profundidade: cenaRT.depthTexture,
    tamanho(w, h) {
      tam = [w, h]; cenaRT.setSize(w, h); px.value.set(1 / w, 1 / h)
      const a = w >> 1, b = h >> 1; aoA.setSize(a, b); aoB.setSize(a, b); mAO.uniforms.px.value.set(1 / a, 1 / b); mBorra.uniforms.px.value.set(1 / a, 1 / b); raioA.setSize(w >> 2, h >> 2); raioB.setSize(w >> 2, h >> 2)
      desce.forEach((r, i) => r.setSize(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1))); sobe.forEach((r, i) => r.setSize(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1)))
    },
    // saida: onde pôr a imagem final; sem ela, vai direta para a tela.
    desenhar(t, foco, saida = null) {
      renderer.setRenderTarget(cenaRT); renderer.render(cena, camera)
      passar(mAO, aoA); passar(mBorra, aoB)
      v.copy(camera.position).addScaledVector(SOL, 100).project(camera); const olha = camera.getWorldDirection(g).dot(SOL)
      const fora = Math.max(Math.abs(v.x), Math.abs(v.y)); solTela.value.set(v.x * .5 + .5, v.y * .5 + .5, T.MathUtils.smoothstep(olha, .15, .55) * (1 - T.MathUtils.smoothstep(fora, 1.3, 3)))
      if (solTela.value.z > .01) { passar(mLuzRaio, raioA); mRaio.uniforms.A.value = raioA.texture; mRaio.uniforms.passo.value = .75; passar(mRaio, raioB); mRaio.uniforms.A.value = raioB.texture; mRaio.uniforms.passo.value = .16; passar(mRaio, raioA) }
      let de = cenaRT, w = tam[0], h = tam[1]
      desce.forEach((r, i) => { mDesce.uniforms.A.value = de.texture; mDesce.uniforms.px.value.set(1 / w, 1 / h); mDesce.uniforms.corte.value = i ? 0 : .95; passar(mDesce, r); de = r; w = r.width; h = r.height })
      for (let i = NB - 2; i >= 0; i--) { const A = i === NB - 2 ? desce[NB - 1] : sobe[i + 1]; mSobe.uniforms.A.value = A.texture; mSobe.uniforms.B.value = desce[i].texture; mSobe.uniforms.px.value.set(1 / A.width, 1 / A.height); passar(mSobe, sobe[i]) }
      mFim.uniforms.foco.value = foco; mFim.uniforms.t.value = t % 10; passar(mFim, saida)
    },
  }
}
