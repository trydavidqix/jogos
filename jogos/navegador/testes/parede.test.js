import {describe,expect,it} from 'vitest'
import {Travessia} from '../src/sistemas/travessia.js'
import {VISUAL} from '../src/heroi/heroi.js'
import {aros,lancamento,lanternas,saltos} from '../src/mapa/lugares.js'
import {pontes} from '../src/mapa/relevo.js'

const frente={z:1,correr:true},pular={...frente,saltar:true,segurarSalto:true}
function junto(x=0,z=6,altura=5){
  const m=new Travessia(undefined,(_,b)=>b<z-.1?1+altura:1)
  Object.assign(m,VISUAL[2].anda)
  m.mudarArea(null,{x,z},Math.PI)
  return m
}
function subir(m,hz=60){
  m.passo(1/hz,pular,0)
  for(let i=1;i<hz*.2;i++)m.passo(1/hz,frente,0)
  m.passo(1/hz,{...frente,segurarSalto:false},0)
}

describe('impulso na parede',()=>{
  it('afasta os pés da saliência na mesma distância nas quatro idades',()=>{
    const distancias=[1,2,3,4].map(idade=>{
      const m=junto()
      Object.assign(m,VISUAL[idade].anda)
      subir(m)
      const z=m.pos.z
      m.passo(1/60,{saltar:true},0)
      for(let i=0;i<29;i++)m.passo(1/60,{},0)
      return m.pos.z-z
    })
    for(const d of distancias)expect(d).toBeCloseTo(1.6,2)
  })
  it.each([30,60,120,240])('um novo toque afasta, mesmo com avanço mantido a %i Hz',hz=>{
    const m=junto()
    subir(m,hz)
    expect(m.saltos).toBe(1)
    expect(m.agil.dicaAte).toBeGreaterThan(m.tempo)
    const {z,y}=m.pos
    m.passo(1/hz,pular,0)
    for(let i=1;i<hz*.2;i++)m.passo(1/hz,frente,0)
    expect(m.saltos).toBe(2)
    expect(m.pos.z-z).toBeGreaterThan(.55)
    expect(m.pos.y-y).toBeGreaterThan(.5)
    expect(m.pos.x).toBeCloseTo(0)
    expect(m.agil.dicaAte).toBe(0)
  })
  it('um apoio por face até aterrar, inclusive ao voltar mais alto',()=>{
    const m=junto()
    subir(m)
    m.passo(1/60,pular,0)
    const voltar=()=>{m.pos.z=6;m.vz=0;m.passo(1/60,frente,0)}
    voltar()
    m.passo(1/60,pular,0)
    expect(m.saltos).toBe(2)
    m.solo=(_,z)=>z<5.9||z>6.1?6:1
    expect(m.agil.parede(m)).toBeNull() // vão apertado sem saída
    m.solo=(_,z)=>z>6.1?6:1
    expect(m.agil.parede(m)?.dz).toBeCloseTo(-1)
    m.solo=(_,z)=>z<5.9?6:1
    for(let i=0;i<80;i++)m.passo(1/60,{},0)
    expect(m.noChao).toBe(true)
    voltar()
    subir(m)
    m.passo(1/60,pular,0)
    expect(m.saltos).toBe(4)
  })
  it('dá prioridade à beirada e não converte Espaço mantido em salto duplo',()=>{
    const m=junto(0,6,1.8)
    subir(m)
    m.passo(1/60,pular,0)
    for(let i=0;i<60;i++)m.passo(1/60,frente,0)
    expect(m.saltos).toBe(1)
    expect(m.pos.y).toBeCloseTo(2.8)
    const alto=junto()
    alto.passo(1/60,pular,0)
    for(let i=0;i<60;i++)alto.passo(1/60,frente,0)
    expect(alto.saltos).toBe(1)
  })
  it('não há apoio em terreno suave nem em obstáculos sem parede',()=>{
    const m=junto()
    m.solo=(x,z)=>1+Math.max(0,6-z)
    m.obstaculo=(x,z)=>z<5.95
    subir(m)
    m.passo(1/60,pular,0)
    expect(m.saltos).toBe(1)
  })
  it('recusa um recorte de trilha que ainda tem rocha na saída',()=>{
    const m=junto()
    subir(m)
    m.rocha=(_,z)=>z>6.16&&z<6.35
    m.passo(1/60,pular,0)
    expect(m.saltos).toBe(1)
  })
  it('mesmo uma parede alta não dá impulso nas provas, grutas ou pontes',()=>{
    const pontos=[...saltos.flat(),...aros,lancamento,...lanternas.map(([x,z])=>({x,z})),
      ...pontes.map(p=>({x:p.x+p.u*p.d/2,z:p.z+p.v*p.d/2})),{x:26,z:-24}]
    for(const {x,z} of pontos){
      const m=junto(x,z)
      subir(m)
      m.passo(1/60,pular,0)
      expect(m.agil.impulso).toBeNull()
      expect(m.agil.dicaAte).toBe(0)
    }
  })
})
