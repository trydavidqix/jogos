import { orbitar } from '../sistemas/comando.js'
import * as T from 'three'
import {limitar,suave,ESTACAS,RAPOSA,FAROL} from './plano.js'
export const posicao=j=>j.mov.pos
/** Quando a câmera olha para a aldeia, W continua a ser em frente. */
export const virada=j=>j.modo==='rede'
export function criarCamera(){
  const cam=new T.PerspectiveCamera(51,innerWidth/innerHeight,.08,900),olha=new T.Vector3(),a=new T.Vector3(),o=new T.Vector3()
  let anterior='',dist=6,puxa=0
  return {cam,get dist(){return dist},atualizar(dt,j){
    const p=posicao(j),m=j.modo,r=j.rede;let fov=52,rapidez=7,plano=m
    if(m==='farol'&&j.acendeu&&!j.no)plano=j.facho<1.7?'acende':'surgem'
    if(m==='rede'&&(r.fase==='segura'||r.fase==='solto'))plano='puxa'
    const corte=!anterior||j.eventos.includes('voltar')||anterior!==plano&&!['cais','puxa','acende','surgem','gesto'].includes(plano)&&!(['puxa','surgem'].includes(anterior)||plano==='farol'&&anterior==='cais')
    if(plano==='praca'){
      const f=suave((-9-p.z)/6);a.set(p.x*.84,1.7,p.z-3.6);o.set(limitar(p.x*.78,-7,7),4.3-1.1*f,Math.min(p.z+7.6,27));if(p.z>16)o.set(p.x*.5,2.7,p.z+5.6);fov=54
    }else if(plano==='cais'){a.set(p.x*.4,1.55+p.y*.2,p.z-6);o.set(p.x*.55,3.3,p.z+6.2);fov=56
    }else if(plano==='farol'){a.set(p.x*.5,3.2,p.z-7);o.set(p.x*.6+1.6,2.7,p.z+5.8);fov=60
    }else if(plano==='acende'){a.set(0,11.8,FAROL.z);o.set(9.5,2.2,FAROL.z+22);fov=58;rapidez=1.8
    }else if(plano==='surgem'){a.set(0,1.8,-42);o.set(1.2,6.2,-71);fov=62;rapidez=3.4
    }else if(plano==='rede'){a.set(p.x*.5,1.6,p.z+7);o.set(p.x*.5,3.0,p.z-6.2);fov=57
    }else if(plano==='puxa'){
      const i=r.fase==='solto'?r.i-1:r.i,e=ESTACAS[Math.max(0,i)],s=Math.sign(e.x);puxa+=((r.pulso||0)-puxa)*(1-Math.exp(-dt*10))
      a.set(s*5.4,2.15,e.z+.6);o.set(-s*3.9,2.05-.12*puxa,e.z-4.6);fov=62-3*puxa;rapidez=3.6
    }else if(plano==='volta'){a.set((p.x+RAPOSA.x)/2,.75,(p.z+RAPOSA.z)/2-1.2);o.set(p.x*.6-2.4,2.0,Math.max(p.z,-17)+5.4);fov=50;rapidez=4
    }else if(plano==='gesto'){a.set((p.x+j.raposa.x)/2,.55,(p.z+j.raposa.z)/2-.4);o.set(p.x+2.7,1.25,p.z+3.5);fov=46;rapidez=2.2
    }else if(plano==='fim'){
      const t=j.etapa,u=suave((t-5)/16),mx=(p.x+j.raposa.x)/2,mz=(p.z+j.raposa.z)/2;a.set(mx+(-1-mx)*u,.95+13*u,mz-3-30*u);o.set(mx+.5+(-3.4-mx)*u,1.35+4.6*u,mz+3.9+(4-mz-3.9)*u);fov=46+12*u;rapidez=2.4
    }
    const k=corte?1:1-Math.exp(-dt*rapidez);anterior=plano
    orbitar(o,a,p,j,m)
    cam.position.lerp(o,k);olha.lerp(a,k);cam.fov+=(fov-cam.fov)*(corte?1:Math.min(1,k*.6))
    cam.updateProjectionMatrix();cam.lookAt(olha);cam.updateMatrixWorld();dist=limitar(cam.position.distanceTo(olha),3,20)
  }}
}
