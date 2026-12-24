import {it,expect} from 'vitest'
import * as T from 'three'
import {criarPecas} from '../src/fase8/pecas.js'
import {mesa,colocar,completo,avaliar,raio,angulo,lotes} from '../src/fase8/oficina.js'
import {ponto,Corrida} from '../src/fase8/corrida.js'
import {mudarCalmo} from '../src/conforto/regras.js'
import {padrao,preferencias} from '../src/conforto/regras.js'
import {Viagem,retomar} from '../src/fase8/viagem.js'
import {JogoFase8} from '../src/fase8/jogo.js'
import {opcoes} from '../src/fase8/oficina.js'
function simular(perfil,semente=84){
  let p=padrao(); p.iniciado=true
  let v=new Viagem(new JogoFase8(),p,462010),seed=semente,s=0,pico=0,voltou=false
  for(const id of [0,1,2,3]){
    v.escolher(id)
    for(let i=0;i<2000&&!v.pronta(id);i++){
      if(id===1&&i===4&&perfil==='retoma'){
        let d=JSON.parse(JSON.stringify(v.estado()))
        p=preferencias(JSON.parse(JSON.stringify(p)));v=new Viagem(new JogoFase8(),p)
        if(!retomar(v,d))throw Error('retomar')
        voltou=true
      }
      const dt={acerta:1.65,repete:5.3,acaso:.86,retoma:4.2}[perfil]
      s+=dt;v.tempo(dt)
      if(v.tela==='ajuda'){
        if(perfil==='repete'){v.ajuda();s+=4}
        else v.tela='mesa'
        continue
      }
      const m=v.mesa,a=v.atual.a,f=opcoes(m)
      const errado=m.opcoes.findIndex((_,k)=>!f.includes(k))
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      v.jogar(perfil==='acaso'?Math.floor(seed/4294967296*m.opcoes.length):perfil==='repete'&&a.falhas<2&&errado>=0?errado:f[0])
      pico=Math.max(pico,a.pico)
    }
    if(!v.pronta(id))throw Error('trava '+id)
  }
  return {degrau:p.pistas.pensamento.degrau,pico,segundos:Math.round(s),voltou}
}

it('os quatro perfis chegam ao fim sem pular mesa',()=>{
  const [a,b,c,d]=['acerta','repete','acaso','retoma'].map(perfil=>simular(perfil))
  expect(a.degrau).toBe(5);expect(b.degrau).toBe(1)
  expect(c.pico).toBeLessThanOrEqual(6)
  expect(c.segundos).toBeGreaterThan(Math.max(a.segundos,b.segundos))
  expect(d.voltou).toBe(true)
  for(let i=1;i<=100;i++){
    const aleatorio=simular('acaso',i)
    expect(aleatorio.segundos).toBeGreaterThan(Math.max(a.segundos,b.segundos))
    expect(aleatorio.pico).toBeLessThanOrEqual(6)
  }
})
it('os cinco graus têm saída para os dois caminhos e conservam as peças certas',()=>{
  for(let n=1;n<=5;n++)for(let id=0;id<4;id++)for(let seed=0;seed<25;seed++)for(let k=0;k<lotes(n);k++){
    const m=mesa(id,n,seed,k)
    while(!completo(m)){
      const op=opcoes(m)
      if(!op.length)throw Error([id,n,seed,k])
      const f=m.feitas.length
      const errada=m.opcoes.findIndex((o,i)=>avaliar(m,i))
      if(errada>=0){
        colocar(m,errada)
        if(m.feitas.length!==f||!m.pista)throw Error('pista')
      }
      colocar(m,op[(seed+k)%op.length])
    }
  }
})
it('os eixos engrenam sem escorregar, o topo do martelo coincide com o salto',()=>{
  const f=criarPecas(T),b=f.brasa()
  const m=mesa(0,5,21)
  let ant=m.inicio
  for(const [i,d] of m.alvo.entries()){
    expect(m.eixos[i+1]-m.eixos[i]).toBeCloseTo(raio(ant)+f.engrenagem(d).raio)
    expect(angulo(ant,i,2)*ant+angulo(d,i+1,2)*d).toBeCloseTo(Math.PI)
    ant=d
  }
  for(const t of [0,.45,1.87,4]){
    b.atualizar(t,.02,{fase:'preso',t:.5})
    b.grupo.updateMatrixWorld()
    const topo=new T.Box3().setFromObject(b.grupo.getObjectByName('brasa-martelo-cabeca'),true)
    expect(topo.max.y).toBeCloseTo(1.14);expect(topo.min.y).toBeCloseTo(0)
    expect(topo.getCenter(new T.Vector3()).z).toBeCloseTo(5.55)
  }
})
it('pista sem buracos, impulso e laço, sem teleporte dos rivais, até em último',()=>{
  const r=new Corrida([1,0,-1,1],5),ev=[]
  for(const b of r.p.trechos.slice(1)){
    const a=ponto(r.p,b.s-.0001),c=ponto(r.p,b.s)
    expect(Math.hypot(a.x-c.x,a.y-c.y,a.z-c.z)).toBeLessThan(.001)
  }
  for(let i=0;i<8000&&!r.fim;i++){
    const antes=r.carros.map(c=>c.s)
    r.passo(.03,{z:i<80?1:0},ev)
    r.carros.forEach((c,k)=>{if(c.s-antes[k]>.24||c.s<antes[k])throw Error('salto')})
  }
  expect(r.fim).toBe(true);expect(r.lugar).toBe(4)
  expect(ev).toEqual(expect.arrayContaining(['fole','mola','pouso']))
})
it.each(['passeio','aventura','desafio'])('arco a arco por entradas em %s',ritmo=>{
  const p=padrao();p.iniciado=true;p.combate=p.pensamento=ritmo
  if(ritmo==='passeio')mudarCalmo(p,true)
  let v=new Viagem(new JogoFase8(),p,42)
  const passo=(e={})=>{v.tempo(1/40);v.passo(1/40,e)}
  const andar=ate=>{for(let k=0;k<1600&&v.j.mov.pos.z>ate;k++)passo({z:1,correr:true})}
  const resolver=()=>{
    for(let i=0;i<2000&&v.tela;i++){
      if(v.tela==='mesa'){v.tempo(.5);v.jogar(opcoes(v.mesa)[0])}
      else if(v.tela==='feito')v.seguir()
      else if(v.tela==='capitulo')v.tela=''
      else throw Error(v.tela)
    }
  }
  andar(3);passo({agir:true});resolver()
  andar(-3);passo({agir:true});resolver()
  expect(v.j.modo).toBe('corrida')
  for(let i=0;i<900;i++)passo({z:1})
  const d=JSON.parse(JSON.stringify(v.estado()))
  v=new Viagem(new JogoFase8(),p)
  expect(retomar(v,d)).toBe(true)
  for(let i=0;i<120;i++)passo()
  expect(v.j.rali.eu.s).toBe(d.corrida.carros[0].s)
  expect(v.j.rali.carros).toEqual(d.corrida.carros)
  for(let i=0;i<20000&&v.j.modo==='corrida';i++)passo({z:1})
  passo({agir:true});v.escolher(3);resolver()
  andar(-25.5)
  const j=v.j,b=j.batalha
  expect(j.modo).toBe('batalha')
  if(p.calmo)expect(b.bichos.length).toBeLessThanOrEqual(60)
  for(let i=0;i<2500&&j.modo==='batalha';i++)passo({golpe:b.carga===80?3:b.proximo})
  expect(j.modo).toBe('brasa')
  for(let i=0;i<1800&&j.modo==='brasa';i++)passo({saltar:j.brasa.fase==='preso'&&j.mov.noChao})
  expect(j.pisadas).toBe(3)
  andar(-46);for(let i=0;i<140;i++)passo()
  passo({agir:true});expect(j.terminada).toBe(true)
})

it('nenhum rival troca de faixa num quadro ou atravessa outro carro',()=>{
  for(let n=1;n<=5;n++){
    const r=new Corrida([1,0,-1,1,-1,1,1,0],n)
    for(let i=0;i<12000&&!r.fim;i++){
      const lados=r.carros.map(c=>c.faixa)
      r.passo(1/60,{z:1,x:Math.sin(i*.02)},[])
      r.carros.forEach((c,k)=>{
        if(Math.abs(c.faixa-lados[k])>.04)throw Error('mudança brusca')
        for(const o of r.carros.slice(k+1)){
          if(!c.concluiu&&!o.concluiu&&Math.abs(c.s-o.s)<.879&&Math.abs(c.faixa-o.faixa)<.517)
            throw Error('sobreposição')
        }
      })
    }
    expect(r.fim).toBe(true)
  }
})

it('preserva a rodada em andamento sem preencher a resposta nem perder peças',()=>{
  const p=padrao();p.iniciado=true
  const v=new Viagem(new JogoFase8(),p,982)
  v.escolher(0)
  v.jogar(opcoes(v.mesa)[0]);v.tempo(1)
  const feitas=[...v.mesa.feitas]
  const erro=v.mesa.opcoes.findIndex((_,i)=>!opcoes(v.mesa).includes(i))
  v.jogar(erro);v.tempo(1);v.jogar(erro);v.tempo(2)
  expect(v.tela).toBe('ajuda')
  expect(v.mesa.pista).toBeTruthy()
  v.ajuda()
  expect(v.mesa.feitas).toEqual(feitas)
  expect(v.rodadas).toBe(1)
  const w=new Viagem(new JogoFase8(),p)
  expect(retomar(w,JSON.parse(JSON.stringify(v.estado())))).toBe(true)
  expect(w.rodadas).toBe(1)
  expect(w.mesa.feitas).toEqual(feitas)
  w.ajuda();w.ajuda()
  expect(w.mesa.feitas.length).toBe(2)
  expect(w.pronta(0)).toBe(false)
})
