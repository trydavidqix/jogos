import {test,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {Bone,Group,Vector3} from 'three'
import {Travessia} from '../src/sistemas/travessia.js'
import {Confronto,Jornada} from '../src/campanha/confronto.js'
import {VISUAL} from '../src/heroi/heroi.js'
import {criarPoseForte} from '../src/heroi/pose-forte.js'

function jogador(idade){
  const b=readFileSync(new URL('../public/heroi/heroi'+idade+'.glb',import.meta.url))
  const {nodes}=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
  const modelo=new Group()
  const ossos=nodes.map(n=>{
    const osso=new Bone()
    osso.name=n.name
    if(n.translation)osso.position.fromArray(n.translation)
    if(n.rotation)osso.quaternion.fromArray(n.rotation)
    return osso
  })
  nodes.forEach((n,i)=>n.children?.forEach(j=>ossos[i].add(ossos[j])))
  for(const o of ossos)if(!o.parent)modelo.add(o)
  const heroi={modelo,ossos:n=>modelo.getObjectByName(n),acoes:{correr:{time:0}},duracao:()=>.54}
  const m=new Travessia(),c=new Confronto(new Jornada({getItem(){},setItem(){}}))
  Object.assign(m,VISUAL[idade].anda)
  m.mudarArea(c,c.partida,Math.PI)
  return {heroi,m,ossos,pose:criarPoseForte(heroi)}
}

test.each([1,2,3,4])('Forte • passada, impulso e aterrissagem preservam o esqueleto %i',idade=>{
  const {heroi,m,ossos,pose}=jogador(idade)
  const antes=ossos.map(o=>o.quaternion.clone())
  const braco=heroi.ossos('bracoE'),tronco=heroi.ossos('tronco')
  const pe=()=>Math.min(...['peE','peD'].map(n=>heroi.ossos(n).getWorldPosition(new Vector3()).y))
  const solo=pe()
  const amostras=[]
  for(let i=0;i<145;i++){
    const e={x:i<115?1:0,correr:true,arrancada:i===100,saltar:i===30||i===50,segurarSalto:true}
    m.passo(1/60,e)
    const pos={...m.fisica}
    heroi.modelo.position.copy(m.pos)
    heroi.acoes.correr.time=i/60%.54
    pose.animar(m,1/60,0,m.estado,m.noChao?m.impacto:0)
    expect(m.fisica).toEqual(pos)
    if(i===104)expect(pe()-m.pos.y).toBeCloseTo(solo,5)
    amostras.push({braco:braco.quaternion.clone(),tronco:tronco.quaternion.clone()})
    pose.restaurar()
  }
  expect(amostras[16].braco.angleTo(amostras[29].braco)).toBeGreaterThan(.2)
  expect(amostras[46].braco.angleTo(amostras[65].braco)).toBeGreaterThan(.45)
  expect(amostras[105].tronco.angleTo(amostras[20].tronco)).toBeGreaterThan(.12)
  for(let i=49;i<=58;i++)expect(amostras[i-1].braco.angleTo(amostras[i].braco)).toBeLessThan(.234)
  for(const a of amostras)expect(a.braco.length()).toBeCloseTo(1,4)
  ossos.forEach((o,i)=>expect(o.quaternion.equals(antes[i])).toBe(true))
})
