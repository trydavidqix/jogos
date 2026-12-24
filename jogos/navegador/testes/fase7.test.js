import { describe,it,expect } from 'vitest'
import { JogoFase7 } from '../src/fase7/jogo.js'
import { Correio } from '../src/fase7/correio.js'
import { ENTREGAS,DEGRAUS,VAGAS } from '../src/fase7/plano.js'

const frente={z:1,correr:true},f={agir:true},r={repor:true},pulo={saltar:true}
function partida(hz=60){
  const j=new JogoFase7(),v=j.correio,ev=[],avisos=[]
  function faz(seg,e={},ate=()=>false){
    for(let i=0;i<seg*hz&&!ate();i++){
      j.passo(1/hz,e)
      ev.push(...j.eventos)
      const n=j.batalha.placa?.n
      if(n&&avisos.at(-1)!==n)avisos.push(n)
    }
  }
  const toque=e=>faz(1/hz,e)
  const dirigir=s=>{
    for(let k=0;k<8&&v.s<s;k++){
      faz(2,{corda:true})
      faz(15,frente,()=>v.s>=s||v.corda<=.05)
    }
    expect(v.s).toBeGreaterThanOrEqual(s)
  }
  const entrar=()=>{
    faz(3,frente,()=>j.mov.pos.z<3.25)
    faz(.6);toque(f)
    expect(j.modo).toBe('correio')
  }
  const pula=()=>{toque(pulo);faz(.72)}
  return {j,v,ev,avisos,faz,toque,dirigir,entrar,pula}
}

describe('Fase 7 • a chuva e a semente',()=>{
  it.each([30,60,120])('do arco ao arco só por comandos a %i Hz',hz=>{
    const {j,v,ev,avisos,faz,toque,dirigir,entrar,pula}=partida(hz)
    toque(f);expect(j.modo).toBe('chegada')
    entrar();dirigir(106)
    expect(v.entregues).toBe(3)
    expect(j.pequeno).toBe(true)
    for(const degrau of DEGRAUS){
      toque(f);pula()
      expect(j.mov.pos).toMatchObject({x:degrau.x,y:degrau.y,z:degrau.z})
    }
    toque(f);expect(j.modo).toBe('ponte')
    faz(7,frente,()=>j.naArena);faz(.5)
    for(let i=0;i<3;i++){
      const b=j.batalha
      expect(j.modo).toBe('batalha')
      expect(b.bichos).toHaveLength(VAGAS[i])
      faz(12,{golpe:1},()=>b.carga===80&&!b.ataque)
      faz(9,{golpe:3},()=>j.modo==='cervo')
      expect(j.modo).toBe('cervo')
      expect(avisos.at(-1)).toBe(Math.floor(b.total/100)*100)
      faz(3,{},()=>j.cervo.fase==='baixo')
      faz(.25)
      toque(pulo)
      faz(.72,{segurarSalto:false})
      if(i===0&&hz===120)toque(r)
      faz(1.25)
      expect(j.pisadas).toBe(i+1)
    }
    expect(j.modo).toBe('arco')
    toque(f);expect(j.terminada).toBe(false)
    faz(9,frente);toque(f);toque(f)
    expect(j.terminada).toBe(true)
    for(const n of ['solta','fim','ponte'])expect(ev.filter(e=>e===n)).toHaveLength(1)
    for(const n of ['entrega','empurrao','florada','pisada'])expect(ev.filter(e=>e===n)).toHaveLength(3)
  })
  it('sem corda para, perde caixa na curva, recolhe, recua e retorna sem dobrar entrega',()=>{
    const {v,ev,faz,toque,entrar,dirigir}=partida()
    entrar();faz(2,frente);expect(v.s).toBe(0)
    faz(2,{corda:true});faz(3,{x:1,z:1})
    expect(v.caiu).toBe(true)
    const s=v.s
    toque(f);faz(1,{z:-1})
    expect(v.s).toBeLessThan(s);expect(ev).toContain('recolher')
    toque(r);dirigir(45);toque(r);expect(v.s).toBe(ENTREGAS[0])
    dirigir(106);expect(ev.filter(e=>e==='entrega')).toHaveLength(3)
  })
  it('água, lama e peso reduzem a velocidade com o mesmo acelerador',()=>{
    function medir(s,n){
      const v=new Correio()
      v.corda=1;v.s=s;v.entregues=n
      for(let i=0;i<45;i++)v.passo(1/60,{z:1},[])
      return v.v
    }
    expect(medir(20,0)).toBeLessThan(medir(10,0))
    expect(medir(10,0)).toBeLessThan(medir(1,0))
    expect(medir(1,0)).toBeLessThan(medir(69,2))
  })
  it('volta ao cogumelo, repete o aviso perdido e permite se esquivar do próximo',()=>{
    const {j,ev,faz,toque,entrar,dirigir,pula}=partida()
    entrar();dirigir(106);pula()
    toque(pulo);faz(.95,{x:1})
    expect(j.quedas).toBe(1);expect(j.degrau).toBe(1)
    toque(r)
    for(let i=1;i<5;i++)pula()
    toque(f);toque(r)
    faz(7,frente,()=>j.naArena)
    faz(15,{golpe:1},()=>j.modo==='cervo')
    faz(8.1)
    expect(ev.filter(n=>n==='aviso').length).toBeGreaterThan(1)
    toque(r)
    const antes=ev.filter(n=>n==='empurrao').length
    faz(.58,{x:1});faz(2)
    expect(ev.filter(n=>n==='empurrao')).toHaveLength(antes)
    expect(j.cervo.fase).toBe('baixo')
    expect(j.pisadas).toBe(0)
  })
})
