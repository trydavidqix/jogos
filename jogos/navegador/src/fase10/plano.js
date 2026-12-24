export const limitar=(n,a,b)=>Math.max(a,Math.min(b,n))
export const suave=t=>{t=limitar(t,0,1);return t*t*(3-2*t)}
export const INICIO={x:0,z:13}, ARENA={x:0,z:-36}, ARCO={x:0,z:-55}
export const areas=['vila','vara','pouso','voo','roda','discos','vaos','lentes','batalha','vigia','serpe','arco','fim']
export const capitulo=['O rio no céu','Na crista do vento','O céu ao contrário']
export const piso=()=>0
export const distancia=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const apoios=[0,24,48,72],fendas=[7,13,19]
export const FIM=1440,RIO=264
export function curso(s){
  return 19*Math.sin(s*.015)-8*Math.sin(s*.025)+5*Math.sin(.049*s)
}
export const nivel=s=>3+6*Math.sin(s*.022)+2*Math.cos(s*.043)
export const aneis=Array.from({length:18},(_,i)=>{
  const s=62+i*77
  return {s,x:curso(s)+4.8*Math.sin(i*1.6),y:nivel(s)+2.5*Math.sin(i*1.31)}
})
export const faíscas=aneis.flatMap((a,i)=>[0,1,2].map(n=>{
  const s=a.s-27+n*9
  return {s,x:curso(s)+(a.x-curso(a.s))*(n+1)/3,y:nivel(s)+(a.y-nivel(a.s))*(n+1)/3,i}
}))
export const leito=s=>3*Math.sin(s*.042)
export const mergulho=s=>1.15+24*suave(s/84)*(1-suave((s-88)/58))+.5*suave((s-226)/29)
export const faixa=s=>Math.sin(s*Math.PI/12)*1.1
export const planeta=s=>fendas.some(z=>Math.abs(s-z)<1.17)
export const missao=['vila','pouso','roda','discos','batalha']
