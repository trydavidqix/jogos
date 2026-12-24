// A água vista por dentro: a pele do mar por cima da cabeça e o espelho da sala, do canal e do tanque.
import { SALA, TANQUE, altura } from './plano.js'
import { mar } from './luz3.js'
const f = (n) => Number(n).toFixed(4)
const ONDAS = `vec2 hO(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5); } float vO(vec2 p){ vec2 i=floor(p),q=fract(p); q=q*q*q*(q*(q*6.-15.)+10.); return mix(mix(hO(i).x,hO(i+vec2(1,0)).x,q.x),mix(hO(i+vec2(0,1)).x,hO(i+vec2(1,1)).x,q.x),q.y); }
  float alt(vec2 p,float t){ return vO(p*.45+vec2(t*.28,t*.12))*.55+vO(mat2(.8,.6,-.6,.8)*p*1.05-vec2(t*.35,-t*.2))*.27+vO(mat2(.6,-.8,.8,.6)*p*2.4+vec2(-t*.3,t*.55))*.12+vO(p*5.3+t*.7)*.045; }
  vec3 nO(vec2 p,float t,float k){ float e=.07,a=alt(p,t); return normalize(vec3((a-alt(p+vec2(e,0.),t))/e*k,1.,(a-alt(p+vec2(0.,e),t))/e*k)); }`

export function criarAgua(T, { sol, corSol }) {
  const grupo = new T.Group(), S = `vec3(${f(sol.x)},${f(sol.y)},${f(sol.z)})`, C = `vec3(${f(corSol.r)},${f(corSol.g)},${f(corSol.b)})`
  const U = () => T.UniformsUtils.merge([T.UniformsLib.fog, {}]), liga = (m) => { m.uniforms.mar = { value: mar }; return m }

  // ---- pele do mar, em y = 0
  const mm = liga(new T.ShaderMaterial({ uniforms: U(), fog: true, side: T.DoubleSide,
    vertexShader: '#include <fog_pars_vertex>\n varying vec3 vW; void main(){ vW=(modelMatrix*vec4(position,1.)).xyz; vec4 mvPosition=viewMatrix*vec4(vW,1.); gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: `#include <fog_pars_fragment>\n varying vec3 vW; ${ONDAS}
      void main(){ vec3 r=normalize(vW-cameraPosition); float d=distance(vW,cameraPosition); vec3 n=nO(vW.xz,mar.x,.85*exp(-d*.018)+.12);
        // janela de Snell: a pino vê-se o céu, de lado a água espelha o fundo
        float c=dot(r,n), s2=1.777*(1.-c*c), jan=smoothstep(1.02,.80,s2); vec3 fora=refract(r,-n,1.333); vec3 ceu=mix(vec3(.45,.78,.86),vec3(.16,.48,.74),smoothstep(.2,1.,fora.y)); float s=max(dot(normalize(fora+1e-5),${S}),0.); ceu+=${C}*(pow(s,24.)*1.6+pow(s,420.)*26.);
        vec3 e=reflect(r,-n), fundo=corAr(e)*.85; vec3 cor=mix(fundo,ceu*(.55+.45*mar.y),jan); cor+=vec3(.55,.9,.85)*smoothstep(.86,1.,s2)*smoothstep(1.16,1.,s2)*.35*mar.y;
        cor*=exp(-d*mar.w*vec3(.030,.008,.006)); gl_FragColor=vec4(mix(cor,corAr(r),quantoAr(vAr)),1.); }` }))
  const pele = new T.Mesh(new T.PlaneGeometry(240, 260).rotateX(Math.PI / 2), mm); pele.position.set(0, 0, -10); pele.name = 'mar'; grupo.add(pele)

  // ---- espelho da sala: canal da rampa e tanque, com a fundura guardada em cada ponto
  const pos = [], fu = [], idx = [], passo = .22, por = (x0, x1, z0, z1, dentro) => { const nx = Math.ceil((x1 - x0) / passo), nz = Math.ceil((z1 - z0) / passo), b = pos.length / 3; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz; pos.push(x, SALA.agua, z); fu.push(Math.max(-.05, SALA.agua - altura(x, z))) } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + (x1 - x0) * (i + .5) / nx, z = z0 + (z1 - z0) * (j + .5) / nz; if (!dentro(x, z)) continue; const a = b + j * (nx + 1) + i, c = a + nx + 1; idx.push(a, c, a + 1, a + 1, c, c + 1) } }
  por(-5.6, 5.6, -61.4, SALA.z0 + .1, (x, z) => SALA.agua - altura(x, z) > -.35); por(TANQUE.x - 5.4, TANQUE.x + 5.4, TANQUE.z - 5.4, TANQUE.z + 5.4, (x, z) => Math.hypot(x - TANQUE.x, z - TANQUE.z) < TANQUE.r + .35)
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('fu', new T.Float32BufferAttribute(fu, 1)); g.setIndex(idx)
  const me = liga(new T.ShaderMaterial({ uniforms: { ...U(), eu: { value: new T.Vector4(0, -99, 0, 0) } }, fog: true, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: '#include <fog_pars_vertex>\n attribute float fu; varying float vF; varying vec3 vW; void main(){ vF=fu; vW=position; vec4 mvPosition=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: `#include <fog_pars_fragment>\n varying float vF; varying vec3 vW; uniform vec4 eu; ${ONDAS}
      void main(){ vec3 r=normalize(vW-cameraPosition); float d=distance(vW,cameraPosition), t=mar.x; vec3 n=nO(vW.xz*1.7,t*.6,.30);
        float q=distance(vW.xz,eu.xz), anel=sin(q*7.-t*8.)*exp(-q*.8)*eu.w; n=normalize(n+vec3(vW.x-eu.x,0.,vW.z-eu.z)/max(q,.1)*anel*.22);
        if(cameraPosition.y<vW.y){ float c=dot(r,n),s2=1.777*(1.-c*c),jan=smoothstep(1.04,.72,s2); vec3 cor=mix(corAr(reflect(r,-n))*1.1,vec3(.95,.68,.34)*(.55+.7*smoothstep(.6,1.,n.y)),jan); gl_FragColor=vec4(mix(cor,corAr(r),quantoAr(vAr)),mix(.93,.75,jan)); return; }
        float fr=.03+.97*pow(1.-max(dot(-r,n),0.),5.); vec3 e=reflect(r,n); vec3 sala=mix(vec3(.16,.12,.08),vec3(.30,.27,.22),smoothstep(-.1,.7,e.y))+vec3(3.2,2.4,1.3)*pow(max(e.y,0.),60.);
        float a=1.-exp(-max(vF,0.)*.42); vec3 agua=mix(vec3(.05,.34,.33),vec3(.006,.115,.150),a); float rede=vO(vW.xz*2.6+n.xz*4.+t*.3); agua+=vec3(.10,.26,.20)*pow(rede,3.)*(1.-a)*1.4;
        float borda=smoothstep(.22,.0,vF+.07*sin(vW.x*6.+t*1.6)*sin(vW.z*5.-t)); vec3 cor=mix(agua,sala,fr); cor+=vec3(.75,.85,.80)*borda*(.25+.6*vO(vW.xz*9.+t*.5));
        gl_FragColor=vec4(cor,clamp(a*.70+fr*.8+borda*.5+.12,0.,.97)*smoothstep(-.05,.03,vF)); }` }))
  me.uniforms.mar = { value: mar }; const espelho = new T.Mesh(g, me); espelho.renderOrder = 4; espelho.name = 'espelho'; grupo.add(espelho);
  return { grupo, atualizar(t, camera, mov) { pele.visible = camera.position.z > SALA.z0 + .3; espelho.visible = camera.position.z < -34; if (mov) { const p = mov.pos, junto = Math.abs(p.y - (SALA.agua - .45)) < .7 && p.z < SALA.z0; me.uniforms.eu.value.set(p.x, p.y, p.z, junto ? Math.min(1, .25 + mov.velocidade * .4) : 0) } } }
}
