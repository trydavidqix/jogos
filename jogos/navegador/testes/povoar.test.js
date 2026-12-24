import {test,expect,vi,beforeAll} from 'vitest'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {criarMundo} from '../src/mapa/arquipelago.js'
import {bancosMarinhos,casas,ilhas,naufragio,regioes} from '../src/mapa/lugares.js'
import {terreno,pontes} from '../src/mapa/relevo.js'
import {criarPercurso} from '../src/mapa/visitantes.js'
import {criarPaleta} from '../src/visual/paletas.js'
import {pintarRota} from '../src/visual/rotas.js'
import {Confronto,Jornada} from '../src/campanha/confronto.js'
import {criarTerras} from '../src/campanha/terras.js'
import {criarVila} from '../src/campanha/valdora.js'
import {Travessia} from '../src/sistemas/travessia.js'

const mapas={acervo:{},paleta:criarPaleta(),exterior:{value:0},
  pes:{value:new T.Vector3()},clima:{value:new T.Vector4()}}
const cena=new T.Scene()
let mundo,vila
beforeAll(async()=>{
  for(const t of ['casca','fenda','relva','trilha','lenho','rocha']){
    for(let i=0;i<3;i++)mapas[t+i]={value:new T.Texture()}
  }
  vi.stubGlobal('self',globalThis)
  vi.stubGlobal('createImageBitmap',async()=>({width:1,height:1,close(){}}))
  try{
    const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    async function carregar(arquivo){
      const dados=readFileSync(new URL('../public/mapa/'+arquivo+'.glb',import.meta.url))
      if(arquivo.startsWith('acervo/'))expect(dados.length).toBeLessThanOrEqual(1500000)
      const gltf=await loader.parseAsync(dados.buffer.slice(dados.byteOffset,dados.byteOffset+dados.length),'')
      return gltf.scene
    }
    for(const nome of ['casas','arcada','sobrado','escuna','tartaruga','golfinho','raia','cardume']){
      const modelo=await carregar('acervo/'+nome)
      for(const p of modelo.children)mapas.acervo[p.name]=p
    }
    vila=await carregar('valdora/feira')
  }finally{vi.unstubAllGlobals()}
  mundo=criarMundo(cena,mapas)
},30000)

test('casas mantêm as reservas de voo e as oito pontes livres',()=>{
  for(const [i,{x,z,teto}] of casas.entries()){
    const m=cena.getObjectByName(i?'Porto · Pousada':'Porto · Sobrado')
    const caixa=new T.Box3().setFromObject(m)
    expect(caixa.max.y).toBeLessThan(teto[1])
    expect(mundo.obstaculo(x,z)).toBe(true)
    const p=m.geometry.attributes.position
    for(let j=0;j<p.count;j++){
      if(p.getY(j)<.28||p.getY(j)>1.65)continue
      if(Math.hypot(p.getX(j),p.getZ(j))>1.91)throw Error(m.name+' excede a reserva')
    }
  }
  for(const {i,j} of pontes){
    const [x,z]=ilhas[i],[a,b]=ilhas[j]
    for(let k=0;k<=250;k++){
      if(!mundo.livre(x+(a-x)*k/250,z+(b-z)*k/250))throw Error('Ponte bloqueada '+i+'–'+j)
    }
  }
})

test('casco detém o nadador, permite recuar, subir e cruzar sobre o convés',()=>{
  const {x,z}=naufragio
  const m=new Travessia(mundo.obstaculo,mundo.solo,mundo.rocha)
  const nadar=(entrada,n)=>{
    for(let i=0;i<n;i++)m.passo(1/60,{x:0,z:0,...entrada},0)
    expect(m.nadando).toBe(true)
  }
  m.mergulharEm({x,z:z+3.4,profundidade:8.95},{x:0,z:0})
  // A câmera com azimute zero avança em -Z quando W envia z positivo.
  nadar({z:1},110)
  expect(m.pos.z).toBeGreaterThan(z+.7)
  expect(m.pos.z).toBeLessThan(z+2)
  expect(m.tocaRocha(m.pos.x,m.pos.y,m.pos.z)).toBe(false)
  const inicio=m.pos.z
  nadar({z:-1},30)
  expect(m.pos.z).toBeGreaterThan(inicio+.5)
  nadar({segurarSalto:true},85)
  nadar({z:1},145)
  expect(m.pos.z).toBeLessThan(z-1)
})

test.each(Object.keys(bancosMarinhos[0]))('%s se afasta do nadador e mantém distância do fundo',tipo=>{
  for(const banco of bancosMarinhos){
    const centro=banco[tipo],longe=new T.Vector3()
    const modelo=mapas.acervo[tipo].clone()
    const livre=criarPercurso(tipo),desviar=criarPercurso(tipo)
    const referencia=modelo.clone()
    const perto=new T.Vector3(...centro)
    perto.z+=.6
    for(let i=0;i<1200;i++){
      desviar(centro,perto,1/60,modelo)
      livre(centro,longe,1/60,referencia)
      if(i===28)expect(modelo.position.distanceTo(perto)).toBeGreaterThan(referencia.position.distanceTo(perto)+.35)
      const {x,y,z}=modelo.position
      if(y<terreno(x,z)+.6||y>-.6||mundo.rocha(x,z,y-.42,y+.42))throw Error(tipo+' fora da água livre')
    }
  }
})

test('os oito percursos preservam pisos, obstáculos, objetivos e vãos após a montagem',()=>{
  for(const r of regioes){
    const progresso=new Jornada({getItem(){return null}})
    progresso.vitorias=r.i
    const zona=new Confronto(progresso,r.i)
    const fase=criarTerras(zona,mapas,null,r.i===1?criarVila(vila):null)
    zona.estado=2
    const pontos=[...r.trilha,r.desvio,r.vendedor,...zona.pontes.map(({z})=>({x:r.colo,z}))]
    const ler=()=>pontos.map(({x,z})=>[zona.bloqueado(x,z),zona.piso(x,z)])
    const antes=ler()
    const limites=structuredClone(zona.obstaculos)
    pintarRota(fase.cena,r,mapas)
    expect(ler()).toEqual(antes)
    expect(zona.obstaculos).toEqual(limites)
    for(const [bloqueado,h] of antes){
      expect(bloqueado,r.nome).toBe(false)
      expect(h).not.toBeNull()
    }
    if(r.i===1){
      const muralha=fase.cena.getObjectByName('Valdora · Aqueduto partido')
      expect(new T.Box3().setFromObject(muralha).max.z).toBeLessThan(-51.5)
      const forjas=fase.cena.getObjectByName('Valdora · Ferreiros')
      expect(forjas.count).toBe(2)
      const mat=new T.Matrix4()
      for(let i=0;i<forjas.count;i++){
        forjas.getMatrixAt(i,mat)
        const caixa=forjas.geometry.boundingBox.clone().applyMatrix4(mat)
        for(const x of [caixa.min.x,caixa.max.x])for(const z of [caixa.min.z,caixa.max.z])
          expect(zona.bloqueado(x,z)).toBe(true)
      }
    }
    fase.liberar()
  }
},30000)
