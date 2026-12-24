import {describe,it,expect} from 'vitest'
import {Travessia} from '../src/sistemas/travessia.js'
import {partidas} from '../src/mapa/lugares.js'
import {terreno} from '../src/mapa/relevo.js'
import {VISUAL} from '../src/heroi/heroi.js'

const dt=1/60,frente={x:0,z:-1,correr:true}
function campo(h,idade=2,obstaculo=()=>false){
  const m=new Travessia(obstaculo,h)
  Object.assign(m,VISUAL[idade].anda)
  m.seguro={x:0,z:20};m.voltar()
  return m
}
const correr=(m,s,e={})=>{const modos=new Set;for(let i=0;i<s*60;i++){m.passo(dt,{...frente,...e},0);if(m.agil.modo)modos.add(m.agil.modo)}return modos}
const degrau=(alto,de=24,ate=99)=>(x,z)=>z>de&&z<ate?1+alto:1

describe('passar obstáculos',()=>{
  it('passa um muro baixo sem perder a velocidade, em todas as idades',()=>{
    for(const idade of [1,2,3,4]){
      const m=campo(degrau(.45,24,24.35),idade)
      const modos=correr(m,idade===1?3.6:2.4)
      expect(modos.has('passar')).toBe(true)
      expect(m.pos.z).toBeGreaterThan(24.6)
      expect(m.pos.y).toBeCloseTo(1,2)
      expect(m.velocidade).toBeCloseTo(m.correr,1)
    }
  })
  it('sobe para um degrau largo e não atravessa parede alta nem árvore',()=>{
    const m=campo(degrau(.45));correr(m,2);expect(m.pos.y).toBeCloseTo(1.45,2)
    const p=campo(degrau(3));correr(p,2);expect(p.pos.y).toBeCloseTo(1,2);expect(p.pos.z).toBeLessThan(24.05)
    const a=campo(()=>1,2,(x,z)=>z>24&&z<24.5);expect(correr(a,2).size).toBe(0);expect(a.pos.z).toBeLessThan(24.05)
  })
})
describe('escalar',()=>{
  const saltar=(alto,segurar=true,h=degrau(alto))=>{
    const m=campo(h);correr(m,1.35)
    m.passo(dt,{...frente,saltar:true,segurarSalto:true},0)
    return {m,modos:correr(m,1.6,{segurarSalto:segurar})}
  }
  it('agarra a beira que o salto sozinho não alcança',()=>{
    const {m,modos}=saltar(1.7)
    expect(modos.has('trepar')).toBe(true)
    expect(m.noChao).toBe(true)
    expect(m.pos.y).toBeCloseTo(2.7,2)
  })
  it('não agarra sem segurar o salto, nem acima do braço, nem numa encosta',()=>{
    expect(saltar(1.7,false).modos.has('trepar')).toBe(false)
    expect(saltar(2.6).modos.has('trepar')).toBe(false)
    expect(saltar(0,true,(x,z)=>z>24?1+(z-24)*2.4:1).modos.has('trepar')).toBe(false)
  })
})
describe('água',()=>{
  const mar=()=>{
    const m=new Travessia();Object.assign(m,VISUAL[2].anda)
    m.mergulharEm({x:-20,z:36,profundidade:0},partidas.get('recife'))
    for(let x=-20;x<8;x++)if(terreno(x,36)>-1.5)throw Error('raso em '+x)
    return m
  }
  const rumo={x:1,z:0}
  const nadar=(m,s,e={})=>{const modos=new Set;for(let i=0;i<s*60;i++){m.passo(dt,{...rumo,...e},0);if(m.agil.modo)modos.add(m.agil.modo)}return modos}
  it('a braçada forte é mais rápida e gasta fôlego',()=>{
    const a=mar(),b=mar();nadar(a,1.2);nadar(b,1.2,{arranque:true})
    expect(b.velocidade).toBeGreaterThan(a.velocidade*1.7)
    expect(b.agil.folego).toBeLessThan(.8)
    expect(a.agil.folego).toBe(1)
  })
  it('o golfinho sai da água, faz arco e volta a entrar sem contar queda',()=>{
    const m=mar();nadar(m,1,{arranque:true})
    const quedas=m.quedas
    m.passo(dt,{...rumo,arranque:true,saltar:true,segurarSalto:true},0)
    expect(m.nadando).toBe(false);expect(m.agil.modo).toBe('golfinho')
    let topo=0
    for(let i=0;i<120&&!m.nadando;i++){m.passo(dt,{...rumo,arranque:true},0);topo=Math.max(topo,m.pos.y)}
    expect(topo).toBeGreaterThan(.6)
    expect(m.nadando).toBe(true)
    expect(m.quedas).toBe(quedas)
    expect(m.agil.modo).toBe(null)
  })
  it('sem a arrancada o Espaço não dispara o golfinho',()=>{
    const m=mar();nadar(m,1)
    expect(nadar(m,.5,{saltar:true,segurarSalto:true}).has('golfinho')).toBe(false)
  })
})
