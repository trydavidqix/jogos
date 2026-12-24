import './hud.css'
import { criarMistura } from '../sistemas/mistura.js'
import { ALDEIA, ARGOLAS, CASCATA, COSTA, MIRANTE, PALCO, PEDRAS, PLANALTO, RAIZES,
  RIACHO, VENTO, altura, larguraRiacho, perto, suave, trilha } from './plano.js'

const boia = `<svg class="f1-boia" viewBox="0 0 74 84" fill="none" aria-hidden="true">
  <g transform="rotate(19 36 42)" stroke="#452e23" stroke-width="1.6">
    <path d="M37 -4q-9 10 0 20"/><circle cx="37" cy="18" r="3"/>
    <rect x="34" y="21" width="6" height="56" rx="3" fill="#c16837"/>
    <path fill="#fff3cd" d="M15 48a22 22 0 0 0 44 0L37 40Z"/>
    <path fill="#dd5233" d="M15 48a22 22 0 0 1 44 0q-20 8-44 0Z"/>
    <path stroke="#ffb16d" stroke-width="4" stroke-linecap="round" d="M23 41q2-6 8-8"/>
    <path d="M19 54q17 7 36 0" stroke="#dcaa73"/>
    <g class="f1-dentes" stroke="#f8ac61" fill="#502d22">
      <ellipse cx="38" cy="42" rx="3.3" ry="5"/><ellipse cx="49" cy="40" rx="3.1" ry="4.7"/>
    </g>
  </g></svg>`

const falas = {
  inicio: ['A aposta','Duvido você fazer essa raposa sentar sem dizer nada.'],
  raposa: ['O menino','Ganhei!'],
  pedras: ['O menino','Viu? Nem molhei o rabo. Ah, é. Eu não tenho rabo.'],
  raizes: ['O menino','Dá pra ver o mar entre as folhas!'],
  cristal: ['A boia','Se era um peixe, por que mordeu a parte que ficou na areia?'],
  voltar: ['O menino','Vamos de novo. Dessa vez eu sei o caminho.']
}

function dica(j,id,d) {
  const m=j.mov
  if (j.terminada || j.modo==='escalar') return ''
  if (j.modo==='planar') return 'WASD  Guiar a asa     ·     Espaço  Fechar'
  if (j.modo==='agua') return 'Espaço  Pular para uma pedra'
  if (!m.noChao) return 'Espaço  Abrir a asa'
  if (id==='raposa') return j.parado>.1 ? 'Espere só mais um pouquinho…' :
    Math.hypot(m.pos.x-ALDEIA.x,m.pos.z-ALDEIA.z)<10 ? 'Solte as teclas de andar' : 'WASD  Andar     ·     Shift  Correr'
  if (id==='pedras' && d<7) return 'Espaço  Pular de pedra em pedra'
  if (id==='raizes' && Math.hypot(m.pos.x-RAIZES.x,m.pos.z-RAIZES.z)<6) return 'Ande contra as raízes para subir'
  if (Math.hypot(m.pos.x-MIRANTE.x,m.pos.z-MIRANTE.z)<4) return 'Espaço  Saltar     ·     No ar, aperte de novo'
  return ''
}

/** conforto: preferências de src/conforto (volumes e limite de som), ou nada para o som original. */
export function criarHud(raiz,conforto=null) {
  const el=document.createElement('div')
  el.className='f1-guia'
  el.innerHTML=`
    <div class="f1-rosa">
      <div class="f1-missao"><strong></strong><span></span></div>
      <div class="f1-fio"><i></i><b></b></div>
    </div>
    <div class="f1-papel" role="status" hidden>${boia}<div><small></small><p></p></div></div>
    <div class="f1-teclas" hidden></div>
    <section class="f1-fim" hidden>${boia}<small>Porto das Velas</small>
      <h2>De volta à praça</h2><p></p><button type="button">Jogar de novo</button>
    </section>`
  raiz.append(el)
  const sons=audioDaPagina(conforto)
  const buscar=s=>el.querySelector(s)
  const fim=buscar('.f1-fim'), rosa=buscar('.f1-rosa'), papel=buscar('.f1-papel')
  const teclas=buscar('.f1-teclas'), meta=buscar('strong'), metros=buscar('span')
  const agulha=buscar('b'), linha=buscar('i')
  const escrever=(no,t)=>{ if (no.textContent!==t) no.textContent=t }
  let atual,marcas,anterior=0,resta=0,longe=0
  function repetir() { atual?.reiniciar() }
  function repor(e) {
    if (!atual || e.code!=='KeyR' || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
    if (atual.terminada) repetir()
    else atual.voltar(true)
  }
  buscar('button').onclick=repetir
  window.addEventListener('keydown',repor)
  function falar(id) {
    const [titulo,frase]=falas[id]
    escrever(papel.querySelector('small'),titulo)
    escrever(papel.querySelector('p'),frase)
    resta=id==='raposa'?2.8:6.5
  }
  return {
    atualizar(j,dt,anguloCamera=0) {
      sons.atualizar(j,dt)
      // A página pode consumir a fila de eventos antes ou depois do HUD.
      if (marcas!==j.feitos) {
        marcas=j.feitos
        atual=j
        anterior=0
        longe=0
        falar('inicio')
      }
      while (anterior<marcas.size) falar([...marcas][anterior++])
      el.classList.toggle('f1-mordida',marcas.has('cristal'))
      if (j.terminada && fim.hidden) {
        escrever(fim.querySelector('p'),j.argolas.size?
          `Argolas de luz  ·  ${j.argolas.size} de ${ARGOLAS.length}`:'Você e a raposa chegaram juntos!')
      }
      fim.hidden=!j.terminada
      rosa.hidden=j.terminada
      resta-=dt
      papel.hidden=j.terminada || resta<=0
      const {x,z}=j.mov.pos, alvo=j.objetivo
      const d=Math.hypot(alvo.x-x,alvo.z-z)
      const delta=Math.atan2(alvo.x-x,z-alvo.z)+anguloCamera
      const a=Math.atan2(Math.sin(delta),Math.cos(delta))
      const pos=50+46*Math.max(-1,Math.min(1,a/(Math.PI*.56)))
      agulha.style.left=pos+'%'
      agulha.style.transform='translateX(-50%) rotate('+a+'rad)'
      linha.style.backgroundPositionX=anguloCamera*54+'px'
      escrever(meta,alvo.texto)
      escrever(metros,Math.ceil(d)+' m')
      longe=j.mov.velocidade<.08 && !j.parado?longe+dt:0
      const ajuda=dica(j,alvo.id,d) || (longe>9?'R  Voltar ao último apoio':'')
      teclas.hidden=j.terminada || !ajuda
      escrever(teclas,ajuda)
    },
    congelar(nome,lago){ sons.congelar(nome,lago) },
    tocar(nome){ sons.tocar(nome) },
    desligar(){ sons.desligar();window.removeEventListener('keydown',repor);el.remove() }
  }
}

// Os efeitos curtos seguem os eventos mesmo se a página já esvaziou a fila.
// Ambientes e passos usam a posição, sem disparar por movimento da câmera.
const acoes=['expedition-complete','fall-return','ui-click']
const preparar=['terra','folhas','raizes','asa','poca','pedra','madeira','areia','pulo',
  'aro','raposa','cristal',...acoes]
const ganho={terra:.21,folhas:.31,poca:.42,pedra:.29,madeira:.23,areia:.36}

function material(m) {
  const {x,y,z}=m.pos
  if (m.molhado) return 'poca'
  if (PEDRAS.some(a=>Math.hypot(x-a.x,z-a.z)<a.r+.21)) return 'pedra'
  if (Math.hypot(x-PALCO.x,z-PALCO.z)<PALCO.r+.21 || y>altura(x,z)+.035) return 'madeira'
  if (x<COSTA+10 && y<1.6) return 'areia'
  return trilha(x,z)>.25 || Math.hypot(x-ALDEIA.x,z-ALDEIA.z)<ALDEIA.r ? 'terra':'folhas'
}

function ambiente(m) {
  const {x,y,z}=m.pos
  const queda=suave(20,3,Math.hypot(x-CASCATA.x,z-CASCATA.z))
  const costa=suave(COSTA+32,COSTA+1,x)
  const agua=perto(RIACHO,x,z)
  const rio=z<PLANALTO.z-1 ? suave(12,2,Math.abs(x-CASCATA.x)) :
    suave(13,larguraRiacho(agua.t),agua.d)
  const alto=m.asa ? suave(0,7,y-altura(x,z)) : 0
  const solo=1-.8*alto
  const vento=VENTO.some(v=>Math.hypot(x-v.x,z-v.z)<v.r)
  return {
    bosque:solo*(1-.83*costa)*(1-.68*queda)*(1-.45*rio)*.31,
    porto:solo*(.12+.56*costa),
    riacho:solo*rio*(1-.65*queda)*(1-.86*costa)*.61,
    cachoeira:solo*queda*.72,
    ceu:m.asa ? .2+.24*alto+(vento ? .24 : 0):0
  }
}

export function criarSonsFase1(mistura) {
  let desligar, jogo, passo=0, apoio=0, lado=0, pe=true, intervalo=0
  function pisar(m,pouso) {
    const piso=material(m)
    const forte=m.velocidade>2.2
    lado=lado===1?-1:1
    mistura.tocar(piso,ganho[piso]*(pouso?1.5:forte?1.12:1),
      (pouso ? .88 : forte ? 1.06 : 1)+lado*.039,.08*lado)
  }
  function limpar() {
    pe=true
    passo=apoio=intervalo=0
  }
  function ouvir({tipo,indice}) {
    switch(tipo) {
      case 'inicio': limpar();mistura.tocar('ui-click',.28);break
      case 'voltar': limpar();mistura.tocar('fall-return',.35);break
      case 'salto': mistura.tocar('pulo',.43);break
      case 'escalar': apoio=0;break
      case 'asa': mistura.tocar('asa',.58);break
      case 'argola': mistura.tocar('aro',.5,1+.04*indice);break
      case 'raposa': mistura.tocar('raposa',.44);break
      case 'cristal': mistura.tocar('cristal',.91);break
      case 'fim': mistura.tocar('expedition-complete',.48);break
    }
  }
  return {
    atualizar(j,dt) {
      if(jogo!==j) {
        desligar?.()
        limpar()
        jogo=j
        desligar=j.ouvir(ouvir)
      }
      const m=j.mov
      intervalo-=dt
      if(intervalo<=0) {
        mistura.ajustar(ambiente(m))
        intervalo=.09
      }
      if(m.subida) {
        if(m.subida.t>=apoio/7 && apoio<7) {
          mistura.tocar('raizes',.45,apoio%2 ? .94 : 1.04,apoio%2 ? .13 : -.13)
          apoio++
        }
        passo=0
      } else if(!m.noChao || m.velocidade<.12 || !pe) {
        if(!pe && m.noChao && m.impacto>.9) pisar(m,true)
        passo=0
      } else {
        passo+=Math.min(.05,dt)*m.velocidade/(.5+.105*m.velocidade)
        if(passo>=1) { passo--;pisar(m,false) }
      }
      pe=m.noChao
    },
    desligar(){ desligar?.();mistura.ajustar({}) }
  }
}

function audioDaPagina(p) {
  let ctx,som,ultimo,mix,limite
  // 80 é o volume de sempre. O modo calmo baixa mais um pouco.
  const nivel=k=>p?p[k]/80*(p.calmo?.62:1):1
  const limitar=()=>{ if(limite) limite.threshold.value=p.limite||p.calmo?-14:0 }
  function ativar() {
    if(!window.AudioContext || document.hidden) return
    if(!ctx) {
      try { ctx=new AudioContext() } catch { return }
      if(p) {
        limite=ctx.createDynamicsCompressor()
        limite.knee.value=6;limite.ratio.value=14;limite.attack.value=.003
        limite.connect(ctx.destination)
        limitar()
      }
      const mistura=criarMistura(!p?ctx:{
        destination:limite,get currentTime(){return ctx.currentTime},get state(){return ctx.state},
        createGain:()=>ctx.createGain(),createBufferSource:()=>ctx.createBufferSource(),
        createStereoPanner:()=>ctx.createStereoPanner(),decodeAudioData:b=>ctx.decodeAudioData(b)
      },url=>{
        const nome=url.split('/').pop().slice(0,-4)
        return fetch(acoes.includes(nome)?'/mapa/acoes/'+nome+'.mp3':url)
      })
      mix={
        ajustar:v=>mistura.ajustar(Object.fromEntries(Object.entries(v).map(([k,x])=>[k,x*nivel('ambiente')]))),
        tocar:(nome,volume,...resto)=>{ const f=nivel('efeitos');if(f) mistura.tocar(nome,volume*f,...resto) }
      }
      som=criarSonsFase1(mix)
      if(ultimo) som.atualizar(ultimo,0)
      for(const nome of preparar) mistura.carregar(nome)
    }
    if(ctx.state==='suspended') ctx.resume().catch(()=>{})
  }
  function visibilidade() {
    if(!ctx) return
    if(document.hidden) ctx.suspend().catch(()=>{})
    else ativar()
  }
  window.addEventListener('keydown',ativar)
  window.addEventListener('pointerdown',ativar)
  document.addEventListener('visibilitychange',visibilidade)
  return {
    atualizar(j,dt){ultimo=j;if(p)limitar();som?.atualizar(j,dt)},
    tocar(nome){mix?.tocar(nome,.36)},
    congelar(nome,lago){
      if(!mix) return
      limitar()
      mix.ajustar({bosque:lago?.2:.1,riacho:lago?.22:0})
      if(nome) mix.tocar(nome,.36)
    },
    desligar(){
      window.removeEventListener('keydown',ativar)
      window.removeEventListener('pointerdown',ativar)
      document.removeEventListener('visibilitychange',visibilidade)
      som?.desligar()
      ctx?.close().catch(()=>{})
    }
  }
}
