import { expect, test } from 'vitest'
import * as T from 'three'
import { criarMar } from '../src/fase5/mar.js'
import { BAIA, GOLPES, ROCHEDOS, fuga } from '../src/fase5/plano.js'
import { JogoFase5 } from '../src/fase5/jogo.js'

test('mar, poças e gotas em três lotes, inclusive com a câmera de prova sem jogo',()=>{
  const m=criarMar(T)
  m.atualizar(1,.03)
  const {children}=m.grupo
  const [mar,pocas]=children
  const tris=children.reduce((n,o)=>n+(o.isMesh?o.geometry.index.count/3:0),0)
  expect(tris).toBeLessThanOrEqual(100000)
  expect(children.length).toBeLessThanOrEqual(6)
  expect(children.every(o=>o.material.fog && o.material.fragmentShader.includes('#include <fog_fragment>'))).toBe(true)
  mar.geometry.computeBoundingBox()
  expect(mar.geometry.boundingBox.min.z).toBeLessThan(-900)
  expect(mar.geometry.boundingBox.max.x).toBeGreaterThan(900)
  expect(pocas.geometry.index.count).toBeGreaterThan(120)
  const {bancos,limites,tempo4}=mar.material.uniforms
  const {data,width,height}=bancos.value.image
  const l=limites.value
  const campo=({x,z})=>data[Math.floor((x-l.x)/l.z*width)+width*Math.floor((z-l.y)/l.w*height)]
  for(const p of [fuga(8,2.9),fuga(71.7,2.46),fuga(146,4),...ROCHEDOS]) expect(campo(p)).toBeGreaterThan(80)
  expect(campo(BAIA)).toBe(0)
  expect(tempo4.value).toBe(1)
})

test('aviso e recolhimento levantam um repuxo cada, o rastro segue o polvo e reiniciar limpa',()=>{
  const m=criarMar(T),j=new JogoFase5()
  j.ouvir(e=>m.evento(e,j))
  const [mar,,spray]=m.grupo.children
  const u=mar.material.uniforms
  const passo=(t,dt=.01)=>m.atualizar(t,dt,j,new T.PerspectiveCamera())
  const gotas=()=>spray.geometry.drawRange.count
  const a={...GOLPES[0],id:0,fase:'aviso'}
  j.tentaculos.push(a)
  passo(1)
  const n=gotas()
  expect(n).toBeGreaterThan(0)
  passo(1.01)
  expect(gotas()).toBe(n)
  a.fase='recolhe'
  passo(1.02)
  expect(gotas()).toBeGreaterThan(n)
  j.emitir('golpe',{indice:0})
  passo(1.03)
  expect(gotas()).toBeGreaterThan(2*n)
  expect(spray.geometry.attributes.position.array.every(Number.isFinite)).toBe(true)
  passo(4,3)
  expect(gotas()).toBe(0)
  j.marcar('molinete')
  j.passo(.03,{saltar:true})
  j.passo(.03,{})
  passo(5)
  expect(u.polvo.value.x).toBe(j.polvo.x)
  expect(u.polvo.value.w).toBe(1)
  expect(gotas()).toBeGreaterThan(0)
  j.polvo.y=-9
  j.polvo.calmo=1
  passo(8)
  expect(u.silhueta.value).toBe(0)
  j.reiniciar()
  passo(0)
  expect(u.polvo.value.z).toBe(0)
  expect(gotas()).toBe(0)
})
