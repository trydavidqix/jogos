import { criarMistura } from '../sistemas/mistura.js'

const sons={
  mesa:['madeira',.39],salto:['pulo',.42],cenoura:['concha',.54],empurrou:['rolha',.51],
  sino:['disco',.48,.76],mira:['perola',.5],banca:['madeiraVelha',.42],
  aviso:['bronze',.51],investida:['asa',.41,1.42],pisada:['pinca',.43],
  esbarrou:['patas',.46],recuo:['pedra',.6],escudo:['resina',.5],
  solta:['cristal',.56],arco:['farol',.43],fim:['mosaico',.48],
  encaixou:['madeira',.4,1.32],cheia:['aro',.42],grade:['portao',.48],
  carinho:['patas',.32,.82],escolheu:['rolha',.26],invalida:['rolha',.28,.75],
  apertado:['rolha',.3,.8]
}
export function criarSons(){
  let ctx,mix,passada=0,modo=''
  function iniciar(){
    if(!window.AudioContext)return
    if(!ctx){
      ctx=new AudioContext()
      mix=criarMistura(ctx)
      for(const [nome] of Object.values(sons))mix.carregar(nome)
      mix.carregar('valdora')
    }
    if(ctx.state==='suspended')ctx.resume()
  }
  for(const ev of ['keydown','pointerdown'])addEventListener(ev,iniciar)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)ctx?.suspend()
    else ctx?.resume()
  })
  return {atualizar(j,dt){
    if(!mix)return
    if(modo!==j.modo){
      modo=j.modo
      mix.ajustar({valdora:modo==='luta'?.1:.26})
    }
    for(const ev of j.eventos){
      if(ev==='encaixou'&&j.eventos.includes('cheia'))continue
      if(sons[ev])mix.tocar(...sons[ev])
    }
    if(j.mov.noChao&&(modo==='rua'||modo==='luta')){
      passada+=dt*j.mov.velocidade
      if(passada>.94){mix.tocar('pedra',.22,.91+Math.random()*.18);passada=0}
    }
  }}
}
