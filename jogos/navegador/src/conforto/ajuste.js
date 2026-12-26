// O degrau usado por um desafio fica fechado até a próxima largada.
const limitar=n=>Math.min(5,Math.max(1,n))
export const trilha=()=>({degrau:3,rapidos:0,ultimo:0,resumo:[]})
export const nivel=(ritmo,t)=>ritmo==='passeio'?1:ritmo==='desafio'?5:t.degrau
export function tentativa(ritmo,t){
  return {ritmo,degrau:nivel(ritmo,t),falhas:0,tempo:0,ajudas:0,seguidas:0,pico:0}
}
export function falhar(a){
  a.falhas++
  a.pico=Math.max(a.pico,++a.seguidas)
  return a.seguidas%2===0
}
// Uma peça já experimentada descansa até a próxima casa. Toques nela
// não fazem novas tentativas. A primeira repetição ainda chama a raposa.
export function descansando(m,i){
  return m.erros>=2 && !!m.tentadas?.includes(i)
}
export function devolver(m,i){
  m.erros++
  ;(m.tentadas??=[]).push(i)
}
export function fechar(t,a,referencia){
  if(a.ritmo!=='aventura')return
  t.resumo.push({tentativas:a.falhas+1,segundos:Math.round(a.tempo),ajudas:a.ajudas})
  if(t.resumo.length>12)t.resumo.shift()
  const cedo=!a.falhas&&!a.ajudas&&a.tempo<referencia
  t.rapidos=cedo?t.rapidos+1:0
  // Após uma descida, pelo menos três acertos rápidos antes de subir de novo.
  const passo=a.pico>=2?-1:t.rapidos>=(t.ultimo<0?3:2)?1:0
  if(passo){
    t.degrau=limitar(t.degrau+passo)
    t.rapidos=0
    t.ultimo=passo
  }
}
export function taxa(t){
  return t.resumo.length?t.resumo.filter(r=>r.tentativas<=2).length/t.resumo.length:null
}
