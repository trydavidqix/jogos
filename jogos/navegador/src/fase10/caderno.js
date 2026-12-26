import {icone as svg} from '../conforto/arte.js'
import {descansando} from '../conforto/ajuste.js'
import {capitulo} from './plano.js'
import {achados} from './viagem.js'
const selos=['lua','sol','trilha','gota','sino','folha','arco','peixe']
const perguntas=['Qual coluna mudou no reflexo?','Como dividir o caminho entre o sol e a estrela?']
const pistas=['Olhe onde a Lua está embaixo do Sol ou o Sol embaixo da Lua.','Os dois arcos até o eixo do espelho precisam ter o mesmo tamanho.']
function desenho(m,c,erro){
  const n=m.qtd
  if(!m.id){
    const marcas=(a,k)=>a.map((v,i)=>'<span class="'+(erro===i?'torto':'')+'">'+svg((k&&erro===i?!v:v)?'sol':'lua')+'</span>').join('')
    return '<div class="discos">'+marcas(c.coluna,0)+'</div><div class="discos baixo">'+marcas(c.falta,1)+'</div>'
  }
  const pos=(i,r=93)=>[Math.sin(i*Math.PI/n)*r,-Math.cos(i*Math.PI/n)*r]
  const linha=(i,j,cor,w=2)=>'<line x1="'+pos(i)[0]+'" y1="'+pos(i)[1]+'" x2="'+pos(j)[0]+'" y2="'+pos(j)[1]+'" stroke="'+cor+'" stroke-width="'+w+'"/>'
  let caminhos=''
  for(let i=0;i<n;i++)caminhos+=linha(i,i+n,'#76a3ad')+'<text x="'+pos(i,107)[0]+'" y="'+(5+pos(i,107)[1])+'" fill="#fff">'+(i+1)+'</text>'
  const [x,y]=pos(c.sol,80),[a,b]=pos(c.olho,80)
  const k=erro
  return `<svg class="compasso" viewBox="-145 -129 290 258" text-anchor="middle">
   <circle r="93" fill="none" stroke="#7ab3c1"/>${caminhos}
   <path d="M${x},${y}L0 0" stroke="#ffb135" stroke-width="4"/>
   ${k>=0?linha(k,k+n,erro>=0?'#f7835e':'#afffe6',4):''}
   ${erro>=0?'<path d="M0 0 L'+pos(2*erro-c.sol)+'" stroke="#f7835e" stroke-width="4"/>':''}
   ${m.nivel>=2?'<path d="M0 0 L'+a+','+b+'" stroke="#adfff2" stroke-width="3" stroke-dasharray="5 2"/>':''}<circle r="6" fill="#ffffec"/><circle cx="${x}" cy="${y}" r="11" fill="#ffb433" stroke="#ffe8b7" stroke-width="3"/>
   <path transform="translate(${a} ${b})" d="M0 -16L4 -4 15 0 4 4 0 16 -4 4 -15 0 -4 -4Z" fill="#adfff2" stroke="white"/></svg>`
}
function atividade(v){
  const m=v.mesa,k=m.feitas.length,id=v.id
  const op=m.cartas.slice(0,m.qtd).map((_,i)=>`<button data-peca="${i}" class="peca ${v.erro===i?'volta':''}" ${descansando(m,i)?'disabled':''}>${i+1}</button>`).join('')
  const pergunta=m.nivel>=2?pistas[id]:m.nivel?perguntas[id]:''
  return `<header>${id?'Astrolábio':'Discos da gravidade'}　${m.rodada+1} / ${v.atual.limite}<button class="miudo" data-acao="menu">Conforto · O</button></header>
   <h2>${id?'Reflita o sol na estrela':'Vire o par diferente'}</h2><div class="tabua celeste">
   ${desenho(m,m.cartas[k],v.erro)}
   <button class="achado pos0" data-acao="achar" title="Examinar">${svg(v.segredos.includes(id)?'certo':selos[id])}</button></div>
   <p>${m.alvo.map((_,i)=>i<k?'●':i===k?'◉':'○').join('　')}</p>
   <div class="opcoes">${op}</div><div class="resposta">${svg('raposa')} ${v.erro>=0?m.pista:pergunta||(v.duracao>0?v.mensagem:id?'Escolha o eixo no meio dos dois.':'Escolha uma coluna.')}</div>
   <footer><button data-acao="dica">${m.nivel>=2&&!m.juntos&&k+1<m.alvo.length?'Fazer juntos':'Pedir pista'}</button></footer>`
}
export const especial={
  mesa:atividade,
  feito:v=>`${svg(selos[v.id])}<h2>${v.mensagem}</h2><p>${v.id?'O vigia espera do outro lado.':'Salte na marca dourada.'}</p><button class="principal" data-acao="seguir">Continuar</button>`,
  capitulo:v=>`${svg(v.capitulo===2?'trilha':'sol')}<h2>${v.capitulo}　${capitulo[v.capitulo-1]}</h2><p>${v.capitulo===2?'W para rodar. A e D para equilibrar. Cada ilha é um apoio.':'Dois discos, um só céu. Vamos virar a gravidade?'}</p><button class="principal" data-acao="capitulo">Vamos!</button>`,
  caderno:v=>`<h2>Caderno de descobertas</h2><div class="achados">${achados.map((s,i)=>`<button data-uso="${i}" ${v.segredos.includes(i)?'':'disabled'}>${svg(v.segredos.includes(i)?selos[i]:'lua')}<strong>${v.segredos.includes(i)?s:'·'}</strong></button>`).join('')}</div>`
}
export function missao(v){
  const j=v.j
  const [titulo,passos,i,direcao]={
    vila:['Decolar',['raposa','trilha'],j.mov.pos.z<5?1:0,'W • Até a ponta da ponte'],
    vara:['Rio',['sol','gota'],j.voo.s<140?0:1,'W • Siga o rio'],
    pouso:['Asas',['trilha','folha'],1,'F perto da sela'],
    voo:['Vento',['sol','folha','lua'],Math.floor(j.voo.s/500),'W • Siga as argolas'],
    roda:['Apoios',['trilha','trilha','trilha'],j.roda.apoio/24,'A e D para equilibrar'],
    discos:['Gravidade',['sol','lua'],0,'F perto do disco'],
    vaos:['Gravidade',['sol','lua'],1,'Espaço • Pule na faixa dourada'],
    lentes:['Reflexo',['sol','arco'],1,'F perto do astrolábio'],
    batalha:['Vespas',['fruto','folha','gota'],j.batalha.padroes?.size||0,'Tente '+['J','K','L'][j.batalha.proximo]],
    vigia:['Vigia',['lua','sol'],1,'F no verde'],
    serpe:['Travas',['sol','sol','sol'],j.travas,'F no verde']
  }[j.modo]??['Pena',['folha','arco'],1,'↑ Vá ao arco']
  return {titulo,passos,i,direcao}
}
