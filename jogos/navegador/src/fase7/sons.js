import { pedirSom } from '../sistemas/contexto-som.js'
import { ouvir } from '../trilha/trilha.js'
import { criarMistura } from '../sistemas/mistura.js'
const efeitos={
  nectar:'lanterna',correio:'../acoes/vehicle-start',corda:'roda-corrente',poca:'poca',carga:'madeira',recolher:'rolha',
  entrega:'concha',formiga:'lanterna',cogumelo:'cogumelo',pulo:'pulo',queda:'../acoes/water-entry',
  voltar:'../acoes/fall-return',ponte:'cristal',batalha:'raizes',golpe0:'../acoes/weapon-swing',
  golpe1:'../acoes/weapon-net',golpe2:'../acoes/fishing-cast',golpe3:'espirito',folhas:'folhas',
  florada:'resina',aviso:'cervo',investida:'asa',empurrao:'patas',pisada:'trampolim',solta:'farol',
  fim:'../acoes/expedition-complete',centena:'perola'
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
      for(const nome of [...Object.values(efeitos),'bosque','chuva','riacho','grama','trem'])mix.carregar(nome)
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
      if(f&&ctx.currentTime>=passoSom){mix.tocar(viagem.som,.36*f);passoSom=ctx.currentTime+.14}
      viagem.som=''
    }
    if(congelado){
      const lago=viagem.tela==='lago'
      mix.ajustar({bosque:a*(lago?.25:.12),chuva:0,riacho:lago?.25*a:0,trem:0})
      return
    }
    const v=j.correio,chuva=j.modo==='correio'
    mix.ajustar({bosque:a*(chuva?.1:.26),chuva:chuva?.29*a:0,riacho:j.pequeno?.32*a:0,trem:chuva?.024*a*Math.abs(v.v):0})
    if(!f)return
    for(const e of j.eventos){
      if(efeitos[e])mix.tocar(efeitos[e],f*(e==='corda'?.13:e==='folhas'?.25:.52),e==='corda'?1.5:1)
    }
    const n=j.batalha.placa?.n
    if(n&&n!==placa){placa=n;mix.tocar(efeitos.centena,.4*f)}
    if(j.mov.noChao&&!chuva&&!j.pequeno&&!j.terminada){
      passada+=dt*j.mov.velocidade
      if(passada>.94){mix.tocar('grama',.19*f,.9+Math.random()*.2);passada=0}
    }
  }}
}
