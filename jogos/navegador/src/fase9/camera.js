import { orbitar } from '../sistemas/comando.js'
import * as T from 'three'
import {altura,suave,limitar} from './plano.js'
export function posicao(j){
  const q=j.patim
  const u=j.modo==='voo'?suave((j.etapa-1.6)/3.7):0
  return {x:q.x,y:altura(q.s)+q.y+u*5,z:-q.s-u*9,u}
}
export function criarCamera(){
  const cam=new T.PerspectiveCamera(48,innerWidth/innerHeight,.04,190)
  const olha=new T.Vector3(),a=new T.Vector3(),o=new T.Vector3()
  let anterior='',dist=6
  return {cam,get dist(){return dist},
    atualizar(dt,j){
      const p=j.mov.pos
      const modo=j.modo==='arco'&&j.etapa<=1.3?'lobo':j.batalha.foco?'especial':j.modo==='arco'&&j.etapa>1.3&&j.etapa<5.4&&p.z>-80?'rastro':j.modo
      if(modo==='especial'){
        const ang=j.mov.angulo+.29
        a.set(p.x,p.y+.91,p.z)
        o.set(p.x+Math.sin(ang)*1.48,p.y+1,p.z+Math.cos(ang)*1.48)
      }else if(modo==='mini'){
        const q=j.patim,y=altura(q.s)
        a.set(q.x*.6,altura(q.s+2)+1,-q.s-2.6)
        o.set(q.x*.82,altura(q.s-4)+2.36+q.y*.38,-q.s+4.4)
      }else if(modo==='voo'){
        const {y,z}=posicao(j)
        a.set(0,y+1.8,z)
        o.set(7.5,y+3.1,z+6.9)
      }else if(modo==='batalha'){
        a.set(p.x*.68,0,p.z-3.1);o.set(p.x*.87,7.3,p.z+7)
      }else if(modo==='lobo'){
        a.set(p.x*.66+j.lobo.x*.34,2.68,p.z-2.6)
        o.set(p.x-1.56,4.35,p.z+8.38)
      }else if(modo==='rastro'){
        a.set(0,.1,-83.3);o.set(1.05,3.8,-81.55)
      }else if(modo==='ponte'){
        const verFogo=1-suave((j.etapa-.8)/1.4)
        a.set(p.x*.68+verFogo*2.35,.45+1.15*verFogo,p.z-4+5.62*verFogo)
        o.set(p.x+verFogo*4.68,4.3-1.11*verFogo,p.z+5.8-.45*verFogo)
      }else{
        const perto=modo==='chegada'
        a.set(p.x*.69,perto?1.63:1.04,p.z-2.45)
        o.set(p.x,perto?2.16:3,p.z+(perto?4.8:5.2))
      }
      const corte=!anterior||j.eventos.includes('voltar')||anterior!==modo&&[modo,anterior].some(m=>['especial','mini','voo','rastro','sinos'].includes(m))
      const k=corte?1:1-Math.exp(-dt*(modo==='mini'?12:6))
      anterior=modo
      orbitar(o,a,p,j,modo)
      cam.position.lerp(o,k);olha.lerp(a,k)
      cam.lookAt(olha);cam.updateMatrixWorld()
      dist=limitar(cam.position.distanceTo(olha),1,18)
    }
  }
}
