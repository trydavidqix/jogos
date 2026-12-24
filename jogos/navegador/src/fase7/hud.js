import '../fase1/hud.css'
import { criarPainel } from '../batalha/hud.js'
import { CORREIO, DEGRAUS, ARCO, distancia } from './plano.js'
const falas={
  chegada:['Cervo das raízes','Pise de leve. O salgueiro anda sonhando com chuva.'],
  correio:['Correio das raízes','Leve a chuva às três caixas de correio. Nas curvas, solte o acelerador.'],
  entrega:['Correio das raízes','Uma encomenda a menos. O furgão está mais leve!'],
  formiga:['Menino','Encolhi! Olha o tamanho dessa gota!'],
  queda:['Menino','Já sei! Vou direto pro próximo cogumelo.'],
  ponte:['Cervo das raízes','Ele acordou. Leve um pouco de manhã à mãe dele.'],
  batalha:['Cervo das raízes','Segure a vara. Quero ver onde seus dedos encontram os meus galhos.'],
  solta:['Cervo das raízes','Duas mãos pequenas. Lá se vai meu último galho de inverno.'],
  semente:['Menino','Tem um prego queimado preso na casca.']
}
function guia(j){
  const p=j.mov.pos,v=j.correio,b=j.batalha
  switch(j.modo){
    case 'chegada':return ['Encontre o furgão','Floresta dos Antigos',distancia(p,CORREIO)<3.85?'F · Entrar no furgão':'WASD · Andar     Shift · Correr     Espaço · Pular']
    case 'correio':return ['Entregue a chuva',v.entregues+' / 3  ·  '+(v.piso==='agua'?'Água':v.piso==='lama'?'Lama':'Terra'),
      v.caiu?'A caixa caiu!  F · Recolher':v.corda<.04?'Segure F para dar corda':v.risco>.48?'Devagar! Segure S para frear':'W · Acelerar     A D · Virar     S · Frear     F · Dar corda']
    case 'formiga':return ['Desperte o salgueiro',j.degrau+' / '+DEGRAUS.length,j.degrau===DEGRAUS.length?'F · Acordar o salgueiro':'Espaço · Pular no próximo cogumelo']
    case 'ponte':return ['Leve a luz pela ponte','Árvore-mãe','W · Avançar     Shift · Correr']
    case 'batalha':return ['Ilumine a árvore-mãe',Math.min(b.abertos,b.meta)+' / '+b.meta,
      b.venceu?'O caminho se abriu!':j.flor.aberta&&distancia(j.flor,p)<2.25?'F · Flor aberta!':
      b.ritmo?.padroes===2?'J · Folha     K · Bolota':'J · Folha     K · Bolota     L · Fruto']
    case 'cervo':return ['Cervo das raízes',j.pisadas+' / 3',j.cervo.fase==='baixo'?'Espaço · Pule nas hastes!':j.cervo.fase==='respira'?'O nó afrouxou!':'Saia do círculo vermelho!']
    default:return ['Semente do tempo','Coração Vulcânico',j.abertura===1&&distancia(p,ARCO)<3.3?'F · Atravessar o arco':'Siga até o arco dourado']
  }
}
export function criarHud(el,enviar){
  el.className='f1-guia floresta'
  el.innerHTML=`<style>
  .floresta .f1-missao{display:inline-flex;background:#132d28d9;padding:.49em 1.25em;border-radius:2em;white-space:nowrap}
  .floresta .f1-rosa{padding:.87em 0;background:none}
  .floresta .duelo{left:3%;transform:none;width:auto}
  .floresta .f1-papel{bottom:12%;width:min(23vw,340px);padding:1em}
  .floresta .f1-teclas{bottom:3%}
  .floresta .mola{position:absolute;top:5%;left:3%;width:17%;background:#142c2ed9;border-radius:1em;padding:.6em 1em}
  .mola i{display:block;min-height:.56em;margin:.22em 0;background:repeating-linear-gradient(105deg,#ffcd69 0 8px,#ffeeb7 8px 11px);border-radius:1em}
  </style><div class="f1-rosa"><div class="f1-missao"><strong></strong><span></span></div></div>
  <div class="mola">Corda<i></i></div><div class="f1-teclas"></div>
  <div class="f1-papel"><div><small></small><p></p></div></div>
  <div class="f1-fim" hidden><small>Fase 7 • Floresta dos Antigos</small><h2>Semente do tempo</h2><p>Adiante, o Coração Vulcânico.</p><button>Jogar de novo</button></div>`
  const $=s=>el.querySelector(s)
  $('.f1-fim button').onclick=()=>location.reload()
  const painel=criarPainel(el,enviar)
  let fala='chegada',duracao=5,chave=''
  return {atualizar(j,dt){
    duracao-=dt
    for(const ev of j.eventos){
      if(falas[ev]&&(ev!=='batalha'||!j.pisadas)){fala=ev;duracao=4.4}
      if(ev==='aviso'||ev==='golpe3')duracao=0
    }
    if(fala==='solta'&&duracao<=0){fala='semente';duracao=4}
    const [meta,n,tecla]=guia(j)
    const batalha=j.modo==='batalha',esconde=j.batalha.foco||j.terminada
    painel(j.batalha,batalha)
    if(j.modo==='correio')$('.mola i').style.width=Math.round(j.correio.corda*100)+'%'
    const nova=[meta,n,tecla,fala,duracao>0,esconde].join()
    if(nova===chave)return
    chave=nova
    $('.mola').hidden=j.modo!=='correio'
    $('.f1-rosa').classList.toggle('duelo',j.modo==='cervo')
    $('.f1-rosa').hidden=esconde
    $('.f1-missao strong').textContent=meta;$('.f1-missao span').textContent=n
    $('.f1-teclas').hidden=!tecla||esconde;$('.f1-teclas').textContent=tecla
    $('.f1-papel').hidden=esconde||duracao<=0
    $('.f1-papel small').textContent=falas[fala][0];$('.f1-papel p').textContent=falas[fala][1]
    $('.f1-fim').hidden=!j.terminada
  }}
}
