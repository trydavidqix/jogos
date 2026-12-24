import { criarSonsFase3 } from '../fase3/hud.js'
import { criarMistura } from '../sistemas/mistura.js'
import { ARGOLAS, CATAVENTOS, MOINHO, NASCENTE, PORTA_SUL, TORROES, suave } from './plano.js'

const { abs, atan2, cos, sin, hypot, min, max, PI } = Math
const dist = (a,b) => hypot(a.x-b.x,a.z-b.z)
const mensagens = {
  inicio: ['O menino','Já dei o terceiro. Falta mandar pelo farol.'],
  moinho: ['Inscrição do Moinho','Se as pás pararem, conte as pontes.'],
  cozinha: ['Inscrição do Moinho','Oito caminhos por cima da água. O desenho da rede que havia por baixo.'],
  roda: ['O menino','Uma unha torta. Onde eu já vi isso?'],
  farol: ['O menino','O sinal chegou até a dobra!'],
  voltar: ['O menino','A gente tenta de novo. Dessa vez eu seguro.']
}

function dica(j,voo) {
  if (j.terminada || j.retorno || j.feitos.has('farol')) return ''
  if (j.juntoPorta) return 'F  Dar corda no avião'
  if (j.modo==='aviao') {
    if (voo<6) return 'A D  Virar    ·    W S  Descer e subir    ·    Espaço  Subir    ·    Shift  Acelerar'
    if (j.tracas.some(q => q.estado!=='cai')) return 'Segure F ou o botão do mouse para lançar rolhas'
    return ''
  }
  if (j.juntoPa) return 'F  Pegar a pá'
  if (j.juntoVigilia) return 'F  Acender o farol'
  if (j.feitos.has('pa') && !j.feitos.has('roda')) return j.cavando ? '' : 'Ande segurando F ou o botão do mouse para cavar'
  if (j.objetivo.id==='mirante' || !j.mov.noChao) return j.mov.asa ? 'A D  Virar    ·    G  Fechar a asa' : 'Espaço  Saltar    ·    G ou Espaço no ar  Planar'
  if (j.tempo<9) return 'WASD  Andar    ·    Shift  Correr    ·    R  Voltar'
  return ''
}

const roda = '<path fill="currentColor" fill-rule="evenodd" d="M17 3h6l1 5 3 1 4-2 4 5-3 4 1 2 5 1v6l-5 1-2 3 2 4-5 3-4-3-3 1-1 4h-6l-1-5-3-2-4 1-3-5 3-3-1-3-4-2 1-6h5l2-3-1-4 6-2 2 4ZM26 20a6 6 0 1 0-12 0 6 6 0 1 0 12 0"/>'
const concha = '<path fill="currentColor" d="M14 32 4 19Q1 12 8 11Q9 6 14 7Q20 1 26 7Q31 6 32 11Q39 12 36 19L26 32l1 4H13Z"/><path d="M8 11l10 20M14 7l5 24M26 7l-5 24M32 11 22 31" fill="none" stroke="#573f42" stroke-width="1.25"/>'
const icone = s => '<svg viewBox="0 0 40 40" aria-hidden="true">'+s+'</svg>'
const contadores = s => '<div class="f4-pecas" hidden>'+('<i>'+icone(s)+icone(s)+'</i>').repeat(3)+'</div>'

// Com ou sem câmera Three, projeta no referencial da mira e indica também alvos atrás.
function apontar(seta,j,camera) {
  const a = j.aviao, q = j.tracas.filter(t => t.estado==='pousa').sort((p,r) => dist(a,p)-dist(a,r))[0]
  seta.hidden = true
  if (!q) return
  const m = j.mira, p = camera?.position ?? (m?.x!=null ? m : a)
  const dx = q.x-p.x, dy = q.y-p.y, dz = q.z-p.z, e = camera?.matrixWorld?.elements
  const rumo = m ? atan2(m.dx,m.dz) : a.rumo, inc = m ? atan2(m.dy,hypot(m.dx,m.dz)) : a.inclina
  const dot = i => dx*e[i]+dy*e[i+1]+dz*e[i+2]
  const h = dx*sin(rumo)+dz*cos(rumo)
  const x = e ? dot(0) : -dx*cos(rumo)+dz*sin(rumo), y = e ? dot(4) : dy*cos(inc)-h*sin(inc)
  const z = e ? -dot(8) : h*cos(inc)+dy*sin(inc)
  const meia = z*Math.tan((camera?.fov ?? 56)*PI/360), aspecto = camera?.aspect ?? window.innerWidth/window.innerHeight
  if (abs(x)<meia*aspecto && abs(y)<meia) return
  const u = x/aspecto, v = z<0 && abs(x)+abs(y)<.01 ? -1 : y
  const escala = 1/max(abs(u),abs(v),.001)
  seta.hidden = false
  seta.style.left = (50+44*u*escala)+'%'
  seta.style.top = (50-34*v*escala)+'%'
  seta.style.transform = 'translate(-50%,-50%) rotate('+atan2(x,v)+'rad)'
}

export function criarHud(raiz) {
  const el = document.createElement('div')
  el.className = 'f1-guia f1-mordida'
  el.innerHTML = `<style>
    .f4-pecas{position:absolute;right:2%;top:3%;display:flex;gap:.45em}
    .f4-pecas i{display:block;position:relative;width:2.55em;height:2.55em;border-radius:50%;background:#10232cdc;box-shadow:0 2px 6px #0005,inset 0 0 0 1px #ffdc9140}
    .f4-pecas svg{position:absolute;inset:10%;width:80%;color:#697479}
    .f4-pecas svg+svg{clip-path:inset(var(--vazio,100%) 0 0);color:#ffc86e}
    .f4-pecas+.f4-pecas svg+svg{color:#8cf6ef}
    .f4-pecas .cheia{box-shadow:0 0 12px #f7d380a8,inset 0 0 0 1px #ffe5b6}
    .f4-seta,.f4-mira{position:absolute;filter:drop-shadow(0 1px 3px #20130e)}
    .f4-seta{width:32px;height:34px;background:#ffca76;clip-path:polygon(50% 0,100% 80%,50% 58%,0 80%)}
    .f4-mira{left:50%;top:50%;width:24px;height:24px;transform:translate(-50%,-50%);border:2px solid #fff3cc;border-radius:50%;background:radial-gradient(circle,#fff6bd 2px,transparent 3px)}
    .f4-papel{bottom:15%}.f4-papel svg{margin:0 .4em;width:2.6em;color:#bb662f;flex:none}
    .f4-cortina{position:absolute;inset:0;background:#112331;opacity:0}
    </style>
    <div class="f1-rosa"><div class="f1-missao"><strong></strong><span></span></div><div class="f1-fio"><i></i><b></b></div></div>
    ${contadores(roda)}${contadores(concha)}
    <div class="f4-seta" hidden aria-label="Traça no vagão"></div><div class="f4-mira" hidden></div>
    <div class="f1-papel f4-papel" role="status" hidden>${icone(concha)}<div><small></small><p></p></div></div>
    <div class="f1-teclas" hidden></div>
    <section class="f1-fim" hidden><small>Enseada da Lua</small><h2>O farol da Enseada voltou a brilhar</h2>
      <p></p><button type="button">Jogar de novo</button></section><div class="f4-cortina"></div>`
  raiz.append(el)
  const $ = s => el.querySelector(s), texto = (el,t) => { if (el.textContent!==t) el.textContent = t }
  const papel = $('.f1-papel'), rosa = $('.f1-rosa'), seta = $('.f4-seta'), fim = $('.f1-fim'), mira = $('.f4-mira')
  const [engrenagens,conchas] = el.querySelectorAll('.f4-pecas'), teclas = $('.f1-teclas'), meta = $('strong')
  const metros = $('.f1-missao span'), agulha = $('.f1-fio b'), linha = $('.f1-fio i'), sons = audioDaPagina()
  let atual, desligar, resta = 0, voo = 0, leu = false
  $('button').onclick = () => atual.reiniciar()
  function mostrar({tipo}) {
    if (tipo==='inicio') { leu = false; voo = 0 }
    if (tipo==='aviao') resta = 0
    const f = mensagens[tipo]
    if (!f) return
    texto(papel.querySelector('small'),f[0]); texto(papel.querySelector('p'),f[1])
    resta = tipo==='farol' ? 5 : 6
  }
  function preencher(n,v) {
    n.style.setProperty('--vazio',(100-v*100).toFixed(1)+'%')
    n.classList.toggle('cheia',v===1)
    n.setAttribute('aria-label',Math.round(v*100)+'%')
  }
  return {
    atualizar(j,dt,az=0,camera) {
      if (atual!==j) { desligar?.(); atual = j; desligar = j.ouvir(mostrar); mostrar({tipo:'inicio'}) }
      sons.atualizar(j,dt)
      const voa = j.modo==='aviao', p = voa ? j.aviao : j.mov.pos, o = j.objetivo
      if (voa) { voo += dt; az = p.rumo-PI }
      if (!leu && !voa && j.mov.noChao && dist(p,PORTA_SUL)<7 && !j.feitos.has('cozinha')) {
        leu = true; mostrar({tipo:'moinho'})
      }
      const q = atan2(o.x-p.x,p.z-o.z)+az, a = atan2(sin(q),cos(q))
      agulha.style.left = (50+46*max(-1,min(1,a/(PI*.56))))+'%'
      agulha.style.transform = 'translateX(-50%) rotate('+a+'rad)'
      linha.style.backgroundPositionX = az*54+'px'
      texto(meta,o.texto); texto(metros,Math.ceil(hypot(o.x-p.x,o.z-p.z,o.y-p.y))+' m')
      rosa.hidden = j.terminada; mira.hidden = engrenagens.hidden = !voa
      conchas.hidden = !j.feitos.has('praia') || j.terminada
      if (voa) apontar(seta,j,camera)
      else seta.hidden = true
      for (let i=0;i<3;i++) {
        if (voa) preencher(engrenagens.children[i],Number(j.trem.entregues>i))
        if (!conchas.hidden) preencher(conchas.children[i],j.conchas[i])
      }
      resta -= dt; papel.hidden = resta<=0 || j.terminada
      const t = dica(j,voo); teclas.hidden = !t; texto(teclas,t)
      el.lastElementChild.style.opacity = suave(0,.19,min(j.retorno,.46-j.retorno))
      if (j.terminada && fim.hidden) texto(fim.querySelector('p'),
        `Cata-ventos ${j.cataventos.size}/${CATAVENTOS.length}  ·  Torrões ${j.torroes.size}/${TORROES.length}  ·  Argolas ${j.argolas.size}/${ARGOLAS.length}`)
      fim.hidden = !j.terminada
    },
    desligar() { desligar?.(); sons.desligar(); el.remove() }
  }
}
// Ruído filtrado com pulsos mecânicos. Um segundo exato por volta dos loops.
function sintetizar(ctx) {
  const efeitos = {}, ativos = new Map()
  let semente = 427
  function gerar(nome,duracao,filtro,forma) {
    const b = ctx.createBuffer(1,Math.round(ctx.sampleRate*duracao),ctx.sampleRate), dados = b.getChannelData(0)
    let baixo = 0
    for (let i=0;i<dados.length;i++) {
      const t = i/ctx.sampleRate
      semente = (Math.imul(semente,1664525)+1013904223)>>>0
      const ruido = semente/2147483648-1
      baixo += (ruido-baixo)*filtro
      dados[i] = forma(t,baixo,ruido)*min(1,t*800,(duracao-t)*800)
    }
    efeitos[nome] = b
  }
  const pulso = (t,hz) => .5+.5*cos(t*hz*2*PI)
  gerar('helice',1,.065,(t,b) => b*(.18+.8*pulso(t,32)**3)+.09*sin(2*PI*64*t))
  gerar('trem',1,.16,(t,b,r) => (b*.8+r*.12)*(pulso(t,6)**7+.45*pulso(t+.058,6)**12))
  gerar('rolha',.17,.23,(t,b) => (.55*sin(2*PI*(510*t-1380*t*t))+b)*Math.exp(-29*t))
  gerar('traca',.38,.33,(t,b,r) => (r-b)*.45*pulso(t,22)**3*Math.exp(-7*t))
  gerar('cava',.24,.47,(t,b,r) => (b+.2*r)*sin(PI*t/.24)**2*(.35+.65*pulso(t,16)))
  return {
    tocar(nome,volume,ritmo=1,loop=false) {
      let canal = ativos.get(nome)
      if (!canal && volume>0) {
        const fonte = ctx.createBufferSource(), ganho = ctx.createGain()
        fonte.buffer = efeitos[nome]; fonte.loop = loop; ganho.gain.value = loop ? 0 : volume
        fonte.connect(ganho).connect(ctx.destination); fonte.start()
        canal = { fonte,ganho }
        if (loop) ativos.set(nome,canal)
      }
      if (!canal) return
      canal.fonte.playbackRate.setTargetAtTime(ritmo,ctx.currentTime,.08)
      canal.ganho.gain.setTargetAtTime(volume,ctx.currentTime,.09)
    },
    desligar() { for (const c of ativos.values()) c.fonte.stop(); ativos.clear() }
  }
}

export function criarSonsFase4(mistura,sintese) {
  let atual, desligar, cada = 0
  // Reaproveita a cadência dos passos, o salto, o retorno e a conclusão.
  const passos = criarSonsFase3({
    ajustar() {},
    tocar(nome,...args) {
      if (nome==='underwater-dive') return
      if (nome==='pedra') nome = atual.mov.molhado ? 'poca' : atual.feitos.has('praia') ? 'areia' : 'grama'
      mistura.tocar(nome,...args)
    }
  })
  function efeito({tipo,indice}) {
    switch (tipo) {
      case 'inicio': cada = 0; break
      case 'rolha': case 'traca': case 'cava':
        if (sintese) sintese.tocar(tipo,tipo==='rolha' ? .23 : .38)
        else mistura.tocar({rolha:'pavio',traca:'besouro',cava:'areia'}[tipo],.35)
        break
      case 'aviao': case 'roda': mistura.tocar('roda-corrente',.4); break
      case 'entrega': mistura.tocar('bronze',.65,.85+.07*indice); break
      case 'concha': mistura.tocar('perola',.76,1+indice*.06); break
      case 'farol': mistura.tocar('lanterna',.65); mistura.tocar('cristal',.55,.72); break
      case 'pousou': case 'pa': mistura.tocar('madeira',.32); break
      case 'asa': mistura.tocar('asa',.42); break
      case 'argola': case 'catavento': mistura.tocar('aro',.46); break
    }
  }
  return {
    atualizar(j,dt) {
      if (j!==atual) { desligar?.(); atual = j; desligar = j.ouvir(efeito); cada = 0 }
      const voa = j.modo==='aviao', p = j.mov.pos
      if (!voa) passos.atualizar(j,dt)
      if ((cada-=dt)>0) return
      cada = .08
      const trem = j.trem.velocidade, a = j.aviao
      sintese?.tocar('helice',voa ? .31 : 0,.74+a.velocidade*.035,true)
      sintese?.tocar('trem',voa && trem ? .12+.32*suave(40,4,dist(a,j.trem.carros[0])) : 0,.3+.8*trem,true)
      mistura.ajustar(voa ? {} : {
        moinho:.54*j.pas*suave(30,5,dist(p,MOINHO)),
        ceu:j.mov.asa ? .5 : .14*(1-j.noite), noite:.25*j.noite,
        riacho:.42*max(suave(17,1,dist(p,NASCENTE)),j.mov.molhado ? 1 : j.feitos.has('pa') ? .38 : 0)
      })
    },
    desligar() { desligar?.(); passos.desligar(); sintese?.desligar() }
  }
}

function audioDaPagina() {
  let ctx, sons, jogo
  const ativar = () => {
    if (!window.AudioContext || document.hidden) return
    if (!ctx) {
      try { ctx = new window.AudioContext() } catch { return }
      const mistura = criarMistura(ctx,url => fetch(/(fall-return|expedition-complete)\.mp3$/.test(url) ? url.replace('/sons/','/acoes/') : url))
      sons = criarSonsFase4(mistura,sintetizar(ctx))
      if (jogo) sons.atualizar(jogo,0)
      for (const nome of ['bronze','aro','perola','pulo','areia','asa','madeira','roda-corrente','lanterna','cristal','grama','poca','fall-return','expedition-complete']) mistura.carregar(nome)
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
