import {icone as svg,lago} from './arte.js'
import {ritmos,mudarCalmo,gravar,CHAVE} from './regras.js'
import {ligarPassagem,irParaIlhas} from '../jogo/passagem.js'
import './painel.css'

const titulos=['Passeio','Aventura','Desafio']
const faixas={musica:'Música',ambiente:'Ambiente',efeitos:'Efeitos',vozes:'Vozes',brilho:'Brilhos',tremor:'Tremor da câmera',desfoque:'Desfoque',elementos:'Elementos'}
function ritmo(p,k){
  return `<div class="ritmos">${ritmos.map((r,i)=>`<button data-ritmo="${k}" data-valor="${r}" aria-pressed="${p[k]===r}">${svg(['folha','trilha','sol'][i])}${titulos[i]}</button>`).join('')}</div>`
}
const escolha=(p,k,n)=>`<button data-chave="${k}" aria-pressed="${p[k]}">${n}　${p[k]?'✓':'○'}</button>`
function ajustes(p){
  return `<header><h2>Conforto e ritmo</h2>${escolha(p,'calmo','Modo calmo')}</header>
   <div class="dupla"><section><h3>Combate</h3>${ritmo(p,'combate')}</section><section><h3>Pensamento</h3>${ritmo(p,'pensamento')}</section></div>
   <div class="faixas">${Object.entries(faixas).map(([k,n])=>`<label>${n}<input data-som="${k}" type="range" min="0" max="100" value="${p[k]}"><output>${p[k]}</output></label>`).join('')}</div>
   <footer>${escolha(p,'limite','Limitar sons fortes')}${escolha(p,'claro','Clarões')}
   <label>Pausa <select aria-label="Pausa" data-pausa>${[10,20,30,0].map(n=>`<option value="${n}" ${p.pausa===n?'selected':''}>${n?n+' min':'Desligada'}</option>`).join('')}</select></label></footer>
   <footer><button data-acao="caderno">Caderno</button><button data-acao="lago">Cantinho da calma</button><button data-acao="ilhas">Ver as ilhas</button>
   <button class="principal" data-acao="voltar">Voltar • O</button></footer>`
}
const voltar='<button data-acao="voltar">Voltar • Esc</button>'
function tela(v,extras){
  const p=v.p
  switch(v.tela){
    case 'inicio':return `${svg('raposa')}<h2>Vamos juntos?</h2><h3>Qual é o seu ritmo?</h3>${ritmo(p,'combate')}
      <h3>Quer o modo calmo?</h3><div class="escolhe">${[false,true].map(a=>`<button data-calmo="${a}" aria-pressed="${p.calmo===a}">${svg(a?'lua':'sol')}${a?'Sim':'Não'}</button>`).join('')}</div>
      <footer><button data-acao="iniciar" class="principal">Jogar　↵</button></footer>`
    case 'menu':return ajustes(p)
    case 'pausa':return `${svg('sino')}<h2>Hora da pausa</h2><p>${v.guardou?'Seu caminho está salvo.':'A partida fica aberta aqui.'}</p>
      <footer><button data-acao="lago">Cantinho da calma</button>${voltar}</footer>`
    case 'ajuda':return `${svg('raposa')}<h2>Vamos tentar juntos?</h2><footer><button data-acao="dica" class="principal">Quero uma ajuda</button>
      <button data-acao="recusar">Tento de novo</button></footer>`
    case 'lago':return `<header>Cantinho da calma ${voltar}</header>${lago()}
      <footer><button data-acao="pescar" class="principal">${v.peixe===0?'Lançar a linha':v.peixe===1?'Olhe a boia':'Puxar a linha'} • F</button>
      <span>${v.pescados?'Você soltou o peixe!':''}</span></footer>`
    case 'caderno':return extras.caderno(v)+`<footer>${voltar}</footer>`
    default:return extras[v.tela](v)
  }
}
export function painel(v,telaJogo,extras,missao,limpar){
  const raiz=document.createElement('div')
  raiz.className='conforto'
  document.body.append(raiz)
  ligarPassagem()
  raiz.innerHTML=`<button class="abrir" data-acao="menu">☰　Conforto · O</button><div class="rota"></div>
    <div class="fala" aria-live="polite"></div><div class="nevoa" hidden><div class="cartao" role="dialog" aria-modal="true" aria-label="Conforto"></div></div>`
  const $=s=>raiz.querySelector(s),box=$('.cartao'),fundo=$('.nevoa')
  let antiga=null,placa='',recado='',marca='',pilha=[]
  const topo=()=>{v.tela=pilha.pop()??''}
  function mostrar(foco){
    limpar()
    const t=v.tela
    antiga=t;fundo.hidden=!t
    document.getElementById('hud').inert=!!t
    document.getElementById('hud').style.visibility=t?'hidden':''
    document.body.classList.toggle('calmo',v.p.calmo)
    if(!t){box.replaceChildren();telaJogo.focus();return}
    box.className='cartao '+t
    box.innerHTML=tela(v,extras)
    const alvo=(foco&&box.querySelector(foco))||box.querySelector('.principal, [data-peca]:not(:disabled)')||box.querySelector('button')
    alvo?.focus({preventScroll:true})
  }
  function menu(){
    if(v.tela==='inicio')return
    if(v.tela==='menu')topo()
    else{pilha.push(v.tela);v.tela='menu'}
    mostrar()
  }
  function aplicar(){
    v.aplicar()
    document.body.classList.toggle('calmo',v.p.calmo)
    if(v.p.iniciado)gravar(CHAVE,v.p)
  }
  raiz.addEventListener('input',e=>{
    const i=e.target,k=i.dataset.som
    if(k){
      v.p[k]=Number(i.value);i.nextElementSibling.value=i.value
      aplicar()
    }
    if(i.hasAttribute('data-pausa')){v.p.pausa=Number(i.value);v.pausa.zerar();aplicar()}
  })
  function acao(d){
    if(d.acao==='menu')return menu()
    let foco=''
    if(d.ritmo){
      v.p[d.ritmo]=d.valor
      if(v.tela==='inicio')v.p.pensamento=d.valor
      foco='[data-ritmo="'+d.ritmo+'"][data-valor="'+d.valor+'"]'
      aplicar()
    }
    if(d.chave||d.calmo){
      if(d.chave==='calmo'||d.calmo)mudarCalmo(v.p,d.calmo?d.calmo==='true':!v.p.calmo)
      else v.p[d.chave]=!v.p[d.chave]
      foco=d.chave?'[data-chave="'+d.chave+'"]':'[data-calmo="'+d.calmo+'"]'
      aplicar()
    }
    if(d.peca!=null){
      v.jogar(+d.peca)
      foco='[data-peca="'+d.peca+'"]:not(:disabled)'
    }
    if(d.mesa!=null)v.escolher(+d.mesa)
    if(d.ramo){
      v.ramo=Number(d.ramo);v.tela='';v.dizer(v.ramo<0?'Olha as flores vermelhas!':'Margaridas no caminho!')
      v.salvar()
    }
    if(d.uso!=null&&v.segredos.includes(+d.uso)){
      v.lembrar(+d.uso)
      if(+d.uso===7){pilha.push(v.tela);v.tela='lago'}
      else{while(pilha.length)topo()}
    }
    switch(d.acao){
      case 'capitulo':v.tela='';break
      case 'iniciar':v.p.iniciado=true;v.tela='';aplicar();break
      case 'voltar':topo();break
      case 'ilhas':v.salvar?.();irParaIlhas();return
      case 'dica':if(v.tela==='mesa')v.local='mesa';v.ajuda();break
      case 'recusar':v.tela=v.antes;break
      case 'seguir':v.seguir();break
      case 'achar':v.lembrar(v.id);break
      case 'virar':v.mesa.ver=!v.mesa.ver;break
      case 'lago':case 'caderno':pilha.push(v.tela);v.tela=d.acao;break
      case 'pescar':
        if(!v.peixe){v.peixe=1;v.morde=v.relogio+1.6;v.som='poca'}
        else if(v.peixe===2){v.peixe=0;v.pescados++;v.lembrar(7);v.som='perola'}
        pesca();return
    }
    mostrar(foco)
  }
  function pesca(){
    const b=$('[data-acao="pescar"]')
    if(!b)return
    b.textContent=['Lançar a linha • F','Olhe a boia','Puxar a linha • F'][v.peixe]
    b.nextElementSibling.textContent=v.peixe===2?'Mordeu!':v.pescados?'Você soltou o peixe!':''
    $('.lago').classList.toggle('mordeu',v.peixe===2)
  }
  raiz.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.disabled)acao(b.dataset)})
  window.addEventListener('keydown',e=>{
    if(v.tela==='mochila'||e.ctrlKey||e.altKey||e.metaKey)return
    if(e.code==='KeyO'){
      e.stopImmediatePropagation();e.preventDefault()
      if(!e.repeat)menu()
      return
    }
    if(!v.tela)return
    e.stopImmediatePropagation()
    if(e.key==='Tab'){
      const itens=[...box.querySelectorAll('button:not(:disabled),input,select')]
      if(document.activeElement===itens[e.shiftKey?0:itens.length-1]){
        e.preventDefault();itens[e.shiftKey?itens.length-1:0].focus()
      }
      return
    }
    if(e.target.matches?.('input,select')&&e.code!=='Escape')return
    if(e.repeat){e.preventDefault();return}
    if(e.code==='Escape'){
      e.preventDefault()
      if(v.tela==='menu')menu()
      else if(v.tela==='ajuda')acao({acao:'recusar'})
      else if(['caderno','lago','pausa'].includes(v.tela))acao({acao:'voltar'})
    }else if(v.tela==='lago'&&e.code==='KeyF')acao({acao:'pescar'})
    else if(v.tela==='mesa'&&/^Digit[1-9]$/.test(e.code))box.querySelector('[data-peca="'+(Number(e.key)-1)+'"]')?.click()
    else if(e.code.startsWith('Arrow')){
      e.preventDefault()
      const a=[...box.querySelectorAll('button:not(:disabled)')]
      const direcao=['ArrowUp','ArrowLeft'].includes(e.code)?-1:1
      a[(a.indexOf(document.activeElement)+direcao+a.length)%a.length]?.focus()
    }else if(e.key==='Enter'||e.code==='Space'){
      e.preventDefault()
      document.activeElement?.click()
    }
  },true)
  return function atualizar(){
    const t=v.tela,j=v.j
    if(t==='mochila')return
    if(t!==antiga){
      if(t==='pausa')pilha.push(v.antes)
      mostrar()
    }
    if(t==='lago'&&v.peixe===1&&v.relogio>=v.morde){v.peixe=2;pesca()}
    if(t==='mesa'){
      if(v.erro>=0&&v.relogio>=v.ate){v.erro=-1;box.querySelector('.volta')?.classList.remove('volta')}
      const msg=box.querySelector('.resposta').lastChild
      const dica=v.aviso>v.relogio?' Pausa em 2 minutos':v.sinal?' ↑ Veja o desenho':
        v.duracao<=0&&!v.mesa.nivel&&v.erro<0?' Escolha uma peça.':''
      if(dica&&msg.textContent!==dica)msg.textContent=dica
    }
    const fim=j.terminada||j.batalha.foco
    $('.abrir').hidden=!!t||fim
    $('.rota').hidden=$('.fala').hidden=!!t||fim
    if(t||fim)return
    const {passos,i,titulo,direcao}=missao(v)
    const chave=[titulo,i,j.modo].join()
    if(placa!==chave){
      placa=chave
      $('.rota').innerHTML=`<strong>${titulo}</strong>${passos.map((s,k)=>`<span class="${k===i?'agora':''}">${svg(k<i?'certo':s)}</span>`).join('')}`
    }
    const comentario=v.duracao>0?v.mensagem:v.sinal||v.dica>=2?direcao:''
    if(recado!==comentario){
      recado=comentario
      $('.fala').innerHTML=comentario?svg('raposa')+'<span></span>':''
      if(comentario)$('.fala span').textContent=comentario
    }
    if(marca!==j.modo){raiz.dataset.modo=marca=j.modo}
  }
}
