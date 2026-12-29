import { orbitar } from '../sistemas/comando.js'
import * as T from 'three'
import { N, PASSO, BANCA, ARENA } from './plano.js'
export const GATO=.89
export const mesaGatos={x:0,z:BANCA.z,y:1.55}
export function criarCamera(){
  const cam=new T.PerspectiveCamera(45,innerWidth/innerHeight,.08,320)
  const olha=new T.Vector3(),a=new T.Vector3(),o=new T.Vector3(),v=new T.Vector3()
  const raio=new T.Raycaster(),plano=new T.Plane(new T.Vector3(0,1,0),0)
  let inicio=true,dist=6
  return {cam,get dist(){return dist},
    atualizar(dt,j){
      const p=j.mov.pos,r=Math.max(1,1.52/cam.aspect)
      if(j.modo==='mesa'){
        a.set(0,0,.68)
        o.set(0,15.9*r,7.9*r)
      }else if(j.modo==='gatos'||j.modo==='cheia'){
        const h=(j.caixa.forma.linhas*.97+3.45)*r
        a.set(0,1.55,BANCA.z)
        o.set(0,1.55+h,BANCA.z+.88)
      }else if(j.modo==='luta'){
        a.set(.6*p.x+.4*j.chefe.x,1.4,.6*p.z+.4*j.chefe.z)
        o.set(a.x,8.45*r,Math.min(-14.4,a.z+7.9*r))
      }else{
        const y=.18*Math.max(0,p.y)
        a.set(p.x,1.25+y,p.z-1.6)
        o.set(p.x,2.85+y,p.z+5.25)
        if(j.terminada){
          a.set(0,.39,-28);o.set(4.8,3.8,-22)
        }else if(j.pisadas===3 && j.arco<1){
          a.set(.35*p.x,1.1,.4*p.z+.6*(ARENA.z-4))
          o.set(a.x,5.9,Math.max(-18,p.z+5.9))
        }
      }
      const k=inicio?1:1-Math.exp(-dt*7)
      inicio=false
      orbitar(o,a,p,j)
      cam.position.lerp(o,k);olha.lerp(a,k)
      cam.lookAt(olha);cam.updateMatrixWorld()
      dist=cam.position.distanceTo(olha)
    },
    celula(e,j,tela){
      if(j.modo!=='mesa'&&j.modo!=='gatos')return
      const b=tela.getBoundingClientRect(),l=j.modo==='mesa'
      raio.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},cam)
      plano.constant=l?0:-mesaGatos.y
      if(!raio.ray.intersectPlane(plano,v))return
      const w=l?N:j.caixa.forma.colunas,h=l?N:j.caixa.forma.linhas
      const x=Math.floor(v.x/(l?PASSO:GATO)+w/2)
      const z=Math.floor((v.z-(l?0:BANCA.z))/(l?PASSO:GATO)+h/2)
      if(x>=0&&x<w&&z>=0&&z<h)return z*w+x
    }
  }
}
