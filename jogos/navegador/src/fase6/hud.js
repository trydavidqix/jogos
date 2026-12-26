import '../fase1/hud.css'
import './hud.css'
import { perto, SINO, BANCA, ARCO, PELOS } from './plano.js'
import { encaixe } from './jogo.js'

const notas={
  chegada:['Cavaleiro','A feira só abre depois da chamada.'],
  mira:['Mira','Aqui está o troco do frete. Um amuleto. Aguenta uma pancada.'],
  sino:['Cavaleiro','Ao toque do sino, declarem quantos voltaram.'],
  duelo:['Cavaleiro','Ordem da guarda! Ninguém passa enquanto faltar um passageiro.'],
  solta:['Cavaleiro','Registrei duas botas no cais. Não conferi se tinha menino dentro.'],
  esbarrou:['Opa!','De volta à largada. As cenouras continuam com você.'],
  perto:['Opa!','O rival chegou primeiro. Tente outra casa.'],
  escudo:['Amuleto de Mira','Aguentou a pancada!'],
  recuo:['Tente de novo','Saia do círculo vermelho antes do ataque.'],
  desfazer:['Mira','Assim não cabe. Clique num gato para tirar ou use R.'],
  apertado:['Mira','Aperto de bigodes! Tente girar o gato.'],
  invalida:['Salto em L','Duas casas em linha e uma de lado. Procure os círculos verdes.']
}
function instrucao(j){
  const p=j.mov.pos
  if(j.modo==='mesa'){
    const cheio=j.cenouras.size===3
    return [j.saida?'O sino tocou!':cheio?'Pule na casa do rival':'Pegue as cenouras',j.cenouras.size+' / 3',
      'Setas para escolher   •   Espaço ou clique para pular']
  }
  if(j.modo==='cheia')return ['Todo mundo coube!',(j.caixa.indice+1)+' / 3','E · Fazer carinho     F · Continuar']
  if(j.modo==='gatos'){
    const c=j.caixa
    return ['Acomode os gatos',(c.indice+1)+' / 3',
      encaixe(c,c.ativo,c.cursor,c.vertical)?'Setas · Mover     Espaço ou clique · Encaixar':'Não cabe aqui. Mova ou gire o gato.']
  }
  if(j.modo==='luta'){
    const f=j.chefe.fase
    return ['Cavaleiro de bronze',j.pisadas+' / 3',
      f==='ajoelhado'?'Espaço · Pule na cabeça dele!':f==='aviso'||f==='investida'?'Saia do círculo vermelho!':'Espere o cavaleiro abaixar.']
  }
  const ajuda='WASD · Andar     Shift · Correr     Espaço · Pular     R · Voltar'
  let dica=ajuda
  if(j.juntoMira)dica=j.feitos.has('mira')?'F · Ver recibo de Mira':'F · Falar com Mira, a feirante'
  else if(j.destino===SINO&&perto(p,SINO,3.3))dica='F · Jogar na feira'
  else if(j.destino===BANCA&&perto(p,BANCA,3.5))dica='F · Abrir a caixa dos gatos'
  else if(j.arco===1&&perto(p,ARCO))dica='F · Atravessar o arco'
  return [j.destino===SINO?'Vá ao sino da feira':j.destino===BANCA?'Visite a banca dos gatos':j.pisadas<3?'Atravesse a grade':'Siga até o arco da floresta',j.amuleto?'◆ Amuleto':'Valdora',dica]
}
export function criarHud(el,enviar){
  el.className='f1-guia feira'
  el.innerHTML=`
    <div class="f1-rosa"><div class="f1-missao"><strong></strong><span></span></div></div>
    <div class="f1-teclas"></div>
    <div class="f1-papel" hidden><div><small></small><p></p></div></div>
    <aside class="painel regras" hidden><small>Salto em L</small>
      <svg viewBox="0 0 106 76"><path fill="none" stroke="#fddc95" stroke-width="2" d="M3 3h100v70H3z M36 3v70M70 3v70M3 38h100"/>
      <path d="M20 56H87V20" fill="none" stroke="#6bffd3" stroke-width="5"/><circle cx="20" cy="56" r="7" fill="#ffcf4e"/><circle cx="87" cy="20" r="8" fill="#6bffd3"/></svg>
      <p>Duas casas em linha, uma de lado.</p><p><b>○</b> Pode pular</p><p><em>×</em> O rival vai cair aqui</p></aside>
    <aside class="painel lista" hidden><small>Gatos de Mira</small><section></section>
      <button data-acao="girar">Q · Girar</button><button data-acao="dica">H · Dica</button>
      <button data-acao="repor">R · Recomeçar</button></aside>
    <div class="acoes" hidden><button data-acao="carinho">E · Fazer carinho</button>
    <button data-acao="agir">F · Continuar</button></div>
    <div class="f1-fim" hidden><small>Fase 6 • Reino de Valdora</small>
    <h2>O nó se soltou!</h2><p>Duas botas vazias e uma coroa de cobre.</p>
    <p>Adiante, a Floresta dos Antigos.</p><button data-acao="reiniciar">Jogar de novo</button></div>`
  const $=s=>el.querySelector(s)
  el.addEventListener('click',e=>{
    const b=e.target.closest('button')
    if(!b)return
    document.querySelector('#tela').focus()
    if(b.dataset.acao==='reiniciar'){location.reload();return}
    enviar(b.dataset.gato!=null?{gato:Number(b.dataset.gato)}:{[b.dataset.acao]:true})
  })
  let tempo=0,velha='',fala='',ultimo='',recibo=false
  const papel=$('.f1-papel')
  function contar([nome,frase],duracao=4){
    tempo=duracao
    $('small').textContent=nome
    $('.f1-papel p').textContent=frase
  }
  return {atualizar(j,dt){
    if(!velha&&!j.feitos.has('sino'))contar(notas.chegada)
    tempo-=dt
    const gatos=j.modo==='gatos',cheia=j.modo==='cheia',mesa=j.modo==='mesa'
    for(const ev of j.eventos){
      if(notas[ev])contar(ev==='esbarrou'&&j.ritmo.perto?notas.perto:notas[ev],ev==='solta'?6:4)
      if(['mesa','banca','encaixou','grade','aviso'].includes(ev))tempo=0
      if(ev==='arco'&&j.feitos.has('mira'))recibo=true
      if(ev==='recibo'&&!j.eventos.includes('mira'))contar(['Recibo de Mira',
        '— Mas eu nunca paguei frete!\n— Pagou com um dente de leite. Fiquei anos procurando troco pra isso.\n— Então esse dente…\n— Tá na gaveta, mordendo os recibos. Tem uma pontinha tão fina…'],11)
    }
    if(recibo&&tempo<=0){
      recibo=false
      contar(['Menino','Esse galhinho no recibo é igual à minha vara.'])
    }
    const [meta,n,teclas]=instrucao(j)
    const nova=meta+n+teclas+j.modo+j.terminada+j.aviso
    if(velha!==nova){
      velha=nova
      $('strong').textContent=meta;$('.f1-missao span').textContent=n
      $('.f1-teclas').textContent=teclas
      $('.f1-rosa').hidden=$('.f1-teclas').hidden=j.terminada
      $('.f1-fim').hidden=!j.terminada
      $('.regras').hidden=!mesa
      $('.regras p:last-child').hidden=j.aviso==null
      $('.lista').hidden=!gatos
      $('.acoes').hidden=!gatos&&!cheia
      $('[data-acao="agir"]').hidden=!cheia
      el.dataset.modo=j.modo
    }
    const oculto=tempo<=0||j.terminada
    if(fala!==oculto){papel.hidden=oculto;fala=oculto}
    if(!gatos)return
    const c=j.caixa,k=c.indice+':'+c.ativo+':'+c.gatos.map(Boolean).join()
    if(k===ultimo)return
    ultimo=k
    $('section').innerHTML=c.forma.tamanhos.map((n,i)=>
      '<button data-gato="'+i+'" aria-pressed="'+(i===c.ativo)+'" aria-label="Gato '+(i+1)+', '+n+' casas">'+(i+1)+
      ' <i style="--pelo:#'+PELOS[i].toString(16)+'">'+'●'.repeat(n)+'</i>'+(c.gatos[i]?' ✓':'')+'</button>').join('')
  }}
}
