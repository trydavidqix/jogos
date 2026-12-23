import {test,expect,vi} from 'vitest'
import {readFileSync} from 'node:fs'
import {Scene,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {criarBrasa} from '../src/campanha/brasa.js'
import {criatura} from '../src/campanha/guardioes.js'
import {Confronto,Jornada} from '../src/campanha/confronto.js'

async function carregar(){
  const dados=readFileSync(new URL('../public/bichos/brasa.glb',import.meta.url))
  // No Node só a decodificação das imagens é simulada.
  vi.stubGlobal('self',globalThis)
  vi.stubGlobal('createImageBitmap',async()=>({width:1,height:1,close:vi.fn()}))
  try{
    return await new GLTFLoader().parseAsync(dados.buffer.slice(dados.byteOffset,dados.byteOffset+dados.length),'')
  }finally{vi.unstubAllGlobals()}
}

test('Brasa usa uma pele reduzida, dois clipes e libera as texturas ao sair',async()=>{
  const gltf=await carregar()
  const pele=gltf.scene.getObjectByProperty('isSkinnedMesh',true)
  expect(pele.skeleton.bones.length).toBeLessThanOrEqual(80)
  expect(pele.geometry.index.count/3).toBe(12538)
  expect(gltf.animations.map(a=>a.name)).toEqual(['Idle','Walk'])
  const brasa=criarBrasa(gltf)
  const liberar=vi.spyOn(pele.skeleton,'dispose')
  brasa.liberar()
  expect(liberar).toHaveBeenCalledOnce()
  for(const mapa of ['map','normalMap','emissiveMap','aoMap','roughnessMap']){
    expect(pele.material[mapa].image.close).toHaveBeenCalledOnce()
  }
})

test('Brasa antecipa a onda e abaixa a cabeça no impacto sem alterar o combate',async()=>{
  const gltf=await carregar(),brasa=criarBrasa(gltf)
  const jogo=new Confronto(new Jornada({getItem(){return '{"vitorias":3}'}}))
  const cena=new Scene(),o=jogo.boss
  const animar=criatura(cena,o,jogo.r,null,brasa)
  const cabeca=cena.getObjectByName('Cabeca'),p=new Vector3()
  let t=0
  function pose(frames){
    const antes=structuredClone(o)
    for(let i=0;i<frames;i++)animar(t+=1/60)
    expect(o).toEqual(antes)
    return cabeca.getWorldPosition(p).y
  }
  const inicio=pose(15)
  const brilho=brasa.material.emissiveIntensity
  Object.assign(o,{fase:'aviso',golpe:'onda',raio:9,duracao:1.22})
  expect(pose(50)).toBeGreaterThan(inicio+.25)
  expect(brasa.material.emissiveIntensity).toBeGreaterThan(brilho)
  Object.assign(o,{fase:'ataque',relogio:1.12,onda:.8})
  expect(pose(8)).toBeLessThan(inicio-.2)
  Object.assign(o,{fase:'atordoado',brilho:.1})
  expect(pose(18)).toBeLessThan(inicio)
  Object.assign(o,{fase:'morto',vida:0,brilho:0})
  pose(1)
  expect(gltf.scene.parent.visible).toBe(false)
  expect(cena.getObjectByProperty('isPointLight',true).intensity).toBe(0)
  brasa.liberar()
})
