import { descansando } from '../conforto/ajuste.js'
import {icone as svg} from '../conforto/arte.js'
import {nomes,dicas,simbolos,preenchido,coluna,opcoes,etapas} from './trilhas.js'
import {achados,efeitos,blocos} from './viagem.js'
const selos=['folha','caixa','trilha','cog','gota','lua','arco','peixe']
const mapa=['sol','flor','trilha','cog','gota','lua','arco','peixe']
const ficha=n=>svg(simbolos[n])
const pontos=n=>`<span class="pontos">${'<i></i>'.repeat(n)}</span>`
const peso=n=>`<span class="peso">${svg('caixa')}<b>${n}</b></span>`
const mosaico=lista=>`<span class="azulejo">${Array.from({length:12},(_,i)=>`<i class="${lista.includes(i)?'pintado':''}"></i>`).join('')}</span>`
const fileira=lista=>lista.map(ficha).join('')
const area=(a,f)=>`<div class="mostra">${a}</div><p>${f}</p>`
function conteudo(m){
  const u=preenchido(m)
  switch(m.id){
    case 0:return area(u.map(n=>pontos(n+1)).join('')+'<b>?</b>','Comece com poucas pintinhas')
    case 1:return area(`<div class="balanca">${peso(m.peso)}<em>=</em>${peso(u.reduce((x,y)=>x+y,0))}</div>`,'Escolha as caixas do outro prato')
    case 2:{
      const x=coluna(m)
      return `<div class="mapinha" style="--col:${m.largura}">${[...m.alvo].reverse().map((linha,i)=>Array.from({length:m.largura},(_,k)=>{
        const aqui=i===m.altura-u.length-1&&k===x
        return `<span class="${aqui?'aqui':linha.includes(k)?'livre':''}">${aqui?svg('raposa'):i===0&&linha.includes(k)?svg('arco'):linha.includes(k)?'·':''}</span>`
      }).join('')).join('')}</div><p>Um passo para a linha de cima</p>`
    }
    case 3:return area(`<div class="padrao">${fileira(m.base)}</div><div>${fileira(u)}<b>?</b></div>`,'Complete a volta • '+u.length+' de '+m.alvo.length)
    case 4:return area(m.alvo.map(n=>`<span class="broto ${u.includes(n)?'molhado':''}">${svg(u.includes(n)?'flor':'folha')}${n+1}</span>`).join(''),'Abra um canal para dois brotos secos')
    case 5:return area(m.ver?fileira(m.alvo):fileira(u)+'<b>?</b>','Lembre a ordem • '+u.length+' de '+m.alvo.length)
    case 6:return area(mosaico(u),'Combine as peças sem sobrepor')
  }
}
function opcao(m,o){
  return [()=>pontos(o+1),()=>peso(o),()=>['↖','↑','↗'][o+1],()=>ficha(o),
    ()=>svg('gota')+o.map(x=>x+1).join(' + '),()=>ficha(o),()=>mosaico(o)][m.id]()
}
export function atividade(v){
  const m=v.mesa,g=blocos[v.grupo],id=v.id
  const muda=g.filter(k=>k!==id&&!v.pronta(k))
  const dica=m.nivel>=2?opcoes(m)[0]:-1
  const a=m.ver?'<button data-acao="virar" class="principal">Já vi • Enter</button>':m.opcoes.map((o,i)=>{
    const feito=[0,1,4,6].includes(id)&&m.feitas.includes(i)
    return `<button data-peca="${i}" class="peca ${v.erro===i?'volta':''} ${dica===i?'olhe':''}" ${feito||descansando(m,i)?'disabled':''}>
      <small>${i+1}</small>${feito?svg('certo'):opcao(m,o)}</button>`
  }).join('')
  return `<header><span>${nomes[id]}　${m.rodada+1} / ${etapas(m.n)}</span>
    <button class="miudo" data-acao="menu">Conforto · O</button></header>
    <h2>${dicas[id][0]}</h2>
    <div class="tabua">${conteudo(m)}
    <button class="achado pos${id}" data-acao="achar" title="${v.segredos.includes(id)?achados[id]:'Examinar'}">${svg(v.segredos.includes(id)?'certo':mapa[id])}</button></div>
    <div class="opcoes">${a}</div>
    <div class="resposta">${svg('raposa')} ${v.erro>=0?['Ainda há menos pintinhas.','Confira o peso que falta.','Procure grama na linha acima.','Onde a volta começa?','Dois brotos têm que beber.','Confira a ordem outra vez.','Vai sobrar um buraco!'][id]:m.nivel===1?dicas[id][1]:m.nivel===2?'Olhe a borda dourada.':v.duracao>0?v.mensagem:v.sinal?'Aqui em cima está a pista ↑':'Escolha uma peça.'}</div>
    <footer>${muda.map(k=>`<button data-mesa="${k}">⇄ ${nomes[k]}</button>`).join('')}
    ${id===5&&!m.ver?'<button data-acao="virar">Ver outra vez</button>':''}
    <button data-acao="dica">${m.nivel<2?'Pedir pista':'Fazer juntos'}</button></footer>`
}
export function caderno(v){
  return `<h2>Caderno de descobertas</h2><div class="achados">${achados.map((n,i)=>{
    const sim=v.segredos.includes(i)
    return `<button data-uso="${i}" ${sim?'':'disabled'}>${svg(mapa[i])}<strong>${sim?n:'·'}</strong>${sim?efeitos[i]:''}</button>`
  }).join('')}</div>`
}
export function missao(v){
  const j=v.j,b=j.batalha
  let passos,i,titulo,direcao
  if(j.modo==='chegada'){
    passos=['raposa','caixa','trilha'];i=j.mov.pos.z<3.8?1:0;titulo='Correio das raízes';direcao='↑ Até o furgão'
  }else if(j.modo==='correio'){
    passos=['caixa','caixa','caixa'];i=j.correio.entregues;titulo='Entregue a chuva';direcao=j.correio.caiu?'F • Recolher':j.correio.corda<.05?'F • Dar corda':'↑ Pela trilha'
  }else if(j.pequeno||j.modo==='ponte'){
    passos=['cog','gota','trilha'];i=j.pequeno?j.degrau<2?0:1:2;titulo='Acorde a árvore';direcao=j.pequeno?j.degrau===5?'F • Acordar':'Espaço • Saltar':'↑ Pela ponte'
  }else if(j.naArena){
    passos=['chifre','chifre','chifre'];i=j.pisadas;titulo='Solte o nó'
    direcao=j.modo==='cervo'?'Espaço • Nas hastes':['J • Folha','K • Bolota','L • Fruto'][b.proximo]
  }else{
    passos=['chifre','folha','arco'];i=j.terminada?3:2;titulo='A semente';direcao='↑ Até o arco'
  }
  return {passos,i,titulo,direcao}
}
export const especial={
  capitulo:v=>v.capitulo===2?
    `${svg('cog')}<p>Correio entregue • Três cartas</p><h2>2　Olhos de formiga</h2><p>${svg('cog')}　${svg('gota')}　${svg('trilha')}</p><button class="principal" data-acao="capitulo">Explorar</button>`:
    `${svg('chifre')}<p>O salgueiro acordou</p><h2>3　A árvore-mãe</h2><p>${svg('lua')}　${svg('chifre')}　${svg('arco')}</p><button class="principal" data-acao="capitulo">Atravessar</button>`,
  mesa:atividade,
  feito:v=>`${svg(selos[v.id])}<h2>${v.mensagem}</h2><button class="principal" data-acao="seguir">Continuar</button>`,
  escolha:()=>`<small>Mapa do correio</small><h2>Por onde vamos?</h2>
    <div class="caminhos"><button data-ramo="-1">${svg('flor')}Trilha das flores</button><button data-ramo="1">${svg('sol')}Trilha do sol</button></div>`,
  caderno
}
