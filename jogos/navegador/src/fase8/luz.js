import * as T from 'three'
import { criarLuz as luzBase } from '../fase1/luz.js'
export function criarLuz(cena,renderer){
  const luz=luzBase(cena,renderer)
  luz.ceu.visible=false
  cena.background=new T.Color(0x472537)
  cena.environmentIntensity=.58
  luz.hemi.color.set(0xffe6ce)
  luz.hemi.groundColor.set(0xed8461)
  luz.sol.shadow.mapSize.set(2048,2048)
  luz.sol.shadow.intensity=.74
  luz.sol.color.setRGB(1,.70,.42)
  luz.sol.intensity=4
  luz.hemi.intensity=1.64
  cena.fog.density=.007
  const fogo=new T.PointLight(0xff6524,48,18,1.6)
  const fria=new T.PointLight(0x64cdfb,28,21,1.55)
  cena.add(fogo,fria)
  const alvo=new T.Vector3()
  return {atualizar(t,p,cam,j){
    const c=j.conforto?.calmo
    alvo.copy(p)
    fogo.position.set(p.x-5,2,p.z-3)
    fogo.intensity=(c?26:44)+(c?0:4*Math.sin(t*1.6))
    fria.position.set(p.x+4,4,p.z-5)
    cam.getWorldDirection(alvo);alvo.y=0;alvo.normalize().multiplyScalar(-20).add(p)
    luz.atualizar(t,alvo,cam)
  }}
}
