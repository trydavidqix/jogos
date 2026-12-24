import {icone as svg} from '../conforto/arte.js'
import {descansando} from '../conforto/ajuste.js'
import {capitulo} from './plano.js'
import {achados} from './viagem.js'
const selos=['sino','sol','fruto','trilha','lua','folha','gota','peixe']
const perguntas=['Qual sino sacudiu primeiro?','Para onde o raio precisa ir agora?']
const pistas=['Veja a altura do próximo sino.','Olhe o próximo cristal dourado.']
const setas=['↗','→','↘']
function raios(m,erro){
  const k=m.feitas.length,d=360/m.alvo.length
  const x=i=>58+i*d,y=i=>23+26*m.alturas[i]
  return `<svg class="raios" viewBox="0 0 480 156">
    <g fill="#ffc068"><circle cx="21" cy="${y(0)}" r="13"/><path stroke="#ffc65b" stroke-width="4" d="M21 ${y(0)}H58"/></g>
    ${m.alturas.map((a,i)=>`<path fill="${i<=k?'#ffcd70':i===k+1?'#ffe9b2':'#80cbed'}" stroke="#fff" stroke-width="2" d="M${x(i)} ${y(i)-13}l10 13-10 13-10-13Z"/>`).join('')}
    <polyline stroke="#ffb534" fill="none" stroke-width="5" points="${m.alturas.slice(0,k+1).map((_,i)=>x(i)+','+y(i)).join(' ')}"/>
    ${erro>=0?`<path stroke="#ff8364" stroke-width="3" d="M${x(k)} ${y(k)}l${d} ${(erro-1)*26}"/>`:''}
    <circle cx="${x(k)}" cy="${y(k)}" r="18" stroke="#ffc96b" stroke-width="2" fill="none"/>
    <g transform="translate(454 ${y(m.alvo.length)})"><path d="M-14 3h28l-7 11H-7Z" fill="#dca27c"/><path d="M-7 1Q-9-6 2-17Q1-8 7-6L9 1" fill="#fc8754"/></g>
    </svg>`
}
function atividade(v){
  const m=v.mesa,k=m.feitas.length,id=v.id
  const op=Array.from({length:m.qtd},(_,i)=>`<button data-peca="${i}" class="peca ${v.erro===i?'volta':''}" ${descansando(m,i)?'disabled':''}><small>${i+1}</small>${id?setas[i]:svg('sino')}</button>`).join('')
  const sinos=Array.from({length:m.qtd},(_,i)=>`<span style="font-size:${2.55-i*.31}em" data-sino="${i}">${svg('sino')}<b>${i+1}</b></span>`).join('')
  const pergunta=m.nivel>=2?pistas[id]:m.nivel?perguntas[id]:''
  return `<header>${id?'Braseiro':'Sinos de gelo'}　${m.rodada+1} / ${v.atual.limite}<button class="miudo" data-acao="menu">Conforto · O</button></header>
   <h2>${id?'Leve o sol pelo gelo':'Repita o eco'}</h2><div class="tabua geada">
   ${id?raios(m,v.erro):'<div class="sinos">'+sinos+'</div><p id="ouvir"></p>'}
   <button class="achado pos0" data-acao="achar" title="Examinar">${svg(v.segredos.includes(id)?'certo':selos[id])}</button></div>
   <p>${m.alvo.map((_,i)=>i<k?id?'●':m.feitas[i]+1:i===k?'◉':'○').join('　')}</p>
   <div class="opcoes">${op}</div><div class="resposta">${svg('raposa')} ${v.erro>=0?m.pista:pergunta||(v.duracao>0?v.mensagem:id?'Escolha a direção da luz.':'Use os números dos sinos.')}</div>
   <footer>${!id?'<button data-acao="virar">Ouvir · F</button>':''}${!v.pronta(1-id)?`<button data-mesa="${1-id}">⇄ ${id?'Sinos':'Braseiro'}</button>`:''}<button data-acao="dica">${m.nivel>=2&&!m.juntos&&k+1<m.alvo.length?'Fazer juntos':'Pedir pista'}</button></footer>`
}
export function eco(v){
  if(v.tela!=='mesa')return
  const msg=document.querySelector('.resposta')?.lastChild
  if(msg&&msg.textContent.trim()==='Escolha uma peça.')msg.textContent=v.id?' Escolha a direção da luz.':' Use os números dos sinos.'
  if(v.id!==0)return
  const o=document.getElementById('ouvir')
  if(!o)return
  if(v.mesa.ver){v.mesa.ver=false;v.repetir()}
  const atual=v.eco<0?-1:v.acende
  const chave=atual+' '+v.eco
  if(o.dataset.eco===chave)return
  o.dataset.eco=chave
  document.querySelectorAll('[data-sino]').forEach((el,i)=>el.classList.toggle('toca',atual===i))
  o.textContent=v.eco<0?'Sua vez!':'Olhe e escute…'
}
export const especial={
  mesa:atividade,
  feito:v=>`<p>${!v.id&&!v.pronta(1)?'Sino ouvido. Braseiro à frente. Gelo sob os pés.':!v.id?'Sino ouvido. Gelo sob os pés.':''}</p>${svg(selos[v.id])}<h2>${v.mensagem}</h2><button class="principal" data-acao="seguir">Continuar</button>`,
  capitulo:v=>`${svg(v.capitulo===2?'sino':'flor')}<h2>${v.capitulo}　${capitulo[v.capitulo-1]}</h2><p>${v.capitulo===2?'Dois pés na neve outra vez! Escolha o sino ou a luz.':'Se o gelo rachar, freie na faixa dourada.'}</p><button class="principal" data-acao="capitulo">Vamos!</button>`,
  caderno:v=>`<h2>Caderno de descobertas</h2><div class="achados">${achados.map((s,i)=>`<button data-uso="${i}" ${v.segredos.includes(i)?'':'disabled'}>${svg(selos[i])}<strong>${v.segredos.includes(i)?s:'·'}</strong></button>`).join('')}</div>`
}
export function missao(v){
  const j=v.j
  const [titulo,passos,i,direcao]={
    chegada:['Pegadas',['raposa','trilha'],j.mov.pos.z<11?1:0,'↑ Até a porta da cabana'],
    mini:['Quintal',['caixa','trilha','lua'],j.patim.s<32?0:j.patim.s<80?1:2,'W • Avance até a neve'],
    voo:['Resgate',['lua','raposa'],1,'Olhe o helicóptero'],
    sinos:['Dois sinais',['sino','sol'],0,'↑ F perto dos sinos'],
    ponte:['Freie',['gota','gota','gota'],j.fenda,'S na faixa dourada'],
    batalha:['Flocos',['lua','folha','gota'],j.batalha.padroes?.size||0,'Tente '+['J','K','L'][j.batalha.proximo]],
    lobo:['Solte o nó',['sol','sol','sol'],j.pisadas,'Pule na pata verde']
  }[j.modo]??['Flor das neves',['flor','arco'],1,'↑ Vá ao arco']
  return {titulo,passos,i,direcao}
}
