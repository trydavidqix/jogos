// Tudo o que está parado: oásis, palmeiras, mesas de arenito, ruínas, ervas secas e a ponte.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {sorte} from '../fase1/mata.js'
import {malha} from '../fase7/mata.js'
import {alturaVista,uTor,uT} from './chao.js'
import {PONTE,VAOS,CACA,GUARDIAO,ARCO,noVao,limitar} from './plano.js'
const {sin,cos,PI}=Math
function rocha(R,x,z,r,h,seg=18){
  const alto=h>6,g=alto?new T.CylinderGeometry(r*.72,r,h,seg,9):new T.IcosahedronGeometry(r,2),p=g.attributes.position
  const f1=R()*9,f2=R()*9,y=alturaVista(x,z)
  for(let i=0;i<p.count;i++){
    const a=Math.atan2(p.getZ(i),p.getX(i)),u=alto?p.getY(i)/h+.5:.5
    let k=1+.17*sin(a*2+f1)+.12*sin(a*5+f2)+(alto?.09*sin(u*17+f1+sin(a*3))+.05*sin(u*39):.13*sin(p.getY(i)*5/r+f2))
    const topo=alto&&u>.99
    p.setXYZ(i,x+p.getX(i)*k,y+(alto?p.getY(i)+h*.5-1.5+(topo?.7*sin(a*3+f2):0):p.getY(i)*(h/r)*k+h*.25),z+p.getZ(i)*k)
  }
  g.deleteAttribute('uv');const q=g.index?g.toNonIndexed():g;q.computeVertexNormals()
  return q
}
function folhaPalma(){
  const v=[],n=15,L=2.9,y=s=>.95*sin(s*2.3)-1.55*s*s,ponto=s=>[0,y(s),s*L]
  for(let i=0;i<n;i++){
    const s=(i+.4)/n,a=ponto(s),b=ponto(s+.055),c=.95*sin(PI*Math.min(1,s*.86+.14))
    for(const l of [-1,1])v.push(...a,...b,l*c*.8,a[1]-.34*c,a[2]+c*.62)
  }
  for(let i=0;i<8;i++){const a=ponto(i/8),b=ponto((i+1)/8);v.push(-.035,a[1],a[2],.035,a[1],a[2],0,b[1],b[2])}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();return g
}
function vento(m,forca,alto){
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{uT,uTor})
    s.vertexShader=s.vertexShader.replace('void main() {','uniform float uT;uniform vec4 uTor;varying float vAlt;void main() {').replace('#include <begin_vertex>',`#include <begin_vertex>
      vAlt=position.y/${alto.toFixed(2)};
      {mat4 mI=modelMatrix*instanceMatrix;vec3 o=mI[3].xyz;vec2 d=uTor.xy-o.xz;float l=max(1.,length(d)),k=clamp(length(position)/${alto.toFixed(2)},0.,1.3);
      // Perto do tornado tudo se deita na direção em que ele puxa.
      vec2 puxa=(d/l+.8*vec2(-d.y,d.x)/l)*uTor.z*smoothstep(75.,8.,l);
      vec2 w=puxa*(1.+.3*sin(uT*9.+o.x))+vec2(sin(uT*1.6+o.x*.3+o.z*.2),.6*cos(uT*1.3+o.z*.3))*.35;
      mat3 r=mat3(mI);transformed+=transpose(r)*vec3(w.x,-.25*length(puxa),w.y)*${forca.toFixed(3)}*k*k/max(.01,dot(r[0],r[0]));}`)
    s.fragmentShader=s.fragmentShader.replace('void main() {','varying float vAlt;void main() {').replace('#include <map_fragment>','diffuseColor.rgb*=mix(.55,1.2,clamp(vAlt,0.,1.));').replace('#include <normal_fragment_maps>','normal=normalize(vNormal);')
  }
  return m
}
export function criarPaisagem(cena,M,f,chao){
  const R=sorte(1107),g=new T.Group(),o=new T.Object3D();cena.add(g)
  const semear=(geo,mat,lista,sombra=true)=>{
    const m=new T.InstancedMesh(geo,mat,lista.length)
    lista.forEach(([x,y,z,s=1,ry=0,rx=0],i)=>{o.position.set(x,y,z);o.rotation.set(rx,ry,0,'YXZ');Array.isArray(s)?o.scale.set(...s):o.scale.setScalar(s);o.updateMatrix();m.setMatrixAt(i,o.matrix)})
    m.castShadow=sombra;m.receiveShadow=true;m.frustumCulled=false;g.add(m);return m
  }
  // Mesas e agulhas à volta, na mesma areia e no mesmo arenito do chão.
  const pedras=[]
  for(let i=0;i<30;i++){
    const l=i%2?1:-1,z=22-i*18.6+R()*9,longe=Math.abs(z-CACA.z)<CACA.raio+20
    const x=l*(longe?Math.sqrt(Math.max(0,(CACA.raio+34)**2-(z-CACA.z)**2))+12+R()*22:30+R()*34)
    if(Math.abs(x)<26)continue
    pedras.push(rocha(R,x,z,9+R()*15,16+R()*30,26))
    if(R()<.6)pedras.push(rocha(R,x-l*(14+R()*7),z+R()*16-8,3+R()*3.5,7+R()*13,18))
  }
  for(let i=0;i<150;i++){
    const a=R()*6.28,r=CACA.raio*(1.0+R()*.16),l=i%2?1:-1,corredor=i%3===0
    const z=corredor?(i%2?16-R()*50:-350-R()*135):CACA.z+sin(a)*r,x=corredor?l*(9.5+R()*15):cos(a)*r
    if(Math.abs(x)<9||z<PONTE.de+4&&z>PONTE.ate-4)continue
    const s=.35+R()*R()*2.3;pedras.push(rocha(R,x,z,s,s*(.6+R()*.5)))
  }
  const mesas=new T.Mesh(mergeGeometries(pedras),chao.material);mesas.castShadow=mesas.receiveShadow=true;mesas.frustumCulled=false;g.add(mesas)

  // Palmeiras do oásis e do fim da viagem.
  const palmas=[],troncos=[]
  for(let i=0;i<34;i++){
    const fim=i>21,l=i%2?1:-1,x=l*(8.2+R()*13),z=fim?-414-R()*64:18-R()*27
    if(!fim&&x<-5.5&&z>.5&&z<10)continue
    const y=alturaVista(x,z),h=4.6+R()*3.2,t=R()*6.28,dx=sin(t)*h*.16,dz=cos(t)*h*.16
    const curva=new T.QuadraticBezierCurve3(new T.Vector3(x,y-.4,z),new T.Vector3(x+dx*.2,y+h*.6,z+dz*.2),new T.Vector3(x+dx,y+h,z+dz))
    const c=new T.TubeGeometry(curva,16,.2,8),p=c.attributes.position,q=new T.Vector3()
    for(let k=0;k<p.count;k++){const n=Math.floor(k/9),u=n/16;q.copy(curva.getPointAt(u));const e=(1.25-.6*u)*(n%2?1.12:.93);p.setXYZ(k,q.x+(p.getX(k)-q.x)*e,q.y+(p.getY(k)-q.y)*e,q.z+(p.getZ(k)-q.z)*e)}
    c.computeVertexNormals();troncos.push(c)
    for(let k=0;k<13;k++)palmas.push([x+dx,y+h-.05,z+dz,(.75+R()*.35)*(k>9?.7:1),k*2.4+t,k>9?-.65:-.12+R()*.34])
  }
  const tronco=new T.Mesh(mergeGeometries(troncos),M.casca);tronco.castShadow=tronco.receiveShadow=true;tronco.frustumCulled=false;g.add(tronco)
  semear(folhaPalma(),vento(new T.MeshStandardMaterial({color:0x6d9440,roughness:.7,side:T.DoubleSide}),.30,2.9),palmas)

  // Ervas secas: tufos na bacia e nas margens do trilho.
  const la=[]
  for(let i=0;i<17;i++){const a=i*2.4,d=.03+.055*(i%5),t=.10+.10*(i%4),x=cos(a)*d,z=sin(a)*d;la.push(x-.013*sin(a),0,z+.013*cos(a),x+.013*sin(a),0,z-.013*cos(a),x+cos(a)*t,.30+.26*((i*.37)%1),z+sin(a)*t)}
  const erva=new T.BufferGeometry();erva.setAttribute('position',new T.Float32BufferAttribute(la,3));erva.computeVertexNormals()
  {const n=erva.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,0,1,0)}
  const tufos=[]
  for(let i=0;i<9000;i++){
    const c=i%4===0,x=c?(R()<.5?-1:1)*(4+R()*22):(R()*2-1)*CACA.raio,z=c?(R()<.4?18-R()*60:-345-R()*140):CACA.z+(R()*2-1)*CACA.raio
    // Crescem em manchas, com areia limpa entre elas.
    if(sin(x*.11+2*sin(z*.05))+sin(z*.093+x*.04)<.25||z<PONTE.de+3&&z>PONTE.ate-3)continue
    tufos.push([x,alturaVista(x,z)-.03,z,.75+R()*1.05,R()*6.28])
  }
  semear(erva,vento(new T.MeshStandardMaterial({color:0xf0c069,roughness:.9,side:T.DoubleSide}),.34,.6),tufos,false)

  // Cactos e ruínas que o Antigravity esculpiu.
  for(let i=0;i<20;i++){
    const c=f.cacto(i%3),l=i%2?1:-1,x=l*(9+R()*11),z=i<8?10-R()*40:-352-R()*122
    if(x<-5&&z>0&&z<11)continue
    if(z<PONTE.de+3&&z>PONTE.ate-3)continue
    c.grupo.position.set(x,alturaVista(x,z)-.06,z);c.grupo.rotation.y=R()*6;c.grupo.scale.setScalar(.8+R()*.7);g.add(c.grupo)
  }
  const ruinas=[[0,0,-344,1.5,0],[1,-8.5,-364,1,.5],[2,8,-368,1.1,-.4],[1,8.8,-421,1.1,-.6],[2,-7.6,-418,1.05,.3],[2,-10.6,-440,1.25,.5],[2,10.6,-440,1.25,-.5],[1,-11,-451,1.2,1.2],[1,11,-451,1.2,-1.2],[0,ARCO.x,ARCO.z,1.12,0]]
  for(const [k,x,z,s,ry] of ruinas){const r=f.ruina(k);r.grupo.position.set(x,alturaVista(x,z)-.1,z);r.grupo.scale.setScalar(s);r.grupo.rotation.y=ry;g.add(r.grupo)}

  // Oásis: lago, tendas, tapete e lanternas.
  const agua=new T.Mesh(new T.CircleGeometry(4.1,56),new T.MeshPhysicalMaterial({color:0x0d6a70,roughness:.3,metalness:0,specularIntensity:.45,envMapIntensity:.35}))
  {const p=agua.geometry.attributes.position;for(let i=1;i<p.count;i++){const a=Math.atan2(p.getY(i),p.getX(i)),k=1+.12*sin(a*3)+.07*sin(a*5+1);p.setXY(i,p.getX(i)*k,p.getY(i)*k*.72)}}
  agua.rotation.x=-PI/2;agua.position.set(-11.4,.09,5.2);agua.receiveShadow=true;g.add(agua)
  const orla=[];for(let i=0;i<46;i++){const a=i/46*6.283,k=1.03+.12*sin(a*3)+.07*sin(a*5+1);orla.push([-11.4+cos(a)*4.1*k,.03,5.2-sin(a)*4.1*k*.72,.12+R()*.2,R()*6])}
  semear(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({color:0xa97a50,roughness:.95,flatShading:true}),orla)
  const panos=[0xd4492c,0xf0b440,0x2b9490].map(c=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.13,roughness:.92,side:T.DoubleSide}))
  const tendas=[]
  for(const [x,z,s,ry,k] of [[9.6,6,1.15,-1.1,0],[9.2,-1.6,.9,-1.7,1],[-9.4,-4.4,.95,1.3,2]]){
    const t=new T.Group();t.position.set(x,alturaVista(x,z)-.05,z);t.rotation.y=ry;t.scale.setScalar(s);g.add(t);tendas.push(t)
    const w=26,h=12,tela=new T.PlaneGeometry(1,1,w,h),p=tela.attributes.position
    for(let i=0;i<p.count;i++){const u=p.getX(i)*2,v=p.getY(i)*2,c=Math.abs(u);p.setXYZ(i,u*2.3,2.75-1.75*Math.pow(c,.8)+.16*v*v-.13*sin(PI*c)+.03*sin(u*9+v*4),v*1.75)}
    tela.computeVertexNormals();const uv=tela.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*4,uv.getY(i)*3)
    malha(t,tela,panos[k])
    for(const a of [-1,1]){malha(t,new T.CylinderGeometry(.05,.06,2.95,8),M.madeira,0,1.45,a*1.62);for(const b of [-1,1])malha(t,new T.CylinderGeometry(.04,.05,1.25,7),M.madeira,b*2.2,.6,a*1.62)}
    const tap=malha(t,new T.BoxGeometry(3,.04,2.7),panos[(k+1)%3],0,.06,0);tap.castShadow=false
    for(let i=0;i<5;i++){const a=malha(t,new T.SphereGeometry(.34,14,10),panos[(k+i)%3],-1+i*.5,.24,-.85+.2*sin(i*3));a.scale.y=.6}
    malha(t,new T.SphereGeometry(.13,12,9),M.papelAceso,0,1.85,1.62)
  }
  // Cordão de bandeirinhas entre as palmeiras da largada.
  const bandeiras=[]
  for(let i=0;i<22;i++){const u=i/21;bandeiras.push([-7+14*u,4.7-1.3*sin(PI*u),-4.6,1,0])}
  const bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute([-.2,0,0,.2,0,0,0,-.46,0],3));bg.computeVertexNormals()
  const bm=semear(bg,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.9}),bandeiras)
  bandeiras.forEach((_,i)=>bm.setColorAt(i,new T.Color([0xc94f36,0xe0ac45,0x2f8480][i%3])))
  const cordao=new T.CatmullRomCurve3(bandeiras.map(b=>new T.Vector3(b[0],b[1],b[2])));malha(g,new T.TubeGeometry(cordao,44,.018,5),M.corda)
  for(const x of [-7,7])malha(g,new T.CylinderGeometry(.08,.11,5,9),M.madeira,x,2.3,-4.6)

  // Ponte: tábuas tortas com três vãos, cordas e marcas douradas antes de cada salto.
  const tabuas=[],marcas=[]
  for(let z=PONTE.de-.1;z>PONTE.ate;z-=.38){
    if(noVao(z))continue
    const antes=VAOS.some(v=>z-v>1.1&&z-v<1.5)
    ;(antes?marcas:tabuas).push([(R()-.5)*.1,-.055+(R()-.5)*.03,z,[1,1,1],(R()-.5)*.05])
  }
  const tb=new T.BoxGeometry(3.1,.1,.33)
  const claro=m=>{const n=m.clone();n.color.set(0xffd9a6).multiplyScalar(2.1);return n},tabua=claro(M.galho),poste=claro(M.madeira)
  semear(tb,tabua,tabuas)
  semear(tb,new T.MeshStandardMaterial({color:0xffc64e,emissive:0xc06a10,emissiveIntensity:.55,roughness:.6}),marcas)
  for(const l of [-1.55,1.55]){
    for(const alto of [.98,.5,-.14]){
      const pts=Array.from({length:33},(_,i)=>{const z=PONTE.de+1-34*i/32,u=(i%8)/8;return new T.Vector3(l*(1+.02*sin(i)),alto-(alto>0?.13*sin(PI*u):0),z)})
      malha(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts),120,alto<0?.07:.032,6),M.corda)
    }
    for(let i=0;i<=8;i++)malha(g,new T.CylinderGeometry(.05,.065,1.35,8),poste,l,.45,PONTE.de+.3-32.6*i/8)
    for(const z of [PONTE.de+.8,PONTE.ate-.8]){malha(g,new T.CylinderGeometry(.16,.22,2.4,10),poste,l*1.1,.9,z);malha(g,new T.SphereGeometry(.17,12,9),M.papelAceso,l*1.1,2.25,z)}
  }
  // Lanternas ao longo do trilho.
  for(const z of [9,1,-352,-366,-415,-429,-438,-453,-463,-470])for(const l of [-1,1]){
    const x=l*(z>-430?4.6:3.9)*(z>5?1.5:1),y=alturaVista(x,z);if(z<-435&&z>-456)continue
    malha(g,new T.CylinderGeometry(.035,.05,1.5,7),M.metal,x,y+.72,z);malha(g,new T.SphereGeometry(.12,12,9),M.papelAceso,x,y+1.55,z)
  }
  return t=>{agua.position.y=.085+.008*sin(t*1.3)}
}
