import {icone as svg} from '../conforto/arte.js'
import {descansando} from '../conforto/ajuste.js'
import {capitulo,ILHAS} from './plano.js'
import {achados} from './viagem.js'
import {chapa,claridade,rede,poste} from './arte.js'
const selos=['sol','gota','fruto','trilha','arco','folha','lua','peixe']
function atividade(v){
  const m=v.mesa,k=Math.min(m.feitas.length,m.cartas.length-1),id=v.id,c=m.cartas[k]
  const op=c.opcoes.map((o,i)=>`<button data-peca="${i}" class="peca arte ${v.erro===i?'volta':''}" aria-label="Opção ${id?o+1:i+1}" ${descansando(m,i)?'disabled':''}>${id?poste(o):claridade(o)}</button>`).join('')
  const fala=v.duracao>0?v.mensagem:id?'Uma linha só chega à raposa.':'A luz só passa onde as duas janelas estão abertas.'
  return `<header>${id?'A última linha':'A lente do farol'}　${m.rodada+1} / ${v.atual.limite}<button class="miudo" data-acao="menu">Conforto · O</button></header>
   <h2>${id?'Em que estaca acaba esta linha?':'Que desenho a luz faz na parede?'}</h2><div class="tabua porto">
   ${id?rede(c,m.nivel>=2?Math.ceil(c.trocas.length/2):0):`<div class="chapas">${chapa(c.a,0,c.gira)}<b>+</b>${chapa(c.b,c.gira)}<b>=</b><i>?</i></div>`}</div>
   <p class="regra14">${id?"Só uma linha é a sua: a laranja.":c.gira?"Gire a segunda chapa. A luz passa só onde as duas janelas estão abertas.":"A luz passa só onde as duas janelas estão abertas."}</p>
   <p>${m.alvo.map((_,i)=>i<k?'●':i===k?'◉':'○').join('　')}</p>
   <div class="opcoes">${op}</div><div class="resposta">${svg('raposa')} ${v.erro>=0?m.pista:fala}</div>
   <footer><button data-acao="dica">${m.nivel>=2&&!m.juntos&&k+1<m.alvo.length?'Fazer juntos':'Pedir pista'}</button></footer>`
}
export const especial={
  mesa:atividade,
  feito:v=>`${svg(v.id?'arco':'sol')}<h2>${v.mensagem}</h2><p>${v.id?'Oito linhas, oito amigos. Segure F e sinta os puxões.':'Olhe para o mar.'}</p><button class="principal" data-acao="seguir">Continuar</button>`,
  capitulo:v=>`${svg(['sol','trilha','folha'][v.capitulo-1]??'folha')}<h2>${v.capitulo}　${capitulo[v.capitulo-1]}</h2><p>${['O Porto está às escuras. Cada lembrança acende a lanterna da ilha de onde veio.','O farol está apagado há muito tempo. A mesa da lente fica na porta.','Ninguém precisa mais segurar a linha.'][v.capitulo-1]}</p><button class="principal" data-acao="capitulo">Vamos!</button>`,
  caderno:v=>`<h2>Caderno de descobertas</h2><div class="achados">${achados.map((s,i)=>`<button data-uso="${i}" ${v.segredos.includes(i)?'':'disabled'}>${svg(v.segredos.includes(i)?selos[i]:'lua')}<strong>${v.segredos.includes(i)?s:'·'}</strong></button>`).join('')}</div>`
}
export function missao(v){
  const j=v.j
  const [titulo,passos,i,direcao]={
    praca:['Lanternas',ILHAS.map(()=>'sol'),j.luzes.filter(Boolean).length,j.mao<0?'W • Vá até o cais':'De que ilha veio?'],
    cais:['Cais',['gota','trilha','sol'],1,'Espaço quando a onda vier'],
    farol:['Farol',['sol','trilha'],j.acendeu?1:0,j.acendeu?j.no?'F perto da rede':'Olhe para o mar':'F perto da mesa'],
    rede:['Linhas',ILHAS.map(()=>'arco'),j.rede.i,j.rede.i<8?'Segure F. Solte no terceiro':'W • Volte para a praia'],
    volta:['Praia',['folha','lua'],j.sentada?1:0,j.sentada?'Vá até ela':'Fique quietinho'],
    gesto:['Convite',['folha','lua'],1,j.escolha?'Dê alguns passos':'E acena • F pesca']
  }[j.modo]??['Porto',['sol'],1,'']
  return {titulo,passos,i,direcao}
}
