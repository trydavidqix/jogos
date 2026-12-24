import {test,expect} from 'vitest'
import * as T from 'three'
import {espelhar,criarReflexo} from '../src/visual/reflexo.js'
import {plantar,ramagem} from '../src/mapa/arvores.js'
import {criarCampina} from '../src/mapa/campina.js'
import {piso} from '../src/mapa/relevo.js'

function camera(){
  const c=new T.PerspectiveCamera(51,16/9,.06,220)
  c.position.set(1,3,5)
  c.lookAt(0,0,0)
  c.updateMatrixWorld()
  return c
}

test('o reflexo mantém o contato das margens e recorta o que fica submerso',()=>{
  const c=camera(),v=new T.PerspectiveCamera()
  c.layers.enable(1)
  expect(espelhar(c,v)).toBe(true)
  expect(v.position.y).toBe(-c.position.y)
  expect(v.layers.isEnabled(1)).toBe(false)
  expect(c.layers.isEnabled(1)).toBe(true)
  const ponto=new T.Vector3(1,0,-1)
  const a=ponto.clone().project(c),b=ponto.clone().project(v)
  expect(a.x).toBeCloseTo(-b.x)
  expect(a.y).toBeCloseTo(b.y)
  expect(ponto.setY(-.5).project(v).z).toBeLessThan(-1)
  expect(ponto.set(1,.5,-1).project(v).z).toBeGreaterThan(-1)
})

test('mesmo se falhar a reflexão, o renderizador restaura as sombras e o destino original',()=>{
  const f=criarReflexo(),original={}
  const r={shadowMap:{autoUpdate:true},domElement:{height:800},extensions:{has:()=>true},
    getRenderTarget:()=>original,setRenderTarget:a=>r.atual=a,render:()=>{throw Error('interrompido')}}
  expect(()=>f.refletir(r,new T.Scene(),camera(),{shadow:{map:{}}},true)).toThrow('interrompido')
  expect(r.atual).toBe(original)
  expect(r.shadowMap.autoUpdate).toBe(true)
  expect(f.uniformes.intensidade.value).toBe(0)
})

test('as copas distantes usam menos faces e preservam as posições dos ramos',()=>{
  const cena=new T.Scene(),tempo={value:0}
  const galhos=Array.from({length:6},(_,i)=>({r:1,h:2.7+.2*i,dados:Array(9).fill([.53,.61])}))
  plantar(cena,[{x:2,y:1,z:0,k:1,cor:0x537726,fase:.8,galhos}],tempo)
  const [perto,longe]=cena.children.find(m=>m.isLOD).levels.map(l=>l.object)
  expect(longe.geometry.index.count).toBeLessThan(perto.geometry.index.count)
  expect(longe.instanceMatrix.array).toEqual(perto.instanceMatrix.array)
  for(const g of [ramagem(true,tempo),ramagem(false,tempo),perto.geometry,longe.geometry]){
    expect(g.attributes.position.array.every(Number.isFinite)).toBe(true)
    expect(g.index.array.every(i=>i<g.attributes.position.count)).toBe(true)
  }
})

test('a relva fica presa à superfície, com os blocos ocultos na visão do mapa',()=>{
  const cena=new T.Scene(),c=camera(),relva=criarCampina(cena,{value:0})
  relva.atualizar(c,0,1.3,2.4,.02,false)
  expect(cena.children.length).toBeGreaterThan(0)
  for(const m of cena.children){
    const p=m.geometry.attributes.raiz
    expect(m.geometry.instanceCount).toBeLessThanOrEqual(p.count)
    expect(m.layers.isEnabled(0)).toBe(false)
    for(let i=0;i<p.count;i+=151)expect(p.getY(i)+.018).toBeCloseTo(piso(p.getX(i),p.getZ(i)),3)
  }
  relva.atualizar(c,0,1.3,2.4,.04,true)
  expect(cena.children.every(m=>!m.visible)).toBe(true)
})
