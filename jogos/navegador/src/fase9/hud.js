import '../fase1/hud.css'
import './hud.css'
import { criarPainel } from '../batalha/hud.js'
import { ARCO,distancia,trecho,OBJETOS } from './plano.js'
const falas={
  chegada:['Lobo da geada','Cheiro de sal. Passo curto. Você de novo.'],
  mini:['O menino','O cristal me encolheu! Uma polegada! Agora caibo no bolso.'],
  voo:['O menino','Ei! Uma carona até os sinos?'],
  sinos:['Lobo da geada','Duas botas. Quatro patas. Neve funda.'],
  lobo:['Lobo da geada','Dois pés saíram da água. Quatro patas… Pera. Pulei uma linha.'],
  solta:['Lobo da geada','Rastro revisto. As patas já estavam na areia.'],
  ceu:['O menino','Será que alguém viu lá do céu?']
}
function guia(j){
  const p=j.mov.pos,b=j.batalha,q=j.patim,o=OBJETOS[q.passou],l=j.lobo
  switch(j.modo){
    case 'chegada':return ['Cordilheira de Cristal','Cabana do batedor',p.z<5?'F · Entre na cabana':'WASD · Siga as pegadas     Shift · Correr']
    case 'mini':return ['Uma polegada',trecho(q.s)[4],o&&o.s-q.s<9?(o.tipo==='lapis'?'Espaço · Pule o lápis!':o.x<0?'D · Pela direita!':'A · Pela esquerda!'):'W · Avançar    A D · Virar    S · Frear']
    case 'voo':return ['Estrela de lata','Resgate','']
    case 'sinos':return ['Os ecos do vale','Escolha a ordem',p.z<-6?'F · '+(p.x>.3?'Braseiro':'Sinos'):'↑ Até os sinos e o braseiro']
    case 'ponte':return ['Ponte de gelo',j.fenda+' / 3',j.falta<7?'S · Freie agora!':'W · Deslize até a faixa dourada']
    case 'batalha':return ['Flocos',Math.min(b.abertos,b.meta)+' / '+b.meta,b.venceu?'Caminho aberto!':b.carga>=80?'I · Mil flores':'J · Gorro     K · Estrela     L · Asas']
    case 'lobo':return ['Lobo da geada',j.pisadas+' / 3',l.fase==='preso'?'Espaço · Pule na pata verde!':l.fase==='sobe'?'Prepare o salto':'Espere a pata baixar']
    default:return ['Flor das neves','Arquipélago Celestial',j.abertura===1&&distancia(p,ARCO)<3?'F · Atravessar o arco':'Siga as pegadas']
  }
}
export function criarHud(el,enviar){
  el.className='f1-guia vale'
  el.innerHTML=`<div class="f1-rosa"><div class="f1-missao"><strong></strong><span></span></div></div>
  <div class="f1-teclas"></div>
  <div class="f1-papel"><div><small></small><p></p></div></div>
  <div class="f1-fim" hidden><small>Fase 9 • Cordilheira de Cristal</small><h2>Flor das neves</h2><p>Adiante, o Arquipélago Celestial.</p><button>Jogar de novo</button></div>`
  const $=s=>el.querySelector(s)
  $('.f1-fim button').onclick=()=>{try{localStorage.setItem('geada-semente',JSON.stringify((JSON.parse(localStorage.getItem('geada-v1'))?.seed??0)+1));localStorage.removeItem('geada-v1')}catch{}location.reload()}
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
      if(ev!==j.modo&&falas[ev]&&(ev!=='batalha'||!j.pisadas)){fala=ev;duracao=4.4}
      if(ev==='aviso'&&j.pisadas||ev==='golpe3')duracao=0
    }
    if(fala==='solta'&&duracao<=0){fala='ceu';duracao=4}
    const [meta,n,tecla]=guia(j)
    const batalha=j.modo==='batalha',esconde=j.batalha.foco||j.terminada
    painel(j.batalha,batalha)
    if(batalha){
      for(const node of [$('.placar').lastChild,$('.centena').firstChild]){
        if(node?.textContent.includes('brotos'))node.textContent=node.textContent.replace('brotos','flocos')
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
