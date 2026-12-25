// O mundo dos quadros: um só caminho junto ao mar, que cada estilo volta a pintar.
import * as T from 'three'
import {sorte} from '../fase1/mata.js'
import {altura,centro,suave,QUADROS,CAVALETE,GIZES} from './plano.js'
import {RUIDO} from './ruido.js'
const {sin,cos,PI}=Math
export function alturaVista(x,z){
  const d=x-centro(z),h=altura(x,z)
  if(d>0)return h*(1-suave((d-8)/6))-5*suave((d-13)/15)
  return h+7.5*suave((-d-17)/34)+2.4*suave((-d-12)/30)*sin(z*.045+x*.03)
}
const uT={value:0}
function chao(g){
  const xs=[],zs=[];for(let x=-120;x<46;x+=x<-30?3.4:x<26?.62:2)xs.push(x);for(let z=44;z>-300;z-=z<-175?3:.8)zs.push(z)
  const nx=xs.length,pos=[],nor=[],idx=[]
  for(const z of zs)for(const x of xs){const e=.4,dx=alturaVista(x+e,z)-alturaVista(x-e,z),dz=alturaVista(x,z+e)-alturaVista(x,z-e),m=Math.hypot(dx,.8,dz);pos.push(x,alturaVista(x,z),z);nor.push(-dx/m,.8/m,-dz/m)}
  for(let j=0;j<zs.length-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i,c=a+nx;idx.push(a,a+1,c,a+1,c+1,c)}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(nor,3));geo.setIndex(idx)
  // Distância ao meio do caminho, para pintar a terra batida.
  geo.setAttribute('meio',new T.Float32BufferAttribute(zs.flatMap(z=>xs.map(x=>x-centro(z))),1))
  const mat=new T.MeshStandardMaterial({roughness:.95})
  mat.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('void main() {','attribute float meio;varying float vM;varying vec3 vW;void main() {').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;vM=meio;')
    s.fragmentShader=s.fragmentShader.replace('void main() {','varying float vM;varying vec3 vW;'+RUIDO+'void main() {').replace('#include <map_fragment>',`
      float n=fbm(vW.xz*.16),m=rn(vW.xz*1.3),d=abs(vM)+(n-.5)*1.5+(m-.5)*.35;
      vec3 c=mix(vec3(.125,.235,.050),vec3(.34,.42,.095),n*1.25-.1);c=mix(c,vec3(.52,.47,.17),smoothstep(.55,.8,rn(vW.xz*.07+5.))*.6);c*=.72+.5*m;
      float trilha=smoothstep(2.05,1.35,d);vec3 terra=mix(vec3(.56,.38,.23),vec3(.80,.61,.41),n+.25*m);
      vec2 q=vW.xz*vec2(1.15,1.0)+vec2(rn(vW.xz*.8),rn(vW.xz*.8+7.))*.5,i=floor(q);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y);float r=length(o+h2(i+o)*.8+.1-fract(q));if(r<a){b=a;a=r;}else b=min(b,r);}
      terra*=mix(.62,1.12,smoothstep(.02,.16,b-a));c=mix(c,terra,trilha);
      c=mix(c,vec3(.80,.66,.44)*(.85+.3*m),smoothstep(-.35,-1.1,vW.y+n*.5));diffuseColor.rgb=c;`)
  }
  const m=new T.Mesh(geo,mat);m.receiveShadow=true;g.add(m)
}
function mar(g){
  const mat=new T.MeshStandardMaterial({color:0x2a86a8,roughness:.22,metalness:.05})
  mat.onBeforeCompile=s=>{
    s.uniforms.uT=uT
    s.vertexShader=s.vertexShader.replace('void main() {','varying vec3 vW;void main() {').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader=s.fragmentShader.replace('void main() {','varying vec3 vW;uniform float uT;'+RUIDO+`float on(vec2 p){return rn(p*vec2(.35,.9)+uT*vec2(.10,.35))*.6+rn(p*vec2(1.1,2.3)-uT*vec2(.2,.5))*.4;}
     void main() {`).replace('#include <map_fragment>',`
      float o=on(vW.xz),d=vW.x;vec3 c=mix(vec3(.030,.20,.34),vec3(.11,.50,.56),smoothstep(70.,14.,d)*.85+.15*o);
      c=mix(c,vec3(.93,.97,.95),smoothstep(.70,.76,o)*.55);c=mix(c,vec3(.95),smoothstep(.62,.70,o+.30*sin(d*1.2+uT*.8)*smoothstep(27.,19.,d))*smoothstep(27.,20.,d));diffuseColor.rgb=c;`)
    .replace('#include <normal_fragment_maps>','{vec2 e=vec2(.18,0.);float h=on(vW.xz);vec3 k=normalize(vec3(h-on(vW.xz+e.xy),.42,h-on(vW.xz+e.yx)));normal=normalize((viewMatrix*vec4(k,0.)).xyz);}')
  }
  const m=new T.Mesh(new T.PlaneGeometry(900,1100).rotateX(-PI/2),mat);m.position.set(440,-1.55,-150);m.receiveShadow=true;g.add(m)
}
function serra(g,R){
  // Outra margem: a mesma montanha reconhecível em todos os quadros.
  const faz=(x0,z0,raio,alto,cor,sem)=>{
    const geo=new T.PlaneGeometry(raio*2,raio*2,64,64).rotateX(-PI/2),p=geo.attributes.position,c=[]
    for(let i=0;i<p.count;i++){
      const x=p.getX(i)/raio,z=p.getZ(i)/raio,r=Math.hypot(x,z),a=Math.atan2(z,x),q=1+.18*sin(a*7+sem)+.12*sin(a*13+sem*2)
      const h=Math.max(0,1-r*q);p.setY(i,alto*(Math.pow(h,1.55)*1.05+.05*h*sin(x*19+sem)*cos(z*17))-3)
      const k=h*alto;c.push(...(k>alto*.62?[.72,.72,.78]:cor).map(v=>v*(.86+.24*sin(a*17+r*21)*.5+.07)))
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(c,3));geo.computeVertexNormals()
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:1}));m.position.set(x0,0,z0);g.add(m)
  }
  faz(185,-330,150,96,[.30,.40,.42],1);faz(300,-250,150,62,[.32,.44,.42],4);faz(70,-430,110,44,[.28,.42,.33],2);faz(-120,-380,130,58,[.24,.38,.22],7);faz(330,-60,140,38,[.36,.46,.42],3)
}
function erva(g,R){
  const v=[],k=[];for(let i=0;i<8;i++){const a=i*2.4,r=.04+.10*R(),h=.30+.34*R(),x=cos(a)*r,z=sin(a)*r,w=.028,i2=.22*h*2,px=-sin(a)*w,pz=cos(a)*w
    v.push(x-px,0,z-pz,x+px,0,z+pz,x*1.8+cos(a)*i2*.35+px*.5,h*.6,z*1.8+sin(a)*i2*.35+pz*.5, x-px,0,z-pz,x*1.8+cos(a)*i2*.35+px*.5,h*.6,z*1.8+sin(a)*i2*.35+pz*.5,x+cos(a)*i2,h,z+sin(a)*i2)}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('normal',new T.Float32BufferAttribute(v.map((_,i)=>i%3===1?1:0),3))
  const mat=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.9})
  mat.onBeforeCompile=s=>{s.uniforms.uT=uT
    s.vertexShader=s.vertexShader.replace('void main() {','uniform float uT;varying float vH;void main() {').replace('#include <begin_vertex>','#include <begin_vertex>\nvH=position.y;{vec3 o=instanceMatrix[3].xyz;float k=position.y*position.y;transformed.xz+=k*vec2(.32*sin(uT*1.5+o.x*.4+o.z*.3),.2*cos(uT*1.2+o.z*.5));}')
    s.fragmentShader=s.fragmentShader.replace('void main() {','varying float vH;void main() {').replace('#include <map_fragment>','diffuseColor.rgb*=mix(.42,1.25,clamp(vH*1.9,0.,1.));').replace('#include <normal_fragment_maps>','normal=normalize(vNormal);')}
  const N=15000,m=new T.InstancedMesh(geo,mat,N),o=new T.Object3D(),c=new T.Color();let n=0
  for(let i=0;n<N&&i<N*4;i++){
    const z=34-R()*230,d=(R()<.5?-1:1)*(1.7+Math.pow(R(),1.5)*(24)),x=centro(z)+d;if(d>13.5||QUADROS.some(q=>Math.abs(z-q.z)<.7&&Math.abs(x-q.x)<3.4))continue
    const s=.75+R()*.75;o.position.set(x,alturaVista(x,z)-.02,z);o.rotation.set(0,R()*6.28,0);o.scale.set(s,s*(.75+R()*.6),s);o.updateMatrix();m.setMatrixAt(n,o.matrix)
    c.setHSL(.20+R()*.09-(R()<.18?.07:0),.55+R()*.2,.25+R()*.14);m.setColorAt(n++,c)
  }
  m.count=n;m.receiveShadow=true;m.frustumCulled=false;g.add(m)
}
// Junta uma peça animada numa só família de instâncias por malha.
export function espalhar(g,peca,lista,sombra=true){
  peca.grupo.updateMatrixWorld(true);const o=new T.Object3D(),q=new T.Matrix4()
  peca.grupo.traverse(p=>{if(!p.isMesh)return
    const m=new T.InstancedMesh(p.geometry,p.material,lista.length);m.castShadow=sombra;m.receiveShadow=true;m.frustumCulled=false
    lista.forEach(([x,y,z,s=1,a=0],i)=>{o.position.set(x,y,z);o.rotation.set(0,a,0);o.scale.setScalar(s);o.updateMatrix();m.setMatrixAt(i,q.multiplyMatrices(o.matrix,p.matrixWorld))})
    g.add(m)})
}
export function criarPaisagem(cena,f){
  const R=sorte(1212),g=new T.Group();cena.add(g);chao(g);mar(g);serra(g,R);erva(g,R)
  const em=(d,z,y=0)=>{const x=centro(z)+d;return [x,alturaVista(x,z)+y,z]}
  const livre=(x,z,r)=>QUADROS.every(q=>Math.abs(z-q.z)>r||Math.abs(x-q.x)>4.2)&&GIZES.every(q=>Math.hypot(x-q.x,z-q.z)>1.6)&&Math.hypot(x-CAVALETE.x,z-CAVALETE.z)>1.8
  const barcos=[]
  if(f){
    // Em cada mundo repetem-se casa, ciprestes, mar e serra: é o mesmo lugar, pintado de novo.
    for(const [i,z] of [6,-34,-72,-108,-150].entries()){
      const c=f.casa(),d=-15.5-(i%2)*2.5;c.grupo.position.set(...em(d,z-6,-.3));c.grupo.rotation.y=1.0+.25*(i%2);g.add(c.grupo)
    }
    for(let v=0;v<3;v++){
      const cip=[],oli=[],arb=[],flo=[]
      for(let i=0;i<11;i++){const z=22-i*19-v*6-R()*5,d=-9-R()*12;cip.push([...em(d,z,-.1),.8+R()*.5,R()*6])}
      for(let i=0;i<10;i++){const z=18-i*20-v*7-R()*4,d=R()<.68?-8-R()*13:8.6+R()*2;oli.push([...em(d,z,-.1),.8+R()*.45,R()*6])}
      for(let i=0;i<34;i++){const z=26-R()*205,l=R()<.62?-1:1,d=l*(l<0?6.9+R()*13:7+R()*4.5),p=em(d,z,-.06);if(livre(p[0],z,1.3))arb.push([...p,.6+R()*.7,R()*6])}
      for(let i=0;i<210;i++){const z=26-R()*205,l=R()<.55?-1:1,d=l*(2.1+Math.pow(R(),1.4)*9),p=em(d,z,-.02);if(livre(p[0],z,.8))flo.push([...p,.75+R()*.55,R()*6])}
      espalhar(g,f.cipreste(v),cip);espalhar(g,f.oliveira(v),oli);espalhar(g,f.arbusto(v),arb);espalhar(g,f.tufoFlores(v),flo,false)
      const vi=f.vila(v);vi.grupo.position.set(95+v*42,-1.6,-205+v*24-(v===1?16:0));vi.grupo.rotation.y=-.9;vi.grupo.scale.setScalar(2.1);g.add(vi.grupo)
    }
    for(let i=0;i<5;i++){const b=f.veleiro();b.grupo.scale.setScalar(1.5);g.add(b.grupo);barcos.push({b,x:36+R()*34,z:-22-i*42,a:R()*6})}
  }
  return {grupo:g,atualizar(t,dt,j){
    uT.value=t;g.visible=j.modo==='galeria'
    if(g.visible)for(const {b,x,z,a} of barcos){b.grupo.position.set(x+3*sin(t*.05+a),-1.5+.12*sin(t*.9+a),z+6*sin(t*.04+a));b.grupo.rotation.set(0,1.2+.3*sin(t*.05+a),.05*sin(t*.8+a));b.atualizar?.(t,dt,{})}
  }}
}
