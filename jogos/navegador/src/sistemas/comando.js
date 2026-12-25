// Controle standard. Um único retrato por quadro, inclusive quando o menu pausa a fase.
const setas = ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight']
const acoes = ['KeyF','KeyG','KeyR','KeyQ']
const foco = 'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),[tabindex="0"]:not(canvas)'
const visivel = el => el && !el.closest('[hidden],[inert],.mp-fundo:not(.aberta)') && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden'
const achar = (seletor, raiz=document) => [...raiz.querySelectorAll(seletor)].find(visivel)
const centro = el => {
  const {left,top,width,height}=el.getBoundingClientRect()
  return [left+width/2,top+height/2]
}
function focar(el){
  el?.focus({preventScroll:true})
  el?.scrollIntoView?.({block:'nearest',inline:'nearest'})
}
function moverFoco(raiz,dir){
  const atual=document.activeElement, horizontal=dir>=2, sinal=dir%2?1:-1
  if(atual.matches('input[type=range],select') && horizontal){
    if(atual.tagName==='SELECT') atual.selectedIndex=Math.max(0,Math.min(atual.length-1,atual.selectedIndex+sinal))
    else sinal>0?atual.stepUp():atual.stepDown()
    for(const ev of ['input','change']) atual.dispatchEvent(new Event(ev,{bubbles:true}))
    return
  }
  const itens=[...raiz.querySelectorAll(foco)].filter(visivel)
  if(!itens.includes(atual))return focar(itens[0])
  const [x,y]=centro(atual)
  let melhor,menor=Infinity
  for(const el of itens){
    if(el===atual)continue
    const [u,v]=centro(el), frente=sinal*(horizontal?u-x:v-y), lado=Math.abs(horizontal?v-y:u-x)
    if(frente<=2)continue
    const custo=frente+lado*2+lado*lado/frente
    if(custo<menor){menor=custo;melhor=el}
  }
  focar(melhor??itens[(itens.indexOf(atual)+sinal+itens.length)%itens.length])
}

const figuras={
  '✕':'M7 7L17 17M7 17L17 7','○':'M18 12a6 6 0 1 1-12 0a6 6 0 1 1 12 0',
  '□':'M7 7H17V17H7Z','△':'M12 6L19 17H5Z','↑':'M12 19V5L6 11M12 5L18 11',
  '↓':'M12 5V19L6 13M12 19L18 13','←':'M19 12H5L11 6M5 12L11 18','→':'M5 12H19L13 6M19 12L13 18'
}
function simbolo(s,original){
  const el=document.createElement('span')
  el.className='ps-icone'
  el.setAttribute('aria-label',s)
  const w=Math.max(24,s.length*8+9)
  // O HUD compara textContent. A legenda original fica intacta sob o desenho.
  el.textContent=original
  el.attachShadow({mode:'open'}).innerHTML='<svg style="display:inline-block;width:auto;height:1.35em;vertical-align:middle;pointer-events:none" xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="24" viewBox="0 0 '+w+' 24"><rect x="1" y="1" width="'+(w-2)+'" height="22" rx="10" stroke="currentColor" fill="none"/>'+
    (figuras[s]?'<path d="'+figuras[s]+'" stroke="currentColor" stroke-width="2" fill="none"/>':'<text x="50%" y="17" font-size="13" font-weight="bold" text-anchor="middle" fill="currentColor">'+s+'</text>')+'</svg>'
  return el
}
const dicas={Setas:'↔',clique:'R2',V:'□',W:'LS ↑',S:'LS ↓',A:'LS ←',D:'LS →','A / D':'LS','A e D':'LS',M:'Options',WASD:'LS','W S':'LS','A D':'LS',Shift:'R2','Espaço':'✕',Space:'✕',Enter:'✕',Esc:'○',C:'○',E:'□',F:'↑',R:'←',Q:'→',G:'↓',J:'R1',K:'L1',L:'L2',I:'L1+R1',B:'Create',O:'Options',Tab:'Create','↵':'✕'}
const padrao=/(?<![\p{L}\d])(WASD|Setas|clique|W S|A D|A \/ D|A e D|Shift|Espaço|Space|Enter|Esc|Tab|[WASDMCEFRQGJKLIBOVH]|↵)(?![\p{L}\d])/gu
const chaves='.f1-teclas,.lousa12 .kits b,.lousa12 .grito,.f1-fim button,.conforto .fala span,.cartao.capitulo p,.cartao.feito p,.abrir[data-acao=menu],.cartao footer button,.mp-dica-teclado,#dica,#ajuda kbd,#guia kbd,#rotas kbd,.luta-teclas,.luta-btn,.luta-btn-conf,.cp-tecla,.golpes button>span,.cartao header button,#formas kbd,.i-dica,.mp-tecla,#sentido b,#gestos kbd,.ferramentas button small,#rodape kbd,#guia-templo kbd,#armas small kbd,.painel.lista button[data-acao],.acoes [data-acao],[data-cmd=entrar],.i-forte span'
const locais={
  mar:{1:'L1',2:'R1',3:'L2',4:'□'},
  fase6:{Q:'L1',H:'L2',Tab:'R1'},
  ilha:{C:'□'},
  animais:{Tab:'L1',Q:'△',F:'□'},
  fase4:{G:'✕'},
  mundo:{'+':'L2+R3',G:'✕',O:'R3',Tab:'Touch',X:'L2',Z:'L2+↓',U:'L2+↑',T:'L2+→',N:'L2+←',V:'L2+△',H:'L2+□','1 2 3':'L2',Arrastar:'RS',Roda:'L2+RS'}
}
function trocarDicas(pagina){
  for(const el of document.querySelectorAll(chaves)){
    const arvore=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),nos=[]
    while(arvore.nextNode())if(!arvore.currentNode.parentElement.closest('svg,.ps-tecla'))nos.push(arvore.currentNode)
    for(const no of nos){
      const especial=el.matches('.ferramentas button small,kbd')&&locais[pagina]?.[no.data]
      const lavagem=pagina==='fase3'&&no.data.includes('Mire com o rato')
      const partes=lavagem?['','✕',' / ','R2',' Lavar  ·  ','RS',' Mirar']:especial?['',no.data,'']:no.data.split(padrao)
      if(partes.length<2)continue
      // Não tratar artigos e conjunções de uma fala como teclas.
      const frase=el.matches('.fala span,.cartao p,#dica,.grito')
      if(frase&&!partes.some((s,i)=>i%2&&!['O','A','E'].includes(s)))continue
      const grupo=document.createElement('span')
      grupo.className='ps-tecla';grupo.dataset.original=no.data
      partes.forEach((s,i)=>{
        if(!(i%2)||frase&&['O','A','E'].includes(s))return grupo.append(s)
        const circulo=s==='Shift'&&pagina==='fase5'&&/desliz/i.test(no.data)||
          s==='R'&&pagina==='fase6'&&el.matches('[data-acao=repor]')
        const valor=circulo?'○':locais[pagina]?.[s]??dicas[s]??s
        grupo.append(simbolo(valor,s))
      })
      if(lavagem){
        grupo.attachShadow({mode:'open'}).append(...grupo.childNodes)
        grupo.textContent=no.data
      }
      no.replaceWith(grupo)
    }
  }
}

function estilo(){
  const folha=document.createElement('style')
  folha.textContent=`
    html.ps-ativo :focus:not(canvas):not(body){outline:4px solid #ffdc65!important;outline-offset:3px;box-shadow:0 0 0 7px #122639!important}
    html.ps-ativo .golpes button>span{width:auto;border-radius:20px;white-space:nowrap;right:-1em}
    html.ps-ativo .golpes .g1>span{bottom:1.75em;right:1.42em}
    html.ps-ativo .golpes .g0>span{bottom:-.2em;right:1.95em}
    html.ps-ativo .golpes .g3>span{right:-2em}
    html.ps-ativo .golpes button{z-index:1}
    html.ps-ativo .golpes .g1{z-index:2}
    html.ps-ativo .golpes span span{position:static;transform:none;font-size:inherit}
    .ps-cursor{z-index:2147483647;position:fixed;pointer-events:none;width:18px;height:18px;border:3px solid #fff;box-shadow:0 0 0 2px #122639,0 2px 6px #000b;border-radius:50%;transform:translate(-50%,-50%);background:#ffcb54a0}
    .ps-pausa{position:fixed;inset:0;display:grid;place-items:center;z-index:2147483646;background:#102234b0;color:white;font:700 23px system-ui}
  `
  document.head.append(folha)
  return folha
}

// Usado também por ligarEntradas. Na bancada continua valendo a leitura local.
let atual
export function lerControle(navegador){
  if(atual?.navegador===navegador)return atual.pad
  return navegador?.getGamepads?.().find(p=>p&&p.connected!==false)
}
const apertou=b=>!!b?.pressed||b?.value>.5
function tecla(code,baixo){
  const key=code==='Space'?' ':code.startsWith('Key')?code.slice(3).toLowerCase():code
  const alvo=document.activeElement||document.body
  const ev=new KeyboardEvent(baixo?'keydown':'keyup',{code,key,bubbles:true,cancelable:true})
  alvo.dispatchEvent(ev)
}
const eixo=v=>Math.abs(v)>.45?Math.sign(v):0
function direcao(x,y){
  if(Math.max(Math.abs(x),Math.abs(y))<.5)return -1
  return Math.abs(x)>Math.abs(y)?(x>0?3:2):(y>0?1:0)
}
export function vibrar(pad,p,dano=false){
  if(!p?.tremor||p.calmo)return
  const intensidade=Math.min(1,p.tremor/100)
  try{
    pad?.vibrationActuator?.playEffect?.('dual-rumble',{duration:dano?95:58,startDelay:0,
      weakMagnitude:intensidade*.28,strongMagnitude:dano?intensidade*.14:0})?.catch?.(()=>{})
  }catch{ /* Controle sem atuador disponível. */ }
}

export function criarComando(pagina,navegador=navigator){
  const c={navegador,pad:null,az:0,inc:0,olharX:0,olharY:0}
  let petisco=0,modificador=false,antes=[],ligado=false,ativo=false,pausa,folha,cursor,arrasto,ultimoMenu,dirAnt=-1,repetir=0
  let sujo=true,observador,ombro='',prazo=0,tempo=0,ultimoGolpe=-1,abertos=0,ultimoEvento
  const travados=new Set(),seguras=new Set()
  const mundo=pagina==='mundo', luta=pagina==='luta', maquete=pagina==='jogo',olhos=pagina==='olhos'
  const fase=Number(pagina.replace('fase',''))
  function teclas(novas){
    for(const k of seguras)if(!novas.has(k)){tecla(k,false);seguras.delete(k)}
    for(const k of novas)if(!seguras.has(k)){tecla(k,true);seguras.add(k)}
  }
  function apontar(tipo,alvo,dx=0,dy=0){
    const x=+cursor.style.left.slice(0,-2),y=+cursor.style.top.slice(0,-2)
    alvo?.dispatchEvent(new PointerEvent(tipo,{bubbles:true,cancelable:true,pointerType:'mouse',pointerId:1,isPrimary:true,
      clientX:x,clientY:y,movementX:dx,movementY:dy,button:0,buttons:arrasto&&tipo!=='pointerup'?1:0}))
  }
  function soltar(){
    if(arrasto)apontar('pointerup',arrasto)
    arrasto=null;cursor?.remove();cursor=null
  }
  function teclado(e){
    if(!ativo||!e.isTrusted)return
    pausa?.remove();pausa=null
    ativo=false;limpar()
    document.documentElement.classList.remove('ps-ativo')
    observador?.disconnect()
    for(const el of document.querySelectorAll('.ps-tecla'))el.replaceWith(el.dataset.original)
    c.az=c.inc=0
  }
  function ativar(){
    if(ativo)return
    if(!folha){
      folha=estilo()
      for(const ev of ['keydown','pointerdown','pointermove','wheel'])window.addEventListener(ev,teclado,true)
      observador=new MutationObserver(lista=>{if(ativo&&lista.some(m=>m.target.parentElement?.closest(chaves)||m.target.closest?.(chaves)||[...m.addedNodes].some(n=>n.matches?.(chaves)||n.querySelector?.(chaves))))trocarDicas(pagina)})
    }
    ativo=sujo=true
    document.documentElement.classList.add('ps-ativo')
    observador.observe(document.body,{subtree:true,childList:true,characterData:true})
  }
  function ponteiro(dt,rx,ry,clicar,raiz){
    if(!cursor){
      cursor=document.createElement('div');cursor.className='ps-cursor'
      cursor.style.left=innerWidth/2+'px';cursor.style.top=innerHeight/2+'px'
      document.body.append(cursor)
    }
    const x=parseFloat(cursor.style.left),y=parseFloat(cursor.style.top)
    const u=Math.min(innerWidth-2,Math.max(1,x+rx*dt*720)),v=Math.min(innerHeight-2,Math.max(1,y+ry*dt*720))
    cursor.style.left=u+'px';cursor.style.top=v+'px'
    const alvo=document.elementFromPoint(u,v)
    if(clicar&&!arrasto&&alvo&&(!raiz||raiz.contains(alvo))){
      arrasto=alvo.closest(foco)??alvo
      apontar('pointerdown',arrasto)
    }
    if(rx||ry)apontar('pointermove',arrasto??alvo,u-x,v-y)
    if(arrasto&&!clicar){
      const el=arrasto
      apontar('pointerup',el)
      if(el.contains(alvo)&&el.matches(foco))el.click()
      arrasto=null
    }
  }
  // Uma breve tolerância deixa os dois ombros chegarem sem um golpe extra.
  function golpes(b,por){
    if(b[6])por('KeyL')
    if(!b[4]&&!b[5]){
      if(ombro&&prazo)por(ombro)
      ombro='';prazo=0
      return
    }
    if(!ombro){
      ombro=b[4]?'KeyK':'KeyJ'
      prazo=tempo+.045
    }
    if(b[4]&&b[5]&&tempo<prazo){ombro='KeyI';prazo=0}
    if(tempo<prazo)return
    prazo=0
    if(ombro==='KeyI'){
      if(b[4]&&b[5])por(ombro)
    }else if(b[ombro==='KeyK'?4:5])por(ombro)
  }
  function limpar(){
    teclas(new Set());soltar();ombro='';c.pad=null;c.az=c.inc=0
  }
  function quadro(dt,j={},guia={},painel=false){
    atual=c
    let pad
    try{c.lista=navegador.getGamepads?.();pad=c.lista?.find(p=>p?.connected!==false&&p?.buttons)}catch{c.lista=null}
    if(!pad){
      if(ligado){
        ligado=false;limpar();antes=[]
        if(ativo){
          pausa=document.createElement('div');pausa.className='ps-pausa';pausa.textContent='Controle desconectado · Reconecte para continuar'
          document.body.append(pausa)
        }
      }
      return !!pausa
    }
    dt=Math.max(0,Math.min(.06,dt||0));tempo+=dt
    const b=Array.from(pad.buttons,apertou),novo=i=>b[i]&&!antes[i]
    if(pausa){pausa.remove();pausa=null;b.forEach((v,i)=>{if(v)travados.add(i)})}
    ligado=true
    for(const i of travados)if(!b[i])travados.delete(i);else b[i]=false
    const [x=0,y=0,u=0,v=0]=pad.axes
    const [rx,ry]=direita(u,v)
    if(b.some((_,i)=>novo(i))||Math.hypot(x,y)>.23||Math.hypot(u,v)>.23)ativar()
    c.pad=pad
    if(!ativo){antes=b;return false}
    if(sujo){trocarDicas(pagina);sujo=false}
    const menu=achar('[role=dialog],.f1-fim,#rotas,#fim,#festaBanner,.i-cartao,.i-livro,.r-arvore,.r-carta,#escolha,.luta-raposa-acoes')||
      (maquete||painel||guia.tela||j.terminada?document.body:null)
    const tabuleiro=fase===6&&['mesa','gatos','cheia'].includes(j.modo)
    const construir=pagina==='reino'||pagina==='ilha'&&j.modo==='cima'
    const diario=mundo&&achar('#diario')
    const novas=new Set()
    const por=k=>novas.add(k)
    const direcional=b.findIndex((v,i)=>v&&i>=12&&i<=15)
    const dir=direcional>=0?direcional-12:direcao(x,y)
    repetir-=dt
    const seta=dir!==-1&&(dir!==dirAnt||repetir<=0)
    if(seta)repetir=dir!==dirAnt?.4:.145
    dirAnt=dir
    if(menu!==ultimoMenu){
      if(ultimoMenu||menu)soltar()
      if(ultimoMenu&&!menu){
        b.forEach((v,i)=>{if(v&&antes[i]){travados.add(i);b[i]=false}})
        document.querySelector('canvas')?.focus({preventScroll:true})
      }
      ultimoMenu=menu
    }
    c.olharX=c.olharY=0
    const opcao=mundo?'KeyM':'KeyO'
    const bolsa=mundo?'KeyB':fase?'KeyB':'Tab'
    const abre=novo(8)||novo(17)
    if(diario&&!menu){
      c.pad=null
      if(novo(1)||novo(9))por(achar('#lembrancas')?'Escape':'KeyM')
      if(novo(0))achar('#abrir-lembrancas')?.click()
      if(novo(3))achar('#voltar-ilha')?.click()
    }else if(menu){
      c.pad=null;ombro=''
      teclas(novas)
      const alvo=document.activeElement
      const focoPadrao=()=>achar('[data-seguir],[data-cmd=entrar],.principal',menu)||achar(foco,menu)
      if(!menu.contains(alvo)||!alvo.matches(foco)||!visivel(alvo))focar(focoPadrao())
      if(seta){
        soltar()
        if(maquete&&dir>=2&&document.activeElement?.closest('.lugar,.marcas')){
          por(setas[dir]);focar(achar('[data-cmd=entrar]'))
        }else moverFoco(menu,dir)
      }
      if(maquete&&novo(3))achar('[data-cmd=casa]',menu)?.click()
      if(novo(1)||novo(9)||abre){
        if(olhos&&menu.id==='escolha')achar('a[href="jogo.html"]',menu)?.click()
        else if(pagina==='montarias'&&painel)por('Tab')
        else if(guia.tela==='mochila'||construir||mundo||luta||guia.tela==='menu'||guia.tela==='lago'||guia.tela==='caderno'||guia.tela==='ajuda'||guia.tela==='pausa'||painel)por('Escape')
        else if(novo(9))por(opcao)
        else achar('[data-acao=voltar],[data-cmd=nao],.fechar',menu)?.click()
      }else if(rx||ry||cursor||b[7]){
        ponteiro(dt,rx,ry,b[0]||b[7],menu)
      }else if(novo(0))document.activeElement?.click()
      if(guia.tela==='mesa'&&fase===9&&novo(3))por('KeyF')

    }else{
      if(novo(9))por(opcao)
      if(abre&&!(mundo&&novo(17))&&pagina!=='animais')por(bolsa)
      const bruto=luta||olhos||construir||tabuleiro
      if(bruto)c.pad=null
      else c.pad={axes:pad.axes,buttons:pad.buttons.map((bt,i)=>travados.has(i)?null:bt)}
      if(tabuleiro){
        if(seta&&(direcional<0||b[direcional])){soltar();por(setas[dir])}
        if(cursor||rx||ry||b[7])ponteiro(dt,rx,ry,b[0]||b[7],null)
        else if(b[0])por('Enter')
        if(novo(1)){soltar();por('KeyR')}
        if(b[2])por('KeyE')
        if(b[3]||b[12])por('KeyF')
        if(b[4])por('KeyQ')
        if(b[5])por('Tab')
        if(b[6])por('KeyH')
      }else{
        const emBarra=construir&&!cursor&&document.activeElement?.matches(foco)
        if(bruto&&!emBarra){
          if(eixo(x))por(x>0?'KeyD':'KeyA')
          if(eixo(y))por(y>0?'KeyS':'KeyW')
        }
        if(construir){
          if(seta&&(direcional>=0||emBarra)){soltar();moverFoco(document.body,dir)}
          if(novo(1)){
            if(cursor)soltar()
            else if(emBarra)document.activeElement.blur()
            else por('Escape')
          }
          if(b[2]){soltar();por(pagina==='ilha'?'KeyC':'KeyM')}
          if(b[3])por(pagina==='ilha'?'KeyL':'KeyG')
          if(b[4])por('KeyQ')
          if(b[5])por('KeyE')
          if(cursor||rx||ry||b[7])ponteiro(dt,rx,ry,b[0]||b[7],null)
          else if(novo(0))document.activeElement?.click()
        }else{
          if(direcional>=0&&b[direcional]){
            if(mundo&&b[6])por(['KeyU','KeyZ','KeyN','KeyT'][direcional-12])
            else if(direcional!==13||(!mundo&&pagina!=='fase1'&&pagina!=='fase4'))por(acoes[direcional-12])
          }
          if(pagina==='mar'){
            for(const [k,i] of [4,5,6,2].entries())if(novo(i))por('Digit'+(k+1))
          }
          if(pagina==='montarias'&&(novo(4)||novo(5))){
            const op=[...document.querySelectorAll('#oferta button:not(:disabled)')].filter(visivel)
            if(op.length){
              petisco=(petisco+(novo(5)?0:-1)+op.length)%op.length
              op[petisco].click()
              if(novo(5))petisco=(petisco+1)%op.length
            }
          }
          if(olhos){
            if(b[0])por('Space')
            if(b[1])por('KeyC')
            if(b[2]||b[5])por('KeyV')
            c.olharX=rx;c.olharY=ry
          }
          if(b[3]&&(bruto||[2,3,4,5,7].includes(fase)||pagina==='final'||pagina==='mar')){
            if(c.pad)c.pad.buttons[3]=null
            por('KeyF')
          }
          if(fase===3&&j.pega&&(b[0]||b[7])){
            c.pad.buttons[0]=c.pad.buttons[7]=null
            por('KeyF')
          }
          if(mundo&&b[6]&&b[11]){
            modificador=true
            travados.add(11) // soltar L2 antes de R3 não pode recentralizar
            c.pad.buttons[11]=null
            if(novo(11))achar('.pi-btn-mapa')?.click()
          }
          if(mundo&&b[6]&&(b[2]||b[3]||ry)){
            modificador=true
            if(b[2])por('KeyH')
            if(b[3])por('KeyV')
            c.pad.buttons[2]=c.pad.buttons[3]=null
            c.pad.axes=[x,y,0,0]
            if(ry)document.querySelector('canvas')?.dispatchEvent(new WheelEvent('wheel',{deltaY:ry*dt*1050,bubbles:true}))
          }
          if(mundo||luta){
            if(b[5])por('KeyJ')
            if(b[4])por('KeyK')
            if(mundo&&antes[6]&&!b[6]&&!modificador)por('KeyX')
            if(b[6]&&direcional>=0)modificador=true
            if(!b[6])modificador=false
            if(mundo&&novo(17))por('Tab')
          }else if(fase>=7||pagina==='brinquedo'){
            golpes(b,por)
          }else if((fase===3||fase===4)&&b[5])por('KeyF')
          if(pagina==='ilha'&&novo(1))por('KeyC')
        }
      }
      if((fase>=6||pagina==='final'||pagina==='brinquedo')&&!tabuleiro){
        const modo=j.modo,livre=['rua','vila','praca','galeria','chegada','oasis','sinos','discos','lentes','espelho','dobra','farol','relogio','pouso','batalha','volta','gesto','cais','rede','arco','bosque','clareira','forja','entrada'].includes(modo)||pagina==='brinquedo'
        if(c.modo!==modo||novo(11)){c.az=c.inc=0;c.modo=modo}
        const limite=livre?Math.PI:.5
        if(!['giz','fim','gatos','mesa','cheia'].includes(modo)){
          c.az-=rx*dt*2.6
          c.az=livre?Math.atan2(Math.sin(c.az),Math.cos(c.az)):Math.max(-limite,Math.min(limite,c.az))
          c.inc=Math.max(-.24,Math.min(livre?.68:.27,c.inc+ry*dt*1.7))
          if(!livre&&!rx&&!ry){c.az*=Math.exp(-dt*3);c.inc*=Math.exp(-dt*3)}
          if(c.pad&&livre&&c.az){
            const cos=Math.cos(c.az),sin=Math.sin(c.az)
            c.pad.axes=[x*cos+y*sin,y*cos-x*sin,u,v]
          }
        }
      }
      if(novo(9)||abre){c.pad=null;soltar()}
    }
    teclas(novas)
    if(!menu){
      const eventos=Array.isArray(j.eventos)?j.eventos:[]
      const golpe=eventos.find(e=>['acerto','pisada','dano','empurrao','ferido','golpeRecebido'].includes(e.tipo??e))
      const total=j.batalha?.abertos??j.pisadas??0
      if(tempo-ultimoGolpe>.12&&(total>abertos||golpe&&golpe!==ultimoEvento)){
        vibrar(pad,guia.p??j.conforto,!!golpe&&(golpe.defensor===0||['dano','empurrao','ferido'].includes(golpe.tipo??golpe)))
        ultimoGolpe=tempo
      }
      ultimoEvento=golpe;abertos=total
    }
    antes=b
    return false
  }
  function desligar(){
    limpar();observador?.disconnect();folha?.remove();pausa?.remove()
    document.documentElement.classList.remove('ps-ativo')
    for(const el of document.querySelectorAll('.ps-tecla'))el.replaceWith(el.dataset.original)
    for(const ev of ['keydown','pointerdown','pointermove','wheel'])window.removeEventListener(ev,teclado,true)
    if(atual===c)atual=null
  }
  return Object.assign(c,{quadro,desligar})
}

function direita(x,y){
  const r=Math.hypot(x,y)
  const k=r>.18?((Math.min(1,r)-.18)/.82)**2/r:0
  return [x*k,y*k]
}
let principal
export function comando(dt,j,guia,painel){
  principal??=criarComando(location.pathname.split('/').pop().split('.')[0])
  return principal.quadro(dt,j,guia,painel)
}
// A dupla conserva os dois controles nativos, usando a amostra deste quadro.
export function controlesDaDupla(){
  if(!principal?.lista)return []
  const lista=principal.lista.filter(p=>p&&p.connected!==false)
  if(lista.length)lista[0]=principal.pad
  return lista
}
export function impacto(p,dano){
  vibrar(principal?.pad,p,dano)
}
export function olharBicho(dt){
  return [(principal?.olharX||0)*2.6*dt,(principal?.olharY||0)*1.7*dt]
}


// Aplica o desvio antes do amortecimento que cada câmera já faz.
// Nos percursos guiados, o eixo do veículo continua sendo o do trilho.
export function orbitar(o,a,p,j,modo=j.modo){
  const c=principal
  if(!c||(!c.az&&!c.inc)||j.modo!==modo||c.modo!==modo||j.terminada)return
  const x=o.x-p.x,z=o.z-p.z,dx=a.x-p.x,dz=a.z-p.z
  const cos=Math.cos(c.az),sin=Math.sin(c.az)
  const r=Math.hypot(x,z),d=Math.hypot(r,o.y-a.y)
  const ang=Math.max(.04,Math.min(1.28,Math.atan2(o.y-a.y,r)+c.inc))
  const k=d*Math.cos(ang)/(r||1)
  o.x=p.x+(x*cos+z*sin)*k;o.z=p.z+(z*cos-x*sin)*k
  o.y=a.y+d*Math.sin(ang)
  a.x=p.x+dx*cos+dz*sin;a.z=p.z+dz*cos-dx*sin
}
