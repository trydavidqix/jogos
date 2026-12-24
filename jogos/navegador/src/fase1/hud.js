import './hud.css'
import { ALDEIA, ARGOLAS, MIRANTE, RAIZES } from './plano.js'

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

export function criarHud(raiz) {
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
    else atual.voltar()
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
    desligar(){ window.removeEventListener('keydown',repor);el.remove() }
  }
}
