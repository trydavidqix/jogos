import * as THREE from 'three'

// Sol com sombra e duas luzes fracas de apoio. O sol fica fixo no mundo e acompanha o jogador.
export function criarLuz(cena){
  const sol=new THREE.DirectionalLight('#ffda90',4.94)
  sol.castShadow=true
  sol.shadow.mapSize.set(2560,2560)
  Object.assign(sol.shadow.camera,{left:-18,right:18,top:18,bottom:-18,near:.5,far:84})
  sol.shadow.radius=3.1;sol.shadow.bias=-.00012;sol.shadow.normalBias=.018
  const recorte=new THREE.DirectionalLight('#aecfff',.24)
  const enche=new THREE.DirectionalLight('#fff0d6',.16)
  recorte.position.set(1,2,-3)
  enche.position.set(1,1,3)
  cena.add(sol,sol.target,recorte,recorte.target,enche,enche.target,new THREE.HemisphereLight(0xd1e7ff,0xd7ad72,1.08))
  // Anda em passos de um ponto da sombra, para as bordas não tremerem.
  const passo=36/sol.shadow.mapSize.x, snap=a=>Math.round(a/passo)*passo
  return {sol,seguir(x,y,z){
    sol.target.position.set(snap(x),snap(y),snap(z))
    sol.position.copy(sol.target.position)
    sol.position.x-=24;sol.position.y+=20.4;sol.position.z-=23.7
  }}
}
