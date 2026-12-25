import { orbitar } from '../sistemas/comando.js'
import * as T from 'three'
import {curso,nivel,leito,mergulho,faixa,limitar} from './plano.js'
export function posicao(j){
  const v=j.voo,s=v.s
  if(j.modo==='vara')return {x:leito(s)+v.x,y:mergulho(s)+v.y,z:-s}
  if(j.modo==='voo')return {x:curso(s)+v.x,y:nivel(s)+v.y,z:-s}
  if(j.modo==='roda')return {x:j.roda.x,y:0,z:-j.roda.s}
  return j.mov.pos
}
export function criarCamera(){
  const cam=new T.PerspectiveCamera(51,innerWidth/innerHeight,.065,470)
  const olha=new T.Vector3(),a=new T.Vector3(),o=new T.Vector3()
  let anterior='',dist=6
  return {cam,get dist(){return dist},
    atualizar(dt,j){
      const p=posicao(j),s=-p.z,calmo=j.conforto?.calmo
      const modo=j.batalha.foco?'especial':j.modo
      let fov=51,bank=0
      if(modo==='especial'){
        const ang=j.mov.angulo+.29
        a.set(p.x,p.y+.91,p.z)
        o.set(p.x+Math.sin(ang)*1.48,p.y+1,p.z+Math.cos(ang)*1.48)
      }else if(modo==='voo'||modo==='vara'){
        const longo=modo==='voo',fn=longo?curso:leito
        const d=longo?6.85:5.1
        const dx=(fn(s+6)-fn(s-6))/12
        o.set(p.x-dx*d,p.y+(longo?3.5:2.28),p.z+d)
        const dy=calmo?0:longo?(nivel(s+8)-nivel(s))*.56:(mergulho(s+8)-mergulho(s))*.35
        a.set(p.x+dx*4,p.y+(longo?1.18:.82)+dy,p.z-4)
        fov=calmo?56:53+Math.min(17,j.voo.v*.31)
        if(!calmo&&j.conforto?.tremor!==false)bank=limitar(-j.voo.dx*.006,-.08,.08)
      }else if(modo==='roda'){
        a.set(faixa(s+2),1.2,p.z-2.3);o.set(p.x*.89,4.14,p.z+5.9)
      }else if(modo==='batalha'){
        a.set(p.x*.68,0,p.z-3.1);o.set(p.x*.87,7.3,p.z+7)
      }else if(modo==='serpe'||modo==='vigia'){
        a.set(0,2.4,p.z-5);o.set(1.7,3.8,p.z+6.6)
      }else if(modo==='vaos'){
        a.set(0,.28,p.z-3);o.set(0,3.45+p.y*.47,p.z+5)
      }else if(modo==='arco'&&j.etapa<6.2&&p.z>-44){
        a.set(-.55,1.58,-45.4);o.set(2.36,4.4,-33.5)
      }else{
        a.set(p.x*.82,modo==='vila'?1.66:1.26,p.z-2.74)
        o.set(p.x,modo==='vila'?2.29:2.87,p.z+5.15)
      }
      const corte=!anterior||j.eventos.some(k=>k==='voltar'||k==='caiu')||anterior!==modo&&!['arco','fim','batalha'].includes(modo)
      if(modo==='fim'){a.set(.12,1.98,-54.8);o.set(1.42,2.24,-47.98)}
      const k=corte||modo==='fim'?1:1-Math.exp(-dt*9)
      anterior=modo
      orbitar(o,a,p,j,modo)
      cam.position.lerp(o,k);olha.lerp(a,k)
      cam.fov+=(fov-cam.fov)*k
      cam.updateProjectionMatrix();cam.lookAt(olha);cam.rotateZ(bank);cam.updateMatrixWorld()
      dist=limitar(cam.position.distanceTo(olha),1,18)
    }
  }
}
