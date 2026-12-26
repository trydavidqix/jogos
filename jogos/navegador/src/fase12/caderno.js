import {icone as svg} from '../conforto/arte.js'
import {descansando} from '../conforto/ajuste.js'
import {capitulo,GIZ} from './plano.js'
import {achados} from './viagem.js'
import {pintura,aberta,dobrada} from './arte.js'
const selos=['gota','folha','sol','peixe','fruto','arco','lua','trilha']
const perguntas=['Quantos picos? De que lado está a casa?','Onde está a linha da dobra?']
const dicas=['Esqueça a tinta. Compare uma coisa de cada vez: sol, picos, casa, rio, árvores, barco.','Cada pata tem uma irmã do outro lado, à mesma distância da dobra.']
function atividade(v){
  const m=v.mesa,k=Math.min(m.feitas.length,m.cartas.length-1),id=v.id,c=m.cartas[k]
  const op=c.opcoes.map((o,i)=>`<button data-peca="${i}" class="peca arte ${v.erro===i?'volta':''}" aria-label="Opção ${i+1}" ${descansando(m,i)?'disabled':''}>${id?aberta(o):pintura(o.lugar,o.estilo)}</button>`).join('')
  const pergunta=m.nivel>=2?dicas[id]:m.nivel?perguntas[id]:''
  return `<header>${id?'A dobra que faltava':'O cavalete'}　${m.rodada+1} / ${v.atual.limite}<button class="miudo" data-acao="menu">Conforto · O</button></header>
   <h2>${id?'Como fica o papel aberto?':'Qual quadro mostra este mesmo lugar?'}</h2><div class="tabua abismo">
   ${id?dobrada(c):`<div class="mestre">${pintura(c.lugar,c.estilo)}</div>`}
   <button class="achado pos0" data-acao="achar" title="Examinar">${svg(v.segredos.includes(id)?'certo':selos[id])}</button></div>
   <p>${m.alvo.map((_,i)=>i<k?'●':i===k?'◉':'○').join('　')}</p>
   <div class="opcoes">${op}</div><div class="resposta">${svg('raposa')} ${v.erro>=0?m.pista:pergunta||(v.duracao>0?v.mensagem:id?'O papel está dobrado na linha azul.':'A tinta muda. O lugar, não.')}</div>
   <footer><button data-acao="dica">${m.nivel>=2&&!m.juntos&&k+1<m.alvo.length?'Fazer juntos':'Pedir pista'}</button></footer>`
}
export const especial={
  mesa:atividade,
  feito:v=>`${svg(v.id?'arco':'folha')}<h2>${v.mensagem}</h2><p>${v.id?'O papel abriu. E as sombras acordaram.':'A segunda moldura levantou o pano.'}</p><button class="principal" data-acao="seguir">Continuar</button>`,
  capitulo:v=>`${svg(['folha','trilha','arco'][v.capitulo-1]??'arco')}<h2>${v.capitulo}　${capitulo[v.capitulo-1]}</h2><p>${v.capitulo===1?'O mesmo caminho, em quatro pinturas. Procure os três gizes.':v.capitulo===2?'Fuja do apagador! Espaço pula. Desenhe com J, K e L o que resolve cada obstáculo.':'No fundo do mar, alguém segura uma corrente há muito tempo.'}</p><button class="principal" data-acao="capitulo">Vamos!</button>`,
  caderno:v=>`<h2>Caderno de descobertas</h2><div class="achados">${achados.map((s,i)=>`<button data-uso="${i}" ${v.segredos.includes(i)?'':'disabled'}>${svg(v.segredos.includes(i)?selos[i]:'lua')}<strong>${v.segredos.includes(i)?s:'·'}</strong></button>`).join('')}</div>`
}
export function missao(v){
  const j=v.j
  const [titulo,passos,i,direcao]={
    galeria:['Quadros',['sol','peixe','fruto'],j.gizes.filter(Boolean).length,j.quadroAberto?'Ache os três gizes':'W • Entre na moldura'],
    giz:['Corrida a giz',['trilha','trilha','arco'],GIZ.apoios.findLastIndex(s=>s<=j.giz.s),'J ponte • K mola • L guarda-chuva'],
    dobra:['Dobra',['folha','arco'],0,'F perto da mesa'],
    batalha:['Sombras',['fruto','folha','gota'],j.batalha.padroes?.size||0,'Tente '+['J','K','L'][j.batalha.proximo]],
    vigia:['Vigia',['lua','sol'],1,'F no verde'],
    infera:['Correntes',['lua','lua','lua'],j.travas,'F quando o elo esfriar']
  }[j.modo]??['Coração da aurora',['folha','arco'],1,'W • Vá ao arco']
  return {titulo,passos,i,direcao}
}
