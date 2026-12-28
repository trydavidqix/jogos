import {test,expect} from 'vitest'
import {PerspectiveCamera,Vector3} from 'three'
import {Confronto,Jornada} from '../src/campanha/confronto.js'
import {Travessia} from '../src/sistemas/travessia.js'
import {cameraForte} from '../src/campanha/terras.js'
import {VISUAL} from '../src/heroi/heroi.js'

function partida(idade=2){
  const c=new Confronto(new Jornada({getItem(){},setItem(){}}))
  const m=new Travessia()
  Object.assign(m,VISUAL[idade].anda)
  m.mudarArea(c,c.partida,Math.PI)
  return {c,m}
}

test.each([1,2,3,4])('Forte • freio, giro e correção aérea na idade %i',idade=>{
  const {m}=partida(idade)
  const direita={x:1,correr:true}
  for(let i=0;i<12;i++)m.passo(1/60,direita)
  expect(m.vx).toBeCloseTo(m.correr)
  for(let i=0;i<6;i++)m.passo(1/60,{x:-1,correr:true})
  expect(m.vx).toBeLessThan(0)
  for(let i=0;i<8;i++)m.passo(1/60,{})
  expect(m.velocidade).toBe(0)
  for(let i=0;i<14;i++)m.passo(1/60,{...direita,saltar:i===0})
  expect(m.vx).toBeCloseTo(Math.min(m.correr,3.90))
  for(let i=0;i<18;i++)m.passo(1/60,{})
  expect(m.noChao).toBe(false)
  expect(m.velocidade).toBe(0)
})

test.each([30,60,120,144])('Forte • um segundo salto por voo a %i FPS',fps=>{
  const {m}=partida()
  const inicio=m.pos.y
  let pico=inicio
  for(let i=0;i<fps*1.6;i++){
    const saltar=i===0||i===Math.round(.34*fps)||i===Math.round(.54*fps)
    m.passo(1/fps,{saltar,segurarSalto:true})
    pico=Math.max(pico,m.pos.y)
  }
  expect(pico-inicio).toBeGreaterThan(3)
  expect(pico-inicio).toBeLessThan(3.3)
  expect(m.saltos).toBe(2)
  expect(m.noChao).toBe(true)
})

test('Forte • a arrancada curta respeita a recarga, o contato e a parede',()=>{
  const {c,m}=partida()
  m.passo(.001,{arrancada:true})
  m.passo(.016,{x:1})
  expect(m.vx).toBeGreaterThan(8)
  for(let i=0;i<20;i++)m.passo(1/60,{})
  const fim=m.pos.x
  expect(fim).toBeGreaterThan(1.2)
  expect(fim).toBeLessThan(1.65)
  m.passo(.04,{arrancada:true})
  expect(m.pos.x).toBeCloseTo(fim)
  m.mudarArea(c,{x:14,z:4},Math.PI)
  for(let i=0;i<20;i++)m.passo(1/60,{x:1,arrancada:i===0})
  expect(m.pos.x).toBeLessThanOrEqual(14.2)
  const o=c.guardas[0]
  m.mudarArea(c,{x:o.x-1.45,z:o.z},0)
  for(let i=0;i<15&&!m.emRecuo;i++)m.passo(1/60,{x:1,arrancada:i===0})
  expect(c.vida).toBe(5)
  expect(o.vida).toBe(o.max)
  expect(c.forte.impulso).toBe(0)
  expect(m.vx).toBeLessThan(0)
})

test('Forte • câmera acompanha a entrada na arena e a vitória sem corte',()=>{
  const {c,m}=partida()
  const lente=new PerspectiveCamera(52,16/9,.05,160)
  const seguir=cameraForte(),anterior=new Vector3()
  c.estado=2
  for(let i=0;i<280;i++){
    const z=-32-Math.min(i/15,10)
    const piso=c.piso(1,z)
    Object.assign(m.pos,{x:1,z,y:piso})
    if(i===168)c.estado=3
    c.tempo+=1/60
    seguir(m,c,piso,lente)
    if(i)expect(anterior.distanceTo(lente.position)).toBeLessThan(.65)
    anterior.copy(lente.position)
    expect(Math.abs(new Vector3(1,piso,z).project(lente).y)).toBeLessThan(.95)
  }
})
