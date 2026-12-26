import '../fase1/hud.css'
import './hud.css'
import {criarPainel} from '../batalha/hud.js'
import {ARCO,CAVALETE,DOBRA,GIZ,DESENHA,FERRAMENTA,distancia,limitar} from './plano.js'
import {CORES} from './cenario.js'
import {verso} from './arte.js'
const falas={
  galeria:['O menino','Um quadro… com um caminho lá dentro?'],
  fechado:['O menino','Ainda não abre. Falta alguma coisa.'],
  giz:['O menino','Eu virei desenho! E quem é aquele com cara de zangado?'],
  dobra:['Ínfera, a última dragonesa','Você saiu de um quadro? Então ainda sabe entrar nas histórias.'],
  batalha:['Ínfera','São só sombras de tinta. Mostre as suas cores.'],
  infera:['Ínfera','Pegue a corrente pelas partes frias. Eu seguro o resto.'],
  engana:['Ínfera','Ainda não! Essa esquenta de novo.'],
  solta:['Ínfera','Deixe a luz sair. Eu já consigo ver a dobra.'],
  verso1:['Ínfera','Idade do filhote no dia da pesca… três anos.'],
  verso2:['O menino','Então o filhote era eu?'],
  verso3:['Ínfera','Foi ela que pescou você.'],
  fim:['O menino','Já sei o que preciso dizer lá embaixo.']
}
const mundos=['','A pincel','Gravura','Quadradinhos!','Lousa']
function guia(j){
  const p=j.mov.pos,b=j.batalha
  switch(j.modo){
    case 'galeria':return ['Os quadros',mundos[j.estilo]||'Abismo Esquecido',!j.quadroAberto&&distancia(p,CAVALETE)<2.6?'F · Olhar a pintura':p.z>8?'WASD · Entre no quadro     Shift · Correr':'']
    case 'dobra':return ['A dobra','',distancia(p,DOBRA)<2.6?'F · Abrir o papel':'W · Até a mesa']
    case 'batalha':return ['Sombras de tinta',Math.min(b.abertos,b.meta)+' / '+b.meta,b.venceu?'Caminho aberto!':b.carga>=80?'I · Mil flores':'J · Listras     K · Coroa     L · Cauda']
    case 'vigia':return ['Espírito vigia','',j.guardiao.fase==='aberto'?'F · Acorde o vigia!':'Espere a luz dele acender']
    case 'infera':return ['Ínfera','Correntes '+j.travas+' / 3',j.guardiao.fase==='aberto'?'F · Solte agora!':'Espere o elo esfriar']
    case 'arco':return ['Arco da aurora','',j.abertura===1&&distancia(p,ARCO)<3?'F · Pegar o Coração da aurora':'W · Até o arco']
    default:return ['','','']
  }
}
const kits=['<path d="M4 34H96M4 34Q50 2 96 34M22 34V22M50 34V18M78 34V22"/>','<path d="M20 8H80M26 14L74 22 26 30 74 38 26 46"/>','<path d="M12 30Q14 4 50 4T88 30Q78 22 69 30 60 22 50 30 40 22 31 30 22 22 12 30ZM50 30V50Q50 58 42 54"/>']
function corrida(el){
  el.innerHTML=`<div class="fio">${GIZ.apoios.slice(1).map(s=>`<i class="casa" style="left:${s/GIZ.fim*100}%"></i>`).join('')}<i style="left:100%"></i><i class="feltro"></i><i class="eu"></i></div><div class="grito"></div>
   <div class="kits">${['Ponte','Mola','Guarda-chuva'].map((n,i)=>`<div style="--c:${CORES[i]}"><b>${'JKL'[i]}</b><svg viewBox="0 0 100 60">${kits[i]}</svg><span>${n}</span></div>`).join('')}</div>`
  const $=s=>el.querySelector(s),d=[...el.querySelectorAll('.kits div')];let tempo=0
  const pisca=(n,c)=>{n.classList.remove(c);void n.offsetWidth;n.classList.add(c)}
  const diz=(s,t=1.3)=>{$('.grito').textContent=s;tempo=t}
  return (j,dt)=>{
    el.hidden=j.modo!=='giz';if(el.hidden)return
    const g=j.giz
    for(const e of j.eventos){
      if(e==='desenho')pisca(d[g.desenhos.at(-1).ferramenta],'risca')
      if(e==='quebrou'){pisca($('.kits'),'erro');diz('O giz quebrou! Pense no obstáculo')}
      if(e==='apagado')diz('Apagou! Vamos desenhar de novo',1.6)
      if(e==='apoio')diz('Metade para trás!')
      if(e==='partida')diz('Corre!')
    }
    if(g.fase==='conta'&&g.t<1.8)diz(g.base?'De novo, com calma':'Espaço pula. J, K e L desenham',.1)
    tempo-=dt
    if(tempo<=0&&g.fase==='corre'){
      const proximo=g.pista.find(o=>o.s>g.s&&!g.desenhos.some(d=>d.id===o.id))
      if(proximo&&proximo.s-g.s<=DESENHA[0]){
        const nome={pedra:'Pedra',vao:'Vão curto',buraco:'Buraco largo',muro:'Muro',chuva:'Chuva'}[proximo.tipo]
        if(proximo.tipo in FERRAMENTA)diz(nome+' · Desenhe com J, K ou L',.1)
        else if(!g.y)diz(nome+' · Pule com Espaço',.1)
      }
    }
    $('.grito').hidden=tempo<=0
    const perto=g.pista.some(o=>o.tipo in FERRAMENTA&&o.s>g.s&&o.s-g.s<=DESENHA[0]&&!g.desenhos.some(x=>x.id===o.id))
    $('.kits').classList.toggle('perto',perto);d.forEach((n,i)=>n.classList.toggle('olhe',g.pista_dica===i))
    $('.eu').style.left=limitar(g.s/GIZ.fim,0,1)*100+'%';$('.feltro').style.left=limitar(g.apagador/GIZ.fim,-.02,1)*100+'%'
  }
}
export function criarHud(el,enviar){
  el.className='f1-guia abismo12'
  el.innerHTML=`<div class="f1-rosa"><div class="f1-missao"><strong></strong><span></span></div></div>
  <div class="lousa12" hidden></div><div class="gizes12" hidden>${CORES.map(c=>`<i style="--c:${c}"></i>`).join('')}</div><div class="nome12"></div>
  <div class="verso12" hidden></div><div class="f1-teclas"></div>
  <div class="f1-papel"><div><small></small><p></p></div></div>
  <div class="f1-fim" hidden><small>Fase 12 • Abismo Esquecido</small><h2>Coração da aurora</h2><p>As oito luzes estão acesas. Falta voltar ao Porto.</p><button>Jogar de novo</button></div>`
  const $=s=>el.querySelector(s)
  $('.f1-fim button').onclick=()=>{try{localStorage.setItem('abismo-semente',JSON.stringify((JSON.parse(localStorage.getItem('abismo-v1'))?.seed??0)+1));localStorage.removeItem('abismo-v1')}catch{}location.reload()}
  const painel=criarPainel(el,enviar),corre=corrida($('.lousa12')),marcas=[...el.querySelectorAll('.gizes12 i')]
  let anterior='',fala='galeria',duracao=0,chave='',cena=0
  return {atualizar(j,dt){
    corre(j,dt)
    $('.gizes12').hidden=j.modo!=='galeria'||!j.estilo;marcas.forEach((m,i)=>m.classList.toggle('tem',j.gizes[i]))
    if(anterior!==j.modo){anterior=j.modo;if(falas[j.modo]){fala=j.modo;duracao=5.4}else duracao=0}
    duracao-=dt
    for(const ev of j.eventos){
      if(ev!==j.modo&&falas[ev]&&ev!=='fechado'){fala=ev;duracao=4.4}
      if(ev==='golpe3')duracao=0
      if(ev==='quadro'&&mundos[j.estilo])$('.nome12').innerHTML=`<div class="estilo12 e${j.estilo}">${mundos[j.estilo]}</div>`
    }
    // O verso do bilhete, imagem a imagem.
    const v=j.modo==='arco'?j.etapa>13.5?3:j.etapa>9.2?2:j.etapa>5?1:0:j.modo==='fim'?4:0
    if(v!==cena){cena=v;const n=$('.verso12');n.hidden=!v;n.classList.toggle('tres',v===4)
      if(v===4)n.innerHTML=`<small>As oito luzes de Âmbar</small><div>${verso.join('')}</div><p>Quando ninguém precisa segurar, quem fica?</p>`
      else if(v){fala='verso'+v;duracao=4;n.innerHTML='<small>O verso do bilhete</small>'+verso[v-1]+`<p>${falas[fala][1]}</p>`}}
    const lousa=j.modo==='giz',[meta,n,tecla]=guia(j),batalha=j.modo==='batalha',esconde=j.batalha.foco||j.terminada
    painel(j.batalha,batalha)
    if(batalha)for(const node of [$('.placar').lastChild,$('.centena').firstChild])if(node?.textContent.includes('brotos'))node.textContent=node.textContent.replace('brotos','sombras')
    const nova=[meta,n,tecla,fala,duracao>0,esconde,lousa,v].join();if(nova===chave)return
    chave=nova
    $('.f1-rosa').hidden=esconde||lousa
    $('.f1-missao strong').textContent=meta;$('.f1-missao span').textContent=n
    $('.f1-teclas').hidden=!tecla||esconde;$('.f1-teclas').textContent=tecla
    $('.f1-papel').hidden=esconde||duracao<=0||v>0
    $('.f1-papel small').textContent=falas[fala][0];$('.f1-papel p').textContent=falas[fala][1]
    $('.f1-fim').hidden=!j.terminada
  }}
}
