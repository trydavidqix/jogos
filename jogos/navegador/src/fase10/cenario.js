import * as T from 'three'
import {criarArticulacao} from '../heroi/articula.js'
import {criarPecas} from './pecas.js'
import {malha} from '../fase7/mata.js'
import {criarMultidao} from '../batalha/multidao.js'
import {criarEfeitos} from '../batalha/efeitos.js'
import {paisagem} from './ilhas.js'
import {rio} from './agua.js'
import {posicao} from './camera.js'
import {aneis,faíscas,curso,nivel,leito,limitar,suave} from './plano.js'
const {cos,sin,PI}=Math

function equipar(cena,f,heroi){
  const mont=f.montaria(),vara=f.varinha(),roda=f.roda(),corpo=criarArticulacao(heroi)
  const ave=mont.grupo,haste=vara.grupo,aro=roda.grupo
  cena.add(ave,haste,aro)
  const pos=new T.Vector3()
  return {restaurar:corpo.restaurar,animar(t,dt,j,p){
    const v=j.voo,m=j.modo,w=m==='roda',a=m==='voo',b=m==='vara',s=v.s
    ave.visible=a||m==='pouso';haste.visible=b||m==='vila';aro.visible=w
    const incl=v.dx/14
    if(ave.visible){
      if(a)ave.position.copy(p)
      else ave.position.set(0,.15,-1.62)
      ave.rotation.y=PI-(a?Math.atan((curso(s+2)-curso(s-2))/4):.48)
      mont.atualizar(t,dt,{bate:a?.8:.26,inclina:incl,mergulha:-v.dy/12,impulso:+(v.imp>0)})
    }
    if(haste.visible){
      if(b)haste.position.copy(p)
      else haste.position.set(0,.93+.1*sin(t*3),-1.42)
      haste.rotation.y=b?PI-.16*cos(s*.042):PI*.68
      vara.atualizar(t,dt,{velocidade:b?v.v/16:0,inclina:incl});vara.rasto.visible=false
    }
    if(w){
      aro.position.copy(p);aro.rotation.y=PI-.17*j.roda.dx
      roda.atualizar(t,dt,{gira:j.roda.s/.8,inclina:-.22*j.roda.dx})
    }
    if(!a&&!b&&!w)return
    corpo.guardar()
    const base=a?mont:b?vara:roda
    ;(w?base.pes:base.assento).getWorldPosition(pos)
    heroi.modelo.position.copy(pos)
    heroi.modelo.rotation.set(0,base.grupo.rotation.y,0)
    if(!w)heroi.modelo.position.y-=.565
    corpo.inclinar(corpo.tronco,w?.03:.24,0,w?j.roda.dx*.09:-incl*.28)
    for(const {s,braco,manga,cotovelo,coxa,joelho} of corpo.lados){
      corpo.apontar(braco,s*(w?1:.38),w?.05:-.47,w?.1:.9,1,manga)
      corpo.apontar(cotovelo,s*(w?1:-.09),w?.14:.03,w?.13:1,1)
      if(!w){
        corpo.apontar(coxa,s*(a?.96:.44),-.41,.81,1)
        corpo.apontar(joelho,s*.04,-1,-.38,1)
      }
    }
  }}
}
function pistas(cena,f){
  const g=new T.Group();cena.add(g)
  const aros=aneis.map(({s,x,y},i)=>{
    const a=f.argola(i%2)
    a.grupo.position.set(x,y-3.5,-s)
    a.grupo.rotation.y=-Math.atan((curso(s+4)-curso(s-4))/8)
    g.add(a.grupo);return a
  })
  const o=f.luzinha(),blocos=o.geometrias.map((geo,i)=>{
    const m=new T.InstancedMesh(geo,o.materiais[i],faíscas.length)
    m.frustumCulled=false;g.add(m);return m
  })
  const obj=new T.Object3D()
  return (t,dt,j)=>{
    g.visible=j.modo==='voo'
    if(!g.visible)return
    const v=j.voo
    aros.forEach((a,i)=>{
      const d=aneis[i].s-v.s
      a.grupo.visible=d>-3&&d<186
      if(a.grupo.visible)a.atualizar(t,dt,{passou:d<0?1:0})
    })
    let n=0
    o.atualizar(t)
    for(const l of faíscas){
      if(l.s<v.s||l.s>v.s+146)continue
      obj.position.set(l.x,l.y+.52,-l.s)
      obj.rotation.y=t*1.6+l.s
      obj.updateMatrix()
      for(const b of blocos)b.setMatrixAt(n,obj.matrix)
      n++
    }
    for(const b of blocos){b.count=n;b.instanceMatrix.needsUpdate=true}
  }
}
function astros(cena,f,M){
  const serpe=f.serpe(),astro=f.astrolabio(),espelho=f.espelho(),lua=f.espelho()
  cena.add(serpe.grupo,astro.grupo,espelho.grupo,lua.grupo)
  const aro=new T.Mesh(new T.TorusGeometry(1.7,.095,9,64),new T.MeshBasicMaterial())
  cena.add(aro)
  const vigia=new T.Group()
  cena.add(vigia)
  const bola=new T.SphereGeometry(1,24,16)
  const jade=new T.MeshStandardMaterial({color:0x34adba,emissive:0x0b5b69})
  malha(vigia,bola,jade).scale.set(.8,.9,.72)
  for(const l of [-1,1]){
    malha(vigia,bola,M.papelAceso,l*.26,.08,.68).scale.set(.1,.19,.057)
    malha(vigia,bola,M.papelAceso,l*.71,.35,0).scale.set(.32,.54,.15)
  }
  malha(vigia,new T.TorusGeometry(.61,.04,8,36),M.papelAceso,0,1.14).rotation.x=PI/2
  // Farol com facho e reflexo oscilando na bacia, entre o astrolábio e o arco.
  const torre=new T.Group()
  cena.add(torre)
  torre.position.set(-3.86,0,-51.8)
  for(let i=0;i<5;i++){
    const m=i%2?M.madeira:M.barro
    malha(torre,new T.CylinderGeometry(1-i*.1,1.1-i*.1,1.2,24),m,0,.6+i*1.2)
  }
  malha(torre,new T.CylinderGeometry(.83,.83,.31,24),M.metal,0,6)
  malha(torre,new T.CylinderGeometry(.5,.5,1.23,16),M.papelAceso,0,6.6)
  malha(torre,new T.ConeGeometry(.91,.83,18),M.trama,0,7.53)
  for(let i=0;i<4;i++)malha(torre,new T.CylinderGeometry(.047,.047,1.52,10),M.metal,.53*cos(i*1.57),6.64,.53*sin(i*1.57))
  const facho=malha(torre,new T.ConeGeometry(1.47,12,24,1,true),new T.MeshBasicMaterial({color:0xffe491,transparent:true,opacity:.18,depthWrite:false}),4.9,3.8,1.4)
  facho.rotation.set(-.36,0,1.08);facho.castShadow=false;facho.material.opacity=.085
  const pena=new T.Group();cena.add(pena)
  malha(pena,new T.CylinderGeometry(.012,.024,1.26),M.papelAceso,0,.4,0)
  for(let i=0;i<16;i++){
    const p=malha(pena,bola,i%2?M.papelAceso:jade,(i%2?.108:-.108),i*.055,0)
    p.scale.set(.067,.2*(1-i*.042),.044);p.rotation.z=i%2?-.72:.72
  }
  // Trilha da cauda e gotas levantadas pela vara.
  const gotas=new T.InstancedMesh(bola,new T.MeshBasicMaterial({color:0xbffff8,transparent:true,opacity:.7}),90)
  const rastro=new T.InstancedMesh(new T.OctahedronGeometry(.073),M.papelAceso,84)
  cena.add(gotas,rastro);gotas.frustumCulled=rastro.frustumCulled=false
  const passo=new T.Object3D()
  const pts=Array.from({length:42},()=>new T.Vector3())
  return (t,dt,j)=>{
    const m=j.modo,v=j.voo,arco=m==='arco'||m==='fim'
    const voa=m==='voo',perto=m==='serpe'||arco,ativo=j.guardiao.fase==='aberto'
    serpe.grupo.visible=voa||perto||m==='vila'
    gotas.visible=m==='vara'&&v.s>141&&v.y<1.6&&v.v>2
    rastro.visible=voa||m==='vara'&&!j.conforto?.calmo
    if(gotas.visible||rastro.visible){
      for(const bloco of [gotas,rastro]){
        if(!bloco.visible)continue
        for(let i=0;i<bloco.count;i++){
          const a=(i*.373+t*(voa?.63:2))%1,l=i%2?1:-1
          if(bloco===gotas){
            passo.position.set(leito(v.s)+v.x+l*(a*1.6+.23),.1+sin(a*PI)*(.1+.54*cos(i)**2),-v.s+3.8*a)
            passo.scale.setScalar(.018+.028*sin(i*3)**2)
          }else if(voa){
            const s=v.s+2+11*a
            passo.position.set(curso(s)+sin(t+3*i)*.67,nivel(s)+2.4+sin(i*4+t)*.56,-s)
            passo.scale.setScalar(v.s%385<246&&v.s%385>134?1.14:.16)
          }else{
            const p=posicao(j)
            passo.position.set(p.x+sin(8*a+i)*.3*a,p.y+.13+.32*cos(i)*a,p.z+1+3.78*a)
            passo.scale.setScalar(.43*(1-a))
          }
          passo.updateMatrix();bloco.setMatrixAt(i,passo.matrix)
        }
        bloco.instanceMatrix.needsUpdate=true
      }
    }
    if(serpe.grupo.visible){
      for(let i=0;i<pts.length;i++){
        const u=i/41
        if(voa){
          const s=v.s+55-43*u
          const x=curso(s)+sin(t*1.5+u*6)*2.6
          const k=suave((v.s%385-107)/48)*(1-suave((v.s%385-238)/65))
          pts[i].set(x+(1-k)*9,nivel(s)+4+sin(u*7-t)*1.3+(1-k)*5,-s)
        }else if(perto){
          const w=2*PI*u
          pts[i].set(-2.4-1.6*suave(j.etapa/4)*Number(arco)-sin(w)*3.3+u*10,3.8+sin(w*2+t)*.55+u*8+Number(arco)*suave(u*4)*suave(j.etapa/2.5)*5.4,-43-4.1*(1-cos(w))-.1*i)
        }else pts[i].set(18-36*u,10+sin(t+7*u)*2,-34+cos(u*5)*5)
      }
      serpe.rasto.grupo.visible=false
      serpe.atualizar(t,dt,{pontos:pts,solto:j.abertura})
    }
    lua.grupo.visible=m==='discos'||m==='vaos'
    lua.grupo.position.set(0,-.35,-.3)
    lua.atualizar(t,dt,{angulo:t*.64,luz:1})
    vigia.visible=m==='vigia'
    vigia.position.set(0,2.1+.19*sin(t*3),-39)
    vigia.rotation.y=.27*sin(t)
    astro.grupo.visible=perto||m==='lentes'||m==='batalha'
    astro.grupo.position.set(m==='lentes'?0:arco?3:1.55,0,m==='lentes'?-28:-45)
    astro.atualizar(t,dt,{aneis:ativo?[0,0,0]:[t*.75,t,-t*1.23],certo:j.travas/3})
    aro.visible=m==='serpe'||m==='vigia'
    aro.position.set(m==='serpe'?1.55:0,m==='serpe'?2.15:2.1,m==='serpe'?-45:-39)
    aro.material.color.set(ativo?0x32ffb5:0xff993a)
    torre.visible=['lentes','vigia','serpe','arco','fim','batalha'].includes(m)
    espelho.grupo.visible=pena.visible=arco
    espelho.grupo.scale.set(1.43,.68,1.43)
    espelho.grupo.position.set(0,-.205,-45)
    espelho.atualizar(t,dt,{angulo:-1,luz:1})
    pena.position.set(.9,1.73+.17*sin(t*3),-45);pena.rotation.z=-.42
  }
}
export function criarCenario(cena,M,heroi){
  const f=criarPecas(T,M),pais=paisagem(cena,M,f),agua=rio(cena,M)
  const equipamento=equipar(cena,f,heroi),luzes=pistas(cena,f),astrosAnimar=astros(cena,f,M)
  const multidao=criarMultidao(cena,f.vespa,390),golpes=criarEfeitos(cena)
  return {restaurar:equipamento.restaurar,get visiveis(){return multidao.visiveis},atualizar(t,dt,j,cam){
    const p=posicao(j)
    pais(t,dt,j);agua(t,j,p);equipamento.animar(t,dt,j,p)
    luzes(t,dt,j);astrosAnimar(t,dt,j)
    multidao.atualizar(t,j.batalha,j.mov.pos,cam,j.modo==='batalha'&&!j.batalha.foco)
    golpes(dt,j.batalha,j.mov.pos,j.conforto)
  }}
}
