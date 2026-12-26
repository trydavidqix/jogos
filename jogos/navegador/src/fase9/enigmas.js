import { devolver,descansando } from '../conforto/ajuste.js'
export const rodadas=n=>n+2
export const completa=m=>m.feitas.length===m.alvo.length
export function mesa(id,n,seed,rodada=0){
  // Um novo começo e cada rodada mudam ao menos a primeira escolha.
  let s=(seed+n*371+rodada*6791)>>>0
  const proximo=k=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return Math.floor(k*s/4294967296)}
  const qtd=id?3:Math.min(5,3+Math.floor(n/2))
  const m={id,n,rodada,feitas:[],alvo:[],alturas:[2],qtd,nivel:0,erros:0,tentadas:[]}
  for(let i=0;i<(id?n+2:Math.min(4,2+Math.floor((n+rodada)/3)));i++){
    let k=i?proximo(qtd):(seed+rodada)%qtd
    if(id){
      let y=m.alturas.at(-1)
      if(y+k-1<0||y+k-1>4)k=2-k
      m.alturas.push(y+k-1)
    }else if(k===m.alvo.at(-1))k=(k+1)%qtd
    m.alvo.push(k)
  }
  return m
}
export function colocar(m,i){
  if(!Number.isInteger(i)||i<0||i>=m.qtd||descansando(m,i)||completa(m))return 'espera'
  const k=m.alvo[m.feitas.length]
  if(i!==k){
    devolver(m,i)
    m.pista=m.id?(i<k?'A luz passou por cima.':'A luz passou por baixo.'):(i<k?'Procure um sino menor.':'Procure um sino maior.')
    return 'erro'
  }
  m.feitas.push(i);m.erros=m.nivel=0;m.tentadas=[];m.pista=''
  return completa(m)?'feito':'certo'
}
