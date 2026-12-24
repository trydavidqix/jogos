import {describe,it,expect} from 'vitest'
import * as T from 'three'
import {cavernas,ilhas,regioes,recife,santuario} from '../src/mapa/lugares.js'
import {criarPaleta,luzLocal,tingir} from '../src/visual/paletas.js'
import {rotas,pintarRota} from '../src/visual/rotas.js'

describe('cores do mapa',()=>{
  it('restaura a luz e a vista do Porto após sair das rotas e do mar',()=>{
    const p=criarPaleta()
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12
      const sol=new T.Color(0xffdb94)
      if(i%2)tingir(p,rotas[i%8],1)
      else luzLocal(p,new T.Color(),42,0,true)
      expect(luzLocal(p,sol,16*Math.cos(a),16*Math.sin(a))).toBeCloseTo(0)
      for(const cor of Object.values(p))expect(cor.value.w).toBeCloseTo(0)
      expect(sol.getHex()).toBe(0xffdb94)
    }
  })
  it('mantém a cor da pedra ao reduzir a opacidade na ponte',()=>{
    const p=criarPaleta(),sol=new T.Color()
    luzLocal(p,sol,0,-32)
    const cheia=p.pedra.value.clone()
    luzLocal(p,sol,0,-20)
    const parcial=p.pedra.value
    expect(parcial.w).toBeGreaterThan(0)
    expect(parcial.w).toBeLessThan(1)
    expect(parcial.x).toBeCloseTo(cheia.x)
    expect(parcial.z).toBeCloseTo(cheia.z)
  })
  it('distingue as ilhas e galerias submarinas e respeita os túneis espelhados',()=>{
    const p=criarPaleta(),sol=new T.Color()
    function tinta(x,z,mar=false){
      luzLocal(p,sol,x,z,mar)
      const {x:r,y:g,z:b,w}=p.pedra.value
      expect(w).toBeCloseTo(1)
      return new T.Color(r,g,b).getHex()
    }
    const tons=ilhas.slice(1).map(([x,z])=>tinta(x,z))
    tons.push(tinta(recife.x,recife.z),tinta(santuario.x,santuario.z,true))
    for(const c of cavernas)tons.push(tinta(c.x,(c.inicio+c.fim)/2,true))
    expect(new Set(tons).size).toBe(tons.length)
    expect(tinta(25,-24)).toBe(tinta(-25,-24))
  })
  it('reserva uma paleta própria para cada fase',()=>{
    for(const canal of ['pedra','capim','ceu','folha']){
      expect(new Set(rotas.map(t=>t[canal].getHex())).size).toBe(regioes.length)
    }
  })
  it('pinta uma vez, sem acrescentar objetos nem alterar a geometria do piso',()=>{
    for(const r of regioes){
      const cena=new T.Scene()
      cena.background=new T.Color()
      cena.fog=new T.FogExp2(0xffffff,.05)
      const mar=new T.Mesh(new T.PlaneGeometry(),new T.ShaderMaterial({uniforms:{base:{value:new T.Color()},tempo:{value:0}}}))
      const piso=new T.Mesh(new T.PlaneGeometry(),new T.MeshStandardMaterial({vertexColors:true,normalMap:new T.Texture()}))
      piso.geometry.setAttribute('color',new T.Float32BufferAttribute(new Array(12).fill(.25),3))
      const pos=piso.geometry.attributes.position.array.slice()
      cena.add(mar,piso)
      const mapas={paleta:criarPaleta(),exterior:{value:1}}
      pintarRota(cena,r,mapas)
      const cor=piso.geometry.attributes.color.array.slice()
      pintarRota(cena,r,mapas)
      expect(cena.children.length).toBe(2)
      expect(piso.geometry.attributes.color.array).toEqual(cor)
      expect(piso.geometry.attributes.position.array).toEqual(pos)
      expect(mapas.exterior.value).toBe(0)
    }
  })
})
