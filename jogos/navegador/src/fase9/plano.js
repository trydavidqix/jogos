export const limitar=(n,a,b)=>Math.max(a,Math.min(b,n))
export const distancia=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const INICIO={x:0,z:21},ARENA={x:0,z:-74},ARCO={x:0,z:-91}
export const GELO=[24,39,55]
export const OBJETOS=[
  {s:11,x:-1.55,tipo:'dado'}, {s:23,x:1.55,tipo:'dado'},
  {s:39,x:0,tipo:'lapis'}, {s:56,x:-1.5,tipo:'novelo'},
  {s:69,x:1.6,tipo:'dado'}, {s:86,x:0,tipo:'lapis'},
  {s:99,x:-1.5,tipo:'novelo'}
]
export const areas=['chegada','mini','voo','sinos','ponte','batalha','lobo','arco','fim']
export const trechos=[
  [0,27,6,6,'Mesa'],[27,31,6,7,'Rampa'],[31,46,7,7,'Livros'],
  [46,61,7,.14,'Régua'],[61,80,.14,.14,'Tapete'],[80,82,.14,.51,'Soleira'],
  [82,88,.51,.51,'Soleira'],[88,90,.51,0,'Soleira'],[90,115,0,0,'Quintal']
]
export const trecho=s=>trechos.find(a=>s<a[1])??trechos.at(-1)
export function altura(s){
  const [a,b,y,h]=trecho(s)
  return y+(h-y)*limitar((s-a)/(b-a),0,1)
}
export const piso=()=>0
export const suave=t=>{t=limitar(t,0,1);return t*t*(3-2*t)}
export const capitulo=['Pegadas de cristal','Os ecos do vale','Seis no chão']
export const pata={x:-.82,z:3.62,y:.56}
