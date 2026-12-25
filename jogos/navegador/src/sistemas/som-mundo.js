import {criarMistura} from './mistura.js'
import {pedirSom} from './contexto-som.js'
import {animaisProximos, chefes, localizarAnimais, paisagem, pisoSonoro} from './paisagem-sonora.js'

const {min, max, hypot, cos, sin, PI} = Math
const variar = () => .94 + Math.random()*.12
const guardas = {lobo:'rosnado',vigia:'espirito',vespa:'vespa',besouro:'besouro',cogumelo:'cogumelo',sombra:'sombra'}

export function criarSomMundo(cena, mov, ambiente) {
  const fontes = localizarAnimais(cena)
  const espera = new Map()
  let ctx, som, t=0, proximaMistura=0, proximaFauna=0, proximaVoz=0, pata=0
  let braco, ponte=false, noite=false, local, fundoMar=false, alerta=false, panorama=0

  function ativar() {
    if (!window.AudioContext) return
    if (!ctx) {
      ctx = pedirSom()
      if (!ctx) return
      som = criarMistura(ctx)
      for (const nome of ['pulo','corrida','bracada','saltoMar','ponte','patas',
        'madeira','grama','cascalho','areia','pedra','nevePasso','poca',
        'disco','cristal','perola','lanterna','aro']) som.carregar(nome)
    }
    if (!document.hidden && ctx.state==='suspended') void ctx.resume().catch(()=>{})
  }
  // Só um gesto do jogador pode destravar o áudio. Voltar à aba não cria outro grafo.
  addEventListener('keydown',ativar,true)
  addEventListener('pointerdown',ativar,true)
  document.addEventListener('visibilitychange',()=>{
    if (!ctx) return
    if (document.hidden) void ctx.suspend().catch(()=>{})
    else ativar()
  })

  function movimento(evento) {
    if (!som || ctx.state!=='running') return false
    const piso = pisoSonoro(mov,ambiente.calendario)
    const corre = mov.agil.correndo || mov.estado==='correr' || mov.velocidade>3
    if (!som.disponivel(evento==='salto'?'pulo':piso)) return false
    if (evento==='salto') {
      som.tocar('pulo',.43,variar())
      som.tocar('corrida',.27,1.14)
      som.tocar(mov.agil.impulso?.salto===mov.saltos?'pedra':piso,.17,1.1)
    } else if (evento==='pouso') {
      som.tocar(piso,.39,.86*variar())
    } else {
      som.tocar(piso,corre?.31:.23,variar()*(corre?1.06:.98))
      if (corre) som.tocar('corrida',.11,variar()*1.25)
      if (ambiente.calendario.chove && ambiente.calendario.indice!==3 && !mov.galeria &&
          ['cascalho','grama','madeira'].includes(piso)) som.tocar('poca',.075,variar()*1.3)
    }
    return true
  }

  function evento(nome) {
    if (!som || ctx.state!=='running' || !som.disponivel(nome)) return false
    som.tocar(nome,.5,variar())
    return true
  }

  function emitir(nome, volume, x, z, intervalo) {
    if (t < (espera.get(nome) ?? 0)) return false
    const lado = (x*cos(panorama)-z*sin(panorama))/max(2,hypot(x,z))
    som.tocar(nome,volume,variar(),lado*.8,true)
    espera.set(nome,t+intervalo)
    proximaVoz=t+1.6
    return true
  }

  function fauna(inimigos, submerso) {
    if (alerta || t<proximaVoz || t<proximaFauna) return
    proximaFauna=t+.16
    const {x,z}=mov.pos
    // Dar voz ao guardião na aproximação, antes de ele começar o ataque.
    if (!mov.nadando) for (const o of inimigos) {
      if (!o.vida || (o.chefe && mov.galeria?.estado!==2)) continue
      const d=hypot(o.x-x,o.z-z)
      if (d>(o.chefe?16:8)) continue
      const metal=o.tipo==='vigia' && [0,1,3].includes(mov.galeria?.r.i)
      const nome=o.chefe?chefes[mov.galeria.r.i]:metal?'bronze':guardas[o.tipo]
      if (nome && emitir(nome,(o.chefe?.54:.32)*(1-.025*d),o.x-x,o.z-z,o.chefe?14:10)) return
    }
    if (mov.galeria || (mov.nadando && !submerso)) return
    const animais=animaisProximos(fontes,mov.pos,submerso)
    let alvo
    for (const a of animais.values()) {
      if (t<(espera.get(a.nome)??0)) continue
      if (!alvo || a.volume>alvo.volume) alvo=a
    }
    if (alvo) emitir(alvo.nome,alvo.volume,alvo.x,alvo.z,alvo.nome==='gaivota'?16:7)
  }

  function passo(dt, {voo, veiculo, menu, transicao, inimigos, raposa, azimute, abaixo}) {
    if (!som || document.hidden) return
    t+=dt
    panorama=azimute
    alerta=inimigos.some(o=>o.vida && (o.fase==='aviso'||o.fase==='ataque'))
    som.prioridade(menu,alerta)
    const mudou=mov.galeria!==local || abaixo!==fundoMar
    if (mudou || t>=proximaMistura) {
      som.ajustar(paisagem(mov,ambiente,voo,veiculo),abaixo!==fundoMar)
      proximaMistura=t+.075
      local=mov.galeria
      fundoMar=abaixo
    }
    const baixando=!!mov.galeria?.ligado
    if (baixando && !ponte) som.tocar('ponte',.55)
    ponte=baixando
    const escuro=ambiente.relogio.fase==='noite'
    if (escuro && !noite && !menu && !local && !abaixo && !alerta) {
      som.tocar('lobo',.35,variar(),-.3,true)
      proximaVoz=t+3.3
    }
    noite=escuro
    const lado=mov.nadando ? Math.floor(mov.faseNado/PI) : null
    if (lado!=null && braco!=null && lado!==braco && mov.velocidade>.38 && !menu) {
      som.tocar(mov.submerso?'saltoMar':'bracada',.26,variar(),lado?.28:-.28)
    }
    braco=lado
    if (menu || transicao) return
    if (raposa?.visivel && !alerta && ['andar','correr'].includes(raposa.estado)) {
      pata+=dt*raposa.ritmo
      if (pata>.84) {
        pata%=.84
        som.tocar('patas',.09,variar()*1.22,0,true)
      }
    } else pata=0
    fauna(inimigos,abaixo)
  }
  return {passo, movimento, evento, pausar:()=>som?.prioridade(true,false)}
}
