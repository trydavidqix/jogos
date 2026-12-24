// Luz da fase 4: tarde dourada na colina, pôr do sol durante o voo e lua cheia na enseada; na cozinha, sol pela janela.
// Importar antes de criar materiais: troca a neblina do three por uma cor de ar que muda com a hora.
import * as T from 'three'
import { SOL } from '../fase1/luz.js'
import { COZINHA, JANELA, LUA, FAROL, suave, mistura } from './plano.js'

const { min, max, cos, sin, exp } = Math
/** [direção da luz, noite] [cor do ar] [cor do ar contra a luz] [brilho à volta da luz, dentro da cozinha]. A mesma memória em todos os materiais. */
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
 float quantoAr(vec3 r){ float d=length(r); if(ar4[3].w>.5) return min(.5, 1.-exp(-d*fogDensity)); float b=.075, y0=cameraPosition.y, y1=y0+r.y, k=b*(y1-y0);
  float h = exp(-b*max(y0-1.,0.)) * (abs(k)<.001 ? 1. : (1.-exp(-k))/k);
  return min(.97, 1.-exp(-pow(max(d-6.,0.)*fogDensity,1.18)*clamp(h,.16,1.5))); }\n#endif`
T.ShaderChunk.fog_fragment = '#ifdef USE_FOG\n gl_FragColor.rgb = mix(gl_FragColor.rgb, corAr(normalize(vAr)), quantoAr(vAr));\n#endif'

const RUIDO = /* glsl */`
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float rn(vec2 p){ vec2 i=floor(p),q=fract(p); q=q*q*(3.-2.*q); return mix(mix(h21(i),h21(i+vec2(1,0)),q.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),q.x),q.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*rn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }`
const lua = new T.Vector3(LUA.x, LUA.y, LUA.z).normalize(), f = (n) => `(${Number(n).toFixed(5)})`
const CEU = /* glsl */`
varying vec3 d0; uniform float t; uniform vec3 alto; uniform vec4 ar4[4]; ${AR} ${RUIDO}
const vec3 LUA=vec3(${f(lua.x)},${f(lua.y)},${f(lua.z)});
void main(){
  vec3 d=normalize(d0); float h=max(d.y,0.), noite=ar4[0].w; vec3 S=ar4[0].xyz;
  vec3 c=mix(corAr(d)*(1.+.1*smoothstep(0.,.08,h)), alto, smoothstep(0.,mix(.46,.62,noite),h));
  float s=max(dot(d,S),0.), ds=1.-smoothstep(.40,.55,noite), dl=smoothstep(.45,.8,noite);
  // estrelas com tamanho e brilho desiguais, e uma faixa leitosa
  if(dl>.01 && d.y>0.){ vec3 e=vec3(0.); for(int k=0;k<2;k++){ vec2 q=vec2(atan(d.x,-d.z)*(k==0?26.:58.), d.y*(k==0?40.:88.)); vec2 i=floor(q); float r=h21(i+float(k)*17.); vec2 o=fract(q)-.5-(vec2(h21(i+3.1),h21(i+7.7))-.5)*.7; float b=step(k==0?.80:.72,r); e+=mix(vec3(.65,.78,1.),vec3(1.,.86,.66),h21(i+9.))*b*smoothstep(k==0?.10:.15,0.,length(o))*(.55+.45*sin(t*(1.+r*3.)+r*40.))*(k==0?1.5:.55); }
    float via=fbm(vec2(dot(d,vec3(.6,.3,.7))*6.,dot(d,vec3(-.7,.2,.6))*14.)); c+=e*dl*smoothstep(.02,.25,d.y)+vec3(.10,.13,.24)*dl*smoothstep(.45,.8,via)*exp(-pow(dot(d,normalize(vec3(.6,-.35,.55)))*3.2,2.)); }
  // nuvens: douradas, depois cor-de-rosa, depois prata
  vec2 q=d.xz/(d.y+.16)*1.15+t*.004; float n=fbm(q), m=smoothstep(.49,.82,n+.10*fbm(q*3.1)); vec3 L=dl>.5?LUA:S;
  float luz=clamp((fbm(q+L.xz*.16)-n)*-2.6+.55,0.,1.); vec3 dia=mix(vec3(.46,.48,.60),vec3(1.12,.92,.70),luz), tarde=mix(vec3(.30,.22,.42),vec3(1.35,.52,.30),luz), prata=mix(vec3(.035,.05,.11),vec3(.24,.30,.44),luz);
  vec3 nuv=mix(mix(dia,tarde,smoothstep(.12,.36,noite)),prata,smoothstep(.40,.68,noite));
  c=mix(c,nuv*(1.+pow(s,6.)*.9),m*mix(.85,.55,dl)*smoothstep(.02,.22,h));
  c+=vec3(1.35,.82,.42)*(pow(s,90.)*1.4+smoothstep(.9992,.9996,s)*20.)*ds;
  // lua com mares e halo
  float g=dot(d,LUA); if(dl>.01){ vec3 a=normalize(cross(LUA,vec3(0.,1.,0.))), b=cross(a,LUA); vec2 u=vec2(dot(d,a),dot(d,b))/.055; float r=length(u), disco=smoothstep(1.,.965,r)*step(0.,g); float mares=smoothstep(.42,.66,fbm(u*1.5+4.)); c=mix(c,vec3(2.5,2.45,2.15)*mix(1.,.62,mares)*(1.-.22*r*r),disco*dl); c+=vec3(.55,.68,1.)*dl*(pow(max(g,0.),260.)*.55+pow(max(g,0.),24.)*.16); }
  if(d.y<0.) c=corAr(d);
  gl_FragColor=vec4(c,1.);
}`

/** Momentos do dia; `n` é a noite de 0 a 1. */
const H = (n, luz, forca, hemi, chao, fh, ar, contra, glow, alto, dens, amb, tinta) => ({ n, luz, forca, hemi, chao, fh, ar, contra, glow, alto, dens, amb, tinta })
const HORAS = [
  H(0, [1, .74, .43], 7.4, [.70, .80, .90], [.46, .42, .20], 1.30, [.30, .37, .40], [.60, .54, .40], [1.05, .66, .30], [.11, .26, .52], .0105, .85, [1.04, 1, .93]),
  H(.28, [1, .50, .24], 6.4, [.72, .66, .82], [.42, .32, .24], 1.20, [.33, .27, .40], [.86, .46, .28], [1.35, .56, .20], [.12, .16, .42], .0125, .75, [1.05, .97, .95]),
  H(.46, [1, .34, .26], 1.6, [.46, .50, .88], [.22, .20, .30], 1.35, [.17, .17, .34], [.55, .27, .33], [.80, .28, .22], [.045, .075, .25], .0125, .8, [1.06, .98, 1.02]),
  H(.62, [.60, .74, 1], 1.6, [.34, .46, .88], [.12, .16, .26], 1.45, [.060, .095, .21], [.11, .155, .29], [.14, .20, .34], [.014, .030, .115], .0110, .9, [1.04, 1.04, 1.08]),
  H(1, [.62, .78, 1.05], 4.6, [.34, .48, .92], [.12, .17, .25], 1.45, [.045, .080, .175], [.095, .150, .27], [.16, .24, .38], [.010, .024, .095], .0100, .95, [1.10, 1.10, 1.12]),
]
const TARDE = new T.Vector3(-.68, .44, -.40).normalize(), POENTE = new T.Vector3(-.84, .055, -.54).normalize(), PELA_JANELA = new T.Vector3(-.30, .60, -.74).normalize()

export function criarLuz(cena, renderer) {
  const uc = { t: { value: 0 }, alto: { value: new T.Vector3() }, ar4: { value: ar } }
  const matCeu = new T.ShaderMaterial({ uniforms: uc, side: T.BackSide, depthWrite: false, fog: false, toneMapped: false, vertexShader: 'varying vec3 d0; void main(){ d0=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }', fragmentShader: CEU })
  const ceu = new T.Mesh(new T.SphereGeometry(10, 48, 24), matCeu); ceu.frustumCulled = false; ceu.renderOrder = -5; cena.add(ceu)
  cena.fog = new T.FogExp2(0x808080, .01); cena.background = null
  const hemi = new T.HemisphereLight(0xffffff, 0x808080, 1), sol = new T.DirectionalLight(0xffffff, 6); sol.castShadow = true
  sol.shadow.mapSize.set(4096, 4096); sol.shadow.bias = -.0004; sol.shadow.normalBias = .035; sol.shadow.radius = 2.4; sol.shadow.intensity = .96
  const L = 44; Object.assign(sol.shadow.camera, { left: -L, right: L, top: L, bottom: -L, near: 5, far: 190 }); cena.add(hemi, sol, sol.target)

  const at = { n: 0, dentro: false, tinta: new T.Vector3(1, 1, 1) }
  function hora(n) {
    let i = 0; while (i < HORAS.length - 2 && n > HORAS[i + 1].n) i++
    const a = HORAS[i], b = HORAS[i + 1], k = min(1, max(0, (n - a.n) / (b.n - a.n))), m = (c) => typeof a[c] === 'number' ? mistura(a[c], b[c], k) : a[c].map((v, j) => mistura(v, b[c][j], k))
    if (n < .53) SOL.copy(TARDE).lerp(POENTE, suave(0, .5, n)).normalize(); else SOL.copy(lua)
    sol.color.setRGB(...m('luz')); sol.intensity = m('forca') * (n > .44 && n < .62 ? min(1, Math.abs(n - .53) / .09) : 1); hemi.color.setRGB(...m('hemi')); hemi.groundColor.setRGB(...m('chao')); hemi.intensity = m('fh')
    ar.set([...SOL, n, ...m('ar'), 1, ...m('contra'), 1, ...m('glow'), 0]); uc.alto.value.set(...m('alto')); cena.fog.density = m('dens'); at.tinta.set(...m('tinta')); return m('amb')
  }
  // reflexos: o céu a três horas e a cozinha
  const pm = new T.PMREMGenerator(renderer), so = new T.Scene(); so.add(ceu.clone()); const foto = (n) => { hora(n); return pm.fromScene(so, .02).texture }
  const amb = [[0, foto(0)], [.36, foto(.36)], [.75, foto(1)]]
  const sc = new T.Scene(); sc.add(new T.Mesh(new T.SphereGeometry(10, 32, 24), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 d; void main(){ vec3 n=normalize(d); vec3 c=mix(vec3(.16,.10,.055),vec3(.44,.34,.23),smoothstep(-.7,.6,n.y)); float j=smoothstep(.36,.28,abs(n.x))*smoothstep(.24,.16,abs(n.y-.36))*step(n.z,0.); c+=vec3(5.2,4.2,2.9)*j*(.35+.65*step(.03,abs(n.x)))+vec3(1.5,.55,.16)*pow(max(n.x,0.),18.); gl_FragColor=vec4(c,1.); }` })))
  const ambCozinha = pm.fromScene(sc, .015).texture; pm.dispose(); hora(0)

  // parede com o vão da janela, só para a sombra: o sol entra às riscas
  const tapa = new T.Group(), inv = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), z = COZINHA.z - COZINHA.hz - 1.2, jx0 = JANELA.x - JANELA.larg / 2, jx1 = JANELA.x + JANELA.larg / 2, jy0 = JANELA.y - JANELA.alt / 2, jy1 = JANELA.y + JANELA.alt / 2, X0 = COZINHA.x - 60, X1 = COZINHA.x + 60
  const placa = (x0, x1, y0, y1, w = .5) => { const o = new T.Mesh(new T.BoxGeometry(x1 - x0, y1 - y0, w), inv); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); o.castShadow = true; tapa.add(o) }
  placa(X0, jx0, -5, 70); placa(jx1, X1, -5, 70); placa(jx0, jx1, -5, jy0); placa(jx0, jx1, jy1, 70); placa(JANELA.x - .3, JANELA.x + .3, jy0, jy1); for (const k of [-.17, .17]) placa(jx0, jx1, JANELA.y + k * JANELA.alt - .2, JANELA.y + k * JANELA.alt + .2)
  const tampa = new T.Mesh(new T.BoxGeometry(120, .5, 90), inv); tampa.position.set(COZINHA.x, COZINHA.alto + 1.5, COZINHA.z + 43); tampa.castShadow = true; tapa.add(tampa); cena.add(tapa)

  // feixe de pó dourado que entra pela janela
  const uf = { t: { value: 0 }, dir: { value: PELA_JANELA } }, fg = new T.BufferGeometry(), fp = [], fi = [], NF = 22
  for (let k = 0; k < NF; k++) { const x = mistura(jx0 + .3, jx1 - .3, (k + .5) / NF), b = fp.length / 3; for (const [y, l] of [[jy0, 0], [jy1, 0], [jy0, 1], [jy1, 1]]) fp.push(x, y, l); fi.push(b, b + 1, b + 2, b + 1, b + 3, b + 2) }
  fg.setAttribute('position', new T.Float32BufferAttribute(fp, 3)); fg.setIndex(fi)
  const feixe = new T.Mesh(fg, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: uf, vertexShader: `uniform vec3 dir; varying vec3 q; varying vec3 w; void main(){ vec3 p=vec3(position.xy,${f(COZINHA.z - COZINHA.hz)})-dir*position.z*38.; q=position; w=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec3 q,w; uniform float t; ${RUIDO} void main(){ float v=(q.y-${f(jy0)})/${f(JANELA.alt)}; float b=smoothstep(0.,.1,v)*smoothstep(1.,.9,v); b*=1.-.75*smoothstep(.05,.02,abs(v-.33))-.75*smoothstep(.05,.02,abs(v-.67)); b*=smoothstep(.0,.8,abs(q.x-${f(JANELA.x)})); float n=.55+.75*rn(w.xy*.16+vec2(t*.10,w.z*.12)); gl_FragColor=vec4(vec3(1.,.74,.42)*b*n*exp(-q.z*2.1)*.020*step(0.,w.y),1.); }` })); feixe.frustumCulled = false; feixe.renderOrder = 8; cena.add(feixe)

  // facho do farol: dois cones de luz com névoa
  const cg = new T.CylinderGeometry(7.5, .55, 95, 40, 20, true); cg.translate(0, 47.5, 0); cg.rotateX(Math.PI / 2 - .035); const ug = { forca: { value: 0 }, t: { value: 0 } }
  const mg = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: ug, vertexShader: 'varying float l; varying vec3 w,n; void main(){ l=length(position)/95.; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; n=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying float l; varying vec3 w,n; uniform float forca,t; ${RUIDO} void main(){ vec3 v=normalize(cameraPosition-w); float b=pow(abs(dot(normalize(n),v)),2.6); float p=.7+.5*rn(w.xz*.12+t*.3); gl_FragColor=vec4(vec3(1.,.86,.58)*b*p*forca*(exp(-l*3.2)*.55+.03)*smoothstep(1.,.55,l)*smoothstep(.0,3.,length(cameraPosition-w)),1.); }` })
  const facho = new T.Group(); for (const a of [0, Math.PI]) { const o = new T.Mesh(cg, mg); o.rotation.y = a; o.frustumCulled = false; facho.add(o) } facho.position.set(FAROL.x, FAROL.y + FAROL.alto - 1.6, FAROL.z); facho.visible = false; cena.add(facho)
  const spot = new T.SpotLight(0xffdca0, 0, 80, .16, .7, 1.2); spot.position.copy(facho.position); cena.add(spot, spot.target)

  const vx = new T.Vector3(), vy = new T.Vector3(), p = new T.Vector3(), g = new T.Vector3(), cima = new T.Vector3(0, 1, 0)
  return {
    sol, hemi, ceu, facho, at,
    atualizar(t, dt, alvo, camera, noite, dentro, jogo) {
      uc.t.value = uf.t.value = ug.t.value = t; at.n = noite; at.dentro = dentro; ceu.visible = !dentro || true; tapa.visible = feixe.visible = dentro
      const a0 = hora(noite)
      if (dentro) {
        SOL.copy(PELA_JANELA); sol.color.setRGB(1, .77, .47); sol.intensity = 11; hemi.color.setRGB(1, .84, .62); hemi.groundColor.setRGB(.48, .32, .18); hemi.intensity = 1.05
        ar.set([...SOL, 0, .20, .135, .08, 1, .36, .27, .165, 1, .30, .20, .10, 1]); cena.fog.density = .0042; at.tinta.set(1.06, 1, .94); cena.environment = ambCozinha; cena.environmentIntensity = .85
      } else { cena.environment = amb[noite < .2 ? 0 : noite < .5 ? 1 : 2][1]; cena.environmentIntensity = a0 }
      camera.getWorldDirection(g); if (dentro) p.set(COZINHA.x, 8, COZINHA.z); else p.copy(alvo).addScaledVector(g.setY(0).normalize(), 22)
      vx.copy(cima).cross(SOL).normalize(); vy.copy(SOL).cross(vx); const q = 2 * L / 4096, a = Math.round(p.dot(vx) / q) * q, b = Math.round(p.dot(vy) / q) * q, c = p.dot(SOL)
      sol.target.position.set(0, 0, 0).addScaledVector(vx, a).addScaledVector(vy, b).addScaledVector(SOL, c); sol.position.copy(sol.target.position).addScaledVector(SOL, 95)
      const f0 = jogo?.farol ?? 0; facho.visible = !dentro && f0 > .01; ug.forca.value = f0; facho.rotation.y = jogo?.facho ?? 0; spot.intensity = dentro ? 0 : f0 * 260; const r = facho.rotation.y; spot.target.position.set(facho.position.x + sin(r) * 30, 1, facho.position.z + cos(r) * 30)
    },
  }
}
