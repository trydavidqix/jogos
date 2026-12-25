import { orbitar } from '../sistemas/comando.js'
import * as T from 'three'
import {ponto} from './corrida.js'
import {limitar} from './plano.js'
export function criarCamera(){
  const cam=new T.PerspectiveCamera(49,innerWidth/innerHeight,.032,200)
  const olha=new T.Vector3(),a=new T.Vector3(),o=new T.Vector3()
  let anterior='',dist=6
  return {cam,get dist(){return dist},
    atualizar(dt,j){
      const p=j.mov.pos,r=j.rali
      const modo=j.batalha.foco?'especial':j.modo==='arco'&&j.etapa>1.55&&j.etapa<5.4&&p.z>-37?'porta':j.modo
      if(modo==='especial'){
        const ang=j.mov.angulo+.29
        a.set(p.x,p.y+.85,p.z)
        o.set(p.x+Math.sin(ang)*1.34,p.y+.94,p.z+Math.cos(ang)*1.34)
      }else if(modo==='corrida'){
        const c=r.eu,q=ponto(r.p,c.s,c.faixa),b=q.trecho
        const longe=ponto(r.p,c.s+2.6),atras=ponto(r.p,c.s-2.8)
        const loop=q.tipo==='looping'
        if(loop){
          a.set(-b.x,b.y+1.4,-b.z-2);o.set(-b.x+6.65,b.y+2.1,-b.z+.1)
        }else{
          a.set(-q.x*.65-longe.x*.35,q.y*.6+longe.y*.4+.33,-q.z*.65-longe.z*.35)
          o.set(-atras.x+c.faixa*.18,Math.max(atras.y,q.y)+1.62,-atras.z+.6)
        }
      }else if(modo==='batalha'){
        a.set(p.x*.68,0,p.z-3.1);o.set(p.x*.87,7.3,p.z+7)
      }else if(modo==='brasa'){
        a.set(p.x*.65+j.brasa.x*.35,2.54,p.z-3)
        o.set(p.x+1.75,4.73,p.z+7.82)
      }else if(modo==='porta'){
        a.set(1.95,.35,-41);o.set(3.2,2.05,-38.7)
      }else if(modo==='arco'||modo==='fim'){
        a.set(p.x,1.42,p.z-3);o.set(p.x,3.55,p.z+6)
      }else{
        const perto=modo==='chegada'
        a.set(p.x*.7+(perto?.8:0),perto?1.88:1.04,p.z-2.65)
        o.set(p.x,perto?2.45:3.3,p.z+(perto?5.36:4.7))
      }
      const corte=!anterior||j.eventos.includes('voltar')||anterior!==modo&&[modo,anterior].some(m=>['especial','corrida','porta'].includes(m))
      const k=corte?1:1-Math.exp(-dt*(modo==='corrida'?10:6))
      anterior=modo
      orbitar(o,a,p,j,modo)
      cam.position.lerp(o,k);olha.lerp(a,k)
      if(j.conforto?.tremor&&!j.conforto.calmo&&j.batalha.ataque&&!j.batalha.foco)
        cam.position.y+=.0003*j.conforto.tremor*Math.sin(j.tempo*35)
      cam.lookAt(olha);cam.updateMatrixWorld()
      dist=limitar(cam.position.distanceTo(olha),1,18)
    }
  }
}
