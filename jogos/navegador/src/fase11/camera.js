import { orbitar } from '../sistemas/comando.js'
import * as T from 'three'
import {limitar,suave,GUARDIAO,ARCO,noVao} from './plano.js'
import {alturaVista} from './chao.js'
export const posicao=j=>j.modo==='caca'?j.caca:j.mov.pos
export function criarCamera(){
  const cam=new T.PerspectiveCamera(51,innerWidth/innerHeight,.08,900)
  const olha=new T.Vector3(),a=new T.Vector3(),o=new T.Vector3()
  let anterior='',dist=6,giro=Math.PI
  return {cam,get dist(){return dist},
    atualizar(dt,j){
      const p=posicao(j),calmo=j.conforto?.calmo,treme=!calmo&&j.conforto?.tremor!==false
      const modo=j.batalha.foco?'especial':j.modo
      let fov=51,bank=0,rapidez=9
      const corte=!anterior||j.eventos.some(k=>k==='voltar'||k==='caiu'||k==='rodada')||anterior!==modo&&!['arco','fim','batalha'].includes(modo)
      if(modo==='especial'){
        const g=j.mov.angulo+.29
        a.set(p.x,p.y+.91,p.z);o.set(p.x+Math.sin(g)*1.48,p.y+1,p.z+Math.cos(g)*1.48)
      }else if(modo==='caca'){
        const c=j.caca,tor=c.tornado,dx=tor.x-c.x,dz=tor.z-c.z,d=Math.hypot(dx,dz)
        const levado=c.fase==='levado',alvo=levado?Math.atan2(dx,dz)+.9:c.ang
        let dif=Math.atan2(Math.sin(alvo-giro),Math.cos(alvo-giro))
        giro=corte?alvo:giro+dif*(1-Math.exp(-dt*(levado?1.3:4.2)))
        const s=Math.sin(giro),k=Math.cos(giro),v=Math.abs(c.v),r=levado?15:6.3+v*.05
        o.set(c.x-s*r,Math.max(c.y+(levado?3:2.75),alturaVista(c.x-s*r,c.z-k*r)+1.3),c.z-k*r)
        a.set(c.x+s*5,c.y+(levado?2:1.75+1.5*(1-suave((d-20)/70))),c.z+k*5)
        if(levado){
          // De fora do funil: o carro à frente, a coluna inteira atrás dele.
          const n=Math.max(1,d),ux=-dx/n,uz=-dz/n
          o.set(c.x+ux*17-uz*5,Math.max(c.y*.45+3.4,alturaVista(c.x+ux*17-uz*5,c.z+uz*17+ux*5)+1.6),c.z+uz*17+ux*5)
          a.set(c.x-ux*3,c.y+.4,c.z-uz*3)
        }
        fov=calmo?60:58+Math.min(13,v*.4);rapidez=levado?5:12
        const perto=(1-suave((d-9)/28))
        if(treme){const t=j.tempo;bank=limitar((c.vira??0)*v*-.0016,-.05,.05)+perto*.009*Math.sin(t*23)
          a.x+=perto*.10*Math.sin(t*31);a.y+=perto*.09*Math.sin(t*27+1)}
      }else if(modo==='batalha'){
        a.set(p.x*.68,.2,p.z-3.1);o.set(p.x*.87,6.6,p.z+7.2);fov=54
      }else if(modo==='vigia'||modo==='mandibula'){
        a.set(modo==='vigia'?0:.4,1.55,p.z-6);o.set(2.4,2.9,p.z+5.9)
      }else if(modo==='ponte'){
        a.set(0,.1,p.z-4);o.set(1.1,2.9+p.y*.45,p.z+4.9);fov=55
      }else if(modo==='arco'&&j.etapa<6.2&&p.z>-464){
        a.set(-.5,1.3,GUARDIAO.z+.5);o.set(4.6,2.7,GUARDIAO.z+10.5)
      }else if(modo==='fim'){
        a.set(.1,1.5,ARCO.z-1);o.set(2.2,1.75,ARCO.z+6.3)
      }else{
        a.set(p.x*.86,modo==='oasis'?1.55:1.3,p.z-3.4);o.set(p.x*1.02,2.35,p.z+4.7);fov=54
      }
      const k=corte||modo==='fim'&&anterior!=='fim'?1:1-Math.exp(-dt*rapidez)
      anterior=modo
      orbitar(o,a,p,j,modo)
      cam.position.lerp(o,k);olha.lerp(a,k)
      cam.fov+=(fov-cam.fov)*Math.min(1,k*.6)
      cam.updateProjectionMatrix();cam.lookAt(olha);cam.rotateZ(bank);cam.updateMatrixWorld()
      dist=limitar(cam.position.distanceTo(olha),modo==='caca'?14:3,20)
    }
  }
}
