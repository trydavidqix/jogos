import {test,expect} from 'vitest'
import {Scene} from 'three'
import {criarMundo} from '../src/mapa/arquipelago.js'
import {argolas} from '../src/mapa/lugares.js'
import {ponteEm,terreno} from '../src/mapa/relevo.js'
import {Travessia} from '../src/sistemas/travessia.js'

const cena=new Scene(),m=criarMundo(cena)
const origens=[[0,1.8],[-19,-14],[20,-14],[0,-29.5],[0,-53],[23,19]]

test('cada argola tem uma aproximação livre a até 14 m e uma chegada em chão firme',()=>{
  expect(argolas).toHaveLength(origens.length)
  expect(cena.getObjectByName('Argolas').isMesh).toBe(true)
  const heroi=new Travessia(m.obstaculo,m.solo,m.rocha)
  for(const [i,{x,y,z,destino}] of argolas.entries()){
    const [a,b]=origens[i],olhos=m.solo(a,b)+1.15
    expect(m.livre(a,b)).toBe(true)
    expect(Math.hypot(x-a,y-olhos,z-b)).toBeLessThanOrEqual(14)
    for(let j=0;j<48;j++){
      const t=j/48,u=a+(x-a)*t,v=b+(z-b)*t,h=olhos+(y-olhos)*t
      expect(m.obstaculo(u,v)||m.rocha(u,v,h-.08,h+.08)||terreno(u,v)>h).toBe(false)
    }
    const h=m.solo(destino.x,destino.z)
    for(let j=0;j<24;j++){
      const u=destino.x+.55*Math.sin(j*Math.PI/12),v=destino.z+.55*Math.cos(j*Math.PI/12)
      expect(m.livre(u,v)&&!ponteEm(u,v)&&Math.abs(m.solo(u,v)-h)<.65).toBe(true)
    }
    heroi.mudarArea(null,destino,0)
    for(let j=0;j<60;j++)heroi.passo(1/60,{x:0,z:0},0)
    expect(heroi.noChao&&!heroi.nadando&&heroi.quedas===0).toBe(true)
    expect(heroi.pos.y).toBeCloseTo(h)
  }
})
