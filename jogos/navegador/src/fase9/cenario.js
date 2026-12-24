import * as T from 'three'
import {criarPecas} from './pecas.js'
import {trechos,OBJETOS,altura,suave,limitar} from './plano.js'
import {posicao} from './camera.js'
import {fundo,vale,criarOficina} from './paisagem.js'
import {criarMultidao} from '../batalha/multidao.js'
import {criarEfeitos} from '../batalha/efeitos.js'

function miniatura(g,f){
  const of=criarOficina(g),{por,caixa,peca,r}=of
  fundo(of,true)
  const mel=0xe39146
  caixa(0x9cbacc,0,-.55,-119,55,1.08,64)
  for(let i=0;i<33;i++)caixa(i%2?0x8e4c31:0x9c5e42,0,-.42,9-i*3,45,.8,2.96)
  const casa=peca(f.cabana(),-12,0,-21,3.8,Math.PI/2)
  casa.grupo.position.x=-20
  for(const l of [-1,1]){
    for(let i=0;i<11;i++)caixa(i%2?0x5c3122:0x70412a,19*l,i*2.35,-39,1,2.33,104)
    for(let i=0;i<8;i++){
      const z=4-12*i
      caixa(0x482325,18.3*l,12,z,1.2,25,1.3)
      if(i%2){
        for(let a=0;a<2;a++)for(let b=0;b<2;b++)
          caixa(0x9fccf4,18.29*l,9+4*a,z+3.7+4*b,1,3.65,3.65,0,0,0,0x71a4d5)
      }
    }
    for(let i=0;i<12;i++)caixa(i%2?0x673121:0x7d492c,l*12.7,i*2,-84,17.4,1.98,.8)
    caixa(0x422337,l*4.4,6,-83.9,1,12,2)
  }
  caixa(0x613326,0,16,-84,10,9,1)
  for(let i=0;i<12;i++)caixa(i%2?0xa1643e:0x9c5e35,0,5.47,6.1-i*3,26,1.06,2.99)
  for(let i=0;i<7;i++){
    const livro=peca(f.objeto('livro'),0,i,-38.5)
    livro.grupo.scale.set(3.64,1/.9,4.35)
  }
  for(const [a,b,y,h,n] of trechos){
    if(n==='Mesa'||n==='Livros'||n==='Quintal')continue
    const l=Math.hypot(b-a,h-y),ang=Math.atan2(h-y,b-a)
    const w=n==='Tapete'?10:6.4
    caixa(n==='Tapete'?0xac3231:n==='Régua'?0xe2ad69:0xa9613b,0,(y+h)/2-.11,-(a+b)/2,w,.22,l+.06,ang)
    for(let i=0;i<b-a;i++)for(const lado of [-1,1]){
      const z=a+i+.42
      caixa(n==='Régua'?0x4c3025:0xffbf55,(w*.5-.38)*lado,altura(z)+.014,-z,i%2?.35:.62,.023,n==='Tapete'?.32:.08,ang)
      if(n==='Tapete')caixa(0xfde5a8,lado*3.82,.15,-z,.55,.02,.55,0,.785)
    }
  }
  for(const [nome,x,z,k] of [['caneca',-7,5,3.3],['mapa',6,11,1.9],['luva',-7,17,2.7],['colher',7,21,2.25],['novelo',-7.8,25,3],['caneca',6,67,2.1],['luva',-10,74,3.4],['dado',8,78,3],['caneca',-7,97,2.4]]){
    peca(f.objeto(nome),x,z<27?6:0,-z,k,.4)
  }
  const obs=OBJETOS.map(o=>peca(f.objeto(o.tipo),o.x,altura(o.s),-o.s,o.tipo==='lapis'?.9:1,o.tipo==='lapis'?Math.PI/2:.23))
  for(let i=0;i<20;i++)por('bola',0xb7d2ef,(i%2?1:-1)*(4+3*r()),-.3,-90-r()*34,2,1.4,2.5)
  for(let i=0;i<14;i++){
    const z=5+i*5.7
    for(const l of [-1,1])por('bola',mel,l*2.96,altura(z)+.2,-z,.12,.17,.12,0,0,0,0xff920e)
  }
  // Vigas no teto e luz de cobre sobre a bancada.
  caixa(0x592f24,0,22,-39,40,.48,100)
  for(let i=0;i<7;i++){
    caixa(0x41211b,0,19,-i*13,39,1.3,1.5)
    por('poste',0x56372c,0,16.9,-i*13,.16,4,.16)
    por('pico',0xac5731,0,14.4,-i*13,2.1,1.3,2.1)
    por('bola',mel,0,13.92,-i*13,1.12,.56,1.12,0,0,0,0xffa429)
  }
  of.fechar()
  // Cesta suspensa de resgate. O cabo vai do gancho ao cesto.
  const suporte=new T.Group()
  g.add(suporte)
  const base=criarOficina(suporte)
  base.por('poste',0xb95429,0,0,0,.68,.14,.68)
  for(const l of [-1,1]){
    base.por('poste',0xffc460,.30*l,.84,0,.033,1.8,.033,0,0,l*.36)
  }
  base.fechar()
  const linha=new T.Mesh(new T.CylinderGeometry(.036,.036,1,8),new T.MeshStandardMaterial({color:0x9b6224}))
  g.add(linha)
  const a=new T.Vector3(),b=new T.Vector3(),up=new T.Vector3(0,1,0)
  const rot=new T.Quaternion(),pai=new T.Quaternion(),dir=new T.Vector3(),alvo=new T.Vector3(),de=new T.Vector3()
  function segurar(h,l,ponto){
    ponto.getWorldPosition(alvo)
    const mao=h.ossos('mao'+l)
    const braco=h.ossos('braco'+l),ante=h.ossos('antebraco'+l)
    for(let i=0;i<3;i++)for(const osso of [ante,braco]){
      osso.getWorldPosition(a)
      mao.getWorldPosition(de).sub(a).normalize()
      dir.subVectors(alvo,a).normalize()
      osso.parent.getWorldQuaternion(pai).invert()
      rot.setFromUnitVectors(de.applyQuaternion(pai),dir.applyQuaternion(pai))
      osso.quaternion.premultiply(rot)
    }
  }
  const trote=peca(f.trotinete(),0,6,0,1,Math.PI)
  const heli=peca(f.helicoptero(),0,1,-114,1.15,.85)
  return (t,dt,j,heroi)=>{
    const q=j.patim,v=j.modo==='voo',u=posicao(j),p=trote.grupo
    const delta=altura(q.s+.42)-altura(q.s-.42)
    p.position.set(q.x,altura(q.s)+q.y,-q.s)
    p.rotation.set(Math.atan2(delta,.84),Math.PI-.09*q.dx,0,'XYZ')
    trote.atualizar(t,dt,{guiador:-q.dx/4,roda:q.s*6,inclina:-q.dx*.26,travao:q.v<.5?1:0})
    const levantar=v?suave((j.etapa-1.6)/3.7):0
    const h=heli.grupo
    h.position.set(-.42,2.12+levantar*5+.06*Math.sin(t*2),v?-111.5-levantar*9-3.1*(1-suave(j.etapa/1.5)):-114.6)
    heli.atualizar(t,dt,{helice:t*30,corda:1,inclina:.13})
    heroi.modelo.position.set(u.x,u.y+.25,u.z)
    heroi.modelo.rotation.set(v?0:p.rotation.x,Math.PI-.09*q.dx,0,'XYZ')
    if(!v){
      trote.pes.getWorldPosition(heroi.modelo.position)
      heroi.modelo.position.z-=.105
      segurar(heroi,'E',trote.maoEsq)
      segurar(heroi,'D',trote.maoDir)
    }
    const embarque=v?suave(j.etapa/1.55):0
    suporte.position.set(0,u.y+.18,v?u.z-3.1*(1-embarque):-114.1)
    if(!v)suporte.position.y=.18
    suporte.rotation.y=-.82
    heli.gancho.getWorldPosition(a)
    b.copy(suporte.position);b.y+=1.67
    linha.position.lerpVectors(a,b,.5)
    linha.scale.y=a.distanceTo(b)
    linha.quaternion.setFromUnitVectors(up,a.sub(b).normalize())
    obs.forEach((g,i)=>{g.grupo.visible=i>=q.passou||q.s-OBJETOS[i].s<.1})
    casa.atualizar(t)
  }
}
export function criarCenario(cena,mats){
  const f=criarPecas(T,mats),sala=new T.Group(),mini=new T.Group()
  cena.add(sala,mini)
  const ambiente=vale(sala,f),brinquedos=miniatura(mini,f)
  const lobo=f.lobo()
  const multidao=criarMultidao(sala,f.floco,390),golpes=criarEfeitos(sala)
  const anel=new T.Mesh(new T.RingGeometry(.88,1.06,64).rotateX(-Math.PI/2),new T.MeshBasicMaterial())
  sala.add(lobo.grupo,anel)
  const pts=new Float32Array(4200)
  for(let i=0;i<pts.length;i++)pts[i]=Math.sin(i*53.61+Math.cos(i)*20)*14
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(pts,3))
  const neve=new T.Points(geo,new T.PointsMaterial({color:0xe1f8ff,size:.043,transparent:true,opacity:.65,depthWrite:false}))
  cena.add(neve)
  return {get visiveis(){return multidao.visiveis},atualizar(t,dt,j,cam,heroi){
    mini.visible=j.modo==='mini'||j.modo==='voo';sala.visible=!mini.visible
    if(mini.visible)brinquedos(t,dt,j,heroi)
    else{
      ambiente(t,dt,j)
      const b=j.lobo,o=lobo.grupo,u=j.abertura,longe=j.modo==='chegada'
      o.visible=longe||j.naArena||u>0||j.modo==='arco'
      o.position.set(longe?6:b.x*(1-u)-4*u,longe?3.05:0,longe?2:b.z*(1-u)-86*u)
      o.rotation.y=longe?-.45:u*.53
      lobo.atualizar(t,dt,{fase:b.fase,t:b.t/j.duracao,solto:u,pisadas:j.pisadas,foco:j.mov.pos})
      anel.visible=j.modo==='lobo'&&b.fase!=='sobe'
      if(anel.visible){
        anel.position.set(b.alvo.x,.045,b.alvo.z)
        anel.material.color.set(b.fase==='preso'?0x10ee99:0xdc382d)
      }
      multidao.atualizar(t,j.batalha,j.mov.pos,cam,j.naArena&&!j.batalha.foco)
      golpes(dt,j.batalha,j.mov.pos,j.conforto)
    }
    neve.visible=!mini.visible||j.patim.s>87
    neve.position.copy(heroi.modelo.position)
    geo.setDrawRange(0,Math.floor(1400*(j.conforto?.elementos??100)/100))
    for(let i=1;i<geo.drawRange.count*3;i+=3){
      pts[i]-=dt*(j.conforto?.calmo?.56:1.55)
      if(pts[i]<-2)pts[i]+=14
    }
    geo.attributes.position.needsUpdate=true
  }}
}
