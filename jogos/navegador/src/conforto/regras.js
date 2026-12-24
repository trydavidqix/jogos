import {trilha} from './ajuste.js'
export const CHAVE='conforto-v1'
export const ritmos=['passeio','aventura','desafio']
export const volumes=['musica','ambiente','efeitos','vozes']
export const padrao=()=>({
  iniciado:false,combate:'aventura',pensamento:'aventura',calmo:false,
  musica:70,ambiente:80,efeitos:80,vozes:80,limite:true,
  brilho:100,claro:true,tremor:0,desfoque:100,elementos:100,pausa:20,
  pistas:{pensamento:trilha(),combate:trilha()}
})
export function mudarCalmo(p,ligar){
  if(ligar===p.calmo)return
  const baixos={musica:20,ambiente:25,efeitos:25,vozes:35,limite:true,brilho:25,claro:false,tremor:0,desfoque:0,elementos:20}
  if(ligar){
    p.anteriores=Object.fromEntries(Object.keys(baixos).map(k=>[k,p[k]]))
    for(const [k,v] of Object.entries(baixos))p[k]=typeof v==='number'?Math.min(p[k],v):v
  }else{
    const d=padrao()
    for(const k in baixos)p[k]=p.anteriores?.[k]??d[k]
    delete p.anteriores
  }
  p.calmo=ligar
}
export function ler(chave){
  try{return JSON.parse(window.localStorage.getItem(chave))}catch{return null}
}
export function gravar(chave,dados){
  try{window.localStorage.setItem(chave,JSON.stringify(dados));return true}catch{return false}
}
export function preferencias(dados=ler(CHAVE)){
  const p=padrao()
  if(!dados||typeof dados!=='object')return p
  for(const [k,v] of Object.entries(p)){
    const a=dados[k]
    if(typeof v==='boolean'&&typeof a==='boolean')p[k]=a
    if(typeof v==='string'&&ritmos.includes(a))p[k]=a
    if(typeof v==='number'&&Number.isInteger(a)&&a>=0&&a<=100&&(k!=='pausa'||[0,10,20,30].includes(a)))p[k]=a
  }
  for(const k in p.pistas){
    const t=dados.pistas?.[k]
    if(t&&[1,2,3,4,5].includes(t.degrau)){
      const copia=p.pistas[k]
      copia.degrau=t.degrau
      if([0,1,2].includes(t.rapidos))copia.rapidos=t.rapidos
      if([-1,0,1].includes(t.ultimo))copia.ultimo=t.ultimo
      if(Array.isArray(t.resumo))copia.resumo=t.resumo.filter(r=>Number.isInteger(r?.tentativas)&&r.tentativas>0&&Number.isFinite(r.segundos)&&Number.isInteger(r.ajudas)).slice(-12)
    }
  }
  if(p.calmo){
    p.calmo=false
    mudarCalmo(p,true)
    const val=preferenciasSimples(dados.anteriores)
    for(const k in p.anteriores)p.anteriores[k]=val[k]
  }
  return p
}
function preferenciasSimples(o){
  return preferencias({...o,calmo:false,pistas:null,anteriores:null})
}
export class Pausa{
  tempo=0
  avisou=false
  passo(dt,minutos,seguro){
    if(!minutos){this.zerar();return}
    this.tempo+=dt
    if(!seguro)return
    if(this.tempo>=minutos*60){this.zerar();return 'pausa'}
    if(!this.avisou&&this.tempo>=(minutos-2)*60){this.avisou=true;return 'aviso'}
  }
  zerar(){this.tempo=0;this.avisou=false}
}
export function combate(p,grau){
  const n=p.combate==='aventura'?grau:p.combate==='desafio'?5:1
  const passeio=p.combate==='passeio',calmo=p.calmo
  return {n,calmo,passeio,vel:[0,.8,.93,1,1.08,1.18][n],
    aviso:passeio?3.16:1.58*(1.3-.1*n),janela:passeio?10:7.2-.5*n,
    raio:passeio?2.36:1.83-.1*n,padroes:n<3?2:3,
    quantidade:calmo?Math.min(60,26+6*n):Math.round((.46+.18*n)*Math.max(.22,p.elementos/100)*420)}
}
