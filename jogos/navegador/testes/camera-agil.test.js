import {afterEach,expect,it,vi} from 'vitest'
import {PerspectiveCamera,Vector3} from 'three'
import {criarSeguimento} from '../src/sistemas/camera.js'
import {Travessia} from '../src/sistemas/travessia.js'

afterEach(()=>vi.unstubAllGlobals())

function cena(){
  const m=new Travessia(undefined,()=>1),camera=new PerspectiveCamera(51)
  camera.position.set(0,3,5.4)
  m.angulo=Math.PI
  const orbita={target:new Vector3(0,.87,0),addEventListener(){},update(){camera.lookAt(this.target)}}
  const s=criarSeguimento(camera,orbita,{obstaculo:()=>false},m)
  const passo=(n=1)=>{for(let i=0;i<n;i++)s.atualizar(1/60,{ativo:false},{},1)}
  return {m,camera,orbita,s,passo}
}
it('abre na arrancada e baixa no deslize sem mudar a distância escolhida',()=>{
  const {m,camera,orbita,passo}=cena()
  m.velocidade=3.2;passo(70)
  const fov=camera.fov,altura=camera.position.y
  m.velocidade=4.8;passo(60)
  expect(camera.fov).toBeGreaterThan(fov+1)
  m.agil.modo='deslizar';passo(45)
  expect(camera.position.y).toBeLessThan(altura-.24)
  expect(orbita.target.y).toBeCloseTo(m.pos.y+.69,2)
  expect(camera.position.distanceTo(orbita.target)).toBeCloseTo(5.1)
})
it('o pouso alto converge sem passar abaixo do piso nem amortecer saltos curtos',()=>{
  function pousar(impacto){
    const {m,s,passo}=cena()
    m.pos.y=2;m.noChao=false;passo(45)
    m.pos.y=1;m.noChao=true;m.impacto=impacto;passo()
    const inicial=s.altura
    m.impacto=0
    for(let i=0;i<60;i++){
      const antes=s.altura
      passo()
      expect(s.altura).toBeLessThanOrEqual(antes)
      expect(s.altura).toBeGreaterThanOrEqual(1)
    }
    expect(s.altura).toBeCloseTo(1,3)
    return inicial
  }
  expect(pousar(9)).toBeGreaterThan(pousar(6.8))
})
it('responde à mudança de preferência sem recarregar e conserva a câmera do templo',()=>{
  const media=new EventTarget()
  media.matches=false
  vi.stubGlobal('matchMedia',()=>media)
  const {m,camera,orbita,passo}=cena()
  m.velocidade=4.8;passo(60)
  media.matches=true
  media.dispatchEvent(Object.assign(new Event('change'),{matches:true}))
  m.agil.modo='deslizar';passo(90)
  expect(camera.fov).toBeCloseTo(44,2)
  expect(orbita.target.y).toBeCloseTo(m.pos.y+1,2)
  m.galeria={camera:()=>false}
  passo(60)
  expect(orbita.target.y).toBeCloseTo(m.pos.y+1.3,2)
  expect(camera.position.z).toBeCloseTo(4.3)
})
