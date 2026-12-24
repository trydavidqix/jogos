import * as T from 'three'
import { criarPecas } from './pecas.js'
import { criarMata,malha } from './mata.js'
import { criarMultidao } from '../batalha/multidao.js'
import { criarEfeitos } from '../batalha/efeitos.js'
import { DEGRAUS, MAE, TRONCO, VAGAS, limitar } from './plano.js'
const {sin,cos,PI}=Math
function por(pai,p,x=0,y=0,z=0,k=1){
  pai.add(p.grupo);p.grupo.position.set(x,y,z);p.grupo.scale.setScalar(k);return p
}

function clima(cena){
  const pos=[]
  for(let i=0;i<1650;i++){
    const x=Math.random()*24-12,z=Math.random()*24-17,y=Math.random()*12
    pos.push(x,y,z,x+.041,y-.42,z+.05)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3).setUsage(T.StreamDrawUsage))
  const chuva=new T.LineSegments(geo,new T.LineBasicMaterial({transparent:true,opacity:.27,depthWrite:false,color:0xbbdeff}))
  cena.add(chuva)
  const raio=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;void main(){float a=sin(v.x*3.14159);gl_FragColor=vec4(1.,.84,.46,.068*a*a*sin(v.y*3.14159));}`})
  const raios=new T.Group();cena.add(raios)
  for(let i=0;i<43;i++){
    const m=malha(raios,new T.PlaneGeometry(.42+(i%6)*.52,25),raio,sin(i*3.86)*7-3,8,2-i*3)
    m.rotation.z=.72;m.castShadow=false
  }
  const musgo=new T.BufferGeometry(),pts=[]
  for(let i=0;i<400;i++)pts.push(Math.random()*28-14,Math.random()*7,Math.random()*30-25)
  musgo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  const luz=new T.Points(musgo,new T.PointsMaterial({color:0xffe69a,size:.034,transparent:true,opacity:.82,depthWrite:false}))
  cena.add(luz)
  return (t,dt,j)=>{
    const p=j.mov.pos
    const c=j.conforto
    chuva.geometry.setDrawRange(0,2*Math.round(1650*(c?.calmo?.15:(c?.elementos??100)/100)))
    chuva.material.color.setHex(j.usos?.[4]?0xffce65:0xbbdeff)
    chuva.visible=j.modo==='correio'
    raios.visible=!c?.calmo&&c?.brilho!==0&&!chuva.visible&&p.z> -125
    luz.visible=!c?.calmo&&!chuva.visible
    luz.position.set(.9*sin(t),.4*sin(t*.71),Math.floor(p.z/12)*12)
    if(j.usos?.[2]&&chuva.visible){luz.visible=true;luz.position.set(p.x,0,p.z)}
    if(!chuva.visible)return
    chuva.position.set(p.x,0,p.z)
    const a=geo.attributes.position
    for(let i=0;i<a.count;i+=2){
      let y=a.getY(i)-dt*13
      if(y<0)y+=12
      a.setY(i,y);a.setY(i+1,y-.42)
    }
    a.needsUpdate=true
  }
}
function veiculo(cena,f){
  const van=por(cena,f.furgao()),sentar=new T.Vector3()
  const carga=[0,1,2].map((n,i)=>por(van.carga[i],f.encomenda(n),0,0,0,1.24))
  return (t,dt,j,heroi)=>{
    const v=j.correio
    van.grupo.visible=j.modo==='correio'||j.modo==='chegada'
    if(!van.grupo.visible)return
    van.grupo.position.set(v.x,.02,v.z);van.grupo.rotation.y=v.rumo
    van.atualizar(t,dt,{corda:v.corda,volante:v.giro*1.6,roda:v.voltas/.28,lama:v.piso==='terra'?.18:.86,
      inclina:sin(v.voltas*4)*.06,suspensao:Math.abs(v.v)*sin(v.voltas*3)*.035})
    carga.forEach(({grupo:o},i)=>{
      o.visible=i<v.peso
      const u=v.caiu&&i===v.peso-1?Math.min(1,v.parada*2.7):0
      o.position.set(v.balanco*.18+u*1.44,.4*sin(PI*u)-u*.44+.033*Math.abs(sin(v.voltas*5)),-.5*u)
      o.rotation.z=v.balanco*(.72+i*.24)+u*PI*2
    })
    if(j.usos?.[1])carga.forEach(o=>o.grupo.rotation.y=t*1.35)
    if(j.modo==='correio'){
      van.assento.getWorldPosition(sentar)
      heroi.modelo.position.copy(sentar)
      heroi.modelo.position.y-=.245
      heroi.modelo.rotation.z=-v.giro*.086
    }
  }
}
function jardim(cena,f){
  const arvore=por(cena,f.salgueiro(),TRONCO.x-1.6,0,TRONCO.z,.86)
  arvore.grupo.rotation.y=.72
  const mae=por(cena,f.salgueiro(),MAE.x,0,MAE.z,1.27)
  const grupo=new T.Group();cena.add(grupo)
  const cog=DEGRAUS.map(({x,z,y},i)=>{
    const p=por(grupo,f.cogumelo(i,1),x,-.15,z)
    p.grupo.scale.set(.55,(y+.15)/1.02,.55)
    return p
  })
  const folhas=[],gotas=[]
  for(const l of [-1,1]){
    for(let i=0;i<18;i++){
      const p=por(grupo,f.capim(),l*(1.96+.18*sin(i*7)),0,-107-i*.439,.61+.43*sin(i*.82)**2)
      p.grupo.rotation.y=i*1.3
      folhas.push(p)
    }
    for(let i=0;i<4;i++){
      const p=por(grupo,f.gota(),l*(.79+.1*sin(i)),.024,-108.6-i*1.47+.36*l,.54+i*.082)
      const m=p.grupo.children[0].material
      m.transmission=.89;m.thickness=.62;m.ior=1.38;m.opacity=1
      gotas.push(p)
    }
  }
  return (t,dt,j)=>{
    const acordou=j.modo==='ponte'||j.emCombate||j.terminada
    arvore.atualizar(t,dt,{acordado:acordou?j.modo==='ponte'?limitar(j.etapa*1.6,0,1):1:0})
    mae.atualizar(t,dt,{acordado:(j.pisadas+j.abertura)*.25})
    grupo.visible=j.pequeno||j.modo==='correio'
    if(!grupo.visible)return
    folhas.forEach(o=>o.atualizar(t))
    gotas.forEach(o=>o.atualizar(t,dt,{toque:j.mov.noChao?0:.8}))
    cog.forEach((o,i)=>o.atualizar(t,dt,{pisado:j.degrau===i+1?.17:0}))
  }
}

function guardiao(cena,f,M){
  const cervo=por(cena,f.cervo()),o=cervo.grupo
  const anel=malha(cena,new T.RingGeometry(1.17,1.32,64).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xff4521}))
  const laco=new T.Group();cena.add(laco)
  for(const l of [-1,1]){
    const fita=malha(laco,new T.TorusGeometry(.24,.044,8,30),M.papelAceso,l*.22)
    fita.rotation.z=.43*l;fita.scale.y=.57
  }
  const reliquia=new T.Group();cena.add(reliquia)
  reliquia.position.set(1.1,.035,-157.4)
  const semente=malha(reliquia,new T.IcosahedronGeometry(.25,2),new T.MeshStandardMaterial({color:0xd37723,roughness:.36,emissive:0x5b2003}),0,.89)
  semente.scale.y=1.55
  const ouro=new T.MeshStandardMaterial({color:0xffcf61,metalness:.34,emissive:0x9f4d0d})
  for(let i=0;i<5;i++){
    const nervura=malha(semente,new T.TorusGeometry(.254,.012,6,36),ouro)
    nervura.scale.x=1;nervura.rotation.y=i*PI/5
  }
  for(const l of [-1,1]){
    const folha=malha(semente,new T.SphereGeometry(.129,12,8),0x92d839,l*.093,.275)
    folha.scale.set(1,.21,.53);folha.rotation.z=l*.51
    const mao=new T.Group();reliquia.add(mao);mao.position.x=l*.54;mao.rotation.x=-.72;mao.rotation.z=-.37*l
    malha(mao,new T.SphereGeometry(.21,16,10),ouro,0,.2).scale.set(.91,1,.28)
    for(let k=0;k<5;k++){
      const h=[.13,.24,.31,.26,.18][k]
      const dedo=malha(mao,new T.CapsuleGeometry(.041,h,4,8),ouro,l*(k-2)*.094,.3+h*.52)
      dedo.rotation.z=-l*(k-2)*.22
    }
  }
  return (t,dt,j)=>{
    const b=j.cervo,p=j.mov.pos
    const longe=j.modo==='batalha'||j.modo==='ponte'
    o.visible=longe||j.modo==='chegada'||j.emCombate||j.terminada
    const baixo=b.fase==='baixo'||b.fase==='respira'&&b.t<.36
    const k=j.modo==='chegada'?.57:.53
    o.position.set(longe?3.9:b.x,0,longe?-157:b.z-(j.emCombate&&j.modo!=='arco'?1.86:0))
    o.rotation.y=longe?-.31:j.modo==='arco'||j.terminada?.53:b.rumo
    o.scale.setScalar(k)
    const fases={aviso:'aviso',investida:'bate',baixo:'preso',respira:'sobe'}
    cervo.atualizar(t,dt,{fase:baixo?'preso':fases[b.fase],t:b.t/(b.fase==='aviso'?1.58:.59),solto:j.abertura,pisadas:j.pisadas,foco:p})
    anel.visible=j.modo==='cervo'&&b.fase!=='respira'
    if(anel.visible){
      const alvo=baixo?b:b.alvo
      anel.position.set(alvo.x,.045,alvo.z)
      anel.material.color.setHex(baixo?0x5effaa:0xff341f)
      anel.scale.setScalar(1+.068*sin(t*9))
    }
    laco.visible=o.visible&&j.abertura<.55
    laco.position.copy(o.position);laco.position.y=baixo?.78:1.55
    laco.position.x+=sin(o.rotation.y)*(baixo?2.45:1.21)
    laco.position.z+=cos(o.rotation.y)*(baixo?2.45:1.21)
    laco.scale.setScalar(Math.max(.01,1-1.8*j.abertura))
    laco.children.forEach((m,i)=>m.position.x=(i?1:-1)*(.22+j.abertura*3))
    reliquia.visible=j.abertura>.18;reliquia.scale.setScalar(Math.min(1,j.abertura*1.88))
    semente.position.y=.87+.1*sin(t*3);semente.rotation.y=t*1.5
  }
}

export function criarFloresta(cena,M){
  const f=criarPecas(T,M),mata=criarMata(cena,M)
  const tempo=clima(cena),van=veiculo(cena,f),mini=jardim(cena,f),cervo=guardiao(cena,f,M)
  const flor=new T.Group();cena.add(flor)
  const miolo=malha(flor,new T.SphereGeometry(.28,12,8),M.papelAceso)
  for(let i=0;i<8;i++){
    const a=PI*i/4
    malha(flor,new T.SphereGeometry(.22,10,8),0xff6688,sin(a)*.36,cos(a)*.36).scale.z=.54
  }
  const grupo=criarMultidao(cena,f.bichinho,Math.ceil(Math.max(...VAGAS)*1.36)),golpes=criarEfeitos(cena)
  return {get visiveis(){return grupo.visiveis},atualizar(t,dt,j,cam,heroi){
    mata(t,j);tempo(t,dt,j);van(t,dt,j,heroi);mini(t,dt,j);cervo(t,dt,j)
    flor.visible=j.modo==='batalha'
    flor.position.set(j.flor.x,.82,j.flor.z)
    flor.scale.setScalar(j.flor.aberta?1:.59)
    miolo.visible=!!j.flor.aberta
    grupo.atualizar(t,j.batalha,j.mov.pos,cam,j.naArena&&!j.batalha.foco)
    golpes(dt,j.batalha,j.mov.pos,j.conforto)
  }}
}
