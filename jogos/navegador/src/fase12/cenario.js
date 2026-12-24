import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {criarPecas} from './pecas.js'
import {criarMultidao} from '../batalha/multidao.js'
import {criarEfeitos} from '../batalha/efeitos.js'
import {criarPaisagem,alturaVista} from './paisagem.js'
import {criarLousa} from './lousa.js'
import {criarAbismo} from './abismo.js'
import {QUADROS,CAVALETE,GIZES,GIZ,limitar,suave} from './plano.js'
const {sin,cos,PI}=Math
export const CORES=['#ffd23f','#58c8ff','#ff7fb0']
function galeria(cena,f){
  const g=new T.Group();cena.add(g)
  const molduras=QUADROS.map((q,i)=>{const m=f.moldura(i+1);m.grupo.position.set(q.x,0,q.z);m.grupo.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});g.add(m.grupo);return m})
  const cav=f.cavalete();cav.grupo.position.set(CAVALETE.x,0,CAVALETE.z);cav.grupo.rotation.y=-.45;cav.grupo.scale.setScalar(1.12);g.add(cav.grupo)
  const aro=new T.Mesh(new T.TorusGeometry(.62,.035,8,48).rotateX(PI/2),new T.MeshBasicMaterial({color:0xffe08a}));aro.position.set(CAVALETE.x,.06,CAVALETE.z+.9);g.add(aro)
  // Giz perdido: a única cor que não é da pintura, com um halo que chama.
  const gizes=GIZES.map((p,i)=>{
    const n=new T.Group(),k=f.gizGrande(i);n.add(k.grupo);k.grupo.scale.setScalar(1.35)
    k.grupo.traverse(o=>{if(o.isMesh){o.material=new T.MeshStandardMaterial({color:CORES[i],emissive:CORES[i],emissiveIntensity:.55,roughness:.7});o.castShadow=true}})
    const halo=new T.Mesh(new T.TorusGeometry(.46,.03,8,40).rotateX(PI/2),new T.MeshBasicMaterial({color:CORES[i]}));n.add(halo)
    const base=alturaVista(p.x,p.z);n.position.set(p.x,base,p.z);g.add(n);return {n,k,halo,base}
  })
  const cada=[1,0,0,0]
  return {grupo:g,cada,atualizar(t,dt,j){
    g.visible=j.modo==='galeria';if(!g.visible)return
    molduras.forEach((m,i)=>{cada[i]+=((j.aberto(i)?1:0)-cada[i])*(1-Math.exp(-dt*2.2));m.atualizar(t,dt,{aberta:cada[i]});m.grupo.visible=Math.abs(j.mov.pos.z-QUADROS[i].z)<120})
    aro.visible=!j.quadroAberto&&j.mov.pos.z<-14;aro.scale.setScalar(1+.08*sin(t*3))
    gizes.forEach(({n,k,halo,base},i)=>{n.visible=!j.gizes[i];k.atualizar?.(t,dt,{});k.grupo.position.y=.75+.12*sin(t*2+i);k.grupo.rotation.set(.35,t*1.3,.2);halo.position.y=.12;halo.scale.setScalar(.85+.25*sin(t*2.4+i))})
  }}
}
function vigia(cena,modelo){
  // Espírito vigia: o mesmo da campanha.
  const n=new T.Group(),mix=new T.AnimationMixer(modelo.scene),s=new T.Box3().setFromObject(modelo.scene).getSize(new T.Vector3());modelo.scene.scale.multiplyScalar(2.3/s.y);n.add(modelo.scene);cena.add(n);mix.clipAction(modelo.animations[0]).play()
  const corpo=[];modelo.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false;corpo.push(o.material);o.material.userData.e=o.material.emissiveIntensity}})
  const aro=new T.Mesh(new T.TorusGeometry(1.55,.07,9,64),new T.MeshBasicMaterial());cena.add(aro)
  return (t,dt,j)=>{
    const on=j.modo==='vigia',ab=j.guardiao.fase==='aberto',u=limitar(j.guardiao.t/Math.max(.1,j.duracao),0,1);n.visible=on;aro.visible=on||j.modo==='infera'
    if(on){mix.update(dt);n.position.set(0,.35+.14*sin(t*2.2),j.mov.pos.z-5);n.rotation.y=.2*sin(t);for(const m of corpo)m.emissiveIntensity=m.userData.e*(ab?1:.4);aro.position.set(0,1.6,j.mov.pos.z-4.4)}
    else if(aro.visible)aro.position.set([-1.5,0,1.5][Math.min(2,j.travas)],[1.35,1.55,1.35][Math.min(2,j.travas)],-601.75)
    aro.scale.setScalar((on?1:.62)*(ab?1+.05*sin(t*9):1.25-.25*u));aro.material.color.set(ab?0x32ffb5:0xff993a)
  }
}
export async function criarCenario(cena,M){
  const f=criarPecas(T,M),gl=new GLTFLoader(),espirito=await gl.loadAsync('bichos/espirito.glb')
  const pais=criarPaisagem(cena,f),quadros=galeria(cena,f),lousa=criarLousa(cena),abismo=await criarAbismo(cena,M,f),guarda=vigia(cena,espirito)
  const multidao=criarMultidao(cena,f.sombra,390),golpes=criarEfeitos(cena);let ax=-15,bate=0
  return {quadros,abismo,lousa,get apagador(){return ax},get visiveis(){return multidao.visiveis},aberto:(j,i)=>j.aberto(i),atualizar(t,dt,j,cam){
    pais.atualizar(t,dt,j);quadros.atualizar(t,dt,j);lousa.atualizar(t,dt,j);abismo.atualizar(t,dt,j);guarda(t,dt,j)
    const c=j.modo==='giz',q=j.giz
    if(c){
      // A imagem junta-o ao menino, para se ver sempre o feltro a chegar.
      const alvo=q.fase==='apagado'?ax+dt*7:q.s-1.3-.30*Math.max(0,q.s-q.apagador);ax=Math.abs(alvo-ax)>7||j.eventos.includes('giz')?alvo:ax+(alvo-ax)*(1-Math.exp(-dt*9))
      const perto=limitar(1-(q.s-q.apagador)/11,0,1),esfrega=.40*sin(t*8.5)
      bate=j.eventos.includes('quebrou')?1:Math.max(0,bate-dt*1.8)
      lousa.feltro(t,ax+esfrega-1.6,perto,bate,sin(t*8.5))
      if(dt>0)for(let k=0;k<2;k++)if(Math.random()<dt*26)lousa.soltar(ax-.5+Math.random()*1.6,.15+Math.random()*2.2,-1.5+Math.random()*2.4,.8+Math.random()*1.8)
    }
    multidao.atualizar(t,j.batalha,j.mov.pos,cam,j.modo==='batalha'&&!j.batalha.foco);golpes(dt,j.batalha,j.mov.pos,j.conforto)
  }}
}
