import {test,expect} from 'vitest'
import * as T from 'three'
import {Calendario} from '../src/mapa/ambiente.js'
import {Travessia} from '../src/sistemas/travessia.js'
import {Rumo,criarSeguimento} from '../src/sistemas/camera.js'
import {criarColisao} from '../src/mapa/colisao.js'
import {piso,terreno} from '../src/mapa/relevo.js'
import {partidas} from '../src/mapa/lugares.js'
import {Voo} from '../src/sistemas/asa.js'
import {Resolucao} from '../src/sistemas/ritmo.js'

test('a resolução tolera uma queda isolada e recupera a nitidez após o pico de carga',()=>{
  const escala=new Resolucao(1)
  expect(escala.medir(35)).toBe(1)
  escala.medir(60)
  expect(escala.medir(52)).toBe(1)
  expect(escala.medir(52)).toBeCloseTo(.92)
  for(let i=0;i<20;i++)escala.medir(32)
  expect(escala.atual).toBe(.65)
  for(let i=0;i<30;i++)escala.medir(90)
  expect(escala.atual).toBe(1)
})

test('o ciclo inclui as quatro estações, sol, chuva e neve',()=>{
  const ano=new Calendario(0)
  expect(ano.descricao).toBe('Primavera · Sol')
  ano.segundos+=80
  expect(ano.descricao).toContain('Chuva')
  ano.avancar();expect(ano.descricao).toBe('Verão · Sol')
  ano.avancar();expect(ano.descricao).toBe('Outono · Sol')
  ano.alternar();ano.avancar();expect(ano.descricao).toBe('Inverno · Neve')
  ano.alternar();expect(ano.descricao).toBe('Inverno · Sol')
  ano.avancar();expect(ano.indice).toBe(0)
})
test('no nado um comando lateral mantido não gira em círculo com a câmera',()=>{
  const rumo=new Rumo()
  for(let i=0;i<60;i++)expect(rumo.ler({x:1,z:0},i*.1,false)).toBe(0)
  rumo.ler({},1,false)
  expect(rumo.ler({x:0,z:1},2,false)).toBe(2)
})
test('a câmera a pé preserva a vista ao andar de lado e para trás',()=>{
  const m=new Travessia(),camera=new T.PerspectiveCamera(51,1,.06,220)
  camera.position.set(0,2.4,4)
  const orbita={target:new T.Vector3(0,.87,0),addEventListener(){},update(){camera.lookAt(this.target)}}
  const mundo={copa:()=>0,obstaculo:()=>false}
  const seguimento=criarSeguimento(camera,orbita,mundo,m)
  const rumo=new Rumo()
  for(const entrada of [{x:1,z:0},{x:0,z:-1}]){
    for(let i=0;i<96;i++){
      const e=i<65?entrada:{}
      const az=Math.atan2(camera.position.x-orbita.target.x,camera.position.z-orbita.target.z)
      m.passo(1/60,e,rumo.ler(e,az))
      seguimento.atualizar(1/60,{ativo:false},{},1)
    }
    const ang=Math.atan2(camera.position.x-m.pos.x,camera.position.z-m.pos.z)
    expect(ang).toBeCloseTo(0,4)
    expect(Math.cos(m.angulo-ang)).toBeCloseTo(entrada.x?0:1,4)
    expect(orbita.enableRotate).toBe(false)
  }
})
test('saltos curtos e longos pousam na mesma superfície da pedra',()=>{
  const c=criarColisao()
  c.adicionar(new T.BoxGeometry(1.7,2,1.7),new T.Matrix4().makeTranslation(23,2,20))
  const saltar=segurar=>{
    const m=new Travessia(()=>false,c.solo)
    m.mudarArea(null,{x:23,z:20},0)
    let topo=0
    for(let i=0;i<120;i++){
      m.passo(1/60,{saltar:i===0,segurarSalto:segurar})
      topo=Math.max(topo,m.pos.y)
    }
    expect(m.noChao).toBe(true)
    expect(m.pos.y).toBeCloseTo(3)
    return topo
  }
  expect(saltar(true)).toBeGreaterThan(saltar(false)+.3)
})
test('a face de baixo bloqueia a subida mas deixa nadar sob a pedra',()=>{
  const c=criarColisao()
  c.adicionar(new T.BoxGeometry(2,2,2),new T.Matrix4().makeTranslation(51,-.5,20))
  expect(c.rocha(51,20,-2.8,-1.7)).toBe(false)
  expect(c.rocha(51,20,-1.6,-1.4)).toBe(true)
  expect(c.rocha(51,20,.6,.8)).toBe(false)
  const m=new Travessia(()=>false,c.solo,c.rocha)
  m.mergulharEm({x:49,z:20,profundidade:3.4},{x:0,z:0})
  for(let i=0;i<54;i++)m.passo(1/60,{x:1})
  expect(m.pos.x).toBeGreaterThan(50)
  expect(m.pos.x).toBeLessThan(52)
  for(let i=0;i<100;i++)m.passo(1/60,{segurarSalto:true})
  expect(m.pos.y).toBeLessThan(-2.38)
  expect(m.pos.y).toBeGreaterThan(-2.45)
  expect(m.tocaRocha(m.pos.x,m.pos.y,m.pos.z)).toBe(false)
  for(let i=0;i<150;i++)m.passo(1/60,{x:1,segurarSalto:true})
  expect(m.imersao).toBe(0)
})
test('a pedra usa a altura da superfície desenhada e deixa a trilha do porto livre',()=>{
  const c=criarColisao()
  const geo=new T.BoxGeometry(1.5,2,1.5)
  c.adicionar(geo,new T.Matrix4().makeTranslation(23,2,20))
  c.adicionar(geo,new T.Matrix4().makeTranslation(0,2,0))
  expect(c.solo(23,20)).toBeCloseTo(3)
  expect(c.solo(0,0)).toBe(piso(0,0))
})
test.each([30,60,120])('nado, profundidade e saída no recife a %i FPS',fps=>{
  const m=new Travessia()
  m.mudarArea(null,partidas.get('recife'),Math.PI)
  function manter(e,s){for(let i=0;i<s*fps;i++)m.passo(1/fps,e,0)}
  manter({z:1,correr:true},2.75)
  expect(m.nadando).toBe(true)
  expect(new Voo().ligar(m)).toBe(false)
  manter({mergulhar:true},3.5)
  expect(m.submerso).toBe(true)
  expect(m.pos.y).toBeLessThan(-2)
  expect(m.pos.y).toBeGreaterThan(terreno(m.pos.x,m.pos.z))
  manter({segurarSalto:true},3)
  expect(m.imersao).toBe(0)
  manter({z:-1,correr:true},3)
  expect(m.nadando).toBe(false)
  expect(m.noChao).toBe(true)
  expect(m.pos.y).toBeCloseTo(piso(m.pos.x,m.pos.z))
})
