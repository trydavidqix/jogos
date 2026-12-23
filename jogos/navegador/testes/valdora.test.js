import {test,expect,vi} from 'vitest'
import {readFileSync} from 'node:fs'
import {Texture,Vector3,Vector4,PerspectiveCamera} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {criarTerras} from '../src/campanha/terras.js'
import {criarVila} from '../src/campanha/valdora.js'
import {Confronto,Jornada} from '../src/campanha/confronto.js'
import {Travessia} from '../src/sistemas/travessia.js'

test('Valdora monta o kit reduzido e preserva o caminho, os guardas e as colisões',async()=>{
  const dados=readFileSync(new URL('../public/mapa/valdora/feira.glb',import.meta.url))
  const pacote=JSON.parse(dados.subarray(20,20+dados.readUInt32LE(12)))
  expect(pacote.images).toHaveLength(6)
  expect(pacote.materials).toHaveLength(2)
  expect(pacote.meshes.every(m=>m.primitives[0].attributes.TEXCOORD_0!=null)).toBe(true)
  // O Node não tem decodificador de imagem. Geometria e transformações
  // passam pelo mesmo carregador e pelo mesmo decoder de produção.
  vi.stubGlobal('self',globalThis)
  vi.stubGlobal('createImageBitmap',async()=>({width:1,height:1,close(){}}))
  let modelo
  try{
    const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
      .parseAsync(dados.buffer.slice(dados.byteOffset,dados.byteOffset+dados.length),'')
    modelo=gltf.scene
  }finally{vi.unstubAllGlobals()}
  const mapas={pes:{value:new Vector3()},clima:{value:new Vector4()}}
  for(const id of ['casca','fenda','relva','trilha','lenho','rocha']){
    for(let i=0;i<3;i++)mapas[id+i]={value:new Texture()}
  }
  const progresso=new Jornada({getItem(){return '{"vitorias":1}'}})
  const antes=new Confronto(progresso),depois=new Confronto(progresso)
  const base=criarTerras(antes,mapas,null)
  const vila=criarTerras(depois,mapas,null,criarVila(modelo))
  const m=new Travessia()
  m.mudarArea(depois,depois.partida,Math.PI)
  vila.pintar(m,new PerspectiveCamera())
  expect(depois.obstaculos).toEqual(antes.obstaculos)
  expect(depois.todos).toEqual(antes.todos)
  for(const p of [...depois.r.trilha,depois.r.desvio,depois.r.vendedor]){
    expect(depois.bloqueado(p.x,p.z)).toBe(antes.bloqueado(p.x,p.z))
    expect(depois.piso(p.x,p.z)).toBe(antes.piso(p.x,p.z))
  }
  for(const nome of ['Estalagem','Oficina','Solar','Feira','Carroca','Poco','Cerca']){
    const lote=vila.cena.getObjectByName('Valdora · '+nome)
    expect(lote.isInstancedMesh).toBe(true)
    lote.computeBoundingBox()
    expect(lote.boundingBox.isEmpty()).toBe(false)
    expect(lote.boundingBox.max.y).toBeLessThan(25)
    expect(lote.boundingBox.min.y).toBeGreaterThan(1)
    if(nome==='Feira')expect(lote.count).toBe(3)
  }
  base.liberar()
  vila.liberar()
},20000)
