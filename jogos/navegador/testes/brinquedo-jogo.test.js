import { describe, expect, it } from 'vitest'
import { JogoBrinquedo, RITMOS } from '../src/brinquedo/jogo.js'
import { APOIOS, PLACA, PORTAO } from '../src/brinquedo/plano.js'
import { tabuleiro } from '../src/brinquedo/provisorio.js'
import * as T from 'three'
import * as P from '../src/brinquedo/plano.js'

const {casas}=tabuleiro(T,new T.Scene(),P)
function jogar(n=3, moveis=casas) {
  const j=new JogoBrinquedo({casas:moveis}), p=j.mov.pos
  j.ritmo=RITMOS[n]
  const eventos=[]
  let menor=Infinity
  function passo(e) {
    j.passo(1/30,e)
    eventos.push(...j.eventos)
    if (!j.livre(p.x,p.z)) throw Error('Menino fora do chão')
    for (const [i,b] of j.pedras.entries()) {
      if (['fixa','cai'].includes(b.modo)) continue
      if (!j.livre(b.x,b.z)) throw Error('Pedra fora do chão')
      for (const o of j.pedras.slice(0,i)) {
        if (o.modo!=='fixa' && o.modo!=='cai') menor=Math.min(menor,Math.hypot(o.x-b.x,o.z-b.z))
      }
    }
  }
  function tempo(t,e={}) { for(let k=0;k<Math.round(t*30);k++) passo(e) }
  function ir(x,z,espera=0) {
    for(let k=0;!j.terminada && Math.hypot(x-p.x,z-p.z)>.12;k++) {
      if(k>880)throw Error('Parou em '+JSON.stringify(p)+' indo para '+[x,z])
      passo({x:Math.sign(x-p.x)*+(Math.abs(x-p.x)>.08),z:Math.sign(p.z-z)*+(Math.abs(z-p.z)>.08)})
    }
    tempo(espera)
  }
  return {j,p,ir,passo,tempo,eventos,menor:()=>menor}
}

describe('Da saída da vila à floresta com WASD e J',()=>{
  it.each([1,2,3,4,5])('ritmo %i, sem reposição nem mudança de posição', n=>{
    const {j,ir,passo,menor,eventos}=jogar(n)
    ir(0,-16);ir(PLACA.x,PLACA.z,8)
    expect(j.apoio).toBe(1)
    ir(0,-25);ir(0,-37);ir(3,-44);ir(3,-49.5,6)
    expect(j.passadico).toBe(0)
    ir(3,-47.6,.12);passo({golpe:0});ir(3,-47.6,1)
    expect(j.passadico).toBe(3)
    expect(eventos).not.toContain('tentou')
    ir(3,-57);ir(-2,-66);ir(-2,-73,13)
    expect(j.peso).toBeGreaterThanOrEqual(j.ritmo.peso)
    expect(j.pronto).toBe(true)
    passo({golpe:0});ir(-2,-80);ir(0,-100)
    expect(j.terminada).toBe(true)
    expect(eventos.filter(e=>['placa','rio','ponte','fim'].includes(e))).toEqual(['placa','rio','ponte','fim'])
    expect(eventos.filter(e=>e==='acordou')).toHaveLength(3)
    expect(menor()).toBeGreaterThan(.62)
  })
})
it('o salto não fura o portão e as pedras contornam uma casa entre o bando e a placa',()=>{
  const {j,ir,p,tempo,passo}=jogar(3,[{x:-3,z:-20,r:1.55}])
  ir(0,-25)
  passo({saltar:true,z:1,correr:true});tempo(2,{z:1,correr:true})
  expect(p.z).toBeGreaterThan(PORTAO.z)
  expect(j.placa).toBe(0)
  ir(-6,-25);ir(-6,-22,14)
  expect(j.placa).toBe(1)
  expect(j.portao).toBe(1)
})
it('as margens não deixam cair, J longe não constrói ponte e R só repõe o trecho',()=>{
  const {j,tempo,passo,p,ir}=jogar()
  ir(0,-16);ir(-6,-22,8)
  passo({repor:true})
  expect(p).toMatchObject(APOIOS[1])
  expect(j.portao).toBe(1)
  ir(3,-44.5,4);passo({golpe:0});tempo(1)
  expect(j.passadico).toBe(0)
  tempo(5,{z:1,correr:true})
  expect(p.z).toBeGreaterThan(-50)
  passo({repor:true})
  expect(p).toMatchObject(APOIOS[1])
  expect(j.pedras.every(b=>b.modo==='dorme')).toBe(true)
  expect(j.acordou).toBe(false)
})
it('um giro cedo não abre a saída, o bando volta e o rangido confirma a hora',()=>{
  const {j,ir,passo,tempo,eventos,p}=jogar()
  j.repor(2)
  ir(-2,-66);ir(-2,-71)
  passo({golpe:0})
  expect(j.apoio).toBe(2)
  tempo(3,{z:1,correr:true})
  expect(p.z).toBeGreaterThan(-76)
  ir(-2,-73,14)
  expect(eventos).toContain('range')
  passo({golpe:0})
  expect(j.apoio).toBe(3)
  passo({repor:true})
  expect(p).toMatchObject(APOIOS[3])
  expect(j.passadico).toBe(3)
})
it('chamar as pedras de volta e variar as direções não deixa ninguém nos móveis',()=>{
  const {j,ir,tempo,menor}=jogar()
  ir(0,-17)
  for(let k=0;k<48;k++){
    tempo(1.35,{x:Math.sin(k*2),z:Math.cos(k*3),correr:true,saltar:k%2===0,golpe:k%4===0})
  }
  expect(menor()).toBeGreaterThan(.59)
  expect(j.mov.pos.x).toBeLessThan(13)
})
