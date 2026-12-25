// O Porto das Velas ao anoitecer: chão, areia, plantas, a aldeia da fase 1 e o mar.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {vestir} from '../fase1/materiais.js'
import {criarChao} from '../fase1/chao.js'
import {criarAldeia} from '../fase1/aldeia.js'
import {Tapete,conifera,erva,flor,folhosa,samambaia,sorte,usarPlano} from '../fase1/mata.js'
import {AREIA_SECA} from '../fase4/graos.js'
import {ar,AR} from '../fase4/luz4.js'
import * as P from './plano.js'
const {sin,cos,PI,max,min,abs,hypot}=Math
const V=(x,y,z)=>new T.Vector3(x,y,z),mistura=(a,b,t)=>a+(b-a)*t,passo=(a,b,x)=>P.suave((x-a)/(b-a))
export const ondas=(x,z)=>.6*sin(x*1.1+sin(z*.9)*1.3)*cos(z*1.3+sin(x*.7))+.4*sin(x*2.3+z*1.9)
const ESCALA=1.35 // a aldeia da fase 1, virada para o mar e um pouco maior
const areia=(x,z)=>max(passo(-9.5,-13.5,z+1.3*ondas(x*.18,z*.18)),passo(P.ILHOTA.raio+7,P.ILHOTA.raio+1,hypot(x-P.ILHOTA.x,z-P.ILHOTA.z))*.55)
const trilho=(x,z)=>max(passo(2.9,1.5,abs(x)+.4*ondas(x,z*.4))*passo(10,14,z),passo(14.8,11.8,hypot(x,z)+.8*ondas(x*.4,z*.4))*.9,passo(3.6,2.1,abs(x))*passo(-20,-15,z)*passo(-9,-12,z)*.7)
function normal(x,z,e=.35){const a=P.altura(x-e,z)-P.altura(x+e,z),b=P.altura(x,z-e)-P.altura(x,z+e),m=hypot(a,2*e,b);return {x:a/m,y:2*e/m,z:b/m}}
function chao(M){
  const c=criarChao(M,P,(x,z,h,plano)=>[trilho(x,z),passo(-.2,-1.2,h)*.8,passo(.8,.6,plano)*(1-areia(x,z)),passo(-.35,.45,ondas(x*.13+3,z*.13))*.8],{x0:-62.5,x1:62.5,z0:-96,z1:84,passo:.625})
  const p=c.geometry.attributes.position,a=new Float32Array(p.count);for(let i=0;i<p.count;i++)a[i]=areia(p.getX(i),p.getZ(i))
  c.geometry.setAttribute('areia',new T.BufferAttribute(a,1))
  const m=c.material,antes=m.onBeforeCompile;m.color.setRGB(1.1,1.03,.86);m.customProgramCacheKey=()=>'chaoF'
  m.onBeforeCompile=s=>{antes(s)
    s.vertexShader=s.vertexShader.replace('void main() {','attribute float areia; varying float vAreia;\nvoid main() {').replace('#include <begin_vertex>','#include <begin_vertex>\n vAreia=areia;')
    s.fragmentShader=s.fragmentShader.replace('void main() {',`varying float vAreia; float kA=0.; ${AREIA_SECA}\nvoid main() {`)
      .replace('diffuseColor.rgb*=c;',`kA=smoothstep(.32,.62,vAreia+(n-.5)*.5); float mol=smoothstep(${(P.MAR+.75).toFixed(2)},${(P.MAR+.12).toFixed(2)},vW.y+.12*ns(vW.xz*.5)); c=mix(c,corAreia(vW.xz)*mix(vec3(1.),vec3(.50,.47,.46),mol),kA); molhado=max(molhado*(1.-kA),mol*kA*.9); diffuseColor.rgb*=c;`)
      .replace('normal=normalize((viewMatrix*vec4(mix(w1,w2,mist.w),0.)).xyz);','{ vec3 w3=relevoAreia(vW.xz,wn); normal=normalize((viewMatrix*vec4(mix(mix(w1,w2,mist.w),w3,kA),0.)).xyz); }')
  }
  return c
}
/** Mar com o céu, a lua, as lanternas e o farol espelhados. `luzes`: até 12 {pos,cor,forca}. */
function mar(){
  const NL=12,W=128,H=128,x0=-64,z0=-128,lado=192,d=new Uint8Array(W*H)
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=x0+(i+.5)*lado/W,z=z0+(j+.5)*lado/H;d[j*W+i]=P.limitar((P.MAR-P.altura(x,z))/3.2,0,1)*255}
  const fundo=new T.DataTexture(d,W,H,T.RedFormat);fundo.magFilter=fundo.minFilter=T.LinearFilter;fundo.needsUpdate=true
  const xs=n=>{const l=[];for(let i=0;i<=n;i++){const u=i/n*2-1,a=abs(u);l.push(Math.sign(u)*(a*62+a**6*640))}return l},gx=xs(150),gz=xs(150),pos=[],idx=[],n=gx.length
  for(const z of gz)for(const x of gx)pos.push(x,0,z-60)
  for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,c=a+n;idx.push(a,c,a+1,a+1,c,c+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx)
  const u={t:{value:0},ar4:{value:ar},fundo:{value:fundo},lp:{value:Array.from({length:NL},()=>new T.Vector4(0,0,0,0))},lc:{value:Array.from({length:NL},()=>new T.Vector3())}}
  const m=new T.ShaderMaterial({uniforms:u,fog:false,
    vertexShader:`uniform float t;varying vec3 w;void main(){vec3 p=(modelMatrix*vec4(position,1.)).xyz;float k=smoothstep(140.,30.,length(p.xz+vec2(0.,40.)));p.y+=k*(.10*sin(p.x*.35+t*.8+p.z*.12)+.08*sin(p.z*.42-t*.7+p.x*.2)+.04*sin(p.x*1.1-p.z*.9+t*1.4));w=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec3 w;uniform float t;uniform vec4 ar4[4];uniform sampler2D fundo;uniform vec4 lp[${NL}];uniform vec3 lc[${NL}];${AR}
    float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n2(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h2(i),h2(i+vec2(1,0)),q.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),q.x),q.y);}
    float al(vec2 p){return .5*n2(p*.55+vec2(t*.22,t*.10))+.3*n2(p*1.3-vec2(t*.30,-t*.16))+.16*n2(p*3.1+vec2(t*.35,-t*.42));}
    void main(){
      vec3 V=cameraPosition-w;float D=length(V);V/=D;float e=.06+D*.004,h=al(w.xz),f=1.35/(1.+D*.028);
      vec3 N=normalize(vec3((h-al(w.xz+vec2(e,0.)))/e*f*.42,1.,(h-al(w.xz+vec2(0.,e)))/e*f*.42));
      vec3 R=reflect(-V,N);R.y=abs(R.y);float fr=.03+.97*pow(1.-max(dot(N,V),0.),5.);
      vec2 q=(w.xz-vec2(${x0}.,${z0}.))/${lado}.;float prof=q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.?texture2D(fundo,q).r:1.;
      float noite=ar4[0].w,dia=1.-smoothstep(.3,.75,noite);
      vec3 raso=mix(vec3(.012,.085,.11),vec3(.07,.30,.31),dia),fundoC=mix(vec3(.004,.018,.050),vec3(.018,.085,.14),dia);
      vec3 c=mix(raso,fundoC,smoothstep(.05,.8,prof));vec3 ceu=corAr(normalize(R+vec3(0.,.05,0.)));c=mix(c,ceu*1.05,clamp(fr*1.2,0.,.92));
      vec3 L=ar4[0].xyz,Hh=normalize(L+V);c+=mix(vec3(1.5,.62,.25),vec3(.62,.78,1.05),smoothstep(.45,.62,noite))*(pow(max(dot(N,Hh),0.),260.)*3.2+pow(max(dot(N,Hh),0.),38.)*.13);
      // cada luz deixa um risco que treme na água
      for(int i=0;i<${NL};i++){if(lp[i].w<=.001)continue;vec3 l=lp[i].xyz-w;float d=length(l);l/=d;float s=max(dot(N,normalize(l+V)),0.);c+=lc[i]*lp[i].w*(pow(s,240.)*2.4+pow(s,46.)*.17)/(1.+d*d*.0030);}
      // espuma que respira na areia
      float o=prof*3.2,b=o-.26-.18*sin(t*.55+w.x*.12)+(n2(w.xz*1.6+t*.12)-.5)*.34;float esp=smoothstep(.20,.0,abs(b))*step(.0,o)*smoothstep(.35,.62,n2(w.xz*3.7-t*.10)+.18)+smoothstep(.10,.0,o)*.45;
      c=mix(c,mix(vec3(.30,.38,.52),vec3(.92,.80,.72),dia),clamp(esp,0.,.72));
      float a=smoothstep(.0,.16,o);c=mix(c,corAr(-V),1.-exp(-pow(D*.0050,1.6)));
      gl_FragColor=vec4(c,mix(.55,1.,a));
    }`,transparent:true})
  const o=new T.Mesh(g,m);o.position.y=P.MAR;o.frustumCulled=false;o.renderOrder=1;return {malha:o,u,NL}
}
// A barraca de frutas ficava em cima do lugar da raposa: tira as peças que estão dentro do círculo.
function abrir(grupo,x,z,r){
  const v=V(0,0,0),w=new T.Matrix4(),q=new T.Matrix4(),dentro=()=>hypot(v.x-x,v.z-z)<r&&v.y<3.4
  grupo.traverse(o=>{
    if(!o.isMesh)return
    const p=o.geometry.attributes.position,ix=o.geometry.index
    if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,q);w.multiplyMatrices(o.matrixWorld,q);v.setFromMatrixPosition(w);if(dentro())o.setMatrixAt(i,q.makeScale(0,0,0))}o.instanceMatrix.needsUpdate=true;return}
    const n=ix?ix.count:p.count,fica=[];for(let i=0;i<n;i+=3){let c=0;for(let k=0;k<3;k++){v.fromBufferAttribute(p,ix?ix.getX(i+k):i+k).applyMatrix4(o.matrixWorld);c+=dentro()}if(c<3)for(let k=0;k<3;k++)fica.push(ix?ix.getX(i+k):i+k)}
    if(fica.length<n)o.geometry.setIndex(fica)
  })
}
export async function criarPorto(cena,M,renderer){
  usarPlano({altura:P.altura,normal,LIMITE:58,ALDEIA:{x:0,z:0,r:1,y:0},ruido:ondas,ondas})
  const gl=new GLTFLoader(),[pl,pd]=await Promise.all([gl.loadAsync('fase1/plantas.glb'),gl.loadAsync('fase1/pedras.glb')])
  const g=new T.Group(),R=sorte(1225);cena.add(g);g.add(chao(M))
  const mt=(x,y,z,s=1,ry=0,rx=0,rz=0)=>new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),typeof s==='number'?V(s,s,s):s)
  const inst=(geo,m,ms,sombra=true)=>{if(!ms.length)return;const x=new T.InstancedMesh(geo,m,ms.length);ms.forEach((q,i)=>x.setMatrixAt(i,q));x.castShadow=sombra;x.receiveShadow=true;x.computeBoundingSphere();g.add(x);return x}
  // Peças prontas da fase 1: pedras, cestos, barris.
  const pecas={};pd.scene.updateMatrixWorld(true);pd.scene.traverse(o=>{if(!o.isMesh)return;const n=o.parent&&!o.parent.isScene&&o.parent.name&&o.parent!==pd.scene?o.parent.name:o.name;(pecas[n]??=[]).push({g:o.geometry.clone().applyMatrix4(o.matrixWorld),m:o.material})})
  const prontas={};for(const n of ['lanterna','cesto','cestoAlto','barril','vaso','tronco','toco'])if(pecas[n]){const o=new T.Group();for(const {g:q,m} of pecas[n])o.add(new T.Mesh(q,m));prontas[n]=o}
  const aldeia=criarAldeia(T,M,prontas);const pos=new T.Group();pos.add(aldeia.grupo);aldeia.grupo.position.set(0,-2.2,-35);pos.scale.setScalar(ESCALA);pos.rotation.y=PI;g.add(pos)
  pos.updateMatrixWorld(true);abrir(aldeia.grupo,-10.4,-18.8,1.9)
  const luzes=aldeia.luzes.map(l=>({...l,p:V(l.x,l.y,l.z).applyMatrix4(aldeia.grupo.matrixWorld)}))
  const casas=[[-12.5,8,3.4],[-14.5,-4,3.8],[-7,-14,3],[9.5,-13.5,3.5],[15,-3,4.1],[12,10,3.1]].map(([x,z,r])=>({x:-x*ESCALA,z:-z*ESCALA,r:r*ESCALA}))
  const longe=(x,z,f)=>!casas.some(c=>hypot(c.x-x,c.z-z)<c.r+f)
  // Pinhal atrás da aldeia, a fechar os lados.
  const tinge=(m,r,gg,b)=>{const n=m.clone();n.color.setRGB(r,gg,b);n.alphaToCoverage=true;return vestir(n,{vento:.12,alto:9,luzPassa:1,cartao:true,raso:true})},verde=tinge(M.copa,.95,1.02,.72)
  const tipos=[conifera(R,17,.34,.16,80,3.7),conifera(R,13,.27,.10,70,3.2),conifera(R,8,.13,.04,48,2.2)],ms=tipos.map(()=>[]),mf=[[],[]],fol=[folhosa(R,6.6,1,22),folhosa(R,8,0,24)],postos=[]
  for(let i=0;i<9000&&postos.length<250;i++){
    const x=mistura(-60,60,R()),z=mistura(-10,82,R()),d=hypot(x,z*.9),y=P.altura(x,z);if(y<.1||d<27||abs(x)<4.6||!longe(x,z,2.5)||postos.some(p=>(p.x-x)**2+(p.z-z)**2<10))continue
    if(R()>.35+(d-27)*.05)continue;postos.push({x,z});const s=mistura(.8,1.2,R());if(d<36&&R()<.45)mf[R()*2|0].push(mt(x,y,z,s,R()*6.28));else ms[d<34?2:R()*3|0].push(mt(x,y-.1,z,V(s,s*mistura(.9,1.12,R()),s),R()*6.28,(R()-.5)*.06,(R()-.5)*.06))
  }
  tipos.forEach((t,i)=>{inst(t.tronco,M.tronco,ms[i]);inst(t.copa,verde,ms[i])});fol.forEach((t,i)=>{inst(t.tronco,M.tronco,mf[i]);inst(t.copa,verde,mf[i])})
  // Rochas na costa, à volta da ilhota e debaixo de cada guardião.
  const nomes=Object.keys(pecas).filter(n=>n.startsWith('rocha')),caixa=n=>{const q=pecas[n][0].g;q.boundingBox||q.computeBoundingBox();return q.boundingBox},mr=Object.fromEntries(nomes.map(n=>[n,[]]))
  const pedra=(x,z,s,y=P.altura(x,z),enterra=.35)=>{const n=nomes[R()*nomes.length|0],b=caixa(n),h=(b.max.y-b.min.y)*s;mr[n].push(mt(x,y-b.min.y*s-h*enterra,z,s,R()*6.28,(R()-.5)*.3,(R()-.5)*.3))}
  for(let i=0;i<150;i++){const l=R()<.5?-1:1,x=l*mistura(17,56,R()),z=mistura(-27,-12,R());if(longe(x,z,1))pedra(x,z,mistura(.5,2.3,R()**2))}
  for(let i=0;i<110;i++){const a=R()*2*PI,r=P.ILHOTA.raio+mistura(-.3,5,R()),x=P.ILHOTA.x+r*sin(a),z=P.ILHOTA.z+r*cos(a);if(abs(x)<3.8&&z>-72)continue;pedra(x,z,mistura(.6,2,R()))}
  for(const q of P.GUARDIOES)if(q.i!==5)for(let i=0;i<9;i++){const a=i/9*6.28+R();pedra(q.x+cos(a)*mistura(3,4.8,R()),q.z+sin(a)*mistura(2.6,4.2,R()),mistura(.9,1.9,R()),P.MAR-.25,.4)}
  for(let i=0;i<46;i++){const l=R()<.5?-1:1;pedra(l*mistura(24,58,R()),mistura(-95,-32,R()),mistura(1.4,4.5,R()),P.MAR-.5,.35)}
  const vistos=new Set();for(const n of nomes)for(const {g:q,m} of pecas[n])if(mr[n].length){if(!vistos.has(m)){vistos.add(m);m.roughness=.86;m.metalness=0;m.metalnessMap=null;m.color.set(0xa39c94);vestir(m,{musgo:{cima:.85,ruido:1.6,norte:.4,de:.5}})}inst(q,m,mr[n])}
  // Relva, trevo e flores fora da terra batida.
  const pt={},mv=new Map();pl.scene.updateMatrixWorld(true);pl.scene.traverse(o=>{if(o.isMesh){pt[o.name]=o.geometry.clone().applyMatrix4(o.matrixWorld);mv.set(o.name,o.material)}})
  const planta=(nome,o)=>{const m=mv.get(nome);m.side=T.DoubleSide;m.roughness=.7;m.metalness=0;m.alphaTest=m.alphaMode==='OPAQUE'?0:.4;m.transparent=false;m.depthWrite=true;m.color.set(o.cor??0xffffff);return vestir(m,{luzPassa:.8,foge:true,cartao:true,raso:true,pe:.4,varia:.6,...o})}
  const cache=new Map(),S=(x,z)=>{const k=Math.round(x*3)*4096+Math.round(z*3);let v=cache.get(k);if(v===undefined){v=z<-13||P.altura(x,z)<-.35||!longe(x,z,.2)?0:passo(.5,.12,trilho(x,z))*passo(.55,.1,areia(x,z));cache.set(k,v)}return v},mancha=(x,z,f,d,a,b)=>passo(a,b,ondas(x*f+d,z*f-d))
  const duna=(x,z)=>{const a=areia(x,z);return z>-24&&a>.12&&a<.98&&P.altura(x,z)>-.4&&abs(x)>4&&hypot(x-P.PRAIA.x,z-P.PRAIA.z)>6.5?passo(.12,.4,a)*passo(1,.8,a):0}
  const tap=new Tapete(cena),geos=(...n)=>n.map(k=>pt[k]).filter(Boolean),Rs=sorte(27)
  tap.tipo(geos('trevo1','trevo2','trevo3'),planta('trevo1',{alto:.06,some:[9,15]}),15,3,(x,z)=>S(x,z)*mancha(x,z,.3,2,-.45,.1),[2.6,4.6],1,{inclina:1})
  tap.tipo(geos('capim1','capim2'),planta('capim1',{alto:.25,some:[19,30],vento:.06}),30,.7,(x,z)=>max(S(x,z)*(.25+.75*mancha(x,z,.17,31,-.2,.25)),duna(x,z)),[1.2,2.3],3)
  const mE=vestir(new T.MeshStandardMaterial({vertexColors:true,roughness:.62,side:T.DoubleSide,color:new T.Color(1.05,1.08,.86)}),{luzPassa:.9,foge:true,alto:.30,some:[26,40],vento:.06,pe:.45,varia:.9,cartao:true,raso:true})
  tap.tipo([erva(Rs,20,.30,.0070),erva(Rs,16,.40,.0080),erva(Rs,22,.22,.0062)],mE,40,12,(x,z)=>max(S(x,z)*(.45+.55*mancha(x,z,.19,23,-.4,.1)),duna(x,z)*.5),[.9,1.8],15)
  const mF=vestir(new T.MeshStandardMaterial({vertexColors:true,roughness:.7,side:T.DoubleSide}),{luzPassa:.75,foge:true,alto:.5,some:[30,46],vento:.05,raso:true})
  tap.tipo([flor('margarida',Rs),flor('margarida',Rs)],mF,46,.42,(x,z)=>S(x,z)*mancha(x,z,.11,17,-.02,.28),[1,1.7],12)
  tap.tipo([flor('tremoco',Rs)],mF,46,.30,(x,z)=>S(x,z)*mancha(x,z,.09,127,.02,.3),[1,1.7],13)
  tap.tipo([samambaia(Rs,11,.62)],M.samambaia,40,.30,(x,z)=>S(x,z)*passo(16,26,hypot(x,z))*mancha(x,z,.11,5,-.2,.2),[.95,1.7],11,{sombra:true})
  const agua=mar();g.add(agua.malha)
  return {grupo:g,aldeia,luzes,casas,agua,tapete:tap,atualizar(t,dt,cam,acesas){
    aldeia.atualizar(t,dt);tap.atualizar(cam);agua.u.t.value=t
    for(let i=0;i<agua.NL;i++){const a=acesas[i],p=agua.u.lp.value[i];if(!a){p.w=0;continue}p.set(a.pos.x,a.pos.y,a.pos.z,a.forca);agua.u.lc.value[i].set(a.cor.r,a.cor.g,a.cor.b)}
  }}
}
