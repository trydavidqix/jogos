import {test,expect} from 'vitest'
import {Scene,PerspectiveCamera,Vector3} from 'three'
import {criarMundo} from '../src/mapa/arquipelago.js'
import {Travessia} from '../src/sistemas/travessia.js'
import {criarSeguimento} from '../src/sistemas/camera.js'

const mundo=criarMundo(new Scene())
const casos=[[-13,-1.5,270],[-11.5,-12,300],[-10,6,300],[9.5,-4.5,210],[26,-4.5,270],[12.5,-31.5,150]]
const antigos=[[-8.949,9.139],[25.16,-4.74]]
function partir(x,z){
  const m=new Travessia(mundo.obstaculo,mundo.solo,mundo.rocha)
  m.mudarArea(null,{x,z},Math.PI)
  return m
}
function entrada(g){
  const a=g*Math.PI/180
  return {x:Math.sin(a),z:-Math.cos(a),correr:true}
}
const direcoes=Array.from({length:12},(_,i)=>entrada(30*i))
function correr(m,e){
  for(let i=0;i<60&&!m.nadando;i++)m.passo(1/60,e,0)
  // Contar também quem chegou à beirada no fim do segundo.
  for(let i=0;i<60&&m.saidaRocha;i++)m.passo(1/60,e,0)
  if(m.saidaRocha)throw Error('Transição não terminou em '+JSON.stringify(m.pos))
}
// Tentar sair em qualquer direção, inclusive de volta à margem.
function preso(m){
  const {x,z}=m.pos
  for(const e of direcoes){
    for(let i=0;i<18;i++)m.passo(1/60,e,0)
    if(Math.hypot(m.pos.x-x,m.pos.z-z)>.12)return false
  }
  return true
}
test('margens com as malhas reais em 12 direções não aprisionam o nadador',()=>{
  let entradas=0
  const presos=[]
  for(let x=-40;x<=40;x+=1.5)for(let z=-75;z<=30;z+=1.5){
    if(mundo.solo(x,z)==null)continue
    if(!direcoes.some(e=>mundo.solo(x+1.5*e.x,z-1.5*e.z)==null))continue
    for(const e of direcoes){
      const m=partir(x,z)
      correr(m,e)
      if(!m.nadando)continue
      entradas++
      if(preso(m))presos.push([x,z,direcoes.indexOf(e)*30])
    }
  }
  console.info(entradas,'entradas,',presos.length,'presos')
  expect(entradas).toBeGreaterThan(1600)
  expect(presos).toEqual([])
},120000)

test.each([...casos,[-10,-13.5,300]])('entrada da margem (%f, %f) a %i graus',(x,z,g)=>{
  let m=partir(x,z)
  const e=entrada(g)
  let maior=0
  for(let i=0;i<120&&!m.nadando;i++){
    const a=m.pos.x,b=m.pos.z
    m.passo(1/60,e,0)
    maior=Math.max(maior,Math.hypot(m.pos.x-a,m.pos.z-b))
  }
  // Uma passada por quadro, com até 1,3 cm extra na entrada da água.
  expect(maior).toBeLessThan(m.correr/60+.013)
  // Na emenda da ponte o piso real pode sustentar o pé. Nesse caso
  // também é preciso conseguir descer pela borda, sem usar o retorno.
  if(!m.nadando&&x===9.5&&z===-4.5){
    expect(m.noChao).toBe(true)
    for(const rumo of direcoes){
      // Repetir a aproximação para tentar cada saída da mesma posição.
      m=partir(x,z)
      for(let i=0;i<120;i++)m.passo(1/60,e,0)
      correr(m,rumo)
      if(m.nadando)break
    }
  }else if(!m.nadando){
    for(let i=0;i<60&&!m.nadando;i++)m.passo(1/60,entrada(30),0)
  }
  expect(m.nadando).toBe(true)
  expect(m.tocaRocha(m.pos.x,-.45,m.pos.z)).toBe(false)
  expect(preso(m)).toBe(false)
  expect(m.quedas).toBe(0)
})

test('a fresta fechada entre pedras mantém apoio para saltar',()=>{
  const m=partir(4,-44.5)
  correr(m,entrada(240))
  expect(m.nadando).toBe(false)
  expect(m.noChao).toBe(true)
  const x=m.pos.x
  for(let i=0;i<60;i++)m.passo(1/60,{x:1,correr:true,saltar:i===0,segurarSalto:true})
  expect(m.pos.x-x).toBeGreaterThan(.8)
  expect(m.quedas).toBe(0)
})

test.each(antigos)('recupera o contato inicial em (%f, %f) sem reiniciar',(x,z)=>{
  const m=partir(0,0)
  m.mergulharEm({x,z,profundidade:0},m.seguro)
  expect(m.tocaRocha(x,-.45,z)).toBe(true)
  for(let i=0;i<60;i++){
    const a=m.pos.x,b=m.pos.z
    m.passo(1/60,{})
    expect(Math.hypot(m.pos.x-a,m.pos.z-b)).toBeLessThan(.06)
  }
  expect(m.tocaRocha(m.pos.x,m.pos.y,m.pos.z)).toBe(false)
  expect(preso(m)).toBe(false)
  expect(m.quedas).toBe(0)
})

test.each(antigos)('a lente não encosta no chapéu nem atravessa a pedra em (%f, %f)',(x,z)=>{
  for(const e of direcoes){
    const m=partir(0,0)
    m.mergulharEm({x,z,profundidade:0},m.seguro)
    m.angulo=Math.atan2(e.x,-e.z)
    const camera=new PerspectiveCamera(51,1,.06,220)
    const orbita={target:new Vector3(),addEventListener(){},update(){camera.lookAt(this.target)}}
    const s=criarSeguimento(camera,orbita,mundo,m)
    s.chegar(false)
    camera.position.set(x-4*e.x,2.4,z+4*e.z)
    for(let i=0;i<60;i++){
      m.passo(1/60,{})
      s.atualizar(1/60,{ativo:false},{},1)
      const p=s.lente.position
      expect(p.distanceTo(orbita.target)).toBeGreaterThan(1.6)
      expect(mundo.rocha(p.x,p.z,p.y-.15,p.y+.15)).toBe(false)
    }
  }
})
