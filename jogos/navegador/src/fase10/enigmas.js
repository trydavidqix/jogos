import {devolver,descansando} from '../conforto/ajuste.js'
export const rodadas=n=>n+2
export const completa=m=>m.feitas.length===m.alvo.length
// Discos de polaridade oposta. Virar uma coluna troca a Lua pelo Sol
// em todas as suas casas. No outro jogo, um espelho divide o ângulo
// entre a estrela e o observador. Há 2*qtd posições na coroa de estrelas.
export function mesa(id,n,seed,rodada=0){
  let s=(seed+n*133+rodada*531)>>>0
  const azar=k=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return Math.floor(k*s/4294967296)}
  const qtd=3+Math.floor(n/2)
  const m={id,n,rodada,qtd,alvo:[],feitas:[],cartas:[],nivel:0,erros:0,tentadas:[]}
  for(let i=0;i<3+Math.floor(n/2);i++){
    let k=i?azar(qtd):(seed+rodada)%qtd
    if(i&&k===m.alvo[i-1])k=(k+1)%qtd
    if(id){
      const sol=(k+1+azar(qtd-1))%(2*qtd)
      m.cartas.push({sol,olho:(2*k-sol+2*qtd)%(2*qtd)})
    }else{
      const coluna=Array.from({length:qtd},(_,l)=>(l+k+azar(2))%2)
      const falta=coluna.map((v,l)=>l===k?1-v:v)
      m.cartas.push({coluna,falta})
    }
    m.alvo.push(k)
  }
  return m
}
export function colocar(m,i){
  if(!Number.isInteger(i)||i<0||i>=m.qtd||descansando(m,i)||completa(m))return 'espera'
  const c=m.cartas[m.feitas.length]
  const acerto=m.id?(2*i-c.sol+2*m.qtd)%(2*m.qtd)===c.olho:c.coluna[i]!==c.falta[i]
  if(!acerto){
    devolver(m,i)
    m.pista=m.id?'O raio saiu fora da estrela. Compare os dois ângulos.':'Esse par já está igual. Procure um par diferente.'
    return 'erro'
  }
  m.feitas.push(i);m.erros=m.nivel=0;m.tentadas=[];m.pista=''
  return completa(m)?'feito':'certo'
}
