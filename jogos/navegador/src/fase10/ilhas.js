import * as T from 'three'
import {folhosa,flor,erva,sorte,samambaia} from '../fase1/mata.js'
import {criarMatsFase5} from '../fase5/lugares/base5.js'
import {malha} from '../fase7/mata.js'
import {vestir} from '../fase1/materiais.js'
import {curso,leito,faixa,apoios,fendas} from './plano.js'
const {cos,sin,PI}=Math

export function oficina(M,f){
  const r=sorte(27109),arv=folhosa(r,8,1.24,11),cedro=folhosa(r,5.4,1.32,7)
  const F=criarMatsFase5(T,M)
  const folha=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,color:new T.Color(1.6,1.9,1.4)})
  const madeira=M.tabua.clone(),relva=M.musgo.clone()
  relva.color.setRGB(1.3,1.46,.92)
  const pedra=new T.MeshStandardMaterial({map:M.tx.rocha,normalMap:M.tx.rochaN,roughness:.94})
  const estrato=vestir(pedra.clone(),{musgo:{cima:.76,base:.14,ruido:1.75,norte:.74,de:.35}})
  const tipos={
    pau:[new T.BoxGeometry(),madeira], telha:[new T.BoxGeometry(),M.palha],
    tronco:[arv.tronco,M.tronco],verde:[arv.copa,M.copa],
    arvore:[cedro.tronco,M.tronco],folha:[cedro.copa,M.copa],
    erva:[erva(r,8,.27,.021),folha],flor:[flor('margarida',r),folha],papoila:[flor('papoila',r),folha],
    feto:[samambaia(r,8,1.2),M.samambaia],hera:[new T.PlaneGeometry(1,1),M.hera],
    lasca:[new T.DodecahedronGeometry(1,1),M.barro],pedra:[new T.IcosahedronGeometry(1,2),pedra],
    musgo:[new T.DodecahedronGeometry(1,1),relva],
    haste:[new T.CylinderGeometry(1,1,1,10),M.galho],
    lampada:[new T.SphereGeometry(1,10,7),M.papelAceso],bandeira:[new T.ConeGeometry(1,1,4),M.trama],
    lage:[new T.BoxGeometry(),pedra],ouro:[new T.BoxGeometry(),F.bronze]
  }
  for(const [k,[g]] of Object.entries(tipos)){
    if(['musgo','pedra','lasca','haste'].includes(k)){
      const uv=g.attributes.uv
      for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*3,uv.getY(i)*2)
    }
  }
  // Agulhas esculpidas em estratos. Coordenadas cilíndricas preservam a escala da pedra.
  for(let n=0;n<4;n++){
    const g=new T.CylinderGeometry(1,.7,1,32,28,true),p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const y=p.getY(i)+.5,a=Math.atan2(p.getZ(i),p.getX(i))
      const forma=.53+.47*y+.132*cos(5*a+n)+.084*sin(n+11*a+y*4)+.071*sin(25*y+cos(a*3))+.07*r()
      p.setXYZ(i,forma*cos(a)+.21*sin(n+y*4)*(1-y),y-1,forma*sin(a))
      g.attributes.uv.setXY(i,(a+PI)*2.1,y*10)
    }
    // A costura do cilindro deve coincidir com a da textura.
    for(let i=0;i<p.count;i++){
      g.attributes.uv.setX(i,(i%33)/32*12)
      if(i%33===32)p.setXYZ(i,p.getX(i-32),p.getY(i-32),p.getZ(i-32))
    }
    g.computeVertexNormals()
    tipos['torre'+n]=[g,estrato]
  }
  const obj=new T.Object3D()
  return function lote(pai){
    const inst=new Map(),quedas=[]
    function por(k,x,y,z,w,h=w,d=w,cor=0xffffff,ry=0,rz=0,rx=0){
      if(!inst.has(k))inst.set(k,[])
      obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz,'YXZ');obj.scale.set(w,h,d);obj.updateMatrix()
      inst.get(k).push([obj.matrix.clone(),new T.Color(cor)])
    }
    function fechar(){
      for(const [k,lista] of inst){
        const [g,m]=tipos[k],o=new T.InstancedMesh(g,m,lista.length)
        lista.forEach(([a,c],i)=>{o.setMatrixAt(i,a);o.setColorAt(i,c)})
        o.receiveShadow=true
        o.castShadow=!['erva','feto','flor','papoila','lampada','hera'].includes(k)
        pai.add(o)
      }
      inst.clear()
      return (t,dt)=>quedas.forEach(o=>o.atualizar(t,dt))
    }
    function arvore(x,y,z,w,pequena=false){
      const a=r()*6,k=w*(.93+r()*.27)
      por(pequena?'arvore':'tronco',x,y,z,w,k,w,0xffffff,a)
      por(pequena?'folha':'verde',x,y,z,w,k,w,[0xd2fb90,0xffd469,0xfb9152,0xa9d574,0xeafea6][Math.floor(r()*5)],a)
    }
    function ilha(x,y,z,w,agua=false,longe=false){
      const n=Math.floor(r()*4)
      por('torre'+n,x,y-.45,z,w,Math.max(w*4.3,y+43),w,0x92857f,r()*6)
      por('musgo',x,y-.86,z,w*1.03,1.16,w*1.03,0xb7e67f)
      const qtd=longe?4:15
      for(let i=0;i<qtd;i++){
        const a=i*6.28/qtd,px=x+cos(a)*w*.87,pz=z+sin(a)*w*.87,l=w*(.12+r()*.25)
        const tam=l*(1.9+r()*2)
        por('lasca',px,y-tam*.81,pz,l,tam,l,0xb7a398,a,.18*sin(i))
        if(!longe)for(let h=0;h<3;h++){
          const raio=w*(.95+.1*sin(i*3+h))
          const x1=x+cos(a+h*.08)*raio,z1=z+sin(a+h*.08)*raio
          por('lasca',x1,y-2.7-h*5.2,z1,l*.83,2.1+l*.69,l*.77,0xada595,a,.24*sin(i+h))
          if((i+h)%3===1){
            por('musgo',x1,y-1.25-h*5.2,z1,l*.95,.87,l*.94,0x92ce64,a)
            por('feto',x1,y-.57-h*5.2,z1,1.55,1.33,1.55,0xc0e687,a)
          }
        }
        por('musgo',px,y-.28,pz,l,.5+l*.21,l,0xaac774,a)
        if(!longe){
          por('hera',x+cos(a)*(w+l*.34),y-1.93,z+sin(a)*(w+l*.34),l*1.42,3+r()*4,1,0xd7d99d,PI/2-a)
          por('feto',px,y+.12,pz,1.64,1.3,1.64,0xdde987,a)
        }
      }
      for(let i=0;i<(longe?2:6);i++){
        const a=r()*6.28,k=r()*.71*w
        arvore(x+cos(a)*k,y,z+sin(a)*k,(.44+r()*.81)*Math.min(1.6,w*.19),longe||i%3===0)
      }
      if(agua){
        const queda=f.cascata(49+y)
        const a=x<0?.93:-.93
        queda.grupo.position.set(x+sin(a)*w*1.21,-49,z+cos(a)*w*1.21)
        queda.grupo.rotation.y=a
        queda.grupo.scale.x=1.05+r()*.7
        queda.grupo.children.forEach(c=>{if(c.name.includes('nevoa'))c.visible=false})
        pai.add(queda.grupo);quedas.push(queda)
        por('musgo',x+sin(a)*w*1.07,y-.53,z+cos(a)*w*1.07,3,.68,2.1,0xc0e687,a)
      }
    }
    function prado(x,z,w,d,n,livre){
      const g=new T.PlaneGeometry(w,d,36,36).rotateX(-PI/2)
      const uv=g.attributes.uv,p=g.attributes.position
      for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)*.47,p.getZ(i)*.47)
      malha(pai,g,relva,x,-.018,z).castShadow=false
      for(let i=0;i<n;i++){
        const px=x+(r()-.5)*w,pz=z+(r()-.5)*d,k=.54+.82*r(),a=r()*6.28
        if(Math.hypot(px,pz+45)<2.06)continue
        const l=livre(px,pz)
        if(l&&r()<.65)continue
        por('erva',px,-.018,pz,k,k*(l?.4:1),k,0xffffff,a)
        if(i%19===0&&!l)por(i%2?'papoila':'flor',px,0,pz,k,k,k,0xffffff,a)
        if(i%52===0&&!l){
          por('lasca',px,-.13,pz,k*.46,k*.28,k*.43,0xcacabd,a)
          por('feto',px+.3,0,pz,k,k,k,0xeefd94,a)
        }
      }
    }
    function casa(x,z,k=1){
      por('pau',x,1.7*k,z,5*k,3.4*k,4*k,0xc39265)
      for(let i=0;i<8;i++)por('pau',x,3.54*k+i*.29*k,z,(5.2-i*.61)*k,.3*k,4.03*k,0xa66e49)
      for(const l of [-1,1]){
        por('telha',x+l*1.59*k,4.22*k,z,4.67*k,.47*k,5.73*k,0xbd7649,0,-l*.75)
        por('pau',x+l*1.59*k,4.25*k,z+2.89*k,4.84*k,.22*k,.2*k,0x814835,0,-l*.75)
        for(let i=0;i<4;i++)por('pau',x+2.45*k*l,k*(.36+i*.86),z, .25*k,.16*k,4.61*k)
        por('pau',x+l*2.35*k,1.79*k,z+2*k,.28*k,3.74*k,.37*k)
        por('pau',x+l*1.56*k,1.94*k,z+2*k,1.14*k,1.39*k,.34*k,0x573327)
        for(const lado of [-1,1])por('lampada',x+(l*1.56+.26*lado)*k,1.94*k,z+2.18*k,.2*k,.48*k,.06*k)
      }
      por('pau',x,1.21*k,z+2*k,1.24*k,2.4*k,.36*k,0x694331)
      por('haste',x,6.1*k,z,.05*k,2*k,.05*k)
      por('bandeira',x+.81*k,6.85*k,z,.49*k,1.9*k,.05*k,0xe65730,0,-1.57)
    }
    return {r,por,ilha,arvore,prado,casa,fechar}
  }
}
export function paisagem(cena,M,f){
  const lote=oficina(M,f)
  const trechos=[]
  function setor(id,s=0,raio=1e5){
    const g=new T.Group();cena.add(g)
    const b=lote(g)
    trechos.push({id,s,raio,g,b})
    return {...b,g}
  }
  function fundo(tipo){
    const {ilha,r,g}=setor(tipo)
    for(let i=0;i<34;i++){
      const x=(i%2?1:-1)*(24+r()*85),z=18-r()*155
      ilha(x,-13+r()*31,z,4+r()*8,i%9===2,i>5)
    }
    for(let i=0;i<6;i++){
      const p=f.penhasco(i)
      p.grupo.position.set(i*16-46,-42,-137-r()*30);g.add(p.grupo)
    }
  }
  function cais(id){
    const {por,casa,ilha,arvore,r,prado}=setor(id)
    const fim=id==='pouso'
    for(const l of [-1,1]){
      const x=l*7.9,z=fim?-.3:7
      ilha(x,-.8,z,5.2)
      prado(x,z,9,13,3700,()=>false)
      casa(x,z-3,.93)
      arvore(x+l*2.7,0,z+2,1.3)
      ilha(l*16,.1,-14,6,true)
      casa(l*16,-14,1.13)
      for(let i=0;i<6;i++){
        const s=i*3
        por('haste',2.03*l,.5,s,.118,1.68,.118)
        for(const y of [.23,1.14])por('ouro',2.03*l,y,s,.269,.12,.269)
        por('lampada',2.03*l,1.45,s,.149,.22,.149)
        por('pau',l*3.1,-.38,s,3,.32,.6)
        if(i<5)por('pau',l*2.03,.82,s+1.5,.1,.12,3.04)
        if(i%2===0){
          por('haste',2.42*l,2.1,s,.093,4.92,.093)
          por('bandeira',l*3.13,4.28,s,.48,1.73,.082,0xd64424,0,-1.57*l)
        }
      }
      for(let i=0;i<45;i++){
        const k=.48+r()
        por('feto',l*(2.08+r()*.7),0,r()*14,k,k,k,0xffffff,r()*6)
      }
    }
    for(let i=0;i<46;i++)por('pau',0,-.12,i*.35-.55,4.55,.24,.335,i%2?0xf9d1a2:0xe9aa78)
    for(let i=0;i<7;i++){
      const k=3+r()*8
      ilha((i%2?1:-1)*(10+r()*28),-6+r()*14,-42-i*10,k,i%2===1,true)
    }
  }
  cais('vila');cais('pouso')
  for(const voa of [false,true]){
    const id=voa?'voo':'vara',caminho=voa?curso:leito
    for(let i=0;i<(voa?17:5);i++){
      const s=i*96
      const {ilha,r,por,arvore}=setor(id,s,210)
      for(let k=0;k<8;k++){
        const d=s+23*Math.floor(k/2)+(k%2?9:0),l=k%2?1:-1
        const w=4.8+r()*7.8
        const x=caminho(d)+l*(w+(voa?16:9)+r()*11)
        ilha(x,3+r()*26,-d,w,k===2||k===5)
        if(k%2===1){
          ilha(caminho(d)-l*(55+r()*45),r()*45-5,-d,w*1.52,false,true)
        }
        if(!voa){
          for(let a=0;a<15;a++){
            const dz=d+r()*24,px=caminho(dz)+l*(9+r()*4)
            por('lasca',px,-.84,-dz,3.2,1+r()*2,3.7,0xb7bd9a)
            por('musgo',px,0,-dz,2.8,1.3,2.8,0xb9e572)
            if(a%3===0)arvore(px,.53,-dz,.46+r()*.58,true)
            por('feto',px-2*l,.51,-dz,1.6,1.6,1.6)
          }
        }
      }
    }
  }
  fundo('roda')
  {
    const {por,ilha,arvore}=setor('roda')
    for(const s of apoios){
      ilha(10,-1,-s,6,s%48===0)
      por('musgo',0,-1.03,-s,3.33,1,3.3)
      for(const l of [-1,1]){
        por('haste',1.8*l,.86,-s,.12,2.8,.12)
        por('lampada',1.8*l,2.4,-s,.32,.46,.32)
        arvore(4.5*l,-1,-s,.66,true)
        por('lasca',4.5*l,-3.6,-s,2.4,3.67,2.6)
      }
    }
    for(let i=-6;i<=293;i++){
      const s=i*.25,x=faixa(s)
      por('pau',x,-.12,-s,1.88,.23,.235,i%4?0xf2bc87:0xf9d776)
      for(const l of [-1,1]){
        por('pau',x+l*.84,-.16,-s,.1,.36,.25,0xffcd6e)
        if(i%10===0){
          por('haste',x+l,.3,-s,.06,1,.06)
          por('lampada',x+l,.82,-s,.075,.09,.075)
        }
      }
    }
  }
  fundo('vale')
  const {por,g,ilha,prado,arvore,casa,r}=setor('vale')
  prado(0,1.6,12,8,3200,x=>Math.abs(x)<1.9)
  prado(0,-42,33,42,24600,(x,z)=>Math.abs(x)<2.06||Math.abs(x)<10&&z>-43)
  for(const l of [-1,1]){
    ilha(l*10,-1,1,5,true)
    for(let i=0;i<11;i++)arvore(l*(12.42+3*r()),0,-23-3.85*i,1+r()*.8)
    for(let i=0;i<5;i++){
      const k=1+r()*.48
      ilha(16*l,-1,-27-i*8,6,true)
      por('lasca',l*5.7,.1,-46-3*i,k,1.3*k,k,0xeed1b4)
      por('feto',l*4.6,.24,-46-3*i,k,k,k)
      if(i%2===0)arvore(l*(7.9+r()),0,-48-i*4,.97)
    }
    casa(l*10.4,-54,1.15)
    for(let i=0;i<11;i++){
      const s=24+i*3,x=l*(s<44?9.8:2.62)
      if(l===-1&&s>43&&s<52)continue
      por('haste',x,1.1,-s,.09,2.46,.09)
      por('lampada',x,2.3,-s,.22,.35,.22)
      por('telha',x,2.7,-s,.66,.14,.66)
    }
  }
  for(let i=0;i<66;i++){
    const s=i*.34
    if(fendas.some(z=>Math.abs(s-z)<1.17))continue
    const faixaOuro=fendas.some(z=>Math.abs(s-z+1.85)<.5)
    por('lage',0,-.22,-s,3.75,.43,.325,faixaOuro?0xffb028:0xc2ada2)
    if(faixaOuro)for(let l=-1;l<=1;l++)por('lampada',l,.026,-s,.08,.033,.08)
  }
  // Soleira do arco entre dois terraços plantados.
  for(let i=0;i<21;i++){
    const a=PI*i/20
    por('lage',Math.cos(a)*2.46,3+Math.sin(a)*2.46,-56,.57,.69,1.35,0xe2ccaa,0,a+PI/2)
    por('lampada',Math.cos(a)*2.44,3+Math.sin(a)*2.44,-55.29,.095)
  }
  for(const l of [-1,1]){
    for(let i=0;i<6;i++)por('lage',l*2.46,.25+i*.5,-56,.84,.49,1.4,0xe2c391)
    for(let i=0;i<14;i++)por('hera',l*(2.8-.08*i),4+.11*i,-55.21,1.43,2.22,1,0xacc060)
  }
  const portal=malha(g,new T.PlaneGeometry(4.23,4.3),new T.MeshBasicMaterial({color:0xf6b461,transparent:true}),0,2.15,-56)
  portal.castShadow=false
  for(const a of trechos)a.animar=a.b.fechar()
  return (t,dt,j)=>{
    const id=['vila','vara','pouso','voo','roda'].includes(j.modo)?j.modo:'vale'
    portal.visible=j.abertura>0;portal.material.opacity=.65*j.abertura
    for(const a of trechos){
      a.g.visible=a.id===id&&Math.abs(j.voo.s-a.s)<a.raio
      if(a.g.visible)a.animar(t,dt)
    }
  }
}
