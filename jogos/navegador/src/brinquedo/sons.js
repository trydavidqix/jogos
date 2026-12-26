import { audioDaPagina } from '../conforto/audio.js'
import { RIOS } from './plano.js'

const efeitos = {
  acordou:['rolha',.24], placa:['portao',.31], golpe:['asa',.22], queda:['poca',.24],
  rio:['ponte-baixar',.26], range:['madeiraVelha',.32], ponte:['cristal',.23],
  repor:['folhas',.16], fim:['forma-festa',.27],
}
export function criarSons(guia) {
  const som=audioDaPagina(guia.p, mix=>{
    let passos=0, saltos=0, tom=0
    return {
      atualizar(j,dt) {
        const m=j.mov, z=m.pos.z
        const d=Math.min(...RIOS.map(r=>Math.abs((r.z0+r.z1)/2-z)))
        mix.ajustar({bosque:z<-86 ? .22 : .12,riacho:.21*Math.max(0,1-d/10)})
        if (m.noChao) passos+=dt*m.velocidade
        if (passos>.74) {
          passos=0
          mix.tocar(d<3?'madeira':'grama',.14,1+(tom++%3)*.06)
        }
        if (m.saltos>saltos) mix.tocar('pulo',.17)
        saltos=m.saltos
        for (const e of new Set(j.eventos)) if (efeitos[e]) mix.tocar(...efeitos[e])
        if (guia.som) mix.tocar(guia.som,.18)
      },
      desligar() {},
    }
  }, [...new Set(['bosque','riacho','grama','madeira','pulo','perola','pedra',...Object.values(efeitos).map(e=>e[0])])], [])
  return {
    atualizar(j,dt) {
      if (guia.tela) som.congelar(guia.som,guia.tela==='lago')
      else som.atualizar(j,dt)
      guia.som=''
    },
    desligar:som.desligar,
  }
}
