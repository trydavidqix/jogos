import {it,expect} from 'vitest'
import * as T from 'three'
import {criarPecas} from '../src/fase9/pecas.js'
import {mesa,colocar,completa} from '../src/fase9/enigmas.js'
import {pata,OBJETOS} from '../src/fase9/plano.js'
import {mudarCalmo} from '../src/conforto/regras.js'
import {Viagem,estado,retomar} from '../src/fase9/viagem.js'
import {JogoFase9} from '../src/fase9/jogo.js'
import {padrao} from '../src/conforto/regras.js'
function perfil(nome,s=84){
  const p=padrao();p.iniciado=true
  let v=new Viagem(new JogoFase9(),p,462010)
  let t=0,pico=0,voltou=false
  for(const id of [0,1]){
    v.escolher(id)
    for(let i=0;i<2000&&!v.pronta(id);i++){
      if(nome==='retoma'&&i===5&&id===1){
        const d=JSON.parse(JSON.stringify(estado(v)))
        v=new Viagem(new JogoFase9(),p)
        if(!retomar(v,d))throw Error('retomar')
        voltou=true
      }
      const dt={acerta:1.65,ajuda:5.3,acaso:.86,retoma:4.2}[nome]
      t+=dt
      for(let k=0;k<Math.round(100*dt);k++)v.tempo(.01)
      if(v.tela==='ajuda'){
        if(nome==='ajuda'){v.ajuda();t+=4}
        else v.tela=v.antes
        continue
      }
      const m=v.mesa,a=v.atual.a,alvo=m.alvo[m.feitas.length]
      s=(Math.imul(s,1664525)+1013904223)>>>0
      v.jogar(nome==='acaso'?Math.floor(s/4294967296*m.qtd):nome==='ajuda'&&a.falhas<2?(alvo+1)%m.qtd:alvo)
      pico=Math.max(pico,a.pico)
    }
    if(!v.pronta(id))throw Error('sem saída')
  }
  return {nome,pico,segundos:Math.round(t),degrau:p.pistas.pensamento.degrau,voltou}
}

it('os quatro perfis chegam ao fim e aceitar a ajuda supera as cem séries ao acaso',()=>{
  const [a,b,c,d]=['acerta','ajuda','acaso','retoma'].map(n=>perfil(n))
  expect(a.degrau).toBe(4)
  expect(b.pico).toBe(2)
  expect(c.segundos).toBeGreaterThan(b.segundos)
  expect(d.voltou).toBe(true)
  for(let i=1;i<=100;i++){
    const r=perfil('acaso',i)
    expect(r.pico).toBeLessThanOrEqual(6)
    expect(r.segundos).toBeGreaterThan(Math.max(b.segundos,a.segundos))
  }
})
it('os ecos e os raios têm solução nova em cada repetição nos cinco degraus',()=>{
  for(const id of [0,1])for(let n=1;n<=5;n++)for(let seed=0;seed<60;seed++){
    for(let r=0;r<n+2;r++){
      const m=mesa(id,n,seed,r)
      expect(m.alvo).not.toEqual(mesa(id,n,seed+1,r).alvo)
      expect(m.alvo).not.toEqual(mesa(id,n,seed,r+1).alvo)
      for(const [k,i] of m.alvo.entries()){
        if(id&&m.alturas[k]+i-1!==m.alturas[k+1])throw Error('reflexão')
        if(colocar(m,(i+1)%m.qtd)!=='erro'||m.feitas.length!==k||!m.pista)throw Error('pista')
        colocar(m,i)
      }
      expect(completa(m)).toBe(true)
    }
  }
})
it('o topo da pata do Lobo corresponde ao salto',()=>{
  const o=criarPecas(T).lobo()
  for(let i=0;i<3;i++){
    o.atualizar(1,.01,{fase:'preso',t:.4,pisadas:i})
    o.grupo.updateMatrixWorld()
    const c=new T.Box3().setFromObject(o.grupo.getObjectByName('lobo-pata-dir'),true)
    expect(c.min.y).toBeCloseTo(0)
    expect(c.max.y).toBeCloseTo(pata.y)
    expect(c.getCenter(new T.Vector3()).x).toBeCloseTo(pata.x)
    expect(c.getCenter(new T.Vector3()).z).toBeCloseTo(pata.z,0)
  }
})
it.each(['passeio','aventura','desafio'])('arco a arco com retomadas em %s',ritmo=>{
  const p=padrao();p.iniciado=true;p.combate=p.pensamento=ritmo
  if(ritmo==='passeio')mudarCalmo(p,true)
  let v=new Viagem(new JogoFase9(),p,44)
  const passo=(e={})=>{v.tempo(1/60);v.passo(1/60,e)}
  const recarregar=()=>{
    const d=JSON.parse(JSON.stringify(estado(v)))
    v=new Viagem(new JogoFase9(),p)
    expect(retomar(v,d)).toBe(true)
    expect(v.j.modo).toBe(d.modo)
    expect(v.j.pisadas).toBe(d.pisadas)
  }
  const go=z=>{for(let i=0;i<900&&v.j.mov.pos.z>z;i++)passo({z:1,correr:true})}
  go(11);recarregar();go(4);passo({agir:true})
  for(let i=0;i<3500&&v.j.modo==='mini';i++){
    if(i===240)recarregar()
    const q=v.j.patim,o=OBJETOS[q.passou]
    passo({z:1,saltar:o?.tipo==='lapis'&&o.s-q.s<2.1&&!q.y})
  }
  expect(v.j.modo).toBe('voo')
  recarregar()
  for(let i=0;i<380;i++)passo()
  expect(v.tela).toBe('capitulo');v.tela=''
  go(-7);passo({agir:true});if(ritmo==='desafio')v.escolher(1)
  for(let t=0;t<2;t++){
    const id=v.id
    for(let k=0;k<2000&&v.tela==='mesa';k++){
      v.tempo(.21)
      if(k===22)recarregar()
      v.jogar(v.mesa.alvo[v.mesa.feitas.length])
    }
    expect(v.pronta(id)).toBe(true)
    v.seguir()
  }
  v.tela=''
  for(let i=0;i<1800&&v.j.modo==='ponte';i++){
    if(i===320)recarregar()
    passo({z:v.j.falta<5?-1:1})
  }
  expect(v.j.fenda).toBe(3);expect(v.j.modo).toBe('batalha')
  for(let i=0;i<1500&&v.j.modo==='batalha';i++){
    if(i===48)recarregar()
    const b=v.j.batalha
    passo({golpe:b.carga===80?3:b.proximo})
  }
  expect(v.j.modo).toBe('lobo')
  recarregar()
  for(let i=0;i<1800&&v.j.modo==='lobo';i++)passo({saltar:v.j.lobo.fase==='preso'&&v.j.mov.noChao})
  expect(v.j.pisadas).toBe(3)
  recarregar()
  for(let i=0;i<210;i++)passo()
  go(-90);passo({agir:true})
  expect(v.j.terminada).toBe(true)
})
it('avisa aos 18 minutos e só faz a pausa combinada ao parar em segurança',()=>{
  const p=padrao();p.iniciado=true
  const v=new Viagem(new JogoFase9(),p,93)
  v.tempo(1080)
  expect(v.mensagem).toContain('2 minutos')
  v.j.mov.noChao=false
  v.tempo(120)
  expect(v.tela).toBe('')
  v.j.mov.noChao=true
  v.tempo(.016)
  expect(v.tela).toBe('pausa')
  expect(retomar(new Viagem(new JogoFase9(),p),estado(v))).toBe(true)
})
it('três pistas fazem só o primeiro passo e trocar de enigma conserva esse passo',()=>{
  const p=padrao();p.iniciado=true
  const v=new Viagem(new JogoFase9(),p,21)
  v.escolher(1)
  v.ajuda();v.ajuda()
  expect(v.mesa.feitas).toEqual([])
  v.ajuda()
  expect(v.mesa.feitas).toEqual(v.mesa.alvo.slice(0,1))
  v.escolher(0);v.escolher(1)
  expect(v.mesa.feitas).toHaveLength(1)
  expect(v.pronta(1)).toBe(false)
  expect(retomar(v,{versao:1,modo:'inexistente'})).toBe(false)
})
