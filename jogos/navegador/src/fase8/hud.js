import '../fase1/hud.css'
import './hud.css'
import { criarPainel } from '../batalha/hud.js'
import { ARCO, VALVULA, OFICINA, distancia } from './plano.js'
const falas={
  chegada:['Brasa','Sinto cheiro de ferro. E de pão. Trouxe pão?'],
  bancada:['Brasa','Destampou a panela! Agora esfria a forja!'],
  oficina:['Brasa','A válvula arrota. Eu tenho modos.'],
  travessia:['Brasa','Ô, faísca! Se derrubar a forja, quem conserta a porta?'],
  solta:['Brasa','Essa dobradiça é minha. A porta saiu boiando, com gente em cima.'],
  porta:['O menino','Naquela noite, quem seguiu as pegadas?']
}
function guia(j){
  const p=j.mov.pos,b=j.batalha,r=j.rali
  const f=j.fontes.find(o=>!o.carga&&distancia(o,p)<2.45)
  switch(j.modo){
    case 'chegada':return ['Coração Vulcânico','Brasa, o devorador',distancia(p,VALVULA)<3.7?'F · Abrir a válvula':'WASD · Andar     Shift · Correr     Espaço · Pular']
    case 'bancada':return ['Monte a pista','Bancada',p.z<-2.4?'F · Montar':'↑ Até o carro']
    case 'corrida':return [r.lugar+'º lugar',Math.floor(r.eu.s)+' / '+Math.floor(r.p.fim)+' m','W · Acelerar     A D · Virar     S · Frear']
    case 'oficina':return ['Resfrie a forja','Moldes e balança',distancia(p,OFICINA)<3.7?'F · '+(p.x>.4?'Balança':'Moldes'):'↑ Até a bancada']
    case 'travessia':return ['Atravesse a ponte','Salão da bigorna','W · Avançar     Shift · Correr']
    case 'batalha':return ['Solte os besouros',Math.min(b.abertos,b.meta)+' / '+b.meta,b.venceu?'O caminho se abriu!':f?'F · '+f.nome+'     J K L · Golpes':'J · Pinças     K · Placas     L · Chifre']
    case 'brasa':return ['Brasa, o devorador',j.pisadas+' / 3',j.brasa.fase==='preso'?'Espaço · Pule no martelo!':j.brasa.fase==='sobe'?'Prepare o salto':'Saia do círculo vermelho!']
    default:return ['Obsidiana viva','Cordilheira de Cristal',j.abertura===1&&distancia(p,ARCO)<3?'F · Atravessar o arco':'Siga até o arco dourado']
  }
}
export function criarHud(el,enviar){
  el.className='f1-guia forja'
  el.innerHTML=`<div class="f1-rosa"><div class="f1-missao"><strong></strong><span></span></div></div>
  <div class="f1-teclas"></div>
  <div class="f1-papel"><div><small></small><p></p></div></div>
  <div class="f1-fim" hidden><small>Fase 8 • Coração Vulcânico</small><h2>Obsidiana viva</h2><p>Adiante, a Cordilheira de Cristal.</p><button>Jogar de novo</button></div>`
  const $=s=>el.querySelector(s)
  $('.f1-fim button').onclick=()=>{try{localStorage.removeItem('forja-v1')}catch{}location.reload()}
  const painel=criarPainel(el,enviar)
  let anterior='',fala='chegada',duracao=0,chave=''
  return {atualizar(j,dt){
    if(anterior!==j.modo){
      anterior=j.modo
      if(falas[j.modo]){fala=j.modo;duracao=5}
      else duracao=0
    }
    duracao-=dt
    for(const ev of j.eventos){
      if(falas[ev]&&(ev!=='batalha'||!j.pisadas)){fala=ev;duracao=4.4}
      if(ev==='aviso'||ev==='golpe3')duracao=0
    }
    if(fala==='solta'&&duracao<=0){fala='porta';duracao=4}
    const [meta,n,tecla]=guia(j)
    const batalha=j.modo==='batalha',esconde=j.batalha.foco||j.terminada
    painel(j.batalha,batalha)
    if(batalha){
      for(const node of [$('.placar').lastChild,$('.centena').firstChild]){
        if(node?.textContent.includes('brotos'))node.textContent=node.textContent.replace('brotos','besouros')
      }
    }
    const nova=[meta,n,tecla,fala,duracao>0,esconde].join()
    if(nova===chave)return
    chave=nova
    $('.f1-rosa').hidden=esconde
    $('.f1-missao strong').textContent=meta;$('.f1-missao span').textContent=n
    $('.f1-teclas').hidden=!tecla||esconde;$('.f1-teclas').textContent=tecla
    $('.f1-papel').hidden=esconde||duracao<=0
    $('.f1-papel small').textContent=falas[fala][0];$('.f1-papel p').textContent=falas[fala][1]
    $('.f1-fim').hidden=!j.terminada
  }}
}
