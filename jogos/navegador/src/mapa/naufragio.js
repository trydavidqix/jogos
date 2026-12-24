import * as T from 'three'
import {naufragio} from './lugares.js'
import {liberarVisao} from '../visual/materiais.js'

// Projeta convés, amurada e mastro na grade uma vez. A quilha está
// enterrada na areia. Cada coluna termina na face superior da malha.
export function volumeEscuna(m){
  m.updateMatrixWorld()
  const g=m.geometry, pos=g.attributes.position
  const pontos=Array.from({length:pos.count},(_,i)=>
    new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld))
  const {min,max}=new T.Box3().setFromPoints(pontos)
  const passo=.06, largura=Math.ceil((max.x-min.x)/passo)+1
  const topo=new Float32Array(largura*(Math.ceil((max.z-min.z)/passo)+1)).fill(-Infinity)
  for(const p of pontos){
    p.x=(p.x-min.x)/passo
    p.z=(p.z-min.z)/passo
  }
  const indices=g.index.array
  for(let i=0;i<indices.length;i+=3){
    const a=pontos[indices[i]],b=pontos[indices[i+1]],c=pontos[indices[i+2]]
    const ux=b.x-a.x,uz=b.z-a.z,vx=c.x-a.x,vz=c.z-a.z
    const det=ux*vz-uz*vx
    if(Math.abs(det)<1e-8)continue
    const fimX=Math.max(a.x,b.x,c.x),fimZ=Math.max(a.z,b.z,c.z)
    for(let j=Math.ceil(Math.min(a.z,b.z,c.z));j<=fimZ;j++){
      for(let k=Math.ceil(Math.min(a.x,b.x,c.x));k<=fimX;k++){
        const u=((k-a.x)*vz-(j-a.z)*vx)/det
        const v=((j-a.z)*ux-(k-a.x)*uz)/det
        if(u<0||v<0||u+v>1)continue
        const h=a.y+(b.y-a.y)*u+(c.y-a.y)*v
        topo[j*largura+k]=Math.max(topo[j*largura+k],h)
      }
    }
  }
  return (x,z,baixo,alto)=>{
    if(baixo>max.y||alto<min.y||x<min.x||x>max.x||z<min.z||z>max.z)return false
    return baixo<=topo[Math.round((z-min.z)/passo)*largura+Math.round((x-min.x)/passo)]
  }
}

export function instalarEscuna(cena,mapas){
  const {x,y,z,giro,inclinacao}=naufragio
  const casco=mapas.acervo.Escuna.clone()
  casco.rotation.set(inclinacao,giro,.04,'YXZ')
  casco.position.set(x,y,z)
  casco.layers.set(2)
  casco.material=casco.material.clone()
  casco.material.color.setRGB(1.25,1.22,1.13)
  liberarVisao(casco.material,mapas)
  cena.add(casco)
  return volumeEscuna(casco)
}
