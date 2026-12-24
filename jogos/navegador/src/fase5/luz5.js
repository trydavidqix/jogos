// Luz da fase 5: fim de tarde de ressaca. Nuvens carregadas por cima, uma nesga de céu aceso no horizonte;
// quando o nó se solta (`sol` de 0 a 1), as nuvens rompem. Importar antes de criar materiais: troca a neblina do three.
import * as T from 'three'
import { SOL } from '../fase1/luz.js'
import { SOLP, suave, mistura } from './plano.js'

const { min, max } = Math
/** [direção do sol, quanto o céu abriu] [cor do ar] [cor do ar contra a luz] [brilho à volta do sol, 0]. A mesma memória em todos os materiais. */
export const ar = new Float32Array(16)
const entra = (u) => { u.ar4 = { value: ar } }
entra(T.UniformsLib.fog); for (const s of Object.values(T.ShaderLib)) if (s.uniforms?.fogColor) entra(s.uniforms)

/** Cor do ar na direção d. A mesma no céu, na neblina e na água. */
export const AR = /* glsl */`
vec3 corAr(vec3 d){
  float s = max(dot(normalize(vec3(d.x, d.y*.6, d.z)), ar4[0].xyz), 0.);
  vec3 c = mix(ar4[1].rgb, ar4[2].rgb, .5+.5*dot(normalize(d.xz+1e-4), normalize(ar4[0].xz)));
  return c + ar4[3].rgb*(pow(s,5.)*.42 + pow(s,40.)*.7);
}`
T.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vAr;\n#endif'
T.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vAr = transpose(mat3(viewMatrix)) * mvPosition.xyz;\n#endif'
T.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\n varying vec3 vAr;\n uniform vec3 fogColor; uniform float fogDensity; uniform vec4 ar4[4];\n ${AR}
 float quantoAr(vec3 r){ float d=length(r); float b=.075, y0=cameraPosition.y, y1=y0+r.y, k=b*(y1-y0);
  float h = exp(-b*max(y0-1.,0.)) * (abs(k)<.001 ? 1. : (1.-exp(-k))/k);
  return min(.97, 1.-exp(-pow(max(d-6.,0.)*fogDensity,1.18)*clamp(h,.16,1.5))); }\n#endif`
T.ShaderChunk.fog_fragment = '#ifdef USE_FOG\n gl_FragColor.rgb = mix(gl_FragColor.rgb, corAr(normalize(vAr)), quantoAr(vAr));\n#endif'

const RUIDO = /* glsl */`
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float rn(vec2 p){ vec2 i=floor(p),q=fract(p); q=q*q*(3.-2.*q); return mix(mix(h21(i),h21(i+vec2(1,0)),q.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),q.x),q.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*rn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }`
const CEU = /* glsl */`
varying vec3 d0; uniform float t; uniform vec3 alto; uniform vec4 ar4[4]; ${AR} ${RUIDO}
void main(){
  vec3 d=normalize(d0); float h=max(d.y,0.), abre=ar4[0].w; vec3 S=ar4[0].xyz; float s=max(dot(d,S),0.);
  vec3 c=mix(corAr(d)*1.06, alto, smoothstep(0.,.40,h));
  // manto pesado: bojos escuros por baixo, beira acesa do lado do sol, rasgões por onde passa luz
  vec2 q=d.xz/(d.y+.13)*.62+vec2(t*.010,t*.004); float n=fbm(q+.35*fbm(q*2.1+t*.01)), n2=fbm(q*2.6+7.);
  float dens=smoothstep(mix(.30,.47,abre),mix(.56,.74,abre),n+.16*(n2-.5)), borda=dens*(1.-dens)*4.;
  float luz=clamp((fbm(q+S.xz*.20)-n)*-2.8+.42,0.,1.), rasa=1.-smoothstep(.03,.34,h);
  vec3 bojo=mix(vec3(.070,.098,.135),vec3(.21,.26,.31),luz*.8+n2*.25); bojo=mix(bojo,vec3(.98,.46,.21)*(.45+luz),rasa*(.25+.75*pow(s,2.5))*.85);
  bojo=mix(bojo,mix(vec3(.30,.30,.38),vec3(1.25,.80,.46),luz),abre*.75); bojo+=vec3(1.5,.80,.36)*borda*(pow(s,4.)*.95+.05);
  c=mix(c,bojo,dens*mix(.97,.88,abre)*smoothstep(.015,.13,h));
  // cortinas de chuva ao longe
  // Amostra circular: o campo se fecha atrás da câmera sem costura de azimute.
  vec2 faixa=d.xz+vec2(-d.z,d.x)*(.32*h+.036*(n2-.5));
  float vento=rn(faixa*4.+vec2(.014*t,1.))*.66+rn(faixa*8.5+vec2(h*3.,.03*t))*.34;
  float ch=smoothstep(.31,.82,vento+.19*(n-.5))*(1.-smoothstep(.045,.26+.09*n,h));
  float fios=rn(faixa*54.+vec2(t*.06,t*.13));
  c=mix(c,vec3(.12,.165,.20)*(.92+.26*fios),ch*.52*(1.-abre)*(1.-pow(s,3.))*smoothstep(.0,.035,h));
  float livre=1.-dens*mix(.80,.25,abre)*smoothstep(.03,.12,h); c+=vec3(1.45,.80,.36)*(pow(s,60.)*1.1+smoothstep(.9988,.9995,s)*24.)*livre;
  if(d.y<0.) c=corAr(d);
  gl_FragColor=vec4(c,1.);
}`

/** Antes e depois de o céu romper; `n` vai de 0 a 1. */
const H = (n, luz, forca, hemi, chao, fh, ar, contra, glow, alto, dens, amb, tinta) => ({ n, luz, forca, hemi, chao, fh, ar, contra, glow, alto, dens, amb, tinta })
const HORAS = [
  H(0, [1, .62, .34], 6.4, [.52, .66, .82], [.30, .29, .26], 1.85, [.125, .175, .220], [.38, .27, .20], [.85, .40, .16], [.075, .115, .165], .0046, .95, [1.02, 1, .98]),
  H(1, [1, .72, .42], 8.6, [.66, .78, .92], [.42, .36, .24], 1.45, [.30, .36, .42], [.86, .60, .38], [1.35, .74, .30], [.12, .25, .46], .0050, .95, [1.05, 1, .94]),
]
export function criarLuz(cena, renderer) {
  const uc = { t: { value: 0 }, alto: { value: new T.Vector3() }, ar4: { value: ar } }
  const matCeu = new T.ShaderMaterial({ uniforms: uc, side: T.BackSide, depthWrite: false, fog: false, toneMapped: false, vertexShader: 'varying vec3 d0; void main(){ d0=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }', fragmentShader: CEU })
  const ceu = new T.Mesh(new T.SphereGeometry(10, 48, 24), matCeu); ceu.frustumCulled = false; ceu.renderOrder = -5; cena.add(ceu)
  cena.fog = new T.FogExp2(0x808080, .01); cena.background = null
  const hemi = new T.HemisphereLight(0xffffff, 0x808080, 1), sol = new T.DirectionalLight(0xffffff, 6); sol.castShadow = true
  sol.shadow.mapSize.set(4096, 4096); sol.shadow.bias = -.0004; sol.shadow.normalBias = .035; sol.shadow.radius = 2.4; sol.shadow.intensity = .96
  const L = 46; Object.assign(sol.shadow.camera, { left: -L, right: L, top: L, bottom: -L, near: 5, far: 230 }); cena.add(hemi, sol, sol.target)

  const at = { n: 0, tinta: new T.Vector3(1, 1, 1) }
  function hora(n) {
    const [a, b] = HORAS, k = min(1, max(0, n)), m = (c) => typeof a[c] === 'number' ? mistura(a[c], b[c], k) : a[c].map((v, j) => mistura(v, b[c][j], k)); SOL.set(SOLP.x, SOLP.y, SOLP.z).normalize()
    sol.color.setRGB(...m('luz')); sol.intensity = m('forca'); hemi.color.setRGB(...m('hemi')); hemi.groundColor.setRGB(...m('chao')); hemi.intensity = m('fh')
    ar.set([...SOL, n, ...m('ar'), 1, ...m('contra'), 1, ...m('glow'), 0]); uc.alto.value.set(...m('alto')); cena.fog.density = m('dens'); at.tinta.set(...m('tinta')); return m('amb')
  }
  // reflexos: o céu fechado e o céu aberto
  const pm = new T.PMREMGenerator(renderer), so = new T.Scene(); so.add(ceu.clone()); const foto = (n) => { hora(n); return pm.fromScene(so, .02).texture }
  const amb = [foto(0), foto(1)]; pm.dispose(); hora(0)

  const vx = new T.Vector3(), vy = new T.Vector3(), p = new T.Vector3(), g = new T.Vector3(), cima = new T.Vector3(0, 1, 0)
  return {
    sol, hemi, ceu, at,
    /** aberto: 0 com as nuvens fechadas, 1 com o sol a romper. */
    atualizar(t, dt, alvo, camera, aberto) {
      uc.t.value = t; at.n = aberto; cena.environmentIntensity = hora(aberto); cena.environment = amb[aberto > .5 ? 1 : 0]
      camera.getWorldDirection(g); p.copy(alvo).addScaledVector(g.setY(0).normalize(), 24)
      vx.copy(cima).cross(SOL).normalize(); vy.copy(SOL).cross(vx); const q = 2 * L / 4096, a = Math.round(p.dot(vx) / q) * q, b = Math.round(p.dot(vy) / q) * q, c = p.dot(SOL)
      sol.target.position.set(0, 0, 0).addScaledVector(vx, a).addScaledVector(vy, b).addScaledVector(SOL, c); sol.position.copy(sol.target.position).addScaledVector(SOL, 110)
    },
  }
}
