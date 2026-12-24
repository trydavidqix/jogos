import '../fase1/hud.css'
import { criarMistura } from '../sistemas/mistura.js'
import { CASCATA, COSTA, NENUFARES, PEDRAS, PONTE, RIACHO,
  TOCO, coberto, naLagoa, perto, suave, trilha } from './plano.js'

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

const falas={
  inicio:['Bosque de Âmbar','O que você farejou aí? Tem um pavio dentro desse vidro.'],
  lanternas:['O menino','Olha! As três luzes apontam pra água.'],
  lagoa:['O menino','Esses cogumelos parecem almofadas. Será que pulam?'],
  cristal:['O menino','A ponta do remo bate bem onde a cachoeira cai.'],
  cascata:['Atrás da cachoeira','Ninguém ouviu o terceiro puxão naquela noite.'],
  roda:['Inscrição','Ponte de serviço. Passe com cuidado. A madeira já navegou.'],
  ponte:['O menino','Uma ponte que já foi barco!'],
  voltar:['O menino','Ainda bem que a gente sabe voltar.']
}

function dica(j,id,d) {
  if(j.terminada || j.retorno || !j.mov.noChao) return ''
  if(j.lanterna>=0) return 'F  Acender a lanterna'
  if(j.juntoRoda) return 'Segure F  Girar a roda  ·  '+Math.floor(100*j.roda)+'%'
  if(j.mov.folha>=0 && NENUFARES[j.mov.folha].afunda) return 'Espaço  Pule antes que afunde!'
  if(j.mov.folha>=0 || (id==='lagoa' && d<6)) return 'Direção + Espaço  Pular'
  if(id==='cogumelos' && d<6) return 'Espaço  Pule no chapéu'
  if(id==='cascata' && d<6) return 'Direção + Espaço  Pular nas pedras'
  if(j.tempo<9) return 'WASD  Andar     ·     Shift  Correr'
  return ''
}

export function criarHud(raiz) {
  const el=document.createElement('div')
  el.className='f1-guia f1-mordida'
  el.innerHTML=`
    <div class="f1-rosa">
      <div class="f1-missao"><strong></strong><span></span></div>
      <div class="f1-fio"><i></i><b></b></div>
    </div>
    <div class="f1-papel" role="status" hidden>${boia}<div><small></small><p></p></div></div>
    <div class="f1-teclas" hidden></div>
    <section class="f1-fim" hidden>${boia}<small>Gruta das Correntes</small>
      <h2>Mirante das Marés</h2><p>A trilha continua… debaixo do mar!</p><p></p><button type="button">Jogar de novo</button>
    </section>
    <div aria-hidden="true" style="position:absolute;inset:0;background:#112c32;opacity:0"></div>`
  raiz.append(el)
  const buscar=s=>el.querySelector(s)
  const fim=buscar('.f1-fim'), rosa=buscar('.f1-rosa'), papel=buscar('.f1-papel')
  const teclas=buscar('.f1-teclas'), meta=buscar('strong'), metros=buscar('span')
  const agulha=buscar('b'), linha=buscar('i')
  const escrever=(no,t)=>{ if (no.textContent!==t) no.textContent=t }
  const cortina=el.lastElementChild,sons=audioDaPagina()
  let atual,desligar,resta=0,longe=0,inscricao=false
  buscar('button').onclick=()=>atual.reiniciar()
  function mostrar({tipo}) {
    if(tipo==='inicio') inscricao=false
    if(!falas[tipo] || tipo==='roda' && inscricao) return
    const [titulo,frase]=falas[tipo]
    escrever(papel.querySelector('small'),titulo)
    escrever(papel.querySelector('p'),frase)
    resta=tipo==='voltar'?2.8:6.5
  }
  return {
    atualizar(j,dt,anguloCamera=0) {
      if(atual!==j) {
        desligar?.()
        atual=j
        desligar=j.ouvir(mostrar)
        mostrar({tipo:'inicio'})
      }
      sons.atualizar(j,dt)
      if(!inscricao && j.juntoRoda) {
        mostrar({tipo:'roda'})
        inscricao=true
      }
      cortina.style.opacity=suave(0,.19,Math.min(j.retorno,.46-j.retorno))
      if(j.terminada && fim.hidden) {
        escrever(buscar('.f1-fim p:last-of-type'),j.resinas.size?
          `Gotas de âmbar  ·  ${j.resinas.size}`:'')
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
      longe=j.mov.velocidade<.08 && !j.girando?longe+dt:0
      const ajuda=dica(j,alvo.id,d) || (longe>9?'R  Voltar ao último apoio':'')
      teclas.hidden=j.terminada || !ajuda
      escrever(teclas,ajuda)
    },
    desligar(){ desligar?.();sons.desligar();el.remove() }
  }
}

const acoes=['expedition-complete','fall-return','ui-click']
const preparar=['terra','folhas','nenufar','pavio','poca','pedra','madeira','trampolim',
  'resina','roda-corrente','ponte-baixar','passo-gruta','pulo','cristal',...acoes]

function piso(m) {
  const {x,y,z}=m.pos
  if(m.molhado) return 'poca'
  if(Math.abs(x-PONTE.x)<PONTE.comprimento/2 && Math.abs(z-PONTE.z)<PONTE.largura/2 ||
    Math.abs(y-TOCO.y)<.1) return 'madeira'
  if(coberto(x,z)) return 'passo-gruta'
  if(PEDRAS.some(a=>Math.hypot(x-a.x,z-a.z)<a.r+.21)) return 'pedra'
  return trilha(x,z)>.25?'terra':'folhas'
}

function ambiente(j) {
  const {x,z}=j.mov.pos
  const queda=suave(19,3,Math.hypot(x-CASCATA.x,z-CASCATA.z))
  const gruta=suave(-41,-49,z)*suave(-34,-26,x)
  const mar=suave(COSTA+24,COSTA+5,x)+suave(-24,-34,x)*suave(-46,-56,z)
  const lago=suave(1.7,.95,naLagoa(x,z))
  const rio=suave(12,2,perto(RIACHO,x,z).d)
  const corrente=suave(13,3,Math.hypot(x-PONTE.x,z-PONTE.z))
  return {
    bosque:.32*(1-gruta)*(1-.8*queda)*(1-.55*mar),
    porto:.58*Math.min(1,mar),
    templo:.37*gruta,
    riacho:Math.max(.56*rio*(1-queda)*(1-lago),.2*lago,.54*corrente),
    cachoeira:.7*queda+.27*corrente,
    'roda-corrente':j.girando ? .72 : 0
  }
}

export function criarSonsFase2(mistura) {
  let atual,desligar,passo=0,lado=1,intervalo=0,saltos=0,antes=true,girando=false
  function efeito({tipo,indice}) {
    switch(tipo) {
      case 'inicio': passo=saltos=0;antes=true;mistura.tocar('ui-click',.28);break
      case 'lanterna': mistura.tocar('pavio',.53,1+indice*.034);break
      case 'nenufar': mistura.tocar('nenufar',.48,.93+indice*.026);break
      case 'cogumelo': mistura.tocar('trampolim',.21,.86+indice*.12);break
      case 'cristal': mistura.tocar('cristal',.94);break
      case 'roda': mistura.tocar('ponte-baixar',.39);break
      case 'resina': mistura.tocar('resina',.5,1+(indice%3)*.06);break
      case 'voltar': passo=0;antes=true;mistura.tocar('fall-return',.36);break
      case 'fim': mistura.tocar('expedition-complete',.48);break
    }
  }
  return {
    atualizar(j,dt) {
      const m=j.mov
      if(atual!==j) {
        desligar?.()
        atual=j
        desligar=j.ouvir(efeito)
        intervalo=0
      }
      intervalo-=dt
      if(intervalo<=0 || girando!==j.girando) {
        mistura.ajustar(ambiente(j),girando!==j.girando)
        girando=j.girando
        intervalo=.09
      }
      if(m.saltos>saltos && !j.cogumelos.some(a=>a.aperto>.8)) mistura.tocar('pulo',.38)
      saltos=m.saltos
      if(m.noChao && !j.retorno && m.folha<0) {
        const pouso=!antes && m.impacto>1
        passo=m.velocidade<.12?0:passo+Math.min(.05,dt)*m.velocidade/(.5+.105*m.velocidade)
        if(passo>=1 || pouso) {
          const nome=piso(m)
          const ganho={'passo-gruta':.59,madeira:.23,terra:.18,folhas:.31,poca:.42,pedra:.3}
          lado=-lado
          mistura.tocar(nome,ganho[nome]*(pouso?1.32:1),1+.04*lado,lado*.08)
          passo=0
        }
      } else passo=0
      antes=m.noChao
    },
    desligar(){desligar?.();mistura.ajustar({})}
  }
}

function audioDaPagina() {
  let ctx,som,ultimo
  function ativar() {
    if(!window.AudioContext || document.hidden) return
    if(!ctx) {
      try { ctx=new AudioContext() } catch { return }
      const mistura=criarMistura(ctx,url=>{
        const nome=url.split('/').pop().slice(0,-4)
        return fetch(acoes.includes(nome)?'/mapa/acoes/'+nome+'.mp3':url)
      })
      som=criarSonsFase2(mistura)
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
    atualizar(j,dt){ultimo=j;som?.atualizar(j,dt)},
    desligar(){
      window.removeEventListener('keydown',ativar)
      window.removeEventListener('pointerdown',ativar)
      document.removeEventListener('visibilitychange',visibilidade)
      som?.desligar()
      ctx?.close().catch(()=>{})
    }
  }
}
