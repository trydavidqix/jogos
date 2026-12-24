import * as T from 'three'
import {criarLuz as base,SOL} from '../fase1/luz.js'
import {CACA} from './plano.js'
// O acabamento da fase 1 projeta os raios a partir deste mesmo vetor.
SOL.set(-.62,.27,-.60).normalize()
export const RUIDO=`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float rn(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h21(i),h21(i+vec2(1,0)),q.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),q.x),q.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*rn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}`
const v3=v=>'vec3('+[v.x,v.y,v.z].map(n=>n.toFixed(5)).join()+')'
// A cor do ar vem da neblina da cena, que muda com a hora: um só valor para tudo.
const AR=`vec3 corAr(vec3 d){
  float s=max(dot(normalize(vec3(d.x,d.y*.6,d.z)),${v3(SOL)}),0.);
  return fogColor*(.82+.3*s)+vec3(1.15,.55,.19)*(pow(s,5.)*.5+pow(s,36.)*.6)*(.25+fogColor.r);
}`
// ar, zênite, sol, céu de cima, quanto de tempestade, neblina
const HORAS={
  dia:{ar:[.90,.56,.31],zen:[.07,.30,.62],sol:5.6,hemi:1.25,temp:.12,nev:.0036},
  tempestade:{ar:[.47,.27,.155],zen:[.045,.058,.085],sol:4.9,hemi:.85,temp:1,nev:.0030},
  poente:{ar:[.98,.42,.20],zen:[.15,.17,.42],sol:5.4,hemi:1.0,temp:.2,nev:.0062},
  lusco:{ar:[.62,.32,.36],zen:[.055,.075,.25],sol:4.2,hemi:1.05,temp:.1,nev:.0070}
}
export const hora=modo=>modo==='oasis'?HORAS.dia:modo==='caca'?HORAS.tempestade:['relogio','ponte','espelho'].includes(modo)?HORAS.poente:HORAS.lusco
export function criarLuz(cena,r){
  const {sol,hemi,ceu}=base(cena,r)
  const u={t:{value:0},fogColor:{value:new T.Color()},zen:{value:new T.Color()},temp:{value:0},olho:{value:new T.Vector2()}}
  ceu.material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:u,
    vertexShader:'varying vec3 d0;void main(){d0=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
    fragmentShader:`varying vec3 d0;uniform float t,temp;uniform vec3 fogColor,zen;uniform vec2 olho;${RUIDO}${AR}
    void main(){
      vec3 d=normalize(d0);float h=max(d.y,0.),s=max(dot(d,${v3(SOL)}),0.);
      vec3 c=mix(corAr(d)*1.1,zen,smoothstep(0.,mix(.46,.34,temp),h));
      // Tecto de nuvens: a tempestade gira devagar em volta do olho do tornado.
      vec2 q=d.xz/(d.y+.10);vec2 w=q-olho;float l=length(w),g=temp*(1.7/(l+.6)+t*.05/(l*.4+.5));
      w=mat2(cos(g),sin(g),-sin(g),cos(g))*w;vec2 p=w*mix(1.1,.72,temp)+t*.006;
      float a=fbm(p),b=fbm(p*2.7+3.),e=a*.72+b*.28;
      float quanto=mix(smoothstep(.52,.80,e),smoothstep(.18,.52,e),temp)*smoothstep(.015,.17,h);
      float luz=clamp((fbm(p+${v3(SOL)}.xz*.24)-a)*-2.4+.42,0.,1.);
      vec3 clara=mix(vec3(1.25,.86,.58),fogColor*1.25,temp),escura=mix(fogColor*vec3(.52,.46,.62),vec3(.055,.062,.078),temp);
      c=mix(c,mix(escura,clara,luz*mix(1.,.55+.6*(1.-smoothstep(.0,.35,h)),temp)),quanto*.93);
      c+=vec3(1.3,.72,.33)*(pow(s,70.)*1.1+smoothstep(.9988,.9994,s)*16.*(1.-quanto*.8));
      // Primeiras estrelas ao anoitecer.
      vec2 k=floor(d.xz/(d.y+.3)*90.);float st=step(.9965,h21(k))*smoothstep(.2,.6,h)*(1.-quanto)*smoothstep(.3,.16,zen.r+zen.g+.02);
      c+=st*(1.-temp)*vec3(.9,.85,.7);
      if(d.y<0.)c=corAr(d);
      gl_FragColor=vec4(c,1.);
    }`})
  T.ShaderChunk.fog_pars_fragment=`#ifdef USE_FOG
  varying vec3 vAr;uniform vec3 fogColor;uniform float fogDensity;${AR}
  float quantoAr(vec3 r){float y0=cameraPosition.y,y1=y0+r.y;
    float baixo=exp(-max(0.,min(y0,y1)+3.)*.03);
    return min(.97,1.-exp(-pow(max(length(r)-7.,0.)*fogDensity,1.12)*(.45+.75*baixo)));}
  #endif`
  sol.shadow.mapSize.set(4096,4096);sol.shadow.intensity=.93;sol.shadow.bias=-.0005;sol.shadow.normalBias=.05
  sol.color.setRGB(1,.72,.43)
  const at={ar:new T.Color(...HORAS.dia.ar),zen:new T.Color(...HORAS.dia.zen),sol:5.6,hemi:1.25,temp:.12,nev:.0042},c=new T.Color()
  const vz=SOL.clone(),vx=new T.Vector3(0,1,0).cross(vz).normalize(),vy=vz.clone().cross(vx),p=new T.Vector3(),g=new T.Vector3()
  let alcance=0
  return {atualizar(t,alvo,cam,j,dt=1){
    const h=hora(j.modo),k=j.modo===undefined?1:Math.min(1,dt*1.1)
    at.ar.lerp(c.setRGB(...h.ar),k);at.zen.lerp(c.setRGB(...h.zen),k)
    for(const n of ['sol','hemi','temp','nev'])at[n]+=(h[n]-at[n])*k
    cena.fog.color.copy(at.ar);cena.fog.density=at.nev
    u.t.value=t;u.fogColor.value.copy(at.ar);u.zen.value.copy(at.zen);u.temp.value=at.temp
    const tor=j.caca?.tornado??CACA,H=165
    u.olho.value.set((tor.x-cam.position.x)/H,(tor.z-cam.position.z)/H).clampLength(0,3)
    sol.intensity=at.sol;hemi.intensity=at.hemi;hemi.color.copy(at.zen).lerp(c.setRGB(.8,.85,1),.55);hemi.groundColor.copy(at.ar).multiplyScalar(.62)
    cena.environmentIntensity=.42+.2*(1-at.temp)
    const L=j.modo==='caca'?54:30
    if(alcance!==L){alcance=L;Object.assign(sol.shadow.camera,{left:-L,right:L,top:L,bottom:-L,near:5,far:230});sol.shadow.camera.updateProjectionMatrix()}
    cam.getWorldDirection(g);p.copy(alvo).addScaledVector(g.setY(0).normalize(),L*.55)
    const q=2*L/4096,a=Math.round(p.dot(vx)/q)*q,b=Math.round(p.dot(vy)/q)*q
    sol.target.position.set(0,0,0).addScaledVector(vx,a).addScaledVector(vy,b).addScaledVector(vz,p.dot(vz))
    sol.position.copy(sol.target.position).addScaledVector(SOL,110)
  }}
}
