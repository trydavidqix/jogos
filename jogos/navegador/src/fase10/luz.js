import * as T from 'three'
import {criarLuz as base,SOL} from '../fase1/luz.js'
import {sorte} from '../fase1/mata.js'
import {limitar} from './plano.js'

// O acabamento da fase 1 projeta os raios a partir deste mesmo vetor.
// Cada fase vive no seu próprio documento.
SOL.set(-.37,.19,-1).normalize()
function textura(r){
  const n=256,d=new Uint8Array(n*n)
  for(let i=0;i<d.length;i++)d[i]=r()*255
  const tex=new T.DataTexture(d,n,n,T.RedFormat)
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;tex.needsUpdate=true
  return tex
}
const ruido=`
  uniform sampler2D ruido;
  float n(vec2 p){return texture2D(ruido,p/256.).r;}
  float f(vec2 p){return .47*n(p)+.28*n(2.07*p)+.14*n(4.23*p)+.08*n(8.51*p)+.03*n(17.1*p);}
`
// Bancos em três altitudes. Cada camada tem paralaxe, base na sombra,
// borda de luz e uma amostra deslocada em direção ao sol.
function bancos(cena,tex,r){
  const g=new T.PlaneGeometry(1,1)
  const mat=new T.ShaderMaterial({
    uniforms:{ruido:{value:tex},tempo:{value:0}},transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;varying float seed,longe;
    void main(){
      p=uv*2.-1.;vec3 centro=instanceMatrix[3].xyz;
      seed=centro.x;centro.z+=floor((cameraPosition.z-centro.z+62.)/420.)*420.;
      vec4 v=viewMatrix*vec4(centro,1.);
      longe=-v.z;
      v.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
      gl_Position=projectionMatrix*v;
    }`,
    fragmentShader:ruido+`
    varying vec2 p;varying float seed,longe;uniform float tempo;
    void main(){
      vec2 q=vec2(p.x*6.,p.y*2.7)+vec2(seed+tempo*.052,seed*.15);
      float a=f(q),b=f(q+vec2(-.18,.24));
      float u=1.-dot(p,p)+.96*(a-.6);
      float alfa=smoothstep(.02,.42,u)*(1.-smoothstep(.76,1.,abs(p.x)))*(1.-smoothstep(.8,1.,abs(p.y)));
      float v=clamp(.48+.44*p.y-.14*p.x+1.6*(a-b)+.34*(a-.5),0.,1.);
      vec3 cor=mix(vec3(.32,.23,.35),vec3(1.38,.8,.37),v);
      cor+=vec3(.69,.46,.24)*smoothstep(.48,.99,v);
      cor+=vec3(.5,.31,.16)*(1.-smoothstep(0.,.39,u))*smoothstep(-.2,.6,p.y);
      gl_FragColor=vec4(mix(cor,vec3(1.3,.73,.45),smoothstep(75.,360.,longe)),alfa*.94*smoothstep(0.,24.,longe)*(1.-smoothstep(300.,366.,longe)));
    }`
  })
  const nuvens=new T.InstancedMesh(g,mat,256)
  nuvens.frustumCulled=false;nuvens.renderOrder=-2
  const m=new T.Matrix4()
  for(let i=0;i<256;i++){
    const lado=i%2?1:-1,k=r()
    const x=(i%3?16+175*r():r()*70)*lado
    m.makeScale(46+69*k,21+28*k,1).setPosition(x,-38+14*r()+(Math.abs(x)>60?16*r():0),-r()*420)
    nuvens.setMatrixAt(i,m)
  }
  cena.add(nuvens)
  return mat.uniforms.tempo
}
export function criarLuz(cena,r){
  const {sol,hemi,ceu}=base(cena,r),R=sorte(745),tex=textura(R)
  const tempo=bancos(cena,tex,R)
  ceu.material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{ruido:{value:tex},tempo,sol:{value:SOL}},
    vertexShader:ceu.material.vertexShader,
    fragmentShader:ruido+`varying vec3 d0;uniform vec3 sol;uniform float tempo;
      void main(){
        vec3 d=normalize(d0);float h=d.y,l=distance(d,sol);
        vec2 p=d.xz/(abs(h)+.09)*3.+vec2(tempo*.018,0.);
        float a=f(p),b=f(p+vec2(-.29,.34));
        vec3 c=mix(vec3(1.42,.66,.29),vec3(.11,.35,.64),smoothstep(.01,.48,h));
        c=mix(c,vec3(1.36,.74,.46),smoothstep(.56,.73,a)*smoothstep(.035,.22,h));
        c=mix(c,mix(vec3(.49,.29,.38),vec3(1.47,.85,.39),clamp(a+1.57*(a-b),0.,1.)),1.-smoothstep(-.22,.01,h));
        c+=vec3(1.,.61,.19)*(.56*exp(-l*3.)+1.38*exp(-l*15.)+3.1*(1.-smoothstep(.03,.033,l)));
        gl_FragColor=vec4(c,1.);
      }`})
  cena.environmentIntensity=.58
  sol.color.setRGB(1,.69,.38);sol.intensity=5.1
  hemi.color.set(0xcceaff);hemi.groundColor.set(0xe4a39a);hemi.intensity=1.38
  sol.shadow.mapSize.set(2048,2048)
  sol.shadow.intensity=.84
  const q=new T.Vector3()
  T.ShaderChunk.fog_pars_fragment=`#ifdef USE_FOG
  varying vec3 vAr;uniform vec3 fogColor;uniform float fogDensity;
  float quantoAr(vec3 d){return min(.96,1.-exp(-max(0.,length(d)-6.)*fogDensity*(1.+smoothstep(0.,28.,-cameraPosition.y-d.y))));}
  vec3 corAr(vec3 d){return mix(vec3(.51,.43,.58),vec3(1.32,.68,.32),.34+.65*pow(max(0.,dot(d,normalize(vec3(-.37,.19,-1.)))),5.));}
  #endif`
  return {atualizar(t,p,cam,j){
    tempo.value=t
    const rapido=['voo','vara'].includes(j.modo)
    cena.fog.density=rapido?.0048:.009
    const l=rapido?53:23,passo=l/1024
    if(sol.shadow.camera.right!==l){
      Object.assign(sol.shadow.camera,{left:-l,right:l,top:l,bottom:-l})
      sol.shadow.camera.updateProjectionMatrix()
    }
    q.copy(p);q.z-=rapido?26:8
    for(const k of ['x','y','z'])q[k]=Math.round(q[k]/passo)*passo
    sol.target.position.copy(q);sol.position.copy(q).addScaledVector(SOL,89)
  }}
}
