import {expect,test} from 'vitest'
import {Scene,Raycaster,Vector3} from 'three'
import {Travessia} from '../src/sistemas/travessia.js'
import {VISUAL} from '../src/heroi/heroi.js'
import {galeria as g,arcoBosque,eixo,juntoAoArco,partidas} from '../src/mapa/lugares.js'
import {Mecanismo} from '../src/mapa/templo.js'
import {criarMundo} from '../src/mapa/arquipelago.js'
import {criarGaleria} from '../src/mapa/galeria.js'
import {piso} from '../src/mapa/relevo.js'

const exterior=new Scene()
const mundo=criarMundo(exterior)
function primeiroSolido(raio,cena){
  const malhas=[]
  cena.traverse(obj=>{if(obj.isMesh)malhas.push(obj)})
  return raio.intersectObjects(malhas,false)[0]
}
const andar=(m,z,x=0)=>m.passo(1/60,{x,z,correr:true})
function ate(m,condicao,z,x){
  for(let i=0;i<650 && !condicao();i++)andar(m,z,x)
  expect(condicao(),JSON.stringify(m.pos)).toBe(true)
}

test('só o Bosque tem o arco e nenhuma rocha tapa a passagem',()=>{
  const {x,z}=arcoBosque
  expect(juntoAoArco(-x,z)).toBe(false)
  expect(juntoAoArco(eixo(-1,z),z)).toBe(true)
  exterior.updateMatrixWorld()
  const porta=exterior.getObjectByName('Passagem do Bosque')
  for(const h of [.4,1,1.8]){
    const raio=new Raycaster(new Vector3(eixo(-1,z),piso(x,z)+h,z),new Vector3(1,0,0),0,2)
    const hit=primeiroSolido(raio,exterior)
    expect(hit?.object.parent).toBe(porta)
  }
})

test('o piso só aparece depois de as duas folhas encostarem',()=>{
  const m=new Mecanismo()
  expect(m.acionar(0,0)).toBe(false)
  expect(m.acionar(0,-3)).toBe(true)
  m.passo(2.49)
  expect(m.piso(0,-8)).toBeNull()
  expect(m.acionar(0,-3)).toBe(false)
  m.passo(.1)
  expect(m.piso(0,-8)).toBe(g.piso)
  expect(m.piso(g.meiaPonte+.01,-8)).toBeNull()
  const {cena,atualizar}=criarGaleria()
  atualizar(10,m)
  cena.updateMatrixWorld()
  for(const x of [-.6,.6]){
    const raio=new Raycaster(new Vector3(x,3,-8.12),new Vector3(0,-1,0))
    const hit=primeiroSolido(raio,cena)
    expect(hit.point.y).toBeCloseTo(m.piso(x,-8.12))
  }
})

test.each([1,2,3,4])('idade %i atravessa, cai, resolve a ponte e volta à lagoa',idade=>{
  const m=new Travessia(mundo.obstaculo,mundo.solo),sala=new Mecanismo()
  Object.assign(m,VISUAL[idade].anda)
  const {x,z,camera}=partidas.get('cachoeira')
  m.mudarArea(null,{x,z},Math.PI)
  for(let i=0;i<400 && !juntoAoArco(m.pos.x,m.pos.z);i++){
    m.passo(1/60,{z:1,correr:true},Math.atan2(camera[0],camera[2]))
  }
  expect(juntoAoArco(m.pos.x,m.pos.z)).toBe(true)
  m.mudarArea(sala,g.entrada,Math.PI)
  ate(m,()=>m.quedas===1,1)
  expect(m.pos.z).toBeGreaterThan(g.margem)
  expect(m.pos.y).toBe(g.piso)
  expect(sala.acionar(m.pos.x,m.pos.z)).toBe(true)
  sala.passo(3)
  ate(m,()=>m.pos.z< -13,1)
  expect(m.quedas).toBe(1)
  ate(m,()=>m.pos.z> -9,-1)
  ate(m,()=>m.quedas===2,0,1)
  expect(m.pos.z).toBeLessThan(g.outra)
  expect(sala.aberta).toBe(true)
  ate(m,()=>m.pos.z>1.3,-1)
  m.mudarArea(null,{x:eixo(-1,-24),z:-24},Math.PI)
  const segredo=mundo.segredos.find(l=>l.x< -20)
  for(let i=0;i<600 && m.pos.z> -33;i++){
    const dx=eixo(-1,m.pos.z-.5)-m.pos.x
    andar(m,1,dx*2)
  }
  expect(Math.hypot(m.pos.x-segredo.x,m.pos.z-segredo.z)).toBeLessThan(.95)
  expect(m.quedas).toBe(2)
})
