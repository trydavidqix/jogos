import {test, expect} from 'vitest'
import {VentoLocal} from '../src/mapa/campina.js'
import {Flâmula} from '../src/mapa/brisa.js'
import {Tabuleiros,pontes,piso} from '../src/mapa/relevo.js'
import {Travessia} from '../src/sistemas/travessia.js'
import {Voo} from '../src/sistemas/asa.js'

test('a relva cede ao toque e recupera a posição de repouso sem deixar marcas na textura',()=>{
  const vento=new VentoLocal()
  vento.soprar(0,0,1,-1,.6,6)
  vento.animar(1/30)
  expect(vento.dados[0]).toBeGreaterThan(128)
  expect(vento.dados[1]).toBeLessThan(128)
  for(let i=0;i<150;i++)vento.animar(1/60)
  expect(vento.ativas.size).toBe(0)
  expect(vento.dados.every(x=>x===128)).toBe(true)
})

test('o tecido se move com a mesma trajetória em 30 e 60 Hz, mantendo a costura fixa',()=>{
  const a=new Flâmula(),b=new Flâmula()
  const inicial=a.geo.attributes.position.array.slice()
  for(let i=0;i<30;i++)a.animar(1/30,1,3)
  for(let i=0;i<60;i++)b.animar(1/60,1,3)
  const p=a.geo.attributes.position.array
  expect(p.every(Number.isFinite)).toBe(true)
  expect(p).toEqual(b.geo.attributes.position.array)
  expect(p).not.toEqual(inicial)
  for(const i of a.pinos)expect(p.slice(3*i,3*i+3)).toEqual(inicial.slice(3*i,3*i+3))
})

test('a carga cede no centro dos vãos, preserva os apoios e se dissipa ao sair',()=>{
  const tab=new Tabuleiros()
  for(const p of pontes){
    const t=(p.inicio+p.fim)/2,x=p.x+p.u*t,z=p.z+p.v*t
    const base=piso(x,z)
    for(let i=0;i<480;i++)tab.passo(x,z,1/240,true,i===0?4:0,0,i/240)
    expect(piso(x,z,tab)).toBeCloseTo(base-.075,3)
    expect(tab.altura(p,p.inicio)).toBeCloseTo(0)
    expect(tab.altura(p,p.fim)).toBeCloseTo(0)
    for(let i=0;i<900;i++)tab.passo(x,z,1/240,false,0,0,i/240+2)
    expect(piso(x,z,tab)).toBe(base)
  }
})

test('a colisão de frente anula a velocidade contra um obstáculo',()=>{
  const m=new Travessia(x=>x>.9)
  for(let i=0;i<90;i++)m.passo(1/60,{x:1,z:0,correr:true},0)
  expect(m.pos.x).toBeGreaterThan(.85)
  expect(m.pos.x).toBeLessThanOrEqual(.9)
  expect(m.velocidade).toBeCloseTo(0)
})

test('a trajetória da asa é independente da frequência de renderização',()=>{
  const percurso=hz=>{
    const v=new Voo(),m=new Travessia()
    m.pos.y=12;m.noChao=false;m.vy=-3
    expect(v.ligar(m)).toBe(true)
    for(let i=0;i<hz*2;i++)v.passo(m,{x:.43,z:.2,segurarSalto:i<hz},1/hz)
    return {...m.pos,banco:v.banco,rumo:v.rumo}
  }
  expect(percurso(30)).toEqual(percurso(60))
  expect(percurso(120)).toEqual(percurso(60))
})

test('um salto curto mantém a pose contínua durante o corte do impulso',()=>{
  const m=new Travessia()
  for(let i=0;i<13;i++){
    const anterior=m.fracaoSalto
    m.passo(1/60,{x:0,z:0,saltar:i===0,segurarSalto:i<2},0)
    if(i>0)expect(Math.abs(m.fracaoSalto-anterior)).toBeLessThan(.12)
  }
  expect(m.fracaoSalto).toBeGreaterThan(.35)
  expect(m.noChao).toBe(false)
})
