import '../fase1/hud.css'
import './hud.css'
import { criarPainel } from '../batalha/hud.js'
import { desenho } from '../mapa/desenhos.js'
import { ARCO,distancia,curso,aneis } from './plano.js'
const falas={
  vila:['Serpe da tempestade','Pela esquerda do vento! Depressa, que ele muda!'],
  vara:['O menino','Olha o rio! Vou fazer cócegas na água.'],
  voo:['Serpe da tempestade','À direita da nuvem! Da outra direita!'],
  impulso:['O menino','O vento da cauda me empurrou!'],
  pouso:['Serpe da tempestade','Suba até a chuva cair pra cima.'],
  roda:['Serpe da tempestade','Você aí embaixo! Meu norte está reto?'],
  serpe:['Serpe da tempestade','Daqui eu vi o farol no fundo do mar. Vai dizer que errei?'],
  aviso:['Serpe da tempestade','Esquerda! Quer dizer… espere o verde!'],
  solta:['Serpe da tempestade','Era o reflexo! Meu céu estava de ponta-cabeça!'],
  ceu:['O menino','Um espelho. Preciso ver o bilhete num espelho.']
}
function guia(j){
  const p=j.mov.pos,b=j.batalha,q=j.roda,v=j.voo
  switch(j.modo){
    case 'vila':return ['Arquipélago Celestial','Ponte dos ventos',p.z<3?'Espaço · Salte na varinha':'WASD · Até a varinha     Shift · Correr']
    case 'vara':return ['Varinha voadora',v.s<85?'Subida':v.s<148?'Mergulho':'Rasante','W · Voar     A D · Virar     Espaço · Subir     C · Descer']
    case 'pouso':return ['Montaria alada','Desfiladeiro',p.z<2.5?'F · Montar':'W · Até a sela']
    case 'voo':return ['Argolas  '+v.aneis.length+' / 18','✦  '+v.luzes.length,v.imp>0?'Impulso da Serpe!':'W · Voar    Shift · Acelerar    A D · Virar    Espaço / C · Subir e descer']
    case 'roda':return ['Apoios  '+q.apoio/24+' / 3',j.ritmo.passeio?'Passeio':Math.ceil(j.limite-q.relogio)+' s','W · Avançar    A D · Equilibrar']
    case 'discos':return ['Gravidade','Discos do céu',p.z<2?'F · Virar os discos':'W · Até o disco']
    case 'vaos':return ['Gravidade','78%','W · Avançar    Espaço · Salte na faixa dourada']
    case 'lentes':return ['Astrolábio','Reflexos',p.z<-25?'F · Acertar o espelho':'W · Até o astrolábio']
    case 'batalha':return ['Vespas',Math.min(b.abertos,b.meta)+' / '+b.meta,b.venceu?'Caminho aberto!':b.carga>=80?'I · Mil flores':'J · Listras     K · Coroa     L · Cauda']
    case 'serpe':case 'vigia':{
      const vigia=j.modo==='vigia'
      return [vigia?'Espírito vigia':'Serpe da tempestade',vigia?'':'Travas '+j.travas+' / 3',j.guardiao.fase==='aberto'?vigia?'F · Acorde o vigia!':'F · Trave agora!':'Espere o aro verde']
    }
    default:return ['Pena do vendaval','Deserto dos Ecos',j.abertura===1&&distancia(p,ARCO)<3?'F · Atravessar o arco':'W · Siga a pena']
  }
}
// Marcas fixas. Só o ponteiro gira quando muda a velocidade.
function mostrador(){
  const riscos=Array.from({length:51},(_,i)=>
    '<path transform="rotate('+((i-25)*4.88)+')" d="M0 -97V-'+(i%5?91:84)+'"/>')
  return '<svg viewBox="-100 -100 200 200" stroke="#f9da97" stroke-width="1.6" aria-hidden="true">'+riscos.join('')+'</svg>'
}
function vento(){
  const linhas=Array.from({length:48},(_,i)=>
    '<path transform="rotate('+(i*7.5)+')" d="M0 -150V-'+(i%3?91:84)+'"/>')
  return '<svg class="linhas" viewBox="-100 -100 200 200" preserveAspectRatio="none" stroke="#fff5ba" stroke-width=".28" aria-hidden="true">'+linhas.join('')+'</svg>'
}
function mapa(){
  const linha=Array.from({length:830},(_,i)=>{
    const s=i*2-60
    return (curso(s)*2.1).toFixed(2)+','+(-s)
  }).join(' ')
  const luzes=aneis.map(a=>'<circle cx="'+a.x*2.1+'" cy="'+(-a.s)+'" r="8"/>').join('')
  return `<svg class="mapa" viewBox="0 0 240 240" aria-label="Rota das argolas">
    <g fill="none" transform="translate(120 159)">
      <polyline points="${linha}" stroke="#3e8589" stroke-width="44"/>
      <polyline points="${linha}" stroke="#aadcd0" stroke-width="2"/>
      <g stroke="#ffc157" stroke-width="5">${luzes}</g>
    </g><path fill="#fffbda" d="M120 139L133 169 120 164 107 169Z"/></svg>`
}
function instrumentos(el){
  const g=el.querySelector('.altimetro'),rota=g.querySelector('.mapa g')
  const ponteiro=g.querySelector('b'),n=g.querySelector('em'),graus=g.querySelector('strong')
  let ultimo=-1
  return j=>{
    const v=j.voo,s=v.s
    const voo=j.modo==='voo'
    g.hidden=!voo
    if(!voo)return
    g.classList.toggle('vento',!!v.imp&&!j.conforto.calmo)
    if(j.tempo-ultimo<.05)return
    ultimo=j.tempo
    n.textContent=Math.round(v.v*3.6)
    ponteiro.style.transform='rotate('+(-122+Math.min(244,v.v*4.1))+'deg)'
    graus.textContent='O　 ·　 ◇　 '+Math.round(Math.atan((curso(s+2)-curso(s-2))/4)*57.3)+'° N　 ◇　 ·　 L'
    rota.setAttribute('transform','translate('+(120-2.1*(curso(s)+v.x))+' '+(159+s)+')')
  }
}
export function criarHud(el,enviar){
  el.className='f1-guia vale'
  el.innerHTML=`<div class="f1-rosa"><div class="f1-missao"><strong></strong><span></span></div></div>
  <div class="altimetro" hidden>${vento()}${mapa()}<strong></strong><div>${mostrador()}<b></b><em></em>km/h</div></div><div class="bilhete10" hidden>${desenho("farol")}${desenho("astrolabio")}</div><div class="f1-teclas"></div>
  <div class="f1-papel"><div><small></small><p></p></div></div>
  <div class="f1-fim" hidden><small>Fase 10 • Arquipélago Celestial</small><h2>Pena do vendaval</h2><p>Adiante, o Deserto dos Ecos.</p><button>Jogar de novo</button></div>`
  const $=s=>el.querySelector(s)
  $('.f1-fim button').onclick=()=>{try{localStorage.setItem('celeste-semente',JSON.stringify((JSON.parse(localStorage.getItem('celeste-v1'))?.seed??0)+1));localStorage.removeItem('celeste-v1')}catch{}location.reload()}
  const painel=criarPainel(el,enviar)
  const voar=instrumentos(el)
  let anterior='',fala='vila',duracao=0,chave=''
  return {atualizar(j,dt){
    voar(j)
    $('.bilhete10').hidden=j.modo!=='arco'||j.etapa<2||j.etapa>10
    if(anterior!==j.modo){
      anterior=j.modo
      if(falas[j.modo]){fala=j.modo;duracao=5}
      else duracao=0
    }
    duracao-=dt
    for(const ev of j.eventos){
      if(ev!==j.modo&&falas[ev]&&(ev!=='aviso'||j.travas===1)&&(ev!=='batalha'||!j.travas)){fala=ev;duracao=4.4}
      if(ev==='golpe3')duracao=0
    }
    if(fala==='solta'&&duracao<=0){fala='ceu';duracao=4}
    const [meta,n,tecla]=guia(j)
    const batalha=j.modo==='batalha',esconde=j.batalha.foco||j.terminada
    painel(j.batalha,batalha)
    if(batalha){
      for(const node of [$('.placar').lastChild,$('.centena').firstChild]){
        if(node?.textContent.includes('brotos'))node.textContent=node.textContent.replace('brotos','vespas')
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
