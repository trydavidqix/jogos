import {PerspectiveCamera,Vector3} from 'three'
import {expect,it} from 'vitest'
import {criarSeguimento,VistaAPe} from '../src/sistemas/camera.js'
import {Travessia} from '../src/sistemas/travessia.js'

function campo(){
  const m=new Travessia(undefined,()=>1),camera=new PerspectiveCamera(51)
  camera.position.set(0,3,4)
  m.angulo=Math.PI
  const orbita={target:new Vector3(0,.87,0),addEventListener(){},update(){camera.lookAt(this.target)}}
  const mundo={obstaculo:()=>false,copa:()=>0,rocha:()=>false}
  const s=criarSeguimento(camera,orbita,mundo,m)
  const passo=(n=1,voo={ativo:false})=>{
    for(let i=0;i<n;i++)s.atualizar(1/60,voo,{alturaOlhos:.9},1)
  }
  const az=()=>Math.atan2(camera.position.x-orbita.target.x,camera.position.z-orbita.target.z)
  const distancia=()=>s.lente.position.distanceTo(orbita.target)
  passo(60)
  return {s,m,camera,orbita,mundo,passo,az,distancia}
}

it('ao girar com W, segue a vista sem salto no azimute nem na posição',()=>{
  const {m,s,az,passo}=campo()
  s.vista.girar(Math.PI/2,0)
  for(let i=0;i<80;i++){
    const a=az(),{x,z}=m.pos
    m.passo(1/60,{z:1,correr:true},a)
    passo()
    expect(Math.abs(az()-a)).toBeLessThan(.09)
    expect(Math.hypot(m.pos.x-x,m.pos.z-z)).toBeLessThan(m.correr/60+.001)
  }
  expect(az()).toBeCloseTo(-Math.PI/2)
  expect(m.pos.x).toBeGreaterThan(2)
})
it('sai da quina mantendo a lente fora da parede e recupera o zoom aos poucos',()=>{
  const {s,camera,orbita,mundo,passo,distancia}=campo()
  mundo.rocha=(_,z)=>z>.2
  passo(15)
  expect(s.lente.position.z).toBeLessThan(.2)
  expect(distancia()).toBeGreaterThan(2)
  expect(camera.position.distanceTo(orbita.target)).toBeCloseTo(5.1)
  mundo.rocha=()=>false
  passo()
  expect(distancia()).toBeLessThan(4.5)
  passo(100)
  expect(distancia()).toBeCloseTo(5.1)
})
it('passa por baixo da copa sem colar no chapéu',()=>{
  const {mundo,passo,distancia}=campo()
  mundo.copa=()=>7
  passo(60)
  expect(distancia()).toBeGreaterThan(3.6)
  expect(distancia()).toBeLessThan(5.1)
})
it('volta do nado, do voo e do templo com a direção, inclinação e zoom escolhidos',()=>{
  const {m,camera,orbita,s,az,passo,distancia}=campo()
  s.vista.girar(1,.17)
  s.vista.distancia=6.5
  passo(100)
  const y=camera.position.y-orbita.target.y
  function volta(){
    passo(145)
    expect(az()).toBeCloseTo(-1,4)
    expect(distancia()).toBeCloseTo(6.5,4)
    expect(camera.position.y-orbita.target.y).toBeCloseTo(y,4)
  }
  m.nadando=true;m.imersao=1
  passo(60)
  m.nadando=false
  volta()
  passo(85,{ativo:true,rumo:1,velocidade:6,banco:.2,subida:2})
  volta()
  m.galeria={camera:()=>false}
  s.chegar(true)
  passo(40)
  m.galeria=null
  s.chegar(false)
  volta()
})
it('ambos os botões giram só ao arrastar e o foco perdido encerra a captura',()=>{
  const janela=new EventTarget(),tela=new EventTarget(),v=new VistaAPe()
  tela.ownerDocument={defaultView:janela}
  tela.setPointerCapture=()=>{}
  let livre=true
  v.ligar(tela,()=>livre)
  const enviar=(nome,dados)=>tela.dispatchEvent(Object.assign(new Event(nome,{cancelable:true}),dados))
  for(const button of [0,2]){
    const a=v.az
    const e={button,buttons:button===0?1:2,pointerId:1,clientX:0,clientY:0}
    enviar('pointerdown',e)
    enviar('pointermove',{...e,clientX:5})
    expect(v.az).toBe(a)
    enviar('pointermove',{...e,clientX:100})
    expect(v.az).toBeCloseTo(a-.45)
    janela.dispatchEvent(new Event('blur'))
    enviar('pointermove',{...e,clientX:200})
    expect(v.az).toBeCloseTo(a-.45)
  }
  for(let i=0;i<10;i++)enviar('wheel',{deltaY:200})
  expect(v.distancia).toBe(7.2)
  for(let i=0;i<10;i++)enviar('wheel',{deltaY:-200})
  expect(v.distancia).toBe(3.2)
  expect(enviar('contextmenu',{})).toBe(false)
  livre=false
  enviar('wheel',{deltaY:100})
  expect(v.distancia).toBe(3.2)
})
