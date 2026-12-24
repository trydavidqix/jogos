import {icone as svg} from '../conforto/arte.js'
import {descansando} from '../conforto/ajuste.js'
import {capitulo} from './plano.js'
import {achados} from './viagem.js'
const selos=['sol','arco','folha','lua','gota','trilha','fruto','peixe']
const perguntas=['De que lado a sombra foge?','O que era esquerda virou o quê?']
const dicas=['A sombra aponta sempre para o lado contrário ao sol.','O alto fica no alto. Só a esquerda e a direita trocam.']
const pos=(i,n,r)=>[Math.sin(i*Math.PI/n)*r,-Math.cos(i*Math.PI/n)*r].map(v=>v.toFixed(1))
// Mostrador com o sol escolhido, o símbolo a tocar e a sombra que a criança tem de prever.
function relogio(m,c,erro){
  const n=m.qtd,[ax,ay]=pos(c.alvo,n,80)
  let marcas=''
  for(let i=0;i<2*n;i++){const [x,y]=pos(i,n,93),[a,b]=pos(i,n,86);marcas+=`<path d="M${a} ${b}L${x} ${y}" stroke="#7a4b22" stroke-width="3"/>`}
  const sois=c.opcoes.map((o,i)=>{const [x,y]=pos(o,n,112);return `<g transform="translate(${x} ${y})"><circle r="14" fill="${erro===i?'#f0835c':'#ffbf47'}" stroke="#8c4d12" stroke-width="2.5"/><text y="6">${i+1}</text></g>`}).join('')
  let sombra=''
  const traco=(sol,cor,passos)=>{const [x,y]=pos(sol+n+passos,n,72);return `<path d="M0 0L${x} ${y}" stroke="${cor}" stroke-width="9" stroke-linecap="round" opacity=".75"/>`}
  if(erro>=0)sombra=traco(c.opcoes[erro],'#b5442b',c.passos)
  else if(m.nivel>=2)sombra=`<path d="M${pos(c.alvo+n-c.passos,n,96).join(' ')}L${ax} ${ay}" stroke="#39727c" stroke-width="3" stroke-dasharray="6 5"/>`
  return `<svg class="mostrador" viewBox="-135 -132 270 264" text-anchor="middle"><circle r="97" fill="#eec48a" stroke="#a66a33" stroke-width="5"/><circle r="62" fill="none" stroke="#c98f54" stroke-width="2"/>${marcas}${sombra}
   <path transform="translate(${ax} ${ay})" d="M0 -17Q15 0 0 17 -15 0 0 -17Z" fill="#2c7f86" stroke="#fff3d6" stroke-width="3"/><circle r="9" fill="#8c4d12"/>${sois}</svg>`
}
const figura=(f,cls='')=>{const n=f.length;return `<svg class="figura ${cls}" viewBox="-.2 -.2 ${n+.4} ${n+.4}">${f.flatMap((l,i)=>l.map((v,j)=>v?`<rect x="${j+.05}" y="${i+.05}" width=".9" height=".9" rx=".2"/>`:`<circle cx="${j+.5}" cy="${i+.5}" r=".07"/>`)).join('')}</svg>`}
function atividade(v){
  const m=v.mesa,k=Math.min(m.feitas.length,m.cartas.length-1),id=v.id,c=m.cartas[k]
  const op=c.opcoes.map((o,i)=>`<button data-peca="${i}" class="peca ${id?'eco':''} ${v.erro===i?'volta':''}" aria-label="Opção ${i+1}" ${descansando(m,i)?'disabled':''}>${id?figura(o):i+1}</button>`).join('')
  const pergunta=m.nivel>=2?dicas[id]:m.nivel?perguntas[id]:''
  const pedido=id?'Qual é a imagem no espelho?':c.passos?`Daqui a ${c.passos===1?'uma hora':'duas horas'}, a sombra toca a gota`:'Que sol faz a sombra tocar a gota?'
  return `<header>${id?'Espelho do nascente':'Relógio do poente'}　${m.rodada+1} / ${v.atual.limite}<button class="miudo" data-acao="menu">Conforto · O</button></header>
   <h2>${pedido}</h2><div class="tabua ecos">
   ${id?`<div class="vidro">${figura(c.figura,'mestre')}<i></i><b>?</b></div>`:relogio(m,c,v.erro)}
   ${!id&&c.passos?`<small class="horas">A cada hora a sombra anda ${'1 marca'} ↻</small>`:''}
   <button class="achado pos0" data-acao="achar" title="Examinar">${svg(v.segredos.includes(id)?'certo':selos[id])}</button></div>
   <p>${m.alvo.map((_,i)=>i<k?'●':i===k?'◉':'○').join('　')}</p>
   <div class="opcoes">${op}</div><div class="resposta">${svg('raposa')} ${v.erro>=0?m.pista:pergunta||(v.duracao>0?v.mensagem:id?'Olhe os cantos primeiro.':'Escolha um sol.')}</div>
   <footer><button data-acao="dica">${m.nivel>=2&&!m.juntos&&k+1<m.alvo.length?'Fazer juntos':'Pedir pista'}</button></footer>`
}
export const especial={
  mesa:atividade,
  feito:v=>`${svg(v.id?'arco':'sol')}<h2>${v.mensagem}</h2><p>${v.id?'Alguma coisa zumbiu atrás das ruínas.':'A ponte apareceu. Salte nas marcas douradas.'}</p><button class="principal" data-acao="seguir">Continuar</button>`,
  capitulo:v=>`${svg(v.capitulo===2?'trilha':'arco')}<h2>${v.capitulo}　${capitulo[v.capitulo-1]}</h2><p>${v.capitulo===2?'Chegue perto do tornado e plante a sonda com F. Perto demais, ele leva o carro!':'O deserto repete tudo, mas troca os lados.'}</p><button class="principal" data-acao="capitulo">Vamos!</button>`,
  caderno:v=>`<h2>Caderno de descobertas</h2><div class="achados">${achados.map((s,i)=>`<button data-uso="${i}" ${v.segredos.includes(i)?'':'disabled'}>${svg(v.segredos.includes(i)?selos[i]:'lua')}<strong>${v.segredos.includes(i)?s:'·'}</strong></button>`).join('')}</div>`
}
export function missao(v){
  const j=v.j
  const [titulo,passos,i,direcao]={
    oasis:['Oásis',['raposa','trilha'],j.mov.pos.z<2?1:0,'W • Até o carro'],
    caca:['Sondas',['sol','folha','lua'],j.caca.marcas.length,'F • Plante a sonda perto do tornado'],
    relogio:['Sombra',['sol','lua'],0,'F perto do relógio'],
    ponte:['Ponte',['trilha','arco'],1,'Espaço • Pule na marca dourada'],
    espelho:['Espelho',['sol','arco'],1,'F perto do espelho'],
    batalha:['Vespas',['fruto','folha','gota'],j.batalha.padroes?.size||0,'Tente '+['J','K','L'][j.batalha.proximo]],
    vigia:['Vigia',['lua','sol'],1,'F no verde'],
    mandibula:['Eco',['sol','sol','sol'],j.travas,'F no verde']
  }[j.modo]??['Olho de âmbar',['folha','arco'],1,'W • Vá ao arco']
  return {titulo,passos,i,direcao}
}
