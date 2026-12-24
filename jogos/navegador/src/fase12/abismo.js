// O Abismo de verdade: ilhas de rocha na noite, correntes, o farol e a última dragonesa.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {sorte} from '../fase1/mata.js'
import {ARENA,INFERA,FAROL,ARCO,DOBRA,suave,limitar} from './plano.js'
import {RUIDO} from './ruido.js'
const {sin,cos,PI}=Math,uT={value:0},uAcesa={value:0}
const largura=z=>6.6+5.2*Math.exp(-(((z-ARENA.z)/9)**2))+6.5*Math.exp(-(((z-INFERA.z+2)/13)**2))+1.1*sin(z*.61)+.7*sin(z*1.43+1)
export function alturaAbismo(x,z){
  const w=largura(z)+(x>0?.9*sin(z*.9+2):.8*sin(z*1.1)),d=Math.max(Math.abs(x)-w,(z+541)*1,(-642-z))
  const alto=Math.max(0,Math.abs(x)-6)*.05*Math.max(0,sin(x*1.3+z*.8))
  return d<0?alto*suave(-d/2):alto*0-Math.pow(d,1.35)*2.1-.5*Math.abs(sin(x*2.1+z*1.7))*Math.min(1,d)
}
// Rocha por projeção dos três eixos: serve no chão, nas colunas e nas peças lisas.
export function rochaDe(M,{cor=0x8f97b4,brilho=1,escala=.21}={}){
  const m=new T.MeshStandardMaterial({color:cor,roughness:.86})
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{rC:{value:M.tx.rocha},rN:{value:M.tx.rochaN},uT,uAcesa,k:{value:brilho}})
    s.vertexShader=s.vertexShader.replace('void main() {','varying vec3 vW,vG;void main() {').replace('#include <begin_vertex>',`#include <begin_vertex>
      {mat4 mm=modelMatrix;
      #ifdef USE_INSTANCING
      mm=modelMatrix*instanceMatrix;
      #endif
      vW=(mm*vec4(position,1.)).xyz;vG=normalize(mat3(mm)*normal);}`)
    s.fragmentShader=s.fragmentShader.replace('void main() {',`varying vec3 vW,vG;uniform sampler2D rC,rN;uniform float uT,uAcesa,k;${RUIDO}
      vec3 tri(sampler2D t,vec3 p,vec3 w){return texture2D(t,p.zy).rgb*w.x+texture2D(t,p.xz).rgb*w.y+texture2D(t,p.xy).rgb*w.z;}void main() {`)
    .replace('#include <map_fragment>',`vec3 w3=pow(abs(normalize(vG)),vec3(4.));w3/=w3.x+w3.y+w3.z;vec3 pp=vW*${escala.toFixed(3)};
      vec3 t1=tri(rC,pp,w3),t2=tri(rC,pp*.31+.4,w3);float n=fbm(vW.xz*.23+vW.y*.2);
      diffuseColor.rgb*=(t1*.75+t2*.55)*(.65+.8*n);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.55,.75,.9),smoothstep(.0,-9.,vW.y));`)
    .replace('#include <normal_fragment_maps>',`{vec3 e=tri(rN,pp,w3)*2.-1.;vec3 wn=normalize(vG+vec3(e.x,0.,e.y)*.75);normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`)
    // Veios de aurora presos na pedra: pulsam devagar e acendem com o farol.
    .replace('#include <emissivemap_fragment>',`{vec2 q=vW.xz*.34+vec2(rn(vW.xz*.5),rn(vW.xz*.5+9.))*1.1+vW.y*.21,i=floor(q);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y);float r=length(o+h2(i+o)*.85-fract(q));if(r<a){b=a;a=r;}else b=min(b,r);}
      float v=smoothstep(.055,.0,b-a)*smoothstep(.42,.70,fbm(vW.xz*.11+3.));vec3 cv=mix(vec3(.05,.85,.70),vec3(.55,.20,.95),smoothstep(.3,.7,rn(vW.xz*.09)));
      totalEmissiveRadiance+=cv*v*k*(.55+.25*sin(uT*.9+vW.z*.35)+1.6*uAcesa);}`)
  }
  return m
}
function malhaRuido(geo,R,k=.16){
  const p=geo.attributes.position,a=R()*9,b=R()*9
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=1+k*sin(x*1.7+a+y)+k*.6*sin(z*3.1+b-y*2.)+k*.35*sin(x*6+z*5+y*4);p.setXYZ(i,x*n,y,z*n)}
  geo.computeVertexNormals();return geo
}
const elo=()=>{const g=new T.TorusGeometry(.20,.062,9,20);g.scale(.82,1.42,1);return g}
// Corrente pendurada entre dois pontos; solta, cai no vazio com peso.
function corrente(g,mat,a,b,n,cai){
  const m=new T.InstancedMesh(elo(),mat,n),o=new T.Object3D(),p=new T.Vector3(),q=new T.Vector3(),z=new T.Vector3(0,1,0),r=new T.Quaternion();m.castShadow=true;m.frustumCulled=false;g.add(m)
  const em=(u,s,t,i)=>{p.lerpVectors(a,b,u);p.y-=cai*4*u*(1-u)+.03*sin(t*1.3+u*9);if(s>0){const f=Math.max(0,s*2.2-u*.8);p.y-=4.6*f*f;p.x+=.3*f*sin(i*2.1);p.z+=.3*f*cos(i*1.7)}return p}
  return (s,t)=>{m.visible=s<1.6;if(!m.visible)return
    for(let i=0;i<n;i++){const u=i/(n-1);q.copy(em(Math.min(1,u+.01),s,t,i)).sub(em(Math.max(0,u-.01),s,t,i));if(q.lengthSq()<1e-6)q.set(0,1,0);em(u,s,t,i);o.position.copy(p);r.setFromUnitVectors(z,q.normalize());o.quaternion.copy(r);o.rotateY(i%2*PI/2+s*3*sin(i));o.updateMatrix();m.setMatrixAt(i,o.matrix)}
    m.instanceMatrix.needsUpdate=true}
}
// Vidro de aurora: cor que corre por dentro e borda acesa.
const materialCoracao=()=>new T.ShaderMaterial({uniforms:{t:uT},vertexShader:'varying vec3 n,p,l;void main(){l=position;vec4 q=modelViewMatrix*vec4(position,1.);p=q.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*q;}',
  fragmentShader:'varying vec3 n,p,l;uniform float t;'+RUIDO+`void main(){vec3 N=normalize(n),V=normalize(-p);float f=pow(1.-max(dot(N,V),0.),2.2),k=fbm(l.xy*3.4+vec2(sin(t*.6+l.y*4.)*.5,-t*.35));
    vec3 c=mix(vec3(.02,.30,.34),vec3(.42,.08,.62),smoothstep(.25,.75,k+l.y*.5));c+=vec3(.15,1.05,.80)*smoothstep(.52,.72,k)*1.1;c+=vec3(.55,1.2,1.1)*f*1.25;
    float s=pow(max(dot(reflect(-V,N),normalize(vec3(-.45,.75,.5))),0.),60.);gl_FragColor=vec4(c+s*1.6,1.);}`})
const FRIO=new T.Color(.10,.85,1.),BRASA=new T.Color(1.,.13,.008),APAGADO=new T.Color(.02,.04,.07)
export async function criarInfera(){
  const gl=await new GLTFLoader().loadAsync('montarias/dragao-bronze.glb'),grupo=new T.Group(),d=gl.scene,mix=new T.AnimationMixer(d),c={},o={}
  grupo.add(d);d.updateMatrixWorld(true);d.scale.multiplyScalar(15.5/new T.Box3().setFromObject(d).getSize(new T.Vector3()).z)
  const olhos=[]
  d.traverse(m=>{if(m.isBone||!m.isMesh)o[m.name.replace(/_\d+$/,'')]=m
    if(!m.isMesh)return
    m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.material=m.material.clone()
    if(m.material.name.startsWith('material_0')){m.visible=false;return}
    if(m.material.name.startsWith('Eye')){m.material.emissive.set(0x7dffe0);m.material.emissiveIntensity=2.2;olhos.push(m.material);return}
    // Escamas de noite com pó de aurora: a mesma dragonesa, sem a cor de bronze.
    m.material.color.set(0xcdd3ff);m.material.roughness=.5
    m.material.onBeforeCompile=s=>{s.uniforms.uT=uT;s.uniforms.uAcesa=uAcesa
      s.vertexShader=s.vertexShader.replace('void main() {','varying vec3 vL;void main() {').replace('#include <begin_vertex>','#include <begin_vertex>\nvL=position;')
      s.fragmentShader=s.fragmentShader.replace('void main() {','varying vec3 vL;uniform float uT,uAcesa;'+RUIDO+'void main() {')
      .replace('#include <map_fragment>','#include <map_fragment>\n{float l=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(vec3(.075,.085,.23),vec3(.80,.78,1.25),smoothstep(.0,.30,l))+vec3(.0,.10,.12)*l;}')
      .replace('#include <emissivemap_fragment>','{float f=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.6);float l=dot(diffuseColor.rgb,vec3(.33));totalEmissiveRadiance+=mix(vec3(.08,.62,.66),vec3(.55,.22,.95),.5+.5*sin(vViewPosition.x*1.3+vViewPosition.y*1.9+uT*.7))*f*(1.0+.35*uAcesa)+vec3(.1,.7,.65)*smoothstep(.30,.46,l)*(.10+.5*uAcesa);}')}
  })
  for(const a of gl.animations){const k=mix.clipAction(a);k.play();k.setEffectiveWeight(a.name==='pousado'?1:0);c[a.name]=k}
  const peso={pousado:1,Walk:0,voa:0},guardada=new Map()
  return {grupo,ossos:o,atualizar(t,dt,{acao='pousado',tensao=0,olha=0,ritmo=1,ergue=0}){
    for(const [b,q] of guardada)b.quaternion.copy(q);guardada.clear()
    const k=1-Math.exp(-dt*3.2);for(const n in peso){peso[n]+=((n===acao?1:0)-peso[n])*k;c[n].setEffectiveWeight(peso[n])}
    c.pousado.timeScale=.34;c.voa.timeScale=ritmo;c.Walk.timeScale=.35;mix.update(dt)
    // Os clipes trazem o corpo fora do sítio: devolve-o ao centro na medida de cada um.
    d.position.set(-2.3*(peso.pousado+peso.voa),-15*peso.voa,26.9*peso.voa-.9*peso.pousado)
    // Respira, olha o menino e puxa a corrente com o pescoço.
    const soma=(n,x,y,z=0)=>{const b=o[n];if(!b)return;guardada.set(b,b.quaternion.clone());b.rotateX(x);b.rotateY(y);b.rotateZ(z)}
    soma('Torso',.025*sin(t*1.25),0);soma('Neck',-.55*ergue-.10*tensao+.03*sin(t*1.25+.6),olha*.4,tensao*.06*sin(t*9));soma('Head',.40*ergue+.12*tensao+.03*sin(t*.8),olha*.5,.04*sin(t*.63))
    for(let i=2;i<8;i++)soma('Tail'+i,0,.07*sin(t*.9-i*.7))
    for(const m of olhos)m.emissiveIntensity=2.2*(sin(t*.83)>.985?.1:1)
  }}
}
export async function criarAbismo(cena,M,f){
  const R=sorte(1213),g=new T.Group();cena.add(g);const pedra=rochaDe(M),lisa=rochaDe(M,{cor:0xaab2d0,brilho:.8,escala:.33})
  // Chão das ilhas.
  {const xs=[],zs=[];for(let x=-34;x<=34;x+=.55)xs.push(x);for(let z=-528;z>-656;z-=.6)zs.push(z)
    const pos=[],nor=[],idx=[],n=xs.length;for(const z of zs)for(const x of xs){const e=.3,h=alturaAbismo(x,z),dx=alturaAbismo(x+e,z)-alturaAbismo(x-e,z),dz=alturaAbismo(x,z+e)-alturaAbismo(x,z-e),m=Math.hypot(dx,.6,dz);pos.push(x,h,z);nor.push(-dx/m,.6/m,-dz/m)}
    for(let j=0;j<zs.length-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,c=a+n;if(Math.max(pos[a*3+1],pos[c*3+4]??0)<-34)continue;idx.push(a,a+1,c,a+1,c+1,c)}
    const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(pos,3));q.setAttribute('normal',new T.Float32BufferAttribute(nor,3));q.setIndex(idx)
    const m=new T.Mesh(q,pedra);m.castShadow=m.receiveShadow=true;g.add(m)}
  // Ilhas soltas a flutuar em volta.
  const ilhas=[];for(let i=0;i<26;i++){
    const l=i%2?1:-1,z=-520-R()*165,x=l*(19+R()*52),r=1.6+R()*6.5,q=malhaRuido(new T.IcosahedronGeometry(r,4),R),p=q.attributes.position
    for(let k=0;k<p.count;k++){const y=p.getY(k);p.setY(k,y>0?y*.16+.12*sin(p.getX(k)*2):y*(1.15+.5*sin(p.getX(k)*1.7+p.getZ(k))))}q.computeVertexNormals()
    const m=new T.Mesh(q,pedra);m.position.set(x,-6+R()*15,z);m.userData={y:m.position.y,a:R()*6};g.add(m);ilhas.push(m)
  }
  // Colunas partidas e agulhas à beira.
  const coluna=(x,z,h,r=.55)=>{const n=new T.Group();n.position.set(x,alturaAbismo(x,z)-.2,z);g.add(n)
    const t=new T.CylinderGeometry(r*.86,r,h,40,14,false),p=t.attributes.position,s=R()*6
    for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),e=1-.07*Math.abs(cos(a*8)),y=p.getY(i);p.setXYZ(i,p.getX(i)*e,y+(y>h/2-.01?-.5*(1+sin(a*2+s)+.4*sin(a*5)):0),p.getZ(i)*e)}t.computeVertexNormals()
    const add=(geo,y)=>{const m=new T.Mesh(geo,lisa);m.position.y=y;m.castShadow=m.receiveShadow=true;n.add(m);return m}
    add(t,h/2+.35);add(new T.CylinderGeometry(r*1.25,r*1.42,.28,32),.22);add(new T.TorusGeometry(r*1.05,.11,10,32).rotateX(PI/2),.42);n.rotation.z=(R()-.5)*.09;return n}
  for(const [x,z,h] of [[-4.9,-550,4.2],[5.2,-553,2.4],[-5.3,-565,3],[5.6,-567,5],[-10.4,-577,4.6],[10.6,-580,3.1],[-10.9,-590,2.6],[10.8,-592,5.2],[-7.6,-600.5,5.4],[7.6,-600.5,5.4],[-10.8,-612,3.2],[11.2,-613,4.4]])coluna(x,z,h)
  for(let i=0;i<34;i++){const l=i%2?1:-1,z=-545-R()*92,x=l*(largura(z)-.6+R()*2.4),h=1+R()*3.6,q=malhaRuido(new T.ConeGeometry(.35+R()*.8,h,14,7),R,.2);const m=new T.Mesh(q,pedra);m.position.set(x,alturaAbismo(x,z)+h*.38,z);m.rotation.set((R()-.5)*.4,R()*6,(R()-.5)*.4);m.castShadow=m.receiveShadow=true;g.add(m)}
  // Cristais de aurora: acesos por dentro.
  const vidro=new T.MeshPhysicalMaterial({color:0x5fe8dc,emissive:0x18b8a6,emissiveIntensity:1.0,roughness:.10,metalness:.05,flatShading:true}),roxo=vidro.clone();roxo.color.set(0xb58cff);roxo.emissive.set(0x6a2ad8)
  const pontas=new T.CylinderGeometry(.02,.17,1,6).translate(0,.5,0);{const p=pontas.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)<.01){p.setX(i,p.getX(i)*.75);p.setZ(i,p.getZ(i)*.75)}pontas.computeVertexNormals()}
  const cri=[[],[]],ob=new T.Object3D()
  for(let i=0;i<30;i++){const l=i%2?1:-1,z=-544-R()*92,x=l*(largura(z)-1.2-R()*1.6);if(Math.abs(x)<4.4)continue;const e=.7+R()*1.1;for(let k=0;k<7;k++){const a=k*2.4+R(),r=k?.16+.05*k:0;ob.position.set(x+r*cos(a)*e,alturaAbismo(x,z)-.12,z+r*sin(a)*e);ob.rotation.set(sin(a)*r*2.1,R()*3,-cos(a)*r*2.1);ob.scale.set(e,e*(k?.55+R()*.6:1.5),e);ob.updateMatrix();cri[i%3?0:1].push(ob.matrix.clone())}}
  cri.forEach((l,i)=>{const m=new T.InstancedMesh(pontas,i?roxo:vidro,l.length);l.forEach((x,k)=>m.setMatrixAt(k,x));m.castShadow=true;m.frustumCulled=false;g.add(m)})
  // Farol antigo com as peças do Antigravity, em pedra de verdade.
  const petrificar=p=>{p.grupo.traverse(m=>{if(m.isMesh&&!m.material.emissive?.getHex()&&!m.material.transparent&&m.material.metalness<.3&&!/tela|pano|luz/.test(m.name))m.material=lisa});return p}
  const farol=petrificar(f.farol());farol.grupo.position.set(FAROL.x,-1.2,FAROL.z);g.add(farol.grupo);{const fora=[];farol.grupo.traverse(m=>{if(m.isMesh&&m.material.transparent)fora.push(m)});for(const m of fora)m.removeFromParent()}
  const mesa=petrificar(f.mesaDobra());mesa.grupo.position.set(DOBRA.x,0,DOBRA.z-1.9);g.add(mesa.grupo)
  const arco=petrificar(f.arcoAurora());arco.grupo.position.set(ARCO.x,-.1,ARCO.z-.6);arco.grupo.scale.setScalar(.72);g.add(arco.grupo)
  // Fachos do farol: dois cones de luz com poeira dentro.
  const facho=new T.Mesh(new T.CylinderGeometry(.5,9,64,28,1,true).translate(0,-32,0).rotateX(-PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{t:uT,a:{value:0}},
    vertexShader:'varying vec2 q;varying float f;void main(){q=uv;vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);f=pow(abs(dot(n,normalize(p.xyz))),1.8);gl_Position=projectionMatrix*p;}',
    fragmentShader:'varying vec2 q;varying float f;uniform float t,a;'+RUIDO+'void main(){float n=fbm(vec2(q.x*9.+t*.05,q.y*7.-t*.12));gl_FragColor=vec4(vec3(1.,.86,.55)*f*pow(clamp(q.y,0.,1.),1.6)*smoothstep(0.,.06,q.y)*a*(.35+.8*n),1.);}'}))
  facho.position.set(FAROL.x,14.4,FAROL.z);facho.frustumCulled=false;g.add(facho);const facho2=facho.clone();g.add(facho2)
  // Ínfera e as três correntes que a prendem ao farol.
  const infera=await criarInfera();g.add(infera.grupo)
  const ferro=[0,1,2].map(()=>new T.MeshStandardMaterial({color:0x454b66,roughness:.55,metalness:.35,emissive:0x000000}))
  const pescoco=new T.Vector3(0,1.75,INFERA.z+3.7),mao=[[-1.5,1.35],[0,1.55],[1.5,1.35]].map(([x,y])=>new T.Vector3(x,y,INFERA.z+4.2))
  const ancora=[[-7.6,5.2,-600.5],[FAROL.x+1.2,9.5,FAROL.z+2],[7.6,5.2,-600.5]].map(v=>new T.Vector3(...v))
  const linhas=[0,1,2].flatMap(i=>[corrente(g,ferro[i],ancora[i],mao[i],i===1?62:22,1.1),corrente(g,ferro[i],mao[i],pescoco,11,.35)])
  const grandes=mao.map((v,i)=>{const m=new T.Mesh(elo().scale(2.5,2.3,2.3),ferro[i]);m.position.copy(v);m.castShadow=true;g.add(m);return m})
  const queda=[0,0,0],luzElo=new T.PointLight(0x1fd8ff,0,9,1.6);g.add(luzElo)
  // Coração da aurora, a relíquia.
  const forma=new T.Shape();forma.moveTo(0,-.42);forma.bezierCurveTo(-.62,.02,-.48,.52,-.16,.45);forma.quadraticCurveTo(-.03,.42,0,.24);forma.quadraticCurveTo(.03,.42,.16,.45);forma.bezierCurveTo(.48,.52,.62,.02,0,-.42)
  const coracao=new T.Mesh(new T.ExtrudeGeometry(forma,{depth:.13,bevelEnabled:true,bevelSize:.09,bevelThickness:.12,bevelSegments:6,curveSegments:20}).center(),materialCoracao());g.add(coracao)
  const veu=new T.Mesh(new T.PlaneGeometry(5.2,5.4,1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{t:uT,a:{value:0}},vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 q;uniform float t,a;'+RUIDO+'void main(){float n=fbm(vec2(q.x*4.+.6*sin(q.y*3.+t*.5),q.y*.8-t*.12)),b=smoothstep(.5,.36,length((q-vec2(.5,.42))*vec2(1.,.86)));gl_FragColor=vec4(mix(vec3(.06,.8,.62),vec3(.62,.24,.95),n+.3*q.y)*b*a*(.35+1.3*smoothstep(.35,.7,n)),1.);}'}))
  veu.position.set(0,2.4,ARCO.z-.65);g.add(veu)
  // Névoa de vaga-lumes de aurora.
  const N=420,vp=new Float32Array(N*3),vf=new Float32Array(N);for(let i=0;i<N;i++){vp.set([(R()-.5)*42,R()*11-1.5,-534-R()*112],i*3);vf[i]=R()*6.28}
  const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(vp,3));pg.setAttribute('f',new T.BufferAttribute(vf,1))
  const vag=new T.Points(pg,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:uT,uAcesa},vertexShader:'attribute float f;uniform float t,uAcesa;varying float a;void main(){vec3 p=position+vec3(sin(t*.3+f)*.9,sin(t*.42+f*2.)*.7+uAcesa*1.2*sin(t*.2+f),cos(t*.27+f)*.9);a=(.35+.65*pow(.5+.5*sin(t*1.1+f*5.),3.))*(1.+uAcesa);vec4 q=modelViewMatrix*vec4(p,1.);gl_PointSize=min(26.,95./-q.z);gl_Position=projectionMatrix*q;}',fragmentShader:'varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.25,1.,.82)*smoothstep(.5,0.,r)*smoothstep(.5,0.,r)*a*.55,1.);}'}));vag.frustumCulled=false;g.add(vag)
  const cor=new T.Color(),v=new T.Vector3()
  let foi=0
  return {grupo:g,infera,atualizar(t,dt,j){
    const m=j.modo;g.visible=!['galeria','giz'].includes(m);if(!g.visible)return
    uT.value=t;const livre=m==='arco'||m==='fim',e=j.etapa
    uAcesa.value+=((livre?1:.0)-uAcesa.value)*(1-Math.exp(-dt*.9))
    for(const i of ilhas)i.position.y=i.userData.y+.35*sin(t*.32+i.userData.a)
    const q=j.guardiao,calor=limitar(q.calor??1,0,1),n=livre?3:j.travas
    for(let i=0;i<3;i++){
      queda[i]=i<n?queda[i]+dt:0
      cor.copy(APAGADO);if(m==='infera'&&i===n)q.fase==='aviso'?cor.copy(calor>.4?BRASA:FRIO).multiplyScalar(calor>.4?.15+1.2*(calor-.4)/.6:.55*(.4-calor)/.4):q.fase==='aberto'?cor.copy(FRIO).multiplyScalar(1.1+.35*sin(t*8)):cor.copy(BRASA).multiplyScalar(.5)
      ferro[i].emissive.lerp(cor,1-Math.exp(-dt*12))
      linhas[i*2](queda[i],t);linhas[i*2+1](queda[i],t);const r=grandes[i];r.visible=queda[i]<1.4;r.position.copy(mao[i]);r.position.y-=4.6*Math.max(0,queda[i])**2-.04*sin(t*1.4+i);r.rotation.y=t*.4+i;r.scale.setScalar(m==='infera'&&i===n?1.2+.06*sin(t*5):.85)
    }
    luzElo.intensity=m==='infera'?3.5*(q.fase==='aberto'?1.3:.35+calor):0;luzElo.color.copy(ferro[Math.min(2,n)].emissive).offsetHSL(0,0,.1);luzElo.position.copy(mao[Math.min(2,n)]).add(v.set(0,.2,1))
    // Livre, abre as asas, sobe em espiral e passa a guardar o arco no céu.
    const d=infera.grupo;let ergue=m==='infera'?.12*n:0,acao=livre?'Walk':'pousado',tensao=m==='infera'?.35+.65*(q.fase==='aviso'?calor:0):.12,ritmo=1
    if(m==='fim'){
      // Último quadro: paira por cima do arco, de asas abertas, virada para o menino.
      acao='voa';ritmo=.62;const k=1-Math.exp(-dt*1.6),y=6.7+.5*sin(t*1.25);v.set(1.2+.7*sin(t*.4),y,ARCO.z-7)
      if(foi>=0){d.position.set(9,11,ARCO.z-22);foi=-1}
      d.position.lerp(v,k);d.rotation.set(.12+.05*sin(t*1.25),-.12+.10*sin(t*.4),.06*sin(t*.4),'YXZ')
    }else if(livre&&e>2){
      acao='voa';foi=Math.max(0,foi)+dt;const s=foi,u=suave(s/3.2),a=s*.42;ritmo=1.15-.45*suave((s-3)/3)
      v.set(17*sin(a),12+2.4*sin(s*.5),ARCO.z-10+15*cos(a)-15)
      const x=d.position.x,z=d.position.z,y=d.position.y
      d.position.set(v.x*u,limitar(s*2.3,0,100)*(1-u)+v.y*u,INFERA.z*(1-u)+v.z*u)
      if(dt>0){const dx=d.position.x-x,dz=d.position.z-z;if(Math.hypot(dx,dz)>dt*.6){const al=Math.atan2(dx,dz);d.rotation.y+=Math.atan2(sin(al-d.rotation.y),cos(al-d.rotation.y))*(1-Math.exp(-dt*2.2))}d.rotation.z=-.22*u;d.rotation.x=-limitar((d.position.y-y)/dt*.05,-.35,.35)}
    }else{foi=0;d.position.set(0,0,INFERA.z);d.rotation.set(0,0,0)}
    infera.atualizar(t,dt,{acao,tensao,ritmo,ergue:acao==='voa'?0:ergue,olha:m==='infera'?limitar((j.mov.pos.x)*.2,-.3,.3):.15*sin(t*.3)})
    const luz=livre?suave((e-(m==='fim'?-9:3))/1.6):0;farol.atualizar(t,dt,{luz})
    ;[facho,facho2].forEach((x,i)=>{x.visible=luz>.01;x.material.uniforms.a.value=.42*luz;x.rotation.set(-.06,t*.32+i*PI,0,'YXZ')})
    mesa.atualizar(t,dt,{abre:m==='dobra'?.25+.1*sin(t):1})
    arco.atualizar(t,dt,{luzes:m==='fim'?8:livre?Math.floor(limitar((e-3.2)*1.1,0,8)):0})
    const k=m==='fim'?1:j.abertura;coracao.visible=livre&&e>2.2||m==='fim';coracao.position.set(m==='fim'?.95:0,1.75+.10*sin(t*1.7),ARCO.z+(m==='fim'?1.2:.6));coracao.rotation.y=.6*sin(t*.8);coracao.scale.setScalar((m==='fim'?.62:.9)+.05*Math.pow(Math.abs(sin(t*1.8)),8))
    veu.material.uniforms.a.value=livre?.30+.75*k:.10
  }}
}
