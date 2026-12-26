// Chão e mar de A Minha Ilha: areia que desce para a água, erva, caminhos gastos, fundo com luz a dançar e mar transparente.
import * as T from 'three'
import { N, CELULA, MEIO, LONGE, distancia, distTerra, perfil, altura, centro } from './relevo.js'
const { abs, exp, sin, cos, PI, floor } = Math, P = 6, L = N * P + 1, Q = CELULA / P
const RUIDO = /* glsl */`float ch(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float cn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(ch(i),ch(i+vec2(1,0)),f.x),mix(ch(i+vec2(0,1)),ch(i+vec2(1,1)),f.x),f.y); }
float cf(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*cn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
vec2 pedras(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.,k=0.; for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ vec2 g=vec2(x,y),q=g+.15+.7*vec2(ch(i+g),ch(i+g+7.7))-f; float d=dot(q,q); if(d<a){b=a;a=d;k=ch(i+g+3.);}else b=min(b,d);} return vec2(sqrt(b)-sqrt(a),k); }
float danca(vec2 p,float t){ float a=cn(p*1.1+vec2(t*.35,-t*.2)), b=cn(p*1.3-vec2(t*.25,t*.3)+9.); return pow(1.-abs(a-b)*1.6,9.); }`

/** bioma (só no Reino): { erva, areia: texturas N × N com a cor e a força; tufo(c): { cor, forca, quanto } }. Sem ele, o chão é o de A Minha Ilha. */
export function criarTerreno(bioma = null) {
  const grupo = new T.Group(), u = { t: { value: 0 }, noite: { value: 0 }, fundo: { value: null }, ...(bioma && { bErva: { value: bioma.erva }, bAreia: { value: bioma.areia } }) }
  const pos = new Float32Array(L * L * 3), solo = new Float32Array(L * L * 4), alvo = new Float32Array(L * L), idx = []
  for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) { const k = j * L + i; pos[k * 3] = i * Q - MEIO; pos[k * 3 + 1] = -1.9; pos[k * 3 + 2] = j * Q - MEIO; if (i < L - 1 && j < L - 1) idx.push(k, k + L, k + 1, k + 1, k + L, k + L + 1) }
  const g = new T.BufferGeometry(), gp = new T.BufferAttribute(pos, 3), gn = new T.BufferAttribute(new Float32Array(L * L * 3), 3), gs = new T.BufferAttribute(solo, 4); g.setAttribute('position', gp); g.setAttribute('normal', gn); g.setAttribute('solo', gs); g.setIndex(idx); g.boundingSphere = new T.Sphere(new T.Vector3(), MEIO * 1.5)
  const meia = new Uint16Array(L * L), tf = new T.DataTexture(meia, L, L, T.RedFormat, T.HalfFloatType); tf.minFilter = tf.magFilter = T.LinearFilter; u.fundo.value = tf
  const mat = new T.MeshStandardMaterial({ roughness: .96 }); mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec4 solo; varying vec4 vs; varying vec3 vw;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nvs=solo; vw=position;')
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec4 vs; varying vec3 vw; uniform float t,noite; ${bioma ? 'uniform sampler2D bErva,bAreia;' : ''} ${RUIDO} float gAlt=0.;\nvoid main() {`).replace('#include <map_fragment>', `
      { vec2 q=vw.xz; float A=cf(q*.35+3.), B=cf(q*1.6-5.), f=cn(q*13.), perto=1.-smoothstep(12.,50.,length(vViewPosition));
        vec3 areia=mix(vec3(.72,.55,.33),vec3(.86,.71,.47),A)*(.88+.2*f); float o=sin(q.x*3.+q.y*5.+B*8.); areia*=1.+.05*o*perto;${bioma ? `
        vec2 bu=(q+${MEIO.toFixed(1)}+(vec2(cf(q*.9),cf(q*.9+31.))-.5)*2.2)/${(N * CELULA).toFixed(1)}; vec4 bE=texture2D(bErva,bu), bA=texture2D(bAreia,bu); areia=mix(areia,bA.rgb*(.72+.34*A+.16*f),bA.a);` : ''}
        vec3 erva=mix(vec3(.13,.27,.045),vec3(.27,.41,.075),smoothstep(.3,.7,A)); erva=mix(erva,vec3(.42,.45,.11),smoothstep(.55,.75,B)*.55); ${bioma ? 'erva=mix(erva,bE.rgb*(.74+.5*A)*(1.-.16*smoothstep(.5,.75,B)),bE.a);' : ''}erva*=.78+.44*mix(.5,f,perto);
        float e=smoothstep(.75,1.25,vs.x+(B-.5)*1.1); vec3 k=mix(areia,erva,e);
        float gasto=smoothstep(.62,.18,vs.z+(B-.5)*.7); k=mix(k,mix(vec3(.45,.33,.20),vec3(.58,.45,.29),f)*(.85+.3*A),gasto*.8);
        float cal=smoothstep(.30,.05,vs.w+(B-.5)*.35); vec2 pe=pedras(q*2.1); float junta=smoothstep(.03,.14,pe.x); k=mix(k,mix(vec3(.24,.21,.14),mix(vec3(.50,.44,.36),vec3(.70,.63,.52),pe.y)*(.85+.3*f),junta),cal); gAlt=cal*junta*.035*perto+f*.012*perto;
        float h=vw.y; k*=mix(vec3(.60,.62,.60),vec3(1.),smoothstep(.02,.16,h)); // areia molhada
        if(h<0.){ vec3 fu=mix(vec3(.66,.60,.42),vec3(.13,.33,.38),smoothstep(-.4,-1.7,h)); fu=mix(fu,vec3(.12,.24,.16),smoothstep(.56,.70,cf(q*.55+11.))*smoothstep(-.5,-1.2,h)*.8); fu*=.8+.35*B; k=mix(k,fu,smoothstep(0.,-.15,h)); k*=1.+.8*danca(q*1.35,t)*smoothstep(-.05,-.5,h)*(1.-.6*smoothstep(-.6,-1.8,h))*(1.-noite); }
        diffuseColor.rgb=k; }`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 px=dFdx(-vViewPosition), py=dFdy(-vViewPosition), r1=cross(py,normal), r2=cross(normal,px); float dt=dot(px,r1); normal=normalize(max(abs(dt),1e-9)*normal-sign(dt)*(dFdx(gAlt)*r1+dFdy(gAlt)*r2)); }`)
  }
  const chao = new T.Mesh(g, mat); chao.receiveShadow = true; grupo.add(chao)
  const longe = new T.Mesh(new T.RingGeometry(MEIO * .99, 420, 4, 1, PI / 4).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: 0x0d3b4d })); longe.position.y = -2.1; longe.scale.setScalar(1.35); grupo.add(longe)

  const mar = new T.Mesh(new T.CircleGeometry(420, 96).rotateX(-PI / 2), new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: 'varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }', fragmentShader: `varying vec3 w; uniform float t,noite; uniform sampler2D fundo; ${RUIDO}
    void main(){ vec2 q=w.xz, uv=(q+${MEIO.toFixed(1)})/${(N * CELULA).toFixed(1)}, b=abs(uv-.5); uv=(uv*${(L - 1).toFixed(1)}+.5)/${L}.; float d=length(w-cameraPosition), fora=smoothstep(.47,.5,max(b.x,b.y)), h=mix(texture2D(fundo,clamp(uv,0.,1.)).r,-1.9,fora), r=length(q);
      float a1=cn(q*1.3+vec2(t*.5,t*.2)), a2=cn(q*2.9-vec2(t*.4,-t*.6)), a3=cn(q*.35+t*.12), p=exp(-d*.012); vec3 V=normalize(cameraPosition-w);
      vec3 n=normalize(vec3((cn(q*1.3+vec2(t*.5+.25,t*.2))-a1)*1.1+(cn(q*2.9-vec2(t*.4-.25,-t*.6))-a2)*.6,3.2/p,(cn(q*1.3+vec2(t*.5,t*.2+.25))-a1)*1.1+(cn(q*2.9-vec2(t*.4,-t*.6-.25))-a2)*.6));
      float fundura=clamp(-h/1.9,0.,1.), largo=smoothstep(${(MEIO * .62).toFixed(1)},${(MEIO * 1.9).toFixed(1)},r+a3*8.), beira=smoothstep(16.5,23.2,pow(pow(abs(q.x),4.)+pow(abs(q.y),4.),.25)+(a3-.5)*4.);
      vec3 raso=vec3(.16,.62,.60), meio=vec3(.035,.40,.47), alto=vec3(.018,.17,.33); vec3 c=mix(raso,meio,smoothstep(.1,.9,fundura)); c=mix(c,alto,largo); c=mix(c,mix(meio,alto,.45),beira*(1.-largo)*.8); c*=.88+.24*a3; c*=1.-.22*smoothstep(.52,.72,cf(q*.022+t*.006));
      float F=.03+.97*pow(1.-max(dot(V,n),0.),5.); vec3 ceu=mix(vec3(.42,.69,.86),vec3(.13,.40,.74),clamp(reflect(-V,n).y,0.,1.)); vec3 S=normalize(vec3(-.74,.62,-.36)); float br=pow(max(dot(reflect(-V,n),S),0.),420.);
      float alfa=mix(.30,.90,smoothstep(.0,.95,fundura)); alfa=max(alfa,max(largo,beira)); c=mix(c,ceu,F*.75); alfa=max(alfa,F*.8);
      // espuma: orla que respira e cristas soltas ao largo
      float orla=-h, on=sin(t*.9-orla*13.+a3*5.)*.5+.5, esp=smoothstep(.085,.015,orla+(a2-.5)*.09)+smoothstep(.80,.98,on)*smoothstep(.42,.12,orla)*step(.48,a1)*.6; esp*=1.-fora;
      float crista=smoothstep(.74,.80,cn(q*vec2(.55,1.5)+vec2(t*.25,0.)))*smoothstep(.5,.62,cn(q*2.6+t*.2))*largo*.4*p; esp=clamp(esp+crista,0.,1.);
      c=mix(c,vec3(.93,.97,.95),esp*.85); alfa=max(alfa,esp*.9); c+=vec3(1.7,1.4,.95)*br*(1.-noite)*.35*p; c=mix(c,c*vec3(.10,.16,.32)+br*vec3(.05,.07,.1),noite); if(h>.05)discard;
      vec3 borda=mix(vec3(.42,.69,.86),vec3(.05,.09,.20),noite); float lo=smoothstep(70.,400.,d); gl_FragColor=vec4(mix(c,borda,lo),max(alfa,lo)); }` })); mar.renderOrder = 2; mar.frustumCulled = false; grupo.add(mar)
  const relva = criarRelva(u, bioma); grupo.add(relva.o)
  let mexe = false, primeira = true
  function normais() {
    const n = gn.array, y = (i, j) => pos[(Math.min(L - 1, Math.max(0, j)) * L + Math.min(L - 1, Math.max(0, i))) * 3 + 1]
    for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) { const a = (y(i - 1, j) - y(i + 1, j)) / (2 * Q), b = (y(i, j - 1) - y(i, j + 1)) / (2 * Q), l = 1 / Math.hypot(a, 1, b), k = (j * L + i) * 3; n[k] = a * l; n[k + 1] = l; n[k + 2] = b * l; meia[j * L + i] = T.DataUtils.toHalfFloat(pos[k + 1]) }
    gp.needsUpdate = gn.needsUpdate = tf.needsUpdate = true
  }
  return {
    grupo, u, mar, mat,
    /** mudou: células que mudaram, ou null para tudo. */
    refazer(ilha, mudou = null) {
      const pavi = new Set(); for (const e of ilha.especiais) if (['passagem', 'patio', 'rua'].includes(e.id)) for (const c of e.celulas) if (ilha.terra[c]) pavi.add(c)
      const mar = (c) => c < 0 || !ilha.terra[c], casa = (c) => c >= 0 && !!ilha.alto[c] && !!ilha.terra[c], ped = (c) => pavi.has(c)
      for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) { const k = j * L + i, x = pos[k * 3], z = pos[k * 3 + 2], dt = distTerra(ilha.terra, x, z), dm = distancia(x, z, mar); alvo[k] = perfil(dt, dm, x, z); solo[k * 4] = dt > 0 ? 0 : dm; solo[k * 4 + 1] = dt; solo[k * 4 + 2] = dt > .3 ? LONGE : distancia(x, z, casa); solo[k * 4 + 3] = dt > .3 || !pavi.size ? LONGE : distancia(x, z, ped) }
      gs.needsUpdate = true; mexe = true; if (primeira) { for (let k = 0; k < L * L; k++) pos[k * 3 + 1] = alvo[k]; normais(); primeira = false }
      relva.refazer(ilha, pavi)
    },
    atualizar(t, dt, noite) {
      u.t.value = t; u.noite.value = noite; longe.material.color.setRGB(.013, .13, .22).multiplyScalar(1 - .85 * noite); if (!mexe) return
      let m = 0; const k = 1 - exp(-dt * 11); for (let i = 0; i < L * L; i++) { const d = alvo[i] - pos[i * 3 + 1]; if (d) { m = Math.max(m, abs(d)); pos[i * 3 + 1] += abs(d) < .002 ? d : d * k } } if (m < .002) mexe = false; normais()
    },
  }
}

/** Tufos de erva nas células livres. Os de perto dão vida quando se anda a pé. */
function criarRelva(u, bioma) {
  const V = [], I = [], F = 8; for (let k = 0; k < F; k++) { const a = k / F * 2 * PI + .5 * sin(k * 5), l = .026, h = .15 + .12 * abs(sin(k * 3.1)), d = .04 + .05 * abs(sin(k * 2.7)), x = cos(a) * d, z = sin(a) * d, n = V.length / 3; V.push(x - sin(a) * l, 0, z + cos(a) * l, x + sin(a) * l, 0, z - cos(a) * l, x * 1.8 - sin(a) * l * .7, h * .6, z * 1.8 + cos(a) * l * .7, x * 1.8 + sin(a) * l * .7, h * .6, z * 1.8 - cos(a) * l * .7, x * 3, h, z * 3); I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2, n + 2, n + 3, n + 4) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(V.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I)
  const m = new T.MeshStandardMaterial({ roughness: .95, side: T.DoubleSide }); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('void main() {', 'uniform float t; varying float al;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nal=clamp(position.y/.25,0.,1.); vec3 on=instanceMatrix[3].xyz; transformed.xz+=al*al*.06*vec2(sin(t*1.7+on.x*.8+on.z*.5),cos(t*1.3+on.z*.9));')
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float al;\nvoid main() {').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=.55+.75*al;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);') }
  const MAX = 9000, o = new T.InstancedMesh(g, m, MAX), M = new T.Matrix4(), q = new T.Quaternion(), E = new T.Euler(), A = new T.Vector3(), S = new T.Vector3(), cor = new T.Color(), a0 = new T.Color(.20, .36, .06), a1 = new T.Color(.46, .52, .13); o.receiveShadow = true; o.frustumCulled = false; o.count = 0; const az = (n) => { const v = sin(n * 127.1) * 43758.5453; return v - floor(v) }
  return { o, refazer(ilha, pavi) {
    let n = 0; const mar = (c) => c < 0 || !ilha.terra[c], casa = (c) => c >= 0 && !!ilha.alto[c]
    for (let c = 0; c < N * N && n < MAX; c++) { if (!ilha.terra[c] || ilha.alto[c] || pavi.has(c)) continue; const p = centro(c), b = bioma?.tufo(c); for (let i = 0; i < 46 && n < MAX; i++) { const s = c * 57 + i, x = p.x + (az(s) - .5) * CELULA, z = p.z + (az(s + .37) - .5) * CELULA; if (az(s + .7) > .35 + .6 * (sin(x * 1.1 + z * .6) * .5 + .5)) continue; if (b && az(s + .55) > b.quanto) continue; if (distancia(x, z, mar) < 1.0 + az(s + .2) * .4 || distancia(x, z, casa) < .5) continue; const e = .6 + az(s + .9) * .7; M.compose(A.set(x, altura(ilha, x, z) - .01, z), q.setFromEuler(E.set(0, az(s + .1) * 6.3, 0)), S.set(e, e * (.8 + .5 * az(s + .6)), e)); o.setMatrixAt(n, M); cor.copy(a0).lerp(a1, az(s + .8)); o.setColorAt(n++, b ? cor.lerp(b.cor, b.forca) : cor) } }
    o.count = n; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true
  } }
}
