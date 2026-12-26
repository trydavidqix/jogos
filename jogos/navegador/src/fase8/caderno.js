import {icone as svg} from '../conforto/arte.js'
import {descansando} from '../conforto/ajuste.js'
import {nomes,formas} from './oficina.js'
import {achados,efeitos} from './viagem.js'
import {capitulos} from './plano.js'
const selos=['sol','trilha','lua','caixa','sino','fruto','raposa','peixe']
const perguntas=['Que roda toca os dois eixos?','Como contornar a prensa?','Que borda cabe aqui?','Qual peso está mais longe?']
const pistas=['Compare o total com a roda da esquerda.','Qual foi a última curva?','Procure pontas e cantos.','Compare peso × distância nos dois lados.']
const enunciados=['Faça os dentes se tocarem','Monte sua pista','Feche o molde','Equilibre a barra']
const silhuetas=['M0 -35 9 -9 35 0 9 9 0 35 -9 9 -35 0 -9 -9Z','M-12 -32A34 34 0 1 1 -12 32Q28 0 -12 -32','M-35 -22H35L17 -6V7L34 21H-34L-17 7V-6Z','M-29 -27H29L26 6 0 35 -26 6Z','M0 -32 28 -16 28 16 0 32 -28 16 -28 -16Z']
const molde=(i,a=0)=>`<svg viewBox="-40 -40 80 80" aria-label="${formas[i]}"><path fill="currentColor" transform="rotate(${a*90})" d="${silhuetas[i]}"/></svg>`
const roda=(d,x,rev)=>`<g transform="translate(${x} 60)"><g class="roda8" style="animation-direction:${rev?'reverse':'normal'};animation-duration:${d*.6}s">
  <circle r="${d*2-3}" fill="#b46b33" stroke="#ffca70" stroke-width="2"/>
  ${Array.from({length:d},(_,i)=>`<rect transform="rotate(${360*(i+(rev?.5:0))/d})" x="${2*d-4}" y="-2.7" width="7" height="5.4" fill="#ffca70"/>`).join('')}</g>
  <circle r="11" fill="#392031"/><text y="4" text-anchor="middle" fill="#fff5ce" font-size="12">${d}</text></g>`
function alavanca(m,a){
  const k=m.tentadas?.at(-1),d=m.opcoes[k]
  const giro=d?Math.sign(d*a.peso-a.massa*a.esquerdo)*6:0
  const passo=198/m.opcoes.length
  const peso=(x,n)=>`<g transform="translate(${x} 47) rotate(${-giro})">
    <path d="M0 0 -18 39h36Z" fill="none" stroke="#ffd99b" stroke-width="2"/>
    <rect x="-18" y="12" width="36" height="27" rx="6" fill="#ffb951"/>
    <text y="32" fill="#372536" font-size="17">${n}</text></g>`
  return `<svg class="trem8" viewBox="-250 0 500 116" text-anchor="middle">
    <path d="M0 42 -26 99H26Z" fill="#b1673b" stroke="#ffcf83" stroke-width="3"/>
    <g transform="rotate(${giro} 0 47)">
    <path d="M-210 47H210" stroke="#d99754" stroke-width="15" stroke-linecap="round"/>
    ${[-1,1].map(s=>m.opcoes.map(i=>`<circle cx="${s*i*passo}" cy="47" r="4" fill="#482c23"/><text x="${s*i*passo}" y="33" fill="#fff1cd" font-size="16">${i}</text>`).join('')).join('')}
    ${peso(-a.esquerdo*passo,a.massa)}${d?peso(d*passo,a.peso):''}
    <circle cy="47" r="9" fill="#ffdc82"/></g></svg>`
}
function conteudo(m){
  const k=m.feitas.length,a=m.alvo[k],v=m.feitas.map(i=>m.opcoes[i])
  if(m.id===0){
    const l=[m.inicio,...v],centros=m.eixos.map(x=>48+x*2/.0425)
    const d=(centros[k+1]-centros[k])/2
    return `<svg class="trem8" viewBox="0 0 ${centros.at(-1)+48} 114">
      ${centros.map((x,i)=>i<=k?roda(l[i],x,i%2):`<circle cx="${x}" cy="60" r="6" fill="${i===k+1?'#ffe995':'#ad8574'}"/>`).join('')}
      <path d="M${centros[k]} 98v6h${d*2}v-6" fill="none" stroke="#ffca70"/></svg>
      <p>${l[k]} + ? = ${Math.round(d)} dentes</p>`
  }
  if(m.id===1)return `<div class="ferros">${m.alvo.map((o,i)=>`<span class="${k===i?'agora':''}">${i<k?['↰','↑','↱'][v[i]+1]:o===0?'▣':o===1?'◎':'⇈'}</span>`).join('')}</div>
    <p>${a===0?'Prensa no meio • Escolha um lado':a===1?'Volte ao meio pela curva oposta':'Continue reto nessa faixa'}</p>`
  if(m.id===2)return `<div class="negativo">${molde(a.forma,a.giro)}</div><p>O molde girou. Ache a mesma forma.</p>`
  return `${alavanca(m,a)}
    <p>${a.massa} × ${a.esquerdo} = ${a.peso} × ?　Onde pendurar o peso?</p>`
}
function atividade(v){
  const m=v.mesa,id=m.id
  const op=m.opcoes.map((o,i)=>`<button data-peca="${i}" class="peca ${v.erro===i?'volta':''}" ${descansando(m,i)?'disabled':''}><small>${i+1}</small>${id===0?'⚙ '+o:id===1?['↰','↑','↱'][i]:id===2?molde(o):'● '+o}</button>`).join('')
  const outro=5-id
  return `<header>${nomes[id]}　${m.rodada+1} / ${v.rodadas}<button class="miudo" data-acao="menu">Conforto · O</button></header>
   <h2>${enunciados[id]}</h2><div class="tabua fundicao">${conteudo(m)}
   <button class="achado pos0" data-acao="achar" title="Examinar">${svg(v.segredos.includes(id)?'certo':selos[id])}</button></div>
   <p>${m.alvo.map((_,i)=>i<m.feitas.length?'●':i===m.feitas.length?'◉':'○').join('　')}</p>
   <div class="opcoes">${op}</div><div class="resposta">${svg('raposa')} ${v.erro>=0?m.pista:m.nivel>=2?pistas[id]:m.nivel?perguntas[id]:v.duracao>0?v.mensagem:'Escolha uma peça.'}</div>
   <footer>${id>=2&&!v.pronta(outro)?`<button data-mesa="${outro}">⇄ ${nomes[outro]}</button>`:''}<button data-acao="dica">${m.nivel>=2&&!m.juntos&&m.feitas.length+1<m.alvo.length?'Fazer juntos':'Pedir pista'}</button></footer>`
}
export const especial={
  mesa:atividade,
  feito:v=>`${svg(selos[v.id])}<h2>${v.mensagem}</h2><button class="principal" data-acao="seguir">Continuar</button>`,
  capitulo:v=>`${svg(v.capitulo===2?'trilha':'sol')}<h2>${v.capitulo}　${capitulos[v.capitulo-1]}</h2><p>${v.capitulo===2?'W acelera. O meio da régua dá impulso.':'Solte os besouros e encontre Brasa.'}</p><button class="principal" data-acao="capitulo">Vamos!</button>`,
  caderno:v=>`<h2>Caderno de descobertas</h2><div class="achados">${achados.map((n,i)=>{
    const sim=v.segredos.includes(i)
    return `<button data-uso="${i}" ${sim?'':'disabled'}>${svg(selos[i])}<strong>${sim?n:'·'}</strong>${sim?efeitos[i]:''}</button>`
  }).join('')}</div>`
}
export function missao(v){
  const j=v.j
  const [titulo,passos,i,direcao]={
    chegada:['Abra a válvula',['raposa','sol'],j.mov.pos.z<4?1:0,'↑ Até a roda de cobre'],
    bancada:['Oficina',['sol','trilha'],1,'↑ Até o carro'],
    corrida:['Rali',['trilha','trilha','trilha'],(j.rali?.volta||1)-1,'W • Acelere'],
    oficina:['Resfrie a forja',['lua','caixa'],+v.pronta(2)+ +v.pronta(3),'F • Examine a bancada'],
    travessia:['Olhe a ponte',['gota','arco'],1,'↑ Vá em frente'],
    batalha:['Besouros',['sol','lua','fruto'],Math.min(2,j.batalha.padroes?.size||0),'Tente '+['J','K','L'][j.batalha.proximo]],
    brasa:['Solte o nó',['sol','sol','sol'],j.pisadas,'Pule no martelo verde']
  }[j.modo]??['A jangada',['gota','arco'],1,'↑ Vá ao arco']
  return {titulo,passos,i,direcao}
}
