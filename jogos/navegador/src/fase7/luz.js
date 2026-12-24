import { criarLuz as luzBase } from '../fase1/luz.js'
import { limitar } from './plano.js'
export function criarLuz(cena,renderer){
  const luz=luzBase(cena,renderer)
  luz.hemi.color.set(0xbde7ff)
  luz.hemi.groundColor.set(0x9ca569)
  luz.sol.shadow.mapSize.set(3072,3072)
  return {atualizar(t,p,cam,j){
    const aberto=limitar((-p.z-115)/16,0,1)
    const chuva=j.modo==='correio'?Math.min(1,j.etapa):0
    luz.sol.color.setRGB(1,.76+aberto*.12,.46+aberto*.21)
    luz.sol.intensity=6.75+aberto*2.35-chuva*3.86
    luz.hemi.intensity=1.98+aberto*1.12
    cena.fog.density=.024-aberto*.013+chuva*.009
    luz.atualizar(t,p,cam)
  }}
}
