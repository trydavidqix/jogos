import '../fase1/hud.css'
import './hud.css'
import {ILHAS,LANTERNAS,MESA,NO,PESCA,ESTACAS,distancia,limitar} from './plano.js'
import {marcas} from './arte.js'
const falas={
  praca:['O menino','Tudo apagado… Mas eu trouxe oito lembranças.'],
  todas:['A Guia','O Porto acordou. Falta o farol.'],
  cais:['A Guia','O mar está brincando com as tábuas. Olhe antes de correr!'],
  farol:['O menino','Olha! São eles! Vieram todos!'],
  no:['A Guia','Cada um ainda segura a sua linha. Desembarace a rede.'],
  rede:['O menino','Um puxão, estou aqui. Dois, estou segurando. Três…'],
  linha:['O menino','Pode soltar. Eu já sei voltar.'],
  gesto:['O menino','Ah. Agora é a minha vez de ir até você.']
}
function guia(j){
  const p=j.mov.pos,r=j.rede
  switch(j.modo){
    case 'praca':{const l=LANTERNAS.find(l=>!j.luzes[l.i]&&distancia(p,l)<2);return ['Porto das Velas',l?'F · Pousar a lembrança aqui':j.mao<0?'W · O cais está aberto':j.tempo<9?'WASD · Andar     Shift · Correr':'']}
    case 'cais':return ['Até o farol','Espaço · Saltar a onda     Shift · Correr']
    case 'farol':return ['A ilhota do farol',!j.acendeu?distancia(p,MESA)<2.4?'F · Mexer na lente':'W · Até a porta do farol':j.no?distancia(p,NO)<2.4?'F · Desembaraçar a rede':'S · A rede ficou no cais':'']
    case 'rede':{if(r.i===8)return ['Todas livres',r.fase==='solto'?'':'W · Voltar para a praia'];const e=ESTACAS[r.i];return ['A linha de '+(r.i===1?'bronze':ILHAS[r.i].guardiao.split(',')[0]),r.fase==='segura'?'':distancia(p,e)<2.2?'Segure F':'W · Até a próxima estaca']}
    case 'volta':return ['A praia',j.sentada?'WASD · Vá até ela':j.quieto>.05?'':'Pare um pouquinho']
    case 'gesto':return ['A vez de voltar',j.escolha?'WASD · Dê alguns passos':j.pesca.fase==='morde'?'F · Agora!':j.pesca.fase==='espera'?'Olhe a boia…':distancia(p,PESCA)<2?'E · Acenar     F · Pescar':'E · Acenar     F · Pescar na margem']
    default:return ['','']
  }
}
export function criarHud(el){
  el.className='f1-guia porto14'
  el.innerHTML=`<div class="f1-rosa"><div class="f1-missao"><strong></strong><span></span></div></div>
  <div class="etiqueta14" hidden><small></small><p></p></div>
  <div class="puxoes14" hidden><div>${['Estou aqui','Estou segurando','Pode soltar'].map(s=>`<span><i></i>${s}</span>`).join('')}</div><strong></strong></div>
  <div class="quieto14" hidden><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="27"/><circle class="v" cx="32" cy="32" r="27" pathLength="100"/></svg></div>
  <div class="titulo14" hidden><small>O Segredo das Oito Ilhas</small><h2>A raposa que pescou<br>um menino</h2></div>
  <div class="bilhete14" hidden>${marcas}<p>Quatro puxões querem dizer biscoito.<br>Posso pedir dois?</p></div>
  <div class="f1-teclas"></div><div class="f1-papel"><div><small></small><p></p></div></div>
  <div class="f1-fim" hidden><small>Fim</small><h2>A vez de voltar</h2><p>O Porto fica aceso para quando vocês quiserem.</p><button>Jogar de novo</button></div>`
  const $=s=>el.querySelector(s),pux=[...el.querySelectorAll('.puxoes14 span')]
  $('.f1-fim button').onclick=()=>{try{localStorage.setItem('volta-semente',JSON.stringify((JSON.parse(localStorage.getItem('volta-v1'))?.seed??0)+1));localStorage.removeItem('volta-v1')}catch{}location.reload()}
  let anterior='',viu=false,fala='praca',duracao=0,chave='',ecoa=0
  return {atualizar(j,dt){
    if(anterior!==j.modo){
      anterior=j.modo
      const pracaAcesa=j.modo==='praca'&&j.luzes.some(Boolean)
      if(falas[j.modo]&&j.modo!=='farol'&&!pracaAcesa){fala=j.modo;duracao=5.2}else duracao=0
    }
    duracao-=dt;ecoa-=dt
    for(const e of j.eventos){if(['todas','farol','no','linha'].includes(e)){fala=e;duracao=5};if(e==='falso'||e==='eco')ecoa=.3}
    if(!viu&&j.modo==='farol'&&j.facho>1.5&&!j.no){viu=true;fala='farol';duracao=5}
    const m=j.modo,r=j.rede,fim=m==='fim',e=j.etapa
    // Os três puxões: cada um enche a sua conta; no terceiro, o anel abre.
    const seg=m==='rede'&&(r.fase==='segura'||r.fase==='escapa'||r.fase==='solto');$('.puxoes14').hidden=!seg
    if(seg){pux.forEach((n,i)=>{n.classList.toggle('foi',r.puxao>i||r.fase==='solto');n.firstChild.style.transform=`scale(${1+(r.puxao===i||r.puxao===i+1&&r.pulso>.5?r.pulso*.45:0)})`})
      $('.puxoes14').classList.toggle('abre',r.janela);$('.puxoes14').classList.toggle('fraco',ecoa>0);$('.puxoes14').style.setProperty('--c',ILHAS[limitar(r.fase==='solto'?r.i-1:r.i,0,7)].cor)
      $('.puxoes14 strong').textContent=r.fase==='solto'?'Solta!':r.fase==='escapa'?'De novo, com calma':r.janela&&(r.i===0||j.dica>0||j.ritmo.passeio)?'Solte!':''}
    document.body.classList.toggle('fim14',fim);    $('.quieto14').hidden=!(m==='volta'&&!j.sentada&&j.quieto>.02);$('.quieto14 .v').style.strokeDashoffset=100-100*j.quieto
    $('.titulo14').hidden=!(fim&&e>7.5&&e<16);$('.bilhete14').hidden=!(fim&&e>17.5)
    const [meta,tecla]=guia(j),et=m==='praca'&&j.mao>=0?j.mao:-1,nova=[meta,tecla,fala,duracao>0,et,fim,j.terminada].join();if(nova===chave)return
    chave=nova
    $('.f1-rosa').hidden=fim;$('.f1-missao strong').textContent=meta
    $('.etiqueta14').hidden=et<0;if(et>=0){$('.etiqueta14 small').textContent=ILHAS[et].reliquia;$('.etiqueta14 p').textContent='“'+ILHAS[et].verso+'”'}
    $('.f1-teclas').hidden=!tecla||fim;$('.f1-teclas').textContent=tecla
    $('.f1-papel').hidden=fim||duracao<=0;$('.f1-papel small').textContent=falas[fala][0];$('.f1-papel p').textContent=falas[fala][1]
    $('.f1-fim').hidden=!j.terminada
  }}
}
