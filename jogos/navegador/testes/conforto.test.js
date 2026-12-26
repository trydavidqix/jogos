import {describe,it,expect} from 'vitest'
import {padrao,preferencias,combate,mudarCalmo,Pausa} from '../src/conforto/regras.js'
import {tentativa,fechar,falhar,trilha,taxa} from '../src/conforto/ajuste.js'
import {mesa,opcoes,colocar,completa,sorte} from '../src/fase7/trilhas.js'
import {Viagem,retomar} from '../src/fase7/viagem.js'
import {JogoFase7} from '../src/fase7/jogo.js'

describe('Conforto e ritmo',()=>{
  it('valida as escolhas, inclusive na volta do modo calmo',()=>{
    for(const d of [null,42,'?',{combate:'?',efeitos:-3,calmo:'sim',pausa:7,pistas:{combate:{degrau:6}}}])
      expect(preferencias(d)).toEqual(padrao())
    const p=padrao();p.ambiente=54
    mudarCalmo(p,true)
    const q=preferencias(JSON.parse(JSON.stringify(p)))
    expect(q.calmo).toBe(true)
    expect(combate(q,5).quantidade).toBeLessThanOrEqual(60)
    mudarCalmo(q,false)
    expect(q.ambiente).toBe(54)
    expect(q.efeitos).toBe(80)
  })
  it('avisa só em repouso e pode desligar',()=>{
    const r=new Pausa()
    expect(r.passo(1080,20,false)).toBeUndefined()
    expect(r.passo(.1,20,true)).toBe('aviso')
    expect(r.passo(121,20,false)).toBeUndefined()
    expect(r.passo(1,20,true)).toBe('pausa')
    expect(r.passo(2000,0,true)).toBeUndefined()
    expect(r.tempo).toBe(0)
  })
  it('só muda entre desafios de Aventura e separa as duas trilhas',()=>{
    const p=padrao(),t=p.pistas.pensamento
    for(let i=0;i<8;i++)fechar(t,tentativa('aventura',t),10)
    expect(t.degrau).toBe(5)
    expect(p.pistas.combate.degrau).toBe(3)
    const a=tentativa('aventura',t)
    expect(falhar(a)).toBe(false)
    expect(falhar(a)).toBe(true)
    expect(t.degrau).toBe(5)
    fechar(t,a,10);expect(t.degrau).toBe(4)
    for(const modo of ['passeio','desafio'])fechar(t,tentativa(modo,t),10)
    expect(t.degrau).toBe(4)
    expect(taxa(t)).toBeCloseTo(8/9)
  })
  it('pausa a ajuda até a última peça voltar e conserva acertos',()=>{
    const p=padrao();p.iniciado=true
    const v=new Viagem(new JogoFase7(),p,300)
    v.abrir(0)
    v.jogar(opcoes(v.mesa)[0])
    const errado=(opcoes(v.mesa)[0]+1)%v.mesa.opcoes.length
    v.jogar(errado);v.tempo(1);v.jogar(errado);v.tempo(.4)
    expect(v.tela).toBe('mesa')
    v.tempo(.54);expect(v.tela).toBe('mesa')
    v.tempo(.13);expect(v.tela).toBe('ajuda')
    v.ajuda();expect(v.mesa.nivel).toBe(1)
    v.escolher(1);v.escolher(0);expect(v.mesa.feitas).toHaveLength(1)
  })
  it('a pergunta e o destaque não resolvem a mesa',()=>{
    const p=padrao();p.iniciado=true
    const v=new Viagem(new JogoFase7(),p,55)
    v.abrir(0);v.ajuda();v.ajuda();expect(v.mesa.feitas).toHaveLength(0)
    v.ajuda();expect(v.mesa.feitas).toHaveLength(1);expect(completa(v.mesa)).toBe(false)
  })
})
describe('Sete mesas em cinco degraus',()=>{
  it('completa 3.500 variantes sem desfazer uma peça aceita',()=>{
    const r=sorte(21)
    for(let n=1;n<6;n++)for(let id=0;id<7;id++)for(let i=0;i<100;i++){
      const m=mesa(id,n,98232+i,i%3)
      m.ver=false
      while(!completa(m)){
        const o=opcoes(m)
        if(!o.length||m.feitas.length>13)throw Error(JSON.stringify(m))
        colocar(m,o[r(o.length)])
      }
    }
  })
})
// Perfis determinísticos. Os tempos são hipóteses para comparar entradas.
function simular(perfil){
  let p=padrao();p.iniciado=true
  let v=new Viagem(new JogoFase7(),p,462010)
  const r=sorte(84),dados=[],picos=[]
  let total=0,voltou=false
  for(const [g,ids] of [[0,[0,1]],[1,[2]],[2,[3,4]],[3,[5,6]]]){
    for(const i of ids){
      v.grupo=g;v.escolher(i)
      let inicio=total,passo=0
      while(!v.pronta(i)&&passo++<1200){
        if(perfil==='retoma'&&!voltou&&i===3&&passo===4){
          const d=JSON.parse(JSON.stringify(v.estado()))
          p=preferencias(JSON.parse(JSON.stringify(p)))
          v=new Viagem(new JogoFase7(),p)
          if(!retomar(v,d))throw Error('retomada')
          voltou=true
        }
        const {m,a}=v.atual
        const tempo=perfil==='acerta'?1.65:perfil==='acaso'?.86:perfil==='retoma'?4.2:5.3
        total+=tempo
        v.tempo(tempo)
        if(v.tela==='pausa'){v.tela='mesa';continue}
        if(v.tela==='ajuda'){
          if(perfil==='repete'){v.ajuda();total+=4}
          else v.tela='mesa'
          continue
        }
        if(m.ver){m.ver=false;total+=3}
        const certas=opcoes(m)
        if(!certas.length)throw Error('sem caminho')
        const errada=m.opcoes.findIndex((_,k)=>!certas.includes(k))
        const opcao=perfil==='acaso'?r(m.opcoes.length):perfil==='repete'&&a.falhas<2&&errada>=0?errada:certas[0]
        v.jogar(opcao)
      }
      if(!v.pronta(i))throw Error('bloqueio '+i)
      dados.push(Math.round(total-inicio))
      picos.push(v.atual.a.pico)
    }
  }
  return {degrau:p.pistas.pensamento.degrau,pico:Math.max(...picos),segundos:Math.round(total),dados,voltou}
}
it('os quatro percursos resolvem as sete mesas e o acaso não é o mais rápido',()=>{
  const perfis=['acerta','repete','acaso','retoma'].map(simular)
  expect(perfis[2].pico).toBeLessThanOrEqual(6)
  expect(perfis.map(r=>r.dados.length)).toEqual([7,7,7,7])
  expect(perfis[0].degrau).toBe(5)
  expect(perfis[1].degrau).toBe(1)
  expect(perfis[2].segundos).toBeGreaterThan(perfis[0].segundos)
  expect(perfis[3].voltou).toBe(true)
})
it('guarda uma mesa iniciada, sem aceitar estado impossível',()=>{
  const p=padrao();p.iniciado=true
  const v=new Viagem(new JogoFase7(),p,300)
  v.abrir(0);v.jogar(opcoes(v.mesa)[0])
  const d=JSON.parse(JSON.stringify(v.estado()))
  const nova=new Viagem(new JogoFase7(),p)
  expect(retomar(nova,d)).toBe(true)
  expect(nova.mesa.feitas).toEqual(v.mesa.feitas)
  d.mesas[0].m.feitas.push(90)
  expect(retomar(nova,d)).toBe(false)
})
it.each(['passeio','aventura','desafio'])('uma tecla só não vence a onda em %s',ritmo=>{
  const p=padrao();p.iniciado=true;p.combate=ritmo
  const j=new JogoFase7(),v=new Viagem(j,p,72)
  j.mov.colocar({x:0,z:-135});j.onda()
  const b=j.batalha
  expect(b.bichos.length).toBe(ritmo==='passeio'?269:ritmo==='desafio'?571:420)
  for(let i=0;i<320;i++)j.passo(.04,{golpe:0})
  expect(b.venceu).toBe(false)
  const total=b.total
  mudarCalmo(p,true);v.aplicar()
  expect(b.bichos.filter(o=>o.ativo).length).toBeLessThanOrEqual(60)
  expect(b.total).toBe(total)
  for(let i=0;i<800&&!b.venceu;i++)j.passo(.04,{golpe:b.carga===80?3:b.proximo})
  expect(b.venceu).toBe(true)
})
it('a flor aberta converte o próximo golpe por perto',()=>{
  const p=padrao();p.iniciado=true
  const j=new JogoFase7()
  new Viagem(j,p,91)
  j.mov.colocar(j.flor);j.onda()
  for(let i=0;i<20;i++)j.passo(.02,{})
  j.passo(.02,{agir:true})
  expect(j.eventos).toContain('nectar')
  for(let i=0;i<20;i++)j.passo(.02,{golpe:1})
  expect(j.batalha.bichos.some(o=>o.i%3!==1&&!o.ativo)).toBe(true)
})
