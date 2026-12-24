import {test,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {Kart,medidas} from '../src/veiculos/kart.js'
import {NOS} from '../src/veiculos/kartModelo.js'

const rodar=(b,seg,entrada,dt=1/120)=>{for(let t=0;t<seg;t+=dt)b.passo(dt,entrada)}

test('acelerar a fundo chega perto de 14 m/s e o turbo gasta energia e passa de 19 m/s',()=>{
  const b=new Kart()
  rodar(b,3,{acelerar:1})
  expect(b.velocidade).toBeCloseTo(14,1)
  rodar(b,1,{acelerar:1,turbo:true})
  expect(b.velocidade).toBeGreaterThan(19)
  expect(b.energia).toBeLessThan(.6)
  rodar(b,3,{acelerar:1})
  expect(b.energia).toBeGreaterThan(.9)
})

test('virar para a direita diminui o ângulo e para a esquerda aumenta; parado não gira',()=>{
  const d=new Kart(),e=new Kart(),p=new Kart()
  rodar(d,2,{acelerar:.7,direcao:1})
  rodar(e,2,{acelerar:.7,direcao:-1})
  rodar(p,2,{direcao:1})
  expect(d.angulo).toBeLessThan(-.3)
  expect(e.angulo).toBeGreaterThan(.3)
  expect(p.angulo).toBe(0)
})

test('travar com a ré encosta o carro e a ré tem limite menor que a frente',()=>{
  const b=new Kart()
  rodar(b,2,{acelerar:1})
  rodar(b,.6,{acelerar:-1})
  expect(b.velocidade).toBeLessThan(3)
  rodar(b,4,{acelerar:-1})
  expect(b.velocidade).toBeCloseTo(-5,1)
})

test('o freio de mão deixa o carro derrapar de lado numa curva',()=>{
  const a=new Kart(),b=new Kart()
  rodar(a,2,{acelerar:1});rodar(b,2,{acelerar:1})
  rodar(a,.5,{acelerar:1,direcao:1});rodar(b,.5,{acelerar:1,direcao:1,travar:true})
  expect(Math.abs(b.lateral)).toBeGreaterThan(Math.abs(a.lateral))
})

test('a subida constante é seguida sem decolar e o nariz acompanha a inclinação',()=>{
  const b=new Kart({altura:(x,z)=>.3*z})
  let voou=false
  for(let i=0;i<360;i++){b.passo(1/120,{acelerar:1});if(!b.noChao)voou=true}
  expect(voou).toBe(false)
  expect(b.inclina).toBeCloseTo(Math.atan(.3),2)
})

test('uma rampa lança o carro ao ar e a aterragem regista impacto',()=>{
  const b=new Kart({altura:(x,z)=>z<10?0:z<20?(z-10)*.2:0})
  let ar=0,impacto=0,alto=0
  for(let i=0;i<120*6;i++){
    b.passo(1/120,{acelerar:1})
    if(!b.noChao)ar++
    impacto=Math.max(impacto,b.impacto)
    alto=Math.max(alto,b.y)
  }
  expect(ar).toBeGreaterThan(20)
  expect(alto).toBeGreaterThan(2)
  expect(impacto).toBeGreaterThan(1)
  expect(b.noChao).toBe(true)
})

test('o limite circular segura o carro e entradas inválidas não estragam o estado',()=>{
  const b=new Kart({raio:20})
  rodar(b,6,{acelerar:1})
  expect(Math.hypot(b.x,b.z)).toBeLessThanOrEqual(20+1e-6)
  b.passo(NaN,{acelerar:NaN,direcao:Infinity,turbo:1})
  b.passo(1/60,{acelerar:'x',direcao:undefined})
  for(const k of ['x','y','z','angulo','vx','vz','vy','inclina','rola','energia','distancia'])expect(Number.isFinite(b[k])).toBe(true)
})

test('repor devolve o carro parado ao início',()=>{
  const b=new Kart()
  rodar(b,2,{acelerar:1,direcao:1})
  b.repor(3,4,1)
  expect([b.x,b.z,b.angulo,b.rapidez,b.energia,b.distancia]).toEqual([3,4,1,0,1,0])
  expect(medidas.base).toBe(1.5)
})

// O GLB vem do Blender (ferramentas/veiculos/kart.py): confere os nós de que o jogo depende e o peso.
test('kart1.glb tem todos os nós usados pelo jogo e fica dentro do orçamento',()=>{
  const buf=readFileSync(new URL('../public/veiculos/kart1.glb',import.meta.url))
  expect(buf.toString('ascii',0,4)).toBe('glTF')
  const json=JSON.parse(buf.toString('utf8',20,20+buf.readUInt32LE(12)))
  const nomes=json.nodes.map(n=>n.name)
  for(const n of NOS)expect(nomes).toContain(n)
  expect(buf.length).toBeLessThan(2*1024*1024)
  let tris=0
  for(const m of json.meshes)for(const p of m.primitives)tris+=json.accessors[p.indices].count/3
  expect(tris).toBeGreaterThan(2000)
  expect(tris).toBeLessThan(15000)
})
