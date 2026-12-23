import {test,expect} from 'vitest'
import {Travessia} from '../src/travessia.js'
import {Confronto,Jornada,dorso} from '../src/confronto.js'
import {regioes,saltos} from '../src/lugares.js'
import {VISUAL} from '../src/heroi.js'

function partida(i,alvo){
  const dados=new Jornada({getItem(){},setItem(){}})
  dados.vitorias=i
  dados.check=alvo===3?2:alvo===2?1:0
  const c=new Confronto(dados),m=new Travessia(),o=c.todos[alvo]
  m.mudarArea(c,{x:o.x,z:o.z+1.6},Math.PI)
  return {c,m,o}
}

for(const r of regioes)test.each([[1,60],[2,30],[3,60],[4,120]])(r.nome+' • apenas saltos na idade %i a %i FPS',(idade,fps)=>{
  for(let alvo=0;alvo<4;alvo++){
    const {c,m,o}=partida(r.i,alvo)
    Object.assign(m,VISUAL[idade].anda)
    let acertos=0
    for(let n=0;n<10*fps&&o.vida;n++){
      const dx=o.x-m.pos.x,dz=m.pos.z-o.z,d=Math.max(.8,Math.hypot(dx,dz))
      const e={saltar:m.noChao,segurarSalto:true,correr:true,x:dx/d,z:dz/d}
      const vida=o.vida
      m.passo(1/fps,e)
      c.passo(m,1/fps,e)
      if(o.vida<vida){
        expect(o.vida).toBe(o.chefe?Math.max(0,vida-3):0)
        expect(m.vy).toBeGreaterThan(0)
        expect(m.noChao).toBe(false)
        expect(m.quique.elemento).toBe('inimigo')
        acertos++
      }
    }
    expect(o.vida,o.tipo).toBe(0)
    expect(acertos).toBe(o.chefe?Math.ceil(o.max/3):1)
    expect(m.quedas).toBe(0)
    if(o.chefe){
      expect(c.estado).toBe(3)
      expect(c.jornada.vitorias).toBe(r.i+1)
    }
  }
})

test('não acerta subindo, de lado, com o chefe bloqueado ou depois da morte',()=>{
  const {c,m,o}=partida(1,0)
  const topo=dorso(o,c.r,0)
  function tocar(dx,y,vy){
    Object.assign(m.fisica,{x:o.x+dx,y,z:o.z})
    m.noChao=false;m.vy=vy;m.yAntes=y-vy/240
    m.mover(1/240,0,0)
  }
  tocar(0,topo,3)
  tocar(1.2,topo,-3)
  tocar(0,topo-.37,-3)
  expect(o.vida).toBe(o.max)
  Object.assign(m.fisica,{x:c.boss.x,y:dorso(c.boss,c.r,0),z:c.boss.z})
  expect(c.pisar(m,m.fisica.y+.01)).toBe(false)
  tocar(0,topo,-3)
  expect(o.vida).toBe(0)
  expect(c.pisar(m,topo+.01)).toBe(false)
})

test('soltar antes da aterrissagem permite parar no disco, segurar até o ápice dá o impulso completo',()=>{
  const pico=segurar=>{
    const {c,m}=partida(0,0)
    m.mudarArea(c,c.r.baixa,0)
    const y=m.pos.y
    let topo=0
    for(let k=0;k<180;k++){
      m.passo(1/60,{saltar:k===0,segurarSalto:k<30||segurar&&(!m.quique||m.vy>0)})
      if(m.quique)topo=Math.max(topo,m.pos.y-y)
    }
    expect(m.noChao).toBe(true)
    return topo
  }
  expect(pico(false)).toBe(0)
  expect(pico(true)).toBeGreaterThan(2)
})

test('após acertar o mesmo inimigo, segurar o botão eleva o próximo salto',()=>{
  function pico(segurar){
    const {c,m,o}=partida(0,0)
    m.mudarArea(c,o.base,0)
    let altura=0
    for(let i=0;i<130;i++){
      m.passo(1/60,{saltar:i===0,segurarSalto:!m.quique||segurar})
      c.passo(m,1/60,{})
      if(m.quique)altura=Math.max(altura,m.pos.y-m.quique.y)
    }
    expect(o.vida).toBe(0)
    expect(m.saltos).toBe(2)
    return altura
  }
  const curto=pico(false)
  expect(curto).toBeGreaterThan(.6)
  expect(pico(true)).toBeGreaterThan(curto+.8)
})

test('a pedra flutuante aceita um segundo toque na descida e não repete o impulso',()=>{
  const m=new Travessia(),p=saltos[0][0]
  m.mudarArea(null,{x:p.x,z:p.z},0)
  m.pos.y=p.y+1
  m.noChao=false;m.vy=-2;m.coyote=0
  for(let k=0;k<120;k++)m.passo(1/60,{saltar:k===0,segurarSalto:true})
  expect(m.saltos).toBe(1)
  expect(m.quique.elemento).toBe(p)
  expect(m.plataforma).toBe(p)
})
