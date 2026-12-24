import {it,expect} from 'vitest'
import * as T from 'three'
import {criarPecas} from '../src/fase10/pecas.js'
import {mesa,colocar,completa} from '../src/fase10/enigmas.js'
import {faixa,planeta,aneis} from '../src/fase10/plano.js'
import {mudarCalmo} from '../src/conforto/regras.js'
import {Viagem,estado,retomar} from '../src/fase10/viagem.js'
import {JogoFase10} from '../src/fase10/jogo.js'
import {padrao} from '../src/conforto/regras.js'
function perfil(nome,s=84){
  const p=padrao();p.iniciado=true
  let v=new Viagem(new JogoFase10(),p,462010)
  let t=0,pico=0,voltou=false
  for(const id of [0,1]){
    v.escolher(id)
    for(let i=0;i<2000&&!v.pronta(id);i++){
      if(nome==='retoma'&&i===5&&id===1){
        const d=JSON.parse(JSON.stringify(estado(v)))
        v=new Viagem(new JogoFase10(),p)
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
it('os discos e os espelhos têm solução nova em cada repetição nos cinco degraus',()=>{
  for(const id of [0,1])for(let n=1;n<=5;n++)for(let seed=0;seed<60;seed++){
    for(let r=0;r<n+2;r++){
      const m=mesa(id,n,seed,r)
      expect(m.alvo).not.toEqual(mesa(id,n,seed+1,r).alvo)
      expect(m.alvo).not.toEqual(mesa(id,n,seed,r+1).alvo)
      for(const [k,i] of m.alvo.entries()){
        if(id&&(2*i-m.cartas[k].sol+2*m.qtd)%(2*m.qtd)!==m.cartas[k].olho)throw Error('reflexão')
        if(colocar(m,(i+1)%m.qtd)!=='erro'||m.feitas.length!==k||!m.pista)throw Error('pista')
        colocar(m,i)
      }
      expect(completa(m)).toBe(true)
    }
  }
})
it.each(['passeio','aventura','desafio'])('voo, roda, discos, vespas e três travas com retomada em %s',ritmo=>{
  const p=padrao();p.iniciado=true;p.combate=p.pensamento=ritmo
  if(ritmo==='passeio')mudarCalmo(p,true)
  let v=new Viagem(new JogoFase10(),p,44)
  const passo=(e={})=>{v.tempo(1/60);v.passo(1/60,e)}
  const rec=()=>{
    const d=JSON.parse(JSON.stringify(estado(v)))
    v=new Viagem(new JogoFase10(),p)
    expect(retomar(v,d)).toBe(true)
    expect(v.j.modo).toBe(d.modo)
    expect(v.j.travas).toBe(d.travas)
    expect(v.j.voo.aneis).toEqual(d.voo.aneis)
    expect(v.j.roda.apoio).toBe(d.roda.apoio)
  }
  const ir=z=>{for(let i=0;i<800&&v.j.mov.pos.z>z;i++)passo({z:1,correr:true})}
  const mesa=()=>{
    passo({agir:true})
    expect(v.tela).toBe('mesa')
    for(let i=0;i<80&&v.tela==='mesa';i++){
      v.tempo(.46);v.jogar(v.mesa.alvo[v.mesa.feitas.length]);if(i===0)rec()
    }
    expect(v.tela).toBe('feito')
    v.seguir()
  }
  ir(6);rec();ir(1);passo({saltar:true})
  for(const modo of ['vara','voo']){
    if(modo==='voo'){ir(1);passo({agir:true})}
    expect(v.j.modo).toBe(modo)
    for(let i=0;i<4700&&v.j.modo===modo;i++){
      if(i===740)rec()
      if(v.tela==='ajuda')v.ajuda()
      passo({z:1,correr:true})
    }
  }
  expect(v.j.voo.tentados).toBe(aneis.length)
  expect(v.j.voo.luzes.length).toBeGreaterThan(0)
  expect(v.j.modo).toBe('roda')
  v.tela=''
  for(let i=0;i<1900&&v.j.modo==='roda';i++){
    const q=v.j.roda
    if(i===623)rec()
    const d=faixa(q.s+.5)-q.x
    passo({z:1,x:Math.abs(d)<.12?0:Math.sign(d)})
  }
  expect(v.j.modo).toBe('discos')
  v.tela='';ir(1);mesa()
  expect(v.j.vao.g).toBe(.78)
  for(let i=0;i<740&&v.j.modo==='vaos';i++){
    if(i===118)rec()
    passo({z:1,saltar:planeta(v.j.vao.s+.94)&&!v.j.vao.y})
  }
  expect(v.j.modo).toBe('lentes')
  ir(-26);mesa()
  if(p.calmo)expect(v.j.batalha.bichos.length).toBeLessThanOrEqual(60)
  for(let i=0;i<1900&&v.j.modo==='batalha';i++){
    if(i===50)rec()
    const b=v.j.batalha
    passo({golpe:b.carga===80?3:b.proximo})
  }
  expect(v.j.modo).toBe('vigia')
  expect(v.j.batalha.padroes.size).toBe(3)
  rec()
  for(let i=0;i<2600&&v.j.modo!=='arco';i++){
    if(i===534)rec()
    passo({agir:v.j.guardiao.fase==='aberto'})
  }
  expect(v.j.travas).toBe(3);rec()
  for(let i=0;i<222;i++)passo()
  ir(-54);passo({agir:true})
  expect(v.j.terminada).toBe(true)
})
it('o relógio respeita Passeio e quedas voltam ao último apoio',()=>{
  const j=new JogoFase10();j.mudar('roda')
  j.roda.s=j.roda.apoio=24
  j.roda.relogio=30;j.ritmo.passeio=true
  j.passo(.04,{z:1})
  expect(j.roda.s).toBeGreaterThan(24)
  j.ritmo.passeio=false;j.passo(.02,{z:1})
  expect(j.roda.s).toBe(24)
  expect(j.eventos).toContain('caiu')
})
it('pausa aguarda pouso e guarda a mesa após três pedidos',()=>{
  const p=padrao();p.iniciado=true
  const v=new Viagem(new JogoFase10(),p,233)
  v.tempo(1080);expect(v.mensagem).toContain('2 minutos')
  v.j.mov.noChao=false;v.tempo(120)
  expect(v.tela).toBe('')
  v.j.mov.noChao=true;v.tempo(.01)
  expect(v.tela).toBe('pausa')
  v.escolher(0);v.ajuda();v.ajuda()
  expect(v.mesa.feitas).toEqual([])
  v.ajuda()
  expect(v.mesa.feitas.length).toBe(1)
  expect(retomar(new Viagem(new JogoFase10(),p),estado(v))).toBe(true)
  expect(retomar(v,{})).toBe(false)
})
it('todos os tipos de vespa são instanciáveis',()=>{
  for(const id of [0,1,2]){
    const a=criarPecas(T).vespa(id)
    expect(a.geometrias.length).toBeLessThanOrEqual(2)
    a.atualizar(.5)
    for(const g of a.geometrias)expect(g.attributes.position.count).toBeGreaterThan(3)
  }
})
it('a ponte espera a primeira entrada após recarregar e a queda preserva a última travessia',()=>{
  const j=new JogoFase10(),v=new Viagem(j,padrao(),31)
  j.mudar('roda')
  Object.assign(j.roda,{apoio:24,s:27,x:.72,relogio:3})
  expect(retomar(v,JSON.parse(JSON.stringify(estado(v))))).toBe(true)
  for(let i=0;i<500;i++)j.passo(.04)
  expect(j.roda.relogio).toBe(3)
  expect(j.roda.x).toBe(.72)
  j.passo(.04,{z:1})
  expect(j.roda.s).toBeGreaterThan(27)
  j.mudar('vaos')
  for(const s of [9,15,21]){
    j.vao.s=s
    j.passo(.016)
    j.passo(.016,{repor:true})
    expect(j.vao.s).toBe(s+1)
  }
})
