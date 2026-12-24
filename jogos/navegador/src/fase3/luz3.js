// Luz da fase 3. Importar antes de criar materiais: troca a neblina do three pela cor da água
// e faz o sol de toda a cena perder vermelho com a fundura e dançar em cáusticas.
import * as T from 'three'
import { SOL } from '../fase1/luz.js'
import { SALA } from './plano.js'

SOL.set(-.30, .80, -.52).normalize() // à frente de quem nada para norte: os feixes vêm para a câmera
export const COR_SOL = new T.Color(1, .93, .76)
const f = (n) => Number(n).toFixed(5)

/** [tempo, claridade do sol na água, força das cáusticas, quanto a água come a cor]. A mesma memória em todos os materiais. */
export const mar = new Float32Array([0, 1, 1, 1])
const entra = (u) => { u.mar = { value: mar } }
entra(T.UniformsLib.fog); for (const s of Object.values(T.ShaderLib)) if (s.uniforms?.fogColor) entra(s.uniforms)

/** Cor da água na direção d; a cor de cada zona chega em fogColor. */
export const AR = /* glsl */`
vec3 corAr(vec3 d){
  float s = max(dot(d, vec3(${f(SOL.x)},${f(SOL.y)},${f(SOL.z)})), 0.);
  vec3 c = fogColor*mix(vec3(.30,.42,.60), vec3(1.), smoothstep(-.85,.12,d.y));
  c += fogColor*vec3(1.1,.95,.75)*smoothstep(.02,.95,d.y);
  return c + mar.y*(vec3(.10,.30,.29)*pow(s,3.)*.55 + vec3(.55,.80,.66)*pow(s,14.)*.5);
}`
const pvert = '#ifdef USE_FOG\n varying vec3 vAr;\n#endif'
T.ShaderChunk.fog_pars_vertex = pvert
T.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vAr = transpose(mat3(viewMatrix)) * mvPosition.xyz;\n#endif'
T.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
 varying vec3 vAr; uniform vec3 fogColor; uniform float fogDensity; uniform vec4 mar; ${AR}
 float quantoAr(vec3 r){ return min(.99, 1.-exp(-pow(length(r)*fogDensity,1.35))); }
 vec2 hCau(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
 float redeCau(vec2 p, float t){ vec2 i=floor(p),q=fract(p); float a=9.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=.5+.42*sin(t+6.283*hCau(i+g)); a=min(a,dot(g+o-q,g+o-q)); } return a; }
 // luz que as ondas juntam em linhas finas
 float causticas(vec3 w){ vec2 p=w.xz-w.y*vec2(${f(SOL.x / SOL.y)},${f(SOL.z / SOL.y)}); p+=.30*vec2(sin(p.y*1.1+mar.x*.7),cos(p.x*1.3-mar.x*.6));
   float a=redeCau(p*.62,mar.x*1.05), b=redeCau(p*.41+7.3,mar.x*.8+2.); a=pow(a,1.7); b=pow(b,1.7); return min(a,b)*3.4+a*b*2.6; }
 vec3 solNaAgua(vec3 w){ if(w.z<${f(SALA.z0)}) return vec3(1.); float fu=max(-w.y,0.);
   return exp(-fu*vec3(.082,.026,.021))*mix(1., .34+1.75*causticas(w), mar.z*exp(-fu*.035)); }
#endif`
T.ShaderChunk.fog_fragment = `#ifdef USE_FOG
 { float dA=length(vAr); gl_FragColor.rgb *= exp(-dA*mar.w*vec3(.050,.012,.008)); gl_FragColor.rgb = mix(gl_FragColor.rgb, corAr(vAr/max(dA,1e-4)), quantoAr(vAr)); }\n#endif`
const antes = 'getDirectionalLightInfo( directionalLight, directLight );'
if (!T.ShaderChunk.lights_fragment_begin.includes(antes)) throw new Error('three mudou: rever as cáusticas em luz3.js')
T.ShaderChunk.lights_fragment_begin = T.ShaderChunk.lights_fragment_begin.replace(antes, `${antes}
		#ifdef USE_FOG
			directLight.color *= solNaAgua( vAr + cameraPosition );
		#endif`)

/** Ambiente para os reflexos: água por cima e por baixo, ou a sala dourada. */
function ambiente(pm, frag) {
  const so = new T.Scene(), m = new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 d; void main(){ vec3 n=normalize(d); vec3 c; ${frag} gl_FragColor=vec4(c,1.); }` })
  so.add(new T.Mesh(new T.SphereGeometry(10, 48, 32), m)); return pm.fromScene(so, .02).texture
}

export function criarLuz(cena, renderer) {
  const pm = new T.PMREMGenerator(renderer), S = `vec3(${f(SOL.x)},${f(SOL.y)},${f(SOL.z)})`
  const agua = ambiente(pm, `c=mix(vec3(.010,.055,.095),vec3(.06,.34,.42),smoothstep(-.7,.35,n.y)); c+=vec3(.30,.85,.88)*smoothstep(.25,1.,n.y); c+=vec3(3.,3.2,2.6)*pow(max(dot(n,${S}),0.),40.);`)
  const sala = ambiente(pm, `c=mix(vec3(.05,.07,.075),vec3(.34,.25,.15),smoothstep(-.8,.5,n.y)); c+=vec3(2.6,1.9,1.05)*pow(max(n.y,0.),26.)+vec3(.55,.32,.12)*pow(1.-abs(n.y),7.);`); pm.dispose()
  cena.environment = agua; cena.background = new T.Color(0x0b4a5c); cena.fog = new T.FogExp2(0x0b4a5c, .03)
  const hemi = new T.HemisphereLight(0x8fe0ea, 0x3d5a55, 1.5), sol = new T.DirectionalLight(COR_SOL, 9); sol.castShadow = true
  sol.shadow.mapSize.set(4096, 4096); sol.shadow.bias = -.0004; sol.shadow.normalBias = .035; sol.shadow.radius = 2.6; sol.shadow.intensity = .92
  const L = 34; Object.assign(sol.shadow.camera, { left: -L, right: L, top: L, bottom: -L, near: 5, far: 170 }); cena.add(hemi, sol, sol.target)
  const vz = SOL.clone(), vx = new T.Vector3(0, 1, 0).cross(vz).normalize(), vy = vz.clone().cross(vx), p = new T.Vector3(), g = new T.Vector3()
  // cor e densidade da água por zona: recife, catedral, fenda, largo do templo, sala seca
  const Z = (cor, dens, sol, hemi, ceu, chao, amb, claro, cau, come) => ({ cor: new T.Color().setRGB(...cor), dens, sol, hemi, ceu: new T.Color(ceu), chao: new T.Color(chao), amb, claro, cau, come })
  const zonas = {
    recife: Z([.035, .30, .37], .027, 9.5, 1.55, 0x93e4ea, 0x5a7a62, .75, 1, 1, 1),
    catedral: Z([.028, .235, .325], .029, 10.5, 1.3, 0x86dcea, 0x4a6a6a, .85, .85, .9, 1),
    fenda: Z([.040, .078, .205], .034, 7.5, 1.0, 0x7a8cf0, 0x4a2c74, .6, .22, .5, .8),
    largo: Z([.030, .135, .215], .030, 10, 1.15, 0x7cc4e6, 0x46506a, .75, .5, .7, .9),
    submersa: Z([.040, .150, .160], .050, 5, 1.2, 0xa8d8c8, 0x5a4a34, .6, .1, 0, 1),
    sala: Z([.085, .062, .038], .0065, 9, 1.05, 0xffdca8, 0x6a5238, .95, 0, 0, 0),
  }
  const at = Z([0, 0, 0], 0, 0, 0, 0, 0, 0, 0, 0, 0); let primeira = true
  return {
    sol, hemi, zonas, at,
    atualizar(t, dt, alvo, camera, pesos) { // pesos: { zona: 0..1 } que somam 1
      const k = primeira ? 1 : 1 - Math.exp(-dt * 2.2), q = Z([0, 0, 0], 0, 0, 0, 0, 0, 0, 0, 0, 0); primeira = false; q.ceu.set(0); q.chao.set(0)
      for (const n in pesos) { const z = zonas[n], w = pesos[n]; if (!w) continue; for (const c of ['cor', 'ceu', 'chao']) { q[c].r += z[c].r * w; q[c].g += z[c].g * w; q[c].b += z[c].b * w } for (const c of ['dens', 'sol', 'hemi', 'amb', 'claro', 'cau', 'come']) q[c] += z[c] * w }
      // passar a linha de água da sala é de repente; o resto muda devagar
      const seco = (pesos.sala ?? 0) > .5, corte = seco !== this.seco; this.seco = seco; const j = corte ? 1 : k
      for (const c of ['cor', 'ceu', 'chao']) at[c].lerp(q[c], j); for (const c of ['dens', 'sol', 'hemi', 'amb', 'claro', 'cau', 'come']) at[c] += (q[c] - at[c]) * j
      cena.fog.color.copy(at.cor); cena.background.copy(at.cor); cena.fog.density = at.dens; sol.intensity = at.sol; hemi.intensity = at.hemi; hemi.color.copy(at.ceu); hemi.groundColor.copy(at.chao)
      cena.environment = seco ? sala : agua; cena.environmentIntensity = at.amb; mar[0] = t; mar[1] = at.claro; mar[2] = at.cau; mar[3] = at.come
      camera.getWorldDirection(g); p.copy(alvo).addScaledVector(g.setY(0).normalize(), 16)
      const u = 2 * L / 4096, a = Math.round(p.dot(vx) / u) * u, b = Math.round(p.dot(vy) / u) * u, c = p.dot(vz)
      sol.target.position.set(0, 0, 0).addScaledVector(vx, a).addScaledVector(vy, b).addScaledVector(vz, c); sol.position.copy(sol.target.position).addScaledVector(SOL, 85)
    },
  }
}
