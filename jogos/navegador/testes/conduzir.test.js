import {test,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {Bone,Group,Object3D,Vector3} from 'three'
import {Conducao} from '../src/sistemas/conduzir.js'
import {Travessia} from '../src/sistemas/travessia.js'
import {VISUAL} from '../src/heroi/heroi.js'
import {criarPoseSentado} from '../src/heroi/pose-sentado.js'

const frota=(saida={x:2,y:.5,z:1,angulo:.4})=>{
  const v={id:'kart',x:1,y:.5,z:1,angulo:.4,velocidade:0}
  return {veiculos:[v],ativo:null,livre:saida,perto(p){return Math.hypot(p.x-v.x,p.z-v.z)<3?'kart':null},
    entrar(){this.ativo=v},sair(){if(!this.livre)return null;this.ativo=null;return this.livre},
    passo(dt,e){v.velocidade=e.z*4;v.z+=v.velocidade*dt}}
}
test('entrar leva o herói com o veículo e sair devolve-o ao chão',()=>{
  const c=new Conducao(frota()),m=new Travessia()
  m.pos.x=1;m.pos.z=0
  expect(c.perto(m).id).toBe('kart')
  expect(c.entrar(m,()=>({distancia:4,altura:2}))).toBe(true)
  expect(c.perto(m)).toBe(null)
  for(let i=0;i<60;i++)c.passo(1/60,m,{x:0,z:1})
  expect(m.pos.z).toBeCloseTo(5)
  expect(m.fisica).toMatchObject({x:m.pos.x,y:m.pos.y,z:m.pos.z})
  expect(c.velocidade).toBe(4);expect(c.distancia).toBe(4);expect(m.nadando).toBe(false)
  expect(c.sair(m)).toBe(true)
  expect(c.ativo).toBe(false)
  expect(m.pos).toMatchObject({x:2,y:.5,z:1});expect(m.noChao).toBe(true);expect(m.velocidade).toBe(0)
})
test('sem sítio seguro o herói fica no veículo, e longe dele não entra',()=>{
  const c=new Conducao(frota(null)),m=new Travessia()
  m.pos.x=20;expect(c.entrar(m)).toBe(false);expect(c.ativo).toBe(false)
  m.pos.x=1;m.pos.z=1;c.entrar(m)
  expect(c.sair(m)).toBe(false);expect(c.ativo).toBe(true)
})
test('a nave sobe sozinha diante de uma parede',()=>{
  const f=frota(),m=new Travessia();let subiu=false
  f.veiculos[0].id='nave';f.veiculos[0].angulo=0;f.perto=()=>'nave'
  const passo=f.passo;f.passo=(dt,e)=>{subiu=!!e.segurarSalto;passo(dt,e)}
  const c=new Conducao(f,(x,z,y)=>z>6&&y<5)
  c.entrar(m);c.passo(.1,m,{x:0,z:1});expect(subiu).toBe(false)
  f.veiculos[0].z=4;c.passo(.1,m,{x:0,z:1});expect(subiu).toBe(true)
  f.veiculos[0].y=6;c.passo(.1,m,{x:0,z:1});expect(subiu).toBe(false)
})
test('a nado também se sobe para o barco',()=>{
  const c=new Conducao(frota()),m=new Travessia()
  m.pos.x=m.pos.z=1;m.nadando=true;m.imersao=.4
  expect(c.entrar(m)).toBe(true);expect(m.nadando).toBe(false);expect(m.imersao).toBe(0)
})
test.each([1,2,3,4])('sentado, o quadril fica no banco e o esqueleto volta intacto %i',idade=>{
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
  modelo.scale.setScalar(VISUAL[idade].escala)
  const osso=n=>modelo.getObjectByName(n),em=n=>osso(n).getWorldPosition(new Vector3())
  const pose=criarPoseSentado({modelo,ossos:osso}),antes=ossos.map(o=>o.quaternion.clone())
  const banco=new Object3D();banco.position.set(3,1,-2);banco.rotation.set(.1,.8,.05)
  for(let i=0;i<30;i++){
    modelo.position.set(0,0,0);modelo.rotation.set(0,0,0)
    pose.animar(banco,1/60,i%2?1:-1);modelo.updateMatrixWorld(true)
    if(i===29){
      const q=em('coxaE').add(em('coxaD')).multiplyScalar(.5)
      expect(q.distanceTo(banco.position)).toBeLessThan(.06)
      const frente=new Vector3(0,0,1).applyQuaternion(banco.quaternion)
      expect(em('pernaE').sub(em('coxaE')).dot(frente)).toBeGreaterThan(0)
      expect(em('maoE').sub(em('bracoE')).dot(frente)).toBeGreaterThan(0)
    }
    pose.restaurar();ossos.forEach((o,j)=>expect(o.quaternion.toArray()).toEqual(antes[j].toArray()))
  }
})
