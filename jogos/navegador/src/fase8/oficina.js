import { descansando, devolver } from '../conforto/ajuste.js'

export const nomes=['Válvula de basalto','Trilhos de bolso','Moldes de vidro','Braços da balança']
export const dentes=[8,12,16]
export const raio=d=>d*.0425
export const angulo=(d,i,t)=>((i%2?Math.PI:0)+(i%2?-1:1)*t*6)/d
export const formas=['estrela','lua','bigorna','escudo','gema']
export const lotes=n=>n+2
export const completo=m=>m.feitas.length===m.alvo.length
export function mesa(id,n,seed,rodada=0){
  let s=(seed+id*2513+n*541+rodada*36871)>>>0
  const r=k=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return Math.floor(k*s/4294967296)}
  const lista=(k,f)=>Array.from({length:k},(_,i)=>f(i))
  const m={id,n,seed,rodada,feitas:[],alvo:[],opcoes:[],erros:0,nivel:0}
  const k=2+Math.ceil(n/2)
  if(id===0){
    m.inicio=dentes[r(3)]
    m.alvo=lista(k,()=>dentes[r(3)])
    m.opcoes=dentes
    let x=0,ant=m.inicio
    m.eixos=[0,...m.alvo.map(d=>{x+=raio(d)+raio(ant);ant=d;return x})]
  }else if(id===1){
    // Cada bloco da ferradura desloca a saída duas faixas de bancada.
    // Pode-se escolher qualquer lado na primeira junção de cada par.
    m.opcoes=[-1,0,1]
    m.alvo=lista(2+Math.floor(n/2),()=>[0,r(2)?1:2]).flat()
  }else if(id===2){
    // As duas metades precisam fechar a mesma silhueta após o giro.
    m.opcoes=lista(Math.min(5,n+2),i=>(i+rodada)%5)
    m.alvo=lista(k,()=>({forma:m.opcoes[r(m.opcoes.length)],giro:r(n+1)%4}))
  }else{
    // Torque, não soma de caixas. Cada rodada tem várias hastes.
    m.opcoes=lista(n+2,i=>i+1)
    m.alvo=lista(k,()=>{
      const peso=1+r(n+1),furo=1+r(n+2),momento=peso*furo
      const possiveis=m.opcoes.filter(a=>momento%a===0)
      const esquerdo=possiveis[r(possiveis.length)]
      return {esquerdo,massa:momento/esquerdo,peso}
    })
  }
  return m
}
export function avaliar(m,i){
  const k=m.feitas.length,a=m.alvo[k],v=m.opcoes[i]
  if(v===undefined||completo(m))return 'espera'
  if(m.id===0){
    const antes=k?m.opcoes[m.feitas[k-1]]:m.inicio
    const folga=m.eixos[k+1]-m.eixos[k]-raio(antes)-raio(v)
    return Math.abs(folga)<.00001?'':folga>0?'Os dentes não se tocam.':'As duas rodas se atropelam!'
  }
  if(m.id===1){
    const lado=m.opcoes[m.feitas[k-1]]
    if(!a)return v?'':'A prensa bloqueia o meio.'
    if(a===1)return v===-lado?'':'Volte à faixa do meio.'
    return v===0?'':'Siga na faixa que escolheu.'
  }
  if(m.id===2)return v===a.forma?'':'Gire a borda na cabeça. As pontas combinam?'
  const diferenca=a.esquerdo*a.massa-a.peso*v
  return !diferenca?'':diferenca>0?'Afaste o peso do centro.':'Traga o peso mais para perto.'
}
export const opcoes=m=>m.opcoes.map((_,i)=>i).filter(i=>avaliar(m,i)==='')
export function colocar(m,i){
  const motivo=avaliar(m,i)
  if(motivo==='espera'||descansando(m,i))return 'espera'
  if(motivo){devolver(m,i);m.pista=motivo;return 'erro'}
  m.feitas.push(i)
  m.erros=m.nivel=0;m.tentadas=[];m.pista=''
  return completo(m)?'feito':'certo'
}
