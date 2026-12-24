import '../fase1/hud.css'
import './hud.css'
import { criarPainel } from '../batalha/hud.js'
import { ARCO,CARRO,RELOGIO,ESPELHO,LEVA,LONGE,RODADAS,TEMPO,distancia,limitar } from './plano.js'
import { CORES,NOMES } from './cenario.js'
const falas={
  oasis:['Mandíbula','Poente… ente… Gente? Quem chegou?'],
  caca:['O menino','Olha o tamanho dele! Vamos ver de pertinho.'],
  'aviso-vento':['O menino','O vento está virando. Para onde ele vai?'],
  levado:['O menino','Eu tô voaaando!'],
  relogio:['O menino','A sombra foge do sol. Então eu mando no sol!'],
  ponte:['Mandíbula','Cuidado com o vão! Vão… vão… Vão pra onde?'],
  espelho:['Mandíbula','Vire o outro espelho. Devagar. Meu focinho tá no meio.'],
  mandibula:['Mandíbula','Soltar, tar, tar… Foi só o que ouvi. Soltar quem?'],
  solta:['Mandíbula','Pode falar. Hoje eu engulo o eco.'],
  fim:['O menino','A Ínfera guardou o papel de verdade.']
}
function guia(j){
  const p=j.mov.pos,b=j.batalha
  switch(j.modo){
    case 'oasis':return ['Deserto dos Ecos','Oásis',distancia(p,CARRO)<3.2?'F · Entrar no carro':'WASD · Até o carro     Shift · Correr']
    case 'relogio':return ['Relógio do poente','',distancia(p,RELOGIO)<2.6?'F · Mexer no relógio':'W · Até o relógio']
    case 'ponte':return ['Ponte do eco',['Vão','Vão, vão','Vão, vão, vão'][Math.min(2,Math.floor(j.vao.s/11))],'W · Avançar    Espaço · Pule na marca dourada']
    case 'espelho':return ['Espelho do nascente','',distancia(p,ESPELHO)<2.6?'F · Olhar no espelho':'W · Até o espelho']
    case 'batalha':return ['Vespas',Math.min(b.abertos,b.meta)+' / '+b.meta,b.venceu?'Caminho aberto!':b.carga>=80?'I · Mil flores':'J · Listras     K · Coroa     L · Cauda']
    case 'vigia':return ['Espírito vigia','',j.guardiao.fase==='aberto'?'F · Acorde o vigia!':'Espere os olhos abrirem']
    case 'mandibula':return ['Mandíbula','Travas '+j.travas+' / 3',j.guardiao.fase==='aberto'?'F · Solte agora!':'Espere o eco voltar']
    default:return ['Olho de âmbar','Abismo Esquecido',j.abertura===1&&distancia(p,ARCO)<3?'F · Atravessar o arco':'W · Siga o olho de âmbar']
  }
}
const ALCANCE=90,metro=d=>limitar((d-LEVA)/(ALCANCE-LEVA),0,1)
function cacada(el){
  el.innerHTML=`<div class="placa"></div><div class="tempo"></div><div class="grito"></div>
   <div class="regua"><div class="lugar"></div><div class="metros"></div>
   <svg class="funil" viewBox="0 0 40 44"><path d="M2 3H38L31 12H9ZM10 15H31L27 23H15ZM16 26H27L23 33H18ZM19 36H24L21 43Z" fill="#fff0cf"/></svg>
   <div class="fita"><i class="perigo"></i><i class="bom"></i>${CORES.map((c,i)=>`<b style="--c:${c}" class="${i?'':'eu'}"></b>`).join('')}</div>
   <div class="vento"><svg viewBox="-20 -20 40 40"><path class="hoje" d="M0 -16L9 8 0 3 -9 8Z" fill="#fff0cf"/><path class="depois" d="M0 -20L7 -10 -7 -10Z" fill="#ffb52e"/></svg></div></div>
   <div class="ceuzinho" hidden></div>`
  const $=s=>el.querySelector(s),marcas=[...el.querySelectorAll('.fita b')]
  let grito=0,ultimo=-1,placa=''
  return (j,dt)=>{
    const on=j.modo==='caca';el.hidden=!on;if(!on)return
    const c=j.caca,t=c.tornado,todos=[c,...c.rivais],d=todos.map(o=>o.planta??distancia(o,t)),eu=d[0]
    const diz=(s,n=1.6)=>{$('.grito').textContent=s;$('.grito').classList.remove('sai');void $('.grito').offsetWidth;$('.grito').classList.add('sai');grito=n}
    for(const e of j.eventos){
      if(e==='sonda')diz('Sonda a '+Math.round(c.planta)+' m!')
      if(e==='longe')diz('Longe demais! Chegue mais perto')
      if(e==='levado')diz('O vento levou!')
      if(e==='ultrapassou')diz('Você passou na frente!')
      if(e==='partida')diz('Atrás dele!')
    }
    grito-=dt;$('.grito').hidden=grito<=0
    if(j.tempo-ultimo<.05&&!j.eventos.length)return
    ultimo=j.tempo
    const lugar=1+d.slice(1).filter(x=>x<eu).length
    $('.lugar').textContent=c.fase==='espera'?'W para partir':c.planta!=null?'Sonda plantada':['Mais perto!','2º mais perto','3º mais perto'][lugar-1]
    $('.lugar').className='lugar l'+lugar
    $('.metros').textContent=c.fase==='levado'?Math.round(c.ar)+' m de altura':Math.round(eu)+' m'
    $('.regua').classList.toggle('risco',eu<LEVA+8&&c.fase==='corre')
    marcas.forEach((m,i)=>{m.style.left=metro(d[i])*100+'%';m.classList.toggle('fixa',todos[i].planta!=null)})
    // Para onde o tornado vai agora e, quando o vento avisa, para onde vai virar.
    const giro=a=>'rotate('+((c.ang-a)*180/Math.PI)+')'
    $('.hoje').setAttribute('transform',giro(t.rumo));$('.depois').setAttribute('transform',giro(t.novo));$('.depois').style.opacity=t.aviso
    $('.tempo').textContent=j.ritmo.passeio?'Rodada '+c.rodada+' / '+RODADAS:Math.max(0,Math.ceil(TEMPO-c.relogio))+' s'
    const somas=todos.map((_,i)=>c.marcas.filter(m=>(i?m.rivais[i-1]:m.jogador)<=Math.min(m.jogador,...m.rivais)+1e-6).length)
    const html='<small>Rodada '+c.rodada+' / '+RODADAS+'</small>'+[0,1,2].sort((a,b)=>somas[b]-somas[a]||a-b).map(i=>`<div class="${i?'':'eu'}" style="--c:${CORES[i]}"><span>${NOMES[i]}</span><em>${'●'.repeat(somas[i])+'○'.repeat(RODADAS-somas[i])}</em></div>`).join('')
    if(html!==placa){placa=html;$('.placa').innerHTML=html}
    const p=$('.ceuzinho');p.hidden=c.fase!=='placar'
    if(!p.hidden&&c.marcas.length){
      const m=c.marcas.at(-1),l=[m.jogador,...m.rivais].map((x,i)=>[x,i]).sort((a,b)=>a[0]-b[0])
      const novo=`<h2>${m.lugar===1?'Você chegou mais perto!':NOMES[l[0][1]]+' chegou mais perto'}</h2>`+l.map(([x,i],k)=>`<div style="--c:${CORES[i]}"><b>${k+1}º</b><span>${NOMES[i]}</span><em>${x>=LONGE?'não plantou':Math.round(x)+' m'}</em></div>`).join('')
      if(p.innerHTML!==novo)p.innerHTML=novo
    }
  }
}
export function criarHud(el,enviar){
  el.className='f1-guia ecos11'
  el.innerHTML=`<div class="f1-rosa"><div class="f1-missao"><strong></strong><span></span></div></div>
  <div class="cacada" hidden></div><div class="bilhete11" hidden><p>olha</p><p class="torto">olha</p><small>A palavra lida ao contrário</small></div><div class="f1-teclas"></div>
  <div class="f1-papel"><div><small></small><p></p></div></div>
  <div class="f1-fim" hidden><small>Fase 11 • Deserto dos Ecos</small><h2>Olho de âmbar</h2><p>Adiante, o Abismo Esquecido.</p><button>Jogar de novo</button></div>`
  const $=s=>el.querySelector(s)
  $('.f1-fim button').onclick=()=>{try{localStorage.setItem('ecos-semente',JSON.stringify((JSON.parse(localStorage.getItem('ecos-v1'))?.seed??0)+1));localStorage.removeItem('ecos-v1')}catch{}location.reload()}
  const painel=criarPainel(el,enviar),caca=cacada($('.cacada'))
  let anterior='',fala='oasis',duracao=0,chave='',avisos=0
  return {atualizar(j,dt){
    caca(j,dt)
    $('.bilhete11').hidden=j.modo!=='arco'||j.etapa<2.4||j.etapa>11
    if(anterior!==j.modo){anterior=j.modo;if(falas[j.modo]){fala=j.modo;duracao=5}else duracao=0}
    duracao-=dt
    for(const ev of j.eventos){
      if(ev==='aviso-vento'&&avisos++)continue
      if(ev!==j.modo&&falas[ev]){fala=ev;duracao=ev==='levado'?2.4:4.4}
      if(ev==='golpe3')duracao=0
    }
    const correndo=j.modo==='caca',[meta,n,tecla]=correndo?['','',j.caca.planta!=null?'':'W · Acelerar    A D · Virar    Shift · Embalar    F · Plantar a sonda']:guia(j)
    const batalha=j.modo==='batalha',esconde=j.batalha.foco||j.terminada
    painel(j.batalha,batalha)
    if(batalha)for(const node of [$('.placar').lastChild,$('.centena').firstChild])if(node?.textContent.includes('brotos'))node.textContent=node.textContent.replace('brotos','vespas')
    const nova=[meta,n,tecla,fala,duracao>0,esconde,correndo].join()
    if(nova===chave)return
    chave=nova
    $('.f1-rosa').hidden=esconde||correndo
    $('.f1-missao strong').textContent=meta;$('.f1-missao span').textContent=n
    $('.f1-teclas').hidden=!tecla||esconde;$('.f1-teclas').textContent=tecla
    $('.f1-papel').hidden=esconde||duracao<=0
    $('.f1-papel small').textContent=falas[fala][0];$('.f1-papel p').textContent=falas[fala][1]
    $('.f1-fim').hidden=!j.terminada
  }}
}
