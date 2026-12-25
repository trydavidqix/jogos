import {describe,expect,it} from 'vitest'
import {Travessia} from '../src/sistemas/travessia.js'
import {VooFalcao,ROCAR,RASANTE} from '../src/formas/voo.js'
import {teto} from '../src/sistemas/asa.js'

const nada={x:0,z:0}
function soltar(x,y,z,rumo){
  const m=new Travessia(),v=new VooFalcao()
  Object.assign(m.pos,{x,y,z});Object.assign(m.fisica,m.pos);Object.assign(m.publicada,m.pos)
  m.angulo=rumo;m.noChao=false
  expect(v.ligar(m,{velocidade:8,subida:0,rumo})).toBe(true)
  return {m,v}
}
const voar=(o,s,e,cada)=>{for(let i=0;i<s*60;i++){o.v.passo(o.m,typeof e==='function'?e(o):e,1/60);cada?.(o)}}

describe('voo rasante do falcão',()=>{
  it('mergulha, assenta junto à água sem lhe tocar e ganha velocidade',()=>{
    const o=soltar(14,14,20,-Math.PI/2)
    let menor=99,maior=0
    voar(o,2.8,{x:0,z:-1},({m,v})=>{menor=Math.min(menor,m.pos.y);maior=Math.max(maior,v.velocidade)})
    expect(menor).toBeGreaterThanOrEqual(ROCAR-.001)
    expect(o.m.pos.y).toBeLessThan(RASANTE)
    expect(maior).toBeGreaterThan(12)
    expect(o.v.sobreMar).toBe(true)
    expect(o.v.rasante).toBeGreaterThan(.4)
  })
  it('subir gasta velocidade e voar alto não dá o empurrão do mar',()=>{
    const o=soltar(14,1,20,-Math.PI/2)
    voar(o,2,{x:0,z:-1});const baixo=o.v.velocidade
    voar(o,2,{x:0,z:1})
    expect(o.m.pos.y).toBeGreaterThan(8)
    expect(o.v.velocidade).toBeLessThan(baixo-2)
    expect(o.v.rasante).toBeLessThan(.4)
  })
  it('nunca entra na rocha, no chão nem sai do mapa, em 24 rumos a mergulhar',()=>{
    for(let i=0;i<24;i++){
      const o=soltar(0,12,30,i*Math.PI/12)
      voar(o,14,{x:i%3?0:.4,z:-1},({m})=>{
        const {x,y,z}=m.pos
        expect(y).toBeGreaterThanOrEqual(Math.max(m.piso(x,z)??0,0)-.05)
        expect(y).toBeGreaterThanOrEqual(teto(x,z)-.05)
        expect(Math.hypot(x,(z+27)*.94)).toBeLessThan(66)
      })
    }
  })
  it('pousa a andar no Porto com Shift e volta a menino',()=>{
    const o=soltar(0,7,14,Math.PI)
    voar(o,8,{...nada,correr:true})
    expect(o.v.ativo).toBe(false)
    expect(o.m.noChao).toBe(true)
    expect(o.m.pos.y).toBeCloseTo(o.m.piso(o.m.pos.x,o.m.pos.z),2)
  })
  it('largar no ar devolve a queda à física do menino, sem salto de lugar',()=>{
    const o=soltar(-12,9,34,Math.PI/2)
    voar(o,.5,nada)
    const antes={...o.m.pos}
    expect(o.v.largar(o.m)).toBe(true)
    o.m.passo(1/60,nada,0)
    expect(Math.hypot(o.m.pos.x-antes.x,o.m.pos.y-antes.y,o.m.pos.z-antes.z)).toBeLessThan(.4)
    for(let i=0;i<180;i++)o.m.passo(1/60,nada,0)
    expect(o.m.nadando).toBe(true)
  })
  it('não larga por cima de um telhado ou montanha',()=>{
    const o=soltar(0,20,-63,0)
    expect(o.v.largar(o.m)).toBe(false)
    expect(o.v.ativo).toBe(true)
  })
})
describe('golfinho',()=>{
  function saltar(vezes,mar){
    const m=new Travessia()
    m.mergulharEm({x:0,z:36,profundidade:.2},{x:0,z:0});m.nadoVezes=vezes;m.saltoMar=mar
    let alto=-9,v=0
    for(let i=0;i<300;i++){
      m.agil.folego=1
      m.passo(1/60,{x:0,z:0,...(i<230?{z:-1}:{z:-1}),arranque:true,correr:false,saltar:i===200,segurarSalto:i>=200},0)
      v=Math.max(v,m.velocidade);alto=Math.max(alto,m.pos.y)
    }
    return {alto,v}
  }
  it('nada mais depressa e salta mais alto do que o menino',()=>{
    const menino=saltar(1,1),golfinho=saltar(1.62,1.13)
    expect(golfinho.v).toBeGreaterThan(menino.v*1.35)
    expect(golfinho.alto).toBeGreaterThan(menino.alto+.15)
    expect(golfinho.alto).toBeGreaterThan(.95)
  })
})
describe('filas de penas',()=>{
  // Um piloto simples que só olha para a pena seguinte, com os comandos do jogo.
  it('cada fila se faz numa passada, a mergulhar de 12 m',async()=>{
    const {MARCAS}=await import('../src/formas/lugares.js')
    for(const {id,penas} of MARCAS.filter(m=>m.penas)){
      const [a,b]=penas,rumo=Math.atan2(b.x-a.x,b.z-a.z)
      const o=soltar(a.x-Math.sin(rumo)*16,9,a.z-Math.cos(rumo)*16,rumo)
      let n=0,teto=0
      voar(o,9,({m,v})=>{
        const p=penas[Math.min(n,7)],d=Math.atan2(p.x-m.pos.x,p.z-m.pos.z)-v.rumo
        return {x:n>7?0:Math.max(-1,Math.min(1,-2.5*Math.atan2(Math.sin(d),Math.cos(d)))),z:-1}
      },({m})=>{
        if(n<8&&Math.hypot(m.pos.x-penas[n].x,m.pos.y-penas[n].y,m.pos.z-penas[n].z)<1.3)n++
        if(n>0&&n<8)teto=Math.max(teto,m.pos.y)
      })
      expect([id,n]).toEqual([id,8])
      expect(teto).toBeLessThan(3)
    }
  })
})
describe('as marcas com a física verdadeira',()=>{
  const memoria=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}}
  const estado=(m,v)=>({...m.pos,noChao:m.noChao,nadando:m.nadando||m.agil.modo==='golfinho',voando:!!v?.ativo,velocidade:v?.velocidade??m.velocidade})
  it('o golfinho atravessa os três arcos a saltar',async()=>{
    const {Formas,MARCAS}=await import('../src/formas/regras.js')
    for(const a of MARCAS.filter(m=>m.forma==='golfinho')){
      let feito=false
      // Um dos dois lados basta: a criança escolhe de onde vem.
      for(const s of [-1,1]){
        const f=new Formas(memoria()),m=new Travessia(),ux=Math.sin(a.giro)*s,uz=Math.cos(a.giro)*s
        m.mergulharEm({x:a.x-ux*8,z:a.z-uz*8,profundidade:.1},{x:0,z:0})
        m.angulo=Math.atan2(ux,uz);m.nadoVezes=1.62;m.saltoMar=1.13
        expect(f.trocar(estado(m)).forma).toBe('golfinho')
        for(let i=0;i<150;i++){
          m.agil.folego=1
          const d=(a.x-m.pos.x)*ux+(a.z-m.pos.z)*uz
          m.passo(1/60,{x:0,z:1,arranque:true,saltar:d<2&&m.nadando&&d>0,segurarSalto:d<2},Math.atan2(-ux,-uz))
          f.passo(1/60,estado(m))
        }
        if(f.feitas.has(a.id))feito=true
      }
      expect([a.id,feito]).toEqual([a.id,true])
    }
  })
  it('o falcão cumpre as três filas pelas regras do jogo e não conta se passar alto',async()=>{
    const {Formas,MARCAS}=await import('../src/formas/regras.js')
    for(const [alto,conta] of [[false,true],[true,false]]){
      const f=new Formas(memoria())
      for(const {penas} of MARCAS.filter(m=>m.penas)){
        const [a,b]=penas,rumo=Math.atan2(b.x-a.x,b.z-a.z)
        const o=soltar(a.x-Math.sin(rumo)*16,9,a.z-Math.cos(rumo)*16,rumo)
        f.soltar();f.trocar(estado(o.m,o.v))
        let n=0
        voar(o,9,({m,v})=>{
          while(n<7&&(penas[n].x-m.pos.x)*Math.sin(rumo)+(penas[n].z-m.pos.z)*Math.cos(rumo)<0)n++
          const p=penas[n],d=Math.atan2(p.x-m.pos.x,p.z-m.pos.z)-v.rumo
          return {x:n>6?0:Math.max(-1,Math.min(1,-2.5*Math.atan2(Math.sin(d),Math.cos(d)))),z:alto&&m.pos.y<6?1:alto?0:-1}
        },({m,v})=>f.passo(1/60,estado(m,v)))
      }
      expect(f.feitas.size).toBe(conta?3:0)
    }
  })
  it('chega-se à beira das pedras e dos cheiros sem a pedra travar o golpe',async()=>{
    const {Formas,MARCAS}=await import('../src/formas/regras.js')
    for(const a of MARCAS.filter(m=>m.forma==='urso')){
      const f=new Formas(memoria());f.forma='urso'
      let livres=0
      for(let i=0;i<16;i++){
        const x=a.x+1.2*Math.sin(i*Math.PI/8),z=a.z+1.2*Math.cos(i*Math.PI/8),m=new Travessia(),y=m.piso(x,z)
        if(y==null||Math.abs(y-a.y)>.8)continue
        if(f.agir({x,y,z,noChao:true}).usou)livres++
        if(f.feitas.has(a.id))break
      }
      expect(livres).toBe(3)
    }
  })
})
