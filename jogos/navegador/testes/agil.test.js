import { A_PE } from '../src/heroi/controlo.js'
import {describe,it,expect} from 'vitest'
import {Travessia} from '../src/sistemas/travessia.js'
import {VISUAL} from '../src/heroi/heroi.js'

const dt=1/60
// Chão liso e largo, longe de obstáculos; h permite ladeiras e desníveis.
function plano(h=()=>1,idade=2){
  const m=new Travessia(()=>false,(x,z)=>h(x,z))
  Object.assign(m,VISUAL[idade].anda)
  m.seguro={x:0,z:20};m.voltar()
  return m
}
// Direção para +Z do mundo com a câmara a zero.
const frente={x:0,z:-1,correr:true}
function correr(m,s,extra={}){for(let i=0;i<s*60;i++)m.passo(dt,{...frente,...extra},0)}

describe('arrancada',()=>{
  it.each([1,2,3,4])('a pé, o Shift não duplica o impulso na idade %i', idade=>{
    const m=plano(undefined,idade), escala=idade===1?.6:1
    correr(m,.6,{aPe:true,correr:false})
    expect(m.velocidade).toBeCloseTo(A_PE.andar*escala)
    correr(m,.6,{aPe:true,arranque:true})
    expect(m.velocidade).toBeCloseTo(A_PE.correr*escala)
    correr(m,.15,{aPe:true,x:0,z:0})
    expect(m.velocidade).toBe(0)
  })
  it('é bem mais rápida que a corrida, em todas as idades',()=>{
    for(const idade of [1,2,3,4]){
      const m=plano(undefined,idade)
      correr(m,1);expect(m.velocidade).toBeCloseTo(m.correr,2)
      correr(m,.8,{arranque:true});expect(m.velocidade).toBeCloseTo(m.correr*1.5,2)
    }
  })
  it('gasta o fôlego, cansa e recupera sozinha',()=>{
    const m=plano()
    correr(m,5,{arranque:true})
    expect(m.agil.cansado).toBe(true)
    expect(m.velocidade).toBeLessThan(m.correr*1.02)
    correr(m,3.4)
    expect(m.agil.folego).toBe(1)
    expect(m.agil.cansado).toBe(false)
  })
  it('não muda quem corre sem ela',()=>{
    const m=plano();correr(m,2)
    expect(m.agil.folego).toBe(1)
    expect(m.velocidade).toBeCloseTo(m.correr,3)
  })
})
describe('deslize',()=>{
  it('acelera, trava aos poucos e acaba sozinho',()=>{
    const m=plano();correr(m,1)
    correr(m,.1,{deslizar:true})
    expect(m.agil.modo).toBe('deslizar')
    expect(m.velocidade).toBeGreaterThan(m.correr*1.4)
    correr(m,3,{deslizar:true})
    expect(m.agil.modo).toBe(null)
    expect(m.velocidade).toBeCloseTo(m.correr,1)
  })
  it('um toque segurado não repete',()=>{
    const m=plano();correr(m,1)
    let vezes=0,antes=null
    for(let i=0;i<300;i++){
      m.passo(dt,{...frente,deslizar:true},0)
      if(m.agil.modo&&!antes)vezes++
      antes=m.agil.modo
    }
    expect(vezes).toBe(1)
  })
  it('vai mais longe a descer do que a subir',()=>{
    const longe=k=>{
      const m=plano((x,z)=>20-k*z);correr(m,1)
      const z=m.pos.z
      m.passo(dt,{...frente,deslizar:true},0)
      let n=0
      while(m.agil.modo&&n++<240)m.passo(dt,{...frente,deslizar:true},0)
      return m.pos.z-z
    }
    expect(longe(.3)).toBeGreaterThan(longe(0)*1.4)
    expect(longe(-.3)).toBeLessThan(longe(0))
  })
  it('parado não desliza e o salto a meio guarda a velocidade',()=>{
    const p=plano();p.passo(dt,{deslizar:true},0);expect(p.agil.modo).toBe(null)
    const m=plano();correr(m,1);correr(m,.15,{deslizar:true})
    m.passo(dt,{...frente,saltar:true,segurarSalto:true},0)
    expect(m.noChao).toBe(false)
    correr(m,.3,{segurarSalto:true})
    expect(m.velocidade).toBeGreaterThan(m.correr*1.35)
  })
})
describe('rolamento',()=>{
  const queda=(extra)=>{
    const m=plano((x,z)=>z<24?4:1)
    let rolou=false
    for(let i=0;i<150;i++){m.passo(dt,{...frente,...extra},0);rolou||=m.agil.modo==='rolar'}
    return {m,rolou}
  }
  it('só rola numa queda alta com a arrancada, e sai a correr',()=>{
    const {m,rolou}=queda({arranque:true})
    expect(rolou).toBe(true)
    expect(m.agil.modo).toBe(null)
    expect(m.velocidade).toBeGreaterThanOrEqual(m.correr*.99)
    expect(queda({}).rolou).toBe(false)
  })
  it('um salto no plano não rola',()=>{
    const m=plano();correr(m,1,{arranque:true})
    m.passo(dt,{...frente,arranque:true,saltar:true},0)
    for(let i=0;i<60;i++){m.passo(dt,{...frente,arranque:true},0);expect(m.agil.modo).toBe(null)}
  })
})
it('o resultado não depende dos quadros por segundo',()=>{
  const fim=fps=>{
    const m=plano()
    for(let i=0;i<fps*2;i++)m.passo(1/fps,{...frente,arranque:true,deslizar:i>=fps},0)
    return m.pos.z
  }
  expect(Math.abs(fim(30)-fim(144))).toBeLessThan(.2)
})
