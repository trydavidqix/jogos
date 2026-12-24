import {test,expect,vi} from 'vitest'
import {readFileSync,readdirSync,statSync} from 'node:fs'
import {Scene,TextureLoader,Texture,RepeatWrapping,SRGBColorSpace,NoColorSpace} from 'three'
import {carregarMateriais} from '../src/visual/materiais.js'
import {paisagem} from '../src/mapa/paisagem.js'
import {alturas} from '../src/mapa/relevo.js'
import {sementes} from '../src/mapa/ornamentos.js'

test('pinturas do mapa carregam com dados lineares, cor sRGB e até 25 MB',async()=>{
  const pasta=new URL('../public/mapa/materiais/',import.meta.url)
  const arquivos=readdirSync(pasta)
  const bytes=arquivos.reduce((s,n)=>s+statSync(new URL(n,pasta)).size,0)
  expect(bytes).toBeLessThanOrEqual(25_000_000)
  const loader=vi.spyOn(TextureLoader.prototype,'loadAsync').mockImplementation(async url=>{
    const jpg=readFileSync(new URL('../public'+url,import.meta.url))
    expect(jpg.readUInt16BE(0)).toBe(0xffd8)
    return new Texture()
  })
  try{
    const mapas=await carregarMateriais({capabilities:{getMaxAnisotropy:()=>8}})
    for(const nome of ['casca','lenho','trilha','relva','areia','rocha','fenda']){
      for(let i=0;i<(nome==='areia'?1:3);i++){
        const mapa=mapas[nome+i].value
        expect(mapa.colorSpace).toBe(i===0?SRGBColorSpace:NoColorSpace)
        expect([mapa.wrapS,mapa.wrapT]).toEqual([RepeatWrapping,RepeatWrapping])
      }
    }
  }finally{loader.mockRestore()}
})

test('o mar preserva a profundidade do leito e o salpico termina onde começou',()=>{
  const cena=new Scene(),tempo={value:0}
  const mundo=paisagem(cena,sementes(42),tempo)
  const {fundo}=mundo.mar.material.uniforms
  const cotas=fundo.value.image.data
  let erro=0
  for(let i=0;i<alturas.length;i++){
    const y=alturas[i]
    if(y>=-10&&y<=2)erro=Math.max(erro,Math.abs(cotas[i]*12/255-10-y))
  }
  expect(erro).toBeLessThan(.024)
  const gotas=cena.children.find(m=>m.isPoints)
  expect(gotas.visible).toBe(false)
  mundo.salpicar(true,1,10)
  tempo.value=.24
  mundo.salpicar(false,2,11)
  expect(gotas.visible).toBe(true)
  expect(gotas.position.toArray()).toEqual([1,0,10])
  tempo.value=1
  mundo.salpicar(false,3,12)
  expect(gotas.visible).toBe(false)
})
