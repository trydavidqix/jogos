import { describe,it,expect } from 'vitest'
import { Batalha,Grade } from '../src/batalha/regras.js'
import { CARGA,atinge } from '../src/batalha/golpes.js'

const origem={x:0,z:0}
describe('Clareira • regras independentes do cenário',()=>{
  it('atualiza as células negativas e positivas sem deixar contatos antigos',()=>{
    const grade=new Grade(),alvos=[-3.1,-.01,0,1.59,8].map(x=>({x,z:-.05,ativo:true}))
    const perto=()=>{
      const vistos=[]
      grade.visitar(0,0,1,b=>vistos.push(b.x))
      return vistos
    }
    grade.preencher(alvos)
    expect(perto()).toEqual([-.01,0,1.59])
    alvos[1].ativo=false;alvos[2].x=-12
    grade.preencher(alvos)
    expect(perto()).toEqual([1.59])
    grade.preencher([])
    expect(perto()).toEqual([])
  })
  it('distingue arco, volta, linha e alcance do especial',()=>{
    const toca=(id,x,z)=>atinge({id,rumo:Math.PI},x,z)
    expect(toca(0,0,4)).toBe(false)
    expect(toca(1,0,4)).toBe(true)
    expect(toca(2,0,-12)).toBe(true)
    expect(toca(2,8,0)).toBe(false)
    expect(toca(3,14,0)).toBe(true)
    expect(toca(3,24,0)).toBe(false)
  })
  it('segura o especial sem carga, faz o close e anuncia cada centena uma vez',()=>{
    const b=new Batalha()
    b.iniciar(origem,420,310)
    const avisos=new Set(),eventos=[]
    function passo(id){
      b.atualizar(1/60,origem,Math.PI,id)
      eventos.push(...b.eventos)
      if(b.placa)avisos.add(b.placa.n)
    }
    passo(3)
    expect(eventos).toEqual(['carregar'])
    for(let i=0;i<60;i++)passo(i?null:1)
    expect(b.carga).toBe(CARGA)
    const antes=b.total
    passo(3)
    expect(b.foco).toBe(true)
    for(let i=0;i<60;i++)passo(3)
    expect(b.total).toBe(antes)
    for(let i=0;i<340;i++)passo(3)
    expect(b.total).toBe(420)
    expect(b.sequencia).toBe(0)
    expect(b.carga).toBe(0)
    expect([...avisos]).toEqual([100,200,300,400])
    expect(eventos.filter(e=>e==='florada')).toHaveLength(1)
    b.iniciar(origem,320,200)
    expect(b.total).toBe(420)
    expect(b.venceu).toBe(false)
  })
})
