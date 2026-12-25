import { orbitar } from '../sistemas/comando.js'
import * as T from 'three'
import {limitar,suave,centro,GIZ,INFERA,ARCO,QUADROS} from './plano.js'
export const posicao=j=>j.mov.pos
export function criarCamera(){
  const cam=new T.PerspectiveCamera(51,innerWidth/innerHeight,.08,900),olha=new T.Vector3(),a=new T.Vector3(),o=new T.Vector3()
  let anterior='',dist=6
  return {cam,get dist(){return dist},atualizar(dt,j){
    const p=posicao(j),modo=j.batalha.foco?'especial':j.modo;let fov=51,rapidez=9
    const corte=!anterior||j.eventos.some(k=>k==='voltar')||anterior!==modo&&!['arco','fim','batalha'].includes(modo)
    if(modo==='especial'){
      const g=j.mov.angulo+.29;a.set(p.x,p.y+.91,p.z);o.set(p.x+Math.sin(g)*1.48,p.y+1,p.z+Math.cos(g)*1.48)
    }else if(modo==='galeria'){
      // Segue o caminho pela linha do meio e entra pelo centro de cada moldura.
      const cz=p.z+4.5,c=centro(cz),porta=Math.max(...QUADROS.map(q=>1-suave((Math.abs(cz-q.z)-1)/6)))
      o.set(limitar(p.x*.62+c*.38,c-3.4,c+3.4),2.3,cz);o.x+=(c-o.x)*porta*.9
      a.set(p.x*.55+centro(p.z-5)*.45,1.45,p.z-4);fov=55;rapidez=7
    }else if(modo==='giz'){
      const g=j.giz,perto=limitar((14-(g.s-g.apagador))/10,0,1)
      a.set(0,2.35+p.y*.12,p.z-3.2+perto*1.0);o.set(12.6,2.45+p.y*.12,p.z-3.2+perto*1.0);fov=37;rapidez=10
    }else if(modo==='batalha'){
      a.set(p.x*.68,.2,p.z-3.1);o.set(p.x*.87,6.6,p.z+7.2);fov=54
    }else if(modo==='vigia'){
      a.set(0,1.55,p.z-6);o.set(2.4,2.9,p.z+5.9)
    }else if(modo==='infera'){
      a.set(.2,2.9,INFERA.z-1);o.set(3.4,2.5,p.z+6.6);fov=56
    }else if(modo==='arco'&&j.etapa<6.4&&p.z>ARCO.z+8){
      a.set(-2,3.6+Math.min(3,j.etapa*.6),INFERA.z-5);o.set(5.4,2.4,INFERA.z+13);fov=58;rapidez=3
    }else if(modo==='fim'){
      a.set(.35,4.5,ARCO.z-2);o.set(-1.4,1.55,ARCO.z+10.5);fov=56;rapidez=1.6
    }else{a.set(p.x*.86,1.4,p.z-3.6);o.set(p.x*1.02,2.5,p.z+4.8);fov=54}
    const k=corte?1:1-Math.exp(-dt*rapidez);anterior=modo
    orbitar(o,a,p,j,modo)
    cam.position.lerp(o,k);olha.lerp(a,k);cam.fov+=(fov-cam.fov)*(corte?1:Math.min(1,k*.6))
    cam.updateProjectionMatrix();cam.lookAt(olha);cam.updateMatrixWorld()
    dist=limitar(cam.position.distanceTo(olha),3,20)
  }}
}
