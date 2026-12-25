import { orbitar } from '../sistemas/comando.js'
import * as T from 'three'
import { limitar } from './plano.js'
export function criarCamera(){
  const cam=new T.PerspectiveCamera(48,innerWidth/innerHeight,.032,240)
  const olha=new T.Vector3(),a=new T.Vector3(),o=new T.Vector3()
  let anterior='',dist=6
  return {cam,get dist(){return dist},
    atualizar(dt,j){
      const p=j.mov.pos,v=j.correio,f=j.batalha.foco
      const r=Math.max(1,1.83/cam.aspect)
      const modo=f?'especial':j.modo==='ponte'&&j.etapa<2.1&&p.z> -115?'acordou':
        j.modo==='arco'&&j.etapa>.98&&j.etapa<3.25&&!j.saiuDaCena?'semente':j.modo
      if(f){
        const ang=j.mov.angulo+.29
        a.set(p.x,p.y+.85,p.z)
        o.set(p.x+Math.sin(ang)*1.34,p.y+.94,p.z+Math.cos(ang)*1.34)
      }else if(modo==='acordou'){
        a.set(-4.6,4.39,-114);o.set(.75,2.4,-107.8)
      }else if(modo==='semente'){
        a.set(.88,.7,-157.45);o.set(1.73,1.62,-154.86)
      }else if(j.pequeno){
        const y=j.apoio.y
        a.set(p.x*.62,y+.19,p.z-.6)
        o.set(p.x*.45+.17,y+.62,p.z+.99)
      }else if(modo==='correio'){
        a.set(.48*p.x+.52*v.centro(v.s+5),.82,p.z-3.1)
        o.set(.72*p.x+.28*v.centro(v.s-4),2.68,p.z+5.25)
      }else if(modo==='batalha'){
        const abre=j.batalha.ataque?.id===3&&!j.conforto?.calmo?1:0
        a.set(p.x,1.02,p.z-2.85)
        o.set(p.x,2.38+abre*1.14,p.z+4.42*r+abre*1.65)
      }else if(modo==='cervo'){
        const b=j.cervo
        a.set(.65*p.x+.35*b.x,1.83,.56*p.z+.44*b.z)
        o.set(a.x,5.44,p.z+7.13*r)
      }else if(modo==='arco'&&j.etapa<2.55){
        a.set(p.x*.48,1.14,limitar(p.z-3,-157,-136))
        o.set(p.x*.5+2,4.55,p.z+5)
      }else if(modo==='fim'){
        a.set(-.6,1.47,-161.25);o.set(3.75,2.08,-155.44)
      }else{
        a.set(p.x,1.35+p.y*.23,p.z-1.6)
        o.set(p.x,2.06+p.y*.23,p.z+4.7)
      }
      const corte=!anterior||j.eventos.includes('voltar')||j.eventos.includes('queda')||
        anterior!==modo&&[modo,anterior].some(m=>['especial','formiga','acordou','semente','fim'].includes(m))
      const k=corte?1:1-Math.exp(-dt*7.7)
      anterior=modo
      orbitar(o,a,p,j,modo)
      cam.position.lerp(o,k);olha.lerp(a,k)
      const c=j.conforto
      if(c?.tremor&&!c.calmo&&j.batalha.ataque&&!f)
        cam.position.y+=.0003*c.tremor*Math.sin(j.tempo*35)
      cam.lookAt(olha);cam.updateMatrixWorld()
      dist=cam.position.distanceTo(olha)
    }
  }
}
