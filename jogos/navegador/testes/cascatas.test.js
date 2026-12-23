import {test,expect} from 'vitest'
import * as T from 'three'
import {curso,criarQueda} from '../src/mapa/cascatas.js'
import {macico,abobada,cordilheira} from '../src/mapa/geologia.js'
import {eixo,terreno} from '../src/mapa/relevo.js'

function malhaValida(g){
  const n=g.attributes.position.count
  expect(g.attributes.position.array.every(Number.isFinite)).toBe(true)
  expect(g.index.array.every(i=>i<n)).toBe(true)
  expect(g.index.count%3).toBe(0)
}

test('os filetes aceleram, avançam e atingem a base da cachoeira',()=>{
  for(const h of [7.39,7.85,8.23])for(const u of [-.49,0,.49])for(const camada of [0,.5,1]){
    const ponto=t=>curso(u,t,h,3.38,1.77,camada)
    expect(ponto(.5)[1]).toBeCloseTo(ponto(0)[1]*.75)
    expect(ponto(1)[1]).toBeCloseTo(0)
    expect(ponto(1)[2]).toBeGreaterThan(ponto(.5)[2])
    expect(ponto(.5)[2]).toBeGreaterThan(ponto(0)[2])
  }
})

test('índices válidos para cada filete, névoa e espuma acompanham o acesso à gruta',()=>{
  const cena=new T.Scene(),y=terreno(26,-21)
  const atualizar=criarQueda(cena,26,-19.94,y,7.85,4.35,{value:0},()=>.5)
  const [queda,espuma,spray]=cena.children[0].children
  malhaValida(queda.geometry)
  malhaValida(espuma.geometry)
  const abertura=queda.material.uniforms.abertura
  expect(spray.material.uniforms.abertura).toBe(abertura)
  atualizar(26,y,-16)
  expect(abertura.value).toBe(0)
  atualizar(26,y,-20)
  expect(abertura.value).toBe(1)
  atualizar(26,y+8,-20)
  expect(abertura.value).toBe(0)
  atualizar(30,y,-20)
  expect(abertura.value).toBe(0)
})

test('paredões, pedras e cascalho têm índices e normais finitos',()=>{
  for(const tipo of ['pico','laje','pedra','cascalho']){
    const g=macico(.48,tipo)
    malhaValida(g)
    expect(g.attributes.normal.array.every(Number.isFinite)).toBe(true)
  }
})

test('o interior das duas grutas fica livre na altura do personagem',()=>{
  for(const s of [-1,1]){
    const g=abobada(s)
    malhaValida(g)
    const tunel=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}))
    const raio=new T.Raycaster()
    for(let z=-21;z>=-31;z-=.25){
      const x=eixo(s,z)
      raio.set(new T.Vector3(x,terreno(x,z),z),new T.Vector3(0,1,0))
      const [teto]=raio.intersectObject(tunel)
      expect(teto.distance).toBeGreaterThan(2)
    }
  }
})

test('a cordilheira distante permanece além do limite de voo',()=>{
  const g=cordilheira()
  malhaValida(g)
  expect(g.boundingBox.max.z).toBeLessThan(-27-52/.94)
  expect(g.boundingBox.max.y).toBeGreaterThan(30)
})

