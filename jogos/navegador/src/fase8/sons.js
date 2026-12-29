import { pedirSom } from '../sistemas/contexto-som.js'
import { ouvir } from '../trilha/trilha.js'
import { criarMistura } from '../sistemas/mistura.js'
const efeitos={
  fole:'asa',mola:'aro',pouso:'madeira',volta:'concha',chegadaRali:'corrida',pulo:'pulo',
  voltar:'../acoes/fall-return',batalha:'besouro',golpe0:'../acoes/weapon-swing',
  golpe1:'../acoes/weapon-net',golpe2:'../acoes/fishing-cast',golpe3:'espirito',folhas:'folhas',
  florada:'resina',aviso:'brasa',metal:'bronze',pisada:'trampolim',solta:'farol',
  agua:'jato',vapor:'bolhas',fim:'../acoes/expedition-complete',centena:'perola'
}
export function criarSons(){
  let ctx,mix,limite,passada=0,placa=0,passoSom=0
  function iniciar(){
    if(!window.AudioContext)return
    if(!ctx){
      ctx=pedirSom();if(!ctx)return
      limite=ctx.createDynamicsCompressor()
      limite.knee.value=6;limite.ratio.value=14;limite.attack.value=.003
      limite.connect(ctx.destination)
      mix=criarMistura({
        destination:limite,get currentTime(){return ctx.currentTime},get state(){return ctx.state},
        createGain:()=>ctx.createGain(),createBufferSource:()=>ctx.createBufferSource(),
        decodeAudioData:b=>ctx.decodeAudioData(b)
      })
      for(const nome of [...Object.values(efeitos),'vulcao','riacho','pedra','trem','disco','roda-corrente','portao','canal','mosaico','perola','rolha','madeiraVelha','raposa','cristal','poca'])mix.carregar(nome)
    }
    if(ctx.state==='suspended')ctx.resume()
  }
  for(const ev of ['keydown','pointerdown'])addEventListener(ev,iniciar,{capture:true})
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)ctx?.suspend()
    else ctx?.resume()
  })
  return {atualizar(j,dt,viagem,congelado=false){
    ouvir(j,congelado)
    if(!mix)return
    const p=viagem.p
    const teto=p.limite||p.calmo?-14:0
    if(limite.threshold.value!==teto)limite.threshold.value=teto
    const a=p.ambiente/80*(p.calmo?.62:1),f=p.efeitos/80*(p.calmo?.62:1)
    if(viagem.som){
      const repetivel=['disco','rolha'].includes(viagem.som)
      if(f&&(!repetivel||ctx.currentTime>=passoSom)){
        mix.tocar(viagem.som,.36*f)
        if(repetivel)passoSom=ctx.currentTime+.14
      }
      viagem.som=''
    }
    if(congelado){
      const lago=viagem.tela==='lago'
      mix.ajustar({vulcao:lago?0:a*.09,riacho:lago?.25*a:0,trem:0})
      return
    }
    const dirige=j.modo==='corrida'
    mix.ajustar({vulcao:a*.22,riacho:j.modo==='arco'?.25*a:0,trem:dirige&&!j.rali.aguarda?.025*a*j.rali.eu.v:0})
    if(!f)return
    for(const e of j.eventos){
      if(efeitos[e])mix.tocar(efeitos[e],f*(e==='folhas'?.25:.52))
    }
    const n=j.batalha.placa?.n
    if(n&&n!==placa){placa=n;mix.tocar(efeitos.centena,.4*f)}
    if(j.mov.noChao&&!dirige&&!j.terminada){
      passada+=dt*j.mov.velocidade
      if(passada>.94){mix.tocar('pedra',.19*f,.9+Math.random()*.2);passada=0}
    }
  }}
}
