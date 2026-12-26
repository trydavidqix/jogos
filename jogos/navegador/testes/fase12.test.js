import {it,expect} from 'vitest'
import {mesa,colocar,completa,rodadas} from '../src/fase12/enigmas.js'
import {areas,GIZ,GIZES,CAVALETE,DOBRA,DESENHA,FERRAMENTA,centro,meia,MUROS,QUADROS} from '../src/fase12/plano.js'
import {mudarCalmo,padrao} from '../src/conforto/regras.js'
import {Viagem,estado,retomar} from '../src/fase12/viagem.js'
import {JogoFase12} from '../src/fase12/jogo.js'

import {catalogo} from '../src/fase12/sons.js'

it('a lembrança do primeiro desenho usa o risco de giz disponível',()=>{
  const v=new Viagem(new JogoFase12(),padrao(),1)
  v.lembrar(5)
  expect(v.som).toBe('risco')
  expect(catalogo).toContain(v.som)
})

const dt=1/60
const ritmos=['passeio','aventura','desafio']
function partida(ritmo='aventura'){
  const p=padrao()
  p.iniciado=true;p.combate=p.pensamento=ritmo
  if(ritmo==='passeio')mudarCalmo(p,true)
  return new Viagem(new JogoFase12(),p,462010)
}
function recarregar(v) {
  const d=JSON.parse(JSON.stringify(estado(v)))
  const w=new Viagem(new JogoFase12(),v.p,0)
  expect(retomar(w,d)).toBe(true)
  expect(w.j.modo).toBe(d.modo)
  expect(w.j.travas).toBe(d.travas)
  expect(w.j.gizes).toEqual(d.gizes)
  expect(w.j.quadroAberto).toBe(d.quadroAberto)
  expect(w.j.giz.base).toBe(d.giz.base)
  return w
}

function piloto(g,x=0){
  const proximo=g.pista.find(a=>a.s>=g.s)
  const saltar=proximo&&!(proximo.tipo in FERRAMENTA)&&proximo.s-g.s<1.17&&!g.y
  const alvo=g.visiveis.find(a=>a.tipo in FERRAMENTA&&!g.desenhos.some(d=>d.id===a.id))
  const golpe=alvo&&alvo.s-g.s<=4?FERRAMENTA[alvo.tipo]:-1
  return {x,saltar,golpe}
}

// Conferência independente: dobrar cada casa de volta até o carimbo.
function respostas(id,c){
  return c.opcoes.flatMap((o,i)=>{
    const certo=!id?o.estilo!==c.estilo&&Object.keys(c.lugar).every(k=>c.lugar[k]===o.lugar[k]):
      o.every((linha,y)=>linha.every((v,x)=>{
        const l=c.dobras.includes('h')?Math.min(y,c.n-1-y):y
        const k=c.dobras.includes('v')?Math.min(x,c.n-1-x):x
        return v===Number(c.marcas.some(([a,b])=>l===a&&k===b))
      }))
    return certo?[i]:[]
  })
}
it.each([0,1])('mesa %i: uma única solução em todas as rodadas e degraus',id=>{
  for(let n=1;n<=5;n++)for(let seed=0;seed<100;seed++)for(let r=0;r<rodadas(n);r++){
    const m=mesa(id,n,seed,r)
    if(m.alvo[0]===mesa(id,n,seed+1,r).alvo[0]||m.alvo[0]===mesa(id,n,seed,r+1).alvo[0])throw Error('repetição')
    for(const [k,c] of m.cartas.entries()){
      if(new Set(c.opcoes.map(o=>JSON.stringify(o))).size!==m.qtd)throw Error('repetida')
      const a=respostas(id,c)
      if(a.length!==1||a[0]!==m.alvo[k])throw Error('ambígua')
      if(!id){
        if(!c.opcoes.some(o=>o.estilo===c.estilo))throw Error('sem distração')
        c.opcoes.forEach((o,i)=>{
          const dif=Object.keys(c.lugar).filter(k=>c.lugar[k]!==o.lugar[k]).length
          if(i!==a[0]&&(n>=4?dif!==1:dif<2||dif>3))throw Error('detalhes')
        })
      }
      if(colocar(m,(a[0]+1)%m.qtd)!=='erro'||m.feitas.length!==k||!m.pista)throw Error('pista')
      colocar(m,a[0])
    }
    if(!completa(m))throw Error('sem saída')
  }
})

it.each(ritmos)('percurso de ponta a ponta e retomada em cada trecho em %s',ritmo=>{
  let v=partida(ritmo)
  const modos=new Set(),eventos=[],rituais=[]
  const passo=(e={})=>{
    v.tempo(dt);v.passo(dt,e)
    eventos.push(...v.j.eventos)
  }
  const rec=()=>{modos.add(v.j.modo);v=recarregar(v)}
  function ir(x,z){
    for(let i=0;i<1200;i++){
      const p=v.j.mov.pos,dx=x-p.x,dz=p.z-z
      if(Math.hypot(dx,dz)<.44)break
      passo({x:Math.abs(dx)>.22?Math.sign(dx):0,z:Math.abs(dz)>.22?Math.sign(dz):0,correr:true})
    }
    for(let i=0;i<14;i++)passo()
    expect(Math.hypot(v.j.mov.pos.x-x,v.j.mov.pos.z-z)).toBeLessThan(1)
  }
  function mesa(id){
    passo({agir:true})
    expect(v.tela).toBe('mesa')
    for(let i=0;i<80&&v.tela==='mesa';i++){
      v.tempo(.46)
      const m=v.mesa
      v.jogar(respostas(id,m.cartas[m.feitas.length])[0])
      if(i===0){rec();expect(v.mesa.feitas).toHaveLength(1)}
    }
    expect(v.tela).toBe('feito')
    rec();v.seguir()
  }
  for(const [i,g] of GIZES.entries()){
    if(i===1){ir(CAVALETE.x,CAVALETE.z);mesa(0)}
    ir(centro(g.z),g.z);ir(g.x,g.z)
    expect(v.j.gizes[i]).toBe(true)
    rec()
  }
  for(let i=0;i<540&&v.j.modo==='galeria';i++)passo({z:1,correr:true})
  expect(eventos.filter(e=>e==='quadro')).toHaveLength(4)
  expect(v.j.modo).toBe('giz')
  expect(v.tela).toBe('capitulo');v.tela=''
  const salvos=new Set()
  for(let i=0;i<7200&&v.j.modo==='giz';i++){
    const g=v.j.giz
    if(g.s>g.base+22&&!salvos.has(g.base)){
      salvos.add(g.base);rec()
      expect(v.j.giz.s).toBe(g.base)
      expect(v.j.giz.pista).toEqual(g.pista)
    }
    passo(piloto(v.j.giz))
  }
  expect([...salvos]).toEqual(GIZ.apoios)
  expect(v.j.giz.desenhos).toHaveLength(11)
  expect(v.j.modo).toBe('dobra')
  expect(v.j.mov.pos.z).toBe(-548)
  expect(v.tela).toBe('capitulo');v.tela=''
  ir(DOBRA.x,DOBRA.z);mesa(1)
  if(v.p.calmo)expect(v.j.batalha.bichos.length).toBeLessThanOrEqual(60)
  for(let i=0;i<1900&&v.j.modo==='batalha';i++){
    if(i===50)rec()
    const b=v.j.batalha
    passo({golpe:b.carga===80?3:b.proximo})
  }
  expect(v.j.modo).toBe('vigia')
  expect(v.j.batalha.padroes.size).toBe(3)
  rec()
  for(let i=0;i<2600&&v.j.modo!=='arco';i++){
    const j=v.j
    if(j.modo==='infera'&&j.guardiao.fase==='aviso')rituais[j.travas]=j.duracao
    if(j.eventos.includes('engana')){rec();passo({agir:true});expect(v.j.travas).toBe(1)}
    else passo({agir:j.guardiao.fase==='aberto'})
  }
  expect(new Set(rituais).size).toBe(3)
  expect(eventos.filter(e=>e==='engana')).toHaveLength(1)
  expect(v.j.travas).toBe(3);rec()
  ir(0,-622);passo({agir:true})
  expect(v.j.terminada).toBe(true)
  expect([...modos]).toEqual(areas.slice(0,-1))
  expect(retomar(partida(),estado(v))).toBe(false)
  expect(eventos).toEqual(expect.arrayContaining(['giz','desenho','mola','apoio','dobra','vigia','infera','solta','fim']))
})

it('quadros fechados respeitam a espera e permitem voltar pelos gizes que faltam',()=>{
  const j=new JogoFase12(), avisos=[]
  function ir(ate){
    const z=Math.sign(j.mov.pos.z-ate)
    for(let i=0;i<1300&&z*(j.mov.pos.z-ate)>.06;i++){
      j.passo(dt,{z,correr:true})
      const p=j.mov.pos
      if(Math.abs(p.x-centro(p.z))>meia(p.z)+1e-6)throw Error('fora da moldura')
      if(j.eventos.includes('fechado'))avisos.push(j.tempo)
    }
  }
  ir(-54)
  expect(j.mov.pos.z).toBe(MUROS[1])
  expect(j.estilo).toBe(1)
  expect(avisos.length).toBeGreaterThan(1)
  avisos.slice(1).forEach((a,i)=>expect(a-avisos[i]).toBeGreaterThanOrEqual(3))
  j.quadroAberto=true
  ir(-91)
  expect(j.mov.pos.z).toBe(MUROS[2])
  j.passo(dt,{repor:true})
  expect(j.mov.pos.z).toBeCloseTo(QUADROS[1].z-.65)
  ir(-33)
  expect(j.estilo).toBe(1)
  j.gizes[0]=j.gizes[1]=true
  ir(-127)
  expect(j.mov.pos.z).toBe(MUROS[3])
  j.passo(dt,{repor:true})
  expect(j.gizes).toEqual([true,true,false])
  expect(j.estilo).toBe(3)
})

it.each(ritmos)('a fila mostra cada obstáculo com 1,5 s ou mais mesmo segurando D em %s',ritmo=>{
  const j=partida(ritmo).j
  j.mudar('giz')
  // Registrar quando cada elemento fica visível e quando é preciso agir.
  for(let seed=0;seed<64;seed++){
    j.prepararGiz(seed===63?4294967295:seed)
    const g=j.giz, apareceu=new Map(), medidos=new Set()
    let pico=0,menor=Infinity
    for(let i=0;i<1800&&g.fase!=='salta';i++){
      for(const o of g.visiveis){
        if(o.tipo in FERRAMENTA&&o.s-g.s>DESENHA[0])continue
        if(!apareceu.has(o.id))apareceu.set(o.id,i)
        if(!medidos.has(o.id)&&o.s-g.s<=DESENHA[1]){
          menor=Math.min(menor,(i-apareceu.get(o.id))/30);medidos.add(o.id)
        }
      }
      j.passo(1/30,piloto(g,1))
      if(j.eventos.some(ev=>['caiu','quebrou','apagado'].includes(ev)))throw Error('falha na pista '+seed)
      if(g.mola)pico=Math.max(pico,g.y)
      if(g.s>55&&g.fase==='corre'&&(g.s-g.apagador<6||g.s-g.apagador>12))throw Error('elástico')
    }
    expect(g.s).toBe(GIZ.fim)
    expect(g.desenhos.length).toBe(g.pista.filter(a=>a.tipo in FERRAMENTA).length)
    expect(pico).toBeCloseTo(4,1)
    expect(medidos.size).toBe(g.pista.length)
    expect(menor).toBeGreaterThanOrEqual(1.5)
  }
})
it('o desenho pode ser feito à porta mesmo depois de dois erros seguidos',()=>{
  const j=partida('desafio').j
  j.mudar('giz')
  const g=j.giz
  for(let i=0;i<800&&!g.preso;i++)j.passo(dt,{saltar:piloto(g).saltar})
  expect(g.preso).toBe(true)
  expect(g.s).toBeCloseTo(50-DESENHA[1])
  for(const golpe of [1,2]){
    const a=g.apagador
    j.passo(dt,{golpe})
    expect(j.eventos).toContain('quebrou')
    expect(g.apagador-a).toBeCloseTo(2.5,1)
    j.passo(dt,{golpe:0})
    expect(g.desenhos).toHaveLength(0)
    for(let i=0;i<41;i++)j.passo(dt)
  }
  j.passo(dt,{golpe:0})
  expect(j.eventos).toContain('desenho')
  expect(g.preso).toBe(false)
  expect(g.fase).toBe('corre')
  expect(g.apagador).toBeLessThan(g.s)
})
it.each(ritmos)('parado, distraído e atento, com os mesmos obstáculos em %s',ritmo=>{
  const j=partida(ritmo).j
  j.mudar('giz')
  const pista=j.giz.pista
  let apagou=false
  for(let i=0;i<2400;i++){
    j.passo(dt)
    if(j.eventos.includes('apagado')){apagou=true;break}
  }
  expect(apagou).toBe(ritmo!=='passeio')
  if(apagou){
    for(let i=0;i<86;i++)j.passo(dt)
    expect(j.giz.fase).toBe('conta')
  }else expect(j.giz.preso).toBe(true)
  j.dica=3
  for(let i=0;i<6000&&j.giz.base!==262;i++)j.passo(dt,{golpe:j.giz.pista_dica})
  expect(j.giz.base).toBe(262)
  for(let i=0;i<2000&&j.giz.fase==='corre';i++)j.passo(dt)
  if(ritmo==='passeio')j.passo(dt,{repor:true})
  else{
    expect(j.giz.fase).toBe('apagado')
    for(let i=0;i<86;i++)j.passo(dt)
  }
  expect(j.giz.s).toBe(262)
  expect(j.giz.pista).toEqual(pista)
  expect(j.giz.s-j.giz.apagador).toBe(15)
  j.dica=0
  for(let i=0;i<2700&&j.modo==='giz';i++)j.passo(dt,piloto(j.giz,-1))
  expect(j.modo).toBe('dobra')
})
it('ajuda progressiva, pausa segura e retomada sem aceitar dados corrompidos',()=>{
  const v=partida()
  v.tempo(1080);expect(v.mensagem).toContain('2 minutos')
  v.j.mov.noChao=false;v.tempo(120)
  expect(v.tela).toBe('')
  v.j.mov.noChao=true;v.tempo(.01)
  expect(v.tela).toBe('pausa')
  v.escolher(0);v.ajuda();v.ajuda()
  expect(v.mesa.feitas).toEqual([])
  v.ajuda()
  expect(v.mesa.feitas.length).toBe(1)
  expect(recarregar(v).mesa.feitas).toEqual(v.mesa.feitas)
  for(const troca of [{gizes:[null]},{giz:{base:123}},{guardiao:null},{travas:-1},{mesas:{0:null}},{id:4},{modo:'nada'}])
    expect(retomar(partida(),{...estado(v),...troca})).toBe(false)
})
function perfil(nome,s=84){
  const p=padrao();p.iniciado=true
  let v=new Viagem(new JogoFase12(),p,462010)
  let t=0,pico=0,voltou=false
  for(const id of [0,1]){
    v.escolher(id)
    for(let i=0;i<2000&&!v.pronta(id);i++){
      if(nome==='retoma'&&i===5&&id===1){
        const d=JSON.parse(JSON.stringify(estado(v)))
        v=new Viagem(new JogoFase12(),p)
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
