import {test,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {Bone,Group,Vector3} from 'three'
import {VISUAL} from '../src/heroi/heroi.js'
import {Agil} from '../src/heroi/agil.js'
import {criarPoseAgil} from '../src/heroi/pose-agil.js'

test.each([1,2,3,4])('arrancada, deslize, impulso e rolamento devolvem o esqueleto intacto %i',idade=>{
  const b=readFileSync(new URL('../public/heroi/heroi'+idade+'.glb',import.meta.url))
  const {nodes}=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
  const modelo=new Group()
  const ossos=nodes.map(n=>{
    const o=new Bone();o.name=n.name
    if(n.translation)o.position.fromArray(n.translation)
    if(n.rotation)o.quaternion.fromArray(n.rotation)
    return o
  })
  nodes.forEach((n,i)=>n.children?.forEach(j=>ossos[i].add(ossos[j])))
  for(const o of ossos)if(!o.parent)modelo.add(o)
  const osso=n=>modelo.getObjectByName(n),y=n=>osso(n).getWorldPosition(new Vector3()).y
  const heroi={modelo,ossos:osso,acoes:{correr:{time:0}},duracao:()=>.54,alturaOlhos:y('cabeca')}
  const pose=criarPoseAgil(heroi),agil=new Agil(),m={agil,noChao:true,angulo:.7,...VISUAL[idade].anda}
  const antes=ossos.map(o=>o.quaternion.clone()),solo=Math.min(y('peE'),y('peD')),quadril=y('coxaE')
  const quadro=()=>{
    modelo.position.set(0,0,0);modelo.rotation.set(0,m.angulo,0,'YXZ')
    pose.animar(m,1/60);modelo.updateMatrixWorld(true)
    for(const o of ossos)expect(Number.isFinite(o.quaternion.w)).toBe(true)
  }
  const fim=()=>{pose.restaurar();ossos.forEach((o,i)=>expect(o.quaternion.toArray()).toEqual(antes[i].toArray()))}
  agil.correndo=true;for(let i=0;i<20;i++){heroi.acoes.correr.time=i/60;quadro();fim()}
  agil.correndo=false;agil.modo='deslizar'
  for(let i=0;i<20;i++){quadro();if(i===19)expect(y('coxaE')).toBeLessThan(quadril*.75);fim()}
  agil.modo=null;for(let i=0;i<40;i++){quadro();fim()}
  agil.impulso={inicio:0};m.noChao=false
  for(let i=0;i<28;i++){
    m.tempo=i/60;quadro()
    if(i===6)expect(y('peD')).toBeGreaterThan(solo+(quadril-solo)*.1)
    fim()
  }
  agil.impulso=null;m.noChao=true
  agil.modo='rolar'
  for(let i=0;i<=31;i++){
    agil.t=i/60;quadro()
    // A cabeça nunca atravessa o chão e a saída assenta os pés.
    expect(y('cabeca')).toBeGreaterThan(.02)
    if(i===31)expect(Math.abs(Math.min(y('peE'),y('peD'))-solo)).toBeLessThan(.04)
    fim()
  }
})
