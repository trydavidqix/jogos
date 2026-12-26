export const INICIO={x:0,z:10}, VALVULA={x:0,z:1}, OFICINA={x:0,z:-8}
export const ARENA={x:0,z:-34}, ARCO={x:0,z:-47}
export const fontes=[{x:-4,z:-28,nome:'Água'},{x:0,z:-33,nome:'Vapor'},{x:4,z:-28,nome:'Fole'}]
export const limitar=(v,a,b)=>Math.max(a,Math.min(v,b))
export const distancia=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const piso=()=>0
export const capitulos=['O fogo e a roda','Rali das ferramentas','A porta flutuante']
export const inicioDe=(modo)=>({chegada:INICIO,bancada:{x:0,z:-1},oficina:{x:0,z:-5},travessia:{x:0,z:-12},batalha:{x:0,z:-26},brasa:{x:0,z:-26},arco:{x:0,z:-40}}[modo]??INICIO)
