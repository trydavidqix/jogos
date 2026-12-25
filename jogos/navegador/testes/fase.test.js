import {test,expect} from 'vitest'
import {Travessia} from '../src/sistemas/travessia.js'
import {Fase} from '../src/campanha/fase.js'
import {Voo} from '../src/sistemas/asa.js'
import {cavernas,portas,perolas,santuario,vigilia,lanternas,lancamento,travessiaFlutuante,praiaLua,trilhaLua,ilhas} from '../src/mapa/lugares.js'
import {bloqueioMar,terreno,centro} from '../src/mapa/relevo.js'
import {galeriaNatural} from '../src/mapa/abismo.js'

const semDisco={getItem(){},setItem(){}}
function preparar(i=0){
  const m=new Travessia(),f=new Fase(semDisco)
  m.mergulharEm(portas[i],{x:0,z:0})
  return {m,f}
}
function nadar(m,f,segundos,e={},fps=60){
  for(let i=0;i<segundos*fps;i++){
    m.passo(1/fps,e);f.passo(m,false)
    expect(bloqueioMar(m.pos.x,m.pos.y,m.pos.z)).toBe(false)
    expect(m.pos.y).toBeGreaterThan(terreno(m.pos.x,m.pos.z))
  }
}

test.each([30,60,120])('a rota oriental liga as duas pérolas à guardiã a %i FPS',fps=>{
  const {m,f}=preparar()
  nadar(m,f,13.8,{z:1,correr:true},fps)
  expect(f.tem('perola0')&&f.tem('perola1')).toBe(true)
  expect(f.acao(m,false)).toBe('pulso')
  expect(m.pos.z).toBeLessThan(-39)
})

test.each([30,60,120])('da Catedral ao farol por nado e caminhada, sem o portal, a %i FPS',fps=>{
  const {m,f}=preparar()
  function manter(e,s){
    for(let i=0;i<Math.round(s*fps);i++)m.passo(1/fps,e)
  }
  function seguir({x,z},raio=.32){
    for(let i=0;i<fps*14;i++){
      const dx=x-m.pos.x,dz=m.pos.z-z,d=Math.hypot(dx,dz)
      if(d<raio)break
      m.passo(1/fps,{x:dx/d,z:dz/d,correr:true})
    }
    manter({},1.3)
    expect(Math.hypot(x-m.pos.x,z-m.pos.z)).toBeLessThan(.45)
    expect(m.quedas).toBe(0)
  }
  nadar(m,f,13.8,{z:1,correr:true},fps)
  f.marcar('guardia')
  manter({segurarSalto:true},3.1)
  seguir({x:praiaLua.x,z:praiaLua.z+4},1.3)
  expect(f.objetivo(m)[1]).toBe(praiaLua)
  seguir(praiaLua,.35)
  expect(m.nadando).toBe(false)
  expect(f.objetivo(m)[1]).toBe(trilhaLua)
  seguir(trilhaLua)
  seguir({x:ilhas[4][0],z:ilhas[4][1]})
  seguir(vigilia)
  expect(m.noChao).toBe(true)
})

test('a cabeça não entra no barranco sob a ponte da Enseada',()=>{
  const m=new Travessia()
  m.mergulharEm({x:7,z:-46,profundidade:0},vigilia)
  for(let i=0;i<150;i++)m.passo(1/60,{x:-.7,z:.7,correr:true})
  expect(m.nadando).toBe(true)
  expect(terreno(m.pos.x-.42,m.pos.z-.42)).toBeLessThan(1.05)
  for(let i=0;i<60;i++)m.passo(1/60,{x:.7,z:-.7,correr:true})
  expect(m.pos.z).toBeGreaterThan(-46)
})

test.each([0,1,2])('caverna %i tem duas bocas, teto, piso e laterais sólidos',i=>{
  const c=cavernas[i],{m,f}=preparar(i)
  const geo=galeriaNatural(c)
  expect(geo.attributes.position.array.every(Number.isFinite)).toBe(true)
  geo.dispose()
  const tempo=(portas[i].z-perolas[i].z)/3.95
  nadar(m,f,tempo,{z:1,correr:true})
  expect(f.tem('perola'+i)).toBe(true)
  nadar(m,f,2,{segurarSalto:true})
  expect(m.pos.y).toBeLessThan(-3.65)
  nadar(m,f,2,{mergulhar:true,x:1})
  expect(m.pos.x).toBeLessThan(c.x+5)
  m.mergulharEm(portas[i],{x:0,z:0})
  // Sair pela boca norte e frear no trecho aberto antes da próxima caverna.
  nadar(m,f,(portas[i].z-c.fim+2.6)/3.95,{z:1,correr:true})
  expect(m.pos.z).toBeLessThan(c.fim)
  nadar(m,f,3,{segurarSalto:true})
  expect(m.imersao).toBe(0)
})

test('nenhum atalho pula os requisitos do farol e o progresso persiste',()=>{
  let salvo='inválido'
  const dados={getItem:()=>salvo,setItem:(_,s)=>salvo=s}
  const f=new Fase(dados),m=new Travessia()
  f.usar('farol',m)
  expect(f.completa).toBe(false)
  m.mergulharEm({...santuario,profundidade:6.2},vigilia)
  for(const id of ['cristal1','cristal2','templo','perola0','perola1'])f.marcar(id)
  expect(f.acao(m,false)).toBe('pulso')
  for(let i=0;i<3;i++){
    m.tempo=2*Math.PI*(i+1)/(1.75+i*.42)
    f.usar('pulso',m)
  }
  expect(f.acao(m,false)).toBe('saida')
  m.mudarArea(null,vigilia,Math.PI)
  expect(f.acao(m,false)).toBeUndefined()
  f.marcar('cristal0');f.usar(f.acao(m,false),m)
  expect(new Fase(dados).selos).toBe(8)
  expect(new Fase(dados).completa).toBe(true)
})

test.each([-.6,-.001,0,.6])('a proteção do moinho mantém livre a saída da corrida em x=%f',x=>{
  const m=new Travessia(),v=new Voo(),f=new Fase(semDisco)
  m.mudarArea(null,{x,z:-31},Math.PI)
  m.noChao=false;m.pos.y=13;m.vy=-2
  expect(v.ligar(m)).toBe(true)
  for(let i=0;i<230;i++){
    v.passo(m,{x:0,z:0},1/60)
    f.passo(m,v.ativo)
  }
  expect(f.tem('prova3')).toBe(true)
})
test('lanternas em ordem, arremesso no centro e aros do moinho',()=>{
  const f=new Fase(semDisco),m=new Travessia()
  for(const [x,z] of lanternas){m.mudarArea(null,{x,z},0);f.passo(m,false)}
  m.mudarArea(null,lancamento,0)
  f.usar(f.acao(m,false),m);f.usar(f.acao(m,false),m)
  m.tempo=1;f.passo(m,false)
  expect(f.medalhas).toBe(2)
  m.mudarArea(null,{x:0,z:-30},Math.PI)
  const v=new Voo()
  m.noChao=false;m.pos.y=13;m.vy=-2
  expect(v.ligar(m)).toBe(true)
  for(let i=0;i<280;i++){v.passo(m,{x:0,z:0},1/60);f.passo(m,v.ativo)}
  expect(f.tem('prova3')).toBe(true)
})
test.each([23.55,23.916,24,24.45])('a volta a nado da pista do Jardim não prende na areia em x=%f',x=>{
  const m=new Travessia()
  m.mergulharEm({x,z:4.29,profundidade:0},{x:0,z:0})
  for(let i=0;i<270&&m.pos.z> -7.6;i++)m.passo(1/60,{x:0,z:1,correr:true})
  expect(m.pos.z).toBeLessThan(-7.59)
  expect(m.noChao).toBe(true)
  expect(m.quedas).toBe(0)
})
test.each([1.95,3.2,5.6])('as cinco plataformas do Jardim são alcançáveis a %i m/s',vel=>{
  const m=new Travessia(),f=new Fase(semDisco)
  m.mudarArea(null,{x:24,z:-7.1},0)
  m.correr=vel;m.andar=vel*.4
  for(let i=0;i<550&&!m.nadando&&!f.tem('prova2');i++){
    const p=travessiaFlutuante[f.saltos],dx=centro(p,m.tempo+.69)-m.pos.x,dz=m.pos.z-p.z
    const dist=Math.hypot(dx,dz)
    m.passo(1/60,{x:dx/dist,z:dz/dist,correr:true,segurarSalto:true,saltar:m.noChao&&dist<(vel<2?1.69:2.24)})
    f.passo(m,false)
  }
  expect(f.saltos).toBe(5)
})
