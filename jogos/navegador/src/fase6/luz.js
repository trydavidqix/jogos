import { criarLuz as luzDoPorto } from '../fase1/luz.js'
export function criarLuz(cena,renderer){
  const luz=luzDoPorto(cena,renderer)
  luz.sol.intensity=6.5
  luz.hemi.color.set(0xc9dffe)
  luz.hemi.groundColor.set(0xb68363)
  luz.hemi.intensity=1.65
  cena.fog.density=.013
  return luz
}
