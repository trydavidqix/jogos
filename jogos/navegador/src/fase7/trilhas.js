import { descansando, devolver } from '../conforto/ajuste.js'
// O estado das mesas contém apenas números e listas pequenas.
export const nomes=['Fila de sementes','Dois pratos','Mapa do correio','Canteiro','Orvalho','Eco das folhas','Mosaico']
export const dicas=[
 ['Do menor ao maior','Qual tem menos pintinhas?'],
 ['Iguale os dois pesos','Quanto falta no prato vazio?'],
 ['Leve a carta até a casa','Qual caminho passa entre as pedras?'],
 ['Continue a fileira','O que vem de novo depois da última folha?'],
 ['Regue só os brotos secos','Quais flores cada canal alcança?'],
 ['Repita o eco','Qual desenho veio primeiro?'],
 ['Cubra as casas livres','Qual peça cabe sem cobrir outra?']
]
export const simbolos=['folha','gota','flor','sol','lua','fruto']
export function sorte(semente){
  let x=semente>>>0
  return n=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return Math.floor(x/4294967296*n)}
}
function trocar(a,r){
  for(let i=a.length-1;i>0;i--){
    const k=r(i+1);[a[i],a[k]]=[a[k],a[i]]
  }
  return a
}
const lista=n=>Array.from({length:n},(_,i)=>i)
export const etapas=n=>n+2
export function mesa(id,n,semente,rodada=0){
  const r=sorte(semente+rodada*12847+id*5123+n*311)
  const m={id,n,semente,rodada,feitas:[],opcoes:[],alvo:[],ver:false,erros:0,nivel:0}
  const op=m.opcoes
  const qtd=3+n
  switch(id){
    case 0:
      m.alvo=trocar(lista(9),r).slice(0,qtd).sort((a,b)=>a-b)
      m.opcoes=trocar([...m.alvo],r)
      break
    case 1:{
      const a=trocar(lista(qtd).map(v=>v+1),r)
      m.opcoes=a;m.peso=a.slice(0,2+Math.floor(n/2)).reduce((x,y)=>x+y)
      break
    }
    case 2:{
      const w=m.largura=3+Math.floor(n/2)
      const h=m.altura=4+n
      // Cada casa livre deve ter um sucessor na próxima linha.
      let livres=[r(w)]
      m.alvo=[livres]
      for(let y=1;y<h;y++){
        const possiveis=lista(w).filter(i=>livres.some(a=>Math.abs(a-i)<=1))
        livres=trocar(possiveis,r).slice(0,1+r(Math.min(3,possiveis.length)))
        m.alvo.unshift(livres)
      }
      m.inicio=livres[0]
      m.opcoes=[-1,0,1]
      break
    }
    case 3:{
      const seq=trocar(lista(6),r).slice(0,2+Math.floor(n/2))
      if(n>2)seq.splice(1,0,seq[0])
      m.opcoes=trocar([...new Set([...seq,...lista(3+Math.min(3,n))])],r)
      m.base=[...seq,...seq,...seq.slice(0,r(seq.length))]
      m.alvo=lista(2+n).map(i=>seq[(m.base.length+i)%seq.length])
      break
    }
    case 4:{
      // Um canal abre duas saídas, sem inundar brotos já regados.
      const k=2+Math.ceil(n/2)
      m.alvo=lista(k*2)
      const a=trocar([...m.alvo],r)
      for(let i=0;i<k;i++)op.push(a.slice(i*2,i*2+2))
      for(let i=0;i<Math.min(n,9-k);i++)op.push([a[i*2],a[(i*2+3)%a.length]])
      trocar(op,r)
      break
    }
    case 5:
      m.opcoes=trocar(lista(6),r).slice(0,Math.min(6,3+n))
      m.alvo=lista(2+Math.floor(n/2)).map(()=>m.opcoes[r(m.opcoes.length)])
      m.ver=true
      break
    case 6:{
      // Ladrilhos sobre uma grade 4 × 3. As peças escolhidas ficam travadas.
      const row=trocar([0,4,8],r)
      for(const y of row){
        if(r(2))op.push([y,y+1],[y+2,y+3])
        else op.push([y],[y+1,y+2,y+3])
      }
      m.alvo=lista(12)
      for(const x of trocar(lista(4),r).slice(0,Math.min(3,n)))op.push([x,x+4,x+8])
      trocar(op,r)
      break
    }
  }
  return m
}
const soma=a=>a.reduce((x,y)=>x+y,0)
export function preenchido(m,feitas=m.feitas){
  return feitas.flatMap(i=>m.opcoes[i])
}
export function completa(m,feitas=m.feitas){
  if(m.id===1)return soma(preenchido(m,feitas))===m.peso
  if(m.id===2)return feitas.length===m.altura-1
  return preenchido(m,feitas).length===m.alvo.length
}
export function coluna(m){return m.inicio+soma(preenchido(m))}
function cabe(m,f,usados,i){
  const v=m.opcoes[i]
  if(v===undefined)return false
  if(m.id===2)return !!m.alvo[f.length+1]?.includes(m.inicio+soma(usados)+v)
  if([0,3,5].includes(m.id))return m.alvo[f.length]===v
  if(m.id===1)return !f.includes(i)&&soma(usados)+v<=m.peso
  return !v.some(p=>usados.includes(p))
}
// Só se aceita um encaixe se o resto ainda puder ser completado.
export function opcoes(m){
  if(completa(m))return []
  const memo=new Map()
  function resolve(f){
    if(completa(m,f))return true
    const chave=f.reduce((k,v)=>k|(1<<v),0)
    if(!memo.has(chave)){
      const usados=preenchido(m,f)
      memo.set(chave,m.opcoes.some((_,i)=>cabe(m,f,usados,i)&&resolve([...f,i])))
    }
    return memo.get(chave)
  }
  const u=preenchido(m)
  return lista(m.opcoes.length).filter(i=>cabe(m,m.feitas,u,i)&&
    (![1,4,6].includes(m.id)||resolve([...m.feitas,i])))
}
export function colocar(m,i){
  if(completa(m)||m.ver||descansando(m,i))return 'espera'
  if(!opcoes(m).includes(i)){devolver(m,i);return 'erro'}
  m.tentadas=[];m.feitas.push(i)
  m.erros=m.nivel=0
  return completa(m)?'feito':'certo'
}
