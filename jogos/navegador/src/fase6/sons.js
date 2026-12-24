import { audioDaPagina } from '../conforto/audio.js'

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
/** conforto: preferências de src/conforto (volumes e limite de som). */
export const criarSons=conforto=>audioDaPagina(conforto,sonsDaFeira,[...new Set(Object.values(sons).map(([nome])=>nome)),'pedra','valdora'],[])
export function sonsDaFeira(mix){
  let passada=0
  return {
    atualizar(j,dt){
      mix.ajustar({valdora:j.modo==='luta'?.1:.26})
      for(const ev of j.eventos){
        if(ev==='encaixou'&&j.eventos.includes('cheia'))continue
        if(sons[ev])mix.tocar(...sons[ev])
      }
      if(j.mov.noChao&&(j.modo==='rua'||j.modo==='luta')){
        passada+=dt*j.mov.velocidade
        if(passada>.94){mix.tocar('pedra',.22,.91+Math.random()*.18);passada=0}
      }
    },
    desligar(){}
  }
}
