import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { criarPecas } from './pecas.js'
import { criarCidade, malha } from './cidade.js'
import { GATO,mesaGatos } from './camera.js'
import { encaixe } from './jogo.js'
import * as P from './plano.js'
const {sin,cos,min,max,PI}=Math
const acesa=cor=>new T.MeshBasicMaterial({color:cor})
const ouro=0xffbb4e
const bloco=(pai,x,y,z,w,h,d,m)=>malha(pai,new RoundedBoxGeometry(w,h,d,2,.04),m,x,y,z)
function por(pai,p,{x,z},ang=0,k=1,y=0){
  pai.add(p.grupo);p.grupo.position.set(x,y,z);p.grupo.rotation.y=ang;p.grupo.scale.setScalar(k)
  return p
}
function aro(pai,r,w,cor){
  const o=malha(pai,new T.RingGeometry(r-w,r,60),acesa(cor))
  o.castShadow=false;o.rotation.x=-PI/2
  return o
}
function indicar(o,i){
  const {x,z}=P.casa(i)
  o.position.set(x,.064,z)
}
function tabuleiro(cena,f){
  const casas=Array.from({length:25},(_,i)=>{
    const p=por(cena,f.casa(i%2?'escura':'clara'),P.casa(i),0,P.PASSO/2,-.134)
    return p
  })
  const cenouras=P.CENOURAS.map(i=>por(cena,f.cenoura(),P.casa(i),0,3.8,.12))
  const rival=por(cena,f.rival(),P.casa(P.ROTA[0]),-.7,.98,.04)
  const cursor=aro(cena,.86,.084,0xffdd66)
  const aviso=new T.Group();cena.add(aviso)
  for(const s of [-1,1])bloco(aviso,0,.03,0,1.56,.055,.17,acesa(0xff431b)).rotation.y=PI/4*s
  const saltos=Array.from({length:8},()=>aro(cena,.38,.09,0x55ffdb))
  const guia=Array.from({length:14},()=>aro(cena,.076,.075,0xffcf61))
  return (t,dt,j)=>{
    const mesa=j.modo==='mesa'&&!j.saida
    const destinos=mesa?P.destinos(j.indice):[]
    const alvo=mesa&&destinos.includes(j.cursor)
    cursor.visible=!!mesa
    if(mesa){
      indicar(cursor,j.cursor)
      cursor.scale.setScalar(1+(j.calmo?0:.055*sin(6*t)))
    }
    const a=P.casa(j.indice),b=P.casa(j.cursor)
    guia.forEach((g,i)=>{
      g.visible=alvo&&!j.salto
      if(!g.visible)return
      const u=(i+1)/15
      const h=Math.abs(b.x-a.x)>3
      const l=min(1,u*1.5),s=max(0,u*3-2)
      g.position.set(a.x+(b.x-a.x)*(h?l:s),.084,a.z+(b.z-a.z)*(h?s:l))
    })
    aviso.visible=!!mesa&&j.aviso!=null
    if(aviso.visible)indicar(aviso,j.aviso)
    saltos.forEach((m,k)=>{
      m.visible=k<destinos.length
      if(m.visible)indicar(m,destinos[k])
    })
    casas.forEach((p,i)=>p.atualizar(t,dt,{aviso:mesa&&i===j.aviso,possivel:destinos.includes(i),pisada:mesa&&j.indice===i}))
    cenouras.forEach((p,k)=>{
      p.grupo.visible=!j.cenouras.has(P.CENOURAS[k])
      p.grupo.position.y=.23+.1*sin(t*3+k)
      p.grupo.rotation.x=-.72
      p.atualizar(t,dt)
    })
    // O rival só sai quando a criança cai na casa dele com a cesta cheia.
    const r=P.casa(j.rival),n=P.casa(j.aviso??j.rival)
    const pegaUltima=j.salto&&j.cenouras.size===2&&P.CENOURAS.includes(j.salto.alvo)&&!j.cenouras.has(j.salto.alvo)
    const u=pegaUltima?0:j.salto?.t??0,v=min(1,j.saida/.82)
    rival.grupo.position.set(r.x+(n.x-r.x)*u+(r.x<0?-1:1)*v*(6.4-Math.abs(r.x)),.045+sin(v*PI)*1.5,r.z+(n.z-r.z)*u)
    rival.grupo.rotation.y=r.x<0?.85:-.85
    rival.atualizar(t,dt,{salto:u,empurrado:sin(v*PI),humor:v?'alegre':'atento'})
  }
}
function caixas(cena,f){
  const coracao=new T.Shape()
  coracao.moveTo(0,-.12)
  coracao.bezierCurveTo(-.29,.08,-.09,.19,0,.074)
  coracao.bezierCurveTo(.09,.19,.29,.08,0,-.12)
  const geo=new T.ShapeGeometry(coracao)
  const partes=P.CAIXAS.map(({colunas:w,linhas:h,tamanhos})=>{
    const caixa=new T.Group();cena.add(caixa)
    caixa.position.copy(mesaGatos)
    const cor=0x9c5330,larg=w*GATO,alt=h*GATO
    bloco(caixa,0,-.18,0,larg+.26,.25,alt+.26,cor)
    for(const l of [-1,1]){
      bloco(caixa,0,.045,l*(alt+.13)/2,larg+.26,.25,.13,cor)
      bloco(caixa,l*(larg+.13)/2,.045,0,.13,.25,alt,cor)
      bloco(caixa,0,.169,l*(alt+.13)/2,larg+.24,.018,.036,ouro)
    }
    const centro=k=>({x:(k%w-(w-1)/2)*GATO,z:(Math.floor(k/w)-(h-1)/2)*GATO})
    const leito=Array.from({length:w*h},(_,i)=>{
      const p=centro(i)
      return bloco(caixa,p.x,-.036,p.z,GATO-.023,.07,GATO-.023,0xd19b63)
    })
    const gatos=tamanhos.map((n,i)=>por(caixa,f.gatos(n,'reta',P.PELOS[i]),{x:0,z:0},0,GATO*1.77))
    const afeto=gatos.map(()=>{
      const m=malha(caixa,geo,acesa(0xff4653))
      m.rotation.x=-PI/2;m.castShadow=false
      return m
    })
    const borda=aro(caixa,.384,.057,0xffdb62)
    return (t,dt,j,c)=>{
      caixa.visible=!!c
      if(!c)return
      const previa=encaixe(c,c.ativo,c.cursor,c.vertical)
      const p=centro(c.cursor)
      borda.visible=c.ativo>=0
      borda.material.color.setHex(previa?0xffdc55:0xff4222)
      borda.position.set(p.x,.028,p.z)
      leito.forEach((o,k)=>{
        const livre=previa?.celulas.includes(k)
        o.material.color.setHex(livre?0x5de9c3:0xf0bd87)
        o.material.emissive.setHex(livre?0x259876:0x000000)
      })
      gatos.forEach((o,i)=>{
        const g=c.gatos[i]??(i===c.ativo?previa:null)
        o.grupo.visible=!!g
        const m=afeto[i]
        m.visible=!!g&&j.festa>0
        if(!g)return
        const a=centro(g.pos),b=centro(g.celulas.at(-1))
        o.grupo.position.set((a.x+b.x)/2,i===c.ativo?.09:0,(a.z+b.z)/2)
        o.grupo.rotation.y=g.vertical?0:PI/2
        if(m.visible){
          m.position.set(b.x-.19,1.42,b.z-.3+.22*j.festa)
          m.scale.setScalar(min(1,j.festa*3))
        }
        o.atualizar(t,dt,{agarrado:i===c.ativo,festa:j.festa,olhar:true,deitado:!g.vertical})
      })
    }
  })
  return (t,dt,j)=>partes.forEach((fn,i)=>fn(t,dt,j,(j.modo==='gatos'||j.modo==='cheia')&&j.caixa.indice===i?j.caixa:null))
}

function guarda(cena,f){
  const cav=por(cena,f.cavaleiro(),P.ARENA,0,.53)
  const perigo=aro(cena,1.04,.17,0xff4021),pisar=aro(cena,1.24,.105,0x59ffcd)
  const seta=malha(cena,new T.ConeGeometry(.24,.4,6),acesa(0xffde72))
  seta.rotation.z=PI
  const faixa=bloco(cena,0,0,0,.2,.04,1,acesa(0xff7c28))
  const botas=new T.Group();cena.add(botas);botas.position.set(P.BOTAS.x,0,P.BOTAS.z)
  const couro=0x8e4523
  for(const l of [-1,1]){
    const b=new T.Group();botas.add(b);b.position.x=.25*l;b.rotation.y=.23*l
    bloco(b,0,.12,.1,.36,.25,.59,couro)
    bloco(b,0,.055,.1,.38,.094,.62,0x36222a)
    malha(b,new T.CylinderGeometry(.19,.16,.45,20),couro,0,.31,0)
    malha(b,new T.CylinderGeometry(.21,.21,.08,20),0xe6983f,0,.5,0)
    malha(b,new T.CircleGeometry(.156,20),0x241624,0,.542,0).rotation.x=-PI/2
    bloco(b,0,.28,.18,.1,.1,.06,ouro)
  }
  const coroa=malha(botas,new T.CylinderGeometry(.304,.25,.17,16,1,true),0xd77d33,-.74,.116,.22)
  coroa.material.side=T.DoubleSide
  for(let i=0;i<8;i++)malha(coroa,new T.ConeGeometry(.106,.21,4),ouro,.285*sin(i*PI/4),.16,.285*cos(i*PI/4))
  const laco=new T.Group();cena.add(laco)
  for(const l of [-1,1]){
    const fita=malha(laco,new T.TorusGeometry(.23,.05,8,32),acesa(0xffbc41),l*.24)
    fita.scale.y=.56;fita.rotation.z=l*.45
  }
  const fases={aviso:'aviso',investida:'bate',ajoelhado:'preso',recupera:'sobe'}
  const onda=aro(cena,1,.045,0xffd758)
  const faiscas=new T.InstancedMesh(new T.OctahedronGeometry(1),acesa(0xffdb65),24)
  faiscas.frustumCulled=false
  cena.add(faiscas)
  const ponto=new T.Object3D()
  let baixo=0,impacto=1
  return (t,dt,j)=>{
    const b=j.chefe,v=j.arco
    const ajoelha=b.fase==='ajoelhado'
    // O elmo só volta a subir quando o menino já quicou e saiu da silhueta.
    if(j.eventos.includes('pisada')){
      impacto=0
      onda.position.set(b.x,.09,b.z)
    }
    impacto=min(1,impacto+dt/.6)
    const abaixado=ajoelha||impacto<.56
    baixo+=((abaixado?1:0)-baixo)*(1-Math.exp(-dt*12))
    onda.visible=faiscas.visible=impacto<1&&!j.calmo
    if(onda.visible){
      onda.scale.setScalar(.32+1.65*impacto)
      for(let i=0;i<faiscas.count;i++){
        const a=i*2.4,r=(1.1+i%5*.23)*impacto
        ponto.position.set(onda.position.x+cos(a)*r,.37+sin(PI*impacto)*(1+i%4*.22),onda.position.z+sin(a)*r)
        ponto.rotation.set(a,0,impacto*PI)
        ponto.scale.set(.041,.107,.041).multiplyScalar(1-impacto)
        ponto.updateMatrix();faiscas.setMatrixAt(i,ponto.matrix)
      }
      faiscas.instanceMatrix.needsUpdate=true
    }
    perigo.visible=faixa.visible=b.fase==='aviso'||b.fase==='investida'
    pisar.visible=seta.visible=ajoelha
    if(perigo.visible){
      perigo.position.set(b.alvo.x,.046,b.alvo.z)
      perigo.scale.setScalar(1+(j.calmo?0:.07*sin(12*t)))
      faixa.position.set((b.x+b.alvo.x)/2,.047,(b.z+b.alvo.z)/2)
      faixa.rotation.y=b.rumo
      faixa.scale.z=Math.hypot(b.x-b.alvo.x,b.z-b.alvo.z)
    }
    pisar.position.set(b.x,.045,b.z)
    pisar.scale.setScalar(j.ritmo.pisa/1.24)
    seta.position.set(b.x,1.84+(j.calmo?0:.13*sin(6*t)),b.z)
    const o=cav.grupo
    const volta=min(1,v*3.1)
    o.position.set(b.x+(-2.2-b.x)*volta,0,b.z+(-26-b.z)*volta)
    o.rotation.y=b.rumo*(1-v)+v*.52
    o.scale.setScalar(.52-.29*max(baixo,v>0?1-volta:0))
    o.scale.y*=1-.32*baixo
    cav.atualizar(t,dt,{fase:abaixado?'preso':fases[b.fase],t:b.t/({aviso:j.ritmo.aviso,investida:j.ritmo.investida,ajoelhado:j.ritmo.joelho,recupera:1.3}[b.fase]??1),pisadas:j.pisadas,solto:v,foco:j.mov.pos})
    botas.visible=v>.08;botas.scale.setScalar(min(1,v*3))
    laco.visible=j.pisadas<3||v<.55
    laco.rotation.y=o.rotation.y
    const frente=.92-.33*baixo
    laco.position.set(o.position.x+sin(o.rotation.y)*frente,2.1-1.53*baixo+v*3,o.position.z+cos(o.rotation.y)*frente)
    laco.scale.setScalar(max(.001,1-1.86*v)*(1-.5*baixo))
    laco.children.forEach((f,i)=>f.position.x=(i?1:-1)*(.24+3*v))
  }
}

export async function criarFeira(cena,M){
  const f=criarPecas(T,M),grade=await criarCidade(cena,M)
  const mira=por(cena,f.mira(),P.MIRA,.68,1.14)
  const barracas=P.BANCAS.map((p,i)=>por(cena,f.banca(i%3),p,p.rumo))
  const banca=por(cena,f.banca(1),{x:-3.24,z:-9.75},.3)
  const gato=por(cena,f.gatos(2),{x:-2.42,z:-8.32},.82,.94)
  const sino=malha(cena,new T.LatheGeometry([[.08,0],[.48,0],[.51,.06],[.35,.24],[.28,.61],[.17,.72],[0,.74]].map(a=>new T.Vector2(...a)),36),0xe59a25,2.73,1.64,8)
  sino.material.side=T.DoubleSide
  malha(sino,new T.SphereGeometry(.12),0xa95916,0,-.04,0)
  bloco(cena,3.44,1.36,8,.18,2.72,.23,0x733e24)
  bloco(cena,3.05,2.5,8,1.36,.18,.22,0x733e24)
  const portal=malha(cena,new T.CircleGeometry(2.42,64),new T.MeshBasicMaterial({color:0x84f9d5,transparent:true,opacity:.22,depthWrite:false}),0,2.45,-30.75)
  const borda=malha(cena,new T.TorusGeometry(2.42,.067,8,64),acesa(0x7affcf),0,2.45,-30.75)
  const partida=tabuleiro(cena,f),bichos=caixas(cena,f),bronze=guarda(cena,f)
  return {atualizar(t,dt,j,cam){
    const gatos=j.modo==='gatos'||j.modo==='cheia'
    banca.grupo.visible=gato.grupo.visible=!gatos
    grade.position.set(0,6.6*j.grade,-13)
    grade.visible=j.grade<1
    borda.visible=portal.visible=j.arco>0
    portal.material.opacity=j.arco*(.26+(j.calmo?0:.1*sin(3*t)))
    portal.scale.setScalar(max(.01,j.arco))
    borda.scale.setScalar(max(.01,j.arco))
    barracas.forEach(p=>p.atualizar(t,dt))
    banca.atualizar(t,dt);gato.atualizar(t,dt)
    mira.atualizar(t,dt,{aceno:j.mov.pos.z>16,fala:j.juntoMira})
    sino.rotation.z=j.saida&&!j.feitos.has('sino')?sin(j.saida*10)*.35*Math.exp(-j.saida*1.6):0
    sino.visible=j.modo!=='mesa'||cam.position.y<5
    partida(t,dt,j);bichos(t,dt,j);bronze(t,dt,j)
  }}
}
