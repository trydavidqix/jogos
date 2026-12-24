import {test,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {Bone,Group} from 'three'
import {criarNado} from '../src/heroi/nado.js'
import {Travessia} from '../src/sistemas/travessia.js'
import {pontoMergulho} from '../src/mapa/lugares.js'
import {terreno} from '../src/mapa/relevo.js'
import {corpoPeixe} from '../src/fauna/peixes.js'
import {calcario,gorgonia} from '../src/fauna/recife.js'
import {Resolucao} from '../src/sistemas/ritmo.js'

test('a reação rápida à carga conserva quatro segundos de folga antes de recuperar a resolução',()=>{
  const q=new Resolucao(1)
  q.medir(57,.36,.25)
  expect(q.medir(61,.31,.25)).toBeCloseTo(.92)
  for(let i=0;i<15;i++)q.medir(90,0,.25)
  expect(q.atual).toBeCloseTo(.92)
  expect(q.medir(90,0,.25)).toBe(1)
})
test('picos recorrentes acima do orçamento reduzem um nível, sem punir um único quadro',()=>{
  const q=new Resolucao(1)
  expect(q.medir(70,.25)).toBe(1)
  expect(q.medir(70,.25)).toBeCloseTo(.92)
  for(let i=0;i<6;i++)q.medir(80,.23)
  expect(q.atual).toBeCloseTo(.92)
  expect(q.medir(69,.28)).toBeCloseTo(.92)
  expect(q.medir(68,.24)).toBeCloseTo(.84)
  for(let i=0;i<4;i++)q.medir(90,.01)
  expect(q.atual).toBeCloseTo(.92)
  for(let i=0;i<4;i++)q.medir(90,.01)
  expect(q.atual).toBe(1)
})

function nadador(){
  const m=new Travessia()
  Object.assign(m.pos,{x:pontoMergulho.x,z:pontoMergulho.z,y:-.45})
  m.noChao=false;m.nadando=true
  return m
}
function simular(m,entrada,segundos,fps=60){
  for(let i=0;i<Math.round(fps*segundos);i++)m.passo(1/fps,entrada,0)
}

test('na superfície o empuxo recupera a linha de água, no fundo freia antes do chão',()=>{
  const m=nadador()
  m.imersao=.26
  simular(m,{},1)
  expect(m.imersao).toBe(0)
  simular(m,{mergulhar:true},5)
  expect(m.vy).toBeCloseTo(0,3)
  expect(m.pos.y-terreno(m.pos.x,m.pos.z)).toBeGreaterThan(.55)
  simular(m,{segurarSalto:true},4)
  expect(m.imersao).toBe(0)
  expect(m.vy).toBe(0)
})
test('uma braçada deixa inércia e o arrasto dissipa a velocidade sem inverter o rumo',()=>{
  const m=nadador()
  simular(m,{z:1,correr:true},1)
  const v=m.velocidade,z=m.pos.z
  expect(v).toBeGreaterThan(3)
  simular(m,{},.1)
  expect(m.velocidade).toBeGreaterThan(.4*v)
  expect(m.pos.z).toBeLessThan(z)
  simular(m,{},3)
  expect(m.velocidade).toBeLessThan(.01)
  expect(m.vz).toBeLessThanOrEqual(0)
})
test('cadência e deslocamento são independentes da taxa de quadros',()=>{
  const amostras=[30,60,120].map(fps=>{
    const m=nadador()
    simular(m,{mergulhar:true,z:1},.8,fps)
    simular(m,{x:1,correr:true},.6,fps)
    simular(m,{},1,fps)
    return [m.faseNado,m.pos.x,m.pos.y,m.pos.z,m.imersao]
  })
  for(const a of amostras.slice(1))a.forEach((v,i)=>expect(v).toBeCloseTo(amostras[0][i],5))
})
test.each([1,2,3,4])('a pose de nado movimenta e devolve o esqueleto da idade %i',idade=>{
  // Ler a hierarquia real do GLB, sem carregar texturas ou criar um contexto WebGL.
  const b=readFileSync(new URL('../public/heroi/heroi'+idade+'.glb',import.meta.url))
  const {nodes}=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
  const modelo=new Group(),ossos=nodes.map(n=>{
    const o=new Bone()
    o.name=n.name
    if(n.rotation)o.quaternion.fromArray(n.rotation)
    if(n.translation)o.position.fromArray(n.translation)
    return o
  })
  nodes.forEach((n,i)=>n.children?.forEach(j=>ossos[i].add(ossos[j])))
  for(const o of ossos)if(!o.parent)modelo.add(o)
  const heroi={modelo,ossos:n=>modelo.getObjectByName(n),alturaOlhos:1}
  const antes=ossos.map(o=>o.quaternion.clone())
  const nado=criarNado(heroi),m=nadador()
  m.velocidade=2;m.imersao=1.5
  const pose=()=>{
    nado.restaurar();m.faseNado+=.4
    nado.animar(m,1/60,0)
    return heroi.ossos('bracoE').quaternion.clone()
  }
  for(let j=0;j<20;j++)pose()
  const a=pose()
  for(let j=0;j<5;j++)pose()
  expect(a.angleTo(pose())).toBeGreaterThan(.1)
  for(const o of ossos)expect(o.quaternion.length()).toBeCloseTo(1,4)
  nado.restaurar()
  ossos.forEach((o,i)=>expect(o.quaternion.equals(antes[i])).toBe(true))
})
test('malhas do recife são finitas, com índices válidos e custo limitado',()=>{
  for(const [g,teto] of [[corpoPeixe(),450],[gorgonia(),1450],[calcario(),200]]){
    const p=g.attributes.position
    expect(p.array.every(Number.isFinite)).toBe(true)
    if(g.index)expect(Math.max(...g.index.array)).toBeLessThan(p.count)
    expect((g.index?.count??p.count)/3).toBeLessThanOrEqual(teto)
    g.dispose()
  }
})
