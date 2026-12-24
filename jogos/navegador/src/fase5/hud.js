import { criarSonsFase4 } from '../fase4/hud.js'
import { criarMistura } from '../sistemas/mistura.js'
import { CONCHINHAS, FIM, OBSTACULOS, TESOUROS, TRECHOS, VAOS, suave } from './plano.js'

const { abs, atan2, cos, sin, hypot, min, max, PI, exp }=Math
const frases={
  inicio:['Tenaz, senhor das marés','Pés no convés! Pinças, firmes!'],
  molinete:['Tenaz','Molinete livre! Ô, pinça, parou de apertar? Não?'],
  torre:['Tenaz','Eu largo e ela fecha sozinha. Pinça teimosa!'],
  lanterna:['Tenaz','Se aguenta a ressaca, pule! Quero ver as solas!'],
  solta:['Tenaz','Direita, abra! Esquerda… ah, era você que tava presa.'],
  arco:['O menino','Uma ficha de feira dentro da pinça?']
}

const dicas={
  desviar:'A  D   Desvie para o lado',
  deslizar:'Shift ou C   Deslize por baixo',
  saltar:'Espaço   Pule por cima',
  vao:'Espaço   Pule de novo no ar'
}
const desafios=[...OBSTACULOS,...VAOS.map(([s])=>({tipo:'vao',s}))].sort((a,b)=>a.s-b.s)

function dica(j,aviso) {
  if(j.terminada || j.retorno) return ''
  if(j.modo==='cena') return 'Espaço   Pular a cena'
  if(j.modo==='apanhado') return 'Lá vamos nós de novo!'
  if(j.modo==='fuga') {
    if(aviso) return 'Saia da sombra!'
    const c=j.corrida, a=desafios.find(o=>o.s>=c.s && !j.partidos.has(o.s))
    if(a && a.s-c.s<max(10,c.velocidade*2.35)) return dicas[a.tipo]
    return ''
  }
  if(j.juntoMolinete) return 'F   Girar o molinete'
  if(j.juntoLanterna) return 'F   Acender a lanterna'
  if(j.juntoArco) return 'F   Atravessar o arco'
  if(j.pisadas<3 && j.feitos.has('lanterna')) {
    if(j.pinca.fase==='presa') return 'Espaço   Caia em cima da pinça!'
    if(j.pinca.fase==='aviso' || j.pinca.fase==='bate') return 'Cuidado com a sombra!'
    return 'Espere a pinça ficar presa'
  }
  return j.tempo<7?'WASD   Andar     ·     Espaço   Pular':''
}

// Projeta a sombra na câmera real, inclusive quando a vista passa para a frente.
function apontar(seta,a,camera,c) {
  seta.hidden=true
  if(!a) return
  const e=camera?.matrixWorld?.elements,p=camera?.position
  let u=(a.lado-c.lado)*(c.trecho.camera==='frente'?-1:1),v=-.45
  if(e && p) {
    const x=a.x-p.x,y=a.y+.2-p.y,z=a.z-p.z
    const dot=i=>x*e[i]+y*e[i+1]+z*e[i+2]
    const d=-dot(8),h=d*Math.tan(camera.fov*PI/360)
    u=dot(0)/camera.aspect;v=dot(4)
    if(d>0 && abs(u)<h*.91 && abs(v)<h*.86) return
    if(d<0) v=-max(.3,abs(v))
  }
  const k=1/max(.01,abs(u),abs(v))
  seta.hidden=false
  seta.style.left=(50+43*u*k)+'%'
  seta.style.top=(50-31*v*k)+'%'
  seta.style.transform='translate(-50%,-50%) rotate('+atan2(u,v)+'rad)'
  seta.style.opacity=.76+.24*cos(a.t*PI*8)
}

const pinca=`<svg viewBox="0 0 64 60" width="56" aria-hidden="true">
  <g stroke="#743221" stroke-width="2.6" stroke-linejoin="round" fill="#d96532">
    <path d="M37 54Q19 50 13 34Q7 17 24 6L23 22 33 30 47 9Q56 25 48 37L43 44 51 51 43 57Z"/>
    <path d="M17 25Q21 39 33 42" stroke="#ffb356" fill="none" stroke-linecap="round"/>
  </g></svg>`

export function criarHud(raiz) {
  const el=document.createElement('div')
  el.className='f1-guia f5-guia'
  el.innerHTML=`<style>
    .f5-guia .f1-papel{bottom:15%;padding-left:.95em}
    .f5-guia .f1-papel svg{flex:none}
    .f5-guia .f1-fim{left:auto;right:4%;transform:none;max-width:38vw;padding-inline:1.6em}
    .f5-curso{position:absolute;top:3%;left:50%;transform:translateX(-50%);width:min(60vw,640px);
      padding:1.15em 2em .85em;background:linear-gradient(90deg,transparent,#0b212ce0 11%,#0b212ce0 89%,transparent)}
    .f5-rota{height:3px;position:relative;background:#b9c9c582;border-radius:4px;margin:0 6%}
    .f5-rota i,.f5-rota svg{position:absolute;top:50%;transform:translate(-50%,-50%)}
    .f5-rota svg{width:1.6em;filter:drop-shadow(0 1px 3px #122)}
    .f5-rota i{width:2px;height:7px;background:#ffe5a7}
    .f5-rota b{display:block;height:100%;background:#ffcb6e}
    .f5-curso output{display:block;text-align:center;margin-top:.86em;font-size:.84em;color:#ffe8b1}
    .f5-aviso{position:absolute;filter:drop-shadow(0 1px 4px #1c1922);width:48px;height:51px}
    .f5-cortina{position:absolute;inset:0;background:#112331;opacity:0}
    </style>
    <div class="f1-rosa"><div class="f1-missao"><strong></strong><span></span></div>
      <div class="f1-fio"><i></i><b></b></div></div>
    <div class="f5-curso" hidden><div class="f5-rota"><b></b>
      ${TRECHOS.slice(1).map(t=>'<i style="left:'+100*t.de/FIM+'%"></i>').join('')}
      <svg viewBox="0 0 32 32" aria-label="Polvo"><path d="M5 18C-2-2 34-2 27 18Q26 26 31 22Q29 32 22 24Q17 33 16 24Q12 33 8 24Q1 32 1 22Q7 26 5 18" fill="#ee8058" stroke="#ffd19e"/><path d="M11 13v3m10-3v3" stroke="#302134" stroke-width="3" stroke-linecap="round"/></svg>
      <svg viewBox="0 0 32 32" aria-label="Menino"><circle cx="16" cy="16" r="13" fill="#ffca82" stroke="#fff1ce" stroke-width="2"/><path d="M4 16Q2 3 14 3Q27 0 28 16Q21 14 18 10Q14 15 4 16M11 17v3m10-3v3" stroke="#4f3026" stroke-width="2" fill="#533630" stroke-linecap="round"/></svg>
    </div><output></output></div>
    <div class="f5-aviso" hidden><svg viewBox="0 0 48 51" aria-label="Tentáculo fora da tela">
      <path d="M24 3L44 42 24 34 4 42Z" fill="#ff8758" stroke="#fff3ba" stroke-width="3"/>
      <path d="M24 17v7m0 5v.5" stroke="#471e22" stroke-width="4" stroke-linecap="round"/></svg></div>
    <div class="f1-papel" role="status" hidden>${pinca}<div><small></small><p></p></div></div>
    <div class="f1-teclas" hidden></div>
    <section class="f1-fim" hidden><small>Forte da Ressaca</small><h2>Primeiro nó solto</h2>
      <p>Uma ficha de frete para Valdora!</p><p></p><button type="button">Jogar de novo</button></section>
    <div class="f5-cortina"></div>`
  raiz.append(el)
  const $=s=>el.querySelector(s)
  const texto=(no,t)=>{ if(no.textContent!==t) no.textContent=t }
  const curso=$('.f5-curso'),rota=$('.f5-rota b'),[polvo,menino]=el.querySelectorAll('.f5-rota svg')
  const rosa=$('.f1-rosa'),agulha=$('.f1-fio b'),meta=$('strong'),metros=$('.f1-missao span')
  const seta=$('.f5-aviso'),dicas=$('.f1-teclas'),papel=$('.f1-papel'),fim=$('.f1-fim')
  const sons=audioDaPagina()
  let atual,desligar,resta=0
  $('button').onclick=()=>atual.reiniciar()
  function mostrar({tipo}) {
    if(tipo==='corre') resta=0
    const f=frases[tipo]
    if(!f) return
    texto(papel.querySelector('small'),f[0])
    texto(papel.querySelector('p'),f[1])
    resta=tipo==='solta'?5.5:5
  }
  return {
    atualizar(j,dt,az=0,camera) {
      if(j!==atual) {
        desligar?.(); atual=j; desligar=j.ouvir(mostrar)
        if(!j.feitos.size) mostrar({tipo:'inicio'})
      }
      sons.atualizar(j,dt)
      const c=j.corrida, corre=j.modo==='fuga'||j.modo==='apanhado'
      curso.hidden=!corre
      rosa.hidden=j.modo!=='pe'||j.terminada
      const aviso=j.tentaculos.find(a=>a.fase==='aviso')
      apontar(seta,aviso,camera,c)
      if(corre) {
        rota.style.width=menino.style.left=100*c.s/FIM+'%'
        polvo.style.left=(100*c.s/FIM-5.8-j.polvo.distancia*.14)+'%'
        texto($('output'),Math.ceil(FIM-c.s)+' m até a torre')
      } else {
        const p=j.mov.pos,o=j.objetivo,r=atan2(o.x-p.x,p.z-o.z)+az
        const a=atan2(sin(r),cos(r))
        agulha.style.left=50+46*max(-1,min(1,a/(PI*.56)))+'%'
        agulha.style.transform='translateX(-50%) rotate('+a+'rad)'
        $('.f1-fio i').style.backgroundPositionX=az*54+'px'
        texto(meta,o.texto);texto(metros,Math.ceil(hypot(o.x-p.x,o.z-p.z))+' m')
      }
      const ajuda=dica(j,aviso)
      dicas.hidden=!ajuda;texto(dicas,ajuda)
      resta-=dt
      papel.hidden=resta<=0 || corre || j.terminada || ['aviso','bate'].includes(j.pinca.fase)
      if(j.terminada && fim.hidden) texto($('.f1-fim p:last-of-type'),
        `Conchinhas ${j.conchinhas.size}/${CONCHINHAS.length}  ·  Tesouros ${j.tesouros.size}/${TESOUROS.length}`)
      fim.hidden=!j.terminada
      el.lastElementChild.style.opacity=suave(0,.19,min(j.retorno,.46-j.retorno))
    },
    desligar(){ desligar?.();sons.desligar();el.remove() }
  }
}

// Efeitos pontuais. O tambor é um impacto seco ligado ao perigo de cada golpe.
export function sintetizar(ctx) {
  const efeitos=new Map()
  let semente=5327
  function gerar(nome,duracao,filtro,forma) {
    const b=ctx.createBuffer(1,Math.round(ctx.sampleRate*duracao),ctx.sampleRate)
    const dados=b.getChannelData(0)
    let baixo=0,fase=0
    const oscilar=hz=>{fase+=hz*2*PI/ctx.sampleRate;return fase}
    const k=1-exp(-2*PI*filtro/ctx.sampleRate)
    for (let i=0;i<dados.length;i++) {
      const t=i/ctx.sampleRate
      semente=(Math.imul(semente,1664525)+1013904223)>>>0
      const ruido=semente/2147483648-1
      baixo+=(ruido-baixo)*k
      dados[i]=Math.tanh(forma(t,baixo,ruido,oscilar))*min(1,t*640,(duracao-t)*130)
    }
    efeitos.set(nome,b)
  }
  gerar('rugido',1.62,340,(t,b,r,f)=>{
    const a=f(86+37*suave(.03,.93,t)+4*sin(t*16)+b*12-18*suave(1,1.56,t))
    return (.43*sin(a)+.21*sin(2*a+.42*sin(a))+.084*sin(3*a)+.39*b)*sin(PI*t/1.62)**2
  })
  gerar('racha',.68,1250,(t,b,r)=>{
    const lascas=exp(-92*t)+.7*exp(-117*abs(t-.037))+.6*exp(-89*abs(t-.119))+.29*exp(-95*abs(t-.21))
    return (b*3.4+r*.52)*lascas+(.29*sin(t*770)+b*.82)*exp(-9*t)
  })
  gerar('repuxo',.95,830,(t,b,r)=>min(1,t*24)*exp(-4*t)*(1.73*b+.32*r*(.43+.4*sin(37*t)**2)))
  gerar('tentaculo',.69,280,(t,b,r,f)=>{
    const a=f(49+103*exp(-t*27))
    return (.92*sin(a)+2.25*b)*exp(-8*t)+r*.26*exp(-15*abs(t-.058))
  })
  gerar('raspa',.68,1530,(t,b,r)=>(.56*b+.11*r)*sin(PI*t/.68)**.52*(.88+.12*sin(119*t)))
  gerar('tambor',.45,410,(t,b,r,f)=>.81*sin(f(71+75*exp(-48*t)))*exp(-11*t)+(b+r*.21)*exp(-68*t))
  gerar('no',.62,1760,(t,b,r,f)=>{
    const a=f(245+98*sin(t*15))
    return (.38*sin(a)+.93*b)*exp(-11*t)+(.62*b+.27*r)*exp(-42*abs(t-.16))
  })
  return {
    tocar(nome,volume,ritmo=1) {
      if(ctx.state!=='running') return
      const fonte=ctx.createBufferSource(),ganho=ctx.createGain()
      fonte.buffer=efeitos.get(nome)
      fonte.playbackRate.value=ritmo
      ganho.gain.value=volume
      fonte.connect(ganho).connect(ctx.destination)
      fonte.start()
    }
  }
}

export function criarSonsFase5(mistura,fx) {
  let atual,desligar,cada=0,gaivota=2,ultimo=-1,base
  const tocar=(...args)=>mistura.tocar(...args)
  const som=(...args)=>fx?.tocar(...args)
  // Reutiliza passos, retorno e conclusão da fase 4. Só o piso e o ambiente mudam.
  const passos=criarSonsFase4({
    ajustar(){},
    tocar(nome,...args) {
      if(nome==='pulo') return
      if(nome==='grama') {
        const c=atual.corrida
        if(atual.modo==='apanhado' || atual.modo==='cena' || c.desliza>.1 && atual.modo==='fuga') return
        const madeira=['passadico','escuna','galeao','chata','destrocos','ponte'].includes(c.trecho.id)
        nome=atual.modo==='fuga' ? (madeira?'madeira':'pedra') : atual.feitos.has('torre')?'pedra':'areia'
      }
      tocar(nome,...args)
    }
  })
  function efeito({tipo,indice,total}) {
    switch(tipo) {
      case 'inicio': gaivota=2;ultimo=-1;break
      case 'tesouro': case 'conchinha': tocar('perola',.54,.96+.04*(indice%4));break
      case 'molinete': tocar('ponte-baixar',.42,1.27);tocar('roda-corrente',.58);break
      case 'acorda': som('rugido',.41);som('repuxo',.31);break
      case 'salto': tocar('pulo',.34);break
      case 'desliza': som('raspa',.43);break
      case 'partiu': som('racha',.36);break
      case 'tropeca': tocar('madeira',.38,.73);break
      case 'golpe': som('tentaculo',.51);som('repuxo',.35);break
      case 'agarra': som('rugido',.24,1.21);break
      case 'volta': ultimo=-1;som('repuxo',.32);break
      case 'lanterna': tocar('pavio',.62);break
      case 'pinca': tocar('pinca',.56);break
      case 'pisada': tocar('bronze',.44,.88+.08*total);break
      case 'solta': som('no',.63);tocar('roda-corrente',.31,1.24);break
      case 'arco': tocar('cristal',.86);som('repuxo',.3,.77);break
    }
  }
  return {
    atualizar(j,dt) {
      if(atual!==j) {
        desligar?.();atual=j;desligar=j.ouvir(efeito)
        base={mov:j.mov,feitos:j.feitos,ouvir:fn=>j.ouvir(fn),trem:{velocidade:0},aviao:{velocidade:0}}
        cada=0;gaivota=2;ultimo=-1
      }
      base.feitos=j.feitos
      passos.atualizar(base,dt)
      if((gaivota-=dt)<=0 && j.modo==='pe' && !j.terminada) {
        tocar('gaivota',.22,.96+.04*sin(j.tempo),.46)
        gaivota=14+4*sin(j.tempo)
      }
      const c=j.corrida,a=j.tentaculos.find(q=>q.fase==='aviso')
      if(a && a.id!==ultimo) {
        ultimo=a.id
        som('tambor',.17+.28*c.s/FIM)
        som('repuxo',.24,1.13)
      }
      if(!a) ultimo=-1
      if((cada-=dt)>0) return
      cada=.09
      const vento=j.modo==='fuga'?c.velocidade/7.2:0
      mistura.ajustar({porto:.46-.19*j.sol,ceu:.18+.32*vento-.1*j.sol})
    },
    desligar(){ desligar?.();passos.desligar();mistura.ajustar({}) }
  }
}

function audioDaPagina() {
  let ctx, sons, jogo
  const ativar = () => {
    if (!window.AudioContext || document.hidden) return
    if (!ctx) {
      try { ctx = new window.AudioContext() } catch { return }
      const mistura = criarMistura(ctx,url => fetch(/(fall-return|expedition-complete)\.mp3$/.test(url) ? url.replace('/sons/','/acoes/') : url))
      sons = criarSonsFase5(mistura,sintetizar(ctx))
      if (jogo) sons.atualizar(jogo,0)
      for (const nome of ['bronze','pinca','perola','pulo','areia','pedra','madeira','roda-corrente','ponte-baixar','pavio','cristal','gaivota','fall-return','expedition-complete']) mistura.carregar(nome)
    }
    if (ctx.state==='suspended') ctx.resume().catch(()=>{})
  }
  const visibilidade = () => { if (ctx) document.hidden ? ctx.suspend().catch(()=>{}) : ativar() }
  window.addEventListener('keydown',ativar); window.addEventListener('pointerdown',ativar)
  document.addEventListener('visibilitychange',visibilidade)
  return {
    atualizar(j,dt) { jogo = j; sons?.atualizar(j,dt) },
    desligar() {
      window.removeEventListener('keydown',ativar); window.removeEventListener('pointerdown',ativar)
      document.removeEventListener('visibilitychange',visibilidade)
      sons?.desligar(); ctx?.close().catch(()=>{})
    }
  }
}
