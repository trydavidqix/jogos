import { devolver, descansando } from '../conforto/ajuste.js'

export const rodadas=n=>[2,2,3,3,4][n-1]
export const completa=m=>m.feitas.length===m.alvo.length
const matriz=(n,f)=>Array.from({length:n},(_,l)=>Array.from({length:n},(_,c)=>f(l,c)))
const chave=g=>g.flat().join('')

function juntar({n,a,b,gira},uniao=false){
  return matriz(n,(l,c)=>{
    const v=gira===90?b[n-1-c][l]:gira===180?b[n-1-l][n-1-c]:b[l][c]
    return uniao?a[l][c]|v:a[l][c]&v
  })
}
function lente(n,nivel,azar){
  const gira=nivel<3?0:nivel===3?90:nivel===4?180:90*(1+azar(2))
  const chapa=()=>matriz(n,()=>azar(2))
  const a=chapa(),b=chapa()
  // Uma passagem garantida em posição variável e uma casa fechada só em A.
  const l=azar(n),c=azar(n)
  function furar(col){
    if(gira===90)b[n-1-col][l]=1
    else if(gira===180)b[n-1-l][n-1-col]=1
    else b[l][col]=1
  }
  a[l][c]=1;furar(c)
  const vizinha=(c+1)%n
  a[l][vizinha]=0;furar(vizinha)
  const carta={n,a,b,gira},certa=juntar(carta)
  const opcoes=[certa],vistas=new Set([chave(certa)])
  function incluir(g){
    const k=chave(g)
    if(vistas.has(k)||opcoes.length>=n)return
    vistas.add(k);opcoes.push(g)
  }
  incluir(juntar(carta,true))
  if(gira)incluir(juntar({...carta,gira:0}))
  const inicio=azar(n*n)
  for(let i=0;opcoes.length<n;i++){
    const k=(i+inicio)%(n*n)
    incluir(matriz(n,(l,c)=>certa[l][c]^Number(l*n+c===k)))
  }
  return {...carta,opcoes}
}

// Colunas e linhas começam em zero. O primeiro ponto é a entrada antes da coluna 0.
export function seguir(carta,de){
  const caminho=[de]
  for(const [,k] of carta.trocas){
    if(de===k)de++
    else if(de===k+1)de--
    caminho.push(de)
  }
  return caminho
}
function linha(n,nivel,azar){
  const total=[4,5,7,9,11][nivel-1],trocas=[]
  for(let col=0;col<total;col++){
    const ultimo=trocas.at(-1)?.[1]
    let k=azar(col?n-2:n-1)
    if(col&&k>=ultimo)k++
    trocas.push([col,k])
  }
  // Uma quantidade ímpar de trocas não dá a identidade. No primeiro nível
  // as quatro trocas alternam entre os dois pares e deslocam as três linhas.
  const linhas=Array.from({length:n},(_,i)=>i)
  const partidas=linhas.filter(i=>seguir({trocas},i).at(-1)!==i)
  const de=partidas[azar(partidas.length)],fim=seguir({trocas},de).at(-1)
  return {n,trocas,de,opcoes:[fim,...linhas.filter(i=>i!==fim)]}
}

export function mesa(id,n,seed,rodada=0){
  let s=(seed+n*133+rodada*531)>>>0
  const azar=k=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return Math.floor(k*s/4294967296)}
  const qtd=3+Math.floor(n/2)
  const m={id,n,rodada,qtd,alvo:[],feitas:[],cartas:[],nivel:0,erros:0,tentadas:[]}
  for(let i=0;i<3;i++){
    let k=i?azar(qtd):(seed%qtd+rodada)%qtd
    if(k===m.alvo[i-1])k=(k+1)%qtd
    const carta=(id?linha:lente)(qtd,n,azar)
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
  const certo=m.id?seguir(c,c.de).at(-1)===o:chave(juntar(c))===chave(o)
  if(!certo){
    devolver(m,i)
    m.pista=m.id?'Troque de linha só quando o cruzamento tocar a sua.':
      c.gira?'Gire a segunda chapa antes de procurar a luz.':'Uma janela fechada já faz sombra.'
    return 'erro'
  }
  m.feitas.push(i);m.erros=m.nivel=0;m.tentadas=[];m.pista=''
  return completa(m)?'feito':'certo'
}
