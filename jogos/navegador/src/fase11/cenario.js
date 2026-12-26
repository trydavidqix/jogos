import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {criarArticulacao} from '../heroi/articula.js'
import {criarPecas} from './pecas.js'
import {malha} from '../fase7/mata.js'
import {criarMultidao} from '../batalha/multidao.js'
import {criarEfeitos} from '../batalha/efeitos.js'
import {criarChao,alturaVista,uTor,uCorTor,uT,uVento} from './chao.js'
import {criarPaisagem} from './paisagem.js'
import {criarMandibula} from './mandibula.js'
import {criarTornado} from './tornado.js'
import {criarPoeira} from './poeira.js'
import {criarMatsFase11} from './pecas/base11.js'
import {prepararFeneco,prepararCamelo,prepararLagarto} from './pecas/bichos.js'
import {Vida} from './vida.js'
import {CACA,CARRO,GUARDIAO,ARCO,LEVA,RELOGIO,ESPELHO,distancia,limitar,suave} from './plano.js'
const {sin,cos,PI}=Math
export const CORES=['#ffb52e','#2fd3c4','#ff6a8d'],NOMES=['Você','Duna','Faísca']
const cor3=CORES.map(c=>new T.Color(c))

function carros(cena,f,M,heroi,poeira){
  const corpo=criarArticulacao(heroi),v=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ')
  const bola=new T.SphereGeometry(1,18,14)
  const lista=[0,1,2].map(i=>{
    const c=f.carro(i?1:0),eixo=new T.Group();eixo.add(c.grupo);c.grupo.scale.setScalar(1.36);cena.add(eixo)
    if(i){ // Pilotos de pano: capuz, óculos e cachecol da cor da equipa.
      const b=new T.Group();b.position.copy(c.assento.position);c.assento.parent.add(b)
      const pano=new T.MeshStandardMaterial({color:cor3[i],roughness:.9}),couro=new T.MeshStandardMaterial({color:0x5b3a24,roughness:.7}),vidro=new T.MeshStandardMaterial({color:0x182026,roughness:.12,metalness:.4})
      malha(b,bola,couro,0,.2,0).scale.set(.23,.3,.19)
      malha(b,bola,pano,0,.62,.02).scale.set(.235,.25,.235)
      malha(b,new T.ConeGeometry(.16,.36,14),pano,0,.86,-.09).rotation.x=-.75
      malha(b,new T.TorusGeometry(.18,.06,9,22),pano,0,.42,0).rotation.x=PI/2
      const cauda=malha(b,new T.BoxGeometry(.13,.035,.62),pano,.07,.44,-.45);cauda.rotation.x=.2
      for(const l of [-1,1])malha(b,bola,vidro,l*.09,.65,.2).scale.set(.075,.08,.05)
    }
    // Bandeirola na antena para se reconhecer ao longe.
    const h=new T.Group();h.position.set(-.5,.6,-.75);c.grupo.add(h)
    malha(h,new T.CylinderGeometry(.012,.018,1.9,6),M.metal,0,.95,0)
    const pano=malha(h,new T.PlaneGeometry(.52,.3,8,3),new T.MeshStandardMaterial({color:cor3[i],emissive:cor3[i],emissiveIntensity:.35,side:T.DoubleSide,roughness:.9}),0,1.72,-.27);pano.rotation.y=PI/2
    return {...c,eixo,pano,y:0,normal:new T.Quaternion(),vy:0,mola:0}
  })
  // Marcas de pneu: duas fitas que se apagam com o tempo.
  const N=150,fita=new T.BufferGeometry(),pp=new Float32Array(N*4*3),al=new Float32Array(N*4),ix=[]
  for(let i=0;i<N-1;i++)for(const l of [0,2]){const a=i*4+l,b=a+4;ix.push(a,b,a+1,a+1,b,b+1)}
  fita.setAttribute('position',new T.BufferAttribute(pp,3).setUsage(T.DynamicDrawUsage));fita.setAttribute('al',new T.BufferAttribute(al,1).setUsage(T.DynamicDrawUsage));fita.setIndex(ix)
  const trilho=new T.Mesh(fita,new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,side:T.DoubleSide,
    vertexShader:'attribute float al;varying float a;void main(){a=al;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float a;void main(){gl_FragColor=vec4(.20,.095,.045,a*.5);}'}))
  trilho.frustumCulled=false;trilho.renderOrder=1;cena.add(trilho)
  const pontos=[];let ultimo={x:1e9,z:0},conta=0
  function assentar(c,s,dt,t,i){
    const caca=s!==null
    c.eixo.visible=true
    const x=caca?s.x:CARRO.x+(i?i*2-3:0)*2.3,z=caca?s.z:CARRO.z-(i?1.2:0),ang=caca?s.ang:PI,ar=s?.ar??0
    const chao=alturaVista(x,z),y=caca?Math.max(s.y??chao,s.fase==='levado'?-99:chao-.05):chao
    const si=sin(ang),co=cos(ang),L=.8
    if(ar>.02||s?.fase==='levado'){
      if(s.fase==='levado')e.set(t*3.1,ang+t*2.2,t*2.3);else e.set(.10*Math.sign(ar)-.12*Math.min(1,ar),ang,0)
    }else e.set(-Math.atan((alturaVista(x+si*L,z+co*L)-alturaVista(x-si*L,z-co*L))/(2*L)),ang,Math.atan((alturaVista(x+co*L,z-si*L)-alturaVista(x-co*L,z+si*L))/(2*L)))
    q.setFromEuler(e);c.eixo.quaternion.slerp(q,1-Math.exp(-dt*(s?.fase==='levado'?20:13)))
    // Suspensão: a caixa assenta depois das rodas.
    const acel=(y-c.y)/Math.max(dt,.001);c.mola+=(acel-c.vy)*.012;c.vy=acel;c.y=y;c.mola*=Math.exp(-dt*9)
    c.eixo.position.set(x,y,z)
    c.atualizar(t,dt,{velocidade:s?.v??0,vira:s?.vira??0,inclina:{x:limitar(c.mola*3,-.8,.8),z:s?.inclina??0}})
    const p=c.pano.geometry.attributes.position,f=Math.abs(s?.v??1)
    for(let k=0;k<p.count;k++){const u=.5-p.getX(k)/.52;p.setZ(k,.07*u*sin(t*(5+f*.7)-u*6))}
    p.needsUpdate=true
    if(caca&&dt>0&&ar<=.02&&s.fase!=='levado'&&Math.abs(s.v)>3){
      const derrapa=Math.abs(s.vira??0)*Math.abs(s.v)
      if(Math.random()<dt*(18+derrapa*3))for(const l of [-1,1])if(Math.random()<.6)
        poeira.soltar(x-si*.8+co*l*.9,chao+.2,z-co*1.1-si*l*.9,-si*s.v*.12+co*l*derrapa*.05,.8+Math.random(),-co*s.v*.12,.42+Math.random()*.4+derrapa*.012,.95,.36)
    }
  }
  return {restaurar:corpo.restaurar,limpar(){pontos.length=0},
    animar(t,dt,j){
      const m=j.modo,mostra=m==='oasis'||m==='caca'
      lista.forEach((c,i)=>{c.eixo.visible=mostra;if(mostra)assentar(c,m==='caca'?(i?j.caca.rivais[i-1]:j.caca):null,dt,t,i)})
      trilho.visible=m==='caca'
      if(m!=='caca'){pontos.length=0;return}
      const c=j.caca,si=sin(c.ang),co=cos(c.ang)
      if(dt>0&&Math.hypot(c.x-ultimo.x,c.z-ultimo.z)>.55){
        const salto=Math.hypot(c.x-ultimo.x,c.z-ultimo.z)>4
        ultimo={x:c.x,z:c.z};pontos.push([c.x-si*.7,c.z-co*.7,co,-si,(c.ar>.02||salto||c.fase==='levado')?0:1]);if(pontos.length>N)pontos.shift()
      }
      pontos.forEach(([x,z,a,b,f],i)=>[-1.04,-.74,.74,1.04].forEach((l,k)=>{const n=(i*4+k)*3,X=x+a*l,Z=z+b*l;pp[n]=X;pp[n+1]=alturaVista(X,Z)+.035;pp[n+2]=Z;al[i*4+k]=f*i/pontos.length}))
      fita.setDrawRange(0,Math.max(0,pontos.length-1)*12);fita.attributes.position.needsUpdate=fita.attributes.al.needsUpdate=true
      // O menino ao volante.
      corpo.guardar()
      lista[0].eixo.updateMatrixWorld(true);lista[0].assento.getWorldPosition(v);lista[0].assento.getWorldQuaternion(q)
      heroi.modelo.quaternion.copy(q);heroi.modelo.position.copy(v).add(new T.Vector3(0,-.60,.06).applyQuaternion(q))
      const vira=c.vira??0,festa=c.fase==='levado'
      corpo.inclinar(corpo.tronco,festa?-.1:.12,0,-vira*.13);corpo.inclinar(corpo.pescoco,-.08,-vira*.35,0)
      for(const {s,braco,manga,cotovelo,coxa,joelho} of corpo.lados){
        corpo.apontar(braco,s*(festa?.7:.35),festa?1:-.42,festa?.1:.85,1,manga);corpo.apontar(cotovelo,s*(festa?.3:-.12),festa?1:.16+s*vira*.3,festa?.1:1,1)
        corpo.apontar(coxa,s*.32,-.18,.95,1);corpo.apontar(joelho,s*.06,-.8,.55,1)
      }
    }}
}
function guardioes(cena,f,M,croc){
  const relogio=f.relogioSol(),espelho=f.espelho(),bola=new T.SphereGeometry(1,24,16)
  cena.add(croc.grupo,relogio.grupo,espelho.grupo)
  croc.grupo.position.set(GUARDIAO.x,0,GUARDIAO.z-1.2)
  relogio.grupo.position.set(0,0,RELOGIO.z-3.1);relogio.grupo.scale.setScalar(1.25)
  espelho.grupo.position.set(0,0,ESPELHO.z-3.4);espelho.grupo.scale.setScalar(1.35)
  const vigia=new T.Group();cena.add(vigia)
  const areia=new T.MeshStandardMaterial({color:0xe0a25a,emissive:0x7a3b10,emissiveIntensity:.5,roughness:.6})
  malha(vigia,bola,areia).scale.set(.8,.95,.72)
  const olhos=[-1,1].map(l=>{malha(vigia,bola,areia,l*.74,.3,0).scale.set(.3,.5,.16);const o=malha(vigia,bola,M.papelAceso,l*.27,.1,.66);o.scale.set(.1,.19,.06);return o})
  const coroa=malha(vigia,new T.TorusGeometry(.61,.045,8,36),M.papelAceso,0,1.18);coroa.rotation.x=PI/2
  const aro=new T.Mesh(new T.TorusGeometry(1.7,.085,9,64),new T.MeshBasicMaterial());cena.add(aro)
  // O eco vê-se: anéis que saem da boca e voltam.
  const ecos=Array.from({length:4},()=>{const m=new T.Mesh(new T.TorusGeometry(1,.02,6,56),new T.MeshBasicMaterial({color:0xffd79a,transparent:true,depthWrite:false}));cena.add(m);return m})
  const olho=new T.Group();cena.add(olho)
  malha(olho,bola,new T.MeshPhysicalMaterial({color:0xff9a1f,emissive:0xb8480a,emissiveIntensity:.9,roughness:.1,clearcoat:1})).scale.setScalar(.24)
  malha(olho,bola,new T.MeshStandardMaterial({color:0x2a1204,roughness:.2}),0,0,.19).scale.set(.045,.19,.07)
  const veu=new T.Mesh(new T.PlaneGeometry(3.6,4.2),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{t:{value:0},a:{value:0}},
    vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 q;uniform float t,a;void main(){float w=sin(q.y*13.+t*1.4+3.*sin(q.x*5.+t*.7))*.5+.5;float b=smoothstep(0.,.18,q.x)*smoothstep(1.,.82,q.x)*smoothstep(0.,.1,q.y)*smoothstep(1.,.8,q.y);gl_FragColor=vec4(mix(vec3(1.1,.55,.2),vec3(1.5,1.1,.6),w),a*b*(.25+.45*w));}'}))
  veu.position.set(ARCO.x,2.15,ARCO.z);cena.add(veu)
  return (t,dt,j)=>{
    const m=j.modo,g=j.guardiao,aberto=g.fase==='aberto',perto=['batalha','vigia','mandibula','arco','fim'].includes(m)
    croc.grupo.visible=perto||m==='espelho'
    const u=limitar(g.t/Math.max(.1,j.duracao??1),0,1)
    const sai=m==='fim'?1:m==='arco'?suave((j.etapa-2.2)/2.6):0,anda=m==='arco'&&sai>.01&&sai<.99
    croc.grupo.position.x=-5.2*sai
    croc.grupo.rotation.y=anda?-PI/2*Math.min(1,(1-sai)*4):sai?.5:0
    croc.atualizar(t,dt,{fase:m==='mandibula'?g.fase==='descanso'?'bate':'aviso':sai?'solto':'dorme',andando:anda,bate:u,travas:m==='arco'||m==='fim'?3:j.travas})
    vigia.visible=m==='vigia'
    const base=j.mov.pos.z-5
    vigia.position.set(0,1.9+.19*sin(t*3),base);vigia.rotation.y=.27*sin(t);for(const o of olhos)o.scale.y=aberto?.21:.035
    aro.visible=m==='mandibula'||m==='vigia'
    if(m==='vigia')aro.position.set(0,1.9,base);else aro.position.set(0,1.6,GUARDIAO.z+3.6)
    aro.scale.setScalar(aberto?1+.05*sin(t*9):1.25-.25*u);aro.material.color.set(aberto?0x32ffb5:0xff993a)
    ecos.forEach((o,i)=>{
      o.visible=m==='mandibula'&&g.fase==='aviso'||m==='ponte'&&(j.vao?.y??0)<=0&&i<2
      const k=(t*.55+i/4)%1
      if(m==='ponte'){o.position.set(0,.5,j.mov.pos.z-2-k*9);o.scale.setScalar(.4+k*1.3)}
      else{o.position.set(0,1.3,GUARDIAO.z+5+k*5.5);o.scale.setScalar(.5+k*1.8)}
      o.material.opacity=.7*(1-k)*Math.min(1,k*6)
    })
    relogio.grupo.visible=['caca','relogio','ponte'].includes(m)
    relogio.atualizar(t,dt,{angulo:m==='ponte'?.8:t*.22,luz:.75,certo:m==='ponte'?1:0})
    espelho.grupo.visible=['ponte','espelho','batalha'].includes(m)
    espelho.atualizar(t,dt,{angulo:m==='batalha'?.55:.55*sin(t*.5),luz:m==='batalha'?1:.35,origem:PI*.75})
    olho.visible=m==='arco'||m==='fim';olho.position.set(m==='fim'?-1.15:.9,1.6+.14*sin(t*2.3),ARCO.z+(m==='fim'?.6:2.6));olho.rotation.y=t*.9
    veu.visible=perto;veu.material.uniforms.t.value=t;veu.material.uniforms.a.value=m==='arco'?j.abertura:m==='fim'?1:.12
  }
}
// Bichos com vontade própria no oásis e no fim da viagem.
function bichos(cena,M,ave){
  const m=criarMatsFase11(T,M),fab={feneco:prepararFeneco(T,m),camelo:prepararCamelo(T,m),lagarto:prepararLagarto(T,m)}
  const vida=new Vida(1107,[
    {tipo:'feneco',x:-3,z:7,raio:3.4},{tipo:'feneco',x:-2.2,z:5,raio:3.4},{tipo:'camelo',x:5.4,z:2.2,raio:2.2},{tipo:'camelo',x:-6.2,z:.2,raio:2},
    {tipo:'lagarto',x:3.6,z:9.4,raio:2.6},
    {tipo:'feneco',x:3.4,z:-364,raio:3},{tipo:'lagarto',x:-3.6,z:-419,raio:2.2},{tipo:'feneco',x:-3.2,z:-468,raio:3}],alturaVista)
  const pecas=vida.bichos.map(b=>{const p=fab[b.tipo]();cena.add(p.grupo);return p})
  const eu={x:0,z:0,v:0,acena:false}
  // O falcão já aprovado, a planar sobre o oásis e o arco.
  const voo=new T.Group(),mix=new T.AnimationMixer(ave.scene),cx=new T.Box3().setFromObject(ave.scene).getSize(new T.Vector3())
  ave.scene.scale.multiplyScalar(1.5/Math.max(cx.x,cx.y,cx.z));ave.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false}})
  voo.add(ave.scene);cena.add(voo);mix.clipAction(ave.animations[0]).play()
  return {vida,animar(t,dt,j){
    const longe=j.modo==='caca',a=t*.42,cz=j.mov.pos.z-9
    voo.visible=!longe;voo.position.set(8*sin(a),5.6+sin(t*.7),cz+7*cos(a));voo.rotation.set(0,a+PI/2,-.3,'YXZ');mix.update(dt)
    Object.assign(eu,{x:j.mov.pos.x,z:j.mov.pos.z,v:j.mov.velocidade})
    if(dt>0)vida.passo(dt,eu)
    vida.bichos.forEach((b,i)=>{
      const g=pecas[i].grupo;g.visible=j.modo!=='caca'&&Math.abs(b.z-eu.z)<46
      if(!g.visible)return
      g.position.set(b.x,b.y,b.z);g.rotation.y=b.ang;pecas[i].atualizar(t,dt,b)
    })
  }}
}
export async function criarCenario(cena,M,heroi){
  const tl=new T.TextureLoader(),areia=await tl.loadAsync('mapa/materiais/areia_cor.jpg')
  areia.colorSpace=T.SRGBColorSpace;areia.wrapS=areia.wrapT=T.RepeatWrapping;areia.anisotropy=8
  const f=criarPecas(T,M),chao=criarChao(cena,{areia,rocha:M.tx.rocha,rochaN:M.tx.rochaN})
  const pais=criarPaisagem(cena,M,f,chao),poeira=criarPoeira(cena),tornado=criarTornado(cena,f)
  const frota=carros(cena,f,M,heroi,poeira),guarda=guardioes(cena,f,M,await criarMandibula())
  const fauna=bichos(cena,M,await new GLTFLoader().loadAsync('bichos/falcao.glb'))
  const multidao=criarMultidao(cena,f.vespa,390),golpes=criarEfeitos(cena)
  // Sondas plantadas: tripé de latão com luz que pisca na cor de quem a deixou.
  const sondas=[0,1,2].map(i=>{
    const g=new T.Group();g.visible=false;cena.add(g)
    for(let k=0;k<3;k++){const p=malha(g,new T.CylinderGeometry(.03,.045,1.15,7),M.metal,.24*cos(k*2.09),.5,.24*sin(k*2.09));p.rotation.set(-.42*sin(k*2.09),0,.42*cos(k*2.09))}
    malha(g,new T.SphereGeometry(.26,18,12),new T.MeshStandardMaterial({color:0xc9b18a,roughness:.4,metalness:.6}),0,1.12,0)
    const luz=malha(g,new T.SphereGeometry(.13,14,10),new T.MeshBasicMaterial({color:cor3[i]}),0,1.46,0)
    const feixe=malha(g,new T.CylinderGeometry(.015,.045,7,8,1,true),new T.MeshBasicMaterial({color:cor3[i],transparent:true,opacity:.4,depthWrite:false}),0,5,0);feixe.castShadow=false
    g.userData={luz,feixe};return g
  })
  let antes=[0,0,0]
  const parado={x:CACA.x,z:CACA.z-35,forca:1},cor=new T.Color()
  return {poeira,fauna,restaurar:frota.restaurar,get visiveis(){return multidao.visiveis},atualizar(t,dt,j,cam){
    uT.value=t
    const c=j.caca,caca=j.modo==='caca',tor=caca?c.tornado:parado
    const d=caca?[c,...c.rivais].map(o=>distancia(o,tor)):[99,99,99],lider=d.indexOf(Math.min(...d))
    cor.copy(cor3[caca?lider:0])
    uTor.value.set(tor.x,tor.z,caca?1:.35,LEVA);uCorTor.value.lerp(cor,Math.min(1,dt*4))
    uVento.value.set(caca?tor.x-c.x:-.6,caca?tor.z-c.z:-1)
    pais(t)
    if(caca)[c,...c.rivais].forEach((o,i)=>{
      const pl=o.planta||0
      if(pl&&!antes[i]){sondas[i].position.set(o.x,alturaVista(o.x,o.z),o.z);sondas[i].visible=true;for(let k=0;k<14;k++)poeira.soltar(o.x,sondas[i].position.y+.2,o.z,3*sin(k*.45),1.5,3*cos(k*.45),.5,.8,.4)}
      if(!pl)sondas[i].visible=false
      antes[i]=pl
      sondas[i].userData.luz.scale.setScalar(.8+.5*Math.max(0,sin(t*7)));sondas[i].userData.feixe.material.opacity=.22+.2*sin(t*7)
    });else{antes=[0,0,0];for(const s of sondas)s.visible=false}
    frota.animar(t,dt,j);guarda(t,dt,j);fauna.animar(t,dt,j)
    tornado.atualizar(t,dt,tor,cor,poeira,['oasis','caca','relogio'].includes(j.modo),caca)
    // Areia solta a passar pela câmara; nos golpes do Mandíbula, o chão responde.
    if(dt>0&&!j.conforto?.calmo&&caca&&Math.random()<dt*20){const q=cam.position,a=Math.random()*6.28;poeira.soltar(q.x+sin(a)*9,alturaVista(q.x,q.z)+.5+Math.random()*2,q.z+cos(a)*9,(tor.x-q.x)*.12,.4,(tor.z-q.z)*.12,2,1.2,.13)}
    if(j.modo==='mandibula'&&j.eventos.some(e=>e==='trava'||e==='escapou'))for(let k=0;k<26;k++)poeira.soltar(3*sin(k),.3,GUARDIAO.z+4+2*cos(k),6*sin(k),1.6,6*cos(k),1,1.3,.5)
    poeira.atualizar(dt,cena.fog.color)
    multidao.atualizar(t,j.batalha,j.mov.pos,cam,j.modo==='batalha'&&!j.batalha.foco)
    golpes(dt,j.batalha,j.mov.pos,j.conforto)
  }}
}
