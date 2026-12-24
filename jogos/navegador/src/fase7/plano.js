// O caminho corre para o norte (-Z). A curva é compartilhada pelo chão e pelo correio.
export const INICIO={x:0,z:10}
export const CORREIO={x:0,z:0}
export const ENTREGAS=[32,69,106]
export const FIM_TRILHA=ENTREGAS.at(-1)
export const POCAS=[21,52,84,98]
export const TRONCO={x:-3,z:-114}
export const MINI={x:0,y:0,z:-108}
export const DEGRAUS=[0,1,2,3,4].map(i=>({x:[0,.16,-.12,.13,0][i],z:MINI.z-1.04*(i+1),y:.174*(i+1),r:.48}))
export const CLAREIRA={x:0,z:-143}
export const MAE={x:-7,z:-164}
export const ARCO={x:0,z:-163}
export const VAGAS=[420,340,360]
export const LIMIAR=[260,210,240]
export const piso=()=>0
export const distancia=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const limitar=(x,a,b)=>Math.max(a,Math.min(x,b))
export const eixo=s=>s<0||s>FIM_TRILHA?0:Math.sin(Math.PI*s/FIM_TRILHA)**2*5.7*Math.sin(s*.13)
export const desvio=s=>s>32&&s<69?4.7*Math.sin((s-32)*Math.PI/37)**2:0
export const margem=s=>s<5||s>102?4:3.3
export function terreno(s,lado){
  if(POCAS.some((p,i)=>((s-p)/2.45)**2+((lado-(i%2?.54:-.54))/2.12)**2<1))return 'agua'
  if(Math.abs(lado)>2.25||s>9&&s<18||s>40&&s<60||s>74&&s<95)return 'lama'
  return 'terra'
}
