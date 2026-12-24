import { devolver, descansando } from '../conforto/ajuste.js'

export const rodadas = n => n + 2
export const completa = m => m.feitas.length === m.alvo.length

const limites = {sol:[0,3],serra:[1,3],casa:[0,2],rio:[0,2],arvores:[1,4],barco:[0,2]}
const campos = Object.keys(limites)
const mesmo = (a,b) => campos.every(k=>a[k]===b[k])

function pintura(n,qtd,azar){
  const estilo=1+azar(4), outro=()=>1+(estilo+azar(3))%4
  const lugar={}
  for(const k of campos){
    const [min,total]=limites[k]
    lugar[k]=min+azar(total)
  }
  const opcoes=[{lugar:{...lugar},estilo:outro()}]
  // Cada distração muda uma janela diferente de atributos, sem tentativas aleatórias.
  const inicio=azar(campos.length), mudancas=n<3?4-n:n===3?2:1
  for(let i=1;i<qtd;i++){
    const copia={...lugar}
    for(let j=0;j<mudancas;j++){
      const k=campos[(inicio+i+j)%campos.length]
      const [min,total]=limites[k]
      copia[k]=min+(copia[k]-min+1+azar(total-1))%total
    }
    opcoes.push({lugar:copia,estilo:i===1?estilo:outro()})
  }
  return {lugar,estilo,opcoes}
}

// A folha dobrada fica no canto superior esquerdo. v dobra colunas, h dobra linhas.
function abrir(n,dobras,marcas,copiar=''){
  const g=Array.from({length:n},()=>Array(n).fill(0))
  const lados=(x,eixo)=>dobras.includes(eixo)?[x,copiar===eixo?x+n/2:n-1-x]:[x]
  for(const [l,c] of marcas)
    for(const i of lados(l,'h'))for(const j of lados(c,'v'))g[i][j]=1
  return g
}
function dobra(nivel,qtd,azar){
  const n=nivel<3?4:nivel<5?6:8
  const dupla=nivel>=4, eixo=azar(2)?'v':'h',outro=eixo==='v'?'h':'v'
  const dobras=dupla?[eixo,outro]:[eixo]
  const linhas=dobras.includes('h')?n/2:n,colunas=dobras.includes('v')?n/2:n
  // Uma única marca na primeira linha e coluna distingue copiar de espelhar.
  const marcas=[[0,0]],livres=[]
  for(let l=1;l<linhas;l++)for(let c=1;c<colunas;c++)livres.push([l,c])
  while(marcas.length<Math.min(nivel+1,4)&&livres.length)
    marcas.push(livres.splice(azar(livres.length),1)[0])
  const certa=abrir(n,dobras,marcas)
  const falta=certa.map(l=>[...l])
  falta[0][0]=0
  const opcoes=[certa,abrir(n,dobras,marcas,eixo),falta]
  if(dupla)opcoes.push(abrir(n,dobras,marcas,outro),abrir(n,[eixo],marcas))
  else if(qtd>3)opcoes.push(abrir(n,[],marcas))
  return {n,dobras,marcas,opcoes}
}

export function mesa(id,n,seed,rodada=0){
  let s=(seed+n*133+rodada*531)>>>0
  const azar=k=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return Math.floor(k*s/4294967296)}
  const qtd=3+Math.floor(n/2)
  const m={id,n,rodada,qtd,alvo:[],feitas:[],cartas:[],nivel:0,erros:0,tentadas:[]}
  for(let i=0;i<qtd;i++){
    let k=i?azar(qtd):(seed%qtd+rodada)%qtd
    if(k===m.alvo[i-1])k=(k+1)%qtd
    const carta=(id?dobra:pintura)(n,qtd,azar)
    const a=carta.opcoes
    for(let j=qtd-1;j>1;j--){
      const r=1+azar(j)
      ;[a[j],a[r]]=[a[r],a[j]]
    }
    ;[a[0],a[k]]=[a[k],a[0]]
    m.cartas.push(carta);m.alvo.push(k)
  }
  return m
}

export function colocar(m,i){
  if(!Number.isInteger(i)||i<0||i>=m.qtd||descansando(m,i)||completa(m))return 'espera'
  const c=m.cartas[m.feitas.length],o=c.opcoes[i]
  let certo
  if(m.id){
    const g=abrir(c.n,c.dobras,c.marcas)
    certo=g.every((l,y)=>l.every((v,x)=>v===o[y][x]))
  }else certo=o.estilo!==c.estilo&&mesmo(c.lugar,o.lugar)
  if(!certo){
    devolver(m,i)
    m.pista=m.id?'Conte as casas de cada pata até a dobra.':'A tinta mudou. E os detalhes da paisagem?'
    return 'erro'
  }
  m.feitas.push(i);m.erros=m.nivel=0;m.tentadas=[];m.pista=''
  return completa(m)?'feito':'certo'
}
