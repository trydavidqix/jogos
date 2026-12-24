import {test,expect} from 'vitest'
import {Travessia} from '../src/sistemas/travessia.js'
import {Confronto,Jornada,dorso} from '../src/campanha/confronto.js'
import {regioes,saltos} from '../src/mapa/lugares.js'
import {VISUAL} from '../src/heroi/heroi.js'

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

test.each([0,1,2,3])('Forte da Ressaca • contato lateral com o alvo %i',alvo=>{
  const {c,m,o}=partida(0,alvo)
  // Corre contra o corpo mesmo com escudo e os comandos antigos.
  for(let n=0;n<60&&!m.emRecuo;n++){
    const e={z:1,correr:true,defender:true,atacar:true,acenar:true}
    m.passo(1/60,e)
    c.passo(m,1/60,e)
  }
  expect(c.vida).toBe(5)
  expect(o.vida).toBe(o.max)
  expect(c.escudo).toBeGreaterThan(0)
  expect(m.emRecuo).toBe(true)
  expect(m.vz).toBeGreaterThan(0)
  expect(m.vy).toBeGreaterThan(0)
  expect(m.saltos).toBe(0)
  for(let n=0;n<35;n++){
    m.passo(1/60,{segurarSalto:false})
    c.passo(m,1/60,{atacar:true})
  }
  expect(m.emRecuo).toBe(false)
  expect(c.vida).toBe(5)
  expect(o.vida).toBe(o.max)
})

test.each([30,60,120])('a proteção evita dano repetido e acaba após o recuo a %i FPS',fps=>{
  const {c,m,o}=partida(0,0)
  o.fase='atordoado';o.relogio=4
  let primeiro,segundo
  for(let n=0;n<3*fps;n++){
    const e={z:Math.max(-1,Math.min(1,(m.pos.z-o.z)*2)),correr:true,segurarSalto:false}
    m.passo(1/fps,e)
    c.passo(m,1/fps,e)
    if(c.vida===5)primeiro??=n
    if(c.vida===4){segundo=n;break}
  }
  expect((segundo-primeiro)/fps).toBeGreaterThanOrEqual(1.09)
  expect((segundo-primeiro)/fps).toBeLessThan(1.2)
  expect(o.vida).toBe(o.max)
})

test.each([3,-3])('a lateral abaixo do dorso fere com velocidade vertical %i',vy=>{
  const {c,m,o}=partida(0,0)
  Object.assign(m.pos,{x:o.x+.1,y:dorso(o,c.r,0)-.025,z:o.z})
  m.noChao=false;m.vy=vy
  m.passo(1/240,{})
  expect(c.vida).toBe(5)
  expect(o.vida).toBe(o.max)
  expect(c.pisada).toBeUndefined()
  expect(m.vx).toBeGreaterThan(0)
})

test('contato fatal restaura o chefe e devolve ao último altar sem impulso residual',()=>{
  const {c,m,o}=partida(0,3)
  m.seguro=c.r.alta
  c.vida=1;o.vida=2
  for(let n=0;n<30&&c.vida===1;n++)m.passo(1/60,{z:1,correr:true})
  expect(c.vida).toBe(6)
  expect(o.vida).toBe(o.max)
  expect(c.estado).toBe(2)
  expect(m.pos.z).toBeCloseTo(c.r.alta.z,2)
  expect(m.noChao).toBe(true)
  expect(m.emRecuo).toBe(false)
})

test('cair no altar após o contato encerra o recuo e permite atacar no quique',()=>{
  const {c,m,o}=partida(0,1)
  m.mudarArea(c,c.r.baixa,0)
  for(let n=0;n<60&&!m.quique;n++){
    const e={z:m.emRecuo?0:-1,correr:true,segurarSalto:true}
    m.passo(1/60,e)
    c.passo(m,1/60,e)
  }
  expect(c.vida).toBe(5)
  expect(o.vida).toBe(o.max)
  expect(m.quique.elemento).toBe('altar')
  expect(m.emRecuo).toBe(false)
})

test('o voo pode cruzar os pés em queda entre dois quadros',()=>{
  const {c,m,o}=partida(0,0)
  Object.assign(m.fisica,{x:o.x,y:dorso(o,c.r,0)+.01,z:o.z})
  Object.assign(m.pos,m.fisica)
  m.noChao=false;m.vy=-2
  c.passo(m,1/30,{})
  expect(dorso(o,c.r,c.tempo)).toBeGreaterThan(m.fisica.y)
  expect(c.pisar(m,m.fisica.y)).toBe(true)
  expect(c.vida).toBe(6)
})

test('não acerta subindo, de lado, com o chefe bloqueado ou depois da morte',()=>{
  const {c,m,o}=partida(0,0)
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
  expect(c.vida).toBe(5)
  m.voltar()
  c.imunidade=0
  m.noChao=false;m.vy=-3
  Object.assign(m.fisica,{x:c.boss.x,y:dorso(c.boss,c.r,0),z:c.boss.z})
  expect(c.pisar(m,m.fisica.y+.01)).toBe(false)
  expect(c.encostar(m)).toBe(false)
  tocar(0,topo,-3)
  expect(o.vida).toBe(0)
  c.imunidade=0
  m.fisica.y-=.5
  expect(c.encostar(m)).toBe(false)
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
    let altura=0
    for(let i=0;i<130;i++){
      const z=m.quique?0:Math.min(1,Math.max(-1,(m.pos.z-o.z)/.8))
      m.passo(1/60,{z,correr:true,saltar:i===0,segurarSalto:!m.quique||segurar})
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
